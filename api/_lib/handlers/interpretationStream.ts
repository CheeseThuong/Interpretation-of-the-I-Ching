import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  applyPrivateNoCacheHeaders,
  enforceApiSecurityGuard,
  readBoundedJsonBody,
  sanitizeServerString,
  sendSecureJson,
} from '../securityGuard.js';
import { resolveServerSystemPrompt } from '../ziweiPromptTemplates.js';

interface UpstreamProvider {
  endpoint: string;
  apiKey: string;
  model: string;
  isOllama?: boolean;
}

function resolveServerProvider(req: IncomingMessage): UpstreamProvider | null {
  const groqKey = (process.env.GROQ_API_KEY || '').trim();
  if (groqKey) {
    return {
      endpoint: 'https://api.groq.com/openai/v1/chat/completions',
      apiKey: groqKey,
      model: (process.env.GROQ_MODEL || 'qwen/qwen3-32b').trim(),
    };
  }

  const qwenKey = (process.env.QWEN_API_KEY || process.env.DASHSCOPE_API_KEY || '').trim();
  if (qwenKey) {
    return {
      endpoint: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions',
      apiKey: qwenKey,
      model: (process.env.QWEN_CLOUD_MODEL || 'qwen-plus').trim(),
    };
  }

  const openRouterKey = (process.env.OPENROUTER_API_KEY || '').trim();
  if (openRouterKey) {
    return {
      endpoint: 'https://openrouter.ai/api/v1/chat/completions',
      apiKey: openRouterKey,
      model: (process.env.OPENROUTER_MODEL || 'qwen/qwen3-32b').trim(),
    };
  }

  const customUrl = (process.env.AI_API_BASE_URL || '').trim();
  const customKey = (process.env.AI_API_KEY || '').trim();
  if (customUrl && customKey) {
    return {
      endpoint: `${customUrl.replace(/\/+$/, '')}/chat/completions`,
      apiKey: customKey,
      model: (process.env.AI_MODEL || 'qwen-plus').trim(),
    };
  }

  // Strictly local development fallback only — NEVER invoked on Vercel or production
  const isLocalDev = !process.env.VERCEL && process.env.NODE_ENV !== 'production';
  if (isLocalDev) {
    const devByokUrl = String(req.headers['x-dev-upstream-url'] || '').trim();
    const devByokKey = String(req.headers['x-dev-upstream-key'] || '').trim();
    const devByokModel = String(req.headers['x-dev-upstream-model'] || '').trim();
    if (devByokUrl && devByokKey && /^https?:\/\//i.test(devByokUrl)) {
      return {
        endpoint: `${devByokUrl.replace(/\/+$/, '')}/chat/completions`,
        apiKey: devByokKey,
        model: devByokModel || 'qwen-plus',
      };
    }

    const ollamaUrl = (process.env.OLLAMA_BASE_URL || '').trim();
    if (ollamaUrl && process.env.ENABLE_LOCAL_OLLAMA === 'true') {
      return {
        endpoint: `${ollamaUrl.replace(/\/+$/, '')}/v1/chat/completions`,
        apiKey: 'ollama',
        model: (process.env.OLLAMA_CHAT_MODEL || 'qwen3:8b').trim(),
        isOllama: true,
      };
    }
  }

  return null;
}

async function fetchUpstreamWithRetry(
  provider: UpstreamProvider,
  payload: Record<string, unknown>,
): Promise<Response | null> {
  const maxAttempts = 2;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const upstream = await fetch(provider.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider.apiKey}`,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(25_000),
      });

      if (upstream.ok && upstream.body) {
        return upstream;
      }

      const retryableStatus =
        upstream.status === 429 ||
        upstream.status === 502 ||
        upstream.status === 503 ||
        upstream.status === 504;
      if (attempt < maxAttempts && retryableStatus) {
        await new Promise((r) => setTimeout(r, 350));
        continue;
      }
      return null;
    } catch {
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 350));
        continue;
      }
      return null;
    }
  }
  return null;
}

/**
 * Neutral Server-Side Interpretation Proxy (`POST /api/interpretation/stream`).
 *
 * Guarantees:
 * - Zero heavy client-side model downloads on production mobile/desktop browsers.
 * - Zero `localhost` calls from production browsers.
 * - Protected by Sliding-Window Rate Limiter, CSRF Origin check, 32 KB body cap, and `no-store` CDN headers.
 * - Graceful fallback: if no provider key is configured or upstream times out/errors, responds HTTP 200
 *   with `{ ok: true, mode: "deterministic_fallback" }` so the client seamlessly renders the deterministic
 *   synthesis from the chart JSON + local knowledge base without showing any error screen.
 */
export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const guard = await enforceApiSecurityGuard(req, res, {
    namespace: 'interpretation_stream',
    tier: 'write',
  });
  if (!guard.ok) return;

  if ((req.method || 'GET').toUpperCase() !== 'POST') {
    sendSecureJson(res, 405, { ok: false, error: 'Phương thức không được hỗ trợ.' });
    return;
  }

  const parsed = await readBoundedJsonBody(req, res, 32 * 1024);
  if (!parsed.ok) return;

  const systemPrompt = sanitizeServerString(parsed.body.systemPrompt, 7500);
  const userPrompt = sanitizeServerString(parsed.body.userPrompt, 16000);
  const mode = sanitizeServerString(parsed.body.mode, 64);
  const annualDomainKey = sanitizeServerString(parsed.body.annualDomainKey, 32);
  const maxTokensRaw = Number(parsed.body.maxTokens);
  const maxTokens = Number.isFinite(maxTokensRaw)
    ? Math.max(400, Math.min(3200, Math.round(maxTokensRaw)))
    : 2200;

  if (!userPrompt) {
    sendSecureJson(res, 400, { ok: false, error: 'Thiếu dữ liệu ngữ cảnh để tổng hợp luận giải.' });
    return;
  }

  const provider = resolveServerProvider(req);
  if (!provider) {
    sendSecureJson(res, 200, {
      ok: true,
      mode: 'deterministic_fallback',
    });
    return;
  }

  const resolvedSystemPrompt = resolveServerSystemPrompt(
    systemPrompt,
    mode || undefined,
    annualDomainKey || undefined,
  );

  try {
    const upstream = await fetchUpstreamWithRetry(provider, {
      model: provider.model,
      stream: true,
      temperature: 0.35,
      max_tokens: maxTokens,
      messages: [
        {
          role: 'system',
          content: resolvedSystemPrompt,
        },
        { role: 'user', content: userPrompt },
      ],
    });

    if (!upstream || !upstream.body) {
      sendSecureJson(res, 200, {
        ok: true,
        mode: 'deterministic_fallback',
      });
      return;
    }

    applyPrivateNoCacheHeaders(res);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Connection', 'keep-alive');

    const reader = upstream.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith('data:')) continue;
        const payload = line.slice(5).trim();
        if (payload === '[DONE]') continue;
        try {
          const parsedChunk = JSON.parse(payload) as {
            choices?: Array<{ delta?: { content?: string } }>;
          };
          const delta = parsedChunk.choices?.[0]?.delta?.content;
          if (typeof delta === 'string' && delta.length > 0) {
            res.write(`data: ${JSON.stringify({ delta })}\n\n`);
          }
        } catch {
          // ignore partial SSE JSON fragments
        }
      }
    }

    res.write('data: [DONE]\n\n');
    res.end();
  } catch {
    if (!res.headersSent) {
      sendSecureJson(res, 200, {
        ok: true,
        mode: 'deterministic_fallback',
      });
    } else if (!res.writableEnded) {
      res.write('data: [DONE]\n\n');
      res.end();
    }
  }
}


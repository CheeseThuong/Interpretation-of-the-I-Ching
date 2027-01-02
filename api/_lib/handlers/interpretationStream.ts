import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  applyPrivateNoCacheHeaders,
  enforceApiSecurityGuard,
  readBoundedJsonBody,
  sanitizeServerPromptText,
  sanitizeServerString,
  sendSecureJson,
} from '../securityGuard.js';
import { resolveServerSystemPrompt } from '../ziweiPromptTemplates.js';
import { ThinkTagStreamParser } from '../../../src/lib/ai/thinkParser.js';

interface UpstreamProvider {
  providerId: 'groq' | 'dashscope' | 'openrouter' | 'custom' | 'ollama';
  endpoint: string;
  apiKey: string;
  models: string[];
  extraHeaders?: Record<string, string>;
}

function cleanEnv(raw: string | undefined): string {
  const v = (raw || '').trim();
  return !v || v === 'undefined' || v === 'null' ? '' : v;
}

function resolveServerProvider(req: IncomingMessage): UpstreamProvider | null {
  const groqKey = cleanEnv(process.env.GROQ_API_KEY);
  if (groqKey && groqKey !== 'your_groq_api_key_here') {
    const configured = cleanEnv(process.env.GROQ_MODEL);
    const defaults = ['qwen/qwen3-32b', 'llama-3.3-70b-versatile', 'openai/gpt-oss-120b'];
    const models = configured
      ? [configured, ...defaults.filter((m) => m !== configured)]
      : defaults;
    return {
      providerId: 'groq',
      endpoint: 'https://api.groq.com/openai/v1/chat/completions',
      apiKey: groqKey,
      models,
    };
  }

  const qwenKey = cleanEnv(process.env.QWEN_API_KEY) || cleanEnv(process.env.DASHSCOPE_API_KEY);
  if (qwenKey) {
    const configured = cleanEnv(process.env.QWEN_CLOUD_MODEL);
    const defaults = ['qwen-plus', 'qwen3-32b', 'qwen-turbo'];
    const models = configured
      ? [configured, ...defaults.filter((m) => m !== configured)]
      : defaults;
    return {
      providerId: 'dashscope',
      endpoint: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions',
      apiKey: qwenKey,
      models,
    };
  }

  const openRouterKey = cleanEnv(process.env.OPENROUTER_API_KEY);
  if (openRouterKey) {
    const configured = cleanEnv(process.env.OPENROUTER_MODEL);
    const defaults = ['qwen/qwen3-32b', 'qwen/qwen-2.5-72b-instruct'];
    const models = configured
      ? [configured, ...defaults.filter((m) => m !== configured)]
      : defaults;
    return {
      providerId: 'openrouter',
      endpoint: 'https://openrouter.ai/api/v1/chat/completions',
      apiKey: openRouterKey,
      models,
      extraHeaders: {
        'HTTP-Referer': 'https://chudichthuvien.vercel.app',
        'X-Title': 'Chu Dich Thu Vien',
      },
    };
  }

  const customUrl = cleanEnv(process.env.AI_API_BASE_URL);
  const customKey = cleanEnv(process.env.AI_API_KEY);
  if (customUrl && customKey) {
    return {
      providerId: 'custom',
      endpoint: `${customUrl.replace(/\/+$/, '')}/chat/completions`,
      apiKey: customKey,
      models: [cleanEnv(process.env.AI_MODEL) || 'qwen-plus'],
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
        providerId: 'custom',
        endpoint: `${devByokUrl.replace(/\/+$/, '')}/chat/completions`,
        apiKey: devByokKey,
        models: [devByokModel || 'qwen-plus'],
      };
    }

    const ollamaUrl = cleanEnv(process.env.OLLAMA_BASE_URL);
    if (ollamaUrl && process.env.ENABLE_LOCAL_OLLAMA === 'true') {
      return {
        providerId: 'ollama',
        endpoint: `${ollamaUrl.replace(/\/+$/, '')}/v1/chat/completions`,
        apiKey: 'ollama',
        models: [cleanEnv(process.env.OLLAMA_CHAT_MODEL) || 'qwen3:8b'],
      };
    }
  }

  return null;
}

async function fetchUpstreamWithCascade(
  provider: UpstreamProvider,
  basePayload: {
    temperature: number;
    max_tokens: number;
    messages: Array<{ role: 'system' | 'user'; content: string }>;
  },
): Promise<Response | null> {
  for (const model of provider.models) {
    const isQwen3 = model.toLowerCase().includes('qwen3');
    const isGptOss = model.toLowerCase().includes('gpt-oss');

    const payload: Record<string, unknown> = {
      model,
      stream: true,
      temperature: basePayload.temperature,
      max_tokens: basePayload.max_tokens,
      messages: basePayload.messages,
    };

    // Disable slow hidden reasoning burn on Groq Qwen3 / GPT-OSS so 100% of token budget
    // goes directly into complete, fast Vietnamese Markdown without mid-sentence truncation.
    if (provider.providerId === 'groq' && isQwen3) {
      payload.reasoning_effort = 'none';
    } else if (provider.providerId === 'groq' && isGptOss) {
      payload.reasoning_effort = 'low';
    }

    const maxAttempts = 2;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const upstream = await fetch(provider.endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${provider.apiKey}`,
            ...(provider.extraHeaders ?? {}),
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(34_000),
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
        // Try next model in cascade on 400/404/429/5xx
        break;
      } catch {
        if (attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 350));
          continue;
        }
        break;
      }
    }
  }
  return null;
}

/**
 * Neutral Server-Side Interpretation Proxy (`POST /api/interpretation/stream`).
 *
 * Guarantees:
 * - Preserves full Markdown structure & line breaks in prompts (`sanitizeServerPromptText`).
 * - Supports up to 64 KB structured Vietnamese context + RAG payloads without false 413 rejects.
 * - Disables Qwen3 hidden thinking burn on Groq & strips any `<think>` tags via `ThinkTagStreamParser`.
 * - Automatic model cascade + retry across configured upstream models.
 * - Protected by Sliding-Window Rate Limiter, CSRF Origin check, and `no-store` CDN headers.
 * - Graceful fallback: if no provider key is configured or upstream is unavailable, responds HTTP 200
 *   with `{ ok: true, mode: "deterministic_fallback" }`.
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

  const parsed = await readBoundedJsonBody(req, res, 128 * 1024);
  if (!parsed.ok) return;

  const systemPrompt = sanitizeServerPromptText(parsed.body.systemPrompt, 14000);
  const userPromptRaw = sanitizeServerPromptText(parsed.body.userPrompt, 36000);
  const rawQuestion = sanitizeServerString(parsed.body.question, 1000);
  const mode = sanitizeServerString(parsed.body.mode, 64);
  const annualDomainKey = sanitizeServerString(parsed.body.annualDomainKey, 32);
  const qaTopic = sanitizeServerString(parsed.body.qaTopic, 40);
  const qaQuestionType = sanitizeServerString(parsed.body.qaQuestionType, 40);
  const qaHorizon = sanitizeServerString(parsed.body.qaHorizon, 40);
  const sectionFocus = sanitizeServerString(parsed.body.sectionFocus, 80);
  const defaultTokensForMode =
    mode === 'chart_overview' || mode === 'full_chart_synthesis' || mode === 'unabridged_deep'
      ? 5600
      : 4400;
  const maxTokensRaw = Number(parsed.body.maxTokens);
  const maxTokens = Number.isFinite(maxTokensRaw)
    ? Math.max(600, Math.min(8192, Math.round(maxTokensRaw)))
    : defaultTokensForMode;

  // Bounded live chart snapshot & multi-turn session history (max 6 turns)
  const rawHistory = Array.isArray(parsed.body.conversationHistory)
    ? parsed.body.conversationHistory.slice(-6)
    : [];
  const historyLines = rawHistory
    .map((item: unknown) => {
      if (!item || typeof item !== 'object') return '';
      const rec = item as Record<string, unknown>;
      const role = rec.role === 'assistant' ? 'Cố vấn' : 'Người hỏi';
      const text = sanitizeServerString(rec.text, 280);
      const yr = Number(rec.resolvedYear);
      const yrTag = Number.isInteger(yr) && yr >= 1900 && yr <= 2100 ? ` [Năm ${yr}]` : '';
      return text ? `- ${role}${yrTag}: ${text}` : '';
    })
    .filter(Boolean);

  const snapshotObj =
    parsed.body.chartSnapshot && typeof parsed.body.chartSnapshot === 'object'
      ? (parsed.body.chartSnapshot as Record<string, unknown>)
      : null;
  const snapshotLines: string[] = [];
  if (snapshotObj) {
    const viewYear = Number(snapshotObj.viewYear);
    const overallScore = Number(snapshotObj.overallScore);
    const focusedPalaceName = sanitizeServerString(snapshotObj.focusedPalaceName, 40);
    if (Number.isInteger(viewYear) && viewYear >= 1900 && viewYear <= 2100) {
      snapshotLines.push(`- Năm/Tháng xem live: ${viewYear} (${sanitizeServerString(snapshotObj.viewYearStemBranch, 24)}) · Tháng ${Number(snapshotObj.viewLunarMonth) || 1} ÂL`);
    }
    if (focusedPalaceName) {
      snapshotLines.push(`- Cung đang mở: ${focusedPalaceName}`);
    }
    if (Number.isFinite(overallScore)) {
      snapshotLines.push(`- Tổng điểm lá số xác định: ${Math.round(overallScore)}/100 (${sanitizeServerString(snapshotObj.overallTier, 40)})`);
    }
  }

  const enrichedSections = [userPromptRaw];
  if (snapshotLines.length > 0 && !userPromptRaw.includes('[BẢNG ĐIỂM LÁ SỐ')) {
    enrichedSections.push(`[TRẠNG THÁI LIVE]\n${snapshotLines.join('\n')}`);
  }
  if (historyLines.length > 0 && !userPromptRaw.includes('[MẠCH HỘI THOẠI')) {
    enrichedSections.push(`[MẠCH HỘI THOẠI GẦN ĐÂY]\n${historyLines.join('\n')}`);
  }
  if (sectionFocus) {
    enrichedSections.push(
      `TRỌNG TÂM PHẦN ĐANG LUẬN (MULTI-SECTION PROGRESSIVE MODE): Tập trung đào sâu trọn vẹn mục "${sectionFocus}" với 100% sao liên quan, không cắt ngắn giữa chừng và không lặp lại nội dung của các phần khác.`,
    );
  }
  if (rawQuestion && !userPromptRaw.includes(rawQuestion)) {
    enrichedSections.push(`CÂU HỎI CỤ THỂ:\n${rawQuestion}`);
  }
  const userPrompt = enrichedSections.filter(Boolean).join('\n\n');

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
    {
      topic: qaTopic || undefined,
      questionType: qaQuestionType || undefined,
      horizon: qaHorizon || undefined,
    },
  );

  try {
    const upstream = await fetchUpstreamWithCascade(provider, {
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
    res.setHeader('X-Accel-Buffering', 'no');

    const reader = upstream.body.getReader();
    const decoder = new TextDecoder();
    const thinkParser = new ThinkTagStreamParser();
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
          const rawDelta = parsedChunk.choices?.[0]?.delta?.content;
          if (typeof rawDelta === 'string' && rawDelta.length > 0) {
            const { contentDelta } = thinkParser.push(rawDelta);
            if (contentDelta.length > 0) {
              res.write(`data: ${JSON.stringify({ delta: contentDelta })}\n\n`);
            }
          }
        } catch {
          // ignore partial SSE JSON fragments
        }
      }
    }

    const flushed = thinkParser.flush();
    if (flushed.contentDelta.length > 0 && !res.writableEnded) {
      res.write(`data: ${JSON.stringify({ delta: flushed.contentDelta })}\n\n`);
    }

    if (!res.writableEnded) {
      res.write('data: [DONE]\n\n');
      res.end();
    }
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

import type { IncomingMessage, ServerResponse } from 'node:http';
import { isOllamaHttpEnabled, isRemoteAiEnabled } from '../../src/config/features.js';
import {
  isRunningOnVercel,
  resolveCloudAiConfig,
  streamCloudQwen,
} from '../../src/lib/ai/cloudProvider.js';
import {
  getSystemPromptForMode,
  type UnifiedAiModuleMode,
} from '../../src/lib/ai/modulePrompts.js';
import { sanitizeAiDisplayMarkdown } from '../../src/lib/ai/outputSanitizer.js';
import { ThinkTagStreamParser } from '../../src/lib/ai/thinkParser.js';

interface ModuleAiPayload {
  mode: UnifiedAiModuleMode;
  contextMarkdown: string;
  userRequest: string;
  model?: string;
  maxTokens?: number;
}

async function readJsonBody(req: IncomingMessage & { body?: unknown }): Promise<unknown> {
  if (req.body !== undefined) return req.body;
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : undefined;
}

function writeSse(res: ServerResponse, event: Record<string, unknown>) {
  if (res.writableEnded) return;
  res.write(`data: ${JSON.stringify(event)}\n\n`);
}

function getOllamaCandidates(rawUrl: string): string[] {
  const cleaned = rawUrl.replace(/\/+$/, '');
  return cleaned.includes('localhost') ? [cleaned.replace('localhost', '127.0.0.1'), cleaned] : [cleaned];
}

async function streamLocalOllama(params: {
  baseUrl: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  maxTokens: number;
  signal: AbortSignal;
  res: ServerResponse;
}): Promise<{ ok: boolean; model: string; content: string; error?: string }> {
  let lastError = '';
  for (const url of getOllamaCandidates(params.baseUrl)) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 45_000);
    const onAbort = () => ctrl.abort();
    params.signal.addEventListener('abort', onAbort, { once: true });

    try {
      const resp = await fetch(`${url}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl.signal,
        body: JSON.stringify({
          model: params.model,
          stream: true,
          think: false,
          keep_alive: process.env.OLLAMA_KEEP_ALIVE || '15m',
          messages: [
            { role: 'system', content: params.systemPrompt },
            { role: 'user', content: params.userPrompt },
          ],
          options: {
            num_ctx: Number(process.env.OLLAMA_NUM_CTX) || 8192,
            num_predict: params.maxTokens,
            temperature: 0.55,
            top_p: 0.9,
          },
        }),
      });
      clearTimeout(timer);
      if (!resp.ok || !resp.body) {
        lastError = `Ollama HTTP ${resp.status}`;
        continue;
      }

      writeSse(params.res, { type: 'meta', model: params.model, engine: 'local-ollama' });

      const reader = resp.body.getReader();
      const decoder = new TextDecoder('utf-8');
      const parser = new ThinkTagStreamParser();
      let buf = '';
      let fullContent = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop() ?? '';
        for (const raw of lines) {
          const t = raw.trim();
          if (!t) continue;
          try {
            const parsed = JSON.parse(t) as {
              message?: { content?: string };
              error?: string;
            };
            if (parsed.error) return { ok: false, model: params.model, content: '', error: parsed.error };
            if (parsed.message?.content) {
              const { contentDelta } = parser.push(parsed.message.content);
              if (contentDelta) {
                fullContent += contentDelta;
                writeSse(params.res, { type: 'delta', delta: contentDelta });
              }
            }
          } catch {
            // ignore partial line
          }
        }
      }
      const tail = parser.flush();
      if (tail.contentDelta) {
        fullContent += tail.contentDelta;
        writeSse(params.res, { type: 'delta', delta: tail.contentDelta });
      }
      if (fullContent.trim()) {
        return { ok: true, model: params.model, content: fullContent };
      }
      lastError = 'Mô hình trả về nội dung rỗng.';
    } catch (err) {
      if (params.signal.aborted) throw err;
      lastError = err instanceof Error ? err.message : 'Kết nối Ollama gián đoạn';
    } finally {
      clearTimeout(timer);
      params.signal.removeEventListener('abort', onAbort);
    }
  }
  return { ok: false, model: params.model, content: '', error: lastError };
}

export default async function moduleAiHandler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse,
) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  if (!isRemoteAiEnabled() && !isOllamaHttpEnabled()) {
    res.statusCode = 403;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        code: 'REMOTE_AI_DISABLED',
        error: 'Chế độ AI máy chủ đang bị tắt theo cấu hình môi trường.',
      }),
    );
    return;
  }

  let payload: ModuleAiPayload;
  try {
    payload = (await readJsonBody(req)) as ModuleAiPayload;
  } catch {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Dữ liệu JSON gửi lên không hợp lệ.' }));
    return;
  }

  if (!payload?.mode || !payload?.contextMarkdown?.trim()) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Thiếu dữ liệu ngữ cảnh để AI luận giải.' }));
    return;
  }

  req.socket?.setTimeout(0);
  res.socket?.setTimeout(0);
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const abortController = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) abortController.abort();
  });

  const startedAt = Date.now();
  const systemPrompt = getSystemPromptForMode(payload.mode);
  const userPrompt = `${payload.contextMarkdown.trim()}\n\nYÊU CẦU CỤ THỂ:\n${payload.userRequest?.trim() || 'Hãy luận giải chi tiết, ngọn ngành, dễ hiểu và kết thúc trọn vẹn.'}`;
  const maxTokens = Math.min(6000, Math.max(2400, payload.maxTokens ?? 4096));

  const onVercel = isRunningOnVercel();
  const cloudConfig = isRemoteAiEnabled() ? resolveCloudAiConfig(req) : null;
  const ollamaBaseUrl = (process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace(/\/+$/, '');
  const ollamaModel = (payload.model || process.env.OLLAMA_CHAT_MODEL || 'qwen3:8b').trim();

  try {
    let result: { ok: boolean; model: string; content: string; error?: string } = {
      ok: false,
      model: '',
      content: '',
      error: 'Chưa có nhà cung cấp AI nào được kích hoạt.',
    };

    // Prioritize Cloud AI whenever configured (Vercel production + .env.local GROQ_API_KEY / QWEN_API_KEY / BYOK)
    if (cloudConfig) {
      const c = await streamCloudQwen({
        config: cloudConfig,
        preferredModel: payload.model,
        systemPrompt,
        userPrompt,
        enableThinking: false,
        temperature: 0.55,
        maxTokens,
        signal: abortController.signal,
        onMeta: (model, label) => {
          writeSse(res, { type: 'meta', model: `${model} (${label})`, engine: 'cloud-ai' });
        },
        onDelta: (delta) => writeSse(res, { type: 'delta', delta }),
      });
      result = { ok: c.ok, model: c.model, content: c.content, error: c.error };
    }

    // Fallback to local Ollama if Cloud AI failed or isn't configured (non-Vercel only)
    if (!result.ok && isOllamaHttpEnabled() && !(onVercel && /localhost|127\.0\.0\.1/.test(ollamaBaseUrl))) {
      const l = await streamLocalOllama({
        baseUrl: ollamaBaseUrl,
        model: ollamaModel,
        systemPrompt,
        userPrompt,
        maxTokens,
        signal: abortController.signal,
        res,
      });
      if (l.ok) result = l;
      else if (!result.error || result.error.includes('Chưa có nhà cung cấp')) result.error = l.error;
    }

    if (result.ok && result.content.trim()) {
      const clean = sanitizeAiDisplayMarkdown(result.content);
      writeSse(res, {
        type: 'final',
        content: clean,
        durationMs: Date.now() - startedAt,
      });
      writeSse(res, { type: 'done', durationMs: Date.now() - startedAt });
      res.end();
      return;
    }

    writeSse(res, {
      type: 'error',
      message:
        result.error ||
        'Không thể kết nối dịch vụ AI lúc này. Vui lòng kiểm tra cấu hình khóa AI hoặc bấm Thử lại.',
    });
    res.end();
  } catch (err) {
    if (!abortController.signal.aborted && !res.writableEnded) {
      writeSse(res, {
        type: 'error',
        message: err instanceof Error ? err.message : 'Luồng luận giải AI gặp sự cố.',
      });
    }
    if (!res.writableEnded) res.end();
  }
}


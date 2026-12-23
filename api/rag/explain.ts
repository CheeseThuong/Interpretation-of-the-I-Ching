import type { IncomingMessage, ServerResponse } from 'node:http';
import { enforceApiSecurityGuard, sendSecureJson } from '../_lib/securityGuard.js';
import { isOllamaHttpEnabled, isRemoteAiEnabled } from '../../src/config/features.js';
import { getRagDocumentById } from '../../src/lib/rag/retriever.js';
import { ThinkTagStreamParser } from '../../src/lib/ai/thinkParser.js';
import {
  isRunningOnVercel,
  resolveCloudAiConfig,
  streamCloudQwen,
} from '../../src/lib/ai/cloudProvider.js';
import { sanitizeAiDisplayMarkdown } from '../../src/lib/ai/outputSanitizer.js';

interface CachedExplanation {
  documentId: string;
  mode: 'translate' | 'explain';
  model: string;
  engine: 'cloud-ai' | 'local-ollama';
  generatedAt: string;
  aiGenerated: true;
  reviewStatus: 'unreviewed_ai_output';
  content: string;
  ttftMs: number;
  latencyMs: number;
  sourcePath: string;
  sourceCommit: string;
  evidenceRole: string;
}

const EXPLAIN_CACHE = new Map<string, CachedExplanation>();
const CACHE_MAX = 80;

async function readJsonBody(req: IncomingMessage & { body?: unknown }): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') return req.body as Record<string, unknown>;
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
}

async function runLocalOllamaExplain(params: {
  baseUrl: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  signal: AbortSignal;
}): Promise<{ ok: boolean; model: string; content: string; ttftMs: number; error?: string }> {
  const startedAt = Date.now();
  let ollamaResp: Response;
  try {
    ollamaResp = await fetch(`${params.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: params.signal,
      body: JSON.stringify({
        model: params.model,
        stream: true,
        think: true,
        keep_alive: process.env.OLLAMA_KEEP_ALIVE || '10m',
        messages: [
          { role: 'system', content: params.systemPrompt },
          { role: 'user', content: params.userPrompt },
        ],
        options: {
          temperature: 0.35,
          num_ctx: 6144,
          num_predict: 6144,
        },
      }),
    });
  } catch (err) {
    return {
      ok: false,
      model: params.model,
      content: '',
      ttftMs: 0,
      error: err instanceof Error ? err.message : String(err),
    };
  }

  if (!ollamaResp.ok || !ollamaResp.body) {
    const errBody = await ollamaResp.text().catch(() => '');
    return {
      ok: false,
      model: params.model,
      content: '',
      ttftMs: 0,
      error: `Ollama HTTP ${ollamaResp.status}${errBody ? `: ${errBody.slice(0, 140)}` : ''}`,
    };
  }

  let ttftMs = 0;
  let rawContent = '';
  const parser = new ThinkTagStreamParser();
  const reader = ollamaResp.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let lineBuf = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    if (!ttftMs) ttftMs = Date.now() - startedAt;
    lineBuf += decoder.decode(value, { stream: true });
    const lines = lineBuf.split('\n');
    lineBuf = lines.pop() ?? '';
    for (const rawLine of lines) {
      const trimmed = rawLine.trim();
      if (!trimmed) continue;
      try {
        const parsed = JSON.parse(trimmed) as {
          message?: { content?: string; thinking?: string };
          error?: string;
        };
        if (parsed.error) {
          return { ok: false, model: params.model, content: '', ttftMs, error: parsed.error };
        }
        if (parsed.message?.content) {
          const { contentDelta } = parser.push(parsed.message.content);
          if (contentDelta) rawContent += contentDelta;
        }
      } catch {
        // ignore partial JSON line
      }
    }
  }
  const tail = parser.flush();
  if (tail.contentDelta) rawContent += tail.contentDelta;

  const content = rawContent.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  if (!content) {
    return { ok: false, model: params.model, content: '', ttftMs, error: 'Qwen trả về nội dung rỗng' };
  }
  return { ok: true, model: params.model, content, ttftMs };
}

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse,
) {
  const guard = await enforceApiSecurityGuard(req, res, {
    namespace: 'rag_explain',
    tier: 'write',
  });
  if (!guard.ok) return;

  if (req.method !== 'POST') {
    sendSecureJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  if (!isRemoteAiEnabled() && !isOllamaHttpEnabled()) {
    res.statusCode = 403;
    res.end(
      JSON.stringify({
        code: 'REMOTE_AI_DISABLED',
        error:
          'Tuyến HTTP dịch/giải cổ thư qua API ngoài đã tắt mặc định theo chuẩn V5 Zero Remote API. Vui lòng dùng Local Qwen chạy trực tiếp trên trình duyệt.',
      }),
    );
    return;
  }

  try {
    const body = await readJsonBody(req);
    const documentId = typeof body.documentId === 'string' ? body.documentId.trim() : '';
    const mode = body.mode === 'translate' ? 'translate' : 'explain';
    const question = typeof body.question === 'string' ? body.question.trim() : '';
    const requestedModel = typeof body.model === 'string' && body.model.trim() ? body.model.trim() : undefined;
    const localModel = requestedModel || process.env.OLLAMA_CHAT_MODEL || 'qwen3:4b';
    const baseUrl = (process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace(/\/+$/, '');

    if (!documentId) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: 'Thiếu mã tài liệu (documentId).' }));
      return;
    }

    const detail = await getRagDocumentById(documentId);
    if (!detail) {
      res.statusCode = 404;
      res.end(JSON.stringify({ error: `Không tìm thấy tài liệu ${documentId}.` }));
      return;
    }

    const onVercel = isRunningOnVercel();
    const cloudConfig = resolveCloudAiConfig(req);
    const cacheKey = `${documentId}:${mode}:${cloudConfig?.provider || 'local'}:${requestedModel || 'default'}:${question.toLowerCase()}`;
    const hit = EXPLAIN_CACHE.get(cacheKey);
    if (hit) {
      res.statusCode = 200;
      res.end(JSON.stringify({ ...hit, cached: true }));
      return;
    }

    const { document: doc } = detail;
    const excerpt = doc.original_text.slice(0, 1800);
    const systemPrompt =
      'Bạn là học giả Hán Nôm và triết học phương Đông tại Chu Dịch Thư Viện. Trả lời bằng tiếng Việt trong sáng, giải thích ngọn ngành và dễ hiểu cho người đọc phổ thông. Tuyệt đối KHÔNG in các mã hệ thống, nhãn [ID:...], (DIRECT_RULE_SOURCE), [Dữ kiện...] hay tên model AI. Không bịa đặt chi tiết ngoài văn bản gốc và kết thúc trọn vẹn câu chữ.';

    const userPrompt =
      mode === 'translate'
        ? `Hãy phiên âm Hán Việt, dịch nghĩa tiếng Việt sáng rõ và giải thích ngắn gọn các điển cố/khái niệm khó hiểu trong đoạn cổ văn sau:\n\nBộ sách: ${doc.collection_vi}\nTiêu đề: ${doc.work_title_original}${doc.author_original ? `\nTác giả: ${doc.author_original}` : ''}\nNguyên văn:\n${excerpt}`
        : `Hãy giải thích ngọn ngành ý nghĩa triết lý, bối cảnh văn hóa và giá trị ứng dụng đời sống của đoạn cổ văn sau${question ? ` — tập trung trả lời: ${question}` : ''}:\n\nBộ sách: ${doc.collection_vi}\nTiêu đề: ${doc.work_title_original}${doc.author_original ? `\nTác giả: ${doc.author_original}` : ''}\nNguyên văn:\n${excerpt}`;

    const startedAt = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), onVercel ? 55_000 : 150_000);
    req.on('close', () => {
      if (!res.writableEnded) controller.abort();
    });

    const preferCloudFirst = Boolean(cloudConfig);
    let finalRes: { ok: boolean; model: string; engine: 'cloud-ai' | 'local-ollama'; content: string; ttftMs: number; error?: string } = {
      ok: false,
      model: localModel,
      engine: 'local-ollama',
      content: '',
      ttftMs: 0,
    };

    try {
      if (preferCloudFirst && cloudConfig) {
        const c = await streamCloudQwen({
          config: cloudConfig,
          preferredModel: requestedModel,
          systemPrompt,
          userPrompt,
          enableThinking: false,
          temperature: 0.45,
          maxTokens: 3200,
          signal: controller.signal,
        });
        if (c.ok) {
          finalRes = {
            ok: true,
            model: `${c.model} (${cloudConfig.label})`,
            engine: 'cloud-ai',
            content: sanitizeAiDisplayMarkdown(c.content),
            ttftMs: c.ttftMs,
          };
        } else {
          finalRes = { ok: false, model: c.model, engine: 'cloud-ai', content: '', ttftMs: 0, error: c.error };
        }
      }

      if (!finalRes.ok && !(onVercel && /localhost|127\.0\.0\.1/.test(baseUrl))) {
        const l = await runLocalOllamaExplain({
          baseUrl,
          model: localModel,
          systemPrompt,
          userPrompt,
          signal: controller.signal,
        });
        if (l.ok) {
          finalRes = { ok: true, model: l.model, engine: 'local-ollama', content: l.content, ttftMs: l.ttftMs };
        } else if (!finalRes.error) {
          finalRes = { ok: false, model: l.model, engine: 'local-ollama', content: '', ttftMs: 0, error: l.error };
        }
      }

      if (!finalRes.ok && !preferCloudFirst && cloudConfig) {
        const c = await streamCloudQwen({
          config: cloudConfig,
          preferredModel: requestedModel,
          systemPrompt,
          userPrompt,
          enableThinking: false,
          temperature: 0.35,
          maxTokens: 1600,
          signal: controller.signal,
        });
        if (c.ok) {
          finalRes = { ok: true, model: `${c.model} (${cloudConfig.label})`, engine: 'cloud-ai', content: c.content, ttftMs: c.ttftMs };
        } else {
          finalRes.error = c.error;
        }
      }
    } finally {
      clearTimeout(timer);
    }

    if (!finalRes.ok || !finalRes.content) {
      res.statusCode = 502;
      res.end(
        JSON.stringify({
          error: onVercel
            ? `Chưa kết nối được Cloud Qwen AI trên Vercel (${finalRes.error || 'thiếu GROQ_API_KEY / QWEN_API_KEY'}). Hãy mở "Cấu hình AI" trên thanh điều hướng để nhập khóa hoặc thêm biến môi trường trên Vercel.`
            : `Không thể gọi Qwen AI (${finalRes.error || 'offline'}).`,
        }),
      );
      return;
    }

    const entry: CachedExplanation = {
      documentId,
      mode,
      model: finalRes.model,
      engine: finalRes.engine,
      generatedAt: new Date().toISOString(),
      aiGenerated: true,
      reviewStatus: 'unreviewed_ai_output',
      content: finalRes.content,
      ttftMs: finalRes.ttftMs,
      latencyMs: Date.now() - startedAt,
      sourcePath: doc.source_path,
      sourceCommit: doc.source_commit,
      evidenceRole: doc.evidence_role,
    };
    EXPLAIN_CACHE.set(cacheKey, entry);
    if (EXPLAIN_CACHE.size > CACHE_MAX) {
      const oldest = EXPLAIN_CACHE.keys().next().value;
      if (oldest) EXPLAIN_CACHE.delete(oldest);
    }

    res.statusCode = 200;
    res.end(JSON.stringify({ ...entry, cached: false }));
  } catch (err) {
    res.statusCode = 502;
    res.end(
      JSON.stringify({
        error: `Lỗi xử lý Qwen AI: ${err instanceof Error ? err.message : String(err)}`,
      }),
    );
  }
}

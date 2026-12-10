import type { IncomingMessage, ServerResponse } from 'node:http';
import { getRagDocumentById } from '../../src/lib/rag/retriever.ts';

interface CachedExplanation {
  documentId: string;
  mode: 'translate' | 'explain';
  model: string;
  generatedAt: string;
  aiGenerated: true;
  reviewStatus: 'unreviewed_ai_output';
  content: string;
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

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse,
) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  try {
    const body = await readJsonBody(req);
    const documentId = typeof body.documentId === 'string' ? body.documentId.trim() : '';
    const mode = body.mode === 'translate' ? 'translate' : 'explain';
    const question = typeof body.question === 'string' ? body.question.trim() : '';
    const model =
      (typeof body.model === 'string' && body.model.trim()) ||
      process.env.OLLAMA_CHAT_MODEL ||
      'qwen3:4b';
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

    const cacheKey = `${documentId}:${mode}:${model}:${question.toLowerCase()}`;
    const hit = EXPLAIN_CACHE.get(cacheKey);
    if (hit) {
      res.statusCode = 200;
      res.end(JSON.stringify({ ...hit, cached: true }));
      return;
    }

    const { document: doc } = detail;
    const excerpt = doc.original_text.slice(0, 1400);
    const systemPrompt =
      'Bạn là học giả Hán Nôm và triết học phương Đông tại Chu Dịch Thư Viện. Trả lời bằng tiếng Việt học thuật, rõ ràng, trung thực với nguyên văn Hán tự. Không bịa đặt chi tiết ngoài văn bản. Không khẳng định bản dịch là bản dịch chính thức đã kiểm duyệt.';

    const userPrompt =
      mode === 'translate'
        ? `Hãy phiên âm Hán Việt ngắn gọn và dịch nghĩa tiếng Việt đoạn cổ văn sau (giữ nguyên tinh thần nguyên tác):\n\nBộ sách: ${doc.collection_vi}\nTiêu đề: ${doc.work_title_original}${doc.author_original ? `\nTác giả: ${doc.author_original}` : ''}\nVai trò nguồn: ${doc.evidence_role}\nNguyên văn:\n${excerpt}`
        : `Hãy giải thích ý nghĩa triết lý, bối cảnh văn hóa và giá trị tham khảo của đoạn cổ văn sau${question ? ` (tập trung trả lời: ${question})` : ''}:\n\nBộ sách: ${doc.collection_vi}\nTiêu đề: ${doc.work_title_original}${doc.author_original ? `\nTác giả: ${doc.author_original}` : ''}\nVai trò nguồn: ${doc.evidence_role}\nNguyên văn:\n${excerpt}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 90000);
    let ollamaResp: Response;
    try {
      ollamaResp = await fetch(`${baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          stream: false,
          think: false,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          options: { temperature: 0.35, num_ctx: 4096 },
        }),
      });
    } finally {
      clearTimeout(timer);
    }

    if (!ollamaResp.ok) {
      res.statusCode = 502;
      res.end(
        JSON.stringify({
          error: `Không thể gọi Qwen cục bộ tại ${baseUrl} (HTTP ${ollamaResp.status}).`,
        }),
      );
      return;
    }

    const payload = (await ollamaResp.json()) as { message?: { content?: string } };
    const content = (payload.message?.content ?? '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    if (!content) {
      res.statusCode = 502;
      res.end(JSON.stringify({ error: 'Qwen trả về nội dung rỗng.' }));
      return;
    }

    const entry: CachedExplanation = {
      documentId,
      mode,
      model,
      generatedAt: new Date().toISOString(),
      aiGenerated: true,
      reviewStatus: 'unreviewed_ai_output',
      content,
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
        error: `Lỗi kết nối Qwen AI cục bộ: ${err instanceof Error ? err.message : String(err)}`,
      }),
    );
  }
}

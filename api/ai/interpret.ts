import type { IncomingMessage, ServerResponse } from 'node:http';
import { retrieveForHexagramReading } from '../../src/lib/rag/retriever.js';
import {
  buildInterpretUserPrompt,
  ICHING_OLLAMA_SYSTEM_PROMPT,
} from '../../src/lib/ai/ichingPrompt.js';
import { ThinkTagStreamParser } from '../../src/lib/ai/thinkParser.js';
import type { InterpretHexagramPayload, InterpretStreamEvent } from '../../src/types/rag.js';

interface OllamaStreamChunk {
  model?: string;
  message?: {
    role?: string;
    content?: string;
    thinking?: string;
  };
  done?: boolean;
  total_duration?: number;
  eval_count?: number;
  error?: string;
}

async function readRequestBody(req: IncomingMessage & { body?: unknown }): Promise<unknown> {
  if (req.body !== undefined) return req.body;
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return undefined;
  return JSON.parse(raw);
}

function writeSseEvent(res: ServerResponse, event: InterpretStreamEvent) {
  if (res.writableEnded) return;
  res.write(`data: ${JSON.stringify(event)}\n\n`);
}

export default async function interpretHandler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse,
) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  let payload: InterpretHexagramPayload;
  try {
    payload = (await readRequestBody(req)) as InterpretHexagramPayload;
  } catch {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'JSON body không hợp lệ.' }));
    return;
  }

  if (!payload?.question?.trim() || !payload?.primaryHexagram?.no || !payload?.primaryHexagram?.name) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Thiếu câu hỏi hoặc thông tin Quẻ Chủ.' }));
    return;
  }

  const baseUrl = (process.env.OLLAMA_BASE_URL || 'http://localhost:11434').replace(/\/+$/, '');
  const selectedModel = (payload.model || process.env.OLLAMA_CHAT_MODEL || 'qwen3:8b').trim();
  const embedModel = (process.env.OLLAMA_EMBED_MODEL || 'qwen3-embedding:0.6b').trim();
  const numCtx = Number(process.env.OLLAMA_NUM_CTX) || 8192;

  // Open SSE stream immediately so UI gets RAG citations right away
  req.socket?.setTimeout(0);
  res.socket?.setTimeout(0);
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const abortController = new AbortController();
  const keepAliveTimer = setInterval(() => {
    if (!res.writableEnded) {
      res.write(': keepalive\n\n');
    }
  }, 15000);
  res.on('close', () => {
    clearInterval(keepAliveTimer);
    abortController.abort();
  });

  writeSseEvent(res, { type: 'meta', model: selectedModel, numCtx });

  // 1. Retrieve I Ching core + Classical Chinese citations via local RAG
  const { ichingCitations, classicalCitations } = await retrieveForHexagramReading({
    question: payload.question,
    topic: payload.topic,
    primaryHexNo: payload.primaryHexagram.no,
    primaryHexName: payload.primaryHexagram.name,
    primaryChineseName: payload.primaryHexagram.chineseName,
    changedHexNo: payload.changedHexagram?.no,
    changedHexName: payload.changedHexagram?.name,
    movingLines: payload.movingLines,
    topKClassical: 4,
    ollamaBaseUrl: baseUrl,
    ollamaEmbedModel: embedModel,
  });

  writeSseEvent(res, {
    type: 'citations',
    citations: [...classicalCitations, ...ichingCitations],
  });

  // 2. Build structured Neo-Oriental divination prompt
  const userPrompt = buildInterpretUserPrompt(payload, ichingCitations, classicalCitations);

  // 3. Stream from Ollama /api/chat
  const startedAt = Date.now();
  try {
    const ollamaResp = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: abortController.signal,
      body: JSON.stringify({
        model: selectedModel,
        stream: true,
        think: payload.enableThinking ?? false,
        messages: [
          { role: 'system', content: ICHING_OLLAMA_SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
        options: {
          num_ctx: numCtx,
          temperature: 0.65,
          top_p: 0.9,
        },
      }),
    });

    if (!ollamaResp.ok || !ollamaResp.body) {
      const errText = await ollamaResp.text().catch(() => '');
      const isMissingModel = ollamaResp.status === 404 || errText.toLowerCase().includes('not found');
      writeSseEvent(res, {
        type: 'error',
        message: isMissingModel
          ? `Model "${selectedModel}" chưa được cài đặt trên Ollama.`
          : `Ollama trả về lỗi HTTP ${ollamaResp.status}: ${errText || ollamaResp.statusText}`,
        guideLine: isMissingModel
          ? `Chạy lệnh để tải model: ollama pull ${selectedModel}`
          : `Kiểm tra tiến trình Ollama: ollama serve && ollama pull ${selectedModel}`,
      });
      res.end();
      return;
    }

    const reader = ollamaResp.body.getReader();
    const decoder = new TextDecoder('utf-8');
    const thinkParser = new ThinkTagStreamParser();
    let lineBuffer = '';
    let evalCount: number | undefined;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      lineBuffer += decoder.decode(value, { stream: true });

      const lines = lineBuffer.split('\n');
      lineBuffer = lines.pop() ?? '';

      for (const rawLine of lines) {
        const trimmed = rawLine.trim();
        if (!trimmed) continue;

        let parsed: OllamaStreamChunk;
        try {
          parsed = JSON.parse(trimmed) as OllamaStreamChunk;
        } catch {
          continue;
        }

        if (parsed.error) {
          writeSseEvent(res, {
            type: 'error',
            message: parsed.error,
            guideLine: `Kiểm tra model trên Ollama: ollama pull ${selectedModel}`,
          });
          res.end();
          return;
        }

        // Native `message.thinking` field (Ollama >= 0.9 with Qwen3)
        if (parsed.message?.thinking) {
          writeSseEvent(res, { type: 'thinking', delta: parsed.message.thinking });
        }

        // Content stream (may also contain inline <think>...</think> tags)
        if (parsed.message?.content) {
          const { thinkingDelta, contentDelta } = thinkParser.push(parsed.message.content);
          if (thinkingDelta) {
            writeSseEvent(res, { type: 'thinking', delta: thinkingDelta });
          }
          if (contentDelta) {
            writeSseEvent(res, { type: 'delta', delta: contentDelta });
          }
        }

        if (parsed.done) {
          evalCount = parsed.eval_count;
        }
      }
    }

    const flushed = thinkParser.flush();
    if (flushed.thinkingDelta) {
      writeSseEvent(res, { type: 'thinking', delta: flushed.thinkingDelta });
    }
    if (flushed.contentDelta) {
      writeSseEvent(res, { type: 'delta', delta: flushed.contentDelta });
    }

    clearInterval(keepAliveTimer);
    writeSseEvent(res, {
      type: 'done',
      durationMs: Date.now() - startedAt,
      evalCount,
    });
    res.end();
  } catch (err) {
    clearInterval(keepAliveTimer);
    if (abortController.signal.aborted) {
      res.end();
      return;
    }

    // Cloud SSE Fallback on Vercel when localhost Ollama is absent and GROQ_API_KEY is set
    const groqKey = process.env.GROQ_API_KEY;
    if (groqKey) {
      try {
        const cloudResp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${groqKey}`,
          },
          signal: abortController.signal,
          body: JSON.stringify({
            model: 'qwen/qwen3-32b',
            stream: true,
            reasoning_effort: payload.enableThinking ? 'default' : 'none',
            temperature: 0.65,
            max_tokens: 2048,
            messages: [
              { role: 'system', content: ICHING_OLLAMA_SYSTEM_PROMPT },
              { role: 'user', content: userPrompt },
            ],
          }),
        });

        if (cloudResp.ok && cloudResp.body) {
          const reader = cloudResp.body.getReader();
          const decoder = new TextDecoder('utf-8');
          const thinkParser = new ThinkTagStreamParser();
          let sseBuf = '';

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            sseBuf += decoder.decode(value, { stream: true });
            const lines = sseBuf.split('\n');
            sseBuf = lines.pop() ?? '';

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed.startsWith('data: ') || trimmed === 'data: [DONE]') continue;
              try {
                const json = JSON.parse(trimmed.slice(6)) as {
                  choices?: Array<{ delta?: { content?: string; reasoning?: string } }>;
                };
                const deltaObj = json.choices?.[0]?.delta;
                if (deltaObj?.reasoning) {
                  writeSseEvent(res, { type: 'thinking', delta: deltaObj.reasoning });
                }
                if (deltaObj?.content) {
                  const { thinkingDelta, contentDelta } = thinkParser.push(deltaObj.content);
                  if (thinkingDelta) writeSseEvent(res, { type: 'thinking', delta: thinkingDelta });
                  if (contentDelta) writeSseEvent(res, { type: 'delta', delta: contentDelta });
                }
              } catch {
                // skip malformed chunk
              }
            }
          }

          const rest = thinkParser.flush();
          if (rest.thinkingDelta) writeSseEvent(res, { type: 'thinking', delta: rest.thinkingDelta });
          if (rest.contentDelta) writeSseEvent(res, { type: 'delta', delta: rest.contentDelta });
          writeSseEvent(res, { type: 'done', durationMs: Date.now() - startedAt });
          res.end();
          return;
        }
      } catch {
        // fall through to offline resilience message
      }
    }

    const msg = err instanceof Error ? err.message : 'Mất kết nối tới Ollama';
    writeSseEvent(res, {
      type: 'error',
      message: `Không thể kết nối tới Ollama tại ${baseUrl} (${msg}). Bạn vẫn có thể xem đầy đủ Thoán từ, Đại Tượng, Hào từ và bảng Lục Hào ở cột bên trái.`,
      guideLine: `Để bật luận giải AI cục bộ, hãy chạy: ollama serve && ollama pull ${selectedModel}`,
    });
    res.end();
  } finally {
    clearInterval(keepAliveTimer);
  }
}


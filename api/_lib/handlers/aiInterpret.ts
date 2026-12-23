import type { IncomingMessage, ServerResponse } from 'node:http';
import { isOllamaHttpEnabled, isRemoteAiEnabled } from '../../../src/config/features.js';
import { retrieveForHexagramReading } from '../../../src/lib/rag/retriever.js';
import {
  buildInterpretUserPrompt,
  ICHING_OLLAMA_SYSTEM_PROMPT,
} from '../../../src/lib/ai/ichingPrompt.js';
import { ThinkTagStreamParser } from '../../../src/lib/ai/thinkParser.js';
import {
  isRunningOnVercel,
  resolveCloudAiConfig,
  streamCloudQwen,
} from '../../../src/lib/ai/cloudProvider.js';
import { sanitizeAiDisplayMarkdown } from '../../../src/lib/ai/outputSanitizer.js';
import {
  buildAlgorithmicMarkdownReading,
  computeFullAlgorithmicAnalysis,
} from '../../../src/utils/ichingDeterministic.js';
import type { InterpretHexagramPayload, InterpretStreamEvent, RagCitation } from '../../../src/types/rag.js';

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

interface CachedInterpretation {
  model: string;
  engine: 'local-ollama' | 'cloud-ai' | 'algorithmic-rag';
  citations: RagCitation[];
  thinking: string;
  content: string;
  createdAt: number;
}

const INTERPRET_CACHE = new Map<string, CachedInterpretation>();
const INTERPRET_CACHE_MAX = 60;
const INTERPRET_CACHE_TTL_MS = 15 * 60 * 1000;

function makeInterpretCacheKey(payload: InterpretHexagramPayload, model: string): string {
  return JSON.stringify({
    q: payload.question.trim().toLowerCase(),
    t: payload.topic,
    n: (payload.notes ?? '').trim().toLowerCase(),
    p: payload.primaryHexagram.no,
    c: payload.changedHexagram?.no ?? 0,
    m: [...(payload.movingLines ?? [])].sort((a, b) => a - b),
    ds: payload.dayStem ?? '',
    model,
    think: Boolean(payload.enableThinking),
  });
}

function saveInterpretCache(key: string, entry: CachedInterpretation) {
  if (!entry.content.trim()) return;
  INTERPRET_CACHE.set(key, entry);
  if (INTERPRET_CACHE.size > INTERPRET_CACHE_MAX) {
    const oldest = INTERPRET_CACHE.keys().next().value;
    if (oldest) INTERPRET_CACHE.delete(oldest);
  }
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

function getOllamaCandidates(rawUrl: string): string[] {
  const cleaned = rawUrl.replace(/\/+$/, '');
  if (cleaned.includes('localhost')) {
    return [cleaned.replace('localhost', '127.0.0.1'), cleaned];
  }
  return [cleaned];
}

async function tryStreamLocalOllama(params: {
  baseUrl: string;
  model: string;
  numCtx: number;
  keepAlive: string;
  enableThinking: boolean;
  userPrompt: string;
  signal: AbortSignal;
  res: ServerResponse;
}): Promise<{
  ok: boolean;
  model: string;
  evalCount?: number;
  thinking: string;
  content: string;
  errorMessage?: string;
}> {
  const isCloudModelSlug =
    params.model.startsWith('qwen/qwen3-') ||
    params.model.startsWith('openai/') ||
    params.model.startsWith('llama-3.3-');
  const localModelName = isCloudModelSlug
    ? process.env.OLLAMA_CHAT_MODEL || 'qwen3:8b'
    : params.model;

  let lastErrorMessage = '';

  for (const candidateUrl of getOllamaCandidates(params.baseUrl)) {
    // Allow 45s for cold VRAM model loading (e.g. 5-17GB Qwen weights) before failing connect
    const connectCtrl = new AbortController();
    const connectTimer = setTimeout(() => connectCtrl.abort(), 45000);
    const onParentAbort = () => connectCtrl.abort();
    params.signal.addEventListener('abort', onParentAbort, { once: true });

    try {
      const ollamaResp = await fetch(`${candidateUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: connectCtrl.signal,
        body: JSON.stringify({
          model: localModelName,
          stream: true,
          think: true,
          keep_alive: params.keepAlive,
          messages: [
            { role: 'system', content: ICHING_OLLAMA_SYSTEM_PROMPT },
            { role: 'user', content: params.userPrompt },
          ],
          options: {
            num_ctx: params.numCtx,
            temperature: 0.65,
            top_p: 0.9,
          },
        }),
      });
      clearTimeout(connectTimer);

      if (!ollamaResp.ok || !ollamaResp.body) {
        const errText = await ollamaResp.text().catch(() => '');
        lastErrorMessage = `Ollama HTTP ${ollamaResp.status}${errText ? `: ${errText}` : ''}`;
        continue;
      }

      writeSseEvent(params.res, {
        type: 'meta',
        model: localModelName,
        numCtx: params.numCtx,
        engine: 'local-ollama',
      });

      const reader = ollamaResp.body.getReader();
      const decoder = new TextDecoder('utf-8');
      const thinkParser = new ThinkTagStreamParser();
      let lineBuffer = '';
      let evalCount: number | undefined;
      let fullThinking = '';
      let fullContent = '';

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
            lastErrorMessage = parsed.error;
            return {
              ok: false,
              model: localModelName,
              thinking: fullThinking,
              content: fullContent,
              errorMessage: parsed.error,
            };
          }

          if (parsed.message?.thinking) {
            fullThinking += parsed.message.thinking;
            if (params.enableThinking) {
              writeSseEvent(params.res, { type: 'thinking', delta: parsed.message.thinking });
            }
          }

          if (parsed.message?.content) {
            const { thinkingDelta, contentDelta } = thinkParser.push(parsed.message.content);
            if (thinkingDelta) {
              fullThinking += thinkingDelta;
              if (params.enableThinking) {
                writeSseEvent(params.res, { type: 'thinking', delta: thinkingDelta });
              }
            }
            if (contentDelta) {
              fullContent += contentDelta;
              writeSseEvent(params.res, { type: 'delta', delta: contentDelta });
            }
          }

          if (parsed.done) {
            evalCount = parsed.eval_count;
          }
        }
      }

      const flushed = thinkParser.flush();
      if (flushed.thinkingDelta) {
        fullThinking += flushed.thinkingDelta;
        writeSseEvent(params.res, { type: 'thinking', delta: flushed.thinkingDelta });
      }
      if (flushed.contentDelta) {
        fullContent += flushed.contentDelta;
        writeSseEvent(params.res, { type: 'delta', delta: flushed.contentDelta });
      }

      return {
        ok: true,
        model: localModelName,
        evalCount,
        thinking: fullThinking,
        content: fullContent,
      };
    } catch (err) {
      if (params.signal.aborted) throw new Error('aborted', { cause: err });
      lastErrorMessage = err instanceof Error ? err.message : 'Kết nối Ollama gián đoạn';
    } finally {
      clearTimeout(connectTimer);
      params.signal.removeEventListener('abort', onParentAbort);
    }
  }
  return {
    ok: false,
    model: localModelName,
    thinking: '',
    content: '',
    errorMessage: lastErrorMessage,
  };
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

  if (!isRemoteAiEnabled() && !isOllamaHttpEnabled()) {
    res.statusCode = 403;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        code: 'REMOTE_AI_DISABLED',
        error:
          'Tuyến HTTP luận giải AI/Ollama cũ đang tắt mặc định theo chuẩn V5 Zero Remote API. Hãy sử dụng Local Qwen trên trình duyệt hoặc bộ phân tích Lục Hào cục bộ.',
      }),
    );
    return;
  }

  let payload: InterpretHexagramPayload & { citationsOnly?: boolean; skipCache?: boolean };
  try {
    payload = (await readRequestBody(req)) as InterpretHexagramPayload & {
      citationsOnly?: boolean;
      skipCache?: boolean;
    };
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

  const baseUrl = (process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace(/\/+$/, '');
  const selectedModel = (payload.model || process.env.OLLAMA_CHAT_MODEL || 'qwen3:8b').trim();
  const embedModel = (process.env.OLLAMA_EMBED_MODEL || 'qwen3-embedding:0.6b').trim();
  const numCtx = Number(process.env.OLLAMA_NUM_CTX) || 8192;
  const keepAlive = process.env.OLLAMA_KEEP_ALIVE || '15m';

  // Fast JSON mode when Browser-Direct Ollama only needs RAG citations
  if (payload.citationsOnly) {
    let combinedCitations: RagCitation[];
    try {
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
      combinedCitations = [...classicalCitations, ...ichingCitations];
    } catch {
      combinedCitations = [];
    }
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ citations: combinedCitations }));
    return;
  }

  // Open SSE stream IMMEDIATELY before RAG/Ollama work so browser gets instant connection & zero timeout!
  req.socket?.setTimeout(0);
  res.socket?.setTimeout(0);
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();
  if (!res.writableEnded) {
    res.write(': connected\n\n');
  }

  const abortController = new AbortController();
  const keepAliveTimer = setInterval(() => {
    if (!res.writableEnded) {
      res.write(': keepalive\n\n');
    }
  }, 10000);

  // Only abort upstream Ollama fetch if client disconnects BEFORE response ends
  res.on('close', () => {
    clearInterval(keepAliveTimer);
    if (!res.writableEnded) {
      abortController.abort();
    }
  });

  const startedAt = Date.now();
  const cacheKey = makeInterpretCacheKey(payload, selectedModel);

  try {
    // 0. Check In-Memory Cache for identical repeated queries
    if (!payload.skipCache) {
      const cached = INTERPRET_CACHE.get(cacheKey);
      if (cached && Date.now() - cached.createdAt < INTERPRET_CACHE_TTL_MS) {
        writeSseEvent(res, {
          type: 'meta',
          model: `${cached.model} (cache)`,
          numCtx,
          engine: cached.engine,
        });
        writeSseEvent(res, { type: 'citations', citations: cached.citations });
        if (cached.thinking) {
          writeSseEvent(res, { type: 'thinking', delta: cached.thinking });
        }
        writeSseEvent(res, { type: 'delta', delta: cached.content });
        writeSseEvent(res, { type: 'done', durationMs: Date.now() - startedAt });
        res.end();
        return;
      }
    }

    // 1. Safe RAG retrieval (never throws)
    let ichingCitations: RagCitation[] = [];
    let classicalCitations: RagCitation[] = [];
    try {
      const ragResult = await retrieveForHexagramReading({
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
      ichingCitations = ragResult.ichingCitations;
      classicalCitations = ragResult.classicalCitations;
    } catch (ragErr) {
      console.warn('[api/ai/interpret] RAG retrieval fallback:', ragErr);
    }

    const combinedCitations: RagCitation[] = [...classicalCitations, ...ichingCitations];
    writeSseEvent(res, {
      type: 'citations',
      citations: combinedCitations,
    });

    // 2. Compute Chu Hy 0..6 Moving-Line Rule + Lục Hào Dụng Thần Analysis
    const algoAnalysis = computeFullAlgorithmicAnalysis({
      payload,
      monthElement: payload.monthElement,
      voidBranches: payload.voidBranches,
    });

    const userPrompt = buildInterpretUserPrompt(
      payload,
      ichingCitations,
      classicalCitations,
      algoAnalysis,
    );

    const onVercel = isRunningOnVercel();
    const isVercelLocalhost = onVercel && /localhost|127\.0\.0\.1/.test(baseUrl);
    const cloudConfig = resolveCloudAiConfig(req);
    const preferCloudFirst = Boolean(cloudConfig);

    const runCloudTier = async (): Promise<boolean> => {
      if (!cloudConfig) return false;
      const cloudRes = await streamCloudQwen({
        config: cloudConfig,
        preferredModel: selectedModel,
        systemPrompt: `${ICHING_OLLAMA_SYSTEM_PROMPT}\n\nQUY TẮC TRÌNH BÀY SẠCH: Không in bất kỳ mã hệ thống, nhãn [ID:...], [Dữ kiện...], (DIRECT_RULE_SOURCE) hay tên model AI nào. Viết tiếng Việt rõ ràng, giải thích ngọn ngành từng quẻ/hào sang ngôn ngữ đời thường, đoạn ngắn 3–5 dòng và kết thúc trọn vẹn câu chữ.`,
        userPrompt,
        enableThinking: Boolean(payload.enableThinking),
        temperature: 0.55,
        maxTokens: 4096,
        signal: abortController.signal,
        onMeta: (model) => {
          writeSseEvent(res, {
            type: 'meta',
            model,
            numCtx,
            engine: 'cloud-ai',
          });
        },
        onThinking: (delta) => writeSseEvent(res, { type: 'thinking', delta }),
        onDelta: (delta) => writeSseEvent(res, { type: 'delta', delta }),
      });

      if (cloudRes.ok && cloudRes.content.trim()) {
        const cleanContent = sanitizeAiDisplayMarkdown(cloudRes.content);
        saveInterpretCache(cacheKey, {
          model: cloudRes.model,
          engine: 'cloud-ai',
          citations: combinedCitations,
          thinking: cloudRes.thinking,
          content: cleanContent,
          createdAt: Date.now(),
        });
        writeSseEvent(res, {
          type: 'done',
          durationMs: Date.now() - startedAt,
        });
        res.end();
        return true;
      }
      return false;
    };

    const runLocalTier = async (): Promise<boolean> => {
      if (isVercelLocalhost) return false;
      const localResult = await tryStreamLocalOllama({
        baseUrl,
        model: selectedModel,
        numCtx,
        keepAlive,
        enableThinking: Boolean(payload.enableThinking),
        userPrompt,
        signal: abortController.signal,
        res,
      });

      if (localResult.ok && localResult.content.trim()) {
        saveInterpretCache(cacheKey, {
          model: localResult.model,
          engine: 'local-ollama',
          citations: combinedCitations,
          thinking: localResult.thinking,
          content: localResult.content,
          createdAt: Date.now(),
        });
        writeSseEvent(res, {
          type: 'done',
          durationMs: Date.now() - startedAt,
          evalCount: localResult.evalCount,
        });
        res.end();
        return true;
      }
      return false;
    };

    if (preferCloudFirst) {
      if (await runCloudTier()) return;
      if (await runLocalTier()) return;
    } else {
      if (await runLocalTier()) return;
      if (await runCloudTier()) return;
    }

    // Tier 3: Zero-Downtime Algorithmic Chu Dịch + Lục Hào Dụng Thần + RAG Classical Synthesis
    writeSseEvent(res, {
      type: 'meta',
      model: 'Chu Dịch Bản Nghĩa · RAG Engine',
      numCtx,
      engine: 'algorithmic-rag',
    });

    const deterministicThinking = payload.enableThinking
      ? `${algoAnalysis.chuHy.ruleTitle}: ${algoAnalysis.chuHy.ruleExplanation}\n${algoAnalysis.dungThan.rationale}\n${algoAnalysis.dungThan.theLineSummary}`
      : '';
    if (deterministicThinking) {
      writeSseEvent(res, { type: 'thinking', delta: deterministicThinking });
    }

    const deterministicMarkdown = buildAlgorithmicMarkdownReading(
      payload,
      algoAnalysis,
      classicalCitations,
    );
    writeSseEvent(res, { type: 'delta', delta: deterministicMarkdown });
    writeSseEvent(res, {
      type: 'done',
      durationMs: Date.now() - startedAt,
    });
    res.end();
  } catch (err) {
    if (!abortController.signal.aborted && !res.writableEnded) {
      writeSseEvent(res, {
        type: 'error',
        message: err instanceof Error ? err.message : 'Luồng AI bị gián đoạn bất ngờ.',
        guideLine: `Kiểm tra Ollama: ollama serve && ollama pull ${selectedModel}`,
      });
    }
    if (!res.writableEnded) {
      res.end();
    }
  } finally {
    clearInterval(keepAliveTimer);
  }
}

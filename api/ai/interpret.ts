import type { IncomingMessage, ServerResponse } from 'node:http';
import { retrieveForHexagramReading } from '../../src/lib/rag/retriever.js';
import {
  buildInterpretUserPrompt,
  ICHING_OLLAMA_SYSTEM_PROMPT,
} from '../../src/lib/ai/ichingPrompt.js';
import { ThinkTagStreamParser } from '../../src/lib/ai/thinkParser.js';
import {
  buildAlgorithmicMarkdownReading,
  computeFullAlgorithmicAnalysis,
} from '../../src/utils/ichingDeterministic.js';
import type { InterpretHexagramPayload, InterpretStreamEvent, RagCitation } from '../../src/types/rag.js';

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
  enableThinking: boolean;
  userPrompt: string;
  signal: AbortSignal;
  res: ServerResponse;
}): Promise<{ ok: boolean; evalCount?: number }> {
  // Skip cloud-only model names when probing local Ollama unless user explicitly pulled them
  const isCloudModelSlug =
    params.model.startsWith('qwen/qwen3-') ||
    params.model.startsWith('openai/') ||
    params.model.startsWith('llama-3.3-');
  const localModelName = isCloudModelSlug
    ? process.env.OLLAMA_CHAT_MODEL || 'qwen3:8b'
    : params.model;

  for (const candidateUrl of getOllamaCandidates(params.baseUrl)) {
    try {
      const connectCtrl = new AbortController();
      const connectTimer = setTimeout(() => connectCtrl.abort(), 3500);
      const onParentAbort = () => connectCtrl.abort();
      params.signal.addEventListener('abort', onParentAbort, { once: true });

      const ollamaResp = await fetch(`${candidateUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: connectCtrl.signal,
        body: JSON.stringify({
          model: localModelName,
          stream: true,
          think: params.enableThinking,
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
            return { ok: false };
          }

          if (parsed.message?.thinking) {
            writeSseEvent(params.res, { type: 'thinking', delta: parsed.message.thinking });
          }

          if (parsed.message?.content) {
            const { thinkingDelta, contentDelta } = thinkParser.push(parsed.message.content);
            if (thinkingDelta) {
              writeSseEvent(params.res, { type: 'thinking', delta: thinkingDelta });
            }
            if (contentDelta) {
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
        writeSseEvent(params.res, { type: 'thinking', delta: flushed.thinkingDelta });
      }
      if (flushed.contentDelta) {
        writeSseEvent(params.res, { type: 'delta', delta: flushed.contentDelta });
      }

      return { ok: true, evalCount };
    } catch {
      if (params.signal.aborted) throw new Error('aborted');
      // Try next candidate
    }
  }
  return { ok: false };
}

async function tryStreamGroqCloud(params: {
  groqKey: string;
  preferredModel: string;
  enableThinking: boolean;
  userPrompt: string;
  numCtx: number;
  signal: AbortSignal;
  res: ServerResponse;
}): Promise<boolean> {
  const defaultCascade = ['openai/gpt-oss-120b', 'qwen/qwen3-32b', 'llama-3.3-70b-versatile'];
  const isCloudPreferred = defaultCascade.includes(params.preferredModel);
  const modelsToTry = isCloudPreferred
    ? [params.preferredModel, ...defaultCascade.filter((m) => m !== params.preferredModel)]
    : defaultCascade;

  for (const model of modelsToTry) {
    try {
      const isQwen3 = model.includes('qwen3');
      const promptWithThinkDirective = isQwen3
        ? `${params.userPrompt}\n\n${params.enableThinking ? '/think' : '/no_think'}`
        : params.userPrompt;

      const cloudResp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${params.groqKey}`,
        },
        signal: params.signal,
        body: JSON.stringify({
          model,
          stream: true,
          temperature: 0.65,
          max_tokens: 2200,
          messages: [
            { role: 'system', content: ICHING_OLLAMA_SYSTEM_PROMPT },
            { role: 'user', content: promptWithThinkDirective },
          ],
        }),
      });

      if (!cloudResp.ok || !cloudResp.body) {
        continue;
      }

      writeSseEvent(params.res, {
        type: 'meta',
        model,
        numCtx: params.numCtx,
        engine: 'cloud-ai',
      });

      const reader = cloudResp.body.getReader();
      const decoder = new TextDecoder('utf-8');
      const thinkParser = new ThinkTagStreamParser();
      let sseBuf = '';
      let emittedChars = 0;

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
              writeSseEvent(params.res, { type: 'thinking', delta: deltaObj.reasoning });
            }
            if (deltaObj?.content) {
              const { thinkingDelta, contentDelta } = thinkParser.push(deltaObj.content);
              if (thinkingDelta) {
                writeSseEvent(params.res, { type: 'thinking', delta: thinkingDelta });
              }
              if (contentDelta) {
                emittedChars += contentDelta.length;
                writeSseEvent(params.res, { type: 'delta', delta: contentDelta });
              }
            }
          } catch {
            // ignore partial SSE JSON
          }
        }
      }

      const rest = thinkParser.flush();
      if (rest.thinkingDelta) {
        writeSseEvent(params.res, { type: 'thinking', delta: rest.thinkingDelta });
      }
      if (rest.contentDelta) {
        emittedChars += rest.contentDelta.length;
        writeSseEvent(params.res, { type: 'delta', delta: rest.contentDelta });
      }

      if (emittedChars > 0) {
        return true;
      }
    } catch {
      if (params.signal.aborted) throw new Error('aborted');
    }
  }
  return false;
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

  let payload: InterpretHexagramPayload & { citationsOnly?: boolean };
  try {
    payload = (await readRequestBody(req)) as InterpretHexagramPayload & { citationsOnly?: boolean };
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

  const combinedCitations: RagCitation[] = [...classicalCitations, ...ichingCitations];

  // Lightweight JSON mode when Browser-Direct Ollama only needs server-side RAG citations!
  if (payload.citationsOnly) {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ citations: combinedCitations }));
    return;
  }

  // Open SSE stream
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

  const startedAt = Date.now();
  const isVercelLocalhost = Boolean(process.env.VERCEL) && /localhost|127\.0\.0\.1/.test(baseUrl);

  try {
    // Tier 1: Local / Tunnel Ollama Server
    if (!isVercelLocalhost) {
      const localResult = await tryStreamLocalOllama({
        baseUrl,
        model: selectedModel,
        numCtx,
        enableThinking: Boolean(payload.enableThinking),
        userPrompt,
        signal: abortController.signal,
        res,
      });

      if (localResult.ok) {
        writeSseEvent(res, {
          type: 'done',
          durationMs: Date.now() - startedAt,
          evalCount: localResult.evalCount,
        });
        res.end();
        return;
      }
    }

    // Tier 2: Multi-Model Cloud AI Stream (Qwen3-32B -> Llama-3.3-70B -> GPT-OSS-120B)
    const groqKey = process.env.GROQ_API_KEY;
    if (groqKey) {
      const cloudOk = await tryStreamGroqCloud({
        groqKey,
        preferredModel: selectedModel,
        enableThinking: Boolean(payload.enableThinking),
        userPrompt,
        numCtx,
        signal: abortController.signal,
        res,
      });

      if (cloudOk) {
        writeSseEvent(res, {
          type: 'done',
          durationMs: Date.now() - startedAt,
        });
        res.end();
        return;
      }
    }

    // Tier 3: Zero-Downtime Algorithmic Chu Dịch + Lục Hào Dụng Thần + RAG Classical Synthesis
    writeSseEvent(res, {
      type: 'meta',
      model: 'Chu Dịch Bản Nghĩa · RAG Engine',
      numCtx,
      engine: 'algorithmic-rag',
    });

    if (payload.enableThinking) {
      writeSseEvent(res, {
        type: 'thinking',
        delta: `${algoAnalysis.chuHy.ruleTitle}: ${algoAnalysis.chuHy.ruleExplanation}\n${algoAnalysis.dungThan.rationale}\n${algoAnalysis.dungThan.theLineSummary}`,
      });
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
  } catch {
    if (!res.writableEnded) {
      res.end();
    }
  } finally {
    clearInterval(keepAliveTimer);
  }
}

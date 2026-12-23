import type { IncomingMessage, ServerResponse } from 'node:http';
import { isOllamaHttpEnabled, isRemoteAiEnabled } from '../../src/config/features.js';
import { calculateZiWeiChart, extractPalaceSubgraph } from '../../src/lib/ziwei/index.js';
import type { PalaceKey, ZiWeiChartInput } from '../../src/lib/ziwei/types.js';
import {
  ZIWEI_PROMPT_VERSION,
  ZIWEI_QWEN_SYSTEM_PROMPT,
  validateZiWeiOutput,
  type ZiWeiGenerationMode,
} from '../../src/lib/ai/ziweiPrompt.js';
import { ThinkTagStreamParser } from '../../src/lib/ai/thinkParser.js';
import {
  isRunningOnVercel,
  resolveCloudAiConfig,
  streamCloudQwen,
} from '../../src/lib/ai/cloudProvider.js';
import { getSystemPromptForMode, type UnifiedAiModuleMode } from '../../src/lib/ai/modulePrompts.js';
import { sanitizeAiDisplayMarkdown } from '../../src/lib/ai/outputSanitizer.js';
import {
  buildChartOverviewContext,
  buildMenhPalaceContext,
  buildPalaceDeepContext,
} from '../../src/lib/ai/ziweiContextBuilder.js';
import { retrieveMultiHop } from '../../src/lib/rag/retriever.js';
import { validateRagCitations } from '../../src/lib/rag/citationValidator.js';
import type { RagCitation } from '../../src/types/rag.js';

interface ZiWeiApiPayload {
  input: ZiWeiChartInput;
  mode?: ZiWeiGenerationMode;
  palaceKey?: PalaceKey;
  question?: string;
  model?: string;
  enableThinking?: boolean;
  skipCache?: boolean;
}

interface CachedZiWeiReading {
  model: string;
  engine: 'local-ollama' | 'cloud-ai' | 'deterministic-fallback';
  content: string;
  thinking: string;
  citations: RagCitation[];
  validationWarnings: string[];
  createdAt: number;
}

const ZIWEI_CACHE = new Map<string, CachedZiWeiReading>();
const ZIWEI_CACHE_MAX = 40;
const ZIWEI_CACHE_TTL_MS = 15 * 60 * 1000;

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

async function streamLocalOllamaQwen(params: {
  baseUrl: string;
  model: string;
  numCtx: number;
  keepAlive: string;
  enableThinking: boolean;
  userPrompt: string;
  signal: AbortSignal;
  res: ServerResponse;
}): Promise<{ ok: boolean; model: string; content: string; thinking: string; error?: string }> {
  let lastError = '';
  for (const url of getOllamaCandidates(params.baseUrl)) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 45000);
    const onParentAbort = () => ctrl.abort();
    params.signal.addEventListener('abort', onParentAbort, { once: true });

    try {
      const resp = await fetch(`${url}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl.signal,
        body: JSON.stringify({
          model: params.model,
          stream: true,
          think: true,
          keep_alive: params.keepAlive,
          messages: [
            { role: 'system', content: ZIWEI_QWEN_SYSTEM_PROMPT },
            { role: 'user', content: params.userPrompt },
          ],
          options: {
            num_ctx: params.numCtx,
            num_predict: 4096,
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

      writeSse(params.res, {
        type: 'meta',
        model: params.model,
        engine: 'local-ollama',
        promptVersion: ZIWEI_PROMPT_VERSION,
      });

      const reader = resp.body.getReader();
      const decoder = new TextDecoder('utf-8');
      const parser = new ThinkTagStreamParser();
      let buf = '';
      let fullContent = '';
      let fullThinking = '';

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
              message?: { content?: string; thinking?: string };
              error?: string;
            };
            if (parsed.error) {
              return { ok: false, model: params.model, content: fullContent, thinking: fullThinking, error: parsed.error };
            }
            if (parsed.message?.thinking) {
              fullThinking += parsed.message.thinking;
              writeSse(params.res, { type: 'thinking', delta: parsed.message.thinking });
            }
            if (parsed.message?.content) {
              const { thinkingDelta, contentDelta } = parser.push(parsed.message.content);
              if (thinkingDelta) {
                fullThinking += thinkingDelta;
                writeSse(params.res, { type: 'thinking', delta: thinkingDelta });
              }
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

      const rest = parser.flush();
      if (rest.thinkingDelta) {
        fullThinking += rest.thinkingDelta;
        writeSse(params.res, { type: 'thinking', delta: rest.thinkingDelta });
      }
      if (rest.contentDelta) {
        fullContent += rest.contentDelta;
        writeSse(params.res, { type: 'delta', delta: rest.contentDelta });
      }

      return { ok: true, model: params.model, content: fullContent, thinking: fullThinking };
    } catch (err) {
      if (params.signal.aborted) throw err;
      lastError = err instanceof Error ? err.message : 'Ollama connection failed';
    } finally {
      clearTimeout(timer);
      params.signal.removeEventListener('abort', onParentAbort);
    }
  }
  return { ok: false, model: params.model, content: '', thinking: '', error: lastError };
}

export default async function ziweiAiHandler(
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
          'Tuyến HTTP AI/Ollama cũ đang tắt mặc định theo chuẩn V5 Zero Remote API. Hãy dùng Local Qwen (WebGPU) hoặc Rule-only Mode trực tiếp trên trình duyệt.',
      }),
    );
    return;
  }

  let payload: ZiWeiApiPayload;
  try {
    payload = (await readJsonBody(req)) as ZiWeiApiPayload;
  } catch {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'JSON body không hợp lệ.' }));
    return;
  }

  if (!payload?.input || !payload.input.year || !payload.input.month || !payload.input.day) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Thiếu dữ liệu ngày sinh để lập và luận giải lá số.' }));
    return;
  }

  // Open SSE stream immediately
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
  const baseUrl = (process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace(/\/+$/, '');
  const selectedModel = (payload.model || process.env.OLLAMA_CHAT_MODEL || 'qwen3:8b').trim();
  const numCtx = Number(process.env.OLLAMA_NUM_CTX) || 8192;
  const keepAlive = process.env.OLLAMA_KEEP_ALIVE || '15m';
  const mode: ZiWeiGenerationMode = payload.mode ?? 'palace_deep';

  try {
    // Stage 1: Re-calculate chart deterministically on server (never trust tampered client stars)
    writeSse(res, { type: 'stage', stage: 'preparing_chart', label: 'Đang chuẩn bị dữ liệu lá số...' });
    const chart = calculateZiWeiChart(payload.input);

    // Stage 2: Extract relationship subgraph
    writeSse(res, { type: 'stage', stage: 'analyzing_relationships', label: 'Đang phân tích quan hệ cung & cách cục...' });
    const subgraph = payload.palaceKey ? extractPalaceSubgraph(chart, payload.palaceKey) : undefined;

    const cacheKey = JSON.stringify({
      fp: chart.inputFingerprint,
      yr: chart.annualLayer.targetYear,
      mode,
      palace: payload.palaceKey ?? '',
      q: (payload.question ?? '').trim().toLowerCase(),
      model: selectedModel,
      pv: ZIWEI_PROMPT_VERSION,
    });

    if (!payload.skipCache) {
      const cached = ZIWEI_CACHE.get(cacheKey);
      if (cached && Date.now() - cached.createdAt < ZIWEI_CACHE_TTL_MS) {
        writeSse(res, { type: 'meta', model: `${cached.model} (cache)`, engine: cached.engine });
        writeSse(res, { type: 'citations', citations: cached.citations });
        if (cached.thinking) writeSse(res, { type: 'thinking', delta: cached.thinking });
        writeSse(res, { type: 'delta', delta: cached.content });
        writeSse(res, {
          type: 'validated',
          valid: cached.validationWarnings.length === 0,
          warnings: cached.validationWarnings,
        });
        writeSse(res, { type: 'done', durationMs: Date.now() - startedAt });
        res.end();
        return;
      }
    }

    // Stage 3: Multi-hop Hybrid RAG retrieval (strictly non-Tarot, evidence-role separated)
    writeSse(res, { type: 'stage', stage: 'retrieving_sources', label: 'Đang truy xuất cổ thư đa tầng (Hybrid RRF)...' });
    let citations: RagCitation[] = [];
    try {
      const subQueries: string[] = [];
      if (payload.question?.trim()) {
        subQueries.push(payload.question.trim());
      }
      if (subgraph) {
        subQueries.push(`cung ${subgraph.target.palaceName} tu thân xử thế đạo lý`);
        const majorNames = subgraph.target.stars
          .filter((s) => s.category === 'chinh_tinh')
          .map((s) => s.name)
          .join(' ');
        if (majorNames) {
          subQueries.push(`${subgraph.target.palaceName} ${majorNames} quân tử thời vận`);
        }
      } else {
        subQueries.push('tổng quan mệnh lý tu thân tề gia thời vận quân tử');
        subQueries.push('thiên mệnh trung dung nhân nghĩa xử thế');
      }

      const rag = await retrieveMultiHop({
        subQueries,
        module: 'ziwei',
        maxTotal: 6,
        maxPerBook: 2,
        includeParentContext: true,
      });
      citations = rag.citations;
    } catch {
      citations = [];
    }
    writeSse(res, { type: 'citations', citations });

    // Stage 4: Build structured subgraph + evidence-role RAG context & stream live Qwen
    writeSse(res, {
      type: 'stage',
      stage: 'generating_qwen',
      label: subgraph
        ? `Đang luận giải cung ${subgraph.target.palaceName} bằng Qwen (${selectedModel})...`
        : `Đang luận giải tổng quan lá số bằng Qwen (${selectedModel})...`,
    });

    const onVercel = isRunningOnVercel();
    const cloudConfig = resolveCloudAiConfig(req);
    const preferCloudFirst = Boolean(cloudConfig);

    const resolvedMode: UnifiedAiModuleMode =
      mode === 'quick_overview'
        ? 'chart_overview'
        : mode === 'palace_deep' && payload.palaceKey === 'menh'
          ? 'menh_palace'
          : mode === 'palace_deep'
            ? 'palace_deep'
            : 'expert_chat';

    const dynamicSystemPrompt = getSystemPromptForMode(resolvedMode);
    const cleanContext =
      resolvedMode === 'chart_overview'
        ? buildChartOverviewContext(chart)
        : resolvedMode === 'menh_palace'
          ? buildMenhPalaceContext(chart)
          : payload.palaceKey
            ? buildPalaceDeepContext(chart, payload.palaceKey)
            : buildChartOverviewContext(chart);

    const ragNotesBlock =
      citations.length > 0
        ? `\n\nGỢI Ý CỔ THƯ THAM KHẢO NỘI BỘ (CHỈ DÙNG ĐỂ ĐỐI CHIẾU Ý NGHĨA, KHÔNG ĐƯỢC DÁN MÃ ID HAY NHÃN HỆ THỐNG VÀO BÀI VIẾT):\n${citations
            .slice(0, 4)
            .map((c) => `- ${c.source_book} (${c.chapter}): ${(c.content_vi || c.content_zh).slice(0, 260)}`)
            .join('\n')}`
        : '';

    const userPrompt = `${cleanContext}${ragNotesBlock}\n\nYÊU CẦU:\n${
      payload.question?.trim()
        ? payload.question.trim()
        : resolvedMode === 'chart_overview'
          ? 'Hãy viết bài Tổng quan toàn bộ lá số thật rõ ràng, ngọn ngành và dễ hiểu.'
          : resolvedMode === 'menh_palace'
            ? 'Hãy luận giải chuyên sâu riêng Cung Mệnh, giải thích cặn kẽ bản chất con người, khí chất, tư duy, ưu/nhược điểm và cách rèn luyện.'
            : `Hãy luận giải chuyên sâu cung ${subgraph?.target.palaceName ?? ''} bằng ngôn ngữ dễ hiểu, giải thích rõ nguyên nhân và biểu hiện thực tế.`
    }`;

    const tryCloud = async () => {
      if (!cloudConfig) return null;
      writeSse(res, {
        type: 'stage',
        stage: 'generating_qwen',
        label:
          resolvedMode === 'chart_overview'
            ? `Đang tổng hợp Tổng quan toàn lá số qua ${cloudConfig.label}...`
            : resolvedMode === 'menh_palace'
              ? `Đang luận chuyên sâu Cung Mệnh qua ${cloudConfig.label}...`
              : `Đang luận giải cung ${subgraph?.target.palaceName ?? ''} qua ${cloudConfig.label}...`,
      });
      return streamCloudQwen({
        config: cloudConfig,
        preferredModel: payload.model,
        systemPrompt: dynamicSystemPrompt,
        userPrompt,
        enableThinking: Boolean(payload.enableThinking),
        temperature: 0.55,
        maxTokens: 4096,
        signal: abortController.signal,
        onMeta: (model, label) => {
          writeSse(res, {
            type: 'meta',
            model: `${model} (${label})`,
            engine: 'cloud-ai',
            promptVersion: ZIWEI_PROMPT_VERSION,
          });
        },
        onThinking: (delta) => writeSse(res, { type: 'thinking', delta }),
        onDelta: (delta) => writeSse(res, { type: 'delta', delta }),
      });
    };

    const tryLocal = async () => {
      if (onVercel && /localhost|127\.0\.0\.1/.test(baseUrl)) {
        return { ok: false, model: selectedModel, content: '', thinking: '', error: 'Local Ollama không khả dụng trên Vercel' };
      }
      return streamLocalOllamaQwen({
        baseUrl,
        model: selectedModel,
        numCtx,
        keepAlive,
        enableThinking: Boolean(payload.enableThinking),
        userPrompt,
        signal: abortController.signal,
        res,
      });
    };

    let finalEngine: 'cloud-ai' | 'local-ollama' = 'local-ollama';
    let aiResult: { ok: boolean; model: string; content: string; thinking: string; error?: string } = {
      ok: false,
      model: selectedModel,
      content: '',
      thinking: '',
    };

    if (preferCloudFirst) {
      const cloudRes = await tryCloud();
      if (cloudRes?.ok) {
        aiResult = cloudRes;
        finalEngine = 'cloud-ai';
      } else {
        const localRes = await tryLocal();
        aiResult = localRes.ok ? localRes : (cloudRes ?? localRes);
        finalEngine = localRes.ok ? 'local-ollama' : 'cloud-ai';
      }
    } else {
      const localRes = await tryLocal();
      if (localRes.ok) {
        aiResult = localRes;
        finalEngine = 'local-ollama';
      } else if (cloudConfig) {
        const cloudRes = await tryCloud();
        if (cloudRes?.ok) {
          aiResult = cloudRes;
          finalEngine = 'cloud-ai';
        } else {
          aiResult = cloudRes ?? localRes;
        }
      } else {
        aiResult = localRes;
      }
    }

    if (aiResult.ok && aiResult.content.trim()) {
      const sanitizedContent = sanitizeAiDisplayMarkdown(aiResult.content);
      writeSse(res, { type: 'stage', stage: 'validating', label: 'Đang chuẩn hóa bài luận...' });
      const validation = validateZiWeiOutput(sanitizedContent, chart);
      const citationCheck = validateRagCitations(sanitizedContent, citations, 'ziwei');
      const combinedWarnings = [...validation.warnings];

      ZIWEI_CACHE.set(cacheKey, {
        model: aiResult.model,
        engine: finalEngine,
        content: sanitizedContent,
        thinking: aiResult.thinking,
        citations,
        validationWarnings: combinedWarnings,
        createdAt: Date.now(),
      });
      if (ZIWEI_CACHE.size > ZIWEI_CACHE_MAX) {
        const oldest = ZIWEI_CACHE.keys().next().value;
        if (oldest) ZIWEI_CACHE.delete(oldest);
      }

      writeSse(res, {
        type: 'final',
        content: sanitizedContent,
      });
      writeSse(res, {
        type: 'validated',
        valid: validation.valid,
        warnings: combinedWarnings,
        checkedRuleIds: validation.checkedRuleIds,
        citationValidation: citationCheck,
      });
      writeSse(res, { type: 'done', durationMs: Date.now() - startedAt });
      res.end();
      return;
    }

    // Honest offline error — guide user cleanly on Vercel Cloud AI or Local Ollama setup
    writeSse(res, {
      type: 'error',
      message: onVercel
        ? `Chưa cấu hình Cloud AI trên Vercel (${aiResult.error || 'thiếu API key'}). Vui lòng thiết lập GROQ_API_KEY / QWEN_API_KEY trên Vercel hoặc mở nút "Cấu hình AI" trên thanh điều hướng để nhập khóa cá nhân.`
        : `Không thể kết nối Qwen AI (${aiResult.error || 'offline'}). Vui lòng bật Ollama local hoặc cấu hình GROQ_API_KEY / QWEN_API_KEY.`,
      guideLine: onVercel
        ? 'Vercel Dashboard -> Settings -> Environment Variables -> GROQ_API_KEY (miễn phí tại console.groq.com) hoặc QWEN_API_KEY'
        : 'Khởi động Ollama (ollama serve) hoặc thiết lập GROQ_API_KEY / QWEN_API_KEY trong .env',
    });
    res.end();
  } catch (err) {
    if (!abortController.signal.aborted && !res.writableEnded) {
      writeSse(res, {
        type: 'error',
        message: err instanceof Error ? err.message : 'Lỗi xử lý luồng luận giải Tử Vi.',
      });
    }
    if (!res.writableEnded) res.end();
  }
}


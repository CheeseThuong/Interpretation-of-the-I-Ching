/**
 * 100% Free Client-Side Unified AI Interpretation Client.
 *
 * ZERO PAID APIs · ZERO API KEYS · ZERO SERVER HTTP 500:
 * - Never sends inference requests to `/api/ai/*`, Qwen Cloud, OpenAI, Groq, or localhost Ollama.
 * - Executes strictly across the 3 Free Client-Side AI Modes:
 *     Mode 3 (`webgpu_local`): WebGPU MLC LLM (if loaded & ready)
 *     Mode 2 (`wasm_cpu`):     CPU/WASM ONNX LLM (if loaded & ready)
 *     Mode 1 (`offline_rag`):  Smart Offline RAG Engine (0 MB, instant, zero-failure auto-fallback!)
 * - Applies Output Sanitizer + Anti-Echo / Anti-Truncation Output Guard.
 * - Automatically persists & syncs every reading into IndexedDB `deviceCache`.
 */

import { getSystemPromptForMode, type UnifiedAiModuleMode } from './modulePrompts';
import { looksTruncated, sanitizeAiDisplayMarkdown } from './outputSanitizer';
import { runOfflineSmartRagSynthesis } from './offlineSmartRagEngine';
import { localAiManager } from '../local-ai/localAiManager';
import {
  buildAiCacheKey,
  getCachedAiReading,
  saveCachedAiReading,
} from '../storage/deviceCache';

export interface RunUnifiedAiParams {
  mode: UnifiedAiModuleMode;
  scopeId: string;
  subKey?: string;
  title: string;
  profileId?: string;
  chartId?: string;
  targetYear?: number;
  contextMarkdown: string;
  userRequest: string;
  maxTokens?: number;
  forceRefresh?: boolean;
  signal?: AbortSignal;
  onDelta?: (cleanFullText: string) => void;
}

export interface RunUnifiedAiResult {
  content: string;
  fromCache: boolean;
  durationMs: number;
  cacheKey: string;
  engineMode: 'offline_rag' | 'wasm_cpu' | 'webgpu_local';
  engineLabel: string;
  fallbackNotice?: string;
}

/**
 * Output Guard: rejects empty responses, echoed user commands (e.g. "tiếp tục luận giải"),
 * or severely truncated outputs from tiny local LLMs so Mode 1 can transparently recover.
 */
export function isInvalidOrEchoOutput(output: string, userRequest: string): boolean {
  const clean = output.trim();
  if (clean.length < 160) return true;
  const normOut = clean.toLowerCase().replace(/\s+/g, ' ');
  const normReq = userRequest.trim().toLowerCase().replace(/\s+/g, ' ');
  if (normOut === normReq) return true;
  if (normOut.length < 240 && /tiếp tục luận giải|hãy viết tiếp/i.test(normOut)) return true;
  if (looksTruncated(clean) && clean.length < 320) return true;
  return false;
}

export async function runUnifiedAiInterpretation(
  params: RunUnifiedAiParams,
): Promise<RunUnifiedAiResult> {
  const startedAt = performance.now();
  const cacheKey = buildAiCacheKey({
    scopeId: params.scopeId,
    module: params.mode,
    subKey: params.subKey,
    targetYear: params.targetYear,
  });

  // 1. Instant recall from IndexedDB device cache unless user explicitly asks to regenerate
  if (!params.forceRefresh) {
    const cached = await getCachedAiReading(cacheKey);
    if (cached && cached.content.trim().length > 80 && !isInvalidOrEchoOutput(cached.content, params.userRequest)) {
      const cleanCached = sanitizeAiDisplayMarkdown(cached.content);
      params.onDelta?.(cleanCached);
      return {
        content: cleanCached,
        fromCache: true,
        durationMs: Math.round(performance.now() - startedAt),
        cacheKey,
        engineMode: 'offline_rag',
        engineLabel: 'Bộ nhớ đệm trên thiết bị',
      };
    }
  }

  // 2. If user actively selected & loaded Mode 3 (WebGPU) or Mode 2 (CPU/WASM), run in-browser LLM
  const aiState = localAiManager.getState();
  let fallbackNotice: string | undefined;

  if (
    (aiState.activeMode === 'webgpu_local' || aiState.activeMode === 'wasm_cpu') &&
    aiState.status === 'ready' &&
    aiState.loadedModelId &&
    aiState.loadedRuntime
  ) {
    try {
      const systemPrompt = getSystemPromptForMode(params.mode);
      const userPrompt = `${params.contextMarkdown.slice(0, 5200)}\n\nYÊU CẦU:\n${params.userRequest}`;
      let lastEmit = 0;

      const res = await localAiManager.streamGenerate({
        systemPrompt,
        userPrompt,
        temperature: 0.4,
        maxTokens: Math.min(1800, params.maxTokens ?? 1400),
        signal: params.signal,
        onDraftDelta: (_delta, full) => {
          const now = performance.now();
          if (now - lastEmit >= 80) {
            lastEmit = now;
            params.onDelta?.(sanitizeAiDisplayMarkdown(full));
          }
        },
      });

      const cleanLlm = sanitizeAiDisplayMarkdown(res.content);
      if (!isInvalidOrEchoOutput(cleanLlm, params.userRequest) && !looksTruncated(cleanLlm)) {
        params.onDelta?.(cleanLlm);
        await saveCachedAiReading({
          cacheKey,
          profileId: params.profileId,
          chartId: params.chartId,
          module: params.mode,
          subKey: params.subKey || 'default',
          title: params.title,
          targetYear: params.targetYear,
          content: cleanLlm,
        });
        return {
          content: cleanLlm,
          fromCache: false,
          durationMs: res.totalDurationMs,
          cacheKey,
          engineMode: res.runtime === 'webgpu' ? 'webgpu_local' : 'wasm_cpu',
          engineLabel:
            res.runtime === 'webgpu'
              ? `Chế độ 3 · WebGPU Cục bộ (${res.modelId})`
              : `Chế độ 2 · CPU/WASM Miễn phí (${res.modelId})`,
        };
      }

      fallbackNotice =
        'Mô hình cục bộ trả nội dung chưa trọn vẹn nên hệ thống tự động hoàn thiện bằng Chế độ 1 (Offline Smart RAG).';
    } catch (err) {
      if ((err as Error)?.name === 'AbortError' || params.signal?.aborted) {
        throw err;
      }
      fallbackNotice =
        'Mô hình cục bộ gặp giới hạn phần cứng nên hệ thống đã tự chuyển mượt sang Chế độ 1 (Offline Smart RAG · 0 lỗi).';
    }
  }

  // 3. Mode 1 (Default & Zero-Failure Auto-Fallback): Smart Offline RAG Engine over 4/4 Local Packs
  const ragRes = await runOfflineSmartRagSynthesis({
    mode: params.mode,
    title: params.title,
    contextMarkdown: params.contextMarkdown,
    userRequest: params.userRequest,
    signal: params.signal,
    onDelta: params.onDelta,
  });

  await saveCachedAiReading({
    cacheKey,
    profileId: params.profileId,
    chartId: params.chartId,
    module: params.mode,
    subKey: params.subKey || 'default',
    title: params.title,
    targetYear: params.targetYear,
    content: ragRes.content,
  });

  return {
    content: ragRes.content,
    fromCache: false,
    durationMs: Math.round(performance.now() - startedAt),
    cacheKey,
    engineMode: 'offline_rag',
    engineLabel: 'Chế độ 1 · Động cơ Offline RAG (Miễn phí · 0 MB)',
    fallbackNotice,
  };
}

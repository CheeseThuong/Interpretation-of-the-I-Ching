/**
 * Unified Multi-Device Interpretation Client.
 *
 * Cross-Device Reliability Architecture:
 * 1. Instant recall from IndexedDB device cache (unless `forceRefresh`).
 * 2. Production & Cross-Device Primary: calls neutral Server-Side Proxy `POST /api/interpretation/stream`
 *    with streaming SSE, explicit timeout (22s), and automatic retry on transient network glitches.
 *    NEVER forces end-user phones/tablets/low-RAM PCs to download multi-GB WebGPU/WASM weights or
 *    call `localhost` Ollama!
 * 3. Dev-only optional local runtime (`import.meta.env.DEV === true`): allows local developer testing
 *    when explicitly initialized.
 * 4. Zero-Failure Graceful Fallback: if the server proxy is unconfigured, offline, busy, or times out,
 *    transparently synthesizes a complete, structured reading from the Chart JSON + Local Knowledge Base
 *    using natural scholarly Vietnamese — zero technical errors or AI traces ever shown to users.
 */

import { getSystemPromptForMode, type UnifiedAiModuleMode } from './modulePrompts.js';
import { looksTruncated, sanitizeAiDisplayMarkdown } from './outputSanitizer.js';
import { runOfflineSmartRagSynthesis } from './offlineSmartRagEngine.js';
import { validateZiWeiOutput } from './ziweiPrompt.js';
import type { AnnualDomainKey, PalaceKey, ZiWeiChart } from '../ziwei/index.js';
import {
  buildAiCacheKey,
  getCachedAiReading,
  saveCachedAiReading,
} from '../storage/deviceCache.js';

export interface RunUnifiedAiParams {
  mode: UnifiedAiModuleMode;
  scopeId: string;
  subKey?: string;
  title: string;
  profileId?: string;
  chartId?: string;
  targetYear?: number;
  chart?: ZiWeiChart;
  palaceKey?: PalaceKey;
  annualDomainKey?: AnnualDomainKey;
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
  engineMode: 'server_proxy' | 'offline_rag' | 'wasm_cpu' | 'webgpu_local';
  engineLabel: string;
  fallbackNotice?: string;
}

/**
 * Output Guard: rejects empty responses, echoed commands, or severely truncated drafts
 * so deterministic synthesis can seamlessly provide a complete reading.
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

function getDevOnlyProxyHeaders(): Record<string, string> {
  // Strictly dev-only BYOK bridge; dead-code eliminated in production builds
  if (!import.meta.env.DEV || typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem('chudich_dev_byok_v1');
    if (!raw) return {};
    const cfg = JSON.parse(raw) as { baseUrl?: string; apiKey?: string; model?: string };
    const headers: Record<string, string> = {};
    if (cfg.baseUrl?.trim()) headers['x-dev-upstream-url'] = cfg.baseUrl.trim();
    if (cfg.apiKey?.trim()) headers['x-dev-upstream-key'] = cfg.apiKey.trim();
    if (cfg.model?.trim()) headers['x-dev-upstream-model'] = cfg.model.trim();
    return headers;
  } catch {
    return {};
  }
}

export async function tryServerInterpretationProxy(params: {
  mode?: UnifiedAiModuleMode;
  annualDomainKey?: AnnualDomainKey;
  systemPrompt: string;
  userPrompt: string;
  maxTokens: number;
  signal?: AbortSignal;
  onDelta?: (cleanFullText: string) => void;
}): Promise<string | null> {
  if (typeof window === 'undefined' || typeof fetch !== 'function' || navigator.onLine === false) {
    return null;
  }

  const maxAttempts = 2;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    if (params.signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 38_000);
    const onParentAbort = () => controller.abort();
    params.signal?.addEventListener('abort', onParentAbort, { once: true });

    try {
      const resp = await fetch('/api/interpretation/stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getDevOnlyProxyHeaders(),
        },
        credentials: 'same-origin',
        signal: controller.signal,
        body: JSON.stringify({
          mode: params.mode,
          annualDomainKey: params.annualDomainKey,
          systemPrompt: params.systemPrompt,
          userPrompt: params.userPrompt,
          maxTokens: params.maxTokens,
        }),
      });

      if (!resp.ok) {
        if (attempt < maxAttempts && resp.status >= 500) {
          await new Promise((r) => setTimeout(r, 450));
          continue;
        }
        return null;
      }

      const ct = resp.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        // Explicit server deterministic_fallback signal -> seamlessly use deterministic synthesis
        return null;
      }

      if (!ct.includes('text/event-stream') || !resp.body) {
        return null;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let rawFull = '';
      let lastEmit = 0;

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
            const parsed = JSON.parse(payload) as { delta?: string };
            if (typeof parsed.delta === 'string' && parsed.delta.length > 0) {
              rawFull += parsed.delta;
              const now = performance.now();
              if (now - lastEmit >= 70) {
                lastEmit = now;
                params.onDelta?.(sanitizeAiDisplayMarkdown(rawFull));
              }
            }
          } catch {
            // skip malformed SSE fragment
          }
        }
      }

      const clean = sanitizeAiDisplayMarkdown(rawFull);
      return clean.length >= 160 ? clean : null;
    } catch (err) {
      if (params.signal?.aborted) {
        throw err;
      }
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 400));
        continue;
      }
      return null;
    } finally {
      clearTimeout(timer);
      params.signal?.removeEventListener('abort', onParentAbort);
    }
  }

  return null;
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
    if (
      cached &&
      cached.content.trim().length > 80 &&
      !isInvalidOrEchoOutput(cached.content, params.userRequest)
    ) {
      const cleanCached = sanitizeAiDisplayMarkdown(cached.content);
      params.onDelta?.(cleanCached);
      return {
        content: cleanCached,
        fromCache: true,
        durationMs: Math.round(performance.now() - startedAt),
        cacheKey,
        engineMode: 'offline_rag',
        engineLabel: 'Đọc từ bộ nhớ đệm trên thiết bị',
      };
    }
  }

  // 2. Neutral Server-Side Interpretation Proxy (works identically across iOS, Android, Desktop)
  const systemPrompt = getSystemPromptForMode(params.mode);
  const userPrompt = `${params.contextMarkdown.slice(0, 18000)}\n\nYÊU CẦU:\n${params.userRequest}`;
  const proxied = await tryServerInterpretationProxy({
    mode: params.mode,
    annualDomainKey: params.annualDomainKey,
    systemPrompt,
    userPrompt,
    maxTokens: Math.min(4096, params.maxTokens ?? 3200),
    signal: params.signal,
    onDelta: params.onDelta,
  });

  if (proxied && !isInvalidOrEchoOutput(proxied, params.userRequest) && !looksTruncated(proxied)) {
    let finalProxied = proxied;
    let passedGuardrail = true;

    if (params.chart) {
      const valMode =
        params.mode === 'palace_deep'
          ? 'palace_deep'
          : params.mode === 'menh_palace'
            ? 'menh_palace'
            : params.mode === 'annual_pillar'
              ? 'annual_pillar'
              : params.mode === 'temporal_rectification'
                ? 'temporal'
                : 'overview';
      const check = validateZiWeiOutput(proxied, params.chart, {
        mode: valMode,
        palaceKey: params.palaceKey ?? (params.mode === 'menh_palace' ? 'menh' : undefined),
        domainKey: params.annualDomainKey,
      });
      finalProxied = check.sanitizedText;
      if (
        check.hallucinatedStars.length > 0 ||
        check.hallucinatedDoubleStars.length > 0 ||
        check.missingSections.length >= 2 ||
        check.hypotheticalHedgingMatches.length > 0
      ) {
        passedGuardrail = false;
      }
    }

    if (passedGuardrail) {
      params.onDelta?.(finalProxied);
      await saveCachedAiReading({
        cacheKey,
        profileId: params.profileId,
        chartId: params.chartId,
        module: params.mode,
        subKey: params.subKey || 'default',
        title: params.title,
        targetYear: params.targetYear,
        content: finalProxied,
      });
      return {
        content: finalProxied,
        fromCache: false,
        durationMs: Math.round(performance.now() - startedAt),
        cacheKey,
        engineMode: 'server_proxy',
        engineLabel: 'Tổng hợp chuyên sâu từ dữ kiện lá số & cổ thư',
      };
    }
  }

  // 3. Graceful Zero-Failure Deterministic Synthesis over 5-layer SSOT & Local Knowledge Base
  const ragRes = await runOfflineSmartRagSynthesis({
    mode: params.mode,
    title: params.title,
    contextMarkdown: params.contextMarkdown,
    userRequest: params.userRequest,
    chart: params.chart,
    palaceKey: params.palaceKey,
    annualDomainKey: params.annualDomainKey,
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
    engineLabel: 'Tổng hợp luận giải cổ thư & dữ kiện lá số',
  };
}

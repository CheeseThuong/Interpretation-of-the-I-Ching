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
import {
  buildTargetedZiWeiQaContext,
  extractCleanRawQuestion,
  type AnnualDomainKey,
  type PalaceKey,
  type QaConversationTurn,
  type QaQuestionType,
  type QaTimeHorizonKind,
  type QaTopic,
  type ZiWeiChart,
} from '../ziwei/index.js';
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
  /** Pure user question without any system instructions or wrappers (used by expert_chat). */
  rawQuestion?: string;
  /** Multi-turn session memory (last 4–6 turns) for relative follow-up resolution. */
  conversationHistory?: QaConversationTurn[];
  qaTopic?: QaTopic;
  qaQuestionType?: QaQuestionType;
  qaHorizon?: QaTimeHorizonKind;
  contextMarkdown: string;
  userRequest: string;
  detailMode?: 'unabridged' | 'summary';
  sectionFocus?: string;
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
  if (/câu hỏi của mệnh chủ:|hãy trả lời trực diện, giải thích tận gốc/i.test(normOut)) return true;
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
  question?: string;
  qaTopic?: QaTopic;
  qaQuestionType?: QaQuestionType;
  qaHorizon?: QaTimeHorizonKind;
  conversationHistory?: QaConversationTurn[];
  chartSnapshot?: unknown;
  systemPrompt: string;
  userPrompt: string;
  sectionFocus?: string;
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
          question: params.question,
          qaTopic: params.qaTopic,
          qaQuestionType: params.qaQuestionType,
          qaHorizon: params.qaHorizon,
          conversationHistory: params.conversationHistory?.slice(-6),
          chartSnapshot: params.chartSnapshot,
          systemPrompt: params.systemPrompt,
          userPrompt: params.userPrompt,
          sectionFocus: params.sectionFocus,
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
  const cleanRawQuestion =
    params.mode === 'expert_chat'
      ? extractCleanRawQuestion(params.rawQuestion || params.userRequest)
      : params.rawQuestion;

  // For ZiWei expert_chat with an active chart, auto-build targeted 3D-routed + score-grounded + multi-turn context
  const qaBundle =
    params.mode === 'expert_chat' && params.chart && cleanRawQuestion
      ? buildTargetedZiWeiQaContext(
          params.chart,
          cleanRawQuestion,
          params.palaceKey,
          undefined,
          params.conversationHistory,
        )
      : null;

  const detailMode = params.detailMode ?? 'unabridged';
  const effectiveSubKey = [
    params.subKey || 'default',
    detailMode === 'summary' ? 'summary' : '',
    params.sectionFocus ? `sec_${params.sectionFocus.slice(0, 24)}` : '',
  ]
    .filter(Boolean)
    .join('__');
  const effectiveTargetYear =
    qaBundle?.route.horizon.primaryTargetYear ?? params.targetYear;
  const cacheKey = buildAiCacheKey({
    scopeId: params.scopeId,
    module: params.mode,
    subKey: effectiveSubKey,
    targetYear: effectiveTargetYear,
  });

  // 1. Instant recall from IndexedDB device cache unless user explicitly asks to regenerate
  if (!params.forceRefresh) {
    const cached = await getCachedAiReading(cacheKey);
    if (
      cached &&
      cached.content.trim().length > 80 &&
      !isInvalidOrEchoOutput(cached.content, cleanRawQuestion || params.userRequest)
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

  // 2. Neutral Server-Side Interpretation Proxy (clean separation of rawQuestion vs systemPrompt)
  const systemPrompt = getSystemPromptForMode(params.mode);
  const effectiveContext = qaBundle ? qaBundle.contextMarkdown : params.contextMarkdown;
  const userPrompt =
    params.mode === 'expert_chat' && cleanRawQuestion
      ? `${effectiveContext.slice(0, 24000)}\n\nCÂU HỎI CỤ THỂ:\n${cleanRawQuestion}`
      : `${effectiveContext.slice(0, 34000)}\n\nYÊU CẦU:\n${params.userRequest}${detailMode === 'summary' ? '\n\n(Chế độ Tóm tắt nhanh: súc tích trọng tâm nhất.)' : '\n\n(Chế độ Chuyên sâu toàn diện: khai thác 100% sao tốt & xấu, không cắt ngắn, không lặp câu.)'}`;
  const defaultTokens =
    detailMode === 'summary'
      ? 2200
      : params.mode === 'chart_overview' || params.mode === 'report_chapter'
        ? 5600
        : 4800;
  const proxied = await tryServerInterpretationProxy({
    mode: params.mode,
    annualDomainKey: params.annualDomainKey,
    question: cleanRawQuestion,
    qaTopic: qaBundle?.route.topic ?? params.qaTopic,
    qaQuestionType: qaBundle?.route.questionType ?? params.qaQuestionType,
    qaHorizon: qaBundle?.route.horizon.kind ?? params.qaHorizon,
    conversationHistory: params.conversationHistory,
    chartSnapshot: qaBundle?.liveSnapshot,
    systemPrompt,
    userPrompt,
    sectionFocus: params.sectionFocus,
    maxTokens: Math.min(8192, params.maxTokens ?? defaultTokens),
    signal: params.signal,
    onDelta: params.onDelta,
  });

  if (
    proxied &&
    !isInvalidOrEchoOutput(proxied, cleanRawQuestion || params.userRequest) &&
    !looksTruncated(proxied)
  ) {
    let finalProxied = proxied;
    let passedGuardrail = true;

    const chartForValidation = qaBundle?.futureScan.primaryYearChart ?? params.chart;
    if (chartForValidation) {
      const valMode =
        params.mode === 'expert_chat'
          ? 'expert_chat'
          : params.mode === 'palace_deep'
            ? 'palace_deep'
            : params.mode === 'menh_palace'
              ? 'menh_palace'
              : params.mode === 'annual_pillar'
                ? 'annual_pillar'
                : params.mode === 'temporal_rectification'
                  ? 'temporal'
                  : 'overview';

      const allowedDoubleStarsOverride = qaBundle
        ? qaBundle.futureScan.yearSnapshots.flatMap((ys) =>
            ys.relevantDoubleStars.map((d) => d.pairName),
          )
        : undefined;

      const allowedVerifiedScores = qaBundle
        ? [
            qaBundle.scoreReport.overallScore,
            ...qaBundle.scoreReport.pillars.map((p) => p.score),
            ...qaBundle.scoreReport.palaces.ranked.map((p) => p.score),
          ]
        : undefined;

      const check = validateZiWeiOutput(proxied, chartForValidation, {
        mode: valMode,
        palaceKey:
          qaBundle?.route.primaryPalaceKey ??
          params.palaceKey ??
          (params.mode === 'menh_palace' ? 'menh' : undefined),
        domainKey: params.annualDomainKey,
        qaTopic: qaBundle?.route.topic ?? params.qaTopic,
        allowedStarsOverride: qaBundle?.allowedStars,
        allowedDoubleStarsOverride,
        expectedYear:
          qaBundle && qaBundle.route.horizon.kind === 'explicit_year'
            ? qaBundle.route.horizon.primaryTargetYear
            : undefined,
        expectedYearPillar:
          qaBundle && qaBundle.route.horizon.kind === 'explicit_year'
            ? qaBundle.futureScan.primaryYearChart.annualLayer.yearPillar.label
            : undefined,
        expectedWorstPalaceName: qaBundle?.route.asksWorstPalace
          ? qaBundle.scoreReport.palaces.worstPalaces[0]?.palaceName
          : undefined,
        expectedBestPalaceName: qaBundle?.route.asksBestPalace
          ? qaBundle.scoreReport.palaces.bestPalaces[0]?.palaceName
          : undefined,
        expectedOverallScore: qaBundle?.scoreReport.overallScore,
        allowedVerifiedScores,
      });
      finalProxied = check.sanitizedText;
      if (
        check.hallucinatedStars.length > 0 ||
        check.hallucinatedDoubleStars.length > 0 ||
        check.missingSections.length >= 2 ||
        check.hypotheticalHedgingMatches.length > 0 ||
        (valMode === 'expert_chat' && !check.valid)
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
        targetYear: effectiveTargetYear,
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

  // 3. Graceful Zero-Failure Deterministic Synthesis over 5-layer SSOT, 3D Router, Scoring Engine & Strict ZiWei RAG
  const ragRes = await runOfflineSmartRagSynthesis({
    mode: params.mode,
    title: params.title,
    contextMarkdown: effectiveContext,
    userRequest: cleanRawQuestion || params.userRequest,
    rawQuestion: cleanRawQuestion,
    conversationHistory: params.conversationHistory,
    chart: params.chart,
    palaceKey: qaBundle?.route.primaryPalaceKey ?? params.palaceKey,
    annualDomainKey: params.annualDomainKey,
    detailMode,
    signal: params.signal,
    onDelta: params.onDelta,
  });

  await saveCachedAiReading({
    cacheKey,
    profileId: params.profileId,
    chartId: params.chartId,
    module: params.mode,
    subKey: effectiveSubKey,
    title: params.title,
    targetYear: effectiveTargetYear,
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

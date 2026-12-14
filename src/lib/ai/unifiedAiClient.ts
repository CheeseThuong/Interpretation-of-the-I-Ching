/**
 * Unified Frontend AI Streaming Client (Cloud/Server SSE + Optional In-Browser WebGPU Local Qwen)
 * with live output sanitization and automatic IndexedDB client-side caching.
 */

import { getCloudAiRequestHeaders } from './clientCloudSettings';
import { getSystemPromptForMode, type UnifiedAiModuleMode } from './modulePrompts';
import { sanitizeAiDisplayMarkdown } from './outputSanitizer';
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

  // 1. Check synced device IndexedDB cache first unless forceRefresh is requested
  if (!params.forceRefresh) {
    const cached = await getCachedAiReading(cacheKey);
    if (cached && cached.content.trim().length > 40) {
      const cleanCached = sanitizeAiDisplayMarkdown(cached.content);
      params.onDelta?.(cleanCached);
      return {
        content: cleanCached,
        fromCache: true,
        durationMs: Math.round(performance.now() - startedAt),
        cacheKey,
      };
    }
  }

  // 2. If user explicitly loaded an in-browser WebGPU Local Qwen model, use it seamlessly
  const localState = localAiManager.getState();
  if (localState.status === 'ready' && localState.loadedModelId && localState.activeProfile !== 'rule_only') {
    const systemPrompt = getSystemPromptForMode(params.mode);
    const userPrompt = `${params.contextMarkdown.slice(0, 6500)}\n\nYÊU CẦU:\n${params.userRequest}`;
    const res = await localAiManager.streamGenerate({
      systemPrompt,
      userPrompt,
      temperature: 0.45,
      maxTokens: Math.min(2048, params.maxTokens ?? 1800),
      signal: params.signal,
      onDraftDelta: (_delta, full) => {
        params.onDelta?.(sanitizeAiDisplayMarkdown(full));
      },
    });
    const clean = sanitizeAiDisplayMarkdown(res.content);
    await saveCachedAiReading({
      cacheKey,
      profileId: params.profileId,
      chartId: params.chartId,
      module: params.mode,
      subKey: params.subKey || 'default',
      title: params.title,
      targetYear: params.targetYear,
      content: clean,
    });
    return {
      content: clean,
      fromCache: false,
      durationMs: res.totalDurationMs,
      cacheKey,
    };
  }

  // 3. Stream live from `/api/ai/module` (Vercel Cloud Qwen3-32B / DashScope / OpenRouter / Local Ollama)
  const resp = await fetch('/api/ai/module', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getCloudAiRequestHeaders(),
    },
    signal: params.signal,
    body: JSON.stringify({
      mode: params.mode,
      contextMarkdown: params.contextMarkdown,
      userRequest: params.userRequest,
      maxTokens: params.maxTokens ?? 4096,
    }),
  });

  if (!resp.ok || !resp.body) {
    let errMsg = `Không thể nạp AI (HTTP ${resp.status}). Vui lòng thử lại.`;
    try {
      const json = (await resp.json()) as { error?: string };
      if (json.error) errMsg = json.error;
    } catch {
      // ignore
    }
    throw new Error(errMsg);
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let sseBuf = '';
  let rawFull = '';
  let finalClean: string | null = null;
  let lastEmitTs = 0;

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    sseBuf += decoder.decode(value, { stream: true });
    const frames = sseBuf.split('\n\n');
    sseBuf = frames.pop() ?? '';

    for (const frame of frames) {
      const dataLine = frame.split('\n').find((l) => l.startsWith('data: '));
      if (!dataLine) continue;
      let ev: { type?: string; delta?: string; content?: string; message?: string };
      try {
        ev = JSON.parse(dataLine.slice(6)) as typeof ev;
      } catch {
        continue;
      }

      if (ev.type === 'delta' && ev.delta) {
        rawFull += ev.delta;
        const now = performance.now();
        if (now - lastEmitTs >= 80) {
          lastEmitTs = now;
          params.onDelta?.(sanitizeAiDisplayMarkdown(rawFull));
        }
      } else if (ev.type === 'final' && ev.content) {
        finalClean = sanitizeAiDisplayMarkdown(ev.content);
        params.onDelta?.(finalClean);
      } else if (ev.type === 'error' && ev.message) {
        throw new Error(ev.message);
      }
    }
  }

  const cleanResult = finalClean ?? sanitizeAiDisplayMarkdown(rawFull);
  if (!cleanResult || cleanResult.length < 20) {
    throw new Error('Phản hồi AI bị trống. Vui lòng bấm Thử lại.');
  }

  await saveCachedAiReading({
    cacheKey,
    profileId: params.profileId,
    chartId: params.chartId,
    module: params.mode,
    subKey: params.subKey || 'default',
    title: params.title,
    targetYear: params.targetYear,
    content: cleanResult,
  });

  return {
    content: cleanResult,
    fromCache: false,
    durationMs: Math.round(performance.now() - startedAt),
    cacheKey,
  };
}


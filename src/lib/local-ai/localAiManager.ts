/**
 * In-Browser Local Model Manager & Web Worker Inference Runtime
 * (Master Prompt V5 — Sections 02, 16, 17, 18, 19).
 *
 * Strictly enforces ZERO REMOTE INFERENCE API:
 * - Never calls OpenAI, Qwen Cloud, Groq, OpenRouter, or localhost Ollama HTTP endpoints.
 * - Lazily imports `@mlc-ai/web-llm` ONLY when user inspects cache or initializes a model.
 * - Downloads pinned MLC weights + WASM once (with explicit user consent), caches in
 *   browser Cache Storage, and runs 100% offline thereafter inside `webllm.worker.ts`.
 */

import type { MLCEngineInterface } from '@mlc-ai/web-llm';
import { ThinkTagStreamParser } from '../ai/thinkParser';
import {
  DEFAULT_LOCAL_QWEN_MODEL_ID,
  LOCAL_QWEN_MODELS,
  detectDeviceAiCapabilities,
  getModelSpecById,
  resolveHardwareCompatibleModelId,
  type AdaptiveDeviceProfileId,
  type DeviceAiCapabilities,
} from './modelCatalog';

export type LocalModelStatus =
  | 'not_installed'
  | 'downloading'
  | 'cached'
  | 'initializing'
  | 'ready'
  | 'generating'
  | 'interrupted'
  | 'out_of_memory'
  | 'unsupported_device'
  | 'failed';

export interface LocalInferenceTelemetry {
  lastInitDurationMs: number | null;
  lastTtftMs: number | null;
  lastTokensPerSec: number | null;
  lastTotalDurationMs: number | null;
  completedGenerations: number;
  failedGenerations: number;
}

export interface LocalAiManagerState {
  status: LocalModelStatus;
  activeProfile: AdaptiveDeviceProfileId;
  selectedModelId: string;
  loadedModelId: string | null;
  cachedModelIds: string[];
  downloadProgress: number; // 0..1
  progressText: string;
  errorMessage: string | null;
  capabilities: DeviceAiCapabilities | null;
  telemetry: LocalInferenceTelemetry;
}

const PREFS_STORAGE_KEY = 'chudich_local_ai_prefs_v5';

interface PersistedLocalAiPrefs {
  selectedModelId: string;
  activeProfile: AdaptiveDeviceProfileId;
}

function loadPrefs(): PersistedLocalAiPrefs {
  if (typeof window === 'undefined') {
    return { selectedModelId: DEFAULT_LOCAL_QWEN_MODEL_ID, activeProfile: 'balanced' };
  }
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return { selectedModelId: DEFAULT_LOCAL_QWEN_MODEL_ID, activeProfile: 'balanced' };
    const parsed = JSON.parse(raw) as Partial<PersistedLocalAiPrefs>;
    return {
      selectedModelId: parsed.selectedModelId || DEFAULT_LOCAL_QWEN_MODEL_ID,
      activeProfile: parsed.activeProfile || 'balanced',
    };
  } catch {
    return { selectedModelId: DEFAULT_LOCAL_QWEN_MODEL_ID, activeProfile: 'balanced' };
  }
}

function savePrefs(prefs: PersistedLocalAiPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore quota error
  }
}

export interface LocalStreamGenerateParams {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
  onDraftDelta?: (delta: string, fullSoFar: string) => void;
  onThinkingDelta?: (delta: string) => void;
}

export interface LocalGenerateResult {
  content: string;
  thinking: string;
  modelId: string;
  ttftMs: number;
  totalDurationMs: number;
  tokensPerSec: number | null;
}

class LocalAiManager {
  private state: LocalAiManagerState;
  private listeners = new Set<(s: LocalAiManagerState) => void>();
  private engine: MLCEngineInterface | null = null;
  private worker: Worker | null = null;
  private generationQueue: Promise<unknown> = Promise.resolve();
  private probePromise: Promise<DeviceAiCapabilities> | null = null;

  constructor() {
    const prefs = loadPrefs();
    this.state = {
      status: 'not_installed',
      activeProfile: prefs.activeProfile,
      selectedModelId: prefs.selectedModelId,
      loadedModelId: null,
      cachedModelIds: [],
      downloadProgress: 0,
      progressText: 'Chưa tải mô hình vào bộ nhớ phiên.',
      errorMessage: null,
      capabilities: null,
      telemetry: {
        lastInitDurationMs: null,
        lastTtftMs: null,
        lastTokensPerSec: null,
        lastTotalDurationMs: null,
        completedGenerations: 0,
        failedGenerations: 0,
      },
    };
  }

  getState(): LocalAiManagerState {
    return this.state;
  }

  subscribe(listener: (s: LocalAiManagerState) => void): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private patch(partial: Partial<LocalAiManagerState>) {
    this.state = { ...this.state, ...partial };
    for (const fn of this.listeners) {
      fn(this.state);
    }
  }

  /** Probes WebGPU, shader-f16, storage quota, and scans Cache Storage for already-downloaded MLC models. */
  async refreshEnvironment(): Promise<DeviceAiCapabilities> {
    if (this.probePromise) return this.probePromise;
    this.probePromise = (async () => {
      const caps = await detectDeviceAiCapabilities();
      let cachedModelIds: string[] = [];

      if (typeof window !== 'undefined' && 'caches' in window) {
        try {
          const webllm = await import('@mlc-ai/web-llm');
          const candidates = new Set<string>();
          for (const m of LOCAL_QWEN_MODELS) {
            candidates.add(m.id);
            candidates.add(m.f32FallbackId);
          }
          const checks = await Promise.all(
            [...candidates].map(async (id) => {
              try {
                const ok = await webllm.hasModelInCache(id);
                return ok ? id : null;
              } catch {
                return null;
              }
            }),
          );
          cachedModelIds = checks.filter((x): x is string => Boolean(x));
        } catch {
          cachedModelIds = [];
        }
      }

      const effSelected = caps.webgpuAvailable
        ? resolveHardwareCompatibleModelId(this.state.selectedModelId, caps.shaderF16Supported)
        : this.state.selectedModelId;

      let nextStatus = this.state.status;
      if (this.state.loadedModelId && this.engine) {
        nextStatus = 'ready';
      } else if (!caps.webgpuAvailable) {
        nextStatus = 'unsupported_device';
      } else if (cachedModelIds.includes(effSelected)) {
        nextStatus = 'cached';
      } else if (
        nextStatus !== 'downloading' &&
        nextStatus !== 'initializing' &&
        nextStatus !== 'generating'
      ) {
        nextStatus = 'not_installed';
      }

      const nextProfile = !caps.webgpuAvailable ? 'rule_only' : this.state.activeProfile;
      this.patch({
        capabilities: caps,
        cachedModelIds,
        selectedModelId: effSelected,
        activeProfile: nextProfile,
        status: nextStatus,
        progressText:
          nextStatus === 'ready'
            ? `Sẵn sàng trên thiết bị (${this.state.loadedModelId})`
            : nextStatus === 'cached'
              ? `Đã lưu cache cục bộ (${effSelected}) — nhấn "Khởi tạo mô hình" để nạp vào WebGPU.`
              : nextStatus === 'unsupported_device'
                ? caps.unsupportedReason || 'Thiết bị chưa hỗ trợ WebGPU.'
                : 'Chưa cài đặt mô hình trên trình duyệt này.',
      });
      return caps;
    })().finally(() => {
      this.probePromise = null;
    });

    return this.probePromise;
  }

  selectModel(modelId: string) {
    const caps = this.state.capabilities;
    const effId = caps?.webgpuAvailable
      ? resolveHardwareCompatibleModelId(modelId, caps.shaderF16Supported)
      : modelId;
    const spec = getModelSpecById(effId);
    const nextProfile =
      this.state.activeProfile === 'rule_only'
        ? 'rule_only'
        : (spec?.profile ?? this.state.activeProfile);

    savePrefs({ selectedModelId: effId, activeProfile: nextProfile });

    const isLoaded = this.state.loadedModelId === effId && Boolean(this.engine);
    const isCached = this.state.cachedModelIds.includes(effId);
    this.patch({
      selectedModelId: effId,
      activeProfile: nextProfile,
      errorMessage: null,
      status: isLoaded
        ? 'ready'
        : !caps || caps.webgpuAvailable
          ? isCached
            ? 'cached'
            : 'not_installed'
          : 'unsupported_device',
    });
  }

  setAdaptiveProfile(profile: AdaptiveDeviceProfileId) {
    let nextModelId = this.state.selectedModelId;
    if (profile === 'light') nextModelId = 'Qwen3-1.7B-q4f16_1-MLC';
    else if (profile === 'balanced') nextModelId = 'Qwen3-4B-q4f16_1-MLC';
    else if (profile === 'advanced') nextModelId = 'Qwen3-8B-q4f16_1-MLC';

    const caps = this.state.capabilities;
    if (caps?.webgpuAvailable) {
      nextModelId = resolveHardwareCompatibleModelId(nextModelId, caps.shaderF16Supported);
    }
    savePrefs({ selectedModelId: nextModelId, activeProfile: profile });
    this.patch({ activeProfile: profile, selectedModelId: nextModelId });
  }

  /**
   * Downloads (if not yet cached) and initializes the selected MLC Qwen3 model inside
   * our dedicated Web Worker. Requires explicit user invocation (never auto-downloads GBs).
   */
  async initializeSelectedModel(): Promise<boolean> {
    const caps = await this.refreshEnvironment();
    if (!caps.webgpuAvailable) {
      this.patch({
        status: 'unsupported_device',
        errorMessage: caps.unsupportedReason || 'Trình duyệt không hỗ trợ WebGPU.',
      });
      return false;
    }

    const targetModelId = resolveHardwareCompatibleModelId(
      this.state.selectedModelId,
      caps.shaderF16Supported,
    );

    if (this.engine && this.state.loadedModelId === targetModelId) {
      this.patch({ status: 'ready', errorMessage: null });
      return true;
    }

    const isAlreadyCached = this.state.cachedModelIds.includes(targetModelId);
    if (!isAlreadyCached && typeof navigator !== 'undefined' && !navigator.onLine) {
      this.patch({
        status: 'not_installed',
        errorMessage: `Mô hình ${targetModelId} chưa có trong bộ nhớ cục bộ và thiết bị đang ngoại tuyến. Bạn vẫn dùng đầy đủ chế độ Luận Giải Quy Tắc (Rule-only Mode).`,
      });
      return false;
    }

    // Check available storage quota before starting multi-hundred-MB download
    const spec = getModelSpecById(targetModelId);
    if (
      !isAlreadyCached &&
      spec &&
      caps.storageFreeMB !== null &&
      caps.storageFreeMB < spec.approxDownloadMB + 150
    ) {
      this.patch({
        status: 'out_of_memory',
        errorMessage: `Dung lượng lưu trữ trình duyệt còn trống (${caps.storageFreeMB} MB) không đủ để tải ${spec.label} (~${spec.approxDownloadMB} MB).`,
      });
      return false;
    }

    await this.unloadModel();

    const initStartedAt = performance.now();
    this.patch({
      status: isAlreadyCached ? 'initializing' : 'downloading',
      downloadProgress: 0,
      progressText: isAlreadyCached
        ? `Đang nạp ${targetModelId} từ cache cục bộ vào WebGPU...`
        : `Đang tải ${targetModelId} về bộ nhớ trình duyệt...`,
      errorMessage: null,
    });

    try {
      const webllm = await import('@mlc-ai/web-llm');
      const worker = new Worker(new URL('./webllm.worker.ts', import.meta.url), {
        type: 'module',
      });

      worker.addEventListener('error', (ev) => {
        this.patch({
          status: 'failed',
          loadedModelId: null,
          errorMessage: `Web Worker gặp sự cố: ${ev.message || 'worker crash'}`,
        });
      });

      this.worker = worker;

      const engine = await webllm.CreateWebWorkerMLCEngine(worker, targetModelId, {
        initProgressCallback: (report) => {
          const pct = Math.max(0, Math.min(1, report.progress ?? 0));
          const loadingFromCache = /cache|loading model from/i.test(report.text);
          this.patch({
            status: pct >= 0.99 || loadingFromCache || isAlreadyCached ? 'initializing' : 'downloading',
            downloadProgress: pct,
            progressText: report.text || `Tiến trình ${(pct * 100).toFixed(0)}%`,
          });
        },
      });

      this.engine = engine;
      const initDurationMs = Math.round(performance.now() - initStartedAt);
      const updatedCached = Array.from(new Set([...this.state.cachedModelIds, targetModelId]));

      this.patch({
        status: 'ready',
        loadedModelId: targetModelId,
        selectedModelId: targetModelId,
        cachedModelIds: updatedCached,
        downloadProgress: 1,
        progressText: `Đã sẵn sàng (${targetModelId} · nạp trong ${(initDurationMs / 1000).toFixed(1)}s — chạy 100% trên thiết bị)`,
        errorMessage: null,
        telemetry: {
          ...this.state.telemetry,
          lastInitDurationMs: initDurationMs,
        },
      });
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isOom = /out of memory|oom|allocation|buffer|device lost/i.test(msg);
      await this.unloadModel();
      this.patch({
        status: isOom ? 'out_of_memory' : 'failed',
        errorMessage: isOom
          ? `Không đủ bộ nhớ VRAM/WebGPU khi nạp ${targetModelId}: ${msg}. Hãy chọn mô hình nhẹ hơn (Qwen3 1.7B hoặc 0.6B) hoặc Rule-only Mode.`
          : `Không thể khởi tạo mô hình ${targetModelId}: ${msg}`,
      });
      return false;
    }
  }

  /** Releases WebGPU buffers and terminates the Web Worker cleanly. */
  async unloadModel(): Promise<void> {
    try {
      if (this.engine) {
        await this.engine.unload();
      }
    } catch {
      // ignore unload error
    } finally {
      this.engine = null;
      if (this.worker) {
        this.worker.terminate();
        this.worker = null;
      }
      const isCached = this.state.cachedModelIds.includes(this.state.selectedModelId);
      if (this.state.loadedModelId) {
        this.patch({
          loadedModelId: null,
          status: isCached ? 'cached' : 'not_installed',
          progressText: isCached
            ? `Đã giải phóng VRAM (${this.state.selectedModelId} vẫn lưu trong cache offline).`
            : 'Đã giải phóng mô hình khỏi bộ nhớ.',
        });
      }
    }
  }

  /** Deletes cached weights/WASM for a specific model from browser Cache Storage. */
  async deleteCachedModel(modelId: string): Promise<void> {
    if (this.state.loadedModelId === modelId) {
      await this.unloadModel();
    }
    try {
      const webllm = await import('@mlc-ai/web-llm');
      await webllm.deleteModelAllInfoInCache(modelId);
    } catch {
      // ignore if already absent
    }
    await this.refreshEnvironment();
  }

  /** Cancels an in-flight streaming generation without destroying the loaded model. */
  cancelGeneration(): void {
    if (this.engine && this.state.status === 'generating') {
      try {
        this.engine.interruptGenerate();
      } catch {
        // ignore
      }
      this.patch({
        status: 'interrupted',
        progressText: 'Đã dừng sinh nội dung theo yêu cầu.',
      });
      setTimeout(() => {
        if (this.engine && this.state.status === 'interrupted') {
          this.patch({
            status: 'ready',
            progressText: `Sẵn sàng (${this.state.loadedModelId})`,
          });
        }
      }, 600);
    }
  }

  /**
   * Queued, streaming, non-blocking in-browser generation via WebWorkerMLCEngine.
   * Zero HTTP requests!
   */
  streamGenerate(params: LocalStreamGenerateParams): Promise<LocalGenerateResult> {
    const task = this.generationQueue.then(() => this.executeStreamGenerate(params));
    this.generationQueue = task.catch(() => {});
    return task;
  }

  private async executeStreamGenerate(
    params: LocalStreamGenerateParams,
  ): Promise<LocalGenerateResult> {
    if (this.state.activeProfile === 'rule_only') {
      throw new Error(
        'Đang ở Chế độ Quy Tắc Thuần Túy (Rule-only Mode). Chuyển sang Light/Balanced Mode và khởi tạo mô hình để dùng Qwen Local.',
      );
    }

    if (!this.engine || !this.state.loadedModelId) {
      throw new Error(
        'Mô hình Qwen Local chưa được khởi tạo trên thiết bị. Vui lòng mở trung tâm Local AI để tải/khởi tạo mô hình trước (hệ thống không tự tải nhiều GB khi chưa có sự đồng ý của bạn).',
      );
    }

    const activeModelId = this.state.loadedModelId;
    const spec = getModelSpecById(activeModelId);
    const maxTokens = Math.min(params.maxTokens ?? 1100, spec?.maxOutputTokens ?? 1350);
    const timeoutMs = params.timeoutMs ?? 120_000;

    this.patch({
      status: 'generating',
      errorMessage: null,
      progressText: `Đang luận giải cục bộ bằng ${activeModelId}...`,
    });

    const startedAt = performance.now();
    let firstTokenAt: number | null = null;
    let approxTokenChunks = 0;
    let fullContent = '';
    let fullThinking = '';
    const thinkParser = new ThinkTagStreamParser();

    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      try {
        this.engine?.interruptGenerate();
      } catch {
        // ignore
      }
    }, timeoutMs);

    const onAbort = () => {
      try {
        this.engine?.interruptGenerate();
      } catch {
        // ignore
      }
    };
    params.signal?.addEventListener('abort', onAbort, { once: true });

    try {
      const stream = await this.engine.chat.completions.create({
        stream: true,
        temperature: params.temperature ?? 0.25,
        top_p: 0.9,
        max_tokens: maxTokens,
        messages: [
          { role: 'system', content: params.systemPrompt },
          { role: 'user', content: `${params.userPrompt}\n/no_think` },
        ],
      });

      for await (const chunk of stream) {
        if (params.signal?.aborted) {
          throw new DOMException('Đã hủy luận giải.', 'AbortError');
        }
        if (timedOut) {
          throw new Error(`Quá thời gian chờ (${Math.round(timeoutMs / 1000)}s) trên thiết bị.`);
        }
        const deltaRaw = chunk.choices?.[0]?.delta?.content ?? '';
        if (!deltaRaw) continue;
        if (firstTokenAt === null) {
          firstTokenAt = performance.now();
        }
        approxTokenChunks++;
        const { thinkingDelta, contentDelta } = thinkParser.push(deltaRaw);
        if (thinkingDelta) {
          fullThinking += thinkingDelta;
          params.onThinkingDelta?.(thinkingDelta);
        }
        if (contentDelta) {
          fullContent += contentDelta;
          params.onDraftDelta?.(contentDelta, fullContent);
        }
      }

      const tail = thinkParser.flush();
      if (tail.thinkingDelta) {
        fullThinking += tail.thinkingDelta;
        params.onThinkingDelta?.(tail.thinkingDelta);
      }
      if (tail.contentDelta) {
        fullContent += tail.contentDelta;
        params.onDraftDelta?.(tail.contentDelta, fullContent);
      }

      const endedAt = performance.now();
      const totalDurationMs = Math.round(endedAt - startedAt);
      const ttftMs = firstTokenAt ? Math.round(firstTokenAt - startedAt) : totalDurationMs;
      const genWindowSec = firstTokenAt ? Math.max(0.05, (endedAt - firstTokenAt) / 1000) : totalDurationMs / 1000;
      const tokensPerSec =
        approxTokenChunks > 1 ? Number((approxTokenChunks / genWindowSec).toFixed(1)) : null;

      this.patch({
        status: 'ready',
        progressText: `Hoàn tất (${activeModelId}${tokensPerSec ? ` · ${tokensPerSec} tok/s` : ''})`,
        telemetry: {
          ...this.state.telemetry,
          lastTtftMs: ttftMs,
          lastTokensPerSec: tokensPerSec,
          lastTotalDurationMs: totalDurationMs,
          completedGenerations: this.state.telemetry.completedGenerations + 1,
        },
      });

      return {
        content: fullContent.trim(),
        thinking: fullThinking.trim(),
        modelId: activeModelId,
        ttftMs,
        totalDurationMs,
        tokensPerSec,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isAbort = (err as Error)?.name === 'AbortError' || params.signal?.aborted;
      const isOom = /out of memory|oom|device lost/i.test(msg);

      if (isOom) {
        await this.unloadModel();
      }

      this.patch({
        status: isOom ? 'out_of_memory' : this.engine ? 'ready' : 'failed',
        errorMessage: isAbort ? null : msg,
        telemetry: {
          ...this.state.telemetry,
          failedGenerations: isAbort
            ? this.state.telemetry.failedGenerations
            : this.state.telemetry.failedGenerations + 1,
        },
      });
      throw err;
    } finally {
      clearTimeout(timer);
      params.signal?.removeEventListener('abort', onAbort);
    }
  }
}

export const localAiManager = new LocalAiManager();


/**
 * In-Browser 3-Mode 100% Free Client-Side AI Manager.
 *
 * ZERO PAID APIs · ZERO API KEYS · ZERO SERVER HTTP 500:
 *   Mode 1 (`offline_rag`)  — Smart Offline RAG Engine (0 MB, no GPU, works everywhere including Offline/Mobile)
 *   Mode 2 (`wasm_cpu`)     — Lightweight CPU/WASM LLM via `@huggingface/transformers` (PC without GPU, RAM >= 4-8 GB)
 *   Mode 3 (`webgpu_local`) — WebGPU Local LLM via `@mlc-ai/web-llm` Web Worker (PC with WebGPU GPU, RAM >= 8 GB)
 */

import type { MLCEngineInterface } from '@mlc-ai/web-llm';
import { ThinkTagStreamParser } from '../ai/thinkParser';
import {
  DEFAULT_LOCAL_QWEN_MODEL_ID,
  DEFAULT_WASM_MODEL_ID,
  LOCAL_QWEN_MODELS,
  WASM_CPU_MODELS,
  detectDeviceAiCapabilities,
  getModelSpecById,
  resolveHardwareCompatibleModelId,
  type AdaptiveDeviceProfileId,
  type DeviceAiCapabilities,
  type FreeAiModeId,
} from './modelCatalog';
import {
  clearCachedWasmModel,
  generateWithWasmModel,
  getLoadedWasmModelId,
  initializeWasmModel,
  listCachedWasmModels,
  unloadWasmModel,
} from './wasmLlmRunner';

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
  activeMode: FreeAiModeId;
  activeProfile: AdaptiveDeviceProfileId;
  selectedModelId: string;
  selectedWasmModelId: string;
  loadedModelId: string | null;
  loadedRuntime: 'webgpu' | 'wasm' | null;
  cachedModelIds: string[];
  cachedWasmModelIds: string[];
  downloadProgress: number; // 0..1
  progressText: string;
  errorMessage: string | null;
  capabilities: DeviceAiCapabilities | null;
  telemetry: LocalInferenceTelemetry;
}

const PREFS_STORAGE_KEY = 'chudich_free_ai_prefs_v7';

interface PersistedLocalAiPrefs {
  activeMode: FreeAiModeId;
  selectedModelId: string;
  selectedWasmModelId: string;
  activeProfile: AdaptiveDeviceProfileId;
}

function loadPrefs(): PersistedLocalAiPrefs {
  const defaults: PersistedLocalAiPrefs = {
    activeMode: 'offline_rag',
    selectedModelId: DEFAULT_LOCAL_QWEN_MODEL_ID,
    selectedWasmModelId: DEFAULT_WASM_MODEL_ID,
    activeProfile: 'rule_only',
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistedLocalAiPrefs>;
    const mode: FreeAiModeId =
      parsed.activeMode === 'wasm_cpu' || parsed.activeMode === 'webgpu_local'
        ? parsed.activeMode
        : 'offline_rag';
    return {
      activeMode: mode,
      selectedModelId: parsed.selectedModelId || DEFAULT_LOCAL_QWEN_MODEL_ID,
      selectedWasmModelId: parsed.selectedWasmModelId || DEFAULT_WASM_MODEL_ID,
      activeProfile: parsed.activeProfile || (mode === 'offline_rag' ? 'rule_only' : 'balanced'),
    };
  } catch {
    return defaults;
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
  runtime: 'webgpu' | 'wasm';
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
      status: prefs.activeMode === 'offline_rag' ? 'ready' : 'not_installed',
      activeMode: prefs.activeMode,
      activeProfile: prefs.activeProfile,
      selectedModelId: prefs.selectedModelId,
      selectedWasmModelId: prefs.selectedWasmModelId,
      loadedModelId: null,
      loadedRuntime: null,
      cachedModelIds: [],
      cachedWasmModelIds: [],
      downloadProgress: 0,
      progressText: 'Chế độ 1 (Offline Smart RAG · 0 MB) đang sẵn sàng phục vụ tức thì.',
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

  /** Probes WebGPU, WebGL2, WASM SIMD, CPU cores, RAM, storage quota, and cached models. */
  async refreshEnvironment(): Promise<DeviceAiCapabilities> {
    if (this.probePromise) return this.probePromise;
    this.probePromise = (async () => {
      const caps = await detectDeviceAiCapabilities();
      let cachedModelIds: string[] = [];
      let cachedWasmModelIds: string[] = [];

      if (typeof window !== 'undefined' && 'caches' in window) {
        try {
          cachedWasmModelIds = await listCachedWasmModels(WASM_CPU_MODELS.map((m) => m.id));
        } catch {
          cachedWasmModelIds = [];
        }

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

      const hasLoadedWebGpu = Boolean(this.engine && this.state.loadedRuntime === 'webgpu');
      const hasLoadedWasm = Boolean(getLoadedWasmModelId() && this.state.loadedRuntime === 'wasm');

      let nextStatus = this.state.status;
      if (this.state.activeMode === 'offline_rag') {
        nextStatus = 'ready';
      } else if (hasLoadedWebGpu || hasLoadedWasm) {
        nextStatus = 'ready';
      } else if (this.state.activeMode === 'webgpu_local' && !caps.webgpuAvailable) {
        nextStatus = 'unsupported_device';
      } else if (
        this.state.activeMode === 'webgpu_local' &&
        cachedModelIds.includes(effSelected)
      ) {
        nextStatus = 'cached';
      } else if (
        this.state.activeMode === 'wasm_cpu' &&
        cachedWasmModelIds.includes(this.state.selectedWasmModelId)
      ) {
        nextStatus = 'cached';
      } else if (
        nextStatus !== 'downloading' &&
        nextStatus !== 'initializing' &&
        nextStatus !== 'generating'
      ) {
        nextStatus = 'not_installed';
      }

      const nextProfile = !caps.webgpuAvailable && this.state.activeMode === 'webgpu_local'
        ? 'rule_only'
        : this.state.activeProfile;

      this.patch({
        capabilities: caps,
        cachedModelIds,
        cachedWasmModelIds,
        selectedModelId: effSelected,
        activeProfile: nextProfile,
        status: nextStatus,
        progressText:
          this.state.activeMode === 'offline_rag'
            ? 'Chế độ 1 (Offline Smart RAG · 0 MB · Không cần GPU) đang sẵn sàng.'
            : hasLoadedWebGpu || hasLoadedWasm
              ? `Đang chạy cục bộ trên thiết bị (${this.state.loadedModelId}).`
              : nextStatus === 'cached'
                ? 'Mô hình đã có sẵn trong bộ nhớ đệm Offline — bấm "Khởi tạo" để kích hoạt.'
                : 'Chế độ 1 luôn sẵn sàng tức thì; bạn có thể tải thêm mô hình cục bộ bất cứ lúc nào.',
      });
      return caps;
    })().finally(() => {
      this.probePromise = null;
    });

    return this.probePromise;
  }

  /** Switches between the 3 100% Free Client-Side AI Modes. */
  setFreeAiMode(mode: FreeAiModeId): void {
    const caps = this.state.capabilities;
    const nextProfile: AdaptiveDeviceProfileId =
      mode === 'offline_rag' ? 'rule_only' : mode === 'wasm_cpu' ? 'light' : 'balanced';

    savePrefs({
      activeMode: mode,
      selectedModelId: this.state.selectedModelId,
      selectedWasmModelId: this.state.selectedWasmModelId,
      activeProfile: nextProfile,
    });

    const isLoadedForMode =
      (mode === 'webgpu_local' && Boolean(this.engine && this.state.loadedRuntime === 'webgpu')) ||
      (mode === 'wasm_cpu' && Boolean(getLoadedWasmModelId() && this.state.loadedRuntime === 'wasm'));

    const nextStatus: LocalModelStatus =
      mode === 'offline_rag'
        ? 'ready'
        : isLoadedForMode
          ? 'ready'
          : mode === 'webgpu_local' && caps && !caps.webgpuAvailable
            ? 'unsupported_device'
            : mode === 'wasm_cpu' && this.state.cachedWasmModelIds.includes(this.state.selectedWasmModelId)
              ? 'cached'
              : mode === 'webgpu_local' && this.state.cachedModelIds.includes(this.state.selectedModelId)
                ? 'cached'
                : 'not_installed';

    this.patch({
      activeMode: mode,
      activeProfile: nextProfile,
      status: nextStatus,
      errorMessage: null,
      progressText:
        mode === 'offline_rag'
          ? 'Đã bật Chế độ 1 — Động cơ Luận giải Thông minh Offline RAG (0 MB · Tức thì).'
          : mode === 'wasm_cpu'
            ? isLoadedForMode
              ? `Đang dùng Chế độ 2 CPU/WASM (${this.state.loadedModelId}).`
              : 'Đã chọn Chế độ 2 (CPU/WASM). Bấm "Tải & Khởi tạo" bên dưới (khi chưa tải sẽ tự dùng Chế độ 1).'
            : isLoadedForMode
              ? `Đang dùng Chế độ 3 WebGPU (${this.state.loadedModelId}).`
              : 'Đã chọn Chế độ 3 (WebGPU Cục bộ). Bấm "Tải & Khởi tạo" bên dưới (khi chưa tải sẽ tự dùng Chế độ 1).',
    });
  }

  selectModel(modelId: string) {
    const spec = getModelSpecById(modelId);
    if (spec?.runtime === 'wasm') {
      savePrefs({
        activeMode: 'wasm_cpu',
        selectedModelId: this.state.selectedModelId,
        selectedWasmModelId: spec.id,
        activeProfile: 'light',
      });
      this.patch({
        activeMode: 'wasm_cpu',
        selectedWasmModelId: spec.id,
        activeProfile: 'light',
        errorMessage: null,
      });
      return;
    }

    const caps = this.state.capabilities;
    const effId = caps?.webgpuAvailable
      ? resolveHardwareCompatibleModelId(modelId, caps.shaderF16Supported)
      : modelId;
    const nextProfile = spec?.profile ?? 'balanced';

    savePrefs({
      activeMode: 'webgpu_local',
      selectedModelId: effId,
      selectedWasmModelId: this.state.selectedWasmModelId,
      activeProfile: nextProfile,
    });

    const isLoaded = this.state.loadedModelId === effId && Boolean(this.engine);
    const isCached = this.state.cachedModelIds.includes(effId);
    this.patch({
      activeMode: 'webgpu_local',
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
    if (profile === 'rule_only') {
      this.setFreeAiMode('offline_rag');
      return;
    }
    let nextModelId = this.state.selectedModelId;
    if (profile === 'light') nextModelId = 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC';
    else if (profile === 'balanced') nextModelId = 'Qwen2.5-3B-Instruct-q4f16_1-MLC';
    else if (profile === 'advanced') nextModelId = 'Qwen3-4B-q4f16_1-MLC';

    const caps = this.state.capabilities;
    if (caps?.webgpuAvailable) {
      nextModelId = resolveHardwareCompatibleModelId(nextModelId, caps.shaderF16Supported);
    }
    savePrefs({
      activeMode: 'webgpu_local',
      selectedModelId: nextModelId,
      selectedWasmModelId: this.state.selectedWasmModelId,
      activeProfile: profile,
    });
    this.patch({
      activeMode: 'webgpu_local',
      activeProfile: profile,
      selectedModelId: nextModelId,
    });
  }

  /** Mode 2: Downloads (if not cached) and initializes a lightweight ONNX/WASM model on CPU (no GPU needed). */
  async initializeWasmModelById(modelId?: string): Promise<boolean> {
    const targetId = modelId || this.state.selectedWasmModelId || DEFAULT_WASM_MODEL_ID;
    const isCached = this.state.cachedWasmModelIds.includes(targetId);

    if (!isCached && typeof navigator !== 'undefined' && !navigator.onLine) {
      this.patch({
        status: 'ready',
        activeMode: 'offline_rag',
        errorMessage:
          'Thiết bị đang ngoại tuyến và mô hình WASM chưa có trong cache. Hệ thống đã chuyển mượt sang Chế độ 1 (Offline Smart RAG).',
      });
      return false;
    }

    await this.unloadModel();
    const initStartedAt = performance.now();
    this.patch({
      activeMode: 'wasm_cpu',
      selectedWasmModelId: targetId,
      status: isCached ? 'initializing' : 'downloading',
      downloadProgress: 0.05,
      progressText: `Đang khởi tạo mô hình CPU/WASM miễn phí (${targetId})...`,
      errorMessage: null,
    });

    try {
      const loadedId = await initializeWasmModel(targetId, (pct, text) => {
        this.patch({
          status: pct >= 0.99 ? 'initializing' : 'downloading',
          downloadProgress: pct,
          progressText: text,
        });
      });

      const initDurationMs = Math.round(performance.now() - initStartedAt);
      const nextCached = Array.from(new Set([...this.state.cachedWasmModelIds, loadedId]));
      savePrefs({
        activeMode: 'wasm_cpu',
        selectedModelId: this.state.selectedModelId,
        selectedWasmModelId: loadedId,
        activeProfile: 'light',
      });

      this.patch({
        activeMode: 'wasm_cpu',
        status: 'ready',
        loadedModelId: loadedId,
        loadedRuntime: 'wasm',
        cachedWasmModelIds: nextCached,
        downloadProgress: 1,
        progressText: `Chế độ 2 CPU/WASM sẵn sàng (${loadedId} · ${(initDurationMs / 1000).toFixed(1)}s — không cần GPU).`,
        errorMessage: null,
        telemetry: {
          ...this.state.telemetry,
          lastInitDurationMs: initDurationMs,
        },
      });
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      await unloadWasmModel();
      this.patch({
        status: 'ready',
        activeMode: 'offline_rag',
        loadedModelId: null,
        loadedRuntime: null,
        errorMessage: `Không thể nạp mô hình CPU/WASM (${msg}). Hệ thống tự động dùng Chế độ 1 (Offline Smart RAG) để không gián đoạn trải nghiệm.`,
      });
      return false;
    }
  }

  /** Mode 3: Downloads (if not yet cached) and initializes the selected MLC WebGPU model. */
  async initializeSelectedModel(): Promise<boolean> {
    const caps = await this.refreshEnvironment();
    if (!caps.webgpuAvailable) {
      this.patch({
        status: 'ready',
        activeMode: 'offline_rag',
        errorMessage:
          'Thiết bị không có WebGPU. Hệ thống tự động chuyển sang Chế độ 1 (Offline Smart RAG · 0 MB) hoặc bạn có thể chọn Chế độ 2 (CPU/WASM).',
      });
      return false;
    }

    const targetModelId = resolveHardwareCompatibleModelId(
      this.state.selectedModelId,
      caps.shaderF16Supported,
    );

    if (this.engine && this.state.loadedModelId === targetModelId && this.state.loadedRuntime === 'webgpu') {
      this.patch({ status: 'ready', activeMode: 'webgpu_local', errorMessage: null });
      return true;
    }

    const isAlreadyCached = this.state.cachedModelIds.includes(targetModelId);
    if (!isAlreadyCached && typeof navigator !== 'undefined' && !navigator.onLine) {
      this.patch({
        status: 'ready',
        activeMode: 'offline_rag',
        errorMessage:
          'Thiết bị đang ngoại tuyến và mô hình WebGPU chưa lưu cache. Hệ thống dùng Chế độ 1 (Offline Smart RAG).',
      });
      return false;
    }

    const spec = getModelSpecById(targetModelId);
    if (
      !isAlreadyCached &&
      spec &&
      caps.storageFreeMB !== null &&
      caps.storageFreeMB < spec.approxDownloadMB + 150
    ) {
      this.patch({
        status: 'out_of_memory',
        errorMessage: `Dung lượng lưu trữ còn trống (${caps.storageFreeMB} MB) chưa đủ cho ${spec.label} (~${spec.approxDownloadMB} MB). Chế độ 1 vẫn hoạt động bình thường.`,
      });
      return false;
    }

    await this.unloadModel();

    const initStartedAt = performance.now();
    this.patch({
      activeMode: 'webgpu_local',
      status: isAlreadyCached ? 'initializing' : 'downloading',
      downloadProgress: 0,
      progressText: isAlreadyCached
        ? `Đang nạp ${targetModelId} từ cache cục bộ vào WebGPU...`
        : `Đang tải ${targetModelId} miễn phí về bộ nhớ trình duyệt...`,
      errorMessage: null,
    });

    try {
      const webllm = await import('@mlc-ai/web-llm');
      const worker = new Worker(new URL('./webllm.worker.ts', import.meta.url), {
        type: 'module',
      });

      worker.addEventListener('error', (ev) => {
        this.patch({
          status: 'ready',
          activeMode: 'offline_rag',
          loadedModelId: null,
          loadedRuntime: null,
          errorMessage: `WebGPU Worker gặp sự cố (${ev.message || 'worker error'}). Đã tự chuyển về Chế độ 1.`,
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
      savePrefs({
        activeMode: 'webgpu_local',
        selectedModelId: targetModelId,
        selectedWasmModelId: this.state.selectedWasmModelId,
        activeProfile: spec?.profile ?? 'balanced',
      });

      this.patch({
        activeMode: 'webgpu_local',
        status: 'ready',
        loadedModelId: targetModelId,
        loadedRuntime: 'webgpu',
        selectedModelId: targetModelId,
        cachedModelIds: updatedCached,
        downloadProgress: 1,
        progressText: `Chế độ 3 WebGPU sẵn sàng (${targetModelId} · ${(initDurationMs / 1000).toFixed(1)}s — 100% cục bộ)`,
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
        status: isOom ? 'out_of_memory' : 'ready',
        activeMode: 'offline_rag',
        errorMessage: isOom
          ? `Không đủ VRAM khi nạp ${targetModelId}. Hệ thống đã tự động chuyển về Chế độ 1 (Offline Smart RAG).`
          : `Không thể khởi tạo WebGPU (${msg}). Đã tự chuyển mượt sang Chế độ 1 (Offline Smart RAG).`,
      });
      return false;
    }
  }

  /** Releases WebGPU or WASM memory cleanly. */
  async unloadModel(): Promise<void> {
    try {
      if (this.engine) {
        await this.engine.unload();
      }
      if (getLoadedWasmModelId()) {
        await unloadWasmModel();
      }
    } catch {
      // ignore unload error
    } finally {
      this.engine = null;
      if (this.worker) {
        this.worker.terminate();
        this.worker = null;
      }
      if (this.state.loadedModelId) {
        this.patch({
          loadedModelId: null,
          loadedRuntime: null,
          status: this.state.activeMode === 'offline_rag' ? 'ready' : 'cached',
          progressText: 'Đã giải phóng bộ nhớ mô hình (dữ liệu cache offline vẫn được giữ).',
        });
      }
    }
  }

  /** Deletes cached weights for either WebGPU MLC or WASM ONNX models. */
  async deleteCachedModel(modelId: string): Promise<void> {
    if (this.state.loadedModelId === modelId) {
      await this.unloadModel();
    }
    const spec = getModelSpecById(modelId);
    if (spec?.runtime === 'wasm') {
      await clearCachedWasmModel(modelId);
    } else {
      try {
        const webllm = await import('@mlc-ai/web-llm');
        await webllm.deleteModelAllInfoInCache(modelId);
      } catch {
        // ignore if already absent
      }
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

  /** Queued in-browser generation supporting both Mode 3 (WebGPU) and Mode 2 (CPU/WASM). */
  streamGenerate(params: LocalStreamGenerateParams): Promise<LocalGenerateResult> {
    const task = this.generationQueue.then(() => this.executeStreamGenerate(params));
    this.generationQueue = task.catch(() => {});
    return task;
  }

  private async executeStreamGenerate(
    params: LocalStreamGenerateParams,
  ): Promise<LocalGenerateResult> {
    // Mode 2: CPU/WASM runtime
    if (this.state.loadedRuntime === 'wasm' && getLoadedWasmModelId()) {
      const activeModelId = getLoadedWasmModelId()!;
      this.patch({
        status: 'generating',
        errorMessage: null,
        progressText: `Đang suy luận bằng Chế độ 2 CPU/WASM (${activeModelId})...`,
      });
      try {
        const res = await generateWithWasmModel({
          systemPrompt: params.systemPrompt,
          userPrompt: params.userPrompt,
          maxNewTokens: Math.min(900, params.maxTokens ?? 750),
          temperature: params.temperature ?? 0.45,
          signal: params.signal,
          onDraftDelta: params.onDraftDelta,
        });
        this.patch({
          status: 'ready',
          progressText: `Hoàn tất CPU/WASM (${activeModelId} · ${(res.durationMs / 1000).toFixed(1)}s)`,
          telemetry: {
            ...this.state.telemetry,
            lastTotalDurationMs: res.durationMs,
            completedGenerations: this.state.telemetry.completedGenerations + 1,
          },
        });
        return {
          content: res.content,
          thinking: '',
          modelId: activeModelId,
          runtime: 'wasm',
          ttftMs: res.durationMs,
          totalDurationMs: res.durationMs,
          tokensPerSec: null,
        };
      } catch (err) {
        this.patch({
          status: 'ready',
          telemetry: {
            ...this.state.telemetry,
            failedGenerations: this.state.telemetry.failedGenerations + 1,
          },
        });
        throw err;
      }
    }

    // Mode 3: WebGPU runtime
    if (!this.engine || !this.state.loadedModelId) {
      throw new Error('Mô hình cục bộ chưa được nạp vào bộ nhớ.');
    }

    const activeModelId = this.state.loadedModelId;
    const spec = getModelSpecById(activeModelId);
    const maxTokens = Math.min(params.maxTokens ?? 1400, spec?.maxOutputTokens ?? 1600);
    const timeoutMs = params.timeoutMs ?? 120_000;

    this.patch({
      status: 'generating',
      errorMessage: null,
      progressText: `Đang luận giải cục bộ bằng WebGPU (${activeModelId})...`,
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
      const userPromptBody = activeModelId.toLowerCase().includes('qwen3')
        ? `${params.userPrompt}\n/no_think`
        : params.userPrompt;

      const stream = await this.engine.chat.completions.create({
        stream: true,
        temperature: params.temperature ?? 0.35,
        top_p: 0.9,
        max_tokens: maxTokens,
        messages: [
          { role: 'system', content: params.systemPrompt },
          { role: 'user', content: userPromptBody },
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
        progressText: `Hoàn tất WebGPU (${activeModelId}${tokensPerSec ? ` · ${tokensPerSec} tok/s` : ''})`,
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
        runtime: 'webgpu',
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

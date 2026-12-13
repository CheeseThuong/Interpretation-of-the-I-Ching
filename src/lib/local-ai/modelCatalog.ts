/**
 * Verified In-Browser Local Qwen Model Catalog & Adaptive Device Profiles
 * (Master Prompt V5 — Sections 16, 17, 19).
 *
 * Verified directly against `@mlc-ai/web-llm@0.2.89` (`prebuiltAppConfig`, Apache-2.0,
 * pinned WASM runtime `v0_2_87`). Zero Ollama blobs or unverified GGUF files.
 */

export type AdaptiveDeviceProfileId = 'light' | 'balanced' | 'advanced' | 'rule_only';

export interface LocalQwenModelSpec {
  id: string;
  /** Fallback model ID using f32 shaders when WebGPU adapter lacks `shader-f16` */
  f32FallbackId: string;
  label: string;
  profile: Exclude<AdaptiveDeviceProfileId, 'rule_only'>;
  parameterCount: string;
  quantization: string;
  format: 'MLC-WebGPU';
  vramRequiredMB: number;
  approxDownloadMB: number;
  contextWindow: number;
  maxOutputTokens: number;
  license: 'Apache-2.0';
  wasmPinnedRelease: 'v0_2_87';
  recommendedFor: string;
}

export const LOCAL_QWEN_MODELS: readonly LocalQwenModelSpec[] = [
  {
    id: 'Qwen3-0.6B-q4f16_1-MLC',
    f32FallbackId: 'Qwen3-0.6B-q4f32_1-MLC',
    label: 'Qwen3 0.6B Ultra-Light (MLC q4f16)',
    profile: 'light',
    parameterCount: '0.6B',
    quantization: 'q4f16_1 (f32 fallback)',
    format: 'MLC-WebGPU',
    vramRequiredMB: 1404,
    approxDownloadMB: 410,
    contextWindow: 4096,
    maxOutputTokens: 900,
    license: 'Apache-2.0',
    wasmPinnedRelease: 'v0_2_87',
    recommendedFor: 'Thiết bị VRAM thấp (~1.5 GB), khởi tạo nhanh, tra cứu sao & giải nghĩa ngắn offline.',
  },
  {
    id: 'Qwen3-1.7B-q4f16_1-MLC',
    f32FallbackId: 'Qwen3-1.7B-q4f32_1-MLC',
    label: 'Qwen3 1.7B Lightweight (MLC q4f16)',
    profile: 'light',
    parameterCount: '1.7B',
    quantization: 'q4f16_1 (f32 fallback)',
    format: 'MLC-WebGPU',
    vramRequiredMB: 2037,
    approxDownloadMB: 1080,
    contextWindow: 4096,
    maxOutputTokens: 1100,
    license: 'Apache-2.0',
    wasmPinnedRelease: 'v0_2_87',
    recommendedFor: 'Chế độ Nhẹ (Light Mode): laptop GPU tích hợp (~2 GB VRAM), hỏi đáp cung/sao mượt.',
  },
  {
    id: 'Qwen3-4B-q4f16_1-MLC',
    f32FallbackId: 'Qwen3-4B-q4f32_1-MLC',
    label: 'Qwen3 4B Balanced — Mặc định (MLC q4f16)',
    profile: 'balanced',
    parameterCount: '4B',
    quantization: 'q4f16_1 (f32 fallback)',
    format: 'MLC-WebGPU',
    vramRequiredMB: 3432,
    approxDownloadMB: 2350,
    contextWindow: 4096,
    maxOutputTokens: 1350,
    license: 'Apache-2.0',
    wasmPinnedRelease: 'v0_2_87',
    recommendedFor: 'Chế độ Cân Bằng (Mặc định): luận giải 12 cung, liên cung & dịch cổ thư tiếng Việt chuẩn xác.',
  },
  {
    id: 'Qwen3-8B-q4f16_1-MLC',
    f32FallbackId: 'Qwen3-8B-q4f32_1-MLC',
    label: 'Qwen3 8B Advanced (MLC q4f16)',
    profile: 'advanced',
    parameterCount: '8B',
    quantization: 'q4f16_1 (f32 fallback)',
    format: 'MLC-WebGPU',
    vramRequiredMB: 5696,
    approxDownloadMB: 4650,
    contextWindow: 4096,
    maxOutputTokens: 1500,
    license: 'Apache-2.0',
    wasmPinnedRelease: 'v0_2_87',
    recommendedFor: 'Chế độ Chuyên Sâu (GPU rời ≥ 6–8 GB VRAM): tổng hợp báo cáo đa chương & hội luận Tử Vi × Bát Tự.',
  },
] as const;

export const DEFAULT_LOCAL_QWEN_MODEL_ID = 'Qwen3-4B-q4f16_1-MLC';
export const LIGHTWEIGHT_LOCAL_QWEN_MODEL_ID = 'Qwen3-1.7B-q4f16_1-MLC';
export const ADVANCED_LOCAL_QWEN_MODEL_ID = 'Qwen3-8B-q4f16_1-MLC';

export interface DeviceAiCapabilities {
  checked: boolean;
  webgpuAvailable: boolean;
  shaderF16Supported: boolean;
  maxBufferSizeMB: number;
  maxStorageBindingMB: number;
  adapterDescription: string;
  storageQuotaMB: number | null;
  storageUsedMB: number | null;
  storageFreeMB: number | null;
  isOnline: boolean;
  browserSummary: string;
  recommendedProfile: AdaptiveDeviceProfileId;
  recommendedModelId: string | null;
  unsupportedReason: string | null;
}

export function getModelSpecById(modelId: string): LocalQwenModelSpec | undefined {
  return LOCAL_QWEN_MODELS.find(
    (m) => m.id === modelId || m.f32FallbackId === modelId,
  );
}

/** Resolves effective MLC model ID accounting for `shader-f16` hardware support. */
export function resolveHardwareCompatibleModelId(
  requestedModelId: string,
  shaderF16Supported: boolean,
): string {
  const spec = getModelSpecById(requestedModelId);
  if (!spec) return requestedModelId;
  return shaderF16Supported ? spec.id : spec.f32FallbackId;
}

export async function detectDeviceAiCapabilities(): Promise<DeviceAiCapabilities> {
  const isBrowser = typeof window !== 'undefined' && typeof navigator !== 'undefined';
  if (!isBrowser) {
    return {
      checked: true,
      webgpuAvailable: false,
      shaderF16Supported: false,
      maxBufferSizeMB: 0,
      maxStorageBindingMB: 0,
      adapterDescription: 'SSR / Node test environment',
      storageQuotaMB: null,
      storageUsedMB: null,
      storageFreeMB: null,
      isOnline: false,
      browserSummary: 'Node',
      recommendedProfile: 'rule_only',
      recommendedModelId: null,
      unsupportedReason: 'Môi trường không phải trình duyệt.',
    };
  }

  let storageQuotaMB: number | null = null;
  let storageUsedMB: number | null = null;
  let storageFreeMB: number | null = null;
  try {
    if (navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      if (typeof est.quota === 'number') storageQuotaMB = Math.round(est.quota / (1024 * 1024));
      if (typeof est.usage === 'number') storageUsedMB = Math.round(est.usage / (1024 * 1024));
      if (storageQuotaMB !== null && storageUsedMB !== null) {
        storageFreeMB = Math.max(0, storageQuotaMB - storageUsedMB);
      }
    }
  } catch {
    // ignore storage estimate error
  }

  const ua = navigator.userAgent || '';
  const browserSummary = /Edg\//.test(ua)
    ? 'Microsoft Edge'
    : /Chrome\//.test(ua)
      ? 'Google Chrome / Chromium'
      : /Firefox\//.test(ua)
        ? 'Mozilla Firefox'
        : /Safari\//.test(ua)
          ? 'Apple Safari'
          : 'Trình duyệt Web';

  const gpu = (navigator as unknown as {
    gpu?: {
      requestAdapter: (opts?: { powerPreference?: string }) => Promise<{
        features: { has: (f: string) => boolean };
        limits: { maxBufferSize?: number; maxStorageBufferBindingSize?: number };
        info?: { vendor?: string; architecture?: string; device?: string; description?: string };
      } | null>;
    };
  }).gpu;

  if (!gpu || typeof gpu.requestAdapter !== 'function') {
    return {
      checked: true,
      webgpuAvailable: false,
      shaderF16Supported: false,
      maxBufferSizeMB: 0,
      maxStorageBindingMB: 0,
      adapterDescription: 'Không có WebGPU API',
      storageQuotaMB,
      storageUsedMB,
      storageFreeMB,
      isOnline: navigator.onLine,
      browserSummary,
      recommendedProfile: 'rule_only',
      recommendedModelId: null,
      unsupportedReason:
        'Trình duyệt hoặc thiết bị hiện tại chưa bật WebGPU. Hệ thống chuyển sang Chế độ Thuật Toán & Cổ Thư Cục Bộ (Rule-only Mode — không gọi AI đám mây).',
    };
  }

  try {
    const adapter = await gpu.requestAdapter({ powerPreference: 'high-performance' });
    if (!adapter) {
      return {
        checked: true,
        webgpuAvailable: false,
        shaderF16Supported: false,
        maxBufferSizeMB: 0,
        maxStorageBindingMB: 0,
        adapterDescription: 'Không tìm thấy GPU Adapter',
        storageQuotaMB,
        storageUsedMB,
        storageFreeMB,
        isOnline: navigator.onLine,
        browserSummary,
        recommendedProfile: 'rule_only',
        recommendedModelId: null,
        unsupportedReason:
          'Không khởi tạo được WebGPU Adapter phần cứng. Bạn vẫn sử dụng đầy đủ Lập Lá Số 108 Sao, Luận Giải Cấu Trúc A–N và Kho Cổ Thư Offline ở Rule-only Mode.',
      };
    }

    const shaderF16Supported = Boolean(adapter.features?.has?.('shader-f16'));
    const maxBufferSizeMB = Math.round((adapter.limits?.maxBufferSize ?? 0) / (1024 * 1024));
    const maxStorageBindingMB = Math.round(
      (adapter.limits?.maxStorageBufferBindingSize ?? 0) / (1024 * 1024),
    );
    const infoParts = [
      adapter.info?.vendor,
      adapter.info?.architecture,
      adapter.info?.description || adapter.info?.device,
    ].filter(Boolean);
    const adapterDescription = infoParts.join(' · ') || 'WebGPU Compatible Adapter';

    // Select Adaptive Profile using real WebGPU buffer limits & storage quota (not GPU marketing name)
    let recommendedProfile: AdaptiveDeviceProfileId = 'balanced';
    let baseModelId = DEFAULT_LOCAL_QWEN_MODEL_ID;

    if (maxBufferSizeMB > 0 && maxBufferSizeMB < 512) {
      recommendedProfile = 'light';
      baseModelId = 'Qwen3-0.6B-q4f16_1-MLC';
    } else if (maxStorageBindingMB >= 1024 && maxBufferSizeMB >= 2048 && (storageFreeMB === null || storageFreeMB >= 6000)) {
      recommendedProfile = 'balanced';
      baseModelId = DEFAULT_LOCAL_QWEN_MODEL_ID;
    } else {
      recommendedProfile = 'light';
      baseModelId = LIGHTWEIGHT_LOCAL_QWEN_MODEL_ID;
    }

    return {
      checked: true,
      webgpuAvailable: true,
      shaderF16Supported,
      maxBufferSizeMB,
      maxStorageBindingMB,
      adapterDescription,
      storageQuotaMB,
      storageUsedMB,
      storageFreeMB,
      isOnline: navigator.onLine,
      browserSummary,
      recommendedProfile,
      recommendedModelId: resolveHardwareCompatibleModelId(baseModelId, shaderF16Supported),
      unsupportedReason: null,
    };
  } catch (err) {
    return {
      checked: true,
      webgpuAvailable: false,
      shaderF16Supported: false,
      maxBufferSizeMB: 0,
      maxStorageBindingMB: 0,
      adapterDescription: 'Lỗi kiểm tra WebGPU',
      storageQuotaMB,
      storageUsedMB,
      storageFreeMB,
      isOnline: navigator.onLine,
      browserSummary,
      recommendedProfile: 'rule_only',
      recommendedModelId: null,
      unsupportedReason: err instanceof Error ? err.message : 'Không thể truy cập WebGPU.',
    };
  }
}


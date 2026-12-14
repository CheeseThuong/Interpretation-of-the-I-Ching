/**
 * Browser Hardware Capability Profiler & 3-Mode 100% Free Client-Side AI Catalog.
 *
 * ZERO PAID APIs · ZERO API KEYS · ZERO SERVER HTTP 500:
 *   Mode 1 (`offline_rag`)  — Smart Offline RAG Engine (0 MB download, works on all phones/tablets/no-GPU PCs/Offline)
 *   Mode 2 (`wasm_cpu`)     — Lightweight ONNX/WASM LLM via `@huggingface/transformers` (for PCs without WebGPU, RAM >= 4-8GB)
 *   Mode 3 (`webgpu_local`) — Local WebGPU LLM via `@mlc-ai/web-llm` (for PCs with WebGPU GPU, RAM >= 8GB)
 */

export type FreeAiModeId = 'offline_rag' | 'wasm_cpu' | 'webgpu_local';
export type AdaptiveDeviceProfileId = 'light' | 'balanced' | 'advanced' | 'rule_only';
export type DeviceFormFactor = 'mobile' | 'tablet' | 'desktop';

export interface LocalQwenModelSpec {
  id: string;
  /** Fallback model ID using f32 shaders when WebGPU adapter lacks `shader-f16` */
  f32FallbackId: string;
  label: string;
  runtime: 'webgpu' | 'wasm';
  profile: Exclude<AdaptiveDeviceProfileId, 'rule_only'>;
  parameterCount: string;
  quantization: string;
  format: 'MLC-WebGPU' | 'ONNX-WASM';
  vramRequiredMB: number;
  approxDownloadMB: number;
  contextWindow: number;
  maxOutputTokens: number;
  license: 'Apache-2.0';
  wasmPinnedRelease: 'v0_2_87' | 'onnx-wasm-v3';
  recommendedFor: string;
}

export const WASM_CPU_MODELS: readonly LocalQwenModelSpec[] = [
  {
    id: 'onnx-community/Qwen2.5-0.5B-Instruct',
    f32FallbackId: 'onnx-community/Qwen2.5-0.5B-Instruct',
    label: 'Qwen2.5 0.5B Instruct (CPU/WASM · q4)',
    runtime: 'wasm',
    profile: 'light',
    parameterCount: '0.5B',
    quantization: 'ONNX q4 (CPU/WASM)',
    format: 'ONNX-WASM',
    vramRequiredMB: 0,
    approxDownloadMB: 360,
    contextWindow: 2048,
    maxOutputTokens: 900,
    license: 'Apache-2.0',
    wasmPinnedRelease: 'onnx-wasm-v3',
    recommendedFor:
      'PC/Laptop không có GPU rời (chạy thuần CPU/WASM, RAM ≥ 4–8 GB), tự lưu vào Cache API để dùng ngoại tuyến.',
  },
  {
    id: 'HuggingFaceTB/SmolLM2-360M-Instruct',
    f32FallbackId: 'HuggingFaceTB/SmolLM2-360M-Instruct',
    label: 'SmolLM2 360M Siêu Nhẹ (CPU/WASM · q4)',
    runtime: 'wasm',
    profile: 'light',
    parameterCount: '360M',
    quantization: 'ONNX q4 (CPU/WASM)',
    format: 'ONNX-WASM',
    vramRequiredMB: 0,
    approxDownloadMB: 230,
    contextWindow: 2048,
    maxOutputTokens: 800,
    license: 'Apache-2.0',
    wasmPinnedRelease: 'onnx-wasm-v3',
    recommendedFor:
      'Máy văn phòng cấu hình nhẹ không GPU (RAM ≥ 4 GB), tải nhanh nhất trong các mô hình WASM.',
  },
] as const;

export const LOCAL_QWEN_MODELS: readonly LocalQwenModelSpec[] = [
  {
    id: 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC',
    f32FallbackId: 'Qwen2.5-1.5B-Instruct-q4f32_1-MLC',
    label: 'Qwen2.5 1.5B Instruct (WebGPU · q4f16)',
    runtime: 'webgpu',
    profile: 'light',
    parameterCount: '1.5B',
    quantization: 'q4f16_1 (f32 fallback)',
    format: 'MLC-WebGPU',
    vramRequiredMB: 1630,
    approxDownloadMB: 980,
    contextWindow: 4096,
    maxOutputTokens: 1400,
    license: 'Apache-2.0',
    wasmPinnedRelease: 'v0_2_87',
    recommendedFor:
      'Laptop/PC có WebGPU cơ bản (RAM ≥ 8 GB, GPU tích hợp): khởi tạo nhanh, mượt mà và miễn phí 100%.',
  },
  {
    id: 'Qwen2.5-3B-Instruct-q4f16_1-MLC',
    f32FallbackId: 'Qwen2.5-3B-Instruct-q4f32_1-MLC',
    label: 'Qwen2.5 3B Instruct — Cân bằng (WebGPU · q4f16)',
    runtime: 'webgpu',
    profile: 'balanced',
    parameterCount: '3B',
    quantization: 'q4f16_1 (f32 fallback)',
    format: 'MLC-WebGPU',
    vramRequiredMB: 2505,
    approxDownloadMB: 1750,
    contextWindow: 4096,
    maxOutputTokens: 1800,
    license: 'Apache-2.0',
    wasmPinnedRelease: 'v0_2_87',
    recommendedFor:
      'PC có WebGPU & RAM ≥ 8 GB: cân bằng tối ưu giữa tốc độ sinh chữ và chất lượng văn phong tiếng Việt.',
  },
  {
    id: 'Qwen3-4B-q4f16_1-MLC',
    f32FallbackId: 'Qwen3-4B-q4f32_1-MLC',
    label: 'Qwen3 4B Chuyên Sâu (WebGPU · q4f16)',
    runtime: 'webgpu',
    profile: 'advanced',
    parameterCount: '4B',
    quantization: 'q4f16_1 (f32 fallback)',
    format: 'MLC-WebGPU',
    vramRequiredMB: 3432,
    approxDownloadMB: 2350,
    contextWindow: 4096,
    maxOutputTokens: 2048,
    license: 'Apache-2.0',
    wasmPinnedRelease: 'v0_2_87',
    recommendedFor:
      'PC có GPU rời ≥ 4–6 GB VRAM & RAM ≥ 16 GB: phân tích sâu đa chiều các tổ hợp sao và cổ thư.',
  },
] as const;

export const DEFAULT_WASM_MODEL_ID = 'onnx-community/Qwen2.5-0.5B-Instruct';
export const DEFAULT_LOCAL_QWEN_MODEL_ID = 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC';
export const LIGHTWEIGHT_LOCAL_QWEN_MODEL_ID = 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC';
export const ADVANCED_LOCAL_QWEN_MODEL_ID = 'Qwen3-4B-q4f16_1-MLC';

export interface DeviceAiCapabilities {
  checked: boolean;
  deviceType: DeviceFormFactor;
  deviceTypeLabel: string;
  cpuCores: number | null;
  deviceMemoryGB: number | null;
  webgpuAvailable: boolean;
  webgl2Supported: boolean;
  wasmSimdSupported: boolean;
  shaderF16Supported: boolean;
  maxBufferSizeMB: number;
  maxStorageBindingMB: number;
  adapterDescription: string;
  storageQuotaMB: number | null;
  storageUsedMB: number | null;
  storageFreeMB: number | null;
  isOnline: boolean;
  browserSummary: string;
  recommendedMode: FreeAiModeId;
  recommendationReason: string;
  recommendedProfile: AdaptiveDeviceProfileId;
  recommendedModelId: string | null;
  unsupportedReason: string | null;
}

export function getModelSpecById(modelId: string): LocalQwenModelSpec | undefined {
  return [...LOCAL_QWEN_MODELS, ...WASM_CPU_MODELS].find(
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
  if (spec.runtime === 'wasm') return spec.id;
  return shaderF16Supported ? spec.id : spec.f32FallbackId;
}

function detectFormFactor(ua: string): { type: DeviceFormFactor; label: string } {
  const isTabletUa = /iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua);
  const isMobileUa = /Mobi|Android.*Mobile|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const width = typeof window !== 'undefined' ? window.innerWidth : 1280;

  if (isMobileUa || (width > 0 && width < 640)) {
    return { type: 'mobile', label: 'Điện thoại (Mobile)' };
  }
  if (isTabletUa || (width >= 640 && width < 1024 && 'ontouchstart' in window)) {
    return { type: 'tablet', label: 'Máy tính bảng (Tablet)' };
  }
  return { type: 'desktop', label: 'PC / Laptop' };
}

function detectWebGl2(): boolean {
  try {
    if (typeof document === 'undefined') return false;
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2'));
  } catch {
    return false;
  }
}

function detectWasmSimd(): boolean {
  try {
    if (typeof WebAssembly === 'undefined' || typeof WebAssembly.validate !== 'function') {
      return false;
    }
    // Standard 128-bit WASM SIMD feature probe bytecode
    return WebAssembly.validate(
      new Uint8Array([
        0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00, 0x01, 0x05, 0x01, 0x60, 0x00, 0x01, 0x7b,
        0x03, 0x02, 0x01, 0x00, 0x0a, 0x0a, 0x01, 0x08, 0x00, 0x41, 0x00, 0xfd, 0x0f, 0x0b,
      ]),
    );
  } catch {
    return false;
  }
}

export function resolveRecommendedMode(params: {
  deviceType: DeviceFormFactor;
  webgpuAvailable: boolean;
  wasmSimdSupported: boolean;
  deviceMemoryGB: number | null;
  isOnline: boolean;
  shaderF16Supported: boolean;
  maxBufferSizeMB: number;
  storageFreeMB: number | null;
}): {
  recommendedMode: FreeAiModeId;
  recommendedProfile: AdaptiveDeviceProfileId;
  recommendedModelId: string | null;
  recommendationReason: string;
} {
  // Offline, mobile, tablet, or low-RAM (< 4GB) -> Always recommend Mode 1 (Instant Offline Smart RAG)
  if (!params.isOnline) {
    return {
      recommendedMode: 'offline_rag',
      recommendedProfile: 'rule_only',
      recommendedModelId: null,
      recommendationReason:
        'Thiết bị đang ngoại tuyến (Offline). Chế độ 1 (Offline RAG) hoạt động tức thì 100% trên 4/4 gói cổ thư đã lưu mà không cần mạng hay GPU.',
    };
  }

  if (params.deviceType === 'mobile' || params.deviceType === 'tablet') {
    return {
      recommendedMode: 'offline_rag',
      recommendedProfile: 'rule_only',
      recommendedModelId: null,
      recommendationReason: `Thiết bị là ${params.deviceType === 'mobile' ? 'Điện thoại' : 'Tablet'}. Khuyên dùng Chế độ 1 (Offline RAG · 0 MB) để phản hồi tức thì, không tốn pin và không giật lag.`,
    };
  }

  if (params.deviceMemoryGB !== null && params.deviceMemoryGB < 8 && !params.webgpuAvailable) {
    return {
      recommendedMode: 'offline_rag',
      recommendedProfile: 'rule_only',
      recommendedModelId: null,
      recommendationReason: `PC/Laptop không có WebGPU và RAM ước tính ${params.deviceMemoryGB} GB (< 8 GB). Khuyên dùng Chế độ 1 (Offline RAG) để chạy mượt tức thì; có thể bật thêm Chế độ 2 (WASM) nếu muốn thử LLM nhỏ.`,
    };
  }

  // Desktop WITH WebGPU and sufficient RAM (>= 8GB or browser hides deviceMemory)
  if (params.webgpuAvailable && (params.deviceMemoryGB === null || params.deviceMemoryGB >= 8)) {
    const baseModel =
      params.maxBufferSizeMB >= 2048 && (params.storageFreeMB === null || params.storageFreeMB >= 4000)
        ? 'Qwen2.5-3B-Instruct-q4f16_1-MLC'
        : DEFAULT_LOCAL_QWEN_MODEL_ID;
    return {
      recommendedMode: 'webgpu_local',
      recommendedProfile: baseModel.includes('3B') ? 'balanced' : 'light',
      recommendedModelId: resolveHardwareCompatibleModelId(baseModel, params.shaderF16Supported),
      recommendationReason:
        'PC/Laptop có GPU hỗ trợ WebGPU và đủ bộ nhớ. Khuyên dùng Chế độ 3 (WebGPU Cục bộ 100% miễn phí) — trong lúc chưa tải model, hệ thống tự dùng Chế độ 1 tức thì.',
    };
  }

  // Desktop WITHOUT WebGPU, with WASM SIMD and RAM >= 8GB -> Mode 1 is always safe, Mode 2 WASM is supported
  if (!params.webgpuAvailable && params.wasmSimdSupported && params.deviceMemoryGB !== null && params.deviceMemoryGB >= 8) {
    return {
      recommendedMode: 'wasm_cpu',
      recommendedProfile: 'light',
      recommendedModelId: DEFAULT_WASM_MODEL_ID,
      recommendationReason:
        'PC/Laptop không có WebGPU nhưng có RAM ≥ 8 GB và hỗ trợ WASM SIMD. Bạn có thể dùng Chế độ 1 tức thì (0 MB) hoặc tải Chế độ 2 (CPU/WASM miễn phí) để chạy LLM ngay trên trình duyệt.',
    };
  }

  // Safe default for no-GPU desktop with unknown/moderate RAM
  return {
    recommendedMode: 'offline_rag',
    recommendedProfile: 'rule_only',
    recommendedModelId: null,
    recommendationReason:
      'Thiết bị không có GPU WebGPU. Khuyên dùng Chế độ 1 (Offline Smart RAG · 0 MB) chạy tức thì, hoặc chọn Chế độ 2 (CPU/WASM siêu nhẹ) nếu máy có RAM ≥ 4–8 GB.',
  };
}

export async function detectDeviceAiCapabilities(): Promise<DeviceAiCapabilities> {
  const isBrowser = typeof window !== 'undefined' && typeof navigator !== 'undefined';
  if (!isBrowser) {
    return {
      checked: true,
      deviceType: 'desktop',
      deviceTypeLabel: 'Node / SSR',
      cpuCores: null,
      deviceMemoryGB: null,
      webgpuAvailable: false,
      webgl2Supported: false,
      wasmSimdSupported: false,
      shaderF16Supported: false,
      maxBufferSizeMB: 0,
      maxStorageBindingMB: 0,
      adapterDescription: 'Môi trường không phải trình duyệt',
      storageQuotaMB: null,
      storageUsedMB: null,
      storageFreeMB: null,
      isOnline: false,
      browserSummary: 'Node',
      recommendedMode: 'offline_rag',
      recommendationReason: 'Chế độ 1 (Offline Smart RAG) chạy độc lập không cần GPU hay API.',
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
  const formFactor = detectFormFactor(ua);
  const cpuCores = typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : null;
  const rawDeviceMem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
  const deviceMemoryGB = typeof rawDeviceMem === 'number' && Number.isFinite(rawDeviceMem) ? rawDeviceMem : null;
  const webgl2Supported = detectWebGl2();
  const wasmSimdSupported = detectWasmSimd();
  const isOnline = navigator.onLine;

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

  let webgpuAvailable = false;
  let shaderF16Supported = false;
  let maxBufferSizeMB = 0;
  let maxStorageBindingMB = 0;
  let adapterDescription = 'Không có GPU WebGPU';
  let unsupportedReason: string | null = null;

  if (!gpu || typeof gpu.requestAdapter !== 'function') {
    unsupportedReason =
      'Thiết bị/trình duyệt chưa bật WebGPU. Hệ thống tự động dùng Chế độ 1 (Offline Smart RAG · 0 MB) chạy mượt tức thì hoặc Chế độ 2 (CPU/WASM).';
  } else {
    try {
      const adapter = await gpu.requestAdapter({ powerPreference: 'high-performance' });
      if (!adapter) {
        adapterDescription = 'Không tìm thấy WebGPU Adapter phần cứng';
        unsupportedReason =
          'Không khởi tạo được GPU WebGPU phần cứng. Chế độ 1 (Offline Smart RAG) và Chế độ 2 (CPU/WASM) vẫn hoạt động đầy đủ 100% miễn phí.';
      } else {
        webgpuAvailable = true;
        shaderF16Supported = Boolean(adapter.features?.has?.('shader-f16'));
        maxBufferSizeMB = Math.round((adapter.limits?.maxBufferSize ?? 0) / (1024 * 1024));
        maxStorageBindingMB = Math.round(
          (adapter.limits?.maxStorageBufferBindingSize ?? 0) / (1024 * 1024),
        );
        const infoParts = [
          adapter.info?.vendor,
          adapter.info?.architecture,
          adapter.info?.description || adapter.info?.device,
        ].filter(Boolean);
        adapterDescription = infoParts.join(' · ') || 'WebGPU Compatible GPU';
      }
    } catch (err) {
      adapterDescription = 'Không thể truy cập GPU WebGPU';
      unsupportedReason = err instanceof Error ? err.message : 'Không thể khởi tạo WebGPU.';
    }
  }

  const rec = resolveRecommendedMode({
    deviceType: formFactor.type,
    webgpuAvailable,
    wasmSimdSupported,
    deviceMemoryGB,
    isOnline,
    shaderF16Supported,
    maxBufferSizeMB,
    storageFreeMB,
  });

  return {
    checked: true,
    deviceType: formFactor.type,
    deviceTypeLabel: formFactor.label,
    cpuCores,
    deviceMemoryGB,
    webgpuAvailable,
    webgl2Supported,
    wasmSimdSupported,
    shaderF16Supported,
    maxBufferSizeMB,
    maxStorageBindingMB,
    adapterDescription,
    storageQuotaMB,
    storageUsedMB,
    storageFreeMB,
    isOnline,
    browserSummary,
    recommendedMode: rec.recommendedMode,
    recommendationReason: rec.recommendationReason,
    recommendedProfile: rec.recommendedProfile,
    recommendedModelId: rec.recommendedModelId,
    unsupportedReason,
  };
}

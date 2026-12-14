/**
 * Mode 2 — Free Browser CPU/WASM Lightweight LLM Runner (`@huggingface/transformers`).
 *
 * Designed for PCs/Laptops WITHOUT dedicated WebGPU GPUs (RAM >= 4–8 GB).
 * - 100% free open-source ONNX q4 models (`Qwen2.5-0.5B-Instruct`, `SmolLM2-360M-Instruct`).
 * - Lazily imports `@huggingface/transformers` ONLY when user explicitly loads a WASM model.
 * - Caches model weights automatically in browser Cache API so subsequent loads work offline.
 * - Zero paid APIs, zero API keys, zero server calls.
 */

export interface WasmGenerateParams {
  systemPrompt: string;
  userPrompt: string;
  maxNewTokens?: number;
  temperature?: number;
  signal?: AbortSignal;
  onDraftDelta?: (delta: string, fullSoFar: string) => void;
}

export interface WasmGenerateResult {
  content: string;
  modelId: string;
  durationMs: number;
}

type TextGenPipeline = (
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
  options: Record<string, unknown>,
) => Promise<Array<{ generated_text?: Array<{ role: string; content: string }> | string }>>;

let activePipe: TextGenPipeline | null = null;
let activeModelId: string | null = null;

export function getLoadedWasmModelId(): string | null {
  return activeModelId;
}

export async function listCachedWasmModels(modelIds: string[]): Promise<string[]> {
  if (typeof window === 'undefined' || !('caches' in window)) return [];
  try {
    const cacheNames = await caches.keys();
    const matched = new Set<string>();
    for (const name of cacheNames) {
      if (!name.toLowerCase().includes('transformers')) continue;
      const cache = await caches.open(name);
      const keys = await cache.keys();
      for (const req of keys) {
        const url = req.url;
        for (const id of modelIds) {
          if (url.includes(id) || url.includes(encodeURIComponent(id))) {
            matched.add(id);
          }
        }
      }
    }
    return [...matched];
  } catch {
    return [];
  }
}

export async function clearCachedWasmModel(modelId: string): Promise<void> {
  if (activeModelId === modelId) {
    await unloadWasmModel();
  }
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const cacheNames = await caches.keys();
    for (const name of cacheNames) {
      if (!name.toLowerCase().includes('transformers')) continue;
      const cache = await caches.open(name);
      const keys = await cache.keys();
      await Promise.all(
        keys
          .filter((req) => req.url.includes(modelId) || req.url.includes(encodeURIComponent(modelId)))
          .map((req) => cache.delete(req)),
      );
    }
  } catch {
    // ignore cache deletion error
  }
}

export async function unloadWasmModel(): Promise<void> {
  try {
    const disposable = activePipe as unknown as { dispose?: () => Promise<void> } | null;
    if (disposable && typeof disposable.dispose === 'function') {
      await disposable.dispose();
    }
  } catch {
    // ignore dispose error
  } finally {
    activePipe = null;
    activeModelId = null;
  }
}

export async function initializeWasmModel(
  modelId: string,
  onProgress?: (progress: number, text: string) => void,
): Promise<string> {
  if (activePipe && activeModelId === modelId) {
    return modelId;
  }
  await unloadWasmModel();

  onProgress?.(0.05, `Đang nạp runtime ONNX/WASM miễn phí cho ${modelId}...`);
  const transformers = await import('@huggingface/transformers');
  if (transformers.env) {
    transformers.env.useBrowserCache = true;
    transformers.env.allowLocalModels = false;
  }

  const pipe = (await transformers.pipeline('text-generation', modelId, {
    dtype: 'q4',
    device: 'wasm',
    progress_callback: (info: { status?: string; progress?: number; file?: string }) => {
      const pct = typeof info.progress === 'number' ? Math.max(0, Math.min(1, info.progress / 100)) : 0.25;
      const fileLabel = info.file ? ` (${info.file.split('/').pop()})` : '';
      onProgress?.(pct, `Đang tải mô hình CPU/WASM${fileLabel}: ${Math.round(pct * 100)}%`);
    },
  })) as unknown as TextGenPipeline;

  activePipe = pipe;
  activeModelId = modelId;
  onProgress?.(1, `Mô hình CPU/WASM ${modelId} đã sẵn sàng hoạt động cục bộ (không cần GPU).`);
  return modelId;
}

export async function generateWithWasmModel(
  params: WasmGenerateParams,
): Promise<WasmGenerateResult> {
  if (!activePipe || !activeModelId) {
    throw new Error('Mô hình CPU/WASM chưa được khởi tạo.');
  }
  if (params.signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const startedAt = performance.now();
  const transformers = await import('@huggingface/transformers');
  let fullText = '';

  const streamer =
    'TextStreamer' in transformers && (activePipe as unknown as { tokenizer?: unknown }).tokenizer
      ? new transformers.TextStreamer(
          (activePipe as unknown as { tokenizer: ConstructorParameters<typeof transformers.TextStreamer>[0] }).tokenizer,
          {
            skip_prompt: true,
            skip_special_tokens: true,
            callback_function: (tokenText: string) => {
              if (params.signal?.aborted) return;
              fullText += tokenText;
              params.onDraftDelta?.(tokenText, fullText);
            },
          },
        )
      : undefined;

  const output = await activePipe(
    [
      { role: 'system', content: params.systemPrompt },
      { role: 'user', content: params.userPrompt.slice(0, 3200) },
    ],
    {
      max_new_tokens: Math.min(1024, params.maxNewTokens ?? 750),
      temperature: params.temperature ?? 0.5,
      do_sample: true,
      return_full_text: false,
      ...(streamer ? { streamer } : {}),
    },
  );

  if (!fullText.trim()) {
    const first = output?.[0]?.generated_text;
    if (Array.isArray(first)) {
      const lastMsg = first[first.length - 1];
      fullText = typeof lastMsg?.content === 'string' ? lastMsg.content : '';
    } else if (typeof first === 'string') {
      fullText = first;
    }
  }

  return {
    content: fullText.trim(),
    modelId: activeModelId,
    durationMs: Math.round(performance.now() - startedAt),
  };
}


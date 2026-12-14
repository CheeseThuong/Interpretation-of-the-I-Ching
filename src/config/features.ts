/**
 * Centralized Feature Flags (shared across Browser Client & Node API handlers — V5 Section 33).
 *
 * V5 Default Configuration (Zero Remote API & Offline-First):
 * - `FEATURE_TAROT_ENABLED = false`       (Tarot preserved intact, hidden across UI/Route/API/RAG)
 * - `FEATURE_LOCAL_AI_ENABLED = true`     (In-Browser WebGPU/WASM Qwen inference active by default)
 * - `FEATURE_REMOTE_AI_ENABLED = false`   (Cloud AI HTTP APIs disabled by default; kept only for legacy rollback)
 * - `FEATURE_OLLAMA_HTTP_ENABLED = false` (Localhost Ollama HTTP disabled by default; zero AI server required)
 * - `FEATURE_OFFLINE_MODE_ENABLED = true` (Browser-local RAG Knowledge Packs & PWA offline storage active)
 */

export interface FeatureFlags {
  tarotEnabled: boolean;
  localAiEnabled: boolean;
  remoteAiEnabled: boolean;
  ollamaHttpEnabled: boolean;
  offlineModeEnabled: boolean;
  ziweiEnabled: boolean;
  baziEnabled: boolean;
  liuyaoEnabled: boolean;
  meihuaEnabled: boolean;
  qimenEnabled: boolean;
}

function parseBoolEnv(raw: unknown, defaultValue: boolean): boolean {
  if (typeof raw === 'boolean') return raw;
  if (typeof raw !== 'string') return defaultValue;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1' || normalized === 'on' || normalized === 'yes') {
    return true;
  }
  if (normalized === 'false' || normalized === '0' || normalized === 'off' || normalized === 'no') {
    return false;
  }
  return defaultValue;
}

type StaticViteFeatureEnv = {
  VITE_FEATURE_TAROT_ENABLED?: string;
  VITE_FEATURE_LOCAL_AI_ENABLED?: string;
  VITE_FEATURE_REMOTE_AI_ENABLED?: string;
  VITE_FEATURE_OLLAMA_HTTP_ENABLED?: string;
  VITE_FEATURE_OFFLINE_MODE_ENABLED?: string;
};

function readStaticViteEnv(key: string): string | undefined {
  try {
    const env = (import.meta as unknown as { env?: StaticViteFeatureEnv }).env;
    switch (key) {
      case 'VITE_FEATURE_TAROT_ENABLED':
        return env?.VITE_FEATURE_TAROT_ENABLED;
      case 'VITE_FEATURE_LOCAL_AI_ENABLED':
        return env?.VITE_FEATURE_LOCAL_AI_ENABLED;
      case 'VITE_FEATURE_REMOTE_AI_ENABLED':
        return env?.VITE_FEATURE_REMOTE_AI_ENABLED;
      case 'VITE_FEATURE_OLLAMA_HTTP_ENABLED':
        return env?.VITE_FEATURE_OLLAMA_HTTP_ENABLED;
      case 'VITE_FEATURE_OFFLINE_MODE_ENABLED':
        return env?.VITE_FEATURE_OFFLINE_MODE_ENABLED;
      default:
        return undefined;
    }
  } catch {
    return undefined;
  }
}

function readRuntimeEnv(key: string): string | undefined {
  const nodeEnv = (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } })
    .process?.env;
  if (nodeEnv && nodeEnv[key] !== undefined) {
    return nodeEnv[key];
  }
  return readStaticViteEnv(key);
}

function resolveFlag(baseKey: string, defaultValue: boolean, override?: boolean): boolean {
  if (typeof override === 'boolean') return override;
  const serverFlag = readRuntimeEnv(baseKey);
  if (serverFlag !== undefined) {
    return parseBoolEnv(serverFlag, defaultValue);
  }
  const clientFlag = readRuntimeEnv(`VITE_${baseKey}`);
  if (clientFlag !== undefined) {
    return parseBoolEnv(clientFlag, defaultValue);
  }
  return defaultValue;
}

export function isTarotEnabled(override?: boolean): boolean {
  return resolveFlag('FEATURE_TAROT_ENABLED', false, override);
}

export function isLocalAiEnabled(override?: boolean): boolean {
  return resolveFlag('FEATURE_LOCAL_AI_ENABLED', true, override);
}

export function isRemoteAiEnabled(override?: boolean): boolean {
  return resolveFlag('FEATURE_REMOTE_AI_ENABLED', false, override);
}

export function isOllamaHttpEnabled(override?: boolean): boolean {
  return resolveFlag('FEATURE_OLLAMA_HTTP_ENABLED', false, override);
}

export function isOfflineModeEnabled(override?: boolean): boolean {
  return resolveFlag('FEATURE_OFFLINE_MODE_ENABLED', true, override);
}

export function getFeatureFlags(overrides?: Partial<FeatureFlags>): FeatureFlags {
  return {
    tarotEnabled: isTarotEnabled(overrides?.tarotEnabled),
    localAiEnabled: isLocalAiEnabled(overrides?.localAiEnabled),
    remoteAiEnabled: isRemoteAiEnabled(overrides?.remoteAiEnabled),
    ollamaHttpEnabled: isOllamaHttpEnabled(overrides?.ollamaHttpEnabled),
    offlineModeEnabled: isOfflineModeEnabled(overrides?.offlineModeEnabled),
    ziweiEnabled: overrides?.ziweiEnabled ?? true,
    baziEnabled: overrides?.baziEnabled ?? true,
    liuyaoEnabled: overrides?.liuyaoEnabled ?? true,
    meihuaEnabled: overrides?.meihuaEnabled ?? true,
    qimenEnabled: overrides?.qimenEnabled ?? true,
  };
}

/** Filters an array of items that may carry a `discipline` or `type` or `title` referencing Tarot. */
export function filterTarotItems<T extends { type?: string; discipline?: string; title?: string }>(
  items: T[],
  tarotEnabled: boolean = isTarotEnabled(),
): T[] {
  if (tarotEnabled) return items;
  return items.filter((item) => {
    if (item.type?.toLowerCase() === 'tarot') return false;
    if (item.discipline?.toLowerCase() === 'tarot') return false;
    if (item.title?.toLowerCase().includes('tarot')) return false;
    return true;
  });
}

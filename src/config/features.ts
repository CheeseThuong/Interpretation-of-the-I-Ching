/**
 * Centralized Feature Flags (shared across Browser Client & Node API handlers).
 *
 * Tarot is temporarily disabled by default (`FEATURE_TAROT_ENABLED=false`).
 * Source code, datasets, history, and algorithms remain intact and can be
 * re-enabled without data loss by setting `FEATURE_TAROT_ENABLED=true`
 * (and `VITE_FEATURE_TAROT_ENABLED=true` for Vite client builds).
 */

export interface FeatureFlags {
  tarotEnabled: boolean;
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

function readRuntimeEnv(key: string): string | undefined {
  // Node / Vercel serverless / Vitest (typed safely without requiring @types/node in browser tsconfig)
  const nodeEnv = (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } })
    .process?.env;
  if (nodeEnv && nodeEnv[key] !== undefined) {
    return nodeEnv[key];
  }
  // Vite browser bundle
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> })?.env;
  if (metaEnv && metaEnv[key] !== undefined) {
    return metaEnv[key];
  }
  return undefined;
}

/**
 * Evaluates whether Tarot is enabled.
 * Priority: explicit override -> process.env.FEATURE_TAROT_ENABLED -> VITE_FEATURE_TAROT_ENABLED -> false.
 */
export function isTarotEnabled(override?: boolean): boolean {
  if (typeof override === 'boolean') return override;
  const serverFlag = readRuntimeEnv('FEATURE_TAROT_ENABLED');
  if (serverFlag !== undefined) {
    return parseBoolEnv(serverFlag, false);
  }
  const clientFlag = readRuntimeEnv('VITE_FEATURE_TAROT_ENABLED');
  if (clientFlag !== undefined) {
    return parseBoolEnv(clientFlag, false);
  }
  return false;
}

export function getFeatureFlags(overrides?: Partial<FeatureFlags>): FeatureFlags {
  return {
    tarotEnabled: isTarotEnabled(overrides?.tarotEnabled),
    ziweiEnabled: overrides?.ziweiEnabled ?? true,
    baziEnabled: overrides?.baziEnabled ?? true,
    liuyaoEnabled: overrides?.liuyaoEnabled ?? true,
    meihuaEnabled: overrides?.meihuaEnabled ?? false,
    qimenEnabled: overrides?.qimenEnabled ?? false,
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

/**
 * Client-side Cloud AI (BYOK) Preference Storage
 *
 * Allows web users on Vercel to optionally supply their own Groq / Alibaba Qwen / OpenRouter
 * API key in browser storage if the deployment does not have a server-wide key configured.
 * Keys stay strictly in the user's browser and are forwarded only via HTTPS headers to our own
 * `/api/*` serverless proxy; never logged or persisted server-side.
 */

export type ClientCloudProvider = 'server-default' | 'groq' | 'dashscope' | 'openrouter' | 'custom';

export interface ClientCloudAiSettings {
  provider: ClientCloudProvider;
  apiKey: string;
  model: string;
  baseUrl: string;
}

const STORAGE_KEY = 'chudich_cloud_ai_settings_v1';

const DEFAULT_SETTINGS: ClientCloudAiSettings = {
  provider: 'server-default',
  apiKey: '',
  model: '',
  baseUrl: '',
};

export function loadClientCloudAiSettings(): ClientCloudAiSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ClientCloudAiSettings>;
    return {
      provider: parsed.provider ?? 'server-default',
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      model: typeof parsed.model === 'string' ? parsed.model : '',
      baseUrl: typeof parsed.baseUrl === 'string' ? parsed.baseUrl : '',
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveClientCloudAiSettings(next: ClientCloudAiSettings): void {
  if (typeof window === 'undefined') return;
  try {
    if (next.provider === 'server-default' || !next.apiKey.trim()) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
    window.dispatchEvent(new CustomEvent('chudich-ai-settings-changed'));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Returns optional BYOK headers to attach to `/api/ai/*` and `/api/rag/*` fetch requests.
 */
export function getCloudAiRequestHeaders(): Record<string, string> {
  const s = loadClientCloudAiSettings();
  if (s.provider === 'server-default' || !s.apiKey.trim()) return {};
  const headers: Record<string, string> = {
    'x-ai-provider': s.provider,
    'x-ai-key': s.apiKey.trim(),
  };
  if (s.model.trim()) headers['x-ai-model'] = s.model.trim();
  if (s.provider === 'custom' && s.baseUrl.trim()) headers['x-ai-base-url'] = s.baseUrl.trim();
  return headers;
}


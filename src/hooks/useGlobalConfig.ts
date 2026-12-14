import { useEffect, useState } from 'react';

export interface PublicGlobalConfigState {
  loaded: boolean;
  connected: boolean;
  storeId: string | null;
  digest: string | null;
  greeting: string | null;
  announcement: string | null;
  items: Record<string, unknown>;
}

const DEFAULT_STATE: PublicGlobalConfigState = {
  loaded: false,
  connected: false,
  storeId: null,
  digest: null,
  greeting: null,
  announcement: null,
  items: {},
};

/**
 * Silently reads public runtime configuration from `/api/global-config` (backed by `@vercel/global-config`).
 * Never throws or disrupts offline / static preview usage.
 */
export function useGlobalConfig(): PublicGlobalConfigState {
  const [state, setState] = useState<PublicGlobalConfigState>(DEFAULT_STATE);

  useEffect(() => {
    if (typeof window === 'undefined' || navigator.onLine === false) return;
    let alive = true;
    const controller = new AbortController();

    fetch('/api/global-config', { signal: controller.signal })
      .then(async (resp) => {
        if (!resp.ok) return;
        const ct = resp.headers.get('content-type') || '';
        if (!ct.includes('application/json')) return;
        const data = (await resp.json()) as {
          connected?: boolean;
          storeId?: string | null;
          digest?: string | null;
          greeting?: string | null;
          announcement?: string | null;
          items?: Record<string, unknown>;
        };
        if (alive) {
          setState({
            loaded: true,
            connected: Boolean(data.connected),
            storeId: data.storeId ?? null,
            digest: data.digest ?? null,
            greeting: data.greeting ?? null,
            announcement: data.announcement ?? null,
            items: data.items ?? {},
          });
        }
      })
      .catch(() => {
        // Silent offline / preview fallback
      });

    return () => {
      alive = false;
      controller.abort();
    };
  }, []);

  return state;
}


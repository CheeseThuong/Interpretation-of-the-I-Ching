/**
 * Offline-First PWA Service Worker for Chu Dịch Thư Viện (Master Prompt V5 — Section 31).
 *
 * Caching strategy:
 * - Same-origin navigations (`/` and `?tab=...`): Network-First with cached app-shell `/` fallback.
 * - Same-origin built assets (`/assets/*`, `.js`, `.css`, `.svg`, `.png`, `/knowledge-packs/manifest.json`):
 *   Stale-While-Revalidate / Cache-First so reloads work 100% offline.
 * - Never intercepts cross-origin multi-GB model weight fetches (managed explicitly by WebLLM Cache Storage).
 * - Never caches `/api/*` endpoints.
 */

const CACHE_NAME = 'chudich-app-shell-v8-sec';
const APP_SHELL_URLS = [
  '/',
  '/index.html',
  '/theme-init.js',
  '/favicon.svg',
  '/manifest.json',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/knowledge-packs/manifest.json',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        APP_SHELL_URLS.map((url) =>
          cache.add(new Request(url, { cache: 'reload' })).catch(() => undefined),
        ),
      ),
    ),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('chudich-app-shell-') && k !== CACHE_NAME)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Only cache same-origin requests; leave external model weight/CDN traffic untouched
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/admin')) return;

  // Navigation requests (SPA routes like /?tab=tuvi, /?tab=library, etc.)
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put('/', copy)).catch(() => {});
          }
          return res;
        })
        .catch(async () => {
          const cached = (await caches.match('/')) || (await caches.match('/index.html'));
          return cached || new Response('Offline — Chu Dịch Thư Viện', { status: 503 });
        }),
    );
    return;
  }

  // Static app assets & knowledge packs: Cache-First + background refresh
  const isCacheableStatic =
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/knowledge-packs/') ||
    /\.(js|css|svg|png|webp|woff2?|json|webmanifest)$/.test(url.pathname);

  if (isCacheableStatic) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const networkFetch = fetch(req)
          .then((res) => {
            if (res && res.ok && res.type === 'basic') {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
            }
            return res;
          })
          .catch(() => cached);

        return cached || networkFetch;
      }),
    );
  }
});


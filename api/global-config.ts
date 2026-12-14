import type { IncomingMessage, ServerResponse } from 'node:http';
import { createClient, parseConnectionString } from '@vercel/global-config';

const PRIVATE_KEY_PATTERNS = [/password/i, /secret/i, /token/i, /^admin_/i];

function isPublicKey(key: string): boolean {
  return !PRIVATE_KEY_PATTERNS.some((re) => re.test(key));
}

function sendJson(res: ServerResponse, statusCode: number, data: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if ((req.method || 'GET').toUpperCase() !== 'GET') {
    sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    return;
  }

  const connStr = (process.env.GLOBAL_CONFIG || process.env.EDGE_CONFIG || '').trim();
  if (!connStr) {
    sendJson(res, 200, {
      ok: true,
      connected: false,
      storeId: null,
      digest: null,
      items: {},
      greeting: null,
      announcement: null,
    });
    return;
  }

  try {
    const parsed = parseConnectionString(connStr);
    const client = createClient(connStr, { cache: 'no-store' });
    const [allItems, digestVal] = await Promise.all([
      client.getAll().catch(() => ({} as Record<string, unknown>)),
      client.digest().catch(() => null),
    ]);

    const publicItems: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(allItems || {})) {
      if (isPublicKey(k)) {
        publicItems[k] = v;
      }
    }

    const greeting =
      typeof publicItems.greeting === 'string' ? publicItems.greeting : null;
    const announcement =
      typeof publicItems.announcement === 'string'
        ? publicItems.announcement
        : typeof publicItems.banner === 'string'
          ? publicItems.banner
          : null;

    sendJson(res, 200, {
      ok: true,
      connected: true,
      storeId: parsed?.id ?? null,
      digest: digestVal,
      totalItemKeys: Object.keys(allItems || {}).length,
      items: publicItems,
      greeting,
      announcement,
    });
  } catch (err) {
    sendJson(res, 200, {
      ok: false,
      connected: false,
      storeId: parseConnectionString(connStr)?.id ?? null,
      digest: null,
      items: {},
      greeting: null,
      announcement: null,
      error: err instanceof Error ? err.message : 'Không thể đọc Global Config Store.',
    });
  }
}

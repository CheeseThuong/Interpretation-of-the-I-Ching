import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  applyPrivateNoCacheHeaders,
  enforceApiSecurityGuard,
  readBoundedJsonBody,
  sendSecureJson,
} from './_lib/securityGuard.js';
import interpretationStreamHandler from './_lib/handlers/interpretationStream.js';
import globalConfigHandler from './_lib/handlers/globalConfig.js';
import adminAuthHandler from './_lib/handlers/adminAuth.js';
import adminRecordsHandler from './_lib/handlers/adminRecords.js';
import readTarotHandler from './_lib/handlers/readTarot.js';
import ragStatsHandler from './_lib/handlers/ragStats.js';
import ragSearchHandler from './_lib/handlers/ragSearch.js';
import aiHealthHandler from './_lib/handlers/aiHealth.js';
import aiInterpretHandler from './_lib/handlers/aiInterpret.js';

export type NodeApiRequest = IncomingMessage & { body?: unknown };
export type NodeApiHandler = (
  req: NodeApiRequest,
  res: ServerResponse,
) => unknown | Promise<unknown>;

async function tarotNodeAdapter(req: NodeApiRequest, res: ServerResponse): Promise<void> {
  const guard = await enforceApiSecurityGuard(req, res, {
    namespace: 'read_tarot',
    tier: 'write',
  });
  if (!guard.ok) return;

  const method = (req.method || 'GET').toUpperCase();
  let parsedBody: Record<string, unknown> | undefined;
  if (method === 'POST') {
    const parsed = await readBoundedJsonBody(req, res, 32 * 1024);
    if (!parsed.ok) return;
    parsedBody = parsed.body;
  }

  let sent = false;
  await readTarotHandler(
    { method, body: parsedBody as never },
    {
      status(code: number) {
        return {
          json(payload: unknown) {
            if (sent || res.writableEnded) return;
            sent = true;
            sendSecureJson(res, code, payload);
          },
        };
      },
    },
  );

  if (!sent && !res.writableEnded) {
    res.statusCode = 204;
    res.end();
  }
}

export interface RouteEntry {
  handler: NodeApiHandler;
  methods: readonly string[];
}

/**
 * Single Vercel Serverless Function route table (1 entrypoint = 1 Function on Hobby plan).
 */
export const API_ROUTE_TABLE: Readonly<Record<string, RouteEntry>> = {
  '/api/interpretation/stream': {
    handler: interpretationStreamHandler,
    methods: ['POST', 'OPTIONS'],
  },
  '/api/global-config': {
    handler: globalConfigHandler,
    methods: ['GET', 'OPTIONS'],
  },
  '/api/admin/auth': {
    handler: adminAuthHandler,
    methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
  },
  '/api/admin/records': {
    handler: adminRecordsHandler,
    methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
  },
  '/api/read-tarot': {
    handler: tarotNodeAdapter,
    methods: ['POST', 'OPTIONS'],
  },
  '/api/rag/stats': {
    handler: ragStatsHandler,
    methods: ['GET', 'OPTIONS'],
  },
  '/api/rag/search': {
    handler: ragSearchHandler,
    methods: ['GET', 'POST', 'OPTIONS'],
  },
  '/api/ai/health': {
    handler: aiHealthHandler,
    methods: ['GET', 'OPTIONS'],
  },
  '/api/ai/interpret': {
    handler: aiInterpretHandler,
    methods: ['POST', 'OPTIONS'],
  },
};

function normalizeRoutePath(rawPath: string): string {
  const collapsed = rawPath.replace(/\/+/g, '/');
  if (collapsed.length > 1 && collapsed.endsWith('/')) {
    return collapsed.slice(0, -1);
  }
  return collapsed || '/';
}

/**
 * Resolves the canonical `/api/...` route from either direct requests (Vite dev / tests)
 * or Vercel rewrites (`/api/index?__route=<subpath>`), stripping query strings and trailing slashes.
 */
export function resolveApiRoute(req: Pick<IncomingMessage, 'url'>): string {
  const rawUrl = req.url || '/';
  let parsed: URL;
  try {
    parsed = new URL(rawUrl, 'http://localhost');
  } catch {
    return normalizeRoutePath(rawUrl.split('?')[0] || '/');
  }

  const pathname = normalizeRoutePath(parsed.pathname);
  const rewrittenSubpath = parsed.searchParams.get('__route');

  if (rewrittenSubpath && (pathname === '/api/index' || pathname === '/api' || pathname === '/')) {
    const cleanSub = rewrittenSubpath.replace(/^\/+|\/+$/g, '');
    return cleanSub ? normalizeRoutePath(`/api/${cleanSub}`) : '/api';
  }

  return pathname;
}

export default async function apiRouter(
  req: NodeApiRequest,
  res: ServerResponse,
): Promise<void> {
  const route = resolveApiRoute(req);
  const entry = API_ROUTE_TABLE[route];

  if (!entry) {
    sendSecureJson(res, 404, {
      ok: false,
      error: 'Không tìm thấy endpoint yêu cầu.',
    });
    return;
  }

  const method = (req.method || 'GET').toUpperCase();
  if (method === 'OPTIONS') {
    applyPrivateNoCacheHeaders(res);
    const allow = entry.methods.join(', ');
    res.statusCode = 204;
    res.setHeader('Allow', allow);
    res.setHeader('Access-Control-Allow-Methods', allow);
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-AI-Provider, X-AI-Key, X-AI-Model, X-AI-Base-Url',
    );
    res.setHeader('Vary', 'Origin');
    res.end();
    return;
  }

  try {
    await entry.handler(req, res);
  } catch {
    if (!res.headersSent) {
      sendSecureJson(res, 500, {
        ok: false,
        error: 'Lỗi xử lý máy chủ nội bộ.',
      });
    } else if (!res.writableEnded) {
      res.end();
    }
  }
}

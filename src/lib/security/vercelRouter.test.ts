import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { Readable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import apiRouter, { API_ROUTE_TABLE, resolveApiRoute } from '../../../api/index';

const FUNCTION_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs']);

/**
 * Replicates Vercel's Serverless Function discovery rule inside `api/`:
 * any JS/TS file whose filename and ancestor folders under `api/` do not start with `_` or `.`.
 */
function discoverVercelApiEntrypoints(dir: string, rootDir = dir): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('_') || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...discoverVercelApiEntrypoints(full, rootDir));
    } else if (entry.isFile() && FUNCTION_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
      results.push(path.relative(rootDir, full).replace(/\\/g, '/'));
    }
  }
  return results.sort();
}

function makeMockReq(opts: {
  method?: string;
  url: string;
  headers?: Record<string, string>;
  bodyText?: string;
}): IncomingMessage {
  const stream = Readable.from(opts.bodyText ? [Buffer.from(opts.bodyText, 'utf-8')] : []);
  return Object.assign(stream, {
    method: opts.method ?? 'GET',
    url: opts.url,
    headers: {
      'x-forwarded-for': '198.51.100.77',
      ...(opts.headers ?? {}),
    },
    socket: { remoteAddress: '198.51.100.77' },
  }) as unknown as IncomingMessage;
}

function makeMockRes() {
  let raw = '';
  let ended = false;
  const headers: Record<string, string | string[]> = {};
  const res = {
    statusCode: 200,
    headersSent: false,
    get writableEnded() {
      return ended;
    },
    setHeader(name: string, val: string | string[]) {
      headers[name.toLowerCase()] = val;
      return res;
    },
    removeHeader(name: string) {
      delete headers[name.toLowerCase()];
    },
    end(chunk?: string) {
      if (chunk) raw += chunk;
      ended = true;
      return res;
    },
  } as unknown as ServerResponse;

  return {
    res,
    headers,
    getStatus: () => res.statusCode,
    getJson: () => (raw ? (JSON.parse(raw) as Record<string, unknown>) : {}),
  };
}

describe('Vercel Hobby Plan Serverless Function Limit & Central Router (api/index.ts)', () => {
  it('keeps total Vercel Serverless Functions in api/ strictly equal to 1 (well under Hobby limit 12)', () => {
    const apiDir = path.join(process.cwd(), 'api');
    const entrypoints = discoverVercelApiEntrypoints(apiDir);
    expect(entrypoints.length).toBeLessThanOrEqual(12);
    expect(entrypoints).toEqual(['index.ts']);
  });

  it('orders /api/(.*) rewrite BEFORE SPA /(.*) fallback in vercel.json and targets api/index.ts', () => {
    const cfg = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), 'vercel.json'), 'utf-8'),
    ) as {
      rewrites?: Array<{ source: string; destination: string }>;
      functions?: Record<string, { maxDuration?: number; includeFiles?: string }>;
    };

    const rewrites = cfg.rewrites ?? [];
    const apiIdx = rewrites.findIndex((r) => r.source === '/api/(.*)');
    const spaIdx = rewrites.findIndex((r) => r.source === '/(.*)');

    expect(apiIdx).toBeGreaterThanOrEqual(0);
    expect(spaIdx).toBeGreaterThan(apiIdx);
    expect(rewrites[apiIdx].destination).toContain('/api/index');
    expect(rewrites[spaIdx].destination).toBe('/index.html');
    expect(Object.keys(cfg.functions ?? {})).toEqual(['api/index.ts']);
  });

  it('registers all frontend-used endpoints in API_ROUTE_TABLE and normalizes direct, trailing-slash, and Vercel-rewritten URLs', () => {
    const expectedFrontendRoutes = [
      '/api/interpretation/stream',
      '/api/global-config',
      '/api/admin/auth',
      '/api/admin/records',
      '/api/read-tarot',
      '/api/rag/stats',
      '/api/rag/search',
      '/api/ai/health',
      '/api/ai/interpret',
    ];
    for (const route of expectedFrontendRoutes) {
      expect(API_ROUTE_TABLE[route], `missing route ${route}`).toBeDefined();
    }

    expect(resolveApiRoute({ url: '/api/global-config' })).toBe('/api/global-config');
    expect(resolveApiRoute({ url: '/api/global-config/' })).toBe('/api/global-config');
    expect(resolveApiRoute({ url: '/api/rag/search/?docId=doc_1&page=2' })).toBe('/api/rag/search');
    expect(resolveApiRoute({ url: '/api/index?__route=interpretation/stream' })).toBe(
      '/api/interpretation/stream',
    );
    expect(resolveApiRoute({ url: '/api/index?__route=rag/search/&docId=doc_1' })).toBe(
      '/api/rag/search',
    );
  });

  it('returns 404 JSON on unknown API routes and 204 Allow headers on OPTIONS preflight', async () => {
    const missingMock = makeMockRes();
    await apiRouter(makeMockReq({ method: 'GET', url: '/api/nonexistent/route' }), missingMock.res);
    expect(missingMock.getStatus()).toBe(404);
    expect(missingMock.getJson().ok).toBe(false);
    expect(String(missingMock.headers['cache-control'])).toContain('no-store');

    const directIndexMock = makeMockRes();
    await apiRouter(makeMockReq({ method: 'GET', url: '/api/index' }), directIndexMock.res);
    expect(directIndexMock.getStatus()).toBe(404);

    const optMock = makeMockRes();
    await apiRouter(
      makeMockReq({ method: 'OPTIONS', url: '/api/index?__route=interpretation/stream' }),
      optMock.res,
    );
    expect(optMock.getStatus()).toBe(204);
    expect(String(optMock.headers['allow'])).toContain('POST');
  });

  it('dispatches /api/global-config and /api/read-tarot cleanly via both direct URL and Vercel rewrite URL', async () => {
    const prevGc = process.env.GLOBAL_CONFIG;
    const prevEc = process.env.EDGE_CONFIG;
    const prevTarot = process.env.FEATURE_TAROT_ENABLED;
    delete process.env.GLOBAL_CONFIG;
    delete process.env.EDGE_CONFIG;
    process.env.FEATURE_TAROT_ENABLED = 'false';

    try {
      const gcMock = makeMockRes();
      await apiRouter(
        makeMockReq({ method: 'GET', url: '/api/index?__route=global-config' }),
        gcMock.res,
      );
      expect(gcMock.getStatus()).toBe(200);
      expect(gcMock.getJson().ok).toBe(true);
      expect(gcMock.headers['cache-control']).toBe(
        'public, s-maxage=300, stale-while-revalidate=600',
      );

      const tarotMock = makeMockRes();
      await apiRouter(
        makeMockReq({
          method: 'POST',
          url: '/api/read-tarot/',
          headers: { 'content-type': 'application/json' },
          bodyText: '{}',
        }),
        tarotMock.res,
      );
      expect(tarotMock.getStatus()).toBe(403);
      expect(tarotMock.getJson().code).toBe('FEATURE_TAROT_DISABLED');
    } finally {
      if (prevGc !== undefined) process.env.GLOBAL_CONFIG = prevGc;
      if (prevEc !== undefined) process.env.EDGE_CONFIG = prevEc;
      if (prevTarot === undefined) delete process.env.FEATURE_TAROT_ENABLED;
      else process.env.FEATURE_TAROT_ENABLED = prevTarot;
    }
  });
});

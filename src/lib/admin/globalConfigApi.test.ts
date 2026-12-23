import type { IncomingMessage, ServerResponse } from 'node:http';
import { afterEach, describe, expect, it, vi } from 'vitest';

const mockGetAll = vi.fn();
const mockDigest = vi.fn();

vi.mock('@vercel/global-config', () => ({
  parseConnectionString: (conn: string) => {
    const match = conn.match(/(ecfg_[a-zA-Z0-9]+)/);
    return match ? { id: match[1], token: 'redacted' } : null;
  },
  createClient: () => ({
    getAll: mockGetAll,
    digest: mockDigest,
  }),
}));

import handler from '../../../api/_lib/handlers/globalConfig';

function makeMockRes() {
  let body = '';
  const headers: Record<string, string> = {};
  const res = {
    statusCode: 200,
    setHeader(name: string, val: string) {
      headers[name.toLowerCase()] = val;
    },
    end(chunk?: string) {
      if (chunk) body += chunk;
    },
  } as unknown as ServerResponse;
  return {
    res,
    getStatus: () => res.statusCode,
    getHeader: (name: string) => headers[name.toLowerCase()],
    getJson: () => JSON.parse(body) as Record<string, unknown>,
  };
}

describe('GET /api/global-config', () => {
  const originalGlobalConfig = process.env.GLOBAL_CONFIG;
  const originalEdgeConfig = process.env.EDGE_CONFIG;

  afterEach(() => {
    vi.clearAllMocks();
    if (originalGlobalConfig === undefined) delete process.env.GLOBAL_CONFIG;
    else process.env.GLOBAL_CONFIG = originalGlobalConfig;
    if (originalEdgeConfig === undefined) delete process.env.EDGE_CONFIG;
    else process.env.EDGE_CONFIG = originalEdgeConfig;
  });

  it('rejects non-GET methods with 405 and no-store cache headers', async () => {
    const { res, getStatus, getHeader, getJson } = makeMockRes();
    await handler({ method: 'POST' } as IncomingMessage, res);
    expect(getStatus()).toBe(405);
    expect(getJson().ok).toBe(false);
    expect(getHeader('cache-control')).toContain('no-store');
  });

  it('returns connected:false gracefully with public SWR cache headers when GLOBAL_CONFIG is unset', async () => {
    delete process.env.GLOBAL_CONFIG;
    delete process.env.EDGE_CONFIG;
    const { res, getStatus, getHeader, getJson } = makeMockRes();
    await handler({ method: 'GET' } as IncomingMessage, res);
    expect(getStatus()).toBe(200);
    expect(getHeader('cache-control')).toBe(
      'public, s-maxage=300, stale-while-revalidate=600',
    );
    const json = getJson();
    expect(json.ok).toBe(true);
    expect(json.connected).toBe(false);
    expect(json.storeId).toBeNull();
  });

  it('connects to store, returns public greeting/announcement, and strips private keys', async () => {
    process.env.GLOBAL_CONFIG =
      'https://edge-config.vercel.com/ecfg_upc3lvc6yh9rtny7bufkauhaiuiu?token=fake-token';
    mockGetAll.mockResolvedValue({
      greeting: 'Chào mừng đến Chu Dịch Thư Viện',
      announcement: 'Lịch Vạn Niên 2026 đã sẵn sàng',
      themeNote: 'Đỏ – Vàng Hoàng Gia',
      admin_password: 'super-secret-value',
      admin_records: [{ id: 'hidden' }],
      api_token: 'must-not-leak',
      client_secret: 'must-not-leak',
    });
    mockDigest.mockResolvedValue('5bf6b008a9ec05f6870c476d10b53211797aa000f95aae344ae60f9b422286da');

    const { res, getStatus, getJson } = makeMockRes();
    await handler({ method: 'GET' } as IncomingMessage, res);

    expect(getStatus()).toBe(200);
    const json = getJson();
    expect(json.ok).toBe(true);
    expect(json.connected).toBe(true);
    expect(json.storeId).toBe('ecfg_upc3lvc6yh9rtny7bufkauhaiuiu');
    expect(json.digest).toBe('5bf6b008a9ec05f6870c476d10b53211797aa000f95aae344ae60f9b422286da');
    expect(json.greeting).toBe('Chào mừng đến Chu Dịch Thư Viện');
    expect(json.announcement).toBe('Lịch Vạn Niên 2026 đã sẵn sàng');

    const items = json.items as Record<string, unknown>;
    expect(items.greeting).toBe('Chào mừng đến Chu Dịch Thư Viện');
    expect(items.themeNote).toBe('Đỏ – Vàng Hoàng Gia');
    expect(items.admin_password).toBeUndefined();
    expect(items.admin_records).toBeUndefined();
    expect(items.api_token).toBeUndefined();
    expect(items.client_secret).toBeUndefined();
  });
});


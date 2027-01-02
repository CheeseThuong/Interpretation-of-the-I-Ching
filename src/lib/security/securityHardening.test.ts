import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { Readable } from 'node:stream';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  sanitizeMarkdownForDisplay,
  sanitizeUserText,
  stripPrototypePollution,
} from './sanitize';
import {
  decryptSensitiveField,
  encryptSensitiveField,
  resetSecurityRateLimitsForTests,
} from '../../../api/_lib/securityGuard';
import adminAuthHandler from '../../../api/_lib/handlers/adminAuth';
import adminRecordsHandler from '../../../api/_lib/handlers/adminRecords';

function makeMockReq(opts: {
  method?: string;
  headers?: Record<string, string>;
  bodyText?: string;
}): IncomingMessage {
  const stream = Readable.from(opts.bodyText ? [Buffer.from(opts.bodyText, 'utf-8')] : []);
  const req = Object.assign(stream, {
    method: opts.method ?? 'GET',
    headers: Object.fromEntries(
      Object.entries(opts.headers ?? {}).map(([k, v]) => [k.toLowerCase(), v]),
    ),
    socket: { remoteAddress: '127.0.0.1' },
  });
  return req as unknown as IncomingMessage;
}

function makeMockRes() {
  let raw = '';
  const headers: Record<string, string | string[]> = {};
  const res = {
    statusCode: 200,
    setHeader(name: string, val: string | string[]) {
      headers[name.toLowerCase()] = val;
    },
    removeHeader(name: string) {
      delete headers[name.toLowerCase()];
    },
    end(chunk?: string) {
      if (chunk) raw += chunk;
    },
  } as unknown as ServerResponse;

  return {
    res,
    headers,
    getStatus: () => res.statusCode,
    getJson: () => (raw ? (JSON.parse(raw) as Record<string, unknown>) : {}),
  };
}

describe('Security Sanitization (XSS, HTML Injection & Prototype Pollution)', () => {
  it('strips script tags, HTML tags, javascript: URLs, and clamps length', () => {
    const dirty = '<script>alert(1)</script><b>Nguyễn</b> javascript:evil() <img onerror=x src=y>';
    const clean = sanitizeUserText(dirty, 80);
    expect(clean).not.toContain('<script>');
    expect(clean).not.toContain('<img');
    expect(clean).not.toContain('javascript:');
    expect(clean).toContain('Nguyễn');
  });

  it('sanitizes markdown display while preserving safe <br/> tags', () => {
    const dirtyMd = 'Dòng 1<br/>Dòng 2<script>alert(1)</script><iframe src="https://evil"></iframe>';
    const cleanMd = sanitizeMarkdownForDisplay(dirtyMd);
    expect(cleanMd).toContain('<br/>');
    expect(cleanMd).not.toContain('<script');
    expect(cleanMd).not.toContain('<iframe');
  });

  it('strips __proto__, constructor, and prototype keys recursively', () => {
    const malicious = JSON.parse('{"name":"An","__proto__":{"polluted":true},"nested":{"constructor":"bad"}}');
    const safe = stripPrototypePollution(malicious) as Record<string, unknown>;
    expect(safe.name).toBe('An');
    expect(Object.prototype.hasOwnProperty.call(safe, '__proto__')).toBe(false);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});

describe('Server-Side AES-256-GCM PII Encryption', () => {
  it('encrypts sensitive strings into opaque enc_v1 envelope and decrypts faithfully', () => {
    const original = '0987.654.321';
    const encrypted = encryptSensitiveField(original);
    expect(encrypted).toBeDefined();
    expect(encrypted).toMatch(/^enc_v1:/);
    expect(encrypted).not.toContain('0987');
    expect(decryptSensitiveField(encrypted)).toBe(original);
  });
});

describe('API Layer-7 DDoS, Brute-Force, Payload Limit, CSRF & Access Control', () => {
  const origAdminPass = process.env.ADMIN_PASSWORD;
  const origSessionSecret = process.env.ADMIN_SESSION_SECRET;
  const origTurnstile = process.env.TURNSTILE_SECRET_KEY;

  beforeEach(() => {
    resetSecurityRateLimitsForTests();
    process.env.ADMIN_PASSWORD = 'TestStrongPassword!99';
    process.env.ADMIN_SESSION_SECRET = 'unit-test-hmac-secret-at-least-32-chars-long';
    delete process.env.TURNSTILE_SECRET_KEY;
  });

  afterEach(() => {
    resetSecurityRateLimitsForTests();
    if (origAdminPass === undefined) delete process.env.ADMIN_PASSWORD;
    else process.env.ADMIN_PASSWORD = origAdminPass;
    if (origSessionSecret === undefined) delete process.env.ADMIN_SESSION_SECRET;
    else process.env.ADMIN_SESSION_SECRET = origSessionSecret;
    if (origTurnstile === undefined) delete process.env.TURNSTILE_SECRET_KEY;
    else process.env.TURNSTILE_SECRET_KEY = origTurnstile;
  });

  it('blocks unauthenticated GET /api/admin/records with 401 and strict no-store CDN headers', async () => {
    const req = makeMockReq({ method: 'GET', headers: { 'cf-connecting-ip': '203.0.113.10' } });
    const { res, headers, getStatus } = makeMockRes();
    await adminRecordsHandler(req, res);

    expect(getStatus()).toBe(401);
    expect(headers['cache-control']).toBe(
      'no-store, no-cache, must-revalidate, proxy-revalidate, private',
    );
    expect(headers['cdn-cache-control']).toBe('no-store');
    expect(headers['cloudflare-cdn-cache-control']).toBe('no-store');
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['x-content-type-options']).toBe('nosniff');
  });

  it('locks IP with 429 Too Many Requests + Retry-After after 5 failed admin login attempts', async () => {
    const attackerIp = '198.51.100.77';
    let lastStatus = 0;
    let lastRetryAfter: string | string[] | undefined;

    for (let i = 1; i <= 6; i++) {
      const req = makeMockReq({
        method: 'POST',
        headers: { 'cf-connecting-ip': attackerIp, host: 'example.com', origin: 'https://example.com' },
        bodyText: JSON.stringify({ username: 'admin', password: `wrong-${i}` }),
      });
      const { res, headers, getStatus } = makeMockRes();
      await adminAuthHandler(req, res);
      lastStatus = getStatus();
      lastRetryAfter = headers['retry-after'];
      if (i < 5) {
        expect(lastStatus).toBe(401);
      }
    }

    expect(lastStatus).toBe(429);
    expect(Number(lastRetryAfter)).toBeGreaterThan(0);
  });

  it('issues HttpOnly SameSite=Strict cookie on valid login and unlocks GET /api/admin/records', async () => {
    const loginReq = makeMockReq({
      method: 'POST',
      headers: { 'cf-connecting-ip': '203.0.113.20', host: 'example.com', origin: 'https://example.com' },
      bodyText: JSON.stringify({ username: 'admin', password: 'TestStrongPassword!99' }),
    });
    const loginRes = makeMockRes();
    await adminAuthHandler(loginReq, loginRes.res);

    expect(loginRes.getStatus()).toBe(200);
    const setCookie = String(loginRes.headers['set-cookie'] || '');
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('SameSite=Strict');

    const cookiePair = setCookie.split(';')[0];
    const getReq = makeMockReq({
      method: 'GET',
      headers: { 'cf-connecting-ip': '203.0.113.20', cookie: cookiePair },
    });
    const getRes = makeMockRes();
    await adminRecordsHandler(getReq, getRes.res);

    expect(getRes.getStatus()).toBe(200);
    expect(getRes.getJson().ok).toBe(true);
  });

  it('blocks write flood (>15 req/min) on POST /api/admin/records with 429 + Retry-After', async () => {
    const floodIp = '198.51.100.88';
    const validBody = JSON.stringify({
      id: 'rec_1700000000_ab12',
      fullName: 'Test User',
      gender: 'Nam',
      featureUsed: 'Kiểm thử',
    });

    for (let i = 0; i < 15; i++) {
      const req = makeMockReq({
        method: 'POST',
        headers: { 'cf-connecting-ip': floodIp },
        bodyText: validBody,
      });
      const r = makeMockRes();
      await adminRecordsHandler(req, r.res);
      expect(r.getStatus()).toBe(200);
    }

    const blockedReq = makeMockReq({
      method: 'POST',
      headers: { 'cf-connecting-ip': floodIp },
      bodyText: validBody,
    });
    const blockedRes = makeMockRes();
    await adminRecordsHandler(blockedReq, blockedRes.res);
    expect(blockedRes.getStatus()).toBe(429);
    expect(Number(blockedRes.headers['retry-after'])).toBeGreaterThan(0);
  });

  it('rejects oversized payload (>32KB) with 413 Payload Too Large', async () => {
    const bigPayload = JSON.stringify({ id: 'rec_big', notes: 'A'.repeat(40 * 1024) });
    const req = makeMockReq({
      method: 'POST',
      headers: { 'cf-connecting-ip': '203.0.113.31' },
      bodyText: bigPayload,
    });
    const r = makeMockRes();
    await adminRecordsHandler(req, r.res);
    expect(r.getStatus()).toBe(413);
  });

  it('rejects cross-origin CSRF POST, scanner User-Agents, and triggered honeypots', async () => {
    // 1. CSRF cross-origin
    const csrfReq = makeMockReq({
      method: 'POST',
      headers: {
        'cf-connecting-ip': '203.0.113.41',
        host: 'chudich.example',
        origin: 'https://evil-attacker.example',
      },
      bodyText: JSON.stringify({ id: 'rec_csrf123' }),
    });
    const csrfRes = makeMockRes();
    await adminRecordsHandler(csrfReq, csrfRes.res);
    expect(csrfRes.getStatus()).toBe(403);

    // 2. Scanner UA
    const scanReq = makeMockReq({
      method: 'GET',
      headers: { 'cf-connecting-ip': '203.0.113.42', 'user-agent': 'sqlmap/1.8.2' },
    });
    const scanRes = makeMockRes();
    await adminRecordsHandler(scanReq, scanRes.res);
    expect(scanRes.getStatus()).toBe(403);

    // 3. Honeypot
    const hpReq = makeMockReq({
      method: 'POST',
      headers: { 'cf-connecting-ip': '203.0.113.43' },
      bodyText: JSON.stringify({ id: 'rec_bot123', _hp_website: 'https://spam.example' }),
    });
    const hpRes = makeMockRes();
    await adminRecordsHandler(hpReq, hpRes.res);
    expect(hpRes.getStatus()).toBe(400);
  });
});

describe('vercel.json Production Security Headers', () => {
  it('declares CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, and API no-store', () => {
    const raw = fs.readFileSync(path.join(process.cwd(), 'vercel.json'), 'utf-8');
    const cfg = JSON.parse(raw) as {
      headers?: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
    };
    const globalRule = cfg.headers?.find((h) => h.source === '/(.*)');
    const apiRule = cfg.headers?.find((h) => h.source === '/api/(.*)');
    expect(globalRule).toBeDefined();
    expect(apiRule).toBeDefined();

    const globalMap = Object.fromEntries((globalRule?.headers || []).map((h) => [h.key, h.value]));
    expect(globalMap['Content-Security-Policy']).toContain("default-src 'self'");
    expect(globalMap['Content-Security-Policy']).toContain('https://challenges.cloudflare.com');
    expect(globalMap['Strict-Transport-Security']).toContain('max-age=63072000');
    expect(globalMap['X-Frame-Options']).toBe('DENY');
    expect(globalMap['X-Content-Type-Options']).toBe('nosniff');
    expect(globalMap['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
    expect(globalMap['Permissions-Policy']).toContain('camera=()');

    const apiMap = Object.fromEntries((apiRule?.headers || []).map((h) => [h.key, h.value]));
    expect(apiMap['Cache-Control']).toContain('no-store');
    expect(apiMap['CDN-Cache-Control']).toBe('no-store');
    expect(apiMap['Cloudflare-CDN-Cache-Control']).toBe('no-store');

    // YouTube IFrame Player API origins must be allowed in CSP for background Zen playlist
    expect(globalMap['Content-Security-Policy']).toContain('https://www.youtube.com');
    expect(globalMap['Content-Security-Policy']).toContain('https://s.ytimg.com');
  });

  it('enforces zero hardcoded admin passwords, returns 503 when ADMIN_PASSWORD is unset, accepts sha256:<hex>, and maintains strictly 1 Vercel Serverless Function', async () => {
    const authSrc = fs.readFileSync(
      path.join(process.cwd(), 'api/_lib/handlers/adminAuth.ts'),
      'utf-8',
    );
    const guardSrc = fs.readFileSync(
      path.join(process.cwd(), 'api/_lib/securityGuard.ts'),
      'utf-8',
    );
    expect(authSrc).not.toContain('BOOTSTRAP_PASS_SHA256');
    expect(authSrc).not.toContain('6349788b263051031e53c07213e5d752748b116f98ef7f86441c1374ef129150');
    expect(guardSrc).not.toContain('chudich-thuvien-server-only-key-v2');

    // 1. Returns 503 when ADMIN_PASSWORD is not configured
    const prevPass = process.env.ADMIN_PASSWORD;
    const prevGc = process.env.GLOBAL_CONFIG;
    const prevEc = process.env.EDGE_CONFIG;
    delete process.env.ADMIN_PASSWORD;
    delete process.env.GLOBAL_CONFIG;
    delete process.env.EDGE_CONFIG;
    resetSecurityRateLimitsForTests();

    try {
      const uncfgReq = makeMockReq({
        method: 'POST',
        headers: { 'cf-connecting-ip': '203.0.113.55', host: 'example.com', origin: 'https://example.com' },
        bodyText: JSON.stringify({ username: 'admin', password: 'anything' }),
      });
      const uncfgRes = makeMockRes();
      await adminAuthHandler(uncfgReq, uncfgRes.res);
      expect(uncfgRes.getStatus()).toBe(503);

      // 2. Supports sha256:<hex> format in ADMIN_PASSWORD
      const cryptoMod = await import('node:crypto');
      const testPass = 'RoyalHeritage#Zen2027!';
      process.env.ADMIN_PASSWORD = `sha256:${cryptoMod.createHash('sha256').update(testPass, 'utf-8').digest('hex')}`;

      const wrongReq = makeMockReq({
        method: 'POST',
        headers: { 'cf-connecting-ip': '203.0.113.56', host: 'example.com', origin: 'https://example.com' },
        bodyText: JSON.stringify({ username: 'admin', password: 'wrong-password' }),
      });
      const wrongRes = makeMockRes();
      await adminAuthHandler(wrongReq, wrongRes.res);
      expect(wrongRes.getStatus()).toBe(401);

      const okReq = makeMockReq({
        method: 'POST',
        headers: { 'cf-connecting-ip': '203.0.113.56', host: 'example.com', origin: 'https://example.com' },
        bodyText: JSON.stringify({ username: 'admin', password: testPass }),
      });
      const okRes = makeMockRes();
      await adminAuthHandler(okReq, okRes.res);
      expect(okRes.getStatus()).toBe(200);
      expect(okRes.getJson().authenticated).toBe(true);
    } finally {
      if (prevPass === undefined) delete process.env.ADMIN_PASSWORD;
      else process.env.ADMIN_PASSWORD = prevPass;
      if (prevGc === undefined) delete process.env.GLOBAL_CONFIG;
      else process.env.GLOBAL_CONFIG = prevGc;
      if (prevEc === undefined) delete process.env.EDGE_CONFIG;
      else process.env.EDGE_CONFIG = prevEc;
      resetSecurityRateLimitsForTests();
    }

    // 3. Strictly 1 Vercel Serverless Function under api/ (ignoring _lib/)
    const apiEntries = fs
      .readdirSync(path.join(process.cwd(), 'api'), { withFileTypes: true })
      .filter((e) => !e.name.startsWith('_') && e.name.endsWith('.ts'));
    expect(apiEntries.map((e) => e.name)).toEqual(['index.ts']);
  });
});


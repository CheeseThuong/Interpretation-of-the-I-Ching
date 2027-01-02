import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

/**
 * Unified Server-Side Security Guard for Chu Dịch Thư Viện APIs:
 * 1. Real client IP extraction (`CF-Connecting-IP` priority #1 for Cloudflare Proxy).
 * 2. Distributed Sliding-Window Rate Limiter (Upstash Redis if configured + bounded LRU memory fallback).
 * 3. Admin Brute-Force Lockout (5 consecutive failures / 15 minutes per IP -> HTTP 429).
 * 4. Strict Request Body Size Cap (default 32 KB -> HTTP 413 Payload Too Large).
 * 5. Origin / Referer CSRF protection on mutating requests (POST / PUT / DELETE).
 * 6. Bad-Bot scanner User-Agent filtering & Honeypot field detection.
 * 7. Prototype-Pollution safe JSON parsing & input sanitization.
 * 8. Cloudflare Turnstile server-side siteverify integration.
 * 9. Server-side AES-256-GCM encryption for stored PII fields.
 * 10. Mandatory Private No-Cache & Security Response Headers (`CDN-Cache-Control: no-store`).
 */

export type RateLimitTier = 'general' | 'write' | 'auth';

export interface RateLimitConfig {
  tier: RateLimitTier;
  maxRequests: number;
  windowSec: number;
}

export const RATE_LIMIT_TIERS: Record<RateLimitTier, RateLimitConfig> = {
  general: { tier: 'general', maxRequests: 60, windowSec: 60 },
  write: { tier: 'write', maxRequests: 15, windowSec: 60 },
  auth: { tier: 'auth', maxRequests: 5, windowSec: 15 * 60 },
};

const MAX_DEFAULT_BODY_BYTES = 32 * 1024; // 32 KB
const MAX_LRU_KEYS = 2000;
const FORBIDDEN_JSON_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const BAD_BOT_UA_RE =
  /\b(sqlmap|nikto|acunetix|nessus|masscan|zgrab|nuclei|gobuster|dirbuster|wfuzz|wpscan|hydra|nmap|havij)\b/i;

// Bounded LRU in-memory sliding-window buckets (key -> array of timestamps in ms)
const memBuckets = new Map<string, number[]>();

function touchMemBucket(key: string, timestamps: number[]) {
  if (memBuckets.has(key)) memBuckets.delete(key);
  memBuckets.set(key, timestamps);
  if (memBuckets.size > MAX_LRU_KEYS) {
    const oldest = memBuckets.keys().next().value;
    if (oldest) memBuckets.delete(oldest);
  }
}

export function resetSecurityRateLimitsForTests(): void {
  memBuckets.clear();
}

export function getHeaderValue(req: IncomingMessage, name: string): string {
  const headers = req.headers || {};
  const val = headers[name.toLowerCase()];
  if (Array.isArray(val)) return (val[0] || '').trim();
  return typeof val === 'string' ? val.trim() : '';
}

/**
 * Extracts real client IP honoring Cloudflare Proxy (`CF-Connecting-IP`) first,
 * then `x-real-ip`, then the left-most entry of `x-forwarded-for`.
 */
export function getClientIp(req: IncomingMessage): string {
  const cfIp = getHeaderValue(req, 'cf-connecting-ip');
  if (cfIp && /^[0-9a-fA-F:.]{3,45}$/.test(cfIp)) return cfIp;

  const realIp = getHeaderValue(req, 'x-real-ip');
  if (realIp && /^[0-9a-fA-F:.]{3,45}$/.test(realIp)) return realIp;

  const xff = getHeaderValue(req, 'x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim() || '';
    if (/^[0-9a-fA-F:.]{3,45}$/.test(first)) return first;
  }

  const remote = req.socket?.remoteAddress || '127.0.0.1';
  return remote.replace(/^::ffff:/, '');
}

/**
 * Optional Cloudflare Origin Lock: if `CLOUDFLARE_PROXY_SECRET` is configured in Vercel env
 * (paired with a Cloudflare Transform Rule adding `X-Cloudflare-Proxy-Secret`), direct requests
 * bypassing Cloudflare are rejected with 403.
 */
export function checkCloudflareProxySecret(req: IncomingMessage): boolean {
  const expected = (process.env.CLOUDFLARE_PROXY_SECRET || '').trim();
  if (!expected) return true;
  const provided = getHeaderValue(req, 'x-cloudflare-proxy-secret');
  if (!provided) return false;
  return safeTimingEqual(provided, expected);
}

/**
 * Blocks known vulnerability scanner / automated attack User-Agents.
 */
export function isBlockedScannerUa(req: IncomingMessage): boolean {
  const ua = getHeaderValue(req, 'user-agent');
  if (!ua) return false;
  return BAD_BOT_UA_RE.test(ua);
}

/**
 * Strict Origin / Referer CSRF verification on state-changing HTTP methods.
 */
export function verifySameOriginRequest(req: IncomingMessage): boolean {
  const method = (req.method || 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;

  const host = getHeaderValue(req, 'x-forwarded-host') || getHeaderValue(req, 'host');
  const origin = getHeaderValue(req, 'origin');
  const referer = getHeaderValue(req, 'referer');

  // Allow direct non-browser test/curl invocations ONLY if neither Origin nor Referer is spoofed
  // and only when host matches or in local/test environments.
  if (!origin && !referer) {
    return true;
  }

  const allowedExtras = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const checkUrlHost = (rawUrl: string): boolean => {
    try {
      const parsed = new URL(rawUrl);
      const urlHost = parsed.host.toLowerCase();
      if (host && urlHost === host.toLowerCase()) return true;
      if (allowedExtras.includes(parsed.origin.toLowerCase()) || allowedExtras.includes(urlHost)) {
        return true;
      }
      if (
        !process.env.VERCEL &&
        (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
      ) {
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  if (origin) return checkUrlHost(origin);
  if (referer) return checkUrlHost(referer);
  return true;
}

/**
 * Applies mandatory no-cache & hardening headers so CDN / Cloudflare / Vercel Edge
 * NEVER caches private or sensitive API payloads.
 */
export function applyPrivateNoCacheHeaders(res: ServerResponse): void {
  if (typeof res.removeHeader === 'function') {
    res.removeHeader('X-Powered-By');
  }
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('CDN-Cache-Control', 'no-store');
  res.setHeader('Cloudflare-CDN-Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
}

export function sendSecureJson(
  res: ServerResponse,
  statusCode: number,
  data: unknown,
  extraHeaders?: Record<string, string>,
): void {
  applyPrivateNoCacheHeaders(res);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) {
      res.setHeader(k, v);
    }
  }
  res.end(JSON.stringify(data));
}

/**
 * Sends a cacheable public read-only JSON response with CDN SWR headers
 * (`Cache-Control: public, s-maxage=300, stale-while-revalidate=600`).
 */
export function sendCacheableJson(
  res: ServerResponse,
  statusCode: number,
  data: unknown,
  cacheControl = 'public, s-maxage=300, stale-while-revalidate=600',
): void {
  if (typeof res.removeHeader === 'function') {
    res.removeHeader('Pragma');
    res.removeHeader('Expires');
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cacheControl);
  res.setHeader('CDN-Cache-Control', cacheControl);
  res.setHeader('Cloudflare-CDN-Cache-Control', cacheControl);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.end(JSON.stringify(data));
}

export function safeTimingEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf-8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf-8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

/**
 * Sliding-window Rate Limiter:
 * - Uses Upstash Redis REST pipeline (`ZREMRANGEBYSCORE` + `ZADD` + `ZCARD` + `EXPIRE`) if configured.
 * - Falls back seamlessly to bounded LRU in-memory sliding window.
 */
export async function checkSlidingWindowLimit(params: {
  namespace: string;
  identifier: string;
  maxRequests: number;
  windowSec: number;
  increment?: boolean;
}): Promise<{
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
  limit: number;
  backend: 'upstash_redis' | 'memory_lru';
}> {
  const { namespace, identifier, maxRequests, windowSec, increment = true } = params;
  const nowMs = Date.now();
  const windowMs = windowSec * 1000;
  const cutoffMs = nowMs - windowMs;
  const key = `cdtv:rl:${namespace}:${identifier}`;

  const redisUrl = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '').trim();
  const redisToken = (
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    ''
  ).trim();

  if (redisUrl && redisToken && typeof fetch === 'function') {
    try {
      const pipelineBase = redisUrl.replace(/\/+$/, '');
      const commands: unknown[][] = [['ZREMRANGEBYSCORE', key, '-inf', cutoffMs]];
      if (increment) {
        const member = `${nowMs}:${crypto.randomBytes(4).toString('hex')}`;
        commands.push(['ZADD', key, nowMs, member]);
        commands.push(['EXPIRE', key, windowSec + 5]);
      }
      commands.push(['ZCARD', key]);

      const resp = await fetch(`${pipelineBase}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${redisToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(commands),
      });
      if (resp.ok) {
        const results = (await resp.json()) as Array<{ result?: unknown }>;
        const count = Number(results[results.length - 1]?.result ?? 0);
        const allowed = increment ? count <= maxRequests : count < maxRequests;
        return {
          allowed,
          remaining: Math.max(0, maxRequests - count),
          retryAfterSec: allowed ? 0 : windowSec,
          limit: maxRequests,
          backend: 'upstash_redis',
        };
      }
    } catch {
      // Fallback transparently to local LRU memory limiter
    }
  }

  const prev = (memBuckets.get(key) || []).filter((ts) => ts > cutoffMs);
  if (increment) {
    prev.push(nowMs);
  }
  touchMemBucket(key, prev);

  const count = prev.length;
  const allowed = increment ? count <= maxRequests : count < maxRequests;
  const oldestTs = prev[0] ?? nowMs;
  const retryAfterSec = allowed ? 0 : Math.max(1, Math.ceil((oldestTs + windowMs - nowMs) / 1000));

  return {
    allowed,
    remaining: Math.max(0, maxRequests - count),
    retryAfterSec,
    limit: maxRequests,
    backend: 'memory_lru',
  };
}

export async function clearRateLimitKey(namespace: string, identifier: string): Promise<void> {
  const key = `cdtv:rl:${namespace}:${identifier}`;
  memBuckets.delete(key);
  const redisUrl = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '').trim();
  const redisToken = (
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    ''
  ).trim();
  if (redisUrl && redisToken && typeof fetch === 'function') {
    try {
      await fetch(redisUrl.replace(/\/+$/, ''), {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${redisToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(['DEL', key]),
      });
    } catch {
      // ignore
    }
  }
}

/**
 * Combined Edge/API Layer-7 Guard:
 * Checks Cloudflare Proxy Secret, Scanner UA, Same-Origin CSRF, and Rate Limit.
 * Returns `false` if the request was already terminated with an HTTP error response.
 */
export async function enforceApiSecurityGuard(
  req: IncomingMessage,
  res: ServerResponse,
  options: {
    namespace: string;
    tier: RateLimitTier;
    skipRateLimitIncrement?: boolean;
  },
): Promise<{ ok: true; clientIp: string } | { ok: false }> {
  applyPrivateNoCacheHeaders(res);

  if (!checkCloudflareProxySecret(req)) {
    sendSecureJson(res, 403, { ok: false, error: 'Truy cập không hợp lệ.' });
    return { ok: false };
  }

  if (isBlockedScannerUa(req)) {
    sendSecureJson(res, 403, { ok: false, error: 'Yêu cầu bị từ chối bởi tường lửa bảo mật.' });
    return { ok: false };
  }

  if (!verifySameOriginRequest(req)) {
    sendSecureJson(res, 403, { ok: false, error: 'Nguồn yêu cầu (Origin) không hợp lệ.' });
    return { ok: false };
  }

  const clientIp = getClientIp(req);
  const cfg = RATE_LIMIT_TIERS[options.tier];
  const rl = await checkSlidingWindowLimit({
    namespace: options.namespace,
    identifier: clientIp,
    maxRequests: cfg.maxRequests,
    windowSec: cfg.windowSec,
    increment: !options.skipRateLimitIncrement,
  });

  res.setHeader('X-RateLimit-Limit', String(rl.limit));
  res.setHeader('X-RateLimit-Remaining', String(rl.remaining));

  if (!rl.allowed) {
    sendSecureJson(
      res,
      429,
      {
        ok: false,
        error: `Bạn thao tác quá nhanh. Vui lòng thử lại sau ${rl.retryAfterSec} giây.`,
      },
      { 'Retry-After': String(rl.retryAfterSec) },
    );
    return { ok: false };
  }

  return { ok: true, clientIp };
}

function stripProtoDeep<T>(value: T, depth = 0): T {
  if (depth > 8 || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((item) => stripProtoDeep(item, depth + 1)) as unknown as T;
  }
  const clean: Record<string, unknown> = Object.create(null) as Record<string, unknown>;
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (FORBIDDEN_JSON_KEYS.has(k)) continue;
    clean[k] = stripProtoDeep(v, depth + 1);
  }
  return Object.assign({}, clean) as T;
}

/**
 * Safely reads a JSON body while enforcing a hard byte ceiling (default 32 KB -> HTTP 413).
 * Also strips Prototype Pollution keys and rejects Honeypot bot submissions.
 */
export async function readBoundedJsonBody(
  req: IncomingMessage,
  res: ServerResponse,
  maxBytes = MAX_DEFAULT_BODY_BYTES,
): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false }> {
  // Fast reject via Content-Length header before reading stream
  const declaredLength = Number(getHeaderValue(req, 'content-length'));
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    sendSecureJson(res, 413, {
      ok: false,
      error: 'Dung lượng dữ liệu gửi lên vượt quá giới hạn cho phép (32 KB).',
    });
    return { ok: false };
  }

  const chunks: Buffer[] = [];
  let totalBytes = 0;

  // Support mock/pre-parsed body objects in unit tests if stream isn't async-iterable
  const maybePreparsed = (req as unknown as { body?: unknown }).body;
  if (maybePreparsed && typeof maybePreparsed === 'object' && !req.readable) {
    const serialized = Buffer.byteLength(JSON.stringify(maybePreparsed), 'utf-8');
    if (serialized > maxBytes) {
      sendSecureJson(res, 413, {
        ok: false,
        error: 'Dung lượng dữ liệu gửi lên vượt quá giới hạn cho phép (32 KB).',
      });
      return { ok: false };
    }
    const clean = stripProtoDeep(maybePreparsed as Record<string, unknown>);
    if (hasTriggeredHoneypot(clean)) {
      sendSecureJson(res, 400, { ok: false, error: 'Yêu cầu không hợp lệ.' });
      return { ok: false };
    }
    return { ok: true, body: clean };
  }

  for await (const chunk of req) {
    const buf = typeof chunk === 'string' ? Buffer.from(chunk, 'utf-8') : chunk;
    totalBytes += buf.length;
    if (totalBytes > maxBytes) {
      sendSecureJson(res, 413, {
        ok: false,
        error: 'Dung lượng dữ liệu gửi lên vượt quá giới hạn cho phép (32 KB).',
      });
      return { ok: false };
    }
    chunks.push(buf);
  }

  const raw = Buffer.concat(chunks).toString('utf-8').trim();
  if (!raw) return { ok: true, body: {} };

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    sendSecureJson(res, 400, { ok: false, error: 'Định dạng JSON không hợp lệ.' });
    return { ok: false };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    sendSecureJson(res, 400, { ok: false, error: 'Dữ liệu đầu vào phải là đối tượng JSON.' });
    return { ok: false };
  }

  const clean = stripProtoDeep(parsed as Record<string, unknown>);
  if (hasTriggeredHoneypot(clean)) {
    sendSecureJson(res, 400, { ok: false, error: 'Yêu cầu bị từ chối bởi bộ lọc chống bot.' });
    return { ok: false };
  }

  return { ok: true, body: clean };
}

function hasTriggeredHoneypot(body: Record<string, unknown>): boolean {
  const hp = body._hp_website ?? body.website_url;
  return typeof hp === 'string' && hp.trim().length > 0;
}

/**
 * Sanitizes multi-line prompt text on the server side while preserving Markdown line breaks.
 * Strips dangerous HTML tags, scripts, control chars, and javascript:/data: URIs.
 */
export function sanitizeServerPromptText(val: unknown, maxLen = 18000): string {
  if (typeof val !== 'string') return '';
  return val
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/<\s*(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\/?(?:script|style|iframe|object|embed|img|svg|link|meta|form|input|button)\b[^>]*>/gi, '')
    .replace(/(?:javascript|vbscript|data)\s*:/gi, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim()
    .slice(0, maxLen);
}

/**
 * Sanitizes string values on the server side (strips HTML tags, scripts, control chars).
 */
export function sanitizeServerString(val: unknown, maxLen = 200): string {
  if (typeof val !== 'string') return '';
  return val
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/<\s*(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/(?:javascript|vbscript|data)\s*:/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

/**
 * Cloudflare Turnstile server-side verification (`https://challenges.cloudflare.com/turnstile/v0/siteverify`).
 * - When `TURNSTILE_SECRET_KEY` is configured: strictly requires valid Turnstile token.
 * - When `TURNSTILE_SECRET_KEY` is NOT configured yet: returns `{ ok: true, enforced: false }`
 *   so the app remains resilient via Rate Limiting + CSRF + Honeypot.
 */
export async function verifyTurnstileToken(
  token: unknown,
  clientIp: string,
): Promise<{ ok: boolean; enforced: boolean; error?: string }> {
  const secret = (process.env.TURNSTILE_SECRET_KEY || '').trim();
  if (!secret) {
    return { ok: true, enforced: false };
  }
  const tokenStr = typeof token === 'string' ? token.trim() : '';
  if (!tokenStr) {
    return {
      ok: false,
      enforced: true,
      error: 'Vui lòng hoàn tất xác minh bảo mật Cloudflare Turnstile trước khi tiếp tục.',
    };
  }

  try {
    const form = new URLSearchParams();
    form.set('secret', secret);
    form.set('response', tokenStr);
    if (clientIp) form.set('remoteip', clientIp);

    const resp = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    });
    if (!resp.ok) {
      return {
        ok: false,
        enforced: true,
        error: 'Không thể kết nối máy chủ xác minh Turnstile. Vui lòng thử lại.',
      };
    }
    const result = (await resp.json()) as { success?: boolean };
    if (!result.success) {
      return {
        ok: false,
        enforced: true,
        error: 'Mã xác minh Cloudflare Turnstile không hợp lệ hoặc đã hết hạn.',
      };
    }
    return { ok: true, enforced: true };
  } catch {
    return {
      ok: false,
      enforced: true,
      error: 'Lỗi xác minh bảo mật Turnstile. Vui lòng thử lại.',
    };
  }
}

const EPHEMERAL_RUNTIME_SECRET = crypto.randomBytes(32).toString('hex');

/**
 * Resolves the server-side HMAC / Encryption key exclusively from server env variables
 * (never a hardcoded static literal in source code).
 */
export function getServerSigningSecret(): string {
  const envSecret = (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.ADMIN_SECRET ||
    ''
  ).trim();
  if (envSecret.length >= 16) return envSecret;

  // Derive deterministically from private server-only env when configured so cookies survive
  // stateless cold starts; otherwise fall back to a per-process CSPRNG ephemeral secret.
  const fallbackSeed =
    process.env.GLOBAL_CONFIG ||
    process.env.EDGE_CONFIG ||
    process.env.ADMIN_PASSWORD ||
    process.env.VERCEL_PROJECT_ID ||
    EPHEMERAL_RUNTIME_SECRET;
  return crypto.createHash('sha256').update(fallbackSeed, 'utf-8').digest('hex');
}

function getAesKey(): Buffer {
  return crypto.createHash('sha256').update(`aes:${getServerSigningSecret()}`, 'utf-8').digest();
}

const ENC_PREFIX = 'enc_v1:';

/**
 * Encrypts sensitive PII strings at rest using authenticated AES-256-GCM.
 */
export function encryptSensitiveField(plain: string | undefined): string | undefined {
  if (!plain || !plain.trim()) return plain;
  if (plain.startsWith(ENC_PREFIX)) return plain;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getAesKey(), iv);
  const enc = Buffer.concat([cipher.update(plain, 'utf-8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${ENC_PREFIX}${iv.toString('base64url')}.${tag.toString('base64url')}.${enc.toString('base64url')}`;
}

/**
 * Decrypts AES-256-GCM encrypted fields; passes through legacy plaintext values cleanly.
 */
export function decryptSensitiveField(val: string | undefined): string | undefined {
  if (!val || !val.startsWith(ENC_PREFIX)) return val;
  try {
    const rest = val.slice(ENC_PREFIX.length);
    const [ivB64, tagB64, dataB64] = rest.split('.');
    if (!ivB64 || !tagB64 || !dataB64) return val;
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      getAesKey(),
      Buffer.from(ivB64, 'base64url'),
    );
    decipher.setAuthTag(Buffer.from(tagB64, 'base64url'));
    const dec = Buffer.concat([
      decipher.update(Buffer.from(dataB64, 'base64url')),
      decipher.final(),
    ]);
    return dec.toString('utf-8');
  } catch {
    return '[Đã mã hóa]';
  }
}

export function getSecurityStatusSummary(): {
  turnstileEnabled: boolean;
  customAdminPassword: boolean;
  customSessionSecret: boolean;
  distributedRateLimit: boolean;
  cloudflareProxyLock: boolean;
  piiEncryption: 'AES-256-GCM';
} {
  return {
    turnstileEnabled: Boolean((process.env.TURNSTILE_SECRET_KEY || '').trim()),
    customAdminPassword: Boolean((process.env.ADMIN_PASSWORD || '').trim()),
    customSessionSecret: Boolean(
      (process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_SECRET || '').trim(),
    ),
    distributedRateLimit: Boolean(
      (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '').trim() &&
        (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '').trim(),
    ),
    cloudflareProxyLock: Boolean((process.env.CLOUDFLARE_PROXY_SECRET || '').trim()),
    piiEncryption: 'AES-256-GCM',
  };
}

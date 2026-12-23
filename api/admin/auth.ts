import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createClient } from '@vercel/global-config';
import {
  checkSlidingWindowLimit,
  clearRateLimitKey,
  enforceApiSecurityGuard,
  getHeaderValue,
  getSecurityStatusSummary,
  getServerSigningSecret,
  RATE_LIMIT_TIERS,
  readBoundedJsonBody,
  safeTimingEqual,
  sendSecureJson,
  verifyTurnstileToken,
} from '../_lib/securityGuard.js';

const SESSION_COOKIE = 'cdtv_admin_session';
const SESSION_TTL_SEC = 60 * 60 * 8; // 8 hours
// Pre-computed SHA-256 hash of server-side bootstrap default (never stored in client bundle)
const BOOTSTRAP_PASS_SHA256 = '6349788b263051031e53c07213e5d752748b116f98ef7f86441c1374ef129150';

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf-8').digest('hex');
}

function isHttpsRequest(req: IncomingMessage): boolean {
  if (process.env.VERCEL || process.env.NODE_ENV === 'production') return true;
  const proto = getHeaderValue(req, 'x-forwarded-proto');
  return proto.toLowerCase() === 'https';
}

async function getAuthConfig(): Promise<{
  username: string;
  passwordHashOrPlain: string;
  isHashed: boolean;
  hmacSecret: string;
}> {
  let gcUser: string | undefined;
  let gcPass: string | undefined;

  const connStr = (process.env.GLOBAL_CONFIG || process.env.EDGE_CONFIG || '').trim();
  if (connStr) {
    try {
      const client = createClient(connStr, { cache: 'no-store' });
      const [u, p] = await Promise.all([
        client.get<string>('admin_username', { consistentRead: true }).catch(() => undefined),
        client.get<string>('admin_password', { consistentRead: true }).catch(() => undefined),
      ]);
      if (typeof u === 'string' && u.trim()) gcUser = u.trim();
      if (typeof p === 'string' && p.length >= 6) gcPass = p;
    } catch {
      // Fallback cleanly to server env
    }
  }

  const configuredPass = gcPass || (process.env.ADMIN_PASSWORD || '').trim();
  const username = gcUser || (process.env.ADMIN_USERNAME || 'admin').trim();
  const hmacSecret = getServerSigningSecret();

  if (configuredPass) {
    if (configuredPass.startsWith('sha256:')) {
      return {
        username,
        passwordHashOrPlain: configuredPass.slice('sha256:'.length).trim().toLowerCase(),
        isHashed: true,
        hmacSecret,
      };
    }
    return {
      username,
      passwordHashOrPlain: sha256Hex(configuredPass),
      isHashed: true,
      hmacSecret,
    };
  }

  return {
    username,
    passwordHashOrPlain: BOOTSTRAP_PASS_SHA256,
    isHashed: true,
    hmacSecret,
  };
}

function signSessionToken(username: string, hmacSecret: string): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SEC;
  const nonce = crypto.randomBytes(12).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ u: username, exp, n: nonce }), 'utf-8').toString(
    'base64url',
  );
  const sig = crypto.createHmac('sha256', hmacSecret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyAdminSessionCookie(cookieHeader: string | undefined): {
  valid: boolean;
  username?: string;
} {
  if (!cookieHeader) return { valid: false };
  const match = cookieHeader
    .split(';')
    .map((s) => s.trim())
    .find((s) => s.startsWith(`${SESSION_COOKIE}=`));
  if (!match) return { valid: false };

  const token = decodeURIComponent(match.slice(SESSION_COOKIE.length + 1));
  const dot = token.indexOf('.');
  if (dot <= 0) return { valid: false };

  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const hmacSecret = getServerSigningSecret();
  const expectedSig = crypto.createHmac('sha256', hmacSecret).update(payload).digest('base64url');
  if (!safeTimingEqual(sig, expectedSig)) return { valid: false };

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      u?: string;
      exp?: number;
    };
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      return { valid: false };
    }
    return { valid: true, username: decoded.u || 'admin' };
  } catch {
    return { valid: false };
  }
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const method = (req.method || 'GET').toUpperCase();

  // Apply Layer-7 guard (general tier for GET/DELETE; brute-force window checked explicitly on POST)
  const guard = await enforceApiSecurityGuard(req, res, {
    namespace: method === 'POST' ? 'admin_auth_burst' : 'admin_auth_get',
    tier: 'general',
    skipRateLimitIncrement: method === 'POST',
  });
  if (!guard.ok) return;

  if (method === 'GET') {
    const check = verifyAdminSessionCookie(req.headers.cookie);
    sendSecureJson(res, 200, {
      ok: true,
      authenticated: check.valid,
      username: check.valid ? check.username : null,
      security: check.valid ? getSecurityStatusSummary() : undefined,
    });
    return;
  }

  if (method === 'DELETE') {
    const secureFlag = isHttpsRequest(req) ? '; Secure' : '';
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secureFlag}`,
    );
    sendSecureJson(res, 200, { ok: true, authenticated: false });
    return;
  }

  if (method === 'POST') {
    // 1. Check Anti Brute-Force Lockout (5 consecutive failures / 15 minutes per IP)
    const authCfg = RATE_LIMIT_TIERS.auth;
    const preCheck = await checkSlidingWindowLimit({
      namespace: 'admin_login_failures',
      identifier: guard.clientIp,
      maxRequests: authCfg.maxRequests,
      windowSec: authCfg.windowSec,
      increment: false,
    });
    if (!preCheck.allowed) {
      sendSecureJson(
        res,
        429,
        {
          ok: false,
          authenticated: false,
          error: `IP tạm khóa do nhập sai mật khẩu quá ${authCfg.maxRequests} lần. Vui lòng thử lại sau ${Math.ceil(preCheck.retryAfterSec / 60)} phút.`,
        },
        { 'Retry-After': String(preCheck.retryAfterSec) },
      );
      return;
    }

    // 2. Bounded JSON body read (<= 32 KB, Prototype Pollution & Honeypot protected)
    const parsedBody = await readBoundedJsonBody(req, res, 32 * 1024);
    if (!parsedBody.ok) return;
    const body = parsedBody.body;

    // 3. Cloudflare Turnstile verification (enforced strictly when TURNSTILE_SECRET_KEY is configured)
    const turnstile = await verifyTurnstileToken(body.turnstileToken, guard.clientIp);
    if (!turnstile.ok) {
      sendSecureJson(res, 400, {
        ok: false,
        authenticated: false,
        error: turnstile.error || 'Xác minh Turnstile thất bại.',
      });
      return;
    }

    const inputUser = typeof body.username === 'string' ? body.username.trim().slice(0, 80) : '';
    const inputPass = typeof body.password === 'string' ? body.password.slice(0, 160) : '';
    const { username, passwordHashOrPlain, hmacSecret } = await getAuthConfig();

    const userMatches = safeTimingEqual(inputUser, username);
    const passMatches = safeTimingEqual(sha256Hex(inputPass), passwordHashOrPlain);

    if (!userMatches || !passMatches) {
      const failState = await checkSlidingWindowLimit({
        namespace: 'admin_login_failures',
        identifier: guard.clientIp,
        maxRequests: authCfg.maxRequests,
        windowSec: authCfg.windowSec,
        increment: true,
      });

      if (!failState.allowed || failState.remaining === 0) {
        const lockRetry = failState.retryAfterSec > 0 ? failState.retryAfterSec : authCfg.windowSec;
        sendSecureJson(
          res,
          429,
          {
            ok: false,
            authenticated: false,
            error: `Sai mật khẩu ${authCfg.maxRequests} lần liên tiếp. IP bị tạm khóa 15 phút.`,
          },
          { 'Retry-After': String(lockRetry) },
        );
        return;
      }

      sendSecureJson(res, 401, {
        ok: false,
        authenticated: false,
        error: `Sai tài khoản hoặc mật khẩu quản trị (còn ${failState.remaining} lần thử).`,
      });
      return;
    }

    // Successful login -> reset failure counter & issue strict HttpOnly cookie
    await clearRateLimitKey('admin_login_failures', guard.clientIp);
    const token = signSessionToken(username, hmacSecret);
    const secureFlag = isHttpsRequest(req) ? '; Secure' : '';
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL_SEC}${secureFlag}`,
    );
    sendSecureJson(res, 200, {
      ok: true,
      authenticated: true,
      username,
      expiresInSec: SESSION_TTL_SEC,
      security: getSecurityStatusSummary(),
    });
    return;
  }

  sendSecureJson(res, 405, { ok: false, error: 'Phương thức không được hỗ trợ.' });
}

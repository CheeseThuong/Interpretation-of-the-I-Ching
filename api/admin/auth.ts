import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

const SESSION_COOKIE = 'cdtv_admin_session';
const SESSION_TTL_SEC = 60 * 60 * 8; // 8 hours

function getAuthSecrets() {
  return {
    username: (process.env.ADMIN_USERNAME || 'admin').trim(),
    password: process.env.ADMIN_PASSWORD || 'ChuDich@2026!',
    hmacSecret: process.env.ADMIN_SECRET || 'chudich-thuvien-hmac-secret-2026-v1',
  };
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signSessionToken(username: string, hmacSecret: string): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SEC;
  const payload = Buffer.from(JSON.stringify({ u: username, exp }), 'utf-8').toString('base64url');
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
  const { hmacSecret } = getAuthSecrets();
  const expectedSig = crypto.createHmac('sha256', hmacSecret).update(payload).digest('base64url');
  if (!safeEqual(sig, expectedSig)) return { valid: false };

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

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf-8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function sendJson(res: ServerResponse, statusCode: number, data: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const method = (req.method || 'GET').toUpperCase();

  if (method === 'GET') {
    const check = verifyAdminSessionCookie(req.headers.cookie);
    sendJson(res, 200, {
      ok: true,
      authenticated: check.valid,
      username: check.valid ? check.username : null,
    });
    return;
  }

  if (method === 'DELETE') {
    const secureFlag = process.env.VERCEL ? '; Secure' : '';
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secureFlag}`,
    );
    sendJson(res, 200, { ok: true, authenticated: false });
    return;
  }

  if (method === 'POST') {
    const body = await readJsonBody(req);
    const inputUser = String(body.username || '').trim();
    const inputPass = String(body.password || '');
    const { username, password, hmacSecret } = getAuthSecrets();

    if (!safeEqual(inputUser, username) || !safeEqual(inputPass, password)) {
      sendJson(res, 401, {
        ok: false,
        authenticated: false,
        error: 'Sai tài khoản hoặc mật khẩu quản trị.',
      });
      return;
    }

    const token = signSessionToken(username, hmacSecret);
    const secureFlag = process.env.VERCEL ? '; Secure' : '';
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL_SEC}${secureFlag}`,
    );
    sendJson(res, 200, {
      ok: true,
      authenticated: true,
      username,
      expiresInSec: SESSION_TTL_SEC,
    });
    return;
  }

  sendJson(res, 405, { ok: false, error: 'Method not allowed' });
}


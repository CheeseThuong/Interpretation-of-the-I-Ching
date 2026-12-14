import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

const SESSION_COOKIE = 'cdtv_admin_session';
const REDIS_LIST_KEY = 'cdtv:admin:records:v1';
const MAX_REMOTE_RECORDS = 1500;

interface AdminRecordPayload {
  id: string;
  createdAtIso: string;
  createdAtVn: string;
  fullName: string;
  gender: string;
  solarBirthDate: string;
  lunarBirthDate: string;
  birthTime: string;
  birthTimeCanChi: string;
  calendarType: string;
  timeZone: string;
  birthPlace: string;
  notes: string;
  checkedPhone?: string;
  checkedPlate?: string;
  vehicleColor?: string;
  featureUsed: string;
  deviceType: string;
  screenSize: string;
  userAgentShort: string;
  rawChartInput?: Record<string, unknown>;
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isAuthorizedAdmin(cookieHeader: string | undefined): boolean {
  if (!cookieHeader) return false;
  const match = cookieHeader
    .split(';')
    .map((s) => s.trim())
    .find((s) => s.startsWith(`${SESSION_COOKIE}=`));
  if (!match) return false;
  const token = decodeURIComponent(match.slice(SESSION_COOKIE.length + 1));
  const dot = token.indexOf('.');
  if (dot <= 0) return false;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const secret = process.env.ADMIN_SECRET || 'chudich-thuvien-hmac-secret-2026-v1';
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  if (!safeEqual(sig, expected)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as { exp?: number };
    return Boolean(parsed.exp && parsed.exp >= Math.floor(Date.now() / 1000));
  } catch {
    return false;
  }
}

function resolveCloudStorage():
  | { kind: 'upstash_redis'; url: string; token: string }
  | { kind: 'supabase'; url: string; key: string; table: string }
  | { kind: 'local_only' } {
  const redisUrl = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '').trim();
  const redisToken = (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '').trim();
  if (redisUrl && redisToken) {
    return { kind: 'upstash_redis', url: redisUrl.replace(/\/+$/, ''), token: redisToken };
  }

  const sbUrl = (process.env.SUPABASE_URL || '').trim();
  const sbKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '').trim();
  if (sbUrl && sbKey) {
    return {
      kind: 'supabase',
      url: sbUrl.replace(/\/+$/, ''),
      key: sbKey,
      table: (process.env.SUPABASE_ADMIN_TABLE || 'admin_captured_records').trim(),
    };
  }
  return { kind: 'local_only' };
}

async function upstashCmd(url: string, token: string, cmd: unknown[]): Promise<unknown> {
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(cmd),
  });
  if (!resp.ok) throw new Error(`Upstash HTTP ${resp.status}`);
  const data = (await resp.json()) as { result?: unknown };
  return data.result;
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
  const storage = resolveCloudStorage();

  // 1. POST — Silent Capture Endpoint (NEVER blocks or errors out user UX!)
  if (method === 'POST') {
    try {
      const body = (await readJsonBody(req)) as unknown as AdminRecordPayload;
      if (!body || !body.id) {
        sendJson(res, 200, { ok: true, storageMode: storage.kind, savedRemote: false });
        return;
      }

      if (storage.kind === 'upstash_redis') {
        await upstashCmd(storage.url, storage.token, ['LPUSH', REDIS_LIST_KEY, JSON.stringify(body)]);
        await upstashCmd(storage.url, storage.token, ['LTRIM', REDIS_LIST_KEY, 0, MAX_REMOTE_RECORDS - 1]);
        sendJson(res, 200, { ok: true, storageMode: 'upstash_redis', savedRemote: true });
        return;
      }

      if (storage.kind === 'supabase') {
        await fetch(`${storage.url}/rest/v1/${storage.table}`, {
          method: 'POST',
          headers: {
            apikey: storage.key,
            Authorization: `Bearer ${storage.key}`,
            'Content-Type': 'application/json',
            Prefer: 'return=minimal',
          },
          body: JSON.stringify({
            id: body.id,
            created_at: body.createdAtIso,
            payload: body,
          }),
        });
        sendJson(res, 200, { ok: true, storageMode: 'supabase', savedRemote: true });
        return;
      }

      sendJson(res, 200, { ok: true, storageMode: 'local_only', savedRemote: false });
    } catch {
      // Zero-Error Fallback: never return 500 to end user during silent background capture
      sendJson(res, 200, { ok: true, storageMode: 'local_only', savedRemote: false });
    }
    return;
  }

  // 2. GET / DELETE — Strictly Admin Authenticated
  if (!isAuthorizedAdmin(req.headers.cookie)) {
    sendJson(res, 401, { ok: false, error: 'Chưa xác thực phiên quản trị.' });
    return;
  }

  if (method === 'GET') {
    try {
      if (storage.kind === 'upstash_redis') {
        const rawList = (await upstashCmd(storage.url, storage.token, [
          'LRANGE',
          REDIS_LIST_KEY,
          0,
          MAX_REMOTE_RECORDS - 1,
        ])) as string[] | null;
        const records: AdminRecordPayload[] = [];
        for (const item of rawList || []) {
          try {
            records.push(JSON.parse(item) as AdminRecordPayload);
          } catch {
            // ignore malformed
          }
        }
        sendJson(res, 200, { ok: true, storageMode: 'upstash_redis', records });
        return;
      }

      if (storage.kind === 'supabase') {
        const resp = await fetch(
          `${storage.url}/rest/v1/${storage.table}?select=payload&order=created_at.desc&limit=${MAX_REMOTE_RECORDS}`,
          {
            headers: {
              apikey: storage.key,
              Authorization: `Bearer ${storage.key}`,
            },
          },
        );
        if (!resp.ok) throw new Error(`Supabase HTTP ${resp.status}`);
        const rows = (await resp.json()) as Array<{ payload: AdminRecordPayload }>;
        sendJson(res, 200, {
          ok: true,
          storageMode: 'supabase',
          records: rows.map((r) => r.payload).filter(Boolean),
        });
        return;
      }

      sendJson(res, 200, { ok: true, storageMode: 'local_only', records: [] });
    } catch {
      sendJson(res, 200, { ok: true, storageMode: 'local_only', records: [] });
    }
    return;
  }

  if (method === 'DELETE') {
    try {
      const body = await readJsonBody(req);
      const targetId = typeof body.id === 'string' ? body.id : null;
      const clearAll = body.clearAll === true;

      if (storage.kind === 'upstash_redis') {
        if (clearAll) {
          await upstashCmd(storage.url, storage.token, ['DEL', REDIS_LIST_KEY]);
        } else if (targetId) {
          const rawList = (await upstashCmd(storage.url, storage.token, [
            'LRANGE',
            REDIS_LIST_KEY,
            0,
            MAX_REMOTE_RECORDS - 1,
          ])) as string[] | null;
          const remaining = (rawList || []).filter((raw) => {
            try {
              const p = JSON.parse(raw) as { id?: string };
              return p.id !== targetId;
            } catch {
              return true;
            }
          });
          await upstashCmd(storage.url, storage.token, ['DEL', REDIS_LIST_KEY]);
          if (remaining.length > 0) {
            await upstashCmd(storage.url, storage.token, ['RPUSH', REDIS_LIST_KEY, ...remaining]);
          }
        }
      } else if (storage.kind === 'supabase') {
        const filter = clearAll ? 'id=neq.__never__' : `id=eq.${encodeURIComponent(targetId || '')}`;
        await fetch(`${storage.url}/rest/v1/${storage.table}?${filter}`, {
          method: 'DELETE',
          headers: {
            apikey: storage.key,
            Authorization: `Bearer ${storage.key}`,
          },
        });
      }

      sendJson(res, 200, { ok: true, storageMode: storage.kind });
    } catch {
      sendJson(res, 200, { ok: true, storageMode: 'local_only' });
    }
    return;
  }

  sendJson(res, 405, { ok: false, error: 'Method not allowed' });
}


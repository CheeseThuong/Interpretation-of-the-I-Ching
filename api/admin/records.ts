import type { IncomingMessage, ServerResponse } from 'node:http';
import { createClient, parseConnectionString } from '@vercel/global-config';
import { verifyAdminSessionCookie } from './auth.js';
import {
  decryptSensitiveField,
  encryptSensitiveField,
  enforceApiSecurityGuard,
  getSecurityStatusSummary,
  readBoundedJsonBody,
  sanitizeServerString,
  sendSecureJson,
} from '../_lib/securityGuard.js';

const REDIS_LIST_KEY = 'cdtv:admin:records:v1';
const GLOBAL_CONFIG_RECORDS_KEY = 'admin_records';
const MAX_REMOTE_RECORDS = 1500;
const GLOBAL_CONFIG_MAX_BYTES = 6800; // Stay safely under Vercel Free 8 KB Edge/Global Config cap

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
}

type ResolvedStorage =
  | { kind: 'upstash_redis'; url: string; token: string }
  | { kind: 'supabase'; url: string; key: string; table: string }
  | {
      kind: 'vercel_global_config';
      connStr: string;
      storeId: string;
      vercelApiToken: string;
      teamId?: string;
    }
  | {
      kind: 'vercel_global_config_readonly';
      connStr: string;
      storeId: string;
    }
  | { kind: 'local_only' };

function resolveCloudStorage(): ResolvedStorage {
  const redisUrl = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '').trim();
  const redisToken = (
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    ''
  ).trim();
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

  const gcConn = (process.env.GLOBAL_CONFIG || process.env.EDGE_CONFIG || '').trim();
  if (gcConn) {
    const parsed = parseConnectionString(gcConn);
    const storeId = parsed?.id || (process.env.VERCEL_EDGE_CONFIG_ID || '').trim();
    const apiToken = (process.env.VERCEL_API_TOKEN || '').trim();
    const teamId = (process.env.VERCEL_TEAM_ID || '').trim() || undefined;
    if (storeId && apiToken) {
      return {
        kind: 'vercel_global_config',
        connStr: gcConn,
        storeId,
        vercelApiToken: apiToken,
        teamId,
      };
    }
    if (storeId) {
      return {
        kind: 'vercel_global_config_readonly',
        connStr: gcConn,
        storeId,
      };
    }
  }

  return { kind: 'local_only' };
}

function sanitizeIncomingRecord(raw: Record<string, unknown>): AdminRecordPayload | null {
  const id = sanitizeServerString(raw.id, 64);
  if (!id || !/^[a-zA-Z0-9_-]{4,64}$/.test(id)) return null;

  return {
    id,
    createdAtIso: sanitizeServerString(raw.createdAtIso, 40) || new Date().toISOString(),
    createdAtVn: sanitizeServerString(raw.createdAtVn, 40) || '—',
    fullName: sanitizeServerString(raw.fullName, 100) || 'Chưa đặt tên',
    gender: raw.gender === 'Nữ' ? 'Nữ' : 'Nam',
    solarBirthDate: sanitizeServerString(raw.solarBirthDate, 40) || '—',
    lunarBirthDate: sanitizeServerString(raw.lunarBirthDate, 40) || '—',
    birthTime: sanitizeServerString(raw.birthTime, 16) || '—',
    birthTimeCanChi: sanitizeServerString(raw.birthTimeCanChi, 40) || '—',
    calendarType: raw.calendarType === 'Âm lịch' ? 'Âm lịch' : 'Dương lịch',
    timeZone: sanitizeServerString(raw.timeZone, 50) || 'Asia/Ho_Chi_Minh',
    birthPlace: sanitizeServerString(raw.birthPlace, 120) || '—',
    notes: sanitizeServerString(raw.notes, 200),
    checkedPhone: sanitizeServerString(raw.checkedPhone, 24) || undefined,
    checkedPlate: sanitizeServerString(raw.checkedPlate, 24) || undefined,
    vehicleColor: sanitizeServerString(raw.vehicleColor, 60) || undefined,
    featureUsed: sanitizeServerString(raw.featureUsed, 80) || 'Tra cứu',
    deviceType:
      raw.deviceType === 'Mobile' || raw.deviceType === 'Tablet' ? raw.deviceType : 'PC',
    screenSize: sanitizeServerString(raw.screenSize, 24) || '—',
    userAgentShort: sanitizeServerString(raw.userAgentShort, 48) || 'Browser',
  };
}

function encryptRecordPii(rec: AdminRecordPayload): AdminRecordPayload {
  return {
    ...rec,
    fullName: encryptSensitiveField(rec.fullName) || rec.fullName,
    notes: encryptSensitiveField(rec.notes) || '',
    checkedPhone: encryptSensitiveField(rec.checkedPhone),
    checkedPlate: encryptSensitiveField(rec.checkedPlate),
  };
}

function decryptRecordPii(rec: AdminRecordPayload): AdminRecordPayload {
  return {
    ...rec,
    fullName: decryptSensitiveField(rec.fullName) || rec.fullName,
    notes: decryptSensitiveField(rec.notes) || '',
    checkedPhone: decryptSensitiveField(rec.checkedPhone),
    checkedPlate: decryptSensitiveField(rec.checkedPlate),
  };
}

function trimToGlobalConfigByteBudget(records: AdminRecordPayload[]): AdminRecordPayload[] {
  const trimmed: AdminRecordPayload[] = [];
  for (const r of records) {
    const compact: AdminRecordPayload = {
      ...r,
      notes: (r.notes || '').slice(0, 120),
    };
    const candidate = [...trimmed, compact];
    if (Buffer.byteLength(JSON.stringify(candidate), 'utf-8') > GLOBAL_CONFIG_MAX_BYTES) {
      break;
    }
    trimmed.push(compact);
  }
  return trimmed;
}

async function patchGlobalConfigRecords(
  storeId: string,
  vercelApiToken: string,
  records: AdminRecordPayload[],
  teamId?: string,
): Promise<boolean> {
  const qs = teamId ? `?teamId=${encodeURIComponent(teamId)}` : '';
  const resp = await fetch(
    `https://api.vercel.com/v1/edge-config/${encodeURIComponent(storeId)}/items${qs}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${vercelApiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        items: [
          {
            operation: 'upsert',
            key: GLOBAL_CONFIG_RECORDS_KEY,
            value: trimToGlobalConfigByteBudget(records),
          },
        ],
      }),
    },
  );
  return resp.ok;
}

async function readGlobalConfigMeta(): Promise<{
  connected: boolean;
  storeId: string | null;
  digest: string | null;
  writable: boolean;
  itemKeys: string[];
}> {
  const connStr = (process.env.GLOBAL_CONFIG || process.env.EDGE_CONFIG || '').trim();
  if (!connStr) {
    return { connected: false, storeId: null, digest: null, writable: false, itemKeys: [] };
  }
  const parsed = parseConnectionString(connStr);
  try {
    const client = createClient(connStr, { cache: 'no-store' });
    const [all, dig] = await Promise.all([
      client.getAll().catch(() => ({}) as Record<string, unknown>),
      client.digest().catch(() => null),
    ]);
    return {
      connected: true,
      storeId: parsed?.id ?? null,
      digest: dig,
      writable: Boolean((process.env.VERCEL_API_TOKEN || '').trim()),
      itemKeys: Object.keys(all || {}),
    };
  } catch {
    return {
      connected: false,
      storeId: parsed?.id ?? null,
      digest: null,
      writable: Boolean((process.env.VERCEL_API_TOKEN || '').trim()),
      itemKeys: [],
    };
  }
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
  if (!resp.ok) throw new Error('Storage request failed');
  const data = (await resp.json()) as { result?: unknown };
  return data.result;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const method = (req.method || 'GET').toUpperCase();

  // Layer-7 DDoS, CSRF, Bad-Bot, No-Cache Guard
  const guard = await enforceApiSecurityGuard(req, res, {
    namespace: method === 'POST' ? 'admin_records_write' : 'admin_records_manage',
    tier: method === 'POST' ? 'write' : 'general',
  });
  if (!guard.ok) return;

  const storage = resolveCloudStorage();

  // 1. POST — Bounded, Sanitized, AES-256-GCM Encrypted Write
  if (method === 'POST') {
    const parsed = await readBoundedJsonBody(req, res, 32 * 1024);
    if (!parsed.ok) return;

    const cleanRec = sanitizeIncomingRecord(parsed.body);
    if (!cleanRec) {
      sendSecureJson(res, 400, { ok: false, error: 'Dữ liệu bản ghi không hợp lệ.' });
      return;
    }

    const encryptedRec = encryptRecordPii(cleanRec);

    try {
      if (storage.kind === 'upstash_redis') {
        await upstashCmd(storage.url, storage.token, [
          'LPUSH',
          REDIS_LIST_KEY,
          JSON.stringify(encryptedRec),
        ]);
        await upstashCmd(storage.url, storage.token, [
          'LTRIM',
          REDIS_LIST_KEY,
          0,
          MAX_REMOTE_RECORDS - 1,
        ]);
        sendSecureJson(res, 200, { ok: true, savedRemote: true });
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
            id: encryptedRec.id,
            created_at: encryptedRec.createdAtIso,
            payload: encryptedRec,
          }),
        });
        sendSecureJson(res, 200, { ok: true, savedRemote: true });
        return;
      }

      if (storage.kind === 'vercel_global_config') {
        const client = createClient(storage.connStr, { cache: 'no-store' });
        const existing =
          (await client
            .get<AdminRecordPayload[]>(GLOBAL_CONFIG_RECORDS_KEY, { consistentRead: true })
            .catch(() => [])) || [];
        const nextList = [encryptedRec, ...existing.filter((x) => x.id !== encryptedRec.id)];
        const saved = await patchGlobalConfigRecords(
          storage.storeId,
          storage.vercelApiToken,
          nextList,
          storage.teamId,
        );
        sendSecureJson(res, 200, { ok: true, savedRemote: saved });
        return;
      }

      sendSecureJson(res, 200, { ok: true, savedRemote: false });
    } catch {
      // Never expose internal DB errors or stack traces
      sendSecureJson(res, 200, { ok: true, savedRemote: false });
    }
    return;
  }

  // 2. GET / DELETE — Strictly Server-Authenticated Admin Only (401 Unauthorized otherwise)
  const session = verifyAdminSessionCookie(req.headers.cookie);
  if (!session.valid) {
    sendSecureJson(res, 401, { ok: false, error: 'Unauthorized' });
    return;
  }

  const globalConfigMeta = await readGlobalConfigMeta();
  const securityMeta = getSecurityStatusSummary();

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
            records.push(decryptRecordPii(JSON.parse(item) as AdminRecordPayload));
          } catch {
            // skip malformed JSON entry
          }
        }
        sendSecureJson(res, 200, {
          ok: true,
          storageMode: 'upstash_redis',
          globalConfig: globalConfigMeta,
          security: securityMeta,
          records,
        });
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
        if (!resp.ok) throw new Error('Storage read failed');
        const rows = (await resp.json()) as Array<{ payload: AdminRecordPayload }>;
        sendSecureJson(res, 200, {
          ok: true,
          storageMode: 'supabase',
          globalConfig: globalConfigMeta,
          security: securityMeta,
          records: rows
            .map((r) => r.payload)
            .filter(Boolean)
            .map(decryptRecordPii),
        });
        return;
      }

      if (
        storage.kind === 'vercel_global_config' ||
        storage.kind === 'vercel_global_config_readonly'
      ) {
        const client = createClient(storage.connStr, { cache: 'no-store' });
        const gcRecords =
          (await client
            .get<AdminRecordPayload[]>(GLOBAL_CONFIG_RECORDS_KEY, { consistentRead: true })
            .catch(() => [])) || [];
        sendSecureJson(res, 200, {
          ok: true,
          storageMode: storage.kind,
          globalConfig: globalConfigMeta,
          security: securityMeta,
          records: Array.isArray(gcRecords) ? gcRecords.map(decryptRecordPii) : [],
        });
        return;
      }

      sendSecureJson(res, 200, {
        ok: true,
        storageMode: 'local_only',
        globalConfig: globalConfigMeta,
        security: securityMeta,
        records: [],
      });
    } catch {
      sendSecureJson(res, 200, {
        ok: true,
        storageMode: 'local_only',
        globalConfig: globalConfigMeta,
        security: securityMeta,
        records: [],
      });
    }
    return;
  }

  if (method === 'DELETE') {
    const parsed = await readBoundedJsonBody(req, res, 32 * 1024);
    if (!parsed.ok) return;
    const body = parsed.body;
    const targetId = typeof body.id === 'string' ? sanitizeServerString(body.id, 64) : null;
    const clearAll = body.clearAll === true;

    try {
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
        const filter = clearAll
          ? 'id=neq.__never__'
          : `id=eq.${encodeURIComponent(targetId || '')}`;
        await fetch(`${storage.url}/rest/v1/${storage.table}?${filter}`, {
          method: 'DELETE',
          headers: {
            apikey: storage.key,
            Authorization: `Bearer ${storage.key}`,
          },
        });
      } else if (storage.kind === 'vercel_global_config') {
        const client = createClient(storage.connStr, { cache: 'no-store' });
        const existing = clearAll
          ? []
          : ((await client
              .get<AdminRecordPayload[]>(GLOBAL_CONFIG_RECORDS_KEY, { consistentRead: true })
              .catch(() => [])) || []
            ).filter((r) => r.id !== targetId);
        await patchGlobalConfigRecords(
          storage.storeId,
          storage.vercelApiToken,
          existing,
          storage.teamId,
        );
      }

      sendSecureJson(res, 200, {
        ok: true,
        storageMode: storage.kind,
        globalConfig: globalConfigMeta,
      });
    } catch {
      sendSecureJson(res, 200, {
        ok: true,
        storageMode: 'local_only',
        globalConfig: globalConfigMeta,
      });
    }
    return;
  }

  sendSecureJson(res, 405, { ok: false, error: 'Phương thức không được hỗ trợ.' });
}

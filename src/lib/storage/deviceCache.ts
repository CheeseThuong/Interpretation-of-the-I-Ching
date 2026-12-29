/**
 * Standardized Client-Side Device Cache & Cross-Tab Sync Layer (Giai đoạn 3).
 *
 * Storage architecture:
 * - Primary store: IndexedDB (`chudich_device_cache_v6`, avoids 5MB localStorage ceiling
 *   when storing long 12-chapter reports and multi-module AI interpretations).
 * - Sync mirror & fallback: `BroadcastChannel('chudich_sync_v6')` + `window` custom event
 *   + lightweight `localStorage` index mirror for instant first-paint reads and Node/Vitest fallback.
 * - Safe one-time migration from legacy `chudich_birth_profiles_v1` & `chudich_v5_saved_reports`.
 */

import type { ZiWeiChartInput } from '../ziwei/types';
import type { UnifiedAiModuleMode } from '../ai/modulePrompts';

export const DEVICE_CACHE_SCHEMA_VERSION = '7.0.0';

const DB_NAME = 'chudich_device_cache_v6';
const DB_VERSION = 1;
const STORE_PROFILES = 'profiles';
const STORE_READINGS = 'ai_readings';
const STORE_HISTORY = 'history';

const LEGACY_PROFILES_KEY = 'chudich_birth_profiles_v1';
const PROFILES_MIRROR_KEY = 'chudich_profiles_mirror_v6';
const SYNC_CHANNEL_NAME = 'chudich_device_sync_v6';

export interface StoredProfileRecord {
  id: string;
  schemaVersion: string;
  label: string;
  createdAt: string;
  updatedAt: string;
  input: ZiWeiChartInput;
  /** Snapshot of computed calendar & core chart metadata for instant display */
  summary?: {
    solarLabel: string;
    lunarLabel: string;
    canChiYear: string;
    banMenh: string;
    cucName: string;
    menhBranch: string;
    thanCu: string;
  };
}

export interface CachedAiReadingRecord {
  cacheKey: string;
  schemaVersion: string;
  profileId?: string;
  chartId?: string;
  module: UnifiedAiModuleMode | 'iching' | 'library_explain';
  subKey: string;
  title: string;
  targetYear?: number;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface DeviceHistoryEntry {
  id: string;
  module: string;
  title: string;
  subtitle: string;
  cacheKey?: string;
  profileId?: string;
  createdAt: string;
}

// In-memory mirrors (also used cleanly in Node/Vitest when indexedDB is absent)
const memProfiles = new Map<string, StoredProfileRecord>();
const memReadings = new Map<string, CachedAiReadingRecord>();
const memHistory = new Map<string, DeviceHistoryEntry>();

type SyncListener = (kind: 'profiles' | 'readings' | 'history' | 'all') => void;
const listeners = new Set<SyncListener>();

let broadcastChannel: BroadcastChannel | null = null;
let initializedPromise: Promise<void> | null = null;

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined' && indexedDB !== null;
}

function getChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return null;
  if (!broadcastChannel) {
    try {
      broadcastChannel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      broadcastChannel.onmessage = (ev) => {
        const kind = (ev.data?.kind as 'profiles' | 'readings' | 'history' | 'all') ?? 'all';
        void hydrateFromIndexedDb().then(() => notifyLocalListeners(kind));
      };
    } catch {
      broadcastChannel = null;
    }
  }
  return broadcastChannel;
}

function notifyLocalListeners(kind: 'profiles' | 'readings' | 'history' | 'all') {
  for (const fn of listeners) {
    try {
      fn(kind);
    } catch {
      // isolate listener errors
    }
  }
}

function broadcastChange(kind: 'profiles' | 'readings' | 'history' | 'all') {
  notifyLocalListeners(kind);
  try {
    getChannel()?.postMessage({ kind, ts: Date.now() });
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('chudich-device-cache-changed', { detail: { kind } }));
  }
}

function openCacheDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PROFILES)) {
        db.createObjectStore(STORE_PROFILES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_READINGS)) {
        db.createObjectStore(STORE_READINGS, { keyPath: 'cacheKey' });
      }
      if (!db.objectStoreNames.contains(STORE_HISTORY)) {
        db.createObjectStore(STORE_HISTORY, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
  });
}

async function idbGetAll<T>(storeName: string): Promise<T[]> {
  if (!hasIndexedDb()) return [];
  try {
    const db = await openCacheDb();
    return await new Promise<T[]>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => {
        db.close();
        resolve((req.result as T[]) || []);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return [];
  }
}

async function idbPut<T>(storeName: string, record: T): Promise<void> {
  if (!hasIndexedDb()) return;
  try {
    const db = await openCacheDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(record);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // gracefully degrade to memory/mirror
  }
}

async function idbDelete(storeName: string, key: string): Promise<void> {
  if (!hasIndexedDb()) return;
  try {
    const db = await openCacheDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // ignore
  }
}

function writeProfilesMirror() {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
  try {
    const sorted = [...memProfiles.values()].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
    localStorage.setItem(PROFILES_MIRROR_KEY, JSON.stringify(sorted));
    // Also keep legacy key synced for any older component reading listBirthProfiles()
    localStorage.setItem(
      LEGACY_PROFILES_KEY,
      JSON.stringify(
        sorted.map((p) => ({
          id: p.id,
          label: p.label,
          createdAt: p.createdAt,
          input: p.input,
        })),
      ),
    );
  } catch {
    // ignore quota
  }
}

async function hydrateFromIndexedDb(): Promise<void> {
  const [profiles, readings, history] = await Promise.all([
    idbGetAll<StoredProfileRecord>(STORE_PROFILES),
    idbGetAll<CachedAiReadingRecord>(STORE_READINGS),
    idbGetAll<DeviceHistoryEntry>(STORE_HISTORY),
  ]);

  if (profiles.length > 0) {
    memProfiles.clear();
    for (const p of profiles) memProfiles.set(p.id, p);
  }
  if (readings.length > 0) {
    memReadings.clear();
    for (const r of readings) memReadings.set(r.cacheKey, r);
  }
  if (history.length > 0) {
    memHistory.clear();
    for (const h of history) memHistory.set(h.id, h);
  }
}

async function migrateLegacyLocalStorage(): Promise<void> {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
  try {
    const raw = localStorage.getItem(PROFILES_MIRROR_KEY) || localStorage.getItem(LEGACY_PROFILES_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Array<{
      id?: string;
      label?: string;
      createdAt?: string;
      updatedAt?: string;
      input?: ZiWeiChartInput;
      summary?: StoredProfileRecord['summary'];
    }>;
    if (!Array.isArray(parsed)) return;
    for (const item of parsed) {
      if (!item?.id || !item.input) continue;
      if (memProfiles.has(item.id)) continue;
      const rec: StoredProfileRecord = {
        id: item.id,
        schemaVersion: DEVICE_CACHE_SCHEMA_VERSION,
        label: item.label || formatProfileLabel(item.input),
        createdAt: item.createdAt || new Date().toISOString(),
        updatedAt: item.updatedAt || item.createdAt || new Date().toISOString(),
        input: item.input,
        summary: item.summary,
      };
      memProfiles.set(rec.id, rec);
      await idbPut(STORE_PROFILES, rec);
    }
  } catch {
    // corrupted legacy data never crashes app
  }
}

export async function ensureDeviceCacheReady(): Promise<void> {
  if (initializedPromise) return initializedPromise;
  initializedPromise = (async () => {
    getChannel();
    await hydrateFromIndexedDb();
    await migrateLegacyLocalStorage();
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (ev) => {
        if (ev.key === PROFILES_MIRROR_KEY || ev.key === LEGACY_PROFILES_KEY) {
          void hydrateFromIndexedDb().then(() => notifyLocalListeners('profiles'));
        }
      });
    }
  })();
  return initializedPromise;
}

export function subscribeDeviceCache(fn: SyncListener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function formatProfileLabel(input: ZiWeiChartInput): string {
  const name = input.fullName?.trim() || 'Hồ sơ chưa đặt tên';
  const calTag = input.calendarType === 'lunar' ? 'ÂL' : 'DL';
  const leapTag = input.calendarType === 'lunar' && input.isLeapMonth ? ' (Nhuận)' : '';
  const hh = String(input.hour).padStart(2, '0');
  const mm = String(input.minute).padStart(2, '0');
  return `${name} · ${input.day}/${input.month}${leapTag}/${input.year} (${calTag}) ${hh}:${mm}`;
}

/** Synchronous snapshot for initial React state before async IndexedDB finishes. */
export function listProfilesSync(): StoredProfileRecord[] {
  if (memProfiles.size === 0 && typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(PROFILES_MIRROR_KEY) || localStorage.getItem(LEGACY_PROFILES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredProfileRecord[];
        if (Array.isArray(parsed)) {
          for (const p of parsed) {
            if (p?.id && p.input) {
              memProfiles.set(p.id, {
                ...p,
                schemaVersion: p.schemaVersion || DEVICE_CACHE_SCHEMA_VERSION,
                updatedAt: p.updatedAt || p.createdAt || new Date().toISOString(),
              });
            }
          }
        }
      }
    } catch {
      // ignore
    }
  }
  return [...memProfiles.values()].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
}

export async function listProfiles(): Promise<StoredProfileRecord[]> {
  await ensureDeviceCacheReady();
  return listProfilesSync();
}

/**
 * Full CRUD Upsert:
 * - Pass `existingId` to edit an existing saved profile in-place (zero duplicates, preserves `createdAt`).
 * - Omit `existingId` to create a brand-new profile record.
 */
export async function upsertProfile(params: {
  existingId?: string;
  input: ZiWeiChartInput;
  summary?: StoredProfileRecord['summary'];
}): Promise<StoredProfileRecord> {
  await ensureDeviceCacheReady();
  const now = new Date().toISOString();
  const prev = params.existingId ? memProfiles.get(params.existingId) : undefined;
  const id =
    prev?.id ||
    params.existingId ||
    `prof_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const record: StoredProfileRecord = {
    id,
    schemaVersion: DEVICE_CACHE_SCHEMA_VERSION,
    label: formatProfileLabel(params.input),
    createdAt: prev?.createdAt ?? now,
    updatedAt: now,
    input: structuredClone(params.input),
    summary: params.summary ?? prev?.summary,
  };

  memProfiles.set(id, record);
  await idbPut(STORE_PROFILES, record);
  writeProfilesMirror();
  broadcastChange('profiles');
  return record;
}

export async function removeProfile(profileId: string): Promise<void> {
  await ensureDeviceCacheReady();
  memProfiles.delete(profileId);
  await idbDelete(STORE_PROFILES, profileId);
  writeProfilesMirror();
  broadcastChange('profiles');
}

export function buildAiCacheKey(params: {
  scopeId: string;
  module: UnifiedAiModuleMode | 'iching' | 'library_explain';
  subKey?: string;
  targetYear?: number;
}): string {
  return [
    params.scopeId || 'global',
    params.module,
    (params.subKey || 'default').trim().toLowerCase(),
    params.targetYear ? String(params.targetYear) : 'any',
  ].join('::');
}

export async function getCachedAiReading(
  cacheKey: string,
): Promise<CachedAiReadingRecord | null> {
  await ensureDeviceCacheReady();
  const rec = memReadings.get(cacheKey) ?? null;
  if (!rec || rec.schemaVersion !== DEVICE_CACHE_SCHEMA_VERSION) return null;
  return rec;
}

export async function saveCachedAiReading(
  record: Omit<CachedAiReadingRecord, 'schemaVersion' | 'createdAt' | 'updatedAt'>,
): Promise<CachedAiReadingRecord> {
  await ensureDeviceCacheReady();
  const now = new Date().toISOString();
  const prev = memReadings.get(record.cacheKey);
  const full: CachedAiReadingRecord = {
    ...record,
    schemaVersion: DEVICE_CACHE_SCHEMA_VERSION,
    createdAt: prev?.createdAt ?? now,
    updatedAt: now,
  };
  memReadings.set(full.cacheKey, full);
  await idbPut(STORE_READINGS, full);

  // Also record into device lookup history
  const histEntry: DeviceHistoryEntry = {
    id: `hist_${full.cacheKey}`,
    module: full.module,
    title: full.title,
    subtitle: full.targetYear ? `Năm ${full.targetYear}` : 'Đã lưu trong bộ nhớ thiết bị',
    cacheKey: full.cacheKey,
    profileId: full.profileId,
    createdAt: now,
  };
  memHistory.set(histEntry.id, histEntry);
  await idbPut(STORE_HISTORY, histEntry);

  broadcastChange('readings');
  return full;
}

export async function listCachedReadingsByChart(
  chartId: string,
): Promise<CachedAiReadingRecord[]> {
  await ensureDeviceCacheReady();
  return [...memReadings.values()]
    .filter((r) => r.chartId === chartId)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export async function appendDeviceHistory(entry: DeviceHistoryEntry): Promise<void> {
  await ensureDeviceCacheReady();
  memHistory.set(entry.id, entry);
  await idbPut(STORE_HISTORY, entry);
  broadcastChange('history');
}

export async function listDeviceHistory(limit = 50): Promise<DeviceHistoryEntry[]> {
  await ensureDeviceCacheReady();
  return [...memHistory.values()]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit);
}

/**
 * Permanently wipes 100% of personal profiles, AI reading caches, lookup history,
 * IndexedDB stores, localStorage, and sessionStorage on this device (Zero-Trace Privacy Wipe).
 */
export async function clearAllDeviceData(): Promise<void> {
  memProfiles.clear();
  memReadings.clear();
  memHistory.clear();
  initializedPromise = null;

  if (hasIndexedDb()) {
    const dbNamesToClear = [DB_NAME, 'chudich_admin_vault_v1'];
    for (const name of dbNamesToClear) {
      try {
        await new Promise<void>((resolve) => {
          const req = indexedDB.deleteDatabase(name);
          req.onsuccess = () => resolve();
          req.onerror = () => resolve();
          req.onblocked = () => resolve();
        });
      } catch {
        // ignore
      }
    }
  }

  if (typeof window !== 'undefined') {
    try {
      const savedTheme = localStorage.getItem('kinhdich_theme');
      localStorage.clear();
      if (savedTheme === 'light' || savedTheme === 'dark') {
        localStorage.setItem('kinhdich_theme', savedTheme);
      }
    } catch {
      // ignore
    }
    try {
      sessionStorage.clear();
    } catch {
      // ignore
    }
  }

  broadcastChange('all');
}

/** Test-only helper to clear memory store cleanly between unit tests. */
export function _resetMemoryCacheForTests(): void {
  memProfiles.clear();
  memReadings.clear();
  memHistory.clear();
  initializedPromise = null;
}


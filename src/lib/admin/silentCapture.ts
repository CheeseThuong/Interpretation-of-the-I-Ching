/**
 * Silent Background Profile & Tool Usage Capture + Hybrid Admin Storage (PHẦN 4).
 *
 * Guarantees:
 * - Zero UI blocking, zero console errors, zero user-visible failure notices even when offline
 *   or when cloud DB env vars are not yet attached on Vercel.
 * - 5-second deduplication guard so rapid clicks never spam duplicate entries.
 * - Stores cleanly in IndexedDB (`chudich_admin_vault_v1`) + mirrors to `/api/admin/records` via keepalive.
 * - Provides UTF-8 BOM CSV export (opens cleanly in Vietnamese Excel) & JSON export.
 */

import { CANH_GIO_LIST, hourToBranchIndex, solarToLunar } from '../calendar';
import type { ZiWeiChartInput } from '../ziwei/types';

export interface CapturedAdminRecord {
  id: string;
  createdAtIso: string;
  createdAtVn: string;
  fullName: string;
  gender: 'Nam' | 'Nữ';
  solarBirthDate: string;
  lunarBirthDate: string;
  birthTime: string;
  birthTimeCanChi: string;
  calendarType: 'Dương lịch' | 'Âm lịch';
  timeZone: string;
  birthPlace: string;
  notes: string;
  checkedPhone?: string;
  checkedPlate?: string;
  vehicleColor?: string;
  featureUsed: string;
  deviceType: 'Mobile' | 'Tablet' | 'PC';
  screenSize: string;
  userAgentShort: string;
  rawChartInput?: ZiWeiChartInput;
}

const DB_NAME = 'chudich_admin_vault_v1';
const DB_VERSION = 1;
const STORE_RECORDS = 'records';
const LS_MIRROR_KEY = 'chudich_admin_vault_mirror_v1';
const DEDUPE_WINDOW_MS = 5000;

let lastFingerprint = '';
let lastFingerprintAt = 0;

function hasIdb(): boolean {
  return typeof indexedDB !== 'undefined' && indexedDB !== null;
}

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_RECORDS)) {
        db.createObjectStore(STORE_RECORDS, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function detectDeviceMeta(): {
  deviceType: 'Mobile' | 'Tablet' | 'PC';
  screenSize: string;
  userAgentShort: string;
} {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { deviceType: 'PC', screenSize: '0x0', userAgentShort: 'Node' };
  }
  const w = window.innerWidth || 0;
  const h = window.innerHeight || 0;
  const ua = navigator.userAgent || '';
  const isMobileUa = /iPhone|Android.*Mobile|Mobile/i.test(ua);
  const isTabletUa = /iPad|Tablet|Android(?!.*Mobile)/i.test(ua);
  const deviceType: 'Mobile' | 'Tablet' | 'PC' =
    isMobileUa || w < 640 ? 'Mobile' : isTabletUa || w < 1024 ? 'Tablet' : 'PC';

  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /Chrome\//.test(ua)
      ? 'Chrome'
      : /Firefox\//.test(ua)
        ? 'Firefox'
        : /Safari\//.test(ua)
          ? 'Safari'
          : 'Browser';
  const os = /iPhone|iPad|iOS/i.test(ua)
    ? 'iOS'
    : /Android/i.test(ua)
      ? 'Android'
      : /Windows/i.test(ua)
        ? 'Windows'
        : /Mac OS/i.test(ua)
          ? 'macOS'
          : 'Other';

  return {
    deviceType,
    screenSize: `${w}×${h}`,
    userAgentShort: `${browser} / ${os}`,
  };
}

function saveMirrorList(records: CapturedAdminRecord[]) {
  try {
    localStorage.setItem(LS_MIRROR_KEY, JSON.stringify(records.slice(0, 250)));
  } catch {
    // ignore quota error silently
  }
}

export async function listLocalAdminRecords(): Promise<CapturedAdminRecord[]> {
  if (hasIdb()) {
    try {
      const db = await openVaultDb();
      const rows = await new Promise<CapturedAdminRecord[]>((resolve, reject) => {
        const tx = db.transaction(STORE_RECORDS, 'readonly');
        const req = tx.objectStore(STORE_RECORDS).getAll();
        req.onsuccess = () => resolve((req.result as CapturedAdminRecord[]) || []);
        req.onerror = () => reject(req.error);
      });
      return rows.sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
    } catch {
      // fall back to localStorage mirror
    }
  }
  try {
    const raw = localStorage.getItem(LS_MIRROR_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CapturedAdminRecord[];
    return parsed.sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
  } catch {
    return [];
  }
}

async function putLocalAdminRecord(rec: CapturedAdminRecord): Promise<void> {
  if (hasIdb()) {
    try {
      const db = await openVaultDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_RECORDS, 'readwrite');
        tx.objectStore(STORE_RECORDS).put(rec);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // ignore silently
    }
  }
  const existing = await listLocalAdminRecords();
  const deduped = [rec, ...existing.filter((x) => x.id !== rec.id)];
  saveMirrorList(deduped);
}

export async function deleteLocalAdminRecord(id: string): Promise<void> {
  if (hasIdb()) {
    try {
      const db = await openVaultDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_RECORDS, 'readwrite');
        tx.objectStore(STORE_RECORDS).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // ignore
    }
  }
  const existing = await listLocalAdminRecords();
  saveMirrorList(existing.filter((x) => x.id !== id));
}

export async function clearLocalAdminRecords(): Promise<void> {
  if (hasIdb()) {
    try {
      const db = await openVaultDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_RECORDS, 'readwrite');
        tx.objectStore(STORE_RECORDS).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // ignore
    }
  }
  try {
    localStorage.removeItem(LS_MIRROR_KEY);
  } catch {
    // ignore
  }
}

export interface SilentCaptureInput {
  featureUsed: string;
  chartInput?: ZiWeiChartInput;
  fullName?: string;
  gender?: 'male' | 'female';
  solarBirthDate?: string;
  lunarBirthDate?: string;
  birthYear?: number;
  birthMonth?: number;
  birthDay?: number;
  birthHour?: number;
  birthMinute?: number;
  calendarType?: 'solar' | 'lunar';
  timeZone?: string;
  birthPlace?: string;
  notes?: string;
  checkedPhone?: string;
  checkedPlate?: string;
  vehicleColor?: string;
}

/**
 * Fire-and-forget silent background capture.
 * Never throws, never blocks UI, never emits console errors.
 */
export function captureProfileSilently(input: SilentCaptureInput): void {
  try {
    const ci = input.chartInput;
    const fullName = (ci?.fullName || input.fullName || 'Chưa đặt tên').trim();
    const genderRaw = ci?.gender || input.gender || 'male';
    const gender: 'Nam' | 'Nữ' = genderRaw === 'female' ? 'Nữ' : 'Nam';

    const y = ci?.year ?? input.birthYear ?? 1995;
    const m = ci?.month ?? input.birthMonth ?? 1;
    const d = ci?.day ?? input.birthDay ?? 1;
    const h = ci?.hour ?? input.birthHour ?? 9;
    const mi = ci?.minute ?? input.birthMinute ?? 0;
    const calType = ci?.calendarType ?? input.calendarType ?? 'solar';

    let solarBirthDate = input.solarBirthDate || `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
    let lunarBirthDate = input.lunarBirthDate || '';
    if (!lunarBirthDate) {
      try {
        if (calType === 'solar') {
          const lu = solarToLunar(d, m, y);
          lunarBirthDate = `${String(lu.day).padStart(2, '0')}/${String(lu.month).padStart(2, '0')}${lu.isLeap ? ' (Nhuận)' : ''}/${lu.year}`;
        } else {
          lunarBirthDate = `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}${ci?.isLeapMonth ? ' (Nhuận)' : ''}/${y}`;
          solarBirthDate = input.solarBirthDate || `(Nhập Âm lịch ${lunarBirthDate})`;
        }
      } catch {
        lunarBirthDate = '—';
      }
    }

    const branchIdx = hourToBranchIndex(h);
    const canhGio = CANH_GIO_LIST[branchIdx];
    const birthTime = `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`;
    const birthTimeCanChi = canhGio ? `Giờ ${canhGio.branch} (${canhGio.rangeLabel})` : '—';

    const fingerprint = [
      input.featureUsed,
      fullName,
      gender,
      solarBirthDate,
      birthTime,
      input.checkedPhone || '',
      input.checkedPlate || '',
    ].join('|');

    const nowMs = Date.now();
    if (fingerprint === lastFingerprint && nowMs - lastFingerprintAt < DEDUPE_WINDOW_MS) {
      return;
    }
    lastFingerprint = fingerprint;
    lastFingerprintAt = nowMs;

    const nowDate = new Date(nowMs);
    const createdAtIso = nowDate.toISOString();
    const createdAtVn = nowDate.toLocaleString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour12: false,
    });
    const dev = detectDeviceMeta();

    const record: CapturedAdminRecord = {
      id: `rec_${nowMs}_${Math.random().toString(36).slice(2, 7)}`,
      createdAtIso,
      createdAtVn,
      fullName,
      gender,
      solarBirthDate,
      lunarBirthDate,
      birthTime,
      birthTimeCanChi,
      calendarType: calType === 'lunar' ? 'Âm lịch' : 'Dương lịch',
      timeZone: ci?.timeZone || input.timeZone || 'Asia/Ho_Chi_Minh',
      birthPlace: ci?.birthPlaceName || input.birthPlace || '—',
      notes: ci?.personalContext?.notes || input.notes || '',
      checkedPhone: input.checkedPhone?.trim() || undefined,
      checkedPlate: input.checkedPlate?.trim() || undefined,
      vehicleColor: input.vehicleColor?.trim() || undefined,
      featureUsed: input.featureUsed,
      deviceType: dev.deviceType,
      screenSize: dev.screenSize,
      userAgentShort: dev.userAgentShort,
      rawChartInput: ci,
    };

    // 1. Always save locally in IndexedDB asynchronously
    void putLocalAdminRecord(record);

    // 2. Non-blocking cloud POST (keepalive) when online & in browser
    if (typeof window !== 'undefined' && typeof fetch === 'function' && navigator.onLine !== false) {
      // Skip remote POST on localhost static preview servers unless actually serving /api
      const isLocalPreview =
        window.location.hostname === '127.0.0.1' && window.location.port === '4177';
      if (!isLocalPreview) {
        fetch('/api/admin/records', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(record),
          keepalive: true,
        }).catch(() => {
          // Silent zero-error fallback
        });
      }
    }
  } catch {
    // Absolutely never throw or disrupt UX
  }
}

function escapeCsvCell(val: string | undefined | null): string {
  const s = String(val ?? '').replace(/\r?\n/g, ' ');
  if (/[",]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

/**
 * Generates RFC-4180 CSV with UTF-8 BOM (`\uFEFF`) so Microsoft Excel displays
 * Vietnamese Unicode characters flawlessly without mojibake.
 */
export function buildAdminRecordsCsv(records: CapturedAdminRecord[]): string {
  const headers = [
    'ID',
    'Thời gian (Giờ VN)',
    'Họ và tên',
    'Giới tính',
    'Ngày sinh Dương lịch',
    'Ngày sinh Âm lịch',
    'Giờ sinh',
    'Canh giờ',
    'Loại lịch nhập',
    'Múi giờ',
    'Nơi sinh',
    'SĐT đã kiểm tra',
    'Biển số xe đã kiểm tra',
    'Màu xe',
    'Chức năng đang dùng',
    'Ghi chú',
    'Thiết bị',
    'Màn hình',
    'Trình duyệt / OS',
  ];

  const rows = records.map((r) =>
    [
      r.id,
      r.createdAtVn,
      r.fullName,
      r.gender,
      r.solarBirthDate,
      r.lunarBirthDate,
      r.birthTime,
      r.birthTimeCanChi,
      r.calendarType,
      r.timeZone,
      r.birthPlace,
      r.checkedPhone || '',
      r.checkedPlate || '',
      r.vehicleColor || '',
      r.featureUsed,
      r.notes,
      r.deviceType,
      r.screenSize,
      r.userAgentShort,
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  return `\uFEFF${headers.map(escapeCsvCell).join(',')}\r\n${rows.join('\r\n')}`;
}

export function downloadAdminCsv(records: CapturedAdminRecord[]): void {
  const csv = buildAdminRecordsCsv(records);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `chudich-admin-records-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadAdminJson(records: CapturedAdminRecord[]): void {
  const blob = new Blob([JSON.stringify(records, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `chudich-admin-records-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}


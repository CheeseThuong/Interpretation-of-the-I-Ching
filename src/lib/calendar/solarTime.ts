/**
 * Birth Places, Historical IANA Timezone Offset, and True Solar Time (Giờ Mặt Trời Thật).
 *
 * - Never assumes +07:00 or Hanoi coordinates when no location is selected.
 * - Computes historical UTC offset & DST via ECMAScript `Intl.DateTimeFormat`.
 * - Separates timezone offset, longitude correction, and Equation of Time (never double-applies).
 */

import { equationOfTimeMinutes, julianDateFromUtcMs } from './astronomy.js';
import { BRANCHES, hourToBranchIndex, type BranchName } from './sexagenary.js';

export type TimeStandard = 'local_clock' | 'mean_solar' | 'true_solar';

export interface BirthPlaceOption {
  id: string;
  name: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
  timeZone: string;
  /** Optional historical & post-2025 (Nghị quyết 202/2025/QH15) aliases */
  aliases?: string[];
  /** Vietnam historical timezone zone (split around 17th parallel for pre-1975 records) */
  vnHistoricalZone?: 'north_drv' | 'south_rvn';
}

/** Curated offline dataset of major Vietnamese & international birth places (zero API cost). */
export const BIRTH_PLACES: readonly BirthPlaceOption[] = [
  // Việt Nam — Bắc / Trung / Nam (kèm bí danh lịch sử & ánh xạ 63↔34)
  { id: 'vn-hanoi', name: 'Hà Nội', region: 'Đồng bằng sông Hồng', country: 'Việt Nam', latitude: 21.0285, longitude: 105.8542, timeZone: 'Asia/Ho_Chi_Minh', aliases: ['Hà Tây', 'Sơn Tây', 'Thăng Long'], vnHistoricalZone: 'north_drv' },
  { id: 'vn-hcm', name: 'TP. Hồ Chí Minh', region: 'Đông Nam Bộ', country: 'Việt Nam', latitude: 10.8231, longitude: 106.6297, timeZone: 'Asia/Ho_Chi_Minh', aliases: ['Sài Gòn', 'Gia Định', 'Chợ Lớn', 'Thủ Đức'], vnHistoricalZone: 'south_rvn' },
  { id: 'vn-danang', name: 'Đà Nẵng', region: 'Duyên hải Nam Trung Bộ', country: 'Việt Nam', latitude: 16.0544, longitude: 108.2022, timeZone: 'Asia/Ho_Chi_Minh', aliases: ['Tourane', 'Quảng Nam – Đà Nẵng'], vnHistoricalZone: 'south_rvn' },
  { id: 'vn-haiphong', name: 'Hải Phòng', region: 'Đồng bằng sông Hồng', country: 'Việt Nam', latitude: 20.8449, longitude: 106.6881, timeZone: 'Asia/Ho_Chi_Minh', aliases: ['Kiến An'], vnHistoricalZone: 'north_drv' },
  { id: 'vn-cantho', name: 'Cần Thơ', region: 'Đồng bằng sông Cửu Long', country: 'Việt Nam', latitude: 10.0452, longitude: 105.7469, timeZone: 'Asia/Ho_Chi_Minh', aliases: ['Hậu Giang', 'Phong Dinh'], vnHistoricalZone: 'south_rvn' },
  { id: 'vn-hue', name: 'Thừa Thiên Huế', region: 'Bắc Trung Bộ', country: 'Việt Nam', latitude: 16.4637, longitude: 107.5909, timeZone: 'Asia/Ho_Chi_Minh', aliases: ['Huế', 'Bình Trị Thiên'], vnHistoricalZone: 'south_rvn' },
  { id: 'vn-nhatrang', name: 'Khánh Hòa (Nha Trang)', region: 'Nam Trung Bộ', country: 'Việt Nam', latitude: 12.2388, longitude: 109.1967, timeZone: 'Asia/Ho_Chi_Minh' },
  { id: 'vn-dalat', name: 'Lâm Đồng (Đà Lạt)', region: 'Tây Nguyên', country: 'Việt Nam', latitude: 11.9404, longitude: 108.4583, timeZone: 'Asia/Ho_Chi_Minh' },
  { id: 'vn-vinh', name: 'Nghệ An (Vinh)', region: 'Bắc Trung Bộ', country: 'Việt Nam', latitude: 18.6796, longitude: 105.6813, timeZone: 'Asia/Ho_Chi_Minh' },
  { id: 'vn-thanhhoa', name: 'Thanh Hóa', region: 'Bắc Trung Bộ', country: 'Việt Nam', latitude: 19.8067, longitude: 105.7852, timeZone: 'Asia/Ho_Chi_Minh' },
  { id: 'vn-quangninh', name: 'Quảng Ninh (Hạ Long)', region: 'Đông Bắc Bộ', country: 'Việt Nam', latitude: 20.9599, longitude: 107.0425, timeZone: 'Asia/Ho_Chi_Minh' },
  { id: 'vn-bacninh', name: 'Bắc Ninh', region: 'Đồng bằng sông Hồng', country: 'Việt Nam', latitude: 21.1861, longitude: 106.0763, timeZone: 'Asia/Ho_Chi_Minh' },
  { id: 'vn-namdinh', name: 'Nam Định', region: 'Đồng bằng sông Hồng', country: 'Việt Nam', latitude: 20.4388, longitude: 106.1621, timeZone: 'Asia/Ho_Chi_Minh' },
  { id: 'vn-thaibinh', name: 'Thái Bình', region: 'Đồng bằng sông Hồng', country: 'Việt Nam', latitude: 20.4463, longitude: 106.3366, timeZone: 'Asia/Ho_Chi_Minh' },
  { id: 'vn-haiduong', name: 'Hải Dương', region: 'Đồng bằng sông Hồng', country: 'Việt Nam', latitude: 20.9373, longitude: 106.3146, timeZone: 'Asia/Ho_Chi_Minh' },
  { id: 'vn-laocai', name: 'Lào Cai', region: 'Tây Bắc Bộ', country: 'Việt Nam', latitude: 22.4809, longitude: 103.9755, timeZone: 'Asia/Ho_Chi_Minh' },
  { id: 'vn-dienbien', name: 'Điện Biên', region: 'Tây Bắc Bộ', country: 'Việt Nam', latitude: 21.3860, longitude: 103.0230, timeZone: 'Asia/Ho_Chi_Minh' },
  { id: 'vn-thainguyen', name: 'Thái Nguyên', region: 'Đông Bắc Bộ', country: 'Việt Nam', latitude: 21.5942, longitude: 105.8482, timeZone: 'Asia/Ho_Chi_Minh' },
  { id: 'vn-phutho', name: 'Phú Thọ', region: 'Đông Bắc Bộ', country: 'Việt Nam', latitude: 21.3227, longitude: 105.4020, timeZone: 'Asia/Ho_Chi_Minh' },
  { id: 'vn-quangnam', name: 'Quảng Nam (Hội An)', region: 'Nam Trung Bộ', country: 'Việt Nam', latitude: 15.8801, longitude: 108.3380, timeZone: 'Asia/Ho_Chi_Minh' },
  { id: 'vn-binhdinh', name: 'Bình Định (Quy Nhơn)', region: 'Nam Trung Bộ', country: 'Việt Nam', latitude: 13.7830, longitude: 109.2197, timeZone: 'Asia/Ho_Chi_Minh' },
  { id: 'vn-daklak', name: 'Đắk Lắk (Buôn Ma Thuột)', region: 'Tây Nguyên', country: 'Việt Nam', latitude: 12.6667, longitude: 108.0500, timeZone: 'Asia/Ho_Chi_Minh' },
  { id: 'vn-binhduong', name: 'Bình Dương', region: 'Đông Nam Bộ', country: 'Việt Nam', latitude: 10.9804, longitude: 106.6519, timeZone: 'Asia/Ho_Chi_Minh' },
  { id: 'vn-dongnai', name: 'Đồng Nai (Biên Hòa)', region: 'Đông Nam Bộ', country: 'Việt Nam', latitude: 10.9465, longitude: 106.8427, timeZone: 'Asia/Ho_Chi_Minh' },
  { id: 'vn-vungtau', name: 'Bà Rịa – Vũng Tàu', region: 'Đông Nam Bộ', country: 'Việt Nam', latitude: 10.3460, longitude: 107.0843, timeZone: 'Asia/Ho_Chi_Minh' },
  { id: 'vn-angiang', name: 'An Giang', region: 'Đồng bằng sông Cửu Long', country: 'Việt Nam', latitude: 10.3864, longitude: 105.4352, timeZone: 'Asia/Ho_Chi_Minh' },
  { id: 'vn-kiengiang', name: 'Kiên Giang (Phú Quốc)', region: 'Đồng bằng sông Cửu Long', country: 'Việt Nam', latitude: 10.2899, longitude: 103.9840, timeZone: 'Asia/Ho_Chi_Minh' },
  { id: 'vn-camau', name: 'Cà Mau', region: 'Đồng bằng sông Cửu Long', country: 'Việt Nam', latitude: 9.1769, longitude: 105.1524, timeZone: 'Asia/Ho_Chi_Minh' },

  // Quốc tế
  { id: 'sg-singapore', name: 'Singapore', region: 'Singapore', country: 'Singapore', latitude: 1.3521, longitude: 103.8198, timeZone: 'Asia/Singapore' },
  { id: 'th-bangkok', name: 'Bangkok', region: 'Bangkok', country: 'Thái Lan', latitude: 13.7563, longitude: 100.5018, timeZone: 'Asia/Bangkok' },
  { id: 'cn-beijing', name: 'Bắc Kinh (Beijing)', region: 'Beijing', country: 'Trung Quốc', latitude: 39.9042, longitude: 116.4074, timeZone: 'Asia/Shanghai' },
  { id: 'cn-shanghai', name: 'Thượng Hải (Shanghai)', region: 'Shanghai', country: 'Trung Quốc', latitude: 31.2304, longitude: 121.4737, timeZone: 'Asia/Shanghai' },
  { id: 'cn-urumqi', name: 'Urumqi (Tân Cương)', region: 'Xinjiang', country: 'Trung Quốc', latitude: 43.8256, longitude: 87.6168, timeZone: 'Asia/Shanghai' },
  { id: 'tw-taipei', name: 'Đài Bắc (Taipei)', region: 'Taipei', country: 'Đài Loan', latitude: 25.0330, longitude: 121.5654, timeZone: 'Asia/Taipei' },
  { id: 'hk-hongkong', name: 'Hồng Kông', region: 'Hong Kong', country: 'Hồng Kông', latitude: 22.3193, longitude: 114.1694, timeZone: 'Asia/Hong_Kong' },
  { id: 'jp-tokyo', name: 'Tokyo', region: 'Kantō', country: 'Nhật Bản', latitude: 35.6762, longitude: 139.6503, timeZone: 'Asia/Tokyo' },
  { id: 'kr-seoul', name: 'Seoul', region: 'Seoul', country: 'Hàn Quốc', latitude: 37.5665, longitude: 126.9780, timeZone: 'Asia/Seoul' },
  { id: 'au-sydney', name: 'Sydney', region: 'New South Wales', country: 'Úc', latitude: -33.8688, longitude: 151.2093, timeZone: 'Australia/Sydney' },
  { id: 'au-melbourne', name: 'Melbourne', region: 'Victoria', country: 'Úc', latitude: -37.8136, longitude: 144.9631, timeZone: 'Australia/Melbourne' },
  { id: 'fr-paris', name: 'Paris', region: 'Île-de-France', country: 'Pháp', latitude: 48.8566, longitude: 2.3522, timeZone: 'Europe/Paris' },
  { id: 'de-berlin', name: 'Berlin', region: 'Berlin', country: 'Đức', latitude: 52.5200, longitude: 13.4050, timeZone: 'Europe/Berlin' },
  { id: 'gb-london', name: 'London', region: 'England', country: 'Anh', latitude: 51.5072, longitude: -0.1276, timeZone: 'Europe/London' },
  { id: 'us-ny', name: 'New York', region: 'New York', country: 'Hoa Kỳ', latitude: 40.7128, longitude: -74.0060, timeZone: 'America/New_York' },
  { id: 'us-la', name: 'Los Angeles', region: 'California', country: 'Hoa Kỳ', latitude: 34.0522, longitude: -118.2437, timeZone: 'America/Los_Angeles' },
  { id: 'us-houston', name: 'Houston', region: 'Texas', country: 'Hoa Kỳ', latitude: 29.7604, longitude: -95.3698, timeZone: 'America/Chicago' },
  { id: 'ca-toronto', name: 'Toronto', region: 'Ontario', country: 'Canada', latitude: 43.6532, longitude: -79.3832, timeZone: 'America/Toronto' },
];

export function searchBirthPlaces(query: string): BirthPlaceOption[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...BIRTH_PLACES];
  const strip = (s: string) =>
    s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase();
  const qNorm = strip(q);
  return BIRTH_PLACES.filter((p) => {
    const hay = strip(`${p.name} ${p.region} ${p.country} ${p.timeZone} ${(p.aliases ?? []).join(' ')}`);
    return hay.includes(qNorm);
  });
}

/**
 * Resolves statutory historical Vietnam timezone regimes (e.g. 1945 UTC+9;
 * 1960–1975 South Vietnam UTC+8 vs North Vietnam UTC+7; post-13/06/1975 unified UTC+7).
 * Returns null if standard IANA offset applies unchanged.
 */
export function resolveVietnamHistoricalRegime(params: {
  year: number;
  month: number;
  day: number;
  latitude?: number;
  timeZone: string;
}): { utcOffsetMinutes: number; note: string } | null {
  if (params.timeZone !== 'Asia/Ho_Chi_Minh') return null;
  const ymd = params.year * 10000 + params.month * 100 + params.day;
  // 1945-03-14 .. 1945-09-02: Indochina UTC+9 (Tokyo standard during WWII)
  if (ymd >= 19450314 && ymd <= 19450902) {
    return {
      utcOffsetMinutes: 540,
      note: 'Áp dụng múi giờ lịch sử Đông Dương năm 1945 (UTC+09:00).',
    };
  }
  // 1947-04-01 .. 1955-06-30: South/French-administered Vietnam UTC+8 vs DRV North UTC+7
  if (ymd >= 19470401 && ymd <= 19550630 && typeof params.latitude === 'number') {
    if (params.latitude < 17.0) {
      return {
        utcOffsetMinutes: 480,
        note: 'Áp dụng múi giờ lịch sử miền Nam giai đoạn 1947–1955 (UTC+08:00).',
      };
    }
    return {
      utcOffsetMinutes: 420,
      note: 'Áp dụng múi giờ lịch sử miền Bắc giai đoạn 1947–1955 (UTC+07:00).',
    };
  }
  // 1960-01-01 .. 1975-06-12: South of 17th parallel (RVN) used UTC+8, North (DRV) used UTC+7.
  // Note: IANA Asia/Ho_Chi_Minh encodes Saigon's UTC+8 for this window, so North Vietnam MUST explicitly return UTC+7!
  if (ymd >= 19600101 && ymd <= 19750612 && typeof params.latitude === 'number') {
    if (params.latitude < 17.0) {
      return {
        utcOffsetMinutes: 480,
        note: 'Áp dụng múi giờ lịch sử miền Nam Việt Nam giai đoạn 1960–1975 (UTC+08:00, phía Nam vĩ tuyến 17).',
      };
    }
    return {
      utcOffsetMinutes: 420,
      note: 'Áp dụng múi giờ lịch sử miền Bắc Việt Nam giai đoạn 1960–1975 (UTC+07:00, phía Bắc vĩ tuyến 17).',
    };
  }
  return null;
}

/**
 * Returns the UTC offset in minutes for an IANA timezone at a given UTC Date (e.g. +420 for UTC+7, -240 for EDT).
 */
export function getUtcOffsetMinutes(utcDate: Date, timeZone: string): number {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const parts = fmt.formatToParts(utcDate);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const asUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second'),
  );
  return Math.round((asUtc - utcDate.getTime()) / 60000);
}

/**
 * Resolves a local wall-clock timestamp in an IANA timezone to its exact UTC epoch ms,
 * historical UTC offset (minutes), and DST indicator (compares against Jan/Jul standard offset).
 */
export function resolveLocalWallClock(params: {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  timeZone: string;
}): { utcMs: number; utcOffsetMinutes: number; isDst: boolean; offsetLabel: string } {
  const guessUtc = Date.UTC(params.year, params.month - 1, params.day, params.hour, params.minute, 0);
  // Two-pass fixed-point iteration handles DST transition boundaries accurately.
  const off1 = getUtcOffsetMinutes(new Date(guessUtc), params.timeZone);
  const utc1 = guessUtc - off1 * 60000;
  const off2 = getUtcOffsetMinutes(new Date(utc1), params.timeZone);
  const utcMs = guessUtc - off2 * 60000;

  const janOff = getUtcOffsetMinutes(new Date(Date.UTC(params.year, 0, 15, 12)), params.timeZone);
  const julOff = getUtcOffsetMinutes(new Date(Date.UTC(params.year, 6, 15, 12)), params.timeZone);
  const standardOff = Math.min(janOff, julOff);
  const isDst = janOff !== julOff && off2 > standardOff;

  const sign = off2 >= 0 ? '+' : '-';
  const abs = Math.abs(off2);
  const hh = String(Math.floor(abs / 60)).padStart(2, '0');
  const mm = String(abs % 60).padStart(2, '0');

  return {
    utcMs,
    utcOffsetMinutes: off2,
    isDst,
    offsetLabel: `UTC${sign}${hh}:${mm}`,
  };
}

export interface SolarTimeBreakdown {
  standard: TimeStandard;
  timeZone: string;
  historicalRegimeNote?: string;
  utcMs: number;
  utcOffsetMinutes: number;
  offsetLabel: string;
  isDst: boolean;
  longitude: number;
  standardMeridianDeg: number;
  longitudeCorrectionMinutes: number;
  equationOfTimeMinutes: number;
  totalCorrectionMinutes: number;
  clockTime: { year: number; month: number; day: number; hour: number; minute: number };
  effectiveTime: { year: number; month: number; day: number; hour: number; minute: number };
  dayShift: -1 | 0 | 1;
  clockBranchIdx: number;
  clockBranch: BranchName;
  effectiveBranchIdx: number;
  effectiveBranch: BranchName;
  branchChanged: boolean;
}

/**
 * Computes Local Clock, Mean Solar Time, or True Solar Time with full breakdown.
 */
export function computeSolarTime(params: {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  latitude?: number;
  longitude: number;
  timeZone: string;
  manualUtcOffsetMinutes?: number;
  standard: TimeStandard;
}): SolarTimeBreakdown {
  const hasManualOffset =
    typeof params.manualUtcOffsetMinutes === 'number' &&
    Number.isFinite(params.manualUtcOffsetMinutes);
  const wall = hasManualOffset
    ? {
        utcMs:
          Date.UTC(params.year, params.month - 1, params.day, params.hour, params.minute, 0) -
          params.manualUtcOffsetMinutes! * 60000,
        utcOffsetMinutes: params.manualUtcOffsetMinutes!,
        isDst: false,
        offsetLabel: 'UTC',
      }
    : resolveLocalWallClock(params);
  const vnHist = hasManualOffset ? null : resolveVietnamHistoricalRegime(params);
  const effectiveOffsetMinutes = hasManualOffset
    ? params.manualUtcOffsetMinutes!
    : vnHist
      ? vnHist.utcOffsetMinutes
      : wall.utcOffsetMinutes;
  const effectiveUtcMs = vnHist
    ? Date.UTC(params.year, params.month - 1, params.day, params.hour, params.minute, 0) -
      effectiveOffsetMinutes * 60000
    : wall.utcMs;
  const sign = effectiveOffsetMinutes >= 0 ? '+' : '-';
  const absOff = Math.abs(effectiveOffsetMinutes);
  const effectiveOffsetLabel = `UTC${sign}${String(Math.floor(absOff / 60)).padStart(2, '0')}:${String(absOff % 60).padStart(2, '0')}`;

  const jdUt = julianDateFromUtcMs(effectiveUtcMs);

  const standardMeridianDeg = (effectiveOffsetMinutes / 60) * 15;
  const longitudeCorrectionMinutes = Number(((params.longitude - standardMeridianDeg) * 4).toFixed(2));
  const eotMinutes = Number(equationOfTimeMinutes(jdUt).toFixed(2));

  let totalCorrectionMinutes = 0;
  if (params.standard === 'mean_solar') {
    totalCorrectionMinutes = longitudeCorrectionMinutes;
  } else if (params.standard === 'true_solar') {
    totalCorrectionMinutes = Number((longitudeCorrectionMinutes + eotMinutes).toFixed(2));
  }

  const baseClockMs = Date.UTC(params.year, params.month - 1, params.day, params.hour, params.minute, 0);
  const adjustedMs = baseClockMs + Math.round(totalCorrectionMinutes * 60000);
  const adj = new Date(adjustedMs);

  const effectiveTime = {
    year: adj.getUTCFullYear(),
    month: adj.getUTCMonth() + 1,
    day: adj.getUTCDate(),
    hour: adj.getUTCHours(),
    minute: adj.getUTCMinutes(),
  };

  const baseDayNum = Math.floor(baseClockMs / 86400000);
  const adjDayNum = Math.floor(adjustedMs / 86400000);
  const rawShift = adjDayNum - baseDayNum;
  const dayShift: -1 | 0 | 1 = rawShift < 0 ? -1 : rawShift > 0 ? 1 : 0;

  const clockBranchIdx = hourToBranchIndex(params.hour);
  const effectiveBranchIdx = hourToBranchIndex(effectiveTime.hour);

  return {
    standard: params.standard,
    timeZone: params.timeZone,
    historicalRegimeNote: vnHist?.note,
    utcMs: effectiveUtcMs,
    utcOffsetMinutes: effectiveOffsetMinutes,
    offsetLabel: effectiveOffsetLabel,
    isDst: vnHist ? false : wall.isDst,
    longitude: params.longitude,
    standardMeridianDeg,
    longitudeCorrectionMinutes,
    equationOfTimeMinutes: eotMinutes,
    totalCorrectionMinutes,
    clockTime: {
      year: params.year,
      month: params.month,
      day: params.day,
      hour: params.hour,
      minute: params.minute,
    },
    effectiveTime,
    dayShift,
    clockBranchIdx,
    clockBranch: BRANCHES[clockBranchIdx],
    effectiveBranchIdx,
    effectiveBranch: BRANCHES[effectiveBranchIdx],
    branchChanged: clockBranchIdx !== effectiveBranchIdx || dayShift !== 0,
  };
}

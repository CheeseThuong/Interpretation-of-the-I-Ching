/**
 * Sexagenary Cycle (Can Chi), Nạp Âm 60 Hoa Giáp, and Discipline-Aware Pillars.
 *
 * Explicitly separates:
 * - Tử Vi convention: Year switches on Lunar New Year (Mùng 1 Tết); Month is Lunar Month.
 * - Bát Tự convention: Year switches on exact Lập Xuân (315° apparent solar longitude);
 *   Month switches on exact 12 Tiết Khí (315°, 345°, 15°, ..., 285°).
 */

import type { FiveElement } from '../../types/index.js';
import {
  apparentSunLongitudeDeg,
  findSolarLongitudeCrossing,
  jdFromDate,
  julianDateFromUtcMs,
  SOLAR_TERMS_BY_LONGITUDE,
} from './astronomy.js';

export const STEMS = [
  'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý',
] as const;
export type StemName = (typeof STEMS)[number];

export const STEMS_ZH = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;

export const BRANCHES = [
  'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi',
] as const;
export type BranchName = (typeof BRANCHES)[number];

export const BRANCHES_ZH = [
  '子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥',
] as const;

export const STEM_ELEMENTS: Record<StemName, FiveElement> = {
  Giáp: 'Mộc', Ất: 'Mộc',
  Bính: 'Hỏa', Đinh: 'Hỏa',
  Mậu: 'Thổ', Kỷ: 'Thổ',
  Canh: 'Kim', Tân: 'Kim',
  Nhâm: 'Thủy', Quý: 'Thủy',
};

export const BRANCH_ELEMENTS: Record<BranchName, FiveElement> = {
  Tý: 'Thủy', Sửu: 'Thổ', Dần: 'Mộc', Mão: 'Mộc',
  Thìn: 'Thổ', Tỵ: 'Hỏa', Ngọ: 'Hỏa', Mùi: 'Thổ',
  Thân: 'Kim', Dậu: 'Kim', Tuất: 'Thổ', Hợi: 'Thủy',
};

export interface NapAmInfo {
  name: string;
  element: FiveElement;
}

/** 30 canonical Nạp Âm pairs covering the 60 Sexagenary Cycle (index = Math.floor(cycle60 / 2)). */
export const NAP_AM_30: readonly NapAmInfo[] = [
  { name: 'Hải Trung Kim', element: 'Kim' },
  { name: 'Lư Trung Hỏa', element: 'Hỏa' },
  { name: 'Đại Lâm Mộc', element: 'Mộc' },
  { name: 'Lộ Bàng Thổ', element: 'Thổ' },
  { name: 'Kiếm Phong Kim', element: 'Kim' },
  { name: 'Sơn Đầu Hỏa', element: 'Hỏa' },
  { name: 'Giản Hạ Thủy', element: 'Thủy' },
  { name: 'Thành Đầu Thổ', element: 'Thổ' },
  { name: 'Bạch Lạp Kim', element: 'Kim' },
  { name: 'Dương Liễu Mộc', element: 'Mộc' },
  { name: 'Tuyền Trung Thủy', element: 'Thủy' },
  { name: 'Ốc Thượng Thổ', element: 'Thổ' },
  { name: 'Tích Lịch Hỏa', element: 'Hỏa' },
  { name: 'Tùng Bách Mộc', element: 'Mộc' },
  { name: 'Trường Lưu Thủy', element: 'Thủy' },
  { name: 'Sa Trung Kim', element: 'Kim' },
  { name: 'Sơn Hạ Hỏa', element: 'Hỏa' },
  { name: 'Bình Địa Mộc', element: 'Mộc' },
  { name: 'Bích Thượng Thổ', element: 'Thổ' },
  { name: 'Kim Bạch Kim', element: 'Kim' },
  { name: 'Phú Đăng Hỏa', element: 'Hỏa' },
  { name: 'Thiên Hà Thủy', element: 'Thủy' },
  { name: 'Đại Trạch Thổ', element: 'Thổ' },
  { name: 'Thoa Xuyến Kim', element: 'Kim' },
  { name: 'Tang Đố Mộc', element: 'Mộc' },
  { name: 'Đại Khê Thủy', element: 'Thủy' },
  { name: 'Sa Trung Thổ', element: 'Thổ' },
  { name: 'Thiên Thượng Hỏa', element: 'Hỏa' },
  { name: 'Thạch Lựu Mộc', element: 'Mộc' },
  { name: 'Đại Hải Thủy', element: 'Thủy' },
] as const;

export interface SexagenaryPillar {
  stemIdx: number;
  branchIdx: number;
  stem: StemName;
  branch: BranchName;
  label: string;
  labelZh: string;
  polarity: 'Dương' | 'Âm';
  stemElement: FiveElement;
  branchElement: FiveElement;
  napAm: NapAmInfo;
}

export function getCycle60Index(stemIdx: number, branchIdx: number): number {
  // Solve x ≡ stemIdx (mod 10) and x ≡ branchIdx (mod 12)
  for (let x = 0; x < 60; x++) {
    if (x % 10 === ((stemIdx % 10) + 10) % 10 && x % 12 === ((branchIdx % 12) + 12) % 12) {
      return x;
    }
  }
  return 0;
}

export function buildPillar(stemIdxRaw: number, branchIdxRaw: number): SexagenaryPillar {
  const stemIdx = ((stemIdxRaw % 10) + 10) % 10;
  const branchIdx = ((branchIdxRaw % 12) + 12) % 12;
  const stem = STEMS[stemIdx];
  const branch = BRANCHES[branchIdx];
  const cycle60 = getCycle60Index(stemIdx, branchIdx);
  return {
    stemIdx,
    branchIdx,
    stem,
    branch,
    label: `${stem} ${branch}`,
    labelZh: `${STEMS_ZH[stemIdx]}${BRANCHES_ZH[branchIdx]}`,
    polarity: stemIdx % 2 === 0 ? 'Dương' : 'Âm',
    stemElement: STEM_ELEMENTS[stem],
    branchElement: BRANCH_ELEMENTS[branch],
    napAm: NAP_AM_30[Math.floor(cycle60 / 2)],
  };
}

/** Year Can Chi from an integer year (e.g. 1984 = Giáp Tý). */
export function getYearPillar(year: number): SexagenaryPillar {
  return buildPillar(year - 4, year - 4);
}

/** Ngũ Hổ Độn: Month pillar given year stem index and month branch index (2 = Dần = tháng 1). */
export function getMonthPillarFromBranch(yearStemIdx: number, monthBranchIdx: number): SexagenaryPillar {
  const firstMonthStemIdx = ((yearStemIdx % 5) * 2 + 2) % 10; // Giáp/Kỷ -> Bính Dần
  const offsetFromDan = ((monthBranchIdx - 2) % 12 + 12) % 12;
  return buildPillar(firstMonthStemIdx + offsetFromDan, monthBranchIdx);
}

/** Day Can Chi from Julian Day Number. */
export function getDayPillarFromJdn(jdn: number): SexagenaryPillar {
  const cycle = ((jdn + 49) % 60 + 60) % 60;
  return buildPillar(cycle % 10, cycle % 12);
}

/** Converts 24-hour clock hour (0..23) to Earthly Branch index (0 = Tý [23:00–00:59], ..., 11 = Hợi). */
export function hourToBranchIndex(hour: number): number {
  const normalized = ((Math.floor(hour) % 24) + 24) % 24;
  return Math.floor(((normalized + 1) % 24) / 2);
}

/** Ngũ Thử Độn: Hour pillar given day stem index and hour branch index (0 = Tý .. 11 = Hợi). */
export function getHourPillar(dayStemIdx: number, hourBranchIdx: number): SexagenaryPillar {
  const firstHourStemIdx = (dayStemIdx % 5) * 2; // Giáp/Kỷ -> Giáp Tý
  return buildPillar(firstHourStemIdx + hourBranchIdx, hourBranchIdx);
}

export type ZiHourRule = 'early_zi_next_day' | 'midnight_split';

/**
 * Computes ZiWei (Lunar-year based) Sexagenary Pillars.
 * Note: For Tử Vi, year pillar uses `lunarYear`, month pillar uses `lunarMonth` (1 -> Dần).
 */
export function computeZiWeiPillars(params: {
  lunarYear: number;
  lunarMonth: number;
  solarJdn: number;
  hour: number;
  ziHourRule?: ZiHourRule;
}) {
  const rule = params.ziHourRule ?? 'early_zi_next_day';
  const effectiveJdn =
    rule === 'early_zi_next_day' && params.hour === 23 ? params.solarJdn + 1 : params.solarJdn;
  const yearPillar = getYearPillar(params.lunarYear);
  const monthBranchIdx = (params.lunarMonth + 1) % 12; // tháng 1 = Dần (2)
  const monthPillar = getMonthPillarFromBranch(yearPillar.stemIdx, monthBranchIdx);
  const dayPillar = getDayPillarFromJdn(effectiveJdn);
  const hourBranchIdx = hourToBranchIndex(params.hour);
  const hourPillar = getHourPillar(dayPillar.stemIdx, hourBranchIdx);

  return {
    year: yearPillar,
    month: monthPillar,
    day: dayPillar,
    hour: hourPillar,
    ziHourRule: rule,
    dayAdvancedByEarlyZi: rule === 'early_zi_next_day' && params.hour === 23,
  };
}

/**
 * Computes Bát Tự (Astronomical Solar-Term based) Four Pillars using exact apparent solar longitude.
 * Year switches at exact Lập Xuân (315°). Month switches at exact 12 Tiết Khí (315°, 345°, 15°, ...).
 */
export function computeBaZiPillarsFromUtc(params: {
  utcMs: number;
  localSolarYear: number;
  localSolarMonth: number;
  localSolarDay: number;
  localHour: number;
  ziHourRule?: ZiHourRule;
}) {
  const jdUt = julianDateFromUtcMs(params.utcMs);
  const sunLon = apparentSunLongitudeDeg(jdUt);
  const termIndex = Math.floor(sunLon / 15) % 24;
  const currentSolarTerm = SOLAR_TERMS_BY_LONGITUDE[termIndex];

  // Exact Lập Xuân (315°) crossing for localSolarYear
  const searchStartJd = jdFromDate(1, 2, params.localSolarYear) - 1;
  const lapXuanJd = findSolarLongitudeCrossing(315, searchStartJd);
  const baziYear = jdUt < lapXuanJd ? params.localSolarYear - 1 : params.localSolarYear;
  const yearPillar = getYearPillar(baziYear);

  // Month branch from solar longitude: 315°..345° -> Dần (2), 345°..15° -> Mão (3), ...
  const shiftedDeg = (sunLon - 315 + 360) % 360;
  const monthOffsetFromDan = Math.floor(shiftedDeg / 30); // 0..11
  const monthBranchIdx = (2 + monthOffsetFromDan) % 12;
  const monthPillar = getMonthPillarFromBranch(yearPillar.stemIdx, monthBranchIdx);

  const rule = params.ziHourRule ?? 'early_zi_next_day';
  const baseJdn = jdFromDate(params.localSolarDay, params.localSolarMonth, params.localSolarYear);
  const effectiveJdn = rule === 'early_zi_next_day' && params.localHour === 23 ? baseJdn + 1 : baseJdn;
  const dayPillar = getDayPillarFromJdn(effectiveJdn);
  const hourBranchIdx = hourToBranchIndex(params.localHour);
  const hourPillar = getHourPillar(dayPillar.stemIdx, hourBranchIdx);

  return {
    baziYear,
    year: yearPillar,
    month: monthPillar,
    day: dayPillar,
    hour: hourPillar,
    solarLongitudeDeg: Number(sunLon.toFixed(4)),
    currentSolarTerm,
    lapXuanJd,
    ziHourRule: rule,
  };
}

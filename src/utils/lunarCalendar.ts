/**
 * Astronomical Sexagenary Calendar (Can Chi Tứ Trụ · Nguyệt Kiến · Tuần Không)
 * Exact Julian Day Number (JDN) calculation + Ngũ Hổ Độn / Ngũ Thử Độn + Không Vong.
 */

import type { FiveElement } from '../types/index.js';

export const STEMS = [
  'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý',
] as const;

export const STEMS_ZH = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;

export const BRANCHES = [
  'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi',
] as const;

export const BRANCHES_ZH = [
  '子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥',
] as const;

export const BRANCH_ELEMENTS: Record<string, FiveElement> = {
  Tý: 'Thủy',
  Sửu: 'Thổ',
  Dần: 'Mộc',
  Mão: 'Mộc',
  Thìn: 'Thổ',
  Tỵ: 'Hỏa',
  Ngọ: 'Hỏa',
  Mùi: 'Thổ',
  Thân: 'Kim',
  Dậu: 'Kim',
  Tuất: 'Thổ',
  Hợi: 'Thủy',
};

export const STEM_ELEMENTS: Record<string, FiveElement> = {
  Giáp: 'Mộc',
  Ất: 'Mộc',
  Bính: 'Hỏa',
  Đinh: 'Hỏa',
  Mậu: 'Thổ',
  Kỷ: 'Thổ',
  Canh: 'Kim',
  Tân: 'Kim',
  Nhâm: 'Thủy',
  Quý: 'Thủy',
};

export interface DivinationCalendarInfo {
  yearCanChi: string;
  monthCanChi: string;
  monthBranch: string;
  monthElement: FiveElement;
  dayStem: string;
  dayBranch: string;
  dayCanChi: string;
  dayCanChiZh: string;
  hourCanChi: string;
  hourBranch: string;
  /** Hai Địa Chi rơi vào Tuần Không (Không Vong) của ngày gieo quẻ */
  voidBranches: [string, string];
  voidBranchesZh: string;
  tuanName: string;
  solarTermHint: string;
}

/**
 * Computes astronomical Julian Day Number for a Gregorian date (Y, M 1..12, D 1..31).
 */
export function gregorianToJdn(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

/**
 * Approximate solar-term (Tiết Khí) month branch index (0=Tý .. 11=Hợi) & label.
 * Each solar month begins around the 4th–8th of each Gregorian month (Lập Xuân ~ Feb 4 -> Dần).
 */
function getSolarMonthBranchAndTerm(month: number, day: number): {
  branchIdx: number;
  termName: string;
} {
  // [Gregorian month 1..12]: [boundaryDay, beforeBranchIdx, beforeTerm, afterBranchIdx, afterTerm]
  const table: Record<number, [number, number, string, number, string]> = {
    1:  [6,  0, 'Đông Chí · Tháng Tý',    1, 'Tiểu Hàn · Tháng Sửu'],
    2:  [4,  1, 'Đại Hàn · Tháng Sửu',    2, 'Lập Xuân · Tháng Dần'],
    3:  [6,  2, 'Vũ Thủy · Tháng Dần',    3, 'Kinh Trập · Tháng Mão'],
    4:  [5,  3, 'Xuân Phân · Tháng Mão',  4, 'Thanh Minh · Tháng Thìn'],
    5:  [6,  4, 'Cốc Vũ · Tháng Thìn',    5, 'Lập Hạ · Tháng Tỵ'],
    6:  [6,  5, 'Tiểu Mãn · Tháng Tỵ',    6, 'Mang Chủng · Tháng Ngọ'],
    7:  [7,  6, 'Hạ Chí · Tháng Ngọ',     7, 'Tiểu Thử · Tháng Mùi'],
    8:  [8,  7, 'Đại Thử · Tháng Mùi',    8, 'Lập Thu · Tháng Thân'],
    9:  [8,  8, 'Xử Thử · Tháng Thân',    9, 'Bạch Lộ · Tháng Dậu'],
    10: [8,  9, 'Thu Phân · Tháng Dậu',  10, 'Hàn Lộ · Tháng Tuất'],
    11: [7, 10, 'Sương Giáng · Tháng Tuất', 11, 'Lập Đông · Tháng Hợi'],
    12: [7, 11, 'Tiểu Tuyết · Tháng Hợi', 0, 'Đại Tuyết · Tháng Tý'],
  };
  const entry = table[month] ?? table[1];
  if (day < entry[0]) {
    return { branchIdx: entry[1], termName: entry[2] };
  }
  return { branchIdx: entry[3], termName: entry[4] };
}

/**
 * Full Can Chi Tứ Trụ + Nguyệt Kiến + Tuần Không (Không Vong) for a given Date.
 */
export function computeDivinationCalendar(date: Date = new Date()): DivinationCalendarInfo {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hour = date.getHours();

  // In traditional Bát Tự / Lục Hào, Giờ Tý sớm (23:00–23:59) advances the day pillar
  const effectiveDate =
    hour === 23 ? new Date(year, month - 1, day + 1) : new Date(year, month - 1, day);

  const jdn = gregorianToJdn(
    effectiveDate.getFullYear(),
    effectiveDate.getMonth() + 1,
    effectiveDate.getDate(),
  );

  // Day Sexagenary Cycle (0 = Giáp Tý .. 59 = Quý Hợi)
  const dayCycle = ((jdn + 49) % 60 + 60) % 60;
  const dayStemIdx = dayCycle % 10;
  const dayBranchIdx = dayCycle % 12;

  const dayStem = STEMS[dayStemIdx];
  const dayBranch = BRANCHES[dayBranchIdx];

  // Tuần Không (Không Vong)
  const tuanStartCycle = dayCycle - dayStemIdx;
  const tuanStartBranchIdx = ((tuanStartCycle % 12) + 12) % 12;
  const voidIdx1 = (tuanStartBranchIdx + 10) % 12;
  const voidIdx2 = (tuanStartBranchIdx + 11) % 12;
  const voidBranches: [string, string] = [BRANCHES[voidIdx1], BRANCHES[voidIdx2]];
  const tuanName = `Giáp ${BRANCHES[tuanStartBranchIdx]}`;

  // Solar Year (switches at Lập Xuân ~ Feb 4)
  const effectiveSolarYear = month < 2 || (month === 2 && day < 4) ? year - 1 : year;
  const yearStemIdx = (((effectiveSolarYear - 4) % 10) + 10) % 10;
  const yearBranchIdx = (((effectiveSolarYear - 4) % 12) + 12) % 12;
  const yearCanChi = `${STEMS[yearStemIdx]} ${BRANCHES[yearBranchIdx]}`;

  // Solar Month (Ngũ Hổ Độn: Giáp/Kỷ -> Bính Dần [stemIdx=2])
  const { branchIdx: monthBranchIdx, termName: solarTermHint } = getSolarMonthBranchAndTerm(
    month,
    day,
  );
  const firstMonthStemIdx = ((yearStemIdx % 5) * 2 + 2) % 10; // Dần = month offset 0
  const monthOffsetFromDan = (monthBranchIdx - 2 + 12) % 12;
  const monthStemIdx = (firstMonthStemIdx + monthOffsetFromDan) % 10;
  const monthBranch = BRANCHES[monthBranchIdx];
  const monthCanChi = `${STEMS[monthStemIdx]} ${monthBranch}`;

  // Hour Can Chi (Ngũ Thử Độn: Giáp/Kỷ -> Giáp Tý [stemIdx=0])
  const hourBranchIdx = Math.floor(((hour + 1) % 24) / 2);
  const firstHourStemIdx = (dayStemIdx % 5) * 2;
  const hourStemIdx = (firstHourStemIdx + hourBranchIdx) % 10;
  const hourBranch = BRANCHES[hourBranchIdx];
  const hourCanChi = `${STEMS[hourStemIdx]} ${hourBranch}`;

  return {
    yearCanChi,
    monthCanChi,
    monthBranch,
    monthElement: BRANCH_ELEMENTS[monthBranch] ?? 'Thổ',
    dayStem,
    dayBranch,
    dayCanChi: `${dayStem} ${dayBranch}`,
    dayCanChiZh: `${STEMS_ZH[dayStemIdx]}${BRANCHES_ZH[dayBranchIdx]}`,
    hourCanChi,
    hourBranch,
    voidBranches,
    voidBranchesZh: `${BRANCHES_ZH[voidIdx1]}${BRANCHES_ZH[voidIdx2]}`,
    tuanName,
    solarTermHint,
  };
}


/**
 * Bidirectional Gregorian <-> Vietnamese Lunar Calendar Converter (1900–2100).
 *
 * Algorithm reference: Hồ Ngọc Đức, "Thuật toán tính âm lịch" (public astronomical algorithm
 * based on Jean Meeus, Astronomical Algorithms). Supports leap lunar months, day validation,
 * Sóc (day 1) / Vọng (day 15) detection, and configurable calendar timezone (default UTC+7 for VN).
 */

import { jdFromDate, jdToDate, newMoonJd, sunLongitudeHnd } from './astronomy.js';

const PI = Math.PI;
const INT = Math.floor;

export const SUPPORTED_YEAR_MIN = 1900;
export const SUPPORTED_YEAR_MAX = 2100;

export interface SolarDate {
  day: number;
  month: number;
  year: number;
  jdn: number;
}

export interface LunarDate {
  day: number;
  month: number;
  year: number;
  isLeap: boolean;
  jdn: number;
  /** Length of this lunar month (29 or 30 days) */
  monthDays: number;
  /** Ngày Sóc (Mùng 1 âm lịch) */
  isSoc: boolean;
  /** Ngày Vọng (Rằm 15 âm lịch) */
  isVong: boolean;
  /** Timezone offset in hours used for lunar conversion (default +7 for Vietnam) */
  timeZoneHours: number;
}

/** Validates a Gregorian calendar date (including leap years like 2000, 2024 vs 1900, 2100). */
export function isValidSolarDate(day: number, month: number, year: number): boolean {
  if (!Number.isInteger(day) || !Number.isInteger(month) || !Number.isInteger(year)) return false;
  if (year < SUPPORTED_YEAR_MIN || year > SUPPORTED_YEAR_MAX) return false;
  if (month < 1 || month > 12) return false;
  const maxDays = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return day >= 1 && day <= maxDays;
}

function getNewMoonDay(k: number, timeZoneHours: number): number {
  return INT(newMoonJd(k) + 0.5 + timeZoneHours / 24);
}

/** Major solar longitude sector [0..11] at midnight of local JDN. Sector 9 = Đông Chí (270°). */
function getSunLongitudeSector(jdn: number, timeZoneHours: number): number {
  return INT((sunLongitudeHnd(jdn - 0.5 - timeZoneHours / 24) / PI) * 6);
}

/** Finds the JDN of the 1st day of Lunar Month 11 (contains Đông Chí) for solar year `yy`. */
function getLunarMonth11(yy: number, timeZoneHours: number): number {
  const off = jdFromDate(31, 12, yy) - 2415021;
  const k = INT(off / 29.530588853);
  let nm = getNewMoonDay(k, timeZoneHours);
  const sunLong = getSunLongitudeSector(nm, timeZoneHours);
  if (sunLong >= 9) {
    nm = getNewMoonDay(k - 1, timeZoneHours);
  }
  return nm;
}

/** Finds offset (1..13) of the leap month starting from lunar month 11 (`a11`). */
function getLeapMonthOffset(a11: number, timeZoneHours: number): number {
  const k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let last: number;
  let i = 1;
  let arc = getSunLongitudeSector(getNewMoonDay(k + i, timeZoneHours), timeZoneHours);
  do {
    last = arc;
    i++;
    arc = getSunLongitudeSector(getNewMoonDay(k + i, timeZoneHours), timeZoneHours);
  } while (arc !== last && i < 14);
  return i - 1;
}

/**
 * Converts a Gregorian solar date to Vietnamese Lunar date.
 * Throws RangeError if date is invalid or outside [1900, 2100].
 */
export function solarToLunar(
  day: number,
  month: number,
  year: number,
  timeZoneHours: number = 7,
): LunarDate {
  if (!isValidSolarDate(day, month, year)) {
    throw new RangeError(`Ngày dương lịch không hợp lệ: ${day}/${month}/${year}`);
  }

  const dayNumber = jdFromDate(day, month, year);
  const k = INT((dayNumber - 2415021.076998695) / 29.530588853);
  let monthStart = getNewMoonDay(k + 1, timeZoneHours);
  let nextMonthStart: number;
  if (monthStart > dayNumber) {
    nextMonthStart = monthStart;
    monthStart = getNewMoonDay(k, timeZoneHours);
  } else {
    nextMonthStart = getNewMoonDay(k + 2, timeZoneHours);
  }

  let a11 = getLunarMonth11(year, timeZoneHours);
  let b11 = a11;
  let lunarYear: number;
  if (a11 >= monthStart) {
    lunarYear = year;
    a11 = getLunarMonth11(year - 1, timeZoneHours);
  } else {
    lunarYear = year + 1;
    b11 = getLunarMonth11(year + 1, timeZoneHours);
  }

  const lunarDay = dayNumber - monthStart + 1;
  const diff = INT((monthStart - a11) / 29);
  let lunarLeap = false;
  let lunarMonth = diff + 11;

  if (b11 - a11 > 365) {
    const leapMonthDiff = getLeapMonthOffset(a11, timeZoneHours);
    if (diff >= leapMonthDiff) {
      lunarMonth = diff + 10;
      if (diff === leapMonthDiff) {
        lunarLeap = true;
      }
    }
  }

  if (lunarMonth > 12) lunarMonth -= 12;
  if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;

  const monthDays = nextMonthStart - monthStart;

  return {
    day: lunarDay,
    month: lunarMonth,
    year: lunarYear,
    isLeap: lunarLeap,
    jdn: dayNumber,
    monthDays,
    isSoc: lunarDay === 1,
    isVong: lunarDay === 15,
    timeZoneHours,
  };
}

/**
 * Returns the leap month number (1..12) of a given lunar year, or `null` if none.
 */
export function getLeapMonthOfLunarYear(
  lunarYear: number,
  timeZoneHours: number = 7,
): number | null {
  if (lunarYear < SUPPORTED_YEAR_MIN || lunarYear > SUPPORTED_YEAR_MAX) return null;
  // Check lunar months around the year: a11 is month 11 of lunarYear - 1, b11 is month 11 of lunarYear
  const a11 = getLunarMonth11(lunarYear - 1, timeZoneHours);
  const b11 = getLunarMonth11(lunarYear, timeZoneHours);
  if (b11 - a11 > 365) {
    const leapDiff = getLeapMonthOffset(a11, timeZoneHours);
    let m = leapDiff + 10;
    if (m > 12) m -= 12;
    if (m >= 1 && m <= 10) return m;
  }
  const c11 = getLunarMonth11(lunarYear + 1, timeZoneHours);
  if (c11 - b11 > 365) {
    const leapDiff = getLeapMonthOffset(b11, timeZoneHours);
    let m = leapDiff + 10;
    if (m > 12) m -= 12;
    if (m >= 11) return m;
  }
  return null;
}

/**
 * Converts a Vietnamese Lunar date to Gregorian Solar date.
 * Validates leap-month existence and day bounds (29 vs 30 days) by round-trip verification.
 */
export function lunarToSolar(
  lunarDay: number,
  lunarMonth: number,
  lunarYear: number,
  isLeap: boolean = false,
  timeZoneHours: number = 7,
): SolarDate | null {
  if (
    !Number.isInteger(lunarDay) ||
    !Number.isInteger(lunarMonth) ||
    !Number.isInteger(lunarYear)
  ) {
    return null;
  }
  if (lunarYear < SUPPORTED_YEAR_MIN || lunarYear > SUPPORTED_YEAR_MAX) return null;
  if (lunarMonth < 1 || lunarMonth > 12 || lunarDay < 1 || lunarDay > 30) return null;

  let a11: number;
  let b11: number;
  if (lunarMonth < 11) {
    a11 = getLunarMonth11(lunarYear - 1, timeZoneHours);
    b11 = getLunarMonth11(lunarYear, timeZoneHours);
  } else {
    a11 = getLunarMonth11(lunarYear, timeZoneHours);
    b11 = getLunarMonth11(lunarYear + 1, timeZoneHours);
  }

  let off = lunarMonth - 11;
  if (off < 0) off += 12;

  if (b11 - a11 > 365) {
    const leapOff = getLeapMonthOffset(a11, timeZoneHours);
    let leapMonth = leapOff - 2;
    if (leapMonth < 0) leapMonth += 12;
    if (isLeap && lunarMonth !== leapMonth) {
      return null;
    }
    if (isLeap || off >= leapOff) {
      off += 1;
    }
  } else if (isLeap) {
    return null;
  }

  const k = INT(0.5 + (a11 - 2415021.076998695) / 29.530588853);
  const monthStart = getNewMoonDay(k + off, timeZoneHours);
  const nextMonthStart = getNewMoonDay(k + off + 1, timeZoneHours);
  const monthDays = nextMonthStart - monthStart;
  if (lunarDay > monthDays) {
    return null;
  }

  const jdn = monthStart + lunarDay - 1;
  const [day, month, year] = jdToDate(jdn);
  return { day, month, year, jdn };
}

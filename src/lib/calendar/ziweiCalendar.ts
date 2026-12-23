/**
 * Pure Calendar Resolution Pipeline for Tử Vi Đẩu Số (`resolveZiWeiCalendar`).
 *
 * Unifies:
 * - Solar <-> Vietnamese Lunar conversion (UTC+7 default, historical Vietnam TZ notes)
 * - Optional Mean / True Solar Time correction (works for BOTH Solar and Lunar input)
 * - Configurable `tyHourMode` (`early_zi_next_day` | `midnight_split`)
 * - Configurable `leapMonthRule` (`split_15th` | `keep_current` | `next_month`)
 * - Configurable `yearBoundary` (`lunar_new_year` | `lichun`)
 * - Synchronized Four Sexagenary Pillars (never double-increments Day JDN on Early Zi)
 */

import {
  findSolarLongitudeCrossing,
  jdFromDate,
  jdToDate,
  julianDateFromUtcMs,
} from './astronomy.js';
import { lunarToSolar, solarToLunar, type LunarDate, type SolarDate } from './lunar.js';
import {
  getDayPillarFromJdn,
  getHourPillar,
  getMonthPillarFromBranch,
  getYearPillar,
  hourToBranchIndex,
  type SexagenaryPillar,
} from './sexagenary.js';
import { computeSolarTime, type SolarTimeBreakdown, type TimeStandard } from './solarTime.js';
import type { LeapMonthRule, TyHourMode, YearBoundaryRule } from '../ziwei/config.js';

export interface ZiWeiCalendarRequest {
  calendarType: 'solar' | 'lunar';
  year: number;
  month: number;
  day: number;
  isLeapMonth?: boolean;
  hour: number;
  minute: number;
  latitude?: number;
  longitude?: number;
  timeZone?: string;
  manualUtcOffsetMinutes?: number;
  timeStandard: TimeStandard;
  tyHourMode: TyHourMode;
  leapMonthRule: LeapMonthRule;
  yearBoundary: YearBoundaryRule;
}

export interface ZiWeiCalendarResolution {
  /** Original Gregorian solar date corresponding to the input wall-clock date */
  inputSolarDate: SolarDate;
  /** Effective Gregorian solar date after Solar Time + Early Zi (`23:00–23:59`) advancement */
  effectiveSolarDate: SolarDate;
  /** Vietnamese Lunar date of `effectiveSolarDate` (`isLeap` preserved accurately) */
  lunarDate: LunarDate;
  /** Lunar month (`1..12`) actually used for Mệnh/Thân/Month Pillar/Monthly Stars after `leapMonthRule` */
  effectiveLunarMonth: number;
  /** Effective clock hour (`0..23`) and minute (`0..59`) after optional Solar Time correction */
  effectiveHour: number;
  effectiveMinute: number;
  /** Whether Early Zi (`23:00–23:59`) advanced the effective calendar day by +1 */
  dayAdvancedByEarlyZi: boolean;
  /** Optional True/Mean Solar Time breakdown */
  solarTime: SolarTimeBreakdown | null;
  /** Synchronized Sexagenary Pillars */
  pillars: {
    year: SexagenaryPillar;
    month: SexagenaryPillar;
    day: SexagenaryPillar;
    hour: SexagenaryPillar;
  };
}

export function computeEffectiveLunarMonth(lunar: LunarDate, rule: LeapMonthRule): number {
  if (!lunar.isLeap) return lunar.month;
  if (rule === 'keep_current') return lunar.month;
  if (rule === 'next_month') return (lunar.month % 12) + 1;
  // Default 'split_15th': days 1..15 stay in month M, days 16..30 advance to (M % 12) + 1
  return lunar.day > 15 ? (lunar.month % 12) + 1 : lunar.month;
}

export function resolveZiWeiCalendar(req: ZiWeiCalendarRequest): ZiWeiCalendarResolution {
  // 1. Normalize input to a Gregorian solar date
  let inputSolarDate: SolarDate;
  if (req.calendarType === 'solar') {
    const checkLunar = solarToLunar(req.day, req.month, req.year);
    inputSolarDate = { day: req.day, month: req.month, year: req.year, jdn: checkLunar.jdn };
  } else {
    const converted = lunarToSolar(req.day, req.month, req.year, Boolean(req.isLeapMonth));
    if (!converted) {
      throw new RangeError(
        `Ngày âm lịch không hợp lệ: ${req.day}/${req.month}${req.isLeapMonth ? ' (nhuận)' : ''}/${req.year}`,
      );
    }
    inputSolarDate = converted;
  }

  // 2. Apply Mean / True Solar Time if requested and coordinates are present (works for both Solar & Lunar input)
  let solarTime: SolarTimeBreakdown | null = null;
  let baseSolarYear = inputSolarDate.year;
  let baseSolarMonth = inputSolarDate.month;
  let baseSolarDay = inputSolarDate.day;
  let effectiveHour = req.hour;
  let effectiveMinute = req.minute;

  if (
    req.timeStandard !== 'local_clock' &&
    typeof req.longitude === 'number' &&
    (Boolean(req.timeZone) || typeof req.manualUtcOffsetMinutes === 'number')
  ) {
    solarTime = computeSolarTime({
      year: inputSolarDate.year,
      month: inputSolarDate.month,
      day: inputSolarDate.day,
      hour: req.hour,
      minute: req.minute,
      latitude: req.latitude,
      longitude: req.longitude,
      timeZone: req.timeZone || 'Manual/UTC-Offset',
      manualUtcOffsetMinutes: req.manualUtcOffsetMinutes,
      standard: req.timeStandard,
    });
    baseSolarYear = solarTime.effectiveTime.year;
    baseSolarMonth = solarTime.effectiveTime.month;
    baseSolarDay = solarTime.effectiveTime.day;
    effectiveHour = solarTime.effectiveTime.hour;
    effectiveMinute = solarTime.effectiveTime.minute;
  }

  // 3. Apply `tyHourMode` ('early_zi_next_day' advances 23:00–23:59 to next calendar day BEFORE lunar conversion)
  const baseJdn = jdFromDate(baseSolarDay, baseSolarMonth, baseSolarYear);
  const dayAdvancedByEarlyZi = req.tyHourMode === 'early_zi_next_day' && effectiveHour === 23;
  const effectiveJdn = dayAdvancedByEarlyZi ? baseJdn + 1 : baseJdn;
  const [effDay, effMonth, effYear] = jdToDate(effectiveJdn);
  const effectiveSolarDate: SolarDate = {
    day: effDay,
    month: effMonth,
    year: effYear,
    jdn: effectiveJdn,
  };

  // 4. Convert effective solar date to Vietnamese Lunar date (UTC+7 astronomical standard)
  const tzHours = solarTime ? solarTime.utcOffsetMinutes / 60 : 7;
  const lunarDate = solarToLunar(effDay, effMonth, effYear, tzHours);
  const effectiveLunarMonth = computeEffectiveLunarMonth(lunarDate, req.leapMonthRule);

  // 5. Determine Year Pillar according to `yearBoundary` ('lunar_new_year' vs 'lichun')
  let pillarYear = lunarDate.year;
  if (req.yearBoundary === 'lichun') {
    const utcOffsetMin = solarTime ? solarTime.utcOffsetMinutes : 420; // Default Vietnam UTC+7
    const utcMs =
      Date.UTC(baseSolarYear, baseSolarMonth - 1, baseSolarDay, effectiveHour, effectiveMinute, 0) -
      utcOffsetMin * 60000;
    const jdUt = julianDateFromUtcMs(utcMs);
    const searchStartJd = jdFromDate(1, 2, baseSolarYear) - 1;
    const lapXuanJd = findSolarLongitudeCrossing(315, searchStartJd);
    pillarYear = jdUt < lapXuanJd ? baseSolarYear - 1 : baseSolarYear;
  }

  // 6. Compute Four Sexagenary Pillars (single source of truth; effectiveJdn already incorporates Early Zi)
  const yearPillar = getYearPillar(pillarYear);
  const monthBranchIdx = (effectiveLunarMonth + 1) % 12; // Tháng 1 = Dần (2)
  const monthPillar = getMonthPillarFromBranch(yearPillar.stemIdx, monthBranchIdx);
  const dayPillar = getDayPillarFromJdn(effectiveJdn);
  const hourBranchIdx = hourToBranchIndex(effectiveHour);
  const hourPillar = getHourPillar(dayPillar.stemIdx, hourBranchIdx);

  return {
    inputSolarDate,
    effectiveSolarDate,
    lunarDate,
    effectiveLunarMonth,
    effectiveHour,
    effectiveMinute,
    dayAdvancedByEarlyZi,
    solarTime,
    pillars: {
      year: yearPillar,
      month: monthPillar,
      day: dayPillar,
      hour: hourPillar,
    },
  };
}


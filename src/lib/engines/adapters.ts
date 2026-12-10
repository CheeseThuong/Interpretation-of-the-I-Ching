/**
 * Engine Adapter Architecture (V3 Section 10).
 *
 * Decouples Chu Dịch Thư Viện's UI, Report Engine, and Qwen pipeline from concrete
 * engine implementations, enabling verified future adapters (e.g. clean-room MIT SOVANA v0.2.0
 * or secondary ZiWei schools) with zero frontend rewrite.
 */

import {
  computeSolarTime,
  lunarToSolar,
  solarToLunar,
  type LunarDate,
  type SolarDate,
  type SolarTimeBreakdown,
  type TimeStandard,
} from '../calendar';
import { calculateZiWeiChart, type ZiWeiChart, type ZiWeiChartInput } from '../ziwei';
import { calculateBaZiChart, type BaZiChartResult, type BaZiInput } from '../bazi';
import { buildCanonicalChartIR, type CanonicalChartIR } from '../ir/canonicalChartIR';

export interface CalendarProviderAdapter {
  id: string;
  version: string;
  solarToLunar(day: number, month: number, year: number, tzHours?: number): LunarDate;
  lunarToSolar(day: number, month: number, year: number, isLeap?: boolean, tzHours?: number): SolarDate | null;
  computeSolarTime(params: {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    latitude?: number;
    longitude: number;
    timeZone: string;
    standard: TimeStandard;
  }): SolarTimeBreakdown;
}

export interface ZiWeiEngineAdapter {
  id: string;
  version: string;
  supportedSchools: string[];
  calculate(input: ZiWeiChartInput): ZiWeiChart;
  compileCanonicalIR(input: ZiWeiChartInput, includeBazi?: boolean): CanonicalChartIR;
}

export interface BaZiEngineAdapter {
  id: string;
  version: string;
  calculate(input: BaZiInput): BaZiChartResult;
}

export const defaultCalendarAdapter: CalendarProviderAdapter = {
  id: 'chudich-calendar-native',
  version: '1.1.0',
  solarToLunar,
  lunarToSolar,
  computeSolarTime,
};

export const defaultBaZiAdapter: BaZiEngineAdapter = {
  id: 'chudich-bazi-native',
  version: '1.0.0-bazi-solar',
  calculate: calculateBaZiChart,
};

export const defaultZiWeiAdapter: ZiWeiEngineAdapter = {
  id: 'chudich-ziwei-native',
  version: '1.0.0-namphai',
  supportedSchools: ['nam_phai_vn_v1'],
  calculate: calculateZiWeiChart,
  compileCanonicalIR(input: ZiWeiChartInput, includeBazi = true): CanonicalChartIR {
    const chart = calculateZiWeiChart(input);
    const bazi = includeBazi
      ? calculateBaZiChart({
          gender: input.gender,
          calendarType: input.calendarType,
          year: input.year,
          month: input.month,
          day: input.day,
          isLeapMonth: input.isLeapMonth,
          hour: input.hour,
          minute: input.minute,
          longitude: input.longitude,
          timeZone: input.timeZone,
          timeStandard: input.timeStandard,
          targetYear: input.targetYear,
        })
      : undefined;
    return buildCanonicalChartIR(chart, bazi);
  },
};


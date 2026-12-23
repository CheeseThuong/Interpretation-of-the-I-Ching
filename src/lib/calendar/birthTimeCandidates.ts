/**
 * Birth Time Accuracy Modes & Candidate Generator (Section 08.3).
 *
 * - Mode 1 (`exact`): single hour/minute -> single Địa Chi canh giờ.
 * - Mode 2 (`period`): approximate period or custom range -> ALL overlapping Địa Chi canh giờ.
 *   Never silently picks one representative hour and presents it as exact.
 * - Mode 3 (`unknown`): all 12 Địa Chi canh giờ for Khảo Giờ Sinh.
 */

import { BRANCHES, hourToBranchIndex, type BranchName } from './sexagenary.js';

export type BirthTimeAccuracyMode = 'exact' | 'period' | 'unknown';

export type BirthPeriodPreset =
  | 'near_dawn'
  | 'morning'
  | 'noon'
  | 'afternoon'
  | 'evening'
  | 'late_night'
  | 'custom';

export interface CanhGioInfo {
  branchIdx: number;
  branch: BranchName;
  rangeLabel: string;
  representativeHour: number;
  representativeMinute: number;
}

export const CANH_GIO_LIST: readonly CanhGioInfo[] = [
  { branchIdx: 0, branch: 'Tý', rangeLabel: '23:00 – 00:59', representativeHour: 0, representativeMinute: 0 },
  { branchIdx: 1, branch: 'Sửu', rangeLabel: '01:00 – 02:59', representativeHour: 2, representativeMinute: 0 },
  { branchIdx: 2, branch: 'Dần', rangeLabel: '03:00 – 04:59', representativeHour: 4, representativeMinute: 0 },
  { branchIdx: 3, branch: 'Mão', rangeLabel: '05:00 – 06:59', representativeHour: 6, representativeMinute: 0 },
  { branchIdx: 4, branch: 'Thìn', rangeLabel: '07:00 – 08:59', representativeHour: 8, representativeMinute: 0 },
  { branchIdx: 5, branch: 'Tỵ', rangeLabel: '09:00 – 10:59', representativeHour: 10, representativeMinute: 0 },
  { branchIdx: 6, branch: 'Ngọ', rangeLabel: '11:00 – 12:59', representativeHour: 12, representativeMinute: 0 },
  { branchIdx: 7, branch: 'Mùi', rangeLabel: '13:00 – 14:59', representativeHour: 14, representativeMinute: 0 },
  { branchIdx: 8, branch: 'Thân', rangeLabel: '15:00 – 16:59', representativeHour: 16, representativeMinute: 0 },
  { branchIdx: 9, branch: 'Dậu', rangeLabel: '17:00 – 18:59', representativeHour: 18, representativeMinute: 0 },
  { branchIdx: 10, branch: 'Tuất', rangeLabel: '19:00 – 20:59', representativeHour: 20, representativeMinute: 0 },
  { branchIdx: 11, branch: 'Hợi', rangeLabel: '21:00 – 22:59', representativeHour: 22, representativeMinute: 0 },
];

export const PERIOD_PRESETS: Record<
  Exclude<BirthPeriodPreset, 'custom'>,
  { label: string; startHour: number; endHour: number; description: string }
> = {
  near_dawn: { label: 'Gần sáng', startHour: 3, endHour: 6, description: '03:00 – 06:59 (Dần, Mão)' },
  morning: { label: 'Buổi sáng', startHour: 7, endHour: 10, description: '07:00 – 10:59 (Thìn, Tỵ)' },
  noon: { label: 'Buổi trưa', startHour: 11, endHour: 13, description: '11:00 – 13:59 (Ngọ, Mùi)' },
  afternoon: { label: 'Buổi chiều', startHour: 14, endHour: 17, description: '14:00 – 17:59 (Mùi, Thân, Dậu)' },
  evening: { label: 'Buổi tối', startHour: 18, endHour: 21, description: '18:00 – 21:59 (Dậu, Tuất, Hợi)' },
  late_night: { label: 'Đêm khuya', startHour: 22, endHour: 2, description: '22:00 – 02:59 (Hợi, Tý, Sửu)' },
};

/**
 * Generates candidate Địa Chi canh giờ for any accuracy mode.
 * Handles overnight custom ranges (e.g., 22 -> 2).
 */
export function resolveBirthTimeCandidates(params: {
  mode: BirthTimeAccuracyMode;
  hour?: number;
  periodPreset?: BirthPeriodPreset;
  customStartHour?: number;
  customEndHour?: number;
}): {
  mode: BirthTimeAccuracyMode;
  isUncertain: boolean;
  candidates: CanhGioInfo[];
  branchNames: BranchName[];
} {
  if (params.mode === 'exact') {
    const idx = hourToBranchIndex(params.hour ?? 12);
    const info = CANH_GIO_LIST[idx];
    return {
      mode: 'exact',
      isUncertain: false,
      candidates: [info],
      branchNames: [info.branch],
    };
  }

  if (params.mode === 'unknown') {
    return {
      mode: 'unknown',
      isUncertain: true,
      candidates: [...CANH_GIO_LIST],
      branchNames: [...BRANCHES],
    };
  }

  // Mode 2: Period / custom range
  let startHour: number;
  let endHour: number;
  if (params.periodPreset && params.periodPreset !== 'custom') {
    startHour = PERIOD_PRESETS[params.periodPreset].startHour;
    endHour = PERIOD_PRESETS[params.periodPreset].endHour;
  } else {
    startHour = Math.max(0, Math.min(23, Math.floor(params.customStartHour ?? 7)));
    endHour = Math.max(0, Math.min(23, Math.floor(params.customEndHour ?? 10)));
  }

  const seen = new Set<number>();
  const ordered: number[] = [];
  let h = startHour;
  for (let steps = 0; steps < 24; steps++) {
    const b = hourToBranchIndex(h);
    if (!seen.has(b)) {
      seen.add(b);
      ordered.push(b);
    }
    if (h === endHour) break;
    h = (h + 1) % 24;
  }

  const candidates = ordered.map((idx) => CANH_GIO_LIST[idx]);
  return {
    mode: 'period',
    isUncertain: candidates.length > 1,
    candidates,
    branchNames: candidates.map((c) => c.branch),
  };
}

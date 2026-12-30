/**
 * Temporal Reasoning Engine, Historical Review & Birth Time Explorer (Phases 08 — Sections 17 & 18).
 *
 * Strictly distinguishes:
 * - Bản mệnh (invariant)
 * - Đại Hạn (10-year major periods)
 * - Tiểu Hạn (Nam Phái Tam Hợp start, Male clockwise / Female counter-clockwise)
 * - Lưu Thái Tuế / Lưu Niên (target year Earthly Branch & Stem)
 * - Lưu Nguyệt (12 lunar months with leap month handling & Gregorian date spans)
 */

import {
  BRANCHES,
  CANH_GIO_LIST,
  getLeapMonthOfLunarYear,
  getMonthPillarFromBranch,
  getYearPillar,
  lunarToSolar,
  type BranchName,
  type SexagenaryPillar,
} from '../calendar/index.js';
import { TRANSFORMATION_TYPES } from './constants.js';
import { TU_HOA_TABLES } from './config.js';
import { calculateZiWeiChart } from './engine.js';
import {
  buildAllPalaceLayeredMeta,
  computeLunarMonthPillar,
  getBranchZodiacInfo,
  getBranchZodiacInfoByIndex,
  getChangShengStageInfo,
  getLunarMonthPillarForYear,
  normalizeLunarMonth,
  resolveDefaultLunarViewDate,
  resolveLayeredPalaceSlot,
} from './palaceLayers.js';
import {
  BoundedLruCache,
  clearMultiYearCache,
  computeDailyTemporalLayer,
  computeDecadeLifecycleForecast,
  computeFourLayerTransformations,
  computeMultiYearForecast,
  getLifespanYearBounds,
  getMultiYearCacheStats,
  getOrComputeYearChart,
  getVietnamCurrentYearMonth,
  getYearCanChiLabel,
  type DailyTemporalInfo,
  type DecadeLifecyclePoint,
  type FourLayerTuHoaBundle,
  type MultiYearAxisScores,
  type MultiYearForecastPoint,
  type MultiYearForecastReport,
  type TripleStarConvergence,
  type UnifiedFourLayerTuHoaEntry,
  type YearMilestoneTag,
} from './multiYearForecast.js';
import type { PalaceLayeredMeta } from './schema.js';
import type {
  MajorPeriodInfo,
  PalaceData,
  PalaceKey,
  TransformationType,
  ZiWeiChart,
  ZiWeiChartInput,
} from './types.js';

export {
  buildAllPalaceLayeredMeta,
  clearMultiYearCache,
  computeDailyTemporalLayer,
  computeDecadeLifecycleForecast,
  computeFourLayerTransformations,
  computeLunarMonthPillar,
  computeMultiYearForecast,
  getBranchZodiacInfo,
  getBranchZodiacInfoByIndex,
  getChangShengStageInfo,
  getLifespanYearBounds,
  getLunarMonthPillarForYear,
  getMultiYearCacheStats,
  getOrComputeYearChart,
  getVietnamCurrentYearMonth,
  getYearCanChiLabel,
  normalizeLunarMonth,
  resolveDefaultLunarViewDate,
  resolveLayeredPalaceSlot,
  type DailyTemporalInfo,
  type DecadeLifecyclePoint,
  type FourLayerTuHoaBundle,
  type MultiYearAxisScores,
  type MultiYearForecastPoint,
  type MultiYearForecastReport,
  type TripleStarConvergence,
  type UnifiedFourLayerTuHoaEntry,
  type YearMilestoneTag,
};

const layeredMetaLru = new BoundedLruCache<Record<PalaceKey, PalaceLayeredMeta>>(128);
const temporalSnapshotLru = new BoundedLruCache<AnnualTemporalSnapshot>(128);

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

/**
 * Tiểu Hạn khởi cung theo Tam Hợp Chi năm sinh (Nam Phái Việt Nam):
 * Dần-Ngọ-Tuất -> Thìn(4); Thân-Tý-Thìn -> Tuất(10); Tỵ-Dậu-Sửu -> Mùi(7); Hợi-Mão-Mùi -> Sửu(1).
 */
export function getTieuHanStartBranch(yearBranchIdx: number): number {
  if (yearBranchIdx === 2 || yearBranchIdx === 6 || yearBranchIdx === 10) return 4; // Thìn
  if (yearBranchIdx === 8 || yearBranchIdx === 0 || yearBranchIdx === 4) return 10; // Tuất
  if (yearBranchIdx === 5 || yearBranchIdx === 9 || yearBranchIdx === 1) return 7; // Mùi
  return 1; // Sửu
}

/** Computes Tiểu Hạn Earthly Branch index for a given lunar age (>= 1) and gender. */
export function computeTieuHanBranch(
  birthYearBranchIdx: number,
  lunarAge: number,
  gender: 'male' | 'female',
): number {
  const start = getTieuHanStartBranch(birthYearBranchIdx);
  const offset = Math.max(0, lunarAge - 1);
  return gender === 'male' ? mod12(start + offset) : mod12(start - offset);
}

/**
 * Computes full 12-layer spatiotemporal & flying-star metadata for all 12 palaces of `chart`
 * at any `(viewYear, viewLunarMonth)` without mutating natal data (LRU-cached for 60fps scrubbing).
 */
export function computePalaceLayeredMetadata(
  chart: ZiWeiChart,
  viewYear: number = chart.annualLayer.targetYear,
  viewLunarMonth: number = chart.annualLayer.targetLunarMonth,
): Record<PalaceKey, PalaceLayeredMeta> {
  const resolvedMonth = normalizeLunarMonth(viewLunarMonth);
  const cacheKey = `${chart.chartId}|${viewYear}|${resolvedMonth}`;
  const cached = layeredMetaLru.get(cacheKey);
  if (cached) return cached;

  const tieuHanStart = getTieuHanStartBranch(chart.pillars.year.branchIdx);
  const effectiveBirthLunarMonth =
    chart.canonicalJson?.calendar.lunar.effectiveMonth ?? chart.lunarDate.month;

  const rawInputs = chart.palaces.map((p) => {
    const changShengStar = p.stars.find((s) => s.category === 'trang_sinh');
    const tieuHanBranch = (p.tieuHan ?? BRANCHES[0]) as BranchName;
    const natalBaseStarNames = p.stars
      .filter((s) => s.temporalLayer === 'natal' && s.category !== 'tu_hoa')
      .map((s) => s.name);

    return {
      branchIdx: p.branchIdx,
      branch: p.branch,
      stemIdx: p.stemIdx,
      stem: p.stem,
      element: p.element,
      palaceKey: p.palaceKey,
      palaceName: p.palaceName,
      majorPeriodStartAge: p.majorPeriodStartAge,
      majorPeriodEndAge: p.majorPeriodEndAge,
      tieuHanBranch,
      changShengStarName: changShengStar?.name ?? 'Tràng Sinh',
      natalBaseStarNames,
    };
  });

  const byBranchMap = buildAllPalaceLayeredMeta({
    palaces: rawInputs,
    birthLunarYear: chart.lunarDate.year,
    birthYearStemIdx: chart.pillars.year.stemIdx,
    birthYearBranchIdx: chart.pillars.year.branchIdx,
    effectiveBirthLunarMonth,
    birthHourBranchIdx: chart.pillars.hour.branchIdx,
    gender: chart.input.gender,
    cucNumber: chart.cuc.number,
    menhBranchIdx: chart.menhBranchIdx,
    tieuHanStartBranchIdx: tieuHanStart,
    ruleConfig: chart.ruleConfig,
    viewYear,
    viewLunarMonth: resolvedMonth,
  });

  const out = {} as Record<PalaceKey, PalaceLayeredMeta>;
  for (const p of chart.palaces) {
    out[p.palaceKey] = byBranchMap.get(p.branchIdx)!;
  }
  layeredMetaLru.set(cacheKey, out);
  return out;
}

export interface MonthlyTemporalInfo {
  lunarMonth: number;
  isLeapMonthYear: boolean;
  monthPillar: SexagenaryPillar;
  solarSpanLabel: string;
  palaceKey: PalaceKey;
  palaceName: string;
  branchIdx: number;
  branch: BranchName;
  luuTuHoa: Array<{ type: TransformationType; starName: string }>;
  highlightTheme: string;
  supportingFactors: string[];
  limitingFactors: string[];
  ruleId: string;
}

export interface AnnualTemporalSnapshot {
  year: number;
  viewLunarMonth: number;
  viewLunarMonthPillar: SexagenaryPillar;
  yearPillar: SexagenaryPillar;
  lunarAge: number;
  solarAge: number;
  activeMajorPeriod: MajorPeriodInfo | null;
  luuThaiTueBranchIdx: number;
  luuThaiTueBranch: BranchName;
  luuThaiTuePalaceKey: PalaceKey;
  luuThaiTuePalaceName: string;
  tieuHanBranchIdx: number;
  tieuHanBranch: BranchName;
  tieuHanPalaceKey: PalaceKey;
  tieuHanPalaceName: string;
  luuTuHoa: Array<{ type: TransformationType; starName: string; palaceName: string }>;
  leapLunarMonth: number | null;
  months: MonthlyTemporalInfo[];
  palaceLayers: Record<PalaceKey, PalaceLayeredMeta>;
  fourLayerTransformations?: FourLayerTuHoaBundle;
  dailyLayer?: DailyTemporalInfo;
  focusSummary: string;
  ruleIds: string[];
}

function summarizePalaceForces(p: PalaceData) {
  const supporting = p.stars
    .filter((s) => s.category === 'luc_cat' || s.category === 'loc_ma')
    .map((s) => s.name);
  const limiting = p.stars.filter((s) => s.category === 'luc_sat').map((s) => s.name);
  if (p.hasTuan) limiting.push('Tuần Trung');
  if (p.hasTriet) limiting.push('Triệt Lộ');
  return { supporting, limiting };
}

/**
 * Computes full annual + 12-month Lưu Nguyệt + optional Lưu Nhật + 4-layer Tứ Hóa + 12-layer palace snapshot
 * for any `(year, viewLunarMonth, viewLunarDay)` without mutating natal data (LRU-cached for 60fps scrubbing).
 */
export function computeTemporalSnapshot(
  chart: ZiWeiChart,
  year: number,
  viewLunarMonth: number = chart.annualLayer.targetLunarMonth,
  viewLunarDay?: number,
): AnnualTemporalSnapshot {
  const resolvedMonth = normalizeLunarMonth(viewLunarMonth);
  const resolvedDay =
    typeof viewLunarDay === 'number' && Number.isFinite(viewLunarDay)
      ? Math.max(1, Math.min(30, Math.round(viewLunarDay)))
      : undefined;
  const snapKey = `${chart.chartId}|${year}|${resolvedMonth}|${resolvedDay ?? 0}`;
  const cached = temporalSnapshotLru.get(snapKey);
  if (cached) return cached;

  const byBranch = new Map(chart.palaces.map((p) => [p.branchIdx, p]));
  const yearPillar = getYearPillar(year);
  const viewLunarMonthPillar = computeLunarMonthPillar(yearPillar.stemIdx, resolvedMonth);
  const lunarAge = Math.max(1, year - chart.lunarDate.year + 1);
  const solarAge = Math.max(0, year - chart.solarDate.year);

  const activeMajorPeriod =
    chart.majorPeriods.find((mp) => lunarAge >= mp.startAge && lunarAge <= mp.endAge) ?? null;

  const luuThaiTueBranchIdx = yearPillar.branchIdx;
  const luuThaiTuePalace = byBranch.get(luuThaiTueBranchIdx)!;

  const tieuHanBranchIdx = computeTieuHanBranch(
    chart.pillars.year.branchIdx,
    lunarAge,
    chart.input.gender,
  );
  const tieuHanPalace = byBranch.get(tieuHanBranchIdx)!;

  const tuHoaTable = TU_HOA_TABLES[chart.ruleConfig?.tuHoaTable ?? 'nam_phai_ttl'];
  const luuTuHoaStars = tuHoaTable[yearPillar.stemIdx];
  const luuTuHoa = luuTuHoaStars.map((starName, idx) => {
    const palace = chart.palaces.find((p) =>
      p.stars.some((s) => s.name === starName && s.temporalLayer === 'natal'),
    );
    return {
      type: TRANSFORMATION_TYPES[idx],
      starName,
      palaceName: palace?.palaceName ?? '—',
    };
  });

  // Nguyệt Hạn Tháng 1: tôn trọng `chart.ruleConfig.nguyetHanMode` & `effectiveMonth`
  const birthMonth = chart.canonicalJson?.calendar.lunar.effectiveMonth ?? chart.lunarDate.month;
  const birthHourBranchIdx = chart.pillars.hour.branchIdx;
  const anchorBranchIdx =
    (chart.ruleConfig?.nguyetHanMode ?? 'from_tieu_han') === 'from_tieu_han'
      ? tieuHanBranchIdx
      : luuThaiTueBranchIdx;
  const month1BranchIdx = mod12(anchorBranchIdx - (birthMonth - 1) + birthHourBranchIdx);
  const leapLunarMonth = getLeapMonthOfLunarYear(year);

  const months: MonthlyTemporalInfo[] = [];
  for (let m = 1; m <= 12; m++) {
    const bIdx = mod12(month1BranchIdx + (m - 1));
    const palace = byBranch.get(bIdx)!;
    const monthBranchIdx = (m + 1) % 12; // Tháng 1 = Dần (2)
    const monthPillar = getMonthPillarFromBranch(yearPillar.stemIdx, monthBranchIdx);

    const sStart = lunarToSolar(1, m, year, false);
    const sEnd = lunarToSolar(30, m, year, false) ?? lunarToSolar(29, m, year, false);
    const solarSpanLabel =
      sStart && sEnd
        ? `${sStart.day}/${sStart.month} – ${sEnd.day}/${sEnd.month}/${sEnd.year}`
        : `Tháng ${m} ÂL/${year}`;

    const monthTuHoa = tuHoaTable[monthPillar.stemIdx].map((starName, idx) => ({
      type: TRANSFORMATION_TYPES[idx],
      starName,
    }));

    const { supporting, limiting } = summarizePalaceForces(palace);
    const majors = palace.stars
      .filter((s) => s.category === 'chinh_tinh')
      .map((s) => s.name);

    months.push({
      lunarMonth: m,
      isLeapMonthYear: leapLunarMonth === m,
      monthPillar,
      solarSpanLabel,
      palaceKey: palace.palaceKey,
      palaceName: palace.palaceName,
      branchIdx: bIdx,
      branch: BRANCHES[bIdx],
      luuTuHoa: monthTuHoa,
      highlightTheme: `Trọng tâm kích hoạt cung ${palace.palaceName} (${majors.join(' – ') || 'Vô Chính Diệu'})${leapLunarMonth === m ? ' · Năm có tháng nhuận tại tháng này (xét cùng cung theo quy ước v1)' : ''}.`,
      supportingFactors: supporting,
      limitingFactors: limiting,
      ruleId: 'ZW_LUU_NGUYET_DAU_QUAN',
    });
  }

  const palaceLayers = computePalaceLayeredMetadata(chart, year, resolvedMonth);
  const fourLayerTransformations = computeFourLayerTransformations(chart, year, resolvedMonth);
  const dailyLayer =
    resolvedDay !== undefined
      ? computeDailyTemporalLayer(chart, year, resolvedMonth, resolvedDay)
      : undefined;

  const snapshot: AnnualTemporalSnapshot = {
    year,
    viewLunarMonth: resolvedMonth,
    viewLunarMonthPillar,
    yearPillar,
    lunarAge,
    solarAge,
    activeMajorPeriod,
    luuThaiTueBranchIdx,
    luuThaiTueBranch: BRANCHES[luuThaiTueBranchIdx],
    luuThaiTuePalaceKey: luuThaiTuePalace.palaceKey,
    luuThaiTuePalaceName: luuThaiTuePalace.palaceName,
    tieuHanBranchIdx,
    tieuHanBranch: BRANCHES[tieuHanBranchIdx],
    tieuHanPalaceKey: tieuHanPalace.palaceKey,
    tieuHanPalaceName: tieuHanPalace.palaceName,
    luuTuHoa,
    leapLunarMonth,
    months,
    palaceLayers,
    fourLayerTransformations,
    ...(dailyLayer ? { dailyLayer } : {}),
    focusSummary: `Năm ${year} (${yearPillar.label}, ${lunarAge} tuổi âm · Tháng ${resolvedMonth} ÂL ${viewLunarMonthPillar.label}): Đại Hạn tại ${activeMajorPeriod?.palaceName ?? '—'}, Lưu Thái Tuế tại ${luuThaiTuePalace.palaceName}, Tiểu Hạn tại ${tieuHanPalace.palaceName}.`,
    ruleIds: ['ZW_DAI_HAN', 'ZW_TIEU_HAN_NAM_PHAI', 'ZW_LUU_THAI_TUE', 'ZW_LUU_TU_HOA', 'ZW_LUU_NGUYET_DAU_QUAN'],
  };

  temporalSnapshotLru.set(snapKey, snapshot);
  return snapshot;
}

/**
 * Historical Review: defaults to 3 complete years preceding `targetYear` (Section 18).
 */
export function buildHistoricalReview(
  chart: ZiWeiChart,
  targetYear: number = chart.annualLayer.targetYear,
  yearsBack: number = 3,
): AnnualTemporalSnapshot[] {
  const list: AnnualTemporalSnapshot[] = [];
  for (let offset = yearsBack; offset >= 1; offset--) {
    const y = targetYear - offset;
    if (y >= chart.lunarDate.year) {
      list.push(computeTemporalSnapshot(chart, y));
    }
  }
  return list;
}

export type HistoricalFeedbackRating =
  | 'similar'
  | 'partial'
  | 'not_similar'
  | 'forgot'
  | 'prefer_not_to_answer';

export interface HistoricalFeedbackRecord {
  chartId: string;
  year: number;
  rating: HistoricalFeedbackRating;
  userEventNote: string;
  recordedAt: string;
}

const FEEDBACK_STORAGE_KEY = 'chudich_historical_feedback_v1';

export function loadHistoricalFeedback(chartId: string): Record<number, HistoricalFeedbackRecord> {
  try {
    const raw = localStorage.getItem(FEEDBACK_STORAGE_KEY);
    if (!raw) return {};
    const all = JSON.parse(raw) as HistoricalFeedbackRecord[];
    const out: Record<number, HistoricalFeedbackRecord> = {};
    for (const item of all) {
      if (item.chartId === chartId) out[item.year] = item;
    }
    return out;
  } catch {
    return {};
  }
}

export function saveHistoricalFeedback(record: HistoricalFeedbackRecord): void {
  try {
    const raw = localStorage.getItem(FEEDBACK_STORAGE_KEY);
    const all: HistoricalFeedbackRecord[] = raw ? (JSON.parse(raw) as HistoricalFeedbackRecord[]) : [];
    const filtered = all.filter((x) => !(x.chartId === record.chartId && x.year === record.year));
    filtered.push(record);
    localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(filtered.slice(-200)));
  } catch {
    // ignore storage errors
  }
}

export interface BirthTimeCandidateComparison {
  branchIdx: number;
  branchName: BranchName;
  rangeLabel: string;
  representativeHour: number;
  menhBranch: BranchName;
  thanCuPalaceName: string;
  cucName: string;
  menhMajors: string[];
  quanMajors: string[];
  taiMajors: string[];
  phuTheMajors: string[];
  activeMajorPeriodLabel: string;
  patternNames: string[];
}

/**
 * Birth Time Explorer: deterministically computes and compares multiple candidate hours
 * qualitatively without inventing unverified probability percentages.
 */
export function compareBirthTimeCandidates(
  baseInput: ZiWeiChartInput,
  candidateHours: number[] = CANH_GIO_LIST.map((c) => c.representativeHour),
): {
  invariants: string[];
  candidates: BirthTimeCandidateComparison[];
} {
  const candidates: BirthTimeCandidateComparison[] = candidateHours.map((repHour) => {
    const chart = calculateZiWeiChart({ ...baseInput, hour: repHour, minute: 0 });
    const info = CANH_GIO_LIST[chart.pillars.hour.branchIdx];
    const getMajors = (key: PalaceKey) => {
      const p = chart.palaces.find((x) => x.palaceKey === key);
      const list = p?.stars.filter((s) => s.category === 'chinh_tinh').map((s) => `${s.name}${s.brightness ? `(${s.brightness})` : ''}`) ?? [];
      return list.length > 0 ? list : ['Vô Chính Diệu'];
    };
    return {
      branchIdx: info.branchIdx,
      branchName: info.branch,
      rangeLabel: info.rangeLabel,
      representativeHour: repHour,
      menhBranch: BRANCHES[chart.menhBranchIdx],
      thanCuPalaceName: chart.thanCuPalaceName,
      cucName: chart.cuc.name,
      menhMajors: getMajors('menh'),
      quanMajors: getMajors('quan_loc'),
      taiMajors: getMajors('tai_bach'),
      phuTheMajors: getMajors('phu_the'),
      activeMajorPeriodLabel: chart.annualLayer.activeMajorPeriod
        ? `${chart.annualLayer.activeMajorPeriod.palaceName} (${chart.annualLayer.activeMajorPeriod.startAge}–${chart.annualLayer.activeMajorPeriod.endAge})`
        : '—',
      patternNames: chart.patterns.map((p) => p.name),
    };
  });

  const sample = calculateZiWeiChart(baseInput);
  return {
    invariants: [
      `Can Chi năm sinh bất biến: ${sample.pillars.year.label} (${sample.banMenh.name})`,
      `Âm Dương: ${sample.yinYangGender}`,
      `Ngày âm lịch: ${sample.lunarDate.day}/${sample.lunarDate.month}/${sample.lunarDate.year}`,
    ],
    candidates,
  };
}


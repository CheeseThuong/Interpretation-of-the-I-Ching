/**
 * Multi-Year Temporal Engine, 4-Layer Tứ Hóa Merger, Lưu Nhật (Daily Layer),
 * Triple-Star Convergence Detector & Lifecycle Forecast (Phase 1).
 *
 * Operates for ANY calendar year from birthYear to +100 years (1900–2100) with zero hardcoded years,
 * backed by an in-memory LRU cache keyed by `(chartId, viewYear, viewLunarMonth, viewDay)`
 * so interactive timeline scrubbing runs smoothly at 60fps.
 */

import {
  BRANCHES,
  STEMS,
  getDayPillarFromJdn,
  getYearPillar,
  jdFromDate,
  lunarToSolar,
  type BranchName,
  type SexagenaryPillar,
  type StemName,
} from '../calendar/index.js';
import { TU_HOA_TABLES } from './config.js';
import { TRANSFORMATION_TYPES } from './constants.js';
import {
  computeZiWeiDeepAnalytics,
  type AnnualStarPlacement,
  type DoubleStarResonance,
} from './deepAnalytics.js';
import { calculateZiWeiChart } from './engine.js';
import {
  computeLunarMonthPillar,
  normalizeLunarMonth,
  resolveDefaultLunarViewDate,
  resolveLayeredPalaceSlot,
} from './palaceLayers.js';
import type {
  MajorPeriodInfo,
  PalaceKey,
  TransformationType,
  ZiWeiChart,
} from './types.js';

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

function clampScore(v: number): number {
  return Math.max(15, Math.min(98, Math.round(v)));
}

/* ============================================================================
   BOUNDED LRU CACHE (60fps Scrubbing Across 20+ Years)
============================================================================ */

export class BoundedLruCache<V> {
  private readonly map = new Map<string, V>();
  private readonly maxSize: number;

  constructor(maxSize = 128) {
    this.maxSize = maxSize;
  }

  get(key: string): V | undefined {
    if (!this.map.has(key)) return undefined;
    const val = this.map.get(key)!;
    this.map.delete(key);
    this.map.set(key, val);
    return val;
  }

  set(key: string, value: V): void {
    if (this.map.has(key)) {
      this.map.delete(key);
    } else if (this.map.size >= this.maxSize) {
      const oldestKey = this.map.keys().next().value;
      if (oldestKey !== undefined) this.map.delete(oldestKey);
    }
    this.map.set(key, value);
  }

  get size(): number {
    return this.map.size;
  }

  clear(): void {
    this.map.clear();
  }
}

const yearChartLru = new BoundedLruCache<ZiWeiChart>(96);
const forecastItemLru = new BoundedLruCache<MultiYearForecastPoint>(160);

/**
 * Returns a cached `ZiWeiChart` shifted to `(year, lunarMonth)` without recomputing on cache hit.
 */
export function getOrComputeYearChart(
  baseChart: ZiWeiChart,
  year: number,
  lunarMonth?: number,
): ZiWeiChart {
  const safeYear = Math.max(1900, Math.min(2100, Math.round(year)));
  const resolvedMonth = normalizeLunarMonth(lunarMonth ?? baseChart.annualLayer.targetLunarMonth);
  if (
    baseChart.annualLayer.targetYear === safeYear &&
    baseChart.annualLayer.targetLunarMonth === resolvedMonth
  ) {
    return baseChart;
  }
  const key = `${baseChart.chartId}|${safeYear}|${resolvedMonth}`;
  const hit = yearChartLru.get(key);
  if (hit) return hit;

  const computed = calculateZiWeiChart({
    ...baseChart.input,
    targetYear: safeYear,
    targetMonth: resolvedMonth,
  });
  yearChartLru.set(key, computed);
  return computed;
}

export function getMultiYearCacheStats(): { yearCharts: number; forecastPoints: number } {
  return {
    yearCharts: yearChartLru.size,
    forecastPoints: forecastItemLru.size,
  };
}

export function clearMultiYearCache(): void {
  yearChartLru.clear();
  forecastItemLru.clear();
}

/* ============================================================================
   1. LƯU NHẬT (DAILY LAYER) FOR ANY `(viewYear, viewLunarMonth, viewLunarDay)`
============================================================================ */

export interface DailyTemporalInfo {
  year: number;
  lunarMonth: number;
  lunarDay: number;
  solarDateLabel: string;
  dayPillar: SexagenaryPillar;
  palaceKey: PalaceKey;
  palaceName: string;
  branchIdx: number;
  branch: BranchName;
  dailyTransformations: Array<{
    type: TransformationType;
    starName: string;
    palaceKey: PalaceKey;
    palaceName: string;
  }>;
  rotatedPalaceNames: Record<PalaceKey, string>;
  summaryVi: string;
}

/**
 * Computes Lưu Nhật (Daily Layer) for any lunar day `1..30` within `(year, lunarMonth)`.
 * Traditional rule: Day 1 starts at the active Lưu Nguyệt palace (`selectedMonthBranchIdx`)
 * and advances clockwise (`+1` per day).
 */
export function computeDailyTemporalLayer(
  chart: ZiWeiChart,
  year: number,
  lunarMonth: number,
  lunarDay: number,
): DailyTemporalInfo {
  const safeMonth = normalizeLunarMonth(lunarMonth);
  const safeDay = Math.max(1, Math.min(30, Math.round(lunarDay)));
  const yearChart = getOrComputeYearChart(chart, year, safeMonth);
  const monthPalace =
    yearChart.palaces.find((p) => p.layeredMeta.lunarMonthNumber === safeMonth) ??
    yearChart.palaces[0];

  const dayBranchIdx = mod12(monthPalace.branchIdx + (safeDay - 1));
  const byBranch = new Map(yearChart.palaces.map((p) => [p.branchIdx, p]));
  const dayPalace = byBranch.get(dayBranchIdx)!;

  const solar = lunarToSolar(safeDay, safeMonth, year, false) ?? lunarToSolar(Math.min(29, safeDay), safeMonth, year, false);
  const dayPillar = solar
    ? getDayPillarFromJdn(jdFromDate(solar.day, solar.month, solar.year))
    : getDayPillarFromJdn(jdFromDate(1, safeMonth, year) + (safeDay - 1));
  const solarDateLabel = solar
    ? `${String(solar.day).padStart(2, '0')}/${String(solar.month).padStart(2, '0')}/${solar.year}`
    : `Ngày ${safeDay} Tháng ${safeMonth} ÂL/${year}`;

  const tuHoaTable = TU_HOA_TABLES[yearChart.ruleConfig?.tuHoaTable ?? 'nam_phai_ttl'];
  const dayStars4 = tuHoaTable[dayPillar.stemIdx];
  const dailyTransformations = dayStars4.map((starName, idx) => {
    const host =
      yearChart.palaces.find((p) =>
        p.stars.some((s) => s.name === starName && s.temporalLayer === 'natal'),
      ) ?? dayPalace;
    return {
      type: TRANSFORMATION_TYPES[idx],
      starName,
      palaceKey: host.palaceKey,
      palaceName: host.palaceName,
    };
  });

  const rotatedPalaceNames = {} as Record<PalaceKey, string>;
  for (const p of yearChart.palaces) {
    const slot = resolveLayeredPalaceSlot('LNg.', dayBranchIdx, p.branchIdx);
    rotatedPalaceNames[p.palaceKey] = slot.prefixedName.replace(/^LNg\./, 'LNh.');
  }

  return {
    year,
    lunarMonth: safeMonth,
    lunarDay: safeDay,
    solarDateLabel,
    dayPillar,
    palaceKey: dayPalace.palaceKey,
    palaceName: dayPalace.palaceName,
    branchIdx: dayBranchIdx,
    branch: BRANCHES[dayBranchIdx],
    dailyTransformations,
    rotatedPalaceNames,
    summaryVi: `Lưu Nhật ngày ${safeDay} tháng ${safeMonth} ÂL (${solarDateLabel} · Ngày ${dayPillar.label}) nhập cung ${dayPalace.palaceName} (${dayPalace.stem} ${dayPalace.branch}).`,
  };
}

/* ============================================================================
   2. 4-LAYER UNIFIED TỨ HÓA & TRIPLE-STAR CONVERGENCE (TAM TINH TRÙNG PHÙNG)
============================================================================ */

export type FourLayerKey = 'natal' | 'major_period' | 'annual' | 'monthly';

export interface UnifiedFourLayerTuHoaEntry {
  layer: FourLayerKey;
  layerLabel: string;
  badgePrefix: 'H.' | 'ĐH.' | 'L.' | 'LNg.';
  sourceStem: StemName;
  type: TransformationType;
  starName: string;
  palaceKey: PalaceKey;
  palaceName: string;
  branch: BranchName;
}

export interface TripleStarConvergence {
  id: string;
  kind: 'tam_loc' | 'tam_ky' | 'tam_hoa_hoi' | 'song_tang_ky' | 'song_tang_loc';
  label: string;
  polarity: 'cat' | 'hung' | 'mixed';
  palaceKey: PalaceKey;
  palaceName: string;
  starName: string;
  layersInvolved: string[];
  summaryVi: string;
}

export interface FourLayerTuHoaBundle {
  year: number;
  lunarMonth: number;
  entries: UnifiedFourLayerTuHoaEntry[];
  byPalace: Record<PalaceKey, UnifiedFourLayerTuHoaEntry[]>;
  tripleConvergences: TripleStarConvergence[];
}

/**
 * Merges Tứ Hóa across all 4 temporal layers:
 * Bản Mệnh (`H.`) → Đại Vận (`ĐH.`) → Lưu Niên (`L.`) → Lưu Nguyệt (`LNg.`),
 * and detects multi-layer convergence clusters (Tam Tinh / Song Tầng trùng phùng).
 */
export function computeFourLayerTransformations(
  chart: ZiWeiChart,
  year: number = chart.annualLayer.targetYear,
  lunarMonth: number = chart.annualLayer.targetLunarMonth,
): FourLayerTuHoaBundle {
  const safeMonth = normalizeLunarMonth(lunarMonth);
  const yearChart = getOrComputeYearChart(chart, year, safeMonth);
  const yearPillar = getYearPillar(year);
  const monthPillar = computeLunarMonthPillar(yearPillar.stemIdx, safeMonth);
  const tuHoaTable = TU_HOA_TABLES[yearChart.ruleConfig?.tuHoaTable ?? 'nam_phai_ttl'];

  const starToPalace = new Map<string, { palaceKey: PalaceKey; palaceName: string; branch: BranchName }>();
  for (const p of yearChart.palaces) {
    for (const s of p.stars) {
      if (s.temporalLayer === 'natal' && s.category !== 'tu_hoa' && !starToPalace.has(s.name)) {
        starToPalace.set(s.name, { palaceKey: p.palaceKey, palaceName: p.palaceName, branch: p.branch });
      }
    }
  }

  const entries: UnifiedFourLayerTuHoaEntry[] = [];
  const byPalace = {} as Record<PalaceKey, UnifiedFourLayerTuHoaEntry[]>;
  for (const p of yearChart.palaces) {
    byPalace[p.palaceKey] = [];
  }

  const addLayer = (
    layer: FourLayerKey,
    layerLabel: string,
    badgePrefix: 'H.' | 'ĐH.' | 'L.' | 'LNg.',
    stemIdx: number,
  ) => {
    const sourceStem = STEMS[((stemIdx % 10) + 10) % 10];
    const stars4 = tuHoaTable[((stemIdx % 10) + 10) % 10];
    stars4.forEach((starName, idx) => {
      const host = starToPalace.get(starName);
      if (!host) return;
      const item: UnifiedFourLayerTuHoaEntry = {
        layer,
        layerLabel,
        badgePrefix,
        sourceStem,
        type: TRANSFORMATION_TYPES[idx],
        starName,
        palaceKey: host.palaceKey,
        palaceName: host.palaceName,
        branch: host.branch,
      };
      entries.push(item);
      byPalace[host.palaceKey].push(item);
    });
  };

  addLayer('natal', 'Bản Mệnh', 'H.', yearChart.pillars.year.stemIdx);
  if (yearChart.annualLayer.activeMajorPeriod) {
    const dvStemIdx = STEMS.indexOf(yearChart.annualLayer.activeMajorPeriod.stem);
    if (dvStemIdx >= 0) {
      addLayer('major_period', 'Đại Vận', 'ĐH.', dvStemIdx);
    }
  }
  addLayer('annual', `Lưu Niên ${year}`, 'L.', yearPillar.stemIdx);
  addLayer('monthly', `Lưu Nguyệt Th${safeMonth}`, 'LNg.', monthPillar.stemIdx);

  // Detect 3-layer or stacked convergence per palace
  const tripleConvergences: TripleStarConvergence[] = [];
  for (const p of yearChart.palaces) {
    const list = byPalace[p.palaceKey];
    if (list.length < 2) continue;

    const locs = list.filter((x) => x.type === 'Hóa Lộc');
    const kys = list.filter((x) => x.type === 'Hóa Kỵ');
    const distinctLayers = Array.from(new Set(list.map((x) => x.layerLabel)));
    const catCount = list.filter((x) => x.type !== 'Hóa Kỵ').length;

    if (locs.length >= 3) {
      tripleConvergences.push({
        id: `tam-loc-${p.palaceKey}-${year}-${safeMonth}`,
        kind: 'tam_loc',
        label: `Tam Lộc trùng phùng tại ${p.palaceName}`,
        polarity: 'cat',
        palaceKey: p.palaceKey,
        palaceName: p.palaceName,
        starName: locs[0].starName,
        layersInvolved: locs.map((x) => x.layerLabel),
        summaryVi: `Cung ${p.palaceName} hội tụ ${locs.length} tầng Hóa Lộc (${locs.map((x) => `${x.layerLabel}: ${x.starName}`).join(', ')}) — sức bật tài lộc và cơ hội tăng rõ rệt.`,
      });
    } else if (locs.length === 2) {
      tripleConvergences.push({
        id: `song-tang-loc-${p.palaceKey}-${year}-${safeMonth}`,
        kind: 'song_tang_loc',
        label: `Lộc chồng tầng tại ${p.palaceName}`,
        polarity: 'cat',
        palaceKey: p.palaceKey,
        palaceName: p.palaceName,
        starName: locs[0].starName,
        layersInvolved: locs.map((x) => x.layerLabel),
        summaryVi: `Cung ${p.palaceName} đón 2 tầng Hóa Lộc (${locs.map((x) => `${x.layerLabel}: ${x.starName}`).join(' + ')}) thúc đẩy cơ hội mở rộng.`,
      });
    }

    if (kys.length >= 3) {
      tripleConvergences.push({
        id: `tam-ky-${p.palaceKey}-${year}-${safeMonth}`,
        kind: 'tam_ky',
        label: `Tam Kỵ trùng kích tại ${p.palaceName}`,
        polarity: 'hung',
        palaceKey: p.palaceKey,
        palaceName: p.palaceName,
        starName: kys[0].starName,
        layersInvolved: kys.map((x) => x.layerLabel),
        summaryVi: `Cung ${p.palaceName} chịu ${kys.length} tầng Hóa Kỵ chồng áp lực (${kys.map((x) => `${x.layerLabel}: ${x.starName}`).join(', ')}) — cần giữ kỷ luật phòng thủ cao.`,
      });
    } else if (kys.length === 2) {
      tripleConvergences.push({
        id: `song-tang-ky-${p.palaceKey}-${year}-${safeMonth}`,
        kind: 'song_tang_ky',
        label: `Kỵ chồng tầng tại ${p.palaceName}`,
        polarity: 'hung',
        palaceKey: p.palaceKey,
        palaceName: p.palaceName,
        starName: kys[0].starName,
        layersInvolved: kys.map((x) => x.layerLabel),
        summaryVi: `Cung ${p.palaceName} chịu 2 tầng Hóa Kỵ (${kys.map((x) => `${x.layerLabel}: ${x.starName}`).join(' + ')}) nhắc thận trọng trong quyết định lớn.`,
      });
    } else if (distinctLayers.length >= 3 && catCount >= 3) {
      tripleConvergences.push({
        id: `tam-hoa-${p.palaceKey}-${year}-${safeMonth}`,
        kind: 'tam_hoa_hoi',
        label: `Tam Tầng Cát Hóa tụ tại ${p.palaceName}`,
        polarity: 'cat',
        palaceKey: p.palaceKey,
        palaceName: p.palaceName,
        starName: list[0].starName,
        layersInvolved: distinctLayers,
        summaryVi: `Cung ${p.palaceName} hội đủ 3 tầng cát hóa (${list.map((x) => `${x.badgePrefix}${x.type.replace('Hóa ', '')}`).join(', ')}) — điểm sáng kích hoạt mạnh.`,
      });
    }
  }

  return {
    year,
    lunarMonth: safeMonth,
    entries,
    byPalace,
    tripleConvergences,
  };
}

/* ============================================================================
   3. MULTI-YEAR FORECAST (10+ CONSECUTIVE YEARS) & 10-DECADE LIFECYCLE
============================================================================ */

export type YearMilestoneTag =
  | 'Năm Vượng / Đột Phá'
  | 'Năm Chuyển Giao Đại Vận'
  | 'Năm Cần Phòng Thủ'
  | 'Ổn Định / Tích Lũy';

export interface MultiYearAxisScores {
  career: number;
  finance: number;
  love: number;
  health: number;
}

export interface MultiYearForecastPoint {
  year: number;
  yearPillarLabel: string;
  lunarAge: number;
  activeMajorPeriod: MajorPeriodInfo | null;
  isMajorPeriodTransition: boolean;
  luuThaiTuePalaceKey: PalaceKey;
  luuThaiTuePalaceName: string;
  tieuHanPalaceKey: PalaceKey;
  tieuHanPalaceName: string;
  axisScores: MultiYearAxisScores;
  overallScore: number;
  milestoneTag: YearMilestoneTag;
  highlightSummary: string;
  annualStarsCount: number;
  doubleStarsCount: number;
  tripleConvergencesCount: number;
  topDoubleStars: string[];
  annualStars: AnnualStarPlacement[];
  doubleStarResonances: DoubleStarResonance[];
  tripleConvergences: TripleStarConvergence[];
}

export interface MultiYearForecastReport {
  chartId: string;
  startYear: number;
  endYear: number;
  years: MultiYearForecastPoint[];
  peakYear: MultiYearForecastPoint;
  cautionYear: MultiYearForecastPoint;
  transitionYears: MultiYearForecastPoint[];
}

const GOOD_ANNUAL_STARS = new Set([
  'Lưu Lộc Tồn',
  'Lưu Thiên Khôi',
  'Lưu Thiên Việt',
  'Lưu Văn Xương',
  'Lưu Văn Khúc',
  'Lưu Hồng Loan',
  'Lưu Đào Hoa',
  'Lưu Hóa Lộc',
  'Lưu Hóa Quyền',
  'Lưu Hóa Khoa',
]);

const CAUTION_ANNUAL_STARS = new Set([
  'Lưu Kình Dương',
  'Lưu Đà La',
  'Lưu Hóa Kỵ',
  'Lưu Bạch Hổ',
  'Lưu Tang Môn',
  'Lưu Thiên Khốc',
  'Lưu Thiên Hư',
  'Lưu Tuế Phá',
  'Lưu Kiếp Sát',
  'Lưu Quan Phù',
]);

function computeAxisScoreForYear(
  yearChart: ZiWeiChart,
  analytics: ReturnType<typeof computeZiWeiDeepAnalytics>,
  palaceKeys: PalaceKey[],
  domainKey: 'career' | 'finance' | 'love' | 'health',
): number {
  let score = 62;
  const clusterSet = new Set<PalaceKey>(palaceKeys);

  // 1. Base natal structure on the primary palace of this axis
  const primary = yearChart.palaces.find((p) => p.palaceKey === palaceKeys[0]);
  if (primary) {
    const majors = primary.stars.filter((s) => s.category === 'chinh_tinh');
    for (const m of majors) {
      if (m.brightness === 'M') score += 5;
      else if (m.brightness === 'V') score += 4;
      else if (m.brightness === 'Đ') score += 2;
      else if (m.brightness === 'H') score -= 3;
    }
    if (primary.isVoChinhDieu && (primary.hasTuan || primary.hasTriet)) score += 3;
  }

  // 2. Active Đại Vận alignment
  const dvKey = yearChart.annualLayer.activeMajorPeriod?.palaceKey;
  if (dvKey && clusterSet.has(dvKey)) {
    score += 5;
  }
  // Đại Vận Tứ Hóa landing on this axis
  for (const p of yearChart.palaces) {
    if (!clusterSet.has(p.palaceKey)) continue;
    for (const mt of p.layeredMeta.majorTransformations) {
      if (mt.type === 'Hóa Lộc') score += 5;
      else if (mt.type === 'Hóa Quyền' || mt.type === 'Hóa Khoa') score += 3;
      else if (mt.type === 'Hóa Kỵ') score -= 6;
    }
  }

  // 3. Annual stars & Lưu Tứ Hóa on this axis
  for (const ann of analytics.annualStars) {
    if (!clusterSet.has(ann.palaceKey)) continue;
    const isPrimary = ann.palaceKey === palaceKeys[0];
    const mult = isPrimary ? 1.25 : 0.75;
    if (ann.name === 'Lưu Hóa Lộc' || ann.name === 'Lưu Lộc Tồn') score += 6 * mult;
    else if (GOOD_ANNUAL_STARS.has(ann.name)) score += 3.5 * mult;
    else if (ann.name === 'Lưu Hóa Kỵ') score -= 7 * mult;
    else if (CAUTION_ANNUAL_STARS.has(ann.name)) score -= 3.5 * mult;
    else if (ann.name === 'Lưu Thiên Mã' && (domainKey === 'career' || domainKey === 'finance')) {
      score += 2.5 * mult;
    }
  }

  // 4. Song Tinh resonances touching this axis
  for (const ds of analytics.doubleStarResonances) {
    if (!clusterSet.has(ds.activatedPalaceKey) && !clusterSet.has(ds.natalPalaceKey)) continue;
    if (ds.polarity === 'cat') score += 6;
    else if (ds.polarity === 'hung') score -= 6.5;
    else if (domainKey === 'career' && ds.pairName === 'Song Mã') score += 3;
  }

  // 5. Health-specific sensitivity to Lưu Bạch Hổ / Tang Môn / Kình Đà at Tật Ách or Mệnh
  if (domainKey === 'health') {
    const lttPalace = yearChart.palaces.find(
      (p) => p.branchIdx === yearChart.annualLayer.luuThaiTueBranchIdx,
    );
    if (lttPalace?.palaceKey === 'tat_ach') score -= 4;
  }

  return clampScore(score);
}

function computeSingleYearForecastPoint(
  baseChart: ZiWeiChart,
  year: number,
): MultiYearForecastPoint {
  const cacheKey = `${baseChart.chartId}|forecast|${year}`;
  const cached = forecastItemLru.get(cacheKey);
  if (cached) return cached;

  const yearChart = getOrComputeYearChart(baseChart, year, baseChart.annualLayer.targetLunarMonth);
  const analytics = yearChart.deepAnalytics ?? computeZiWeiDeepAnalytics(yearChart);
  const fourLayer = computeFourLayerTransformations(
    yearChart,
    year,
    yearChart.annualLayer.targetLunarMonth,
  );

  const lunarAge = yearChart.annualLayer.lunarAge;
  const activeMajorPeriod = yearChart.annualLayer.activeMajorPeriod;
  const isMajorPeriodTransition = Boolean(
    activeMajorPeriod && lunarAge === activeMajorPeriod.startAge,
  );

  const career = computeAxisScoreForYear(
    yearChart,
    analytics,
    ['quan_loc', 'menh', 'thien_di'],
    'career',
  );
  const finance = computeAxisScoreForYear(
    yearChart,
    analytics,
    ['tai_bach', 'huynh_de', 'dien_trach'],
    'finance',
  );
  const love = computeAxisScoreForYear(
    yearChart,
    analytics,
    ['phu_the', 'phuc_duc', 'tu_tuc'],
    'love',
  );
  const health = computeAxisScoreForYear(
    yearChart,
    analytics,
    ['tat_ach', 'menh', 'phuc_duc'],
    'health',
  );

  const overallScore = clampScore(
    career * 0.3 + finance * 0.28 + love * 0.22 + health * 0.2,
  );

  const catDoubles = analytics.doubleStarResonances.filter((d) => d.polarity === 'cat').length;
  const hungDoubles = analytics.doubleStarResonances.filter((d) => d.polarity === 'hung').length;
  const hasTamKy = fourLayer.tripleConvergences.some((t) => t.kind === 'tam_ky');

  let milestoneTag: YearMilestoneTag = 'Ổn Định / Tích Lũy';
  if (isMajorPeriodTransition) {
    milestoneTag = 'Năm Chuyển Giao Đại Vận';
  } else if (overallScore >= 72 || (overallScore >= 67 && catDoubles >= 2 && hungDoubles === 0)) {
    milestoneTag = 'Năm Vượng / Đột Phá';
  } else if (overallScore <= 52 || hasTamKy || hungDoubles >= 3) {
    milestoneTag = 'Năm Cần Phòng Thủ';
  }

  const luuThaiTuePalace =
    yearChart.palaces.find((p) => p.branchIdx === yearChart.annualLayer.luuThaiTueBranchIdx) ??
    yearChart.palaces[0];
  const tieuHanPalace =
    yearChart.palaces.find((p) => p.layeredMeta.isCurrentMinorLimit) ?? yearChart.palaces[0];

  const topDoubleStars = analytics.doubleStarResonances
    .slice(0, 4)
    .map((d) => `${d.pairName} (${d.activatedPalaceName})`);

  const strongestAxis = [
    { label: 'Sự nghiệp', score: career },
    { label: 'Tài chính', score: finance },
    { label: 'Tình cảm', score: love },
    { label: 'Sức khỏe', score: health },
  ].sort((a, b) => b.score - a.score)[0];

  const highlightSummary = isMajorPeriodTransition && activeMajorPeriod
    ? `Bước vào Đại Vận mới tại cung ${activeMajorPeriod.palaceName} (${activeMajorPeriod.startAge}–${activeMajorPeriod.endAge} tuổi); trục sáng nhất là ${strongestAxis.label} (${strongestAxis.score}đ).`
    : `Lưu Thái Tuế tại ${luuThaiTuePalace.palaceName}, Tiểu Vận tại ${tieuHanPalace.palaceName}; điểm sáng nhất ở ${strongestAxis.label} (${strongestAxis.score}đ).`;

  const point: MultiYearForecastPoint = {
    year,
    yearPillarLabel: yearChart.annualLayer.yearPillar.label,
    lunarAge,
    activeMajorPeriod,
    isMajorPeriodTransition,
    luuThaiTuePalaceKey: luuThaiTuePalace.palaceKey,
    luuThaiTuePalaceName: luuThaiTuePalace.palaceName,
    tieuHanPalaceKey: tieuHanPalace.palaceKey,
    tieuHanPalaceName: tieuHanPalace.palaceName,
    axisScores: { career, finance, love, health },
    overallScore,
    milestoneTag,
    highlightSummary,
    annualStarsCount: analytics.annualStars.length,
    doubleStarsCount: analytics.doubleStarResonances.length,
    tripleConvergencesCount: fourLayer.tripleConvergences.length,
    topDoubleStars,
    annualStars: analytics.annualStars,
    doubleStarResonances: analytics.doubleStarResonances,
    tripleConvergences: fourLayer.tripleConvergences,
  };

  forecastItemLru.set(cacheKey, point);
  return point;
}

/**
 * Pure multi-year scanner evaluating `count` consecutive years starting at `startYear`.
 * Defaults to the current Vietnam year when `startYear` is omitted.
 */
export function computeMultiYearForecast(
  chart: ZiWeiChart,
  startYear: number = resolveDefaultLunarViewDate().viewYear,
  count: number = 10,
): MultiYearForecastReport {
  const safeCount = Math.max(1, Math.min(50, Math.round(count)));
  const minYear = Math.max(1900, chart.lunarDate.year);
  const maxStart = Math.min(2100 - safeCount + 1, chart.lunarDate.year + 100);
  const safeStart = Math.max(minYear, Math.min(maxStart, Math.round(startYear)));

  const years: MultiYearForecastPoint[] = [];
  for (let i = 0; i < safeCount; i++) {
    const yr = safeStart + i;
    if (yr > 2100) break;
    years.push(computeSingleYearForecastPoint(chart, yr));
  }

  const sortedByScore = [...years].sort((a, b) => b.overallScore - a.overallScore);
  const peakYear = sortedByScore[0];
  const cautionYear = sortedByScore[sortedByScore.length - 1];
  const transitionYears = years.filter((y) => y.isMajorPeriodTransition);

  return {
    chartId: chart.chartId,
    startYear: years[0]?.year ?? safeStart,
    endYear: years[years.length - 1]?.year ?? safeStart,
    years,
    peakYear,
    cautionYear,
    transitionYears,
  };
}

/* ============================================================================
   4. 10-DECADE LIFECYCLE FORECAST (TỔNG QUAN 10 ĐẠI VẬN CẢ ĐỜI)
============================================================================ */

export interface DecadeLifecyclePoint {
  index: number;
  palaceKey: PalaceKey;
  palaceName: string;
  stemBranch: string;
  startAge: number;
  endAge: number;
  startYear: number;
  endYear: number;
  score: number;
  tierLabel: 'Đại Vận Vượng Phát' | 'Đại Vận Khá Thuận' | 'Đại Vận Ổn Định' | 'Đại Vận Tôi Luyện';
  majorStars: string[];
  summaryVi: string;
  isCurrentDecade: boolean;
}

export function computeDecadeLifecycleForecast(chart: ZiWeiChart): DecadeLifecyclePoint[] {
  const currentAge = chart.annualLayer.lunarAge;
  const birthLunarYear = chart.lunarDate.year;

  return chart.majorPeriods.slice(0, 10).map((mp, idx) => {
    const palace = chart.palaces.find((p) => p.palaceKey === mp.palaceKey) ?? chart.palaces[0];
    let score = 60;

    const majors = palace.stars.filter((s) => s.category === 'chinh_tinh');
    for (const m of majors) {
      if (m.brightness === 'M') score += 9;
      else if (m.brightness === 'V') score += 7;
      else if (m.brightness === 'Đ') score += 4;
      else if (m.brightness === 'H') score -= 6;
    }
    if (palace.isVoChinhDieu) {
      score += palace.hasTuan || palace.hasTriet ? 5 : -2;
    }

    const lucCatCount = palace.stars.filter(
      (s) => s.category === 'luc_cat' || s.name === 'Lộc Tồn',
    ).length;
    const lucSatCount = palace.stars.filter((s) => s.category === 'luc_sat').length;
    score += lucCatCount * 4.5 - lucSatCount * 4.5;

    for (const tr of palace.layeredMeta.natalTransformations) {
      if (tr.type === 'Hóa Lộc') score += 6;
      else if (tr.type === 'Hóa Quyền' || tr.type === 'Hóa Khoa') score += 4;
      else if (tr.type === 'Hóa Kỵ') score -= 6;
    }

    if (palace.hasTuan || palace.hasTriet) {
      const hasBrightMajor = majors.some((m) => m.brightness === 'M' || m.brightness === 'V');
      if (hasBrightMajor) score -= 4;
      else if (lucSatCount >= 2) score += 4;
    }

    const csGroup = palace.layeredMeta.changShengStage.energyGroup;
    if (csGroup === 'Thịnh vượng') score += 4;
    else if (csGroup === 'Khởi sinh') score += 2;
    else if (csGroup === 'Thu liễm') score -= 2;

    const finalScore = clampScore(score);
    const tierLabel: DecadeLifecyclePoint['tierLabel'] =
      finalScore >= 76
        ? 'Đại Vận Vượng Phát'
        : finalScore >= 64
          ? 'Đại Vận Khá Thuận'
          : finalScore >= 52
            ? 'Đại Vận Ổn Định'
            : 'Đại Vận Tôi Luyện';

    const startYear = birthLunarYear + mp.startAge - 1;
    const endYear = birthLunarYear + mp.endAge - 1;
    const majorLabels =
      majors.length > 0
        ? majors.map((m) => `${m.name}${m.brightness ? `(${m.brightness})` : ''}`)
        : ['Vô Chính Diệu'];

    return {
      index: idx + 1,
      palaceKey: mp.palaceKey,
      palaceName: mp.palaceName,
      stemBranch: `${mp.stem} ${mp.branch}`,
      startAge: mp.startAge,
      endAge: mp.endAge,
      startYear,
      endYear,
      score: finalScore,
      tierLabel,
      majorStars: majorLabels,
      summaryVi: `Cung ${mp.palaceName} (${mp.stem} ${mp.branch}) · ${majorLabels.join(' – ')} · đất ${palace.layeredMeta.changShengStage.name}.`,
      isCurrentDecade: currentAge >= mp.startAge && currentAge <= mp.endAge,
    };
  });
}

/**
 * Returns valid year options across the native's full lifespan (`birthYear` → `birthYear + 100`, clamped to 1900–2100).
 */
export function getLifespanYearBounds(chart: ZiWeiChart): { minYear: number; maxYear: number } {
  const minYear = Math.max(1900, chart.lunarDate.year);
  const maxYear = Math.min(2100, chart.lunarDate.year + 100);
  return { minYear, maxYear };
}

export function getVietnamCurrentYearMonth(): { viewYear: number; viewLunarMonth: number } {
  return resolveDefaultLunarViewDate();
}

export function getYearCanChiLabel(year: number): string {
  return getYearPillar(year).label;
}

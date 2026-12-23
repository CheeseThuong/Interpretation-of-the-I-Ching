/**
 * Bát Tự (Tứ Trụ / Tử Bình) Deterministic Calculation Engine (Phase 09 — Section 19).
 *
 * Explicitly separates:
 * - Direct astronomical & sexagenary calculations (4 Pillars via 24 Solar Terms, Tàng Can, Thập Thần, Khởi Vận, Đại Vận, Lưu Niên)
 * - Methodological assessments (Vượng Suy Nhật Chủ theo Đắc Lệnh / Đắc Địa / Đắc Thế, Điều Hậu, Hỷ/Dụng/Kỵ Thần tham khảo)
 *
 * Never determines Dụng Thần merely by counting Five Element occurrences!
 */

import type { FiveElement } from '../../types/index.js';
import {
  buildPillar,
  computeBaZiPillarsFromUtc,
  computeSolarTime,
  findSolarLongitudeCrossing,
  getYearPillar,
  jdFromDate,
  julianDateFromUtcMs,
  lunarToSolar,
  resolveLocalWallClock,
  type BranchName,
  type SexagenaryPillar,
  type TimeStandard,
} from '../calendar/index.js';
import {
  BRANCH_CLASH_PAIRS,
  BRANCH_HARM_PAIRS,
  BRANCH_PUNISHMENT_GROUPS,
  BRANCH_SIX_HARMONY_PAIRS,
  HIDDEN_STEMS_BY_BRANCH,
  computeTenGod,
  getElementControlledBy,
  getElementControlling,
  getElementGeneratedBy,
  getElementGenerating,
  type TenGodName,
} from './constants.js';

export interface BaZiInput {
  gender: 'male' | 'female';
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
  timeStandard?: TimeStandard;
  targetYear?: number;
}

export interface BaZiPillarDetail {
  position: 'year' | 'month' | 'day' | 'hour';
  labelVi: string;
  pillar: SexagenaryPillar;
  stemTenGod: TenGodName | 'Nhật Chủ';
  hiddenStems: Array<{
    stem: string;
    role: 'Bản khí' | 'Trung khí' | 'Dư khí';
    tenGod: TenGodName;
  }>;
}

export interface BaZiLuckCycle {
  index: number;
  pillar: SexagenaryPillar;
  stemTenGod: TenGodName;
  startAge: number;
  endAge: number;
  startYear: number;
  endYear: number;
}

export interface BaZiChartResult {
  engineVersion: string;
  solarDate: { year: number; month: number; day: number; hour: number; minute: number };
  currentSolarTerm: string;
  solarLongitudeDeg: number;
  pillars: {
    year: BaZiPillarDetail;
    month: BaZiPillarDetail;
    day: BaZiPillarDetail;
    hour: BaZiPillarDetail;
  };
  dayMaster: {
    stem: string;
    element: FiveElement;
    polarity: 'Dương' | 'Âm';
  };
  /** Counts of visible stems + branches (informational only; NOT used alone for Dụng Thần) */
  elementDistribution: Record<FiveElement, number>;
  branchInteractions: {
    harmonies: string[];
    clashes: string[];
    harms: string[];
    punishments: string[];
  };
  /** Methodological assessment (separated from direct calculations) */
  strengthAssessment: {
    dacLenh: boolean;
    dacDia: boolean;
    dacThe: boolean;
    verdict: 'Thân Vượng' | 'Thân Trung Hòa' | 'Thân Nhược';
    rationale: string;
    climateNote: string;
    favorableElementsHint: FiveElement[];
    cautionElementsHint: FiveElement[];
    methodNote: string;
  };
  luckDirection: 'Thuận hành' | 'Nghịch hành';
  luckStartAge: number;
  luckStartDetail: string;
  luckCycles: BaZiLuckCycle[];
  annualPillar: {
    year: number;
    pillar: SexagenaryPillar;
    stemTenGod: TenGodName;
    activeLuckCycle: BaZiLuckCycle | null;
  };
}

export function calculateBaZiChart(input: BaZiInput): BaZiChartResult {
  // 1. Resolve solar date & optional True Solar Time
  let sYear = input.year;
  let sMonth = input.month;
  let sDay = input.day;
  let sHour = input.hour;
  let sMinute = input.minute;

  if (input.calendarType === 'lunar') {
    const conv = lunarToSolar(input.day, input.month, input.year, Boolean(input.isLeapMonth));
    if (!conv) throw new RangeError('Ngày âm lịch không hợp lệ cho tính toán Bát Tự.');
    sYear = conv.year;
    sMonth = conv.month;
    sDay = conv.day;
  }

  const timeZone = input.timeZone || 'Asia/Ho_Chi_Minh';
  let utcMs: number;
  if (input.timeStandard && input.timeStandard !== 'local_clock' && typeof input.longitude === 'number') {
    const st = computeSolarTime({
      year: sYear,
      month: sMonth,
      day: sDay,
      hour: sHour,
      minute: sMinute,
      latitude: input.latitude,
      longitude: input.longitude,
      timeZone,
      standard: input.timeStandard,
    });
    sYear = st.effectiveTime.year;
    sMonth = st.effectiveTime.month;
    sDay = st.effectiveTime.day;
    sHour = st.effectiveTime.hour;
    sMinute = st.effectiveTime.minute;
    utcMs = st.utcMs;
  } else {
    utcMs = resolveLocalWallClock({
      year: sYear,
      month: sMonth,
      day: sDay,
      hour: sHour,
      minute: sMinute,
      timeZone,
    }).utcMs;
  }

  // 2. Exact Four Pillars via 24 Solar Terms
  const raw = computeBaZiPillarsFromUtc({
    utcMs,
    localSolarYear: sYear,
    localSolarMonth: sMonth,
    localSolarDay: sDay,
    localHour: sHour,
  });

  const dmIdx = raw.day.stemIdx;
  const dmEl = raw.day.stemElement;

  const wrapPillar = (
    position: BaZiPillarDetail['position'],
    labelVi: string,
    pillar: SexagenaryPillar,
  ): BaZiPillarDetail => ({
    position,
    labelVi,
    pillar,
    stemTenGod: position === 'day' ? 'Nhật Chủ' : computeTenGod(dmIdx, pillar.stemIdx),
    hiddenStems: HIDDEN_STEMS_BY_BRANCH[pillar.branch].map((h) => ({
      stem: h.stem,
      role: h.role,
      tenGod: computeTenGod(dmIdx, h.stemIdx),
    })),
  });

  const pillars = {
    year: wrapPillar('year', 'Trụ Năm', raw.year),
    month: wrapPillar('month', 'Trụ Tháng', raw.month),
    day: wrapPillar('day', 'Trụ Ngày', raw.day),
    hour: wrapPillar('hour', 'Trụ Giờ', raw.hour),
  };

  // 3. Visible element distribution (informational)
  const elementDistribution: Record<FiveElement, number> = {
    Kim: 0, Mộc: 0, Thủy: 0, Hỏa: 0, Thổ: 0,
  };
  for (const p of [raw.year, raw.month, raw.day, raw.hour]) {
    elementDistribution[p.stemElement] += 1;
    elementDistribution[p.branchElement] += 1;
  }

  // 4. Branch interactions (Hợp, Xung, Hại, Hình)
  const branches: BranchName[] = [raw.year.branch, raw.month.branch, raw.day.branch, raw.hour.branch];
  const branchSet = new Set(branches);
  const harmonies = BRANCH_SIX_HARMONY_PAIRS.filter(
    ([a, b]) => branchSet.has(a) && branchSet.has(b),
  ).map(([a, b, el]) => `Lục hợp ${a} – ${b} (hóa ${el})`);
  const clashes = BRANCH_CLASH_PAIRS.filter(([a, b]) => branchSet.has(a) && branchSet.has(b)).map(
    ([a, b]) => `Lục xung ${a} – ${b}`,
  );
  const harms = BRANCH_HARM_PAIRS.filter(([a, b]) => branchSet.has(a) && branchSet.has(b)).map(
    ([a, b]) => `Lục hại ${a} – ${b}`,
  );
  const punishments = BRANCH_PUNISHMENT_GROUPS.filter(
    (g) => g.branches.filter((b) => branchSet.has(b)).length >= 2,
  ).map((g) => g.label);

  // 5. Vượng Suy Nhật Chủ (Đắc Lệnh / Đắc Địa / Đắc Thế — KHÔNG đếm số lượng đơn thuần)
  const resourceEl = getElementGenerating(dmEl); // Ấn tinh
  const outputEl = getElementGeneratedBy(dmEl);  // Thực Thương
  const wealthEl = getElementControlledBy(dmEl); // Tài tinh
  const powerEl = getElementControlling(dmEl);   // Quan Sát

  const monthEl = raw.month.branchElement;
  const dacLenh = monthEl === dmEl || monthEl === resourceEl;

  // Đắc địa: có thông căn ở chi Ngày/Giờ/Năm (Tàng Can chứa hành đồng bản thể hoặc Ấn)
  const rootedBranches = [raw.year.branch, raw.day.branch, raw.hour.branch].filter((b) =>
    HIDDEN_STEMS_BY_BRANCH[b].some((h) => {
      const tg = computeTenGod(dmIdx, h.stemIdx);
      return tg === 'Tỷ Kiên' || tg === 'Kiếp Tài' || tg === 'Chính Ấn' || tg === 'Thiên Ấn';
    }),
  );
  const dacDia = rootedBranches.length >= 2;

  // Đắc thế: các Thiên Can khác (Năm, Tháng, Giờ) có Tỷ/Kiếp hoặc Ấn thấu trợ
  const supportiveStems = [raw.year.stemElement, raw.month.stemElement, raw.hour.stemElement].filter(
    (el) => el === dmEl || el === resourceEl,
  );
  const dacThe = supportiveStems.length >= 2;

  const strengthCount = [dacLenh, dacDia, dacThe].filter(Boolean).length;
  const verdict: BaZiChartResult['strengthAssessment']['verdict'] =
    dacLenh && strengthCount >= 2
      ? 'Thân Vượng'
      : !dacLenh && strengthCount === 0
        ? 'Thân Nhược'
        : strengthCount >= 2
          ? 'Thân Vượng'
          : strengthCount === 1
            ? 'Thân Trung Hòa'
            : 'Thân Nhược';

  const isColdSeason = raw.month.branch === 'Hợi' || raw.month.branch === 'Tý' || raw.month.branch === 'Sửu';
  const isHotSeason = raw.month.branch === 'Tỵ' || raw.month.branch === 'Ngọ' || raw.month.branch === 'Mùi';
  const climateNote = isColdSeason
    ? `Sinh mùa Đông (tháng ${raw.month.branch}), theo phép Điều Hậu thường cần hành Hỏa ấm áp điều tiết hàn khí.`
    : isHotSeason
      ? `Sinh mùa Hạ (tháng ${raw.month.branch}), theo phép Điều Hậu thường cần hành Thủy nhuận trạch điều tiết táo nhiệt.`
      : `Sinh mùa Xuân/Thu hoặc giao mùa (tháng ${raw.month.branch}), khí hậu ôn hòa hơn, xét cân bằng theo tổ hợp toàn cục.`;

  const favorableElementsHint: FiveElement[] =
    verdict === 'Thân Vượng'
      ? [outputEl, wealthEl, powerEl]
      : verdict === 'Thân Nhược'
        ? [resourceEl, dmEl]
        : isColdSeason
          ? ['Hỏa', resourceEl]
          : isHotSeason
            ? ['Thủy', outputEl]
            : [resourceEl, outputEl];
  const cautionElementsHint: FiveElement[] =
    verdict === 'Thân Vượng' ? [dmEl, resourceEl] : [powerEl, wealthEl];

  // 6. Khởi Vận & Đại Vận (exact distance to next/prev Tiết Khí: 3 days = 1 year)
  const isYangYear = raw.year.stemIdx % 2 === 0;
  const isForward =
    (isYangYear && input.gender === 'male') || (!isYangYear && input.gender === 'female');
  const jdBirth = julianDateFromUtcMs(utcMs);
  const currentLon = raw.solarLongitudeDeg;

  // 12 Tiết Khí longitudes: 315, 345, 15, 45, ..., 285 (all ≡ 15 mod 30)
  const shifted = (currentLon - 15 + 360) % 360;
  const prevTermLon = (Math.floor(shifted / 30) * 30 + 15) % 360;
  const nextTermLon = (prevTermLon + 30) % 360;

  let daysToBoundary: number;
  try {
    if (isForward) {
      const nextJd = findSolarLongitudeCrossing(nextTermLon, jdBirth - 0.5);
      daysToBoundary = Math.max(0.5, nextJd - jdBirth);
    } else {
      const prevJd = findSolarLongitudeCrossing(prevTermLon, jdFromDate(sDay, sMonth, sYear) - 35);
      daysToBoundary = Math.max(0.5, jdBirth - prevJd);
    }
  } catch {
    daysToBoundary = 15;
  }

  const luckStartAge = Math.max(1, Math.round(daysToBoundary / 3));
  const luckCycles: BaZiLuckCycle[] = [];
  for (let i = 1; i <= 8; i++) {
    const step = isForward ? i : -i;
    const lp = buildPillar(raw.month.stemIdx + step, raw.month.branchIdx + step);
    const startAge = luckStartAge + (i - 1) * 10;
    const endAge = startAge + 9;
    luckCycles.push({
      index: i,
      pillar: lp,
      stemTenGod: computeTenGod(dmIdx, lp.stemIdx),
      startAge,
      endAge,
      startYear: sYear + startAge,
      endYear: sYear + endAge,
    });
  }

  const targetYear = input.targetYear ?? new Date().getFullYear();
  const annualPillar = getYearPillar(targetYear);
  const ageNow = Math.max(0, targetYear - sYear);
  const activeLuckCycle =
    luckCycles.find((lc) => ageNow >= lc.startAge && ageNow <= lc.endAge) ?? null;

  return {
    engineVersion: '1.0.0-bazi-solar',
    solarDate: { year: sYear, month: sMonth, day: sDay, hour: sHour, minute: sMinute },
    currentSolarTerm: raw.currentSolarTerm,
    solarLongitudeDeg: raw.solarLongitudeDeg,
    pillars,
    dayMaster: {
      stem: raw.day.stem,
      element: dmEl,
      polarity: raw.day.polarity,
    },
    elementDistribution,
    branchInteractions: { harmonies, clashes, harms, punishments },
    strengthAssessment: {
      dacLenh,
      dacDia,
      dacThe,
      verdict,
      rationale: `Nhật Chủ ${raw.day.stem} (${dmEl}): ${dacLenh ? 'Đắc Lệnh' : 'Thất Lệnh'} tại tháng ${raw.month.branch} (${monthEl}); ${dacDia ? 'Đắc Địa' : 'Ít thông căn'} (${rootedBranches.length}/3 chi có căn trợ); ${dacThe ? 'Đắc Thế' : 'Ít can trợ'} (${supportiveStems.length}/3 can sinh trợ). Đánh giá sơ bộ: ${verdict}.`,
      climateNote,
      favorableElementsHint: Array.from(new Set(favorableElementsHint)),
      cautionElementsHint: Array.from(new Set(cautionElementsHint)),
      methodNote:
        'Đánh giá Vượng Suy & Dụng Thần theo phương pháp Đắc Lệnh / Đắc Địa / Đắc Thế + Điều Hậu (không đếm số lượng Ngũ Hành máy móc); mang tính tham khảo học thuật, có thể thay đổi ở các cách cục đặc biệt (Tòng cách, Hóa khí cách).',
    },
    luckDirection: isForward ? 'Thuận hành' : 'Nghịch hành',
    luckStartAge,
    luckStartDetail: `${isForward ? 'Thuận' : 'Nghịch'} tính ${daysToBoundary.toFixed(1)} ngày tới tiết khí mốc → khởi Đại Vận khoảng ${luckStartAge} tuổi dương.`,
    luckCycles,
    annualPillar: {
      year: targetYear,
      pillar: annualPillar,
      stemTenGod: computeTenGod(dmIdx, annualPillar.stemIdx),
      activeLuckCycle,
    },
  };
}

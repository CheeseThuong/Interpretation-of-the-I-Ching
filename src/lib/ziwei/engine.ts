/**
 * Tử Vi Đẩu Số Deterministic Calculation Engine (`nam_phai_vn_v1`).
 *
 * Pure TypeScript, zero LLM calls, 100% reproducible:
 * Same input + ruleProfile + engineVersion => identical chart & calculationTrace.
 */

import {
  BRANCHES,
  BRANCH_ELEMENTS,
  STEMS,
  buildPillar,
  computeSolarTime,
  computeZiWeiPillars,
  getYearPillar,
  hourToBranchIndex,
  lunarToSolar,
  solarToLunar,
  type LunarDate,
  type SolarDate,
  type SolarTimeBreakdown,
} from '../calendar';
import {
  BAC_SI_RING,
  CUC_BY_ELEMENT,
  KHOI_VIET_BY_STEM,
  LOC_TON_BY_STEM,
  MAJOR_STAR_BRIGHTNESS,
  MAJOR_STAR_ELEMENTS,
  MENH_CHU_BY_BRANCH,
  NAM_PHAI_VN_PROFILE,
  PALACE_SEQUENCE,
  THAI_TUE_RING,
  THAN_CHU_BY_YEAR_BRANCH,
  TRANG_SINH_RING,
  TRANG_SINH_START_BY_CUC,
  TRANSFORMATION_TYPES,
  TRIET_BY_STEM,
  TU_HOA_BY_STEM,
  ZIWEI_ENGINE_VERSION,
  describeElementRelation,
} from './constants';
import { evaluateZiWeiPatterns } from './patterns';
import {
  buildChartKnowledgeGraph,
  getFlankingBranches,
  getOppositeBranch,
  getSixHarmonyBranch,
  getTrineBranches,
} from './relationships';
import type {
  AnnualLayerInfo,
  CalculationTraceStep,
  MajorPeriodInfo,
  PalaceData,
  PlacedStar,
  StarCategory,
  ZiWeiChart,
  ZiWeiChartInput,
} from './types';
import type { FiveElement } from '../../types';

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

/**
 * Canonical Tử Vi star branch index from lunarDay (1..30) and cucNumber (2..6).
 */
export function computeZiWeiBranchIndex(lunarDay: number, cucNumber: 2 | 3 | 4 | 5 | 6): number {
  const r = lunarDay % cucNumber;
  if (r === 0) {
    const q = lunarDay / cucNumber;
    return mod12(2 + q - 1);
  }
  const add = cucNumber - r;
  const q = (lunarDay + add) / cucNumber;
  const base = 2 + q - 1;
  return add % 2 === 0 ? mod12(base + add) : mod12(base - add);
}

/**
 * Tuần Trung Không Vong pair of Earthly Branches from Year Stem & Year Branch.
 */
export function computeTuanBranches(yearStemIdx: number, yearBranchIdx: number): [number, number] {
  // Start of the 10-day/year Giáp tuần: branch = (yearBranchIdx - yearStemIdx) mod 12
  const tuanStartBranch = mod12(yearBranchIdx - yearStemIdx);
  return [mod12(tuanStartBranch + 10), mod12(tuanStartBranch + 11)];
}

/**
 * Hỏa Tinh & Linh Tinh start branch (at hour Tý) by Year Branch Tam Hợp group.
 */
function getHoaLinhStart(yearBranchIdx: number): { hoaStart: number; linhStart: number } {
  // Dần(2)-Ngọ(6)-Tuất(10) -> Sửu(1), Mão(3)
  if (yearBranchIdx === 2 || yearBranchIdx === 6 || yearBranchIdx === 10) {
    return { hoaStart: 1, linhStart: 3 };
  }
  // Thân(8)-Tý(0)-Thìn(4) -> Dần(2), Tuất(10)
  if (yearBranchIdx === 8 || yearBranchIdx === 0 || yearBranchIdx === 4) {
    return { hoaStart: 2, linhStart: 10 };
  }
  // Tỵ(5)-Dậu(9)-Sửu(1) -> Mão(3), Tuất(10)
  if (yearBranchIdx === 5 || yearBranchIdx === 9 || yearBranchIdx === 1) {
    return { hoaStart: 3, linhStart: 10 };
  }
  // Hợi(11)-Mão(3)-Mùi(7) -> Dậu(9), Tuất(10)
  return { hoaStart: 9, linhStart: 10 };
}

/** Thiên Mã by Year Branch Tam Hợp group. */
function getThienMaBranch(yearBranchIdx: number): number {
  if (yearBranchIdx === 2 || yearBranchIdx === 6 || yearBranchIdx === 10) return 8; // Thân
  if (yearBranchIdx === 8 || yearBranchIdx === 0 || yearBranchIdx === 4) return 2; // Dần
  if (yearBranchIdx === 5 || yearBranchIdx === 9 || yearBranchIdx === 1) return 11; // Hợi
  return 5; // Tỵ
}

function makeFingerprint(input: ZiWeiChartInput, lunar: LunarDate, effHour: number): string {
  return [
    NAM_PHAI_VN_PROFILE.schoolId,
    ZIWEI_ENGINE_VERSION,
    input.gender,
    `${lunar.year}-${lunar.month}-${lunar.day}${lunar.isLeap ? 'L' : ''}`,
    `H${hourToBranchIndex(effHour)}`,
    input.timeStandard,
    input.ziHourRule ?? 'early_zi_next_day',
  ].join('|');
}

export function calculateZiWeiChart(input: ZiWeiChartInput): ZiWeiChart {
  const trace: CalculationTraceStep[] = [];
  const profile = NAM_PHAI_VN_PROFILE;

  // 1. Resolve Solar & Lunar dates + optional True Solar Time
  let solarDate: SolarDate;
  let lunarDate: LunarDate;
  let solarTime: SolarTimeBreakdown | null = null;
  let effectiveHour = input.hour;

  if (input.calendarType === 'solar') {
    if (
      input.timeStandard !== 'local_clock' &&
      typeof input.longitude === 'number' &&
      input.timeZone
    ) {
      solarTime = computeSolarTime({
        year: input.year,
        month: input.month,
        day: input.day,
        hour: input.hour,
        minute: input.minute,
        latitude: input.latitude,
        longitude: input.longitude,
        timeZone: input.timeZone,
        standard: input.timeStandard,
      });
      const eff = solarTime.effectiveTime;
      effectiveHour = eff.hour;
      lunarDate = solarToLunar(eff.day, eff.month, eff.year);
      solarDate = { day: eff.day, month: eff.month, year: eff.year, jdn: lunarDate.jdn };
      trace.push({
        stepId: 'step_solar_time',
        ruleId: 'CAL_TRUE_SOLAR_TIME',
        label: 'Hiệu chỉnh giờ Mặt Trời',
        result: `${String(eff.hour).padStart(2, '0')}:${String(eff.minute).padStart(2, '0')} (Giờ ${solarTime.effectiveBranch})`,
        detail: `Tổng hiệu chỉnh ${solarTime.totalCorrectionMinutes} phút (kinh độ ${solarTime.longitudeCorrectionMinutes}p, EoT ${solarTime.equationOfTimeMinutes}p).`,
      });
    } else {
      lunarDate = solarToLunar(input.day, input.month, input.year);
      solarDate = { day: input.day, month: input.month, year: input.year, jdn: lunarDate.jdn };
    }
  } else {
    const converted = lunarToSolar(input.day, input.month, input.year, Boolean(input.isLeapMonth));
    if (!converted) {
      throw new RangeError(
        `Ngày âm lịch không hợp lệ: ${input.day}/${input.month}${input.isLeapMonth ? ' (nhuận)' : ''}/${input.year}`,
      );
    }
    solarDate = converted;
    lunarDate = solarToLunar(converted.day, converted.month, converted.year);
  }

  // 2. Sexagenary Pillars (Tử Vi convention: year from lunarYear, month from lunarMonth)
  const pillars = computeZiWeiPillars({
    lunarYear: lunarDate.year,
    lunarMonth: lunarDate.month,
    solarJdn: solarDate.jdn,
    hour: effectiveHour,
    ziHourRule: input.ziHourRule,
  });

  const hourBranchIdx = pillars.hour.branchIdx;
  const yearStemIdx = pillars.year.stemIdx;
  const yearBranchIdx = pillars.year.branchIdx;
  const isYangYear = yearStemIdx % 2 === 0;
  const yinYangGender: ZiWeiChart['yinYangGender'] =
    isYangYear && input.gender === 'male'
      ? 'Dương Nam'
      : !isYangYear && input.gender === 'male'
        ? 'Âm Nam'
        : isYangYear
          ? 'Dương Nữ'
          : 'Âm Nữ';
  const isClockwiseMajorPeriod =
    yinYangGender === 'Dương Nam' || yinYangGender === 'Âm Nữ';

  trace.push({
    stepId: 'step_pillars',
    ruleId: 'CAL_ZIWEI_CAN_CHI',
    label: 'Can Chi năm sinh & Âm Dương',
    result: `${pillars.year.label} · ${yinYangGender} · ${pillars.year.napAm.name}`,
    detail: `Âm lịch ${lunarDate.day}/${lunarDate.month}${lunarDate.isLeap ? ' (nhuận)' : ''}/${lunarDate.year}, giờ ${pillars.hour.branch}.`,
  });

  // 3. An Mệnh & An Thân
  const menhBranchIdx = mod12(2 + (lunarDate.month - 1) - hourBranchIdx);
  const thanBranchIdx = mod12(2 + (lunarDate.month - 1) + hourBranchIdx);

  trace.push({
    stepId: 'step_menh_than',
    ruleId: 'ZW_AN_MENH_THAN',
    label: 'An Mệnh & An Thân',
    result: `Mệnh tại ${BRANCHES[menhBranchIdx]}, Thân tại ${BRANCHES[thanBranchIdx]}`,
    detail: `Từ cung Dần thuận đến tháng ${lunarDate.month}, nghịch đến giờ ${BRANCHES[hourBranchIdx]} được Mệnh; thuận đến giờ ${BRANCHES[hourBranchIdx]} được Thân.`,
  });

  // 4. Palace stems via Ngũ Hổ Độn & Ngũ Hành Cục
  const danStemIdx = ((yearStemIdx % 5) * 2 + 2) % 10;
  const getPalaceStemIdx = (branchIdx: number) => (danStemIdx + mod12(branchIdx - 2)) % 10;
  const menhStemIdx = getPalaceStemIdx(menhBranchIdx);
  const menhPillar = buildPillar(menhStemIdx, menhBranchIdx);
  const cucBase = CUC_BY_ELEMENT[menhPillar.napAm.element];
  const cuc = {
    number: cucBase.number,
    name: cucBase.name,
    element: menhPillar.napAm.element,
    ruleId: 'ZW_NGU_HANH_CUC',
  };

  trace.push({
    stepId: 'step_cuc',
    ruleId: 'ZW_NGU_HANH_CUC',
    label: 'Ngũ Hành Cục',
    result: `${cuc.name} (Can Chi cung Mệnh: ${menhPillar.label} — ${menhPillar.napAm.name})`,
    detail: describeElementRelation(pillars.year.napAm.element, cuc.element),
  });

  // 5. Tuần & Triệt
  const tuanBranches = computeTuanBranches(yearStemIdx, yearBranchIdx);
  const trietBranches = TRIET_BY_STEM[yearStemIdx % 5];

  // 6. Prepare star buckets per Earthly Branch (0..11)
  const starsByBranch: PlacedStar[][] = Array.from({ length: 12 }, () => []);
  const addStar = (
    branchIdx: number,
    name: string,
    category: StarCategory,
    element: FiveElement,
    ruleId: string,
    brightness: PlacedStar['brightness'] = null,
    temporalLayer: PlacedStar['temporalLayer'] = 'natal',
  ) => {
    const b = mod12(branchIdx);
    starsByBranch[b].push({
      id: `${temporalLayer}:${name}:${b}`,
      name,
      category,
      element,
      brightness,
      temporalLayer,
      transformations: [],
      ruleId,
    });
  };

  // 6a. 14 Chính Tinh
  const ziweiIdx = computeZiWeiBranchIndex(lunarDate.day, cuc.number);
  const tianfuIdx = mod12(4 - ziweiIdx);

  const ziweiGroup: Array<[string, number]> = [
    ['Tử Vi', ziweiIdx],
    ['Thiên Cơ', mod12(ziweiIdx - 1)],
    ['Thái Dương', mod12(ziweiIdx - 3)],
    ['Vũ Khúc', mod12(ziweiIdx - 4)],
    ['Thiên Đồng', mod12(ziweiIdx - 5)],
    ['Liêm Trinh', mod12(ziweiIdx - 8)],
  ];
  const tianfuGroup: Array<[string, number]> = [
    ['Thiên Phủ', tianfuIdx],
    ['Thái Âm', mod12(tianfuIdx + 1)],
    ['Tham Lang', mod12(tianfuIdx + 2)],
    ['Cự Môn', mod12(tianfuIdx + 3)],
    ['Thiên Tướng', mod12(tianfuIdx + 4)],
    ['Thiên Lương', mod12(tianfuIdx + 5)],
    ['Thất Sát', mod12(tianfuIdx + 6)],
    ['Phá Quân', mod12(tianfuIdx + 10)],
  ];

  for (const [name, bIdx] of [...ziweiGroup, ...tianfuGroup]) {
    addStar(
      bIdx,
      name,
      'chinh_tinh',
      MAJOR_STAR_ELEMENTS[name],
      'ZW_14_CHINH_TINH',
      MAJOR_STAR_BRIGHTNESS[name]?.[bIdx] ?? null,
    );
  }

  trace.push({
    stepId: 'step_14_stars',
    ruleId: 'ZW_14_CHINH_TINH',
    label: 'An 14 Chính Tinh',
    result: `Tử Vi tại ${BRANCHES[ziweiIdx]}, Thiên Phủ tại ${BRANCHES[tianfuIdx]}`,
    detail: `Ngày âm ${lunarDate.day}, ${cuc.name} -> Tử Vi (${BRANCHES[ziweiIdx]}) đi nghịch; Thiên Phủ (${BRANCHES[tianfuIdx]}) đối xứng trục Dần–Thân đi thuận.`,
  });

  // 6b. Lục Cát (Tả Phụ, Hữu Bật, Văn Xương, Văn Khúc, Thiên Khôi, Thiên Việt)
  addStar(mod12(4 + (lunarDate.month - 1)), 'Tả Phụ', 'luc_cat', 'Thổ', 'ZW_TA_HUU');
  addStar(mod12(10 - (lunarDate.month - 1)), 'Hữu Bật', 'luc_cat', 'Thủy', 'ZW_TA_HUU');
  addStar(mod12(10 - hourBranchIdx), 'Văn Xương', 'luc_cat', 'Kim', 'ZW_XUONG_KHUC');
  addStar(mod12(4 + hourBranchIdx), 'Văn Khúc', 'luc_cat', 'Thủy', 'ZW_XUONG_KHUC');
  const [khoiIdx, vietIdx] = KHOI_VIET_BY_STEM[yearStemIdx];
  addStar(khoiIdx, 'Thiên Khôi', 'luc_cat', 'Hỏa', 'ZW_KHOI_VIET');
  addStar(vietIdx, 'Thiên Việt', 'luc_cat', 'Hỏa', 'ZW_KHOI_VIET');

  // 6c. Lộc Tồn, Thiên Mã, Kình Dương, Đà La
  const locTonIdx = LOC_TON_BY_STEM[yearStemIdx];
  addStar(locTonIdx, 'Lộc Tồn', 'loc_ma', 'Thổ', 'ZW_LOC_TON');
  addStar(getThienMaBranch(yearBranchIdx), 'Thiên Mã', 'loc_ma', 'Hỏa', 'ZW_THIEN_MA');
  addStar(mod12(locTonIdx + 1), 'Kình Dương', 'luc_sat', 'Kim', 'ZW_KINH_DA');
  addStar(mod12(locTonIdx - 1), 'Đà La', 'luc_sat', 'Kim', 'ZW_KINH_DA');

  // 6d. Hỏa Tinh, Linh Tinh, Địa Không, Địa Kiếp
  const { hoaStart, linhStart } = getHoaLinhStart(yearBranchIdx);
  const hoaIdx = isClockwiseMajorPeriod
    ? mod12(hoaStart + hourBranchIdx)
    : mod12(hoaStart - hourBranchIdx);
  const linhIdx = isClockwiseMajorPeriod
    ? mod12(linhStart - hourBranchIdx)
    : mod12(linhStart + hourBranchIdx);
  addStar(hoaIdx, 'Hỏa Tinh', 'luc_sat', 'Hỏa', 'ZW_HOA_LINH');
  addStar(linhIdx, 'Linh Tinh', 'luc_sat', 'Hỏa', 'ZW_HOA_LINH');
  addStar(mod12(11 - hourBranchIdx), 'Địa Không', 'luc_sat', 'Hỏa', 'ZW_KHONG_KIEP');
  addStar(mod12(11 + hourBranchIdx), 'Địa Kiếp', 'luc_sat', 'Hỏa', 'ZW_KHONG_KIEP');

  // 6e. Vòng Thái Tuế (từ Chi năm sinh, đi thuận)
  THAI_TUE_RING.forEach((s, offset) => {
    addStar(mod12(yearBranchIdx + offset), s.name, 'thai_tue', s.element, 'ZW_VONG_THAI_TUE');
  });

  // 6f. Vòng Bác Sĩ (từ Lộc Tồn, Dương Nam/Âm Nữ thuận, Âm Nam/Dương Nữ nghịch)
  BAC_SI_RING.forEach((s, offset) => {
    const bIdx = isClockwiseMajorPeriod ? mod12(locTonIdx + offset) : mod12(locTonIdx - offset);
    addStar(bIdx, s.name, 'bac_si', s.element, 'ZW_VONG_BAC_SI');
  });

  // 6g. Vòng Tràng Sinh (từ cung khởi theo Cục, Dương Nam/Âm Nữ thuận, Âm Nam/Dương Nữ nghịch)
  const tsStart = TRANG_SINH_START_BY_CUC[cuc.number];
  TRANG_SINH_RING.forEach((name, offset) => {
    const bIdx = isClockwiseMajorPeriod ? mod12(tsStart + offset) : mod12(tsStart - offset);
    addStar(bIdx, name, 'trang_sinh', cuc.element, 'ZW_VONG_TRANG_SINH');
  });

  // 6h. Tứ Hóa Bản Mệnh (attach directly to matching natal stars)
  const natalTuHoaNames = TU_HOA_BY_STEM[yearStemIdx];
  natalTuHoaNames.forEach((starName, idx) => {
    const type = TRANSFORMATION_TYPES[idx];
    for (let b = 0; b < 12; b++) {
      const match = starsByBranch[b].find((s) => s.name === starName && s.temporalLayer === 'natal');
      if (match) {
        match.transformations.push({
          type,
          layer: 'natal',
          sourceStem: STEMS[yearStemIdx],
          ruleId: 'ZW_TU_HOA_BAN_MENH',
        });
      }
    }
  });

  // 7. Build 12 Palaces & Major Periods (Đại Hạn)
  const palaces: PalaceData[] = [];
  const majorPeriods: MajorPeriodInfo[] = [];

  for (let i = 0; i < 12; i++) {
    const seq = PALACE_SEQUENCE[i];
    const branchIdx = mod12(menhBranchIdx - i); // Counter-clockwise from Mệnh
    const stemIdx = getPalaceStemIdx(branchIdx);
    const branch = BRANCHES[branchIdx];
    const stars = starsByBranch[branchIdx];
    const hasMajor = stars.some((s) => s.category === 'chinh_tinh');

    // Major period order: step 0 = Mệnh, step k = menhBranchIdx ± k
    const stepFromMenh = isClockwiseMajorPeriod
      ? mod12(branchIdx - menhBranchIdx)
      : mod12(menhBranchIdx - branchIdx);
    const startAge = cuc.number + stepFromMenh * 10;
    const endAge = startAge + 9;

    palaces.push({
      palaceKey: seq.key,
      palaceName: seq.name,
      branchIdx,
      branch,
      stemIdx,
      stem: STEMS[stemIdx],
      element: BRANCH_ELEMENTS[branch],
      isMenh: branchIdx === menhBranchIdx,
      isThan: branchIdx === thanBranchIdx,
      isVoChinhDieu: !hasMajor,
      hasTuan: tuanBranches.includes(branchIdx),
      hasTriet: trietBranches.includes(branchIdx),
      majorPeriodStartAge: startAge,
      majorPeriodEndAge: endAge,
      stars,
      trineBranchIndices: getTrineBranches(branchIdx),
      oppositeBranchIndex: getOppositeBranch(branchIdx),
      sixHarmonyBranchIndex: getSixHarmonyBranch(branchIdx),
      flankingBranchIndices: getFlankingBranches(branchIdx),
    });

    majorPeriods.push({
      index: stepFromMenh,
      branchIdx,
      branch,
      palaceKey: seq.key,
      palaceName: seq.name,
      startAge,
      endAge,
      startYear: lunarDate.year + startAge - 1,
      endYear: lunarDate.year + endAge - 1,
      stem: STEMS[stemIdx],
    });
  }

  majorPeriods.sort((a, b) => a.index - b.index);

  const thanPalace = palaces.find((p) => p.isThan)!;

  // 8. Annual Layer (Lưu Niên) — strictly separated from natal stars
  const targetYear = input.targetYear ?? new Date().getFullYear();
  const targetYearPillar = getYearPillar(targetYear);
  const lunarAge = Math.max(1, targetYear - lunarDate.year + 1);
  const solarAge = Math.max(0, targetYear - solarDate.year);
  const luuThaiTueBranchIdx = targetYearPillar.branchIdx;
  const luuThaiTuePalace = palaces.find((p) => p.branchIdx === luuThaiTueBranchIdx)!;
  const activeMajorPeriod =
    majorPeriods.find((mp) => lunarAge >= mp.startAge && lunarAge <= mp.endAge) ?? null;

  const luuTuHoaStars = TU_HOA_BY_STEM[targetYearPillar.stemIdx];
  const luuTuHoa = luuTuHoaStars.map((starName, idx) => {
    const type = TRANSFORMATION_TYPES[idx];
    let foundBranch = 0;
    for (const p of palaces) {
      const m = p.stars.find((s) => s.name === starName && s.temporalLayer === 'natal');
      if (m) {
        foundBranch = p.branchIdx;
        m.transformations.push({
          type,
          layer: 'annual',
          sourceStem: targetYearPillar.stem,
          ruleId: 'ZW_LUU_TU_HOA',
        });
        break;
      }
    }
    return { type, starName, branchIdx: foundBranch };
  });

  const annualLayer: AnnualLayerInfo = {
    targetYear,
    yearPillar: targetYearPillar,
    lunarAge,
    solarAge,
    luuThaiTueBranchIdx,
    luuThaiTuePalaceName: luuThaiTuePalace.palaceName,
    activeMajorPeriod,
    luuTuHoa,
  };

  // 9. Knowledge Graph & Pattern Recognition
  const inputFingerprint = makeFingerprint(input, lunarDate, effectiveHour);
  const chartId = `zw_${inputFingerprint.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 48)}`;
  const graph = buildChartKnowledgeGraph({
    chartId,
    schoolId: profile.schoolId,
    palaces,
  });
  const patterns = evaluateZiWeiPatterns(palaces, profile.schoolId);

  return {
    chartId,
    chartVersion: '1.0.0',
    engineVersion: ZIWEI_ENGINE_VERSION,
    inputFingerprint,
    ruleProfile: profile,
    input,
    solarDate,
    lunarDate,
    solarTime,
    pillars: {
      year: pillars.year,
      month: pillars.month,
      day: pillars.day,
      hour: pillars.hour,
    },
    yinYangGender,
    isClockwiseMajorPeriod,
    banMenh: pillars.year.napAm,
    cuc,
    menhBranchIdx,
    thanBranchIdx,
    thanCuPalaceKey: thanPalace.palaceKey,
    thanCuPalaceName: thanPalace.palaceName,
    menhChu: MENH_CHU_BY_BRANCH[menhBranchIdx],
    thanChu: THAN_CHU_BY_YEAR_BRANCH[yearBranchIdx],
    menhCucRelation: describeElementRelation(pillars.year.napAm.element, cuc.element),
    tuanBranches,
    trietBranches,
    palaces,
    majorPeriods,
    annualLayer,
    patterns,
    graph,
    calculationTrace: trace,
  };
}

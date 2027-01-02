/**
 * Tử Vi Đẩu Số Deterministic Calculation Engine (`nam_phai_vn_v1` / `1.1.0-namphai-ttl`).
 *
 * Principle 1 (Single Source of Truth):
 * - `compileNatalChartJson(input)` executes the 11 dependency-ordered steps, places all 108 canonical
 *   Nam Phái stars from `STARS_REGISTRY`, and validates the output against `NatalChartSchemaV1` (Zod).
 * - `calculateZiWeiChart(input)` derives the rich workspace `ZiWeiChart` directly from `canonicalJson`
 *   without recomputing or mutating any natal star placement.
 */

import {
  BRANCHES,
  BRANCH_ELEMENTS,
  STEMS,
  buildPillar,
  getYearPillar,
  hourToBranchIndex,
  resolveZiWeiCalendar,
  type LunarDate,
} from '../calendar/index.js';
import {
  TUVI_RULES_VERSION,
  TU_HOA_TABLES,
  resolveTuViRuleConfig,
  type TuViRuleConfig,
} from './config.js';
import {
  CUC_BY_ELEMENT,
  MENH_CHU_BY_BRANCH,
  NAM_PHAI_VN_PROFILE,
  PALACE_SEQUENCE,
  THAN_CHU_BY_YEAR_BRANCH,
  TOAN_THU_PROFILE,
  TRANSFORMATION_TYPES,
  TRIET_BY_STEM,
  ZIWEI_ENGINE_VERSION,
  describeElementRelation,
} from './constants.js';
import { evaluateZiWeiPatterns } from './patterns.js';
import {
  buildChartKnowledgeGraph,
  getFlankingBranches,
  getOppositeBranch,
  getSixHarmonyBranch,
  getTrineBranches,
} from './relationships.js';
import {
  NatalChartSchemaV1,
  ZiWeiDeepAnalyticsSchemaV1,
  ZiWeiEightStepBundleSchemaV1,
  type NatalChartJsonV1,
  type PalaceJsonV1,
  type PalaceStarJsonV1,
} from './schema.js';
import {
  LOC_TON_BRANCH_BY_STEM,
  STARS_REGISTRY,
  STAR_REGISTRY_BY_NAME,
  type StarGroupId,
  type StarPlacementContext,
  type StarRingId,
} from './stars.registry.js';
import { validateZiWeiChart } from './chartValidator.js';
import { computeEightStepBundle } from './eightStepEngine.js';
import { computeZiWeiDeepAnalytics } from './deepAnalytics.js';
import {
  buildAllPalaceLayeredMeta,
  computeLunarMonthPillar,
  normalizeLunarMonth,
  type RawPalaceLayerInput,
} from './palaceLayers.js';
import type { PalaceLayeredMeta } from './schema.js';
import type {
  AnnualLayerInfo,
  CalculationTraceStep,
  MajorPeriodInfo,
  PalaceData,
  PalaceKey,
  PlacedStar,
  StarCategory,
  TransformationType,
  ZiWeiChart,
  ZiWeiChartInput,
} from './types.js';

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
  const tuanStartBranch = mod12(yearBranchIdx - yearStemIdx);
  return [mod12(tuanStartBranch + 10), mod12(tuanStartBranch + 11)];
}

/**
 * Tiểu Hạn khởi cung theo Tam Hợp Chi năm sinh (Nam Phái Việt Nam):
 * Dần-Ngọ-Tuất -> Thìn(4); Thân-Tý-Thìn -> Tuất(10); Tỵ-Dậu-Sửu -> Mùi(7); Hợi-Mão-Mùi -> Sửu(1).
 */
export function computeTieuHanStartBranch(yearBranchIdx: number): number {
  if (yearBranchIdx === 2 || yearBranchIdx === 6 || yearBranchIdx === 10) return 4; // Thìn
  if (yearBranchIdx === 8 || yearBranchIdx === 0 || yearBranchIdx === 4) return 10; // Tuất
  if (yearBranchIdx === 5 || yearBranchIdx === 9 || yearBranchIdx === 1) return 7; // Mùi
  return 1; // Sửu
}

function resolveEffectiveRuleConfig(input: ZiWeiChartInput): TuViRuleConfig {
  const brightnessTable =
    input.ruleConfig?.brightnessTable ??
    (input.schoolId === 'toan_thu_v1' ? 'toan_thu' : 'nam_phai');
  return resolveTuViRuleConfig({
    ...input.ruleConfig,
    brightnessTable,
    tyHourMode: input.ruleConfig?.tyHourMode ?? input.ziHourRule,
  });
}

function makeFingerprint(
  input: ZiWeiChartInput,
  lunar: LunarDate,
  effMonth: number,
  effHour: number,
  cfg: TuViRuleConfig,
): string {
  const schoolId = cfg.brightnessTable === 'toan_thu' ? TOAN_THU_PROFILE.schoolId : NAM_PHAI_VN_PROFILE.schoolId;
  return [
    schoolId,
    TUVI_RULES_VERSION,
    input.gender,
    `${lunar.year}-${lunar.month}(eff${effMonth})-${lunar.day}${lunar.isLeap ? 'L' : ''}`,
    `H${hourToBranchIndex(effHour)}`,
    input.timeStandard,
    cfg.brightnessTable,
    cfg.tyHourMode,
    cfg.leapMonthRule,
    cfg.yearBoundary,
    cfg.hoaLinhMode,
    cfg.tuHoaTable,
    cfg.khoiVietTable,
  ].join('|');
}

function mapGroupAndRingToCategory(group: StarGroupId, ring: StarRingId): StarCategory {
  if (group === 'chinh_tinh') return 'chinh_tinh';
  if (group === 'luc_cat') return 'luc_cat';
  if (group === 'luc_sat') return 'luc_sat';
  if (group === 'loc_ma') return 'loc_ma';
  if (group === 'tu_hoa') return 'tu_hoa';
  if (ring === 'vong_thai_tue') return 'thai_tue';
  if (ring === 'vong_bac_si') return 'bac_si';
  if (ring === 'vong_trang_sinh') return 'trang_sinh';
  return 'phu_tinh';
}

interface InternalCompiledBundle {
  canonicalJson: NatalChartJsonV1;
  ruleConfig: TuViRuleConfig;
  cal: ReturnType<typeof resolveZiWeiCalendar>;
  yinYangGender: ZiWeiChart['yinYangGender'];
  isClockwiseMajorPeriod: boolean;
  menhBranchIdx: number;
  thanBranchIdx: number;
  cuc: ZiWeiChart['cuc'];
  tuanBranches: [number, number];
  trietBranches: [number, number];
  trace: CalculationTraceStep[];
}

function compileNatalChartInternal(input: ZiWeiChartInput): InternalCompiledBundle {
  const trace: CalculationTraceStep[] = [];
  const ruleConfig = resolveEffectiveRuleConfig(input);

  // Step 1: Pure Calendar & Four Sexagenary Pillars
  const cal = resolveZiWeiCalendar({
    calendarType: input.calendarType,
    year: input.year,
    month: input.month,
    day: input.day,
    isLeapMonth: input.isLeapMonth,
    hour: input.hour,
    minute: input.minute,
    latitude: input.latitude,
    longitude: input.longitude,
    timeZone: input.timeZone,
    manualUtcOffsetMinutes: input.manualUtcOffsetMinutes,
    timeStandard: input.timeStandard,
    tyHourMode: ruleConfig.tyHourMode,
    leapMonthRule: ruleConfig.leapMonthRule,
    yearBoundary: ruleConfig.yearBoundary,
  });

  if (cal.solarTime) {
    trace.push({
      stepId: 'step_solar_time',
      ruleId: 'CAL_TRUE_SOLAR_TIME',
      label: 'Hiệu chỉnh giờ Mặt Trời',
      result: `${String(cal.effectiveHour).padStart(2, '0')}:${String(cal.effectiveMinute).padStart(2, '0')} (Giờ ${cal.solarTime.effectiveBranch})`,
      detail: `Tổng hiệu chỉnh ${cal.solarTime.totalCorrectionMinutes} phút (kinh độ ${cal.solarTime.longitudeCorrectionMinutes}p, EoT ${cal.solarTime.equationOfTimeMinutes}p).`,
    });
  }

  const { lunarDate, effectiveLunarMonth, pillars } = cal;
  const hourBranchIdx = pillars.hour.branchIdx;
  const yearStemIdx = pillars.year.stemIdx;
  const yearBranchIdx = pillars.year.branchIdx;

  // Step 2: Âm Dương & Thuận/Nghịch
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
    detail: `Âm lịch ${lunarDate.day}/${lunarDate.month}${lunarDate.isLeap ? ` (nhuận -> tính tháng ${effectiveLunarMonth})` : ''}/${lunarDate.year}, giờ ${pillars.hour.branch}${cal.dayAdvancedByEarlyZi ? ' (Giờ Tý sớm chuyển sang ngày mới)' : ''}.`,
  });

  // Step 3: An Mệnh, An Thân & Thuận/Nghịch lý Âm Dương
  const menhBranchIdx = mod12(2 + (effectiveLunarMonth - 1) - hourBranchIdx);
  const thanBranchIdx = mod12(2 + (effectiveLunarMonth - 1) + hourBranchIdx);
  const thuanNghich: 'Âm Dương thuận lý' | 'Âm Dương nghịch lý' =
    yearBranchIdx % 2 === menhBranchIdx % 2 ? 'Âm Dương thuận lý' : 'Âm Dương nghịch lý';

  trace.push({
    stepId: 'step_menh_than',
    ruleId: 'ZW_AN_MENH_THAN',
    label: 'An Mệnh & An Thân',
    result: `Mệnh tại ${BRANCHES[menhBranchIdx]}, Thân tại ${BRANCHES[thanBranchIdx]} (${thuanNghich})`,
    detail: `Từ cung Dần thuận đến tháng ${effectiveLunarMonth}, nghịch đến giờ ${BRANCHES[hourBranchIdx]} được Mệnh; thuận đến giờ ${BRANCHES[hourBranchIdx]} được Thân.`,
  });

  // Step 4: 12 Cung & Ngũ Hành Cục (Ngũ Hổ Độn)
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

  // Step 5–6: Tử Vi, Thiên Phủ & Key Auxiliary Anchors
  const ziweiBranchIdx = computeZiWeiBranchIndex(lunarDate.day, cuc.number);
  const thienPhuBranchIdx = mod12(4 - ziweiBranchIdx);
  const locTonBranchIdx = LOC_TON_BRANCH_BY_STEM[yearStemIdx];
  const taPhuBranchIdx = mod12(4 + (effectiveLunarMonth - 1));
  const huuBatBranchIdx = mod12(10 - (effectiveLunarMonth - 1));
  const vanXuongBranchIdx = mod12(10 - hourBranchIdx);
  const vanKhucBranchIdx = mod12(4 + hourBranchIdx);

  trace.push({
    stepId: 'step_14_stars',
    ruleId: 'ZW_14_CHINH_TINH',
    label: 'An 14 Chính Tinh',
    result: `Tử Vi tại ${BRANCHES[ziweiBranchIdx]}, Thiên Phủ tại ${BRANCHES[thienPhuBranchIdx]}`,
    detail: `Ngày âm ${lunarDate.day}, ${cuc.name} -> Tử Vi (${BRANCHES[ziweiBranchIdx]}) đi nghịch; Thiên Phủ (${BRANCHES[thienPhuBranchIdx]}) đối xứng trục Dần–Thân đi thuận.`,
  });

  // Step 7–10: Place all 108 stars via STARS_REGISTRY in strict dependency order
  const placedBranchByName = new Map<string, number>();
  const tuHoaBranchById: Record<'hoa_loc' | 'hoa_quyen' | 'hoa_khoa' | 'hoa_ky', number> = {
    hoa_loc: 0,
    hoa_quyen: 0,
    hoa_khoa: 0,
    hoa_ky: 0,
  };

  const ctx: StarPlacementContext = {
    config: ruleConfig,
    yearStemIdx,
    yearBranchIdx,
    effectiveLunarMonth,
    lunarDay: lunarDate.day,
    hourBranchIdx,
    isClockwise: isClockwiseMajorPeriod,
    cucNumber: cuc.number,
    cucElement: cuc.element,
    menhBranchIdx,
    thanBranchIdx,
    ziweiBranchIdx,
    thienPhuBranchIdx,
    locTonBranchIdx,
    taPhuBranchIdx,
    huuBatBranchIdx,
    vanXuongBranchIdx,
    vanKhucBranchIdx,
    placedBranchByName,
    tuHoaBranchById,
  };

  const starsJsonByBranch: PalaceStarJsonV1[][] = Array.from({ length: 12 }, () => []);
  const baseStarEntries = STARS_REGISTRY.filter((s) => s.group !== 'tu_hoa');
  const tuHoaEntries = STARS_REGISTRY.filter((s) => s.group === 'tu_hoa');

  // Place 104 base stars first
  for (const entry of baseStarEntries) {
    const bIdx = mod12(entry.place(ctx));
    placedBranchByName.set(entry.name, bIdx);
    const resolvedElement = entry.element === 'cuc_element' ? cuc.element : entry.element;
    const status = entry.getBrightness
      ? (entry.getBrightness(bIdx, ruleConfig.brightnessTable) ?? '')
      : '';
    starsJsonByBranch[bIdx].push({
      id: entry.id,
      name: entry.name,
      group: entry.group,
      ring: entry.ring,
      element: resolvedElement,
      yinYang: entry.yinYang,
      nature: entry.nature,
      status,
      tuHoa: null,
    });
  }

  // Resolve 4 Tứ Hóa base stars by Year Stem, attach `tuHoa` onto the 4 distinct base stars,
  // and place the 4 Tứ Hóa auxiliary stars into the corresponding palaces.
  const tuHoaTargetNames = TU_HOA_TABLES[ruleConfig.tuHoaTable][yearStemIdx];
  const tuHoaIds = ['hoa_loc', 'hoa_quyen', 'hoa_khoa', 'hoa_ky'] as const;

  tuHoaTargetNames.forEach((baseStarName, idx) => {
    const tuHoaType: TransformationType = TRANSFORMATION_TYPES[idx];
    const targetBranch = placedBranchByName.get(baseStarName) ?? 0;
    tuHoaBranchById[tuHoaIds[idx]] = targetBranch;

    const baseStar = starsJsonByBranch[targetBranch].find((s) => s.name === baseStarName);
    if (baseStar) {
      baseStar.tuHoa = tuHoaType;
    }
  });

  for (const entry of tuHoaEntries) {
    const bIdx = mod12(entry.place(ctx));
    const resolvedElement = entry.element === 'cuc_element' ? cuc.element : entry.element;
    const status = entry.getBrightness
      ? (entry.getBrightness(bIdx, ruleConfig.brightnessTable) ?? '')
      : '';
    starsJsonByBranch[bIdx].push({
      id: entry.id,
      name: entry.name,
      group: entry.group,
      ring: entry.ring,
      element: resolvedElement,
      yinYang: entry.yinYang,
      nature: entry.nature,
      status,
      tuHoa: null,
    });
  }

  // Tuần & Triệt
  const tuanBranches = computeTuanBranches(yearStemIdx, yearBranchIdx);
  const trietBranches: [number, number] = [
    TRIET_BY_STEM[yearStemIdx % 5][0],
    TRIET_BY_STEM[yearStemIdx % 5][1],
  ];

  // Step 11: Đại Hạn, Tiểu Hạn, Nguyệt Hạn & 12 Lớp Thông Tin Chồng Cung
  const tieuHanStart = computeTieuHanStartBranch(yearBranchIdx);
  const targetYear = input.targetYear ?? new Date().getFullYear();
  const targetLunarMonth = normalizeLunarMonth(input.targetMonth);
  const targetYearPillar = getYearPillar(targetYear);
  const lunarAge = Math.max(1, targetYear - lunarDate.year + 1);
  const activeTieuHanBranch =
    input.gender === 'male'
      ? mod12(tieuHanStart + lunarAge - 1)
      : mod12(tieuHanStart - (lunarAge - 1));
  const nguyetAnchorBranch =
    ruleConfig.nguyetHanMode === 'from_tieu_han'
      ? activeTieuHanBranch
      : targetYearPillar.branchIdx;
  const month1BranchIdx = mod12(nguyetAnchorBranch - (effectiveLunarMonth - 1) + hourBranchIdx);

  const nguyetHanByBranch: string[][] = Array.from({ length: 12 }, () => []);
  for (let m = 1; m <= 12; m++) {
    nguyetHanByBranch[mod12(month1BranchIdx + m - 1)].push(`Th${m}`);
  }

  // Map branchIdx (0..11) -> Palace sequence entry (Mệnh counter-clockwise)
  const palaceSeqByBranch = new Map<number, { key: PalaceKey; name: string }>();
  for (let i = 0; i < 12; i++) {
    palaceSeqByBranch.set(mod12(menhBranchIdx - i), PALACE_SEQUENCE[i]);
  }

  // Prepare raw palace inputs for 12-layer spatiotemporal & flying-star metadata
  const rawLayerInputs: RawPalaceLayerInput[] = [];
  const basePalaceRows: Array<{
    branchIdx: number;
    seq: { key: PalaceKey; name: string };
    stemIdx: number;
    branch: (typeof BRANCHES)[number];
    stars: PalaceStarJsonV1[];
    hasMajor: boolean;
    fromAge: number;
    toAge: number;
    tieuHanLabel: (typeof BRANCHES)[number];
    trines: [number, number];
    opp: number;
    flank: [number, number];
    nhiHop: number;
  }> = [];

  for (let branchIdx = 0; branchIdx < 12; branchIdx++) {
    const seq = palaceSeqByBranch.get(branchIdx)!;
    const stemIdx = getPalaceStemIdx(branchIdx);
    const branch = BRANCHES[branchIdx];
    const stars = starsJsonByBranch[branchIdx];
    const hasMajor = stars.some((s) => s.group === 'chinh_tinh');

    const stepFromMenh = isClockwiseMajorPeriod
      ? mod12(branchIdx - menhBranchIdx)
      : mod12(menhBranchIdx - branchIdx);
    const fromAge = cuc.number + stepFromMenh * 10;
    const toAge = fromAge + 9;

    const tieuHanStep =
      input.gender === 'male'
        ? mod12(branchIdx - tieuHanStart)
        : mod12(tieuHanStart - branchIdx);
    const tieuHanLabel = BRANCHES[mod12(yearBranchIdx + tieuHanStep)];

    const trines = getTrineBranches(branchIdx);
    const opp = getOppositeBranch(branchIdx);
    const flank = getFlankingBranches(branchIdx);
    const nhiHop = getSixHarmonyBranch(branchIdx);

    basePalaceRows.push({
      branchIdx,
      seq,
      stemIdx,
      branch,
      stars,
      hasMajor,
      fromAge,
      toAge,
      tieuHanLabel,
      trines,
      opp,
      flank,
      nhiHop,
    });

    const changShengStar = stars.find((s) => s.ring === 'vong_trang_sinh');
    rawLayerInputs.push({
      branchIdx,
      branch,
      stemIdx,
      stem: STEMS[stemIdx],
      element: BRANCH_ELEMENTS[branch],
      palaceKey: seq.key,
      palaceName: seq.name,
      majorPeriodStartAge: fromAge,
      majorPeriodEndAge: toAge,
      tieuHanBranch: tieuHanLabel,
      changShengStarName: changShengStar?.name ?? 'Tràng Sinh',
      natalBaseStarNames: stars.filter((s) => s.group !== 'tu_hoa').map((s) => s.name),
    });
  }

  const layeredMetaByBranch = buildAllPalaceLayeredMeta({
    palaces: rawLayerInputs,
    birthLunarYear: lunarDate.year,
    birthYearStemIdx: yearStemIdx,
    birthYearBranchIdx: yearBranchIdx,
    effectiveBirthLunarMonth: effectiveLunarMonth,
    birthHourBranchIdx: hourBranchIdx,
    gender: input.gender,
    cucNumber: cuc.number,
    menhBranchIdx,
    tieuHanStartBranchIdx: tieuHanStart,
    ruleConfig,
    viewYear: targetYear,
    viewLunarMonth: targetLunarMonth,
  });

  const palacesJson: PalaceJsonV1[] = basePalaceRows.map((row) => ({
    index: row.branchIdx,
    chi: row.branch,
    can: STEMS[row.stemIdx],
    element: BRANCH_ELEMENTS[row.branch],
    key: row.seq.key,
    name: row.seq.name,
    isMenh: row.branchIdx === menhBranchIdx,
    isThan: row.branchIdx === thanBranchIdx,
    isVoChinhDieu: !row.hasMajor,
    stars: row.stars,
    tuan: tuanBranches.includes(row.branchIdx),
    triet: trietBranches.includes(row.branchIdx),
    daiHan: { from: row.fromAge, to: row.toAge },
    tieuHan: row.tieuHanLabel,
    nguyetHan: nguyetHanByBranch[row.branchIdx],
    relations: {
      tamPhuongTuChinh: [row.trines[0], row.trines[1], row.opp],
      xungChieu: row.opp,
      giapCung: [row.flank[0], row.flank[1]],
      nhiHop: row.nhiHop,
    },
    layeredMeta: layeredMetaByBranch.get(row.branchIdx)!,
  }));

  const totalStarCount = palacesJson.reduce((acc, p) => acc + p.stars.length, 0);
  const thanPalaceJson = palacesJson[thanBranchIdx];

  const rawCanonical: NatalChartJsonV1 = {
    schemaVersion: '1.0',
    input: {
      solar: `${cal.inputSolarDate.year}-${String(cal.inputSolarDate.month).padStart(2, '0')}-${String(cal.inputSolarDate.day).padStart(2, '0')}`,
      gender: input.gender === 'male' ? 'Nam' : 'Nữ',
      birthHour: `${String(input.hour).padStart(2, '0')}:${String(input.minute).padStart(2, '0')} (${pillars.hour.branch})`,
      config: ruleConfig,
    },
    calendar: {
      lunar: {
        day: lunarDate.day,
        month: lunarDate.month,
        year: lunarDate.year,
        isLeap: lunarDate.isLeap,
        effectiveMonth: effectiveLunarMonth,
      },
      canChi: {
        year: pillars.year.label,
        month: pillars.month.label,
        day: pillars.day.label,
        hour: pillars.hour.label,
      },
    },
    thienBan: {
      amDuong: yinYangGender,
      thuanNghich,
      banMenh: pillars.year.napAm.name,
      cuc: cuc.name,
      chuMenh: MENH_CHU_BY_BRANCH[menhBranchIdx],
      chuThan: THAN_CHU_BY_YEAR_BRANCH[yearBranchIdx],
      cungMenh: BRANCHES[menhBranchIdx],
      cungThan: `${BRANCHES[thanBranchIdx]} (${thanPalaceJson.name})`,
    },
    palaces: palacesJson,
    audit: {
      starCount: totalStarCount,
      rulesVersion: TUVI_RULES_VERSION,
    },
  };

  // Validate against Zod Canonical Schema v1.0 (Single Source of Truth enforcement)
  const canonicalJson = NatalChartSchemaV1.parse(rawCanonical);

  trace.push({
    stepId: 'step_audit_108',
    ruleId: 'ZW_REGISTRY_108',
    label: 'Hoàn tất an sao & kiểm định Schema v1.0',
    result: `${canonicalJson.audit.starCount} sao chuẩn (${canonicalJson.audit.rulesVersion})`,
    detail: `Tuần tại ${tuanBranches.map((b) => BRANCHES[b]).join('–')}, Triệt tại ${trietBranches.map((b) => BRANCHES[b]).join('–')}.`,
  });

  return {
    canonicalJson,
    ruleConfig,
    cal,
    yinYangGender,
    isClockwiseMajorPeriod,
    menhBranchIdx,
    thanBranchIdx,
    cuc,
    tuanBranches,
    trietBranches,
    trace,
  };
}

/**
 * Pure Single Source of Truth compiler: returns Zod-validated `NatalChartJsonV1`.
 */
export function compileNatalChartJson(input: ZiWeiChartInput): NatalChartJsonV1 {
  return compileNatalChartInternal(input).canonicalJson;
}

/**
 * Full workspace `ZiWeiChart` builder — strictly projects from `compileNatalChartInternal(input)`
 * so UI, reasoning graph, pattern evaluator, and temporal analysis read 100% identical stars.
 */
export function calculateZiWeiChart(input: ZiWeiChartInput): ZiWeiChart {
  const bundle = compileNatalChartInternal(input);
  const profile =
    bundle.ruleConfig.brightnessTable === 'toan_thu'
      ? TOAN_THU_PROFILE
      : NAM_PHAI_VN_PROFILE;
  const {
    canonicalJson,
    ruleConfig,
    cal,
    yinYangGender,
    isClockwiseMajorPeriod,
    menhBranchIdx,
    thanBranchIdx,
    cuc,
    tuanBranches,
    trietBranches,
    trace,
  } = bundle;
  const { lunarDate, effectiveSolarDate: solarDate, solarTime, pillars } = cal;

  // Build PalaceData[] ordered by PALACE_SEQUENCE (Mệnh -> Phụ Mẫu) directly from canonicalJson.palaces
  const palaces: PalaceData[] = [];
  const majorPeriods: MajorPeriodInfo[] = [];

  for (let i = 0; i < 12; i++) {
    const branchIdx = mod12(menhBranchIdx - i);
    const pj = canonicalJson.palaces[branchIdx];
    const stemIdx = STEMS.indexOf(pj.can as (typeof STEMS)[number]);

    const stars: PlacedStar[] = pj.stars.map((sj) => ({
      id: `natal:${sj.id}:${branchIdx}`,
      registryId: sj.id,
      name: sj.name,
      category: mapGroupAndRingToCategory(sj.group, sj.ring),
      group: sj.group,
      ring: sj.ring,
      yinYang: sj.yinYang,
      nature: sj.nature,
      element: sj.element,
      brightness: sj.status === '' ? null : sj.status,
      tuHoa: sj.tuHoa,
      temporalLayer: 'natal',
      transformations: sj.tuHoa
        ? [
            {
              type: sj.tuHoa,
              layer: 'natal',
              sourceStem: pillars.year.stem,
              ruleId: 'ZW_TU_HOA_BAN_MENH',
            },
          ]
        : [],
      ruleId: sj.group === 'chinh_tinh' ? 'ZW_14_CHINH_TINH' : 'ZW_REGISTRY_108',
    }));

    const stepFromMenh = isClockwiseMajorPeriod
      ? mod12(branchIdx - menhBranchIdx)
      : mod12(menhBranchIdx - branchIdx);

    palaces.push({
      palaceKey: pj.key,
      palaceName: pj.name,
      branchIdx,
      branch: BRANCHES[branchIdx],
      stemIdx,
      stem: STEMS[stemIdx],
      element: pj.element,
      isMenh: pj.isMenh,
      isThan: pj.isThan,
      isVoChinhDieu: pj.isVoChinhDieu,
      hasTuan: pj.tuan,
      hasTriet: pj.triet,
      majorPeriodStartAge: pj.daiHan.from,
      majorPeriodEndAge: pj.daiHan.to,
      tieuHan: pj.tieuHan,
      nguyetHan: pj.nguyetHan,
      stars,
      layeredMeta: pj.layeredMeta,
      borrowedMajorStars: pj.isVoChinhDieu
        ? canonicalJson.palaces[pj.relations.xungChieu].stars
            .filter((os) => os.group === 'chinh_tinh')
            .map((os) => {
              const oppPalace = canonicalJson.palaces[pj.relations.xungChieu];
              const oppBranch = BRANCHES[pj.relations.xungChieu];
              const origBrightness = os.status === '' ? null : os.status;
              return {
                name: os.name,
                nameZh: STAR_REGISTRY_BY_NAME.get(os.name)?.nameZh ?? '',
                brightness: origBrightness,
                element: os.element,
                fromPalaceKey: oppPalace.key,
                fromPalaceName: oppPalace.name,
                fromBranch: oppBranch,
                note: `Mượn từ ${oppPalace.name} (${oppBranch}): ${os.name}${origBrightness ? ` (${origBrightness})` : ''} — giữ nguyên độ sáng gốc tại đối cung, không tính lại theo Địa Chi cung Vô Chính Diệu.`,
              };
            })
        : [],
      trineBranchIndices: [
        pj.relations.tamPhuongTuChinh[0],
        pj.relations.tamPhuongTuChinh[1],
      ],
      oppositeBranchIndex: pj.relations.xungChieu,
      sixHarmonyBranchIndex: pj.relations.nhiHop,
      flankingBranchIndices: pj.relations.giapCung,
    });

    majorPeriods.push({
      index: stepFromMenh,
      branchIdx,
      branch: BRANCHES[branchIdx],
      palaceKey: pj.key,
      palaceName: pj.name,
      startAge: pj.daiHan.from,
      endAge: pj.daiHan.to,
      startYear: lunarDate.year + pj.daiHan.from - 1,
      endYear: lunarDate.year + pj.daiHan.to - 1,
      stem: STEMS[stemIdx],
    });
  }

  majorPeriods.sort((a, b) => a.index - b.index);
  const thanPalace = palaces.find((p) => p.isThan)!;

  // Annual Layer (Lưu Niên & Lưu Nguyệt) — canonicalJson remains 100% immutable
  const targetYear = input.targetYear ?? new Date().getFullYear();
  const targetLunarMonth = normalizeLunarMonth(input.targetMonth);
  const targetYearPillar = getYearPillar(targetYear);
  const viewLunarMonthPillar = computeLunarMonthPillar(targetYearPillar.stemIdx, targetLunarMonth);
  const lunarAge = Math.max(1, targetYear - lunarDate.year + 1);
  const solarAge = Math.max(0, targetYear - solarDate.year);
  const luuThaiTueBranchIdx = targetYearPillar.branchIdx;
  const luuThaiTuePalace = palaces.find((p) => p.branchIdx === luuThaiTueBranchIdx)!;
  const activeMajorPeriod =
    majorPeriods.find((mp) => lunarAge >= mp.startAge && lunarAge <= mp.endAge) ?? null;

  // Decade Tứ Hóa (from active Đại Hạn palace Heavenly Stem)
  const decadeTuHoa = activeMajorPeriod
    ? TU_HOA_TABLES[ruleConfig.tuHoaTable][STEMS.indexOf(activeMajorPeriod.stem)].map(
        (starName, idx) => {
          const type = TRANSFORMATION_TYPES[idx];
          let foundBranch = 0;
          for (const p of palaces) {
            const m = p.stars.find((s) => s.name === starName && s.temporalLayer === 'natal');
            if (m) {
              foundBranch = p.branchIdx;
              m.transformations.push({
                type,
                layer: 'major_period',
                sourceStem: activeMajorPeriod.stem,
                ruleId: 'ZW_DAI_HAN_TU_HOA',
              });
              break;
            }
          }
          return { type, starName, branchIdx: foundBranch };
        },
      )
    : undefined;

  const luuTuHoaStars = TU_HOA_TABLES[ruleConfig.tuHoaTable][targetYearPillar.stemIdx];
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
    targetLunarMonth,
    viewLunarMonthPillar,
    yearPillar: targetYearPillar,
    lunarAge,
    solarAge,
    luuThaiTueBranchIdx,
    luuThaiTuePalaceName: luuThaiTuePalace.palaceName,
    activeMajorPeriod,
    decadeTuHoa,
    luuTuHoa,
  };

  const palaceLayeredMeta = {} as Record<PalaceKey, PalaceLayeredMeta>;
  for (const p of palaces) {
    palaceLayeredMeta[p.palaceKey] = p.layeredMeta;
  }

  const inputFingerprint = makeFingerprint(
    input,
    lunarDate,
    cal.effectiveLunarMonth,
    cal.effectiveHour,
    ruleConfig,
  );
  const chartId = `zw_${inputFingerprint.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 48)}`;
  const graph = buildChartKnowledgeGraph({
    chartId,
    schoolId: profile.schoolId,
    palaces,
  });
  const patterns = evaluateZiWeiPatterns(palaces, profile.schoolId);

  const draftChart: ZiWeiChart = {
    chartId,
    chartVersion: '1.2.0',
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
    menhChu: canonicalJson.thienBan.chuMenh,
    thanChu: canonicalJson.thienBan.chuThan,
    menhCucRelation: describeElementRelation(pillars.year.napAm.element, cuc.element),
    tuanBranches,
    trietBranches,
    palaces,
    majorPeriods,
    annualLayer,
    patterns,
    graph,
    calculationTrace: trace,
    ruleConfig,
    canonicalJson,
    palaceLayeredMeta,
    validationReport: {
      overallStatus: 'PASS',
      canRunAiInterpretation: true,
      checkedAt: '',
      engineVersion: ZIWEI_ENGINE_VERSION,
      rulesVersion: canonicalJson.audit.rulesVersion,
      totalChecksRun: 0,
      findings: [],
    },
  };

  const eightStepBundle = computeEightStepBundle(draftChart);
  ZiWeiEightStepBundleSchemaV1.parse(eightStepBundle);
  draftChart.eightStepData = eightStepBundle;

  const deepAnalytics = computeZiWeiDeepAnalytics(draftChart);
  ZiWeiDeepAnalyticsSchemaV1.parse(deepAnalytics);
  draftChart.deepAnalytics = deepAnalytics;
  draftChart.palaceElementDynamics = deepAnalytics.palaceElementDynamics;
  draftChart.palaceContext = deepAnalytics.palaceContext;
  draftChart.annualStars = deepAnalytics.annualStars;
  draftChart.doubleStarResonances = deepAnalytics.doubleStarResonances;
  draftChart.flyingStarsByPalace = deepAnalytics.flyingStarsByPalace;
  draftChart.annualDomainPacks = deepAnalytics.annualDomainPacks;
  draftChart.chartSynthesisGraph = deepAnalytics.chartSynthesisGraph;

  draftChart.validationReport = validateZiWeiChart(draftChart);
  return draftChart;
}

/**
 * Helper cho Bước 0 & Bước 6 (Nghiệm lý giờ sinh):
 * Tạo 3 bộ lá số (Giờ trước -2h, Giờ hiện tại, Giờ sau +2h) có xử lý an toàn qua ranh giới nửa đêm / đổi ngày / đổi tháng / đổi năm.
 */
export interface AdjacentHourChartOption {
  slot: 'prev' | 'current' | 'next';
  label: string;
  input: ZiWeiChartInput;
  chart: ZiWeiChart;
}

function shiftInputByHours(input: ZiWeiChartInput, deltaHours: number): ZiWeiChartInput {
  if (input.calendarType === 'solar') {
    const dt = new Date(
      Date.UTC(input.year, input.month - 1, input.day, input.hour, input.minute, 0),
    );
    dt.setUTCHours(dt.getUTCHours() + deltaHours);
    return {
      ...input,
      year: dt.getUTCFullYear(),
      month: dt.getUTCMonth() + 1,
      day: dt.getUTCDate(),
      hour: dt.getUTCHours(),
      minute: dt.getUTCMinutes(),
    };
  }
  // Lunar input: safely wrap hour within 0..23; adjust day if crossing midnight
  let nextHour = input.hour + deltaHours;
  let dayDelta = 0;
  if (nextHour < 0) {
    nextHour += 24;
    dayDelta = -1;
  } else if (nextHour >= 24) {
    nextHour -= 24;
    dayDelta = 1;
  }
  const safeDay = Math.max(1, Math.min(29, input.day + dayDelta));
  return {
    ...input,
    day: safeDay,
    hour: nextHour,
  };
}

export function buildAdjacentHourCharts(input: ZiWeiChartInput): AdjacentHourChartOption[] {
  const prevInput = shiftInputByHours(input, -2);
  const nextInput = shiftInputByHours(input, 2);
  const prevChart = calculateZiWeiChart(prevInput);
  const currChart = calculateZiWeiChart(input);
  const nextChart = calculateZiWeiChart(nextInput);

  const fmt = (inp: ZiWeiChartInput, chart: ZiWeiChart) =>
    `Giờ ${chart.pillars.hour.branch} (${String(inp.hour).padStart(2, '0')}:${String(inp.minute).padStart(2, '0')} · ${inp.day}/${inp.month}/${inp.year})`;

  return [
    { slot: 'prev', label: `Giờ liền trước — ${fmt(prevInput, prevChart)}`, input: prevInput, chart: prevChart },
    { slot: 'current', label: `Giờ đang chọn — ${fmt(input, currChart)}`, input, chart: currChart },
    { slot: 'next', label: `Giờ liền sau — ${fmt(nextInput, nextChart)}`, input: nextInput, chart: nextChart },
  ];
}

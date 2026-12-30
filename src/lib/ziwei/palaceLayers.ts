/**
 * Pure 12-Layer Spatiotemporal & Flying-Star Palace Metadata Calculator.
 *
 * Computes all 12 canonical layers for every palace `P` at `(viewYear, viewLunarMonth)`
 * without mutating natal stars or creating circular imports between `engine.ts` and `temporalEngine.ts`:
 *  1. Can Chi cung & Ngũ hành (`palaceStemBranch`, `palaceElement`)
 *  2. Địa Chi 12 Con Giáp & Nhóm Đất (`zodiacAnimal`, `branchGroup`, phương vị)
 *  3. Đất Vòng Trường Sinh (`changShengStage`) kèm nhóm năng lượng & diễn giải đúng tên cung
 *  4. Khoảng tuổi Đại Vận của cung (`majorPeriodRange`, `isCurrentMajorPeriod`)
 *  5. Tên Đại Vận đang vận hành (`activeMajorPeriodName`)
 *  6. Tên Cung Đại Vận xoay trên từng cung (`ĐV. Mệnh` → `ĐV. Huynh Đệ`)
 *  7. Năm xem hạn & Lưu Niên (`LN. Mệnh` → `LN. Huynh Đệ`, `isAnnualNatalPalace`)
 *  8. Tiểu Vận / Cung hạn theo Tiểu Vận (`minorLimitBranch`, `isCurrentMinorLimit`, `minorLimitAge`, `TV. Mệnh` → `TV. Huynh Đệ`)
 *  9. Tháng xem hạn & Lưu Nguyệt (`lunarMonthNumber`, `lunarMonthStemBranch` theo Ngũ Hổ Độn, `isSelectedLunarMonth`, `LNg. Mệnh` → `LNg. Huynh Đệ`)
 * 10. Tứ Hóa đa tầng của cung (`natalTransformations`, `majorTransformations`, `annualTransformations`)
 * 11. Phi Hóa 4 chiều (`palaceFlyingStars`) & Phi Hóa bay vào (`incomingFlyingStars`)
 * 12. Tóm tắt chồng cung vận hạn (`layeredPalaceSummary`)
 */

import {
  BRANCHES,
  STEMS,
  getMonthPillarFromBranch,
  getYearPillar,
  solarToLunar,
  type BranchName,
  type SexagenaryPillar,
  type StemName,
} from '../calendar/index.js';
import type { FiveElement } from '../../types/index.js';
import { TU_HOA_TABLES, type TuViRuleConfig } from './config.js';
import {
  BRANCH_ZODIAC_META,
  CHANG_SHENG_ENERGY_META,
  PALACE_SEQUENCE,
  TRANSFORMATION_TYPES,
  type BranchZodiacMeta,
} from './constants.js';
import { getChangShengPalaceMatrixEntry } from './kb/changShengPalaceMatrix.js';
import type {
  ChangShengStageDetail,
  IncomingFlyingStarMeta,
  PalaceFlyingArrowMeta,
  PalaceFlyingStarsMeta,
  PalaceLayeredMeta,
  PalaceTransformationEntry,
} from './schema.js';
import type { PalaceKey, TransformationType } from './types.js';

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

const SHORT_TRANSFORMATION_CODE: Record<TransformationType, 'Lộc' | 'Quyền' | 'Khoa' | 'Kỵ'> = {
  'Hóa Lộc': 'Lộc',
  'Hóa Quyền': 'Quyền',
  'Hóa Khoa': 'Khoa',
  'Hóa Kỵ': 'Kỵ',
};

/**
 * Resolves the default `(viewYear, viewLunarMonth)` from the current Vietnam date (UTC+7).
 */
export function resolveDefaultLunarViewDate(now: Date = new Date()): {
  viewYear: number;
  viewLunarMonth: number;
} {
  try {
    const vnMs = now.getTime() + 7 * 60 * 60 * 1000;
    const vnDate = new Date(vnMs);
    const solarYear = vnDate.getUTCFullYear();
    const solarMonth = vnDate.getUTCMonth() + 1;
    const solarDay = vnDate.getUTCDate();
    if (solarYear >= 1900 && solarYear <= 2100) {
      const lunar = solarToLunar(solarDay, solarMonth, solarYear, 7);
      return {
        viewYear: solarYear,
        viewLunarMonth: Math.max(1, Math.min(12, lunar.month)),
      };
    }
  } catch {
    // Fallback below if date conversion fails outside supported range
  }
  return {
    viewYear: now.getFullYear(),
    viewLunarMonth: Math.max(1, Math.min(12, now.getMonth() + 1)),
  };
}

/**
 * Normalizes a lunar month input into integer `1..12`.
 */
export function normalizeLunarMonth(month?: number): number {
  if (typeof month === 'number' && Number.isFinite(month)) {
    const rounded = Math.round(month);
    if (rounded >= 1 && rounded <= 12) return rounded;
  }
  return resolveDefaultLunarViewDate().viewLunarMonth;
}

/**
 * Ngũ Hổ Độn: Computes the exact Sexagenary Pillar (Can Chi) of Lunar Month `1..12`
 * from the Heavenly Stem index (`0=Giáp .. 9=Quý`) of `viewYear`.
 *
 * - Giáp(0) / Kỷ(5)  → Tháng 1 = Bính Dần
 * - Ất(1)   / Canh(6) → Tháng 1 = Mậu Dần
 * - Bính(2) / Tân(7)  → Tháng 1 = Canh Dần
 * - Đinh(3) / Nhâm(8) → Tháng 1 = Nhâm Dần
 * - Mậu(4)  / Quý(9)  → Tháng 1 = Giáp Dần
 * Progressing sequentially from Tháng 1 (Dần) to Tháng 12 (Sửu).
 */
export function computeLunarMonthPillar(
  yearStemIdx: number,
  lunarMonth: number,
): SexagenaryPillar {
  const m = Math.max(1, Math.min(12, Math.round(lunarMonth)));
  const monthBranchIdx = (m + 1) % 12; // Tháng 1 = Dần (2) .. Tháng 12 = Sửu (1)
  return getMonthPillarFromBranch(((yearStemIdx % 10) + 10) % 10, monthBranchIdx);
}

/**
 * Convenience helper returning the Can Chi pillar for `(viewYear, lunarMonth)`.
 */
export function getLunarMonthPillarForYear(
  viewYear: number,
  lunarMonth: number,
): SexagenaryPillar {
  const yearPillar = getYearPillar(viewYear);
  return computeLunarMonthPillar(yearPillar.stemIdx, lunarMonth);
}

/**
 * Returns the canonical 12-zodiac & Earthly Branch group metadata (`Tứ Sinh / Tứ Vượng / Tứ Mộ`).
 */
export function getBranchZodiacInfo(branch: BranchName): BranchZodiacMeta {
  return BRANCH_ZODIAC_META[branch];
}

/**
 * Returns the canonical Vòng Trường Sinh stage detail contextualized to `palaceKey`
 * using the bespoke 144-cell `CHANG_SHENG_PALACE_MATRIX`.
 */
export function getChangShengStageInfo(
  stageName: string,
  palaceKey: PalaceKey,
): ChangShengStageDetail {
  const normalizedName = stageName === 'Trường Sinh' ? 'Tràng Sinh' : stageName;
  const base = CHANG_SHENG_ENERGY_META[normalizedName] ?? CHANG_SHENG_ENERGY_META['Tràng Sinh'];
  const cell = getChangShengPalaceMatrixEntry(base.name, palaceKey);
  return {
    name: base.name,
    energyGroup: base.energyGroup,
    shortTooltip: cell.shortTooltip,
    palaceInterpretation: cell.detailedMeaning,
  };
}

/**
 * Places a 12-palace cycle starting with `Mệnh` at `anchorBranchIdx` and proceeding
 * counter-clockwise (`Mệnh → Huynh Đệ → Phu Thê → ... → Phụ Mẫu`, equivalent to
 * clockwise `Mệnh → Phụ Mẫu → Phúc Đức → ... → Huynh Đệ`).
 */
export function resolveLayeredPalaceSlot(
  prefix: 'ĐV.' | 'LN.' | 'TV.' | 'LNg.',
  anchorBranchIdx: number,
  branchIdx: number,
): { key: PalaceKey; baseName: string; prefixedName: string } {
  const seq = PALACE_SEQUENCE[mod12(anchorBranchIdx - branchIdx)];
  return {
    key: seq.key,
    baseName: seq.name,
    prefixedName: `${prefix} ${seq.name}`,
  };
}

export interface RawPalaceLayerInput {
  branchIdx: number;
  branch: BranchName;
  stemIdx: number;
  stem: StemName;
  element: FiveElement;
  palaceKey: PalaceKey;
  palaceName: string;
  majorPeriodStartAge: number;
  majorPeriodEndAge: number;
  tieuHanBranch: BranchName;
  changShengStarName: string;
  /** Non-`tu_hoa` natal base star names residing in this palace */
  natalBaseStarNames: string[];
}

export interface BuildPalaceLayeredMetaParams {
  palaces: RawPalaceLayerInput[];
  birthLunarYear: number;
  birthYearStemIdx: number;
  birthYearBranchIdx: number;
  effectiveBirthLunarMonth: number;
  birthHourBranchIdx: number;
  gender: 'male' | 'female';
  cucNumber: 2 | 3 | 4 | 5 | 6;
  menhBranchIdx: number;
  tieuHanStartBranchIdx: number;
  ruleConfig: Pick<TuViRuleConfig, 'tuHoaTable' | 'nguyetHanMode'>;
  viewYear: number;
  viewLunarMonth: number;
}

/**
 * Computes all 12 layers for all 12 palaces at `(viewYear, viewLunarMonth)`.
 * Returns a Map keyed by `branchIdx` (0..11).
 */
export function buildAllPalaceLayeredMeta(
  params: BuildPalaceLayeredMetaParams,
): Map<number, PalaceLayeredMeta> {
  const {
    palaces,
    birthLunarYear,
    birthYearStemIdx,
    effectiveBirthLunarMonth,
    birthHourBranchIdx,
    gender,
    cucNumber,
    menhBranchIdx,
    tieuHanStartBranchIdx,
    ruleConfig,
    viewYear,
  } = params;

  const viewLunarMonth = normalizeLunarMonth(params.viewLunarMonth);
  const byBranch = new Map<number, RawPalaceLayerInput>(palaces.map((p) => [p.branchIdx, p]));

  const viewYearPillar = getYearPillar(viewYear);
  const lunarAge = Math.max(1, viewYear - birthLunarYear + 1);
  const tuHoaTable = TU_HOA_TABLES[ruleConfig.tuHoaTable ?? 'nam_phai_ttl'];

  // Map every natal base star name -> host palace
  const starToPalace = new Map<string, RawPalaceLayerInput>();
  for (const p of palaces) {
    for (const sName of p.natalBaseStarNames) {
      if (!starToPalace.has(sName)) {
        starToPalace.set(sName, p);
      }
    }
  }

  // Active Đại Vận at `viewYear`
  const activeMajorPalace =
    palaces.find(
      (p) => lunarAge >= p.majorPeriodStartAge && lunarAge <= p.majorPeriodEndAge,
    ) ?? null;

  const activeMajorAnchorBranch = activeMajorPalace?.branchIdx ?? menhBranchIdx;
  const activeMajorPeriodName = activeMajorPalace
    ? `Đại Vận ${activeMajorPalace.stem} ${activeMajorPalace.branch} (${activeMajorPalace.majorPeriodStartAge}–${activeMajorPalace.majorPeriodEndAge} tuổi · Cung ${activeMajorPalace.palaceName})`
    : `Đồng Hạn (${lunarAge} tuổi · trước Đại Vận ${cucNumber}–${cucNumber + 9} tuổi)`;

  // Lưu Niên anchor = Lưu Thái Tuế branch = viewYearPillar.branchIdx
  const annualAnchorBranch = viewYearPillar.branchIdx;

  // Tiểu Vận anchor: palace whose `tieuHanBranch` matches `viewYearPillar.branch`
  // (Equivalently: male = tieuHanStart + (lunarAge - 1), female = tieuHanStart - (lunarAge - 1) when viewYear >= birthLunarYear)
  const currentMinorLimitPalace =
    palaces.find((p) => p.tieuHanBranch === viewYearPillar.branch) ??
    byBranch.get(
      gender === 'male'
        ? mod12(tieuHanStartBranchIdx + (lunarAge - 1))
        : mod12(tieuHanStartBranchIdx - (lunarAge - 1)),
    )!;
  const minorLimitAnchorBranch = currentMinorLimitPalace.branchIdx;

  // Lưu Nguyệt: compute which palace corresponds to Tháng 1 .. Tháng 12 in `viewYear`
  const nguyetAnchorBranch =
    (ruleConfig.nguyetHanMode ?? 'from_tieu_han') === 'from_tieu_han'
      ? minorLimitAnchorBranch
      : annualAnchorBranch;
  const month1BranchIdx = mod12(
    nguyetAnchorBranch - (effectiveBirthLunarMonth - 1) + birthHourBranchIdx,
  );
  const selectedMonthBranchIdx = mod12(month1BranchIdx + (viewLunarMonth - 1));

  // Layer 10: Pre-group Tứ Hóa đa tầng by host palace branchIdx
  const natalTransByBranch = new Map<number, PalaceTransformationEntry[]>();
  const majorTransByBranch = new Map<number, PalaceTransformationEntry[]>();
  const annualTransByBranch = new Map<number, PalaceTransformationEntry[]>();
  for (let b = 0; b < 12; b++) {
    natalTransByBranch.set(b, []);
    majorTransByBranch.set(b, []);
    annualTransByBranch.set(b, []);
  }

  const pushLayerTrans = (
    targetMap: Map<number, PalaceTransformationEntry[]>,
    stemIdx: number,
    layer: 'natal' | 'major_period' | 'annual',
    badgePrefix: 'H.' | 'ĐH.' | 'L.',
  ) => {
    const sourceStem = STEMS[((stemIdx % 10) + 10) % 10];
    const stars4 = tuHoaTable[((stemIdx % 10) + 10) % 10];
    stars4.forEach((starName, idx) => {
      const host = starToPalace.get(starName);
      if (!host) return;
      const type = TRANSFORMATION_TYPES[idx];
      const shortCode = SHORT_TRANSFORMATION_CODE[type];
      targetMap.get(host.branchIdx)!.push({
        type,
        shortCode,
        badgeLabel: `${badgePrefix}${shortCode}`,
        starName,
        layer,
        sourceStem,
      });
    });
  };

  pushLayerTrans(natalTransByBranch, birthYearStemIdx, 'natal', 'H.');
  if (activeMajorPalace) {
    pushLayerTrans(majorTransByBranch, activeMajorPalace.stemIdx, 'major_period', 'ĐH.');
  }
  pushLayerTrans(annualTransByBranch, viewYearPillar.stemIdx, 'annual', 'L.');

  // Layer 11: Compute outgoing Phi Hóa (12 × 4) and incoming Phi Hóa per palace
  const outgoingFlyingByBranch = new Map<number, PalaceFlyingStarsMeta>();
  const incomingFlyingByBranch = new Map<number, IncomingFlyingStarMeta[]>();
  for (let b = 0; b < 12; b++) {
    incomingFlyingByBranch.set(b, []);
  }

  for (const src of palaces) {
    const stars4 = tuHoaTable[src.stemIdx];
    const oppBranch = mod12(src.branchIdx + 6);

    const makeArrow = (idx: 0 | 1 | 2 | 3): PalaceFlyingArrowMeta => {
      const transformation = TRANSFORMATION_TYPES[idx];
      const star = stars4[idx];
      const dst = starToPalace.get(star) ?? src;
      const isSelf = dst.branchIdx === src.branchIdx;
      const isOppositeSelf = dst.branchIdx === oppBranch;

      incomingFlyingByBranch.get(dst.branchIdx)!.push({
        sourcePalaceKey: src.palaceKey,
        sourcePalace: src.palaceName,
        sourceBranch: src.branch,
        sourceStem: src.stem,
        transformation,
        star,
        isSelf,
        isOppositeSelf,
      });

      return {
        transformation,
        star,
        targetPalaceKey: dst.palaceKey,
        targetPalace: dst.palaceName,
        targetBranch: dst.branch,
        targetStemBranch: `${dst.stem} ${dst.branch}`,
        isSelf,
        isOppositeSelf,
      };
    };

    outgoingFlyingByBranch.set(src.branchIdx, {
      sourceStem: src.stem,
      loc: makeArrow(0),
      quyen: makeArrow(1),
      khoa: makeArrow(2),
      ky: makeArrow(3),
    });
  }

  // Assemble all 12 layers for each palace
  const cycleBase = Math.floor((lunarAge - 1) / 12) * 12;
  const result = new Map<number, PalaceLayeredMeta>();

  for (const p of palaces) {
    const palaceStemBranch = `${p.stem} ${p.branch}`;
    const zodiac = BRANCH_ZODIAC_META[p.branch];
    const changShengStage = getChangShengStageInfo(p.changShengStarName, p.palaceKey);

    const majorPeriodRange = `${p.majorPeriodStartAge}–${p.majorPeriodEndAge}`;
    const isCurrentMajorPeriod =
      activeMajorPalace !== null && activeMajorPalace.branchIdx === p.branchIdx;

    const dvSlot = resolveLayeredPalaceSlot('ĐV.', activeMajorAnchorBranch, p.branchIdx);
    const lnSlot = resolveLayeredPalaceSlot('LN.', annualAnchorBranch, p.branchIdx);
    const tvSlot = resolveLayeredPalaceSlot('TV.', minorLimitAnchorBranch, p.branchIdx);
    const lngSlot = resolveLayeredPalaceSlot('LNg.', selectedMonthBranchIdx, p.branchIdx);

    const isAnnualNatalPalace = p.branchIdx === annualAnchorBranch;
    const isCurrentMinorLimit = p.tieuHanBranch === viewYearPillar.branch;

    const tieuHanStep =
      gender === 'male'
        ? mod12(p.branchIdx - tieuHanStartBranchIdx)
        : mod12(tieuHanStartBranchIdx - p.branchIdx);
    const minorLimitAge = isCurrentMinorLimit ? lunarAge : Math.max(1, cycleBase + tieuHanStep + 1);

    const lunarMonthNumber = mod12(p.branchIdx - month1BranchIdx) + 1;
    const lunarMonthPillar = computeLunarMonthPillar(viewYearPillar.stemIdx, lunarMonthNumber);
    const isSelectedLunarMonth = lunarMonthNumber === viewLunarMonth;

    const layeredPalaceSummary =
      `Bản mệnh: ${p.palaceName} (${palaceStemBranch} · ${zodiac.animal} · ${zodiac.branchGroup} · đất ${changShengStage.name})` +
      ` | Đại Vận: ${dvSlot.prefixedName}` +
      ` | Lưu Niên ${viewYear}: ${lnSlot.prefixedName}` +
      ` | Tiểu Vận: ${tvSlot.prefixedName}` +
      ` | Lưu Nguyệt: Tháng ${lunarMonthNumber} (${lunarMonthPillar.label})`;

    result.set(p.branchIdx, {
      palaceStemBranch,
      palaceElement: p.element,
      zodiacAnimal: zodiac.animal,
      zodiacLabel: zodiac.zodiacLabel,
      zodiacDirection: zodiac.direction,
      branchGroup: zodiac.branchGroup,
      branchGroupRole: zodiac.branchGroupRole,
      branchGroupLabel: zodiac.branchGroupLabel,
      branchGroupMeaningVi: zodiac.groupMeaningVi,
      changShengStage,
      majorPeriodRange,
      isCurrentMajorPeriod,
      activeMajorPeriodName,
      majorPeriodPalaceKey: dvSlot.key,
      majorPeriodPalaceName: dvSlot.prefixedName,
      viewYear,
      viewYearStemBranch: viewYearPillar.label,
      annualPalaceKey: lnSlot.key,
      annualPalaceName: lnSlot.prefixedName,
      isAnnualNatalPalace,
      minorLimitBranch: p.tieuHanBranch,
      isCurrentMinorLimit,
      minorLimitAge,
      minorLimitPalaceKey: tvSlot.key,
      minorLimitPalaceName: tvSlot.prefixedName,
      viewLunarMonth,
      lunarMonthNumber,
      lunarMonthStemBranch: lunarMonthPillar.label,
      isSelectedLunarMonth,
      monthlyPalaceKey: lngSlot.key,
      monthlyPalaceName: lngSlot.prefixedName,
      natalTransformations: natalTransByBranch.get(p.branchIdx) ?? [],
      majorTransformations: majorTransByBranch.get(p.branchIdx) ?? [],
      annualTransformations: annualTransByBranch.get(p.branchIdx) ?? [],
      palaceFlyingStars: outgoingFlyingByBranch.get(p.branchIdx)!,
      incomingFlyingStars: incomingFlyingByBranch.get(p.branchIdx) ?? [],
      layeredPalaceSummary,
    });
  }

  return result;
}

/**
 * Re-exports `BRANCHES` order helper if callers pass branchIdx (0..11).
 */
export function getBranchZodiacInfoByIndex(branchIdx: number): BranchZodiacMeta {
  return BRANCH_ZODIAC_META[BRANCHES[mod12(branchIdx)]];
}

const PALACE_BRANCH_GROUP_PRACTICAL: Record<
  PalaceKey,
  Record<'Tứ Sinh' | 'Tứ Vượng' | 'Tứ Mộ', string>
> = {
  menh: {
    'Tứ Sinh': 'tính cách ưa chủ động khởi xướng, dễ đổi mới môi trường và trưởng thành rõ qua dịch chuyển',
    'Tứ Vượng': 'khí chất bộc lộ sắc nét, dễ tạo dấu ấn riêng và thu hút sự chú ý của tập thể',
    'Tứ Mộ': 'nội tâm kín đáo, chín chậm nhưng sức bền lớn, giỏi tích lũy kinh nghiệm dài hơi',
  },
  phu_mau: {
    'Tứ Sinh': 'nếp nhà năng động, cha mẹ hoặc cấp trên hay đi lại, đổi mới góc nhìn theo thời thế',
    'Tứ Vượng': 'cha mẹ và người dẫn dắt có cá tính rõ, nguyên tắc thẳng thắn và ảnh hưởng mạnh lên tư duy',
    'Tứ Mộ': 'gia phong trầm ổn, giữ nề nếp kín đáo, tình cảm quan tâm nhau thiên về hành động thực tế',
  },
  phuc_duc: {
    'Tứ Sinh': 'đời sống tinh thần ưa trải nghiệm mới, giải tỏa căng thẳng tốt nhất qua học hỏi hoặc thay đổi không gian',
    'Tứ Vượng': 'cảm xúc rõ ràng, gu thưởng thức tinh tế và cần môi trường tinh thần khoáng đạt',
    'Tứ Mộ': 'tâm thế hướng nội, hay suy tư sâu kín và tích lũy nội lực bền bỉ trong yên tĩnh',
  },
  dien_trach: {
    'Tứ Sinh': 'nhà cửa và không gian sống có xu hướng dịch chuyển, thay đổi bố cục hoặc mở rộng theo từng chặng',
    'Tứ Vượng': 'nơi ở dễ nằm khu vực sầm uất, thuận tiện giao tiếp và chú trọng diện mạo không gian sống',
    'Tứ Mộ': 'nền đất kho tàng thuận cho giữ tài sản cố định lâu dài, tích lũy bất động sản chậm nhưng chắc',
  },
  quan_loc: {
    'Tứ Sinh': 'công việc giàu tính khai mở, hay xoay chuyển dự án, đi công tác hoặc mở rộng thị trường mới',
    'Tứ Vượng': 'sự nghiệp dễ đứng ở vị trí nổi bật, khẳng định thương hiệu cá nhân và sức ảnh hưởng trực diện',
    'Tứ Mộ': 'sự nghiệp xây nền từng bước, thiên về tích lũy chuyên môn sâu, quản trị kho vận hoặc vận hành bền vững',
  },
  no_boc: {
    'Tứ Sinh': 'mạng lưới bạn bè, cộng sự biến động liên tục theo từng giai đoạn công việc và môi trường mới',
    'Tứ Vượng': 'vòng giao tế rộng, dễ thu hút nhân duyên xã hội và kết nối những người cá tính nổi trội',
    'Tứ Mộ': 'vòng quan hệ thu gọn, kín đáo, ít bạn mới ồ ạt nhưng có tính chọn lọc và gắn bó lâu năm',
  },
  thien_di: {
    'Tứ Sinh': 'bước ra xã hội rất hợp nhịp dịch chuyển, công tác xa hoặc lập nghiệp ở môi trường mới',
    'Tứ Vượng': 'khi ra ngoài dễ tạo sức hút mạnh, nổi bật trong giao tiếp và nhanh thành tâm điểm chú ý',
    'Tứ Mộ': 'khi ra xã hội giữ phong thái điềm tĩnh, quan sát kỹ và xây dựng uy tín bền vững thay vì phô trương',
  },
  tat_ach: {
    'Tứ Sinh': 'thể trạng nhạy với nhịp di chuyển, thay đổi giờ giấc sinh hoạt và cần giữ điều độ khi bận rộn',
    'Tứ Vượng': 'phản ứng cơ thể bộc lộ nhanh và rõ khi quá tải, thuận lợi phát hiện sớm để điều chỉnh kịp thời',
    'Tứ Mộ': 'áp lực thể chất và tinh thần dễ âm ỉ tích tụ bên trong, cần chủ động xả căng thẳng và khám định kỳ',
  },
  tai_bach: {
    'Tứ Sinh': 'dòng tiền linh hoạt, kiếm tốt từ cơ hội mới, luân chuyển giao dịch hoặc mở rộng nguồn thu',
    'Tứ Vượng': 'năng lực tạo thu nhập rõ nét, tiền gắn mạnh với uy tín cá nhân nhưng cũng dễ chi cho hình ảnh và giao tế',
    'Tứ Mộ': 'thiên hướng giữ tài sản chắc, ưu tiên tích lũy kho dự phòng và tăng trưởng tài chính bền vững',
  },
  tu_tuc: {
    'Tứ Sinh': 'nhịp tương tác với thế hệ trẻ hoặc đối tác góp vốn giàu tính năng động, thích đổi mới cách làm',
    'Tứ Vượng': 'con cái hoặc cộng sự đồng hành thường có cá tính sáng rõ, giàu sức sống và biểu đạt trực diện',
    'Tứ Mộ': 'gắn kết gia đình và hợp tác thiên về sự kín đáo, chắc chắn, bồi đắp trách nhiệm lâu dài',
  },
  phu_the: {
    'Tứ Sinh': 'nhân duyên dễ nảy sinh qua môi trường mới, công việc năng động hoặc sự dịch chuyển không gian',
    'Tứ Vượng': 'mối quan hệ giàu sức hút cảm xúc, người đồng hành có nét nổi bật và cần minh bạch ranh giới giao tế',
    'Tứ Mộ': 'tình cảm chín chậm mà sâu, coi trọng sự chung thủy, chia sẻ thực tế và xây tổ ấm bền vững',
  },
  huynh_de: {
    'Tứ Sinh': 'anh chị em hoặc đồng đội mỗi người một hướng năng động; dòng tiền mặt luân chuyển nhanh cần theo sát',
    'Tứ Vượng': 'anh chị em có cá tính độc lập, rõ quan điểm; thanh khoản tiền mặt gắn với nhịp mở rộng công việc',
    'Tứ Mộ': 'tình nghĩa anh em kín đáo bền bỉ, đặc biệt thuận cho việc giữ kho tiền mặt và tích trữ dự phòng dài hạn',
  },
};

const ENERGY_GROUP_PRACTICAL_MODIFIER: Record<
  PalaceKey,
  Record<'Khởi sinh' | 'Thịnh vượng' | 'Thu liễm' | 'Chuyển hóa', string>
> = {
  menh: {
    'Khởi sinh': 'lại thêm sức bật nuôi dưỡng đang mở đà nên càng trải nghiệm càng vững vàng',
    'Thịnh vượng': 'kết hợp khí lực sung mãn giúp bản thân dám nhận trọng trách và giữ sức bật cao',
    'Thu liễm': 'song do nhịp khí lắng xuống nên dễ hụt hơi nếu ôm đồm liên tục, cần phân bổ nghỉ ngơi hợp lý',
    'Chuyển hóa': 'lại thêm chiều sâu sàng lọc giúp bỏ bớt phần thừa để dồn lực vào thế mạnh cốt lõi',
  },
  phu_mau: {
    'Khởi sinh': 'cộng thêm nhịp hòa hợp đang tăng giúp dễ đón nhận sự nâng đỡ từ người đi trước',
    'Thịnh vượng': 'cộng thêm khí thế vững mạnh giúp tiếng nói của trưởng bối và cấp trên mang nhiều uy lực',
    'Thu liễm': 'nhưng nhịp khí thu liễm nhắc nên quan tâm sức khỏe người thân và rà kỹ văn thư thủ tục',
    'Chuyển hóa': 'gợi xu hướng chuyển giao dần từ phụ thuộc sang tự chủ, giữ sự tôn trọng điềm đạm',
  },
  phuc_duc: {
    'Khởi sinh': 'giúp nội tâm dễ tái tạo năng lượng và nuôi dưỡng niềm tin tích cực bền lâu',
    'Thịnh vượng': 'tạo độ dồi dào tinh thần, khả năng chống chịu áp lực tốt và tinh thần hào sảng',
    'Thu liễm': 'nhưng khí lực dễ chùng xuống khi quá tải suy nghĩ, rất cần khoảng lặng dưỡng tâm đều đặn',
    'Chuyển hóa': 'thúc đẩy sự buông bỏ chấp niệm cũ để tìm lại bình an sâu lắng từ bên trong',
  },
  dien_trach: {
    'Khởi sinh': 'mở ra vận sinh khí tốt cho việc từng bước gây dựng và nâng cấp nơi an cư',
    'Thịnh vượng': 'giúp không gian sống vượng khí, thuận lợi cho việc ổn định tổ ấm và gia tăng giá trị tài sản',
    'Thu liễm': 'đồng thời dễ phát sinh nhu cầu bảo trì, sửa chữa định kỳ hoặc tích sản chậm chắc từng bước',
    'Chuyển hóa': 'tạo thế thu gọn và tái sắp xếp lại nơi ở hoặc gom vốn gọn gàng cho kế hoạch nhà đất dài hạn',
  },
  quan_loc: {
    'Khởi sinh': 'tạo đà khởi đầu giàu tiềm năng, rất hợp học thêm kỹ năng mới và ươm mầm lộ trình dài',
    'Thịnh vượng': 'tiếp thêm lực đẩy mạnh để tăng tốc vị thế, đảm nhiệm dự án lớn và mở rộng uy tín nghề nghiệp',
    'Thu liễm': 'nên tránh đốt sức chạy nước rút kéo dài; ưu tiên tối ưu quy trình và giữ phong độ bền bỉ',
    'Chuyển hóa': 'báo hiệu nhịp sàng lọc nhiệm vụ cũ để chuyển sang hướng chuyên môn sắc gọn và thực chất hơn',
  },
  no_boc: {
    'Khởi sinh': 'thuận lợi gieo duyên hợp tác mới lành mạnh và gây dựng niềm tin từ đầu',
    'Thịnh vượng': 'tăng độ sôi nổi trong kết nối tập thể, dễ gặp cộng sự năng lực cao cùng thúc đẩy mục tiêu',
    'Thu liễm': 'nên tránh cả nể dàn trải, ưu tiên chăm sóc kỹ một số ít mối quan hệ đáng tin cậy',
    'Chuyển hóa': 'khiến mạng lưới tự sàng lọc theo thời gian, giữ lại những cộng sự thực sự đồng điệu và lâu bền',
  },
  thien_di: {
    'Khởi sinh': 'tạo thiện cảm tươi mới khi bước vào môi trường lạ, càng kiên trì mở rộng càng thuận',
    'Thịnh vượng': 'tăng mạnh độ tự tin và sức lan tỏa xã hội, đi xa hoặc giao thương dễ nắm thế chủ động',
    'Thu liễm': 'nhắc nên chuẩn bị kỹ hậu cần, giữ sức bền và chọn điểm đến chắc chắn trước khi xuất hành xa',
    'Chuyển hóa': 'hợp với việc rút kinh nghiệm từ bối cảnh bên ngoài để điều chỉnh chiến lược thích nghi thông minh',
  },
  tat_ach: {
    'Khởi sinh': 'cho thấy khả năng tự phục hồi tích cực khi duy trì thói quen dinh dưỡng và vận động sớm',
    'Thịnh vượng': 'giúp nền sinh lực tốt nhưng tránh cậy sức thức khuya hoặc để hỏa khí căng thẳng dâng cao',
    'Thu liễm': 'đòi hỏi chú trọng giữ ấm, ngủ đủ giấc và bảo dưỡng thể trạng định kỳ thay vì để mệt kéo dài',
    'Chuyển hóa': 'nhắc thay đổi tận gốc thói quen sinh hoạt cũ thiếu điều độ để cơ thể tái tạo bền vững',
  },
  tai_bach: {
    'Khởi sinh': 'mở nhịp nuôi dưỡng nguồn thu mới và hình thành thói quen tài chính kỷ luật từ gốc',
    'Thịnh vượng': 'giúp dòng tiền vận động mạnh mẽ, tăng cơ hội gia tăng thu nhập đi kèm kỷ luật kiểm soát chi',
    'Thu liễm': 'nên ưu tiên bảo toàn vốn, tránh dàn trải rủi ro cao và để sẵn quỹ dự phòng phòng khi dòng tiền chậm nhịp',
    'Chuyển hóa': 'thúc đẩy cơ cấu lại danh mục tài chính, cắt khoản chi rò rỉ để tích tụ nguồn lực chắc tay hơn',
  },
  tu_tuc: {
    'Khởi sinh': 'nuôi dưỡng sự gắn kết ấm áp và mở ra khởi đầu sáng cho các kế hoạch giáo dục hoặc đồng hành',
    'Thịnh vượng': 'tạo nguồn năng lượng sôi nổi, cần cân bằng giữa kỳ vọng cao và sự lắng nghe tôn trọng',
    'Thu liễm': 'nhắc giữ nhịp kiên nhẫn, quan tâm nhẹ nhàng và kiểm tra kỹ cam kết nếu có hợp tác góp vốn',
    'Chuyển hóa': 'hướng tới sự chắt lọc chất lượng gắn kết và phân định rõ trách nhiệm trong các kế hoạch chung',
  },
  phu_the: {
    'Khởi sinh': 'tạo không khí tươi mới để hai bên cùng học cách thấu hiểu và vun đắp dần theo thời gian',
    'Thịnh vượng': 'mang lại cảm xúc nồng nhiệt và chủ động, song cần tiết chế cái tôi để giữ hòa khí dài lâu',
    'Thu liễm': 'nhắc chủ động hâm nóng giao tiếp, tránh để bận rộn hay mệt mỏi làm nguội nhịp chia sẻ lứa đôi',
    'Chuyển hóa': 'giúp hai người bỏ qua những va chạm nhỏ để chuyển sang giai đoạn gắn bó chín chắn, thực tế hơn',
  },
  huynh_de: {
    'Khởi sinh': 'giúp kho tiền mặt và tình cảm anh em – đồng đội có đà tích tụ tích cực từng bước',
    'Thịnh vượng': 'tăng lực hỗ trợ qua lại giữa người thân cận và củng cố độ dày thanh khoản tài chính',
    'Thu liễm': 'nhắc theo sát dòng tiền mặt, tránh cho vay cảm tính và giữ sự rõ ràng trong chia sẻ việc nhà',
    'Chuyển hóa': 'tạo thế thu gọn khoản chi không cần thiết để giữ kho dự phòng kín kẽ và bền chặt hơn',
  },
};

/**
 * Synthesizes the concrete, real-life interaction between the palace's Earthly Branch group
 * (`Tứ Sinh / Tứ Vượng / Tứ Mộ` · 12 Zodiacs) and its Vòng Trường Sinh stage in the exact domain
 * of `palaceKey`.
 */
export function describeZodiacChangShengSynergy(
  palaceKey: PalaceKey,
  branch: BranchName,
  changShengName: string,
): string {
  const zodiac = BRANCH_ZODIAC_META[branch];
  const cs = CHANG_SHENG_ENERGY_META[changShengName] ?? CHANG_SHENG_ENERGY_META['Tràng Sinh'];
  const groupText = PALACE_BRANCH_GROUP_PRACTICAL[palaceKey][zodiac.branchGroup];
  const energyMod = ENERGY_GROUP_PRACTICAL_MODIFIER[palaceKey][cs.energyGroup];

  return `Đóng tại **${branch} (${zodiac.animal})** thuộc **${zodiac.branchGroupLabel}** (phương vị ${zodiac.direction}) trên đất **${cs.name}** (nhóm *${cs.energyGroup}*): ${groupText}, ${energyMod}.`;
}


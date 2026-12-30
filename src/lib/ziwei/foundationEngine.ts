/**
 * Deep ZiWei Foundation, Tuần–Triệt & 5-Layer Palace Connection Engine (Phase 1).
 *
 * Pure, Zod-validated pre-computation before interpretation:
 * 1. `computeFoundationProfile(chart, overallZiWeiScore?)`:
 *    - Âm Dương Thuận Lý / Nghịch Lý (Can năm sinh × Giới tính vs Địa Chi Mệnh)
 *    - Quan hệ Mệnh – Cục (đủ 5 trạng thái sinh/khắc/tỷ hòa)
 *    - Mệnh trên Đất nào (Lớp 1: Nạp Âm vs Địa Chi cung Mệnh + 12 cung; Lớp 2: Vòng Trường Sinh + Tứ Sinh/Vượng/Mộ)
 *    - Mệnh Chủ & Thân Chủ (tự động truy xuất cung tọa thủ thực tế, độ sáng, Tuần/Triệt, Cát/Sát)
 *    - Lai Nhân Cung (Can trùng Can năm sinh, NGHIÊM NGẶT loại trừ Tý và Sửu; Tự Lực vs Tha Lực; nối 4 Sinh Niên Tứ Hóa)
 *    - Cân Lượng Viên Thiên Cang (60 Hoa Giáp + 12 tháng + 30 ngày + 12 giờ → 51 bậc 2L1–7L1)
 * 2. `computeTuanTrietAnalysis(chart)`:
 *    - Phân loại 4 trạng thái (chỉ Tuần, chỉ Triệt, Tuần–Triệt đồng cung, gián tiếp/không dính)
 *    - Tương tác cụ thể với đúng các sao thực sự cư trú tại cung đó (0 rò rỉ sao ngoài cung)
 * 3. `computePalaceConnections(chart)`:
 *    - Đủ 5 lớp liên kết cho từng cung: Tam Hợp (2), Xung Chiếu (1), Giáp Cung (2 + 9 bộ Giáp Cát/Hung),
 *      Nhị Hợp (1), Lục Hại (1) và Phi Hóa 2 chiều.
 */

import { z } from 'zod';
import type { FiveElement } from '../../types/index.js';
import type { BranchName, StemName } from '../calendar/index.js';
import {
  CanLuongProfileSchema,
  computeCanLuongProfile,
  type CanLuongProfile,
} from './canLuongData.js';
import {
  LAI_NHAN_PALACE_KB,
  MENH_CHU_KB,
  THAN_CHU_KB,
  TUAN_TRIET_PALACE_KB,
} from './kb/foundationDictionaries.js';
import {
  getFlankingBranches,
  getOppositeBranch,
  getSixHarmonyBranch,
  getTrineBranches,
} from './relationships.js';
import type { IncomingFlyingStarMeta, PalaceFlyingStarsMeta } from './schema.js';
import type { PalaceData, PalaceKey, StarBrightness, TransformationType, ZiWeiChart } from './types.js';

const ELEMENT_GENERATES: Record<FiveElement, FiveElement> = {
  Mộc: 'Hỏa',
  Hỏa: 'Thổ',
  Thổ: 'Kim',
  Kim: 'Thủy',
  Thủy: 'Mộc',
};

const ELEMENT_CONTROLS: Record<FiveElement, FiveElement> = {
  Mộc: 'Thổ',
  Thổ: 'Thủy',
  Thủy: 'Hỏa',
  Hỏa: 'Kim',
  Kim: 'Mộc',
};

/** Lục Hại Địa Chi: Tý–Mùi, Sửu–Ngọ, Dần–Tỵ, Mão–Thìn, Thân–Hợi, Dậu–Tuất. */
export const LUC_HAI_BRANCH: readonly number[] = [7, 6, 5, 4, 3, 2, 1, 0, 11, 10, 9, 8];

export function getSixHarmBranch(branchIdx: number): number {
  return LUC_HAI_BRANCH[((branchIdx % 12) + 12) % 12];
}

const BRIGHTNESS_LABELS: Record<Exclude<StarBrightness, null>, string> = {
  M: 'Miếu địa',
  V: 'Vượng địa',
  Đ: 'Đắc địa',
  B: 'Bình hòa',
  H: 'Hãm địa',
};

const LUC_CAT_AND_PHUC_SET = new Set([
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
  'Thiên Khôi',
  'Thiên Việt',
  'Lộc Tồn',
  'Thiên Giải',
  'Địa Giải',
  'Giải Thần',
  'Ân Quang',
  'Thiên Quý',
  'Thiên Quan',
  'Thiên Phúc',
  'Thiên Đức',
  'Nguyệt Đức',
  'Long Đức',
  'Hồng Loan',
  'Thiên Hỷ',
]);

const MALEFIC_SET = new Set([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
  'Thiên Hình',
  'Kiếp Sát',
  'Bạch Hổ',
]);

/* ============================================================================
   ZOD SCHEMAS & TYPES
============================================================================ */

export type MenhCucRelationKey =
  | 'cuc_sinh_menh'
  | 'menh_sinh_cuc'
  | 'menh_khac_cuc'
  | 'cuc_khac_menh'
  | 'ty_hoa';

export type ElementOnLandRelationKey =
  | 'dat_sinh_menh'
  | 'ty_hoa'
  | 'menh_sinh_dat'
  | 'menh_khac_dat'
  | 'dat_khac_menh';

export const AmDuongAnalysisSchema = z.object({
  yearStem: z.string().min(1),
  yearPolarity: z.enum(['Dương', 'Âm']),
  yinYangGender: z.enum(['Dương Nam', 'Âm Nam', 'Dương Nữ', 'Âm Nữ']),
  menhBranch: z.string().min(1),
  menhBranchPolarity: z.enum(['Dương', 'Âm']),
  isThuanLy: z.boolean(),
  label: z.enum(['Âm Dương thuận lý', 'Âm Dương nghịch lý']),
  explanationVi: z.string().min(1),
});

export type AmDuongAnalysis = z.infer<typeof AmDuongAnalysisSchema>;

export const MenhCucAnalysisSchema = z.object({
  banMenhName: z.string().min(1),
  banMenhElement: z.enum(['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ']),
  cucName: z.string().min(1),
  cucElement: z.enum(['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ']),
  relationKey: z.enum([
    'cuc_sinh_menh',
    'menh_sinh_cuc',
    'menh_khac_cuc',
    'cuc_khac_menh',
    'ty_hoa',
  ]),
  label: z.string().min(1),
  explanationVi: z.string().min(1),
});

export type MenhCucAnalysis = z.infer<typeof MenhCucAnalysisSchema>;

export const PalaceLandAnalysisSchema = z.object({
  palaceKey: z.string().min(1),
  palaceName: z.string().min(1),
  stemBranch: z.string().min(1),
  landElement: z.enum(['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ']),
  banMenhVsLandKey: z.enum([
    'dat_sinh_menh',
    'ty_hoa',
    'menh_sinh_dat',
    'menh_khac_dat',
    'dat_khac_menh',
  ]),
  banMenhVsLandLabel: z.string().min(1),
  banMenhVsLandDetailVi: z.string().min(1),
  changShengStageName: z.string().min(1),
  changShengEnergyGroup: z.string().min(1),
  changShengPalaceMeaningVi: z.string().min(1),
  zodiacAnimal: z.string().min(1),
  branchGroupLabel: z.string().min(1),
  branchDirection: z.string().min(1),
});

export type PalaceLandAnalysis = z.infer<typeof PalaceLandAnalysisSchema>;

export const ElementOnLandAnalysisSchema = z.object({
  banMenhName: z.string().min(1),
  banMenhElement: z.enum(['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ']),
  menhStemBranch: z.string().min(1),
  menhLandElement: z.enum(['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ']),
  menhLandRelationKey: z.enum([
    'dat_sinh_menh',
    'ty_hoa',
    'menh_sinh_dat',
    'menh_khac_dat',
    'dat_khac_menh',
  ]),
  menhLandRelationLabel: z.string().min(1),
  menhLandExplanationVi: z.string().min(1),
  menhChangShengStage: z.string().min(1),
  menhChangShengEnergyGroup: z.string().min(1),
  menhChangShengMeaningVi: z.string().min(1),
  menhZodiacAnimal: z.string().min(1),
  menhBranchGroupLabel: z.string().min(1),
  byPalace: z.record(z.string(), PalaceLandAnalysisSchema),
});

export type ElementOnLandAnalysis = Omit<z.infer<typeof ElementOnLandAnalysisSchema>, 'byPalace'> & {
  byPalace: Record<PalaceKey, PalaceLandAnalysis>;
};

export const RulerResidenceDetailSchema = z.object({
  role: z.enum(['Mệnh Chủ', 'Thân Chủ']),
  starName: z.string().min(1),
  derivedRuleVi: z.string().min(1),
  hostPalaceKey: z.string().min(1),
  hostPalaceName: z.string().min(1),
  hostBranch: z.string().min(1),
  hostStemBranch: z.string().min(1),
  brightness: z.enum(['M', 'V', 'Đ', 'B', 'H']).nullable(),
  brightnessLabel: z.string().min(1),
  hasTuan: z.boolean(),
  hasTriet: z.boolean(),
  auspiciousStars: z.array(z.string()),
  maleficStars: z.array(z.string()),
  roleMeaningVi: z.string().min(1),
  evaluationVi: z.string().min(1),
});

export type RulerResidenceDetail = z.infer<typeof RulerResidenceDetailSchema> & {
  hostPalaceKey: PalaceKey;
  hostBranch: BranchName;
};

export const LaiNhanTransformationLinkSchema = z.object({
  type: z.enum(['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ']),
  starName: z.string().min(1),
  targetPalaceKey: z.string().min(1),
  targetPalaceName: z.string().min(1),
  targetStemBranch: z.string().min(1),
  fallsInSelfPalace: z.boolean(),
});

export const LaiNhanPalaceSchema = z.object({
  palaceKey: z.string().min(1),
  palaceName: z.string().min(1),
  stem: z.string().min(1),
  branch: z.string().min(1),
  branchIdx: z.number().int().min(2).max(11), // Strictly NEVER Tý (0) or Sửu (1)
  stemBranch: z.string().min(1),
  category: z.enum(['tu_luc', 'tha_luc']),
  isCoreSelfTriangle: z.boolean(),
  categoryLabelVi: z.string().min(1),
  lifeOriginThemeVi: z.string().min(1),
  karmaDynamicsVi: z.string().min(1),
  practicalGuidanceVi: z.string().min(1),
  birthYearTransformations: z.array(LaiNhanTransformationLinkSchema).length(4),
  transformationLinkSummaryVi: z.string().min(1),
});

export type LaiNhanPalaceInfo = Omit<z.infer<typeof LaiNhanPalaceSchema>, 'palaceKey' | 'stem' | 'branch' | 'birthYearTransformations'> & {
  palaceKey: PalaceKey;
  stem: StemName;
  branch: BranchName;
  birthYearTransformations: Array<{
    type: TransformationType;
    starName: string;
    targetPalaceKey: PalaceKey;
    targetPalaceName: string;
    targetStemBranch: string;
    fallsInSelfPalace: boolean;
  }>;
};

export const FoundationProfileSchema = z.object({
  amDuongAnalysis: AmDuongAnalysisSchema,
  menhCucAnalysis: MenhCucAnalysisSchema,
  elementOnLandAnalysis: ElementOnLandAnalysisSchema,
  menhChuDetail: RulerResidenceDetailSchema,
  thanChuDetail: RulerResidenceDetailSchema,
  laiNhanPalace: LaiNhanPalaceSchema,
  canLuongProfile: CanLuongProfileSchema,
});

export interface FoundationProfile {
  amDuongAnalysis: AmDuongAnalysis;
  menhCucAnalysis: MenhCucAnalysis;
  elementOnLandAnalysis: ElementOnLandAnalysis;
  menhChuDetail: RulerResidenceDetail;
  thanChuDetail: RulerResidenceDetail;
  laiNhanPalace: LaiNhanPalaceInfo;
  canLuongProfile: CanLuongProfile;
}

/* ============================================================================
   1.1 FOUNDATION PROFILE COMPUTATION
============================================================================ */

export function evaluateMenhCucRelation(
  banMenhElement: FiveElement,
  cucElement: FiveElement,
): { relationKey: MenhCucRelationKey; label: string; explanationVi: string } {
  if (ELEMENT_GENERATES[cucElement] === banMenhElement) {
    return {
      relationKey: 'cuc_sinh_menh',
      label: 'Cục sinh Mệnh',
      explanationVi: `Cục hành ${cucElement} tương sinh cho Bản Mệnh hành ${banMenhElement}: hoàn cảnh và môi trường sống có xu hướng nâng đỡ, tiếp lực cho bản thân nên gặp thời dễ thuận đà phát triển.`,
    };
  }
  if (ELEMENT_GENERATES[banMenhElement] === cucElement) {
    return {
      relationKey: 'menh_sinh_cuc',
      label: 'Mệnh sinh Cục',
      explanationVi: `Bản Mệnh hành ${banMenhElement} sinh xuất cho Cục hành ${cucElement}: bạn thường phải chủ động bỏ tâm huyết, công sức xây dựng tập thể hoặc chăm lo môi trường trước rồi mới gặt hái thành quả bền lâu.`,
    };
  }
  if (ELEMENT_CONTROLS[banMenhElement] === cucElement) {
    return {
      relationKey: 'menh_khac_cuc',
      label: 'Mệnh khắc Cục',
      explanationVi: `Bản Mệnh hành ${banMenhElement} khắc chế Cục hành ${cucElement}: ý chí tự chủ mạnh, có khả năng chủ động xoay chuyển và định hình hoàn cảnh theo kế hoạch của mình; tuy tốn sức hơn lúc đầu nhưng nắm quyền chủ động.`,
    };
  }
  if (ELEMENT_CONTROLS[cucElement] === banMenhElement) {
    return {
      relationKey: 'cuc_khac_menh',
      label: 'Cục khắc Mệnh',
      explanationVi: `Cục hành ${cucElement} khắc Bản Mệnh hành ${banMenhElement}: thời cuộc và khuôn khổ bên ngoài thường đặt ra nhiều thử thách, rào cản ở giai đoạn đầu; đòi hỏi sự kiên trì tôi luyện, linh hoạt chọn đúng thời điểm để bật lên vững vàng.`,
    };
  }
  return {
    relationKey: 'ty_hoa',
    label: 'Mệnh – Cục Tỷ Hòa',
    explanationVi: `Bản Mệnh và Cục đồng hành ${banMenhElement} (Tỷ Hòa): khí chất bản thân và nhịp hoàn cảnh hòa đồng ổn định, tự lực vững vàng và ít bị xáo trộn cực đoan bởi ngoại cảnh.`,
  };
}

export function evaluateElementOnLand(
  banMenhElement: FiveElement,
  landElement: FiveElement,
  palaceName: string,
  stemBranch: string,
): { relationKey: ElementOnLandRelationKey; label: string; detailVi: string } {
  if (ELEMENT_GENERATES[landElement] === banMenhElement) {
    return {
      relationKey: 'dat_sinh_menh',
      label: 'Đất sinh Mệnh (Đắc địa dưỡng khí)',
      detailVi: `Đất cung ${palaceName} (${stemBranch}, hành ${landElement}) tương sinh cho Bản Mệnh hành ${banMenhElement} — thế đắc địa dưỡng khí, giúp duy trì sức bền và dễ phát huy thực lực một cách tự nhiên.`,
    };
  }
  if (landElement === banMenhElement) {
    return {
      relationKey: 'ty_hoa',
      label: 'Đất tỷ hòa Mệnh (Đồng khí vững vàng)',
      detailVi: `Đất cung ${palaceName} (${stemBranch}, hành ${landElement}) đồng khí Tỷ Hòa với Bản Mệnh hành ${banMenhElement} — nền tảng ổn định, đồng điệu và dễ giữ thế cân bằng dài hạn.`,
    };
  }
  if (ELEMENT_GENERATES[banMenhElement] === landElement) {
    return {
      relationKey: 'menh_sinh_dat',
      label: 'Mệnh sinh Đất (Tiết khí cho môi trường)',
      detailVi: `Bản Mệnh hành ${banMenhElement} sinh xuất cho đất cung ${palaceName} (${stemBranch}, hành ${landElement}) — bản thân phải bỏ nhiều tâm sức nuôi dưỡng phương diện này trước khi thu quả ngọt.`,
    };
  }
  if (ELEMENT_CONTROLS[banMenhElement] === landElement) {
    return {
      relationKey: 'menh_khac_dat',
      label: 'Mệnh khắc Đất (Chủ động khai phá)',
      detailVi: `Bản Mệnh hành ${banMenhElement} khắc chế đất cung ${palaceName} (${stemBranch}, hành ${landElement}) — bạn có xu hướng chủ động cải tạo, kiểm soát lĩnh vực này bằng ý chí; tốn công lực nhưng làm chủ cuộc chơi.`,
    };
  }
  return {
    relationKey: 'dat_khac_menh',
    label: 'Đất khắc Mệnh (Áp lực nền tảng)',
    detailVi: `Đất cung ${palaceName} (${stemBranch}, hành ${landElement}) khắc Bản Mệnh hành ${banMenhElement} — tạo sức ép nền tảng khiến bạn phải rèn bản lĩnh thích nghi, giữ kỷ luật và không nên nóng vội đốt cháy giai đoạn.`,
  };
}

function locateRulerResidence(
  chart: ZiWeiChart,
  role: 'Mệnh Chủ' | 'Thân Chủ',
  starName: string,
  derivedRuleVi: string,
): RulerResidenceDetail {
  const menh = chart.palaces.find((p) => p.isMenh) ?? chart.palaces[0];
  let hostPalace = menh;
  let matchedBrightness: StarBrightness = null;

  for (const p of chart.palaces) {
    const found = p.stars.find((s) => s.temporalLayer === 'natal' && s.name === starName);
    if (found) {
      hostPalace = p;
      matchedBrightness = found.brightness;
      break;
    }
  }

  const auspiciousStars = hostPalace.stars
    .filter((s) => s.temporalLayer === 'natal' && s.name !== starName && LUC_CAT_AND_PHUC_SET.has(s.name))
    .map((s) => s.name);
  const maleficStars = hostPalace.stars
    .filter((s) => s.temporalLayer === 'natal' && s.name !== starName && MALEFIC_SET.has(s.name))
    .map((s) => s.name);

  const brightnessLabel = matchedBrightness ? BRIGHTNESS_LABELS[matchedBrightness] : 'Đắc vị';
  const roleMeaningVi =
    role === 'Mệnh Chủ'
      ? (MENH_CHU_KB[starName]?.role ?? 'chủ về khí chất cốt lõi bẩm sinh')
      : (THAN_CHU_KB[starName]?.role ?? 'chủ về hướng phát triển và chỗ đứng hậu vận');

  const conditionParts: string[] = [];
  if (matchedBrightness === 'M' || matchedBrightness === 'V') {
    conditionParts.push(`ở thế sáng (${brightnessLabel}), phát huy rõ nét nền tảng`);
  } else if (matchedBrightness === 'Đ') {
    conditionParts.push(`ở thế ${brightnessLabel}, vận hành khá vững vàng`);
  } else if (matchedBrightness === 'H') {
    conditionParts.push(`ở thế ${brightnessLabel}, đòi hỏi rèn giũa kiên nhẫn để chuyển hóa`);
  } else {
    conditionParts.push(`vận hành ôn hòa tại cung ${hostPalace.palaceName}`);
  }

  if (auspiciousStars.length > 0) {
    conditionParts.push(`được cát tinh nâng đỡ (${auspiciousStars.slice(0, 3).join(', ')})`);
  }
  if (maleficStars.length > 0) {
    conditionParts.push(`có sát tinh đồng cung thử thách (${maleficStars.slice(0, 3).join(', ')})`);
  }
  if (hostPalace.hasTuan && hostPalace.hasTriet) {
    conditionParts.push('chịu ảnh hưởng Tuần–Triệt đồng cung nên nhịp phát chậm lại ở tiền vận');
  } else if (hostPalace.hasTuan) {
    conditionParts.push('gặp Tuần nên cần đi chậm mà chắc');
  } else if (hostPalace.hasTriet) {
    conditionParts.push('gặp Triệt nên giai đoạn trước 30 tuổi dễ có điều chỉnh hướng đi');
  }

  const extraTip =
    role === 'Mệnh Chủ'
      ? (MENH_CHU_KB[starName]?.watchout ? ` Lưu ý: ${MENH_CHU_KB[starName].watchout}.` : '')
      : (THAN_CHU_KB[starName]?.lateLifeDirection ? ` Xu hướng hậu vận: ${THAN_CHU_KB[starName].lateLifeDirection}.` : '');

  return {
    role,
    starName,
    derivedRuleVi,
    hostPalaceKey: hostPalace.palaceKey,
    hostPalaceName: hostPalace.palaceName,
    hostBranch: hostPalace.branch,
    hostStemBranch: `${hostPalace.stem} ${hostPalace.branch}`,
    brightness: matchedBrightness,
    brightnessLabel,
    hasTuan: hostPalace.hasTuan,
    hasTriet: hostPalace.hasTriet,
    auspiciousStars,
    maleficStars,
    roleMeaningVi,
    evaluationVi: `${role} ${starName} (${roleMeaningVi}) hiện tọa thủ tại cung ${hostPalace.palaceName} (${hostPalace.stem} ${hostPalace.branch}), ${conditionParts.join('; ')}.${extraTip}`,
  };
}

/**
 * Finds the canonical **Lai Nhân Cung** from the birth year Heavenly Stem,
 * STRICTLY excluding `Tý` (branchIdx = 0) and `Sửu` (branchIdx = 1).
 *
 * Since the 10 palaces from `Dần (2)` through `Hợi (11)` carry all 10 Heavenly Stems bijectively,
 * every birth year stem resolves uniquely to a palace in `[2..11]` (if year stem appears at Tý & Dần,
 * Dần is chosen; if at Sửu & Mão, Mão is chosen).
 */
export function resolveLaiNhanPalace(chart: ZiWeiChart): LaiNhanPalaceInfo {
  const yearStem = chart.pillars.year.stem;
  const candidate =
    chart.palaces.find(
      (p) => p.stem === yearStem && p.branchIdx !== 0 && p.branchIdx !== 1,
    ) ??
    chart.palaces.find((p) => p.branchIdx >= 2) ??
    chart.palaces[0];

  const kb = LAI_NHAN_PALACE_KB[candidate.palaceKey];

  const SELF_PALACES = new Set<PalaceKey>([
    'menh',
    'tai_bach',
    'quan_loc',
    'dien_trach',
    'phuc_duc',
    'tat_ach',
  ]);

  const birthTransTypes: TransformationType[] = ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'];
  const birthYearTransformations = birthTransTypes.map((tType) => {
    for (const p of chart.palaces) {
      const hit = p.stars.find(
        (s) =>
          s.temporalLayer === 'natal' &&
          s.category !== 'tu_hoa' &&
          s.transformations.some((tr) => tr.layer === 'natal' && tr.type === tType),
      );
      if (hit) {
        return {
          type: tType,
          starName: hit.name,
          targetPalaceKey: p.palaceKey,
          targetPalaceName: p.palaceName,
          targetStemBranch: `${p.stem} ${p.branch}`,
          fallsInSelfPalace: SELF_PALACES.has(p.palaceKey),
        };
      }
    }
    return {
      type: tType,
      starName: 'Chưa xác định',
      targetPalaceKey: candidate.palaceKey,
      targetPalaceName: candidate.palaceName,
      targetStemBranch: `${candidate.stem} ${candidate.branch}`,
      fallsInSelfPalace: SELF_PALACES.has(candidate.palaceKey),
    };
  });

  const loc = birthYearTransformations[0];
  const quyen = birthYearTransformations[1];
  const khoa = birthYearTransformations[2];
  const ky = birthYearTransformations[3];
  const selfCount = birthYearTransformations.filter((x) => x.fallsInSelfPalace).length;

  const transformationLinkSummaryVi = `Từ gốc Lai Nhân Cung ${candidate.palaceName} (Can ${candidate.stem} trùng Can năm sinh, đã loại trừ Tý–Sửu), 4 nguồn Sinh Niên Tứ Hóa lan tỏa tới: Hóa Lộc (${loc.starName}) tại ${loc.targetPalaceName}, Hóa Quyền (${quyen.starName}) tại ${quyen.targetPalaceName}, Hóa Khoa (${khoa.starName}) tại ${khoa.targetPalaceName}, và Hóa Kỵ (${ky.starName}) tại ${ky.targetPalaceName} (${selfCount}/4 hóa đóng ở Ngã cung).`;

  return {
    palaceKey: candidate.palaceKey,
    palaceName: candidate.palaceName,
    stem: candidate.stem,
    branch: candidate.branch,
    branchIdx: candidate.branchIdx,
    stemBranch: `${candidate.stem} ${candidate.branch}`,
    category: kb.category,
    isCoreSelfTriangle: kb.isCoreSelfTriangle,
    categoryLabelVi: kb.categoryLabelVi,
    lifeOriginThemeVi: kb.lifeOriginThemeVi,
    karmaDynamicsVi: kb.karmaDynamicsVi,
    practicalGuidanceVi: kb.practicalGuidanceVi,
    birthYearTransformations,
    transformationLinkSummaryVi,
  };
}

/**
 * Computes the complete Foundation Profile (`foundationProfile`) for any `ZiWeiChart`.
 */
export function computeFoundationProfile(
  chart: ZiWeiChart,
  overallZiWeiScore?: number,
): FoundationProfile {
  const menh = chart.palaces.find((p) => p.isMenh) ?? chart.palaces[0];

  // 1. Âm Dương Thuận Lý / Nghịch Lý
  const yearPolarity: 'Dương' | 'Âm' = chart.pillars.year.stemIdx % 2 === 0 ? 'Dương' : 'Âm';
  const menhBranchPolarity: 'Dương' | 'Âm' = menh.branchIdx % 2 === 0 ? 'Dương' : 'Âm';
  const isThuanLy = yearPolarity === menhBranchPolarity;
  const amDuongAnalysis: AmDuongAnalysis = {
    yearStem: chart.pillars.year.stem,
    yearPolarity,
    yinYangGender: chart.yinYangGender,
    menhBranch: menh.branch,
    menhBranchPolarity,
    isThuanLy,
    label: isThuanLy ? 'Âm Dương thuận lý' : 'Âm Dương nghịch lý',
    explanationVi: isThuanLy
      ? `${chart.yinYangGender} (Can năm ${chart.pillars.year.stem} thuộc ${yearPolarity}) gặp cung Mệnh đóng tại đất ${menh.branch} (cũng thuộc ${menhBranchPolarity}) → Âm Dương thuận lý: bản chất bên trong và hoàn cảnh biểu hiện đồng cực nên dễ hòa nhịp môi trường, thuận đà phát huy năng lực tự nhiên.`
      : `${chart.yinYangGender} (Can năm ${chart.pillars.year.stem} thuộc ${yearPolarity}) gặp cung Mệnh đóng tại đất ${menh.branch} (thuộc ${menhBranchPolarity}, trái cực) → Âm Dương nghịch lý: nội tâm thường có sự trăn trở giữa mong muốn cá nhân và nhịp môi trường, dễ trải qua va đập rèn luyện sớm hơn nhưng nhờ vậy tôi luyện được bản lĩnh linh hoạt, sâu sắc.`,
  };

  // 2. Quan hệ Mệnh – Cục (5 states)
  const mcEval = evaluateMenhCucRelation(chart.banMenh.element, chart.cuc.element);
  const menhCucAnalysis: MenhCucAnalysis = {
    banMenhName: chart.banMenh.name,
    banMenhElement: chart.banMenh.element,
    cucName: chart.cuc.name,
    cucElement: chart.cuc.element,
    relationKey: mcEval.relationKey,
    label: mcEval.label,
    explanationVi: mcEval.explanationVi,
  };

  // 3. Mệnh trên Đất nào (Layer 1: Nạp Âm vs Địa Chi + Layer 2: Vòng Trường Sinh & Con Giáp)
  const byPalace = {} as Record<PalaceKey, PalaceLandAnalysis>;
  for (const p of chart.palaces) {
    const landRel = evaluateElementOnLand(
      chart.banMenh.element,
      p.element,
      p.palaceName,
      `${p.stem} ${p.branch}`,
    );
    const meta = p.layeredMeta;
    byPalace[p.palaceKey] = {
      palaceKey: p.palaceKey,
      palaceName: p.palaceName,
      stemBranch: `${p.stem} ${p.branch}`,
      landElement: p.element,
      banMenhVsLandKey: landRel.relationKey,
      banMenhVsLandLabel: landRel.label,
      banMenhVsLandDetailVi: landRel.detailVi,
      changShengStageName: meta.changShengStage.name,
      changShengEnergyGroup: meta.changShengStage.energyGroup,
      changShengPalaceMeaningVi: meta.changShengStage.palaceInterpretation,
      zodiacAnimal: meta.zodiacAnimal,
      branchGroupLabel: meta.branchGroupLabel,
      branchDirection: meta.zodiacDirection,
    };
  }
  const menhLand = byPalace[menh.palaceKey];
  const elementOnLandAnalysis: ElementOnLandAnalysis = {
    banMenhName: chart.banMenh.name,
    banMenhElement: chart.banMenh.element,
    menhStemBranch: menhLand.stemBranch,
    menhLandElement: menhLand.landElement,
    menhLandRelationKey: menhLand.banMenhVsLandKey,
    menhLandRelationLabel: menhLand.banMenhVsLandLabel,
    menhLandExplanationVi: menhLand.banMenhVsLandDetailVi,
    menhChangShengStage: menhLand.changShengStageName,
    menhChangShengEnergyGroup: menhLand.changShengEnergyGroup,
    menhChangShengMeaningVi: menhLand.changShengPalaceMeaningVi,
    menhZodiacAnimal: menhLand.zodiacAnimal,
    menhBranchGroupLabel: menhLand.branchGroupLabel,
    byPalace,
  };

  // 4. Mệnh Chủ & Thân Chủ with actual residence lookup
  const menhChuDetail = locateRulerResidence(
    chart,
    'Mệnh Chủ',
    chart.menhChu,
    `Theo Địa Chi cung Mệnh (${menh.branch})`,
  );
  const thanChuDetail = locateRulerResidence(
    chart,
    'Thân Chủ',
    chart.thanChu,
    `Theo Địa Chi năm sinh (${chart.pillars.year.branch})`,
  );

  // 5. Lai Nhân Cung (strictly excluding Tý and Sửu)
  const laiNhanPalace = resolveLaiNhanPalace(chart);

  // 6. Cân Lượng Viên Thiên Cang
  const canLuongProfile = computeCanLuongProfile(chart, overallZiWeiScore);

  return {
    amDuongAnalysis,
    menhCucAnalysis,
    elementOnLandAnalysis,
    menhChuDetail,
    thanChuDetail,
    laiNhanPalace,
    canLuongProfile,
  };
}

/* ============================================================================
   1.2 TUẦN – TRIỆT DEEP ANALYSIS (4 STATES + ZERO OFF-SCOPE STAR LEAKS)
============================================================================ */

export type TuanTrietStatus =
  | 'tuan_triet_dong_cung'
  | 'tuan_only'
  | 'triet_only'
  | 'projected_only'
  | 'none';

export type TuanTrietNetEffect =
  | 'cuu_giai'
  | 'kim_ham'
  | 'hai_chieu'
  | 'gian_tiep'
  | 'trung_tinh';

export interface ProjectedTuanTrietSource {
  palaceKey: PalaceKey;
  palaceName: string;
  stemBranch: string;
  relationLabel: 'Xung chiếu' | 'Tam hợp';
  hasTuan: boolean;
  hasTriet: boolean;
}

export interface PalaceTuanTrietDetail {
  palaceKey: PalaceKey;
  palaceName: string;
  stemBranch: string;
  status: TuanTrietStatus;
  statusLabelVi: string;
  directTuan: boolean;
  directTriet: boolean;
  projectedFromPalaces: ProjectedTuanTrietSource[];
  netEffect: TuanTrietNetEffect;
  netEffectLabelVi: string;
  earlyVsLateLifeVi: string;
  palaceSpecificNarrativeVi: string;
  /** Strictly references ONLY stars actually residing in this palace (zero hallucination risk) */
  starInteractions: string[];
  compactTooltipVi: string;
}

export interface TuanTrietChartAnalysis {
  tuanPalaces: Array<{ palaceKey: PalaceKey; palaceName: string; stemBranch: string }>;
  trietPalaces: Array<{ palaceKey: PalaceKey; palaceName: string; stemBranch: string }>;
  overlapPalaces: Array<{ palaceKey: PalaceKey; palaceName: string; stemBranch: string }>;
  salvagedPalaces: Array<{ palaceKey: PalaceKey; palaceName: string; reasonVi: string }>;
  constrainedPalaces: Array<{ palaceKey: PalaceKey; palaceName: string; reasonVi: string }>;
  summaryVi: string;
  byPalace: Record<PalaceKey, PalaceTuanTrietDetail>;
}

const WEALTH_MOBILITY_STARS = new Set(['Lộc Tồn', 'Thiên Mã']);

/**
 * Computes comprehensive Tuần – Triệt analysis across all 12 palaces.
 * Strict Scope Guarantee: every star named inside `byPalace[K].starInteractions` is
 * guaranteed to reside inside palace `K`'s natal stars (`palace.stars`).
 */
export function computeTuanTrietAnalysis(chart: ZiWeiChart): TuanTrietChartAnalysis {
  const byBranch = new Map<number, PalaceData>(chart.palaces.map((p) => [p.branchIdx, p]));
  const tuanPalaces: Array<{ palaceKey: PalaceKey; palaceName: string; stemBranch: string }> = [];
  const trietPalaces: Array<{ palaceKey: PalaceKey; palaceName: string; stemBranch: string }> = [];
  const overlapPalaces: Array<{ palaceKey: PalaceKey; palaceName: string; stemBranch: string }> = [];
  const salvagedPalaces: Array<{ palaceKey: PalaceKey; palaceName: string; reasonVi: string }> = [];
  const constrainedPalaces: Array<{ palaceKey: PalaceKey; palaceName: string; reasonVi: string }> = [];

  const byPalace = {} as Record<PalaceKey, PalaceTuanTrietDetail>;

  for (const p of chart.palaces) {
    const stemBranch = `${p.stem} ${p.branch}`;
    if (p.hasTuan) {
      tuanPalaces.push({ palaceKey: p.palaceKey, palaceName: p.palaceName, stemBranch });
    }
    if (p.hasTriet) {
      trietPalaces.push({ palaceKey: p.palaceKey, palaceName: p.palaceName, stemBranch });
    }
    if (p.hasTuan && p.hasTriet) {
      overlapPalaces.push({ palaceKey: p.palaceKey, palaceName: p.palaceName, stemBranch });
    }

    const opp = byBranch.get(getOppositeBranch(p.branchIdx));
    const [tr1Idx, tr2Idx] = getTrineBranches(p.branchIdx);
    const tr1 = byBranch.get(tr1Idx);
    const tr2 = byBranch.get(tr2Idx);

    const projectedFromPalaces: ProjectedTuanTrietSource[] = [];
    for (const [src, relLabel] of [
      [opp, 'Xung chiếu'] as const,
      [tr1, 'Tam hợp'] as const,
      [tr2, 'Tam hợp'] as const,
    ]) {
      if (src && (src.hasTuan || src.hasTriet)) {
        projectedFromPalaces.push({
          palaceKey: src.palaceKey,
          palaceName: src.palaceName,
          stemBranch: `${src.stem} ${src.branch}`,
          relationLabel: relLabel,
          hasTuan: src.hasTuan,
          hasTriet: src.hasTriet,
        });
      }
    }

    const directHasAny = p.hasTuan || p.hasTriet;
    const status: TuanTrietStatus =
      p.hasTuan && p.hasTriet
        ? 'tuan_triet_dong_cung'
        : p.hasTuan
          ? 'tuan_only'
          : p.hasTriet
            ? 'triet_only'
            : projectedFromPalaces.length > 0
              ? 'projected_only'
              : 'none';

    const statusLabelVi =
      status === 'tuan_triet_dong_cung'
        ? 'Tuần – Triệt đồng cung'
        : status === 'tuan_only'
          ? 'Gặp Tuần Trung Không Vong'
          : status === 'triet_only'
            ? 'Gặp Triệt Lộ Không Vong'
            : status === 'projected_only'
              ? 'Chịu ảnh hưởng gián tiếp từ Tuần/Triệt đối cung – tam hợp'
              : 'Không dính trực tiếp Tuần – Triệt';

    const earlyVsLateLifeVi =
      status === 'tuan_triet_dong_cung'
        ? 'Cả Tuần lẫn Triệt đồng cung tạo ngưỡng đóng khung mạnh ở giai đoạn đầu đời (dễ chậm nhịp hoặc phải đổi hướng khác dự tính ban đầu); nhưng khi đi qua tuổi 30 lực Triệt dịu dần, tạo thế "khó trước dễ sau" nếu tích lũy kiên định.'
        : status === 'tuan_only'
          ? 'Tuần ảnh hưởng êm, đều và kéo dài cả đời (kể cả hậu vận): làm chậm nhịp bộc phát nhưng giữ nền vững, che chở rất tốt cho cung Vô Chính Diệu và làm dịu bớt độ hung của sát tinh.'
          : status === 'triet_only'
            ? 'Triệt tác động mạnh và gắt nhất ở tiền vận (trước ~30 tuổi) — dễ gây trắc trở khởi đầu, rẽ hướng đột ngột hoặc hãm lực chính tinh sáng; từ sau 30 tuổi lực Triệt giảm dần giúp vận hành thông thoáng hơn.'
            : status === 'projected_only'
              ? `Bản cung không bị đóng khung trực tiếp, nhưng nhận khí cản/điều tiết gián tiếp từ ${projectedFromPalaces.map((x) => `${x.palaceName} (${x.relationLabel}, ${x.hasTuan && x.hasTriet ? 'Tuần–Triệt' : x.hasTuan ? 'Tuần' : 'Triệt'})`).join(', ')}.`
              : 'Cung vận hành trực diện theo khí chất các sao bản cung mà không chịu lực đóng khung của Tuần hay Triệt.';

    const kbEntry = TUAN_TRIET_PALACE_KB[p.palaceKey];
    const palaceSpecificNarrativeVi =
      status === 'tuan_triet_dong_cung'
        ? kbEntry.dongCung
        : status === 'tuan_only'
          ? kbEntry.tuanOnly
          : status === 'triet_only'
            ? kbEntry.trietOnly
            : earlyVsLateLifeVi;

    const starInteractions: string[] = [];
    let rescueSignals = 0;
    let constrainSignals = 0;

    if (directHasAny) {
      const natalStars = p.stars.filter((s) => s.temporalLayer === 'natal' && s.category !== 'tu_hoa');
      const brightMajors = natalStars.filter(
        (s) => s.category === 'chinh_tinh' && (s.brightness === 'M' || s.brightness === 'V'),
      );
      const dimMajors = natalStars.filter(
        (s) => s.category === 'chinh_tinh' && s.brightness === 'H',
      );
      const residentMalefics = natalStars.filter((s) => MALEFIC_SET.has(s.name));
      const residentHoaKyStars = natalStars.filter((s) =>
        s.transformations.some((tr) => tr.layer === 'natal' && tr.type === 'Hóa Kỵ'),
      );
      const residentWealthMobility = natalStars.filter(
        (s) =>
          WEALTH_MOBILITY_STARS.has(s.name) ||
          s.transformations.some((tr) => tr.layer === 'natal' && tr.type === 'Hóa Lộc'),
      );

      if (p.isVoChinhDieu) {
        rescueSignals += 2;
        starInteractions.push(
          `Gặp cung Vô Chính Diệu (Chính vị đắc cách): ${status === 'tuan_triet_dong_cung' ? 'Tuần–Triệt' : p.hasTuan ? 'Tuần' : 'Triệt'} đóng vai trò bức chắn giữ khí cho cung không có chính tinh, giúp ổn định nền tảng và thu hút ánh sáng xung chiếu tốt hơn.`,
        );
      }

      if (brightMajors.length > 0) {
        constrainSignals += 1;
        const names = brightMajors.map((s) => `${s.name} (${s.brightness})`).join(', ');
        starInteractions.push(
          `Gặp chính tinh sáng (${names}): làm giảm tốc độ bộc phát sớm ở giai đoạn đầu, đòi hỏi tích lũy bài bản và đi đường dài thì thực lực mới bung hết.`,
        );
      }

      if (dimMajors.length > 0 || residentMalefics.length > 0 || residentHoaKyStars.length > 0) {
        rescueSignals += 1;
        const items: string[] = [
          ...dimMajors.map((s) => `${s.name} (H)`),
          ...residentMalefics.map((s) => s.name),
          ...residentHoaKyStars.map((s) => `${s.name} hóa Kỵ`),
        ];
        const uniqueItems = Array.from(new Set(items));
        starInteractions.push(
          `Chế sát & cứu giải (${uniqueItems.join(', ')}): lực Không Vong kìm bớt độ gắt và sự bốc đồng của các yếu tố bất lợi, giúp biến nguy thành an nếu biết giữ kỷ luật.`,
        );
      }

      if (residentWealthMobility.length > 0) {
        constrainSignals += 1;
        const items = residentWealthMobility.map((s) =>
          s.transformations.some((tr) => tr.layer === 'natal' && tr.type === 'Hóa Lộc')
            ? `${s.name} hóa Lộc`
            : s.name,
        );
        starInteractions.push(
          `Thế tài lộc/di chuyển gặp Không–Triệt (${items.join(', ')}): dòng tiền hoặc cơ hội khởi đầu dễ bị chững nhịp hay hao hụt nếu vội vã; nên chia nhỏ bước đi và luôn có quỹ dự phòng.`,
        );
      }

      if (starInteractions.length === 0) {
        starInteractions.push(
          `Các sao bản cung ở mức trung tính khi gặp ${status === 'tuan_triet_dong_cung' ? 'Tuần–Triệt' : p.hasTuan ? 'Tuần' : 'Triệt'}, tạo nhịp tiến triển chín chậm nhưng chắc chắn.`,
        );
      }
    }

    let netEffect: TuanTrietNetEffect = 'trung_tinh';
    let netEffectLabelVi = 'Trung tính (Không dính trực tiếp)';
    if (directHasAny) {
      if (rescueSignals > constrainSignals) {
        netEffect = 'cuu_giai';
        netEffectLabelVi = 'Thiên về Cứu giải / Chế sát';
        salvagedPalaces.push({
          palaceKey: p.palaceKey,
          palaceName: p.palaceName,
          reasonVi: p.isVoChinhDieu
            ? 'trấn giữ cung Vô Chính Diệu giúp vững khí'
            : 'kìm chế sát tinh/chính tinh hãm giúp giảm hung khí',
        });
      } else if (constrainSignals > rescueSignals) {
        netEffect = 'kim_ham';
        netEffectLabelVi = 'Thiên về Kìm nhịp phát sớm';
        constrainedPalaces.push({
          palaceKey: p.palaceKey,
          palaceName: p.palaceName,
          reasonVi: 'làm chậm nhịp bộc phát của sao sáng hoặc tài/dịch chuyển ở tiền vận',
        });
      } else {
        netEffect = 'hai_chieu';
        netEffectLabelVi = 'Hai chiều (Vừa chế sát vừa làm chậm nhịp đầu)';
        salvagedPalaces.push({
          palaceKey: p.palaceKey,
          palaceName: p.palaceName,
          reasonVi: 'chế bớt hung khí đồng thời rèn nhịp tích lũy chậm chắc',
        });
      }
    } else if (projectedFromPalaces.length > 0) {
      netEffect = 'gian_tiep';
      netEffectLabelVi = 'Ảnh hưởng gián tiếp từ đối cung / tam hợp';
    }

    const compactTooltipVi = directHasAny
      ? `${statusLabelVi} (${netEffectLabelVi}) — ${earlyVsLateLifeVi}`
      : statusLabelVi;

    byPalace[p.palaceKey] = {
      palaceKey: p.palaceKey,
      palaceName: p.palaceName,
      stemBranch,
      status,
      statusLabelVi,
      directTuan: p.hasTuan,
      directTriet: p.hasTriet,
      projectedFromPalaces,
      netEffect,
      netEffectLabelVi,
      earlyVsLateLifeVi,
      palaceSpecificNarrativeVi,
      starInteractions,
      compactTooltipVi,
    };
  }

  const tuanText = tuanPalaces.map((x) => `${x.palaceName} (${x.stemBranch})`).join(' và ');
  const trietText = trietPalaces.map((x) => `${x.palaceName} (${x.stemBranch})`).join(' và ');
  const overlapText =
    overlapPalaces.length > 0
      ? ` Đặc biệt có Tuần–Triệt đồng cung tại ${overlapPalaces.map((x) => x.palaceName).join(', ')}.`
      : '';
  const summaryVi = `Tuần Trung Không Vong đóng tại ${tuanText}; Triệt Lộ Không Vong đóng tại ${trietText}.${overlapText}`;

  return {
    tuanPalaces,
    trietPalaces,
    overlapPalaces,
    salvagedPalaces,
    constrainedPalaces,
    summaryVi,
    byPalace,
  };
}

/* ============================================================================
   1.3 5-LAYER PALACE CONNECTION NETWORK (TAM HỢP · XUNG · GIÁP · NHỊ HỢP · LỤC HẠI · PHI HÓA)
============================================================================ */

export interface ConnectedPalaceSummary {
  palaceKey: PalaceKey;
  palaceName: string;
  stemBranch: string;
  majorStars: string[];
  hasTuan: boolean;
  hasTriet: boolean;
}

export interface FlankingPatternHit {
  name: string;
  nature: 'cat' | 'hung';
  detailVi: string;
}

export interface PalaceConnectionNetwork {
  palaceKey: PalaceKey;
  palaceName: string;
  tamHop: [ConnectedPalaceSummary, ConnectedPalaceSummary];
  xungChieu: ConnectedPalaceSummary;
  giapCung: [ConnectedPalaceSummary, ConnectedPalaceSummary];
  flankingPatterns: FlankingPatternHit[];
  nhiHop: ConnectedPalaceSummary;
  lucHai: ConnectedPalaceSummary;
  phiHoaOutgoing: PalaceFlyingStarsMeta;
  phiHoaIncoming: IncomingFlyingStarMeta[];
}

function summarizePalaceNode(p: PalaceData): ConnectedPalaceSummary {
  return {
    palaceKey: p.palaceKey,
    palaceName: p.palaceName,
    stemBranch: `${p.stem} ${p.branch}`,
    majorStars: p.stars
      .filter((s) => s.category === 'chinh_tinh' && s.temporalLayer === 'natal')
      .map((s) => (s.brightness ? `${s.name} (${s.brightness})` : s.name)),
    hasTuan: p.hasTuan,
    hasTriet: p.hasTriet,
  };
}

function hasNatalStar(p: PalaceData, name: string): boolean {
  return p.stars.some((s) => s.temporalLayer === 'natal' && s.name === name);
}

function hasNatalTuHoaType(p: PalaceData, tType: TransformationType): boolean {
  return p.stars.some(
    (s) =>
      s.temporalLayer === 'natal' &&
      s.transformations.some((tr) => tr.layer === 'natal' && tr.type === tType),
  );
}

function detectFlankingPatterns(prev: PalaceData, next: PalaceData): FlankingPatternHit[] {
  const hits: FlankingPatternHit[] = [];

  const checkSplitPair = (
    starA: string,
    starB: string,
    label: string,
    nature: 'cat' | 'hung',
    detailVi: string,
  ) => {
    const ab = hasNatalStar(prev, starA) && hasNatalStar(next, starB);
    const ba = hasNatalStar(prev, starB) && hasNatalStar(next, starA);
    if (ab || ba) {
      hits.push({ name: label, nature, detailVi });
    }
  };

  checkSplitPair(
    'Thái Dương',
    'Thái Âm',
    'Giáp Nhật Nguyệt',
    'cat',
    `Hai cung giáp (${prev.palaceName} và ${next.palaceName}) kẹp đôi sáng chiếu, tăng khí lực quý hiển và sự hanh thông.`,
  );
  checkSplitPair(
    'Tả Phụ',
    'Hữu Bật',
    'Giáp Tả Hữu',
    'cat',
    `Hai bên có bộ phụ tá nâng đỡ (${prev.palaceName} – ${next.palaceName}), dễ gặp người đồng hành đắc lực.`,
  );
  checkSplitPair(
    'Văn Xương',
    'Văn Khúc',
    'Giáp Xương Khúc',
    'cat',
    `Hai bên kẹp bộ văn tinh (${prev.palaceName} – ${next.palaceName}), bổ trợ mạnh về học vấn, danh tiếng và sự tinh tế.`,
  );
  checkSplitPair(
    'Thiên Khôi',
    'Thiên Việt',
    'Giáp Khôi Việt',
    'cat',
    `Hai bên kẹp bộ quý nhân (${prev.palaceName} – ${next.palaceName}), thường có người nâng đỡ đúng thời điểm.`,
  );

  // Giáp Lộc Quyền Khoa: each flanking palace holds at least one of (Lộc Tồn, Hóa Lộc, Hóa Quyền, Hóa Khoa)
  const prevHasAuspTrans =
    hasNatalStar(prev, 'Lộc Tồn') ||
    hasNatalTuHoaType(prev, 'Hóa Lộc') ||
    hasNatalTuHoaType(prev, 'Hóa Quyền') ||
    hasNatalTuHoaType(prev, 'Hóa Khoa');
  const nextHasAuspTrans =
    hasNatalStar(next, 'Lộc Tồn') ||
    hasNatalTuHoaType(next, 'Hóa Lộc') ||
    hasNatalTuHoaType(next, 'Hóa Quyền') ||
    hasNatalTuHoaType(next, 'Hóa Khoa');
  if (prevHasAuspTrans && nextHasAuspTrans) {
    hits.push({
      name: 'Giáp Lộc Quyền Khoa',
      nature: 'cat',
      detailVi: `Hai cung kề bên (${prev.palaceName} và ${next.palaceName}) đều có cát hóa/lộc tinh che chở, tạo thế hậu thuẫn thực lực và uy tín.`,
    });
  }

  checkSplitPair(
    'Kình Dương',
    'Đà La',
    'Giáp Kình Đà',
    'hung',
    `Hai bên bị cặp sát tinh kẹp (${prev.palaceName} – ${next.palaceName}), tạo sức ép cạnh tranh hoặc trì hoãn đòi hỏi giữ nguyên tắc kỷ luật.`,
  );
  checkSplitPair(
    'Địa Không',
    'Địa Kiếp',
    'Giáp Không Kiếp',
    'hung',
    `Hai bên có thế biến động mạnh kẹp lại (${prev.palaceName} – ${next.palaceName}), cần quản trị rủi ro chắc chắn và tránh quyết định liều lĩnh.`,
  );
  checkSplitPair(
    'Hỏa Tinh',
    'Linh Tinh',
    'Giáp Hỏa Linh',
    'hung',
    `Hai cung kề bên tạo nhiệt lực thúc ép (${prev.palaceName} – ${next.palaceName}), dễ gặp tình huống gấp gáp đòi hỏi giữ sự điềm tĩnh.`,
  );
  checkSplitPair(
    'Cô Thần',
    'Quả Tú',
    'Giáp Cô Quả',
    'hung',
    `Hai bên kẹp thế khép kín (${prev.palaceName} – ${next.palaceName}), dễ có cảm giác tự gánh vác một mình, cần chủ động chia sẻ cởi mở hơn.`,
  );

  return hits;
}

/**
 * Computes the complete 5-layer connection network for all 12 palaces.
 */
export function computePalaceConnections(
  chart: ZiWeiChart,
): Record<PalaceKey, PalaceConnectionNetwork> {
  const byBranch = new Map<number, PalaceData>(chart.palaces.map((p) => [p.branchIdx, p]));
  const result = {} as Record<PalaceKey, PalaceConnectionNetwork>;

  for (const p of chart.palaces) {
    const [tr1Idx, tr2Idx] = getTrineBranches(p.branchIdx);
    const oppIdx = getOppositeBranch(p.branchIdx);
    const [fl1Idx, fl2Idx] = getFlankingBranches(p.branchIdx);
    const nhIdx = getSixHarmonyBranch(p.branchIdx);
    const lhIdx = getSixHarmBranch(p.branchIdx);

    const tr1 = byBranch.get(tr1Idx)!;
    const tr2 = byBranch.get(tr2Idx)!;
    const opp = byBranch.get(oppIdx)!;
    const fl1 = byBranch.get(fl1Idx)!;
    const fl2 = byBranch.get(fl2Idx)!;
    const nh = byBranch.get(nhIdx)!;
    const lh = byBranch.get(lhIdx)!;

    result[p.palaceKey] = {
      palaceKey: p.palaceKey,
      palaceName: p.palaceName,
      tamHop: [summarizePalaceNode(tr1), summarizePalaceNode(tr2)],
      xungChieu: summarizePalaceNode(opp),
      giapCung: [summarizePalaceNode(fl1), summarizePalaceNode(fl2)],
      flankingPatterns: detectFlankingPatterns(fl1, fl2),
      nhiHop: summarizePalaceNode(nh),
      lucHai: summarizePalaceNode(lh),
      phiHoaOutgoing: p.layeredMeta.palaceFlyingStars,
      phiHoaIncoming: p.layeredMeta.incomingFlyingStars,
    };
  }

  return result;
}

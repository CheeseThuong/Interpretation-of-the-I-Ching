/**
 * Severe Risk, Malefic Cluster & Multi-Layer Transit Danger Engine (`src/lib/ziwei/riskEngine.ts`).
 *
 * Pure deterministic detector (Zod-validated) adhering to Strict Scope Isolation:
 * - Reads ONLY `ownStars` + `tamPhuongStars` (+ `flankingStars` strictly for explicit flanking pairs
 *   like Giáp Không Kiếp / Giáp Kình Đà / Kình Đà giáp Kỵ). NEVER leaks `nhiHopStars`.
 *
 * Classifies risk into 4 explicit tiers: `low` | `moderate` | `high` | `critical`.
 * Detects 4 severe natal risk categories + real Mitigation Score (`unmitigatedDanger`) +
 * Multi-Layer Transit Danger (`evaluateTransitDanger`: Đại Vận × Lưu Niên × Tiểu Vận).
 */

import { z } from 'zod';
import { computeZiWeiDeepAnalytics } from './deepAnalytics.js';
import { getOrComputeYearChart } from './multiYearForecast.js';
import { extractPalaceSubgraph, getFlankingBranches } from './relationships.js';
import { getSevereStarRiskRecord } from './kb/severeRiskStarKb.js';
import type { PalaceData, PalaceKey, PlacedStar, ZiWeiChart } from './types.js';

/* ============================================================================
   1. ZOD SCHEMAS & TYPES
============================================================================ */

export const SevereRiskLevelSchema = z.enum(['low', 'moderate', 'high', 'critical']);
export type SevereRiskLevel = z.infer<typeof SevereRiskLevelSchema>;

export const SevereRiskCategorySchema = z.enum([
  'life_safety_hazard',
  'financial_ruin_risk',
  'legal_scandal_risk',
  'relationship_breakdown_risk',
]);
export type SevereRiskCategory = z.infer<typeof SevereRiskCategorySchema>;

export const RiskTriggerFindingSchema = z.object({
  category: SevereRiskCategorySchema,
  categoryLabelVi: z.string().min(1),
  rawSeverity: SevereRiskLevelSchema,
  headlineVi: z.string().min(1),
  triggerStars: z.array(z.string()),
  detailVi: z.string().min(1),
  defensiveProtocolVi: z.string().min(1),
});
export type RiskTriggerFinding = z.infer<typeof RiskTriggerFindingSchema>;

export const PalaceRiskAssessmentSchema = z.object({
  palaceKey: z.string().min(1),
  palaceName: z.string().min(1),
  stemBranch: z.string().min(1),
  riskLevel: SevereRiskLevelSchema,
  rawRiskLevel: SevereRiskLevelSchema,
  unmitigatedDanger: z.boolean(),
  mitigationScore: z.number().min(0).max(100),
  mitigationFactors: z.array(z.string()),
  mitigationNoteVi: z.string(),
  scoreCap: z.number().min(0).max(100).nullable(),
  categories: z.array(SevereRiskCategorySchema),
  findings: z.array(RiskTriggerFindingSchema),
  severeResidentMalefics: z.array(
    z.object({
      name: z.string(),
      brightness: z.string().nullable(),
      isHam: z.boolean(),
      severeShadowAndRisk: z.string(),
      activationCondition: z.string(),
      defensiveProtocol: z.string(),
    }),
  ),
  candidHeadlineVi: z.string(),
  toneProportionDirective: z.enum(['75_cat_25_caution', '50_50_balanced', '75_risk_25_defense']),
});

export type PalaceRiskAssessment = Omit<z.infer<typeof PalaceRiskAssessmentSchema>, 'palaceKey'> & {
  palaceKey: PalaceKey;
};

export const TransitDangerYearSchema = z.object({
  year: z.number().int(),
  yearPillarLabel: z.string().min(1),
  lunarAge: z.number().int(),
  riskLevel: SevereRiskLevelSchema,
  dangerScore: z.number().min(0).max(100),
  activeMajorPeriodPalaceKey: z.string().nullable(),
  activeMajorPeriodPalaceName: z.string(),
  activeMajorPeriodRange: z.string(),
  luuThaiTuePalaceName: z.string(),
  tieuHanPalaceName: z.string(),
  affectedCategories: z.array(SevereRiskCategorySchema),
  triggeredFormations: z.array(z.string()),
  convergedDoubleMalefics: z.array(z.string()),
  warningHeadlineVi: z.string(),
  defensiveDirectiveVi: z.string(),
});
export type TransitDangerYear = z.infer<typeof TransitDangerYearSchema>;

export const DangerousDecadeAlertSchema = z.object({
  palaceKey: z.string().min(1),
  palaceName: z.string().min(1),
  stemBranch: z.string().min(1),
  startAge: z.number().int(),
  endAge: z.number().int(),
  startYear: z.number().int(),
  endYear: z.number().int(),
  riskLevel: SevereRiskLevelSchema,
  categories: z.array(SevereRiskCategorySchema),
  summaryVi: z.string(),
});
export type DangerousDecadeAlert = Omit<z.infer<typeof DangerousDecadeAlertSchema>, 'palaceKey'> & {
  palaceKey: PalaceKey;
};

export const TransitDangerReportSchema = z.object({
  targetYear: z.number().int(),
  targetYearDanger: TransitDangerYearSchema,
  criticalYears: z.array(TransitDangerYearSchema),
  dangerousDecades: z.array(DangerousDecadeAlertSchema),
  scannedYearRange: z.tuple([z.number().int(), z.number().int()]),
});

export interface TransitDangerReport {
  targetYear: number;
  targetYearDanger: TransitDangerYear;
  criticalYears: TransitDangerYear[];
  dangerousDecades: DangerousDecadeAlert[];
  allScannedYears: Record<number, TransitDangerYear>;
  scannedYearRange: [number, number];
}

export interface ChartSevereRiskReport {
  byPalace: Record<PalaceKey, PalaceRiskAssessment>;
  severePalaces: PalaceRiskAssessment[];
  overallRiskLevel: SevereRiskLevel;
  hasUnmitigatedCritical: boolean;
  activeCategories: SevereRiskCategory[];
  transitDanger: TransitDangerReport | null;
  criticalYears: TransitDangerYear[];
  dangerousDecades: DangerousDecadeAlert[];
  executiveWarningVi: string;
}

export const RISK_CATEGORY_LABELS_VI: Record<SevereRiskCategory, string> = {
  life_safety_hazard: 'An toàn Thân thể, Tai nạn Nặng & Tính mạng',
  financial_ruin_risk: 'Mất Trắng Tài Sản, Phá Sản & Vỡ Nợ',
  legal_scandal_risk: 'Pháp Lý, Kiện Tụng & Thị Phi Nặng',
  relationship_breakdown_risk: 'Đổ Vỡ Gia Đạo, Hôn Nhân & Cô Độc',
};

export const RISK_LEVEL_LABELS_VI: Record<SevereRiskLevel, string> = {
  low: 'Bình hòa / Cát lợi',
  moderate: 'Áp lực vừa / Cần lưu ý',
  high: 'Cảnh báo cao / Rủi ro rõ rệt',
  critical: 'Cảnh báo đỏ / Nguy cơ đặc biệt',
};

const RISK_ORDER: Record<SevereRiskLevel, number> = {
  low: 0,
  moderate: 1,
  high: 2,
  critical: 3,
};

function maxRisk(a: SevereRiskLevel, b: SevereRiskLevel): SevereRiskLevel {
  return RISK_ORDER[a] >= RISK_ORDER[b] ? a : b;
}

/* ============================================================================
   2. STAR SETS & HELPER PREDICATES (STRICT SCOPE ONLY)
============================================================================ */

const SIX_SAT_SET = new Set([
  'Kình Dương',
  'Đà La',
  'Địa Không',
  'Địa Kiếp',
  'Hỏa Tinh',
  'Linh Tinh',
]);

const SEVERE_AUX_SET = new Set([
  'Kình Dương',
  'Đà La',
  'Địa Không',
  'Địa Kiếp',
  'Hỏa Tinh',
  'Linh Tinh',
  'Hóa Kỵ',
  'Thiên Hình',
  'Bạch Hổ',
  'Tang Môn',
  'Kiếp Sát',
  'Lưu Hà',
  'Thiên Không',
  'Phá Toái',
  'Quan Phù',
  'Đại Hao',
  'Tiểu Hao',
  'Cô Thần',
  'Quả Tú',
  'Thiên Khốc',
  'Thiên Hư',
  'Phục Binh',
  'Bệnh Phù',
  'Tử Phù',
  'Thiên La',
  'Địa Võng',
]);

const STRONG_RESCUE_AUX_SET = new Set([
  'Thiên Giải',
  'Địa Giải',
  'Nguyệt Đức',
  'Thiên Đức',
  'Ân Quang',
  'Thiên Quý',
  'Giải Thần',
  'Thiên Quan',
  'Thiên Phúc',
  'Long Đức',
]);

const WEAK_LAND_STAGES = new Set(['Tuyệt', 'Tử', 'Bệnh']);

const LIFE_SAFETY_AXIS = new Set<PalaceKey>(['menh', 'tat_ach', 'thien_di', 'phu_mau']);
const FINANCIAL_RUIN_AXIS = new Set<PalaceKey>(['tai_bach', 'dien_trach', 'huynh_de', 'menh']);
const LEGAL_SCANDAL_AXIS = new Set<PalaceKey>(['quan_loc', 'menh', 'phu_mau', 'thien_di', 'no_boc']);
const RELATIONSHIP_AXIS = new Set<PalaceKey>(['phu_the', 'phuc_duc']);

interface ScopedStarView {
  name: string;
  brightness: PlacedStar['brightness'];
  category: PlacedStar['category'];
  hasNatalKy: boolean;
  hasNatalKhoa: boolean;
  hasNatalLoc: boolean;
  isOwn: boolean;
  sourcePalaceName: string;
}

function collectStrictCoreStars(
  chart: ZiWeiChart,
  palace: PalaceData,
): {
  own: ScopedStarView[];
  core: ScopedStarView[];
  flankingNames: Set<string>;
} {
  const sub = extractPalaceSubgraph(chart, palace.palaceKey);
  const toViews = (p: PalaceData, isOwn: boolean): ScopedStarView[] =>
    p.stars
      .filter((s) => s.temporalLayer === 'natal')
      .map((s) => ({
        name: s.name,
        brightness: s.brightness,
        category: s.category,
        hasNatalKy: s.name === 'Hóa Kỵ' || s.transformations.some((t) => t.layer === 'natal' && t.type === 'Hóa Kỵ'),
        hasNatalKhoa: s.name === 'Hóa Khoa' || s.transformations.some((t) => t.layer === 'natal' && t.type === 'Hóa Khoa'),
        hasNatalLoc: s.name === 'Hóa Lộc' || s.transformations.some((t) => t.layer === 'natal' && t.type === 'Hóa Lộc'),
        isOwn,
        sourcePalaceName: p.palaceName,
      }));

  const own = toViews(sub.target, true);
  const core = [
    ...own,
    ...toViews(sub.trines[0], false),
    ...toViews(sub.trines[1], false),
    ...toViews(sub.opposite, false),
  ];

  const [flA, flB] = getFlankingBranches(palace.branchIdx);
  const flankingNames = new Set<string>();
  for (const fp of chart.palaces) {
    if (fp.branchIdx === flA || fp.branchIdx === flB) {
      for (const s of fp.stars) {
        if (s.temporalLayer === 'natal') flankingNames.add(s.name);
      }
    }
  }

  return { own, core, flankingNames };
}

function hasStar(list: ScopedStarView[], name: string): boolean {
  return list.some((s) => s.name === name);
}

function hasHoaKy(list: ScopedStarView[]): boolean {
  return list.some((s) => s.hasNatalKy);
}

function hasHoaKhoa(list: ScopedStarView[]): boolean {
  return list.some((s) => s.hasNatalKhoa);
}

function hasHoaLoc(list: ScopedStarView[]): boolean {
  return list.some((s) => s.hasNatalLoc);
}

function findMajor(list: ScopedStarView[], name: string): ScopedStarView | undefined {
  return list.find((s) => s.category === 'chinh_tinh' && s.name === name);
}

/* ============================================================================
   3. REAL MITIGATION SCORE EVALUATOR (`mitigationScore` & `unmitigatedDanger`)
============================================================================ */

function evaluateMitigationStrength(
  palace: PalaceData,
  own: ScopedStarView[],
  core: ScopedStarView[],
  hasFinancialLocVoidConflict: boolean,
): {
  mitigationScore: number;
  mitigationFactors: string[];
  hasStrongMitigation: boolean;
} {
  let score = 0;
  const factors: string[] = [];

  // 1. Imperial / Shelter Major Stars at Miếu địa directly in own palace (strongest classical rescue)
  for (const protectorName of ['Thiên Phủ', 'Thiên Lương', 'Tử Vi'] as const) {
    const ownProt = findMajor(own, protectorName);
    if (ownProt && ownProt.brightness === 'M') {
      score += 26;
      factors.push(`${protectorName} (Miếu địa) tọa thủ trực tiếp hóa giải sát khí`);
    } else {
      const coreProt = findMajor(core, protectorName);
      if (coreProt && coreProt.brightness === 'M') {
        score += 11;
        factors.push(`${protectorName} (Miếu địa) từ ${coreProt.sourcePalaceName} chiếu trợ`);
      }
    }
  }

  // 2. Hóa Khoa directly in own or core scope
  if (hasHoaKhoa(own)) {
    score += 18;
    factors.push('Hóa Khoa tọa thủ bản cung giúp hóa giải hung họa và giữ tỉnh táo');
  } else if (hasHoaKhoa(core)) {
    score += 8;
    factors.push('Hóa Khoa từ Tam Phương chiếu về hỗ trợ chế giải');
  }

  // 3. Classical Giải / Đức / Quang Quý rescue stars
  const ownRescuers = own.filter((s) => STRONG_RESCUE_AUX_SET.has(s.name));
  const outerRescuers = core.filter((s) => !s.isOwn && STRONG_RESCUE_AUX_SET.has(s.name));

  if (ownRescuers.length > 0) {
    const pts = Math.min(28, ownRescuers.length * 12);
    score += pts;
    factors.push(
      `Phúc thiện/Giải tinh tọa thủ (${ownRescuers.map((r) => r.name).join(', ')}) giảm bớt lực sát phá`,
    );
  }
  if (outerRescuers.length > 0) {
    const pts = Math.min(12, outerRescuers.length * 5);
    score += pts;
    factors.push(
      `Phúc giải tinh chiếu hội (${outerRescuers
        .slice(0, 3)
        .map((r) => `${r.name} [${r.sourcePalaceName}]`)
        .join(', ')})`,
    );
  }

  // 4. Tuần / Triệt properly subduing Hãm majors or heavy Sát tinh (EXCEPT when breaking Lộc Tồn/Hóa Lộc in financial ruin!)
  const hasOwnMaleficsOrHam =
    own.some((s) => SIX_SAT_SET.has(s.name)) ||
    own.some((s) => s.category === 'chinh_tinh' && s.brightness === 'H');
  if ((palace.hasTuan || palace.hasTriet) && hasOwnMaleficsOrHam && !hasFinancialLocVoidConflict) {
    const label = palace.hasTuan && palace.hasTriet ? 'Tuần – Triệt' : palace.hasTuan ? 'Tuần' : 'Triệt';
    score += 18;
    factors.push(`${label} án ngữ trực tiếp giúp kìm chế sát tinh/chính tinh hãm địa`);
  }

  const clamped = Math.min(100, score);
  // Real mitigation requires substantial combined force (>= 44) AND >= 2 real rescue layers (or >= 1 own Miếu shelter + rescue)
  const hasStrongMitigation = clamped >= 44 && factors.length >= 2;

  return {
    mitigationScore: clamped,
    mitigationFactors: factors,
    hasStrongMitigation,
  };
}

/* ============================================================================
   4. PER-PALACE SEVERE RISK DETECTOR (5 GROUPS — STRICT SCOPE)
============================================================================ */

function detectMenhKhongThanKiep(chart: ZiWeiChart): boolean {
  const menh = chart.palaces.find((p) => p.isMenh);
  const than = chart.palaces.find((p) => p.isThan);
  if (!menh || !than) return false;
  const menhHasKK = menh.stars.some((s) => s.name === 'Địa Không' || s.name === 'Địa Kiếp');
  const thanHasKK = than.stars.some((s) => s.name === 'Địa Không' || s.name === 'Địa Kiếp');
  return menhHasKK && thanHasKK;
}

export function evaluatePalaceSevereRisk(
  chart: ZiWeiChart,
  palaceKey: PalaceKey,
): PalaceRiskAssessment {
  const palace = chart.palaces.find((p) => p.palaceKey === palaceKey) ?? chart.palaces[0];
  const { own, core, flankingNames } = collectStrictCoreStars(chart, palace);
  const findings: RiskTriggerFinding[] = [];

  const ownMajors = own.filter((s) => s.category === 'chinh_tinh');
  const ownHamMajors = ownMajors.filter((s) => s.brightness === 'H');
  const ownSatStars = own.filter((s) => SIX_SAT_SET.has(s.name));
  const coreSatStars = core.filter((s) => SIX_SAT_SET.has(s.name));
  const trangSinhName =
    palace.stars.find((s) => s.category === 'trang_sinh')?.name ??
    palace.layeredMeta?.changShengStage?.name ??
    '';
  const onWeakLand = WEAK_LAND_STAGES.has(trangSinhName);

  const hasFlankKhongKiep = flankingNames.has('Địa Không') && flankingNames.has('Địa Kiếp');
  const hasFlankKinhDa = flankingNames.has('Kình Dương') && flankingNames.has('Đà La');
  const menhKhongThanKiep = detectMenhKhongThanKiep(chart);

  let hasFinancialLocVoidConflict = false;

  // ---------- GROUP 1: LIFE SAFETY HAZARD (Mệnh – Tật Ách – Thiên Di – Phụ Mẫu) ----------
  if (LIFE_SAFETY_AXIS.has(palaceKey)) {
    // 1A: Kình Dương + Thiên Hình + Bạch Hổ + (Kiếp Sát / Không Kiếp / Hỏa Linh)
    const hasKinh = hasStar(core, 'Kình Dương');
    const hasOwnKinh = hasStar(own, 'Kình Dương');
    const hasHinh = hasStar(core, 'Thiên Hình');
    const hasHo = hasStar(core, 'Bạch Hổ');
    const hasKiepSat = hasStar(core, 'Kiếp Sát');
    const hasKhongOrKiep = hasStar(core, 'Địa Không') || hasStar(core, 'Địa Kiếp');
    const hasHoaOrLinh = hasStar(core, 'Hỏa Tinh') || hasStar(core, 'Linh Tinh');
    const hasBladeClusterCount =
      (hasKinh ? 1 : 0) + (hasHinh ? 1 : 0) + (hasHo ? 1 : 0) + (hasKiepSat ? 1 : 0);

    if (
      (hasKinh && hasHinh && hasHo && (hasKiepSat || hasKhongOrKiep || hasHoaOrLinh)) ||
      (hasOwnKinh && hasStar(own, 'Thiên Hình') && (hasHo || hasKiepSat || hasHoaOrLinh)) ||
      (hasBladeClusterCount >= 3 && (hasOwnKinh || hasStar(own, 'Thiên Hình') || hasStar(own, 'Bạch Hổ')))
    ) {
      const triggers = [
        hasKinh ? 'Kình Dương' : '',
        hasHinh ? 'Thiên Hình' : '',
        hasHo ? 'Bạch Hổ' : '',
        hasKiepSat ? 'Kiếp Sát' : '',
        hasStar(core, 'Địa Không') ? 'Địa Không' : '',
        hasStar(core, 'Địa Kiếp') ? 'Địa Kiếp' : '',
        hasStar(core, 'Hỏa Tinh') ? 'Hỏa Tinh' : '',
        hasStar(core, 'Linh Tinh') ? 'Linh Tinh' : '',
      ].filter(Boolean);

      findings.push({
        category: 'life_safety_hazard',
        categoryLabelVi: RISK_CATEGORY_LABELS_VI.life_safety_hazard,
        rawSeverity: 'critical',
        headlineVi: `Hội tụ Hình – Kình – Hổ – Sát tinh tại cung ${palace.palaceName}: cảnh báo đỏ về tai nạn va chạm, chấn thương nặng & phẫu thuật khẩn`,
        triggerStars: triggers,
        detailVi: `Bộ sát khí sắc bén (${triggers.join(', ')}) tụ hội trực tiếp trên trục ${palace.palaceName} (${palace.stem} ${palace.branch})${onWeakLand ? ` trên đất ${trangSinhName}` : ''}, tạo nguy cơ rất cao về tai nạn giao thông, chấn thương đổ máu, dao kéo phẫu thuật cấp cứu hoặc xung đột bạo lực ảnh hưởng trực tiếp an toàn thân thể và tính mạng nếu chủ quan.`,
        defensiveProtocolVi:
          'Tuyệt đối không lái xe tốc độ cao/uống rượu bia, tránh xô xát tranh cãi ngoài đường, hạn chế bộ môn mạo hiểm và duy trì tầm soát y khoa sớm khi có dấu hiệu bất thường.',
      });
    }

    // 1B: Lưu Hà + Kiếp Sát + Sát tinh / Thiên Di dính Sát Kỵ
    const hasLuuHa = hasStar(core, 'Lưu Hà');
    if (
      (hasLuuHa && hasKiepSat && (coreSatStars.length >= 1 || hasHoaKy(core))) ||
      (palaceKey === 'thien_di' && ownSatStars.length >= 2 && (hasHoaKy(own) || hasLuuHa || hasKiepSat))
    ) {
      const triggers = [
        hasLuuHa ? 'Lưu Hà' : '',
        hasKiepSat ? 'Kiếp Sát' : '',
        ...ownSatStars.map((s) => s.name),
        hasHoaKy(core) ? 'Hóa Kỵ' : '',
      ].filter(Boolean);
      const isCrit = (hasLuuHa && hasKiepSat && coreSatStars.length >= 2) || (ownSatStars.length >= 2 && hasHoaKy(own));
      findings.push({
        category: 'life_safety_hazard',
        categoryLabelVi: RISK_CATEGORY_LABELS_VI.life_safety_hazard,
        rawSeverity: isCrit ? 'critical' : 'high',
        headlineVi: `Nguy cơ tai nạn di chuyển, sông nước & sự cố bất ngờ ngoài xã hội tại cung ${palace.palaceName}`,
        triggerStars: [...new Set(triggers)],
        detailVi: `Tổ hợp ${[...new Set(triggers)].join(', ')} trên trục ${palace.palaceName} cảnh báo rủi ro cao gặp tai nạn bất ngờ khi đi xa, di chuyển đường thủy/sông nước, thời tiết xấu hoặc xung đột ngoại cảnh đe dọa an toàn thân thể.`,
        defensiveProtocolVi:
          'Tránh bơi lội/di chuyển vùng sông nước sâu khi thời tiết bất lợi, kiểm tra kỹ an toàn phương tiện trước mỗi chuyến đi xa và tránh đi đêm một mình ở khu vực phức tạp.',
      });
    }

    // 1C: Liêm Trinh – Thất Sát (Hãm/Bại) hoặc Liêm Tham Tỵ Hợi (Hãm) gặp Kình Đà – Không Kiếp – Kỵ – Bạch Hổ
    const liemOwn = findMajor(own, 'Liêm Trinh');
    const satOwn = findMajor(own, 'Thất Sát');
    const thamOwn = findMajor(own, 'Tham Lang');
    const isLiemSatRisk =
      Boolean(liemOwn && satOwn) &&
      (liemOwn?.brightness === 'H' ||
        satOwn?.brightness === 'H' ||
        hasHoaKy(core) ||
        ownSatStars.length >= 1);
    const isLiemThamTyHoi =
      Boolean(liemOwn && thamOwn) &&
      (palace.branchIdx === 5 || palace.branchIdx === 11 || liemOwn?.brightness === 'H' || thamOwn?.brightness === 'H');
    const heavyMaleficSupport =
      coreSatStars.length >= 2 ||
      hasHoaKy(core) ||
      hasStar(core, 'Bạch Hổ') ||
      hasStar(core, 'Thiên Hình');

    if ((isLiemSatRisk || isLiemThamTyHoi) && heavyMaleficSupport && palaceKey !== 'phu_mau') {
      const pairLabel = isLiemSatRisk ? 'Liêm Trinh – Thất Sát' : 'Liêm Trinh – Tham Lang (Hãm)';
      const triggers = [
        liemOwn?.name ?? '',
        satOwn?.name ?? '',
        thamOwn?.name ?? '',
        ...coreSatStars.slice(0, 4).map((s) => s.name),
        hasHoaKy(core) ? 'Hóa Kỵ' : '',
        hasStar(core, 'Bạch Hổ') ? 'Bạch Hổ' : '',
      ].filter(Boolean);
      findings.push({
        category: 'life_safety_hazard',
        categoryLabelVi: RISK_CATEGORY_LABELS_VI.life_safety_hazard,
        rawSeverity: 'critical',
        headlineVi: `Đại hung tượng ${pairLabel} hội Sát – Kỵ tại cung ${palace.palaceName}: cảnh báo đỏ về đại họa bất ngờ & an toàn tính mạng`,
        triggerStars: [...new Set(triggers)],
        detailVi: `Cách cục ${pairLabel} gặp ${[...new Set(triggers)].join(', ')} tại cung ${palace.palaceName} (${palace.stem} ${palace.branch}) là tổ hợp sát khí cực mạnh trong cổ pháp: rất dễ phát sinh tai nạn nghiêm trọng, bạo bệnh cấp tính (tim mạch/huyết áp/chấn thương) hoặc sự cố đe dọa trực tiếp an toàn tính mạng nếu không chủ động phòng bị.`,
        defensiveProtocolVi:
          'Tuyệt đối không coi thường cảnh báo sức khỏe và an toàn di chuyển; khám tầm soát tim mạch – huyết áp – tổng quát định kỳ 6 tháng/lần, tránh hoàn toàn môi trường bạo lực/mạo hiểm.',
      });
    }

    // 1D: Mệnh hoặc Tật Ách có Chính tinh Hãm + >=2 Sát tinh trên đất Tuyệt / Tử / Bệnh
    if (
      (palaceKey === 'menh' || palaceKey === 'tat_ach') &&
      ownHamMajors.length >= 1 &&
      ownSatStars.length >= 2 &&
      onWeakLand
    ) {
      const triggers = [
        ...ownHamMajors.map((m) => `${m.name} (Hãm)`),
        ...ownSatStars.map((s) => s.name),
        `đất ${trangSinhName}`,
      ];
      findings.push({
        category: 'life_safety_hazard',
        categoryLabelVi: RISK_CATEGORY_LABELS_VI.life_safety_hazard,
        rawSeverity: 'critical',
        headlineVi: `Chính tinh Hãm địa + tụ Sát tinh đóng trên đất ${trangSinhName} tại cung ${palace.palaceName}: suy giảm sinh khí & nguy cơ bạo bệnh/tai họa`,
        triggerStars: triggers,
        detailVi: `Cung ${palace.palaceName} có ${ownHamMajors.map((m) => `${m.name} (Hãm địa)`).join(', ')} bị ${ownSatStars.map((s) => s.name).join(', ')} xâm hại trực tiếp ngay trên đất **${trangSinhName}** (đất suy kiệt của Vòng Trường Sinh), làm suy yếu sức đề kháng và gia tăng nguy cơ bạo bệnh cấp tính hoặc tai nạn nghiêm trọng.`,
        defensiveProtocolVi:
          'Khóa kỷ luật sinh hoạt (ngủ trước 23h, bỏ chất kích thích), khám chuyên khoa ngay khi cơ thể có tín hiệu bất thường và tránh lao lực kiệt sức kéo dài.',
      });
    }
  }

  // ---------- GROUP 2: FINANCIAL RUIN RISK (Tài Bạch – Điền Trạch – Huynh Đệ – Mệnh) ----------
  if (FINANCIAL_RUIN_AXIS.has(palaceKey)) {
    const hasOwnKhong = hasStar(own, 'Địa Không');
    const hasOwnKiep = hasStar(own, 'Địa Kiếp');
    const hasCoreKhongKiep =
      (hasStar(core, 'Địa Không') && hasStar(core, 'Địa Kiếp')) ||
      hasFlankKhongKiep ||
      (palaceKey === 'menh' && menhKhongThanKiep);
    const hasHao = hasStar(core, 'Đại Hao') || hasStar(core, 'Tiểu Hao');
    const hasOwnHao = hasStar(own, 'Đại Hao') || hasStar(own, 'Tiểu Hao');
    const hasKyCore = hasHoaKy(core);
    const hasKyOwn = hasHoaKy(own);

    // 2A: Không Kiếp + Song Hao/Đại Hao + Hóa Kỵ (hoặc Mệnh Không Thân Kiếp + Hao Kỵ)
    if (
      (hasCoreKhongKiep && (hasHao || hasKyCore)) ||
      ((hasOwnKhong || hasOwnKiep) && hasOwnHao && hasKyCore) ||
      (hasOwnKhong && hasOwnKiep)
    ) {
      const isCrit =
        (hasOwnKhong && hasOwnKiep && (hasHao || hasKyCore)) ||
        (hasCoreKhongKiep && hasHao && hasKyCore) ||
        (palaceKey === 'menh' && menhKhongThanKiep && (hasHao || hasKyCore));
      const triggers = [
        hasStar(core, 'Địa Không') ? 'Địa Không' : '',
        hasStar(core, 'Địa Kiếp') ? 'Địa Kiếp' : '',
        !hasStar(core, 'Địa Không') && !hasStar(core, 'Địa Kiếp') && hasFlankKhongKiep
          ? 'Giáp Không – Kiếp'
          : '',
        hasStar(core, 'Đại Hao') ? 'Đại Hao' : '',
        hasStar(core, 'Tiểu Hao') ? 'Tiểu Hao' : '',
        hasKyCore ? 'Hóa Kỵ' : '',
        palaceKey === 'menh' && menhKhongThanKiep ? 'Mệnh Không Thân Kiếp' : '',
      ].filter(Boolean);

      findings.push({
        category: 'financial_ruin_risk',
        categoryLabelVi: RISK_CATEGORY_LABELS_VI.financial_ruin_risk,
        rawSeverity: isCrit ? 'critical' : 'high',
        headlineVi: `Hung cách Không Kiếp – Hao – Kỵ tại cung ${palace.palaceName}: cảnh báo đỏ nguy cơ mất trắng tài sản, phá sản & vỡ nợ`,
        triggerStars: triggers,
        detailVi: `Tổ hợp ${triggers.join(', ')} đánh trực diện vào trục tài sản ${palace.palaceName} (${palace.stem} ${palace.branch}), tạo thế bạo phát bạo tàn: có thể làm mất sạch vốn tích lũy hoặc rơi vào vòng xoáy vỡ nợ trong thời gian rất ngắn nếu đầu cơ, dùng đòn bẩy vay nợ hoặc góp vốn cảm tính.`,
        defensiveProtocolVi:
          'Cấm tuyệt đối vay đòn bẩy (margin, vay nóng, thế chấp nhà để đầu tư), cấm tất tay vào một kênh rủi ro; giữ ít nhất 50% tài sản ở kênh phòng thủ thanh khoản cao và thiết lập ngưỡng cắt lỗ cứng.',
      });
    }

    // 2B: Lộc phùng xung phá / Kình Đà giáp Kỵ
    const hasLocOwn = hasStar(own, 'Lộc Tồn') || hasHoaLoc(own);
    const locHitByVoidOrBreak =
      hasLocOwn &&
      ((hasStar(core, 'Địa Không') || hasStar(core, 'Địa Kiếp') || hasFlankKhongKiep) &&
        (palace.hasTuan || palace.hasTriet || hasKyCore || hasHao));
    const kinhDaGiapKy = hasFlankKinhDa && hasKyOwn;

    if (locHitByVoidOrBreak || kinhDaGiapKy) {
      hasFinancialLocVoidConflict = true;
      const triggers = [
        hasStar(own, 'Lộc Tồn') ? 'Lộc Tồn' : hasHoaLoc(own) ? 'Hóa Lộc' : '',
        hasStar(core, 'Địa Không') ? 'Địa Không' : '',
        hasStar(core, 'Địa Kiếp') ? 'Địa Kiếp' : '',
        !hasStar(core, 'Địa Không') && !hasStar(core, 'Địa Kiếp') && hasFlankKhongKiep
          ? 'Giáp Không – Kiếp'
          : '',
        palace.hasTuan ? 'Tuần' : '',
        palace.hasTriet ? 'Triệt' : '',
        hasKyCore ? 'Hóa Kỵ' : '',
        kinhDaGiapKy ? 'Kình Đà giáp Kỵ' : '',
      ].filter(Boolean);
      findings.push({
        category: 'financial_ruin_risk',
        categoryLabelVi: RISK_CATEGORY_LABELS_VI.financial_ruin_risk,
        rawSeverity: locHitByVoidOrBreak && hasKyCore ? 'critical' : 'high',
        headlineVi: `${kinhDaGiapKy ? 'Kình Đà giáp Kỵ' : 'Lộc phùng xung phá'} tại cung ${palace.palaceName}: kiếm được nhưng rất dễ bị rút sạch hoặc gánh nợ hộ`,
        triggerStars: triggers,
        detailVi: `Cách cục ${triggers.join(' + ')} tại cung ${palace.palaceName} cảnh báo tiền bạc dù tạo ra được nhưng cực khó giữ: dễ thất thoát lớn vì lừa đảo, hợp tác bất minh, bảo lãnh nợ thay người khác hoặc biến cố tài chính bất ngờ.`,
        defensiveProtocolVi:
          'Tuyệt đối không đứng tên bảo lãnh vay hộ, không góp vốn thiếu hợp đồng chặt chẽ; tách biệt tài khoản tích lũy cố định khỏi dòng tiền kinh doanh hằng ngày.',
      });
    }

    // 2C: Phá Quân (H) / Tham Lang (H) / Vũ Khúc Hóa Kỵ hội Không Kiếp – Song Hao – Kình Đà
    const phaHam = findMajor(own, 'Phá Quân')?.brightness === 'H';
    const thamHam = findMajor(own, 'Tham Lang')?.brightness === 'H';
    const vuKhucKy = Boolean(findMajor(own, 'Vũ Khúc')?.hasNatalKy);
    const financialMaleficCount =
      (hasStar(core, 'Địa Không') ? 1 : 0) +
      (hasStar(core, 'Địa Kiếp') ? 1 : 0) +
      (hasStar(core, 'Đại Hao') ? 1 : 0) +
      (hasStar(core, 'Tiểu Hao') ? 1 : 0) +
      (hasStar(core, 'Kình Dương') ? 1 : 0) +
      (hasStar(core, 'Đà La') ? 1 : 0) +
      (hasKyCore ? 1 : 0);

    if ((phaHam || thamHam || vuKhucKy) && financialMaleficCount >= 2) {
      const anchor = phaHam ? 'Phá Quân (Hãm)' : thamHam ? 'Tham Lang (Hãm)' : 'Vũ Khúc Hóa Kỵ';
      const triggers = [
        anchor,
        ...core
          .filter((s) =>
            ['Địa Không', 'Địa Kiếp', 'Đại Hao', 'Tiểu Hao', 'Kình Dương', 'Đà La', 'Hóa Kỵ'].includes(s.name),
          )
          .map((s) => s.name),
      ];
      findings.push({
        category: 'financial_ruin_risk',
        categoryLabelVi: RISK_CATEGORY_LABELS_VI.financial_ruin_risk,
        rawSeverity: financialMaleficCount >= 3 ? 'critical' : 'high',
        headlineVi: `${anchor} hội Sát – Hao – Kỵ tại cung ${palace.palaceName}: nguy cơ phá sản, hao kiệt vốn liếng khi đầu tư mạo hiểm`,
        triggerStars: [...new Set(triggers)],
        detailVi: `${anchor} đi cùng ${[...new Set(triggers)].slice(1).join(', ')} tại cung ${palace.palaceName} tạo lực phá tán dòng tiền cực lớn: dễ thua lỗ nặng, trắng tay hoặc gánh áp lực nợ kéo dài nếu nóng vội mở rộng hay đầu cơ.`,
        defensiveProtocolVi:
          'Ưu tiên chiến lược thủ thế — bảo toàn tiền mặt, cắt bỏ dự án lỗ kéo dài và chỉ rót vốn từng phần nhỏ có kiểm chứng dòng tiền thực.',
      });
    }
  }

  // ---------- GROUP 3: LEGAL & SCANDAL RISK ----------
  if (LEGAL_SCANDAL_AXIS.has(palaceKey)) {
    const liemHam = findMajor(core, 'Liêm Trinh')?.brightness === 'H';
    const hasKy = hasHoaKy(core);
    const hasQuanPhu = hasStar(core, 'Quan Phù');
    const hasHo = hasStar(core, 'Bạch Hổ');
    const hasHinh = hasStar(core, 'Thiên Hình');
    const hasKinh = hasStar(core, 'Kình Dương');
    const hasOwnThienLa = hasStar(own, 'Thiên La');
    const hasOwnDiaVong = hasStar(own, 'Địa Võng');
    const isLaVong = palace.branchIdx === 4 || palace.branchIdx === 10 || hasOwnThienLa || hasOwnDiaVong;

    const legalHits =
      (liemHam ? 1 : 0) +
      (hasKy ? 1 : 0) +
      (hasQuanPhu ? 1 : 0) +
      (hasHo ? 1 : 0) +
      (hasHinh ? 1 : 0) +
      (hasKinh ? 1 : 0) +
      (isLaVong && (hasHinh || hasKy) ? 1 : 0);

    if (legalHits >= 4 && (hasHinh || hasQuanPhu || (liemHam && hasKy))) {
      const triggers = [
        liemHam ? 'Liêm Trinh (Hãm)' : '',
        hasKy ? 'Hóa Kỵ' : '',
        hasQuanPhu ? 'Quan Phù' : '',
        hasHo ? 'Bạch Hổ' : '',
        hasHinh ? 'Thiên Hình' : '',
        hasKinh ? 'Kình Dương' : '',
        hasOwnThienLa ? 'Thiên La' : hasOwnDiaVong ? 'Địa Võng' : '',
      ].filter(Boolean);
      const isCrit = legalHits >= 5 || (liemHam && hasKy && hasHinh && (hasQuanPhu || hasHo));
      findings.push({
        category: 'legal_scandal_risk',
        categoryLabelVi: RISK_CATEGORY_LABELS_VI.legal_scandal_risk,
        rawSeverity: isCrit ? 'critical' : 'high',
        headlineVi: `Cảnh báo rủi ro pháp lý, kiện tụng & kỷ luật nặng tại cung ${palace.palaceName}`,
        triggerStars: triggers,
        detailVi: `Bộ sao pháp lý – hình sát (${triggers.join(', ')}) tụ hội tại cung ${palace.palaceName} cảnh báo nguy cơ cao vướng kiện tụng, tranh chấp hợp đồng, thanh tra xử phạt nặng hoặc dính rắc rối pháp luật nếu chủ quan sai quy chuẩn.`,
        defensiveProtocolVi:
          'Minh bạch hóa 100% hợp đồng, chứng từ, nghĩa vụ thuế bằng kiểm tra pháp lý độc lập; tuyệt đối không đi đường tắt, không ký hộ hồ sơ và tránh tranh cãi công khai gây thị phi.',
      });
    }
  }

  // ---------- GROUP 4: RELATIONSHIP BREAKDOWN RISK (Phu Thê / Phúc Đức) ----------
  if (RELATIONSHIP_AXIS.has(palaceKey)) {
    const hasKhongKiep = hasStar(core, 'Địa Không') || hasStar(core, 'Địa Kiếp') || hasFlankKhongKiep;
    const hasCoQua = hasStar(core, 'Cô Thần') || hasStar(core, 'Quả Tú');
    const hasHinh = hasStar(core, 'Thiên Hình');
    const hasKy = hasHoaKy(core);
    const harshMajorHam = ownMajors.some(
      (m) => ['Phá Quân', 'Thất Sát', 'Vũ Khúc', 'Liêm Trinh'].includes(m.name) && m.brightness === 'H',
    );
    const relHits =
      (hasKhongKiep ? 1 : 0) +
      (hasCoQua ? 1 : 0) +
      (hasHinh ? 1 : 0) +
      (hasKy ? 1 : 0) +
      (harshMajorHam ? 1 : 0);

    if (palaceKey === 'phu_the' && relHits >= 3) {
      const triggers = [
        ...ownMajors
          .filter((m) => ['Phá Quân', 'Thất Sát', 'Vũ Khúc', 'Liêm Trinh'].includes(m.name) && m.brightness === 'H')
          .map((m) => `${m.name} (Hãm)`),
        hasStar(core, 'Địa Không') ? 'Địa Không' : '',
        hasStar(core, 'Địa Kiếp') ? 'Địa Kiếp' : '',
        hasStar(core, 'Cô Thần') ? 'Cô Thần' : '',
        hasStar(core, 'Quả Tú') ? 'Quả Tú' : '',
        hasHinh ? 'Thiên Hình' : '',
        hasKy ? 'Hóa Kỵ' : '',
      ].filter(Boolean);
      const isCrit = relHits >= 4 || (harshMajorHam && hasKy && (hasKhongKiep || hasHinh));
      findings.push({
        category: 'relationship_breakdown_risk',
        categoryLabelVi: RISK_CATEGORY_LABELS_VI.relationship_breakdown_risk,
        rawSeverity: isCrit ? 'critical' : 'high',
        headlineVi: `Nguy cơ đổ vỡ hôn nhân, chia ly & xung đột kéo dài tại cung Phu Thê`,
        triggerStars: triggers,
        detailVi: `Cung Phu Thê chịu lực hình khắc nặng từ ${triggers.join(', ')}: dễ phát sinh rạn nứt sâu sắc, tranh chấp gay gắt, phản bội niềm tin, sống xa cách lạnh nhạt hoặc đổ vỡ hôn nhân nếu thiếu kỷ luật giao tiếp và ranh giới rõ ràng.`,
        defensiveProtocolVi:
          'Không kết hôn vội khi chưa tìm hiểu đủ sâu; minh bạch hoàn toàn tài chính & ranh giới quan hệ ngoài xã hội, đồng thời chủ động tìm giải pháp hòa giải sớm thay vì dồn nén xung đột.',
      });
    }
  }

  // ---------- DETERMINE RAW RISK LEVEL ----------
  let rawRiskLevel: SevereRiskLevel = 'low';
  for (const f of findings) {
    rawRiskLevel = maxRisk(rawRiskLevel, f.rawSeverity);
  }

  // General uncategorized malefic density check (ensures heavy malefic palaces never look falsely "low")
  const ownHamSatCount = ownSatStars.filter((s) => s.brightness === 'H').length;
  if (rawRiskLevel === 'low') {
    if (ownHamSatCount >= 2 && (hasHoaKy(own) || ownHamMajors.length >= 1)) {
      rawRiskLevel = 'high';
    } else if (ownSatStars.length >= 2 || (ownHamMajors.length >= 1 && (ownSatStars.length >= 1 || hasHoaKy(own)))) {
      rawRiskLevel = 'moderate';
    }
  }

  // ---------- GROUP 5: REAL MITIGATION CHECK ----------
  const mitigation = evaluateMitigationStrength(palace, own, core, hasFinancialLocVoidConflict);
  let effectiveRiskLevel: SevereRiskLevel = rawRiskLevel;
  let unmitigatedDanger = false;
  let mitigationNoteVi = '';

  if (rawRiskLevel === 'critical') {
    if (mitigation.hasStrongMitigation) {
      effectiveRiskLevel = 'high';
      unmitigatedDanger = false;
      mitigationNoteVi = `Hung trung hữu cứu: tuy tồn tại hung cách nặng gốc, nhưng trong đúng cụm cung có lực cứu giải thực tế (${mitigation.mitigationFactors.slice(0, 2).join('; ')}) giúp hạ bớt độ sát thương xuống mức Cảnh báo cao — vẫn tuyệt đối không được chủ quan.`;
    } else {
      effectiveRiskLevel = 'critical';
      unmitigatedDanger = true;
      mitigationNoteVi = `KHÔNG có cứu giải đủ mạnh (mức cứu giải thấp): bắt buộc giữ nguyên mức Cảnh báo đỏ và áp dụng kỷ luật phòng thủ nghiêm ngặt.`;
    }
  } else if (rawRiskLevel === 'high') {
    if (mitigation.hasStrongMitigation) {
      unmitigatedDanger = false;
      mitigationNoteVi = `Có lực cứu giải hỗ trợ (${mitigation.mitigationFactors.slice(0, 2).join('; ')}), giúp kiểm soát thiệt hại nếu hành xử kỷ luật; rủi ro gốc vẫn hiện hữu khi gặp năm hạn kích hoạt.`;
    } else {
      unmitigatedDanger = true;
      mitigationNoteVi = `Lực cứu giải yếu (chưa đủ phúc tinh mạnh chế sát): nguy cơ tổn thất rõ rệt khi gặp năm hạn xấu chiếu vào.`;
    }
  } else if (rawRiskLevel === 'moderate') {
    mitigationNoteVi =
      mitigation.mitigationFactors.length > 0
        ? `Có yếu tố nâng đỡ (${mitigation.mitigationFactors[0]}) giúp cân bằng áp lực.`
        : 'Áp lực ở mức vừa phải, cần chú ý kỷ luật để không tích tụ thành sự cố khi gặp hạn xấu.';
  } else {
    mitigationNoteVi = 'Không ghi nhận hung cách nặng hay hội tụ sát tinh đe dọa nghiêm trọng tại bản cung.';
  }

  // Score Cap Enforcement (Phase 1.3):
  // - critical + unmitigatedDanger === true -> cap <= 35/100
  // - high (including mitigated critical) -> cap <= 48/100
  const scoreCap: number | null =
    effectiveRiskLevel === 'critical' && unmitigatedDanger
      ? 35
      : effectiveRiskLevel === 'high'
        ? 48
        : null;

  // Build candid resident malefic & Hãm-địa star details from SEVERE_RISK_STAR_KB
  const severeResidentMalefics: PalaceRiskAssessment['severeResidentMalefics'] = [];
  for (const s of own) {
    const isHamMajor = s.category === 'chinh_tinh' && s.brightness === 'H';
    const isSevereAux = s.category !== 'chinh_tinh' && SEVERE_AUX_SET.has(s.name);
    if (!isHamMajor && !isSevereAux) continue;
    const kb = getSevereStarRiskRecord(s.name);
    if (!kb) continue;
    severeResidentMalefics.push({
      name: s.name,
      brightness: s.brightness,
      isHam: s.brightness === 'H',
      severeShadowAndRisk: kb.severeShadowAndRisk,
      activationCondition: kb.activationCondition,
      defensiveProtocol: kb.defensiveProtocol,
    });
  }

  const categories = [...new Set(findings.map((f) => f.category))];
  const candidHeadlineVi =
    effectiveRiskLevel === 'critical'
      ? `CẢNH BÁO ĐỎ tại Cung ${palace.palaceName} (${palace.stem} ${palace.branch}): ${findings[0]?.headlineVi ?? 'Hội tụ sát tinh nặng chưa có cứu giải đủ mạnh — bắt buộc phòng thủ nghiêm ngặt.'}`
      : effectiveRiskLevel === 'high'
        ? `CẢNH BÁO CAO tại Cung ${palace.palaceName} (${palace.stem} ${palace.branch}): ${findings[0]?.headlineVi ?? 'Tụ nhiều sát tinh và khí kỵ gây rủi ro tổn thất rõ rệt.'}`
        : effectiveRiskLevel === 'moderate'
          ? `Áp lực cần lưu ý tại Cung ${palace.palaceName}: có sát tinh hoặc chính tinh hãm địa cần kiểm soát kỷ luật.`
          : `Cung ${palace.palaceName} không có đại hung cách bản mệnh.`;

  const toneProportionDirective: PalaceRiskAssessment['toneProportionDirective'] =
    effectiveRiskLevel === 'critical' || effectiveRiskLevel === 'high'
      ? '75_risk_25_defense'
      : effectiveRiskLevel === 'moderate'
        ? '50_50_balanced'
        : '75_cat_25_caution';

  return {
    palaceKey: palace.palaceKey,
    palaceName: palace.palaceName,
    stemBranch: `${palace.stem} ${palace.branch}`,
    riskLevel: effectiveRiskLevel,
    rawRiskLevel,
    unmitigatedDanger,
    mitigationScore: mitigation.mitigationScore,
    mitigationFactors: mitigation.mitigationFactors,
    mitigationNoteVi,
    scoreCap,
    categories,
    findings,
    severeResidentMalefics,
    candidHeadlineVi,
    toneProportionDirective,
  };
}

/* ============================================================================
   5. MULTI-LAYER TRANSIT DANGER DETECTOR (`evaluateTransitDanger`)
============================================================================ */

const DANGEROUS_DOUBLE_PATTERNS: ReadonlyArray<{
  match: RegExp;
  weight: number;
  category: SevereRiskCategory;
  label: string;
}> = [
  { match: /Song Kỵ/i, weight: 24, category: 'financial_ruin_risk', label: 'Song Kỵ' },
  { match: /Song Kình/i, weight: 22, category: 'life_safety_hazard', label: 'Song Kình' },
  { match: /Song Đà/i, weight: 16, category: 'financial_ruin_risk', label: 'Song Đà' },
  { match: /Song Bạch Hổ/i, weight: 22, category: 'life_safety_hazard', label: 'Song Bạch Hổ' },
  { match: /Song Tang Môn/i, weight: 18, category: 'life_safety_hazard', label: 'Song Tang Môn' },
  { match: /Song Kiếp Sát/i, weight: 20, category: 'life_safety_hazard', label: 'Song Kiếp Sát' },
  { match: /Song Quan Phù/i, weight: 18, category: 'legal_scandal_risk', label: 'Song Quan Phù' },
];

function evaluateSingleTransitYear(
  baseChart: ZiWeiChart,
  natalByPalace: Record<PalaceKey, PalaceRiskAssessment>,
  year: number,
): TransitDangerYear {
  const yearChart = getOrComputeYearChart(baseChart, year, 6);
  const analytics = yearChart.deepAnalytics ?? computeZiWeiDeepAnalytics(yearChart);
  const activeDecade = yearChart.annualLayer.activeMajorPeriod;
  const luuThaiTuePalace =
    yearChart.palaces.find((p) => p.branchIdx === yearChart.annualLayer.luuThaiTueBranchIdx) ??
    yearChart.palaces[0];
  const tieuHanPalace =
    yearChart.palaces.find((p) => p.layeredMeta.isCurrentMinorLimit) ?? yearChart.palaces[0];

  let dangerScore = 10;
  const triggeredFormations: string[] = [];
  const convergedDoubleMalefics: string[] = [];
  const categories = new Set<SevereRiskCategory>();

  // 1. Active Đại Vận entering a high/critical natal palace
  const decadeNatalRisk = activeDecade ? natalByPalace[activeDecade.palaceKey] : null;
  if (decadeNatalRisk) {
    if (decadeNatalRisk.riskLevel === 'critical') {
      dangerScore += 28;
      triggeredFormations.push(
        `Đại Vận đóng vào cung Cảnh báo đỏ (${decadeNatalRisk.palaceName})`,
      );
      for (const c of decadeNatalRisk.categories) categories.add(c);
    } else if (decadeNatalRisk.riskLevel === 'high') {
      dangerScore += 18;
      triggeredFormations.push(`Đại Vận đi qua cung áp lực nặng (${decadeNatalRisk.palaceName})`);
      for (const c of decadeNatalRisk.categories) categories.add(c);
    }
  }

  // 2. Lưu Thái Tuế / Tiểu Hạn activating a critical/high natal palace
  const lttRisk = natalByPalace[luuThaiTuePalace.palaceKey];
  const thRisk = natalByPalace[tieuHanPalace.palaceKey];
  if (lttRisk.riskLevel === 'critical') {
    dangerScore += 22;
    triggeredFormations.push(`Lưu Thái Tuế nhập trực tiếp cung Cảnh báo đỏ (${luuThaiTuePalace.palaceName})`);
    for (const c of lttRisk.categories) categories.add(c);
  } else if (lttRisk.riskLevel === 'high') {
    dangerScore += 12;
    for (const c of lttRisk.categories) categories.add(c);
  }
  if (thRisk.riskLevel === 'critical' && tieuHanPalace.palaceKey !== luuThaiTuePalace.palaceKey) {
    dangerScore += 16;
    triggeredFormations.push(`Tiểu Vận kích hoạt cung Cảnh báo đỏ (${tieuHanPalace.palaceName})`);
    for (const c of thRisk.categories) categories.add(c);
  }

  // 3. Multi-Layer Double Malefic Convergences (Song Kỵ, Song Kình, Song Hổ, Song Tang, Song Kiếp Sát...)
  let hasTang = false;
  let hasHo = false;
  let kyLayerHits = 0;

  for (const d of analytics.doubleStarResonances) {
    if (d.polarity !== 'hung') continue;
    for (const pat of DANGEROUS_DOUBLE_PATTERNS) {
      if (pat.match.test(d.pairName)) {
        dangerScore += pat.weight;
        convergedDoubleMalefics.push(`${d.pairName} (${d.activatedPalaceName})`);
        categories.add(pat.category);
        if (pat.label === 'Song Kỵ') kyLayerHits += 2;
        if (pat.label === 'Song Tang Môn') hasTang = true;
        if (pat.label === 'Song Bạch Hổ') hasHo = true;
        break;
      }
    }
  }
  if (hasTang && hasHo) {
    dangerScore += 14;
    triggeredFormations.push('Tang Hổ trùng phùng đa tầng');
    categories.add('life_safety_hazard');
  }

  // Check Tam Kỵ (Natal Hóa Kỵ + Đại Hạn Hóa Kỵ + Lưu Niên Hóa Kỵ landing on the same palace or axis)
  const decadeKy = yearChart.annualLayer.decadeTuHoa?.find((t) => t.type === 'Hóa Kỵ');
  const annualKy = yearChart.annualLayer.luuTuHoa.find((t) => t.type === 'Hóa Kỵ');
  if (annualKy) {
    const annKyPalace = yearChart.palaces.find((p) => p.branchIdx === annualKy.branchIdx);
    if (annKyPalace) {
      const hasNatalKyHere = annKyPalace.stars.some(
        (s) => s.name === 'Hóa Kỵ' || s.transformations.some((t) => t.layer === 'natal' && t.type === 'Hóa Kỵ'),
      );
      const hasDecadeKyHere = decadeKy?.branchIdx === annKyPalace.branchIdx;
      const hasKhongKiepHere = annKyPalace.stars.some((s) => s.name === 'Địa Không' || s.name === 'Địa Kiếp');

      if (hasNatalKyHere && hasDecadeKyHere) {
        dangerScore += 32;
        triggeredFormations.push(`Tam Kỵ trùng phùng tại cung ${annKyPalace.palaceName}`);
        categories.add(
          FINANCIAL_RUIN_AXIS.has(annKyPalace.palaceKey) ? 'financial_ruin_risk' : 'life_safety_hazard',
        );
      } else if (hasDecadeKyHere && kyLayerHits < 2) {
        dangerScore += 18;
        convergedDoubleMalefics.push(`Đại Hạn Hóa Kỵ + Lưu Hóa Kỵ (${annKyPalace.palaceName})`);
      }

      if (hasKhongKiepHere) {
        dangerScore += 18;
        triggeredFormations.push(`Không Kiếp gặp Lưu Hóa Kỵ tại cung ${annKyPalace.palaceName}`);
        categories.add(
          FINANCIAL_RUIN_AXIS.has(annKyPalace.palaceKey) ? 'financial_ruin_risk' : 'life_safety_hazard',
        );
      }
    }
  }

  // 4. Classical Sensitive Transit Patterns:
  // 4A. Trúc La Tam Hạn (Đại/Tiểu hạn entering Sát–Phá–Tham Hãm + Sát/Kỵ)
  const checkTransitPalaces = [
    activeDecade ? yearChart.palaces.find((p) => p.palaceKey === activeDecade.palaceKey) : null,
    luuThaiTuePalace,
    tieuHanPalace,
  ].filter((p): p is PalaceData => Boolean(p));

  for (const tp of checkTransitPalaces) {
    const hasHamSPT = tp.stars.some(
      (s) =>
        s.category === 'chinh_tinh' &&
        ['Thất Sát', 'Phá Quân', 'Tham Lang'].includes(s.name) &&
        s.brightness === 'H',
    );
    const hasSatOrKy = tp.stars.some(
      (s) =>
        SIX_SAT_SET.has(s.name) ||
        s.name === 'Hóa Kỵ' ||
        s.transformations.some((t) => t.type === 'Hóa Kỵ'),
    );
    if (hasHamSPT && hasSatOrKy) {
      if (!triggeredFormations.some((f) => f.includes('Trúc La Tam Hạn'))) {
        dangerScore += 16;
        triggeredFormations.push(`Trúc La Tam Hạn (Sát–Phá–Tham hãm gặp Sát Kỵ tại ${tp.palaceName})`);
        categories.add('life_safety_hazard');
        categories.add('financial_ruin_risk');
      }
    }

    // 4B. Hạn Thiên La – Địa Võng (Thìn=4 / Tuất=10 with Sát + Kỵ + Hình)
    if (tp.branchIdx === 4 || tp.branchIdx === 10) {
      const hasS = tp.stars.some((s) => SIX_SAT_SET.has(s.name));
      const hasK = tp.stars.some(
        (s) => s.name === 'Hóa Kỵ' || s.transformations.some((t) => t.type === 'Hóa Kỵ'),
      );
      const hasH = tp.stars.some((s) => s.name === 'Thiên Hình' || s.name === 'Quan Phù');
      if (hasS && (hasK || hasH)) {
        const netLabel = tp.branchIdx === 4 ? 'Thiên La (Thìn)' : 'Địa Võng (Tuất)';
        if (!triggeredFormations.some((f) => f.includes(netLabel))) {
          dangerScore += 16;
          triggeredFormations.push(`Hạn ${netLabel} hội Sát – Hình – Kỵ tại cung ${tp.palaceName}`);
          categories.add('legal_scandal_risk');
        }
      }
    }

    // 4C. Hạn Không Kiếp + đất Tuyệt/Tử on Mệnh–Tật–Tài–Di
    const tsStage = tp.stars.find((s) => s.category === 'trang_sinh')?.name ?? '';
    const hasKK = tp.stars.some((s) => s.name === 'Địa Không' || s.name === 'Địa Kiếp');
    if (
      hasKK &&
      (tsStage === 'Tuyệt' || tsStage === 'Tử') &&
      ['menh', 'tat_ach', 'tai_bach', 'thien_di'].includes(tp.palaceKey)
    ) {
      if (!triggeredFormations.some((f) => f.includes('Không Kiếp trên đất'))) {
        dangerScore += 18;
        triggeredFormations.push(`Hạn Không Kiếp trên đất ${tsStage} tại cung ${tp.palaceName}`);
        categories.add(tp.palaceKey === 'tai_bach' ? 'financial_ruin_risk' : 'life_safety_hazard');
      }
    }
  }

  const clampedDanger = Math.max(0, Math.min(100, Math.round(dangerScore)));
  const riskLevel: SevereRiskLevel =
    clampedDanger >= 68
      ? 'critical'
      : clampedDanger >= 46
        ? 'high'
        : clampedDanger >= 26
          ? 'moderate'
          : 'low';

  const catList = [...categories];
  const reasonsSummary = [...triggeredFormations, ...convergedDoubleMalefics].slice(0, 3).join(' + ');

  const warningHeadlineVi =
    riskLevel === 'critical'
      ? `Năm ${year} (${yearChart.annualLayer.yearPillar.label} · ${yearChart.annualLayer.lunarAge}t) — CẢNH BÁO ĐỎ: ${reasonsSummary || 'Hội tụ sát hạn đa tầng cực nặng'}`
      : riskLevel === 'high'
        ? `Năm ${year} (${yearChart.annualLayer.yearPillar.label} · ${yearChart.annualLayer.lunarAge}t) — Cảnh báo cao: ${reasonsSummary || 'Sát tinh và Hóa Kỵ kích hoạt mạnh'}`
        : riskLevel === 'moderate'
          ? `Năm ${year} (${yearChart.annualLayer.yearPillar.label}): áp lực vừa cần giữ kỷ luật.`
          : `Năm ${year} (${yearChart.annualLayer.yearPillar.label}): không phát hiện hung hạn đa tầng nghiêm trọng.`;

  const defensiveDirectiveVi =
    riskLevel === 'critical' || riskLevel === 'high'
      ? `Chiến lược bắt buộc năm ${year}: co cụm phòng thủ, giữ tiền mặt/không vay đòn bẩy, không đầu cơ mạo hiểm, tuân thủ tuyệt đối an toàn giao thông và kiểm tra sức khỏe tầm soát định kỳ.`
      : `Duy trì kế hoạch đều đặn và tránh chủ quan ở các tháng có Lưu Kỵ chiếu.`;

  return {
    year,
    yearPillarLabel: yearChart.annualLayer.yearPillar.label,
    lunarAge: yearChart.annualLayer.lunarAge,
    riskLevel,
    dangerScore: clampedDanger,
    activeMajorPeriodPalaceKey: activeDecade?.palaceKey ?? null,
    activeMajorPeriodPalaceName: activeDecade?.palaceName ?? 'Tiền vận',
    activeMajorPeriodRange: activeDecade ? `${activeDecade.startAge}–${activeDecade.endAge} tuổi` : '—',
    luuThaiTuePalaceName: luuThaiTuePalace.palaceName,
    tieuHanPalaceName: tieuHanPalace.palaceName,
    affectedCategories: catList,
    triggeredFormations,
    convergedDoubleMalefics,
    warningHeadlineVi,
    defensiveDirectiveVi,
  };
}

export function evaluateTransitDanger(
  chart: ZiWeiChart,
  options?: {
    targetYear?: number;
    scanStartYear?: number;
    scanEndYear?: number;
    natalByPalace?: Record<PalaceKey, PalaceRiskAssessment>;
  },
): TransitDangerReport {
  const natalByPalace = options?.natalByPalace ?? buildNatalPalaceRisksMap(chart);
  const targetYear = options?.targetYear ?? chart.annualLayer.targetYear;
  const minValid = Math.max(1900, chart.lunarDate.year);
  const maxValid = Math.min(2099, chart.lunarDate.year + 95);

  const startYear = Math.max(minValid, Math.min(maxValid, options?.scanStartYear ?? targetYear - 3));
  const endYear = Math.max(startYear, Math.min(maxValid, options?.scanEndYear ?? targetYear + 10));

  const allScannedYears: Record<number, TransitDangerYear> = {};
  for (let yr = startYear; yr <= endYear; yr++) {
    allScannedYears[yr] = evaluateSingleTransitYear(chart, natalByPalace, yr);
  }
  if (!allScannedYears[targetYear]) {
    allScannedYears[targetYear] = evaluateSingleTransitYear(chart, natalByPalace, targetYear);
  }

  const criticalYears = Object.values(allScannedYears)
    .filter((y) => y.riskLevel === 'critical' || y.riskLevel === 'high')
    .sort((a, b) => {
      if (RISK_ORDER[b.riskLevel] !== RISK_ORDER[a.riskLevel]) {
        return RISK_ORDER[b.riskLevel] - RISK_ORDER[a.riskLevel];
      }
      if (b.dangerScore !== a.dangerScore) return b.dangerScore - a.dangerScore;
      return a.year - b.year;
    });

  // Identify dangerous Đại Vận across the entire 10-decade lifespan
  const dangerousDecades: DangerousDecadeAlert[] = [];
  for (const mp of chart.majorPeriods) {
    const pRisk = natalByPalace[mp.palaceKey];
    if (pRisk.riskLevel === 'critical' || pRisk.riskLevel === 'high') {
      dangerousDecades.push({
        palaceKey: mp.palaceKey,
        palaceName: mp.palaceName,
        stemBranch: `${mp.stem} ${mp.branch}`,
        startAge: mp.startAge,
        endAge: mp.endAge,
        startYear: mp.startYear,
        endYear: mp.endYear,
        riskLevel: pRisk.riskLevel,
        categories: pRisk.categories,
        summaryVi: `Đại Vận ${mp.startAge}–${mp.endAge} tuổi (${mp.startYear}–${mp.endYear}) đi vào cung ${mp.palaceName} (${pRisk.riskLevel === 'critical' ? 'Cảnh báo đỏ' : 'Cảnh báo cao'}): ${pRisk.findings[0]?.headlineVi ?? pRisk.candidHeadlineVi}`,
      });
    }
  }

  return {
    targetYear,
    targetYearDanger: allScannedYears[targetYear],
    criticalYears,
    dangerousDecades,
    allScannedYears,
    scannedYearRange: [startYear, endYear],
  };
}

function buildNatalPalaceRisksMap(chart: ZiWeiChart): Record<PalaceKey, PalaceRiskAssessment> {
  const byPalace = {} as Record<PalaceKey, PalaceRiskAssessment>;
  for (const p of chart.palaces) {
    byPalace[p.palaceKey] = evaluatePalaceSevereRisk(chart, p.palaceKey);
  }
  return byPalace;
}

/* ============================================================================
   6. UNIFIED ENTRYPOINT: `evaluateSevereRisks(chart, temporalContext)`
============================================================================ */

export interface SevereRiskTemporalContext {
  targetYear?: number;
  scanStartYear?: number;
  scanEndYear?: number;
  /** Set true for fast natal-only scoring (e.g. 5,100-chart property loops) */
  skipMultiYearScan?: boolean;
}

export function evaluateSevereRisks(
  chart: ZiWeiChart,
  temporalContext?: SevereRiskTemporalContext,
): ChartSevereRiskReport {
  const byPalace = buildNatalPalaceRisksMap(chart);
  const allAssessments = Object.values(byPalace);
  const severePalaces = allAssessments
    .filter((a) => a.riskLevel === 'critical' || a.riskLevel === 'high')
    .sort((a, b) => RISK_ORDER[b.riskLevel] - RISK_ORDER[a.riskLevel]);

  const transitDanger = temporalContext?.skipMultiYearScan
    ? null
    : evaluateTransitDanger(chart, {
        targetYear: temporalContext?.targetYear ?? chart.annualLayer.targetYear,
        scanStartYear: temporalContext?.scanStartYear,
        scanEndYear: temporalContext?.scanEndYear,
        natalByPalace: byPalace,
      });

  let overallRiskLevel: SevereRiskLevel = 'low';
  for (const a of allAssessments) {
    overallRiskLevel = maxRisk(overallRiskLevel, a.riskLevel);
  }
  if (transitDanger) {
    overallRiskLevel = maxRisk(overallRiskLevel, transitDanger.targetYearDanger.riskLevel);
  }

  const hasUnmitigatedCritical = allAssessments.some(
    (a) => a.riskLevel === 'critical' && a.unmitigatedDanger,
  );
  const activeCategories = [
    ...new Set([
      ...severePalaces.flatMap((p) => p.categories),
      ...(transitDanger?.criticalYears.flatMap((y) => y.affectedCategories) ?? []),
    ]),
  ];

  const criticalYears = transitDanger?.criticalYears ?? [];
  const dangerousDecades = transitDanger?.dangerousDecades ?? [];

  let executiveWarningVi =
    'Toàn lá số không ghi nhận đại hung cách bản mệnh cấp đỏ; vẫn cần theo dõi kỷ luật ở các cung có áp lực vừa và các năm có Lưu Hóa Kỵ.';
  if (severePalaces.length > 0 || criticalYears.length > 0) {
    const topP = severePalaces[0];
    const topY = criticalYears[0];
    const parts: string[] = [];
    if (topP) {
      parts.push(
        `Cung rủi ro nặng nhất là **${topP.palaceName} (${topP.stemBranch})** [${RISK_LEVEL_LABELS_VI[topP.riskLevel]}]: ${topP.findings[0]?.headlineVi ?? topP.candidHeadlineVi}`,
      );
    }
    if (topY) {
      parts.push(`Mốc năm hạn nguy hiểm nhất gần đây/sắp tới: ${topY.warningHeadlineVi}.`);
    }
    executiveWarningVi = parts.join(' ');
  }

  return {
    byPalace,
    severePalaces,
    overallRiskLevel,
    hasUnmitigatedCritical,
    activeCategories,
    transitDanger,
    criticalYears,
    dangerousDecades,
    executiveWarningVi,
  };
}

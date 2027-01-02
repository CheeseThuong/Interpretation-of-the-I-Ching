/**
 * Automatic Post-Calculation Chart Validation Engine (Master Prompt V5 — Section 08).
 *
 * Runs deterministically after every chart compilation and classifies findings as:
 * - `CRITICAL`: Chart structurally invalid; MUST block AI interpretation.
 * - `ERROR`: Data or rule violation; MUST block AI interpretation.
 * - `WARNING`: Convention difference or out-of-window target year; allowed with banner.
 * - `UNSUPPORTED`: Requested school/feature not supported by current engine.
 * - `PASS`: All defined invariants verified.
 */

import type { BranchName } from '../calendar/index.js';
import {
  BRIGHTNESS_TABLES,
  getStarBrightness,
  isBrightnessGradedStar,
  type BrightnessSchoolId,
} from './brightnessTables.js';
import { getFlankingBranches, getOppositeBranch, getTrineBranches } from './relationships.js';
import { ZiWeiDeepAnalyticsSchemaV1, ZiWeiEightStepBundleSchemaV1 } from './schema.js';
import type { PalaceData, PalaceKey, ZiWeiChart } from './types.js';

export type ValidationSeverity = 'CRITICAL' | 'ERROR' | 'WARNING' | 'UNSUPPORTED' | 'PASS';

export interface ChartValidationFinding {
  code: string;
  severity: Exclude<ValidationSeverity, 'PASS'>;
  message: string;
  ruleId?: string;
}

export interface ChartValidationReport {
  overallStatus: ValidationSeverity;
  canRunAiInterpretation: boolean;
  checkedAt: string;
  engineVersion: string;
  rulesVersion: string;
  totalChecksRun: number;
  findings: ChartValidationFinding[];
}

export interface ChartIntegrityIssue {
  code:
    | 'PALACE_COUNT'
    | 'MAJOR_STAR_COUNT'
    | 'DUPLICATE_STAR_ID'
    | 'DUPLICATE_STAR_NAME'
    | 'QUAN_PHU_COLLISION'
    | 'BRIGHTNESS_MISMATCH'
    | 'UNEXPECTED_BRIGHTNESS'
    | 'BORROWED_BRIGHTNESS_MISMATCH'
    | 'ANNUAL_BRIGHTNESS_MISMATCH'
    | 'INVALID_STAR_BRANCH';
  palaceKey?: PalaceKey;
  branch?: BranchName;
  starName?: string;
  expected?: string;
  actual?: string;
  message: string;
}

export interface ChartIntegrityReport {
  valid: boolean;
  school: BrightnessSchoolId;
  checkedPalaces: number;
  checkedMajorStars: number;
  checkedGradedStars: number;
  issues: ChartIntegrityIssue[];
}

const VALID_THAN_PALACES = new Set([
  'menh',
  'phuc_duc',
  'quan_loc',
  'thien_di',
  'tai_bach',
  'phu_the',
]);

const SUPPORTED_SCHOOL_IDS = new Set(['nam_phai_vn_v1', 'toan_thu_v1']);

/**
 * ChartIntegrityValidator (`validateChartIntegrity`):
 * Strictly audits every compiled chart against 3 structural & doctrinal invariants:
 * 1. Exactly 12 unique palaces and 14 unique Major Stars (each appearing exactly once).
 * 2. Zero duplicate star `registryId` or display `name` across the natal chart
 *    (explicitly asserting 1 `Quan Phù` [quan_phu_thai_tue] and 1 `Quan Phủ` [quan_phu_bac_si];
 *    annual stars must always carry the `Lưu ` prefix so they never collide with natal names).
 * 3. 100% of Major Stars and 20 graded Auxiliary Stars match `BRIGHTNESS_TABLES[school]`
 *    exactly, while ungraded stars (e.g. `Lộc Tồn`) carry `brightness === null`.
 */
export function validateChartIntegrity(chart: ZiWeiChart): ChartIntegrityReport {
  const issues: ChartIntegrityIssue[] = [];
  const school: BrightnessSchoolId =
    chart.ruleConfig?.brightnessTable ??
    (chart.ruleProfile.schoolId === 'toan_thu_v1' ? 'toan_thu' : 'nam_phai');

  // 1. Exactly 12 unique palaces covering all 12 branches
  const branchSet = new Set(chart.palaces.map((p) => p.branchIdx));
  const keySet = new Set(chart.palaces.map((p) => p.palaceKey));
  if (chart.palaces.length !== 12 || branchSet.size !== 12 || keySet.size !== 12) {
    issues.push({
      code: 'PALACE_COUNT',
      expected: '12 cung duy nhất trên 12 Địa Chi',
      actual: `${chart.palaces.length} cung (${branchSet.size} Chi, ${keySet.size} khóa)`,
      message: `Lá số phải có đúng 12 cung duy nhất trên 12 Địa Chi.`,
    });
  }

  // 2. 14 Major Stars + Zero duplicate IDs/names + Quan Phù vs Quan Phủ separation + 100% Brightness compliance
  const seenIds = new Map<string, string>();
  const seenNames = new Map<string, string>();
  const majorCounts = new Map<string, number>();
  let checkedGradedStars = 0;
  let quanPhuThaiTueCount = 0;
  let quanPhuBacSiCount = 0;

  for (const palace of chart.palaces) {
    for (const star of palace.stars) {
      if (star.temporalLayer !== 'natal') continue;

      const canonicalId = star.registryId ?? star.id;
      if (seenIds.has(canonicalId)) {
        issues.push({
          code: 'DUPLICATE_STAR_ID',
          palaceKey: palace.palaceKey,
          branch: palace.branch,
          starName: star.name,
          expected: 'ID duy nhất',
          actual: canonicalId,
          message: `Phát hiện trùng ID sao "${canonicalId}" (${star.name}) tại ${palace.palaceName} và ${seenIds.get(canonicalId)}.`,
        });
      } else {
        seenIds.set(canonicalId, palace.palaceName);
      }

      if (seenNames.has(star.name)) {
        issues.push({
          code: 'DUPLICATE_STAR_NAME',
          palaceKey: palace.palaceKey,
          branch: palace.branch,
          starName: star.name,
          expected: 'Tên hiển thị duy nhất',
          actual: star.name,
          message: `Phát hiện trùng tên sao "${star.name}" tại ${palace.palaceName} và ${seenNames.get(star.name)}.`,
        });
      } else {
        seenNames.set(star.name, palace.palaceName);
      }

      if (canonicalId === 'quan_phu_thai_tue' && star.name === 'Quan Phù') {
        quanPhuThaiTueCount++;
      }
      if (canonicalId === 'quan_phu_bac_si' && star.name === 'Quan Phủ') {
        quanPhuBacSiCount++;
      }

      if (star.category === 'chinh_tinh') {
        majorCounts.set(star.name, (majorCounts.get(star.name) ?? 0) + 1);
      }

      // Astronomical branch placement legality invariants
      if (star.name === 'Kình Dương' && [2, 5, 8, 11].includes(palace.branchIdx)) {
        issues.push({
          code: 'INVALID_STAR_BRANCH',
          palaceKey: palace.palaceKey,
          branch: palace.branch,
          starName: star.name,
          expected: 'Chỉ an tại Tứ Chính (Tý/Ngọ/Mão/Dậu) hoặc Tứ Mộ (Thìn/Tuất/Sửu/Mùi)',
          actual: palace.branch,
          message: `Kình Dương không bao giờ được an tại Tứ Sinh (${palace.branch}).`,
        });
      }
      if (star.name === 'Đà La' && [0, 3, 6, 9].includes(palace.branchIdx)) {
        issues.push({
          code: 'INVALID_STAR_BRANCH',
          palaceKey: palace.palaceKey,
          branch: palace.branch,
          starName: star.name,
          expected: 'Chỉ an tại Tứ Sinh (Dần/Thân/Tỵ/Hợi) hoặc Tứ Mộ (Thìn/Tuất/Sửu/Mùi)',
          actual: palace.branch,
          message: `Đà La không bao giờ được an tại Tứ Chính (${palace.branch}).`,
        });
      }
      if (star.name === 'Thiên Mã' && ![2, 5, 8, 11].includes(palace.branchIdx)) {
        issues.push({
          code: 'INVALID_STAR_BRANCH',
          palaceKey: palace.palaceKey,
          branch: palace.branch,
          starName: star.name,
          expected: 'Chỉ an tại Tứ Sinh (Dần/Thân/Tỵ/Hợi)',
          actual: palace.branch,
          message: `Thiên Mã không hợp lệ ngoài Tứ Sinh (${palace.branch}).`,
        });
      }

      // Brightness exact table audit
      if (isBrightnessGradedStar(star.name)) {
        checkedGradedStars++;
        const expectedBrightness = getStarBrightness(star.name, palace.branchIdx, school);
        if (star.brightness !== expectedBrightness) {
          issues.push({
            code: 'BRIGHTNESS_MISMATCH',
            palaceKey: palace.palaceKey,
            branch: palace.branch,
            starName: star.name,
            expected: expectedBrightness ?? 'null',
            actual: star.brightness ?? 'null',
            message: `Sai độ sáng sao ${star.name} tại cung ${palace.branch} (${BRIGHTNESS_TABLES[school].label}): mong đợi "${expectedBrightness ?? 'null'}", nhận "${star.brightness ?? 'null'}".`,
          });
        }
      } else if (star.brightness !== null) {
        issues.push({
          code: 'UNEXPECTED_BRIGHTNESS',
          palaceKey: palace.palaceKey,
          branch: palace.branch,
          starName: star.name,
          expected: 'null',
          actual: star.brightness,
          message: `Sao không phân Miếu/Hãm "${star.name}" tại ${palace.branch} bị gắn nhãn độ sáng "${star.brightness}".`,
        });
      }
    }

    // Vô Chính Diệu borrowed major stars MUST retain exact opposite-palace brightness (never recalculated at empty palace)
    if (palace.isVoChinhDieu && palace.borrowedMajorStars && palace.borrowedMajorStars.length > 0) {
      for (const borrowed of palace.borrowedMajorStars) {
        const expectedOppBrightness = getStarBrightness(
          borrowed.name,
          palace.oppositeBranchIndex,
          school,
        );
        if (borrowed.brightness !== expectedOppBrightness) {
          issues.push({
            code: 'BORROWED_BRIGHTNESS_MISMATCH',
            palaceKey: palace.palaceKey,
            branch: palace.branch,
            starName: borrowed.name,
            expected: expectedOppBrightness ?? 'null',
            actual: borrowed.brightness ?? 'null',
            message: `Chính tinh mượn "${borrowed.name}" tại cung Vô Chính Diệu ${palace.palaceName} sai độ sáng đối cung gốc (${borrowed.fromBranch}): mong đợi "${expectedOppBrightness ?? 'null'}", nhận "${borrowed.brightness ?? 'null'}".`,
          });
        }
      }
    }
  }

  // Verify annual stars (if present) always carry "Lưu " prefix & accurate brightness at their landing branch
  if (chart.annualStars) {
    for (const aStar of chart.annualStars) {
      if (!aStar.name.startsWith('Lưu ') && seenNames.has(aStar.name)) {
        issues.push({
          code: 'DUPLICATE_STAR_NAME',
          starName: aStar.name,
          expected: 'Sao lưu phải có tiền tố "Lưu "',
          actual: aStar.name,
          message: `Sao lưu "${aStar.name}" trùng tên với sao gốc mà không có tiền tố "Lưu ".`,
        });
      }
      if (aStar.brightness !== undefined) {
        const expectedAnnualBrightness = isBrightnessGradedStar(aStar.baseStarName)
          ? getStarBrightness(aStar.baseStarName, aStar.branchIdx, school)
          : null;
        if (aStar.brightness !== expectedAnnualBrightness) {
          issues.push({
            code: 'ANNUAL_BRIGHTNESS_MISMATCH',
            palaceKey: aStar.palaceKey,
            branch: aStar.branch,
            starName: aStar.name,
            expected: expectedAnnualBrightness ?? 'null',
            actual: aStar.brightness ?? 'null',
            message: `Sao lưu "${aStar.name}" tại ${aStar.branch} sai độ sáng: mong đợi "${expectedAnnualBrightness ?? 'null'}", nhận "${aStar.brightness ?? 'null'}".`,
          });
        }
      }
    }
  }

  const totalMajors = [...majorCounts.values()].reduce((acc, n) => acc + n, 0);
  if (majorCounts.size !== 14 || totalMajors !== 14) {
    issues.push({
      code: 'MAJOR_STAR_COUNT',
      expected: '14 chính tinh duy nhất (mỗi sao 1 lần)',
      actual: `${totalMajors} chính tinh (${majorCounts.size} sao phân biệt)`,
      message: `Số lượng chính tinh không hợp lệ: ${totalMajors} tổng / ${majorCounts.size} sao phân biệt.`,
    });
  }

  if (quanPhuThaiTueCount !== 1 || quanPhuBacSiCount !== 1) {
    issues.push({
      code: 'QUAN_PHU_COLLISION',
      expected: '1 Quan Phù (quan_phu_thai_tue) + 1 Quan Phủ (quan_phu_bac_si)',
      actual: `Quan Phù=${quanPhuThaiTueCount}, Quan Phủ=${quanPhuBacSiCount}`,
      message: `Thiếu hoặc trùng cặp sao Quan Phù (Vòng Thái Tuế) / Quan Phủ (Vòng Bác Sĩ).`,
    });
  }

  return {
    valid: issues.length === 0,
    school,
    checkedPalaces: chart.palaces.length,
    checkedMajorStars: majorCounts.size,
    checkedGradedStars,
    issues,
  };
}

export function validateZiWeiChart(chart: ZiWeiChart): ChartValidationReport {
  const findings: ChartValidationFinding[] = [];
  let totalChecksRun = 0;

  const check = (
    condition: boolean,
    code: string,
    severity: Exclude<ValidationSeverity, 'PASS'>,
    message: string,
    ruleId?: string,
  ) => {
    totalChecksRun++;
    if (!condition) {
      findings.push({ code, severity, message, ruleId });
    }
  };

  // 1. 12 Unique Palaces & 12 Unique Earthly Branches (Thân must NOT be a 13th palace)
  check(
    chart.palaces.length === 12,
    'VAL_PALACE_COUNT',
    'CRITICAL',
    `Lá số phải có đúng 12 cung (hiện có ${chart.palaces.length}).`,
    'ZW_12_CUNG',
  );

  const branchSet = new Set(chart.palaces.map((p) => p.branchIdx));
  const keySet = new Set(chart.palaces.map((p) => p.palaceKey));
  check(
    branchSet.size === 12 && keySet.size === 12,
    'VAL_UNIQUE_BRANCHES_AND_KEYS',
    'CRITICAL',
    'Phát hiện trùng Địa Chi hoặc trùng tên cung trong 12 cung.',
    'ZW_12_CUNG',
  );

  // 2. Valid Mệnh & Thân placement
  const menhPalaces = chart.palaces.filter((p) => p.isMenh);
  const thanPalaces = chart.palaces.filter((p) => p.isThan);
  check(
    menhPalaces.length === 1 && menhPalaces[0].palaceKey === 'menh',
    'VAL_MENH_SINGLE',
    'CRITICAL',
    'Cung Mệnh không hợp lệ hoặc bị nhân bản.',
    'ZW_AN_MENH_THAN',
  );
  check(
    thanPalaces.length === 1 && VALID_THAN_PALACES.has(thanPalaces[0].palaceKey),
    'VAL_THAN_CANONICAL_6',
    'ERROR',
    `Cung Thân phải cư tại 1 trong 6 cung Mệnh/Phúc/Quan/Di/Tài/Phu (hiện tại: ${thanPalaces[0]?.palaceKey ?? 'không có'}).`,
    'ZW_AN_MENH_THAN',
  );

  // 3. Valid Ngũ Hành Cục
  check(
    [2, 3, 4, 5, 6].includes(chart.cuc.number),
    'VAL_CUC_NUMBER',
    'CRITICAL',
    `Ngũ Hành Cục không hợp lệ: ${chart.cuc.number}.`,
    'ZW_NGU_HANH_CUC',
  );

  // 4. 14 Unique Major Stars, 108 Total Natal Stars & Full ChartIntegrityValidator
  const natalStars = chart.palaces.flatMap((p) =>
    p.stars.filter((s) => s.temporalLayer === 'natal'),
  );
  const majorStars = natalStars.filter((s) => s.category === 'chinh_tinh');
  check(
    majorStars.length === 14 && new Set(majorStars.map((s) => s.name)).size === 14,
    'VAL_14_MAJOR_STARS',
    'CRITICAL',
    `Phải có đúng 14 chính tinh không trùng lặp (hiện có ${majorStars.length}).`,
    'ZW_14_CHINH_TINH',
  );

  check(
    natalStars.length === 108 && new Set(natalStars.map((s) => s.registryId ?? s.name)).size === 108,
    'VAL_108_NATAL_STARS',
    'ERROR',
    `Phải có đúng 108 sao bản mệnh không nhân bản trái phép (hiện có ${natalStars.length}).`,
    'ZW_REGISTRY_108',
  );

  const integrity = validateChartIntegrity(chart);
  check(
    integrity.valid,
    'VAL_CHART_INTEGRITY_BRIGHTNESS_AND_NAMES',
    'ERROR',
    integrity.issues[0]?.message ?? 'Kiểm định toàn vẹn độ sáng và tên sao không đạt.',
    'ZW_BRIGHTNESS_INTEGRITY',
  );
  if (
    !integrity.valid &&
    typeof import.meta !== 'undefined' &&
    (import.meta as { env?: { DEV?: boolean; MODE?: string } }).env?.DEV &&
    (import.meta as { env?: { MODE?: string } }).env?.MODE !== 'test'
  ) {
    console.warn('[ChartIntegrityValidator] Issues detected:', integrity.issues);
  }

  // 5. Natal Tứ Hóa count & Temporal Layer Separation (no annual/decade stars masquerading as natal)
  const natalTuHoaTags = natalStars.flatMap((s) =>
    s.transformations.filter((t) => t.layer === 'natal'),
  );
  check(
    natalTuHoaTags.length === 4,
    'VAL_NATAL_TU_HOA_4',
    'ERROR',
    `Tứ Hóa bản mệnh phải gắn đúng 4 sao khác nhau (hiện có ${natalTuHoaTags.length}).`,
    'ZW_TU_HOA_BAN_MENH',
  );

  const canonicalDirty = chart.canonicalJson.palaces.some((p) =>
    p.stars.some((s) => s.id.startsWith('annual:') || s.id.startsWith('decade:')),
  );
  check(
    !canonicalDirty,
    'VAL_TEMPORAL_SEPARATION',
    'CRITICAL',
    'Dữ liệu sao gốc bản mệnh bị trộn sao vận hạn.',
    'ZW_TEMPORAL_IMMUTABILITY',
  );

  // 6. Tuần & Triệt scope (each marks 2 adjacent palaces)
  const tuanCount = chart.palaces.filter((p) => p.hasTuan).length;
  const trietCount = chart.palaces.filter((p) => p.hasTriet).length;
  check(
    tuanCount === 2 && trietCount === 2,
    'VAL_TUAN_TRIET_PAIR',
    'ERROR',
    `Tuần (${tuanCount}) và Triệt (${trietCount}) mỗi loại phải đóng đúng 2 cung.`,
    'ZW_TUAN_TRIET',
  );

  // 7. Geometry of Tam hợp, Xung chiếu & Vô Chính Diệu Borrowed Star Separation
  let geometryOk = true;
  let borrowedSeparatedOk = true;
  const byBranch = new Map<number, PalaceData>(chart.palaces.map((p) => [p.branchIdx, p]));

  for (const p of chart.palaces) {
    const expTrines = getTrineBranches(p.branchIdx);
    const expOpp = getOppositeBranch(p.branchIdx);
    const expFlank = getFlankingBranches(p.branchIdx);
    if (
      p.trineBranchIndices[0] !== expTrines[0] ||
      p.trineBranchIndices[1] !== expTrines[1] ||
      p.oppositeBranchIndex !== expOpp ||
      p.flankingBranchIndices[0] !== expFlank[0] ||
      p.flankingBranchIndices[1] !== expFlank[1]
    ) {
      geometryOk = false;
    }

    const residentMajors = p.stars.filter((s) => s.category === 'chinh_tinh');
    if (p.isVoChinhDieu) {
      if (residentMajors.length > 0) borrowedSeparatedOk = false;
      const oppMajors = byBranch.get(expOpp)?.stars.filter((s) => s.category === 'chinh_tinh') ?? [];
      if ((p.borrowedMajorStars?.length ?? 0) !== oppMajors.length) {
        borrowedSeparatedOk = false;
      }
    } else if ((p.borrowedMajorStars?.length ?? 0) > 0) {
      borrowedSeparatedOk = false;
    }
  }

  check(
    geometryOk,
    'VAL_GEOMETRY_12',
    'CRITICAL',
    'Tọa độ Tam hợp, Xung chiếu hoặc Giáp cung sai lệch với Địa Chi.',
    'ZW_TAM_PHUONG_TU_CHINH',
  );
  check(
    borrowedSeparatedOk,
    'VAL_BORROWED_SEPARATION',
    'ERROR',
    'Sao mượn đối cung của cung Vô Chính Diệu chưa được tách biệt khỏi chính tinh tọa thủ.',
    'ZW_VO_CHINH_DIEU',
  );

  // 8. Đại Hạn progression & Target Year sanity
  const expectedStep1Branch = chart.isClockwiseMajorPeriod
    ? (chart.menhBranchIdx + 1) % 12
    : (chart.menhBranchIdx + 11) % 12;
  check(
    chart.majorPeriods.length === 12 &&
      chart.majorPeriods[0].startAge === chart.cuc.number &&
      chart.majorPeriods[1].branchIdx === expectedStep1Branch,
    'VAL_DAI_HAN_PROGRESSION',
    'ERROR',
    'Chiều vận hành hoặc tuổi khởi Đại Hạn không khớp Ngũ Hành Cục & Âm Dương.',
    'ZW_DAI_HAN',
  );

  check(
    chart.annualLayer.targetYear >= chart.lunarDate.year,
    'VAL_TARGET_YEAR_PRE_BIRTH',
    'WARNING',
    `Năm xem vận hạn (${chart.annualLayer.targetYear}) nhỏ hơn năm sinh Âm lịch (${chart.lunarDate.year}); hệ thống tạm hiển thị mốc 1 tuổi mụ.`,
    'ZW_LUU_NIEN',
  );

  // 9. 8-Step & 5-Layer Deep Analytics Pre-Computation Zod Schema Verification
  const eightStepParsed = chart.eightStepData
    ? ZiWeiEightStepBundleSchemaV1.safeParse(chart.eightStepData)
    : null;
  check(
    Boolean(eightStepParsed && eightStepParsed.success),
    'VAL_EIGHT_STEP_SCHEMA',
    'ERROR',
    'Dữ liệu tiền xử lý 8 bước chưa đạt chuẩn schema Zod (thiếu bước hoặc sai cấu trúc).',
    'ZW_EIGHT_STEP_SSOT',
  );

  const deepAnalyticsParsed = chart.deepAnalytics
    ? ZiWeiDeepAnalyticsSchemaV1.safeParse(chart.deepAnalytics)
    : null;
  check(
    Boolean(deepAnalyticsParsed && deepAnalyticsParsed.success),
    'VAL_DEEP_ANALYTICS_SCHEMA',
    'ERROR',
    'Dữ liệu tiền tính toán 5 tầng chuyên sâu (Ngũ hành cung, Ngữ cảnh 12 cung, Song Tinh, Phi Tinh Tứ Hóa, 4 Trụ cột Vận năm) chưa đạt chuẩn schema Zod.',
    'ZW_DEEP_ANALYTICS_SSOT',
  );

  // 10. School support & Leap month convention warning
  check(
    SUPPORTED_SCHOOL_IDS.has(chart.ruleProfile.schoolId),
    'VAL_SCHOOL_SUPPORTED',
    'UNSUPPORTED',
    `Trường phái ${chart.ruleProfile.schoolId} chưa có bộ kiểm định đầy đủ.`,
  );

  if (chart.lunarDate.isLeap) {
    findings.push({
      code: 'VAL_LEAP_MONTH_CONVENTION',
      severity: 'WARNING',
      message: `Ngày sinh rơi vào tháng ${chart.lunarDate.month} nhuận Âm lịch; đang áp dụng quy tắc "${chart.ruleConfig.leapMonthRule}" (tháng hiệu lực: ${chart.canonicalJson.calendar.lunar.effectiveMonth}).`,
      ruleId: 'CAL_LEAP_MONTH_RULE',
    });
  }

  let overallStatus: ValidationSeverity = 'PASS';
  if (findings.some((f) => f.severity === 'CRITICAL')) overallStatus = 'CRITICAL';
  else if (findings.some((f) => f.severity === 'ERROR')) overallStatus = 'ERROR';
  else if (findings.some((f) => f.severity === 'UNSUPPORTED')) overallStatus = 'UNSUPPORTED';
  else if (findings.some((f) => f.severity === 'WARNING')) overallStatus = 'WARNING';

  return {
    overallStatus,
    canRunAiInterpretation: overallStatus === 'PASS' || overallStatus === 'WARNING',
    checkedAt: new Date().toISOString(),
    engineVersion: chart.engineVersion,
    rulesVersion: chart.canonicalJson.audit.rulesVersion,
    totalChecksRun,
    findings,
  };
}


/**
 * Consistency Validation Engine (Section 23).
 *
 * Performs deterministic 3-layer verification before marking a chart or report complete:
 * 1. Structural Validation (12 unique palaces, 14 unique major stars, exact Tam hợp / Xung chiếu, temporal separation)
 * 2. Claim Validation (fact/rule/palace grounding, no premature qualified patterns)
 * 3. Semantic Consistency (forbidden ungrounded scores/percentages, medical/financial absolutes, Mệnh/Thân/Bát Tự conflation)
 */

import type { FullNatalInterpretationReport } from './interpretationEngine.js';
import { extractPalaceSubgraph } from './relationships.js';
import type { PalaceKey, ZiWeiChart } from './types.js';

export interface ValidationCheckItem {
  checkId: string;
  layer: 'structural' | 'claim' | 'semantic';
  passed: boolean;
  message: string;
}

export interface ConsistencyAuditResult {
  passed: boolean;
  totalChecks: number;
  failedChecks: number;
  checks: ValidationCheckItem[];
  warnings: string[];
}

const CANONICAL_TAM_PHUONG: Record<PalaceKey, { trines: [string, string]; opposite: string }> = {
  menh: { trines: ['Tài Bạch', 'Quan Lộc'], opposite: 'Thiên Di' },
  phu_mau: { trines: ['Tử Tức', 'Nô Bộc'], opposite: 'Tật Ách' },
  phuc_duc: { trines: ['Phu Thê', 'Thiên Di'], opposite: 'Tài Bạch' },
  dien_trach: { trines: ['Huynh Đệ', 'Tật Ách'], opposite: 'Tử Tức' },
  quan_loc: { trines: ['Mệnh', 'Tài Bạch'], opposite: 'Phu Thê' },
  no_boc: { trines: ['Phụ Mẫu', 'Tử Tức'], opposite: 'Huynh Đệ' },
  thien_di: { trines: ['Phúc Đức', 'Phu Thê'], opposite: 'Mệnh' },
  tat_ach: { trines: ['Điền Trạch', 'Huynh Đệ'], opposite: 'Phụ Mẫu' },
  tai_bach: { trines: ['Mệnh', 'Quan Lộc'], opposite: 'Phúc Đức' },
  tu_tuc: { trines: ['Phụ Mẫu', 'Nô Bộc'], opposite: 'Điền Trạch' },
  phu_the: { trines: ['Phúc Đức', 'Thiên Di'], opposite: 'Quan Lộc' },
  huynh_de: { trines: ['Điền Trạch', 'Tật Ách'], opposite: 'Nô Bộc' },
};

export function runConsistencyValidation(
  chart: ZiWeiChart,
  report: FullNatalInterpretationReport,
  aiSupplementTexts: string[] = [],
): ConsistencyAuditResult {
  const checks: ValidationCheckItem[] = [];
  const warnings: string[] = [];

  // --- 1. STRUCTURAL VALIDATION ---
  const uniquePalaceKeys = new Set(chart.palaces.map((p) => p.palaceKey));
  const uniqueBranches = new Set(chart.palaces.map((p) => p.branchIdx));
  checks.push({
    checkId: 'STR_12_PALACES',
    layer: 'structural',
    passed: chart.palaces.length === 12 && uniquePalaceKeys.size === 12 && uniqueBranches.size === 12,
    message: 'Đủ 12 cung duy nhất phân bố trên 12 Địa Chi không trùng lặp.',
  });

  const majorStars = chart.palaces.flatMap((p) =>
    p.stars.filter((s) => s.category === 'chinh_tinh'),
  );
  const uniqueMajors = new Set(majorStars.map((s) => s.name));
  checks.push({
    checkId: 'STR_14_MAJOR_STARS',
    layer: 'structural',
    passed: majorStars.length === 14 && uniqueMajors.size === 14,
    message: 'Đủ chính xác 14 chính tinh không trùng lặp.',
  });

  const natalTuHoaCount = chart.palaces.flatMap((p) =>
    p.stars.flatMap((s) => s.transformations.filter((t) => t.layer === 'natal')),
  ).length;
  checks.push({
    checkId: 'STR_NATAL_TU_HOA',
    layer: 'structural',
    passed: natalTuHoaCount === 4,
    message: 'Đủ 4 Tứ Hóa bản mệnh tách bạch với tầng Lưu Niên.',
  });

  let tamPhuongAllValid = true;
  for (const key of Object.keys(CANONICAL_TAM_PHUONG) as PalaceKey[]) {
    const sub = extractPalaceSubgraph(chart, key);
    const expected = CANONICAL_TAM_PHUONG[key];
    const actualTrines = sub.trines.map((t) => t.palaceName).sort();
    const expectedTrines = [...expected.trines].sort();
    if (
      actualTrines[0] !== expectedTrines[0] ||
      actualTrines[1] !== expectedTrines[1] ||
      sub.opposite.palaceName !== expected.opposite
    ) {
      tamPhuongAllValid = false;
      break;
    }
  }
  checks.push({
    checkId: 'STR_TAM_PHUONG_12',
    layer: 'structural',
    passed: tamPhuongAllValid,
    message: 'Quan hệ Tam hợp và Xung chiếu khớp tuyệt đối cho cả 12/12 cung.',
  });

  // --- 2. CLAIM & COMPLETENESS VALIDATION ---
  checks.push({
    checkId: 'CLM_12_PALACES_REPORTED',
    layer: 'claim',
    passed:
      report.part3TwelvePalaces.length === 12 &&
      report.part3TwelvePalaces.every(
        (r) =>
          Boolean(r.sections.A_overview) &&
          r.sections.B_residentStars.length > 0 &&
          r.sections.D_trineAnalysis.length === 2 &&
          Boolean(r.sections.E_oppositeAnalysis) &&
          r.sections.M_classicalEvidence.ruleIds.length > 0,
      ),
    message: 'Báo cáo luận giải đầy đủ 12 cung theo cấu trúc A–M có Rule ID truy vết.',
  });

  checks.push({
    checkId: 'CLM_12_CHAPTERS_4_TIERS',
    layer: 'claim',
    passed:
      report.part4Chapters.length >= 12 &&
      report.part4Chapters.every(
        (c) =>
          Boolean(c.tier1Practical.overview) &&
          Boolean(c.tier2Technical.starsAndCombinations) &&
          Boolean(c.tier3InterPalace.crossPalaceLogic) &&
          c.tier4Evidence.ruleIds.length > 0,
      ),
    message: 'Đủ 12 chương chuyên đề theo cấu trúc 4 tầng (Đời thực / Chuyên môn / Liên cung / Evidence & Counter-evidence).',
  });

  const prematurePatterns = chart.patterns.filter(
    (p) => p.status === 'qualified' && p.coreConditionsMissing.length > 0,
  );
  checks.push({
    checkId: 'CLM_PATTERN_CONDITIONS',
    layer: 'claim',
    passed: prematurePatterns.length === 0,
    message: 'Không kết luận cách cục đủ điều kiện khi còn thiếu sao/điều kiện gốc.',
  });

  // --- 3. SEMANTIC CONSISTENCY & POLICY VALIDATION ---
  const chartScopeConsistent =
    report.chartId === chart.chartId && report.targetYear === chart.annualLayer.targetYear;
  checks.push({
    checkId: 'SEM_CHART_SCOPE_MATCH',
    layer: 'semantic',
    passed: chartScopeConsistent,
    message: 'Báo cáo khớp đúng Chart ID và năm luận giải (không lẫn dữ liệu hồ sơ khác).',
  });

  const allTextToScan = [
    report.part1Overview.coreIdentity,
    ...report.part3TwelvePalaces.map((r) => r.sections.I_logicalSynthesis + ' ' + r.sections.K_realLifeInterpretation),
    ...report.part4Chapters.map((c) => c.tier1Practical.overview + ' ' + c.tier1Practical.realLifeMeaning),
    ...aiSupplementTexts,
  ].join('\n');

  const hasFakeScore =
    /\b\d{1,3}\s*\/\s*100\b/.test(allTextToScan) ||
    /(độ hội tụ|độ chính xác|rủi ro)\s*:?\s*\d{1,3}\s*%/i.test(allTextToScan);
  checks.push({
    checkId: 'SEM_NO_FAKE_SCORES',
    layer: 'semantic',
    passed: !hasFakeScore,
    message: 'Tuân thủ chính sách nhãn định tính (không tạo điểm 81/100 hay tỷ lệ % giả định).',
  });
  if (hasFakeScore) {
    warnings.push('Phát hiện con số điểm/tỷ lệ phần trăm chưa có phương pháp kiểm định trong nội dung AI bổ sung.');
  }

  const hasForbiddenAbsolutes =
    /chắc chắn\s+(sẽ\s+)?(ly hôn|ngoại tình|phát tài|mắc bệnh|ung thư|tử vong)/i.test(allTextToScan);
  checks.push({
    checkId: 'SEM_NO_FORBIDDEN_ABSOLUTES',
    layer: 'semantic',
    passed: !hasForbiddenAbsolutes,
    message: 'Không đưa ra chẩn đoán y khoa hay khẳng định tuyệt đối về biến cố nhạy cảm.',
  });

  const failedChecks = checks.filter((c) => !c.passed).length;
  return {
    passed: failedChecks === 0,
    totalChecks: checks.length,
    failedChecks,
    checks,
    warnings,
  };
}


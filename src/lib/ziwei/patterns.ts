/**
 * Pattern Recognition Engine — Rule Registry 3 Tầng (Phase 05 Core).
 *
 * Evaluates classical ZiWei patterns using 3 explicit layers:
 * - Layer 1: Core structural conditions (must be satisfied)
 * - Layer 2: Supporting factors (cát tinh, Tứ Hóa cát)
 * - Layer 3: Limiting / breaking factors (sát tinh, Hóa Kỵ, Tuần/Triệt)
 */

import type { PalaceData, PatternEvaluation, ZiWeiSchoolId } from './types';

function collectTamPhuongStars(target: PalaceData, byBranch: Map<number, PalaceData>) {
  const palaces = [
    target,
    byBranch.get(target.trineBranchIndices[0])!,
    byBranch.get(target.trineBranchIndices[1])!,
    byBranch.get(target.oppositeBranchIndex)!,
  ].filter(Boolean);

  const starNames = new Set<string>();
  const satFound: string[] = [];
  const catFound: string[] = [];
  const tuHoaCat: string[] = [];
  const tuHoaKy: string[] = [];

  for (const p of palaces) {
    for (const s of p.stars) {
      if (s.temporalLayer !== 'natal') continue;
      starNames.add(s.name);
      if (s.category === 'luc_sat') satFound.push(`${s.name} (${p.palaceName})`);
      if (s.category === 'luc_cat' || s.category === 'loc_ma') {
        catFound.push(`${s.name} (${p.palaceName})`);
      }
      for (const tr of s.transformations) {
        if (tr.layer !== 'natal') continue;
        if (tr.type === 'Hóa Kỵ') tuHoaKy.push(`Hóa Kỵ/${s.name} (${p.palaceName})`);
        else tuHoaCat.push(`${tr.type}/${s.name} (${p.palaceName})`);
      }
    }
  }

  return { palaces, starNames, satFound, catFound, tuHoaCat, tuHoaKy };
}

export function evaluateZiWeiPatterns(
  palaces: PalaceData[],
  schoolId: ZiWeiSchoolId,
): PatternEvaluation[] {
  const byBranch = new Map(palaces.map((p) => [p.branchIdx, p]));
  const menh = palaces.find((p) => p.palaceKey === 'menh');
  if (!menh) return [];

  const ctx = collectTamPhuongStars(menh, byBranch);
  const results: PatternEvaluation[] = [];

  const buildEval = (params: {
    patternId: string;
    name: string;
    requiredStars: string[];
    ruleIds: string[];
    sourceRefs: string[];
    extraLimiting?: string[];
  }): PatternEvaluation | null => {
    const met = params.requiredStars.filter((s) => ctx.starNames.has(s));
    const missing = params.requiredStars.filter((s) => !ctx.starNames.has(s));
    if (met.length === 0) return null;

    const limiting = [...ctx.satFound, ...ctx.tuHoaKy, ...(params.extraLimiting ?? [])];
    if (menh.hasTuan) limiting.push('Tuần Trung tại Mệnh');
    if (menh.hasTriet) limiting.push('Triệt Lộ tại Mệnh');
    const supporting = [...ctx.catFound, ...ctx.tuHoaCat];

    let status: PatternEvaluation['status'];
    let statusLabel: string;
    if (missing.length === 0 && limiting.length === 0) {
      status = 'qualified';
      statusLabel = 'Đủ điều kiện theo rule profile';
    } else if (missing.length === 0 && limiting.length > 0) {
      status = 'constrained';
      statusLabel = 'Đủ điều kiện gốc nhưng có yếu tố giới hạn';
    } else if (met.length >= Math.ceil(params.requiredStars.length / 2)) {
      status = 'partially_qualified';
      statusLabel = 'Đủ một phần điều kiện';
    } else {
      return null;
    }

    return {
      patternId: params.patternId,
      name: params.name,
      schoolId,
      status,
      statusLabel,
      relatedPalaces: ctx.palaces.map((p) => p.palaceName),
      coreConditionsMet: met.map((s) => `Hội đủ sao ${s} trong Tam phương tứ chính Mệnh`),
      coreConditionsMissing: missing.map((s) => `Thiếu sao ${s} trong Tam phương tứ chính Mệnh`),
      supportingFactors: supporting,
      limitingFactors: limiting,
      summary:
        missing.length === 0
          ? `Tam phương tứ chính cung Mệnh hội đủ bộ ${params.requiredStars.join(' – ')}${limiting.length > 0 ? `, tuy nhiên cần lưu ý ${limiting.length} yếu tố giới hạn.` : '.'}`
          : `Chỉ hội ${met.length}/${params.requiredStars.length} sao cốt lõi (${met.join(', ')}), chưa đủ điều kiện đầy đủ của cách ${params.name}.`,
      ruleIds: params.ruleIds,
      sourceRefs: params.sourceRefs,
    };
  };

  const candidates = [
    buildEval({
      patternId: 'PAT_TU_PHU_VU_TUONG',
      name: 'Tử Phủ Vũ Tướng',
      requiredStars: ['Tử Vi', 'Thiên Phủ', 'Vũ Khúc', 'Thiên Tướng'],
      ruleIds: ['PAT_RULE_TPVT_01'],
      sourceRefs: ['Quy ước Nam Phái — Bộ Tử Phủ Vũ Tướng hội Tam phương Mệnh'],
    }),
    buildEval({
      patternId: 'PAT_SAT_PHA_THAM',
      name: 'Sát Phá Tham',
      requiredStars: ['Thất Sát', 'Phá Quân', 'Tham Lang'],
      ruleIds: ['PAT_RULE_SPT_01'],
      sourceRefs: ['Quy ước Nam Phái — Bộ Sát Phá Tham trong Tam hợp Mệnh'],
    }),
    buildEval({
      patternId: 'PAT_CO_NGUYET_DONG_LUONG',
      name: 'Cơ Nguyệt Đồng Lương',
      requiredStars: ['Thiên Cơ', 'Thái Âm', 'Thiên Đồng', 'Thiên Lương'],
      ruleIds: ['PAT_RULE_CNDL_01'],
      sourceRefs: ['Quy ước Nam Phái — Bộ Cơ Nguyệt Đồng Lương hội Tam phương Mệnh'],
    }),
    buildEval({
      patternId: 'PAT_CU_NHAT',
      name: 'Cự Nhật',
      requiredStars: ['Cự Môn', 'Thái Dương'],
      ruleIds: ['PAT_RULE_CN_01'],
      sourceRefs: ['Quy ước Nam Phái — Cự Nhật đồng cung hoặc hội chiếu'],
    }),
    buildEval({
      patternId: 'PAT_NHAT_NGUYET',
      name: 'Nhật Nguyệt',
      requiredStars: ['Thái Dương', 'Thái Âm'],
      ruleIds: ['PAT_RULE_NN_01'],
      sourceRefs: ['Quy ước Nam Phái — Nhật Nguyệt hội chiếu'],
    }),
  ];

  for (const c of candidates) {
    if (c) results.push(c);
  }

  // Tam Hóa Liên Châu / Khoa Quyền Lộc hội Mệnh
  const hasLoc = ctx.tuHoaCat.some((x) => x.startsWith('Hóa Lộc'));
  const hasQuyen = ctx.tuHoaCat.some((x) => x.startsWith('Hóa Quyền'));
  const hasKhoa = ctx.tuHoaCat.some((x) => x.startsWith('Hóa Khoa'));
  if ([hasLoc, hasQuyen, hasKhoa].filter(Boolean).length >= 2) {
    const metList = [
      hasLoc ? 'Hóa Lộc' : null,
      hasQuyen ? 'Hóa Quyền' : null,
      hasKhoa ? 'Hóa Khoa' : null,
    ].filter((x): x is string => Boolean(x));
    const missingList = ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa'].filter((x) => !metList.includes(x));
    results.push({
      patternId: 'PAT_KHOA_QUYEN_LOC',
      name: 'Khoa Quyền Lộc Hội Mệnh',
      schoolId,
      status:
        missingList.length === 0
          ? ctx.tuHoaKy.length > 0
            ? 'constrained'
            : 'qualified'
          : 'partially_qualified',
      statusLabel:
        missingList.length === 0
          ? ctx.tuHoaKy.length > 0
            ? 'Hội đủ Tam Hóa nhưng có Hóa Kỵ đồng chiếu'
            : 'Đủ điều kiện Tam Hóa hội Mệnh'
          : 'Hội 2/3 cát hóa trong Tam phương Mệnh',
      relatedPalaces: ctx.palaces.map((p) => p.palaceName),
      coreConditionsMet: metList.map((x) => `Có ${x} trong Tam phương tứ chính Mệnh`),
      coreConditionsMissing: missingList.map((x) => `Thiếu ${x}`),
      supportingFactors: ctx.catFound,
      limitingFactors: [...ctx.tuHoaKy, ...ctx.satFound],
      summary: `Tam phương tứ chính Mệnh có ${metList.join(' – ')}.`,
      ruleIds: ['PAT_RULE_KQL_01'],
      sourceRefs: ['Quy ước Nam Phái — Tam Hóa (Khoa Quyền Lộc) hội chiếu'],
    });
  }

  // Vô Chính Diệu tại Mệnh
  if (menh.isVoChinhDieu) {
    const opp = byBranch.get(menh.oppositeBranchIndex)!;
    const oppMajors = opp.stars.filter((s) => s.category === 'chinh_tinh').map((s) => s.name);
    results.push({
      patternId: 'PAT_MENH_VO_CHINH_DIEU',
      name: 'Mệnh Vô Chính Diệu',
      schoolId,
      status: menh.hasTuan || menh.hasTriet ? 'qualified' : 'constrained',
      statusLabel:
        menh.hasTuan || menh.hasTriet
          ? 'Vô Chính Diệu đắc Tuần/Triệt án ngữ'
          : 'Vô Chính Diệu phụ thuộc đối cung & Tam hợp',
      relatedPalaces: ['Mệnh', opp.palaceName],
      coreConditionsMet: ['Cung Mệnh không có chính tinh tọa thủ'],
      coreConditionsMissing: [],
      supportingFactors: [
        ...(menh.hasTuan ? ['Có Tuần Trung án ngữ'] : []),
        ...(menh.hasTriet ? ['Có Triệt Lộ án ngữ'] : []),
        ...(oppMajors.length ? [`Đối cung Thiên Di có ${oppMajors.join(' – ')}`] : []),
      ],
      limitingFactors: ctx.satFound,
      summary: `Cung Mệnh Vô Chính Diệu, cần xét kỹ đối cung Thiên Di (${oppMajors.join(' – ') || 'trống'}) và tác động của Tuần/Triệt.`,
      ruleIds: ['RULE_VO_CHINH_DIEU_DOI_CUNG'],
      sourceRefs: ['Quy ước Nam Phái — Luận cung Vô Chính Diệu'],
    });
  }

  return results;
}

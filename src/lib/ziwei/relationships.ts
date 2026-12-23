/**
 * Chart Relationship Engine & Knowledge Graph Builder (Phase 04 Core).
 *
 * Computes Tam Phương Tứ Chính, Nhị Hợp, Giáp Cung directly from actual Earthly Branch
 * positions on the chart (never hardcoded text tables), constructs a typed Knowledge Graph,
 * and builds structured Claims & Evidence for any target palace.
 */

import { SIX_HARMONY_BRANCH } from './constants.js';
import type {
  ChartKnowledgeGraph,
  GraphEdge,
  GraphNode,
  PalaceData,
  PalaceKey,
  StructuredClaim,
  ZiWeiChart,
  ZiWeiSchoolId,
} from './types.js';

export function getTrineBranches(branchIdx: number): [number, number] {
  return [(branchIdx + 4) % 12, (branchIdx + 8) % 12];
}

export function getOppositeBranch(branchIdx: number): number {
  return (branchIdx + 6) % 12;
}

export function getSixHarmonyBranch(branchIdx: number): number {
  return SIX_HARMONY_BRANCH[((branchIdx % 12) + 12) % 12];
}

export function getFlankingBranches(branchIdx: number): [number, number] {
  return [(branchIdx + 11) % 12, (branchIdx + 1) % 12];
}

/**
 * Builds the complete ChartKnowledgeGraph from the 12 calculated palaces.
 */
export function buildChartKnowledgeGraph(params: {
  chartId: string;
  schoolId: ZiWeiSchoolId;
  palaces: PalaceData[];
}): ChartKnowledgeGraph {
  const nodes: GraphNode[] = [
    {
      id: `chart:${params.chartId}`,
      type: 'NatalChart',
      label: `Lá số ${params.chartId}`,
      metadata: { schoolId: params.schoolId },
    },
  ];
  const edges: GraphEdge[] = [];

  const palaceByBranch = new Map<number, PalaceData>();
  for (const p of params.palaces) {
    palaceByBranch.set(p.branchIdx, p);
    const palaceNodeId = `palace:${p.palaceKey}`;
    nodes.push({
      id: palaceNodeId,
      type: 'Palace',
      label: `Cung ${p.palaceName} (${p.branch})`,
      metadata: {
        palaceKey: p.palaceKey,
        branchIdx: p.branchIdx,
        branch: p.branch,
        stem: p.stem,
        element: p.element,
        isThan: p.isThan,
        isVoChinhDieu: p.isVoChinhDieu,
        hasTuan: p.hasTuan,
        hasTriet: p.hasTriet,
      },
    });

    for (const star of p.stars) {
      const starNodeId = `star:${star.id}`;
      nodes.push({
        id: starNodeId,
        type: 'Star',
        label: star.name,
        metadata: {
          category: star.category,
          element: star.element,
          brightness: star.brightness,
          temporalLayer: star.temporalLayer,
          palaceKey: p.palaceKey,
        },
      });
      edges.push({
        id: `edge:loc:${star.id}`,
        source: starNodeId,
        target: palaceNodeId,
        type: 'LOCATED_IN',
        ruleId: star.ruleId,
        schoolId: params.schoolId,
        temporalLayer: star.temporalLayer,
        explanation: `${star.name} tọa thủ tại cung ${p.palaceName} (${p.branch}).`,
        verificationStatus: 'verified_rule',
      });

      for (const tr of star.transformations) {
        const trNodeId = `trans:${tr.layer}:${tr.type}:${star.name}`;
        nodes.push({
          id: trNodeId,
          type: 'Transformation',
          label: `${tr.type} (${star.name})`,
          metadata: { type: tr.type, layer: tr.layer, sourceStem: tr.sourceStem },
        });
        edges.push({
          id: `edge:tr:${tr.layer}:${tr.type}:${star.id}`,
          source: trNodeId,
          target: starNodeId,
          type: 'TRANSFORMS',
          ruleId: tr.ruleId,
          schoolId: params.schoolId,
          temporalLayer: tr.layer,
          explanation: `Can ${tr.sourceStem} hóa ${tr.type} vào sao ${star.name} tại cung ${p.palaceName}.`,
          verificationStatus: 'verified_rule',
        });
      }
    }
  }

  // Structural palace relationships computed from actual branch coordinates
  for (const p of params.palaces) {
    const srcId = `palace:${p.palaceKey}`;

    for (const trineBranch of p.trineBranchIndices) {
      const targetPalace = palaceByBranch.get(trineBranch);
      if (!targetPalace) continue;
      edges.push({
        id: `edge:trine:${p.palaceKey}:${targetPalace.palaceKey}`,
        source: srcId,
        target: `palace:${targetPalace.palaceKey}`,
        type: 'TRINE_WITH',
        ruleId: 'REL_TAM_HOP',
        schoolId: params.schoolId,
        temporalLayer: 'natal',
        explanation: `Cung ${p.palaceName} (${p.branch}) tam hợp với cung ${targetPalace.palaceName} (${targetPalace.branch}).`,
        verificationStatus: 'verified_rule',
      });
    }

    const oppPalace = palaceByBranch.get(p.oppositeBranchIndex);
    if (oppPalace) {
      edges.push({
        id: `edge:opp:${p.palaceKey}:${oppPalace.palaceKey}`,
        source: srcId,
        target: `palace:${oppPalace.palaceKey}`,
        type: 'OPPOSES',
        ruleId: 'REL_XUNG_CHIEU',
        schoolId: params.schoolId,
        temporalLayer: 'natal',
        explanation: `Cung ${p.palaceName} (${p.branch}) xung chiếu trực tiếp với cung ${oppPalace.palaceName} (${oppPalace.branch}).`,
        verificationStatus: 'verified_rule',
      });

      if (p.isVoChinhDieu) {
        edges.push({
          id: `edge:borrow:${p.palaceKey}:${oppPalace.palaceKey}`,
          source: srcId,
          target: `palace:${oppPalace.palaceKey}`,
          type: 'BORROWS_FROM',
          ruleId: 'RULE_VO_CHINH_DIEU_DOI_CUNG',
          schoolId: params.schoolId,
          temporalLayer: 'natal',
          explanation: `Cung ${p.palaceName} Vô Chính Diệu, cần tham khảo chính tinh tại đối cung ${oppPalace.palaceName} theo quy ước ${params.schoolId}.`,
          verificationStatus: 'school_convention',
        });
      }
    }

    const sixPalace = palaceByBranch.get(p.sixHarmonyBranchIndex);
    if (sixPalace) {
      edges.push({
        id: `edge:six:${p.palaceKey}:${sixPalace.palaceKey}`,
        source: srcId,
        target: `palace:${sixPalace.palaceKey}`,
        type: 'SIX_HARMONY_WITH',
        ruleId: 'REL_NHI_HOP',
        schoolId: params.schoolId,
        temporalLayer: 'natal',
        explanation: `Cung ${p.palaceName} (${p.branch}) nhị hợp với cung ${sixPalace.palaceName} (${sixPalace.branch}).`,
        verificationStatus: 'verified_rule',
      });
    }

    for (const flankBranch of p.flankingBranchIndices) {
      const flankPalace = palaceByBranch.get(flankBranch);
      if (!flankPalace) continue;
      edges.push({
        id: `edge:flank:${p.palaceKey}:${flankPalace.palaceKey}`,
        source: srcId,
        target: `palace:${flankPalace.palaceKey}`,
        type: 'FLANKED_BY',
        ruleId: 'REL_GIAP_CUNG',
        schoolId: params.schoolId,
        temporalLayer: 'natal',
        explanation: `Cung ${p.palaceName} giáp với cung ${flankPalace.palaceName} (${flankPalace.branch}).`,
        verificationStatus: 'verified_rule',
      });
    }
  }

  return { nodes, edges };
}

export interface PalaceSubgraph {
  target: PalaceData;
  trines: [PalaceData, PalaceData];
  opposite: PalaceData;
  sixHarmony: PalaceData;
  flanking: [PalaceData, PalaceData];
  relevantEdges: GraphEdge[];
  claims: StructuredClaim[];
}

/**
 * Extracts the exact relationship subgraph and deterministic rule-based Claims
 * for a selected palace (used by PalaceInspector & Qwen Context Builder).
 */
export function extractPalaceSubgraph(chart: ZiWeiChart, palaceKey: PalaceKey): PalaceSubgraph {
  const byBranch = new Map(chart.palaces.map((p) => [p.branchIdx, p]));
  const target = chart.palaces.find((p) => p.palaceKey === palaceKey) ?? chart.palaces[0];

  const trineA = byBranch.get(target.trineBranchIndices[0])!;
  const trineB = byBranch.get(target.trineBranchIndices[1])!;
  const opposite = byBranch.get(target.oppositeBranchIndex)!;
  const sixHarmony = byBranch.get(target.sixHarmonyBranchIndex)!;
  const flankPrev = byBranch.get(target.flankingBranchIndices[0])!;
  const flankNext = byBranch.get(target.flankingBranchIndices[1])!;

  const palaceNodeId = `palace:${target.palaceKey}`;
  const relevantEdges = chart.graph.edges.filter(
    (e) => e.source === palaceNodeId || e.target === palaceNodeId,
  );

  const majorStars = target.stars.filter((s) => s.category === 'chinh_tinh');
  const catStars = target.stars.filter((s) => s.category === 'luc_cat' || s.category === 'loc_ma');
  const satStars = target.stars.filter((s) => s.category === 'luc_sat');
  const natalKy = target.stars.flatMap((s) =>
    s.transformations.filter((t) => t.layer === 'natal' && t.type === 'Hóa Kỵ').map(() => s.name),
  );
  const natalLocQuyenKhoa = target.stars.flatMap((s) =>
    s.transformations
      .filter((t) => t.layer === 'natal' && t.type !== 'Hóa Kỵ')
      .map((t) => `${t.type} (${s.name})`),
  );

  const supportingFacts: string[] = [];
  const qualifyingFacts: string[] = [];
  const conflictingFacts: string[] = [];

  if (majorStars.length > 0) {
    supportingFacts.push(
      `Chính tinh tọa thủ: ${majorStars.map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}`).join(', ')}.`,
    );
  } else {
    const oppMajors = opposite.stars.filter((s) => s.category === 'chinh_tinh');
    qualifyingFacts.push(
      `Cung Vô Chính Diệu; đối cung ${opposite.palaceName} có ${oppMajors.map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}`).join(', ') || 'không có chính tinh'}.`,
    );
  }

  if (catStars.length > 0) {
    supportingFacts.push(`Cát tinh / Lộc Mã tọa thủ: ${catStars.map((s) => s.name).join(', ')}.`);
  }
  if (natalLocQuyenKhoa.length > 0) {
    supportingFacts.push(`Tứ Hóa cát bản mệnh: ${natalLocQuyenKhoa.join(', ')}.`);
  }
  if (satStars.length > 0) {
    conflictingFacts.push(`Sát tinh tọa thủ tạo áp lực/biến động: ${satStars.map((s) => s.name).join(', ')}.`);
  }
  if (natalKy.length > 0) {
    conflictingFacts.push(`Hóa Kỵ bản mệnh nhập cung qua sao ${natalKy.join(', ')}.`);
  }
  if (target.hasTuan || target.hasTriet) {
    qualifyingFacts.push(
      `Có ${[target.hasTuan ? 'Tuần Trung' : '', target.hasTriet ? 'Triệt Lộ' : ''].filter(Boolean).join(' & ')} án ngữ — cần xét mức độ chiết giảm/chuyển hóa theo trạng thái sao.`,
    );
  }

  const trineMajors = [...trineA.stars, ...trineB.stars]
    .filter((s) => s.category === 'chinh_tinh')
    .map((s) => `${s.name}`);
  if (trineMajors.length > 0) {
    supportingFacts.push(
      `Tam hợp (${trineA.palaceName}, ${trineB.palaceName}) hội chiếu chính tinh: ${trineMajors.join(', ')}.`,
    );
  }

  const statusLabel: StructuredClaim['statusLabel'] =
    supportingFacts.length > 0 && conflictingFacts.length > 0
      ? 'Đan xen'
      : conflictingFacts.length > 0
        ? 'Có yếu tố giới hạn'
        : qualifyingFacts.length > 0
          ? 'Phụ thuộc điều kiện'
          : supportingFacts.length > 0
            ? 'Có căn cứ hỗ trợ'
            : 'Chưa đủ căn cứ';

  const claims: StructuredClaim[] = [
    {
      claimId: `claim:${target.palaceKey}:structure`,
      topic: target.palaceKey,
      targetPalaceKey: target.palaceKey,
      targetPalaceName: target.palaceName,
      statement:
        majorStars.length > 0
          ? `Cung ${target.palaceName} (${target.stem} ${target.branch}) có ${majorStars.map((s) => s.name).join(' – ')} tọa thủ, liên kết tam hợp với ${trineA.palaceName} – ${trineB.palaceName} và xung chiếu ${opposite.palaceName}.`
          : `Cung ${target.palaceName} (${target.stem} ${target.branch}) ở thế Vô Chính Diệu, chịu ảnh hưởng rõ từ đối cung ${opposite.palaceName} và tam hợp ${trineA.palaceName} – ${trineB.palaceName}.`,
      supportingFacts,
      qualifyingFacts,
      conflictingFacts,
      relationshipIds: relevantEdges.map((e) => e.id),
      ruleIds: ['REL_TAM_HOP', 'REL_XUNG_CHIEU', 'NAM_PHAI_PALACE_SYNTHESIS'],
      sourceIds: [],
      temporalScope: 'natal',
      statusLabel,
      limitations: [
        'Đây là cấu trúc bản mệnh tĩnh; biểu hiện thực tế còn phụ thuộc Đại Hạn, Lưu Niên và bối cảnh sống của mệnh chủ.',
      ],
    },
  ];

  return {
    target,
    trines: [trineA, trineB],
    opposite,
    sixHarmony,
    flanking: [flankPrev, flankNext],
    relevantEdges,
    claims,
  };
}

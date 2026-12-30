/**
 * Compatibility Hub Engine (Trung Tâm Tương Hợp Đa Chiều).
 *
 * Wraps the qualitative `evaluateHopBan` engine across 3 explicit modes:
 * - `HON_NHAN`: Tình duyên / Hôn nhân (Mệnh ↔ Phu Thê, Phúc Đức, Tử Tức, Phi Hóa tình cảm)
 * - `HOP_TAC`: Đối tác / Co-founder (Mệnh ↔ Nô Bộc, Tài Bạch, Quan Lộc, rủi ro Kỵ/Sát tinh)
 * - `CHA_ME_CON_CAI`: Gia đình / Cha mẹ – Con cái (Mệnh ↔ Phụ Mẫu ↔ Tử Tức ↔ Điền Trạch)
 *
 * Adds a transparent, itemized Compatibility % breakdown (4 explicit classical criteria),
 * best complementary strengths, and 3 actionable harmony tips without mutating `evaluateHopBan`.
 */

import { BRANCH_CLASH_PAIRS, BRANCH_SIX_HARMONY_PAIRS } from '../bazi/index.js';
import type { FiveElement } from '../../types/index.js';
import {
  getOppositeBranch,
  getSixHarmonyBranch,
  getTrineBranches,
  scoreAllPalaces,
  type PalaceKey,
  type ZiWeiChart,
  type ZiWeiChartInput,
} from '../ziwei/index.js';
import { evaluateHopBan, type HopBanMode, type HopBanReport } from './hopBanEngine.js';

export interface CompatibilitySubScore {
  id: string;
  label: string;
  weightPercent: number;
  score: number; // 0..100
  detail: string;
}

export interface CompatibilityHubModeConfig {
  mode: HopBanMode;
  title: string;
  subtitle: string;
  focusPalaces: PalaceKey[];
  focusPalaceNames: string;
}

export const COMPATIBILITY_HUB_MODES: readonly CompatibilityHubModeConfig[] = [
  {
    mode: 'HON_NHAN',
    title: 'Tình duyên / Hôn nhân',
    subtitle: 'Đối chiếu Mệnh ↔ Phu Thê, Phúc Đức, Tử Tức và Phi Hóa tình cảm 2 chiều',
    focusPalaces: ['phu_the', 'phuc_duc', 'tu_tuc', 'menh'],
    focusPalaceNames: 'Mệnh · Phu Thê · Phúc Đức · Tử Tức',
  },
  {
    mode: 'HOP_TAC',
    title: 'Đối tác / Co-founder',
    subtitle: 'Đối chiếu Mệnh ↔ Nô Bộc, Tài Bạch, Quan Lộc & kiểm soát rủi ro Kỵ/Sát tinh',
    focusPalaces: ['no_boc', 'tai_bach', 'quan_loc', 'menh'],
    focusPalaceNames: 'Mệnh · Nô Bộc · Tài Bạch · Quan Lộc',
  },
  {
    mode: 'CHA_ME_CON_CAI',
    title: 'Gia đình / Cha mẹ – Con cái',
    subtitle: 'Đối chiếu Mệnh ↔ Phụ Mẫu ↔ Tử Tức ↔ Điền Trạch & nhịp hòa hợp thế hệ',
    focusPalaces: ['phu_mau', 'tu_tuc', 'dien_trach', 'menh'],
    focusPalaceNames: 'Mệnh · Phụ Mẫu · Tử Tức · Điền Trạch',
  },
];

export interface CompatibilityHubReport {
  mode: HopBanMode;
  modeConfig: CompatibilityHubModeConfig;
  compatibilityPercent: number; // 0..100
  tier: 'Rất Hòa Hợp' | 'Khá Bổ Trợ' | 'Đan Xen Cân Bằng' | 'Cần Chủ Động Điều Tiết';
  subScores: CompatibilitySubScore[];
  bestComplements: string[];
  riskHighlights: string[];
  harmonyTips: [string, string, string];
  transparencyNote: string;
  hopBanReport: HopBanReport;
}

const ELEMENT_GENERATES: Record<FiveElement, FiveElement> = {
  Mộc: 'Hỏa',
  Hỏa: 'Thổ',
  Thổ: 'Kim',
  Kim: 'Thủy',
  Thủy: 'Mộc',
};

const SAT_STARS = new Set([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
  'Hóa Kỵ',
]);

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

function countSatStarsInPalaces(chart: ZiWeiChart, keys: PalaceKey[]): number {
  let count = 0;
  for (const k of keys) {
    const p = chart.palaces.find((x) => x.palaceKey === k);
    if (!p) continue;
    count += p.stars.filter((s) => SAT_STARS.has(s.name)).length;
  }
  return count;
}

export function evaluateCompatibilityHub(params: {
  personAInput: ZiWeiChartInput;
  personBInput: ZiWeiChartInput;
  mode: HopBanMode;
}): CompatibilityHubReport {
  const hopBanReport = evaluateHopBan(params);
  const modeConfig =
    COMPATIBILITY_HUB_MODES.find((m) => m.mode === params.mode) ?? COMPATIBILITY_HUB_MODES[0];

  const { personA, personB, crossPhiHoa } = hopBanReport;
  const scoresA = scoreAllPalaces(personA.ziwei);
  const scoresB = scoreAllPalaces(personB.ziwei);

  const labelA = personA.label;
  const labelB = personB.label;

  // 1. Sub-score 1 (30%): Cross Functional Palaces Strength & Sat-Star Risk
  const avgFocusA =
    modeConfig.focusPalaces.reduce((s, k) => s + (scoresA.byPalace[k]?.score ?? 60), 0) /
    modeConfig.focusPalaces.length;
  const avgFocusB =
    modeConfig.focusPalaces.reduce((s, k) => s + (scoresB.byPalace[k]?.score ?? 60), 0) /
    modeConfig.focusPalaces.length;
  let palaceAxisScore = Math.round((avgFocusA + avgFocusB) / 2);

  // Check if Mệnh of A falls harmoniously with primary mode palace of B (and vice versa)
  const primaryTargetKey = modeConfig.focusPalaces[0];
  const menhA = personA.ziwei.palaces.find((p) => p.isMenh)!;
  const menhB = personB.ziwei.palaces.find((p) => p.isMenh)!;
  const targetA = personA.ziwei.palaces.find((p) => p.palaceKey === primaryTargetKey)!;
  const targetB = personB.ziwei.palaces.find((p) => p.palaceKey === primaryTargetKey)!;

  const isHarmonicBranch = (b1: number, b2: number) =>
    b1 === b2 || getTrineBranches(b1).includes(b2) || getSixHarmonyBranch(b1) === b2;
  const isClashBranch = (b1: number, b2: number) => getOppositeBranch(b1) === b2;

  const menhAlignHits: string[] = [];
  if (isHarmonicBranch(menhA.branchIdx, targetB.branchIdx)) {
    palaceAxisScore += 7;
    menhAlignHits.push(`Mệnh ${labelA} (${menhA.branch}) đồng khí/hợp với cung ${targetB.palaceName} của ${labelB} (${targetB.branch})`);
  } else if (isClashBranch(menhA.branchIdx, targetB.branchIdx)) {
    palaceAxisScore -= 6;
  }

  if (isHarmonicBranch(menhB.branchIdx, targetA.branchIdx)) {
    palaceAxisScore += 7;
    menhAlignHits.push(`Mệnh ${labelB} (${menhB.branch}) đồng khí/hợp với cung ${targetA.palaceName} của ${labelA} (${targetA.branch})`);
  } else if (isClashBranch(menhB.branchIdx, targetA.branchIdx)) {
    palaceAxisScore -= 6;
  }

  // Co-founder / Partner extra Kỵ/Sát risk check on Nô Bộc & Tài Bạch
  const satRiskCount =
    params.mode === 'HOP_TAC'
      ? countSatStarsInPalaces(personA.ziwei, ['no_boc', 'tai_bach']) +
        countSatStarsInPalaces(personB.ziwei, ['no_boc', 'tai_bach'])
      : 0;
  if (params.mode === 'HOP_TAC' && satRiskCount >= 5) {
    palaceAxisScore -= Math.min(12, (satRiskCount - 4) * 3);
  }
  palaceAxisScore = clamp(palaceAxisScore, 28, 96);

  // 2. Sub-score 2 (30%): Bidirectional Phi Hóa Resonance
  const focusNameSet = new Set(
    modeConfig.focusPalaces.map((k) => personA.ziwei.palaces.find((p) => p.palaceKey === k)?.palaceName ?? ''),
  );
  let phiHoaScore = 64;
  const locKhoaHighlights: string[] = [];
  const kyWarnings: string[] = [];

  for (const flight of crossPhiHoa) {
    const hitsFocus = focusNameSet.has(flight.landingPalaceName);
    if (flight.transform === 'Hóa Lộc') {
      phiHoaScore += hitsFocus ? 10 : 5;
      if (hitsFocus) {
        locKhoaHighlights.push(
          `${flight.fromLabel} phi Hóa Lộc (${flight.targetStar}) nhập cung ${flight.landingPalaceName} của ${flight.toLabel}`,
        );
      }
    } else if (flight.transform === 'Hóa Khoa') {
      phiHoaScore += hitsFocus ? 8 : 4;
      if (hitsFocus) {
        locKhoaHighlights.push(
          `${flight.fromLabel} phi Hóa Khoa (${flight.targetStar}) nâng đỡ cung ${flight.landingPalaceName} của ${flight.toLabel}`,
        );
      }
    } else if (flight.transform === 'Hóa Quyền') {
      phiHoaScore += hitsFocus ? 3 : 1;
    } else if (flight.transform === 'Hóa Kỵ') {
      phiHoaScore -= hitsFocus ? 11 : 4;
      if (hitsFocus) {
        kyWarnings.push(
          `${flight.fromLabel} phi Hóa Kỵ (${flight.targetStar}) vào cung ${flight.landingPalaceName} của ${flight.toLabel}`,
        );
      }
    }
  }
  phiHoaScore = clamp(phiHoaScore, 25, 96);

  // 3. Sub-score 3 (20%): Five-Element & Bát Tự Complementary Climate
  const dmA = personA.bazi.dayMaster.element;
  const dmB = personB.bazi.dayMaster.element;
  const aHelpsB = personB.bazi.strengthAssessment.favorableElementsHint.includes(dmA);
  const bHelpsA = personA.bazi.strengthAssessment.favorableElementsHint.includes(dmB);

  const napAmA = personA.ziwei.banMenh.element;
  const napAmB = personB.ziwei.banMenh.element;
  const napAmMutualGen =
    ELEMENT_GENERATES[napAmA] === napAmB || ELEMENT_GENERATES[napAmB] === napAmA;
  const napAmSame = napAmA === napAmB;

  let elementScore = 58;
  if (aHelpsB && bHelpsA) elementScore += 28;
  else if (aHelpsB || bHelpsA) elementScore += 14;
  if (napAmMutualGen) elementScore += 10;
  else if (napAmSame) elementScore += 6;
  elementScore = clamp(elementScore, 35, 96);

  // 4. Sub-score 4 (20%): Day Branch & Mệnh Branch Rhythm Harmony
  const dayBranchA = personA.bazi.pillars.day.pillar.branch;
  const dayBranchB = personB.bazi.pillars.day.pillar.branch;
  const daySixHarmony = BRANCH_SIX_HARMONY_PAIRS.some(
    ([x, y]) => (x === dayBranchA && y === dayBranchB) || (x === dayBranchB && y === dayBranchA),
  );
  const dayClash = BRANCH_CLASH_PAIRS.some(
    ([x, y]) => (x === dayBranchA && y === dayBranchB) || (x === dayBranchB && y === dayBranchA),
  );
  const menhHarmony = isHarmonicBranch(menhA.branchIdx, menhB.branchIdx);
  const menhClash = isClashBranch(menhA.branchIdx, menhB.branchIdx);

  let rhythmScore = 64;
  if (daySixHarmony) rhythmScore += 18;
  if (dayClash) rhythmScore -= 16;
  if (menhHarmony) rhythmScore += 12;
  if (menhClash) rhythmScore -= 10;
  rhythmScore = clamp(rhythmScore, 28, 96);

  const compatibilityPercent = clamp(
    palaceAxisScore * 0.3 + phiHoaScore * 0.3 + elementScore * 0.2 + rhythmScore * 0.2,
    25,
    96,
  );

  const tier: CompatibilityHubReport['tier'] =
    compatibilityPercent >= 78
      ? 'Rất Hòa Hợp'
      : compatibilityPercent >= 65
        ? 'Khá Bổ Trợ'
        : compatibilityPercent >= 52
          ? 'Đan Xen Cân Bằng'
          : 'Cần Chủ Động Điều Tiết';

  const subScores: CompatibilitySubScore[] = [
    {
      id: 'palace_axis',
      label: `Cung chức năng (${modeConfig.focusPalaceNames})`,
      weightPercent: 30,
      score: palaceAxisScore,
      detail:
        menhAlignHits[0] ??
        `Điểm trung bình nhóm cung trọng tâm: ${labelA} ${Math.round(avgFocusA)}đ · ${labelB} ${Math.round(avgFocusB)}đ.`,
    },
    {
      id: 'phi_hoa',
      label: 'Phi Hóa hai chiều (Lộc/Khoa vs Kỵ)',
      weightPercent: 30,
      score: phiHoaScore,
      detail:
        locKhoaHighlights[0] ??
        (kyWarnings[0]
          ? `Lưu tâm: ${kyWarnings[0]}.`
          : 'Dòng Phi Hóa hai chiều phân bổ đều qua các cung ngoài trục xung đột chính.'),
    },
    {
      id: 'elements',
      label: 'Bù trừ Ngũ Hành (Bát Tự & Nạp Âm)',
      weightPercent: 20,
      score: elementScore,
      detail:
        aHelpsB && bHelpsA
          ? `Nhật Chủ ${labelA} (${dmA}) và ${labelB} (${dmB}) tương trợ Dụng Thần hai chiều rõ rệt.`
          : aHelpsB || bHelpsA
            ? `Có sự nâng đỡ Ngũ Hành một chiều giữa Nhật Chủ (${dmA} / ${dmB}) và Nạp Âm (${napAmA} / ${napAmB}).`
            : `Bản Mệnh ${napAmA} và ${napAmB} mang sắc thái độc lập, cần chủ động tạo điểm giao thoa.`,
    },
    {
      id: 'rhythm',
      label: 'Chi Ngày & Nhịp Sống Đồng Điệu',
      weightPercent: 20,
      score: rhythmScore,
      detail: daySixHarmony
        ? `Chi ngày ${dayBranchA} – ${dayBranchB} Lục Hợp, dễ đồng điệu nhịp sinh hoạt hằng ngày.`
        : dayClash
          ? `Chi ngày ${dayBranchA} – ${dayBranchB} Lục Xung, cần giữ nguyên tắc hạ nhiệt khi trái nhịp.`
          : `Chi ngày ${dayBranchA} – ${dayBranchB} trung tính; Mệnh tại ${menhA.branch} – ${menhB.branch}.`,
    },
  ];

  // Best complements
  const bestComplements: string[] = [];
  if (aHelpsB && bHelpsA) {
    bestComplements.push(
      `Bù trừ khí chất Bát Tự hai chiều: hành ${dmA} của ${labelA} và hành ${dmB} của ${labelB} đều là Dụng Thần hỗ trợ lẫn nhau.`,
    );
  } else if (napAmMutualGen) {
    bestComplements.push(
      `Nạp Âm Bản Mệnh tương sinh (${personA.ziwei.banMenh.name} ↔ ${personB.ziwei.banMenh.name}), tạo nền tảng nâng đỡ tự nhiên.`,
    );
  }
  if (locKhoaHighlights.length > 0) {
    bestComplements.push(`Tín hiệu cát hóa nổi bật: ${locKhoaHighlights[0]}.`);
  }
  if (menhAlignHits.length > 0) {
    bestComplements.push(menhAlignHits[0] + '.');
  }
  if (bestComplements.length === 0) {
    bestComplements.push(
      `Hai lá số tạo góc nhìn bổ sung đa chiều giữa trục ${modeConfig.focusPalaceNames}, giúp bù khuyết điểm mù khi cùng thảo luận.`,
    );
  }

  const riskHighlights: string[] = [...kyWarnings];
  if (dayClash) {
    riskHighlights.push(`Chi ngày ${dayBranchA} xung ${dayBranchB}: dễ bất đồng phản xạ tức thời khi mệt mỏi hoặc chịu áp lực.`);
  }
  if (params.mode === 'HOP_TAC' && satRiskCount >= 4) {
    riskHighlights.push(
      `Trục Nô Bộc – Tài Bạch hai bên có ${satRiskCount} lượt sát/Kỵ tinh: cần điều khoản phân chia quyền hạn & tài chính thật minh bạch.`,
    );
  }

  // Strictly 3 tailored practical harmony tips
  const harmonyTips: [string, string, string] =
    params.mode === 'HON_NHAN'
      ? [
          kyWarnings[0]
            ? `Hóa giải điểm nhạy cảm Phi Hóa (${kyWarnings[0]}): trao đổi thẳng thắn mong muốn thay vì suy đoán ý nhau.`
            : 'Duy trì thói quen trò chuyện sâu hằng tuần để nuôi dưỡng trục Phúc Đức – Phu Thê luôn thông thoáng.',
          dayClash
            ? `Vì Chi ngày ${dayBranchA} – ${dayBranchB} xung nhau, hãy thống nhất quy tắc "tạm dừng 20 phút" trước khi tranh luận lớn.`
            : 'Tôn trọng không gian riêng của mỗi người song song với các nghi thức gắn kết chung trong gia đình.',
          'Phân công rõ tài chính chung – riêng và thống nhất định hướng nuôi dạy con cái (trục Tử Tức) ngay từ sớm.',
        ]
      : params.mode === 'HOP_TAC'
        ? [
            'Lập thỏa thuận cổ đông / phạm vi trách nhiệm rõ bằng văn bản ngay từ đầu, đặc biệt ở khâu duyệt chi và quyền phủ quyết.',
            kyWarnings[0]
              ? `Thiết lập cơ chế kiểm soát chéo cho điểm Phi Hóa Kỵ (${kyWarnings[0]}) để tránh kỳ vọng lệch pha giữa hai bên.`
              : 'Phân tách vai trò theo sở trường Mệnh – Quan Lộc (một bên thiên chiến lược/đối ngoại, một bên thiên vận hành/kiểm soát dòng tiền).',
            'Tổ chức rà soát KPI & dòng tiền định kỳ theo quý để giữ minh bạch trục Tài Bạch – Nô Bộc.',
          ]
        : [
            'Tôn trọng nhịp phát triển và cá tính riêng ở cung Mệnh của mỗi thế hệ, tránh áp đặt khuôn mẫu cứng nhắc.',
            kyWarnings[0]
              ? `Chú ý cách góp ý ở điểm nhạy cảm (${kyWarnings[0]}): ưu tiên lắng nghe trước khi đưa ra lời khuyên.`
              : 'Xây dựng những hoạt động gia đình định kỳ giúp trục Điền Trạch – Phụ Mẫu – Tử Tức thêm ấm áp.',
            'Minh bạch hóa kỳ vọng về trách nhiệm gia đình và hỗ trợ tài chính để hai thế hệ đều cảm thấy được tôn trọng.',
          ];

  return {
    mode: params.mode,
    modeConfig,
    compatibilityPercent,
    tier,
    subScores,
    bestComplements,
    riskHighlights,
    harmonyTips,
    transparencyNote:
      'Chỉ số % tương hợp được tổng hợp minh bạch từ 4 nhóm tiêu chí cổ học (Cung chức năng 30% + Phi Hóa 2 chiều 30% + Ngũ Hành Bát Tự/Nạp Âm 20% + Chi Ngày/Mệnh 20%), nhằm định hướng cách phối hợp hài hòa chứ không mang tính định mệnh.',
    hopBanReport,
  };
}

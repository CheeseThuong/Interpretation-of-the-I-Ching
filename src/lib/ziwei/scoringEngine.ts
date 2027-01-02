/**
 * Deterministic ZiWei Palace & Overall Chart Scoring Engine (Phase 2).
 *
 * 100% pure, explainable, auditable — ZERO randomness:
 * - `scoreAllPalaces(chart)`: Scores every palace 0–100 across 5 transparent weighted layers:
 *   1. Chính tinh & Độ sáng (35%)
 *   2. Phụ tinh Bản cung & Tứ Hóa (25%)
 *   3. Tam Phương Tứ Chính, Giáp cung & Cách Cục (20%)
 *   4. Tuần – Triệt đúng bản chất (10%)
 *   5. Ngũ Hành Địa Chi & Đất Vòng Trường Sinh (10%)
 * - `scoreOverallChart(chart)`: Aggregates 5 life pillars (25/20/20/20/15%) + Global Pattern modifier
 *   + Mệnh–Thân balance trajectory + Top 3 strengths & Top 3 watchouts.
 */

import { computeZiWeiDeepAnalytics } from './deepAnalytics.js';
import { detectPalaceFormations } from './kb/index.js';
import { extractPalaceSubgraph } from './relationships.js';
import {
  evaluatePalaceSevereRisk,
  type SevereRiskCategory,
  type SevereRiskLevel,
} from './riskEngine.js';
import type { PalaceData, PalaceKey, ZiWeiChart } from './types.js';

export type PalaceScoreTier =
  | 'Đại Cát'
  | 'Khá Vững'
  | 'Trung Bình'
  | 'Áp Lực / Hung Tượng'
  | 'Đại Hung / Rủi Ro Cao';

export interface PalaceScoreLayerBreakdown {
  id: 'major_brightness' | 'aux_tu_hoa' | 'tam_phuong_giap' | 'tuan_triet' | 'element_changsheng';
  label: string;
  weightPercent: number;
  rawScore: number; // 0..100
  weightedContribution: number;
  detail: string;
}

export interface PalaceScoreResult {
  palaceKey: PalaceKey;
  palaceName: string;
  stemBranch: string;
  score: number; // 0..100
  tier: PalaceScoreTier;
  rank: number; // 1 = best .. 12 = worst
  isTopBest: boolean; // Top 1–2
  isBottomCaution: boolean; // Bottom 1–2
  riskLevel: SevereRiskLevel;
  unmitigatedDanger: boolean;
  riskCategories: SevereRiskCategory[];
  riskHeadlineVi: string;
  layers: PalaceScoreLayerBreakdown[];
  positiveFactors: string[];
  negativeFactors: string[];
  shortAdvice: string;
}

export interface AllPalacesScoreReport {
  byPalace: Record<PalaceKey, PalaceScoreResult>;
  ranked: PalaceScoreResult[];
  bestPalaces: PalaceScoreResult[]; // Top 2
  worstPalaces: PalaceScoreResult[]; // Bottom 2 (ordered worst-first)
}

export type OverallChartTier =
  | 'Thượng Cách'
  | 'Trung Thượng'
  | 'Khá Vững'
  | 'Tiền Khổ Hậu Cam'
  | 'Cần Nỗ Lực Tôi Luyện';

export interface OverallPillarScore {
  id: 'identity' | 'career_social' | 'wealth_assets' | 'family_blessings' | 'health_network';
  label: string;
  shortLabel: string;
  weightPercent: number;
  score: number; // 0..100
  weightedContribution: number;
  palaceKeys: PalaceKey[];
  summary: string;
}

export interface OverallChartScoreReport {
  overallScore: number; // 0..100
  basePillarScore: number;
  patternAdjustment: number;
  tier: OverallChartTier;
  pillars: OverallPillarScore[];
  menhThanBalance: {
    menhScore: number;
    thanScore: number;
    thanPalaceName: string;
    delta: number;
    trajectoryLabel: 'Tiền vận vượng' | 'Hậu vận phát mạnh' | 'Cân bằng bền vững';
    explanationVi: string;
  };
  top3Strengths: string[];
  top3Watchouts: string[];
  palaces: AllPalacesScoreReport;
}

function clamp0_100(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v)));
}

const LUC_CAT_NAMES = new Set([
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
  'Thiên Khôi',
  'Thiên Việt',
]);

const PHUC_THIEN_NAMES = new Set([
  'Thiên Giải',
  'Địa Giải',
  'Giải Thần',
  'Ân Quang',
  'Thiên Quý',
  'Thiên Quan',
  'Thiên Phúc',
  'Long Đức',
  'Thiên Đức',
  'Nguyệt Đức',
  'Thiên Hỷ',
  'Hồng Loan',
  'Hỷ Thần',
  'Thiên Y',
  'Quốc Ấn',
  'Long Trì',
  'Phượng Các',
  'Tam Thai',
  'Bát Tọa',
]);

const LUC_SAT_NAMES = new Set([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
]);

const BAI_TINH_NAMES = new Set([
  'Thiên Hình',
  'Thiên Riêu',
  'Đại Hao',
  'Tiểu Hao',
  'Thiên Khốc',
  'Thiên Hư',
  'Cô Thần',
  'Quả Tú',
  'Bạch Hổ',
  'Tang Môn',
  'Kiếp Sát',
  'Tuế Phá',
  'Phá Toái',
  'Lưu Hà',
  'Quan Phù',
  'Phục Binh',
]);

const CHANG_SHENG_DELTAS: Record<string, number> = {
  'Đế Vượng': 24,
  'Lâm Quan': 22,
  'Tràng Sinh': 20,
  'Quan Đới': 14,
  'Dưỡng': 10,
  'Thai': 6,
  'Mộc Dục': -2,
  'Mộ': -4,
  'Suy': -7,
  'Bệnh': -10,
  'Tử': -12,
  'Tuyệt': -14,
};

const PALACE_SHORT_ADVICE: Record<PalaceKey, { good: string; caution: string }> = {
  menh: {
    good: 'Phát huy bản lĩnh cốt lõi, chọn mục tiêu dài hạn tương xứng năng lực tự nhiên.',
    caution: 'Giữ kỷ luật nhịp sinh hoạt và đối chiếu góc nhìn đa chiều trước quyết định bước ngoặt.',
  },
  phu_mau: {
    good: 'Tận dụng sự nâng đỡ từ bậc tiền bối, cấp trên và giữ chuẩn mực giấy tờ pháp lý.',
    caution: 'Lắng nghe mềm mỏng khi khác biệt thế hệ và rà soát kỹ văn thư, hợp đồng quan trọng.',
  },
  phuc_duc: {
    good: 'Nuôi dưỡng điểm tựa tinh thần vững vàng để hậu thuẫn tốt cho Tài Bạch và Phu Thê.',
    caution: 'Chủ động tạo khoảng nghỉ dưỡng tâm định kỳ, tránh ôm suy tư kéo dài gây hao lực.',
  },
  dien_trach: {
    good: 'Thuận lợi củng cố không gian sống và theo đuổi kế hoạch tích sản bất động sản bền vững.',
    caution: 'Ưu tiên minh bạch pháp lý, lập quỹ bảo trì nhà cửa và tránh vay đòn bẩy quá sức.',
  },
  quan_loc: {
    good: 'Đẩy mạnh mũi nhọn chuyên môn và mở rộng vị thế lãnh đạo trong môi trường minh bạch.',
    caution: 'Phân chia mục tiêu theo từng chặng chắc chắn, tránh thay đổi công việc nóng vội.',
  },
  no_boc: {
    good: 'Khai thác mạng lưới cộng sự uy tín và phát triển tệp khách hàng chất lượng lâu dài.',
    caution: 'Chọn lọc bạn đồng hành, tách bạch tình cảm với cam kết tài chính bằng văn bản rõ ràng.',
  },
  thien_di: {
    good: 'Chủ động mở rộng giao thương, công tác xa hoặc lập nghiệp tại môi trường năng động.',
    caution: 'Chuẩn bị kỹ hậu cần và giữ sự điềm đạm khi tiếp xúc môi trường mới nhiều cạnh tranh.',
  },
  tat_ach: {
    good: 'Duy trì nền thể trạng tốt bằng thói quen vận động, ăn ngủ điều độ và tầm soát định kỳ.',
    caution: 'Không chủ quan khi căng thẳng kéo dài; giữ kỷ luật nghỉ ngơi và khám sức khỏe định kỳ.',
  },
  tai_bach: {
    good: 'Tối ưu dòng thu chính và trích lập tự động quỹ tích lũy để nhân giá trị bền vững.',
    caution: 'Khóa chặt ngân sách chi tiêu, tránh đầu tư mạo hiểm thiếu kiểm chứng hoặc cho vay cảm tính.',
  },
  tu_tuc: {
    good: 'Vun đắp sự gắn kết ấm áp với thế hệ trẻ và chọn đối tác góp vốn đồng điệu giá trị.',
    caution: 'Giữ sự kiên nhẫn lắng nghe trong gia đình và kiểm tra kỹ ràng buộc khi hợp tác vốn.',
  },
  phu_the: {
    good: 'Duy trì đối thoại chân thành và cùng người đồng hành xây dựng mục tiêu dài hạn chung.',
    caution: 'Tiết chế cái tôi lúc áp lực công việc, tôn trọng không gian riêng và minh bạch kỳ vọng.',
  },
  huynh_de: {
    good: 'Củng cố tình thân anh em – đồng đội và duy trì kho tiền mặt dự phòng dày dặn.',
    caution: 'Tách riêng quỹ dự phòng tiền mặt, hạn chế bảo lãnh tài chính hay thỏa thuận miệng.',
  },
};

export function resolvePalaceScoreTier(score: number): PalaceScoreTier {
  if (score >= 82) return 'Đại Cát';
  if (score >= 68) return 'Khá Vững';
  if (score >= 52) return 'Trung Bình';
  if (score >= 36) return 'Áp Lực / Hung Tượng';
  return 'Đại Hung / Rủi Ro Cao';
}

function brightnessDelta(b: PalaceData['stars'][number]['brightness']): number {
  if (b === 'M') return 28;
  if (b === 'V') return 22;
  if (b === 'Đ') return 14;
  if (b === 'B') return 4;
  if (b === 'H') return -16;
  return 0;
}

function evaluateSinglePalaceScore(chart: ZiWeiChart, palace: PalaceData): PalaceScoreResult {
  const analytics = chart.deepAnalytics ?? computeZiWeiDeepAnalytics(chart);
  const sub = extractPalaceSubgraph(chart, palace.palaceKey);
  const elemDyn = analytics.palaceElementDynamics[palace.palaceKey];
  const formations = detectPalaceFormations(chart, palace.palaceKey);

  const positiveFactors: string[] = [];
  const negativeFactors: string[] = [];

  const natalStars = palace.stars.filter((s) => s.temporalLayer === 'natal');
  const majors = natalStars.filter((s) => s.category === 'chinh_tinh');
  const lucCat = natalStars.filter((s) => LUC_CAT_NAMES.has(s.name));
  const locTon = natalStars.find((s) => s.name === 'Lộc Tồn');
  const phucThien = natalStars.filter((s) => PHUC_THIEN_NAMES.has(s.name));
  const lucSat = natalStars.filter((s) => LUC_SAT_NAMES.has(s.name));
  const baiTinh = natalStars.filter((s) => BAI_TINH_NAMES.has(s.name));

  // Pre-collect Natal Tứ Hóa residing in this palace (used by both Layer 1 Phản Vi Kỳ/Phá Cách & Layer 2)
  const natalTuHoa = new Set<string>();
  for (const s of natalStars) {
    if (s.category === 'tu_hoa') {
      natalTuHoa.add(s.name);
    }
    for (const tr of s.transformations) {
      if (tr.layer === 'natal') natalTuHoa.add(tr.type);
    }
  }

  // =========================================================================
  // LAYER 1 (35%): Chính tinh & Độ sáng (xử lý Phản Vi Kỳ, Phá Cách & Vô Chính Diệu)
  // =========================================================================
  let layer1Raw = 56;
  let layer1Detail = '';

  if (majors.length > 0) {
    const avgDelta =
      majors.reduce((acc, m) => acc + brightnessDelta(m.brightness), 0) / majors.length;
    const pairBonus =
      majors.length >= 2 && majors.every((m) => m.brightness === 'M' || m.brightness === 'V')
        ? 6
        : 0;
    let rawL1 = 56 + avgDelta + pairBonus;
    const desc = majors.map((m) => `${m.name} (${m.brightness ?? 'B'})`).join(' – ');
    const l1Notes: string[] = [`Chính tinh tọa thủ: ${desc}`];

    const hasHamMajor = majors.some((m) => m.brightness === 'H');
    const hasBrightMajor = majors.some((m) => m.brightness === 'M' || m.brightness === 'V');

    // Phản Vi Kỳ — Hãm địa đắc cứu giải (Tuần/Triệt trấn hoặc Hóa Khoa / Thiên Giải / Địa Giải / Nguyệt Đức)
    if (hasHamMajor) {
      const rescueSignals: string[] = [];
      let rescueRecovery = 0;
      if (palace.hasTuan || palace.hasTriet) {
        rescueRecovery += 10;
        rescueSignals.push(palace.hasTuan && palace.hasTriet ? 'Tuần–Triệt' : palace.hasTuan ? 'Tuần' : 'Triệt');
      }
      if (natalTuHoa.has('Hóa Khoa')) {
        rescueRecovery += 8;
        rescueSignals.push('Hóa Khoa');
      }
      for (const rescueStarName of ['Thiên Giải', 'Địa Giải', 'Nguyệt Đức'] as const) {
        if (natalStars.some((s) => s.name === rescueStarName)) {
          rescueRecovery += 6;
          rescueSignals.push(rescueStarName);
        }
      }
      if (rescueRecovery > 0) {
        const appliedRecovery = Math.min(16, rescueRecovery);
        rawL1 += appliedRecovery;
        const reason = `Hãm địa đắc cứu giải (${rescueSignals.join(', ')}) — thế Phản Vi Kỳ giảm trừ điểm (+${appliedRecovery})`;
        l1Notes.push(reason);
        positiveFactors.push(reason);
      }
    }

    // Phá Cách — Miếu/Vượng bị Không Kiếp + Hóa Kỵ vây phá (bản cung hoặc hội tụ Tam Phương Tứ Chính)
    if (hasBrightMajor) {
      const hasDiaKhongHere = natalStars.some((s) => s.name === 'Địa Không');
      const hasDiaKiepHere = natalStars.some((s) => s.name === 'Địa Kiếp');
      const hasHoaKyHere = natalTuHoa.has('Hóa Kỵ');

      const tamPhuongAllStars = [
        ...natalStars,
        ...sub.trines[0].stars.filter((s) => s.temporalLayer === 'natal'),
        ...sub.trines[1].stars.filter((s) => s.temporalLayer === 'natal'),
        ...sub.opposite.stars.filter((s) => s.temporalLayer === 'natal'),
      ];
      const tpHasKhong = tamPhuongAllStars.some((s) => s.name === 'Địa Không');
      const tpHasKiep = tamPhuongAllStars.some((s) => s.name === 'Địa Kiếp');
      const tpHasKy = tamPhuongAllStars.some(
        (s) =>
          s.name === 'Hóa Kỵ' ||
          s.transformations.some((t) => t.layer === 'natal' && t.type === 'Hóa Kỵ'),
      );

      if ((hasDiaKhongHere || hasDiaKiepHere) && hasHoaKyHere) {
        const phaPenalty = hasDiaKhongHere && hasDiaKiepHere ? 22 : 14;
        rawL1 -= phaPenalty;
        const kkLabel =
          hasDiaKhongHere && hasDiaKiepHere
            ? 'Không Kiếp'
            : hasDiaKhongHere
              ? 'Địa Không'
              : 'Địa Kiếp';
        const reason = `Phá cách: Miếu/Vượng bị ${kkLabel} + Hóa Kỵ vây phá trực diện (-${phaPenalty})`;
        l1Notes.push(reason);
        negativeFactors.push(reason);
      } else if (tpHasKhong && tpHasKiep && tpHasKy) {
        const phaPenalty = 9;
        rawL1 -= phaPenalty;
        const reason = `Phá cách Tam Phương: Miếu/Vượng bị Không Kiếp + Hóa Kỵ vây chiếu (-${phaPenalty})`;
        l1Notes.push(reason);
        negativeFactors.push(reason);
      }
    }

    layer1Raw = clamp0_100(rawL1);
    layer1Detail = `${l1Notes.join(' · ')}.`;

    for (const m of majors) {
      if (m.brightness === 'M' || m.brightness === 'V') {
        positiveFactors.push(`${m.name} ở thế ${m.brightness === 'M' ? 'Miếu địa' : 'Vượng địa'}`);
      } else if (m.brightness === 'Đ') {
        positiveFactors.push(`${m.name} ở thế Đắc địa`);
      } else if (m.brightness === 'H') {
        negativeFactors.push(`${m.name} rơi thế Hãm địa`);
      }
    }
  } else {
    // Vô Chính Diệu dedicated calculation
    const oppMajors = sub.opposite.stars.filter(
      (s) => s.temporalLayer === 'natal' && s.category === 'chinh_tinh',
    );
    const borrowedAvg =
      oppMajors.length > 0
        ? (oppMajors.reduce((acc, m) => acc + brightnessDelta(m.brightness), 0) / oppMajors.length) *
          0.65
        : -6;
    let vcdScore = 50 + borrowedAvg;
    const notes: string[] = ['Vô Chính Diệu'];

    if (palace.hasTuan || palace.hasTriet) {
      vcdScore += 18;
      notes.push('đắc Tuần/Triệt trấn giữ vững');
      positiveFactors.push('Vô Chính Diệu đắc Tuần/Triệt án ngữ ổn định');
    }

    const projectedMajors = [
      ...sub.trines[0].stars,
      ...sub.trines[1].stars,
      ...sub.opposite.stars,
    ].filter((s) => s.category === 'chinh_tinh');
    const hasBrightSun = projectedMajors.some(
      (s) => s.name === 'Thái Dương' && (s.brightness === 'M' || s.brightness === 'V' || s.brightness === 'Đ'),
    );
    const hasBrightMoon = projectedMajors.some(
      (s) => s.name === 'Thái Âm' && (s.brightness === 'M' || s.brightness === 'V' || s.brightness === 'Đ'),
    );
    if (hasBrightSun && hasBrightMoon) {
      vcdScore += 14;
      notes.push('Nhật Nguyệt sáng chiếu Tam Phương');
      positiveFactors.push('Nhật Nguyệt Tịnh Minh chiếu rọi cung Vô Chính Diệu');
    }
    if (lucSat.length >= 2) {
      vcdScore -= 14;
      notes.push('bị sát tinh độc thủ gây bất ổn');
      negativeFactors.push(`Vô Chính Diệu gặp sát tinh tọa thủ (${lucSat.map((s) => s.name).join(', ')})`);
    }
    layer1Raw = clamp0_100(vcdScore);
    layer1Detail = `${notes.join(', ')} (mượn đối cung ${sub.opposite.palaceName}: ${oppMajors.map((m) => `${m.name}(${m.brightness ?? 'B'})`).join(', ') || 'trống'}).`;
  }

  // =========================================================================
  // LAYER 2 (25%): Phụ tinh Bản cung & Tứ Hóa
  // =========================================================================
  let layer2Raw = 56;
  layer2Raw += lucCat.length * 9;
  if (locTon) layer2Raw += 11;
  layer2Raw += Math.min(4, phucThien.length) * 4.5;
  layer2Raw -= lucSat.length * 10;
  layer2Raw -= Math.min(4, baiTinh.length) * 3.5;

  if (natalTuHoa.has('Hóa Lộc')) {
    layer2Raw += 13;
    positiveFactors.push('Có Hóa Lộc bản mệnh tọa thủ');
  }
  if (natalTuHoa.has('Hóa Quyền')) {
    layer2Raw += 9;
    positiveFactors.push('Có Hóa Quyền bản mệnh tọa thủ');
  }
  if (natalTuHoa.has('Hóa Khoa')) {
    layer2Raw += 10;
    positiveFactors.push('Có Hóa Khoa bản mệnh tọa thủ');
  }
  if (natalTuHoa.has('Hóa Kỵ')) {
    layer2Raw -= 15;
    negativeFactors.push('Có Hóa Kỵ bản mệnh gây bận tâm/nút thắt');
  }

  if (lucCat.length > 0 || locTon) {
    const names = [...lucCat.map((s) => s.name), ...(locTon ? ['Lộc Tồn'] : [])];
    positiveFactors.push(`Cát tinh đắc lực: ${names.slice(0, 4).join(', ')}`);
  }
  if (lucSat.length > 0) {
    negativeFactors.push(`Lục Sát bản cung: ${lucSat.map((s) => s.name).join(', ')}`);
  }

  layer2Raw = clamp0_100(layer2Raw);
  const layer2Detail = `Lục Cát/Lộc Tồn: ${lucCat.length + (locTon ? 1 : 0)} · Phúc thiện: ${phucThien.length} · Lục Sát: ${lucSat.length} · Tứ Hóa: ${natalTuHoa.size > 0 ? [...natalTuHoa].join(', ') : 'không'}.`;

  // =========================================================================
  // LAYER 3 (20%): Tam Phương Tứ Chính, Giáp cung & Cách Cục
  // =========================================================================
  let layer3Raw = 56;
  const projectPalaceDelta = (target: PalaceData, mult: number) => {
    const pNatal = target.stars.filter((s) => s.temporalLayer === 'natal');
    const cCount = pNatal.filter((s) => LUC_CAT_NAMES.has(s.name) || s.name === 'Lộc Tồn').length;
    const sCount = pNatal.filter((s) => LUC_SAT_NAMES.has(s.name)).length;
    const hasLocKhoa = pNatal.some((s) => s.name === 'Hóa Lộc' || s.name === 'Hóa Khoa');
    const hasKy = pNatal.some((s) => s.name === 'Hóa Kỵ');
    return (cCount * 4.5 + (hasLocKhoa ? 6 : 0) - sCount * 4.5 - (hasKy ? 6 : 0)) * mult;
  };
  layer3Raw += projectPalaceDelta(sub.trines[0], 0.45);
  layer3Raw += projectPalaceDelta(sub.trines[1], 0.45);
  layer3Raw += projectPalaceDelta(sub.opposite, 0.55);

  // Giáp cung (Flanking pairs)
  const flankA = new Set(sub.flanking[0].stars.map((s) => s.name));
  const flankB = new Set(sub.flanking[1].stars.map((s) => s.name));
  const hasFlankPair = (x: string, y: string) =>
    (flankA.has(x) && flankB.has(y)) || (flankA.has(y) && flankB.has(x));

  const giapGoodNotes: string[] = [];
  const giapBadNotes: string[] = [];
  if (hasFlankPair('Tả Phụ', 'Hữu Bật')) {
    layer3Raw += 11;
    giapGoodNotes.push('Giáp Tả Hữu');
  }
  if (hasFlankPair('Văn Xương', 'Văn Khúc')) {
    layer3Raw += 10;
    giapGoodNotes.push('Giáp Xương Khúc');
  }
  if (hasFlankPair('Thiên Khôi', 'Thiên Việt')) {
    layer3Raw += 10;
    giapGoodNotes.push('Giáp Khôi Việt');
  }
  if (hasFlankPair('Thái Dương', 'Thái Âm')) {
    layer3Raw += 12;
    giapGoodNotes.push('Giáp Nhật Nguyệt');
  }
  if (hasFlankPair('Địa Không', 'Địa Kiếp')) {
    layer3Raw -= 12;
    giapBadNotes.push('Giáp Không Kiếp');
  }
  if (hasFlankPair('Kình Dương', 'Đà La')) {
    layer3Raw -= 10;
    giapBadNotes.push('Giáp Kình Đà');
  }
  if (hasFlankPair('Hỏa Tinh', 'Linh Tinh')) {
    layer3Raw -= 9;
    giapBadNotes.push('Giáp Hỏa Linh');
  }

  if (giapGoodNotes.length > 0) positiveFactors.push(`Cách Giáp đẹp: ${giapGoodNotes.join(', ')}`);
  if (giapBadNotes.length > 0) negativeFactors.push(`Áp lực Giáp cung: ${giapBadNotes.join(', ')}`);

  // Classical Formations bonus
  const goodFormations = formations.filter((f) => f.polarity === 'cat' && !f.isBroken);
  const brokenOrHungFormations = formations.filter((f) => f.polarity === 'hung' || f.isBroken);
  if (goodFormations.length > 0) {
    layer3Raw += Math.min(18, goodFormations.length * 8);
    positiveFactors.push(`Hội cách cục: ${goodFormations.slice(0, 2).map((f) => f.name).join(', ')}`);
  }
  if (brokenOrHungFormations.length > 0) {
    layer3Raw -= Math.min(14, brokenOrHungFormations.length * 6);
    negativeFactors.push(`Cách cục giảm lực/thử thách: ${brokenOrHungFormations[0].name}`);
  }

  layer3Raw = clamp0_100(layer3Raw);
  const layer3Detail = `Tam hợp ${sub.trines[0].palaceName}–${sub.trines[1].palaceName}, đối cung ${sub.opposite.palaceName}${goodFormations.length ? ` · ${goodFormations.length} cách cục cát` : ''}${giapGoodNotes.length ? ` · ${giapGoodNotes.join(', ')}` : ''}${giapBadNotes.length ? ` · ${giapBadNotes.join(', ')}` : ''}.`;

  // =========================================================================
  // LAYER 4 (10%): Tuần – Triệt đúng bản chất
  // =========================================================================
  let layer4Raw = 58;
  let layer4Detail = 'Không có Tuần/Triệt án ngữ trực tiếp — sao vận hành nguyên bản.';

  if (palace.hasTuan || palace.hasTriet) {
    const ttLabel = palace.hasTuan && palace.hasTriet ? 'Tuần & Triệt' : palace.hasTuan ? 'Tuần' : 'Triệt';
    const hasBrightMajor = majors.some((m) => m.brightness === 'M' || m.brightness === 'V');
    const hasHamMajor = majors.some((m) => m.brightness === 'H');

    if (palace.isVoChinhDieu) {
      layer4Raw = 86;
      layer4Detail = `${ttLabel} trấn giữ cung Vô Chính Diệu giúp tụ khí, giảm biến động bất ngờ.`;
    } else if (lucSat.length >= 1 || hasHamMajor) {
      layer4Raw = 74;
      layer4Detail = `${ttLabel} chế ngự bớt cạnh sắc của sát tinh / chính tinh hãm địa.`;
      positiveFactors.push(`${ttLabel} giúp chế hóa sát khí / sao hãm`);
    } else if (hasBrightMajor) {
      layer4Raw = 40;
      layer4Detail = `${ttLabel} cản nhẹ bước khởi phát của chính tinh Miếu/Vượng ở tiền vận.`;
      negativeFactors.push(`${ttLabel} làm chậm đà phát huy của chính tinh sáng`);
    } else {
      layer4Raw = 60;
      layer4Detail = `${ttLabel} điều tiết cân bằng nhịp vận hành của bản cung.`;
    }
  }

  // =========================================================================
  // LAYER 5 (10%): Ngũ Hành Địa Chi & Đất Vòng Trường Sinh
  // =========================================================================
  let layer5Raw = 56;
  const csName = palace.layeredMeta.changShengStage.name;
  const csDelta = CHANG_SHENG_DELTAS[csName] ?? 0;
  layer5Raw += csDelta;

  if (elemDyn.hasConflictMediation) {
    layer5Raw += 16;
    positiveFactors.push(`Ngũ hành cung (${palace.element}) thông quan điều hòa sao tương khắc`);
  } else if (elemDyn.maleficSupportFlags.length > 0 && lucSat.length >= 2) {
    layer5Raw -= 8;
  }

  if (csDelta >= 14) {
    positiveFactors.push(`Đất ${csName} (${palace.layeredMeta.changShengStage.energyGroup}) tiếp sức bền nội lực`);
  } else if (csDelta <= -10) {
    negativeFactors.push(`Đất ${csName} (${palace.layeredMeta.changShengStage.energyGroup}) dễ hụt hơi nếu chạy quá sức`);
  }

  layer5Raw = clamp0_100(layer5Raw);
  const layer5Detail = `Đất ${palace.branch} (${palace.element} · ${palace.layeredMeta.branchGroup}) trên đất ${csName} (${palace.layeredMeta.changShengStage.energyGroup}).`;

  // Final weighted sum (35% + 25% + 20% + 10% + 10% = 100%)
  const layers: PalaceScoreLayerBreakdown[] = [
    {
      id: 'major_brightness',
      label: 'Chính tinh & Độ sáng',
      weightPercent: 35,
      rawScore: layer1Raw,
      weightedContribution: Number((layer1Raw * 0.35).toFixed(2)),
      detail: layer1Detail,
    },
    {
      id: 'aux_tu_hoa',
      label: 'Phụ tinh Bản cung & Tứ Hóa',
      weightPercent: 25,
      rawScore: layer2Raw,
      weightedContribution: Number((layer2Raw * 0.25).toFixed(2)),
      detail: layer2Detail,
    },
    {
      id: 'tam_phuong_giap',
      label: 'Tam Phương, Giáp cung & Cách Cục',
      weightPercent: 20,
      rawScore: layer3Raw,
      weightedContribution: Number((layer3Raw * 0.2).toFixed(2)),
      detail: layer3Detail,
    },
    {
      id: 'tuan_triet',
      label: 'Tuần – Triệt đúng bản chất',
      weightPercent: 10,
      rawScore: layer4Raw,
      weightedContribution: Number((layer4Raw * 0.1).toFixed(2)),
      detail: layer4Detail,
    },
    {
      id: 'element_changsheng',
      label: 'Ngũ Hành Địa Chi & Vòng Trường Sinh',
      weightPercent: 10,
      rawScore: layer5Raw,
      weightedContribution: Number((layer5Raw * 0.1).toFixed(2)),
      detail: layer5Detail,
    },
  ];

  const rawTotalScore = clamp0_100(
    layers.reduce((sum, l) => sum + l.weightedContribution, 0),
  );
  const palaceRisk = evaluatePalaceSevereRisk(chart, palace.palaceKey);
  let totalScore = rawTotalScore;

  // Enforce strict anti-inflation score caps for severe malefic / hung cách palaces
  if (palaceRisk.scoreCap !== null && totalScore > palaceRisk.scoreCap) {
    totalScore = palaceRisk.scoreCap;
    negativeFactors.unshift(
      `[Giới hạn điểm rủi ro ≤ ${palaceRisk.scoreCap}/100] ${palaceRisk.candidHeadlineVi}`,
    );
  } else if (palaceRisk.riskLevel === 'critical' || palaceRisk.riskLevel === 'high') {
    negativeFactors.unshift(palaceRisk.candidHeadlineVi);
  }

  const tier = resolvePalaceScoreTier(totalScore);
  const adviceBank = PALACE_SHORT_ADVICE[palace.palaceKey];
  const shortAdvice =
    palaceRisk.findings[0]?.defensiveProtocolVi ??
    (totalScore >= 65 ? adviceBank.good : adviceBank.caution);

  return {
    palaceKey: palace.palaceKey,
    palaceName: palace.palaceName,
    stemBranch: `${palace.stem} ${palace.branch}`,
    score: totalScore,
    tier,
    rank: 1,
    isTopBest: false,
    isBottomCaution: false,
    riskLevel: palaceRisk.riskLevel,
    unmitigatedDanger: palaceRisk.unmitigatedDanger,
    riskCategories: palaceRisk.categories,
    riskHeadlineVi: palaceRisk.candidHeadlineVi,
    layers,
    positiveFactors:
      positiveFactors.length > 0
        ? positiveFactors
        : palaceRisk.riskLevel === 'critical' || palaceRisk.riskLevel === 'high'
          ? ['Không có điểm tựa cát tinh đủ mạnh để tự triệt tiêu hung cách; bắt buộc phòng thủ chủ động']
          : ['Cấu trúc tương đối ổn định, ít xung đột cực đoan'],
    negativeFactors:
      negativeFactors.length > 0
        ? negativeFactors
        : ['Không có sát phá trực diện nổi bật; cần theo dõi nhịp vận hạn'],
    shortAdvice,
  };
}

/**
 * Scores and ranks all 12 palaces deterministically (`0–100`), flagging Top 1–2 Best
 * and Bottom 1–2 Caution palaces.
 */
export function scoreAllPalaces(chart: ZiWeiChart): AllPalacesScoreReport {
  const results = chart.palaces.map((p) => evaluateSinglePalaceScore(chart, p));
  const ranked = [...results].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.palaceName.localeCompare(b.palaceName, 'vi');
  });

  ranked.forEach((item, idx) => {
    item.rank = idx + 1;
    item.isTopBest = idx < 2;
    item.isBottomCaution = idx >= ranked.length - 2;
  });

  const byPalace = {} as Record<PalaceKey, PalaceScoreResult>;
  for (const r of ranked) {
    byPalace[r.palaceKey] = r;
  }

  return {
    byPalace,
    ranked,
    bestPalaces: ranked.slice(0, 2),
    worstPalaces: [ranked[ranked.length - 1], ranked[ranked.length - 2]],
  };
}

/**
 * Computes the Overall Chart Score (`0–100`) across 5 weighted life pillars (25/20/20/20/15%),
 * global pattern modifier, Mệnh–Thân balance trajectory, and Top 3 strengths / watchouts.
 */
export function scoreOverallChart(chart: ZiWeiChart): OverallChartScoreReport {
  const palaces = scoreAllPalaces(chart);
  const p = palaces.byPalace;

  const thanPalace = chart.palaces.find((x) => x.isThan) ?? chart.palaces.find((x) => x.isMenh)!;
  const menhScore = p.menh.score;
  const thanScore = p[thanPalace.palaceKey].score;

  // Foundation bonus (Âm Dương thuận lý + Cục sinh Mệnh / tỷ hòa)
  let foundationScore = 62;
  if (/Thuận lý|thuận/i.test(chart.canonicalJson.thienBan.thuanNghich)) foundationScore += 8;
  if (/sinh Mệnh|đồng hành|tương sinh/i.test(chart.menhCucRelation)) foundationScore += 10;
  else if (/khắc Mệnh/i.test(chart.menhCucRelation)) foundationScore -= 8;
  foundationScore = clamp0_100(foundationScore);

  const identityScore = clamp0_100(menhScore * 0.55 + thanScore * 0.3 + foundationScore * 0.15);
  const careerSocialScore = clamp0_100(p.quan_loc.score * 0.6 + p.thien_di.score * 0.4);
  const wealthAssetsScore = clamp0_100(
    p.tai_bach.score * 0.45 + p.dien_trach.score * 0.35 + p.huynh_de.score * 0.2,
  );
  const familyBlessingsScore = clamp0_100(
    p.phuc_duc.score * 0.35 +
      p.phu_the.score * 0.3 +
      p.tu_tuc.score * 0.2 +
      p.phu_mau.score * 0.15,
  );
  const healthNetworkScore = clamp0_100(p.tat_ach.score * 0.55 + p.no_boc.score * 0.45);

  const pillars: OverallPillarScore[] = [
    {
      id: 'identity',
      label: 'Bản lĩnh & Khí chất',
      shortLabel: 'Bản lĩnh',
      weightPercent: 25,
      score: identityScore,
      weightedContribution: Number((identityScore * 0.25).toFixed(2)),
      palaceKeys: thanPalace.palaceKey === 'menh' ? ['menh'] : ['menh', thanPalace.palaceKey],
      summary: `Mệnh (${menhScore}đ) · An Thân tại ${thanPalace.palaceName} (${thanScore}đ) · ${chart.menhChu} / ${chart.thanChu}.`,
    },
    {
      id: 'career_social',
      label: 'Sự nghiệp & Xã hội',
      shortLabel: 'Sự nghiệp',
      weightPercent: 20,
      score: careerSocialScore,
      weightedContribution: Number((careerSocialScore * 0.2).toFixed(2)),
      palaceKeys: ['quan_loc', 'thien_di'],
      summary: `Quan Lộc (${p.quan_loc.score}đ) · Thiên Di (${p.thien_di.score}đ).`,
    },
    {
      id: 'wealth_assets',
      label: 'Tài lộc & Tích sản',
      shortLabel: 'Tài lộc',
      weightPercent: 20,
      score: wealthAssetsScore,
      weightedContribution: Number((wealthAssetsScore * 0.2).toFixed(2)),
      palaceKeys: ['tai_bach', 'dien_trach', 'huynh_de'],
      summary: `Tài Bạch (${p.tai_bach.score}đ) · Điền Trạch (${p.dien_trach.score}đ) · Huynh Đệ khố vị (${p.huynh_de.score}đ).`,
    },
    {
      id: 'family_blessings',
      label: 'Hôn nhân, Gia đạo & Phúc khí',
      shortLabel: 'Gia đạo',
      weightPercent: 20,
      score: familyBlessingsScore,
      weightedContribution: Number((familyBlessingsScore * 0.2).toFixed(2)),
      palaceKeys: ['phuc_duc', 'phu_the', 'tu_tuc', 'phu_mau'],
      summary: `Phúc Đức (${p.phuc_duc.score}đ) · Phu Thê (${p.phu_the.score}đ) · Tử Tức (${p.tu_tuc.score}đ) · Phụ Mẫu (${p.phu_mau.score}đ).`,
    },
    {
      id: 'health_network',
      label: 'Sức khỏe & Quan hệ hỗ trợ',
      shortLabel: 'Sức khỏe',
      weightPercent: 15,
      score: healthNetworkScore,
      weightedContribution: Number((healthNetworkScore * 0.15).toFixed(2)),
      palaceKeys: ['tat_ach', 'no_boc'],
      summary: `Tật Ách (${p.tat_ach.score}đ) · Nô Bộc (${p.no_boc.score}đ).`,
    },
  ];

  const basePillarScore = clamp0_100(
    pillars.reduce((acc, item) => acc + item.weightedContribution, 0),
  );

  // Global pattern balance adjustment (-6 .. +8)
  const qualifiedPatterns = chart.patterns.filter((pat) => pat.status === 'qualified').length;
  const partialPatterns = chart.patterns.filter((pat) => pat.status === 'partially_qualified').length;
  const constrainedPatterns = chart.patterns.filter((pat) => pat.status === 'constrained').length;
  const patternAdjustment = Math.max(
    -6,
    Math.min(8, qualifiedPatterns * 3 + partialPatterns * 1 - constrainedPatterns * 2),
  );

  const overallScore = clamp0_100(basePillarScore + patternAdjustment);
  const menhThanDelta = thanScore - menhScore;

  const trajectoryLabel: OverallChartScoreReport['menhThanBalance']['trajectoryLabel'] =
    menhThanDelta >= 6
      ? 'Hậu vận phát mạnh'
      : menhThanDelta <= -6
        ? 'Tiền vận vượng'
        : 'Cân bằng bền vững';

  const explanationVi =
    trajectoryLabel === 'Hậu vận phát mạnh'
      ? `Cung An Thân tại ${thanPalace.palaceName} (${thanScore}đ) sáng hơn Cung Mệnh (${menhScore}đ) +${menhThanDelta} điểm — càng sau tuổi 30–35 càng vững đà và gặt hái thành quả rõ nét.`
      : trajectoryLabel === 'Tiền vận vượng'
        ? `Cung Mệnh (${menhScore}đ) nổi trội hơn Cung An Thân tại ${thanPalace.palaceName} (${thanScore}đ) — giai đoạn đầu đời có sức bật sớm, hậu vận nên ưu tiên giữ kỷ luật bảo toàn thành quả.`
        : `Cung Mệnh (${menhScore}đ) và Cung An Thân tại ${thanPalace.palaceName} (${thanScore}đ) cân bằng hài hòa — nhịp phát triển ổn định xuyên suốt tiền vận lẫn hậu vận.`;

  let tier: OverallChartTier;
  if (overallScore >= 80) {
    tier = 'Thượng Cách';
  } else if (overallScore >= 70) {
    tier = 'Trung Thượng';
  } else if (overallScore >= 58) {
    tier = menhThanDelta >= 10 && menhScore < 58 ? 'Tiền Khổ Hậu Cam' : 'Khá Vững';
  } else if (overallScore >= 48 || menhThanDelta >= 6) {
    tier = 'Tiền Khổ Hậu Cam';
  } else {
    tier = 'Cần Nỗ Lực Tôi Luyện';
  }

  const top3Strengths = [
    `Cung ${palaces.bestPalaces[0].palaceName} (${palaces.bestPalaces[0].score}đ · ${palaces.bestPalaces[0].tier}): ${palaces.bestPalaces[0].positiveFactors[0]}.`,
    `Cung ${palaces.bestPalaces[1].palaceName} (${palaces.bestPalaces[1].score}đ · ${palaces.bestPalaces[1].tier}): ${palaces.bestPalaces[1].positiveFactors[0]}.`,
    (() => {
      const bestPillar = [...pillars].sort((a, b) => b.score - a.score)[0];
      return `Trụ cột mạnh nhất — ${bestPillar.label} (${bestPillar.score}đ): ${bestPillar.summary}`;
    })(),
  ];

  const top3Watchouts = [
    `Cung ${palaces.worstPalaces[0].palaceName} (${palaces.worstPalaces[0].score}đ · ${palaces.worstPalaces[0].tier}): ${palaces.worstPalaces[0].negativeFactors[0]}.`,
    `Cung ${palaces.worstPalaces[1].palaceName} (${palaces.worstPalaces[1].score}đ · ${palaces.worstPalaces[1].tier}): ${palaces.worstPalaces[1].negativeFactors[0]}.`,
    (() => {
      const weakPillar = [...pillars].sort((a, b) => a.score - b.score)[0];
      return `Trụ cột cần gia cố — ${weakPillar.label} (${weakPillar.score}đ): ${weakPillar.summary}`;
    })(),
  ];

  return {
    overallScore,
    basePillarScore,
    patternAdjustment,
    tier,
    pillars,
    menhThanBalance: {
      menhScore,
      thanScore,
      thanPalaceName: thanPalace.palaceName,
      delta: menhThanDelta,
      trajectoryLabel,
      explanationVi,
    },
    top3Strengths,
    top3Watchouts,
    palaces,
  };
}

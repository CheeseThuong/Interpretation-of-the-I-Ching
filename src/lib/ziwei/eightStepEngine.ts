/**
 * 8-Step ZiWei Pre-Computation Engine (Single Source of Truth Extension).
 *
 * Pre-computes ALL deterministic facts required for Steps 0 through 7 directly from
 * the canonical chart JSON so the interpretation layer NEVER invents stars, guesses
 * transformations, or mixes schools.
 */

import {
  BRANCHES,
  STEMS,
  type BranchName,
  type StemName,
} from '../calendar/index.js';
import {
  getFlankingBranches,
  getOppositeBranch,
  getSixHarmonyBranch,
  getTrineBranches,
} from './relationships.js';
import type { FiveElement } from '../../types/index.js';
import { getTuHoaForStem } from './config.js';
import type {
  BorrowedStarRef,
  MajorPeriodInfo,
  PalaceData,
  PalaceKey,
  PatternEvaluation,
  TransformationType,
  ZiWeiChart,
} from './types.js';

const MALEFIC_NAMES = new Set([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
]);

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

// Lộc Tồn branch by Stem index (0=Giáp .. 9=Quý)
const LOC_TON_BRANCH_BY_STEM = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0];

// Thiên Mã branch by Year Branch index mod 4 (Thân-Tý-Thìn -> Dần[2], Dần-Ngọ-Tuất -> Thân[8], Tỵ-Dậu-Sửu -> Hợi[11], Hợi-Mão-Mùi -> Tỵ[5])
function getLuuThienMaBranch(branchIdx: number): number {
  if ([8, 0, 4].includes(branchIdx)) return 2;
  if ([2, 6, 10].includes(branchIdx)) return 8;
  if ([5, 9, 1].includes(branchIdx)) return 11;
  return 5;
}

export interface Step0BorderlineCheck {
  isBorderlineHour: boolean;
  minutesToBoundary: number;
  birthClockLabel: string;
  currentHourBranch: BranchName;
  reason: string;
}

export interface RulerStarDetail {
  role: 'Mệnh Chủ' | 'Thân Chủ';
  starName: string;
  palaceKey: PalaceKey | null;
  palaceName: string;
  branch: BranchName | '—';
  brightness: string;
  directMalefics: string[];
  hasTuan: boolean;
  hasTriet: boolean;
  statusSummary: string;
}

export interface Step1Foundation {
  amDuongLy: 'Âm Dương Thuận Lý' | 'Âm Dương Nghịch Lý';
  amDuongNote: string;
  majorDirection: 'Thuận chiều kim đồng hồ' | 'Nghịch chiều kim đồng hồ';
  cucMenhRelation: {
    type: 'Cục sinh Mệnh' | 'Mệnh sinh Cục' | 'Cục khắc Mệnh' | 'Mệnh khắc Cục' | 'Tỷ hòa';
    summary: string;
  };
  napAmVsMenhBranch: {
    napAmElement: FiveElement;
    menhBranchElement: FiveElement;
    relationLabel: string;
    summary: string;
  };
  menhChuDetail: RulerStarDetail;
  thanChuDetail: RulerStarDetail;
  thanPalace: {
    palaceKey: PalaceKey;
    palaceName: string;
    branch: BranchName;
    meaningSummary: string;
  };
  tuanTrietSummary: {
    tuanLabel: string;
    trietLabel: string;
    tuanPalaces: string[];
    trietPalaces: string[];
    note: string;
  };
}

export interface Step2PalaceStructure {
  palaceKey: PalaceKey;
  palaceName: string;
  branch: BranchName;
  stem: StemName;
  element: FiveElement;
  majorStars: string[];
  secondaryStars: string[];
  tuHoaTags: string[];
  hasTuan: boolean;
  hasTriet: boolean;
  tamHopPalaces: string[];
  xungChieuPalace: string;
  nhiHopPalace: string;
  giapCungPalaces: [string, string];
  giapCungNotes: string[];
  isVoChinhDieu: boolean;
  borrowedMajorStars: BorrowedStarRef[];
  vcdEvaluation?: {
    hasTuanTrietGuard: boolean;
    hasNhatNguyetBright: boolean;
    hasSoloMalefic: boolean;
    verdict: string;
  };
}

export interface EvaluatedPatternWithBreak extends PatternEvaluation {
  isBroken: boolean;
  breakReasons: string[];
}

export interface FourPartInsight {
  signals: string[]; // >= 2-3 independent signals from JSON
  practicalTendency: string;
  contextCondition: string;
  actionAdvice: string;
}

export interface Step3LifeDomain {
  domainId: string;
  title: string;
  primaryPalaceKey: PalaceKey;
  primaryPalaceName: string;
  satellitePalaces: Array<{ key: PalaceKey; name: string; highlight: string }>;
  plainSummary: string;
  academicSummary: string;
  fourPart: FourPartInsight;
}

export interface PalacePhiHoaRow {
  sourcePalaceKey: PalaceKey;
  sourcePalaceName: string;
  sourceStem: StemName;
  flights: Array<{
    type: TransformationType;
    starName: string;
    targetPalaceKey: PalaceKey | null;
    targetPalaceName: string;
    isSelfTransform: boolean;
    isOppositeTransform: boolean;
  }>;
}

export interface SelfTransformationItem {
  palaceKey: PalaceKey;
  palaceName: string;
  stem: StemName;
  type: TransformationType;
  starName: string;
  kind: 'Tự Hóa ly tâm (tại cung)' | 'Tự Hóa hướng tâm (chiếu đối cung)';
  note: string;
}

export interface Step4TuHoaNetwork {
  birthYearTuHoa: Array<{
    type: TransformationType;
    starName: string;
    palaceKey: PalaceKey | null;
    palaceName: string;
    plainMeaning: string;
  }>;
  palacePhiHoaMatrix: PalacePhiHoaRow[];
  selfTransformations: SelfTransformationItem[];
}

export interface ResonanceTrigger {
  id: string;
  title: string;
  palaceName: string;
  layerCount: number; // >= 2 for valid multi-layer convergence
  layersInvolved: string[];
  nature: 'Cát hội tụ' | 'Áp lực hội tụ' | 'Đan xen chuyển hóa';
  detail: string;
  advice: string;
}

export interface Step5TemporalStack {
  targetYear: number;
  lunarAge: number;
  activeMajorPeriod: MajorPeriodInfo | null;
  annualOverlay: {
    yearPillarLabel: string;
    luuThaiTuePalace: string;
    luuLocTonPalace: string;
    luuKinhDuongPalace: string;
    luuDaLaPalace: string;
    luuThienMaPalace: string;
    luuKhocHuPalaces: [string, string];
    luuTangHoPalaces: [string, string];
    luuTuHoa: Array<{ type: TransformationType; starName: string; palaceName: string }>;
  };
  tieuHanPalaceName: string;
  monthlyHighlights: Array<{ month: number; palaceName: string; branch: BranchName }>;
  resonanceTriggers: ResonanceTrigger[];
}

export interface ZiWeiEightStepBundle {
  step0Borderline: Step0BorderlineCheck;
  step1Foundation: Step1Foundation;
  step2PalaceStructures: Step2PalaceStructure[];
  step2ClassicalPatterns: EvaluatedPatternWithBreak[];
  step3LifeDomains: Step3LifeDomain[];
  step4TuHoaNetwork: Step4TuHoaNetwork;
  step5TemporalStack: Step5TemporalStack;
}

function classifyElementPair(
  a: FiveElement,
  b: FiveElement,
  labelA: string,
  labelB: string,
): {
  type: 'Cục sinh Mệnh' | 'Mệnh sinh Cục' | 'Cục khắc Mệnh' | 'Mệnh khắc Cục' | 'Tỷ hòa';
  summary: string;
} {
  if (a === b) {
    return {
      type: 'Tỷ hòa',
      summary: `${labelA} (${a}) và ${labelB} (${b}) đồng hành tỷ hòa — môi trường và nội lực tương đồng, dễ giữ nhịp ổn định.`,
    };
  }
  if (ELEMENT_GENERATES[b] === a) {
    return {
      type: 'Cục sinh Mệnh',
      summary: `${labelB} (${b}) sinh ${labelA} (${a}) — hoàn cảnh bên ngoài có xu hướng nâng đỡ, dễ gặp thời cơ thuận lợi khi chịu hành động.`,
    };
  }
  if (ELEMENT_GENERATES[a] === b) {
    return {
      type: 'Mệnh sinh Cục',
      summary: `${labelA} (${a}) sinh ${labelB} (${b}) — bản thân thường chủ động cho đi, dốc sức kiến tạo giá trị cho môi trường rồi mới thu quả.`,
    };
  }
  if (ELEMENT_CONTROLS[b] === a) {
    return {
      type: 'Cục khắc Mệnh',
      summary: `${labelB} (${b}) khắc ${labelA} (${a}) — môi trường đặt ra nhiều tiêu chuẩn và áp lực, đòi hỏi rèn sức bền và kỷ luật cao.`,
    };
  }
  return {
    type: 'Mệnh khắc Cục',
    summary: `${labelA} (${a}) khắc ${labelB} (${b}) — có xu hướng chủ động cải biến hoàn cảnh theo ý chí cá nhân, tự lập mạnh.`,
  };
}

function describeThanPalace(key: PalaceKey): string {
  switch (key) {
    case 'menh':
      return 'Mệnh – Thân đồng cung: tính cách nhất quán từ trẻ đến hậu vận, kiên định với lập trường nhưng cần giữ độ linh hoạt.';
    case 'phuc_duc':
      return 'Thân cư Phúc Đức: trung và hậu vận coi trọng đời sống tinh thần, gia đạo và giá trị bền vững hơn danh lợi bề nổi.';
    case 'quan_loc':
      return 'Thân cư Quan Lộc: sự nghiệp và trách nhiệm nghề nghiệp là trục định hình bản thân rõ nét từ sau tuổi 30.';
    case 'tai_bach':
      return 'Thân cư Tài Bạch: tư duy thực tế, chú trọng độc lập tài chính và khả năng quản trị nguồn lực ở giai đoạn trưởng thành.';
    case 'thien_di':
      return 'Thân cư Thiên Di: hậu vận gắn liền với giao tiếp xã hội, mở rộng đối ngoại hoặc lập nghiệp ở môi trường mới.';
    case 'phu_the':
      return 'Thân cư Phu Thê: tình cảm, bạn đời và sự đồng hành gia đình ảnh hưởng sâu sắc đến hướng đi và tâm thế nửa sau cuộc đời.';
    default:
      return 'Cung Thân phản ánh khuynh hướng hành động thực tế ngày càng rõ từ giai đoạn trung niên trở đi.';
  }
}

function locateRulerStar(
  chart: ZiWeiChart,
  role: 'Mệnh Chủ' | 'Thân Chủ',
  starName: string,
): RulerStarDetail {
  for (const p of chart.palaces) {
    const found = p.stars.find((s) => s.name === starName);
    if (found) {
      const directMalefics = p.stars
        .filter((s) => MALEFIC_NAMES.has(s.name))
        .map((s) => s.name);
      const brightStr = found.brightness ? `(${found.brightness})` : 'Bình hòa';
      const impactNotes: string[] = [];
      if (directMalefics.length > 0) impactNotes.push(`đồng cung ${directMalefics.join(', ')}`);
      if (p.hasTuan) impactNotes.push('gặp Tuần');
      if (p.hasTriet) impactNotes.push('gặp Triệt');
      return {
        role,
        starName,
        palaceKey: p.palaceKey,
        palaceName: p.palaceName,
        branch: p.branch,
        brightness: brightStr,
        directMalefics,
        hasTuan: p.hasTuan,
        hasTriet: p.hasTriet,
        statusSummary:
          impactNotes.length > 0
            ? `${starName} ${brightStr} đóng tại cung ${p.palaceName} (${p.branch}), ${impactNotes.join(' · ')} — cần thêm bản lĩnh điều tiết.`
            : `${starName} ${brightStr} đóng tại cung ${p.palaceName} (${p.branch}), không bị sát tinh trực xung — giữ nền tảng khá ổn định.`,
      };
    }
  }
  return {
    role,
    starName,
    palaceKey: null,
    palaceName: 'Chưa xác định',
    branch: '—',
    brightness: '—',
    directMalefics: [],
    hasTuan: false,
    hasTriet: false,
    statusSummary: `${starName} là ${role.toLowerCase()} đại diện cho khí chất cốt lõi của lá số.`,
  };
}

function describePalaceBrief(p: PalaceData): string {
  const majors = p.stars
    .filter((s) => s.category === 'chinh_tinh')
    .map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}`);
  const majStr =
    majors.length > 0
      ? majors.join(', ')
      : p.borrowedMajorStars && p.borrowedMajorStars.length > 0
        ? `Vô Chính Diệu (mượn ${p.borrowedMajorStars.map((b) => b.name).join(', ')})`
        : 'Vô Chính Diệu';
  const tags: string[] = [];
  for (const s of p.stars) {
    if (s.tuHoa) tags.push(`${s.name} ${s.tuHoa}`);
  }
  if (p.hasTuan) tags.push('Tuần');
  if (p.hasTriet) tags.push('Triệt');
  return `${majStr}${tags.length > 0 ? ` · ${tags.slice(0, 3).join(', ')}` : ''}`;
}

export function computeEightStepBundle(chart: ZiWeiChart): ZiWeiEightStepBundle {
  const byBranch = new Map<number, PalaceData>();
  const byKey = new Map<PalaceKey, PalaceData>();
  for (const p of chart.palaces) {
    byBranch.set(p.branchIdx, p);
    byKey.set(p.palaceKey, p);
  }

  // =========================================================================
  // STEP 0 — BORDERLINE BIRTH HOUR CHECK (±15 min around odd hour boundaries or 23:00–00:15)
  // =========================================================================
  const totalMinutes = chart.input.hour * 60 + chart.input.minute;
  const boundaries = [60, 180, 300, 420, 540, 660, 780, 900, 1020, 1140, 1260, 1380]; // 01:00, 03:00 ... 23:00
  let minDist = 999;
  for (const b of boundaries) {
    const d1 = Math.abs(totalMinutes - b);
    const d2 = Math.abs(totalMinutes - (b - 1440));
    const d3 = Math.abs(totalMinutes - (b + 1440));
    minDist = Math.min(minDist, d1, d2, d3);
  }
  const inLateEarlyZi = totalMinutes >= 23 * 60 || totalMinutes <= 15;
  const isBorderlineHour = minDist <= 15 || inLateEarlyZi;
  const birthClockLabel = `${String(chart.input.hour).padStart(2, '0')}:${String(chart.input.minute).padStart(2, '0')}`;
  const step0Borderline: Step0BorderlineCheck = {
    isBorderlineHour,
    minutesToBoundary: minDist,
    birthClockLabel,
    currentHourBranch: chart.pillars.hour.branch,
    reason: inLateEarlyZi
      ? `Giờ sinh ${birthClockLabel} nằm trong vùng giáp ranh giờ Tý sớm/muộn (23:00–00:15). Nên đối chiếu Bước 6 (Nghiệm lý quá khứ) với giờ liền trước và giờ liền sau để chốt đúng lá số.`
      : isBorderlineHour
        ? `Giờ sinh ${birthClockLabel} cách mốc chuyển canh giờ ${minDist} phút (trong biên ±15 phút). Khuyên kiểm chứng Bước 6 (Nghiệm lý) trước khi luận sâu.`
        : `Giờ sinh ${birthClockLabel} nằm gọn trong canh giờ ${chart.pillars.hour.branch} (cách mốc chuyển giờ ${minDist} phút).`,
  };

  // =========================================================================
  // STEP 1 — FOUNDATION (Khung nền bản mệnh)
  // =========================================================================
  const menhPalace = byKey.get('menh')!;
  const thanPalace = byKey.get(chart.thanCuPalaceKey) ?? menhPalace;
  const isYangYear = chart.pillars.year.stemIdx % 2 === 0;
  const isYangMenhBranch = menhPalace.branchIdx % 2 === 0;
  const amDuongLy = isYangYear === isYangMenhBranch ? 'Âm Dương Thuận Lý' : 'Âm Dương Nghịch Lý';
  const cucMenhRelation = classifyElementPair(
    chart.banMenh.element,
    chart.cuc.element,
    'Bản Mệnh',
    'Ngũ Hành Cục',
  );

  const napAmEl = chart.banMenh.element;
  const menhBranchEl = menhPalace.element;
  const napAmRel =
    napAmEl === menhBranchEl
      ? 'Tỷ hòa (đồng hành)'
      : ELEMENT_GENERATES[menhBranchEl] === napAmEl
        ? 'Cung Mệnh sinh Bản Mệnh (đắc địa khí)'
        : ELEMENT_GENERATES[napAmEl] === menhBranchEl
          ? 'Bản Mệnh sinh Cung Mệnh (hao lực bồi đắp)'
          : ELEMENT_CONTROLS[menhBranchEl] === napAmEl
            ? 'Cung Mệnh khắc Bản Mệnh (chịu rèn luyện)'
            : 'Bản Mệnh khắc Cung Mệnh (chủ động vượt khó)';

  const tuanPalaces = chart.tuanBranches.map((b) => byBranch.get(b)?.palaceName || BRANCHES[b]);
  const trietPalaces = chart.trietBranches.map((b) => byBranch.get(b)?.palaceName || BRANCHES[b]);

  const step1Foundation: Step1Foundation = {
    amDuongLy,
    amDuongNote:
      amDuongLy === 'Âm Dương Thuận Lý'
        ? 'Can năm sinh và Địa Chi cung Mệnh đồng cực Âm/Dương — nội lực và cách biểu đạt tương đối đồng điệu.'
        : 'Can năm sinh và Địa Chi cung Mệnh khác cực Âm/Dương — thường cần trải nghiệm thực tế và tự điều chỉnh nhiều hơn ở giai đoạn đầu.',
    majorDirection: chart.isClockwiseMajorPeriod
      ? 'Thuận chiều kim đồng hồ'
      : 'Nghịch chiều kim đồng hồ',
    cucMenhRelation,
    napAmVsMenhBranch: {
      napAmElement: napAmEl,
      menhBranchElement: menhBranchEl,
      relationLabel: napAmRel,
      summary: `Bản mệnh ${chart.banMenh.name} (${napAmEl}) đóng tại cung Mệnh ${menhPalace.branch} (${menhBranchEl}): ${napAmRel}.`,
    },
    menhChuDetail: locateRulerStar(chart, 'Mệnh Chủ', chart.menhChu),
    thanChuDetail: locateRulerStar(chart, 'Thân Chủ', chart.thanChu),
    thanPalace: {
      palaceKey: thanPalace.palaceKey,
      palaceName: thanPalace.palaceName,
      branch: thanPalace.branch,
      meaningSummary: describeThanPalace(thanPalace.palaceKey),
    },
    tuanTrietSummary: {
      tuanLabel: chart.tuanBranches.map((b) => BRANCHES[b]).join(' – '),
      trietLabel: chart.trietBranches.map((b) => BRANCHES[b]).join(' – '),
      tuanPalaces,
      trietPalaces,
      note: `Triệt đóng tại ${trietPalaces.join(' – ')} tác động rõ ở tiền vận (trước 30 tuổi); Tuần đóng tại ${tuanPalaces.join(' – ')} ảnh hưởng êm dài suốt đời và đặc biệt hỗ trợ nếu trấn cung Vô Chính Diệu.`,
    },
  };

  // =========================================================================
  // STEP 2 — FULL 12-PALACE STRUCTURES (Tam Hợp, Xung Chiếu, Nhị Hợp, Giáp Cung, VCD, Cách Cục)
  // =========================================================================
  const orderedPalaces = [
    ...chart.palaces.filter((p) => p.isMenh),
    ...chart.palaces.filter((p) => !p.isMenh),
  ];

  const step2PalaceStructures: Step2PalaceStructure[] = orderedPalaces.map((p) => {
    const trines = getTrineBranches(p.branchIdx).map((b) => byBranch.get(b)!);
    const opp = byBranch.get(getOppositeBranch(p.branchIdx))!;
    const nhi = byBranch.get(getSixHarmonyBranch(p.branchIdx))!;
    const [leftB, rightB] = getFlankingBranches(p.branchIdx);
    const leftP = byBranch.get(leftB)!;
    const rightP = byBranch.get(rightB)!;

    const leftNames = new Set(leftP.stars.map((s) => s.name));
    const rightNames = new Set(rightP.stars.map((s) => s.name));
    const giapNotes: string[] = [];
    if ((leftNames.has('Tả Phụ') && rightNames.has('Hữu Bật')) || (leftNames.has('Hữu Bật') && rightNames.has('Tả Phụ'))) {
      giapNotes.push('Giáp Tả Phụ – Hữu Bật (được quý nhân hai bên nâng đỡ)');
    }
    if ((leftNames.has('Văn Xương') && rightNames.has('Văn Khúc')) || (leftNames.has('Văn Khúc') && rightNames.has('Văn Xương'))) {
      giapNotes.push('Giáp Xương Khúc (tăng năng lực học thuật, ngoại giao)');
    }
    if ((leftNames.has('Địa Không') && rightNames.has('Địa Kiếp')) || (leftNames.has('Địa Kiếp') && rightNames.has('Địa Không'))) {
      giapNotes.push('Giáp Không Kiếp (biến động từ môi trường xung quanh, cần dự phòng rủi ro)');
    }
    if ((leftNames.has('Kình Dương') && rightNames.has('Đà La')) || (leftNames.has('Đà La') && rightNames.has('Kình Dương'))) {
      giapNotes.push('Giáp Kình Đà (áp lực kẹp hai bên, cần giữ nguyên tắc mềm dẻo)');
    }
    if ((leftNames.has('Thái Dương') && rightNames.has('Thái Âm')) || (leftNames.has('Thái Âm') && rightNames.has('Thái Dương'))) {
      giapNotes.push('Nhật Nguyệt Giáp Cung (hỗ trợ danh vọng và sự sáng suốt)');
    }

    let vcdEvaluation: Step2PalaceStructure['vcdEvaluation'];
    if (p.isVoChinhDieu) {
      const hasTuanTrietGuard = p.hasTuan || p.hasTriet;
      const relatedBrightNhatNguyet = [...trines, opp].some((rp) =>
        rp.stars.some(
          (s) =>
            (s.name === 'Thái Dương' || s.name === 'Thái Âm') &&
            (s.brightness === 'M' || s.brightness === 'V' || s.brightness === 'Đ'),
        ),
      );
      const hasSoloMalefic = p.stars.some((s) => MALEFIC_NAMES.has(s.name));
      vcdEvaluation = {
        hasTuanTrietGuard,
        hasNhatNguyetBright: relatedBrightNhatNguyet,
        hasSoloMalefic,
        verdict:
          hasTuanTrietGuard && !hasSoloMalefic
            ? 'Vô Chính Diệu đắc Tuần/Triệt trấn thủ — chuyển biến tốt, linh hoạt thích nghi cao.'
            : relatedBrightNhatNguyet
              ? 'Vô Chính Diệu được Nhật Nguyệt sáng chiếu — có quý nhân dẫn dắt, phát huy tốt khi hợp tác.'
              : hasSoloMalefic
                ? 'Vô Chính Diệu gặp sát tinh độc thủ — nên rèn kỷ luật nội tâm và chọn môi trường ổn định, tránh quyết định bốc đồng.'
                : 'Vô Chính Diệu mượn chính tinh đối cung làm trục tham chiếu — giàu khả năng thích ứng nhưng cần điểm tựa rõ ràng.',
      };
    }

    return {
      palaceKey: p.palaceKey,
      palaceName: p.palaceName,
      branch: p.branch,
      stem: p.stem,
      element: p.element,
      majorStars: p.stars
        .filter((s) => s.category === 'chinh_tinh')
        .map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}`),
      secondaryStars: p.stars
        .filter((s) => s.category !== 'chinh_tinh')
        .slice(0, 12)
        .map((s) => s.name),
      tuHoaTags: p.stars.filter((s) => s.tuHoa).map((s) => `${s.name} ${s.tuHoa}`),
      hasTuan: p.hasTuan,
      hasTriet: p.hasTriet,
      tamHopPalaces: trines.map((t) => `${t.palaceName} (${t.branch})`),
      xungChieuPalace: `${opp.palaceName} (${opp.branch})`,
      nhiHopPalace: `${nhi.palaceName} (${nhi.branch})`,
      giapCungPalaces: [`${leftP.palaceName} (${leftP.branch})`, `${rightP.palaceName} (${rightP.branch})`],
      giapCungNotes: giapNotes,
      isVoChinhDieu: p.isVoChinhDieu,
      borrowedMajorStars: p.borrowedMajorStars ?? [],
      vcdEvaluation,
    };
  });

  // Enhanced Pattern Break-Condition Check
  const menhTriadBranches = new Set([
    menhPalace.branchIdx,
    ...getTrineBranches(menhPalace.branchIdx),
    getOppositeBranch(menhPalace.branchIdx),
  ]);
  const menhTriadStars = chart.palaces
    .filter((p) => menhTriadBranches.has(p.branchIdx))
    .flatMap((p) => p.stars);

  const step2ClassicalPatterns: EvaluatedPatternWithBreak[] = chart.patterns.map((pat) => {
    const breakReasons: string[] = [];
    if (pat.limitingFactors.length > 0) {
      breakReasons.push(...pat.limitingFactors.slice(0, 3));
    }
    const hasKyInTriad = menhTriadStars.some((s) => s.tuHoa === 'Hóa Kỵ');
    const hasKhongKiep =
      menhTriadStars.some((s) => s.name === 'Địa Không') ||
      menhTriadStars.some((s) => s.name === 'Địa Kiếp');
    if (hasKyInTriad && !breakReasons.some((r) => /Hóa Kỵ/i.test(r))) {
      breakReasons.push('Tam Phương Tứ Chính có Hóa Kỵ kích động — cần tiết chế nóng vội và kiểm tra kỹ cam kết.');
    }
    if (hasKhongKiep && pat.status !== 'not_qualified' && !breakReasons.some((r) => /Không|Kiếp/i.test(r))) {
      breakReasons.push('Có Không/Kiếp tác động — thành quả đến theo chu kỳ đột phá nhưng cần quỹ dự phòng.');
    }
    const isBroken = pat.status === 'constrained' || breakReasons.length >= 2;
    return {
      ...pat,
      isBroken,
      breakReasons,
    };
  });

  // =========================================================================
  // STEP 3 — 9 LIFE DOMAIN CLUSTERS (4-part disciplined insights)
  // =========================================================================
  const DOMAIN_SPECS: ReadonlyArray<{
    id: string;
    title: string;
    primary: PalaceKey;
    satellites: PalaceKey[];
    plainFocus: string;
    adviceBase: string;
  }> = [
    {
      id: 'tinh_cach',
      title: '1. Tính Cách & Nội Tâm',
      primary: 'menh',
      satellites: ['phuc_duc', chart.thanCuPalaceKey === 'menh' ? 'thien_di' : chart.thanCuPalaceKey],
      plainFocus: 'bản sắc cốt lõi, động cơ bên trong và cách bạn phản ứng trước thử thách',
      adviceBase: 'Phát huy điểm sáng của chính tinh thủ Mệnh, đồng thời nuôi dưỡng khoảng lặng nội tâm qua cung Phúc Đức.',
    },
    {
      id: 'su_nghiep',
      title: '2. Sự Nghiệp & Công Danh',
      primary: 'quan_loc',
      satellites: ['menh', 'thien_di', 'tai_bach'],
      plainFocus: 'phong cách làm việc, môi trường nghề nghiệp thuận lợi và con đường gây dựng uy tín',
      adviceBase: 'Chọn môi trường đúng với tính chất bộ sao cung Quan Lộc và tận dụng đà hỗ trợ từ trục Mệnh – Thiên Di.',
    },
    {
      id: 'tien_bac',
      title: '3. Tiền Bạc & Dòng Thu Nhập',
      primary: 'tai_bach',
      satellites: ['dien_trach', 'quan_loc', 'phuc_duc'],
      plainFocus: 'cách tạo ra dòng tiền, thói quen chi tiêu và khả năng tích lũy bền vững',
      adviceBase: 'Tách bạch quỹ vận hành và quỹ dự phòng; ưu tiên gia tăng giá trị chuyên môn từ cung Quan Lộc làm gốc tạo tài.',
    },
    {
      id: 'tai_san',
      title: '4. Tài Sản & Nhà Cửa (Điền Trạch)',
      primary: 'dien_trach',
      satellites: ['tai_bach', 'phuc_duc', 'phu_mau'],
      plainFocus: 'khả năng an cư, tích sản dài hạn và bầu không khí trong mái ấm',
      adviceBase: 'Lập kế hoạch tích sản từng bước vững chắc, coi trọng pháp lý rõ ràng và giữ không gian sống thoáng sáng.',
    },
    {
      id: 'hon_nhan',
      title: '5. Hôn Nhân & Tình Cảm',
      primary: 'phu_the',
      satellites: ['menh', 'phuc_duc', 'tu_tuc'],
      plainFocus: 'gu gắn kết tình cảm, kỳ vọng với bạn đời và nhịp hòa hợp dài lâu',
      adviceBase: 'Duy trì đối thoại thẳng thắn và tôn trọng không gian riêng; đặt thấu hiểu dài hạn lên trên cảm xúc nhất thời.',
    },
    {
      id: 'gia_dao',
      title: '6. Gia Đạo (Phụ Mẫu · Huynh Đệ · Tử Tức)',
      primary: 'phu_mau',
      satellites: ['huynh_de', 'tu_tuc', 'dien_trach'],
      plainFocus: 'nền tảng gia đình gốc, sự nâng đỡ của anh chị em và hướng đồng hành với thế hệ kế cận',
      adviceBase: 'Giữ nhịp gắn kết định kỳ với người thân, phân định ranh giới tài chính minh bạch để trọn vẹn tình cảm.',
    },
    {
      id: 'suc_khoe',
      title: '7. Sức Khỏe & Nhịp Dưỡng Sinh',
      primary: 'tat_ach',
      satellites: ['menh', 'phuc_duc'],
      plainFocus: 'cách cơ thể phản ứng với căng thẳng và thói quen chăm sóc sức bền lâu dài (không thay thế chẩn đoán y khoa)',
      adviceBase: 'Duy trì giấc ngủ đều, vận động vừa sức và khám sức khỏe định kỳ thay vì để áp lực tích tụ kéo dài.',
    },
    {
      id: 'xuat_hanh',
      title: '8. Xuất Hành & Môi Trường Xã Hội',
      primary: 'thien_di',
      satellites: ['menh', 'quan_loc', 'no_boc'],
      plainFocus: 'hình ảnh của bạn ngoài xã hội, cơ hội đi xa và khả năng thích nghi môi trường mới',
      adviceBase: 'Mở rộng kết nối có chọn lọc khi bước ra ngoài; chuẩn bị kế hoạch dự phòng trước mỗi chuyến đi hoặc chuyển đổi lớn.',
    },
    {
      id: 'cong_su',
      title: '9. Bạn Bè, Cộng Sự & Khách Hàng',
      primary: 'no_boc',
      satellites: ['huynh_de', 'tai_bach', 'thien_di'],
      plainFocus: 'mạng lưới đồng nghiệp, đối tác, khách hàng và cách chọn người đồng hành tin cậy',
      adviceBase: 'Đề cao cam kết rõ ràng bằng văn bản khi hợp tác làm ăn; đầu tư chiều sâu vào những cộng sự đồng giá trị.',
    },
  ];

  const step3LifeDomains: Step3LifeDomain[] = DOMAIN_SPECS.map((spec) => {
    const primaryP = byKey.get(spec.primary)!;
    const satList = spec.satellites
      .filter((k, i, arr) => arr.indexOf(k) === i && k !== spec.primary)
      .map((k) => {
        const sp = byKey.get(k)!;
        return { key: k, name: sp.palaceName, highlight: describePalaceBrief(sp) };
      });

    const primaryBrief = describePalaceBrief(primaryP);
    const hasMalefic = primaryP.stars.some((s) => MALEFIC_NAMES.has(s.name));
    const hasAuspicious = primaryP.stars.some(
      (s) => s.category === 'luc_cat' || s.tuHoa === 'Hóa Lộc' || s.tuHoa === 'Hóa Khoa',
    );
    const signals = [
      `Cung ${primaryP.palaceName} (${primaryP.branch}): ${primaryBrief}`,
      ...satList.slice(0, 2).map((s) => `Cung liên đới ${s.name}: ${s.highlight}`),
    ];

    const practicalTendency =
      hasAuspicious && !hasMalefic
        ? `Cụm cung cho thấy nền tảng tương đối thuận lợi về ${spec.plainFocus}; dễ phát huy thế mạnh khi duy trì nhịp đều đặn.`
        : hasMalefic && hasAuspicious
          ? `Cụm cung đan xen giữa cơ hội và thử thách về ${spec.plainFocus}; càng có kỷ luật và phương pháp rõ càng dễ biến áp lực thành bứt phá.`
          : hasMalefic
            ? `Cụm cung có lực sát tinh/biến động tác động lên ${spec.plainFocus}; cần thận trọng ở các giai đoạn chuyển giao và tránh quyết định vội.`
            : `Cụm cung vận hành ở trạng thái bình hòa về ${spec.plainFocus}; kết quả thực tế phụ thuộc rõ vào lựa chọn môi trường và thời điểm hành động.`;

    const contextCondition = `Xu hướng này kích hoạt mạnh nhất khi Đại Hạn hoặc Lưu Niên đi vào cung ${primaryP.palaceName} hoặc các cung vệ tinh (${satList.map((s) => s.name).join(', ')}).`;

    return {
      domainId: spec.id,
      title: spec.title,
      primaryPalaceKey: primaryP.palaceKey,
      primaryPalaceName: primaryP.palaceName,
      satellitePalaces: satList,
      plainSummary: `${practicalTendency} ${spec.adviceBase}`,
      academicSummary: `Trục chính ${primaryP.palaceName} (${primaryP.stem} ${primaryP.branch}: ${primaryBrief}) phối hợp ${satList.map((s) => `${s.name} [${s.highlight}]`).join(' · ')}.`,
      fourPart: {
        signals,
        practicalTendency,
        contextCondition,
        actionAdvice: spec.adviceBase,
      },
    };
  });

  // =========================================================================
  // STEP 4 — 3-LAYER TỨ HÓA NETWORK (Sinh Niên · Phi Hóa 12 Cung · Tự Hóa)
  // =========================================================================
  const TU_HOA_TYPES: readonly TransformationType[] = ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'];
  const TU_HOA_PLAIN: Record<TransformationType, string> = {
    'Hóa Lộc': 'Tăng duyên thuận, cơ hội mở rộng và nguồn lực tự nhiên',
    'Hóa Quyền': 'Tăng tính chủ động, uy lực điều hành và khát vọng khẳng định',
    'Hóa Khoa': 'Tăng sự minh bạch, danh tiếng học thuật và năng lực hóa giải êm đẹp',
    'Hóa Kỵ': 'Tạo điểm tập trung sâu sắc đi kèm áp lực/bận tâm — nhắc nhở rà soát kỹ để chuyển nguy thành an',
  };

  const findStarPalace = (starName: string): PalaceData | null =>
    chart.palaces.find((p) => p.stars.some((s) => s.name === starName)) ?? null;

  const yearTuHoaStars = getTuHoaForStem(chart.pillars.year.stemIdx, chart.ruleConfig);
  const birthYearTuHoa = TU_HOA_TYPES.map((type, idx) => {
    const starName = yearTuHoaStars[idx];
    const p = findStarPalace(starName);
    return {
      type,
      starName,
      palaceKey: p?.palaceKey ?? null,
      palaceName: p ? `${p.palaceName} (${p.branch})` : '—',
      plainMeaning: TU_HOA_PLAIN[type],
    };
  });

  const selfTransformations: SelfTransformationItem[] = [];
  const palacePhiHoaMatrix: PalacePhiHoaRow[] = orderedPalaces.map((srcP) => {
    const stemStars = getTuHoaForStem(srcP.stemIdx, chart.ruleConfig);
    const oppBranch = getOppositeBranch(srcP.branchIdx);

    const flights = TU_HOA_TYPES.map((type, idx) => {
      const starName = stemStars[idx];
      const targetP = findStarPalace(starName);
      const isSelfTransform = Boolean(targetP && targetP.branchIdx === srcP.branchIdx);
      const isOppositeTransform = Boolean(targetP && targetP.branchIdx === oppBranch);

      if (isSelfTransform) {
        selfTransformations.push({
          palaceKey: srcP.palaceKey,
          palaceName: srcP.palaceName,
          stem: srcP.stem,
          type,
          starName,
          kind: 'Tự Hóa ly tâm (tại cung)',
          note: `Cung ${srcP.palaceName} (${srcP.stem}) tự phóng ${type} vào ${starName} ngay tại cung — biểu hiện năng lượng tự biến chuyển nhanh, cần giữ tính ổn định.`,
        });
      } else if (isOppositeTransform && targetP) {
        selfTransformations.push({
          palaceKey: srcP.palaceKey,
          palaceName: srcP.palaceName,
          stem: srcP.stem,
          type,
          starName,
          kind: 'Tự Hóa hướng tâm (chiếu đối cung)',
          note: `Cung ${srcP.palaceName} (${srcP.stem}) phóng ${type} vào ${starName} ở đối cung ${targetP.palaceName} — tạo tương tác trực tiếp trên trục ${srcP.palaceName} – ${targetP.palaceName}.`,
        });
      }

      return {
        type,
        starName,
        targetPalaceKey: targetP?.palaceKey ?? null,
        targetPalaceName: targetP ? `${targetP.palaceName} (${targetP.branch})` : '—',
        isSelfTransform,
        isOppositeTransform,
      };
    });

    return {
      sourcePalaceKey: srcP.palaceKey,
      sourcePalaceName: `${srcP.palaceName} (${srcP.branch})`,
      sourceStem: srcP.stem,
      flights,
    };
  });

  const step4TuHoaNetwork: Step4TuHoaNetwork = {
    birthYearTuHoa,
    palacePhiHoaMatrix,
    selfTransformations,
  };

  // =========================================================================
  // STEP 5 — 3-LAYER TEMPORAL STACK (Đại Hạn + Lưu Niên + Lưu Tinh + Cộng Hưởng)
  // =========================================================================
  const tyStemIdx = chart.annualLayer.yearPillar.stemIdx;
  const tyBranchIdx = chart.annualLayer.yearPillar.branchIdx;
  const luuLocTonB = LOC_TON_BRANCH_BY_STEM[tyStemIdx];
  const luuKinhB = (luuLocTonB + 1) % 12;
  const luuDaB = (luuLocTonB + 11) % 12;
  const luuMaB = getLuuThienMaBranch(tyBranchIdx);
  const luuKhocB = (6 - tyBranchIdx + 12) % 12; // Ngọ nghịch
  const luuHuB = (6 + tyBranchIdx) % 12; // Ngọ thuận
  const luuTangB = (tyBranchIdx + 2) % 12;
  const luuHoB = (tyBranchIdx + 8) % 12;

  const palaceLabelByB = (b: number) => {
    const p = byBranch.get(b);
    return p ? `${p.palaceName} (${p.branch})` : BRANCHES[b];
  };

  const luuTuHoaResolved = chart.annualLayer.luuTuHoa.map((item) => ({
    type: item.type,
    starName: item.starName,
    palaceName: palaceLabelByB(item.branchIdx),
  }));

  // Tiểu Hạn & Nguyệt Hạn from canonical palaces
  const tieuHanPalace =
    chart.palaces.find((p) => p.tieuHan && p.tieuHan.includes(BRANCHES[tyBranchIdx])) ??
    byBranch.get(tyBranchIdx)!;

  const monthlyHighlights: Array<{ month: number; palaceName: string; branch: BranchName }> = [];
  for (let m = 1; m <= 12; m++) {
    const shortTag = `Th${m}`;
    const longTag = `Tháng ${m}`;
    const mp = chart.palaces.find((p) =>
      p.nguyetHan?.some((n) => n === shortTag || n === longTag || n.startsWith(`${longTag} `)),
    );
    if (mp) {
      monthlyHighlights.push({ month: m, palaceName: mp.palaceName, branch: mp.branch });
    }
  }

  // Detect Multi-Layer Resonance Triggers (>= 2 layers converging!)
  const resonanceTriggers: ResonanceTrigger[] = [];
  const activeMajor = chart.annualLayer.activeMajorPeriod;
  const decadeTuHoa = chart.annualLayer.decadeTuHoa ?? [];

  // 1) Song Lộc (Lộc Tồn / Hóa Lộc + Lưu Lộc Tồn / Lưu Hóa Lộc or Đại Hạn Hóa Lộc)
  for (const p of chart.palaces) {
    const layers: string[] = [];
    if (p.stars.some((s) => s.name === 'Lộc Tồn' || s.tuHoa === 'Hóa Lộc')) {
      layers.push('Bản mệnh (Lộc Tồn / Hóa Lộc)');
    }
    if (decadeTuHoa.some((d) => d.type === 'Hóa Lộc' && d.branchIdx === p.branchIdx)) {
      layers.push('Đại Hạn Hóa Lộc');
    }
    if (
      luuLocTonB === p.branchIdx ||
      chart.annualLayer.luuTuHoa.some((l) => l.type === 'Hóa Lộc' && l.branchIdx === p.branchIdx)
    ) {
      layers.push(`Lưu Niên ${chart.annualLayer.targetYear} (Lưu Lộc)`);
    }
    if (layers.length >= 2) {
      resonanceTriggers.push({
        id: `res_loc_${p.palaceKey}`,
        title: `Cộng hưởng Song Lộc tại cung ${p.palaceName} (${p.branch})`,
        palaceName: p.palaceName,
        layerCount: layers.length,
        layersInvolved: layers,
        nature: 'Cát hội tụ',
        detail: `${layers.length} tầng vận hạn cùng hội tụ cát khí Lộc tại cung ${p.palaceName}: ${layers.join(' + ')}.`,
        advice: `Nên chủ động nắm bắt cơ hội liên quan đến lĩnh vực ${p.palaceName} trong năm ${chart.annualLayer.targetYear}, song vẫn giữ kỷ luật quản trị dòng tiền.`,
      });
    }

    // 2) Song Kỵ (Hóa Kỵ bản mệnh + Đại Hạn Hóa Kỵ + Lưu Niên Hóa Kỵ)
    const kyLayers: string[] = [];
    if (p.stars.some((s) => s.tuHoa === 'Hóa Kỵ')) kyLayers.push('Bản mệnh Hóa Kỵ');
    if (decadeTuHoa.some((d) => d.type === 'Hóa Kỵ' && d.branchIdx === p.branchIdx)) {
      kyLayers.push('Đại Hạn Hóa Kỵ');
    }
    if (chart.annualLayer.luuTuHoa.some((l) => l.type === 'Hóa Kỵ' && l.branchIdx === p.branchIdx)) {
      kyLayers.push(`Lưu Niên ${chart.annualLayer.targetYear} Hóa Kỵ`);
    }
    if (kyLayers.length >= 2) {
      resonanceTriggers.push({
        id: `res_ky_${p.palaceKey}`,
        title: `Cộng hưởng Song Kỵ tại cung ${p.palaceName} (${p.branch})`,
        palaceName: p.palaceName,
        layerCount: kyLayers.length,
        layersInvolved: kyLayers,
        nature: 'Áp lực hội tụ',
        detail: `${kyLayers.length} tầng Hóa Kỵ cùng tập trung tại cung ${p.palaceName}: ${kyLayers.join(' + ')}.`,
        advice: `Tăng cường rà soát giấy tờ, truyền thông minh bạch và tránh quyết định vội vàng trong mảng ${p.palaceName} năm ${chart.annualLayer.targetYear}.`,
      });
    }
  }

  // 3) Đại Hạn + Lưu Thái Tuế đồng cung hoặc xung chiếu
  if (activeMajor) {
    const oppMajorB = getOppositeBranch(activeMajor.branchIdx);
    if (
      chart.annualLayer.luuThaiTueBranchIdx === activeMajor.branchIdx ||
      chart.annualLayer.luuThaiTueBranchIdx === oppMajorB
    ) {
      const samePalace = chart.annualLayer.luuThaiTueBranchIdx === activeMajor.branchIdx;
      resonanceTriggers.push({
        id: `res_truc_${activeMajor.palaceKey}`,
        title: samePalace
          ? `Lưu Thái Tuế trùng cung Đại Hạn (${activeMajor.palaceName})`
          : `Lưu Thái Tuế xung chiếu trục Đại Hạn (${activeMajor.palaceName})`,
        palaceName: activeMajor.palaceName,
        layerCount: 2,
        layersInvolved: [
          `Đại Hạn ${activeMajor.startAge}–${activeMajor.endAge} tuổi (${activeMajor.palaceName})`,
          `Lưu Thái Tuế ${chart.annualLayer.targetYear} (${chart.annualLayer.luuThaiTuePalaceName})`,
        ],
        nature: 'Đan xen chuyển hóa',
        detail: `Năm ${chart.annualLayer.targetYear} kích hoạt trực tiếp trục Đại Hạn hiện tại — thường là năm bản lề có chuyển động rõ nét về vai trò hoặc định hướng.`,
        advice: 'Chủ động rà soát mục tiêu 3–5 năm, tập trung vào 1–2 ưu tiên cốt lõi thay vì dàn trải.',
      });
    }
  }

  const step5TemporalStack: Step5TemporalStack = {
    targetYear: chart.annualLayer.targetYear,
    lunarAge: chart.annualLayer.lunarAge,
    activeMajorPeriod: activeMajor,
    annualOverlay: {
      yearPillarLabel: `${STEMS[tyStemIdx]} ${BRANCHES[tyBranchIdx]}`,
      luuThaiTuePalace: chart.annualLayer.luuThaiTuePalaceName,
      luuLocTonPalace: palaceLabelByB(luuLocTonB),
      luuKinhDuongPalace: palaceLabelByB(luuKinhB),
      luuDaLaPalace: palaceLabelByB(luuDaB),
      luuThienMaPalace: palaceLabelByB(luuMaB),
      luuKhocHuPalaces: [palaceLabelByB(luuKhocB), palaceLabelByB(luuHuB)],
      luuTangHoPalaces: [palaceLabelByB(luuTangB), palaceLabelByB(luuHoB)],
      luuTuHoa: luuTuHoaResolved,
    },
    tieuHanPalaceName: `${tieuHanPalace.palaceName} (${tieuHanPalace.branch})`,
    monthlyHighlights,
    resonanceTriggers,
  };

  return {
    step0Borderline,
    step1Foundation,
    step2PalaceStructures,
    step2ClassicalPatterns,
    step3LifeDomains,
    step4TuHoaNetwork,
    step5TemporalStack,
  };
}

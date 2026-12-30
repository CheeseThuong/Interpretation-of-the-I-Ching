/**
 * Advanced Natal Chart Interpretation Engine (Phase 07 — Sections 13, 14, 16).
 *
 * Pure TypeScript deterministic builder producing:
 * - Part I: Chart Overview
 * - Part II: Human Profile (10 dimensions — Bắt mạch con người)
 * - Part III: Full 12 Palaces (strict A → M structure) + Dedicated Cung Thân
 * - Part IV: 4 Structural Axes + 4 Thematic Axes + 8 Thematic Chapters (3-tier layout)
 * - Part V: In-depth Patterns
 * - Part VI: Final Synthesis & Limitations
 *
 * Every claim references real stars, brightness, relationships, and rule IDs from the chart.
 * Strictly avoids medical diagnosis, investment predictions, or ungrounded numeric scores.
 */

import { describeZodiacChangShengSynergy } from './palaceLayers.js';
import { extractPalaceSubgraph } from './relationships.js';
import { getContextualStarMeaning } from './starKnowledge.js';
import { evaluatePalaceStarInteractions, type StarInteractionFinding } from './starInteractions.js';
import type { PalaceData, PalaceKey, PatternEvaluation, ZiWeiChart } from './types.js';

export interface PalaceDomainMeta {
  role: string;
  practicalFocus: string;
  healthyAdvice: string;
  guardrailNote: string;
}

export const PALACE_DOMAIN_META: Record<PalaceKey, PalaceDomainMeta> = {
  menh: {
    role: 'Bản ngã, khí chất cốt lõi, khuynh hướng tư duy, năng lực hành động và cách ứng xử tổng thể.',
    practicalFocus: 'Nhận diện phong cách ra quyết định, ưu thế tự nhiên và điểm mù cần cân bằng.',
    healthyAdvice: 'Tận dụng khí chất chủ đạo của chính tinh tọa thủ, đồng thời xây dựng thói quen kỷ luật để trung hòa các yếu tố xung động.',
    guardrailNote: 'Cung Mệnh phản ánh khuynh hướng bẩm sinh theo truyền thống, không quyết định cứng nhắc lựa chọn cá nhân.',
  },
  phu_mau: {
    role: 'Quan hệ gia đình gốc, cha mẹ, người dẫn dắt, cấp trên và ảnh hưởng của môi trường trưởng thành.',
    practicalFocus: 'Cách tương tác với bậc tiền bối, người cố vấn và mô hình kỳ vọng từ gia đình.',
    healthyAdvice: 'Duy trì đối thoại tôn trọng, minh bạch ranh giới cá nhân và chủ động học hỏi từ những người đi trước đáng tin cậy.',
    guardrailNote: 'Không suy đoán tình trạng sức khỏe hay tuổi thọ của cha mẹ từ vị trí sao.',
  },
  phuc_duc: {
    role: 'Đời sống tinh thần, hệ giá trị nội tâm, khả năng phục hồi trước áp lực và nếp nhà.',
    practicalFocus: 'Độ bình an nội tâm, cách tiêu hóa căng thẳng và động lực tinh thần dài hạn.',
    healthyAdvice: 'Đầu tư vào thói quen dưỡng tâm, nghỉ ngơi có chủ đích và giữ kết nối với các giá trị bền vững.',
    guardrailNote: 'Phúc Đức thiên về trạng thái nội tâm và nền tảng tinh thần trong luận giải truyền thống.',
  },
  dien_trach: {
    role: 'Môi trường sống, nơi cư trú, xu hướng tích lũy tài sản cố định và sự ổn định gia đạo.',
    practicalFocus: 'Thói quen xây dựng tổ ấm, quản lý tài sản dài hạn và mức độ ổn định không gian sống.',
    healthyAdvice: 'Ưu tiên nguyên tắc quản trị rủi ro và tính pháp lý minh bạch khi lập kế hoạch mua sắm tài sản lớn.',
    guardrailNote: 'Không dự báo giá bất động sản hay thời điểm chắc chắn sở hữu tài sản.',
  },
  quan_loc: {
    role: 'Công việc, chuyên môn, phong cách hành nghề, vai trò quản lý/chuyên gia và trách nhiệm sự nghiệp.',
    practicalFocus: 'Môi trường làm việc phù hợp, cách phát huy năng lực và cách vượt qua thử thách nghề nghiệp.',
    healthyAdvice: 'Xây dựng năng lực lõi có thể kiểm chứng, chủ động tìm môi trường khớp với nhịp làm việc của bản thân.',
    guardrailNote: 'Không khẳng định mệnh chủ chỉ phù hợp duy nhất một ngành nghề cố định.',
  },
  no_boc: {
    role: 'Bạn bè, đồng nghiệp, đối tác, mạng lưới cộng tác và cách duy trì ranh giới xã hội.',
    practicalFocus: 'Chất lượng hợp tác nhóm, khả năng tiếp nhận hỗ trợ và phòng ngừa hiểu lầm trong quan hệ ngang hàng.',
    healthyAdvice: 'Thiết lập thỏa thuận rõ ràng về quyền lợi và trách nhiệm khi hợp tác cùng bạn bè hoặc đối tác.',
    guardrailNote: 'Cung Nô Bộc phản ánh động lực tương tác mạng lưới, không gán nhãn đạo đức cho người xung quanh.',
  },
  thien_di: {
    role: 'Môi trường bên ngoài, giao tiếp xã hội, khả năng thích nghi khi di chuyển hoặc đổi bối cảnh sống.',
    practicalFocus: 'Ấn tượng ban đầu với xã hội và mức độ thuận lợi khi mở rộng không gian hoạt động.',
    healthyAdvice: 'Chuẩn bị kỹ thông tin và kỹ năng thích nghi văn hóa trước mỗi bước dịch chuyển lớn.',
    guardrailNote: 'Thiên Di đối xung trực tiếp với Mệnh, cần luận song hành chứ không tách rời.',
  },
  tat_ach: {
    role: 'Biểu tượng truyền thống về nhịp sinh hoạt, cách cơ thể/tâm trí phản ứng với áp lực và ý thức tự chăm sóc.',
    practicalFocus: 'Nhận diện thói quen dễ gây quá tải (thiếu ngủ, căng thẳng kéo dài) để điều chỉnh nhịp sống.',
    healthyAdvice: 'Khám sức khỏe định kỳ với bác sĩ chuyên khoa, giữ nhịp ngủ – vận động – dinh dưỡng điều độ.',
    guardrailNote: 'LƯU Ý Y KHOA: Luận giải Tử Vi về cung Tật Ách mang tính nghiên cứu văn hóa, TUYỆT ĐỐI KHÔNG phải chẩn đoán bệnh, đánh giá nguy cơ y khoa hay dự báo tuổi thọ.',
  },
  tai_bach: {
    role: 'Khuynh hướng quản lý nguồn lực, cách tạo lập thu nhập theo luận giải truyền thống, tích lũy và chi tiêu.',
    practicalFocus: 'Mối liên hệ giữa năng lực chuyên môn (Quan Lộc), nội tâm (Phúc Đức) và dòng tiền cá nhân.',
    healthyAdvice: 'Thiết lập quỹ dự phòng, theo dõi dòng tiền thực tế và tránh ra quyết định tài chính theo cảm xúc ngắn hạn.',
    guardrailNote: 'Không dự báo lợi nhuận đầu tư, giá tài sản hay khẳng định thời điểm phát tài chắc chắn.',
  },
  tu_tuc: {
    role: 'Chủ đề con cái, quan hệ chăm sóc, giáo dục, truyền đạt kinh nghiệm và trách nhiệm với thế hệ sau.',
    practicalFocus: 'Phong cách đồng hành, nuôi dạy hoặc dẫn dắt thế hệ trẻ và các dự án mang tính kế thừa.',
    healthyAdvice: 'Xây dựng giao tiếp lắng nghe và nhất quán trong giáo dục, tránh áp đặt kỳ vọng cứng nhắc.',
    guardrailNote: 'TUYỆT ĐỐI KHÔNG suy đoán khả năng sinh sản, số con chính xác, giới tính hay sức khỏe của con từ lá số.',
  },
  phu_the: {
    role: 'Khuynh hướng trong tình cảm, giao tiếp lứa đôi, hệ giá trị hôn nhân và cân bằng công việc – gia đình.',
    practicalFocus: 'Cách thể hiện nhu cầu cảm xúc, xử lý bất đồng và phối hợp vai trò với người đồng hành.',
    healthyAdvice: 'Nuôi dưỡng đối thoại trung thực, tôn trọng nhịp khác biệt và thống nhất kỳ vọng sống chung.',
    guardrailNote: 'Không khẳng định chắc chắn ly hôn, ngoại tình hay thời điểm kết hôn cố định.',
  },
  huynh_de: {
    role: 'Quan hệ anh chị em ruột thịt, người thân cận ngang hàng, tinh thần tương trợ và chia sẻ trách nhiệm gia đình.',
    practicalFocus: 'Động lực gắn kết, hỗ trợ thực tế hoặc khoảng cách giao tiếp giữa anh chị em.',
    healthyAdvice: 'Giữ sự minh bạch trong các vấn đề chung của gia đình và tôn trọng không gian riêng của mỗi người.',
    guardrailNote: 'Cung Huynh Đệ mang tính tham chiếu tương tác gia đình, không ấn định số lượng anh chị em.',
  },
};

const STAR_MEANING_BRIEF: Record<string, { positive: string; caution: string }> = {
  'Tử Vi': { positive: 'khí chất chủ động, tư duy tổng quát, khả năng điều phối và giữ chuẩn mực', caution: 'dễ tự đặt kỳ vọng cao hoặc cô độc nếu thiếu cát tinh phò tá' },
  'Thiên Cơ': { positive: 'tư duy linh hoạt, giỏi phân tích cơ chế, hoạch định và thích nghi', caution: 'dễ suy nghĩ nhiều, phân tâm hoặc do dự khi có quá nhiều phương án' },
  'Thái Dương': { positive: 'tinh thần quang minh, nhiệt huyết cống hiến, rõ ràng trong giao tiếp', caution: 'dễ gánh vác quá sức và mệt mỏi nếu ở vị trí hãm địa hoặc thiếu nghỉ ngơi' },
  'Vũ Khúc': { positive: 'tính thực tế, quyết đoán, kỷ luật nguồn lực và kiên trì theo đuổi mục tiêu', caution: 'dễ cứng nhắc trong giao tiếp cảm xúc hoặc đặt nặng hiệu suất' },
  'Thiên Đồng': { positive: 'tính hòa nhã, dễ đồng cảm, ưa sự thoải mái và học hỏi trải nghiệm mới', caution: 'dễ thiếu quyết liệt trong giai đoạn cần kỷ luật cao nếu thiếu cát hóa thúc đẩy' },
  'Liêm Trinh': { positive: 'cá tính rõ nét, nguyên tắc, nhạy bén thẩm mỹ và có bản lĩnh xử lý phức tạp', caution: 'dễ căng thẳng nội tâm hoặc xung đột nguyên tắc khi gặp sát tinh/Hóa Kỵ' },
  'Thiên Phủ': { positive: 'tính thận trọng, giỏi bảo toàn nguồn lực, tổ chức ổn định và đáng tin cậy', caution: 'dễ thiên về an toàn, chậm đổi mới trước thay đổi đột ngột' },
  'Thái Âm': { positive: 'tinh tế, giàu cảm thụ, giỏi tích lũy bền bỉ và quan sát chiều sâu', caution: 'dễ nhạy cảm quá mức trước biến động tâm lý hoặc môi trường thiếu ổn định' },
  'Tham Lang': { positive: 'đa tài, giao tiếp linh hoạt, nhiều sáng kiến và động lực khám phá', caution: 'dễ dàn trải mục tiêu hoặc bị cuốn theo mong muốn ngắn hạn' },
  'Cự Môn': { positive: 'khả năng phản biện, nghiên cứu sâu, diễn đạt có trọng lượng', caution: 'dễ vướng tranh luận, hiểu lầm ngôn từ nếu thiếu sự mềm mỏng' },
  'Thiên Tướng': { positive: 'tinh thần công bằng, giỏi điều phối, hỗ trợ và giữ uy tín tập thể', caution: 'dễ chịu ảnh hưởng bởi môi trường hoặc các cung giáp bên cạnh' },
  'Thiên Lương': { positive: 'điềm tĩnh, trọng đạo lý, có khuynh hướng che chở và cố vấn', caution: 'dễ ôm đồm trách nhiệm thay người khác hoặc bảo thủ theo nguyên tắc cũ' },
  'Thất Sát': { positive: 'dứt khoát, bản lĩnh đột phá, dám đối diện thử thách trực diện', caution: 'dễ nóng vội, chịu áp lực cô độc hoặc tạo biến động mạnh' },
  'Phá Quân': { positive: 'tư duy cải cách, dám phá bỏ khuôn cũ để tái cấu trúc', caution: 'dễ thay đổi đột ngột, tiêu hao nguồn lực nếu thiếu kế hoạch chuyển tiếp' },
};

export interface PalaceFullReport {
  palaceKey: PalaceKey;
  palaceName: string;
  branch: string;
  stem: string;
  statusLabel: 'Có căn cứ hỗ trợ' | 'Có yếu tố giới hạn' | 'Đan xen' | 'Phụ thuộc điều kiện' | 'Chưa đủ căn cứ';
  /** A–M Mandatory Sections (V2–V4 Backwards-Compatible) */
  sections: {
    A_overview: string;
    B_residentStars: string[];
    C_starCombinations: string;
    D_trineAnalysis: Array<{ palaceName: string; branch: string; summary: string }>;
    E_oppositeAnalysis: string;
    F_additionalRelations: string;
    G_favorablePoints: string[];
    H_cautionPoints: string[];
    I_logicalSynthesis: string;
    J_temporalContext: string;
    K_realLifeInterpretation: string;
    L_practicalAdvice: string[];
    M_classicalEvidence: {
      ruleIds: string[];
      factIds: string[];
      sourceNotes: string[];
      limitations: string[];
    };
  };
  /** V5 Section 11 Full A–N 14-Section Palace Specification + Section 10 8-Layer Reasoning */
  sectionsV5: {
    A_overview: string;
    B_majorStars: string[];
    C_auxiliaryStars: string[];
    D_starInteractions: StarInteractionFinding[];
    E_trinePalaces: Array<{ palaceName: string; branch: string; summary: string }>;
    F_oppositePalace: string;
    G_supplementaryRelations: string;
    H_patterns: Array<{ name: string; statusLabel: string; summary: string; ruleIds: string[] }>;
    I_favorablePoints: string[];
    J_cautionPoints: string[];
    K_temporalAnalysis: string;
    L_logicalSynthesis: string;
    M_realLifeInterpretation: string;
    N_classicalCitations: Array<{
      ruleId: string;
      source: string;
      originalFormula: string;
      meaningVi: string;
    }>;
  };
  eightLayerTrace: string[];
}

export interface ThanPalaceReport {
  thanPalaceKey: PalaceKey;
  thanPalaceName: string;
  branch: string;
  isMenhThanDongCung: boolean;
  menhThanRelation: string;
  developmentalFocus: string;
  starsSummary: string;
  temporalNote: string;
  ruleIds: string[];
  limitations: string[];
}

export interface CrossPalaceAxisReport {
  axisId: string;
  title: string;
  relationCategory: 'tam_phuong_tu_chinh' | 'thematic_group';
  relationNote: string;
  palaceKeys: PalaceKey[];
  palaceNames: string[];
  participatingStars: string[];
  perPalacePoints: Array<{ palaceName: string; summary: string }>;
  interPalaceSynthesis: string;
  supportingFactors: string[];
  conflictingFactors: string[];
  ruleIds: string[];
}

export interface FourTierChapter {
  chapterNumber: number;
  chapterId: string;
  title: string;
  relatedPalaces: PalaceKey[];
  /** Tầng 1 — Luận giải đời thực */
  tier1Practical: {
    overview: string;
    realLifeMeaning: string;
    favorablePoints: string[];
    cautionPoints: string[];
    actionSuggestions: string[];
  };
  /** Tầng 2 — Luận giải chuyên môn */
  tier2Technical: {
    starsAndCombinations: string;
    patternsAndTransformations: string;
    temporalFactors: string;
  };
  /** Tầng 3 — Luận giải liên cung */
  tier3InterPalace: {
    trineMechanism: string;
    oppositeMechanism: string;
    supplementaryLinks: string;
    crossPalaceLogic: string;
  };
  /** Tầng 4 — Evidence & Counter-evidence */
  tier4Evidence: {
    ruleIds: string[];
    factIds: string[];
    claimIds: string[];
    relationshipIds: string[];
    sourceCitations: string[];
    counterEvidence: string[];
    limitations: string[];
    scopeNote: string;
  };
}

/** Backwards-compatible alias */
export type ThreeTierChapter = FourTierChapter;

export interface HumanProfileDimension {
  index: number;
  title: string;
  summary: string;
  evidencePalaces: string[];
  ruleIds: string[];
}

export interface FullNatalInterpretationReport {
  reportId: string;
  chartId: string;
  chartVersion: string;
  engineVersion: string;
  schoolId: string;
  targetYear: number;
  generatedAt: string;
  part1Overview: {
    coreIdentity: string;
    menhCucSummary: string;
    menhThanSummary: string;
    dominantStars: string[];
    verifiedPatterns: PatternEvaluation[];
    keyAxesSummary: string;
    anchors: string[];
    watchouts: string[];
    activeMajorPeriodSummary: string;
  };
  part2HumanProfile: HumanProfileDimension[];
  part3TwelvePalaces: PalaceFullReport[];
  part3ThanPalace: ThanPalaceReport;
  part4Axes: CrossPalaceAxisReport[];
  part4Chapters: ThreeTierChapter[];
  part5Patterns: {
    qualified: PatternEvaluation[];
    partialOrConstrained: PatternEvaluation[];
  };
  part6Summary: {
    keyThemes: string[];
    consistentFindings: string[];
    conditionalFindings: string[];
    missingEvidenceNotes: string[];
    practicalPriorities: string[];
  };
}

function summarizePalaceStarsShort(p: PalaceData): string {
  const majors = p.stars
    .filter((s) => s.category === 'chinh_tinh')
    .map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}`);
  const trs = p.stars.flatMap((s) =>
    s.transformations.filter((t) => t.layer === 'natal').map((t) => `${t.type}/${s.name}`),
  );
  const base = majors.length > 0 ? majors.join(' – ') : 'Vô Chính Diệu';
  return trs.length > 0 ? `${base} [${trs.join(', ')}]` : base;
}

/**
 * Builds the mandatory A–M report for a single palace.
 */
export function buildSinglePalaceReport(chart: ZiWeiChart, palaceKey: PalaceKey): PalaceFullReport {
  const sub = extractPalaceSubgraph(chart, palaceKey);
  const p = sub.target;
  const domain = PALACE_DOMAIN_META[palaceKey];

  const majors = p.stars.filter((s) => s.category === 'chinh_tinh');
  const cats = p.stars.filter((s) => s.category === 'luc_cat' || s.category === 'loc_ma');
  const sats = p.stars.filter((s) => s.category === 'luc_sat');
  const keyPhuCat = p.stars.filter(
    (s) => s.category === 'phu_tinh' && s.nature === 'cat' && ['Đào Hoa', 'Hồng Loan', 'Thiên Hỷ', 'Long Trì', 'Phượng Các', 'Giải Thần', 'Ân Quang', 'Thiên Quý', 'Tam Thai', 'Bát Tọa', 'Quốc Ấn', 'Đường Phù', 'Thiên Quan', 'Thiên Phúc', 'Thiên Trù', 'Thiên Y', 'Thiên Giải', 'Địa Giải'].includes(s.name),
  );
  const keyPhuHung = p.stars.filter(
    (s) => s.category === 'phu_tinh' && s.nature === 'hung' && ['Thiên Hình', 'Thiên Riêu', 'Thiên Không', 'Cô Thần', 'Quả Tú', 'Thiên Khốc', 'Thiên Hư', 'Kiếp Sát', 'Lưu Hà', 'Thiên La', 'Địa Võng'].includes(s.name),
  );
  const trangSinhStar = p.stars.find((s) => s.category === 'trang_sinh');
  const thaiTueStar = p.stars.find((s) => s.category === 'thai_tue');
  const natalTrs = p.stars.flatMap((s) =>
    s.transformations.filter((t) => t.layer === 'natal').map((t) => ({ star: s.name, ...t })),
  );
  const decadeTrs = p.stars.flatMap((s) =>
    s.transformations.filter((t) => t.layer === 'major_period').map((t) => ({ star: s.name, ...t })),
  );
  const annualTrs = p.stars.flatMap((s) =>
    s.transformations.filter((t) => t.layer === 'annual').map((t) => ({ star: s.name, ...t })),
  );

  const interactions = evaluatePalaceStarInteractions(chart, palaceKey);

  const B_majorStars: string[] = [];
  const C_auxiliaryStars: string[] = [];
  const B_residentStars: string[] = [];

  if (majors.length > 0) {
    for (const s of majors) {
      const ctxKn = getContextualStarMeaning(s.name, palaceKey, s.brightness);
      const brightNote = s.brightness ? ` (${s.brightness})` : '';
      const line = ctxKn
        ? `${s.name} (${ctxKn.entry.nameZh} · hành ${s.element}${brightNote}): ${ctxKn.palaceMeaning} ${ctxKn.brightnessNote}`
        : `${s.name} (hành ${s.element}${brightNote}): ${STAR_MEANING_BRIEF[s.name]?.positive ?? ''}`;
      B_majorStars.push(line);
      B_residentStars.push(line);
    }
  } else {
    const borrowed = p.borrowedMajorStars ?? [];
    const vcdLine =
      `Cung ${p.palaceName} ở thế Vô Chính Diệu (0 chính tinh tọa thủ trực tiếp). ` +
      (borrowed.length > 0
        ? `Xét lực xung chiếu tham khảo từ đối cung ${sub.opposite.palaceName} (${sub.opposite.branch}): ${borrowed.map((b) => `${b.name} (${b.nameZh}${b.brightness ? `, ${b.brightness}` : ''})`).join(', ')} — lưu ý đây là sao chiếu mượn tham chiếu, không đồng nhất với chính tinh tọa thủ.`
        : `Đối cung ${sub.opposite.palaceName} cũng Vô Chính Diệu, cần dựa vào hệ sao Tam hợp và Tuần/Triệt.`);
    B_majorStars.push(vcdLine);
    B_residentStars.push(vcdLine);
  }

  if (cats.length > 0 || keyPhuCat.length > 0) {
    const names = [...cats, ...keyPhuCat].map((s) => `${s.name}${s.brightness ? `(${s.brightness})` : ''}`).join(', ');
    const auxGood = `Nhóm Cát tinh & Quý tinh tọa thủ (${names}): bổ trợ quý nhân, học thuật, uy tín và khả năng điều hòa trong lĩnh vực ${p.palaceName}.`;
    C_auxiliaryStars.push(auxGood);
    B_residentStars.push(auxGood);
  }
  if (sats.length > 0 || keyPhuHung.length > 0) {
    const names = [...sats, ...keyPhuHung].map((s) => `${s.name}${s.brightness ? `(${s.brightness})` : ''}`).join(', ');
    const auxBad = `Nhóm Sát / Hình / Hao tinh tọa thủ (${names}): tạo áp lực thử thách, đòi hỏi kỷ luật kiểm soát rủi ro và tránh nóng vội trong lĩnh vực ${p.palaceName}.`;
    C_auxiliaryStars.push(auxBad);
    B_residentStars.push(auxBad);
  }
  if (trangSinhStar || thaiTueStar) {
    C_auxiliaryStars.push(
      `Vòng vận hành nền tại cung: ${[thaiTueStar ? `Vòng Thái Tuế có ${thaiTueStar.name}` : '', trangSinhStar ? `Vòng Tràng Sinh ở trạng thái ${trangSinhStar.name}` : ''].filter(Boolean).join('; ')}.`,
    );
  }

  const C_starCombinations =
    interactions.length > 0
      ? interactions.map((it) => `[${it.name}] ${it.explanation}`).join(' ')
      : majors.length >= 2
        ? `Tổ hợp đồng cung ${majors.map((s) => s.name).join(' – ')} tạo tương tác song hành tại ${p.branch}.`
        : majors.length === 1
          ? `${majors[0].name} độc tọa tại ${p.branch} (${majors[0].brightness ?? 'B'}), chịu ảnh hưởng trực tiếp từ Tam phương tứ chính.`
          : `Cấu trúc Vô Chính Diệu ${p.hasTuan || p.hasTriet ? 'có Tuần/Triệt điều tiết' : 'nhạy cảm cao với sao hội chiếu'}.`;

  const D_trineAnalysis = sub.trines.map((tr) => ({
    palaceName: tr.palaceName,
    branch: tr.branch,
    summary: `Cung ${tr.palaceName} (${tr.stem} ${tr.branch}) có ${summarizePalaceStarsShort(tr)} — tạo thế tam hợp cộng hưởng trực tiếp với cung ${p.palaceName}.`,
  }));

  const E_oppositeAnalysis = `Đối cung ${sub.opposite.palaceName} (${sub.opposite.stem} ${sub.opposite.branch}) có ${summarizePalaceStarsShort(sub.opposite)}. Đây là quan hệ xung chiếu (đối diện trực tiếp, khác với tam hợp), phản ánh lực tác động từ lĩnh vực ${sub.opposite.palaceName} lên ${p.palaceName}.`;

  const F_additionalRelations = [
    `Nhị hợp với cung ${sub.sixHarmony.palaceName} (${sub.sixHarmony.branch} — ${summarizePalaceStarsShort(sub.sixHarmony)}).`,
    `Giáp hai cung ${sub.flanking[0].palaceName} (${sub.flanking[0].branch}) và ${sub.flanking[1].palaceName} (${sub.flanking[1].branch}).`,
    natalTrs.length > 0
      ? `Tứ Hóa bản mệnh tại cung: ${natalTrs.map((t) => `${t.type} nhập ${t.star}`).join(', ')}.`
      : 'Không có Tứ Hóa bản mệnh trực tiếp tọa thủ tại cung.',
  ].join(' ');

  const G_favorablePoints: string[] = [];
  const H_cautionPoints: string[] = [];

  for (const s of majors) {
    if (s.brightness === 'M' || s.brightness === 'V' || s.brightness === 'Đ') {
      G_favorablePoints.push(`${s.name} ở thế ${s.brightness} (sáng/đắc vị tại ${p.branch}).`);
    } else if (s.brightness === 'H') {
      H_cautionPoints.push(`${s.name} ở trạng thái Hãm địa tại ${p.branch}, cần nhiều nỗ lực bền bỉ hơn.`);
    }
  }
  if (cats.length > 0) {
    G_favorablePoints.push(`Có nhóm cát tinh / Lộc Mã tọa thủ: ${cats.map((s) => s.name).join(', ')}.`);
  }
  for (const t of natalTrs) {
    if (t.type === 'Hóa Kỵ') {
      H_cautionPoints.push(`Hóa Kỵ bản mệnh gắn với ${t.star}: dễ phát sinh bận tâm, vướng mắc hoặc đòi hỏi sự cẩn trọng cao.`);
    } else {
      G_favorablePoints.push(`${t.type} bản mệnh gắn với ${t.star}: tăng động lực thuận lợi tại cung ${p.palaceName}.`);
    }
  }
  if (sats.length > 0) {
    H_cautionPoints.push(`Sát tinh tọa thủ (${sats.map((s) => s.name).join(', ')}): tăng áp lực hoặc biến động bất ngờ.`);
  }
  if (p.hasTuan) {
    H_cautionPoints.push('Tuần Trung Không Vong án ngữ: làm chậm nhịp khởi phát hoặc chuyển hóa trạng thái sao tùy bản chất cung.');
  }
  if (p.hasTriet) {
    H_cautionPoints.push('Triệt Lộ Không Vong án ngữ: tạo độ cản trở ban đầu hoặc ngắt nhịp, cần xét cụ thể theo độ sáng chính tinh.');
  }
  if (G_favorablePoints.length === 0) {
    G_favorablePoints.push(`Có thể tận dụng lực hỗ trợ gián tiếp từ tam hợp (${sub.trines[0].palaceName}, ${sub.trines[1].palaceName}) và đối cung ${sub.opposite.palaceName}.`);
  }
  if (H_cautionPoints.length === 0) {
    H_cautionPoints.push('Nội tại cung ít sát tinh trực diện, nhưng vẫn cần theo dõi sát tinh hội chiếu trong từng Đại Hạn và Lưu Niên.');
  }

  const isActiveMajor = chart.annualLayer.activeMajorPeriod?.palaceKey === p.palaceKey;
  const isLuuThaiTue = chart.annualLayer.luuThaiTueBranchIdx === p.branchIdx;
  const lm = p.layeredMeta;
  const zodiacCsNote = describeZodiacChangShengSynergy(
    p.palaceKey,
    p.branch,
    lm.changShengStage.name,
  ).replace(/\*\*/g, '').replace(/\*/g, '');
  const J_temporalContext = [
    `Chồng cung 4 tầng: ${lm.layeredPalaceSummary}.`,
    `Bản mệnh (bất biến): Đại Hạn đi qua cung ${p.palaceName} ở giai đoạn ${p.majorPeriodStartAge}–${p.majorPeriodEndAge} tuổi âm.`,
    isActiveMajor
      ? `Năm ${chart.annualLayer.targetYear} (${chart.annualLayer.lunarAge} tuổi âm): ĐANG nằm trong Đại Hạn cung ${p.palaceName} (${lm.majorPeriodPalaceName}).`
      : `Đang vận hành ${lm.activeMajorPeriodName} → cung này đóng vai trò ${lm.majorPeriodPalaceName}.`,
    isLuuThaiTue
      ? `Lưu Thái Tuế năm ${chart.annualLayer.targetYear} (${chart.annualLayer.yearPillar.label}) nhập trực tiếp cung ${p.palaceName} (${lm.annualPalaceName}).`
      : `Lưu Niên năm ${chart.annualLayer.targetYear} (${chart.annualLayer.yearPillar.label}): cung này đóng vai trò ${lm.annualPalaceName} (Lưu Thái Tuế tại cung ${chart.annualLayer.luuThaiTuePalaceName}).`,
    `Tiểu Vận: Chi ${lm.minorLimitBranch} (${lm.minorLimitPalaceName}${lm.isCurrentMinorLimit ? ` — Cung Tiểu Vận năm ${lm.viewYear}` : ''}); Lưu Nguyệt: Tháng ${lm.lunarMonthNumber} ÂL (${lm.lunarMonthStemBranch} · ${lm.monthlyPalaceName}${lm.isSelectedLunarMonth ? ' — Tháng đang xem hạn' : ''}).`,
    decadeTrs.length > 0
      ? `Tứ Hóa Đại Hạn hiện hành kích hoạt tại cung: ${decadeTrs.map((t) => `ĐH.${t.type} (${t.star})`).join(', ')}.`
      : '',
    annualTrs.length > 0
      ? `Lưu Tứ Hóa năm ${chart.annualLayer.targetYear} kích hoạt tại cung: ${annualTrs.map((t) => `LN.${t.type} (${t.star})`).join(', ')}.`
      : '',
  ]
    .filter(Boolean)
    .join(' ');

  const claim = sub.claims[0];
  const I_logicalSynthesis = `${claim.statement} Tổng hợp giữa ${G_favorablePoints.length} điểm nâng đỡ và ${H_cautionPoints.length} yếu tố cần lưu tâm cho thấy trạng thái luận giải của cung ở mức "${claim.statusLabel}".`;

  const K_realLifeInterpretation = `${domain.practicalFocus} ${zodiacCsNote} Với cấu trúc ${summarizePalaceStarsShort(p)}, mệnh chủ nên chú trọng phát huy điểm mạnh có sẵn và chủ động quản trị những điểm dễ tạo áp lực thay vì phản ứng bị động.`;

  const L_practicalAdvice = [
    domain.healthyAdvice,
    `Khi bước vào Đại Hạn ${p.majorPeriodStartAge}–${p.majorPeriodEndAge} tuổi hoặc các năm có Lưu Niên kích hoạt cung ${p.palaceName}, nên rà soát lại kế hoạch thực tế liên quan đến lĩnh vực này.`,
  ];

  const factIds = p.stars.map((s) => s.id);
  const ruleIds = Array.from(
    new Set([
      ...p.stars.map((s) => s.ruleId),
      ...sub.relevantEdges.map((e) => e.ruleId),
      ...interactions.map((it) => it.ruleId),
    ]),
  );

  const relatedPatterns = chart.patterns
    .filter((pat) => pat.relatedPalaces.includes(p.palaceName))
    .map((pat) => ({
      name: pat.name,
      statusLabel: pat.statusLabel,
      summary: pat.summary,
      ruleIds: pat.ruleIds,
    }));

  const A_overviewText = `Cung ${p.palaceName} đóng tại ${p.stem} ${p.branch} (hành ${p.element} · ${lm.zodiacLabel} · ${lm.branchGroupLabel} · đất ${lm.changShengStage.name}${p.isThan ? ', có cung Thân đồng cư' : ''}${p.isVoChinhDieu ? ', Vô Chính Diệu' : ''}). Vai trò truyền thống: ${domain.role}`;

  const classicalCitations = [
    {
      ruleId: 'ZW_TAM_PHUONG_TU_CHINH',
      source: 'Tử Vi Đẩu Số Tân Biên — Vân Đằng Thái Thứ Lang',
      originalFormula: '論命必先觀本宮，次察三方四正吉凶星曜交會',
      meaningVi: 'Luận mỗi cung trước xét sao tọa thủ bản cung, sau xét Tam phương tứ chính cát hung hội hợp.',
    },
    ...(p.isVoChinhDieu
      ? [
          {
            ruleId: 'ZW_VO_CHINH_DIEU',
            source: 'Tử Vi Đẩu Số Tân Biên — Luận Cung Vô Chính Diệu',
            originalFormula: '無正曜之宮，借對宮正曜參看，得旬截守照反為穩固',
            meaningVi: 'Cung không có chính tinh thì tham khảo lực xung chiếu của chính tinh đối cung; gặp Tuần/Triệt điều tiết đúng chỗ giúp giữ thế ổn định hơn.',
          },
        ]
      : []),
    ...interactions.slice(0, 2).map((it) => ({
      ruleId: it.ruleId,
      source: it.source,
      originalFormula: it.conditions,
      meaningVi: it.explanation,
    })),
  ];

  const eightLayerTrace = [
    `Tầng 1 (Sao tọa thủ): ${B_majorStars[0]}`,
    `Tầng 2 (Tổ hợp sao tại cung): ${C_starCombinations}`,
    `Tầng 3 (Tam phương tứ chính): Tam hợp ${D_trineAnalysis.map((d) => `${d.palaceName}@${d.branch}`).join(' & ')}; Xung chiếu ${sub.opposite.palaceName}@${sub.opposite.branch}.`,
    `Tầng 4 (Quan hệ bổ sung): ${F_additionalRelations}`,
    `Tầng 5 (Tứ Hóa, Tuần/Triệt & Cách cục): ${relatedPatterns.map((rp) => `${rp.name} [${rp.statusLabel}]`).join('; ') || 'Không có cách cục riêng biệt đóng trực tiếp; xét lực Tứ Hóa/Tuần Triệt nội tại.'}`,
    `Tầng 6 (Bản mệnh × Vận hạn): ${J_temporalContext}`,
    `Tầng 7 (Đối chiếu Bát Tự): Xét độc lập với Tứ Trụ Tiết Khí (không đồng nhất Ngũ Hành cung ${p.element} với Nhật Chủ Bát Tự).`,
    `Tầng 8 (Tổng hợp luận điểm & giới hạn): ${I_logicalSynthesis} Giới hạn: ${domain.guardrailNote}`,
  ];

  return {
    palaceKey,
    palaceName: p.palaceName,
    branch: p.branch,
    stem: p.stem,
    statusLabel: claim.statusLabel,
    sections: {
      A_overview: A_overviewText,
      B_residentStars,
      C_starCombinations,
      D_trineAnalysis,
      E_oppositeAnalysis,
      F_additionalRelations,
      G_favorablePoints,
      H_cautionPoints,
      I_logicalSynthesis,
      J_temporalContext,
      K_realLifeInterpretation,
      L_practicalAdvice,
      M_classicalEvidence: {
        ruleIds,
        factIds,
        sourceNotes: [
          `Rule Profile: ${chart.ruleProfile.name} (${chart.ruleProfile.schoolId} v${chart.ruleProfile.version})`,
          'Phân tích cấu trúc dựa trên vị trí 108 sao, độ sáng, ma trận tương tác sao và đồ thị Tam phương tứ chính đã kiểm định.',
        ],
        limitations: [domain.guardrailNote, ...claim.limitations],
      },
    },
    sectionsV5: {
      A_overview: A_overviewText,
      B_majorStars,
      C_auxiliaryStars,
      D_starInteractions: interactions,
      E_trinePalaces: D_trineAnalysis,
      F_oppositePalace: E_oppositeAnalysis,
      G_supplementaryRelations: F_additionalRelations,
      H_patterns: relatedPatterns,
      I_favorablePoints: G_favorablePoints,
      J_cautionPoints: H_cautionPoints,
      K_temporalAnalysis: J_temporalContext,
      L_logicalSynthesis: I_logicalSynthesis,
      M_realLifeInterpretation: `${K_realLifeInterpretation} ${L_practicalAdvice.join(' ')}`,
      N_classicalCitations: classicalCitations,
    },
    eightLayerTrace,
  };
}

export function buildThanPalaceReport(chart: ZiWeiChart): ThanPalaceReport {
  const thanPalace = chart.palaces.find((p) => p.isThan)!;
  const menhPalace = chart.palaces.find((p) => p.isMenh)!;
  const isSame = thanPalace.palaceKey === menhPalace.palaceKey;

  const focusMap: Partial<Record<PalaceKey, string>> = {
    menh: 'Mệnh Thân đồng cung: lập trường nhất quán, xu hướng tự quyết mạnh và ít đổi hệ giá trị cốt lõi theo thời gian.',
    phuc_duc: 'Thân cư Phúc Đức: càng trưởng thành càng coi trọng chiều sâu tinh thần, nếp nhà và chất lượng đời sống nội tâm.',
    quan_loc: 'Thân cư Quan Lộc: trọng tâm hành động và bản sắc cá nhân gắn chặt với sự nghiệp, chuyên môn và trách nhiệm công việc.',
    thien_di: 'Thân cư Thiên Di: xu hướng phát triển mạnh thông qua môi trường bên ngoài, giao tiếp xã hội hoặc thay đổi không gian sống.',
    tai_bach: 'Thân cư Tài Bạch: trọng tâm thực tế hướng mạnh đến khả năng tự chủ nguồn lực và quản lý tài chính.',
    phu_the: 'Thân cư Phu Thê: đời sống tình cảm, gia đình và sự đồng hành với bạn đời có sức ảnh hưởng lớn đến lựa chọn sống.',
  };

  return {
    thanPalaceKey: thanPalace.palaceKey,
    thanPalaceName: thanPalace.palaceName,
    branch: thanPalace.branch,
    isMenhThanDongCung: isSame,
    menhThanRelation: isSame
      ? `Mệnh và Thân cùng đóng tại cung Mệnh (${menhPalace.branch}), tạo sự thống nhất cao giữa bản tính ban đầu và hành động dài hạn.`
      : `Mệnh tại ${menhPalace.branch} thể hiện khí chất nền tảng; Thân cư cung ${thanPalace.palaceName} (${thanPalace.branch}) thể hiện khuynh hướng trọng tâm thực hành và trưởng thành dần qua các giai đoạn Đại Hạn.`,
    developmentalFocus:
      focusMap[thanPalace.palaceKey] ??
      `Thân cư cung ${thanPalace.palaceName}, gắn liền trọng tâm hành động với lĩnh vực này.`,
    starsSummary: `Tại cung có Thân (${thanPalace.palaceName} – ${thanPalace.branch}): ${summarizePalaceStarsShort(thanPalace)}.`,
    temporalNote: `Theo truyền thống Nam Phái, ảnh hưởng của cung Thân bộc lộ rõ dần theo tiến trình trưởng thành và các Đại Hạn trung niên trở về sau (không ấn định cứng một mốc tuổi tuyệt đối như đúng tròn 30 tuổi cho mọi lá số).`,
    ruleIds: ['ZW_AN_MENH_THAN', 'NAM_PHAI_THAN_CU_CUNG'],
    limitations: [
      'Cung Thân bổ sung góc nhìn về khuynh hướng hành động dài hạn, không thay thế phân tích cung Mệnh và Đại Hạn.',
    ],
  };
}

/**
 * Builds the 4 structural Tam Phương Tứ Chính axes + 4 thematic cross-palace axes (Section 14).
 */
export function buildCrossPalaceAxes(chart: ZiWeiChart): CrossPalaceAxisReport[] {
  const byKey = new Map(chart.palaces.map((p) => [p.palaceKey, p]));

  const configs: Array<{
    axisId: string;
    title: string;
    relationCategory: 'tam_phuong_tu_chinh' | 'thematic_group';
    relationNote: string;
    palaceKeys: PalaceKey[];
    ruleIds: string[];
  }> = [
    {
      axisId: 'axis_menh_tai_quan_di',
      title: 'Trục 1 — Mệnh · Tài Bạch · Quan Lộc · Thiên Di',
      relationCategory: 'tam_phuong_tu_chinh',
      relationNote: 'Quan hệ Tam phương tứ chính chuẩn (Mệnh – Tài – Quan tam hợp, Thiên Di xung chiếu Mệnh).',
      palaceKeys: ['menh', 'tai_bach', 'quan_loc', 'thien_di'],
      ruleIds: ['REL_TAM_HOP', 'REL_XUNG_CHIEU'],
    },
    {
      axisId: 'axis_phu_phuc_di_quan',
      title: 'Trục 2 — Phu Thê · Phúc Đức · Thiên Di · Quan Lộc',
      relationCategory: 'tam_phuong_tu_chinh',
      relationNote: 'Quan hệ Tam phương tứ chính chuẩn (Phu Thê – Phúc Đức – Thiên Di tam hợp, Quan Lộc xung chiếu Phu Thê).',
      palaceKeys: ['phu_the', 'phuc_duc', 'thien_di', 'quan_loc'],
      ruleIds: ['REL_TAM_HOP', 'REL_XUNG_CHIEU'],
    },
    {
      axisId: 'axis_huynh_dien_tat_no',
      title: 'Trục 3 — Huynh Đệ · Điền Trạch · Tật Ách · Nô Bộc',
      relationCategory: 'tam_phuong_tu_chinh',
      relationNote: 'Quan hệ Tam phương tứ chính chuẩn (Huynh Đệ – Điền Trạch – Tật Ách tam hợp, Nô Bộc xung chiếu Huynh Đệ).',
      palaceKeys: ['huynh_de', 'dien_trach', 'tat_ach', 'no_boc'],
      ruleIds: ['REL_TAM_HOP', 'REL_XUNG_CHIEU'],
    },
    {
      axisId: 'axis_phu_mau_tu_no_tat',
      title: 'Trục 4 — Phụ Mẫu · Tử Tức · Nô Bộc · Tật Ách',
      relationCategory: 'tam_phuong_tu_chinh',
      relationNote: 'Quan hệ Tam phương tứ chính chuẩn (Phụ Mẫu – Tử Tức – Nô Bộc tam hợp, Tật Ách xung chiếu Phụ Mẫu).',
      palaceKeys: ['phu_mau', 'tu_tuc', 'no_boc', 'tat_ach'],
      ruleIds: ['REL_TAM_HOP', 'REL_XUNG_CHIEU'],
    },
    {
      axisId: 'theme_menh_than_phuc',
      title: 'Trục chủ đề — Mệnh · Thân · Phúc Đức',
      relationCategory: 'thematic_group',
      relationNote: 'Nhóm liên hệ theo chủ đề nội tâm – cốt cách (không đồng nhất là tam hợp hình học).',
      palaceKeys: ['menh', chart.thanCuPalaceKey, 'phuc_duc'],
      ruleIds: ['THEMATIC_AXIS_MTP'],
    },
    {
      axisId: 'theme_quan_tai_dien',
      title: 'Trục chủ đề — Quan Lộc · Tài Bạch · Điền Trạch',
      relationCategory: 'thematic_group',
      relationNote: 'Nhóm liên hệ theo chủ đề dòng thu nhập và tích lũy tài sản (Quan – Tài là tam hợp; Điền Trạch là liên hệ chủ đề).',
      palaceKeys: ['quan_loc', 'tai_bach', 'dien_trach'],
      ruleIds: ['THEMATIC_AXIS_QTD'],
    },
    {
      axisId: 'theme_phu_tu_dien',
      title: 'Trục chủ đề — Phu Thê · Tử Tức · Điền Trạch',
      relationCategory: 'thematic_group',
      relationNote: 'Nhóm liên hệ theo chủ đề đời sống gia đình và tổ ấm (liên hệ chủ đề, không phải tam hợp).',
      palaceKeys: ['phu_the', 'tu_tuc', 'dien_trach'],
      ruleIds: ['THEMATIC_AXIS_PTD'],
    },
    {
      axisId: 'theme_menh_phumau_huynhde',
      title: 'Trục chủ đề — Mệnh · Phụ Mẫu · Huynh Đệ',
      relationCategory: 'thematic_group',
      relationNote: 'Nhóm liên hệ theo chủ đề nền tảng gia đình gốc (Phụ Mẫu & Huynh Đệ là hai cung giáp Mệnh).',
      palaceKeys: ['menh', 'phu_mau', 'huynh_de'],
      ruleIds: ['REL_GIAP_CUNG', 'THEMATIC_AXIS_MPH'],
    },
  ];

  return configs.map((cfg) => {
    const uniqueKeys = Array.from(new Set(cfg.palaceKeys));
    const palaces = uniqueKeys.map((k) => byKey.get(k)!).filter(Boolean);
    const stars = Array.from(
      new Set(
        palaces.flatMap((p) =>
          p.stars.filter((s) => s.category === 'chinh_tinh').map((s) => s.name),
        ),
      ),
    );
    const supporting = palaces.flatMap((p) =>
      p.stars
        .filter((s) => s.category === 'luc_cat' || s.category === 'loc_ma')
        .map((s) => `${s.name} (${p.palaceName})`),
    );
    const conflicting = palaces.flatMap((p) =>
      p.stars.filter((s) => s.category === 'luc_sat').map((s) => `${s.name} (${p.palaceName})`),
    );

    return {
      axisId: cfg.axisId,
      title: cfg.title,
      relationCategory: cfg.relationCategory,
      relationNote: cfg.relationNote,
      palaceKeys: uniqueKeys,
      palaceNames: palaces.map((p) => p.palaceName),
      participatingStars: stars,
      perPalacePoints: palaces.map((p) => ({
        palaceName: p.palaceName,
        summary: `${p.palaceName} (${p.branch}): ${summarizePalaceStarsShort(p)}`,
      })),
      interPalaceSynthesis: `Trục ${palaces.map((p) => p.palaceName).join(' – ')} kết nối nhóm chính tinh ${stars.join(', ') || 'Vô Chính Diệu'}. ${supporting.length > 0 ? `Yếu tố nâng đỡ tập trung qua ${supporting.slice(0, 4).join(', ')}.` : ''} ${conflicting.length > 0 ? `Cần cân bằng áp lực từ ${conflicting.slice(0, 4).join(', ')}.` : ''}`.trim(),
      supportingFactors: supporting,
      conflictingFactors: conflicting,
      ruleIds: cfg.ruleIds,
    };
  });
}

/**
 * Builds all 12 thematic chapters with mandatory 4-tier layout (V3 Section 17):
 * Tier 1: Đời thực | Tier 2: Chuyên môn | Tier 3: Liên cung | Tier 4: Evidence & Counter-evidence.
 */
export function buildTwelveChapters(
  chart: ZiWeiChart,
  palaceReports: PalaceFullReport[],
  thanReport: ThanPalaceReport,
  baziNarrative?: string,
): FourTierChapter[] {
  const byKey = new Map(palaceReports.map((r) => [r.palaceKey, r]));

  const makeChapter = (params: {
    num: number;
    id: string;
    title: string;
    palaces: PalaceKey[];
    overview: string;
    realLife: string;
    crossLogic: string;
    extraAdvice?: string[];
    extraTemporal?: string;
    scopeNote?: string;
  }): FourTierChapter => {
    const reps = params.palaces.map((k) => byKey.get(k)!).filter(Boolean);
    const favs = reps.flatMap((r) => r.sections.G_favorablePoints.slice(0, 2));
    const cautions = reps.flatMap((r) => r.sections.H_cautionPoints.slice(0, 2));
    const rules = Array.from(new Set(reps.flatMap((r) => r.sections.M_classicalEvidence.ruleIds)));
    const facts = Array.from(new Set(reps.flatMap((r) => r.sections.M_classicalEvidence.factIds))).slice(0, 14);
    const relIds = Array.from(
      new Set(
        params.palaces.flatMap((k) =>
          chart.graph.edges
            .filter((e) => e.source === `palace:${k}` || e.target === `palace:${k}`)
            .slice(0, 4)
            .map((e) => e.id),
        ),
      ),
    );

    return {
      chapterNumber: params.num,
      chapterId: params.id,
      title: params.title,
      relatedPalaces: params.palaces,
      tier1Practical: {
        overview: params.overview,
        realLifeMeaning: params.realLife,
        favorablePoints: favs,
        cautionPoints: cautions,
        actionSuggestions: [
          ...reps.slice(0, 2).map((r) => r.sections.L_practicalAdvice[0]),
          ...(params.extraAdvice ?? []),
        ],
      },
      tier2Technical: {
        starsAndCombinations: reps
          .map((r) => `${r.palaceName} (${r.branch}): ${r.sections.C_starCombinations}`)
          .join(' '),
        patternsAndTransformations:
          chart.patterns.length > 0
            ? chart.patterns.map((pt) => `${pt.name} (${pt.statusLabel})`).join('; ')
            : 'Chưa ghi nhận cách cục tổng hợp đủ điều kiện chuẩn trong bộ rule hiện hành.',
        temporalFactors:
          params.extraTemporal ??
          `Năm luận giải ${chart.annualLayer.targetYear} (${chart.annualLayer.yearPillar.label}), Đại Hạn hiện tại tại cung ${chart.annualLayer.activeMajorPeriod?.palaceName ?? 'chưa xác định'}.`,
      },
      tier3InterPalace: {
        trineMechanism: reps
          .slice(0, 2)
          .map((r) => `${r.palaceName}: ${r.sections.D_trineAnalysis.map((t) => `${t.palaceName}(${t.branch})`).join(' & ')}`)
          .join(' | '),
        oppositeMechanism: reps
          .slice(0, 2)
          .map((r) => r.sections.E_oppositeAnalysis)
          .join(' '),
        supplementaryLinks: reps
          .slice(0, 2)
          .map((r) => `${r.palaceName}: ${r.sections.F_additionalRelations}`)
          .join(' '),
        crossPalaceLogic: params.crossLogic,
      },
      tier4Evidence: {
        ruleIds: rules,
        factIds: facts,
        claimIds: reps.map((r) => `claim:${r.palaceKey}:structure`),
        relationshipIds: relIds,
        sourceCitations: [
          `Rule Profile: ${chart.ruleProfile.name} (${chart.ruleProfile.schoolId})`,
          'Truy vết trực tiếp từ Canonical ChartIR & Relationship Graph.',
        ],
        counterEvidence: cautions,
        limitations: Array.from(
          new Set(reps.flatMap((r) => r.sections.M_classicalEvidence.limitations)),
        ).slice(0, 4),
        scopeNote:
          params.scopeNote ??
          'Chương tổng hợp đa cung từ dữ liệu bản mệnh và vận hạn đang chọn; không thay thế quyết định chuyên môn.',
      },
    };
  };

  return [
    makeChapter({
      num: 1,
      id: 'ch01_tong_quan_ban_menh_cuc',
      title: 'Chương 1 — Tổng quan Bản Mệnh và Ngũ Hành Cục',
      palaces: ['menh'],
      overview: `Bản mệnh ${chart.banMenh.name} (${chart.yinYangGender}), ${chart.cuc.name}. ${chart.menhCucRelation}`,
      realLife: `Mối tương quan Mệnh – Cục phản ánh độ thuận tự nhiên giữa khí chất nội tại và nhịp hoàn cảnh; Mệnh Chủ ${chart.menhChu} và Thân Chủ ${chart.thanChu} bổ sung trục hành động nền.`,
      crossLogic: 'Cung Mệnh làm gốc, đối chiếu lực hỗ trợ từ Tài Bạch – Quan Lộc (tam hợp) và Thiên Di (xung chiếu).',
    }),
    makeChapter({
      num: 2,
      id: 'ch02_menh_than_tinh_cach_noi_tam',
      title: 'Chương 2 — Mệnh, Thân, Tính cách và Nội tâm',
      palaces: ['menh', chart.thanCuPalaceKey, 'phuc_duc'],
      overview: `${thanReport.menhThanRelation} Kết hợp cung Phúc Đức (${byKey.get('phuc_duc')?.branch}) cho thấy cấu trúc nội tâm và hệ giá trị cốt lõi.`,
      realLife: `${thanReport.developmentalFocus} Hiểu rõ độ lệch giữa khí chất Mệnh và hành động tại Thân giúp giảm xung đột nội tâm.`,
      crossLogic: 'Mệnh biểu hiện xu hướng bẩm sinh, Thân biểu hiện trọng tâm thực hành dần rõ qua Đại Hạn, còn Phúc Đức điều tiết chiều sâu tinh thần.',
    }),
    makeChapter({
      num: 3,
      id: 'ch03_cong_danh_nghe_nghiep',
      title: 'Chương 3 — Công danh, Nghề nghiệp và Chuyên môn',
      palaces: ['quan_loc', 'menh', 'tai_bach'],
      overview: `Cung Quan Lộc (${byKey.get('quan_loc')?.branch}) tọa trên trục tam hợp Mệnh – Tài – Quan, xung chiếu trực tiếp cung Phu Thê.`,
      realLife: `${chart.input.personalContext?.occupation ? `Trong bối cảnh nghề nghiệp hiện tại (${chart.input.personalContext.occupation}), ` : ''}nên gắn lựa chọn vai trò (chuyên gia hay quản lý) với cấu trúc sao tọa thủ và hội chiếu tại Quan Lộc.`,
      crossLogic: 'Không luận Quan Lộc tách rời: Mệnh quyết định năng lực nền, Tài Bạch thể hiện hiệu quả chuyển hóa thành nguồn lực, Phu Thê xung chiếu cho thấy tác động qua lại với gia đạo.',
    }),
    makeChapter({
      num: 4,
      id: 'ch04_tai_chinh_thu_nhap_tich_luy',
      title: 'Chương 4 — Tài chính, Thu nhập và Tích lũy',
      palaces: ['tai_bach', 'phuc_duc', 'quan_loc'],
      overview: `Cung Tài Bạch (${byKey.get('tai_bach')?.branch}) đối xung Phúc Đức và tam hợp với Mệnh – Quan Lộc.`,
      realLife: 'Dòng tiền bền vững đòi hỏi sự đồng bộ giữa năng lực nghề nghiệp (Quan Lộc), kỷ luật chi tiêu (Tài Bạch) và độ bình tĩnh nội tâm (Phúc Đức).',
      crossLogic: 'Tài Bạch xung chiếu Phúc Đức: trạng thái tinh thần và hệ giá trị chi phối trực tiếp thói quen sử dụng tiền bạc.',
    }),
    makeChapter({
      num: 5,
      id: 'ch05_tinh_duyen_hon_nhan',
      title: 'Chương 5 — Tình duyên, Hôn nhân và Đời sống Lứa đôi',
      palaces: ['phu_the', 'phuc_duc', 'thien_di'],
      overview: `Cung Phu Thê (${byKey.get('phu_the')?.branch}) nằm trong tam hợp Phúc Đức – Thiên Di và xung chiếu cung Quan Lộc.`,
      realLife: 'Cách giao tiếp, ranh giới cảm xúc và cân bằng giữa sự nghiệp với bạn đời quyết định chất lượng đồng hành dài hạn.',
      crossLogic: 'Phu Thê xung chiếu Quan Lộc: áp lực công việc dễ phản xạ vào quan hệ tình cảm và ngược lại; Phúc Đức là điểm tựa tinh thần giúp hóa giải ma sát.',
    }),
    makeChapter({
      num: 6,
      id: 'ch06_cha_me_anh_em_con_cai',
      title: 'Chương 6 — Cha mẹ, Anh chị em và Con cái',
      palaces: ['phu_mau', 'huynh_de', 'tu_tuc'],
      overview: `Tổng hợp 3 cung quan hệ huyết thống gần: Phụ Mẫu (${byKey.get('phu_mau')?.branch}), Huynh Đệ (${byKey.get('huynh_de')?.branch}) và Tử Tức (${byKey.get('tu_tuc')?.branch}).`,
      realLife: 'Phụ Mẫu và Huynh Đệ giáp hai bên cung Mệnh phản ánh ảnh hưởng từ môi trường gia đình gốc; Tử Tức gợi mở trách nhiệm đồng hành và giáo dục thế hệ sau.',
      crossLogic: 'Phụ Mẫu tam hợp Tử Tức – Nô Bộc; Huynh Đệ tam hợp Điền Trạch – Tật Ách; đồng thời Phụ Mẫu và Huynh Đệ là cặp cung giáp Mệnh.',
    }),
    makeChapter({
      num: 7,
      id: 'ch07_dien_trach_tai_san',
      title: 'Chương 7 — Điền Trạch, Môi trường sống và Tài sản',
      palaces: ['dien_trach', 'huynh_de', 'tat_ach'],
      overview: `Cung Điền Trạch (${byKey.get('dien_trach')?.branch}) tam hợp với Huynh Đệ – Tật Ách và xung chiếu cung Tử Tức.`,
      realLife: 'Phản ánh nhu cầu ổn định không gian sống, thói quen tích lũy tài sản cố định và sự yên ấm trong gia đình.',
      crossLogic: 'Điền Trạch kết nối hình học với Huynh Đệ – Tật Ách – Tử Tức, và liên hệ chủ đề (không phải tam hợp) với Tài Bạch.',
    }),
    makeChapter({
      num: 8,
      id: 'ch08_no_boc_thien_di_xa_hoi',
      title: 'Chương 8 — Nô Bộc, Thiên Di và Quan hệ Xã hội',
      palaces: ['no_boc', 'thien_di'],
      overview: `Đánh giá mạng lưới hợp tác (Nô Bộc tại ${byKey.get('no_boc')?.branch}) và khả năng thích nghi môi trường bên ngoài (Thiên Di tại ${byKey.get('thien_di')?.branch}).`,
      realLife: 'Giúp nhận diện kiểu đồng nghiệp/đối tác phù hợp và cách xây dựng ranh giới hợp tác rõ ràng khi mở rộng không gian hoạt động.',
      crossLogic: 'Thiên Di xung chiếu Mệnh cho thấy hình ảnh xã hội; Nô Bộc xung chiếu Huynh Đệ phản ánh độ gần gũi và hỗ trợ từ bạn bè, cộng sự.',
    }),
    makeChapter({
      num: 9,
      id: 'ch09_phuc_duc_tat_ach_can_bang',
      title: 'Chương 9 — Phúc Đức, Tật Ách và Cân bằng Đời sống',
      palaces: ['phuc_duc', 'tat_ach'],
      overview: `Kết nối đời sống tinh thần (Phúc Đức) và biểu tượng nhịp sinh hoạt/tự chăm sóc (Tật Ách) trong khung nghiên cứu văn hóa.`,
      realLife: 'Nhận diện nguồn gây căng thẳng tiềm ẩn để chủ động thiết kế nhịp nghỉ ngơi, vận động và khám sức khỏe định kỳ với bác sĩ chuyên khoa.',
      crossLogic: 'Tật Ách tam hợp Điền Trạch – Huynh Đệ và xung chiếu Phụ Mẫu; khi kết hợp quan sát cùng Phúc Đức sẽ rõ cơ chế phục hồi áp lực.',
    }),
    makeChapter({
      num: 10,
      id: 'ch10_cach_cuc_to_hop_tu_hoa',
      title: 'Chương 10 — Cách cục, Tổ hợp sao và Tứ Hóa',
      palaces: ['menh', 'quan_loc', 'tai_bach', 'thien_di'],
      overview: `Tổng hợp ${chart.patterns.length} cách cục phát hiện theo 3 tầng điều kiện (Gốc / Bổ trợ / Giới hạn) và phân bố Tứ Hóa bản mệnh.`,
      realLife: 'Một cách cục chỉ phát huy đầy đủ khi vừa hội điều kiện gốc vừa quản trị tốt các sát tinh/Hóa Kỵ/Tuần Triệt đồng chiếu.',
      crossLogic: 'Cách cục liên cung vận hành trên toàn mạng Tam phương tứ chính, không bao giờ chỉ dựa vào tên một sao đơn lẻ.',
    }),
    makeChapter({
      num: 11,
      id: 'ch11_dai_han_luu_nien_luu_nguyet',
      title: 'Chương 11 — Đại Hạn, Lưu Niên và Lưu Nguyệt',
      palaces: [chart.annualLayer.activeMajorPeriod?.palaceKey ?? 'menh'],
      overview: `Năm ${chart.annualLayer.targetYear} (${chart.annualLayer.yearPillar.label}, ${chart.annualLayer.lunarAge} tuổi âm): Đại Hạn tại ${chart.annualLayer.activeMajorPeriod?.palaceName ?? '—'}, Lưu Thái Tuế tại ${chart.annualLayer.luuThaiTuePalaceName}.`,
      realLife: `Lưu Tứ Hóa năm ${chart.annualLayer.targetYear}: ${chart.annualLayer.luuTuHoa.map((x) => `${x.type}/${x.starName}`).join(', ')}. Dữ liệu bản mệnh giữ nguyên bất biến; vận hạn chỉ kích hoạt chủ đề theo từng giai đoạn.`,
      crossLogic: 'Luận vận hạn theo thứ tự tầng: Bản mệnh (nền) → Đại Hạn 10 năm (khung trung hạn) → Lưu Niên & Tiểu Hạn (năm) → Lưu Nguyệt (12 tháng).',
      extraTemporal: `Đại Hạn ${chart.annualLayer.activeMajorPeriod ? `${chart.annualLayer.activeMajorPeriod.startAge}–${chart.annualLayer.activeMajorPeriod.endAge} (${chart.annualLayer.activeMajorPeriod.palaceName})` : 'N/A'} · Lưu Niên ${chart.annualLayer.targetYear} (${chart.annualLayer.yearPillar.label}).`,
    }),
    makeChapter({
      num: 12,
      id: 'ch12_hoi_luan_tu_vi_bat_tu',
      title: 'Chương 12 — Hội luận Tử Vi × Bát Tự',
      palaces: ['menh', 'quan_loc', 'tai_bach'],
      overview:
        baziNarrative ??
        'Đối chiếu song song hai hệ quy chiếu độc lập: Tử Vi Đẩu Số (Âm lịch, 12 cung, Ngũ Hành Cục) và Bát Tự Tứ Trụ (Tiết khí thiên văn, Nhật Chủ, Thập Thần).',
      realLife:
        'Giữ tách biệt tuyệt đối giữa Ngũ Hành Cục của Tử Vi và Nhật Chủ của Bát Tự; chỉ tổng hợp khi đã nêu rõ điểm tương đồng, điểm khác biệt và điều kiện áp dụng.',
      crossLogic: 'Mở tab Bát Tự & Hội Luận để xem đầy đủ bảng đối chiếu 6 trục × 8 trường.',
      scopeNote: 'Không ép hai hệ thống trùng khớp và không tạo tỷ lệ hội tụ % giả định.',
    }),
  ];
}

export const buildEightChapters = buildTwelveChapters;

/** Exports the complete 6-part / 12-chapter report into clean structured Markdown (V3 Export Center). */
export function exportReportToMarkdown(
  chart: ZiWeiChart,
  report: FullNatalInterpretationReport,
): string {
  const lines: string[] = [
    `# BÁO CÁO LUẬN GIẢI LÁ SỐ TỬ VI — CHU DỊCH THƯ VIỆN`,
    '',
    `- **Mệnh chủ**: ${chart.input.fullName || 'Ẩn danh'} (${chart.yinYangGender})`,
    `- **Dương lịch**: ${chart.solarDate.day}/${chart.solarDate.month}/${chart.solarDate.year} · **Âm lịch**: ${chart.lunarDate.day}/${chart.lunarDate.month}${chart.lunarDate.isLeap ? ' (Nhuận)' : ''}/${chart.lunarDate.year}`,
    `- **Can Chi**: Năm ${chart.pillars.year.label} · Tháng ${chart.pillars.month.label} · Ngày ${chart.pillars.day.label} · Giờ ${chart.pillars.hour.label}`,
    `- **Bản Mệnh**: ${chart.banMenh.name} · **Cục**: ${chart.cuc.name} · **Thân cư**: ${chart.thanCuPalaceName}`,
    `- **Trường phái**: ${chart.ruleProfile.name} (\`${chart.ruleProfile.schoolId}\`) · **Năm luận giải**: ${report.targetYear}`,
    `- **Chart ID**: \`${report.chartId}\` · **Engine**: \`${report.engineVersion}\``,
    '',
    `## PHẦN I — TỔNG QUAN LÁ SỐ`,
    report.part1Overview.coreIdentity,
    '',
    report.part1Overview.menhCucSummary,
    '',
    report.part1Overview.menhThanSummary,
    '',
    `## PHẦN III — LUẬN GIẢI ĐẦY ĐỦ 12 CUNG (A–M)`,
    '',
    ...report.part3TwelvePalaces.flatMap((p) => [
      `### Cung ${p.palaceName} (${p.stem} ${p.branch}) — [${p.statusLabel}]`,
      `- **A. Tổng quan**: ${p.sections.A_overview}`,
      `- **B. Sao tọa thủ**: ${p.sections.B_residentStars.join(' ')}`,
      `- **C. Tổ hợp**: ${p.sections.C_starCombinations}`,
      `- **D. Tam hợp**: ${p.sections.D_trineAnalysis.map((t) => t.summary).join(' ')}`,
      `- **E. Xung chiếu**: ${p.sections.E_oppositeAnalysis}`,
      `- **F. Quan hệ bổ sung**: ${p.sections.F_additionalRelations}`,
      `- **I. Tổng hợp**: ${p.sections.I_logicalSynthesis}`,
      `- **J. Vận hạn**: ${p.sections.J_temporalContext}`,
      `- **K. Đời thực**: ${p.sections.K_realLifeInterpretation}`,
      `- **M. Rule IDs**: \`${p.sections.M_classicalEvidence.ruleIds.join(', ')}\``,
      '',
    ]),
    `## PHẦN IV — 12 CHƯƠNG CHUYÊN ĐỀ (4 TẦNG)`,
    '',
    ...report.part4Chapters.flatMap((ch) => [
      `### ${ch.title}`,
      `- **Tầng 1 (Đời thực)**: ${ch.tier1Practical.overview} ${ch.tier1Practical.realLifeMeaning}`,
      `- **Tầng 2 (Chuyên môn)**: ${ch.tier2Technical.starsAndCombinations}`,
      `- **Tầng 3 (Liên cung)**: ${ch.tier3InterPalace.crossPalaceLogic}`,
      `- **Tầng 4 (Evidence & Counter-evidence)**: Rules \`${ch.tier4Evidence.ruleIds.join(', ')}\` | Giới hạn: ${ch.tier4Evidence.limitations.join(' ')}`,
      '',
    ]),
  ];
  return lines.join('\n');
}

export function buildFullNatalReport(
  chart: ZiWeiChart,
  baziNarrative?: string,
): FullNatalInterpretationReport {
  const part3TwelvePalaces = chart.palaces.map((p) => buildSinglePalaceReport(chart, p.palaceKey));
  const part3ThanPalace = buildThanPalaceReport(chart);
  const part4Axes = buildCrossPalaceAxes(chart);
  const part4Chapters = buildEightChapters(chart, part3TwelvePalaces, part3ThanPalace, baziNarrative);

  const byKey = new Map(part3TwelvePalaces.map((r) => [r.palaceKey, r]));
  const menh = byKey.get('menh')!;
  const quan = byKey.get('quan_loc')!;
  const tai = byKey.get('tai_bach')!;
  const phuc = byKey.get('phuc_duc')!;
  const di = byKey.get('thien_di')!;
  const no = byKey.get('no_boc')!;
  const tat = byKey.get('tat_ach')!;

  const menhPalace = chart.palaces.find((p) => p.isMenh)!;
  const dominantStars = menhPalace.stars
    .filter((s) => s.category === 'chinh_tinh')
    .map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}`);

  const part2HumanProfile: HumanProfileDimension[] = [
    { index: 1, title: 'Tính cách bên ngoài', summary: di.sections.I_logicalSynthesis, evidencePalaces: ['Thiên Di', 'Mệnh'], ruleIds: ['REL_XUNG_CHIEU'] },
    { index: 2, title: 'Nội tâm & cách suy nghĩ', summary: phuc.sections.I_logicalSynthesis, evidencePalaces: ['Phúc Đức', 'Mệnh'], ruleIds: ['NAM_PHAI_PALACE_SYNTHESIS'] },
    { index: 3, title: 'Năng lực & cách làm việc', summary: quan.sections.I_logicalSynthesis, evidencePalaces: ['Quan Lộc', 'Mệnh'], ruleIds: ['REL_TAM_HOP'] },
    { index: 4, title: 'Cách ứng xử với áp lực', summary: tat.sections.K_realLifeInterpretation, evidencePalaces: ['Tật Ách', 'Phúc Đức'], ruleIds: ['NAM_PHAI_PALACE_SYNTHESIS'] },
    { index: 5, title: 'Quan hệ xã hội', summary: no.sections.I_logicalSynthesis, evidencePalaces: ['Nô Bộc', 'Thiên Di'], ruleIds: ['REL_XUNG_CHIEU'] },
    { index: 6, title: 'Thói quen quản lý nguồn lực', summary: tai.sections.I_logicalSynthesis, evidencePalaces: ['Tài Bạch', 'Điền Trạch'], ruleIds: ['THEMATIC_AXIS_QTD'] },
    { index: 7, title: 'Điểm mạnh nổi bật', summary: menh.sections.G_favorablePoints.join(' '), evidencePalaces: ['Mệnh'], ruleIds: menh.sections.M_classicalEvidence.ruleIds.slice(0, 3) },
    { index: 8, title: 'Điểm mù cần quan sát', summary: menh.sections.H_cautionPoints.join(' '), evidencePalaces: ['Mệnh'], ruleIds: menh.sections.M_classicalEvidence.ruleIds.slice(0, 3) },
    { index: 9, title: 'Tương quan Mệnh & Thân', summary: part3ThanPalace.menhThanRelation, evidencePalaces: ['Mệnh', part3ThanPalace.thanPalaceName], ruleIds: part3ThanPalace.ruleIds },
    { index: 10, title: 'Khuynh hướng phát triển dài hạn', summary: part3ThanPalace.developmentalFocus, evidencePalaces: [part3ThanPalace.thanPalaceName], ruleIds: part3ThanPalace.ruleIds },
  ];

  const qualified = chart.patterns.filter((p) => p.status === 'qualified');
  const partialOrConstrained = chart.patterns.filter((p) => p.status !== 'qualified');

  return {
    reportId: `rep_${chart.chartId}_${chart.annualLayer.targetYear}`,
    chartId: chart.chartId,
    chartVersion: chart.chartVersion,
    engineVersion: chart.engineVersion,
    schoolId: chart.ruleProfile.schoolId,
    targetYear: chart.annualLayer.targetYear,
    generatedAt: new Date().toISOString(),
    part1Overview: {
      coreIdentity: `${chart.input.fullName || 'Mệnh chủ'} · ${chart.yinYangGender} · Can Chi năm ${chart.pillars.year.label} (${chart.banMenh.name}) · ${chart.cuc.name}.`,
      menhCucSummary: chart.menhCucRelation,
      menhThanSummary: part3ThanPalace.menhThanRelation,
      dominantStars: dominantStars.length > 0 ? dominantStars : ['Mệnh Vô Chính Diệu (xét đối cung Thiên Di)'],
      verifiedPatterns: chart.patterns,
      keyAxesSummary: part4Axes[0]?.interPalaceSynthesis ?? '',
      anchors: menh.sections.G_favorablePoints,
      watchouts: menh.sections.H_cautionPoints,
      activeMajorPeriodSummary: chart.annualLayer.activeMajorPeriod
        ? `Đại Hạn ${chart.annualLayer.activeMajorPeriod.startAge}–${chart.annualLayer.activeMajorPeriod.endAge} tuổi tại cung ${chart.annualLayer.activeMajorPeriod.palaceName} (${chart.annualLayer.activeMajorPeriod.branch}); Lưu Niên ${chart.annualLayer.targetYear} (${chart.annualLayer.yearPillar.label}).`
        : `Lưu Niên ${chart.annualLayer.targetYear} (${chart.annualLayer.yearPillar.label}).`,
    },
    part2HumanProfile,
    part3TwelvePalaces,
    part3ThanPalace,
    part4Axes,
    part4Chapters,
    part5Patterns: { qualified, partialOrConstrained },
    part6Summary: {
      keyThemes: [
        `Trọng tâm bản mệnh: ${dominantStars.join(', ') || 'Vô Chính Diệu'} tại ${menhPalace.branch}; Thân cư ${part3ThanPalace.thanPalaceName}.`,
        `Vận hạn đang xét: Năm ${chart.annualLayer.targetYear} (${chart.annualLayer.yearPillar.label}), Đại Hạn tại ${chart.annualLayer.activeMajorPeriod?.palaceName ?? 'chưa xác định'}.`,
      ],
      consistentFindings: part3TwelvePalaces
        .filter((r) => r.statusLabel === 'Có căn cứ hỗ trợ')
        .map((r) => `Cung ${r.palaceName}: ${r.sections.G_favorablePoints[0]}`),
      conditionalFindings: part3TwelvePalaces
        .filter((r) => r.statusLabel === 'Đan xen' || r.statusLabel === 'Phụ thuộc điều kiện')
        .map((r) => `Cung ${r.palaceName} (${r.statusLabel}): cần cân bằng giữa yếu tố thuận và giới hạn.`),
      missingEvidenceNotes: [
        'Các đoạn trích cổ thư Tử Vi trực tiếp chưa có file nguồn gốc đầy đủ trong kho RAG; các luận điểm hiện truy vết theo Rule Profile Nam Phái Việt Nam (nam_phai_vn_v1).',
      ],
      practicalPriorities: [
        menh.sections.L_practicalAdvice[0],
        quan.sections.L_practicalAdvice[0],
        phuc.sections.L_practicalAdvice[0],
      ],
    },
  };
}


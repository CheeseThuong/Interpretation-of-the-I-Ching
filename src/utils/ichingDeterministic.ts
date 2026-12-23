/**
 * Advanced I Ching & Lục Hào Algorithmic Engine:
 * 1. Chu Hy Canonical Moving-Line Selection Rule (0..6 moving lines — 朱熹《周易本義》)
 * 2. Lục Hào Dụng Thần (用神), Nguyên Thần, Kỵ Thần, Thế/Ứng & Không Vong Vượng-Suy Analysis
 * 3. Deterministic 4-Part Scholarly Markdown Synthesis (used for AI prompt grounding + zero-downtime offline engine)
 */

import type { FiveElement } from '../types/index.js';
import type { InterpretHexagramPayload, RagCitation } from '../types/rag.js';

export type LucThanType = 'Phụ Mẫu' | 'Huynh Đệ' | 'Tử Tôn' | 'Thê Tài' | 'Quan Quỷ';

const GENERATES: Record<FiveElement, FiveElement> = {
  Mộc: 'Hỏa',
  Hỏa: 'Thổ',
  Thổ: 'Kim',
  Kim: 'Thủy',
  Thủy: 'Mộc',
};

const CONTROLS: Record<FiveElement, FiveElement> = {
  Mộc: 'Thổ',
  Thổ: 'Thủy',
  Thủy: 'Hỏa',
  Hỏa: 'Kim',
  Kim: 'Mộc',
};

const LUC_THAN_CYCLE: Record<LucThanType, { nguyenThan: LucThanType; kyThan: LucThanType }> = {
  'Phụ Mẫu': { nguyenThan: 'Quan Quỷ', kyThan: 'Thê Tài' },
  'Huynh Đệ': { nguyenThan: 'Phụ Mẫu', kyThan: 'Quan Quỷ' },
  'Tử Tôn':   { nguyenThan: 'Huynh Đệ', kyThan: 'Phụ Mẫu' },
  'Thê Tài':  { nguyenThan: 'Tử Tôn',   kyThan: 'Huynh Đệ' },
  'Quan Quỷ': { nguyenThan: 'Thê Tài',  kyThan: 'Tử Tôn' },
};

export interface ChuHyRuleResult {
  movingCount: number;
  ruleTitle: string;
  ruleExplanation: string;
  focusTarget: 'primary_judgment' | 'primary_moving_line' | 'dual_judgment' | 'changed_static_line' | 'all_moving';
  primaryFocusLineNo?: number;
  secondaryFocusLineNo?: number;
}

export interface DungThanAnalysis {
  dungThan: LucThanType;
  secondaryDungThan?: LucThanType;
  nguyenThan: LucThanType;
  kyThan: LucThanType;
  rationale: string;
  dungThanLines: Array<{
    lineNo: number;
    canChi: string;
    element?: FiveElement;
    moving: boolean;
    isVoid: boolean;
    seasonStrength?: string;
  }>;
  theLineSummary: string;
  theUngRelation: string;
}

export interface AlgorithmicHexagramAnalysis {
  chuHy: ChuHyRuleResult;
  dungThan: DungThanAnalysis;
}

function normalizeVi(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function parseElementFromCanChi(canChi: string): FiveElement | undefined {
  const parts = canChi.split('-');
  const last = parts[parts.length - 1]?.trim();
  if (last === 'Kim' || last === 'Mộc' || last === 'Thủy' || last === 'Hỏa' || last === 'Thổ') {
    return last;
  }
  return undefined;
}

function parseBranchFromCanChi(canChi: string): string {
  // Format e.g. "Giáp Tý-Thủy" -> "Tý"
  const left = canChi.split('-')[0]?.trim() ?? '';
  const tokens = left.split(/\s+/);
  return tokens[tokens.length - 1] ?? '';
}

function evaluateSeasonStrength(lineEl: FiveElement | undefined, monthEl: FiveElement | undefined): string {
  if (!lineEl || !monthEl) return 'Bình hòa';
  if (lineEl === monthEl) return 'Vượng (đắc lệnh tháng)';
  if (GENERATES[monthEl] === lineEl) return 'Tướng (được lệnh tháng tương sinh)';
  if (GENERATES[lineEl] === monthEl) return 'Hưu (sinh xuất cho tháng)';
  if (CONTROLS[lineEl] === monthEl) return 'Tù (hao lực khắc tháng)';
  if (CONTROLS[monthEl] === lineEl) return 'Tử / Suy (bị lệnh tháng khắc chế)';
  return 'Bình hòa';
}

function describeElementRelation(elA?: FiveElement, elB?: FiveElement): string {
  if (!elA || !elB) return 'Chưa xác định ngũ hành Thế–Ứng.';
  if (elA === elB) return `Thế (${elA}) và Ứng (${elB}) Tỷ Hòa — đôi bên đồng điệu, dễ tìm tiếng nói chung.`;
  if (GENERATES[elB] === elA) return `Ứng (${elB}) tương sinh cho Thế (${elA}) — hoàn cảnh/đối tác nâng đỡ có lợi cho bản thân.`;
  if (GENERATES[elA] === elB) return `Thế (${elA}) sinh xuất cho Ứng (${elB}) — bạn cần chủ động bỏ tâm sức và thiện chí trước.`;
  if (CONTROLS[elA] === elB) return `Thế (${elA}) khắc Ứng (${elB}) — bạn nắm thế chủ động kiểm soát tình hình nhưng cần tránh cứng nhắc.`;
  if (CONTROLS[elB] === elA) return `Ứng (${elB}) khắc Thế (${elA}) — áp lực từ ngoại cảnh/đối phương khá lớn, cần thận trọng phòng thủ.`;
  return 'Ngũ hành Thế–Ứng cân bằng.';
}

/**
 * 1. Canonical Chu Hy (朱熹《周易本義》) 0..6 Moving Lines Rule
 */
export function computeChuHyMovingLineRule(
  movingLines: number[],
  primaryHexNo: number,
): ChuHyRuleResult {
  const sorted = [...movingLines].sort((a, b) => a - b);
  const count = sorted.length;
  const allSix = [1, 2, 3, 4, 5, 6];
  const staticLines = allSix.filter((n) => !sorted.includes(n));

  switch (count) {
    case 0:
      return {
        movingCount: 0,
        ruleTitle: 'Lục Hào Tĩnh — Chiếm Bản Quái Thoán Từ',
        ruleExplanation:
          'Quẻ không có hào động: cục diện đang ổn định, lấy Thoán từ và Đại Tượng truyện của Quẻ Chủ làm trọng tâm quyết đoán.',
        focusTarget: 'primary_judgment',
      };
    case 1:
      return {
        movingCount: 1,
        ruleTitle: `Nhất Hào Động — Chiếm Hào ${sorted[0]} Quẻ Chủ`,
        ruleExplanation: `Có 1 hào động duy nhất (Hào ${sorted[0]}): đây là mắt xích chuyển hóa trực tiếp nhất, lấy Hào từ Hào ${sorted[0]} của Quẻ Chủ làm lời đoán chính, tham chiếu xu thế Quẻ Biến.`,
        focusTarget: 'primary_moving_line',
        primaryFocusLineNo: sorted[0],
      };
    case 2:
      return {
        movingCount: 2,
        ruleTitle: `Nhị Hào Động — Lấy Hào Trên (Hào ${sorted[1]}) Làm Chủ`,
        ruleExplanation: `Có 2 hào động (Hào ${sorted[0]} và Hào ${sorted[1]}): theo Chu Dịch Bản Nghĩa, kết hợp cả hai hào động nhưng lấy hào ở trên (Hào ${sorted[1]}) làm trọng tâm quyết định.`,
        focusTarget: 'primary_moving_line',
        primaryFocusLineNo: sorted[1],
        secondaryFocusLineNo: sorted[0],
      };
    case 3:
      return {
        movingCount: 3,
        ruleTitle: 'Tam Hào Động — Bản Quái Vi Trinh, Chi Quái Vi Hối',
        ruleExplanation:
          'Ba hào động tạo thế nửa tĩnh nửa biến: lấy Thoán từ Quẻ Chủ soi chiếu nội cảnh hiện tại (Trinh) và Thoán từ Quẻ Biến soi chiếu kết cục sắp tới (Hối).',
        focusTarget: 'dual_judgment',
        primaryFocusLineNo: sorted[1],
      };
    case 4:
      return {
        movingCount: 4,
        ruleTitle: `Tứ Hào Động — Xem 2 Hào Tĩnh (Lấy Hào ${staticLines[0]} Làm Chủ)`,
        ruleExplanation: `Bốn hào đã biến động mạnh, lấy cái tĩnh chế ngự cái động: xét 2 hào tĩnh (Hào ${staticLines.join(', ')}) theo Quẻ Biến, lấy hào dưới (Hào ${staticLines[0]}) làm chủ.`,
        focusTarget: 'changed_static_line',
        primaryFocusLineNo: staticLines[0],
        secondaryFocusLineNo: staticLines[1],
      };
    case 5:
      return {
        movingCount: 5,
        ruleTitle: `Ngũ Hào Động — Chiếm Hào Tĩnh Duy Nhất (Hào ${staticLines[0]})`,
        ruleExplanation: `Năm hào cùng biến, chỉ còn duy nhất Hào ${staticLines[0]} bất biến giữ trục: xét trọng tâm tại Hào ${staticLines[0]} của Quẻ Biến.`,
        focusTarget: 'changed_static_line',
        primaryFocusLineNo: staticLines[0],
      };
    default: {
      const special =
        primaryHexNo === 1
          ? 'Quẻ Thuần Càn sáu hào đều động — dùng lời Dụng Cửu: "Kiến quần long vô thủ, cát" (Bầy rồng hiện ra không đầu lĩnh, biết nhu hòa ẩn cái cương thì đại cát).'
          : primaryHexNo === 2
            ? 'Quẻ Thuần Khôn sáu hào đều động — dùng lời Dụng Lục: "Lợi vĩnh trinh" (Giữ đạo chính bền bỉ lâu dài thì lợi).'
            : 'Sáu hào đều biến động toàn cục: cục diện cũ lột xác hoàn toàn, lấy Thoán từ của Quẻ Biến làm lời đoán chính.';
      return {
        movingCount: 6,
        ruleTitle:
          primaryHexNo === 1
            ? 'Lục Hào Giai Động — Chiếm Dụng Cửu'
            : primaryHexNo === 2
              ? 'Lục Hào Giai Động — Chiếm Dụng Lục'
              : 'Lục Hào Giai Động — Chiếm Chi Quái Thoán Từ',
        ruleExplanation: special,
        focusTarget: 'all_moving',
      };
    }
  }
}

/**
 * 2. Lục Hào Dụng Thần (用神) & Thế-Ứng / Không Vong Analysis
 */
export function analyzeDungThanAndLucHao(params: {
  question: string;
  topic: string;
  lineDetails?: InterpretHexagramPayload['lineDetails'];
  monthElement?: FiveElement;
  voidBranches?: [string, string];
}): DungThanAnalysis {
  const qNorm = normalizeVi(`${params.topic} ${params.question}`);

  let dungThan: LucThanType = 'Quan Quỷ';
  let secondaryDungThan: LucThanType | undefined;
  let rationale = 'Lấy Quan Quỷ và hào Thế làm trục xét công việc, danh vị và trách nhiệm.';

  if (/\b(xe|mua xe|oto|xe may|nha|dat|bat dong san|hop dong|giay to|thi cu|hoc|bang cap)\b/.test(qNorm)) {
    dungThan = 'Phụ Mẫu';
    secondaryDungThan = 'Thê Tài';
    rationale =
      'Việc mua sắm phương tiện/nhà cửa, ký kết giấy tờ hoặc học vấn lấy hào Phụ Mẫu làm Dụng Thần chính (tài sản che chở, chứng từ), kết hợp xét hào Thê Tài (ngân sách chi trả).';
  } else if (/\b(tien|tai chinh|dau tu|kinh doanh|buon ban|loi nhuan|luong|von|no)\b/.test(qNorm)) {
    dungThan = 'Thê Tài';
    secondaryDungThan = 'Tử Tôn';
    rationale =
      'Câu hỏi về tài chính, đầu tư, dòng tiền lấy hào Thê Tài làm Dụng Thần chính và Tử Tôn làm Nguyên Thần (nguồn sinh tài).';
  } else if (/\b(tinh yeu|hon nhan|vo chong|nguoi yeu|ban doi|gia dinh|chia tay|ket hon)\b/.test(qNorm)) {
    dungThan = 'Thê Tài';
    secondaryDungThan = 'Quan Quỷ';
    rationale =
      'Câu hỏi tình duyên & gia đạo kết hợp xét cặp Thế – Ứng (sự tương thông giữa mình và đối phương) cùng hào Thê Tài / Quan Quỷ.';
  } else if (/\b(suc khoe|benh|binh an|chua lanh|tam ly|lo au|giai han)\b/.test(qNorm)) {
    dungThan = 'Tử Tôn';
    rationale =
      'Câu hỏi về bình an, tinh thần và hóa giải ưu phiền lấy hào Tử Tôn (Phúc Thần giải ách) và hào Thế làm gốc.';
  } else if (/\b(ban be|dong nghiep|doi tac|hung von|hop tac)\b/.test(qNorm)) {
    dungThan = 'Huynh Đệ';
    secondaryDungThan = 'Thê Tài';
    rationale =
      'Việc hợp tác ngang hàng, đồng đội lấy hào Thế – Ứng làm trục và xét hào Huynh Đệ (lưu ý Huynh Đệ vượng dễ hao chia lợi nhuận).';
  }

  const { nguyenThan, kyThan } = LUC_THAN_CYCLE[dungThan];
  const details = params.lineDetails ?? [];
  const voidSet = new Set(params.voidBranches ?? []);

  const dungThanLines = details
    .filter((d) => d.lucThan === dungThan || (secondaryDungThan && d.lucThan === secondaryDungThan))
    .map((d) => {
      const el = parseElementFromCanChi(d.canChi);
      const branch = parseBranchFromCanChi(d.canChi);
      const isVoid = voidSet.has(branch);
      return {
        lineNo: d.lineNo,
        canChi: `${d.lucThan} (${d.canChi})`,
        element: el,
        moving: d.moving,
        isVoid,
        seasonStrength: evaluateSeasonStrength(el, params.monthElement),
      };
    });

  const theLine = details.find((d) => d.selfOrResponse === 'Thế');
  const ungLine = details.find((d) => d.selfOrResponse === 'Ứng');
  const theEl = theLine ? parseElementFromCanChi(theLine.canChi) : undefined;
  const ungEl = ungLine ? parseElementFromCanChi(ungLine.canChi) : undefined;
  const theBranch = theLine ? parseBranchFromCanChi(theLine.canChi) : '';
  const theVoid = voidSet.has(theBranch);

  const theLineSummary = theLine
    ? `Hào Thế tại Hào ${theLine.lineNo} (${theLine.lucThan} · ${theLine.canChi} · ${theLine.lucThu})${theLine.moving ? ' đang ĐỘNG' : ' tĩnh'}${theVoid ? ' — lâm Tuần Không (tâm còn phân vân hoặc điều kiện thực tế chưa hội đủ)' : ` — ${evaluateSeasonStrength(theEl, params.monthElement)}`}.`
    : 'Chưa xác định hào Thế.';

  const theUngRelation = describeElementRelation(theEl, ungEl);

  return {
    dungThan,
    secondaryDungThan,
    nguyenThan,
    kyThan,
    rationale,
    dungThanLines,
    theLineSummary,
    theUngRelation,
  };
}

export function computeFullAlgorithmicAnalysis(params: {
  payload: InterpretHexagramPayload;
  monthElement?: FiveElement;
  voidBranches?: [string, string];
}): AlgorithmicHexagramAnalysis {
  const chuHy = computeChuHyMovingLineRule(
    params.payload.movingLines,
    params.payload.primaryHexagram.no,
  );
  const dungThan = analyzeDungThanAndLucHao({
    question: params.payload.question,
    topic: params.payload.topic,
    lineDetails: params.payload.lineDetails,
    monthElement: params.monthElement,
    voidBranches: params.voidBranches,
  });
  return { chuHy, dungThan };
}

/**
 * 3. Rich 4-Section Algorithmic + RAG Classical Markdown Reading
 * Used as an unbreakable fallback when neither local Ollama nor Cloud LLM is reachable.
 */
export function buildAlgorithmicMarkdownReading(
  payload: InterpretHexagramPayload,
  analysis: AlgorithmicHexagramAnalysis,
  classicalCitations: RagCitation[],
): string {
  const { primaryHexagram, changedHexagram, nuclearHexagram, movingLines, movingLineTexts } = payload;
  const { chuHy, dungThan } = analysis;

  const topClassic = classicalCitations[0];
  const dungThanLineStr =
    dungThan.dungThanLines.length > 0
      ? dungThan.dungThanLines
          .map(
            (l) =>
              `Hào ${l.lineNo} — ${l.canChi} (${l.seasonStrength}${l.moving ? ', Hào Động' : ''}${l.isVoid ? ', lâm Tuần Không' : ''})`,
          )
          .join('; ')
      : `Dụng thần ${dungThan.dungThan} ẩn phục (Phục Thần) — cần thêm thời gian chuẩn bị điều kiện thực tế.`;

  const movingBreakdown =
    movingLineTexts && movingLineTexts.length > 0
      ? movingLineTexts
          .map(
            (m) =>
              `- **Hào ${m.lineNo}**: *${m.originalText || ''}* — ${m.translationVi || ''}${m.modernAdvice ? ` **Ứng xử:** ${m.modernAdvice}` : ''}`,
          )
          .join('\n')
      : `- Quẻ ở trạng thái tĩnh, giữ nguyên khí tượng của **${primaryHexagram.name}** — trọng tâm nằm ở sự điềm tĩnh và củng cố nền tảng hiện có.`;

  const decisionTendency =
    movingLines.length >= 4
      ? 'Nên chậm lại quan sát, đợi biến động lắng xuống và kiểm tra kỹ điều kiện ràng buộc'
      : dungThan.dungThanLines.some((l) => l.isVoid)
        ? 'Có thể chuẩn bị phương án nhưng chưa nên vội chốt ngay cho tới khi thông tin/nguồn lực thực sự rõ ràng (xuất Không)'
        : 'Có cơ sở tiến hành từng bước có kiểm soát, bám sát nguyên tắc trung chính của quẻ';

  const classicSection = topClassic
    ? [
        `> **《${topClassic.source_book} · ${topClassic.chapter}》**`,
        `> ${topClassic.content_zh.split('\n')[0]}`,
        '',
        `**Chiêm nghiệm:** ${topClassic.content_vi || 'Bậc quân tử thuận theo đạo lý tự nhiên, giữ mình ngay chính để ứng vạn biến.'} Đặt bên cạnh quẻ **${primaryHexagram.name}**, cổ thư nhắc bạn lấy sự minh định, chừng mực và chuẩn bị chu đáo từ gốc làm điểm tựa bền vững nhất cho quyết định hiện tại.`,
      ].join('\n')
    : [
        `> **《周易 · ${primaryHexagram.chineseName || primaryHexagram.name}》**`,
        `> ${primaryHexagram.imageZh || primaryHexagram.judgmentZh || primaryHexagram.name}`,
        '',
        `**Chiêm nghiệm:** ${primaryHexagram.image || primaryHexagram.judgment || 'Người quân tử thuận thời mà hành xử trung chính.'}`,
      ].join('\n');

  return [
    `### 1. Tổng Quan Quẻ Chủ & Quẻ Biến`,
    `- **Quẻ Chủ — ${primaryHexagram.name}${primaryHexagram.chineseName ? ` (${primaryHexagram.chineseName})` : ''}**: ${primaryHexagram.judgment || ''} Đại Tượng chỉ rõ: *${primaryHexagram.image || ''}*`,
    movingLines.length > 0
      ? `- **Xu thế chuyển sang Quẻ Biến — ${changedHexagram.name}${changedHexagram.chineseName ? ` (${changedHexagram.chineseName})` : ''}**: ${changedHexagram.judgment || ''}`
      : `- **Trạng thái Quẻ Tĩnh**: Sáu hào bất biến cho thấy tình thế chưa có sự đảo chiều đột ngột; kết quả phụ thuộc trực tiếp vào phẩm chất điều hành và sự chuẩn bị tự thân.`,
    nuclearHexagram
      ? `- **Quẻ Hỗ (diễn biến nội tại) — ${nuclearHexagram.name}**: Phản ánh lớp chuyển động ngầm ở giữa quá trình mà bạn cần lưu tâm trước khi đi tới kết quả cuối.`
      : '',
    `- **Trục Thế – Ứng & Dụng Thần (${dungThan.dungThan})**: ${dungThan.theLineSummary} ${dungThan.theUngRelation}`,
    '',
    `### 2. Phân Tích Hào Động & Quy Tắc Chu Dịch Bản Nghĩa`,
    `- **Phép đoán (${chuHy.ruleTitle})**: ${chuHy.ruleExplanation}`,
    `- **Vị trí Dụng Thần**: ${dungThanLineStr}`,
    movingBreakdown,
    '',
    `### 3. Luận Giải Câu Hỏi & Phương Châm Hành Động`,
    `**Khuynh hướng cho câu hỏi "${payload.question}":** **${decisionTendency}.**`,
    `- **Kiểm chứng thực chất**: ${dungThan.rationale}`,
    `- **Bước đi khuyến nghị**: Đối chiếu kỹ ngân sách, thời hạn và phương án dự phòng theo đúng tinh thần *${primaryHexagram.image || primaryHexagram.name}*; ưu tiên giá trị sử dụng lâu dài hơn cảm xúc nhất thời.`,
    `- **Điểm cần tiết chế**: Tránh nóng vội quyết định khi thông tin còn mập mờ hoặc vượt quá ngưỡng an toàn của nguồn lực hiện tại.`,
    '',
    `### 4. Góc Cổ Thư Chiêm Nghiệm`,
    classicSection,
  ]
    .filter(Boolean)
    .join('\n');
}


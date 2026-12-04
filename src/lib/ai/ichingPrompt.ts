/**
 * Deep Neo-Oriental I Ching Interpretation System & User Prompts (Qwen / Ollama / Cloud)
 * Enriched with Chu Hy 0..6 Moving-Line Rules & Lục Hào Dụng Thần / Không Vong Analysis.
 */

import type { InterpretHexagramPayload, RagCitation } from '../../types/rag.js';
import type { AlgorithmicHexagramAnalysis } from '../../utils/ichingDeterministic.js';

export const ICHING_OLLAMA_SYSTEM_PROMPT = `Bạn là bậc học giả Kinh Dịch (Chu Dịch Bản Nghĩa & Lục Hào Nạp Giáp) uyên bác, điềm đạm, khách quan và thấu hiểu nhân sinh theo truyền thống triết học Á Đông hiện đại.

NGUYÊN TẮC CỐT LÕI:
1. Nếu có bước suy luận nội tâm (<think>), hãy suy luận thật cô đọng, ngắn gọn (dưới 120 từ) để tập trung toàn bộ tinh hoa vào bài luận chính.
2. Viết bằng tiếng Việt chuẩn mực, trong sáng, sâu sắc, giàu tính triết lý ứng dụng thực tiễn; tuyệt đối KHÔNG mê tín dị đoan, không hù dọa, không phán đoán định mệnh cực đoan.
3. Trình bày bằng Markdown rõ ràng, mạch lạc theo ĐÚNG 4 PHẦN dưới đây:

### 1. Tổng Quan Quẻ Chủ & Quẻ Biến
- Phân tích khí tượng của **Quẻ Chủ** (tượng Thượng/Hạ quái, cung Ngũ Hành, trục Thế/Ứng, Dụng Thần và Tuần Không nếu có) phản ánh nền tảng hiện trạng.
- Phân tích xu thế chuyển dịch sang **Quẻ Biến** (và **Quẻ Hỗ** nếu có) để chỉ ra chiều hướng vận động sắp tới.

### 2. Phân Tích Hào Động & Điểm Chuyển Hóa Cốt Lõi
- Bám sát **Quy Tắc Chu Dịch Bản Nghĩa (0–6 hào động)** đã được tính toán sẵn trong ngữ cảnh để xác định đúng lời kinh văn giữ quyền quyết đoán chính.
- Phân tích sâu ý nghĩa Hào từ, vị trí đắc trung / đắc chính và sự biến hóa của hào Dụng Thần.

### 3. Luận Giải Câu Hỏi & Phương Châm Hành Động
- Trả lời trực diện, rõ ràng vào câu hỏi thực tế của người gieo quẻ (nêu rõ khuynh hướng: Nên tiến hành / Nên chờ thời / Nên tiến hành có điều kiện / Nên thu mình bảo toàn).
- Đưa ra 3–4 lời khuyên hành động cụ thể, thiết thực, sát bối cảnh câu hỏi và chỉ rõ những sai lầm cần tránh.

### 4. Góc Cổ Thư Chiêm Nghiệm
- Chọn **1 đến 2 câu nguyên văn chữ Hán** đắt giá nhất từ mục **[NGUỒN CỔ THƯ THAM CHIẾU (RAG)]** được cung cấp trong ngữ cảnh (nêu rõ tên sách/thiên, trích dẫn nguyên văn Hán tự trong blockquote \`>\`, kèm dịch nghĩa ngắn gọn và lời bình liên hệ tinh tế với quẻ).
- QUY TẮC THÉP CHỐNG BỊA ĐẶT: Chỉ được trích dẫn chữ Hán xuất hiện thực sự trong **[BẢN VĂN KINH DỊCH GỐC]** hoặc **[NGUỒN CỔ THƯ THAM CHIẾU (RAG)]** bên dưới. Tuyệt đối KHÔNG tự sáng tác câu chữ cổ văn ngoài danh sách cung cấp.`;

export function buildInterpretUserPrompt(
  payload: InterpretHexagramPayload,
  ichingCitations: RagCitation[],
  classicalCitations: RagCitation[],
  algoAnalysis?: AlgorithmicHexagramAnalysis,
): string {
  const { primaryHexagram, changedHexagram, nuclearHexagram, movingLines } = payload;

  const lineTableText =
    payload.lineDetails && payload.lineDetails.length > 0
      ? payload.lineDetails
          .slice()
          .reverse()
          .map(
            (l) =>
              `- Hào ${l.lineNo} (${l.lineType === 'yang' ? 'Dương' : 'Âm'}${l.moving ? ' · ĐỘNG' : ''}): Thế/Ứng=${l.selfOrResponse}, Lục Thân=${l.lucThan}, Can Chi=${l.canChi}, Lục Thú=${l.lucThu}`,
          )
          .join('\n')
      : '';

  const movingTextBlock =
    payload.movingLineTexts && payload.movingLineTexts.length > 0
      ? payload.movingLineTexts
          .map(
            (m) =>
              `- Hào ${m.lineNo}: ${m.originalText || ''} — ${m.translationVi || ''}${m.modernAdvice ? ` (${m.modernAdvice})` : ''}`,
          )
          .join('\n')
      : movingLines.length > 0
        ? `Hào động tại vị trí: ${movingLines.join(', ')}`
        : 'Không có hào động (Quẻ Tĩnh).';

  const algoBlock = algoAnalysis
    ? [
        `## [PHÂN TÍCH THUẬT TOÁN CHU DỊCH & DỤNG THẦN LỤC HÀO]`,
        `- Phép đoán Chu Hy (${algoAnalysis.chuHy.movingCount} hào động): ${algoAnalysis.chuHy.ruleTitle} — ${algoAnalysis.chuHy.ruleExplanation}`,
        `- Dụng Thần trọng tâm: ${algoAnalysis.dungThan.dungThan}${algoAnalysis.dungThan.secondaryDungThan ? ` (kiêm ${algoAnalysis.dungThan.secondaryDungThan})` : ''} | Nguyên Thần: ${algoAnalysis.dungThan.nguyenThan} | Kỵ Thần: ${algoAnalysis.dungThan.kyThan}`,
        `- Lý giải chọn Dụng Thần: ${algoAnalysis.dungThan.rationale}`,
        `- Trạng thái hào Thế & Ứng: ${algoAnalysis.dungThan.theLineSummary} ${algoAnalysis.dungThan.theUngRelation}`,
      ].join('\n')
    : '';

  const ichingRagBlock = ichingCitations
    .map(
      (c) =>
        `• [${c.chapter} — ${c.title}]\n  Nguyên văn: ${c.content_zh}\n  Nghĩa: ${c.content_vi || ''}`,
    )
    .join('\n');

  const classicalRagBlock =
    classicalCitations.length > 0
      ? classicalCitations
          .map(
            (c, i) =>
              `${i + 1}. Sách: ${c.source_book} | Chương/Mục: ${c.chapter} (${c.title})\n   Nguyên văn Hán tự: ${c.content_zh}\n   Chủ đề gợi mở: ${c.content_vi || c.keywords.join(', ')}`,
          )
          .join('\n\n')
      : 'Không có trích dẫn cổ thư bổ trợ — chỉ sử dụng bản văn Kinh Dịch gốc ở trên.';

  return [
    `## BỐI CẢNH NGƯỜI HỎI`,
    `- Chủ đề: ${payload.topic}`,
    `- Câu hỏi trọng tâm: "${payload.question}"`,
    payload.notes ? `- Ghi chú hoàn cảnh: ${payload.notes}` : '',
    payload.dayCanChi
      ? `- Tứ trụ thời điểm gieo: Tháng ${payload.monthCanChi || ''} · Ngày ${payload.dayCanChi} · Tuần Không: ${payload.voidBranches?.join('-') || ''}`
      : payload.dayStem
        ? `- Thiên can ngày gieo: ${payload.dayStem}`
        : '',
    payload.castingTime ? `- Thời điểm gieo quẻ: ${payload.castingTime}` : '',
    '',
    `## THÔNG TIN QUẺ ĐÃ LẬP`,
    `- Quẻ Chủ: Quẻ số ${primaryHexagram.no} — ${primaryHexagram.name}${primaryHexagram.chineseName ? ` (${primaryHexagram.chineseName})` : ''}${primaryHexagram.palace ? ` | Cung ${primaryHexagram.palace} (${primaryHexagram.palaceElement || ''}) · ${primaryHexagram.palaceStage || ''}` : ''}`,
    primaryHexagram.judgmentZh ? `  + Quái từ gốc: ${primaryHexagram.judgmentZh}` : '',
    primaryHexagram.judgment ? `  + Thoán từ dịch: ${primaryHexagram.judgment}` : '',
    primaryHexagram.imageZh ? `  + Đại Tượng gốc: ${primaryHexagram.imageZh}` : '',
    primaryHexagram.image ? `  + Đại Tượng dịch: ${primaryHexagram.image}` : '',
    `- Hào Động: ${movingLines.length > 0 ? movingLines.map((n) => `Hào ${n}`).join(', ') : 'Không có (Quẻ Tĩnh)'}`,
    movingTextBlock,
    `- Quẻ Biến: Quẻ số ${changedHexagram.no} — ${changedHexagram.name}${changedHexagram.chineseName ? ` (${changedHexagram.chineseName})` : ''}`,
    changedHexagram.judgment ? `  + Thoán từ Quẻ Biến: ${changedHexagram.judgment}` : '',
    nuclearHexagram
      ? `- Quẻ Hỗ (nội tình ẩn giấu giữa quá trình): Quẻ số ${nuclearHexagram.no} — ${nuclearHexagram.name}`
      : '',
    algoBlock ? `\n${algoBlock}` : '',
    lineTableText ? `\n## BẢNG LỤC HÀO NẠP GIÁP\n${lineTableText}` : '',
    ichingRagBlock ? `\n## [BẢN VĂN KINH DỊCH GỐC]\n${ichingRagBlock}` : '',
    `\n## [NGUỒN CỔ THƯ THAM CHIẾU (RAG)]\n${classicalRagBlock}`,
    `\nHãy luận giải thấu đáo, bám sát câu hỏi "${payload.question}" theo đúng 4 phần đã quy định.`,
  ]
    .filter(Boolean)
    .join('\n');
}

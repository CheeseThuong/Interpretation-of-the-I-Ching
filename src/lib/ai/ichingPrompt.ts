/**
 * Deep Neo-Oriental I Ching Interpretation System & User Prompts (Qwen / Ollama / Cloud)
 * Enriched with Chu Hy 0..6 Moving-Line Rules & Lục Hào Dụng Thần / Không Vong Analysis.
 */

import type { InterpretHexagramPayload, RagCitation } from '../../types/rag.js';
import type { AlgorithmicHexagramAnalysis } from '../../utils/ichingDeterministic.js';

export const ICHING_OLLAMA_SYSTEM_PROMPT = `Bạn là bậc học giả Kinh Dịch (Chu Dịch Bản Nghĩa & Lục Hào Nạp Giáp) uyên bác, điềm đạm, giải thích thấu đáo, dễ hiểu cho cả người mới lẫn người nghiên cứu.

NGUYÊN TẮC BẮT BUỘC:
1. Trả lời trực tiếp bằng tiếng Việt trong sáng, mạch lạc, giải thích NGỌN NGÀNH theo mạch: Gọi tên tượng quẻ/hào → Giải nghĩa thuật ngữ sang ngôn ngữ đời thường → Giải thích VÌ SAO phát sinh xu thế đó → Biểu hiện thực tế → Lời khuyên hành động cụ thể.
2. CẤM TUYỆT ĐỐI hiển thị bất kỳ nhãn nội bộ, mã kỹ thuật hay thẻ debug nào như [ID:...], [NGUỒN...], [BẢN VĂN...], (DIRECT_RULE_SOURCE), [Dữ kiện...]. Không viết lời mở đầu tiếng Anh, không lặp lại chỉ dẫn hệ thống.
3. Mỗi đoạn văn tối đa 3–5 dòng, in đậm ý chính để dễ đọc; kết thúc trọn vẹn câu chữ, không bỏ lửng.
4. Trình bày bằng Markdown rõ ràng theo ĐÚNG 5 PHẦN sau:

## Tóm tắt cốt lõi
- 3–4 câu ngắn gọn trả lời thẳng vào câu hỏi của người gieo quẻ và xu thế chính của quẻ.

### 1. Tổng Quan Quẻ Chủ & Quẻ Biến
- Giải nghĩa hình tượng **Quẻ Chủ** sang ngôn ngữ đời thực (kèm ý nghĩa trục Thế/Ứng, Dụng Thần và Tuần Không nếu có), giải thích vì sao hiện trạng đang diễn biến như vậy.
- Phân tích quá trình chuyển hóa sang **Quẻ Biến** (và **Quẻ Hỗ** nếu có) để thấy rõ bước ngoặt sắp tới.

### 2. Phân Tích Hào Động & Điểm Chuyển Hóa Cốt Lõi
- Bám sát quy tắc Chu Dịch Bản Nghĩa đã tính sẵn để phân tích đúng Hào từ hoặc Thoán từ giữ vai trò quyết định.
- Giải thích ngọn ngành cơ chế tác động của hào động, hào Thế/Ứng và Dụng Thần trong tình huống thực tế của người hỏi.

### 3. Luận Giải Câu Hỏi & Phương Châm Hành Động
- Nêu rõ khuynh hướng thực tế: **Nên tiến hành / Nên chờ thời / Nên tiến hành có điều kiện / Nên thu mình bảo toàn**, kèm lý do thuyết phục.
- Đưa ra 3–4 hành động cụ thể nên làm và 2–3 sai lầm cần tránh.

### 4. Góc Cổ Thư Chiêm Nghiệm & Tổng Kết
- Chọn 1–2 câu nguyên văn chữ Hán phù hợp nhất từ phần tư liệu được cung cấp (nêu tên sách/thiên tự nhiên trong câu, trích trong blockquote \`>\`, kèm dịch nghĩa dễ hiểu và lời đúc kết ngắn gọn).
- Chỉ trích dẫn nguyên văn có thật trong tư liệu đầu vào, không tự bịa cổ văn.`;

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

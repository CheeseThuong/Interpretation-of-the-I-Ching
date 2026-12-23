import type { ScoredChoice, RiskLevel, UrgencyLevel } from '../types/index.js';
import { decisionKeywords } from '../data/shared.js';
import { hashText } from './hexagram.js';

function clamp(v: number, min = 5, max = 98): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

/**
 * Multi-Criteria Decision Analysis (MCDA) with 4 weighted dimensions:
 * - Feasibility (Khả thi ngay trong bối cảnh & độ gấp)
 * - Long-term Value (Giá trị tích lũy dài hạn — tinh thần Chu Dịch "Lợi Trinh")
 * - Safety / Risk Control (Kiểm soát rủi ro theo khẩu vị người dùng)
 * - Reversibility (Khả năng điều chỉnh / thu hồi nếu biến động)
 */
export function evaluateChoiceDetailed(
  choice: string,
  context: string,
  riskLevel: RiskLevel,
  urgency: UrgencyLevel,
): ScoredChoice {
  const choiceLower = choice.toLowerCase();
  const fullText = `${choice} ${context}`.toLowerCase();

  const countHits = (words: string[], target = choiceLower) =>
    words.filter((w) => target.includes(w)).length;

  const safeHits = countHits([
    ...(decisionKeywords.safe ?? []),
    'chuẩn bị', 'từng bước', 'thử nghiệm', 'dự phòng', 'khảo sát', 'kiểm tra', 'tiết kiệm',
  ]);
  const boldHits = countHits([
    ...(decisionKeywords.bold ?? []),
    'triển khai', 'quyết', 'ký', 'chốt', 'mở rộng', 'làm ngay',
  ]);
  const riskHits = countHits(
    [...(decisionKeywords.risk ?? []), 'tất tay', 'vay thêm', 'liều', 'bỏ ngang', 'nóng vội'],
    fullText,
  );
  const reversibleHits = countHits([
    'thử', 'tạm', 'giai đoạn', 'nhỏ', 'chờ', 'đàm phán', 'hỏi thêm', 'xem xét',
  ]);

  // 1. Feasibility (Khả thi theo độ gấp)
  let feasibility = 62;
  if (urgency === 'high') {
    feasibility += boldHits * 9 - (choiceLower.includes('chờ') ? 10 : 0);
  } else if (urgency === 'low') {
    feasibility += safeHits * 7 + (choiceLower.includes('chờ') ? 8 : 0);
  } else {
    feasibility += (safeHits + boldHits) * 5;
  }
  if (choice.trim().length >= 12) feasibility += 5;

  // 2. Long-term Value (Lợi ích dài hạn)
  let longTermValue = 60 + safeHits * 6 + boldHits * 5;
  if (/lâu dài|bền vững|học|nền tảng|tích lũy|phát triển/.test(fullText)) {
    longTermValue += 10;
  }
  if (/từ bỏ|buông xuôi/.test(choiceLower) && !/tập trung/.test(choiceLower)) {
    longTermValue -= 8;
  }

  // 3. Safety (An toàn rủi ro)
  const riskPenaltyFactor = riskLevel === 'low' ? 11 : riskLevel === 'medium' ? 6 : 3;
  let safety = 70 + safeHits * 7 - boldHits * (riskLevel === 'low' ? 5 : 1) - riskHits * riskPenaltyFactor;
  if (riskLevel === 'high' && boldHits > 0) safety += 6;

  // 4. Reversibility (Khả năng xoay chuyển / đảo ngược)
  const reversibility = 58 + reversibleHits * 9 + safeHits * 4 - (boldHits > 1 ? 8 : 0);

  // Small deterministic tie-breaker (+/- 3 points) so identical-pattern lines don't tie flatly
  const tieBreaker = (hashText(`${choice}|${context}`) % 7) - 3;

  const f = clamp(feasibility);
  const l = clamp(longTermValue);
  const s = clamp(safety);
  const r = clamp(reversibility);

  // Dynamic weights based on user's risk tolerance & urgency
  const wFeas = urgency === 'high' ? 0.34 : 0.24;
  const wLong = 0.28;
  const wSafe = riskLevel === 'low' ? 0.30 : riskLevel === 'medium' ? 0.26 : 0.18;
  const wRev = 1 - (wFeas + wLong + wSafe);

  const weighted = f * wFeas + l * wLong + s * wSafe + r * wRev + tieBreaker;
  const finalScore = clamp(weighted, 8, 97);

  let rationale = 'Cân bằng hài hòa giữa tính khả thi và kiểm soát rủi ro.';
  if (s >= 75 && r >= 70) {
    rationale = 'Độ an toàn cao, bảo toàn đường lui (dễ điều chỉnh nếu bối cảnh biến chuyển).';
  } else if (f >= 75 && urgency === 'high') {
    rationale = 'Phù hợp nhịp độ cần quyết nhanh, giải quyết trực diện áp lực thời gian.';
  } else if (l >= 75) {
    rationale = 'Tối ưu giá trị tích lũy dài hạn theo tinh thần bền chính (Lợi Trinh).';
  } else if (s < 50) {
    rationale = 'Biên độ rủi ro khá lớn so với mức chịu đựng đã chọn — cần thêm phương án dự phòng.';
  }

  return {
    choice,
    score: finalScore,
    metrics: {
      feasibility: f,
      longTermValue: l,
      safety: s,
      reversibility: r,
    },
    rationale,
  };
}

export function scoreChoice(
  choice: string,
  context: string,
  riskLevel: RiskLevel,
  urgency: UrgencyLevel,
): number {
  return evaluateChoiceDetailed(choice, context, riskLevel, urgency).score;
}

export function rankChoices(
  choices: string[],
  context: string,
  riskLevel: RiskLevel,
  urgency: UrgencyLevel,
): ScoredChoice[] {
  return choices
    .filter(Boolean)
    .map((choice) => evaluateChoiceDetailed(choice, context, riskLevel, urgency))
    .sort((a, b) => b.score - a.score);
}

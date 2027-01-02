/**
 * 3-Dimensional Question Intent Router, Time Horizon Parser & Deterministic Future Window Scanner
 * for Tử Vi Đẩu Số Deep Q&A (`Hỏi Đáp Chuyên Sâu`).
 *
 * Pure, deterministic functions — zero LLM guesswork, zero hallucinated future stars:
 * 1. `extractCleanRawQuestion`: strips any accidental prompt wrapper so only raw user intent flows downstream.
 * 2. `routeZiWeiQuestion`: classifies along 3 axes:
 *    - Dimension 1: `topic` (7 life domains) + exact related palace cluster (prioritizing topic over current tab).
 *    - Dimension 2: `questionType` (6 intents: progression, future_forecast, timing_window, decision, root_cause, remedy).
 *    - Dimension 3: `horizon` (`explicit_year`, `short_term`, `mid_term`, `long_term`).
 * 3. `scanFutureWindows`: pre-computes exact annual stars, Song Tinh, current/next Đại Hạn,
 *    An Thân / Phúc Đức long-term anchors, and multi-layer (>= 2 layers) convergence windows
 *    (`opportunityYears` & `cautionYears`) for explicit year or 5-year scans.
 */

import { calculateZiWeiChart } from './engine.js';
import {
  computeZiWeiDeepAnalytics,
  type DoubleStarResonance,
  type PalaceFlyingStars,
} from './deepAnalytics.js';
import type { PalaceData, PalaceKey, ZiWeiChart } from './types.js';

export type QaTopic =
  | 'health'
  | 'career'
  | 'finance'
  | 'love_marriage'
  | 'family_property'
  | 'social_travel'
  | 'general_fortune';

export type QaQuestionType =
  | 'progression'
  | 'future_forecast'
  | 'timing_window'
  | 'decision'
  | 'root_cause'
  | 'remedy';

export type QaTimeHorizonKind =
  | 'explicit_year'
  | 'short_term'
  | 'mid_term'
  | 'long_term';

export interface QaTimeHorizon {
  kind: QaTimeHorizonKind;
  explicitYears: number[];
  primaryTargetYear: number;
  scanYears: number[];
  labelVi: string;
}

export interface QaConversationTurn {
  role: 'user' | 'assistant';
  text: string;
  resolvedYear?: number;
  resolvedTopic?: QaTopic;
  resolvedPalaceKey?: PalaceKey;
}

export interface QuestionRouteResult {
  rawQuestion: string;
  topic: QaTopic;
  secondaryTopics: QaTopic[];
  topicLabelVi: string;
  questionType: QaQuestionType;
  questionTypeLabelVi: string;
  horizon: QaTimeHorizon;
  primaryPalaceKey: PalaceKey;
  relatedPalaceKeys: PalaceKey[];
  palaceSource: 'topic_inferred' | 'active_palace_fallback';
  searchKeywords: string[];
  asksWorstPalace: boolean;
  asksBestPalace: boolean;
  asksOverallScore: boolean;
  asksDangerPeriods: boolean;
  inheritedFromHistory: boolean;
}

export interface MajorCycleSummary {
  index: number;
  palaceKey: PalaceKey;
  palaceName: string;
  stem: string;
  branch: string;
  element: string;
  startAge: number;
  endAge: number;
  startYear: number;
  endYear: number;
  majorStars: string[];
  auspiciousStars: string[];
  maleficStars: string[];
  hasTuan: boolean;
  hasTriet: boolean;
  flyingStars: PalaceFlyingStars;
}

export interface YearWindowSnapshot {
  year: number;
  yearPillarLabel: string;
  lunarAge: number;
  activeMajorPeriodPalaceKey: PalaceKey | null;
  activeMajorPeriodPalaceName: string;
  activeMajorPeriodRange: string;
  luuThaiTuePalaceKey: PalaceKey;
  luuThaiTuePalaceName: string;
  tieuHanPalaceKey: PalaceKey;
  tieuHanPalaceName: string;
  relevantLuuTuHoa: Array<{
    type: string;
    starName: string;
    palaceKey: PalaceKey;
    palaceName: string;
  }>;
  relevantDoubleStars: DoubleStarResonance[];
  /** Number of distinct layers converging on topic cluster (Bản mệnh, Đại hạn, Lưu niên/Song Tinh) */
  convergenceLayerCount: number;
  convergedLayerLabels: string[];
  opportunityScore: number;
  cautionScore: number;
  opportunityEvidence: string[];
  cautionEvidence: string[];
}

export interface ConvergenceWindowHighlight {
  year: number;
  yearPillarLabel: string;
  lunarAge: number;
  kind: 'opportunity' | 'caution';
  convergenceLayerCount: number;
  convergedLayerLabels: string[];
  headlineVi: string;
  evidenceLines: string[];
  conditionVi: string;
  prepAdviceVi: string;
}

export interface LongTermAnchors {
  menhPalaceName: string;
  menhBranch: string;
  menhMajorStars: string[];
  thanPalaceKey: PalaceKey;
  thanPalaceName: string;
  thanBranch: string;
  thanMajorStars: string[];
  thanAuspicious: string[];
  thanMalefics: string[];
  thanShiftSummaryVi: string;
  phucDucBranch: string;
  phucDucMajorStars: string[];
  phucDucSummaryVi: string;
  futureMajorCycles: MajorCycleSummary[];
}

export interface FutureWindowScanResult {
  topic: QaTopic;
  horizon: QaTimeHorizon;
  primaryYearChart: ZiWeiChart;
  clusterPalaceKeys: PalaceKey[];
  currentMajorCycle: MajorCycleSummary | null;
  nextMajorCycle: MajorCycleSummary | null;
  yearsUntilNextMajorCycle: number | null;
  yearSnapshots: YearWindowSnapshot[];
  opportunityYears: ConvergenceWindowHighlight[];
  cautionYears: ConvergenceWindowHighlight[];
  longTermAnchors: LongTermAnchors;
}

const TOPIC_LABELS_VI: Record<QaTopic, string> = {
  health: 'Sức khỏe, Thể lực & Nhịp dưỡng sinh (Tật Ách)',
  career: 'Sự nghiệp, Công việc & Thăng tiến (Quan Lộc)',
  finance: 'Tài chính, Dòng tiền & Tích lũy (Tài Bạch – Huynh Đệ)',
  love_marriage: 'Tình cảm, Nhân duyên & Hôn nhân (Phu Thê)',
  family_property: 'Gia đạo, Điền trạch & Người thân (Điền – Phụ – Tử – Huynh)',
  social_travel: 'Xuất hành, Di chuyển & Quan hệ hợp tác (Thiên Di – Nô Bộc)',
  general_fortune: 'Tổng quan Vận trình & Chuyển vận (Mệnh – Thân – Phúc)',
};

const QUESTION_TYPE_LABELS_VI: Record<QaQuestionType, string> = {
  progression: 'Diễn biến hiện tại & tiến trình',
  future_forecast: 'Xu hướng tương lai & tầm nhìn vận trình',
  timing_window: 'Cửa sổ thời điểm thuận/kỵ',
  decision: 'Cân nhắc quyết định & quản trị rủi ro',
  root_cause: 'Phân tích căn nguyên gốc rễ',
  remedy: 'Phương pháp chế hóa & điều chỉnh thực tế',
};

const PALACE_TO_DEFAULT_TOPIC: Record<PalaceKey, QaTopic> = {
  tat_ach: 'health',
  quan_loc: 'career',
  tai_bach: 'finance',
  huynh_de: 'finance',
  phu_the: 'love_marriage',
  dien_trach: 'family_property',
  phu_mau: 'family_property',
  tu_tuc: 'family_property',
  thien_di: 'social_travel',
  no_boc: 'social_travel',
  menh: 'general_fortune',
  phuc_duc: 'general_fortune',
};

const TOPIC_CLUSTERS: Record<QaTopic, { primary: PalaceKey; related: PalaceKey[] }> = {
  health: {
    primary: 'tat_ach',
    related: ['tat_ach', 'menh', 'phuc_duc'],
  },
  career: {
    primary: 'quan_loc',
    related: ['quan_loc', 'menh', 'thien_di', 'tai_bach', 'phu_mau'],
  },
  finance: {
    primary: 'tai_bach',
    related: ['tai_bach', 'huynh_de', 'dien_trach', 'phuc_duc', 'quan_loc'],
  },
  love_marriage: {
    primary: 'phu_the',
    related: ['phu_the', 'menh', 'phuc_duc', 'tu_tuc', 'no_boc'],
  },
  family_property: {
    primary: 'dien_trach',
    related: ['dien_trach', 'phu_mau', 'tu_tuc', 'huynh_de'],
  },
  social_travel: {
    primary: 'thien_di',
    related: ['thien_di', 'no_boc', 'quan_loc', 'menh'],
  },
  general_fortune: {
    primary: 'menh',
    related: ['menh', 'phuc_duc', 'quan_loc', 'tai_bach', 'dien_trach'],
  },
};

/**
 * Strips any accidental legacy prompt wrappers (e.g. `Câu hỏi của mệnh chủ: "..." \nHãy trả lời trực diện...`)
 * so ONLY the user's actual question is routed, searched in RAG, and echoed in UI.
 */
export function extractCleanRawQuestion(input: string): string {
  let clean = (input || '').trim();
  if (!clean) return '';

  const quotedMatch = clean.match(/Câu hỏi của mệnh chủ:\s*[“"]([^”"\n]+)[”"]/i);
  if (quotedMatch?.[1]) {
    clean = quotedMatch[1].trim();
  } else {
    clean = clean
      .replace(/^Câu hỏi của mệnh chủ:\s*/i, '')
      .replace(/\n*Hãy trả lời trực diện[\s\S]*$/i, '')
      .replace(/\n*YÊU CẦU:\s*/i, '')
      .trim();
  }

  // Strip surrounding quotation marks if whole string was wrapped
  clean = clean.replace(/^[“"]+|[”"]+$/g, '').trim();
  return clean;
}

function extractLastSessionContext(history?: QaConversationTurn[]): {
  lastYear?: number;
  lastTopic?: QaTopic;
  lastPalaceKey?: PalaceKey;
} {
  if (!history || history.length === 0) return {};
  const recent = history.slice(-6);
  let lastYear: number | undefined;
  let lastTopic: QaTopic | undefined;
  let lastPalaceKey: PalaceKey | undefined;

  for (let i = recent.length - 1; i >= 0; i--) {
    const turn = recent[i];
    if (lastYear === undefined) {
      if (typeof turn.resolvedYear === 'number' && turn.resolvedYear >= 1900 && turn.resolvedYear <= 2100) {
        lastYear = turn.resolvedYear;
      } else if (turn.role === 'user') {
        const m = turn.text.match(/\b(19\d{2}|20\d{2}|2100)\b/);
        if (m) lastYear = Number(m[1]);
      }
    }
    if (lastTopic === undefined && turn.resolvedTopic) {
      lastTopic = turn.resolvedTopic;
    }
    if (lastPalaceKey === undefined && turn.resolvedPalaceKey) {
      lastPalaceKey = turn.resolvedPalaceKey;
    }
  }

  return { lastYear, lastTopic, lastPalaceKey };
}

/**
 * Dimension 3 — Time Horizon Parser (Multi-Turn Aware).
 * Extracts explicit calendar years (e.g., 2028), resolves relative follow-ups against session memory
 * (e.g., Turn 1 = 2027 -> Turn 2 "còn năm sau thì sao?" = 2028), and determines short/mid/long-term window.
 */
export function parseTimeHorizon(
  rawQuestion: string,
  currentChartYear: number,
  history?: QaConversationTurn[],
): QaTimeHorizon {
  const q = extractCleanRawQuestion(rawQuestion);
  const lower = q.toLowerCase();
  const prevCtx = extractLastSessionContext(history);

  // 1. Explicit calendar year(s) mentioned in question (e.g. "năm 2028", "2027-2029")
  const yearMatches = [...q.matchAll(/\b(19\d{2}|20\d{2}|2100)\b/g)]
    .map((m) => Number(m[1]))
    .filter((y) => Number.isFinite(y) && y >= 1900 && y <= 2100);
  const uniqueYears = Array.from(new Set(yearMatches)).sort((a, b) => a - b);

  if (uniqueYears.length > 0) {
    const primaryTargetYear = uniqueYears[0];
    const scanYears =
      uniqueYears.length === 1
        ? [primaryTargetYear]
        : uniqueYears.slice(0, 5);
    return {
      kind: 'explicit_year',
      explicitYears: uniqueYears,
      primaryTargetYear,
      scanYears,
      labelVi:
        uniqueYears.length === 1
          ? `Năm cụ thể ${primaryTargetYear}`
          : `Các năm cụ thể ${uniqueYears.join(', ')}`,
    };
  }

  // 1b. Multi-turn relative year follow-ups ("còn năm sau thì sao?", "năm sau đó", "trong năm đó")
  if (prevCtx.lastYear !== undefined) {
    if (/năm\s+sau\s+đó|còn\s+năm\s+sau|thế\s+năm\s+sau|vậy\s+năm\s+sau|năm\s+tiếp\s+theo|năm\s+kế\s+tiếp|năm\s+sau|sang\s+năm/i.test(lower)) {
      const nextYear = Math.min(2100, prevCtx.lastYear + 1);
      return {
        kind: 'explicit_year',
        explicitYears: [nextYear],
        primaryTargetYear: nextYear,
        scanYears: [nextYear],
        labelVi: `Năm kế tiếp ${nextYear} (nối tiếp mốc ${prevCtx.lastYear})`,
      };
    }
    if (/năm\s+trước\s+đó|năm\s+liền\s+trước/i.test(lower)) {
      const prevYear = Math.max(1900, prevCtx.lastYear - 1);
      return {
        kind: 'explicit_year',
        explicitYears: [prevYear],
        primaryTargetYear: prevYear,
        scanYears: [prevYear],
        labelVi: `Năm liền trước ${prevYear} (nối tiếp mốc ${prevCtx.lastYear})`,
      };
    }
    if (/trong\s+năm\s+đó|năm\s+đó|năm\s+ấy/i.test(lower)) {
      const sameYear = prevCtx.lastYear;
      return {
        kind: 'explicit_year',
        explicitYears: [sameYear],
        primaryTargetYear: sameYear,
        scanYears: [sameYear],
        labelVi: `Năm cụ thể ${sameYear} (tiếp nối mạch hỏi đáp)`,
      };
    }
  }

  // 2. Long-term / hậu vận / cả đời
  if (
    /hậu\s+vận|về\s+già|sau\s+(?:30|35|40|45|50)\s+tuổi|trung\s+vận|lâu\s+dài|cả\s+đời|suốt\s+đời|nửa\s+đời\s+sau|tương\s+lai\s+lâu\s+dài|sau\s+này\s+có\s+(?:giàu|ổn|sướng|khá)/i.test(
      lower,
    )
  ) {
    return {
      kind: 'long_term',
      explicitYears: [],
      primaryTargetYear: currentChartYear,
      scanYears: [
        currentChartYear,
        currentChartYear + 1,
        currentChartYear + 2,
        currentChartYear + 3,
        currentChartYear + 4,
      ],
      labelVi: 'Hậu vận & tầm nhìn dài hạn (Mệnh → An Thân · Đại Hạn kế tiếp)',
    };
  }

  // 3. Mid-term / Timing window / 2–5 years ahead / next Đại Hạn
  if (
    /khi\s+nào|bao\s+giờ|năm\s+nào|tuổi\s+nào|lúc\s+nào|thời\s+điểm\s+nào|vài\s+năm\s+tới|mấy\s+năm\s+tới|[2-5]\s*năm\s+tới|2\s*[-–]\s*5\s*năm|đại\s+hạn\s+(?:tới|sau|kế\s+tiếp)|hết\s+đại\s+hạn|sắp\s+tới|tương\s+lai|đổi\s+vận/i.test(
      lower,
    )
  ) {
    return {
      kind: 'mid_term',
      explicitYears: [],
      primaryTargetYear: currentChartYear,
      scanYears: [
        currentChartYear,
        currentChartYear + 1,
        currentChartYear + 2,
        currentChartYear + 3,
        currentChartYear + 4,
      ],
      labelVi: `Trung hạn 5 năm (${currentChartYear}–${currentChartYear + 4}) & chu kỳ Đại Hạn`,
    };
  }

  // 4. Short-term ("năm sau" shifts primary target year to currentChartYear + 1)
  if (/năm\s+sau|năm\s+tới|sang\s+năm/i.test(lower)) {
    const nextYear = currentChartYear + 1;
    return {
      kind: 'short_term',
      explicitYears: [],
      primaryTargetYear: nextYear,
      scanYears: [currentChartYear, nextYear],
      labelVi: `Ngắn hạn (Năm ${nextYear} & bước nối từ ${currentChartYear})`,
    };
  }

  return {
    kind: 'short_term',
    explicitYears: [],
    primaryTargetYear: currentChartYear,
    scanYears: [currentChartYear, currentChartYear + 1],
    labelVi: `Hiện tại & ngắn hạn (Năm ${currentChartYear})`,
  };
}

/**
 * 3-Dimensional Question Intent Router (`topic` × `questionType` × `timeHorizon`) with Multi-Turn Memory
 * & Scoring Engine Intent Detection (worst palace, best palace, overall score).
 */
export function routeZiWeiQuestion(
  rawQuestionInput: string,
  activePalaceKey?: PalaceKey,
  currentChartYear = new Date().getFullYear(),
  history?: QaConversationTurn[],
): QuestionRouteResult {
  const rawQuestion = extractCleanRawQuestion(rawQuestionInput);
  const lower = rawQuestion.toLowerCase();
  const prevCtx = extractLastSessionContext(history);

  // Detect explicit Scoring Engine / ranking questions
  const asksWorstPalace =
    /cung\s+(?:nào\s+)?(?:xấu|yếu|kém|bất\s*lợi|nặng|cần\s*lưu\s*tâm)\s+nhất|điểm\s+yếu\s+nhất\s+(?:trên|của|trong)\s+lá\s+số|mắt\s+xích\s+yếu\s+nhất|cung\s+xấu\s+nhất/i.test(
      lower,
    );
  const asksBestPalace =
    /cung\s+(?:nào\s+)?(?:đẹp|tốt|mạnh|sáng|vượng)\s+nhất|điểm\s+mạnh\s+nhất\s+(?:trên|của|trong)\s+lá\s+số|cung\s+đẹp\s+nhất/i.test(
      lower,
    );
  const asksOverallScore =
    /mấy\s+điểm|bao\s+nhiêu\s+điểm|chấm\s+điểm|tổng\s+điểm|hạng\s+cách|xếp\s+hạng\s+(?:lá\s+số|12\s+cung)/i.test(
      lower,
    );
  const asksDangerPeriods =
    /nguy\s*hiểm\s*nhất|hạn\s+(?:nặng|xấu|nguy\s*hiểm|đáng\s*sợ)\s+nhất|năm\s+nào\s+(?:xấu|nguy\s*hiểm|nặng|dễ\s*mất\s*trắng|dễ\s*tai\s*nạn|dễ\s*phá\s*sản)|giai\s*đoạn\s+nào[^?.\n]{0,60}(?:nguy\s*hiểm|mất\s*trắng|phá\s*sản|tai\s*nạn|biến\s*cố|xấu\s*nhất)|dễ\s*(?:mất\s*trắng|phá\s*sản|vỡ\s*nợ|tai\s*nạn\s*nặng|gặp\s*tai\s*nạn)|đại\s*hung|đại\s*họa|năm\s+đỏ|vận\s+hạn\s+nguy\s*hiểm/i.test(
      lower,
    );

  // 1. Score all 6 domain topics strictly from rawQuestion
  const topicMatchers: Array<{ topic: QaTopic; re: RegExp; weight: number }> = [
    {
      topic: 'health',
      re: /bệnh\s*tật|sức\s*khỏe|tai\s*nạn|phẫu\s*thuật|mổ\s*xẻ|ốm\s*đau|đau\s*ốm|mất\s*ngủ|giấc\s*ngủ|thể\s*lực|tim\s*mạch|huyết\s*áp|dạ\s*dày|tiêu\s*hóa|xương\s*khớp|thần\s*kinh|stress|trầm\s*cảm|tật\s*ách|chữa\s*bệnh|bệnh\s+gì|hay\s+bệnh|nhập\s*viện/gi,
      weight: 3,
    },
    {
      topic: 'love_marriage',
      re: /tình\s*duyên|tình\s*cảm|người\s*yêu|kết\s*hôn|lập\s*gia\s*đình|cưới|ly\s*hôn|vợ\s*chồng|bạn\s*đời|phối\s*ngẫu|hôn\s*nhân|phu\s*thê|chia\s*tay|ngoại\s*tình|độc\s*thân|gặp\s+người\s+phù\s+hợp|yêu\s+đương/gi,
      weight: 3,
    },
    {
      topic: 'career',
      re: /sự\s*nghiệp|công\s*việc|nghề\s*nghiệp|thăng\s*tiến|nhảy\s*việc|chuyển\s*việc|đổi\s*việc|nghỉ\s*việc|quan\s*lộc|công\s*danh|khởi\s*nghiệp|sếp|cấp\s*trên|chức\s*vụ|làm\s*chủ|thăng\s*chức/gi,
      weight: 3,
    },
    {
      topic: 'finance',
      re: /tài\s*chính|tiền\s*bạc|giàu|nghèo|đầu\s*tư|nợ\s*nần|mua\s*bán|làm\s*ăn|kinh\s*doanh|mất\s*tiền|hao\s*tiền|thu\s*nhập|kiếm\s*tiền|tích\s*lũy|dòng\s*tiền|tài\s*bạch|vay\s*mượn|cổ\s*phiếu|tài\s*lộc|khá\s*giả/gi,
      weight: 3,
    },
    {
      topic: 'family_property',
      re: /nhà\s*cửa|đất\s*đai|bất\s*động\s*sản|mua\s*nhà|bán\s*nhà|chuyển\s*nhà|sửa\s*nhà|sửa\s*chữa|chỗ\s*ở|điền\s*trạch|cha\s*mẹ|bố\s*mẹ|phụ\s*mẫu|con\s*cái|sinh\s*con|tử\s*tức|gia\s*đạo|anh\s*chị\s*em|huynh\s*đệ|tổ\s*ấm/gi,
      weight: 3,
    },
    {
      topic: 'social_travel',
      re: /xuất\s*hành|đi\s*xa|định\s*cư|xuất\s*ngoại|du\s*học|nước\s*ngoài|thiên\s*di|bạn\s*bè|đối\s*tác|hợp\s*tác|hùn\s*hạp|đồng\s*nghiệp|cấp\s*dưới|khách\s*hàng|nô\s*bộc|thị\s*phi/gi,
      weight: 2.8,
    },
  ];

  const topicScores = new Map<QaTopic, number>();
  for (const m of topicMatchers) {
    const matches = lower.match(m.re);
    if (matches && matches.length > 0) {
      topicScores.set(m.topic, (topicScores.get(m.topic) ?? 0) + matches.length * m.weight);
    }
  }

  const rankedTopics = [...topicScores.entries()].sort((a, b) => b[1] - a[1]);

  let topic: QaTopic;
  let secondaryTopics: QaTopic[] = [];
  let palaceSource: 'topic_inferred' | 'active_palace_fallback';
  let inheritedFromHistory = false;

  if (rankedTopics.length > 0) {
    topic = rankedTopics[0][0];
    secondaryTopics = rankedTopics.slice(1, 3).map((x) => x[0]);
    palaceSource = 'topic_inferred';
  } else if (asksWorstPalace || asksBestPalace || asksOverallScore || asksDangerPeriods) {
    topic = 'general_fortune';
    palaceSource = 'topic_inferred';
  } else if (
    prevCtx.lastTopic &&
    /còn\s+năm|thế\s+năm|vậy\s+năm|năm\s+sau|năm\s+đó|năm\s+ấy|thế\s+còn|còn\s+sao|hóa\s+giải\s+thế\s+nào|cách\s+hóa\s+giải/i.test(
      lower,
    )
  ) {
    topic = prevCtx.lastTopic;
    palaceSource = 'topic_inferred';
    inheritedFromHistory = true;
  } else if (
    /hậu\s*vận|đổi\s*vận|tổng\s*quan|vận\s*hạn|tương\s*lai|cả\s*đời|về\s*già|đại\s*hạn/i.test(lower)
  ) {
    topic = 'general_fortune';
    palaceSource = 'topic_inferred';
  } else if (activePalaceKey) {
    topic = PALACE_TO_DEFAULT_TOPIC[activePalaceKey];
    palaceSource = 'active_palace_fallback';
  } else {
    topic = 'general_fortune';
    palaceSource = 'active_palace_fallback';
  }

  // Refine primary palace within family_property or social_travel when user asks specifically
  let primaryPalaceKey: PalaceKey =
    inheritedFromHistory && prevCtx.lastPalaceKey
      ? prevCtx.lastPalaceKey
      : TOPIC_CLUSTERS[topic].primary;
  if (palaceSource === 'active_palace_fallback' && activePalaceKey) {
    primaryPalaceKey = activePalaceKey;
  } else if (topic === 'family_property') {
    if (/cha\s*mẹ|bố\s*mẹ|phụ\s*mẫu/i.test(lower) && !/nhà|đất|điền\s*trạch|chỗ\s*ở/i.test(lower)) {
      primaryPalaceKey = 'phu_mau';
    } else if (/con\s*cái|sinh\s*con|tử\s*tức/i.test(lower) && !/nhà|đất|điền\s*trạch/i.test(lower)) {
      primaryPalaceKey = 'tu_tuc';
    } else if (/anh\s*chị\s*em|huynh\s*đệ/i.test(lower) && !/nhà|đất/i.test(lower)) {
      primaryPalaceKey = 'huynh_de';
    }
  } else if (topic === 'social_travel') {
    if (/bạn\s*bè|đối\s*tác|hợp\s*tác|hùn\s*hạp|đồng\s*nghiệp|cấp\s*dưới|khách\s*hàng|nô\s*bộc/i.test(lower)) {
      primaryPalaceKey = 'no_boc';
    }
  }

  // Combine related palace cluster (primary first, plus secondary topic primary & key palaces)
  const relatedSet = new Set<PalaceKey>([primaryPalaceKey, ...TOPIC_CLUSTERS[topic].related]);
  for (const sec of secondaryTopics) {
    for (const pk of TOPIC_CLUSTERS[sec].related.slice(0, 3)) {
      relatedSet.add(pk);
    }
  }
  const relatedPalaceKeys = [...relatedSet];

  // 2. Classify Question Type (Dimension 2)
  let questionType: QaQuestionType = 'progression';
  if (
    asksDangerPeriods ||
    /khi\s+nào|bao\s+giờ|năm\s+nào|tháng\s+nào|tuổi\s+nào|lúc\s+nào|thời\s+điểm\s+nào|bao\s+lâu|giai\s+đoạn\s+nào/i.test(
      lower,
    )
  ) {
    questionType = 'timing_window';
  } else if (
    /có\s+nên|nên\s+chọn|nên\s+hay\s+không|có\s+rủi\s+ro|có\s+mất\s+tiền|có\s+nên\s+chuyển|có\s+nên\s+đổi|có\s+nên\s+đầu\s+tư|có\s+nên\s+mua|có\s+nên\s+cưới|có\s+nên\s+làm/i.test(
      lower,
    )
  ) {
    questionType = 'decision';
  } else if (
    /tại\s+sao|vì\s+sao|nguyên\s+nhân|do\s+đâu|lý\s+do|sao\s+lại|vì\s+đâu/i.test(lower)
  ) {
    questionType = 'root_cause';
  } else if (
    /làm\s+sao|cách\s+hóa\s+giải|hóa\s+giải|chế\s+hóa|cần\s+chú\s+ý\s+gì|kiêng\s+kỵ\s+gì|nên\s+làm\s+gì|cách\s+cải\s+thiện|khắc\s+phục/i.test(
      lower,
    )
  ) {
    questionType = 'remedy';
  } else if (
    /tương\s+lai|sắp\s+tới|vài\s+năm\s+tới|mấy\s+năm\s+tới|hậu\s+vận|về\s+già|sau\s+này|lâu\s+dài|khởi\s+sắc|đổi\s+vận|đại\s+hạn\s+tới|\b20\d{2}\b|năm\s+sau/i.test(
      lower,
    )
  ) {
    questionType = 'future_forecast';
  }

  // 3. Parse Time Horizon (Dimension 3 — with multi-turn session memory)
  let horizon = parseTimeHorizon(rawQuestion, currentChartYear, history);
  if (questionType === 'timing_window' && horizon.kind === 'short_term') {
    horizon = {
      kind: 'mid_term',
      explicitYears: [],
      primaryTargetYear: currentChartYear,
      scanYears: [
        currentChartYear,
        currentChartYear + 1,
        currentChartYear + 2,
        currentChartYear + 3,
        currentChartYear + 4,
      ],
      labelVi: `Quét cửa sổ thời điểm 5 năm (${currentChartYear}–${currentChartYear + 4})`,
    };
  }
  if (horizon.kind === 'explicit_year' && prevCtx.lastYear !== undefined) {
    inheritedFromHistory = inheritedFromHistory || !/\b(19\d{2}|20\d{2}|2100)\b/.test(rawQuestion);
  }

  // Extract clean Vietnamese topic keywords for targeted ZiWei RAG lookup (zero prompt wrapper!)
  const stopWords = new Set([
    'tôi',
    'của',
    'có',
    'không',
    'như',
    'thế',
    'nào',
    'cho',
    'hỏi',
    'về',
    'và',
    'hay',
    'là',
    'bị',
    'được',
    'với',
    'trong',
    'này',
    'kia',
    'sẽ',
    'đang',
    'rồi',
    'lại',
    'một',
    'những',
    'các',
    'nên',
  ]);
  const searchKeywords = rawQuestion
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !stopWords.has(w))
    .slice(0, 10);

  return {
    rawQuestion,
    topic,
    secondaryTopics,
    topicLabelVi: TOPIC_LABELS_VI[topic],
    questionType,
    questionTypeLabelVi: QUESTION_TYPE_LABELS_VI[questionType],
    horizon,
    primaryPalaceKey,
    relatedPalaceKeys,
    palaceSource,
    searchKeywords,
    asksWorstPalace,
    asksBestPalace,
    asksOverallScore,
    asksDangerPeriods,
    inheritedFromHistory,
  };
}

/* ============================================================================
   DETERMINISTIC FUTURE WINDOW SCANNER (`scanFutureWindows`)
============================================================================ */

function summarizeMajorPeriod(
  chart: ZiWeiChart,
  mp: ZiWeiChart['majorPeriods'][number],
): MajorCycleSummary {
  const analytics = chart.deepAnalytics ?? computeZiWeiDeepAnalytics(chart);
  const palace = chart.palaces.find((p) => p.palaceKey === mp.palaceKey) ?? chart.palaces[0];
  const ctx = analytics.palaceContext[palace.palaceKey];
  return {
    index: mp.index,
    palaceKey: palace.palaceKey,
    palaceName: palace.palaceName,
    stem: palace.stem,
    branch: palace.branch,
    element: palace.element,
    startAge: mp.startAge,
    endAge: mp.endAge,
    startYear: mp.startYear,
    endYear: mp.endYear,
    majorStars:
      ctx.majorStars.length > 0
        ? ctx.majorStars.map((m) => `${m.name} (${m.brightnessLabel})`)
        : ctx.borrowedMajorStars.length > 0
          ? [`Vô Chính Diệu (mượn ${ctx.borrowedMajorStars.map((b) => b.name).join(' – ')})`]
          : ['Vô Chính Diệu'],
    auspiciousStars: ctx.auxiliaryGroups.auspiciousAndRescue.slice(0, 5),
    maleficStars: ctx.auxiliaryGroups.maleficAndChallenging.slice(0, 5),
    hasTuan: palace.hasTuan,
    hasTriet: palace.hasTriet,
    flyingStars: analytics.flyingStarsByPalace[palace.palaceKey],
  };
}

function getPalaceRelationSet(palace: PalaceData): Set<number> {
  return new Set<number>([
    palace.branchIdx,
    ...palace.trineBranchIndices,
    palace.oppositeBranchIndex,
  ]);
}

function buildConditionAndPrep(
  topic: QaTopic,
  kind: 'opportunity' | 'caution',
  year: number,
  evidence: string[],
): { conditionVi: string; prepAdviceVi: string } {
  const hasDoubleMa = evidence.some((e) => e.includes('Song Mã'));
  const hasHongDao = evidence.some((e) => /Song Hồng Loan|Song Đào Hoa/i.test(e));
  const hasKy = evidence.some((e) => /Hóa Kỵ|Song Kỵ/i.test(e));

  if (topic === 'health') {
    return kind === 'opportunity'
      ? {
          conditionVi: `Ứng nghiệm rõ khi duy trì nhịp sinh hoạt điều độ và chủ động tái tạo thể lực trong năm ${year}.`,
          prepAdviceVi: `Tận dụng năm ${year} để xây thói quen vận động đều, ngủ đủ giấc và củng cố sức đề kháng dài hạn.`,
        }
      : {
          conditionVi: `Áp lực thể chất/tinh thần dễ rõ hơn khi làm việc quá sức kéo dài hoặc bỏ qua dấu hiệu cảnh báo sớm trong năm ${year}.`,
          prepAdviceVi: `Chủ động đặt lịch khám sức khỏe tổng quát định kỳ đầu năm ${year}, giảm thức khuya và tuân thủ an toàn di chuyển.`,
        };
  }

  if (topic === 'love_marriage') {
    return kind === 'opportunity'
      ? {
          conditionVi: hasHongDao
            ? `Cửa nhân duyên mở rõ khi đương số chủ động mở rộng giao tiếp lành mạnh và sẵn sàng bước vào cam kết nghiêm túc trong năm ${year}.`
            : `Nhân duyên dễ tiến triển rõ khi đôi bên minh bạch giá trị sống và dành thời gian vun đắp thực chất trong năm ${year}.`,
          prepAdviceVi: `Từ 6–12 tháng trước mốc ${year}, chăm chút đời sống tinh thần (Phúc Đức), mở rộng vòng giao tế chất lượng và làm rõ kỳ vọng hôn nhân.`,
        }
      : {
          conditionVi: `Dễ phát sinh lệch nhịp giao tiếp hoặc thử thách cái tôi nếu hai bên giữ im lặng kéo dài hay để áp lực công việc lấn át năm ${year}.`,
          prepAdviceVi: `Thống nhất nguyên tắc đối thoại ôn hòa, minh bạch tài chính chung – riêng và dành không gian tôn trọng nhau trước khi bước vào năm ${year}.`,
        };
  }

  if (topic === 'finance') {
    return kind === 'opportunity'
      ? {
          conditionVi: `Nguồn thu và tích lũy bật rõ khi đi từ năng lực chuyên môn thật và kế hoạch phân bổ vốn có kỷ luật trong năm ${year}.`,
          prepAdviceVi: `Chuẩn bị sẵn sản phẩm/chuyên môn lõi và quỹ thanh khoản dự phòng để nắm bắt đúng nhịp mở rộng năm ${year}.`,
        }
      : {
          conditionVi: hasKy
            ? `Rủi ro thất thoát dễ kích hoạt nếu hùn hạp thiếu hợp đồng, dùng đòn bẩy vay nợ hoặc chi tiêu đột xuất không trần ngân sách năm ${year}.`
            : `Dòng tiền dễ chịu áp lực chi phí phát sinh nếu thiếu quỹ dự phòng tiền mặt tại cung Huynh Đệ trong năm ${year}.`,
          prepAdviceVi: `Khóa tỷ lệ tiết kiệm cố định, tuyệt đối tránh góp vốn mù mờ hay bảo lãnh vay mượn trong năm ${year}.`,
        };
  }

  if (topic === 'career') {
    return kind === 'opportunity'
      ? {
          conditionVi: hasDoubleMa
            ? `Cơ hội bứt phá ứng nghiệm rõ khi đương số chủ động nhận dự án mới, mở rộng địa bàn hoặc thay đổi phương thức làm việc trong năm ${year}.`
            : `Đà thăng tiến sáng rõ khi năng lực chuyên môn và uy tín tổ chức đã được tích lũy sẵn trước năm ${year}.`,
          prepAdviceVi: `Hoàn thiện chứng chỉ/kỹ năng lõi và xây hồ sơ thành tích đo lường được trước thời điểm chuyển nhịp năm ${year}.`,
        }
      : {
          conditionVi: `Áp lực cạnh tranh, rà soát quy trình hoặc va chạm quan điểm dễ tăng cao nếu hành động nóng vội trong năm ${year}.`,
          prepAdviceVi: `Chuẩn hóa báo cáo số liệu, giữ giao tiếp mềm mỏng với cấp trên/đối tác và không quyết định nghỉ việc theo cảm xúc năm ${year}.`,
        };
  }

  if (topic === 'family_property') {
    return kind === 'opportunity'
      ? {
          conditionVi: `Thuận lợi củng cố không gian sống, cải tạo nhà cửa hoặc chuẩn bị kế hoạch tích sản khi dòng tiền và pháp lý đều minh bạch năm ${year}.`,
          prepAdviceVi: `Chuẩn bị hồ sơ pháp lý và dự toán ngân sách rõ ràng từ sớm để đón nhịp an cư thuận lợi năm ${year}.`,
        }
      : {
          conditionVi: `Dễ phát sinh khoản chi sửa chữa, thay đổi chỗ ở hoặc lo toan sức khỏe người thân nếu chuẩn bị gấp gáp trong năm ${year}.`,
          prepAdviceVi: `Rà soát kỹ giấy tờ nhà đất, dự phòng ngân sách gia đình và quan tâm lịch thăm khám định kỳ của trưởng bối năm ${year}.`,
        };
  }

  return kind === 'opportunity'
    ? {
        conditionVi: `Xu hướng thuận lợi ứng nghiệm rõ khi đương số chủ động kết nối quý nhân và giữ kỷ luật hành động trong năm ${year}.`,
        prepAdviceVi: `Chuẩn bị sẵn nền tảng kỹ năng và nguồn lực từ trước để tận dụng trọn vẹn nhịp mở của năm ${year}.`,
      }
    : {
        conditionVi: `Biến động dễ xuất hiện khi mở rộng quá nhanh hoặc thiếu phương án dự phòng trong năm ${year}.`,
        prepAdviceVi: `Giữ nhịp chắc chắn, rà soát kỹ cam kết quan trọng và ưu tiên bảo toàn nội lực trong năm ${year}.`,
      };
}

/**
 * Deterministic Multi-Year Future Window Scanner.
 * Computes exact annual layers for `horizon.scanYears`, evaluates 3-layer convergence
 * (Bản Mệnh + Đại Hạn + Lưu Niên/Song Tinh), and surfaces >= 2 layer opportunity & caution windows
 * alongside current/next Đại Hạn and Cung An Thân / Phúc Đức long-term anchors.
 */
export function scanFutureWindows(
  chart: ZiWeiChart,
  topic: QaTopic,
  horizon: QaTimeHorizon,
  explicitPalaceKeys?: PalaceKey[],
): FutureWindowScanResult {
  const clusterPalaceKeys: PalaceKey[] =
    explicitPalaceKeys && explicitPalaceKeys.length > 0
      ? explicitPalaceKeys
      : TOPIC_CLUSTERS[topic].related;
  const clusterSet = new Set<PalaceKey>(clusterPalaceKeys);
  const primaryPalaceKey = clusterPalaceKeys[0] ?? 'menh';

  const chartCache = new Map<number, ZiWeiChart>();
  chartCache.set(chart.annualLayer.targetYear, chart);
  const getChartForYear = (yr: number): ZiWeiChart => {
    const existing = chartCache.get(yr);
    if (existing) return existing;
    const computed = calculateZiWeiChart({
      ...chart.input,
      targetYear: yr,
    });
    chartCache.set(yr, computed);
    return computed;
  };

  const primaryYearChart = getChartForYear(horizon.primaryTargetYear);
  const primaryPalace =
    primaryYearChart.palaces.find((p) => p.palaceKey === primaryPalaceKey) ??
    primaryYearChart.palaces[0];
  const primaryTamPhuongBranches = getPalaceRelationSet(primaryPalace);

  // Layer 1 (Natal / Bản Mệnh) structural baseline for the topic cluster
  const primaryAnalytics =
    primaryYearChart.deepAnalytics ?? computeZiWeiDeepAnalytics(primaryYearChart);
  const natalPrimaryCtx = primaryAnalytics.palaceContext[primaryPalaceKey];
  const natalHasStrongGood =
    natalPrimaryCtx.majorStars.some((m) => m.brightness === 'M' || m.brightness === 'V') ||
    natalPrimaryCtx.auxiliaryGroups.auspiciousAndRescue.length >= 2;
  const natalHasPressure = natalPrimaryCtx.auxiliaryGroups.maleficAndChallenging.some((s) =>
    /Kình Dương|Đà La|Hỏa Tinh|Linh Tinh|Địa Không|Địa Kiếp|Hóa Kỵ|Thiên Hình|Bệnh Phù|Bạch Hổ/.test(s),
  );

  // Current & Next Đại Hạn relative to primaryTargetYear
  const activeMp = primaryYearChart.annualLayer.activeMajorPeriod;
  const currentMajorCycle = activeMp ? summarizeMajorPeriod(primaryYearChart, activeMp) : null;
  const nextMpRaw = activeMp
    ? primaryYearChart.majorPeriods.find((mp) => mp.index === activeMp.index + 1) ?? null
    : primaryYearChart.majorPeriods[0] ?? null;
  const nextMajorCycle = nextMpRaw ? summarizeMajorPeriod(primaryYearChart, nextMpRaw) : null;
  const yearsUntilNextMajorCycle = nextMpRaw
    ? Math.max(0, nextMpRaw.startYear - horizon.primaryTargetYear)
    : null;

  // Scan each year in horizon.scanYears deterministically
  const yearSnapshots: YearWindowSnapshot[] = [];

  for (const yr of horizon.scanYears) {
    const yc = getChartForYear(yr);
    const ya = yc.deepAnalytics ?? computeZiWeiDeepAnalytics(yc);
    const mp = yc.annualLayer.activeMajorPeriod;
    const tieuHanKey = ya.annualDomainPacks.career.tieuHanPalaceKey;
    const tieuHanPalace =
      yc.palaces.find((p) => p.palaceKey === tieuHanKey) ?? yc.palaces[0];
    const luuThaiTuePalace =
      yc.palaces.find((p) => p.palaceName === yc.annualLayer.luuThaiTuePalaceName) ?? yc.palaces[0];

    const opportunityEvidence: string[] = [];
    const cautionEvidence: string[] = [];
    let opportunityScore = 0;
    let cautionScore = 0;

    let layer1Active = false;
    let layer2Active = false;
    let layer3Active = false;
    const convergedLayerLabels: string[] = [];

    // Layer 1 (Bản Mệnh)
    if (natalHasStrongGood || natalHasPressure) {
      layer1Active = true;
      convergedLayerLabels.push(`Bản Mệnh (Cung ${primaryPalace.palaceName})`);
      if (natalHasStrongGood) opportunityScore += 1;
      if (natalHasPressure) cautionScore += 1;
    }

    // Layer 2 (Đại Hạn)
    if (mp) {
      const mpPalace = yc.palaces.find((p) => p.palaceKey === mp.palaceKey);
      const mpTouchesCluster =
        clusterSet.has(mp.palaceKey) ||
        (mpPalace ? primaryTamPhuongBranches.has(mpPalace.branchIdx) : false);
      const mpFlight = ya.flyingStarsByPalace[mp.palaceKey];
      const mpFliesLocKhoaIntoCluster =
        clusterSet.has(mpFlight.locTo.targetPalaceKey) ||
        clusterSet.has(mpFlight.khoaTo.targetPalaceKey);
      const mpFliesKyIntoCluster = clusterSet.has(mpFlight.kyTo.targetPalaceKey);

      if (mpTouchesCluster || mpFliesLocKhoaIntoCluster || mpFliesKyIntoCluster) {
        layer2Active = true;
        convergedLayerLabels.push(`Đại Hạn ${mp.startAge}–${mp.endAge} tuổi (Cung ${mp.palaceName})`);
      }

      if (mpTouchesCluster) {
        opportunityScore += 1.5;
        opportunityEvidence.push(
          `Đại Hạn ${mp.startAge}–${mp.endAge} tuổi tại **Cung ${mp.palaceName}** chiếu trực tiếp vào trục **${primaryPalace.palaceName}**.`,
        );
      }
      if (mpFliesLocKhoaIntoCluster) {
        const hitArrow = clusterSet.has(mpFlight.locTo.targetPalaceKey)
          ? mpFlight.locTo
          : mpFlight.khoaTo;
        opportunityScore += 2;
        opportunityEvidence.push(
          `Đại Hạn Can ${mpFlight.sourceStem} phi **${hitArrow.transformation} (${hitArrow.starName})** nhập cung **${hitArrow.targetPalaceName}**.`,
        );
      }
      if (mpFliesKyIntoCluster) {
        cautionScore += 2;
        cautionEvidence.push(
          `Đại Hạn Can ${mpFlight.sourceStem} phi **Hóa Kỵ (${mpFlight.kyTo.starName})** nhập cung **${mpFlight.kyTo.targetPalaceName}**.`,
        );
      }
    }

    // Layer 3 (Lưu Niên + Tiểu Hạn + Lưu Tứ Hóa + Song Tinh)
    const luuThaiTueHits =
      clusterSet.has(luuThaiTuePalace.palaceKey) ||
      primaryTamPhuongBranches.has(luuThaiTuePalace.branchIdx);
    const tieuHanHits =
      clusterSet.has(tieuHanPalace.palaceKey) ||
      primaryTamPhuongBranches.has(tieuHanPalace.branchIdx);

    const relevantLuuTuHoa = yc.annualLayer.luuTuHoa
      .map((l) => {
        const host = yc.palaces.find((p) => p.stars.some((s) => s.name === l.starName));
        return host
          ? {
              type: l.type,
              starName: l.starName,
              palaceKey: host.palaceKey,
              palaceName: host.palaceName,
            }
          : null;
      })
      .filter(
        (x): x is NonNullable<typeof x> =>
          x !== null &&
          (clusterSet.has(x.palaceKey) ||
            primaryTamPhuongBranches.has(
              yc.palaces.find((p) => p.palaceKey === x.palaceKey)?.branchIdx ?? -1,
            )),
      );

    const relevantDoubleStars = ya.doubleStarResonances.filter(
      (ds) =>
        clusterSet.has(ds.activatedPalaceKey) ||
        clusterSet.has(ds.natalPalaceKey) ||
        primaryTamPhuongBranches.has(
          yc.palaces.find((p) => p.palaceKey === ds.activatedPalaceKey)?.branchIdx ?? -1,
        ),
    );

    if (
      luuThaiTueHits ||
      tieuHanHits ||
      relevantLuuTuHoa.length > 0 ||
      relevantDoubleStars.length > 0
    ) {
      layer3Active = true;
      convergedLayerLabels.push(`Lưu Niên ${yr} (${yc.annualLayer.yearPillar.label})`);
    }

    if (luuThaiTueHits) {
      opportunityScore += 1;
      opportunityEvidence.push(
        `**Lưu Thái Tuế** năm ${yr} đóng tại cung **${luuThaiTuePalace.palaceName}**, trực tiếp kích hoạt trục **${primaryPalace.palaceName}**.`,
      );
    }
    if (tieuHanHits && tieuHanPalace.palaceKey !== luuThaiTuePalace.palaceKey) {
      opportunityScore += 0.8;
      opportunityEvidence.push(
        `**Tiểu Hạn** năm ${yr} tọa tại cung **${tieuHanPalace.palaceName}** thuộc cụm cung liên đới.`,
      );
    }

    for (const lth of relevantLuuTuHoa) {
      if (lth.type === 'Hóa Lộc' || lth.type === 'Hóa Quyền' || lth.type === 'Hóa Khoa') {
        opportunityScore += lth.type === 'Hóa Lộc' ? 2.5 : 1.8;
        opportunityEvidence.push(
          `**Lưu ${lth.type} (${lth.starName})** kích hoạt cung **${lth.palaceName}**.`,
        );
      } else if (lth.type === 'Hóa Kỵ') {
        cautionScore += 3;
        cautionEvidence.push(
          `**Lưu Hóa Kỵ (${lth.starName})** chiếu kích cung **${lth.palaceName}**, dễ tạo điểm nghẽn hoặc áp lực tăng cao.`,
        );
      }
    }

    for (const ds of relevantDoubleStars) {
      // Topic-sensitive boosts
      const isLoveBoost =
        topic === 'love_marriage' &&
        (ds.pairName === 'Song Hồng Loan' || ds.pairName === 'Song Đào Hoa');
      const isHealthRisk =
        topic === 'health' &&
        /Song Kình|Song Đà|Song Bạch Hổ|Song Tang Môn|Song Kiếp Sát|Song Kỵ|Song Khốc|Song Hư/.test(
          ds.pairName,
        );
      const isCareerFinanceBoost =
        (topic === 'career' || topic === 'finance') &&
        (ds.pairName === 'Song Lộc' || ds.pairName === 'Song Mã' || ds.pairName === 'Song Khôi/Việt');

      if (ds.polarity === 'cat' || isLoveBoost || isCareerFinanceBoost) {
        opportunityScore += isLoveBoost || isCareerFinanceBoost ? 3 : 2;
        opportunityEvidence.push(
          `Cộng hưởng **${ds.pairName}** (${ds.natalStar} + ${ds.annualStar}, ${ds.matchTypeLabel.toLowerCase()}) tại cung **${ds.activatedPalaceName}**.`,
        );
      }
      if (ds.polarity === 'hung' || isHealthRisk) {
        cautionScore += isHealthRisk ? 3 : 2;
        cautionEvidence.push(
          `Cộng hưởng áp lực **${ds.pairName}** (${ds.natalStar} + ${ds.annualStar}) tại cung **${ds.activatedPalaceName}**.`,
        );
      }
    }

    const convergenceLayerCount =
      (layer1Active ? 1 : 0) + (layer2Active ? 1 : 0) + (layer3Active ? 1 : 0);

    yearSnapshots.push({
      year: yr,
      yearPillarLabel: yc.annualLayer.yearPillar.label,
      lunarAge: yc.annualLayer.lunarAge,
      activeMajorPeriodPalaceKey: mp?.palaceKey ?? null,
      activeMajorPeriodPalaceName: mp?.palaceName ?? 'Ngoài khung Đại Hạn',
      activeMajorPeriodRange: mp ? `${mp.startAge}–${mp.endAge} tuổi` : '—',
      luuThaiTuePalaceKey: luuThaiTuePalace.palaceKey,
      luuThaiTuePalaceName: luuThaiTuePalace.palaceName,
      tieuHanPalaceKey: tieuHanPalace.palaceKey,
      tieuHanPalaceName: tieuHanPalace.palaceName,
      relevantLuuTuHoa,
      relevantDoubleStars,
      convergenceLayerCount,
      convergedLayerLabels,
      opportunityScore,
      cautionScore,
      opportunityEvidence,
      cautionEvidence,
    });
  }

  // Strictly enforce >= 2 layers convergence for highlighted opportunity & caution windows
  const multiLayerYears = yearSnapshots.filter((s) => s.convergenceLayerCount >= 2);
  const opportunityYears: ConvergenceWindowHighlight[] = [...multiLayerYears]
    .filter((s) => s.opportunityEvidence.length > 0 && s.opportunityScore >= 2.5)
    .sort((a, b) => b.opportunityScore - a.opportunityScore || a.year - b.year)
    .slice(0, 2)
    .map((s) => {
      const { conditionVi, prepAdviceVi } = buildConditionAndPrep(
        topic,
        'opportunity',
        s.year,
        s.opportunityEvidence,
      );
      return {
        year: s.year,
        yearPillarLabel: s.yearPillarLabel,
        lunarAge: s.lunarAge,
        kind: 'opportunity',
        convergenceLayerCount: s.convergenceLayerCount,
        convergedLayerLabels: s.convergedLayerLabels,
        headlineVi: `Năm ${s.year} (${s.yearPillarLabel}, ${s.lunarAge} tuổi âm) — Cửa sổ thuận lực hội tụ ${s.convergenceLayerCount} tầng`,
        evidenceLines: s.opportunityEvidence.slice(0, 4),
        conditionVi,
        prepAdviceVi,
      };
    });

  const cautionYears: ConvergenceWindowHighlight[] = [...multiLayerYears]
    .filter((s) => s.cautionEvidence.length > 0 && s.cautionScore >= 2.5)
    .sort((a, b) => b.cautionScore - a.cautionScore || a.year - b.year)
    .slice(0, 2)
    .map((s) => {
      const { conditionVi, prepAdviceVi } = buildConditionAndPrep(
        topic,
        'caution',
        s.year,
        s.cautionEvidence,
      );
      return {
        year: s.year,
        yearPillarLabel: s.yearPillarLabel,
        lunarAge: s.lunarAge,
        kind: 'caution',
        convergenceLayerCount: s.convergenceLayerCount,
        convergedLayerLabels: s.convergedLayerLabels,
        headlineVi: `Năm ${s.year} (${s.yearPillarLabel}, ${s.lunarAge} tuổi âm) — Cửa sổ cần phòng ngừa hội tụ ${s.convergenceLayerCount} tầng`,
        evidenceLines: s.cautionEvidence.slice(0, 4),
        conditionVi,
        prepAdviceVi,
      };
    });

  // Long-term anchors (Cung Mệnh → Cung An Thân + Phúc Đức + future 2–3 Đại Hạn)
  const menhPalace = primaryYearChart.palaces.find((p) => p.isMenh) ?? primaryYearChart.palaces[0];
  const thanPalace = primaryYearChart.palaces.find((p) => p.isThan) ?? menhPalace;
  const phucPalace =
    primaryYearChart.palaces.find((p) => p.palaceKey === 'phuc_duc') ?? primaryYearChart.palaces[0];
  const menhCtx = primaryAnalytics.palaceContext[menhPalace.palaceKey];
  const thanCtx = primaryAnalytics.palaceContext[thanPalace.palaceKey];
  const phucCtx = primaryAnalytics.palaceContext[phucPalace.palaceKey];

  const thanRoleShift: Record<PalaceKey, string> = {
    menh: 'Thân Mệnh đồng cung: cốt cách nhất quán từ tiền vận tới hậu vận, càng kiên định mục tiêu gốc càng vững vàng.',
    phuc_duc: 'Thân cư Phúc Đức: từ trung vận trở đi đề cao chiều sâu tinh thần, gia phong và sự an nhiên; tâm càng vững tài lộc càng bền.',
    quan_loc: 'Thân cư Quan Lộc: hậu vận gắn chặt với sự nghiệp, uy tín chuyên môn và thành tựu cống hiến xã hội.',
    thien_di: 'Thân cư Thiên Di: hậu vận phát triển mạnh qua môi trường bên ngoài, giao tế rộng hoặc lập nghiệp xa quê.',
    tai_bach: 'Thân cư Tài Bạch: trung–hậu vận đặt trọng tâm rõ vào thực lực tài chính, tích lũy tài sản và độc lập kinh tế.',
    phu_the: 'Thân cư Phu Thê: nửa đời sau gắn bó sâu với đời sống gia đình, hôn nhân và sự đồng hành của người phối ngẫu.',
    huynh_de: 'Thân cư Huynh Đệ: hậu vận gắn với năng lực giữ tiền mặt và mạng lưới cộng sự thân cận.',
    tu_tuc: 'Thân cư Tử Tức: hậu vận đặt nhiều tâm huyết cho thế hệ kế cận và thành quả sáng tạo.',
    tat_ach: 'Thân cư Tật Ách: hậu vận chú trọng dưỡng sinh, cân bằng nhịp sống và chất lượng sức khỏe.',
    no_boc: 'Thân cư Nô Bộc: hậu vận mở rộng qua mạng lưới đối tác, khách hàng và cộng đồng.',
    dien_trach: 'Thân cư Điền Trạch: hậu vận hướng mạnh tới an cư, tài sản cố định và nền nếp tổ ấm.',
    phu_mau: 'Thân cư Phụ Mẫu: hậu vận trọng nề nếp, truyền thống gia đình và uy tín chuẩn mực.',
  };

  const currentIdx = activeMp ? activeMp.index : 0;
  const futureMajorCycles = primaryYearChart.majorPeriods
    .filter((mp) => mp.index >= currentIdx && mp.index <= currentIdx + 2)
    .map((mp) => summarizeMajorPeriod(primaryYearChart, mp));

  const longTermAnchors: LongTermAnchors = {
    menhPalaceName: menhPalace.palaceName,
    menhBranch: menhPalace.branch,
    menhMajorStars:
      menhCtx.majorStars.length > 0
        ? menhCtx.majorStars.map((m) => `${m.name} (${m.brightnessLabel})`)
        : ['Vô Chính Diệu'],
    thanPalaceKey: thanPalace.palaceKey,
    thanPalaceName: thanPalace.palaceName,
    thanBranch: thanPalace.branch,
    thanMajorStars:
      thanCtx.majorStars.length > 0
        ? thanCtx.majorStars.map((m) => `${m.name} (${m.brightnessLabel})`)
        : thanCtx.borrowedMajorStars.length > 0
          ? [`Vô Chính Diệu (mượn ${thanCtx.borrowedMajorStars.map((b) => b.name).join(' – ')})`]
          : ['Vô Chính Diệu'],
    thanAuspicious: thanCtx.auxiliaryGroups.auspiciousAndRescue.slice(0, 5),
    thanMalefics: thanCtx.auxiliaryGroups.maleficAndChallenging.slice(0, 4),
    thanShiftSummaryVi: thanRoleShift[thanPalace.palaceKey],
    phucDucBranch: phucPalace.branch,
    phucDucMajorStars:
      phucCtx.majorStars.length > 0
        ? phucCtx.majorStars.map((m) => `${m.name} (${m.brightnessLabel})`)
        : phucCtx.borrowedMajorStars.length > 0
          ? [`Vô Chính Diệu (mượn ${phucCtx.borrowedMajorStars.map((b) => b.name).join(' – ')})`]
          : ['Vô Chính Diệu'],
    phucDucSummaryVi:
      phucCtx.auxiliaryGroups.auspiciousAndRescue.length >=
      phucCtx.auxiliaryGroups.maleficAndChallenging.length
        ? `Cung Phúc Đức (${phucPalace.branch}) có nền nâng đỡ khá sáng (${phucCtx.auxiliaryGroups.auspiciousAndRescue.slice(0, 4).join(', ') || 'ổn định'}), tạo độ bền tinh thần và phúc ấm tốt cho trung–hậu vận.`
        : `Cung Phúc Đức (${phucPalace.branch}) mang nhiều yếu tố thử thách nội tâm (${phucCtx.auxiliaryGroups.maleficAndChallenging.slice(0, 3).join(', ')}), đòi hỏi chủ động tu dưỡng tâm an và tích phúc thực tế để hậu vận ngày càng vững.`,
    futureMajorCycles,
  };

  return {
    topic,
    horizon,
    primaryYearChart,
    clusterPalaceKeys,
    currentMajorCycle,
    nextMajorCycle,
    yearsUntilNextMajorCycle,
    yearSnapshots,
    opportunityYears,
    cautionYears,
    longTermAnchors,
  };
}

/**
 * Daily Personalized Almanac Engine (Lịch Vận Khí Cá Nhân Hóa Hàng Ngày).
 *
 * Combines:
 * 1. The active natal ZiWei chart (Bản Mệnh, birth year branch, 12 palaces, palace scores)
 * 2. Current date in Vietnam (`Asia/Ho_Chi_Minh`) or any selected solar date
 * 3. Lưu Nhật (`computeDailyTemporalLayer`) — activated palace + daily Tứ Hóa
 * 4. Trạch Nhật (`evaluateTrachNhatDay`) — Thập Nhị Kiến Trừ, Hoàng Đạo hours, Hỷ/Tài Thần
 *
 * Outputs today's personalized Energy Score (%), activated palace, top 3 compatible Hoàng Đạo
 * hours, lucky colors/travel directions for Bản Mệnh, and 2 should-do / 2 avoid recommendations.
 */

import { solarToLunar } from '../calendar/index.js';
import type { FiveElement } from '../../types/index.js';
import { evaluateTrachNhatDay, type TrachNhatEvaluation } from '../electional/trachNhatEngine.js';
import { computeDailyTemporalLayer, type DailyTemporalInfo } from './multiYearForecast.js';
import { getOppositeBranch, getSixHarmonyBranch, getTrineBranches } from './relationships.js';
import { scoreAllPalaces } from './scoringEngine.js';
import type { PalaceKey, ZiWeiChart } from './types.js';

export interface DailyHoangDaoHourRecommendation {
  branchIdx: number;
  branch: string;
  rangeLabel: string;
  starLabel: string;
  score: number;
  compatibilityTag: 'Tam Hợp tuổi' | 'Lục Hợp tuổi' | 'Hoàng Đạo cát' | 'Bình hòa';
  reasonVi: string;
}

export interface DailyPersonalizedAlmanacReport {
  solarDate: { year: number; month: number; day: number };
  solarDateLabel: string;
  lunarDateLabel: string;
  dayPillarLabel: string;
  dayElement: FiveElement;
  energyScore: number; // 0..100%
  energyTier: 'Năng Lượng Vượng' | 'Thuận Khí Tốt' | 'Bình Hòa Ổn Định' | 'Nên Tiết Chế';
  energySummaryVi: string;
  energyBreakdown: Array<{ label: string; delta: number; note: string }>;
  activatedPalace: {
    palaceKey: PalaceKey;
    palaceName: string;
    stemBranch: string;
    majorStars: string[];
    natalScore: number;
    dailyTuHoaHere: Array<{ type: string; starName: string }>;
    meaningTodayVi: string;
  };
  top3HoangDaoHours: DailyHoangDaoHourRecommendation[];
  luckyColors: string[];
  colorRationaleVi: string;
  travelDirections: {
    hyThan: string;
    taiThan: string;
    summaryVi: string;
  };
  shouldDo: [string, string];
  shouldAvoid: [string, string];
  dailyLayer: DailyTemporalInfo;
  trachNhat: TrachNhatEvaluation;
}

const ELEMENT_GENERATES: Record<FiveElement, FiveElement> = {
  Mộc: 'Hỏa',
  Hỏa: 'Thổ',
  Thổ: 'Kim',
  Kim: 'Thủy',
  Thủy: 'Mộc',
};

const ELEMENT_OVERCOMES: Record<FiveElement, FiveElement> = {
  Mộc: 'Thổ',
  Thổ: 'Thủy',
  Thủy: 'Hỏa',
  Hỏa: 'Kim',
  Kim: 'Mộc',
};

const STEM_ELEMENT: Record<number, FiveElement> = {
  0: 'Mộc',
  1: 'Mộc',
  2: 'Hỏa',
  3: 'Hỏa',
  4: 'Thổ',
  5: 'Thổ',
  6: 'Kim',
  7: 'Kim',
  8: 'Thủy',
  9: 'Thủy',
};

const BAN_MENH_LUCKY_COLORS: Record<FiveElement, { colors: string[]; rationale: string }> = {
  Kim: {
    colors: ['Trắng ngà', 'Vàng kim nhạt', 'Nâu đất ấm'],
    rationale: 'Mệnh Kim hợp sắc bản hành (Trắng ngà, Ánh kim) và hành Thổ tương sinh (Vàng đất, Nâu ấm).',
  },
  Mộc: {
    colors: ['Xanh ngọc trầm', 'Xanh lam đậm', 'Đen huyền'],
    rationale: 'Mệnh Mộc hợp sắc bản hành (Xanh ngọc) và hành Thủy tương sinh (Xanh lam trầm, Đen huyền).',
  },
  Thủy: {
    colors: ['Xanh lam thẫm', 'Đen huyền', 'Trắng ngà ánh bạc'],
    rationale: 'Mệnh Thủy hợp sắc bản hành (Lam thẫm, Đen huyền) và hành Kim tương sinh (Trắng ngà, Bạc).',
  },
  Hỏa: {
    colors: ['Đỏ son trầm', 'Xanh ngọc lá', 'Cam đất ấm'],
    rationale: 'Mệnh Hỏa hợp sắc bản hành (Đỏ son, Cam đất) và hành Mộc tương sinh (Xanh ngọc).',
  },
  Thổ: {
    colors: ['Vàng đồng', 'Nâu gỗ trầm', 'Đỏ đô ấm'],
    rationale: 'Mệnh Thổ hợp sắc bản hành (Vàng đồng, Nâu đất) và hành Hỏa tương sinh (Đỏ đô ấm).',
  },
};

const PALACE_DAILY_FOCUS: Record<
  PalaceKey,
  { meaning: string; doHint: string; avoidHint: string }
> = {
  menh: {
    meaning: 'Năng lượng dồn về bản thân — thuận lợi chủ động ra quyết định, xuất hiện và định vị bản thân.',
    doHint: 'Chủ động khởi xướng việc quan trọng đã ấp ủ và chốt lịch trình cá nhân rõ ràng.',
    avoidHint: 'Ôm đồm quá nhiều đầu việc cùng lúc hoặc phản ứng cảm tính khi gặp góp ý trái chiều.',
  },
  phu_mau: {
    meaning: 'Kích hoạt trục trưởng bối, cấp trên và quy chuẩn giấy tờ hành chính.',
    doHint: 'Báo cáo tiến độ với cấp trên, hỏi thăm song thân hoặc hoàn thiện hồ sơ quy chuẩn.',
    avoidHint: 'Tranh luận trực diện với bậc trên hay ký văn bản chưa đọc kỹ điều khoản.',
  },
  phuc_duc: {
    meaning: 'Trọng tâm hướng về chiều sâu tinh thần, sáng tạo tĩnh lặng và cân bằng nội tâm.',
    doHint: 'Dành thời gian hoạch định chiến lược dài hạn, đọc sách chuyên sâu hoặc thiền tĩnh tâm.',
    avoidHint: 'Quyết định vội vàng giữa ồn ào hoặc để suy nghĩ lo âu dẫn dắt hành động.',
  },
  dien_trach: {
    meaning: 'Trục gia đạo, không gian sống, tài sản cố định và hậu phương được kích hoạt.',
    doHint: 'Thu xếp không gian làm việc/nhà cửa, kiểm tra tài sản hoặc quây quần cùng gia đình.',
    avoidHint: 'Mua sắm đồ giá trị lớn theo cảm hứng hoặc tranh cãi chuyện vặt trong nhà.',
  },
  quan_loc: {
    meaning: 'Cung Sự nghiệp bật sáng — lý tưởng để xử lý việc trọng tâm, thuyết trình và chốt KPI.',
    doHint: 'Tập trung giải quyết 1–2 đầu việc sự nghiệp quan trọng nhất trong khung giờ Hoàng Đạo.',
    avoidHint: 'Trì hoãn cam kết tiến độ hoặc phân tán sức lực vào chuyện ngoài chuyên môn.',
  },
  no_boc: {
    meaning: 'Trục đồng nghiệp, khách hàng và mạng lưới hợp tác sôi nổi trong ngày.',
    doHint: 'Kết nối đối tác, chăm sóc khách hàng cũ và phối hợp nhóm minh bạch mục tiêu.',
    avoidHint: 'Hứa hẹn vượt khả năng hoặc nghe lời đồn thiếu kiểm chứng trong tập thể.',
  },
  thien_di: {
    meaning: 'Vận khí dịch chuyển ra bên ngoài — hợp gặp gỡ mới, công tác và mở rộng góc nhìn.',
    doHint: 'Chủ động di chuyển theo hướng Hỷ/Tài Thần, gặp gỡ đối tác mới hoặc khảo sát thực tế.',
    avoidHint: 'Đi lại vội vàng thiếu kiểm tra lộ trình hay chủ quan ở môi trường xa lạ.',
  },
  tat_ach: {
    meaning: 'Nhắc nhở ưu tiên nhịp sinh học, chăm sóc thể chất và xả áp lực tích tụ.',
    doHint: 'Giữ nhịp ăn ngủ điều độ, vận động nhẹ và kiểm tra lại sức bền công việc trong ngày.',
    avoidHint: 'Thức khuya quá sức, bỏ bữa hoặc gắng gượng làm việc cường độ cao liên tục.',
  },
  tai_bach: {
    meaning: 'Cung Tài Bạch kích hoạt — dòng tiền, đàm phán giá trị và kế hoạch thu chi nổi bật.',
    doHint: 'Rà soát ngân sách, thu hồi công nợ, đàm phán điều khoản tài chính minh bạch.',
    avoidHint: 'Đầu tư mạo hiểm theo đám đông hoặc chi tiêu cảm tính vượt dự toán.',
  },
  tu_tuc: {
    meaning: 'Nhịp sáng tạo, dự án ươm mầm, cộng tác hậu bối và kết nối con cái được đánh thức.',
    doHint: 'Đào tạo/hướng dẫn đồng đội trẻ, phát triển ý tưởng mới hoặc dành thời gian cho con cái.',
    avoidHint: 'Áp đặt kỳ vọng quá cứng nhắc lên người dưới quyền hoặc thế hệ nhỏ hơn.',
  },
  phu_the: {
    meaning: 'Trục tình cảm, bạn đời và hợp tác song phương sâu sắc lên tiếng trong ngày.',
    doHint: 'Đối thoại ấm áp với bạn đời/người thương hoặc đồng thuận lại kỳ vọng hợp tác đôi bên.',
    avoidHint: 'Lôi chuyện cũ ra trách móc hay im lặng kéo dài khi có hiểu lầm nhỏ.',
  },
  huynh_de: {
    meaning: 'Kích hoạt tương trợ ngang hàng với anh chị em, bạn thân và cộng sự tin cậy.',
    doHint: 'Trao đổi thẳng thắn, chia sẻ nguồn lực với bạn bè/anh em đáng tin cậy.',
    avoidHint: 'Vay mượn thiếu rạch ròi hoặc so đo thiệt hơn trong mối quan hệ thân tình.',
  },
};

/** Returns today's calendar date strictly in `Asia/Ho_Chi_Minh` (UTC+7). */
export function getTodayInVietnam(now: Date = new Date()): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const year = Number(parts.find((p) => p.type === 'year')?.value ?? now.getFullYear());
  const month = Number(parts.find((p) => p.type === 'month')?.value ?? now.getMonth() + 1);
  const day = Number(parts.find((p) => p.type === 'day')?.value ?? now.getDate());
  return { year, month, day };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

export function computeDailyPersonalizedAlmanac(
  chart: ZiWeiChart,
  dateInput?: { year: number; month: number; day: number },
): DailyPersonalizedAlmanacReport {
  const solarDate = dateInput ?? getTodayInVietnam();
  const lunar = solarToLunar(solarDate.day, solarDate.month, solarDate.year);

  const trachNhat = evaluateTrachNhatDay({
    year: solarDate.year,
    month: solarDate.month,
    day: solarDate.day,
    purpose: 'phong_van',
    ownerYearBranchIdx: chart.pillars.year.branchIdx,
    ownerDayBranchIdx: chart.pillars.day.branchIdx,
    ownerElement: chart.banMenh.element,
    timeZone: 'Asia/Ho_Chi_Minh',
  });

  const dailyLayer = computeDailyTemporalLayer(
    chart,
    lunar.year,
    lunar.month,
    lunar.day,
  );

  const palaceScores = scoreAllPalaces(chart);
  const activatedPalaceObj =
    chart.palaces.find((p) => p.palaceKey === dailyLayer.palaceKey) ?? chart.palaces[0];
  const activatedScore = palaceScores.byPalace[activatedPalaceObj.palaceKey]?.score ?? 62;
  const activatedMajors = activatedPalaceObj.stars
    .filter((s) => s.category === 'chinh_tinh')
    .map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}`);

  const dayElement = STEM_ELEMENT[dailyLayer.dayPillar.stemIdx] ?? 'Thổ';
  const banMenhEl = chart.banMenh.element;

  // Compute personalized Energy Score (%) with transparent breakdown
  const breakdown: Array<{ label: string; delta: number; note: string }> = [];
  const baseCombined = Math.round(trachNhat.score * 0.6 + activatedScore * 0.4);
  breakdown.push({
    label: 'Nền Trạch Nhật & Cung Lưu Nhật',
    delta: baseCombined,
    note: `Trạch Nhật ${trachNhat.score}đ (${trachNhat.dayStar.name} · Trực ${trachNhat.officer.name}) hòa cùng Cung ${activatedPalaceObj.palaceName} (${activatedScore}đ).`,
  });

  let score = baseCombined;

  // Five-element harmony between day stem and Bản Mệnh
  if (ELEMENT_GENERATES[dayElement] === banMenhEl) {
    score += 6;
    breakdown.push({
      label: 'Ngũ hành ngày sinh Bản Mệnh',
      delta: 6,
      note: `Can ngày hành ${dayElement} tương sinh cho Bản Mệnh ${banMenhEl}, tăng sinh khí.`,
    });
  } else if (dayElement === banMenhEl) {
    score += 4;
    breakdown.push({
      label: 'Ngũ hành ngày tỷ hòa Bản Mệnh',
      delta: 4,
      note: `Can ngày đồng hành ${dayElement} giúp nhịp vận ổn định, dễ tập trung.`,
    });
  } else if (ELEMENT_OVERCOMES[dayElement] === banMenhEl) {
    score -= 6;
    breakdown.push({
      label: 'Ngũ hành ngày khắc Bản Mệnh',
      delta: -6,
      note: `Can ngày hành ${dayElement} khắc Bản Mệnh ${banMenhEl}, nên tiết chế áp lực.`,
    });
  }

  // Daily Tứ Hóa impacting Mệnh or Activated Lưu Nhật Palace
  const dailyTuHoaHere = dailyLayer.dailyTransformations
    .filter((t) => t.palaceKey === activatedPalaceObj.palaceKey)
    .map((t) => ({ type: t.type, starName: t.starName }));

  for (const t of dailyLayer.dailyTransformations) {
    const hitsFocus = t.palaceKey === activatedPalaceObj.palaceKey || t.palaceKey === 'menh';
    if (!hitsFocus) continue;
    if (t.type === 'Hóa Lộc' || t.type === 'Hóa Khoa') {
      score += 5;
      breakdown.push({
        label: `Lưu Nhật ${t.type} (${t.starName})`,
        delta: 5,
        note: `Chiếu thẳng vào cung ${t.palaceName}, mở cát khí thuận lợi trong ngày.`,
      });
    } else if (t.type === 'Hóa Quyền') {
      score += 3;
      breakdown.push({
        label: `Lưu Nhật Hóa Quyền (${t.starName})`,
        delta: 3,
        note: `Tăng tính chủ động và quyết đoán tại cung ${t.palaceName}.`,
      });
    } else if (t.type === 'Hóa Kỵ') {
      score -= 7;
      breakdown.push({
        label: `Lưu Nhật Hóa Kỵ (${t.starName})`,
        delta: -7,
        note: `Nhắc nhở cẩn trọng lời nói, thủ tục và cảm xúc ở cung ${t.palaceName}.`,
      });
    }
  }

  const energyScore = clamp(score, 18, 98);
  const energyTier: DailyPersonalizedAlmanacReport['energyTier'] =
    energyScore >= 78
      ? 'Năng Lượng Vượng'
      : energyScore >= 62
        ? 'Thuận Khí Tốt'
        : energyScore >= 46
          ? 'Bình Hòa Ổn Định'
          : 'Nên Tiết Chế';

  const energySummaryVi =
    energyScore >= 78
      ? `Hôm nay là ngày vượng khí (${energyScore}%) cho bản mệnh ${chart.banMenh.name}, thích hợp đẩy nhanh mục tiêu tại trục ${activatedPalaceObj.palaceName}.`
      : energyScore >= 62
        ? `Vận khí hôm nay thuận lợi (${energyScore}%), nên tận dụng khung giờ Hoàng Đạo để triển khai việc liên quan đến ${activatedPalaceObj.palaceName}.`
        : energyScore >= 46
          ? `Nhịp năng lượng hôm nay ở mức bình hòa (${energyScore}%), hợp duy trì tiến độ đều và tránh quyết định hấp tấp.`
          : `Hôm nay có lực cản nhẹ (${energyScore}%), nên ưu tiên củng cố việc cũ, kiểm tra kỹ giấy tờ và dưỡng sức.`;

  // Top 3 Hoàng Đạo Hours compatible with owner's birth year branch
  const ownerBranch = chart.pillars.year.branchIdx;
  const ownerTrines = getTrineBranches(ownerBranch);
  const ownerSix = getSixHarmonyBranch(ownerBranch);
  const ownerOpp = getOppositeBranch(ownerBranch);

  const rankedHoangDao = trachNhat.allHours
    .filter((h) => h.isHoangDao)
    .map((h) => {
      let hourScore = h.score;
      let compatibilityTag: DailyHoangDaoHourRecommendation['compatibilityTag'] = 'Hoàng Đạo cát';
      let reasonVi = `Giờ Hoàng Đạo (${h.starLabel}) — ${h.suggestedUse}`;

      if (h.branchIdx === ownerSix) {
        hourScore += 10;
        compatibilityTag = 'Lục Hợp tuổi';
        reasonVi = `Giờ ${h.branch} Lục Hợp địa chi tuổi ${chart.pillars.year.branch} (${h.starLabel}) — quý nhân và giao tiếp rất thuận.`;
      } else if (ownerTrines.includes(h.branchIdx)) {
        hourScore += 8;
        compatibilityTag = 'Tam Hợp tuổi';
        reasonVi = `Giờ ${h.branch} Tam Hợp với tuổi ${chart.pillars.year.branch} (${h.starLabel}) — dễ đồng thuận và thông suốt.`;
      } else if (h.branchIdx === ownerOpp) {
        hourScore -= 12;
        compatibilityTag = 'Bình hòa';
        reasonVi = `Tuy là Hoàng Đạo (${h.starLabel}) nhưng xung chi tuổi ${chart.pillars.year.branch}, chỉ hợp việc nhỏ.`;
      }

      return {
        branchIdx: h.branchIdx,
        branch: h.branch,
        rangeLabel: h.rangeLabel,
        starLabel: h.starLabel,
        score: clamp(hourScore, 30, 99),
        compatibilityTag,
        reasonVi,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const colorInfo = BAN_MENH_LUCKY_COLORS[banMenhEl];
  const palaceFocus = PALACE_DAILY_FOCUS[activatedPalaceObj.palaceKey];

  const shouldDo: [string, string] = [
    palaceFocus.doHint,
    trachNhat.suitableTasks[0]
      ? `Thuận theo Trực ${trachNhat.officer.name}: ưu tiên ${trachNhat.suitableTasks[0].toLowerCase()} trong khung giờ ${rankedHoangDao[0]?.branch ?? 'Hoàng Đạo'} (${rankedHoangDao[0]?.rangeLabel ?? ''}).`
      : `Tận dụng khung giờ đẹp nhất (${rankedHoangDao[0]?.branch ?? 'Hoàng Đạo'} · ${rankedHoangDao[0]?.rangeLabel ?? ''}) cho việc trọng tâm.`,
  ];

  const shouldAvoid: [string, string] = [
    palaceFocus.avoidHint,
    trachNhat.clashesWithOwnerYearBranch
      ? `Ngày ${trachNhat.dayPillar.label} xung chi tuổi ${chart.pillars.year.branch} — tránh ký kết lớn, tranh cãi nóng vội hoặc di chuyển vội vàng.`
      : trachNhat.avoidTasks[0]
        ? `Theo quy ước Trực ${trachNhat.officer.name}: hạn chế ${trachNhat.avoidTasks[0].toLowerCase()} khi chưa chuẩn bị kỹ.`
        : 'Tránh ôm đồm quyết định quan trọng vào khung giờ Hắc Đạo cuối ngày.',
  ];

  return {
    solarDate,
    solarDateLabel: `${String(solarDate.day).padStart(2, '0')}/${String(solarDate.month).padStart(2, '0')}/${solarDate.year}`,
    lunarDateLabel: `Ngày ${lunar.day} Tháng ${lunar.month}${lunar.isLeap ? ' (Nhuận)' : ''} Âm lịch (${lunar.year})`,
    dayPillarLabel: dailyLayer.dayPillar.label,
    dayElement,
    energyScore,
    energyTier,
    energySummaryVi,
    energyBreakdown: breakdown,
    activatedPalace: {
      palaceKey: activatedPalaceObj.palaceKey,
      palaceName: activatedPalaceObj.palaceName,
      stemBranch: `${activatedPalaceObj.stem} ${activatedPalaceObj.branch}`,
      majorStars: activatedMajors.length ? activatedMajors : ['Vô Chính Diệu'],
      natalScore: activatedScore,
      dailyTuHoaHere,
      meaningTodayVi: palaceFocus.meaning,
    },
    top3HoangDaoHours: rankedHoangDao,
    luckyColors: colorInfo.colors,
    colorRationaleVi: colorInfo.rationale,
    travelDirections: {
      hyThan: trachNhat.hyThanDirection,
      taiThan: trachNhat.taiThanDirection,
      summaryVi: `Xuất hành cầu hỷ khí/quan hệ chọn hướng ${trachNhat.hyThanDirection} (Hỷ Thần); cầu tài lộc/giao dịch chọn hướng ${trachNhat.taiThanDirection} (Tài Thần).`,
    },
    shouldDo,
    shouldAvoid,
    dailyLayer,
    trachNhat,
  };
}

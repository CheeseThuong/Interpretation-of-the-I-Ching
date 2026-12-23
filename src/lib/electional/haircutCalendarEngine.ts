/**
 * Deterministic Haircut Auspicious Day Engine — Chấm điểm Ngày Đẹp Cắt Tóc (0% – 100%).
 *
 * ZERO Math.random() — 100% transparent 3-weight deterministic formula:
 * 1. Lịch cắt tóc 30 ngày Âm lịch cổ truyền (45% — max 45 pts)
 * 2. Hoàng Đạo / Hắc Đạo & 12 Trực Kiến Trừ (25% — max 25 pts)
 * 3. Ngày Kỵ lớn (Nguyệt Kỵ, Tam Nương, Sát Chủ, Thọ Tử) & Tương hợp tuổi người xem (30% — max 30 pts)
 */

import {
  BRANCHES,
  getYearPillar,
  solarToLunar,
  type BranchName,
} from '@/lib/calendar';
import {
  evaluateTrachNhatDay,
  type TrachNhatHourSlot,
} from './trachNhatEngine.js';
import type { FiveElement } from '@/types';

export type HaircutTier = 'Rất tốt' | 'Khá tốt' | 'Trung bình' | 'Nên cân nhắc';

export interface HaircutBreakdownItem {
  group: 'lunar_30' | 'hoang_dao_truc' | 'taboo_age';
  label: string;
  score: number;
  maxScore: number;
  reason: string;
}

export interface HaircutDayEvaluation {
  solarDate: { year: number; month: number; day: number };
  lunarDate: { year: number; month: number; day: number; isLeap: boolean };
  solarLabel: string;
  lunarLabel: string;
  dayCanChi: string;
  officerName: string;
  isHoangDao: boolean;
  totalScore: number; // 0..100
  tier: HaircutTier;
  traditionalDayTitle: string;
  traditionalDayMeaning: string;
  breakdown: HaircutBreakdownItem[];
  bestHours: TrachNhatHourSlot[];
  tabooWarnings: string[];
  ageNote: string | null;
}

interface LunarHaircutDayRule {
  day: number;
  title: string;
  meaning: string;
  score45: number; // 0..45
}

/**
 * Full canonical 30-day Vietnamese Lunar Haircut Folk Calendar (mapped 1..30 ÂL).
 * High scores for traditional auspicious days (3, 4, 8, 11, 13, 14, 15, 19, 23, 26, 27);
 * low scores for traditionally avoided days (1, 2, 7, 12, 16, 18, 21, 29, 30).
 */
export const LUNAR_HAIRCUT_30_DAYS: Record<number, LunarHaircutDayRule> = {
  1: { day: 1, title: 'Mùng 1 · Kiêng cắt tóc đầu tháng', meaning: 'Dân gian kiêng cắt tóc mùng 1 để giữ vẹn nguyên sinh khí và tài lộc đầu tháng.', score45: 8 },
  2: { day: 2, title: 'Mùng 2 · Dễ vướng bận lo âu', meaning: 'Ngày đầu tháng chưa ổn định, truyền thống khuyên dời sang ngày mùng 3 hoặc mùng 4.', score45: 14 },
  3: { day: 3, title: 'Mùng 3 · Hanh thông, vui vẻ', meaning: 'Ngày cát lành giúp tinh thần sảng khoái, công việc dễ gặp thuận lợi.', score45: 42 },
  4: { day: 4, title: 'Mùng 4 · Đón tài lộc, quý nhân', meaning: 'Rất tốt cho diện mạo sáng sủa, tăng thiện cảm khi gặp đối tác và khách hàng.', score45: 44 },
  5: { day: 5, title: 'Mùng 5 · Tài khí trung bình', meaning: 'Theo dân gian có lộc nhỏ nhưng trùng mốc Nguyệt Kỵ nên cần xét thêm trực ngày.', score45: 28 },
  6: { day: 6, title: 'Mùng 6 · Dễ mệt mỏi, giảm sinh khí', meaning: 'Ngày bình thường hơi trầm, ưu tiên giữ dưỡng sức hơn là thay đổi diện mạo lớn.', score45: 22 },
  7: { day: 7, title: 'Mùng 7 · Kỵ tranh cãi, thị phi', meaning: 'Truyền thống khuyên tránh cắt tóc ngày mùng 7 để giảm va chạm lời nói.', score45: 12 },
  8: { day: 8, title: 'Mùng 8 · Trường thọ, an khang', meaning: 'Một trong những ngày đẹp nhất tháng Âm lịch, chủ về sức khỏe và tinh thần minh mẫn.', score45: 45 },
  9: { day: 9, title: 'Mùng 9 · Cát lành, nhân duyên tốt', meaning: 'Thuận lợi cho việc làm mới ngoại hình, giao tiếp cởi mở và hòa hợp.', score45: 38 },
  10: { day: 10, title: 'Mùng 10 · Vui vẻ, gặp tin tốt', meaning: 'Ngày cát nhẹ, tạo cảm giác nhẹ nhõm, chỉn chu trong sinh hoạt.', score45: 39 },
  11: { day: 11, title: 'Mùng 11 · Minh mẫn, sáng suốt', meaning: 'Rất đẹp để cắt tóc trước cuộc họp, phỏng vấn hoặc dự án quan trọng.', score45: 44 },
  12: { day: 12, title: 'Mùng 12 · Dễ hao hụt tinh thần', meaning: 'Ngày truyền thống ít khuyến nghị, nên đợi sang ngày 13–15 sẽ đẹp hơn.', score45: 14 },
  13: { day: 13, title: 'Mùng 13 · Tinh thần phấn chấn', meaning: 'Theo lịch 30 ngày là ngày tốt cho khí sắc, nhưng cần cân đối thêm yếu tố Tam Nương.', score45: 38 },
  14: { day: 14, title: 'Mùng 14 · Tăng phúc lộc', meaning: 'Dân gian đánh giá tốt về tài khí; tổng điểm sẽ cân bằng thêm quy tắc Nguyệt Kỵ.', score45: 40 },
  15: { day: 15, title: 'Ngày Rằm (15) · Đại cát, viên mãn', meaning: 'Trăng tròn đầy đặn, khí sắc hài hòa, rất đẹp để làm mới diện mạo gọn gàng.', score45: 45 },
  16: { day: 16, title: 'Ngày 16 · Kỵ trở ngại nhỏ', meaning: 'Truyền thống khuyên tránh cắt tóc ngày 16 để không phát sinh việc ngoài ý muốn.', score45: 12 },
  17: { day: 17, title: 'Ngày 17 · Bình hòa', meaning: 'Ngày trung tính, cắt gọn đơn giản được nếu trùng trực và giờ Hoàng Đạo tốt.', score45: 26 },
  18: { day: 18, title: 'Ngày 18 · Kỵ hao tài', meaning: 'Không thuận cho việc cắt tóc; nên lùi sang ngày 19 Âm lịch đại cát.', score45: 12 },
  19: { day: 19, title: 'Ngày 19 · Đại cát, gặp quý nhân', meaning: 'Rất đẹp để cắt tóc, tạo ấn tượng thanh lịch và tăng vận quý nhân hỗ trợ.', score45: 45 },
  20: { day: 20, title: 'Ngày 20 · Hơi trầm, bình thường', meaning: 'Không quá xấu nhưng thiếu sinh khí rực rỡ, nên cân nhắc chọn ngày cao điểm hơn.', score45: 22 },
  21: { day: 21, title: 'Ngày 21 · Kỵ suy giảm sức bền', meaning: 'Dân gian khuyên tránh ngày 21, giữ nhịp nghỉ ngơi điều độ.', score45: 14 },
  22: { day: 22, title: 'Ngày 22 · Gặp việc vui nhẹ', meaning: 'Theo lịch 30 ngày khá ổn, cần trừ nhẹ vì trùng mốc Tam Nương.', score45: 34 },
  23: { day: 23, title: 'Ngày 23 · Đón tài khí', meaning: 'Lịch cắt tóc cổ ghi nhận tốt cho công danh tài lộc; điểm tổng đã trừ chuẩn ngày Nguyệt Kỵ.', score45: 39 },
  24: { day: 24, title: 'Ngày 24 · Bình hòa ổn định', meaning: 'Khá trung tính, phù hợp cắt tỉa gọn gàng khi chọn đúng giờ Hoàng Đạo.', score45: 28 },
  25: { day: 25, title: 'Ngày 25 · Cẩn trọng áp lực', meaning: 'Thường bận rộn, ít hợp thay đổi kiểu tóc mới hoàn toàn.', score45: 20 },
  26: { day: 26, title: 'Ngày 26 · An lạc, đại cát', meaning: 'Một trong những ngày rất đẹp cuối tháng, giúp diện mạo sáng sủa và tâm thế vui vẻ.', score45: 44 },
  27: { day: 27, title: 'Ngày 27 · Cát tường, gặp việc may', meaning: 'Lịch cắt tóc cổ đánh giá rất tốt về phúc khí; điểm tổng đã cân đối yếu tố Tam Nương.', score45: 41 },
  28: { day: 28, title: 'Ngày 28 · Dễ nảy sinh tranh luận nhỏ', meaning: 'Cuối tháng năng lượng thu liễm, không ưu tiên thay đổi diện mạo lớn.', score45: 18 },
  29: { day: 29, title: 'Ngày 29 · Cuối tháng nên kiêng', meaning: 'Truyền thống hạn chế cắt tóc vào ngày áp chót cuối tháng Âm lịch.', score45: 10 },
  30: { day: 30, title: 'Ngày 30 · Kỵ ngày tất nguyệt', meaning: 'Ngày trăng tối cuối tháng Âm lịch, dân gian khuyên để sang mùng 3–4 tháng sau.', score45: 8 },
};

const GOOD_OFFICERS = new Set(['Khai', 'Thành', 'Mãn', 'Định', 'Kiến']);
const BAD_OFFICERS = new Set(['Phá', 'Nguy', 'Bế', 'Thu']);
const NGUYET_KY_DAYS = new Set([5, 14, 23]);
const TAM_NUONG_DAYS = new Set([3, 7, 13, 18, 22, 27]);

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

function isBranchHinh(a: number, b: number): boolean {
  // Tương hình pairs: (Tý-Mão), (Dần-Tỵ-Thân), (Sửu-Tuất-Mùi), tự hình (Thìn, Ngọ, Dậu, Hợi)
  const pairs: Array<[number, number]> = [
    [0, 3], [3, 0],
    [2, 5], [5, 8], [8, 2],
    [1, 10], [10, 7], [7, 1],
  ];
  return pairs.some(([x, y]) => x === a && y === b);
}

export function classifyHaircutTier(score: number): HaircutTier {
  if (score >= 80) return 'Rất tốt';
  if (score >= 65) return 'Khá tốt';
  if (score >= 45) return 'Trung bình';
  return 'Nên cân nhắc';
}

/**
 * Pure deterministic Haircut Day Evaluation (0% – 100%).
 */
export function evaluateHaircutDay(params: {
  year: number;
  month: number;
  day: number;
  birthYear?: number;
}): HaircutDayEvaluation {
  const { year, month, day, birthYear } = params;
  const lunar = solarToLunar(day, month, year);
  const hasValidAge =
    typeof birthYear === 'number' &&
    Number.isInteger(birthYear) &&
    birthYear >= 1900 &&
    birthYear <= 2100;

  const ownerPillar = hasValidAge ? getYearPillar(birthYear!) : null;

  const tn = evaluateTrachNhatDay({
    year,
    month,
    day,
    purpose: 'cau_an',
    ownerYearBranchIdx: ownerPillar?.branchIdx,
    ownerElement: ownerPillar?.napAm.element,
  });

  // -------------------------------------------------------------------------
  // GROUP 1: 30-Day Traditional Lunar Haircut Calendar (45% — max 45 pts)
  // -------------------------------------------------------------------------
  const lunarRule = LUNAR_HAIRCUT_30_DAYS[Math.max(1, Math.min(30, lunar.day))];
  const group1Score = lunarRule.score45;

  // -------------------------------------------------------------------------
  // GROUP 2: Hoàng Đạo / Hắc Đạo & 12 Trực Kiến Trừ (25% — max 25 pts)
  // -------------------------------------------------------------------------
  let group2Score = tn.dayStar.isHoangDao ? 14 : 5;
  let officerNote = `Trực ${tn.officer.name} (${tn.officer.meaning})`;
  if (GOOD_OFFICERS.has(tn.officer.name)) {
    group2Score += 11;
    officerNote += ' — Trực cát lợi';
  } else if (BAD_OFFICERS.has(tn.officer.name)) {
    group2Score += 1;
    officerNote += ' — Trực hung nên thận trọng';
  } else {
    group2Score += 6;
    officerNote += ' — Trực bình hòa';
  }
  group2Score = Math.max(0, Math.min(25, group2Score));

  // -------------------------------------------------------------------------
  // GROUP 3: Major Taboo Days & Personal Birth Year Compatibility (30% — max 30 pts)
  // -------------------------------------------------------------------------
  let group3Score = 24; // neutral baseline out of 30
  const tabooWarnings: string[] = [];

  if (NGUYET_KY_DAYS.has(lunar.day)) {
    group3Score -= 9;
    tabooWarnings.push(`Ngày Nguyệt Kỵ (mùng ${lunar.day} ÂL)`);
  }
  if (TAM_NUONG_DAYS.has(lunar.day)) {
    group3Score -= 8;
    tabooWarnings.push(`Ngày Tam Nương (mùng ${lunar.day} ÂL)`);
  }
  const hasSatChu = tn.inauspiciousStars.some((s) => /sát chủ/i.test(s));
  const hasThoTu = tn.inauspiciousStars.some((s) => /thọ tử/i.test(s));
  if (hasSatChu) {
    group3Score -= 8;
    tabooWarnings.push('Ngày Sát Chủ');
  }
  if (hasThoTu) {
    group3Score -= 8;
    tabooWarnings.push('Ngày Thọ Tử');
  }

  let ageNote: string | null = null;
  if (ownerPillar) {
    const dayBranchIdx = tn.dayPillar.branchIdx;
    const ownerBranchIdx = ownerPillar.branchIdx;
    const dayBranchName: BranchName = BRANCHES[dayBranchIdx];
    const ownerBranchName: BranchName = BRANCHES[ownerBranchIdx];
    const dayEl = tn.dayPillar.napAm.element;
    const ownerEl = ownerPillar.napAm.element;

    if ((dayBranchIdx + 6) % 12 === ownerBranchIdx) {
      group3Score -= 10;
      ageNote = `Ngày ${dayBranchName} Lục Xung trực tiếp với tuổi ${ownerPillar.label} (${ownerBranchName}) — trừ điểm mạnh.`;
      tabooWarnings.push(`Xung tuổi ${ownerPillar.label}`);
    } else if (isBranchHinh(dayBranchIdx, ownerBranchIdx)) {
      group3Score -= 5;
      ageNote = `Ngày ${dayBranchName} Tương Hình với tuổi ${ownerPillar.label} (${ownerBranchName}).`;
    } else if ((dayBranchIdx + ownerBranchIdx) % 12 === 1 || Math.abs(dayBranchIdx - ownerBranchIdx) % 4 === 0) {
      group3Score += 4;
      ageNote = `Chi ngày ${dayBranchName} hài hòa (Hợp) với tuổi ${ownerPillar.label}.`;
    } else {
      ageNote = `Chi ngày ${dayBranchName} bình hòa với tuổi ${ownerPillar.label}.`;
    }

    if (ELEMENT_GENERATES[dayEl] === ownerEl) {
      group3Score += 3;
      ageNote += ` Nạp âm ngày (${dayEl}) tương sinh bản mệnh (${ownerEl}).`;
    } else if (dayEl === ownerEl) {
      group3Score += 2;
      ageNote += ` Nạp âm ngày (${dayEl}) tỷ hòa bản mệnh.`;
    } else if (ELEMENT_CONTROLS[dayEl] === ownerEl) {
      group3Score -= 3;
      ageNote += ` Nạp âm ngày (${dayEl}) khắc nhẹ bản mệnh (${ownerEl}).`;
    }
  } else {
    // When no birth year is given, grant standard +6 neutral bonus if zero taboos
    if (tabooWarnings.length === 0) {
      group3Score += 6;
    }
  }

  group3Score = Math.max(0, Math.min(30, group3Score));

  const totalScore = Math.max(0, Math.min(100, Math.round(group1Score + group2Score + group3Score)));
  const tier = classifyHaircutTier(totalScore);

  const breakdown: HaircutBreakdownItem[] = [
    {
      group: 'lunar_30',
      label: 'Lịch cắt tóc 30 ngày Âm lịch cổ truyền (45%)',
      score: group1Score,
      maxScore: 45,
      reason: `${lunarRule.title} — ${lunarRule.meaning}`,
    },
    {
      group: 'hoang_dao_truc',
      label: 'Hoàng Đạo / Hắc Đạo & 12 Trực Kiến Trừ (25%)',
      score: group2Score,
      maxScore: 25,
      reason: `${tn.dayStar.isHoangDao ? `Ngày Hoàng Đạo (${tn.dayStar.name})` : `Ngày Hắc Đạo (${tn.dayStar.name})`} · ${officerNote}.`,
    },
    {
      group: 'taboo_age',
      label: ownerPillar
        ? `Ngày Kỵ lớn & Tương hợp tuổi ${ownerPillar.label} (30%)`
        : 'Ngày Kỵ lớn (Nguyệt Kỵ · Tam Nương · Sát Chủ · Thọ Tử) (30%)',
      score: group3Score,
      maxScore: 30,
      reason:
        [
          tabooWarnings.length === 0
            ? 'Không phạm Nguyệt Kỵ, Tam Nương, Sát Chủ hay Thọ Tử.'
            : `Phạm: ${tabooWarnings.join(', ')}.`,
          ageNote ?? 'Nhập năm sinh (hoặc lập Lá Số) để cá nhân hóa điểm hợp tuổi.',
        ].join(' '),
    },
  ];

  const bestHours = [...tn.allHours]
    .filter((h) => h.isHoangDao)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  return {
    solarDate: { year, month, day },
    lunarDate: { year: lunar.year, month: lunar.month, day: lunar.day, isLeap: lunar.isLeap },
    solarLabel: `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`,
    lunarLabel: `${String(lunar.day).padStart(2, '0')}/${String(lunar.month).padStart(2, '0')}${lunar.isLeap ? ' nhuận' : ''}/${lunar.year} ÂL`,
    dayCanChi: tn.dayPillar.label,
    officerName: tn.officer.name,
    isHoangDao: tn.dayStar.isHoangDao,
    totalScore,
    tier,
    traditionalDayTitle: lunarRule.title,
    traditionalDayMeaning: lunarRule.meaning,
    breakdown,
    bestHours,
    tabooWarnings,
    ageNote,
  };
}

function getVietnamDateStart(baseDate: Date): { year: number; month: number; day: number } {
  try {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const [y, m, d] = fmt.format(baseDate).split('-').map(Number);
    if (Number.isInteger(y) && Number.isInteger(m) && Number.isInteger(d)) {
      return { year: y, month: m, day: d };
    }
  } catch {
    // fallback below
  }
  return {
    year: baseDate.getFullYear(),
    month: baseDate.getMonth() + 1,
    day: baseDate.getDate(),
  };
}

/**
 * Scans the next 30 calendar days and returns the Top 5 highest-scoring haircut days.
 */
export function getTopHaircutDaysInNext30Days(params?: {
  fromDate?: Date;
  birthYear?: number;
  limit?: number;
}): HaircutDayEvaluation[] {
  const from = params?.fromDate ?? new Date();
  const limit = params?.limit ?? 5;
  const vnStart = getVietnamDateStart(from);
  const startUtc = Date.UTC(vnStart.year, vnStart.month - 1, vnStart.day);
  const all: HaircutDayEvaluation[] = [];

  for (let offset = 0; offset < 30; offset++) {
    const dt = new Date(startUtc + offset * 86_400_000);
    all.push(
      evaluateHaircutDay({
        year: dt.getUTCFullYear(),
        month: dt.getUTCMonth() + 1,
        day: dt.getUTCDate(),
        birthYear: params?.birthYear,
      }),
    );
  }

  return all
    .sort((a, b) => b.totalScore - a.totalScore)
    .slice(0, limit);
}

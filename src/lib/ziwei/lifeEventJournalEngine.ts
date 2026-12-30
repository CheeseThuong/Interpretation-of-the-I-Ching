/**
 * Life Event Journal & Birth-Hour Calibration Engine (Sổ Nhật Ký Nghiệm Lý & Hiệu Chỉnh Giờ Sinh).
 *
 * Allows users to record 3–10+ real past milestones (year, domain, polarity) and deterministically:
 * 1. Scores how well each milestone aligns with the active Đại Hạn + Lưu Niên signals of a chart (%).
 * 2. Automatically compares the current birth hour against the adjacent previous (-2h) and next (+2h)
 *    birth-hour charts (`buildAdjacentHourCharts`) to detect whether the current birth hour is solid
 *    or shows clear signs of being shifted by one canh giờ.
 */

import { buildAdjacentHourCharts } from './engine.js';
import { computeMultiYearForecast, getOrComputeYearChart } from './multiYearForecast.js';
import { getOppositeBranch, getTrineBranches } from './relationships.js';
import { scoreAllPalaces } from './scoringEngine.js';
import type { PalaceKey, ZiWeiChart, ZiWeiChartInput } from './types.js';

export type LifeEventDomain =
  | 'career'
  | 'finance'
  | 'love'
  | 'family_home'
  | 'health';

export type LifeEventPolarity = 'favorable' | 'turbulent';

export interface LifeEventRecord {
  id: string;
  year: number;
  domain: LifeEventDomain;
  polarity: LifeEventPolarity;
  title: string;
  note?: string;
}

export interface LifeEventDomainMeta {
  key: LifeEventDomain;
  label: string;
  shortLabel: string;
  palaceKeys: [PalaceKey, PalaceKey, PalaceKey];
  axisKey: 'career' | 'finance' | 'love' | 'health' | null;
  examples: { favorable: string; turbulent: string };
}

export const LIFE_EVENT_DOMAINS: readonly LifeEventDomainMeta[] = [
  {
    key: 'career',
    label: 'Sự nghiệp · Công danh',
    shortLabel: 'Sự nghiệp',
    palaceKeys: ['quan_loc', 'menh', 'thien_di'],
    axisKey: 'career',
    examples: {
      favorable: 'Thăng chức, đỗ đạt, chuyển sang công việc tốt hơn',
      turbulent: 'Nghỉ việc đột ngột, xung đột công sở, dự án đình trệ',
    },
  },
  {
    key: 'finance',
    label: 'Tài chính · Đầu tư',
    shortLabel: 'Tài chính',
    palaceKeys: ['tai_bach', 'dien_trach', 'phuc_duc'],
    axisKey: 'finance',
    examples: {
      favorable: 'Thu nhập tăng vọt, đầu tư thắng lớn, mua được tài sản giá trị',
      turbulent: 'Hao tài lớn, thua lỗ đầu tư, áp lực dòng tiền',
    },
  },
  {
    key: 'love',
    label: 'Tình cảm · Hôn nhân',
    shortLabel: 'Tình cảm',
    palaceKeys: ['phu_the', 'phuc_duc', 'menh'],
    axisKey: 'love',
    examples: {
      favorable: 'Gặp người thương, đính hôn, kết hôn viên mãn',
      turbulent: 'Chia tay, rạn nứt tình cảm, xung đột vợ chồng mạnh',
    },
  },
  {
    key: 'family_home',
    label: 'Gia đạo · Nhà cửa',
    shortLabel: 'Gia đạo – Nhà cửa',
    palaceKeys: ['dien_trach', 'phu_mau', 'tu_tuc'],
    axisKey: null,
    examples: {
      favorable: 'Mua/xây nhà, sinh con, gia đình đón tin vui lớn',
      turbulent: 'Chuyển nhà bất đắc dĩ, gia đạo có chuyện buồn hoặc tranh chấp nhà đất',
    },
  },
  {
    key: 'health',
    label: 'Sức khỏe · Bình an',
    shortLabel: 'Sức khỏe',
    palaceKeys: ['tat_ach', 'menh', 'phu_mau'],
    axisKey: 'health',
    examples: {
      favorable: 'Phục hồi thể lực rõ rệt, tinh thần an ổn, vượt qua bệnh cũ',
      turbulent: 'Ốm nặng, phẫu thuật, chấn thương hoặc suy kiệt tinh thần',
    },
  },
];

const DOMAIN_META_MAP = new Map<LifeEventDomain, LifeEventDomainMeta>(
  LIFE_EVENT_DOMAINS.map((d) => [d.key, d]),
);

const MALEFIC_SET = new Set([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
  'Hóa Kỵ',
]);

const AUSPICIOUS_SET = new Set([
  'Hóa Lộc',
  'Hóa Quyền',
  'Hóa Khoa',
  'Lộc Tồn',
  'Tả Phụ',
  'Hữu Bật',
  'Thiên Khôi',
  'Thiên Việt',
  'Văn Xương',
  'Văn Khúc',
  'Hồng Loan',
  'Thiên Hỷ',
]);

export interface LifeEventVerificationItem {
  event: LifeEventRecord;
  matchScore: number; // 0..100
  isAligned: boolean;
  lunarAge: number;
  yearPillarLabel: string;
  activeMajorPeriodLabel: string;
  luuThaiTuePalaceName: string;
  domainScore: number;
  matchedSignals: string[];
  mismatchSignals: string[];
}

export interface ChartLifeEventVerification {
  slot: 'prev' | 'current' | 'next';
  slotLabel: string;
  hourLabel: string;
  menhBranch: string;
  menhMajors: string;
  matchPercent: number; // 0..100
  alignedCount: number;
  totalEvents: number;
  eventDetails: LifeEventVerificationItem[];
  chartInput: ZiWeiChartInput;
}

export type BirthHourCalibrationVerdict =
  | 'need_more_events'
  | 'confirmed'
  | 'suggest_prev'
  | 'suggest_next'
  | 'inconclusive';

export interface ThreeHourCalibrationReport {
  prev: ChartLifeEventVerification;
  current: ChartLifeEventVerification;
  next: ChartLifeEventVerification;
  bestSlot: 'prev' | 'current' | 'next';
  confidenceMargin: number;
  verdict: BirthHourCalibrationVerdict;
  summaryVi: string;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

function getMenhMajorsSummary(chart: ZiWeiChart): string {
  const menh = chart.palaces.find((p) => p.isMenh);
  if (!menh) return '—';
  const majors = menh.stars
    .filter((s) => s.category === 'chinh_tinh')
    .map((s) => `${s.name}${s.brightness ? `(${s.brightness})` : ''}`);
  return majors.length ? majors.join(' – ') : 'Vô Chính Diệu';
}

/**
 * Evaluates a list of historical life events against a single ZiWei chart.
 */
export function evaluateLifeEventsAgainstChart(
  chart: ZiWeiChart,
  events: LifeEventRecord[],
  slot: 'prev' | 'current' | 'next' = 'current',
  slotLabel: string = 'Giờ đang chọn',
): ChartLifeEventVerification {
  const menhPalace = chart.palaces.find((p) => p.isMenh) ?? chart.palaces[0];
  const hourLabel = `Giờ ${chart.pillars.hour.branch} (${String(chart.input.hour).padStart(2, '0')}:${String(chart.input.minute).padStart(2, '0')})`;
  const menhMajors = getMenhMajorsSummary(chart);

  if (events.length === 0) {
    return {
      slot,
      slotLabel,
      hourLabel,
      menhBranch: menhPalace.branch,
      menhMajors,
      matchPercent: 0,
      alignedCount: 0,
      totalEvents: 0,
      eventDetails: [],
      chartInput: chart.input,
    };
  }

  const palaceScores = scoreAllPalaces(chart);
  const byKey = new Map(chart.palaces.map((p) => [p.palaceKey, p]));
  const eventDetails: LifeEventVerificationItem[] = [];

  for (const event of events) {
    const meta = DOMAIN_META_MAP.get(event.domain) ?? LIFE_EVENT_DOMAINS[0];
    const safeYear = Math.max(chart.lunarDate.year, Math.min(2099, Math.round(event.year)));
    const yearChart = getOrComputeYearChart(chart, safeYear, 6);
    const forecastReport = computeMultiYearForecast(chart, safeYear, 1);
    const fp = forecastReport.years[0];

    const primaryKey = meta.palaceKeys[0];
    const domainPalaceSet = new Set<PalaceKey>(meta.palaceKeys);
    const primaryPalace = byKey.get(primaryKey) ?? menhPalace;
    const primaryNatalScore = palaceScores.byPalace[primaryKey]?.score ?? 60;

    // Effective domain score for that year
    const domainScore =
      meta.axisKey && fp
        ? fp.axisScores[meta.axisKey]
        : clamp(
            primaryNatalScore * 0.5 +
              (fp?.overallScore ?? 60) * 0.5,
            20,
            95,
          );

    const matchedSignals: string[] = [];
    const mismatchSignals: string[] = [];
    let score = 50; // neutral baseline

    // 1. Annual domain axis score alignment
    if (event.polarity === 'favorable') {
      if (domainScore >= 68) {
        score += 18;
        matchedSignals.push(`Chỉ số trục ${meta.shortLabel} năm ${safeYear} đạt ${domainScore}/100 (vượng khí)`);
      } else if (domainScore >= 58) {
        score += 9;
        matchedSignals.push(`Trục ${meta.shortLabel} năm ${safeYear} khá thuận (${domainScore}/100)`);
      } else if (domainScore <= 46) {
        score -= 14;
        mismatchSignals.push(`Trục ${meta.shortLabel} năm ${safeYear} ở ngưỡng thấp (${domainScore}/100)`);
      }
    } else {
      if (domainScore <= 52) {
        score += 18;
        matchedSignals.push(`Chỉ số trục ${meta.shortLabel} năm ${safeYear} hạ xuống ${domainScore}/100 (nhịp thử thách)`);
      } else if (domainScore <= 60) {
        score += 8;
        matchedSignals.push(`Trục ${meta.shortLabel} năm ${safeYear} có dao động (${domainScore}/100)`);
      } else if (domainScore >= 72) {
        score -= 12;
        mismatchSignals.push(`Trục ${meta.shortLabel} năm ${safeYear} khá vượng (${domainScore}/100)`);
      }
    }

    // 2. Active Đại Hạn resonance (touching domain palace or its Tam Hợp / Xung Chiếu)
    const activeDecade = yearChart.annualLayer.activeMajorPeriod;
    if (activeDecade) {
      const decadePalace = byKey.get(activeDecade.palaceKey);
      const trines = getTrineBranches(primaryPalace.branchIdx);
      const opp = getOppositeBranch(primaryPalace.branchIdx);
      const decadeTouchesDomain =
        domainPalaceSet.has(activeDecade.palaceKey) ||
        activeDecade.branchIdx === opp ||
        trines.includes(activeDecade.branchIdx);

      if (decadeTouchesDomain && decadePalace) {
        const decadeCat = decadePalace.stars.filter((s) => AUSPICIOUS_SET.has(s.name)).length;
        const decadeHung = decadePalace.stars.filter((s) => MALEFIC_SET.has(s.name)).length;
        if (event.polarity === 'favorable' && decadeCat >= decadeHung) {
          score += 12;
          matchedSignals.push(`Đại Hạn tại ${activeDecade.palaceName} hội chiếu trực tiếp trục ${meta.shortLabel} (cát tinh nổi trội)`);
        } else if (event.polarity === 'turbulent' && decadeHung > 0) {
          score += 12;
          matchedSignals.push(`Đại Hạn tại ${activeDecade.palaceName} kích hoạt sát tinh/Hóa Kỵ chiếu trục ${meta.shortLabel}`);
        } else {
          score += 4;
          matchedSignals.push(`Đại Hạn tại ${activeDecade.palaceName} tác động trực tiếp trục ${meta.shortLabel}`);
        }
      }

      // Đại Hạn transition year tends to coincide with major changes/turbulence
      if (fp?.isMajorPeriodTransition) {
        if (event.polarity === 'turbulent') {
          score += 12;
          matchedSignals.push(`Đúng mốc chuyển giao Đại Hạn (${activeDecade.startAge} tuổi âm) — dễ phát sinh biến động mạnh`);
        } else {
          score += 5;
          matchedSignals.push(`Mốc chuyển giao Đại Hạn (${activeDecade.startAge} tuổi âm) mở bước ngoặt mới`);
        }
      }
    }

    // 3. Lưu Thái Tuế & Tiểu Vận hitting domain palaces
    const luuThaiTuePalace = yearChart.palaces.find(
      (p) => p.branchIdx === yearChart.annualLayer.luuThaiTueBranchIdx,
    );
    const tieuHanPalace = yearChart.palaces.find((p) => p.layeredMeta.isCurrentMinorLimit);

    if (luuThaiTuePalace && domainPalaceSet.has(luuThaiTuePalace.palaceKey)) {
      score += 10;
      matchedSignals.push(`Lưu Thái Tuế ${safeYear} nhập trực tiếp cung ${luuThaiTuePalace.palaceName}`);
    }
    if (tieuHanPalace && domainPalaceSet.has(tieuHanPalace.palaceKey)) {
      score += 8;
      matchedSignals.push(`Tiểu Vận ${safeYear} đóng tại cung ${tieuHanPalace.palaceName}`);
    }

    // 4. Lưu Tứ Hóa (Annual transformations) hitting domain palaces
    const domainBranchSet = new Set(
      meta.palaceKeys.map((k) => byKey.get(k)?.branchIdx).filter((v): v is number => v !== undefined),
    );
    const oppPrimaryBranch = getOppositeBranch(primaryPalace.branchIdx);

    for (const luu of yearChart.annualLayer.luuTuHoa) {
      const hitsDomain = domainBranchSet.has(luu.branchIdx) || luu.branchIdx === oppPrimaryBranch;
      if (!hitsDomain) continue;
      if (luu.type === 'Hóa Lộc' || luu.type === 'Hóa Quyền' || luu.type === 'Hóa Khoa') {
        if (event.polarity === 'favorable') {
          score += 11;
          matchedSignals.push(`Lưu ${luu.type} (${luu.starName}) kích hoạt trực tiếp trục ${meta.shortLabel}`);
        } else {
          score -= 5;
          mismatchSignals.push(`Lưu ${luu.type} (${luu.starName}) mang cát khí vào trục ${meta.shortLabel}`);
        }
      } else if (luu.type === 'Hóa Kỵ') {
        if (event.polarity === 'turbulent') {
          score += 14;
          matchedSignals.push(`Lưu Hóa Kỵ (${luu.starName}) xung/nhập trực tiếp trục ${meta.shortLabel}`);
        } else {
          score -= 8;
          mismatchSignals.push(`Lưu Hóa Kỵ (${luu.starName}) gây cản trở trên trục ${meta.shortLabel}`);
        }
      }
    }

    // 5. Double-Star Resonances (Song Lộc / Song Hỷ vs Song Kỵ / Song Tang / Song Hổ / Song Kình Đà)
    const doubles = fp?.doubleStarResonances ?? [];
    for (const d of doubles) {
      if (!domainPalaceSet.has(d.activatedPalaceKey)) continue;
      if (d.polarity === 'cat') {
        if (event.polarity === 'favorable') {
          score += 9;
          matchedSignals.push(`${d.pairName} trùng phùng tại cung ${d.activatedPalaceName}`);
        }
      } else if (d.polarity === 'hung') {
        if (event.polarity === 'turbulent') {
          score += 10;
          matchedSignals.push(`${d.pairName} kích hoạt biến động tại cung ${d.activatedPalaceName}`);
        } else {
          score -= 6;
          mismatchSignals.push(`${d.pairName} tạo lực cản tại cung ${d.activatedPalaceName}`);
        }
      }
    }

    // 6. Love-specific Hồng Loan / Thiên Hỷ / Đào Hoa check
    if (event.domain === 'love' && event.polarity === 'favorable') {
      const hasRomanceCue =
        luuThaiTuePalace?.stars.some((s) => ['Hồng Loan', 'Thiên Hỷ', 'Đào Hoa'].includes(s.name)) ||
        tieuHanPalace?.stars.some((s) => ['Hồng Loan', 'Thiên Hỷ', 'Đào Hoa'].includes(s.name));
      if (hasRomanceCue) {
        score += 8;
        matchedSignals.push('Hạn năm hội Hồng Loan / Thiên Hỷ / Đào Hoa (tín hiệu nhân duyên rõ)');
      }
    }

    const finalEventScore = clamp(score, 12, 98);
    if (matchedSignals.length === 0) {
      mismatchSignals.push(
        `Chưa ghi nhận tổ hợp Đại Hạn/Lưu Niên nổi bật cho sự kiện ${meta.shortLabel} năm ${safeYear} trên lá số giờ ${chart.pillars.hour.branch}.`,
      );
    }

    eventDetails.push({
      event,
      matchScore: finalEventScore,
      isAligned: finalEventScore >= 58,
      lunarAge: yearChart.annualLayer.lunarAge,
      yearPillarLabel: yearChart.annualLayer.yearPillar.label,
      activeMajorPeriodLabel: activeDecade
        ? `Cung ${activeDecade.palaceName} (${activeDecade.startAge}–${activeDecade.endAge}t)`
        : '—',
      luuThaiTuePalaceName: luuThaiTuePalace?.palaceName ?? '—',
      domainScore,
      matchedSignals,
      mismatchSignals,
    });
  }

  const totalScore = eventDetails.reduce((acc, item) => acc + item.matchScore, 0);
  const matchPercent = clamp(totalScore / eventDetails.length, 0, 100);
  const alignedCount = eventDetails.filter((item) => item.isAligned).length;

  return {
    slot,
    slotLabel,
    hourLabel,
    menhBranch: menhPalace.branch,
    menhMajors,
    matchPercent,
    alignedCount,
    totalEvents: eventDetails.length,
    eventDetails,
    chartInput: chart.input,
  };
}

/**
 * Compares the current birth hour with adjacent previous (-2h) and next (+2h) charts
 * across all recorded real-world life events.
 */
export function compareThreeHoursWithLifeEvents(
  baseInput: ZiWeiChartInput,
  events: LifeEventRecord[],
): ThreeHourCalibrationReport {
  const [prevOpt, currOpt, nextOpt] = buildAdjacentHourCharts(baseInput);

  const prev = evaluateLifeEventsAgainstChart(prevOpt.chart, events, 'prev', 'Giờ sinh trước (-2h)');
  const current = evaluateLifeEventsAgainstChart(currOpt.chart, events, 'current', 'Giờ sinh hiện tại');
  const next = evaluateLifeEventsAgainstChart(nextOpt.chart, events, 'next', 'Giờ sinh sau (+2h)');

  const ranked = [current, prev, next].sort((a, b) => b.matchPercent - a.matchPercent);
  const bestSlot = ranked[0].slot;
  const confidenceMargin = ranked[0].matchPercent - ranked[1].matchPercent;

  if (events.length < 3) {
    return {
      prev,
      current,
      next,
      bestSlot: 'current',
      confidenceMargin: 0,
      verdict: 'need_more_events',
      summaryVi: `Hiện mới có ${events.length}/3 mốc sự kiện. Hãy nhập tối thiểu 3 mốc sự kiện nổi bật đã xảy ra (tốt nhất 5–8 mốc ở nhiều lĩnh vực) để hệ thống đối chiếu chính xác giữa 3 canh giờ.`,
    };
  }

  let verdict: BirthHourCalibrationVerdict = 'inconclusive';
  let summaryVi = '';

  const deltaPrev = prev.matchPercent - current.matchPercent;
  const deltaNext = next.matchPercent - current.matchPercent;

  if (deltaPrev >= 5 && prev.matchPercent >= next.matchPercent) {
    verdict = 'suggest_prev';
    summaryVi = `Lá số giờ liền trước (${prev.hourLabel} · Mệnh ${prev.menhBranch}) đạt độ khớp nghiệm lý ${prev.matchPercent}%, cao hơn giờ hiện tại ${deltaPrev} điểm (${current.matchPercent}%). Có dấu hiệu giờ sinh thực tế có thể lệch sớm hơn 1 canh giờ — nên đối chiếu thêm mốc gia đạo & tính cách cung Mệnh.`;
  } else if (deltaNext >= 5 && next.matchPercent > prev.matchPercent) {
    verdict = 'suggest_next';
    summaryVi = `Lá số giờ liền sau (${next.hourLabel} · Mệnh ${next.menhBranch}) đạt độ khớp nghiệm lý ${next.matchPercent}%, cao hơn giờ hiện tại ${deltaNext} điểm (${current.matchPercent}%). Có dấu hiệu giờ sinh thực tế có thể lệch muộn hơn 1 canh giờ — nên kiểm chứng thêm qua hình dáng & hoàn cảnh thời thơ ấu.`;
  } else if (current.matchPercent >= 55 && deltaPrev < 5 && deltaNext < 5) {
    verdict = 'confirmed';
    summaryVi = `Giờ sinh hiện tại (${current.hourLabel} · Mệnh ${current.menhBranch}) đạt độ khớp nghiệm lý ${current.matchPercent}% (${current.alignedCount}/${current.totalEvents} sự kiện ứng nghiệm), dẫn đầu hoặc ổn định hơn hai canh giờ lân cận — cấu trúc giờ sinh hiện tại đáng tin cậy.`;
  } else {
    verdict = 'inconclusive';
    summaryVi = `Độ khớp giữa 3 canh giờ khá sát nhau (Trước: ${prev.matchPercent}% · Hiện tại: ${current.matchPercent}% · Sau: ${next.matchPercent}%). Hãy bổ sung thêm 2–3 mốc biến cố mạnh (kết hôn, mua nhà, nhảy việc lớn, phẫu thuật) để tách biệt rõ hơn.`;
  }

  return {
    prev,
    current,
    next,
    bestSlot,
    confidenceMargin,
    verdict,
    summaryVi,
  };
}

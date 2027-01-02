/**
 * Three-Era Timeline Scanner: Quá Khứ (Nghiệm lý) · Hiện Tại · Vị Lai (Phase 1.4).
 *
 * Operates dynamically for ANY birth year and ANY `currentYear`:
 * 1. `pastEras`   — Completed Đại Vận decades + recent 3–5 past years (`< currentYear`)
 *                   + 2–3 standout verification years (Song Tinh, Lưu Thái Tuế, Lưu Kỵ / Song Lộc).
 * 2. `presentEra` — Active Đại Vận + `currentYear` + active Lunar Month focus.
 * 3. `futureEras` — Next 5–10 years (`> currentYear`), Top Opportunity & Top Caution years
 *                   (with >= 2 temporal layer convergence), Next Đại Vận transition, and
 *                   Long-term Hậu Vận (An Thân + Phúc Đức + Điền Trạch + Tài Bạch + Mệnh/Thân Chủ).
 * 4. `buildPalaceThreeEraSummary` — Scoped Past/Present/Future activation summary for a single palace.
 */

import { computeFoundationProfile } from './foundationEngine.js';
import {
  computeDecadeLifecycleForecast,
  computeMultiYearForecast,
  getOrComputeYearChart,
  type DecadeLifecyclePoint,
  type MultiYearForecastPoint,
} from './multiYearForecast.js';
import { scoreAllPalaces } from './scoringEngine.js';
import {
  evaluateTransitDanger,
  type DangerousDecadeAlert,
  type TransitDangerYear,
} from './riskEngine.js';
import type { PalaceKey, ZiWeiChart } from './types.js';

export interface PastMajorPeriodItem {
  index: number;
  palaceKey: PalaceKey;
  palaceName: string;
  stemBranch: string;
  startAge: number;
  endAge: number;
  startYear: number;
  endYear: number;
  score: number;
  tierLabel: string;
  decadeClimateVi: string;
}

export interface VerificationYearHighlight {
  year: number;
  yearPillarLabel: string;
  lunarAge: number;
  overallScore: number;
  luuThaiTuePalaceName: string;
  tieuHanPalaceName: string;
  convergenceScore: number;
  signals: string[];
  verificationCueVi: string;
}

export interface FutureMilestoneHighlight {
  year: number;
  yearPillarLabel: string;
  lunarAge: number;
  overallScore: number;
  milestoneTag: MultiYearForecastPoint['milestoneTag'];
  luuThaiTuePalaceName: string;
  activeMajorPeriodPalaceName: string;
  layers: string[];
  guidanceVi: string;
}

export interface NextMajorPeriodOutlook {
  palaceKey: PalaceKey;
  palaceName: string;
  stemBranch: string;
  startAge: number;
  endAge: number;
  transitionYear: number;
  score: number;
  tierLabel: string;
  outlookVi: string;
}

export interface LateLifeOutlook {
  thanPalaceKey: PalaceKey;
  thanPalaceName: string;
  thanScore: number;
  phucDucScore: number;
  dienTrachScore: number;
  taiBachScore: number;
  menhChuSummary: string;
  thanChuSummary: string;
  trajectoryLabel: 'Hậu vận hanh thông, càng về sau càng vững' | 'Hậu vận ổn định, cần giữ kỷ luật tích lũy' | 'Hậu vận cần chú trọng sức khỏe và quản trị rủi ro';
  summaryVi: string;
}

export interface ThreeEraTimelineReport {
  currentYear: number;
  currentLunarMonth: number;
  pastEras: {
    pastMajorPeriods: PastMajorPeriodItem[];
    recentYears: MultiYearForecastPoint[];
    standoutVerificationYears: VerificationYearHighlight[];
    summaryVi: string;
  };
  presentEra: {
    year: number;
    yearPillarLabel: string;
    lunarAge: number;
    lunarMonth: number;
    lunarMonthPillarLabel: string;
    lunarMonthPalaceName: string;
    activeMajorPeriod: DecadeLifecyclePoint | null;
    yearPoint: MultiYearForecastPoint;
    focusSummaryVi: string;
  };
  futureEras: {
    upcomingYears: MultiYearForecastPoint[];
    topOpportunityYears: FutureMilestoneHighlight[];
    topCautionYears: FutureMilestoneHighlight[];
    nextMajorPeriod: NextMajorPeriodOutlook | null;
    lateLifeOutlook: LateLifeOutlook;
    summaryVi: string;
  };
  /** Multi-layer red-alert / high-risk years across past, present, and upcoming decade */
  criticalYears: TransitDangerYear[];
  /** High-risk or red-alert Đại Vận decades across the lifespan */
  dangerousDecades: DangerousDecadeAlert[];
}

export interface PalaceThreeEraSummary {
  palaceKey: PalaceKey;
  palaceName: string;
  pastHighlightVi: string;
  presentHighlightVi: string;
  futureHighlightVi: string;
}

const KEY_AXIS_PALACES = new Set<PalaceKey>([
  'menh',
  'quan_loc',
  'tai_bach',
  'phu_the',
  'dien_trach',
  'tat_ach',
]);

function describePastDecadeClimate(d: DecadeLifecyclePoint): string {
  const stageHint =
    d.startAge <= 16
      ? 'giai đoạn thiếu thời – nền tảng gia đình và học hành'
      : d.startAge <= 26
        ? 'giai đoạn trưởng thành, học nghề và đặt viên gạch khởi nghiệp'
        : d.startAge <= 36
          ? 'giai đoạn lập thân, định hình sự nghiệp và gia đạo'
          : 'giai đoạn trung niên củng cố vị thế và tích lũy tài sản';
  if (d.score >= 72) {
    return `Đại Vận ${d.stemBranch} tại cung ${d.palaceName} (${d.startAge}–${d.endAge} tuổi · ${d.startYear}–${d.endYear}): ${stageHint}, vận khí khá thuận (${d.score}/100), dễ gặp bước tiến hoặc cơ hội mở mang rõ rệt.`;
  }
  if (d.score <= 52) {
    return `Đại Vận ${d.stemBranch} tại cung ${d.palaceName} (${d.startAge}–${d.endAge} tuổi · ${d.startYear}–${d.endYear}): ${stageHint}, thiên về tôi luyện bản lĩnh (${d.score}/100), thường có thử thách hoặc bước ngoặt buộc phải tự lập sớm.`;
  }
  return `Đại Vận ${d.stemBranch} tại cung ${d.palaceName} (${d.startAge}–${d.endAge} tuổi · ${d.startYear}–${d.endYear}): ${stageHint}, nhịp phát triển tương đối ổn định (${d.score}/100), tích lũy từng bước.`;
}

function scoreVerificationConvergence(pt: MultiYearForecastPoint): {
  convergenceScore: number;
  signals: string[];
  verificationCueVi: string;
} {
  let score = 0;
  const signals: string[] = [];

  if (pt.isMajorPeriodTransition && pt.activeMajorPeriod) {
    score += 30;
    signals.push(`Chuyển giao sang Đại Vận ${pt.activeMajorPeriod.palaceName} (${pt.activeMajorPeriod.startAge}–${pt.activeMajorPeriod.endAge} tuổi)`);
  }

  if (KEY_AXIS_PALACES.has(pt.luuThaiTuePalaceKey)) {
    score += 14;
    signals.push(`Lưu Thái Tuế nhập cung ${pt.luuThaiTuePalaceName}`);
  }

  if (pt.luuThaiTuePalaceKey === pt.tieuHanPalaceKey) {
    score += 16;
    signals.push(`Lưu Niên & Tiểu Vận cùng tụ tại ${pt.luuThaiTuePalaceName}`);
  }

  const standoutDoubles = pt.doubleStarResonances.filter(
    (d) =>
      d.pairName.includes('Lộc') ||
      d.pairName.includes('Kỵ') ||
      d.pairName.includes('Kình') ||
      d.pairName.includes('Hồng Loan') ||
      d.pairName.includes('Thiên Mã') ||
      d.pairName.includes('Khôi') ||
      d.pairName.includes('Thái Tuế'),
  );
  score += standoutDoubles.length * 11 + pt.doubleStarsCount * 3;
  for (const d of standoutDoubles.slice(0, 2)) {
    signals.push(`${d.pairName} tại ${d.activatedPalaceName}`);
  }

  if (pt.tripleConvergencesCount > 0) {
    score += 18;
    signals.push(`Hội tụ đa tầng (${pt.tripleConvergences[0]?.label ?? 'Tam tầng Tứ Hóa'})`);
  }

  if (pt.overallScore >= 72) {
    score += 10;
    signals.push(`Vận năm khởi sắc (${pt.overallScore}/100)`);
  } else if (pt.overallScore <= 52) {
    score += 12;
    signals.push(`Vận năm nhiều áp lực/biến động (${pt.overallScore}/100)`);
  }

  if (signals.length === 0) {
    signals.push(`Lưu Thái Tuế tại ${pt.luuThaiTuePalaceName}, Tiểu Vận tại ${pt.tieuHanPalaceName}`);
  }

  const verificationCueVi =
    pt.overallScore >= 68
      ? `Năm ${pt.year} (${pt.yearPillarLabel}, ${pt.lunarAge} tuổi): hãy đối chiếu xem bạn có bước tiến, tin vui hoặc cơ hội mới xoay quanh trục ${pt.luuThaiTuePalaceName} – ${pt.tieuHanPalaceName} hay không.`
      : pt.overallScore <= 54
        ? `Năm ${pt.year} (${pt.yearPillarLabel}, ${pt.lunarAge} tuổi): hãy nghiệm lý xem có biến động, áp lực công việc/tài chính hoặc sự thay đổi hướng đi liên quan cung ${pt.luuThaiTuePalaceName} – ${pt.tieuHanPalaceName} hay không.`
        : `Năm ${pt.year} (${pt.yearPillarLabel}, ${pt.lunarAge} tuổi): năm đánh dấu sự dịch chuyển đáng chú ý quanh cung ${pt.luuThaiTuePalaceName} và ${pt.tieuHanPalaceName}.`;

  return { convergenceScore: score, signals: signals.slice(0, 4), verificationCueVi };
}

function buildFutureHighlight(
  pt: MultiYearForecastPoint,
  kind: 'opportunity' | 'caution',
): FutureMilestoneHighlight {
  const mpName = pt.activeMajorPeriod?.palaceName ?? 'Mệnh';
  const layers: string[] = [
    `Đại Vận: ${mpName} (${pt.activeMajorPeriod ? `${pt.activeMajorPeriod.startAge}–${pt.activeMajorPeriod.endAge} tuổi` : `${pt.lunarAge} tuổi`})`,
    `Lưu Niên ${pt.year} (${pt.yearPillarLabel}): Lưu Thái Tuế tại ${pt.luuThaiTuePalaceName}, Tiểu Vận tại ${pt.tieuHanPalaceName}`,
  ];
  if (pt.topDoubleStars.length > 0) {
    layers.push(`Hội tụ Song Tinh: ${pt.topDoubleStars.slice(0, 2).join('; ')}`);
  }
  if (pt.tripleConvergences.length > 0) {
    layers.push(`Đa tầng Tứ Hóa: ${pt.tripleConvergences[0].label}`);
  }

  const guidanceVi =
    kind === 'opportunity'
      ? `Năm ${pt.year} (${pt.yearPillarLabel}, ${pt.overallScore}/100) có độ hội tụ thuận lợi giữa Đại Vận ${mpName} và Lưu Niên tại ${pt.luuThaiTuePalaceName}: phù hợp đẩy mạnh kế hoạch trọng điểm, mở rộng vị thế hoặc thu hoạch thành quả.`
      : `Năm ${pt.year} (${pt.yearPillarLabel}, ${pt.overallScore}/100) xuất hiện lực thử thách giữa Đại Vận ${mpName} và Lưu Niên tại ${pt.luuThaiTuePalaceName}: ưu tiên phòng thủ, giữ thanh khoản an toàn, kiểm tra kỹ hợp đồng và bảo vệ sức khỏe.`;

  return {
    year: pt.year,
    yearPillarLabel: pt.yearPillarLabel,
    lunarAge: pt.lunarAge,
    overallScore: pt.overallScore,
    milestoneTag: pt.milestoneTag,
    luuThaiTuePalaceName: pt.luuThaiTuePalaceName,
    activeMajorPeriodPalaceName: mpName,
    layers,
    guidanceVi,
  };
}

/**
 * Builds the full **Quá Khứ – Hiện Tại – Vị Lai** 3-Era Timeline dynamically for any chart & `currentYear`.
 */
export function buildThreeEraTimeline(
  chart: ZiWeiChart,
  currentYear: number = chart.annualLayer.targetYear,
): ThreeEraTimelineReport {
  const safeCurrentYear = Math.max(chart.lunarDate.year, Math.min(2099, Math.round(currentYear)));
  const currentChart = getOrComputeYearChart(
    chart,
    safeCurrentYear,
    chart.annualLayer.targetLunarMonth,
  );
  const currentAge = currentChart.annualLayer.lunarAge;
  const decades = computeDecadeLifecycleForecast(currentChart);
  const activeDecadeIdx = decades.findIndex((d) => d.isCurrentDecade);
  const activeDecade = activeDecadeIdx >= 0 ? decades[activeDecadeIdx] : (decades[0] ?? null);

  // 1. QUÁ KHỨ (Past Major Periods + Recent 5 Years + Top 2–3 Verification Years)
  const completedDecades = decades.filter((d) => d.endAge < currentAge);
  const pastMajorPeriods: PastMajorPeriodItem[] =
    completedDecades.length > 0
      ? completedDecades.map((d) => ({
          index: d.index,
          palaceKey: d.palaceKey,
          palaceName: d.palaceName,
          stemBranch: d.stemBranch,
          startAge: d.startAge,
          endAge: d.endAge,
          startYear: d.startYear,
          endYear: d.endYear,
          score: d.score,
          tierLabel: d.tierLabel,
          decadeClimateVi: describePastDecadeClimate(d),
        }))
      : [
          {
            index: 0,
            palaceKey: (decades[0]?.palaceKey ?? 'menh') as PalaceKey,
            palaceName: decades[0]?.palaceName ?? 'Mệnh',
            stemBranch: decades[0]?.stemBranch ?? '',
            startAge: 1,
            endAge: Math.max(1, currentAge - 1),
            startYear: currentChart.lunarDate.year,
            endYear: Math.max(currentChart.lunarDate.year, safeCurrentYear - 1),
            score: decades[0]?.score ?? 60,
            tierLabel: 'Nền Tảng Thiếu Thời',
            decadeClimateVi: `Giai đoạn đầu đời (1–${Math.max(1, currentAge - 1)} tuổi): chủ yếu chịu ảnh hưởng trực tiếp từ cung Mệnh, Phụ Mẫu và Phúc Đức trước khi bước sang các chặng đại vận độc lập.`,
          },
        ];

  const pastStartYear = Math.max(currentChart.lunarDate.year, safeCurrentYear - 5);
  const pastCount = Math.max(0, safeCurrentYear - pastStartYear);
  const recentYears: MultiYearForecastPoint[] =
    pastCount > 0
      ? computeMultiYearForecast(currentChart, pastStartYear, pastCount).years.filter(
          (y) => y.year < safeCurrentYear,
        )
      : [];

  const standoutVerificationYears: VerificationYearHighlight[] = recentYears
    .map((pt) => {
      const evaluated = scoreVerificationConvergence(pt);
      return {
        year: pt.year,
        yearPillarLabel: pt.yearPillarLabel,
        lunarAge: pt.lunarAge,
        overallScore: pt.overallScore,
        luuThaiTuePalaceName: pt.luuThaiTuePalaceName,
        tieuHanPalaceName: pt.tieuHanPalaceName,
        convergenceScore: evaluated.convergenceScore,
        signals: evaluated.signals,
        verificationCueVi: evaluated.verificationCueVi,
      };
    })
    .sort((a, b) => b.convergenceScore - a.convergenceScore)
    .slice(0, Math.min(3, recentYears.length))
    .sort((a, b) => a.year - b.year);

  const pastSummaryVi =
    standoutVerificationYears.length > 0
      ? `Đã đi qua ${completedDecades.length} đại vận hoàn chỉnh; trong ${recentYears.length} năm gần nhất (${pastStartYear}–${safeCurrentYear - 1}), các mốc hội tụ mạnh nhất để nghiệm lý là ${standoutVerificationYears.map((y) => `${y.year} (${y.yearPillarLabel})`).join(', ')}.`
      : `Đương số đang ở chặng nền tảng đầu đời trước mốc ${safeCurrentYear}.`;

  // 2. HIỆN TẠI (Active Đại Vận + currentYear + currentLunarMonth)
  const presentYearPoint = computeMultiYearForecast(currentChart, safeCurrentYear, 1).years[0];
  const activeMonthNum = currentChart.annualLayer.targetLunarMonth;
  const activeMonthPalace =
    currentChart.palaces.find((p) => p.layeredMeta.isSelectedLunarMonth) ??
    currentChart.palaces[0];

  const presentFocusSummaryVi = `Năm ${safeCurrentYear} (${presentYearPoint.yearPillarLabel}, ${currentAge} tuổi mụ) nằm trong ${activeDecade ? `Đại Vận ${activeDecade.stemBranch} tại cung ${activeDecade.palaceName} (${activeDecade.startAge}–${activeDecade.endAge} tuổi)` : 'giai đoạn hiện hành'}. Lưu Thái Tuế đóng tại ${presentYearPoint.luuThaiTuePalaceName}, Tiểu Vận tại ${presentYearPoint.tieuHanPalaceName}, và Tháng ${activeMonthNum} Âm lịch (${currentChart.annualLayer.viewLunarMonthPillar.label}) kích hoạt cung ${activeMonthPalace.palaceName}. Điểm tổng vận năm đạt ${presentYearPoint.overallScore}/100 (${presentYearPoint.milestoneTag}).`;

  // 3. VỊ LAI (Next 10 Years > currentYear + Next Major Period + Hậu Vận)
  const futureStart = Math.min(2100, safeCurrentYear + 1);
  const futureCount = Math.max(1, Math.min(10, 2100 - futureStart + 1));
  const upcomingYears = computeMultiYearForecast(currentChart, futureStart, futureCount).years.filter(
    (y) => y.year > safeCurrentYear,
  );

  const sortedFutureDesc = [...upcomingYears].sort((a, b) => b.overallScore - a.overallScore);
  const topOpportunityYears = sortedFutureDesc
    .slice(0, Math.min(3, sortedFutureDesc.length))
    .map((pt) => buildFutureHighlight(pt, 'opportunity'))
    .sort((a, b) => a.year - b.year);

  const sortedFutureAsc = [...upcomingYears].sort((a, b) => a.overallScore - b.overallScore);
  const topCautionYears = sortedFutureAsc
    .slice(0, Math.min(2, sortedFutureAsc.length))
    .map((pt) => buildFutureHighlight(pt, 'caution'))
    .sort((a, b) => a.year - b.year);

  const nextDecadeRaw =
    activeDecadeIdx >= 0 && activeDecadeIdx + 1 < decades.length
      ? decades[activeDecadeIdx + 1]
      : decades.find((d) => d.startAge > currentAge) ?? null;

  const nextMajorPeriod: NextMajorPeriodOutlook | null = nextDecadeRaw
    ? {
        palaceKey: nextDecadeRaw.palaceKey,
        palaceName: nextDecadeRaw.palaceName,
        stemBranch: nextDecadeRaw.stemBranch,
        startAge: nextDecadeRaw.startAge,
        endAge: nextDecadeRaw.endAge,
        transitionYear: nextDecadeRaw.startYear,
        score: nextDecadeRaw.score,
        tierLabel: nextDecadeRaw.tierLabel,
        outlookVi: `Từ năm ${nextDecadeRaw.startYear} (${nextDecadeRaw.startAge} tuổi), vận trình chuyển sang Đại Vận ${nextDecadeRaw.stemBranch} tại cung ${nextDecadeRaw.palaceName} (${nextDecadeRaw.startAge}–${nextDecadeRaw.endAge} tuổi, ${nextDecadeRaw.score}/100 — ${nextDecadeRaw.tierLabel}). ${nextDecadeRaw.summaryVi}`,
      }
    : null;

  // Late-Life Outlook (Cung An Thân + Phúc Đức + Điền Trạch + Tài Bạch + Mệnh/Thân Chủ)
  const palaceScores = scoreAllPalaces(currentChart);
  const foundation = computeFoundationProfile(currentChart);
  const thanScore = palaceScores.byPalace[currentChart.thanCuPalaceKey]?.score ?? 60;
  const phucDucScore = palaceScores.byPalace.phuc_duc?.score ?? 60;
  const dienTrachScore = palaceScores.byPalace.dien_trach?.score ?? 60;
  const taiBachScore = palaceScores.byPalace.tai_bach?.score ?? 60;
  const lateLifeAvg = Math.round(
    thanScore * 0.35 + phucDucScore * 0.25 + dienTrachScore * 0.2 + taiBachScore * 0.2,
  );

  const trajectoryLabel: LateLifeOutlook['trajectoryLabel'] =
    lateLifeAvg >= 68
      ? 'Hậu vận hanh thông, càng về sau càng vững'
      : lateLifeAvg >= 55
        ? 'Hậu vận ổn định, cần giữ kỷ luật tích lũy'
        : 'Hậu vận cần chú trọng sức khỏe và quản trị rủi ro';

  const lateLifeOutlook: LateLifeOutlook = {
    thanPalaceKey: currentChart.thanCuPalaceKey,
    thanPalaceName: currentChart.thanCuPalaceName,
    thanScore,
    phucDucScore,
    dienTrachScore,
    taiBachScore,
    menhChuSummary: foundation.menhChuDetail.evaluationVi,
    thanChuSummary: foundation.thanChuDetail.evaluationVi,
    trajectoryLabel,
    summaryVi: `Nửa đời sau quy tụ quanh Cung An Thân tại ${currentChart.thanCuPalaceName} (${thanScore}/100), phối hợp cùng Phúc Đức (${phucDucScore}/100), Điền Trạch (${dienTrachScore}/100) và Tài Bạch (${taiBachScore}/100) → chỉ số hậu vận ${lateLifeAvg}/100 (${trajectoryLabel}). Thân Chủ ${foundation.thanChuDetail.starName} đóng tại ${foundation.thanChuDetail.hostPalaceName} (${foundation.thanChuDetail.brightnessLabel}) định hình chỗ đứng bền vững về sau.`,
  };

  const transitDanger = evaluateTransitDanger(chart, {
    targetYear: safeCurrentYear,
    scanStartYear: Math.max(chart.lunarDate.year, safeCurrentYear - 3),
    scanEndYear: Math.min(2099, safeCurrentYear + 10),
  });
  const criticalFutureYears = transitDanger.criticalYears.filter((y) => y.year >= safeCurrentYear);
  const criticalSuffix =
    criticalFutureYears.length > 0
      ? ` CẢNH BÁO MỐC NĂM ĐỎ CẦN CO CỤM PHÒNG THỦ: ${criticalFutureYears
          .slice(0, 3)
          .map((y) => `${y.year} (${y.yearPillarLabel} — ${y.triggeredFormations[0] || y.convergedDoubleMalefics[0] || 'hung hạn đa tầng'})`)
          .join('; ')}.`
      : '';

  const futureSummaryVi = `Trong ${upcomingYears.length} năm tới (${upcomingYears[0]?.year ?? futureStart}–${upcomingYears[upcomingYears.length - 1]?.year ?? futureStart}), các mốc cơ hội nổi bật là ${topOpportunityYears.map((y) => `${y.year} (${y.overallScore}đ)`).join(', ')}; các năm cần giữ nhịp phòng thủ là ${topCautionYears.map((y) => `${y.year} (${y.overallScore}đ)`).join(', ')}.${nextMajorPeriod ? ` Bước ngoặt lớn nhất là mốc chuyển Đại Vận sang cung ${nextMajorPeriod.palaceName} vào năm ${nextMajorPeriod.transitionYear} (${nextMajorPeriod.startAge} tuổi).` : ''}${criticalSuffix}`;

  return {
    currentYear: safeCurrentYear,
    currentLunarMonth: activeMonthNum,
    pastEras: {
      pastMajorPeriods,
      recentYears,
      standoutVerificationYears,
      summaryVi: pastSummaryVi,
    },
    presentEra: {
      year: safeCurrentYear,
      yearPillarLabel: presentYearPoint.yearPillarLabel,
      lunarAge: currentAge,
      lunarMonth: activeMonthNum,
      lunarMonthPillarLabel: currentChart.annualLayer.viewLunarMonthPillar.label,
      lunarMonthPalaceName: activeMonthPalace.palaceName,
      activeMajorPeriod: activeDecade,
      yearPoint: presentYearPoint,
      focusSummaryVi: presentFocusSummaryVi,
    },
    futureEras: {
      upcomingYears,
      topOpportunityYears,
      topCautionYears,
      nextMajorPeriod,
      lateLifeOutlook,
      summaryVi: futureSummaryVi,
    },
    criticalYears: transitDanger.criticalYears,
    dangerousDecades: transitDanger.dangerousDecades,
  };
}

/**
 * Builds a concise, strictly-scoped Past / Present / Future activation summary for a SINGLE palace `palaceKey`.
 * Guaranteed ZERO off-scope canonical star names (only names palace roles, years, and layers).
 */
export function buildPalaceThreeEraSummary(
  chart: ZiWeiChart,
  palaceKey: PalaceKey,
  currentYear: number = chart.annualLayer.targetYear,
): PalaceThreeEraSummary {
  const safeYear = Math.max(chart.lunarDate.year, Math.min(2099, Math.round(currentYear)));
  const currentChart = getOrComputeYearChart(chart, safeYear, chart.annualLayer.targetLunarMonth);
  const palace = currentChart.palaces.find((p) => p.palaceKey === palaceKey) ?? currentChart.palaces[0];
  const meta = palace.layeredMeta;

  // Scan past 5 years for activations hitting `palaceKey`
  const pastHits: string[] = [];
  const pastStart = Math.max(currentChart.lunarDate.year, safeYear - 5);
  for (let yr = pastStart; yr < safeYear; yr++) {
    const yc = getOrComputeYearChart(currentChart, yr, 1);
    const yp = yc.palaces.find((p) => p.palaceKey === palaceKey);
    if (!yp) continue;
    const reasons: string[] = [];
    if (yp.layeredMeta.isAnnualNatalPalace) reasons.push('trực nhập hạn Lưu Niên (LN. Mệnh)');
    if (yp.layeredMeta.isCurrentMinorLimit) reasons.push('Tiểu Vận đóng tại cung');
    if (yp.layeredMeta.annualTransformations.length > 0) {
      reasons.push(
        `Lưu ${yp.layeredMeta.annualTransformations.map((t) => t.type.replace('Hóa ', '')).join('/')}`,
      );
    }
    if (reasons.length > 0) {
      pastHits.push(`${yr} (${yc.annualLayer.yearPillar.label}: ${reasons.join(', ')})`);
    }
  }

  // Scan future 8 years for activations hitting `palaceKey`
  const futureHits: string[] = [];
  const futureEnd = Math.min(2100, safeYear + 8);
  for (let yr = safeYear + 1; yr <= futureEnd; yr++) {
    const yc = getOrComputeYearChart(currentChart, yr, 1);
    const yp = yc.palaces.find((p) => p.palaceKey === palaceKey);
    if (!yp) continue;
    const reasons: string[] = [];
    if (yp.layeredMeta.isAnnualNatalPalace) reasons.push('trực nhập hạn Lưu Niên (LN. Mệnh)');
    if (yp.layeredMeta.isCurrentMinorLimit) reasons.push('Tiểu Vận đi qua');
    if (yp.layeredMeta.isCurrentMajorPeriod && yc.annualLayer.lunarAge === yp.majorPeriodStartAge) {
      reasons.push('bắt đầu Đại Vận 10 năm');
    }
    if (yp.layeredMeta.annualTransformations.length > 0) {
      reasons.push(
        `Lưu ${yp.layeredMeta.annualTransformations.map((t) => t.type.replace('Hóa ', '')).join('/')}`,
      );
    }
    if (reasons.length > 0) {
      futureHits.push(`${yr} (${yc.annualLayer.yearPillar.label}: ${reasons.join(', ')})`);
    }
  }

  const pastDecadeNote =
    currentChart.annualLayer.lunarAge > palace.majorPeriodEndAge
      ? `Cung ${palace.palaceName} đã từng là trụ Đại Vận giai đoạn ${palace.majorPeriodStartAge}–${palace.majorPeriodEndAge} tuổi. `
      : '';

  const pastHighlightVi =
    pastHits.length > 0
      ? `${pastDecadeNote}Trong 5 năm gần đây, cung ${palace.palaceName} kích hoạt rõ nhất vào ${pastHits.slice(-3).join('; ')} — mốc tốt để bạn nghiệm lý lại biến động thực tế.`
      : `${pastDecadeNote}Trong 5 năm vừa qua cung ${palace.palaceName} vận hành ở nhịp nền ổn định, không có đợt xung kích trực diện đột ngột.`;

  const presentRoleParts: string[] = [
    `trong ${meta.activeMajorPeriodName} cung này đóng vai trò ${meta.majorPeriodPalaceName}`,
    `năm ${meta.viewYear} (${meta.viewYearStemBranch}) đóng vai trò ${meta.annualPalaceName}`,
  ];
  if (meta.isCurrentMinorLimit) {
    presentRoleParts.push(`đồng thời là cung Tiểu Vận của năm ${meta.viewYear}`);
  }
  presentRoleParts.push(`ứng với Tháng ${meta.lunarMonthNumber} ÂL (${meta.lunarMonthStemBranch})`);
  const presentHighlightVi = `Ở thời điểm hiện tại (${meta.viewYear}), ${presentRoleParts.join('; ')}.`;

  const futureDecadeNote =
    currentChart.annualLayer.lunarAge < palace.majorPeriodStartAge
      ? `Đại Vận 10 năm của riêng cung này sẽ mở ra ở giai đoạn ${palace.majorPeriodStartAge}–${palace.majorPeriodEndAge} tuổi (khoảng năm ${currentChart.lunarDate.year + palace.majorPeriodStartAge - 1}). `
      : '';

  const futureHighlightVi =
    futureHits.length > 0
      ? `${futureDecadeNote}Trong 8 năm tới, cung ${palace.palaceName} sẽ có các nhịp kích hoạt đáng lưu tâm vào ${futureHits.slice(0, 3).join('; ')}.`
      : `${futureDecadeNote}Trong những năm sắp tới cung ${palace.palaceName} duy trì nhịp tiến triển đều đặn, thuận lợi cho tích lũy bền bỉ.`;

  return {
    palaceKey,
    palaceName: palace.palaceName,
    pastHighlightVi,
    presentHighlightVi,
    futureHighlightVi,
  };
}

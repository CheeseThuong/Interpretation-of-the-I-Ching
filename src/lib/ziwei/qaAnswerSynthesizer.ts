/**
 * Targeted ZiWei Deep Q&A Context Builder & 4-Part Answer-First Synthesizer.
 *
 * Guarantees for EVERY question across all 12 palaces (both current & future horizons):
 * 1. Zero prompt-wrapper echo (`Câu hỏi của mệnh chủ: ... Hãy trả lời trực diện...`).
 * 2. Zero 30–90 day project-management boilerplate.
 * 3. Zero cross-domain RAG leaks (strictly `domain === 'ziwei'`, hidden if below relevance threshold,
 *    trimmed strictly at sentence boundaries).
 * 4. Domain-specific star interpretation (Ngũ hành organ systems for Tật Ách health; cashflow/vault
 *    for finance; spousal dynamics for love; home/property for Điền Trạch — never Mệnh personality copy-paste).
 * 5. Exact explicit-year locking (e.g., 2028 Mậu Thân) + multi-year convergence windows (>= 2 layers)
 *    + Cung An Thân / Phúc Đức / Next Đại Hạn for long-term/hậu vận queries, with strict anti-fatalism.
 */

import type { ClassicalRagChunk } from '../../types/rag.js';
import {
  computeZiWeiDeepAnalytics,
  type PalaceExtendedContext,
  type ZiWeiDeepAnalytics,
} from './deepAnalytics.js';
import {
  extractCleanRawQuestion,
  routeZiWeiQuestion,
  scanFutureWindows,
  type FutureWindowScanResult,
  type QaConversationTurn,
  type QuestionRouteResult,
} from './questionRouter.js';
import {
  explainStarForTopic,
  STAR_HEALTH_MEANINGS,
  truncateAtSentenceBoundary,
} from './topicStarMeanings.js';
import { describeZodiacChangShengSynergy } from './palaceLayers.js';
import {
  evaluatePalaceSevereRisk,
  evaluateSevereRisks,
  evaluateTransitDanger,
  RISK_LEVEL_LABELS_VI,
  type ChartSevereRiskReport,
  type TransitDangerYear,
} from './riskEngine.js';
import { scoreOverallChart, type OverallChartScoreReport } from './scoringEngine.js';
import type { PalaceData, PalaceKey, ZiWeiChart } from './types.js';

export interface LiveChartSnapshot {
  chartId: string;
  fullName: string;
  viewYear: number;
  viewYearStemBranch: string;
  viewLunarMonth: number;
  focusedPalaceKey: PalaceKey;
  focusedPalaceName: string;
  overallScore: number;
  overallTier: string;
  bestPalaces: Array<{ palaceKey: PalaceKey; palaceName: string; score: number }>;
  worstPalaces: Array<{ palaceKey: PalaceKey; palaceName: string; score: number }>;
  activeMajorPeriod: string;
  futureYears: number[];
}

export interface TargetedQaContextBundle {
  route: QuestionRouteResult;
  futureScan: FutureWindowScanResult;
  scoreReport: OverallChartScoreReport;
  liveSnapshot: LiveChartSnapshot;
  followUpQuestions: string[];
  allowedStars: string[];
  contextMarkdown: string;
}

const BRIGHTNESS_FULL_VI: Record<string, string> = {
  M: 'Miếu địa',
  V: 'Vượng địa',
  Đ: 'Đắc địa',
  B: 'Bình hòa',
  H: 'Hãm địa',
};

const FORBIDDEN_CROSS_DOMAIN_SET = new Set([
  'iching',
  'liuyao',
  'tarot',
  'meihua',
  'qimen',
  'poetry',
]);

const INTRO_GLOSSARY_CHUNK_IDS = new Set([
  'zw-rule-12-cung-than',
  'zw-rule-lien-cung',
  'bazi-core-rules',
]);

function stripBrightParen(label: string): string {
  return label.replace(/\s*\([^)]*\)/g, '').trim();
}

function getPalace(chart: ZiWeiChart, key: PalaceKey): PalaceData {
  return chart.palaces.find((p) => p.palaceKey === key) ?? chart.palaces[0];
}

function formatStarWithBrightness(
  name: string,
  brightness?: string | null,
  tuHoaTags?: string[],
): string {
  const br = brightness ? BRIGHTNESS_FULL_VI[brightness] ?? brightness : '';
  const th = tuHoaTags && tuHoaTags.length > 0 ? ` [${tuHoaTags.join(', ')}]` : '';
  return `**${name}**${br ? ` (${br})` : ''}${th}`;
}

function collectAllowedStars(
  primaryChart: ZiWeiChart,
  route: QuestionRouteResult,
  futureScan: FutureWindowScanResult,
): string[] {
  const allowed = new Set<string>([primaryChart.menhChu, primaryChart.thanChu]);
  const analytics = primaryChart.deepAnalytics ?? computeZiWeiDeepAnalytics(primaryChart);

  const allowedPalaceKeys = new Set<PalaceKey>(route.relatedPalaceKeys);
  const primaryPalace = getPalace(primaryChart, route.primaryPalaceKey);
  const tamPhuongBranches = new Set<number>([
    primaryPalace.branchIdx,
    ...primaryPalace.trineBranchIndices,
    primaryPalace.oppositeBranchIndex,
    primaryPalace.sixHarmonyBranchIndex,
    ...primaryPalace.flankingBranchIndices,
  ]);
  const flight = analytics.flyingStarsByPalace[route.primaryPalaceKey];
  allowedPalaceKeys.add(flight.locTo.targetPalaceKey);
  allowedPalaceKeys.add(flight.quyenTo.targetPalaceKey);
  allowedPalaceKeys.add(flight.khoaTo.targetPalaceKey);
  allowedPalaceKeys.add(flight.kyTo.targetPalaceKey);

  if (futureScan.currentMajorCycle) {
    allowedPalaceKeys.add(futureScan.currentMajorCycle.palaceKey);
  }
  if (futureScan.nextMajorCycle) {
    allowedPalaceKeys.add(futureScan.nextMajorCycle.palaceKey);
  }
  allowedPalaceKeys.add(futureScan.longTermAnchors.thanPalaceKey);

  for (const p of primaryChart.palaces) {
    if (allowedPalaceKeys.has(p.palaceKey) || tamPhuongBranches.has(p.branchIdx)) {
      for (const s of p.stars) allowed.add(s.name);
      for (const b of p.borrowedMajorStars ?? []) allowed.add(b.name);
    }
  }
  for (const ann of analytics.annualStars) {
    allowed.add(ann.name);
    allowed.add(ann.baseStarName);
    if (ann.targetStarName) allowed.add(ann.targetStarName);
  }
  for (const ys of futureScan.yearSnapshots) {
    for (const lth of ys.relevantLuuTuHoa) allowed.add(lth.starName);
    for (const ds of ys.relevantDoubleStars) {
      allowed.add(ds.natalStar);
      allowed.add(ds.annualStar);
    }
  }

  return [...allowed];
}

function formatStrictZiWeiRagSection(chunks?: ClassicalRagChunk[]): string {
  if (!chunks || chunks.length === 0) return '';

  const cleanChunks = chunks.filter((c) => {
    const doms = c.domains ?? [];
    if (!doms.includes('ziwei')) return false;
    if (doms.some((d) => FORBIDDEN_CROSS_DOMAIN_SET.has(d))) return false;
    if (INTRO_GLOSSARY_CHUNK_IDS.has(c.id)) return false;
    if (!c.content_vi || c.content_vi.trim().length < 40) return false;
    return true;
  });

  if (cleanChunks.length === 0) return '';

  const lines = cleanChunks.slice(0, 2).map((c) => {
    const cleanExcerpt = truncateAtSentenceBoundary(c.content_vi ?? '', 260);
    return `- **${c.source_book} (${c.chapter || c.title}):** ${cleanExcerpt}`;
  });

  return `\n### Góc đối chiếu cổ thư Tử Vi\n\n${lines.join('\n')}`;
}

/* ============================================================================
   1. LIVE SNAPSHOT, SMART FOLLOW-UPS & COMPACT TARGETED CONTEXT BUILDER
============================================================================ */

export function buildLiveChartSnapshot(
  targetChart: ZiWeiChart,
  focusedPalaceKey: PalaceKey,
  futureScan: FutureWindowScanResult,
  scoreReport: OverallChartScoreReport,
): LiveChartSnapshot {
  const focusedPalace = getPalace(targetChart, focusedPalaceKey);
  const cm = futureScan.currentMajorCycle;
  return {
    chartId: targetChart.chartId,
    fullName: targetChart.input.fullName || 'Mệnh chủ',
    viewYear: targetChart.annualLayer.targetYear,
    viewYearStemBranch: targetChart.annualLayer.yearPillar.label,
    viewLunarMonth: targetChart.annualLayer.targetLunarMonth,
    focusedPalaceKey,
    focusedPalaceName: focusedPalace.palaceName,
    overallScore: scoreReport.overallScore,
    overallTier: scoreReport.tier,
    bestPalaces: scoreReport.palaces.bestPalaces.map((p) => ({
      palaceKey: p.palaceKey,
      palaceName: p.palaceName,
      score: p.score,
    })),
    worstPalaces: scoreReport.palaces.worstPalaces.map((p) => ({
      palaceKey: p.palaceKey,
      palaceName: p.palaceName,
      score: p.score,
    })),
    activeMajorPeriod: cm
      ? `Đại Hạn ${cm.palaceName} (${cm.startAge}–${cm.endAge} tuổi · ${cm.startYear}–${cm.endYear})`
      : 'Giai đoạn tiền vận',
    futureYears: futureScan.yearSnapshots.map((y) => y.year),
  };
}

/**
 * Generates 3 contextual, chart-specific follow-up questions anchored to the current route,
 * next year's horizon, and the Scoring Engine's best/worst palaces.
 */
export function generateSmartFollowUpQuestions(
  targetChart: ZiWeiChart,
  route: QuestionRouteResult,
  scoreReport: OverallChartScoreReport,
): string[] {
  const year = targetChart.annualLayer.targetYear;
  const nextYear = Math.min(2100, year + 1);
  const worst = scoreReport.palaces.worstPalaces[0];
  const best = scoreReport.palaces.bestPalaces[0];

  const suggestions: string[] = [];

  if (route.asksWorstPalace) {
    suggestions.push(`Cung ${best.palaceName} đẹp nhất của tôi nên phát huy thế nào trong năm ${year}?`);
    suggestions.push(`Còn năm ${nextYear} thì vận trình tổng thể của tôi ra sao?`);
    suggestions.push(`Tài chính và công việc năm ${year} cần lưu ý gì nhất?`);
  } else if (route.horizon.kind === 'explicit_year') {
    suggestions.push(`Còn năm sau (${nextYear}) thì sao?`);
    suggestions.push(`Thế còn tài chính và dòng tiền trong năm ${year}?`);
    suggestions.push(`Cung nào xấu nhất trong lá số của tôi và cách hóa giải?`);
  } else if (route.topic === 'career') {
    suggestions.push(`Còn năm ${nextYear} sự nghiệp có bước ngoặt nào không?`);
    suggestions.push(`Tài chính và dòng tiền năm ${year} có rủi ro hao hụt không?`);
    suggestions.push(`Cung ${worst.palaceName} cần lưu tâm nhất nên hóa giải ra sao?`);
  } else if (route.topic === 'finance') {
    suggestions.push(`Còn năm ${nextYear} tài chính có khởi sắc hơn không?`);
    suggestions.push(`Công việc năm ${year} nên chọn hướng nào để tăng thu bền vững?`);
    suggestions.push(`Cung nào xấu nhất trong lá số của tôi và cách hóa giải?`);
  } else if (route.topic === 'love_marriage') {
    suggestions.push(`Trong 5 năm tới năm nào nhân duyên và gia đạo sáng nhất?`);
    suggestions.push(`Còn năm ${nextYear} tình cảm có điểm gì cần giữ nhịp?`);
    suggestions.push(`Cung ${best.palaceName} là điểm mạnh nhất của tôi hỗ trợ gì cho đời sống?`);
  } else {
    suggestions.push(`Cung nào xấu nhất trong lá số của tôi và cách hóa giải?`);
    suggestions.push(`Sự nghiệp và tài chính năm ${nextYear} diễn biến ra sao?`);
    suggestions.push(`Hậu vận và Đại Hạn kế tiếp của lá số này có vững không?`);
  }

  return suggestions.slice(0, 3);
}

function alignRouteWithScores(
  route: QuestionRouteResult,
  scoreReport: OverallChartScoreReport,
): QuestionRouteResult {
  if (route.asksWorstPalace) {
    const worst = scoreReport.palaces.worstPalaces[0];
    if (worst) {
      const rest = route.relatedPalaceKeys.filter((k) => k !== worst.palaceKey);
      return {
        ...route,
        primaryPalaceKey: worst.palaceKey,
        relatedPalaceKeys: [worst.palaceKey, ...rest].slice(0, 5),
      };
    }
  }
  if (route.asksBestPalace) {
    const best = scoreReport.palaces.bestPalaces[0];
    if (best) {
      const rest = route.relatedPalaceKeys.filter((k) => k !== best.palaceKey);
      return {
        ...route,
        primaryPalaceKey: best.palaceKey,
        relatedPalaceKeys: [best.palaceKey, ...rest].slice(0, 5),
      };
    }
  }
  return route;
}

function computeQaDangerProfile(chart: ZiWeiChart): {
  severeReport: ChartSevereRiskReport;
  topDangerYears: TransitDangerYear[];
} {
  const targetYear = chart.annualLayer.targetYear;
  const birthYear = chart.lunarDate.year;
  const scanStartYear = Math.max(birthYear + 15, targetYear - 5);
  const scanEndYear = Math.min(2099, targetYear + 15);
  const severeReport = evaluateSevereRisks(chart, {
    targetYear,
    scanStartYear,
    scanEndYear,
  });

  const collected = new Map<number, TransitDangerYear>();
  for (const y of Object.values(severeReport.transitDanger?.allScannedYears ?? {})) {
    collected.set(y.year, y);
  }
  // If the top dangerous decade lies outside the default 21-year window, scan its 10 years too
  const topDecade = severeReport.dangerousDecades[0];
  if (
    topDecade &&
    (topDecade.endYear < scanStartYear || topDecade.startYear > scanEndYear)
  ) {
    const extraScan = evaluateTransitDanger(chart, {
      targetYear: topDecade.startYear,
      scanStartYear: Math.max(birthYear + 12, topDecade.startYear),
      scanEndYear: Math.min(2099, topDecade.endYear),
      natalByPalace: severeReport.byPalace,
    });
    for (const y of Object.values(extraScan.allScannedYears)) {
      if (!collected.has(y.year)) collected.set(y.year, y);
    }
  }

  const allYears = [...collected.values()].sort(
    (a, b) => b.dangerScore - a.dangerScore || a.year - b.year,
  );
  const redYears = allYears.filter((y) => y.riskLevel === 'critical' || y.riskLevel === 'high');
  const topDangerYears = (redYears.length > 0 ? redYears : allYears).slice(0, 5);
  return { severeReport, topDangerYears };
}

export function buildTargetedZiWeiQaContext(
  chart: ZiWeiChart,
  rawQuestionInput: string,
  activePalaceKey?: PalaceKey,
  strictZiWeiRagChunks?: ClassicalRagChunk[],
  history?: QaConversationTurn[],
): TargetedQaContextBundle {
  const rawQuestion = extractCleanRawQuestion(rawQuestionInput);
  const baseRoute = routeZiWeiQuestion(
    rawQuestion,
    activePalaceKey,
    chart.annualLayer.targetYear,
    history,
  );
  const baseScoreReport = scoreOverallChart(chart);
  const route = alignRouteWithScores(baseRoute, baseScoreReport);

  const futureScan = scanFutureWindows(
    chart,
    route.topic,
    route.horizon,
    route.relatedPalaceKeys,
  );

  const targetChart = futureScan.primaryYearChart;
  const scoreReport =
    targetChart.annualLayer.targetYear === chart.annualLayer.targetYear
      ? baseScoreReport
      : scoreOverallChart(targetChart);
  const liveSnapshot = buildLiveChartSnapshot(
    targetChart,
    activePalaceKey ?? route.primaryPalaceKey,
    futureScan,
    scoreReport,
  );
  const followUpQuestions = generateSmartFollowUpQuestions(targetChart, route, scoreReport);
  const analytics = targetChart.deepAnalytics ?? computeZiWeiDeepAnalytics(targetChart);
  const allowedStars = collectAllowedStars(targetChart, route, futureScan);

  const primaryPalace = getPalace(targetChart, route.primaryPalaceKey);
  const primaryLm = primaryPalace.layeredMeta;
  const primaryCtx = analytics.palaceContext[route.primaryPalaceKey];
  const primaryElem = analytics.palaceElementDynamics[route.primaryPalaceKey];
  const primaryFlight = analytics.flyingStarsByPalace[route.primaryPalaceKey];

  const dangerProfile = route.asksDangerPeriods
    ? computeQaDangerProfile(targetChart)
    : null;
  const primaryRisk = evaluatePalaceSevereRisk(targetChart, route.primaryPalaceKey);

  const bestSummary = scoreReport.palaces.bestPalaces
    .map((p) => `${p.palaceName} (${p.score}/100 · ${p.tier})`)
    .join(', ');
  const worstSummary = scoreReport.palaces.worstPalaces
    .map((p) => `${p.palaceName} (${p.score}/100 · ${p.tier})`)
    .join(', ');

  const dangerContextLines: string[] = [];
  if (dangerProfile) {
    const sr = dangerProfile.severeReport;
    dangerContextLines.push(
      '',
      `[CẢNH BÁO HUNG HẠN ĐA TẦNG & MỐC NĂM ĐỎ (BẮT BUỘC TRẢ LỜI THẲNG, KHÔNG NÉ TRÁNH)]`,
      `- Đánh giá rủi ro bản mệnh: ${RISK_LEVEL_LABELS_VI[sr.overallRiskLevel]} — ${sr.executiveWarningVi}`,
      ...(sr.severePalaces.length > 0
        ? sr.severePalaces.slice(0, 4).map(
            (sp) =>
              `- [HUNG CÁCH BẢN MỆNH] Cung ${sp.palaceName} (${sp.stemBranch} · ${RISK_LEVEL_LABELS_VI[sp.riskLevel]}): ${sp.findings.map((f) => `${f.categoryLabelVi} — ${f.detailVi}`).join(' | ') || sp.candidHeadlineVi}`,
          )
        : []),
      ...(sr.dangerousDecades.length > 0
        ? sr.dangerousDecades.slice(0, 3).map(
            (dd) =>
              `- [ĐẠI VẬN NGUY HIỂM] ${dd.startAge}–${dd.endAge} tuổi (${dd.startYear}–${dd.endYear}) tại Cung ${dd.palaceName} (${dd.stemBranch}): ${dd.summaryVi}`,
          )
        : ['- Chưa phát hiện Đại Vận mang đại hung cách cố định; cần tập trung vào các Mốc Năm Đỏ trùng phùng sát tinh bên dưới.']),
      ...dangerProfile.topDangerYears.map(
        (ry) =>
          `- [MỐC NĂM ĐỎ / NGUY HIỂM] Năm ${ry.year} (${ry.yearPillarLabel}, ${ry.lunarAge} tuổi âm · mức ${RISK_LEVEL_LABELS_VI[ry.riskLevel]} · điểm rủi ro ${ry.dangerScore}/100): Đại Vận ${ry.activeMajorPeriodPalaceName} (${ry.activeMajorPeriodRange}), Lưu Thái Tuế ${ry.luuThaiTuePalaceName}, Tiểu Hạn ${ry.tieuHanPalaceName}. Tổ hợp kích hoạt: ${[...ry.triggeredFormations, ...ry.convergedDoubleMalefics].join('; ') || 'Trùng phùng áp lực đa tầng'}. Phòng thủ: ${ry.defensiveDirectiveVi}`,
      ),
    );
  } else if (primaryRisk.riskLevel === 'high' || primaryRisk.riskLevel === 'critical') {
    dangerContextLines.push(
      '',
      `[CẢNH BÁO RỦI RO NGHIÊM TRỌNG TẠI CUNG ${primaryPalace.palaceName.toUpperCase()}]`,
      `- Cấp độ: ${RISK_LEVEL_LABELS_VI[primaryRisk.riskLevel]} | Chưa có cứu giải đủ mạnh: ${primaryRisk.unmitigatedDanger ? 'CÓ' : 'Không'}`,
      `- Nhận định thẳng: ${primaryRisk.candidHeadlineVi}`,
      ...primaryRisk.findings.map(
        (f) => `- [${f.categoryLabelVi}] ${f.detailVi} | Phòng thủ: ${f.defensiveProtocolVi}`,
      ),
    );
  }

  const lines: string[] = [
    `[HỒ SƠ LÁ SỐ TỬ VI NAM PHÁI]`,
    `- Đương số: ${targetChart.input.fullName || 'Mệnh chủ'} | ${targetChart.yinYangGender} | Can Chi năm sinh: ${targetChart.pillars.year.label} (${targetChart.banMenh.name}) | Cục: ${targetChart.cuc.name}`,
    `- Mệnh tại: ${targetChart.palaces.find((p) => p.isMenh)?.stem} ${targetChart.palaces.find((p) => p.isMenh)?.branch} | Thân cư: ${targetChart.thanCuPalaceName} | Mệnh Chủ: ${targetChart.menhChu} | Thân Chủ: ${targetChart.thanChu}`,
    `- Trục thời gian câu hỏi: ${route.horizon.labelVi} | Năm & Tháng trọng tâm: Năm ${targetChart.annualLayer.targetYear} (${targetChart.annualLayer.yearPillar.label}, ${targetChart.annualLayer.lunarAge} tuổi âm) · Tháng ${targetChart.annualLayer.targetLunarMonth} ÂL (${targetChart.annualLayer.viewLunarMonthPillar.label})`,
    `- Chủ đề đã định tuyến: ${route.topicLabelVi} | Dạng câu hỏi: ${route.questionTypeLabelVi}`,
    '',
    `[BẢNG ĐIỂM LÁ SỐ & TRẠNG THÁI LIVE (TÍNH TOÁN XÁC ĐỊNH)]`,
    `- Tổng điểm lá số: ${scoreReport.overallScore}/100 (${scoreReport.tier}) | ${scoreReport.menhThanBalance.trajectoryLabel}`,
    `- Top Cung Đẹp Nhất: ${bestSummary}`,
    `- Top Cung Cần Lưu Tâm Nhất: ${worstSummary}`,
    `- Cung đang mở trên giao diện: ${liveSnapshot.focusedPalaceName}`,
    ...dangerContextLines,
    '',
    `[CỤM CUNG LIÊN ĐỚI TRỌNG TÂM]`,
  ];

  if (history && history.length > 0) {
    const recentTurns = history.slice(-6);
    lines.push(
      '',
      `[MẠCH HỘI THOẠI GẦN ĐÂY (${recentTurns.length} LƯỢT)]`,
      ...recentTurns.map(
        (t) =>
          `- ${t.role === 'user' ? 'Người hỏi' : 'Cố vấn'}${t.resolvedYear ? ` [Năm ${t.resolvedYear}]` : ''}: ${truncateAtSentenceBoundary(t.text, 180)}`,
      ),
      '',
    );
  }

  for (const pk of route.relatedPalaceKeys.slice(0, 5)) {
    const p = getPalace(targetChart, pk);
    const pLm = p.layeredMeta;
    const pCtx = analytics.palaceContext[pk];
    const majors =
      pCtx.majorStars.length > 0
        ? pCtx.majorStars
            .map(
              (m) =>
                `${m.name} (${m.brightnessLabel}, ${m.element}${m.tuHoaNatal ? `, ${m.tuHoaNatal}` : ''}${m.tuHoaAnnual ? `, Lưu ${m.tuHoaAnnual}` : ''})`,
            )
            .join('; ')
        : `Vô Chính Diệu (mượn đối cung: ${pCtx.borrowedMajorStars.map((b) => `${b.name} (${b.brightnessLabel})`).join(', ') || 'không'})`;
    lines.push(
      `- Cung ${p.palaceName} (${p.stem} ${p.branch} · ${p.element} · ${pLm.zodiacAnimal} · ${pLm.branchGroupLabel}${p.hasTuan ? ' · Tuần' : ''}${p.hasTriet ? ' · Triệt' : ''}) | Đất ${pCtx.trangSinhStage.name} (${pLm.changShengStage.energyGroup}) | Vai trò: ${pCtx.extendedRoles.shortRole}`,
    );
    lines.push(`  Chồng cung vận hạn: ${pLm.layeredPalaceSummary}`);
    lines.push(`  Chính tinh: ${majors}`);
    lines.push(
      `  Cát/Phúc thiện tinh: ${pCtx.auxiliaryGroups.auspiciousAndRescue.join(', ') || 'Không đáng kể'}`,
    );
    lines.push(
      `  Sát/Bại tinh: ${pCtx.auxiliaryGroups.maleficAndChallenging.join(', ') || 'Không đáng kể'}`,
    );
    if (pCtx.auxiliaryGroups.romanceAndMobility.length > 0) {
      lines.push(`  Đào hoa/Dịch chuyển: ${pCtx.auxiliaryGroups.romanceAndMobility.join(', ')}`);
    }
    if (pCtx.annualStarsAtPalace.length > 0) {
      lines.push(
        `  Sao lưu năm ${targetChart.annualLayer.targetYear}: ${pCtx.annualStarsAtPalace.join(', ')}`,
      );
    }
  }

  const primaryIncomingSummary =
    primaryLm.incomingFlyingStars.length > 0
      ? primaryLm.incomingFlyingStars
          .map((inc) => `${inc.sourcePalace} (${inc.sourceStem}) phi ${inc.transformation} nhập ${inc.star}`)
          .join('; ')
      : 'Chưa có mũi tên Phi Hóa nào từ 12 cung bay nhập trực tiếp';

  lines.push(
    '',
    `[NGŨ HÀNH ĐỊA CHI, NHÓM ĐẤT CON GIÁP & PHI TINH 2 CHIỀU CUNG CHÍNH: ${primaryPalace.palaceName.toUpperCase()}]`,
    `- Ngũ hành (${primaryPalace.stem} ${primaryPalace.branch} · ${primaryPalace.element}): ${primaryElem.summaryVi}`,
    `- Nhóm đất Con Giáp × Vòng Trường Sinh: ${describeZodiacChangShengSynergy(route.primaryPalaceKey, primaryPalace.branch, primaryLm.changShengStage.name)}`,
    `- Chồng cung 4 tầng: ${primaryLm.layeredPalaceSummary}`,
    `- Phi Tinh phóng đi từ Can ${primaryFlight.sourceStem}: Lộc(${primaryFlight.locTo.starName})→${primaryFlight.locTo.targetPalaceName}; Quyền(${primaryFlight.quyenTo.starName})→${primaryFlight.quyenTo.targetPalaceName}; Khoa(${primaryFlight.khoaTo.starName})→${primaryFlight.khoaTo.targetPalaceName}; Kỵ(${primaryFlight.kyTo.starName})→${primaryFlight.kyTo.targetPalaceName}.`,
    `- Phi Tinh nhận vào cung ${primaryPalace.palaceName}: ${primaryIncomingSummary}.`,
  );

  // Domain-specific star meaning cues for the primary palace's real stars
  const primaryStarNames = [
    ...primaryCtx.majorStars.map((m) => ({ name: m.name, br: m.brightnessLabel })),
    ...primaryCtx.auxiliaryGroups.maleficAndChallenging
      .slice(0, 4)
      .map((s) => ({ name: stripBrightParen(s), br: undefined })),
    ...primaryCtx.auxiliaryGroups.auspiciousAndRescue
      .slice(0, 4)
      .map((s) => ({ name: stripBrightParen(s), br: undefined })),
    ...primaryCtx.auxiliaryGroups.romanceAndMobility
      .slice(0, 2)
      .map((s) => ({ name: stripBrightParen(s), br: undefined })),
  ];
  lines.push('', `[LĂNG KÍNH Ý NGHĨA SAO THEO ĐÚNG CHỦ ĐỀ: ${route.topicLabelVi.toUpperCase()}]`);
  for (const st of primaryStarNames.slice(0, 10)) {
    lines.push(`- ${explainStarForTopic(st.name, route.topic, st.br)}`);
  }

  // Pre-computed Temporal & Future Window Scan
  lines.push('', `[DỮ LIỆU VẬN HẠN & QUÉT CỬA SỔ TƯƠNG LAI XÁC ĐỊNH]`);
  if (futureScan.currentMajorCycle) {
    const cm = futureScan.currentMajorCycle;
    lines.push(
      `- Đại Hạn hiện tại (${cm.startAge}–${cm.endAge} tuổi · ${cm.startYear}–${cm.endYear}): Cung ${cm.palaceName} (${cm.stem} ${cm.branch}) có ${cm.majorStars.join(', ')}; Cát tinh: ${cm.auspiciousStars.join(', ') || '—'}; Sát tinh: ${cm.maleficStars.join(', ') || '—'}.`,
    );
  }
  if (futureScan.nextMajorCycle) {
    const nm = futureScan.nextMajorCycle;
    lines.push(
      `- Đại Hạn kế tiếp (${nm.startAge}–${nm.endAge} tuổi · ${nm.startYear}–${nm.endYear}): Cung ${nm.palaceName} (${nm.stem} ${nm.branch}) có ${nm.majorStars.join(', ')}; Cát tinh: ${nm.auspiciousStars.join(', ') || '—'}; Sát tinh: ${nm.maleficStars.join(', ') || '—'}.`,
    );
  }

  for (const ys of futureScan.yearSnapshots) {
    const lthStr = ys.relevantLuuTuHoa
      .map((l) => `Lưu ${l.type} (${l.starName})@${l.palaceName}`)
      .join(', ');
    const dsStr = ys.relevantDoubleStars
      .slice(0, 4)
      .map((d) => `${d.pairName}@${d.activatedPalaceName}`)
      .join(', ');
    lines.push(
      `- Năm ${ys.year} (${ys.yearPillarLabel}, ${ys.lunarAge} tuổi âm): ĐH ${ys.activeMajorPeriodPalaceName} (${ys.activeMajorPeriodRange}) | Lưu Thái Tuế: ${ys.luuThaiTuePalaceName} | Tiểu Hạn: ${ys.tieuHanPalaceName} | Hội tụ ${ys.convergenceLayerCount} tầng${lthStr ? ` | ${lthStr}` : ''}${dsStr ? ` | Song Tinh: ${dsStr}` : ''}`,
    );
  }

  if (futureScan.opportunityYears.length > 0) {
    lines.push(
      `- Cửa sổ thuận lợi hội tụ (>= 2 tầng): ${futureScan.opportunityYears.map((w) => `${w.year} (${w.yearPillarLabel}: ${w.evidenceLines.join(' ')})`).join(' || ')}`,
    );
  }
  if (futureScan.cautionYears.length > 0) {
    lines.push(
      `- Cửa sổ cần phòng ngừa hội tụ (>= 2 tầng): ${futureScan.cautionYears.map((w) => `${w.year} (${w.yearPillarLabel}: ${w.evidenceLines.join(' ')})`).join(' || ')}`,
    );
  }

  if (route.horizon.kind === 'long_term') {
    const lt = futureScan.longTermAnchors;
    lines.push(
      '',
      `[TRỤC HẬU VẬN & DÀI HẠN]`,
      `- Cung An Thân tại ${lt.thanPalaceName} (${lt.thanBranch}): ${lt.thanMajorStars.join(', ')}. ${lt.thanShiftSummaryVi}`,
      `- Cung Phúc Đức (${lt.phucDucBranch}): ${lt.phucDucMajorStars.join(', ')}. ${lt.phucDucSummaryVi}`,
    );
  }

  if (strictZiWeiRagChunks && strictZiWeiRagChunks.length > 0) {
    const ragStr = formatStrictZiWeiRagSection(strictZiWeiRagChunks);
    if (ragStr) {
      lines.push('', `[CỔ THƯ TỬ VI ĐÃ LỌC ĐÚNG PHÂN HỆ]`, ragStr);
    }
  }

  return {
    route,
    futureScan,
    scoreReport,
    liveSnapshot,
    followUpQuestions,
    allowedStars,
    contextMarkdown: lines.join('\n'),
  };
}

/* ============================================================================
   2. 4-PART ANSWER-FIRST DETERMINISTIC FALLBACK SYNTHESIZER
============================================================================ */

function buildDirectAnswerBlock(
  targetChart: ZiWeiChart,
  analytics: ZiWeiDeepAnalytics,
  route: QuestionRouteResult,
  scan: FutureWindowScanResult,
  primaryCtx: PalaceExtendedContext,
  scoreReport?: OverallChartScoreReport,
  dangerProfile?: ReturnType<typeof computeQaDangerProfile> | null,
): string {
  const targetYear = scan.primaryYearChart.annualLayer.targetYear;
  const yearLabel = `${targetYear} (${scan.primaryYearChart.annualLayer.yearPillar.label}, ${scan.primaryYearChart.annualLayer.lunarAge} tuổi âm)`;
  const primarySnap =
    scan.yearSnapshots.find((s) => s.year === targetYear) ?? scan.yearSnapshots[0];
  const cm = scan.currentMajorCycle;
  const nm = scan.nextMajorCycle;
  const primaryRisk = evaluatePalaceSevereRisk(targetChart, route.primaryPalaceKey);

  const majorsDesc =
    primaryCtx.majorStars.length > 0
      ? primaryCtx.majorStars
          .map((m) => formatStarWithBrightness(m.name, m.brightness))
          .join(' và ')
      : primaryCtx.borrowedMajorStars.length > 0
        ? `thế **Vô Chính Diệu** (mượn ${primaryCtx.borrowedMajorStars.map((b) => formatStarWithBrightness(b.name, b.brightness)).join(' và ')})`
        : '**Vô Chính Diệu**';

  // 0A. CANDID DANGER PERIODS QUERY (Giai đoạn nào nguy hiểm nhất, dễ mất trắng hoặc tai nạn nặng nhất?)
  if (route.asksDangerPeriods && dangerProfile) {
    const { severeReport, topDangerYears } = dangerProfile;
    const decadeList = severeReport.dangerousDecades
      .slice(0, 2)
      .map(
        (d) =>
          `**Đại Vận ${d.startAge}–${d.endAge} tuổi (${d.startYear}–${d.endYear}, Cung ${d.palaceName} · ${d.stemBranch})**`,
      )
      .join(' và ');
    const yearList = topDangerYears
      .slice(0, 3)
      .map(
        (y) =>
          `**năm ${y.year} (${y.yearPillarLabel}, ${y.lunarAge} tuổi âm — ${RISK_LEVEL_LABELS_VI[y.riskLevel]})**`,
      )
      .join(', ');
    const natalRisks = severeReport.severePalaces
      .slice(0, 2)
      .map((sp) => `**Cung ${sp.palaceName}** (${sp.findings[0]?.categoryLabelVi || RISK_LEVEL_LABELS_VI[sp.riskLevel]})`)
      .join(' và ');

    return `Trả lời thẳng không né tránh dựa trên bộ quét Hung Hạn Đa Tầng (Bản Mệnh × Đại Vận × Lưu Niên × Tiểu Vận): ${decadeList ? `giai đoạn Đại Vận rủi ro nặng nhất cần co cụm phòng thủ rơi vào ${decadeList}` : 'toàn bàn chưa có Đại Vận đại hung cố định nhưng vẫn có các năm sát tinh trùng phùng nặng'}. Các **Mốc Năm Đỏ** nguy hiểm nhất (dễ xảy ra tổn thất tài sản nặng, phá sản nếu đánh liều, kiện tụng hoặc tai nạn thân thể nếu chủ quan) gồm: ${yearList || `năm ${targetYear}`}.${natalRisks ? ` Về gốc bản mệnh, các điểm nguy cơ cao nhất nằm tại ${natalRisks}.` : ''} Mục đích gọi thẳng tên các mốc hạn này là để bạn tuyệt đối thủ thế, khóa chặt vốn và đặt an toàn tính mạng lên hàng đầu trước khi hạn tới — không phải phán định mệnh bất khả kháng.`;
  }

  // 0. SCORE-GROUNDED QUERIES (Worst Palace / Best Palace / Overall Chart Score)
  if (scoreReport && route.asksWorstPalace) {
    const worst = scoreReport.palaces.worstPalaces[0];
    const secondWorst = scoreReport.palaces.worstPalaces[1];
    const negReasons = worst.negativeFactors.slice(0, 3).join('; ');
    const isSevereWorst = worst.riskLevel === 'critical' || worst.riskLevel === 'high';
    const closingLine = isSevereWorst
      ? `**Cảnh báo thẳng (${RISK_LEVEL_LABELS_VI[worst.riskLevel]}):** ${worst.riskHeadlineVi || 'Đây là điểm dễ bùng phát tổn thất rõ rệt nhất trên lá số — tuyệt đối không chủ quan, buộc phải áp dụng kỷ luật phòng thủ nghiêm ngặt.'}`
      : `Đây là mắt xích yếu nhất cần ưu tiên gia cố bằng kỷ luật thực tế để nâng tổng vận lá số (**${scoreReport.overallScore}/100 · ${scoreReport.tier}**).`;
    return `Đối chiếu bảng chấm điểm 12 cung trên lá số, cung xấu nhất (điểm thấp nhất) là **Cung ${worst.palaceName} (${worst.stemBranch})** — đạt **${worst.score}/100 điểm (${worst.tier})**${secondWorst ? `, kế đến là **Cung ${secondWorst.palaceName}** (${secondWorst.score}/100 điểm)` : ''}. Nguyên nhân kéo cung **${worst.palaceName}** xuống xuất phát từ: ${negReasons || 'tụ sát tinh và mất cân bằng ngũ hành tại bản cung'}. ${closingLine}`;
  }

  if (scoreReport && route.asksBestPalace) {
    const best = scoreReport.palaces.bestPalaces[0];
    const secondBest = scoreReport.palaces.bestPalaces[1];
    const posReasons = best.positiveFactors.slice(0, 3).join('; ');
    return `Cung sáng và đẹp nhất trên lá số là **Cung ${best.palaceName} (${best.stemBranch})** — đạt **${best.score}/100 điểm (${best.tier})**${secondBest ? `, theo sát là **Cung ${secondBest.palaceName}** (${secondBest.score}/100 điểm)` : ''}. Điểm cộng nổi bật của cung này đến từ: ${posReasons || 'chính tinh đắc cách và cát tinh hội chiếu'}. Đây là đòn bẩy vững chắc nhất trong toàn lá số (**${scoreReport.overallScore}/100 · ${scoreReport.tier}**) mà bạn nên ưu tiên khai thác.`;
  }

  if (scoreReport && route.asksOverallScore) {
    const best = scoreReport.palaces.bestPalaces[0];
    const worst = scoreReport.palaces.worstPalaces[0];
    const pillarLine = scoreReport.pillars
      .map((pl) => `**${pl.label}** (${pl.score}/100)`)
      .join(', ');
    return `Tổng điểm xác định của toàn lá số đạt **${scoreReport.overallScore}/100 điểm** — xếp hạng **${scoreReport.tier}** (${scoreReport.menhThanBalance.trajectoryLabel}). Điểm 5 trụ cột gồm: ${pillarLine}. Điểm sáng nhất là **Cung ${best.palaceName}** (${best.score}/100) và mắt xích yếu nhất cần phòng thủ là **Cung ${worst.palaceName}** (${worst.score}/100 · ${worst.tier}).`;
  }

  // 1. HEALTH (Cung Tật Ách)
  if (route.topic === 'health') {
    const allTatNames = [
      ...primaryCtx.majorStars.map((m) => m.name),
      ...primaryCtx.auxiliaryGroups.auspiciousAndRescue.map(stripBrightParen),
      ...primaryCtx.auxiliaryGroups.maleficAndChallenging.map(stripBrightParen),
      ...primaryCtx.auxiliaryGroups.romanceAndMobility.map(stripBrightParen),
    ];
    const rescuePresent = allTatNames.filter((n) => STAR_HEALTH_MEANINGS[n]?.role === 'rescue' || n === 'Thiên Phủ');
    const maleficPresent = allTatNames.filter((n) => STAR_HEALTH_MEANINGS[n]?.role === 'malefic');
    const corePhysicalStars = new Set([
      'Kình Dương',
      'Đà La',
      'Địa Không',
      'Địa Kiếp',
      'Hỏa Tinh',
      'Linh Tinh',
      'Thiên Hình',
      'Bạch Hổ',
      'Hóa Kỵ',
      'Hồng Loan',
      'Thiên Riêu',
      'Kiếp Sát',
      'Lưu Hà',
      'Tang Môn',
    ]);
    const orderedOrganNames = [
      ...primaryCtx.majorStars.map((m) => m.name),
      ...allTatNames.filter((n) => corePhysicalStars.has(n)),
      ...primaryCtx.auxiliaryGroups.maleficAndChallenging
        .map(stripBrightParen)
        .filter((n) => !corePhysicalStars.has(n)),
    ];
    const topOrgans = [...new Set(orderedOrganNames)]
      .map((n) => STAR_HEALTH_MEANINGS[n])
      .filter(
        (h): h is NonNullable<typeof h> =>
          Boolean(
            h &&
              (h.role === 'major' ||
                h.role === 'malefic' ||
                corePhysicalStars.has(h.starName)),
          ),
      )
      .slice(0, 3)
      .map((h) => h.organSystems.split(',')[0].trim());

    const healthSevereLead =
      primaryRisk.riskLevel === 'critical' || primaryRisk.riskLevel === 'high'
        ? `**CẢNH BÁO SỨC KHỎE & AN TOÀN (${RISK_LEVEL_LABELS_VI[primaryRisk.riskLevel]}):** ${primaryRisk.candidHeadlineVi} `
        : '';

    const resilienceText =
      primaryRisk.unmitigatedDanger
        ? `**thiếu phúc tinh cứu giải đủ mạnh** để tự hóa giải sát khí`
        : rescuePresent.length > 0
          ? `nền thể chất có **lực cứu giải hỗ trợ** từ phúc tinh (${rescuePresent.map((s) => `**${s}**`).join(', ')})`
          : `nền thể chất đòi hỏi chăm sóc chủ động và duy trì kỷ luật dưỡng sinh đều đặn`;

    const riskText =
      maleficPresent.length > 0
        ? `đồng thời chịu sát khí từ ${maleficPresent.slice(0, 3).map((s) => `**${s}**`).join(', ')} làm tăng nguy cơ bạo bệnh cấp tính, chấn thương hoặc tai nạn nếu chủ quan`
        : `diễn biến nhìn chung ôn hòa, ít đột biến nặng nếu giữ nếp sinh hoạt đều`;

    const organSentence =
      topOrgans.length > 0
        ? `Nhóm cơ quan cần theo dõi sát nhất theo Ngũ hành bản cung là **${[...new Set(topOrgans)].join(', ')}**.`
        : '';

    const timeSentence =
      primarySnap && primarySnap.cautionEvidence.length > 0
        ? `Trong **năm ${yearLabel}**${cm ? ` (nằm trong Đại Hạn ${cm.startAge}–${cm.endAge} tuổi tại **Cung ${cm.palaceName}**)` : ''}, mức độ tiêu hao thể lực và rủi ro cấp tính có tín hiệu tăng rõ hơn nên cần phòng ngừa sớm thay vì đợi phát bệnh mới xử lý.`
        : `Trong **năm ${yearLabel}**${cm ? ` (Đại Hạn ${cm.startAge}–${cm.endAge} tuổi tại **Cung ${cm.palaceName}**)` : ''}, cần duy trì lịch tầm soát định kỳ và tránh làm việc kiệt sức kéo dài.`;

    return `${healthSevereLead}Trực diện về diễn biến sức khỏe trên lá số: Cung **Tật Ách (${primaryCtx.stem} ${primaryCtx.branch})** có ${majorsDesc}, cho thấy ${resilienceText}, ${riskText}. ${organSentence} ${timeSentence}`;
  }

  // 2. EXPLICIT FUTURE YEAR (e.g., 2028)
  if (route.horizon.kind === 'explicit_year') {
    const hasOpp = primarySnap && primarySnap.opportunityScore >= 2.5;
    const hasCaut = primarySnap && primarySnap.cautionScore >= 2.5;
    const verdict =
      hasOpp && !hasCaut
        ? `**có tín hiệu khởi sắc rõ rệt** nhờ hội tụ ${primarySnap.convergenceLayerCount} tầng vận hạn`
        : hasOpp && hasCaut
          ? `**có cơ hội mở ra nhưng đi kèm rủi ro và áp lực nặng song song** (cần kiểm soát thiệt hại chặt trước khi mở rộng)`
          : hasCaut
            ? `**nghiêng về năm rủi ro nặng và cần phòng thủ chắc chắn** hơn là mở rộng mạo hiểm`
            : `**vận hành ở nhịp tích lũy ổn định**, tiến triển đều theo thực lực nền hơn là đột biến bất ngờ`;

    const secTopicNote =
      route.secondaryTopics.length > 0
        ? ` (phối chiếu đồng thời trên trục **${route.relatedPalaceKeys.slice(0, 3).map((k) => getPalace(scan.primaryYearChart, k).palaceName).join(' – ')}**)`
        : '';

    return `Xét đúng trục Lưu Niên **năm ${yearLabel}**${cm ? ` trong **Đại Hạn ${cm.startAge}–${cm.endAge} tuổi (Cung ${cm.palaceName})**` : ''}, mảng **${route.topicLabelVi}**${secTopicNote} ${verdict}. Lưu Thái Tuế năm ${targetYear} đóng tại **Cung ${primarySnap?.luuThaiTuePalaceName}** và Tiểu Hạn tại **Cung ${primarySnap?.tieuHanPalaceName}**, tạo nhịp chuyển động cụ thể thay vì đứng yên.`;
  }

  // 3. LONG-TERM / HẬU VẬN
  if (route.horizon.kind === 'long_term') {
    const lt = scan.longTermAnchors;
    const taiCtx = analytics.palaceContext.tai_bach;
    const dienCtx = analytics.palaceContext.dien_trach;
    const hasWealthFoundation =
      taiCtx.majorStars.some((m) => ['Thiên Phủ', 'Thái Âm', 'Vũ Khúc', 'Tử Vi', 'Lộc Tồn'].includes(m.name) || m.brightness === 'M' || m.brightness === 'V') ||
      dienCtx.majorStars.some((m) => m.brightness === 'M' || m.brightness === 'V');

    const wealthVerdict = hasWealthFoundation
      ? `có **nền tảng tích lũy và độ ổn định khá vững ở trung – hậu vận** (tài chính và tài sản có xu hướng dày lên theo tuổi đời và kinh nghiệm)`
      : `phát triển theo hướng **tự lập gây dựng từng nấc, cần giữ kỷ luật quản trị rủi ro và tích sản chặt** để bảo toàn thành quả hậu vận`;

    return `Nhìn tổng thể hậu vận và tương lai lâu dài: lá số ${wealthVerdict}. Trọng tâm nửa đời sau dịch chuyển sang **Cung An Thân cư ${lt.thanPalaceName} (${lt.thanBranch})** (${lt.thanMajorStars.join(', ')}), được hậu thuẫn bởi **Cung Phúc Đức (${lt.phucDucBranch})** và bước chuyển sang **${nm ? `Đại Hạn kế tiếp ${nm.startAge}–${nm.endAge} tuổi tại Cung ${nm.palaceName} (${nm.startYear}–${nm.endYear})` : 'các Đại Hạn hậu vận'}**.`;
  }

  // 4. TIMING WINDOW (Khi nào dễ gặp người phù hợp / đổi vận / mua nhà...)
  if (route.questionType === 'timing_window') {
    if (scan.opportunityYears.length > 0) {
      const topYearsStr = scan.opportunityYears
        .map((w) => `**năm ${w.year} (${w.yearPillarLabel}, ${w.lunarAge} tuổi âm)**`)
        .join(' và ');
      const topW = scan.opportunityYears[0];
      return `Quét chuỗi 5 năm **${route.horizon.scanYears[0]}–${route.horizon.scanYears[route.horizon.scanYears.length - 1]}** theo kỷ luật hội tụ đa tầng (Bản Mệnh + Đại Hạn + Lưu Niên/Song Tinh), cửa sổ thời điểm sáng và dễ ứng nghiệm nhất cho **${route.topicLabelVi}** rơi vào ${topYearsStr} (hội tụ **${topW.convergenceLayerCount} tầng**). Đây là giai đoạn thuận lực để chủ động bước tới, không phải phán định mệnh cố định — kết quả thực tế phụ thuộc vào mức độ sẵn sàng và hành động mở nhịp trước đó.`;
    }
    return `Quét chuỗi 5 năm **${route.horizon.scanYears[0]}–${route.horizon.scanYears[route.horizon.scanYears.length - 1]}**, mảng **${route.topicLabelVi}** chưa có một mốc bùng nổ đột biến duy nhất mà vận hành theo nhịp tích lũy dần${nm ? `, với điểm chuyển vận lớn hơn khi bước vào **Đại Hạn kế tiếp ${nm.startAge}–${nm.endAge} tuổi (${nm.startYear}–${nm.endYear}) tại Cung ${nm.palaceName}**` : ''}.`;
  }

  // 5. DECISION (Có nên chuyển việc / đầu tư / có rủi ro mất tiền không?)
  if (route.questionType === 'decision') {
    const opp = primarySnap?.opportunityScore ?? 0;
    const caut = primarySnap?.cautionScore ?? 0;
    const hasRisk =
      caut >= 2.5 ||
      primaryCtx.auxiliaryGroups.maleficAndChallenging.length >= 3 ||
      primaryRisk.riskLevel === 'high' ||
      primaryRisk.riskLevel === 'critical';

    if (route.topic === 'finance') {
      const riskVerdict =
        primaryRisk.riskLevel === 'critical'
          ? `**CẢNH BÁO ĐỎ — NGUY CƠ MẤT TRẮNG VỐN / VỠ NỢ RẤT CAO TRONG NĂM ${targetYear}** nếu đầu cơ, vay đòn bẩy, đứng tên bảo lãnh hoặc góp vốn thiếu đảm bảo`
          : hasRisk
            ? `**CÓ rủi ro thất thoát nặng hoặc phát sinh khoản lỗ lớn trong năm ${targetYear}** nếu đầu tư mạo hiểm, hùn hạp thiếu hợp đồng hoặc cho vay không đảm bảo`
            : `rủi ro mất tiền lớn trong năm **${targetYear}** ở mức **kiểm soát được**, chủ yếu chỉ cần chặn khoản chi vặt hoặc đầu tư theo cảm hứng`;
      return `Trả lời thẳng: ${riskVerdict}. Trục **Tài Bạch (${primaryCtx.stem} ${primaryCtx.branch})** có ${majorsDesc} phối chiếu **Điền Tài chi khố (Huynh Đệ)** cho thấy nguyên tắc sống còn năm nay là thủ thế, giữ chặt tiền mặt lõi và tuyệt đối không vay đòn bẩy mạo hiểm.`;
    }

    const decisionLabel =
      primaryRisk.riskLevel === 'critical' || primaryRisk.riskLevel === 'high'
        ? `**Ưu tiên phòng thủ — KHÔNG nên đánh cược mở rộng liều lĩnh trong năm ${targetYear}**`
        : opp >= 3 && caut < 2.5
          ? `**Nên chủ động triển khai có lộ trình** trong năm ${targetYear}`
          : opp >= 2 && caut >= 2.5
            ? `**Cân nhắc kỹ với điều kiện bắt buộc** (chỉ chốt khi đã có phương án dự phòng chắc chắn, không quyết định nóng vội)`
            : `**Chưa nên thay đổi đột ngột trong năm ${targetYear}** nếu chưa chuẩn bị đủ nền tảng tài chính và bến đỗ chắc chắn`;

    return `Chốt hướng xử lý cho câu hỏi của bạn: **${decisionLabel}**. Cung **${primaryCtx.palaceName} (${primaryCtx.stem} ${primaryCtx.branch})** mang ${majorsDesc}${cm ? ` trong bối cảnh **Đại Hạn ${cm.startAge}–${cm.endAge} tuổi (${cm.palaceName})**` : ''} — cần nắm đúng nhịp tháng thuận và kiểm tra kỹ 3 điều kiện ràng buộc trước khi ký chốt.`;
  }

  // 6. ROOT CAUSE (Tại sao tình cảm hay trắc trở...)
  if (route.questionType === 'root_cause') {
    const pressureList = primaryCtx.auxiliaryGroups.maleficAndChallenging
      .slice(0, 3)
      .map((s) => `**${s}**`)
      .join(', ');
    const flightKy = analytics.flyingStarsByPalace[route.primaryPalaceKey].kyTo;
    return `Nguyên nhân gốc rễ của vấn đề bạn gặp phải xuất phát từ 3 lớp tương tác ngay trên lá số: (1) khí chất cốt lõi của ${majorsDesc} tại **Cung ${primaryCtx.palaceName} (${primaryCtx.stem} ${primaryCtx.branch})**, (2) lực phá cản từ ${pressureList || 'sự lệch nhịp giữa kỳ vọng nội tâm và thực tế hoàn cảnh'}${primaryCtx.hasTuan || primaryCtx.hasTriet ? ` cùng ảnh hưởng của **${primaryCtx.hasTuan ? 'Tuần' : 'Triệt'}**` : ''}, và (3) mạch **Phi Hóa Kỵ (${flightKy.starName}) → Cung ${flightKy.targetPalaceName}** tạo điểm nghẽn lặp lại nếu không chủ động ngăn chặn từ gốc.`;
  }

  // 7. PROGRESSION / REMEDY (default)
  if (primaryRisk.riskLevel === 'critical' || primaryRisk.riskLevel === 'high') {
    const topFinding = primaryRisk.findings[0];
    return `**Cảnh báo thẳng cho mảng ${route.topicLabelVi} (${RISK_LEVEL_LABELS_VI[primaryRisk.riskLevel]}):** ${primaryRisk.candidHeadlineVi}${topFinding ? ` Cụ thể: ${topFinding.detailVi}` : ''} Trong **${cm ? `Đại Hạn ${cm.startAge}–${cm.endAge} tuổi (Cung ${cm.palaceName})` : 'vận trình hiện tại'}** và **Lưu Niên ${yearLabel}**, tuyệt đối ưu tiên phòng thủ và kiểm soát thiệt hại trước mọi kế hoạch mở rộng.`;
  }

  const hasMobility =
    primaryCtx.auxiliaryGroups.romanceAndMobility.some((s) => /Thiên Mã/i.test(s)) ||
    primaryCtx.majorStars.some((m) => m.name === 'Phá Quân' || m.name === 'Thiên Cơ') ||
    (primarySnap?.relevantDoubleStars.some((d) => d.pairName === 'Song Mã') ?? false);

  if (route.topic === 'family_property') {
    return `Về diễn biến nhà cửa và điền trạch trong **năm ${yearLabel}**: Cung **${primaryCtx.palaceName} (${primaryCtx.stem} ${primaryCtx.branch})** có ${majorsDesc} cho thấy ${hasMobility ? '**có tín hiệu biến động rõ về sửa sang, sắp xếp lại không gian sống hoặc dịch chuyển chỗ ở**' : 'xu hướng nghiêng về **giữ ổn định nơi ở hiện tại**, chỉ phát sinh chỉnh sửa nhỏ hoặc hoàn thiện công năng/giấy tờ'}. Mức độ biến động phụ thuộc trực tiếp vào nhịp dòng tiền tại **Tài Bạch – Huynh Đệ** và các sao lưu kích hoạt trong năm.`;
  }

  return `Trả lời trực diện cho câu hỏi về **${route.topicLabelVi}**: Cung trọng tâm **${primaryCtx.palaceName} (${primaryCtx.stem} ${primaryCtx.branch})** mang ${majorsDesc}, đặt trong **${cm ? `Đại Hạn ${cm.startAge}–${cm.endAge} tuổi (Cung ${cm.palaceName})` : 'vận trình hiện tại'}** và **Lưu Niên ${yearLabel}**, cho thấy xu hướng chung là ${primarySnap && primarySnap.opportunityScore >= primarySnap.cautionScore ? '**có lực hỗ trợ tương đối thuận để tiến bước có kỷ luật**' : '**chịu áp lực thử thách nổi trội cần quản trị rủi ro chặt chẽ**'}.`;
}

function buildRootStarsBlock(
  targetChart: ZiWeiChart,
  analytics: ZiWeiDeepAnalytics,
  route: QuestionRouteResult,
): string[] {
  const primaryPalace = getPalace(targetChart, route.primaryPalaceKey);
  const primaryLm = primaryPalace.layeredMeta;
  const primaryCtx = analytics.palaceContext[route.primaryPalaceKey];
  const primaryElem = analytics.palaceElementDynamics[route.primaryPalaceKey];
  const primaryFlight = analytics.flyingStarsByPalace[route.primaryPalaceKey];
  const lines: string[] = [];

  const zodiacCsNote = describeZodiacChangShengSynergy(
    route.primaryPalaceKey,
    primaryPalace.branch,
    primaryLm.changShengStage.name,
  );
  lines.push(
    `- **Trục cung chính — Cung ${primaryCtx.palaceName} (${primaryCtx.stem} ${primaryCtx.branch}, hành ${primaryCtx.element}${primaryCtx.hasTuan ? ', có Tuần' : ''}${primaryCtx.hasTriet ? ', có Triệt' : ''}):** ${zodiacCsNote} ${primaryElem.summaryVi}`,
  );

  if (primaryCtx.majorStars.length > 0) {
    for (const m of primaryCtx.majorStars) {
      const tuHoa = [
        m.tuHoaNatal ?? '',
        m.tuHoaAnnual ? `Lưu ${m.tuHoaAnnual}` : '',
      ].filter(Boolean);
      lines.push(`- ${explainStarForTopic(m.name, route.topic, m.brightnessLabel, tuHoa)}`);
    }
  } else {
    const borrowedNames = primaryCtx.borrowedMajorStars
      .map((b) => formatStarWithBrightness(b.name, b.brightness))
      .join(' và ');
    lines.push(
      `- **Thế Vô Chính Diệu:** Cung **${primaryCtx.palaceName}** không có chính tinh tọa thủ trực tiếp, mượn năng lượng từ đối cung **${primaryCtx.relations.xungChieu.palaceName}** (${borrowedNames || 'các sao đối cung'}) nên kết quả chịu ảnh hưởng rõ từ môi trường và phụ tinh đi kèm.`,
    );
  }

  // Domain-interpreted malefics & rescue/auspicious stars actually present in the primary palace
  const keyMalefics = primaryCtx.auxiliaryGroups.maleficAndChallenging.slice(0, 4);
  for (const rawStar of keyMalefics) {
    const cleanName = stripBrightParen(rawStar);
    lines.push(`- **Yếu tố áp lực / cần lưu tâm:** ${explainStarForTopic(cleanName, route.topic)}`);
  }

  const keyRomance = primaryCtx.auxiliaryGroups.romanceAndMobility.slice(0, 2);
  const printedAuxNames = new Set<string>(keyMalefics.map(stripBrightParen));
  for (const rawStar of keyRomance) {
    const cleanName = stripBrightParen(rawStar);
    if (printedAuxNames.has(cleanName)) continue;
    printedAuxNames.add(cleanName);
    if (route.topic === 'health' && STAR_HEALTH_MEANINGS[cleanName]) {
      lines.push(`- **Phụ tinh tác động bổ sung:** ${explainStarForTopic(cleanName, 'health')}`);
    } else if (route.topic !== 'health') {
      lines.push(`- **Tín hiệu dịch chuyển / giao tế:** ${explainStarForTopic(cleanName, route.topic)}`);
    }
  }

  const keyGood = primaryCtx.auxiliaryGroups.auspiciousAndRescue
    .filter((s) => !printedAuxNames.has(stripBrightParen(s)))
    .slice(0, 4);
  if (keyGood.length > 0) {
    const explainedGood = keyGood
      .slice(0, 2)
      .map((s) => explainStarForTopic(stripBrightParen(s), route.topic))
      .join(' ');
    lines.push(`- **Điểm sáng cứu giải & trợ lực hiện có trên cung:** ${explainedGood}`);
  }

  // Cross-reference 1–2 secondary palaces from the routed cluster (e.g. Huynh Đệ for Finance, Mệnh & Phúc Đức for Health/Love)
  const linkedBriefs = route.relatedPalaceKeys
    .slice(1, 4)
    .map((pk) => {
      const ctx = analytics.palaceContext[pk];
      const mStr =
        ctx.majorStars.length > 0
          ? ctx.majorStars.map((m) => `**${m.name}** (${m.brightnessLabel})`).join(', ')
          : '**Vô Chính Diệu**';
      return `**Cung ${ctx.palaceName} (${ctx.branch})** (${ctx.extendedRoles.shortRole.toLowerCase()}): ${mStr}`;
    });
  if (linkedBriefs.length > 0) {
    lines.push(`- **Cụm cung liên đới phối chiếu:** ${linkedBriefs.join('; ')}.`);
  }

  // Bidirectional Phi Tinh causal link (outgoing + incoming)
  const incomingBrief =
    primaryLm.incomingFlyingStars.length > 0
      ? ` Chiều nhận vào: ${primaryLm.incomingFlyingStars
          .slice(0, 4)
          .map((inc) => `**${inc.sourcePalace}** phi **${inc.transformation}** (${inc.star})`)
          .join(', ')}.`
      : '';
  lines.push(
    `- **Mạch Phi Tinh Tứ Hóa 2 chiều (Can ${primaryFlight.sourceStem} · Cung ${primaryCtx.palaceName}):** Chiều phóng đi: **Phi Hóa Lộc (${primaryFlight.locTo.starName}) → ${primaryFlight.locTo.targetPalaceName}** (hướng sinh thuận/hỗ trợ); **Phi Hóa Kỵ (${primaryFlight.kyTo.starName}) → ${primaryFlight.kyTo.targetPalaceName}** (*${primaryFlight.kyTo.targetExtendedRole}* — điểm cần kiểm soát để tránh áp lực lặp lại).${incomingBrief}`,
  );

  // Add secondary topic primary palace if multi-topic question (e.g. Ca 6: career + finance)
  if (route.secondaryTopics.length > 0) {
    const secTopic = route.secondaryTopics[0];
    const secKey = route.relatedPalaceKeys.find(
      (k) =>
        k !== route.primaryPalaceKey &&
        ((secTopic === 'finance' && k === 'tai_bach') ||
          (secTopic === 'career' && k === 'quan_loc') ||
          (secTopic === 'love_marriage' && k === 'phu_the')),
    );
    if (secKey) {
      const secCtx = analytics.palaceContext[secKey];
      const secP = getPalace(targetChart, secKey);
      const secMajors =
        secCtx.majorStars.length > 0
          ? secCtx.majorStars
              .map((m) => explainStarForTopic(m.name, secTopic, m.brightnessLabel))
              .join(' ')
          : `**Vô Chính Diệu** tại ${secP.stem} ${secP.branch}, mượn chính tinh đối cung.`;
      lines.push(`- **Trục phối hợp thứ hai (Cung ${secCtx.palaceName}):** ${secMajors}`);
    }
  }

  return lines;
}

function buildTimelineAndFutureBlock(
  route: QuestionRouteResult,
  scan: FutureWindowScanResult,
  dangerProfile?: ReturnType<typeof computeQaDangerProfile> | null,
): string[] {
  const lines: string[] = [];
  const targetYear = scan.primaryYearChart.annualLayer.targetYear;
  const primarySnap =
    scan.yearSnapshots.find((s) => s.year === targetYear) ?? scan.yearSnapshots[0];
  const primaryPalace = getPalace(scan.primaryYearChart, route.primaryPalaceKey);
  const primaryLm = primaryPalace.layeredMeta;
  const cm = scan.currentMajorCycle;
  const nm = scan.nextMajorCycle;

  // CASE 0: Explicit Danger Periods Query (Giai đoạn nguy hiểm nhất / Mốc Năm Đỏ / Đại Vận nguy hiểm)
  if (route.asksDangerPeriods && dangerProfile) {
    const { severeReport, topDangerYears } = dangerProfile;
    if (severeReport.dangerousDecades.length > 0) {
      for (const dd of severeReport.dangerousDecades.slice(0, 3)) {
        lines.push(
          `- **Đại Vận nguy hiểm (${dd.startAge}–${dd.endAge} tuổi · ${dd.startYear}–${dd.endYear}) — Cung ${dd.palaceName} (${dd.stemBranch}) [${RISK_LEVEL_LABELS_VI[dd.riskLevel]}]:** ${dd.summaryVi}`,
        );
      }
    } else if (cm) {
      lines.push(
        `- **Bối cảnh Đại Vận hiện tại (${cm.startAge}–${cm.endAge} tuổi · ${cm.startYear}–${cm.endYear}):** Cung **${cm.palaceName} (${cm.stem} ${cm.branch})** mang ${cm.majorStars.join(', ')}. Toàn bàn chưa có Đại Vận đại hung cố định, nhưng rủi ro bùng phát mạnh tại các năm Lưu Niên sát tinh trùng phùng bên dưới.`,
      );
    }
    for (const ry of topDangerYears.slice(0, 5)) {
      const triggerText = [
        ...ry.triggeredFormations,
        ...ry.convergedDoubleMalefics,
      ].join('; ');
      lines.push(
        `- **Mốc Năm Đỏ ${ry.year} (${ry.yearPillarLabel} · ${ry.lunarAge} tuổi âm · ${RISK_LEVEL_LABELS_VI[ry.riskLevel]}):**\n  - *Hội tụ 3 tầng:* Đại Vận **${ry.activeMajorPeriodPalaceName}** (${ry.activeMajorPeriodRange}) × Lưu Thái Tuế **${ry.luuThaiTuePalaceName}** × Tiểu Hạn **${ry.tieuHanPalaceName}**.\n  - *Tổ hợp hung hạn kích hoạt:* ${triggerText || 'Trùng phùng sát tinh và áp lực đa tầng trên trục hạn'}.\n  - *Chiến lược co cụm phòng thủ:* ${ry.defensiveDirectiveVi}`,
      );
    }
    return lines;
  }

  // CASE A: Long-term / Hậu vận
  if (route.horizon.kind === 'long_term') {
    const lt = scan.longTermAnchors;
    lines.push(
      `- **Bước chuyển từ Cung Mệnh sang Cung An Thân (Hậu vận):** Cung Mệnh (${lt.menhBranch}) mang ${lt.menhMajorStars.join(', ')}, còn nửa đời sau hội tụ về **Cung An Thân cư ${lt.thanPalaceName} (${lt.thanBranch})** có ${lt.thanMajorStars.join(', ')}${lt.thanAuspicious.length ? ` (trợ lực ${lt.thanAuspicious.slice(0, 3).map((s) => `**${s}**`).join(', ')})` : ''}. ${lt.thanShiftSummaryVi}`,
    );
    lines.push(`- **Lực nâng nền tảng Phúc Đức:** ${lt.phucDucSummaryVi}`);
    if (cm) {
      lines.push(
        `- **Đại Hạn hiện tại (${cm.startAge}–${cm.endAge} tuổi · ${cm.startYear}–${cm.endYear}):** Đi qua **Cung ${cm.palaceName} (${cm.stem} ${cm.branch})** có ${cm.majorStars.join(', ')} — giai đoạn đặt nền móng và định hình năng lực lõi.`,
      );
    }
    if (nm) {
      lines.push(
        `- **Đại Hạn kế tiếp (${nm.startAge}–${nm.endAge} tuổi · ${nm.startYear}–${nm.endYear}):** Chuyển sang **Cung ${nm.palaceName} (${nm.stem} ${nm.branch})** có ${nm.majorStars.join(', ')}${nm.auspiciousStars.length ? ` cùng cát tinh ${nm.auspiciousStars.slice(0, 3).map((s) => `**${s}**`).join(', ')}` : ''}${nm.maleficStars.length ? ` (lưu ý tiết chế ${nm.maleficStars.slice(0, 2).map((s) => `**${s}**`).join(', ')})` : ''}. Đây là mốc chuyển vận quan trọng quyết định độ bật của trung – hậu vận.`,
      );
    }
    if (lt.futureMajorCycles.length >= 3) {
      const third = lt.futureMajorCycles[2];
      lines.push(
        `- **Tầm nhìn Đại Hạn hậu vận (${third.startAge}–${third.endAge} tuổi · ${third.startYear}–${third.endYear}):** Tiến vào **Cung ${third.palaceName} (${third.stem} ${third.branch})** (${third.majorStars.join(', ')}), phản ánh độ bền tài sản và sự an định giai đoạn chín muồi.`,
      );
    }
  }
  // CASE B: Explicit Future Year (e.g., 2028)
  else if (route.horizon.kind === 'explicit_year' && primarySnap) {
    lines.push(
      `- **Tầng Đại Hạn chi phối năm ${primarySnap.year}:** Năm **${primarySnap.year} (${primarySnap.yearPillarLabel}, ${primarySnap.lunarAge} tuổi âm)** nằm trong **${cm ? `Đại Hạn ${cm.startAge}–${cm.endAge} tuổi (${cm.startYear}–${cm.endYear}) tại Cung ${cm.palaceName} (${cm.majorStars.join(', ')})` : 'nhịp Đại Hạn hiện hành'}** (cung **${primaryPalace.palaceName}** giữ vai trò **${primaryLm.majorPeriodPalaceName}**)${nm && scan.yearsUntilNextMajorCycle !== null && scan.yearsUntilNextMajorCycle <= 3 ? ` (sắp chuyển sang Đại Hạn kế tiếp **${nm.palaceName}** từ năm ${nm.startYear})` : ''}.`,
    );
    lines.push(
      `- **Tầng Lưu Niên – Tiểu Vận – Lưu Nguyệt & Song Tinh năm ${primarySnap.year}:** **Lưu Thái Tuế** đóng tại **Cung ${primarySnap.luuThaiTuePalaceName}**, **Tiểu Hạn** đóng tại **Cung ${primarySnap.tieuHanPalaceName}**; cung **${primaryPalace.palaceName}** chồng thành **${primaryLm.annualPalaceName}**, **${primaryLm.minorLimitPalaceName}** và **Tháng ${primaryLm.lunarMonthNumber} ÂL (${primaryLm.lunarMonthStemBranch})**. ${primarySnap.relevantLuuTuHoa.length > 0 ? `Lưu Tứ Hóa chiếu vào trục câu hỏi gồm ${primarySnap.relevantLuuTuHoa.map((l) => `**Lưu ${l.type} (${l.starName})** tại **${l.palaceName}**`).join(', ')}. ` : ''}${primarySnap.relevantDoubleStars.length > 0 ? `Các cặp Song Tinh kích hoạt: ${primarySnap.relevantDoubleStars.slice(0, 4).map((d) => `**${d.pairName}** (${d.activatedPalaceName})`).join(', ')}.` : 'Năm này không bị Song Tinh hung sát trực kích mạnh trên trục chính.'}`,
    );
    lines.push(
      `- **Đánh giá hội tụ đa tầng (${primarySnap.convergenceLayerCount} tầng: ${primarySnap.convergedLayerLabels.join(' + ')}):** ${primarySnap.opportunityEvidence.length > 0 ? `Điểm đẩy thuận: ${primarySnap.opportunityEvidence.slice(0, 2).join(' ')} ` : ''}${primarySnap.cautionEvidence.length > 0 ? `Điểm cần kiểm soát: ${primarySnap.cautionEvidence.slice(0, 2).join(' ')}` : 'Áp lực bất lợi tương đối thấp, thuận lợi triển khai từng bước chắc chắn.'}`,
    );
  }
  // CASE C: Timing Window or Mid-Term 5-Year Forecast
  else if (route.questionType === 'timing_window' || route.horizon.kind === 'mid_term') {
    if (cm) {
      lines.push(
        `- **Bối cảnh Đại Hạn hiện tại (${cm.startAge}–${cm.endAge} tuổi · ${cm.startYear}–${cm.endYear}):** Đóng tại **Cung ${cm.palaceName} (${cm.stem} ${cm.branch})** (${cm.majorStars.join(', ')}, cung **${primaryPalace.palaceName}** ứng **${primaryLm.majorPeriodPalaceName}**)${nm ? `; mốc chuyển vận sang **Đại Hạn kế tiếp (${nm.startAge}–${nm.endAge} tuổi · Cung ${nm.palaceName})** bắt đầu từ năm **${nm.startYear}**` : ''}.`,
      );
    }

    if (scan.opportunityYears.length > 0) {
      for (const w of scan.opportunityYears) {
        lines.push(
          `- **${w.headlineVi}:**\n  - *Chỉ dấu hội tụ (${w.convergedLayerLabels.join(' + ')}):* ${w.evidenceLines.join(' ')}\n  - *Xu hướng & điều kiện ứng nghiệm:* ${w.conditionVi}\n  - *Chuẩn bị chủ động:* ${w.prepAdviceVi}`,
        );
      }
    } else {
      lines.push(
        `- **Cửa sổ thuận lợi 5 năm (${route.horizon.scanYears[0]}–${route.horizon.scanYears[route.horizon.scanYears.length - 1]}):** Không có một năm đơn lẻ bùng nổ tuyệt đối mà phân bổ đều theo nỗ lực thực tế; các năm có Lưu Tứ Hóa cát chiếu là thời điểm tốt để củng cố nền tảng.`,
      );
    }

    if (scan.cautionYears.length > 0) {
      for (const w of scan.cautionYears) {
        lines.push(
          `- **${w.headlineVi}:**\n  - *Chỉ dấu hội tụ (${w.convergedLayerLabels.join(' + ')}):* ${w.evidenceLines.join(' ')}\n  - *Điều kiện dễ phát sinh rủi ro:* ${w.conditionVi}\n  - *Cách giảm xóc từ sớm:* ${w.prepAdviceVi}`,
        );
      }
    }
  }
  // CASE D: Progression / Short-term / Decision / Root Cause (4 layers: Bản cung → Đại Vận → Lưu Niên → Tiểu Vận / Lưu Nguyệt)
  else {
    lines.push(
      `- **Tầng 1 — Nền tảng gốc (Cung ${primaryPalace.palaceName}):** Cấu trúc sao gốc tại **${primaryPalace.stem} ${primaryPalace.branch}** (${primaryLm.zodiacAnimal} · ${primaryLm.branchGroupLabel} · đất **${primaryLm.changShengStage.name}**) quyết định biên độ bền vững và kiểu phản ứng đặc trưng của bạn trong suốt tiến trình dài hạn.`,
    );
    lines.push(
      `- **Tầng 2 — Đại Hạn hiện tại (${cm ? `${cm.startAge}–${cm.endAge} tuổi · ${cm.startYear}–${cm.endYear}` : 'đang xét'}):** ${cm ? `Đi qua **Cung ${cm.palaceName} (${cm.stem} ${cm.branch})** mang ${cm.majorStars.join(', ')} (khiến cung **${primaryPalace.palaceName}** đóng vai trò **${primaryLm.majorPeriodPalaceName}**), đóng vai trò “phông nền 10 năm” khuếch đại hoặc làm dịu xu hướng gốc${nm ? ` (tới năm **${nm.startYear}** sẽ chuyển sang Đại Hạn **${nm.palaceName}**)` : ''}.` : 'Đang trong giai đoạn tích lũy nền tảng đầu đời.'}`,
    );
    if (primarySnap) {
      const lthList = primarySnap.relevantLuuTuHoa
        .map((l) => `**Lưu ${l.type} (${l.starName})** tại **${l.palaceName}**`)
        .join(', ');
      const dsList = primarySnap.relevantDoubleStars
        .slice(0, 3)
        .map((d) => `**${d.pairName}** (${d.activatedPalaceName})`)
        .join(', ');
      lines.push(
        `- **Tầng 3 — Lưu Niên, Tiểu Vận & Lưu Nguyệt năm ${primarySnap.year} (${primarySnap.yearPillarLabel}, ${primarySnap.lunarAge} tuổi âm):** **Lưu Thái Tuế** tại **Cung ${primarySnap.luuThaiTuePalaceName}**, **Tiểu Hạn** tại **Cung ${primarySnap.tieuHanPalaceName}**; cung **${primaryPalace.palaceName}** chồng thành **${primaryLm.annualPalaceName}**, **${primaryLm.minorLimitPalaceName}** và **Tháng ${primaryLm.lunarMonthNumber} ÂL (${primaryLm.lunarMonthStemBranch} · ${primaryLm.monthlyPalaceName})**. ${lthList ? `Kích hoạt từ ${lthList}. ` : ''}${dsList ? `Cộng hưởng Song Tinh đáng chú ý: ${dsList}. ` : ''}${primarySnap.cautionEvidence[0] || primarySnap.opportunityEvidence[0] || `Nhịp năm ${primarySnap.year} nghiêng về duy trì kỷ luật ổn định và xử lý từng bước gọn gàng.`}`,
      );
    }
  }

  return lines;
}

function buildActionableAdviceBlock(
  analytics: ZiWeiDeepAnalytics,
  route: QuestionRouteResult,
  scan: FutureWindowScanResult,
  scoreReport?: OverallChartScoreReport,
  dangerProfile?: ReturnType<typeof computeQaDangerProfile> | null,
): string[] {
  const primaryCtx = analytics.palaceContext[route.primaryPalaceKey];
  const targetYear = scan.primaryYearChart.annualLayer.targetYear;

  if (route.asksDangerPeriods && dangerProfile) {
    const topRed = dangerProfile.topDangerYears[0];
    const topDec = dangerProfile.severeReport.dangerousDecades[0];
    const topNatalFinding = dangerProfile.severeReport.severePalaces[0]?.findings[0];
    return [
      `1. **Co cụm phòng thủ trước mốc nguy hiểm nhất (${topRed ? `năm ${topRed.year} — ${topRed.yearPillarLabel}` : `năm ${targetYear}`}${topDec ? ` & Đại Vận ${topDec.startAge}–${topDec.endAge} tuổi` : ''}):** Cắt giảm toàn bộ đòn bẩy vay nợ, không tất tay đầu tư mạo hiểm, không đứng tên bảo lãnh và khóa ít nhất 50% tài sản vào kênh thanh khoản an toàn trước khi bước vào năm hạn.`,
      `2. **Bảo vệ an toàn thân thể & sức khỏe nghiêm ngặt:** Khám tầm soát định kỳ 6 tháng/lần (tim mạch, huyết áp, tổng quát), tuyệt đối không lái xe tốc độ cao/uống rượu bia, tránh sông nước/địa hình mạo hiểm và tránh xung đột bạo lực ngoài xã hội.`,
      `3. **Khóa chặt rủi ro gốc trên lá số:** ${topNatalFinding ? topNatalFinding.defensiveProtocolVi : 'Minh bạch hóa 100% hợp đồng, chứng từ pháp lý và chia nhỏ mọi quyết định lớn để giảm thiểu tối đa thương tổn khi gặp vận xấu.'}`,
      ``,
      `*Lưu ý: Mọi cảnh báo hạn nặng theo Tử Vi nhằm giúp bạn nhận diện sớm rủi ro để chủ động phòng tránh và giảm thiểu tối đa thiệt hại — không phải phán định mệnh tuyệt đối và không thay thế tư vấn y khoa hay pháp lý chuyên môn.*`,
    ];
  }

  if (route.topic === 'health') {
    const allTatNames = [
      ...primaryCtx.majorStars.map((m) => m.name),
      ...primaryCtx.auxiliaryGroups.maleficAndChallenging.map(stripBrightParen),
      ...primaryCtx.auxiliaryGroups.romanceAndMobility.map(stripBrightParen),
    ];
    const checkups = [
      ...new Set(
        allTatNames
          .map((n) => STAR_HEALTH_MEANINGS[n]?.checkupFocus)
          .filter((x): x is string => Boolean(x)),
      ),
    ];
    const hasKinhHinh = allTatNames.some((n) => ['Kình Dương', 'Thiên Hình', 'Thất Sát', 'Bạch Hổ', 'Kiếp Sát', 'Lưu Hà'].includes(n));

    return [
      `1. **Tầm soát & khám sức khỏe định kỳ theo đúng nhóm cơ quan nhạy cảm:** Ưu tiên ${checkups.slice(0, 2).join('; ') || 'khám sức khỏe tổng quát 6–12 tháng/lần để theo dõi huyết áp, tiêu hóa và chỉ số máu'}.`,
      `2. **Điều chỉnh nhịp sinh hoạt & giải nhiệt căng thẳng:** Ăn đúng giờ để bảo vệ tỳ vị, ngủ trước 23 giờ, hạn chế đồ cay nóng/chất kích thích và duy trì 30 phút vận động nhẹ mỗi ngày để giải tỏa hỏa khí – áp lực thần kinh (đặc biệt trên đất **${primaryCtx.trangSinhStage.name}**).`,
      `3. **Phòng ngừa tai nạn & biến cố cấp tính trong năm ${targetYear}:** ${hasKinhHinh ? 'Do có sát tinh sắc bén/huyết quang tại bản cung, bắt buộc tuân thủ chặt an toàn giao thông, tránh di chuyển mạo hiểm hay sông nước nguy hiểm và tuyệt đối không gắng sức lúc đang mệt hoặc nóng vội.' : 'Không chủ quan với các dấu hiệu mệt mỏi kéo dài hay mất ngủ nhiều ngày; chia nhịp nghỉ xen kẽ các đợt công việc cao điểm.'}`,
      ``,
      `*Lưu ý: Các nhận định về cung Tật Ách theo Tử Vi chỉ mang tính tham khảo để định hướng lối sống lành mạnh và chủ động tầm soát sớm, hoàn toàn không thay thế việc thăm khám hay chẩn đoán của bác sĩ chuyên khoa.*`,
    ];
  }

  if (route.topic === 'finance') {
    const oppYear = scan.opportunityYears[0];
    const distinctCaut = scan.cautionYears.find((c) => c.year !== oppYear?.year);
    const sameYearMixed =
      oppYear && scan.cautionYears.some((c) => c.year === oppYear.year);
    return [
      `1. **Khóa chặt kho tiền mặt (Huynh Đệ) trước khi chi tiêu mở rộng:** Tách riêng tài khoản sinh hoạt với quỹ dự phòng tối thiểu 6 tháng chi phí; tự động trích tiết kiệm cố định ngay khi có thu nhập.`,
      `2. **Nguyên tắc kiểm soát rủi ro vốn trong năm ${targetYear}:** Tránh đầu tư theo tin đồn hoặc dùng đòn bẩy vay nợ cao; mọi khoản hợp tác góp vốn phải có hợp đồng phân định rõ quyền kiểm soát dòng tiền và thời hạn hoàn vốn.`,
      `3. **Chủ động chuẩn bị theo nhịp cửa sổ thời gian:** ${
        oppYear
          ? sameYearMixed
            ? `Tích lũy năng lực lõi và thanh khoản để tận dụng nhịp mở **năm ${oppYear.year} (${oppYear.yearPillarLabel})** một cách có kỷ luật (vì năm này vừa có cơ hội tăng thu vừa đi kèm áp lực chi tiêu/rủi ro song song)`
            : `Tích lũy năng lực lõi và thanh khoản để tận dụng nhịp thuận **năm ${oppYear.year} (${oppYear.yearPillarLabel})**`
          : 'Ưu tiên gia tăng thu nhập từ năng lực chuyên môn bền vững ở trục Quan Lộc – Tài Bạch'
      }${distinctCaut ? `, đồng thời thu gọn rủi ro đòn bẩy trước **năm ${distinctCaut.year}**` : ''}.`,
    ];
  }

  if (route.topic === 'career') {
    const oppYear = scan.opportunityYears[0];
    const distinctCaut = scan.cautionYears.find((c) => c.year !== oppYear?.year);
    const sameYearMixed =
      oppYear && scan.cautionYears.some((c) => c.year === oppYear.year);
    return [
      `1. **Đánh giá rõ tiêu chí trước khi chuyển bước công việc:** Chỉ chuyển việc hoặc nhận vai trò mới khi đáp ứng tối thiểu 2/3 yếu tố: nâng rõ chiều sâu chuyên môn, môi trường minh bạch quy trình và thu nhập/quỹ dự phòng đảm bảo tối thiểu 6 tháng.`,
      `2. **Xây đòn bẩy uy tín tại trục Quan Lộc – Thiên Di:** Tập trung hoàn thành 1–2 dự án mũi nhọn có kết quả rõ ràng và củng cố mối quan hệ chuyên nghiệp với cấp trên/đối tác uy tín.`,
      `3. **Bám đúng nhịp thời điểm chuyển vận:** ${
        oppYear
          ? sameYearMixed
            ? `Chuẩn bị hồ sơ năng lực và kỹ năng mới từ bây giờ để nắm bắt cơ hội của **năm ${oppYear.year} (${oppYear.yearPillarLabel})**, đồng thời giữ bước đi chắc chắn có kiểm chứng rủi ro vì năm này đi kèm áp lực cạnh tranh nặng`
            : `Chuẩn bị hồ sơ năng lực và kỹ năng mới từ bây giờ để đón nhịp mở của **năm ${oppYear.year} (${oppYear.yearPillarLabel})**`
          : `Tận dụng năm ${targetYear} để nâng cấp chứng chỉ chuyên môn và mở rộng phạm vi ảnh hưởng`
      }${distinctCaut ? `; riêng **năm ${distinctCaut.year}** ưu tiên giữ vị thế chắc thay vì thay đổi nóng vội` : ''}.`,
    ];
  }

  if (route.topic === 'love_marriage') {
    const oppYear = scan.opportunityYears[0];
    const distinctCaut = scan.cautionYears.find((c) => c.year !== oppYear?.year);
    const sameYearMixed =
      oppYear && scan.cautionYears.some((c) => c.year === oppYear.year);
    return [
      `1. **Tháo gỡ nút thắt giao tiếp giữa Mệnh và Phu Thê:** Chủ động nói rõ nhu cầu cảm xúc bằng giọng điệu ôn hòa thay vì im lặng chịu đựng hoặc tranh luận thắng thua khi cả hai đang áp lực công việc.`,
      `2. **Nuôi dưỡng hậu thuẫn từ Cung Phúc Đức & không gian riêng lành mạnh:** Dành thời gian chăm sóc đời sống tinh thần cá nhân, tôn trọng ranh giới công việc – gia đình và minh bạch quan điểm tài chính chung ngay từ sớm.`,
      `3. **Đón đúng nhịp cửa sổ nhân duyên:** ${
        oppYear
          ? sameYearMixed
            ? `Từ trước **năm ${oppYear.year} (${oppYear.yearPillarLabel})**, mở rộng vòng giao tế lành mạnh để đón nhịp nhân duyên hội tụ, đồng thời giữ nhịp tìm hiểu chín chắn và minh bạch cảm xúc ngay trong năm này`
            : `Từ trước **năm ${oppYear.year} (${oppYear.yearPillarLabel})**, mở rộng vòng giao tế lành mạnh (sự kiện chuyên môn, bạn bè uy tín) để đón đúng nhịp nhân duyên hội tụ`
          : 'Ưu tiên tìm hiểu chiều sâu giá trị sống chậm rãi trước khi tiến tới cam kết hôn nhân'
      }${distinctCaut ? `; lưu ý giữ bình tĩnh và minh bạch ranh giới cảm xúc trong **năm ${distinctCaut.year}**` : ''}.`,
    ];
  }

  if (route.topic === 'family_property') {
    const oppYear = scan.opportunityYears[0];
    return [
      `1. **Minh bạch pháp lý & dự toán trước mọi kế hoạch nhà cửa:** Nếu có dự định sửa chữa, mua bán hay đổi chỗ ở trong năm ${targetYear}, cần kiểm tra kỹ giấy tờ pháp lý và dự phòng thêm 15–20% ngân sách phát sinh.`,
      `2. **Gắn kết gia đạo theo trục Phụ Mẫu – Huynh Đệ – Tử Tức:** Chủ động duy trì sinh hoạt sum họp, minh bạch chi phí chung và quan tâm lịch khám sức khỏe định kỳ cho người lớn tuổi trong nhà.`,
      `3. **Tối ưu không gian sống theo nhịp tích sản dài hạn:** ${oppYear ? `Chuẩn bị sẵn dòng tiền và phương án chọn vị trí để nắm nhịp thuận vào **năm ${oppYear.year} (${oppYear.yearPillarLabel})**` : 'Dọn thoáng, nâng cấp công năng không gian đang ở để củng cố sinh khí và sự an cư bền vững'}.`,
    ];
  }

  if (route.horizon.kind === 'long_term') {
    const lt = scan.longTermAnchors;
    const nm = scan.nextMajorCycle;
    return [
      `1. **Xây nền tảng theo đúng hướng chuyển của Cung An Thân (${lt.thanPalaceName}):** Chủ động đầu tư thời gian, kỹ năng và mối quan hệ vào lĩnh vực mà Cung An Thân đóng vai trò trọng tâm từ sau tuổi 30.`,
      `2. **Bồi đắp Phúc Đức & tích sản đều theo chu kỳ Đại Hạn:** Duy trì kỷ luật tích lũy tài sản cố định song song chăm sóc sức khỏe tinh thần để trung – hậu vận giữ được cả tài lực lẫn tâm an.`,
      `3. **Chuẩn bị trước mốc chuyển vận ${nm ? `Đại Hạn ${nm.startAge}–${nm.endAge} tuổi (${nm.startYear})` : 'kế tiếp'}:** ${nm ? `Rèn trước năng lực tương ứng với bộ sao **${nm.majorStars.join(', ')}** tại Cung **${nm.palaceName}** để khi bước sang năm ${nm.startYear} có thể chủ động ứng phó.` : 'Giữ nhịp tích lũy đều đặn và chủ động chọn cộng sự tin cậy.'}`,
    ];
  }

  // Score-grounded worst/best/overall advice
  if (scoreReport && route.asksWorstPalace) {
    const worst = scoreReport.palaces.worstPalaces[0];
    const best = scoreReport.palaces.bestPalaces[0];
    return [
      `1. **Phòng thủ trực diện cho Cung ${worst.palaceName} (${worst.score}/100 · ${worst.tier}):** ${worst.shortAdvice}`,
      `2. **Dùng đòn bẩy Cung ${best.palaceName} (${best.score}/100) để nâng đỡ mắt xích yếu:** Lấy nguồn lực và thế mạnh rõ nhất tại **Cung ${best.palaceName}** làm hậu thuẫn ổn định tâm thế và dòng lực thay vì dồn hết kỳ vọng vào điểm nhạy cảm.`,
      `3. **Kiểm soát nhịp năm ${targetYear}:** Khi Lưu Niên hoặc Lưu Nguyệt đi qua trục **${worst.palaceName}**, ưu tiên giảm tốc, kiểm chứng thông tin hai chiều và tránh quyết định cảm tính trong lúc chịu áp lực.`,
    ];
  }

  // social_travel & general_fortune
  const oppYear = scan.opportunityYears[0];
  const cautYear = scan.cautionYears[0];
  return [
    `1. **Chọn lọc môi trường & đối tác chất lượng (Thiên Di – Nô Bộc):** Mở rộng giao tiếp với người cùng hệ giá trị và tách bạch tình cảm cá nhân với cam kết công việc bằng văn bản rõ ràng.`,
    `2. **Chủ động chuẩn bị theo cửa sổ thời vận:** ${oppYear ? `Tập trung tích lũy chuyên môn và nguồn lực để nắm bắt nhịp mở của **năm ${oppYear.year} (${oppYear.yearPillarLabel})**` : `Tận dụng năm ${targetYear} để hoàn thiện thế mạnh cốt lõi ở cung **${primaryCtx.palaceName}**`}.`,
    `3. **Giảm xóc trước giai đoạn áp lực:** ${cautYear ? `Chủ động phòng ngừa rủi ro và giữ nhịp thận trọng khi bước vào **năm ${cautYear.year}**` : 'Duy trì cân bằng giữa phát triển công việc bên ngoài và phục hồi thể lực – tinh thần bên trong'}.`,
  ];
}

/**
 * Generates the complete, structured 4-Part Answer-First Q&A Markdown deterministically
 * from the chart's SSOT, 3D intent router, Scoring Engine, Severe Risk Engine, multi-turn history, and future scanner.
 */
export function buildStructuredQaFallbackMarkdown(
  chart: ZiWeiChart,
  rawQuestionInput: string,
  activePalaceKey?: PalaceKey,
  strictZiWeiRagChunks?: ClassicalRagChunk[],
  history?: QaConversationTurn[],
): string {
  const rawQuestion = extractCleanRawQuestion(rawQuestionInput);
  const baseRoute = routeZiWeiQuestion(
    rawQuestion,
    activePalaceKey,
    chart.annualLayer.targetYear,
    history,
  );
  const baseScoreReport = scoreOverallChart(chart);
  const route = alignRouteWithScores(baseRoute, baseScoreReport);

  const scan = scanFutureWindows(
    chart,
    route.topic,
    route.horizon,
    route.relatedPalaceKeys,
  );

  const targetChart = scan.primaryYearChart;
  const scoreReport =
    targetChart.annualLayer.targetYear === chart.annualLayer.targetYear
      ? baseScoreReport
      : scoreOverallChart(targetChart);
  const analytics = targetChart.deepAnalytics ?? computeZiWeiDeepAnalytics(targetChart);
  const primaryCtx = analytics.palaceContext[route.primaryPalaceKey];
  const dangerProfile = route.asksDangerPeriods
    ? computeQaDangerProfile(targetChart)
    : null;

  const directAnswer = buildDirectAnswerBlock(
    targetChart,
    analytics,
    route,
    scan,
    primaryCtx,
    scoreReport,
    dangerProfile,
  );
  const rootStarLines = buildRootStarsBlock(targetChart, analytics, route);
  const timelineLines = buildTimelineAndFutureBlock(route, scan, dangerProfile);
  const adviceLines = buildActionableAdviceBlock(
    analytics,
    route,
    scan,
    scoreReport,
    dangerProfile,
  );
  const ragSection = formatStrictZiWeiRagSection(strictZiWeiRagChunks);

  return [
    `## 1. Giải đáp trực diện`,
    ``,
    directAnswer,
    ``,
    `## 2. Giải thích gốc rễ từ đúng bộ sao trên lá số`,
    ``,
    ...rootStarLines,
    ``,
    `## 3. Diễn biến theo trục thời gian & Cửa sổ tương lai`,
    ``,
    ...timelineLines,
    ``,
    `## 4. Lộ trình & Lời khuyên thực tế`,
    ``,
    ...adviceLines,
    ragSection,
  ]
    .filter((block) => block !== '')
    .join('\n');
}

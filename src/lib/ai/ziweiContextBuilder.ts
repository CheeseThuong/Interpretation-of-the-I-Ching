/**
 * Clean, Structured Context Builders for ALL Modules (Zero Raw RAG/Debug Tags).
 *
 * Supplies rich, accurate astronomical/rule-engine facts to the AI so it can explain
 * cause-and-effect in natural Vietnamese without ever leaking `[ID:...]` or `(DIRECT_RULE_SOURCE)`.
 */

import type { BaZiChartResult, ZiWeiBaZiSynthesisReport } from '../bazi/index.js';
import type { TrachNhatEvaluation } from '../electional/trachNhatEngine.js';
import type { MeiHuaResult } from '../meihua/meihuaEngine.js';
import type { QiMenBoardResult } from '../qimen/qimenEngine.js';
import type { HopBanReport } from '../synastry/hopBanEngine.js';
import {
  STAR_REGISTRY_BY_NAME,
  ZIWEI_EIGHT_STEP_RAG_CHUNKS,
  buildPalaceThreeEraSummary,
  buildThreeEraTimeline,
  computeFoundationProfile,
  computePalaceConnections,
  computeTuanTrietAnalysis,
  computeZiWeiDeepAnalytics,
  describeZodiacChangShengSynergy,
  detectPalaceFormations,
  evaluatePalaceSevereRisk,
  evaluateSevereRisks,
  evaluateTransitDanger,
  extractPalaceSubgraph,
  formatScopedStarWithOrigin,
  getAuxiliaryStarInPalaceMeaning,
  getChangShengPalaceMatrixEntry,
  getContextualStarMeaning,
  getMajorStarInPalaceInterpretation,
  getVcdInPalaceInterpretation,
  queryZiWeiDeepRag,
  RISK_CATEGORY_LABELS_VI,
  RISK_LEVEL_LABELS_VI,
  scoreOverallChart,
  type AnnualDomainKey,
  type PalaceData,
  type PalaceKey,
  type PlacedStar,
  type ZiWeiChart,
} from '../ziwei/index.js';
import type {
  AnnualTemporalSnapshot,
  BirthTimeCandidateComparison,
} from '../ziwei/temporalEngine.js';

function formatPalaceLine(p: PalaceData): string {
  const majors = p.stars
    .filter((s) => s.category === 'chinh_tinh')
    .map((s) => {
      const tr = s.transformations.map((t) => t.type).join(', ');
      return `${s.name}${s.brightness ? ` (${s.brightness})` : ''}${tr ? ` [${tr}]` : ''}`;
    });
  const good = p.stars
    .filter((s) => s.category !== 'chinh_tinh' && s.category !== 'trang_sinh' && (s.nature ?? 'cat') === 'cat')
    .map((s) => `${s.name}${s.brightness ? `(${s.brightness})` : ''}`);
  const bad = p.stars
    .filter((s) => s.category !== 'chinh_tinh' && s.category !== 'trang_sinh' && s.nature === 'hung')
    .map((s) => `${s.name}${s.brightness ? `(${s.brightness})` : ''}`);
  const lm = p.layeredMeta;
  const trangSinh = lm?.changShengStage.name ?? p.stars.find((s) => s.category === 'trang_sinh')?.name ?? '—';

  const flags = [
    p.isMenh ? 'An Mệnh' : '',
    p.isThan ? 'An Thân' : '',
    p.isVoChinhDieu ? 'Vô Chính Diệu' : '',
    p.hasTuan ? 'Có Tuần' : '',
    p.hasTriet ? 'Có Triệt' : '',
  ].filter(Boolean);

  const borrowedText =
    p.isVoChinhDieu && p.borrowedMajorStars && p.borrowedMajorStars.length > 0
      ? ` | Chính tinh mượn tham chiếu từ đối cung ${p.borrowedMajorStars[0].fromPalaceName}: ${p.borrowedMajorStars.map((b) => `${b.name}${b.brightness ? `(${b.brightness})` : ''}`).join(', ')}`
      : '';

  const zodiacTag = lm ? ` · ${lm.zodiacAnimal} (${lm.branchGroupLabel}, ${lm.zodiacDirection})` : '';
  const layeredLine = lm ? `\n  Chồng cung vận hạn: ${lm.layeredPalaceSummary}` : '';

  return [
    `- Cung ${p.palaceName} (${p.stem} ${p.branch}, hành ${p.element}${zodiacTag}${flags.length ? `, ${flags.join(', ')}` : ''}) | Đại Hạn ${p.majorPeriodStartAge}–${p.majorPeriodEndAge} tuổi | Vòng Trường Sinh: ${trangSinh}${lm ? ` (${lm.changShengStage.energyGroup})` : ''}`,
    `  Chính tinh: ${majors.length ? majors.join(', ') : 'Vô Chính Diệu'}${borrowedText}`,
    `  Cát/phụ tinh: ${good.join(', ') || 'Không đáng kể'}`,
    `  Sát/hung tinh: ${bad.join(', ') || 'Không đáng kể'}${layeredLine}`,
  ].join('\n');
}

function formatChartHeader(chart: ZiWeiChart): string {
  const menh = chart.palaces.find((p) => p.isMenh);
  const al = chart.annualLayer;
  const minorLimitPalace = chart.palaces.find((p) => p.layeredMeta.isCurrentMinorLimit);
  const selectedMonthPalace = chart.palaces.find((p) => p.layeredMeta.isSelectedLunarMonth);
  return [
    `THÔNG TIN LÁ SỐ TỬ VI NAM PHÁI:`,
    `- Họ tên: ${chart.input.fullName || 'Mệnh chủ'} | Âm Dương: ${chart.yinYangGender}`,
    `- Dương lịch: ${chart.solarDate.day}/${chart.solarDate.month}/${chart.solarDate.year} · Âm lịch: ${chart.lunarDate.day}/${chart.lunarDate.month}${chart.lunarDate.isLeap ? ' (Nhuận)' : ''}/${chart.lunarDate.year}`,
    `- Can Chi: Năm ${chart.pillars.year.label}, Tháng ${chart.pillars.month.label}, Ngày ${chart.pillars.day.label}, Giờ ${chart.pillars.hour.label}`,
    `- Bản Mệnh Nạp Âm: ${chart.banMenh.name} (hành ${chart.banMenh.element}) | Ngũ Hành Cục: ${chart.cuc.name} (hành ${chart.cuc.element})`,
    `- Tương quan Mệnh – Cục: ${chart.menhCucRelation}`,
    `- Cung Mệnh đóng tại ${menh?.stem ?? ''} ${menh?.branch ?? ''}${menh?.layeredMeta ? ` (${menh.layeredMeta.zodiacAnimal} · ${menh.layeredMeta.branchGroupLabel})` : ''} | Thân cư cung ${chart.thanCuPalaceName} | Mệnh Chủ: ${chart.menhChu} | Thân Chủ: ${chart.thanChu}`,
    `- Năm & Tháng Âm lịch xem hạn: Năm ${al.targetYear} (${al.yearPillar.label}, ${al.lunarAge} tuổi âm) · Tháng ${al.targetLunarMonth} Âm lịch (${al.viewLunarMonthPillar.label})`,
    `- Định vị 4 tầng hạn: ${menh?.layeredMeta.activeMajorPeriodName ?? (al.activeMajorPeriod ? `Đại Vận ${al.activeMajorPeriod.palaceName}` : 'Chưa vào Đại Vận')} | Lưu Thái Tuế: Cung ${al.luuThaiTuePalaceName} | Tiểu Vận ${al.targetYear}: Cung ${minorLimitPalace ? `${minorLimitPalace.palaceName} (${minorLimitPalace.branch})` : '—'} | Lưu Nguyệt Tháng ${al.targetLunarMonth}: Cung ${selectedMonthPalace ? `${selectedMonthPalace.palaceName} (${selectedMonthPalace.branch})` : '—'}`,
    `- Lưu Tứ Hóa năm ${al.targetYear}: ${al.luuTuHoa.map((t) => `${t.type} tại sao ${t.starName}`).join(', ')}`,
    chart.input.personalContext?.occupation || chart.input.personalContext?.currentGoal
      ? `- Bối cảnh thực tế người hỏi: Nghề nghiệp "${chart.input.personalContext.occupation || 'chưa ghi'}", Mục tiêu "${chart.input.personalContext.currentGoal || 'chưa ghi'}"`
      : '',
  ]
    .filter(Boolean)
    .join('\n');
}

/** CHỨC NĂNG 1: Tổng hợp toàn lá số (8 phần chuẩn: Khung nền, Chủ Mệnh/Thân, Lai Nhân, Cân Lượng, Tuần–Triệt, 12 Cung/Điểm, 3 Thì & Chiến lược). */
export function buildChartOverviewContext(chart: ZiWeiChart): string {
  const analytics = chart.deepAnalytics ?? computeZiWeiDeepAnalytics(chart);
  const syn = analytics.chartSynthesisGraph;
  const overall = scoreOverallChart(chart);
  const severeRisks = evaluateSevereRisks(chart, { targetYear: analytics.targetYear });
  const foundation = computeFoundationProfile(chart, overall.overallScore);
  const tuanTriet = computeTuanTrietAnalysis(chart);
  const threeEras = buildThreeEraTimeline(chart, analytics.targetYear);
  const ln = foundation.laiNhanPalace;
  const cl = foundation.canLuongProfile;
  const elLand = foundation.elementOnLandAnalysis;

  const severeOverviewLines: string[] = [
    '',
    'CẢNH BÁO HUNG CÁCH BẢN MỆNH & MỐC NĂM ĐỎ (BẮT BUỘC NÓI THẲNG, CẤM TẨY TRẮNG):',
    `- Mức rủi ro tổng thể: ${RISK_LEVEL_LABELS_VI[severeRisks.overallRiskLevel]} | Chưa có cứu giải đủ mạnh: ${severeRisks.hasUnmitigatedCritical ? 'CÓ' : 'Không'}`,
    `- Tóm lược thẳng thắn: ${severeRisks.executiveWarningVi}`,
    ...(severeRisks.severePalaces.length > 0
      ? severeRisks.severePalaces.map(
          (sp) =>
            `- [CUNG RỦI RO ${sp.riskLevel.toUpperCase()}] Cung ${sp.palaceName} (${sp.stemBranch}): ${sp.findings.map((f) => `${f.categoryLabelVi}: ${f.detailVi} → Phòng thủ: ${f.defensiveProtocolVi}`).join(' | ') || sp.candidHeadlineVi} (${sp.mitigationNoteVi})`,
        )
      : ['- Không ghi nhận đại hung cách bản mệnh cấp cao/đỏ.']),
    ...(severeRisks.criticalYears.length > 0
      ? [
          `- CÁC MỐC NĂM ĐỎ CẦN CO CỤM PHÒNG THỦ: ${severeRisks.criticalYears
            .slice(0, 5)
            .map((y) => `${y.warningHeadlineVi} (${y.defensiveDirectiveVi})`)
            .join(' ; ')}`,
        ]
      : []),
    ...(severeRisks.dangerousDecades.length > 0
      ? [
          `- ĐẠI VẬN NGUY HIỂM: ${severeRisks.dangerousDecades
            .slice(0, 3)
            .map((d) => d.summaryVi)
            .join(' ; ')}`,
        ]
      : []),
  ];

  const lines: string[] = [
    formatChartHeader(chart),
    ...severeOverviewLines,
    '',
    '1. KHUNG NỀN BẢN MỆNH CHUYÊN SÂU:',
    `- Âm Dương: ${foundation.amDuongAnalysis.label} — ${foundation.amDuongAnalysis.explanationVi}`,
    `- Mệnh – Cục: ${foundation.menhCucAnalysis.label} — ${foundation.menhCucAnalysis.explanationVi}`,
    `- Mệnh trên Đất Địa Chi: ${elLand.menhStemBranch} (hành ${elLand.menhLandElement}) → ${elLand.menhLandRelationLabel}: ${elLand.menhLandExplanationVi}`,
    `- Vòng Trường Sinh tại Mệnh: Đất ${elLand.menhChangShengStage} (${elLand.menhChangShengEnergyGroup}) · ${elLand.menhZodiacAnimal} (${elLand.menhBranchGroupLabel}) — ${elLand.menhChangShengMeaningVi}`,
    '',
    '2. CHỦ MỆNH, CHỦ THÂN & AN THÂN:',
    `- ${foundation.menhChuDetail.evaluationVi}`,
    `- ${foundation.thanChuDetail.evaluationVi}`,
    `- AN THÂN (HẬU VẬN): ${syn.foundation.bodyPalace.headline} — ${syn.foundation.bodyPalace.midLifeShift} ${overall.menhThanBalance.explanationVi}`,
    '',
    '3. LAI NHÂN CUNG & GỐC SINH NIÊN TỨ HÓA:',
    `- Lai Nhân Cung: Cung ${ln.palaceName} (${ln.stemBranch}, Can ${ln.stem} trùng Can năm sinh, đã loại trừ Tý và Sửu)`,
    `- Phân loại: ${ln.categoryLabelVi} — ${ln.lifeOriginThemeVi} ${ln.karmaDynamicsVi}`,
    `- Nối 4 sao Sinh Niên Tứ Hóa: ${ln.transformationLinkSummaryVi}`,
    '',
    '4. CÂN LƯỢNG VIÊN THIÊN CANG:',
    `- Tổng: ${cl.label} (${cl.tierLabel}) — Bài thơ: "${cl.classicalPoemVi}"`,
    `- Diễn giải: ${cl.plainMeaningVi} | Tiền vận: ${cl.lifePhases.earlyLife} | Trung vận: ${cl.lifePhases.midLife} | Hậu vận: ${cl.lifePhases.lateLife}`,
    `- Đối chiếu Tử Vi: ${cl.comparisonWithZiWeiVi} (${cl.disclaimerVi})`,
    '',
    '5. BỨC TRANH TUẦN – TRIỆT TOÀN BÀN:',
    `- ${tuanTriet.summaryVi}`,
    `- Cứu giải / chế sát: ${tuanTriet.salvagedPalaces.map((x) => `${x.palaceName} (${x.reasonVi})`).join('; ') || 'không nổi trội'}`,
    `- Kìm nhịp phát sớm: ${tuanTriet.constrainedPalaces.map((x) => `${x.palaceName} (${x.reasonVi})`).join('; ') || 'không nổi trội'}`,
    '',
    '6. ĐIỂM TỔNG THỂ, TOP CUNG ĐẸP / YẾU & 6 TRỤC ĐỐI CUNG:',
    `- Điểm tổng thể lá số: ${overall.overallScore}/100 (${overall.tier}) | 5 trụ cột: ${overall.pillars.map((p) => `${p.shortLabel} ${p.score}đ`).join(', ')}`,
    ...overall.palaces.bestPalaces.map((p) => `- [CUNG ĐẸP] ${p.palaceName} (${p.score}/100 · ${p.tier}): ${p.positiveFactors.slice(0, 2).join('; ')}`),
    ...overall.palaces.worstPalaces.map((p) => `- [CUNG CẦN LƯU TÂM] ${p.palaceName} (${p.score}/100 · ${p.tier}): ${p.negativeFactors.slice(0, 2).join('; ')}`),
    ...syn.sixAxes.map((ax) => `- ${ax.title} [${ax.dynamicLabel}]: ${ax.axisNarrativeVi}`),
    '- Điểm tụ sinh lực Phi Tinh (Lộc/Khoa):',
    ...syn.phiTinhConvergence.vitalityHubs.map((h) => `  + ${h.summaryVi}`),
    '- Điểm nghẽn Phi Tinh (Hóa Kỵ):',
    ...syn.phiTinhConvergence.bottleneckHubs.map((h) => `  + ${h.summaryVi}`),
    '',
    '7. DÒNG THỜI GIAN QUÁ KHỨ – HIỆN TẠI – VỊ LAI:',
    `- QUÁ KHỨ: ${threeEras.pastEras.summaryVi}`,
    ...threeEras.pastEras.standoutVerificationYears.map((v) => `  + Nghiệm lý ${v.year} (${v.yearPillarLabel}): ${v.verificationCueVi}`),
    `- HIỆN TẠI: ${threeEras.presentEra.focusSummaryVi}`,
    `- VỊ LAI: ${threeEras.futureEras.summaryVi}`,
    ...(threeEras.futureEras.nextMajorPeriod ? [`  + Đại Vận kế tiếp: ${threeEras.futureEras.nextMajorPeriod.outlookVi}`] : []),
    `  + Hậu Vận: ${threeEras.futureEras.lateLifeOutlook.summaryVi}`,
    '',
    'CÁCH CỤC ĐÃ XÁC NHẬN TRÊN LÁ SỐ:',
  ];
  if (chart.patterns.length > 0) {
    for (const pat of chart.patterns) {
      lines.push(`- ${pat.name} (${pat.statusLabel}): ${pat.summary}`);
    }
  } else {
    lines.push('- Lá số thiên về sự phối hợp đa cung và Tứ Hóa thay vì một cách cục đơn lẻ.');
  }

  lines.push('', 'TOÀN CẢNH 12 CUNG TRÊN LÁ SỐ:');
  for (const p of chart.palaces) {
    lines.push(formatPalaceLine(p));
  }
  return lines.join('\n');
}

/** CHỨC NĂNG 2: Luận chuyên sâu riêng Cung Mệnh. */
export function buildMenhPalaceContext(chart: ZiWeiChart): string {
  return buildPalaceDeepContext(chart, 'menh');
}

/** Luận chuyên sâu bất kỳ cung nào trong 12 cung (6 bước chuẩn + 144 ô Trường Sinh + Tuần–Triệt + 5 lớp kết nối + 3 thì). */
export function buildPalaceDeepContext(chart: ZiWeiChart, palaceKey: PalaceKey): string {
  const sub = extractPalaceSubgraph(chart, palaceKey);
  const analytics = chart.deepAnalytics ?? computeZiWeiDeepAnalytics(chart);
  const pCtx = analytics.palaceContext[palaceKey];
  const elemDyn = analytics.palaceElementDynamics[palaceKey];
  const flight = analytics.flyingStarsByPalace[palaceKey];
  const formations = detectPalaceFormations(chart, palaceKey);
  const foundation = computeFoundationProfile(chart);
  const tuanTriet = computeTuanTrietAnalysis(chart);
  const connections = computePalaceConnections(chart);
  const palaceThreeEras = buildPalaceThreeEraSummary(chart, palaceKey, analytics.targetYear);

  const palaceLand = foundation.elementOnLandAnalysis.byPalace[palaceKey];
  const palaceTT = tuanTriet.byPalace[palaceKey];
  const palaceConn = connections[palaceKey];
  const changShengCell = getChangShengPalaceMatrixEntry(
    sub.target.layeredMeta.changShengStage.name,
    palaceKey,
  );
  const isLaiNhan = foundation.laiNhanPalace.palaceKey === palaceKey;

  const palaceResonances = analytics.doubleStarResonances.filter(
    (r) => r.activatedPalaceKey === palaceKey || r.natalPalaceKey === palaceKey,
  );
  const lm = sub.target.layeredMeta;
  const zodiacCsSynergy = describeZodiacChangShengSynergy(
    palaceKey,
    sub.target.branch,
    lm.changShengStage.name,
  );

  const starNamesForRag = [
    ...pCtx.majorStars.map((m) => m.name),
    ...pCtx.borrowedMajorStars.map((b) => b.name),
    ...pCtx.auxiliaryGroups.auspiciousAndRescue.map((s) => s.replace(/\s*\([^)]*\)/g, '')),
    ...pCtx.auxiliaryGroups.maleficAndChallenging.map((s) => s.replace(/\s*\([^)]*\)/g, '')),
    ...pCtx.auxiliaryGroups.romanceAndMobility.map((s) => s.replace(/\s*\([^)]*\)/g, '')),
    pCtx.trangSinhStage.name,
  ];
  const ragHints = queryZiWeiDeepRag({
    stars: starNamesForRag,
    palace: pCtx.palaceName,
    query: `${lm.branchGroup} ${lm.changShengStage.name} ${lm.zodiacAnimal} Tuần Triệt chồng cung Phi Hóa`,
    formations: formations.map((f) => f.name),
    annualTriggers: [
      ...pCtx.annualStarsAtPalace,
      ...palaceResonances.map((r) => r.pairName),
    ],
    limit: 6,
  });

  // Per-star KB notes strictly for resident stars of THIS palace (prevents LLM guessing or pasting Mệnh text)
  const residentStarKbLines: string[] = [];
  if (pCtx.majorStars.length > 0) {
    for (const m of pCtx.majorStars) {
      const mKb = getMajorStarInPalaceInterpretation(m.name, palaceKey, m.brightness);
      if (mKb) {
        residentStarKbLines.push(
          `  * [Chính tinh] ${m.name} (${m.brightnessLabel}): ${mKb.fullText} Lưu ý: ${mKb.watchout}`,
        );
      }
    }
  } else {
    const oppMajorNames = pCtx.borrowedMajorStars.map((b) => b.name);
    const hasBrightNhatNguyet =
      oppMajorNames.includes('Thái Dương') &&
      oppMajorNames.includes('Thái Âm');
    const vcdKb = getVcdInPalaceInterpretation({
      palaceKey,
      hasTuanOrTriet: pCtx.hasTuan || pCtx.hasTriet,
      hasBrightNhatNguyet,
      hasSoloMalefic: pCtx.auxiliaryGroups.maleficAndChallenging.length >= 2,
    });
    residentStarKbLines.push(`  * [Vô Chính Diệu] ${vcdKb.text}`);
  }
  const residentAuxNames = Array.from(
    new Set([
      ...pCtx.auxiliaryGroups.auspiciousAndRescue,
      ...pCtx.auxiliaryGroups.maleficAndChallenging,
      ...pCtx.auxiliaryGroups.romanceAndMobility,
    ].map((s) => s.replace(/\s*\([^)]*\)/g, '').trim())),
  );
  for (const auxName of residentAuxNames) {
    const auxKb = getAuxiliaryStarInPalaceMeaning(auxName, palaceKey);
    if (auxKb.meaning) {
      residentStarKbLines.push(`  * [${auxKb.record?.polarity === 'hung' ? 'Sát/Bại tinh' : 'Cát/Phụ tinh'}] ${auxName}: ${auxKb.meaning}`);
    }
  }

  const incomingPhiLines =
    lm.incomingFlyingStars.length > 0
      ? lm.incomingFlyingStars.map(
          (inc) =>
            `- Cung ${inc.sourcePalace} (Can ${inc.sourceStem} · ${inc.sourceBranch}) phi ${inc.transformation} nhập sao ${inc.star} tại bản cung${inc.isSelf ? ' [Tự Hóa bản cung]' : inc.isOppositeSelf ? ' [Xung từ đối cung]' : ''}`,
        )
      : ['- Không có mũi tên Phi Hóa nào từ 12 Thiên Can bay nhập trực tiếp vào các sao tại cung này.'];

  const palaceRisk = evaluatePalaceSevereRisk(chart, palaceKey);
  const toneRatioLabel =
    palaceRisk.toneProportionDirective === '75_risk_25_defense'
      ? '75% phân tích thẳng nguy cơ/cạm bẫy/hậu quả & biện pháp phòng thủ sống còn, 25% cứu giải (nếu thực có) hoặc giảm nhẹ thiệt hại'
      : palaceRisk.toneProportionDirective === '75_cat_25_caution'
        ? 'phân tích thẳng cả điểm mạnh lẫn mặt trái/cạm bẫy cố hữu của cát tinh (cấm tô hồng một chiều)'
        : 'cân bằng thẳng thắn điểm mạnh vs toàn bộ nhược điểm, áp lực và rủi ro thực tế';

  const palaceRiskLines: string[] = [
    '',
    `[CẢNH BÁO HUNG CÁCH & RỦI RO NGHIÊM TRỌNG — CUNG ${sub.target.palaceName.toUpperCase()}]`,
    `- Cấp độ rủi ro: ${palaceRisk.riskLevel.toUpperCase()} (${RISK_LEVEL_LABELS_VI[palaceRisk.riskLevel]}) | Chưa có cứu giải đủ mạnh (unmitigatedDanger): ${palaceRisk.unmitigatedDanger ? 'CÓ — CẤM khen cát tinh mơ hồ' : 'Không'}`,
    `- Chỉ đạo tỷ trọng giọng văn: ${toneRatioLabel}`,
    `- Đánh giá lực cứu giải thực tế (${palaceRisk.mitigationScore}/100): ${palaceRisk.mitigationNoteVi}`,
    `- Nhận định mở đầu thẳng thắn: ${palaceRisk.candidHeadlineVi}`,
    ...(palaceRisk.categories.length > 0
      ? [
          `- Nhóm rủi ro bắt buộc gọi thẳng tên: ${palaceRisk.categories.map((c) => RISK_CATEGORY_LABELS_VI[c]).join(' ; ')}`,
        ]
      : []),
    ...(palaceRisk.findings.length > 0
      ? palaceRisk.findings.map(
          (f) =>
            `- [TỔ HỢP NGUY HIỂM · ${f.categoryLabelVi}] ${f.headlineVi}: ${f.detailVi} | Chiến lược phòng thủ bắt buộc: ${f.defensiveProtocolVi}`,
        )
      : []),
    ...(palaceRisk.severeResidentMalefics.length > 0
      ? palaceRisk.severeResidentMalefics.map(
          (m) =>
            `- [SÁT/HÃM BẢN CUNG] ${m.name}${m.brightness ? ` (${m.brightness})` : ''}: Mặt tàn phá: ${m.severeShadowAndRisk} | Kích hoạt: ${m.activationCondition} | Phòng thủ: ${m.defensiveProtocol}`,
        )
      : []),
  ];

  const lines: string[] = [
    formatChartHeader(chart),
    '',
    `CUNG TRỌNG TÂM CẦN LUẬN CHUYÊN SÂU (KHAI THÁC 100% SAO): CUNG ${sub.target.palaceName.toUpperCase()}`,
    formatPalaceLine(sub.target),
    ...palaceRiskLines,
    ...(isLaiNhan
      ? [
          `- LAI NHÂN CUNG CỦA TOÀN LÁ SỐ: ${foundation.laiNhanPalace.categoryLabelVi} — ${foundation.laiNhanPalace.karmaDynamicsVi}`,
        ]
      : []),
    ...(pCtx.isBodyPalace && pCtx.bodyPalaceFocus
      ? [
          `- TRỌNG TÂM AN THÂN (HẬU VẬN): ${pCtx.bodyPalaceFocus.headline} — ${pCtx.bodyPalaceFocus.midLifeShift} ${pCtx.bodyPalaceFocus.strategicMeaning}`,
        ]
      : []),
    '',
    'HỒ SƠ ĐỊNH VỊ ĐẤT CUNG, 144 Ô TRƯỜNG SINH & TUẦN–TRIỆT:',
    `- Can Chi & Con Giáp: ${lm.palaceStemBranch} · hành ${lm.palaceElement} · ${lm.zodiacLabel} (${lm.branchGroupLabel} · Phương vị ${lm.zodiacDirection})`,
    `- Bản Mệnh Nạp Âm (${chart.banMenh.element}) trên Đất cung (${palaceLand.landElement}): ${palaceLand.banMenhVsLandLabel} — ${palaceLand.banMenhVsLandDetailVi}`,
    `- Đất Vòng Trường Sinh tại ĐÚNG cung ${sub.target.palaceName} (${changShengCell.stage} · ${lm.changShengStage.energyGroup}): ${changShengCell.detailedMeaning} | Lời khuyên: ${changShengCell.practicalAdvice}`,
    `- Tương tác Nhóm đất Con Giáp × Đất Vòng Trường Sinh: ${zodiacCsSynergy}`,
    `- PHÂN TÍCH TUẦN – TRIỆT TẠI CUNG: ${palaceTT.statusLabelVi} (${palaceTT.netEffectLabelVi}). Tiền/Hậu vận: ${palaceTT.earlyVsLateLifeVi} Đặc thù cung: ${palaceTT.palaceSpecificNarrativeVi}${palaceTT.starInteractions.length > 0 ? ` | Tương tác sao bản cung: ${palaceTT.starInteractions.join(' ')}` : ''}`,
    `- Bộ Giáp Cung đặc thù: ${palaceConn.flankingPatterns.map((fp) => `${fp.name} (${fp.detailVi})`).join(' | ') || 'Không có bộ Giáp đặc thù'}`,
    `- Cung Lục Hại liên đới: ${palaceConn.lucHai.palaceName} (${palaceConn.lucHai.stemBranch})`,
    `- Chồng cung vận hạn 4 tầng: ${lm.layeredPalaceSummary}`,
    `- Chi tiết Đại Vận: Khoảng tuổi cung ${lm.majorPeriodRange}${lm.isCurrentMajorPeriod ? ' [ĐANG LÀ ĐẠI VẬN HIỆN HÀNH]' : ''} | Đang xem ${lm.activeMajorPeriodName} → Vai trò cung này: ${lm.majorPeriodPalaceName}`,
    `- Chi tiết Lưu Niên: Năm ${lm.viewYear} (${lm.viewYearStemBranch}) → Vai trò cung này: ${lm.annualPalaceName}${lm.isAnnualNatalPalace ? ' [CUNG LƯU THÁI TUẾ]' : ''}`,
    `- Chi tiết Tiểu Vận: Chi Tiểu Vận ${lm.minorLimitBranch} (${lm.minorLimitAge} tuổi âm) → Vai trò cung này: ${lm.minorLimitPalaceName}${lm.isCurrentMinorLimit ? ` [CUNG TIỂU VẬN NĂM ${lm.viewYear}]` : ''}`,
    `- Chi tiết Lưu Nguyệt: Tháng ${lm.lunarMonthNumber} Âm lịch (${lm.lunarMonthStemBranch}) → Vai trò cung này: ${lm.monthlyPalaceName}${lm.isSelectedLunarMonth ? ` [ĐANG LÀ THÁNG XEM HẠN THÁNG ${lm.viewLunarMonth}]` : ''}`,
    `- QUÁ KHỨ – HIỆN TẠI – VỊ LAI TẠI CUNG NÀY: Quá khứ: ${palaceThreeEras.pastHighlightVi} | Hiện tại: ${palaceThreeEras.presentHighlightVi} | Vị lai: ${palaceThreeEras.futureHighlightVi}`,
    '',
    `- Lăng kính đời thực (Domain Lens): ${pCtx.domainLens.domainTitle} — ${pCtx.domainLens.lensSummary}`,
    `- Kỷ luật lời khuyên cho cung này: ${pCtx.domainLens.adviceDiscipline}`,
    `- Vai trò chính & mở rộng của cung: ${pCtx.extendedRoles.primaryRole} | Mở rộng: ${pCtx.extendedRoles.shortRole}`,
    `- Độ sáng thực tế Chính tinh: ${pCtx.majorStars.length > 0 ? pCtx.majorStars.map((m) => `${m.name}: ${m.brightnessLabel} (hành ${m.element})`).join('; ') : `Vô Chính Diệu (mượn từ ${pCtx.relations.xungChieu.palaceName}: ${pCtx.borrowedMajorStars.map((b) => `${b.name} (${b.brightnessLabel})`).join(', ') || 'không có'})`}`,
    `- Ngũ hành Địa Chi (${elemDyn.branch} · ${elemDyn.branchElement}) ↔ Sao: ${elemDyn.summaryVi}`,
    '',
    'PHÂN VÙNG PHẠM VI SAO BẤT BIẾN (KHÓA CỨNG SCOPE ISOLATION — KHAI THÁC 100% SAO):',
    `- [VÙNG 1 · OWN_STARS bản cung (100%)]: ${Array.from(new Set(pCtx.scope.ownStars.map((r) => r.name))).join(', ')}`,
    `- [VÙNG 2 · TAM_PHUONG_STARS Tam Hợp + Xung Chiếu (100%, ghi rõ nguồn cung)]: ${pCtx.scope.tamPhuongStars.filter((r) => r.layer === 'natal').map((r) => formatScopedStarWithOrigin(r, false)).join(', ')}`,
    `- [VÙNG 3 · FLANKING_STARS Giáp cung (CHỈ dùng cho quy tắc giáp)]: ${pCtx.relations.giapNotes.join(' | ') || 'Không có cách Giáp đặc thù'}`,
    `- [VÙNG 4 · NHI_HOP_STARS Nhị Hợp (tách riêng, chỉ nhắc khi ghi rõ Nhị Hợp tại cung ${sub.sixHarmony.palaceName})]: ${sub.sixHarmony.palaceName} (${sub.sixHarmony.branch})`,
    `- [RESCUE_STARS hợp lệ trong CORE_SCOPE (CHỈ dùng cho Bước 6)]: ${pCtx.scope.rescueStarsDetailed.map((r) => formatScopedStarWithOrigin(r, false)).join(', ') || 'Không có Phúc thiện tinh lớn tụ trực tiếp'}`,
    `- [PRESSURE_STARS hợp lệ trong CORE_SCOPE]: ${pCtx.scope.pressureStarsDetailed.map((r) => formatScopedStarWithOrigin(r, false)).join(', ') || 'Không có sát tinh mạnh tụ trực tiếp'}`,
    '',
    `GIẢI MÃ TRI THỨC 100% TỪNG SAO BẢN CUNG TẠI CUNG ${sub.target.palaceName.toUpperCase()}:`,
    ...residentStarKbLines,
    '',
    `- Sao lưu năm ${analytics.targetYear} tại bản cung: ${pCtx.annualStarsAtPalace.join(', ') || 'Không có sao lưu trọng yếu đóng trực tiếp'}`,
    ...(palaceResonances.length > 0
      ? [
          `- Song Tinh Lưu Niên kích hoạt tại cung/trục này (100%): ${palaceResonances.map((r) => `${r.pairName} (${r.matchTypeLabel} tại ${r.activatedPalaceName}) — ${r.practicalMeaning}`).join('; ')}`,
        ]
      : []),
    '',
    'HAI CUNG TAM HỢP HỘI CHIẾU:',
    formatPalaceLine(sub.trines[0]),
    formatPalaceLine(sub.trines[1]),
    '',
    'CUNG XUNG CHIẾU (ĐỐI CUNG):',
    formatPalaceLine(sub.opposite),
    '',
    `MA TRẬN PHI TINH TỨ HÓA TỪ CAN BẢN CUNG (CHIỀU PHÓNG ĐI · CAN ${flight.sourceStem} · CUNG ${flight.sourcePalaceName.toUpperCase()}):`,
    ...(flight.multiArrowTargets.length > 0
      ? flight.multiArrowTargets.map(
          (m) =>
            `- [MULTI_ARROW_TARGET] ${m.transformations.join(' + ')} (${m.starNames.join(', ')}) cùng nhập Cung ${m.targetPalaceName} (${m.targetBranch}) — ${m.combinedPatternLabel}: ${m.combinedCausalVi}`,
        )
      : []),
    `- ${flight.locTo.causalSummaryVi}`,
    `- ${flight.quyenTo.causalSummaryVi}`,
    `- ${flight.khoaTo.causalSummaryVi}`,
    `- ${flight.kyTo.causalSummaryVi}`,
    '',
    `PHI HÓA BAY VÀO CUNG ${sub.target.palaceName.toUpperCase()} (CHIỀU NHẬN VÀO — ${lm.incomingFlyingStars.length} LUỒNG):`,
    ...incomingPhiLines,
  ];

  if (formations.length > 0) {
    lines.push('', 'CÁC CÁCH CỤC & TỔ HỢP SAO ĐÃ XÁC NHẬN TRONG ĐÚNG PHẠM VI CUNG (100%):');
    for (const f of formations) {
      lines.push(
        `- ${f.name} [${f.starsWithSource.join(', ')}]${f.isBroken ? ` (Lưu ý phá cách: ${f.breakReasons.join(' ')})` : ''}: ${f.adaptedExplanation}`,
      );
    }
  }

  if (ragHints.length > 0) {
    lines.push('', 'TRI THỨC CHUYÊN BIỆT THAM CHIẾU CHO CUNG NÀY:');
    for (const h of ragHints) {
      lines.push(`- ${h.title}: ${h.content.slice(0, 480)}`);
    }
  }

  return lines.join('\n');
}

/** Phân tích chuyên sâu 1 ngôi sao cụ thể tại cung. */
export function buildStarFocusContext(
  chart: ZiWeiChart,
  palaceKey: PalaceKey,
  star: PlacedStar,
): string {
  const reg = STAR_REGISTRY_BY_NAME.get(star.name);
  const ctx = getContextualStarMeaning(star.registryId || star.name, palaceKey, star.brightness);
  const base = buildPalaceDeepContext(chart, palaceKey);

  const starLines = [
    `NGÔI SAO TRỌNG TÂM CẦN GIẢI MÃ: ${star.name}${reg?.nameZh ? ` (${reg.nameZh})` : ''}`,
    `- Ngũ hành: ${star.element} | Độ sáng tại cung: ${star.brightness || 'Bình hòa / không áp bảng Miếu-Hãm'}`,
    reg ? `- Phân loại: ${reg.yinYang}, ${reg.nature === 'cat' ? 'Cát tinh' : 'Sát/Hung tinh'}` : '',
    ctx ? `- Gợi ý ý nghĩa gốc tại cung này: ${ctx.palaceMeaning}` : '',
    star.transformations.length > 0
      ? `- Tứ Hóa đang gắn trên sao này: ${star.transformations.map((t) => `${t.type} (tầng ${t.layer})`).join(', ')}`
      : '',
  ].filter(Boolean);

  return `${starLines.join('\n')}\n\n${base}`;
}

/** CHẾ ĐỘ 2: Ngữ cảnh độc lập cho từng Trụ cột Vận Hạn Năm (Sự nghiệp / Tài chính / Tình cảm / Gia đạo). */
export function buildAnnualPillarContext(
  chart: ZiWeiChart,
  domainKey: AnnualDomainKey,
): string {
  const analytics = chart.deepAnalytics ?? computeZiWeiDeepAnalytics(chart);
  const pack = analytics.annualDomainPacks[domainKey];
  const ragDomain =
    domainKey === 'career'
      ? 'career'
      : domainKey === 'finance'
        ? 'finance'
        : domainKey === 'love'
          ? 'love'
          : 'family';

  const ragHints = queryZiWeiDeepRag({
    stars: [
      ...pack.relevantDoubleStars.map((d) => d.pairName),
      ...pack.relevantLuuTuHoa.map((l) => `Lưu ${l.type}`),
      ...pack.palaceSnapshots.flatMap((s) => s.majorStars.map((m) => m.replace(/\s*\([^)]*\)/g, ''))),
    ],
    domain: ragDomain,
    limit: 4,
  });

  const yearDanger = evaluateTransitDanger(chart, {
    targetYear: pack.targetYear,
    scanStartYear: pack.targetYear,
    scanEndYear: pack.targetYear,
  }).targetYearDanger;

  const yearDangerLines: string[] =
    yearDanger.riskLevel === 'high' || yearDanger.riskLevel === 'critical'
      ? [
          '',
          `[CẢNH BÁO HUNG HẠN ĐA TẦNG NĂM ${pack.targetYear} — ${RISK_LEVEL_LABELS_VI[yearDanger.riskLevel].toUpperCase()}]`,
          `- Nhận định thẳng: ${yearDanger.warningHeadlineVi}`,
          `- Tổ hợp hung hạn kích hoạt: ${[...yearDanger.triggeredFormations, ...yearDanger.convergedDoubleMalefics].join(' ; ') || 'Trùng phùng sát tinh đa tầng'}`,
          `- Chiến lược phòng thủ bắt buộc: ${yearDanger.defensiveDirectiveVi}`,
        ]
      : [];

  const lines: string[] = [
    formatChartHeader(chart),
    ...yearDangerLines,
    '',
    `TRỤ CỘT VẬN HẠN NĂM ${pack.targetYear} (${pack.yearPillarLabel} · ${pack.lunarAge} TUỔI ÂM): ${pack.domainTitle.toUpperCase()}`,
    `- Nhãn tóm tắt định hướng: ${pack.headlineTag}`,
    `- Đại Hạn hiện tại: ${pack.activeMajorPeriod ? `Cung ${pack.activeMajorPeriod.palaceName} (${pack.activeMajorPeriod.stem} ${pack.activeMajorPeriod.branch}, ${pack.activeMajorPeriod.startAge}–${pack.activeMajorPeriod.endAge} tuổi)` : 'Chưa vào Đại Hạn'}${pack.majorPeriodTouchesDomain ? ' [Chạm trực tiếp trục trụ cột]' : ''}`,
    `- Lưu Thái Tuế: Cung ${pack.luuThaiTuePalaceName} | Tiểu Hạn: Cung ${pack.tieuHanPalaceName}`,
    '',
    'CÁC CUNG LIÊN ĐỚI TRONG TRỤ CỘT NÀY:',
    ...pack.palaceSnapshots.map(
      (s) =>
        `- Cung ${s.palaceName} (${s.stem} ${s.branch} · ${s.element}${s.hasTuan ? ', Tuần' : ''}${s.hasTriet ? ', Triệt' : ''}) [${s.roleInDomain}]: Chính tinh ${s.majorStars.join(', ')}; Cát tinh [${s.auspiciousStars.join(', ') || '—'}]; Sát/bại tinh [${s.maleficStars.join(', ') || '—'}]; Đất ${s.trangSinh}; Sao lưu ${pack.targetYear}: [${s.annualStars.join(', ') || '—'}]. Ngũ hành cung: ${s.elementHighlight}`,
    ),
    '',
    `SONG TINH LƯU NIÊN KÍCH HOẠT TRỤ CỘT (${pack.relevantDoubleStars.length}):`,
    ...(pack.relevantDoubleStars.length > 0
      ? pack.relevantDoubleStars.map(
          (r) =>
            `- ${r.pairName} (${r.natalStar} + ${r.annualStar}, ${r.matchTypeLabel} tại Cung ${r.activatedPalaceName} · ${r.activatedBranch}): ${r.practicalMeaning} | Chế hóa: ${r.mitigationAdvice}`,
        )
      : ['- Không có cặp Song Tinh đồng cung trực kích mạnh; chủ yếu vận động theo Lưu Tứ Hóa và Đại Hạn.']),
    '',
    'LƯU TỨ HÓA & PHI TINH TỨ HÓA / TỰ HÓA LIÊN ĐỚI:',
    ...(pack.relevantLuuTuHoa.length > 0
      ? pack.relevantLuuTuHoa.map((l) => `- Lưu ${l.type} (${l.starName}) kích hoạt Cung ${l.palaceName}`)
      : ['- Lưu Tứ Hóa tác động gián tiếp qua trục tam phương.']),
    ...pack.relevantFlyingStars.map((f) => `- ${f.arrow.causalSummaryVi}`),
    '',
    'TÍN HIỆU CƠ HỘI & RỦI RO ĐÃ TIỀN TÍNH TOÁN:',
    `- Điểm sáng / Cơ hội: ${pack.opportunityFlags.join(' | ') || 'Ổn định, tự chủ theo năng lực lõi'}`,
    `- Điểm rủi ro / Kiêng kỵ: ${pack.riskFlags.join(' | ') || 'Kiểm soát nhịp độ, tránh chủ quan'}`,
  ];

  if (ragHints.length > 0) {
    lines.push('', 'TRI THỨC SONG TINH & CHẾ HÓA ỨNG TƯỢNG THAM CHIẾU:');
    for (const h of ragHints) {
      lines.push(`- ${h.title}: ${h.content} Gợi ý: ${h.mitigationActions.slice(0, 2).join(' ')}`);
    }
  }

  return lines.join('\n');
}

/** Vận hạn đa tầng & Khảo giờ sinh. */
export function buildTemporalContext(params: {
  chart: ZiWeiChart;
  snapshot: AnnualTemporalSnapshot;
  historicalYears: AnnualTemporalSnapshot[];
  rectificationCandidates?: BirthTimeCandidateComparison[];
}): string {
  const { chart, snapshot, historicalYears, rectificationCandidates } = params;
  const al = chart.annualLayer;
  const analytics = chart.deepAnalytics ?? computeZiWeiDeepAnalytics(chart);
  const packs = analytics.annualDomainPacks;

  const lines: string[] = [
    formatChartHeader(chart),
    '',
    'CHI TIẾT ĐẠI HẠN 10 NĂM & LƯU NIÊN:',
    `- Đại Hạn hiện tại: ${snapshot.activeMajorPeriod ? `Cung ${snapshot.activeMajorPeriod.palaceName} (${snapshot.activeMajorPeriod.stem} ${snapshot.activeMajorPeriod.branch}, ${snapshot.activeMajorPeriod.startAge}–${snapshot.activeMajorPeriod.endAge} tuổi)` : 'Chưa vào Đại Hạn'}`,
    al.decadeTuHoa?.length
      ? `- Tứ Hóa Đại Hạn: ${al.decadeTuHoa.map((x) => `${x.type} tại ${x.starName}`).join(', ')}`
      : '',
    `- Năm ${snapshot.year} (${snapshot.yearPillar.label}, ${snapshot.lunarAge} tuổi âm): Lưu Thái Tuế tại cung ${snapshot.luuThaiTuePalaceName}, Tiểu Hạn tại cung ${snapshot.tieuHanPalaceName}`,
    `- Trọng tâm năm: ${snapshot.focusSummary}`,
    `- Lưu Tứ Hóa năm ${snapshot.year}: ${snapshot.luuTuHoa.map((t) => `${t.type} (${t.starName} tại cung ${t.palaceName})`).join(', ')}`,
    '',
    `CÁC CẶP SONG TINH LƯU NIÊN NĂM ${snapshot.year} (${analytics.doubleStarResonances.length}):`,
    ...(analytics.doubleStarResonances.length > 0
      ? analytics.doubleStarResonances
          .slice(0, 10)
          .map(
            (r) =>
              `- ${r.pairName} (${r.matchTypeLabel} tại Cung ${r.activatedPalaceName}): ${r.practicalMeaning}`,
          )
      : ['- Chưa có cặp Song Tinh trùng phùng dày đặc.']),
    '',
    'TÓM TẮT 4 TRỤ CỘT VẬN HẠN NĂM:',
    ...(['career', 'finance', 'love', 'family'] as const).map((k) => {
      const pk = packs[k];
      return `- ${pk.domainTitle} (${pk.headlineTag}) | Cơ hội: ${pk.opportunityFlags.slice(0, 2).join('; ') || 'Bình hòa'} | Lưu ý: ${pk.riskFlags.slice(0, 2).join('; ') || 'Giữ kỷ luật'}`;
    }),
    '',
    'NHỊP 12 THÁNG LƯU NGUYỆT:',
    ...snapshot.months.map(
      (m) => `- Tháng ${m.lunarMonth} ÂL (${m.monthPillar.label}) tại cung ${m.palaceName} (${m.branch}): ${m.highlightTheme}`,
    ),
    '',
    'ĐỐI CHIẾU CÁC NĂM LỊCH SỬ GẦN ĐÂY:',
    ...historicalYears.slice(0, 4).map(
      (h) => `- Năm ${h.year} (${h.yearPillar.label}, ${h.lunarAge} tuổi): Lưu Thái Tuế cung ${h.luuThaiTuePalaceName}, Tiểu Hạn cung ${h.tieuHanPalaceName} — ${h.focusSummary}`,
    ),
  ];

  if (rectificationCandidates && rectificationCandidates.length > 0) {
    lines.push('', 'ỨNG VIÊN KHẢO GIỜ SINH (SO SÁNH CANH GIỜ):');
    for (const c of rectificationCandidates.slice(0, 6)) {
      lines.push(
        `- Giờ ${c.branchName} (${c.rangeLabel}): Mệnh tại ${c.menhBranch} (${c.menhMajors.join(', ') || 'Vô Chính Diệu'}), Thân cư ${c.thanCuPalaceName}, ${c.cucName}`,
      );
    }
  }

  return lines.filter(Boolean).join('\n');
}

/** Bát Tự & Hội luận Tử Vi × Bát Tự. */
export function buildBaziSynthesisContext(
  chart: ZiWeiChart,
  bazi: BaZiChartResult,
  synthesis: ZiWeiBaZiSynthesisReport,
): string {
  return [
    formatChartHeader(chart),
    '',
    'DỮ LIỆU BÁT TỰ (TỨ TRỤ) ĐÃ TÍNH THEO TIẾT KHÍ:',
    `- Trụ Năm: ${bazi.pillars.year.pillar.label} (${bazi.pillars.year.stemTenGod}, Nạp Âm ${bazi.pillars.year.pillar.napAm.name})`,
    `- Trụ Tháng: ${bazi.pillars.month.pillar.label} (${bazi.pillars.month.stemTenGod}, Tiết khí ${bazi.currentSolarTerm})`,
    `- Trụ Ngày (Nhật Chủ): ${bazi.pillars.day.pillar.label} — Nhật Chủ ${bazi.dayMaster.stem} (${bazi.dayMaster.polarity} ${bazi.dayMaster.element})`,
    `- Trụ Giờ: ${bazi.pillars.hour.pillar.label} (${bazi.pillars.hour.stemTenGod})`,
    `- Đánh giá Vượng/Nhược Nhật Chủ: ${bazi.strengthAssessment.verdict} — ${bazi.strengthAssessment.rationale}`,
    `- Điều hậu & Hành gợi ý cân bằng: ${bazi.strengthAssessment.favorableElementsHint.join(', ')} (${bazi.strengthAssessment.climateNote})`,
    `- Khởi vận: ${bazi.luckStartAge} tuổi (${bazi.luckStartDetail})`,
    `- Đại vận hiện tại năm ${bazi.annualPillar.year}: ${bazi.annualPillar.activeLuckCycle ? `${bazi.annualPillar.activeLuckCycle.pillar.label} (${bazi.annualPillar.activeLuckCycle.startAge}–${bazi.annualPillar.activeLuckCycle.endAge} tuổi)` : 'Chưa khởi vận'}`,
    '',
    'ĐỐI CHIẾU TỬ VI × BÁT TỰ:',
    ...synthesis.axes.map(
      (ax) =>
        `- ${ax.topicTitle}:\n  + Tử Vi: ${ax.ziweiFinding}\n  + Bát Tự: ${ax.baziFinding}\n  + Tổng hợp: ${ax.synthesis}`,
    ),
  ].join('\n');
}

/** Hợp bàn 2 lá số. */
export function buildHopBanContext(report: HopBanReport): string {
  const chartA = report.personA.ziwei;
  const chartB = report.personB.ziwei;
  return [
    `HỢP BÀN SO SÁNH 2 LÁ SỐ — CHẾ ĐỘ: ${report.modeLabel}`,
    `- Người A (${report.personA.label}): ${chartA.yinYangGender}, ${chartA.banMenh.name}, ${chartA.cuc.name}, Thân cư ${chartA.thanCuPalaceName}, Nhật Chủ Bát Tự ${report.personA.bazi.dayMaster.stem} (${report.personA.bazi.dayMaster.element})`,
    `- Người B (${report.personB.label}): ${chartB.yinYangGender}, ${chartB.banMenh.name}, ${chartB.cuc.name}, Thân cư ${chartB.thanCuPalaceName}, Nhật Chủ Bát Tự ${report.personB.bazi.dayMaster.stem} (${report.personB.bazi.dayMaster.element})`,
    '',
    'PHI HÓA TƯƠNG TÁC HAI CHIỀU A ↔ B:',
    ...report.crossPhiHoa.map((f) => `- ${f.interpretationNote}`),
    '',
    'CÁC TRỤC ĐỐI CHIẾU CHÍNH:',
    ...report.axes.map(
      (ax) =>
        `- ${ax.title} (${ax.qualitativeStatus}):\n  + Người A: ${ax.personAFact}\n  + Người B: ${ax.personBFact}\n  + Phân tích: ${ax.analysis}\n  + Gợi ý cân bằng: ${ax.practicalBoundary}`,
    ),
  ].join('\n');
}

/** Trạch nhật. */
export function buildTrachNhatContext(day: TrachNhatEvaluation, chart: ZiWeiChart): string {
  return [
    `TRẠCH NHẬT — PHÂN TÍCH NGÀY ${day.solarDate.day}/${day.solarDate.month}/${day.solarDate.year}`,
    `- Mục đích xem ngày: ${day.purposeLabel}`,
    `- Âm lịch: ${day.lunarDate.day}/${day.lunarDate.month}${day.lunarDate.isLeap ? ' (Nhuận)' : ''}/${day.lunarDate.year} | Tiết khí: ${day.solarTerm}`,
    `- Can Chi ngày: ${day.dayPillar.label} (Nạp Âm ${day.dayPillar.napAm.name}) | Can Chi tháng: ${day.monthPillar.label}`,
    `- Thập Nhị Kiến Trừ: Trực ${day.officer.name} (${day.officer.meaning}) — ${day.officer.traditionalUsage}`,
    `- Đánh giá độ phù hợp truyền thống: ${day.qualitativeFit}`,
    `- Đối chiếu tuổi mệnh chủ (${chart.pillars.year.label}, ${chart.banMenh.name}): ${day.ownerClashNote}`,
    `- Các khung Giờ Hoàng Đạo trong ngày: ${day.hoangDaoHours.map((h) => `${h.branch} (${h.rangeLabel})`).join(', ')}`,
    `- Lưu ý thực hành: ${day.practicalReminder}`,
  ].join('\n');
}

/** Mai Hoa Dịch Số. */
export function buildMeiHuaContext(reading: MeiHuaResult, question: string): string {
  return [
    `MAI HOA DỊCH SỐ`,
    `- Câu hỏi: ${question || reading.question || 'Chiêm nghiệm sự việc hiện tại'}`,
    `- Thời điểm & mùa khí: ${reading.calendarContext.solarLabel} (${reading.calendarContext.lunarLabel}) · Mùa ${reading.calendarContext.seasonLabel} (hành ${reading.calendarContext.seasonElement})`,
    `- Quẻ Bản: ${reading.primary.name} (${reading.primary.chineseName})`,
    `- Hào động: Hào ${reading.movingLine} → Quẻ Thể (${reading.theDung.thePosition === 'upper' ? 'Thượng' : 'Hạ'}): ${reading.theDung.theTrigram.name} (${reading.theDung.theTrigram.element}, vượng suy theo mùa: ${reading.theDung.theSeasonalStrength}) | Quẻ Dụng: ${reading.theDung.dungTrigram.name} (${reading.theDung.dungTrigram.element})`,
    `- Quẻ Hỗ (diễn biến trung gian): ${reading.nuclear.name} (${reading.nuclear.chineseName})`,
    `- Quẻ Biến (kết cục): ${reading.changed.name} (${reading.changed.chineseName}) · Dụng biến: ${reading.theDung.changedDungTrigram.name} (${reading.theDung.changedDungTrigram.element})`,
    `- Sinh khắc Thể – Dụng: Quẻ Bản (${reading.theDung.primaryRelation}) → Quẻ Biến (${reading.theDung.changedRelation})`,
    `- Đánh giá định tính: ${reading.theDung.qualitativeAssessment}`,
    reading.ngoaiUngNote ? `- Ngoại ứng ghi nhận: ${reading.ngoaiUngNote}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

/** Thời gia Kỳ Môn Độn Giáp. */
export function buildQiMenContext(chart: QiMenBoardResult, question: string): string {
  return [
    `THỜI GIA KỲ MÔN ĐỘN GIÁP (CHUYỂN BÀN)`,
    `- Câu hỏi / việc cần soi: ${question || 'Đánh giá thời cơ và phương vị hiện tại'}`,
    `- Thời điểm lập bàn: ${chart.timestampLabel} | Tứ trụ: Năm ${chart.pillars.year}, Tháng ${chart.pillars.month}, Ngày ${chart.pillars.day}, Giờ ${chart.pillars.hour}`,
    `- Tiết khí: ${chart.solarTerm} | ${chart.dunType} Cục ${chart.juNumber} (${chart.yuanName})`,
    `- Tuần thủ: ${chart.xunShou} (ẩn Can ${chart.xunShouHiddenStem}) | Trực Phù: ${chart.zhiFuStar} (cung ${chart.zhiFuPalaceNumber}) | Trực Sử: ${chart.zhiShiDoor} (cung ${chart.zhiShiPalaceNumber})`,
    chart.detectedPatterns.length > 0 ? `- Cách cục nổi bật: ${chart.detectedPatterns.join('; ')}` : '',
    '',
    'CỬU CUNG THIÊN – NHÂN – ĐỊA – THẦN:',
    ...chart.palaces.map(
      (p) =>
        `- Cung ${p.palaceNumber} (${p.trigram} · hướng ${p.direction}, hành ${p.element}): Cửu Tinh ${p.star} | Bát Môn ${p.door} | Bát Thần ${p.deity} | Thiên Can ${p.heavenStem || '—'} / Địa Can ${p.earthStem}${p.isZhiFuPalace ? ' [Trực Phù]' : ''}${p.isZhiShiPalace ? ' [Trực Sử]' : ''}`,
    ),
  ]
    .filter(Boolean)
    .join('\n');
}

/** Chương chuyên đề trong Báo cáo 12 Cung / 13 Chương. */
export function buildReportChapterContext(
  chart: ZiWeiChart,
  chapterTitle: string,
  chapterSubtitle: string,
  focusPalaces?: PalaceKey[],
): string {
  const sections: string[] = [
    `CHƯƠNG BÁO CÁO: ${chapterTitle}`,
    `MỤC TIÊU CHƯƠNG: ${chapterSubtitle}`,
    '',
    buildChartOverviewContext(chart),
  ];
  if (focusPalaces && focusPalaces.length > 0) {
    sections.push('', 'CHI TIẾT CÁC CUNG TRỌNG TÂM CỦA CHƯƠNG:');
    for (const pk of focusPalaces.slice(0, 4)) {
      const p = chart.palaces.find((x) => x.palaceKey === pk);
      if (p) sections.push(formatPalaceLine(p));
    }
  }
  return sections.join('\n');
}

/** Luận giải tổng hợp theo Quy trình Chuẩn 8 Bước (Bước 0 → Bước 7). */
export function buildEightStepSynthesisContext(chart: ZiWeiChart): string {
  const es = chart.eightStepData;
  if (!es) return buildChartOverviewContext(chart);

  const lines: string[] = [
    formatChartHeader(chart),
    '',
    'BƯỚC 0 — KIỂM TRA RANH GIỚI GIỜ SINH:',
    `- ${es.step0Borderline.birthClockLabel} (Giờ ${es.step0Borderline.currentHourBranch}): ${es.step0Borderline.reason}`,
    '',
    'BƯỚC 1 — KHUNG NỀN LÁ SỐ:',
    `- ${es.step1Foundation.amDuongLy} (${es.step1Foundation.majorDirection}): ${es.step1Foundation.amDuongNote}`,
    `- Cục–Mệnh (${es.step1Foundation.cucMenhRelation.type}): ${es.step1Foundation.cucMenhRelation.summary}`,
    `- Nạp Âm vs Chi Mệnh (${es.step1Foundation.napAmVsMenhBranch.relationLabel}): ${es.step1Foundation.napAmVsMenhBranch.summary}`,
    `- Mệnh Chủ ${es.step1Foundation.menhChuDetail.starName}: ${es.step1Foundation.menhChuDetail.statusSummary}`,
    `- Thân Chủ ${es.step1Foundation.thanChuDetail.starName}: ${es.step1Foundation.thanChuDetail.statusSummary}`,
    `- Thân cư ${es.step1Foundation.thanPalace.palaceName} (${es.step1Foundation.thanPalace.branch}): ${es.step1Foundation.thanPalace.meaningSummary}`,
    `- Tuần–Triệt: ${es.step1Foundation.tuanTrietSummary.tuanLabel} | ${es.step1Foundation.tuanTrietSummary.trietLabel}. ${es.step1Foundation.tuanTrietSummary.note}`,
    '',
    'BƯỚC 2 — CÁCH CỤC & KIỂM TRA PHÁ CÁCH:',
    ...(es.step2ClassicalPatterns.length > 0
      ? es.step2ClassicalPatterns.map(
          (p) =>
            `- ${p.name} (${p.statusLabel}${p.isBroken ? ` — Có yếu tố cản trở: ${p.breakReasons.join('; ')}` : ' — Giữ trọn cấu trúc'}): ${p.summary}`,
        )
      : ['- Lá số phối hợp linh hoạt đa cung thay vì một cách cục cố định.']),
    '',
    'BƯỚC 3 — 9 LĨNH VỰC ĐỜI SỐNG (CHỈ DẤU → XU HƯỚNG → ĐIỀU KIỆN → LỜI KHUYÊN):',
    ...es.step3LifeDomains.map(
      (d) =>
        `- ${d.title} (trọng tâm ${d.primaryPalaceName}): ${d.plainSummary} | Chỉ dấu: ${d.fourPart.signals.join('; ')} | Khuyến nghị: ${d.fourPart.actionAdvice}`,
    ),
    '',
    'BƯỚC 4 — MẠNG LƯỚI TỨ HÓA 3 TẦNG:',
    ...es.step4TuHoaNetwork.birthYearTuHoa.map(
      (t) => `- Sinh niên ${t.type} tại ${t.starName} (cung ${t.palaceName}): ${t.plainMeaning}`,
    ),
    ...(es.step4TuHoaNetwork.selfTransformations.length > 0
      ? es.step4TuHoaNetwork.selfTransformations.slice(0, 6).map((sf) => `- ${sf.note}`)
      : ['- Ít hiện tượng Tự Hóa đột biến trên các trục cung chính.']),
    '',
    `BƯỚC 5 — VẬN HẠN 3 TẦNG NĂM ${es.step5TemporalStack.targetYear} (${es.step5TemporalStack.lunarAge} tuổi âm):`,
    `- Đại Hạn hiện tại: ${es.step5TemporalStack.activeMajorPeriod ? `Cung ${es.step5TemporalStack.activeMajorPeriod.palaceName} (${es.step5TemporalStack.activeMajorPeriod.startAge}–${es.step5TemporalStack.activeMajorPeriod.endAge} tuổi)` : 'Chưa vào Đại Hạn'}`,
    `- Lưu Thái Tuế: ${es.step5TemporalStack.annualOverlay.luuThaiTuePalace} · Lưu Lộc Tồn: ${es.step5TemporalStack.annualOverlay.luuLocTonPalace} · Lưu Thiên Mã: ${es.step5TemporalStack.annualOverlay.luuThienMaPalace} · Tiểu Hạn: ${es.step5TemporalStack.tieuHanPalaceName}`,
    ...(es.step5TemporalStack.resonanceTriggers.length > 0
      ? es.step5TemporalStack.resonanceTriggers.map(
          (r) => `- Điểm hội tụ (${r.nature}, ${r.layerCount} tầng): ${r.title} — ${r.detail} Gợi ý: ${r.advice}`,
        )
      : ['- Năm hiện tại vận hành tuần tự, chưa có xung kích đa tầng đột ngột.']),
    '',
    'NGUYÊN TẮC LUẬN GIẢI NAM PHÁI:',
    ...ZIWEI_EIGHT_STEP_RAG_CHUNKS.map((c) => `- ${c.topic}: ${c.plain_language_mapping}`),
  ];

  return lines.join('\n');
}

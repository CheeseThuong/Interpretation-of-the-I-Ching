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
  evaluatePalaceStarInteractions,
  extractPalaceSubgraph,
  getContextualStarMeaning,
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
  const trangSinh = p.stars.find((s) => s.category === 'trang_sinh')?.name ?? '—';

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

  return [
    `- Cung ${p.palaceName} (${p.stem} ${p.branch}, hành ${p.element}${flags.length ? `, ${flags.join(', ')}` : ''}) | Đại Hạn ${p.majorPeriodStartAge}–${p.majorPeriodEndAge} tuổi | Vòng Tràng Sinh: ${trangSinh}`,
    `  Chính tinh: ${majors.length ? majors.join(', ') : 'Vô Chính Diệu'}${borrowedText}`,
    `  Cát/phụ tinh: ${good.join(', ') || 'Không đáng kể'}`,
    `  Sát/hung tinh: ${bad.join(', ') || 'Không đáng kể'}`,
  ].join('\n');
}

function formatChartHeader(chart: ZiWeiChart): string {
  const menh = chart.palaces.find((p) => p.isMenh);
  const al = chart.annualLayer;
  return [
    `THÔNG TIN LÁ SỐ TỬ VI NAM PHÁI:`,
    `- Họ tên: ${chart.input.fullName || 'Mệnh chủ'} | Âm Dương: ${chart.yinYangGender}`,
    `- Dương lịch: ${chart.solarDate.day}/${chart.solarDate.month}/${chart.solarDate.year} · Âm lịch: ${chart.lunarDate.day}/${chart.lunarDate.month}${chart.lunarDate.isLeap ? ' (Nhuận)' : ''}/${chart.lunarDate.year}`,
    `- Can Chi: Năm ${chart.pillars.year.label}, Tháng ${chart.pillars.month.label}, Ngày ${chart.pillars.day.label}, Giờ ${chart.pillars.hour.label}`,
    `- Bản Mệnh Nạp Âm: ${chart.banMenh.name} (hành ${chart.banMenh.element}) | Ngũ Hành Cục: ${chart.cuc.name} (hành ${chart.cuc.element})`,
    `- Tương quan Mệnh – Cục: ${chart.menhCucRelation}`,
    `- Cung Mệnh đóng tại ${menh?.stem ?? ''} ${menh?.branch ?? ''} | Thân cư cung ${chart.thanCuPalaceName} | Mệnh Chủ: ${chart.menhChu} | Thân Chủ: ${chart.thanChu}`,
    `- Năm đang xem vận hạn: ${al.targetYear} (${al.yearPillar.label}, ${al.lunarAge} tuổi âm) | Đại Hạn hiện tại: ${al.activeMajorPeriod ? `Cung ${al.activeMajorPeriod.palaceName} (${al.activeMajorPeriod.startAge}–${al.activeMajorPeriod.endAge} tuổi)` : 'Chưa vào Đại Hạn'} | Lưu Thái Tuế tại cung ${al.luuThaiTuePalaceName}`,
    `- Lưu Tứ Hóa năm ${al.targetYear}: ${al.luuTuHoa.map((t) => `${t.type} tại sao ${t.starName}`).join(', ')}`,
    chart.input.personalContext?.occupation || chart.input.personalContext?.currentGoal
      ? `- Bối cảnh thực tế người hỏi: Nghề nghiệp "${chart.input.personalContext.occupation || 'chưa ghi'}", Mục tiêu "${chart.input.personalContext.currentGoal || 'chưa ghi'}"`
      : '',
  ]
    .filter(Boolean)
    .join('\n');
}

/** CHỨC NĂNG 1: Tổng quan toàn lá số (KHÔNG nhầm sang cung Mệnh). */
export function buildChartOverviewContext(chart: ZiWeiChart): string {
  const lines: string[] = [formatChartHeader(chart), '', 'CÁCH CỤC ĐÃ XÁC NHẬN TRÊN LÁ SỐ:'];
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

/** Luận chuyên sâu bất kỳ cung nào trong 12 cung. */
export function buildPalaceDeepContext(chart: ZiWeiChart, palaceKey: PalaceKey): string {
  const sub = extractPalaceSubgraph(chart, palaceKey);
  const interactions = evaluatePalaceStarInteractions(chart, palaceKey);

  const lines: string[] = [
    formatChartHeader(chart),
    '',
    `CUNG TRỌNG TÂM CẦN LUẬN CHUYÊN SÂU: CUNG ${sub.target.palaceName.toUpperCase()}`,
    formatPalaceLine(sub.target),
    '',
    'HAI CUNG TAM HỢP HỘI CHIẾU:',
    formatPalaceLine(sub.trines[0]),
    formatPalaceLine(sub.trines[1]),
    '',
    'CUNG XUNG CHIẾU (ĐỐI CUNG):',
    formatPalaceLine(sub.opposite),
    '',
    'CUNG NHỊ HỢP:',
    formatPalaceLine(sub.sixHarmony),
    '',
    `HAI CUNG GIÁP KỀ: ${sub.flanking[0].palaceName} (${sub.flanking[0].branch}) và ${sub.flanking[1].palaceName} (${sub.flanking[1].branch})`,
  ];

  if (interactions.length > 0) {
    lines.push('', 'CÁC TƯƠNG TÁC SAO ĐÁNG CHÚ Ý TẠI CUNG NÀY:');
    for (const inter of interactions.slice(0, 8)) {
      lines.push(`- ${inter.name}: ${inter.explanation}`);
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

/** Vận hạn đa tầng & Khảo giờ sinh. */
export function buildTemporalContext(params: {
  chart: ZiWeiChart;
  snapshot: AnnualTemporalSnapshot;
  historicalYears: AnnualTemporalSnapshot[];
  rectificationCandidates?: BirthTimeCandidateComparison[];
}): string {
  const { chart, snapshot, historicalYears, rectificationCandidates } = params;
  const al = chart.annualLayer;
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

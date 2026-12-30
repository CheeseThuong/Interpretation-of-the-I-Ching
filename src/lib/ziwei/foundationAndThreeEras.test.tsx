/**
 * Comprehensive Phase 5 Verification Suite:
 * - Lai Nhân Cung across all 10 Heavenly Stems (STRICTLY never Tý or Sửu)
 * - Âm Dương Thuận/Nghịch Lý (all 4 polarity × gender combos), 5 Mệnh–Cục states, Mệnh trên Đất, Mệnh/Thân Chủ residence
 * - Cân Lượng Viên Thiên Cang (51 ranks 21..71 chỉ + exact sum verification on 3+ birth dates)
 * - Tuần – Triệt 4 states (Tuần only, Triệt only, Tuần–Triệt đồng cung, projected/none) + star interaction checks
 * - 144-Cell `12 Đất Vòng Trường Sinh × 12 Cung` Matrix (144 unique non-empty cells; Tật Ách × Mộc Dục vs Phu Thê / Quan Lộc)
 * - Quá Khứ – Hiện Tại – Vị Lai (`buildThreeEraTimeline`) for both young (~25yo) and middle-aged (~45yo) charts
 * - 8-Part Overview + 6-Step Single Palace Reading strict scope isolation (0 hallucinatedStars, 0 Chu Dịch leaks, 0 AI traces)
 * - UI Rendering (`NatalChartGrid`, `ThreeEraTimelineView`) + Vercel Hobby 1-Function Guard
 */

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  CAN_LUONG_51_RANKS,
  CHANG_SHENG_PALACE_MATRIX,
  CHANG_SHENG_STAGES_12,
  HOUR_WEIGHTS_12,
  LUNAR_DAY_WEIGHTS_30,
  LUNAR_MONTH_WEIGHTS_12,
  YEAR_WEIGHTS_60,
  buildDeepPalaceFallbackMarkdown,
  buildFullChartSynthesisFallbackMarkdown,
  buildThreeEraTimeline,
  calculateZiWeiChart,
  computeCanLuongFromBirthParts,
  computeFoundationProfile,
  computePalaceConnections,
  computeTuanTrietAnalysis,
  evaluateElementOnLand,
  evaluateMenhCucRelation,
  getChangShengMatrixCoverageCount,
  getChangShengPalaceMatrixEntry,
  resolveLaiNhanPalace,
  type PalaceKey,
  type ZiWeiChart,
} from './index.js';
import { validateZiWeiOutput } from '../ai/ziweiPrompt.js';
import { NatalChartGrid } from '../../components/ziwei/NatalChartGrid.js';
import { PalaceInspector } from '../../components/ziwei/PalaceInspector.js';
import { ThreeEraTimelineView } from '../../components/ziwei/ThreeEraTimelineView.js';
import { buildZiWeiChartSvg } from '../../utils/export/exportZiWeiPng.js';

const ALL_TWELVE_PALACES: PalaceKey[] = [
  'menh',
  'phu_mau',
  'phuc_duc',
  'dien_trach',
  'quan_loc',
  'no_boc',
  'thien_di',
  'tat_ach',
  'tai_bach',
  'tu_tuc',
  'phu_the',
  'huynh_de',
];

function makeChart(
  year: number,
  month: number,
  day: number,
  hour: number,
  gender: 'male' | 'female' = 'male',
  targetYear = 2026,
): ZiWeiChart {
  return calculateZiWeiChart({
    fullName: `Hồ Sơ ${year}`,
    gender,
    calendarType: 'solar',
    year,
    month,
    day,
    hour,
    minute: 0,
    timeStandard: 'local_clock',
    targetYear,
    targetMonth: 6,
  });
}

describe('Giai đoạn 1–5 — Nền Tảng Bản Mệnh, Lai Nhân Cung, Cân Lượng, Tuần–Triệt, 144 Ô Trường Sinh & 3 Thì', () => {
  it('1. Lai Nhân Cung: verifies ALL 10 Heavenly Stems (1984–1993) match birth year stem and NEVER land on Tý (0) or Sửu (1)', () => {
    const observedStems = new Set<string>();
    for (let yr = 1984; yr <= 1993; yr++) {
      // Mid-year solar date guarantees lunar year === solar year for all 10 stems Giáp..Quý
      const chart = makeChart(yr, 7, 15, 10, yr % 2 === 0 ? 'male' : 'female');
      const ln = resolveLaiNhanPalace(chart);

      observedStems.add(chart.pillars.year.stem);
      expect(ln.stem).toBe(chart.pillars.year.stem);
      expect(ln.branchIdx).toBeGreaterThanOrEqual(2);
      expect(ln.branchIdx).toBeLessThanOrEqual(11);
      expect(ln.branch).not.toBe('Tý');
      expect(ln.branch).not.toBe('Sửu');
      expect(ln.birthYearTransformations).toHaveLength(4);
      expect(['tu_luc', 'tha_luc']).toContain(ln.category);

      // Verify explicit Tý/Sửu exclusion rule: if year stem ALSO appears at Tý or Sửu, Dần or Mão was picked!
      const tyPalace = chart.palaces.find((p) => p.branchIdx === 0)!;
      const suuPalace = chart.palaces.find((p) => p.branchIdx === 1)!;
      if (tyPalace.stem === chart.pillars.year.stem) {
        expect(ln.branch).toBe('Dần');
        expect(ln.branchIdx).toBe(2);
      }
      if (suuPalace.stem === chart.pillars.year.stem) {
        expect(ln.branch).toBe('Mão');
        expect(ln.branchIdx).toBe(3);
      }
    }
    expect(observedStems.size).toBe(10);
  });

  it('2. Âm Dương Thuận/Nghịch Lý (4 combos), 5 Mệnh–Cục states, 5 Element-on-Land states, and Mệnh/Thân Chủ residence', () => {
    const combos = [
      makeChart(1990, 7, 10, 8, 'male'),   // Canh Ngọ -> Dương Nam, Thân Chủ Linh Tinh!
      makeChart(1990, 7, 10, 8, 'female'), // Canh Ngọ -> Dương Nữ
      makeChart(1991, 7, 10, 8, 'male'),   // Tân Mùi -> Âm Nam
      makeChart(1991, 7, 10, 8, 'female'), // Tân Mùi -> Âm Nữ
    ];
    const genderLabels = combos.map((c) => computeFoundationProfile(c).amDuongAnalysis.yinYangGender);
    expect(genderLabels).toEqual(['Dương Nam', 'Dương Nữ', 'Âm Nam', 'Âm Nữ']);

    // Verify Ngọ year birth resolves Thân Chủ === Linh Tinh per specification
    expect(combos[0].thanChu).toBe('Linh Tinh');
    const prof0 = computeFoundationProfile(combos[0]);
    expect(prof0.thanChuDetail.starName).toBe('Linh Tinh');
    expect(ALL_TWELVE_PALACES).toContain(prof0.thanChuDetail.hostPalaceKey);
    expect(ALL_TWELVE_PALACES).toContain(prof0.menhChuDetail.hostPalaceKey);

    // Verify both Thuận Lý and Nghịch Lý occur cleanly across consecutive hours
    const hourA = computeFoundationProfile(makeChart(1990, 7, 10, 8, 'male')).amDuongAnalysis;
    const hourB = computeFoundationProfile(makeChart(1990, 7, 10, 10, 'male')).amDuongAnalysis;
    expect(hourA.isThuanLy).not.toBe(hourB.isThuanLy);
    expect(new Set([hourA.label, hourB.label])).toEqual(
      new Set(['Âm Dương thuận lý', 'Âm Dương nghịch lý']),
    );

    // Verify all 5 Mệnh–Cục states
    expect(evaluateMenhCucRelation('Mộc', 'Thủy').relationKey).toBe('cuc_sinh_menh');
    expect(evaluateMenhCucRelation('Mộc', 'Hỏa').relationKey).toBe('menh_sinh_cuc');
    expect(evaluateMenhCucRelation('Mộc', 'Thổ').relationKey).toBe('menh_khac_cuc');
    expect(evaluateMenhCucRelation('Mộc', 'Kim').relationKey).toBe('cuc_khac_menh');
    expect(evaluateMenhCucRelation('Mộc', 'Mộc').relationKey).toBe('ty_hoa');

    // Verify all 5 Element-on-Land states
    expect(evaluateElementOnLand('Hỏa', 'Mộc', 'Mệnh', 'Giáp Dần').relationKey).toBe('dat_sinh_menh');
    expect(evaluateElementOnLand('Hỏa', 'Hỏa', 'Mệnh', 'Bính Ngọ').relationKey).toBe('ty_hoa');
    expect(evaluateElementOnLand('Hỏa', 'Thổ', 'Mệnh', 'Mậu Tuất').relationKey).toBe('menh_sinh_dat');
    expect(evaluateElementOnLand('Hỏa', 'Kim', 'Mệnh', 'Canh Thân').relationKey).toBe('menh_khac_dat');
    expect(evaluateElementOnLand('Hỏa', 'Thủy', 'Mệnh', 'Nhâm Tý').relationKey).toBe('dat_khac_menh');
  });

  it('3. Cân Lượng Viên Thiên Cang: validates all 60 years, 12 months, 30 days, 12 hours, 51 ranks (21..71 chỉ) & exact sums on 3 dates', () => {
    expect(Object.keys(YEAR_WEIGHTS_60)).toHaveLength(60);
    expect(LUNAR_MONTH_WEIGHTS_12).toHaveLength(12);
    expect(LUNAR_DAY_WEIGHTS_30).toHaveLength(30);
    expect(HOUR_WEIGHTS_12).toHaveLength(12);
    expect(Object.keys(CAN_LUONG_51_RANKS)).toHaveLength(51);

    for (let chi = 21; chi <= 71; chi++) {
      const rank = CAN_LUONG_51_RANKS[chi];
      expect(rank, `Missing rank ${chi}`).toBeDefined();
      expect(rank.classicalPoemVi.length).toBeGreaterThan(20);
      expect(rank.plainMeaningVi.length).toBeGreaterThan(20);
      expect(rank.label).toMatch(/^\d lượng/);
    }

    // Canonical Case 1: Giáp Tý (12) + Tháng 1 (6) + Ngày 1 (5) + Giờ Tý (16) = 39 chỉ (3 lượng 9 chỉ)
    const c1 = computeCanLuongFromBirthParts({
      yearPillarLabel: 'Giáp Tý',
      lunarMonth: 1,
      lunarDay: 1,
      hourBranchIdx: 0,
      hourBranchLabel: 'Tý',
      overallZiWeiScore: 72,
    });
    expect(c1.totalChi).toBe(39);
    expect(c1.label).toBe('3 lượng 9 chỉ');
    expect(Number.isNaN(c1.totalChi)).toBe(false);

    // Canonical Case 2: Nhâm Thân (7) + Tháng 10 (8) + Ngày 15 (10) + Giờ Thìn (9) = 34 chỉ (3 lượng 4 chỉ)
    const c2 = computeCanLuongFromBirthParts({
      yearPillarLabel: 'Nhâm Thân',
      lunarMonth: 10,
      lunarDay: 15,
      hourBranchIdx: 4,
      hourBranchLabel: 'Thìn',
      overallZiWeiScore: 65,
    });
    expect(c2.totalChi).toBe(34);
    expect(c2.label).toBe('3 lượng 4 chỉ');

    // Canonical Case 3: Minimum extreme & Maximum extreme never produce NaN or out-of-range
    const cMin = computeCanLuongFromBirthParts({
      yearPillarLabel: 'Ất Mùi', // 6
      lunarMonth: 5, // 5
      lunarDay: 1, // 5
      hourBranchIdx: 1, // 6 -> total 22 chỉ (2 lượng 2 chỉ)
      hourBranchLabel: 'Sửu',
    });
    expect(cMin.totalChi).toBe(22);
    expect(cMin.label).toBe('2 lượng 2 chỉ');

    const cMax = computeCanLuongFromBirthParts({
      yearPillarLabel: 'Canh Dần', // 9
      lunarMonth: 7, // 9
      lunarDay: 26, // 18
      hourBranchIdx: 0, // 16 -> total 52 chỉ (5 lượng 2 chỉ)
      hourBranchLabel: 'Tý',
    });
    expect(cMax.totalChi).toBe(52);
    expect(cMax.label).toBe('5 lượng 2 chỉ');
  });

  it('4. Tuần – Triệt 4 states (Tuần only, Triệt only, Tuần–Triệt đồng cung, projected/none) & star interaction rules', () => {
    // 1998 Mậu Dần: Tuần at Thân–Dậu (8,9), Triệt at Tý–Sửu (0,1) -> clean separation of Tuần only, Triệt only, projected/none
    const chartSep = makeChart(1998, 6, 15, 10, 'male');
    const ttSep = computeTuanTrietAnalysis(chartSep);
    expect(ttSep.tuanPalaces).toHaveLength(2);
    expect(ttSep.trietPalaces).toHaveLength(2);
    const statusesSep = new Set(Object.values(ttSep.byPalace).map((d) => d.status));
    expect(statusesSep.has('tuan_only')).toBe(true);
    expect(statusesSep.has('triet_only')).toBe(true);
    expect(statusesSep.has('projected_only') || statusesSep.has('none')).toBe(true);

    // Find a birth year with Tuần–Triệt đồng cung (e.g., Giáp Tuất 1994: Tuần at Thân–Dậu [8,9] AND Giáp year Triệt at Thân–Dậu [8,9]!)
    const chartOverlap = makeChart(1994, 7, 15, 10, 'male');
    const ttOverlap = computeTuanTrietAnalysis(chartOverlap);
    expect(ttOverlap.overlapPalaces.length).toBeGreaterThanOrEqual(1);
    const overlapDetail = ttOverlap.byPalace[ttOverlap.overlapPalaces[0].palaceKey];
    expect(overlapDetail.status).toBe('tuan_triet_dong_cung');
    expect(overlapDetail.starInteractions.length).toBeGreaterThan(0);

    // Verify 5-layer palace connections (Tam Hợp, Xung Chiếu, Giáp Cung, Nhị Hợp, Lục Hại, Phi Hóa)
    const conn = computePalaceConnections(chartSep);
    for (const pk of ALL_TWELVE_PALACES) {
      expect(conn[pk].tamHop).toHaveLength(2);
      expect(conn[pk].giapCung).toHaveLength(2);
      expect(conn[pk].xungChieu.palaceKey).not.toBe(pk);
      expect(conn[pk].nhiHop.palaceKey).not.toBe(pk);
      expect(conn[pk].lucHai.palaceKey).not.toBe(pk);
    }
  });

  it('5. 144-Cell Matrix (12 Đất Trường Sinh × 12 Cung): verifies 144 unique non-empty cells & bespoke Tật Ách × Mộc Dục', () => {
    expect(getChangShengMatrixCoverageCount()).toBe(144);
    expect(CHANG_SHENG_STAGES_12).toHaveLength(12);

    const uniqueDetailed = new Set<string>();
    const uniqueTooltips = new Set<string>();

    for (const stage of CHANG_SHENG_STAGES_12) {
      for (const pk of ALL_TWELVE_PALACES) {
        const cell = CHANG_SHENG_PALACE_MATRIX[stage][pk];
        expect(cell, `Missing cell ${stage} x ${pk}`).toBeDefined();
        expect(cell.shortTooltip.length).toBeGreaterThan(30);
        expect(cell.detailedMeaning.length).toBeGreaterThan(70);
        expect(cell.practicalAdvice.length).toBeGreaterThan(25);
        uniqueDetailed.add(cell.detailedMeaning);
        uniqueTooltips.add(cell.shortTooltip);
      }
    }

    // All 144 cells must be genuinely bespoke, zero shared copy-paste boilerplate
    expect(uniqueDetailed.size).toBe(144);
    expect(uniqueTooltips.size).toBe(144);

    // Verify Tật Ách × Mộc Dục vs Phu Thê × Mộc Dục vs Quan Lộc × Mộc Dục
    const tatMocDuc = getChangShengPalaceMatrixEntry('Mộc Dục', 'tat_ach');
    const phuTheMocDuc = getChangShengPalaceMatrixEntry('Mộc Dục', 'phu_the');
    const quanLocMocDuc = getChangShengPalaceMatrixEntry('Mộc Dục', 'quan_loc');

    expect(tatMocDuc.detailedMeaning).toMatch(/da liễu|dị ứng|bài tiết|nội tiết/i);
    expect(tatMocDuc.detailedMeaning).not.toBe(phuTheMocDuc.detailedMeaning);
    expect(tatMocDuc.detailedMeaning).not.toBe(quanLocMocDuc.detailedMeaning);
    expect(phuTheMocDuc.detailedMeaning).toMatch(/lãng mạn|ngoại hình|cảm xúc/i);
    expect(quanLocMocDuc.detailedMeaning).toMatch(/sự nghiệp|thẩm mỹ|sáng tạo|nghề/i);

    // Verify Tật Ách × Bệnh / Tuyệt / Tử are distinct, and Điền Trạch × Mộ mentions kho tài sản / thanh khoản
    const tatBenh = getChangShengPalaceMatrixEntry('Bệnh', 'tat_ach');
    const tatTuyet = getChangShengPalaceMatrixEntry('Tuyệt', 'tat_ach');
    const tatTu = getChangShengPalaceMatrixEntry('Tử', 'tat_ach');
    expect(new Set([tatBenh.detailedMeaning, tatTuyet.detailedMeaning, tatTu.detailedMeaning]).size).toBe(3);

    const dienMo = getChangShengPalaceMatrixEntry('Mộ', 'dien_trach');
    expect(dienMo.detailedMeaning).toMatch(/kho|kín đáo|thanh khoản/i);
  });

  it('6. Quá Khứ – Hiện Tại – Vị Lai (`buildThreeEraTimeline`): non-empty 3 eras for BOTH young (~25yo) and middle-aged (~45yo) natives', () => {
    const youngChart = makeChart(2001, 6, 10, 6, 'male', 2026);   // 26 tuổi mụ
    const midAgeChart = makeChart(1981, 8, 20, 14, 'female', 2026); // 46 tuổi mụ

    for (const chart of [youngChart, midAgeChart]) {
      const report = buildThreeEraTimeline(chart, 2026);
      expect(report.currentYear).toBe(2026);
      expect(report.pastEras.pastMajorPeriods.length).toBeGreaterThan(0);
      expect(report.pastEras.recentYears.length).toBeGreaterThan(0);
      expect(report.pastEras.standoutVerificationYears.length).toBeGreaterThan(0);
      expect(report.presentEra.year).toBe(2026);
      expect(report.presentEra.focusSummaryVi.length).toBeGreaterThan(50);
      expect(report.futureEras.upcomingYears.length).toBeGreaterThanOrEqual(5);
      expect(report.futureEras.topOpportunityYears.length).toBeGreaterThan(0);
      expect(report.futureEras.topCautionYears.length).toBeGreaterThan(0);
      expect(report.futureEras.lateLifeOutlook.summaryVi.length).toBeGreaterThan(50);

      // Strict temporal ordering: all past years < currentYear, all future years > currentYear
      for (const y of report.pastEras.recentYears) {
        expect(y.year).toBeLessThan(2026);
      }
      for (const y of report.futureEras.upcomingYears) {
        expect(y.year).toBeGreaterThan(2026);
      }
    }
  });

  it('7. System Guards + UI Rendering: 0 hallucinatedStars across 12 palaces, 0 Chu Dịch/AI leaks, Lai Nhan & Can Luong UI, 1 Vercel function', () => {
    const chart = makeChart(1994, 7, 15, 10, 'male', 2026);

    // 7A. Verify 8-part Overview + 6-step Palace Deep across ALL 12 palaces
    const overviewMd = buildFullChartSynthesisFallbackMarkdown(chart);
    expect(overviewMd).toContain('## 1. Khung Nền Bản Mệnh');
    expect(overviewMd).toContain('## 3. Lai Nhân Cung');
    expect(overviewMd).toContain('## 4. Cân Lượng');
    expect(overviewMd).toContain('## 5. Bức Tranh Tuần – Triệt Toàn Bàn');
    expect(overviewMd).toContain('## 7. Luận Giải Quá Khứ – Hiện Tại – Vị Lai');
    expect(overviewMd).toContain('## 8. Định Hướng Tổng Thể');
    expect(overviewMd).not.toMatch(/Quẻ\s+\d+|Thủy Phong Tỉnh|Tarot|snake_case|\(\)|Qwen|OpenRouter|LLM|RAG/i);

    for (const pk of ALL_TWELVE_PALACES) {
      const md = buildDeepPalaceFallbackMarkdown(chart, pk);
      const val = validateZiWeiOutput(md, chart, { mode: 'palace_deep', palaceKey: pk });
      expect(val.hallucinatedStars, `Palace ${pk} hallucinated stars`).toEqual([]);
      expect(val.missingSections, `Palace ${pk} missing sections`).toEqual([]);
      expect(md).not.toMatch(/Quẻ\s+\d+|Thủy Phong Tỉnh|Tarot|\(\)|Qwen|OpenRouter|\bLLM\b|\bRAG\b/i);
    }

    // 7B. Render NatalChartGrid: check LAI NHÂN badge, Cân Lượng trigger, Mệnh trên Đất, TUẦN·TRIỆT & 144-cell ChangSheng tooltip
    const gridHtml = renderToStaticMarkup(
      <NatalChartGrid
        chart={chart}
        selectedPalaceKey="menh"
        onSelectPalace={() => {}}
        options={{
          showLinks: true,
          showMinorStars: true,
          showSixHarmony: false,
          showFlanking: false,
          showAnnualLayer: true,
        }}
      />,
    );
    expect(gridHtml).toContain('LAI NHÂN');
    expect(gridHtml).toContain('Cân Lượng:');
    expect(gridHtml).toContain('Mệnh trên Đất:');
    expect(gridHtml).toContain('Lai Nhân:');
    expect(gridHtml).not.toMatch(/Qwen|OpenRouter|\bLLM\b|\bRAG\b/i);

    // 7C. Render PalaceInspector on Lai Nhân Cung: check LAI NHÂN CUNG badge & Tuần–Triệt 5-layer card
    const lnKey = resolveLaiNhanPalace(chart).palaceKey;
    const inspectorHtml = renderToStaticMarkup(
      <PalaceInspector
        chart={chart}
        selectedPalaceKey={lnKey}
        onSelectPalace={() => {}}
      />,
    );
    expect(inspectorHtml).toContain('LAI NHÂN CUNG');
    expect(inspectorHtml).toContain('Tuần – Triệt &amp; Liên Kết 5 Lớp');
    expect(inspectorHtml).toContain('Bản Mệnh trên Đất:');

    // 7D. Render ThreeEraTimelineView: check all 3 eras, foundation banner & clickable future years
    const eraHtml = renderToStaticMarkup(
      <ThreeEraTimelineView chart={chart} onSelectYear={() => {}} />,
    );
    expect(eraHtml).toContain('Quá Khứ (Nghiệm Lý)');
    expect(eraHtml).toContain('Hiện Tại · Năm 2026');
    expect(eraHtml).toContain('Vị Lai (10 Năm &amp; Hậu Vận)');
    expect(eraHtml).toContain('Lai Nhân Cung');
    expect(eraHtml).toContain('Cân Lượng Viên Thiên Cang');
    expect(eraHtml).toMatch(/2027 · \d+đ/);
    expect(eraHtml).not.toMatch(/Qwen|OpenRouter|\bLLM\b|\bRAG\b/i);

    // 7E. Verify PNG Export SVG builder stays 100% clean (no var(-- CSS tokens)
    const svg = buildZiWeiChartSvg(chart);
    expect(svg).toContain('<svg');
    expect(svg).not.toContain('var(--');

    // 7F. Strictly 1 top-level Vercel Serverless Function (`api/index.ts`)
    const apiDir = resolve(process.cwd(), 'api');
    const topLevelFiles = readdirSync(apiDir).filter(
      (f) => /\.(ts|js|mjs|cjs)$/.test(f) && !f.startsWith('_'),
    );
    expect(topLevelFiles).toEqual(['index.ts']);
  });
});

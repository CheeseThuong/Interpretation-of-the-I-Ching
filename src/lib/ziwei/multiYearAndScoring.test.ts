import { describe, expect, it } from 'vitest';
import {
  calculateZiWeiChart,
  clearMultiYearCache,
  computeDailyTemporalLayer,
  computeDecadeLifecycleForecast,
  computeFourLayerTransformations,
  computeMultiYearForecast,
  computeTemporalSnapshot,
  getLifespanYearBounds,
  getMultiYearCacheStats,
  getOrComputeYearChart,
  scoreAllPalaces,
  scoreOverallChart,
  type PlacedStar,
  type ZiWeiChart,
} from './index.js';

describe('Phase 1 & 2 — Multi-Year Temporal Engine & Deterministic Scoring Engine', () => {
  // Canonical test chart (2001 Tân Tỵ · Âm Nam · Cục 3 -> Đại Vận 23–32, 33–42 -> transition at 2033!)
  const baseChart = calculateZiWeiChart({
    fullName: 'Đương Số Tân Tỵ',
    gender: 'male',
    calendarType: 'lunar',
    year: 2001,
    month: 1,
    day: 7,
    hour: 21,
    minute: 0,
    timeStandard: 'local_clock',
    targetYear: 2026,
    targetMonth: 6,
  });

  it('computes accurate Multi-Year layers across 6 distinct years (2024, 2026, 2027, 2028, 2032, 2033 Đại Vận transition)', () => {
    clearMultiYearCache();

    const cases: Array<{
      year: number;
      expectedCanChi: string;
      expectedLunarAge: number;
      expectedMonth1CanChi: string;
      expectedMajorStart: number;
    }> = [
      { year: 2024, expectedCanChi: 'Giáp Thìn', expectedLunarAge: 24, expectedMonth1CanChi: 'Bính Dần', expectedMajorStart: 23 },
      { year: 2026, expectedCanChi: 'Bính Ngọ', expectedLunarAge: 26, expectedMonth1CanChi: 'Canh Dần', expectedMajorStart: 23 },
      { year: 2027, expectedCanChi: 'Đinh Mùi', expectedLunarAge: 27, expectedMonth1CanChi: 'Nhâm Dần', expectedMajorStart: 23 },
      { year: 2028, expectedCanChi: 'Mậu Thân', expectedLunarAge: 28, expectedMonth1CanChi: 'Giáp Dần', expectedMajorStart: 23 },
      { year: 2032, expectedCanChi: 'Nhâm Tý', expectedLunarAge: 32, expectedMonth1CanChi: 'Nhâm Dần', expectedMajorStart: 23 },
      // Transition to the next Đại Vận (33–42) in 2033!
      { year: 2033, expectedCanChi: 'Quý Sửu', expectedLunarAge: 33, expectedMonth1CanChi: 'Giáp Dần', expectedMajorStart: 33 },
    ];

    let majorPalace2032 = '';
    let majorPalace2033 = '';

    for (const c of cases) {
      const yearChart = getOrComputeYearChart(baseChart, c.year, 1);
      expect(yearChart.annualLayer.targetYear).toBe(c.year);
      expect(yearChart.annualLayer.yearPillar.label).toBe(c.expectedCanChi);
      expect(yearChart.annualLayer.lunarAge).toBe(c.expectedLunarAge);
      expect(yearChart.annualLayer.activeMajorPeriod?.startAge).toBe(c.expectedMajorStart);

      // Verify Ngũ Hổ Độn Month 1 Can Chi
      expect(yearChart.annualLayer.viewLunarMonthPillar.label).toBe(c.expectedMonth1CanChi);

      // Verify 12 rotated ĐV., LN., TV., LNg. palace labels exist
      const dvNames = new Set(yearChart.palaces.map((p) => p.layeredMeta.majorPeriodPalaceName));
      const lnNames = new Set(yearChart.palaces.map((p) => p.layeredMeta.annualPalaceName));
      const tvNames = new Set(yearChart.palaces.map((p) => p.layeredMeta.minorLimitPalaceName));
      const lngNames = new Set(yearChart.palaces.map((p) => p.layeredMeta.monthlyPalaceName));
      expect(dvNames.size).toBe(12);
      expect(lnNames.size).toBe(12);
      expect(tvNames.size).toBe(12);
      expect(lngNames.size).toBe(12);

      // Verify 20+ Annual Stars & 4-Layer Tứ Hóa
      const snap = computeTemporalSnapshot(yearChart, c.year, 1, 15);
      expect((yearChart.deepAnalytics?.annualStars ?? []).length).toBeGreaterThanOrEqual(20);
      expect((snap.fourLayerTransformations?.entries ?? []).length).toBeGreaterThanOrEqual(12);
      expect(snap.dailyLayer).toBeDefined();
      expect(snap.dailyLayer?.lunarDay).toBe(15);

      if (c.year === 2032) majorPalace2032 = yearChart.annualLayer.activeMajorPeriod?.palaceName ?? '';
      if (c.year === 2033) majorPalace2033 = yearChart.annualLayer.activeMajorPeriod?.palaceName ?? '';
    }

    // Active Đại Vận palace MUST shift across the 2032 -> 2033 boundary
    expect(majorPalace2032).not.toBe('');
    expect(majorPalace2033).not.toBe('');
    expect(majorPalace2033).not.toBe(majorPalace2032);

    // LRU Cache hit returns exact cached reference on repeated query
    const cached1 = getOrComputeYearChart(baseChart, 2028, 1);
    const cached2 = getOrComputeYearChart(baseChart, 2028, 1);
    expect(cached1).toBe(cached2);
    expect(getMultiYearCacheStats().yearCharts).toBeGreaterThanOrEqual(5);

    // Lifespan bounds cover birthYear -> +100 years (clamped to 2100)
    const bounds = getLifespanYearBounds(baseChart);
    expect(bounds.minYear).toBe(2001);
    expect(bounds.maxYear).toBe(2100);
  });

  it('computes Lưu Nhật (Daily Layer) and 4-layer Tứ Hóa cleanly for arbitrary dates', () => {
    const dayLayer = computeDailyTemporalLayer(baseChart, 2028, 8, 15);
    expect(dayLayer.year).toBe(2028);
    expect(dayLayer.lunarMonth).toBe(8);
    expect(dayLayer.lunarDay).toBe(15);
    expect(dayLayer.dayPillar.label.split(' ')).toHaveLength(2);
    expect(dayLayer.palaceName).toBeTruthy();

    const fourLayer = computeFourLayerTransformations(baseChart, 2028, 8);
    const layersPresent = new Set(fourLayer.entries.map((e) => e.layer));
    expect(layersPresent.has('natal')).toBe(true);
    expect(layersPresent.has('major_period')).toBe(true);
    expect(layersPresent.has('annual')).toBe(true);
    expect(layersPresent.has('monthly')).toBe(true);
  });

  it('computes 10-year MultiYearForecast (detecting Đại Vận transition) and 10-Decade Lifecycle Forecast', () => {
    const forecast = computeMultiYearForecast(baseChart, 2026, 10);
    expect(forecast.startYear).toBe(2026);
    expect(forecast.endYear).toBe(2035);
    expect(forecast.years).toHaveLength(10);

    for (const pt of forecast.years) {
      expect(pt.overallScore).toBeGreaterThanOrEqual(0);
      expect(pt.overallScore).toBeLessThanOrEqual(100);
      expect(pt.axisScores.career).toBeGreaterThanOrEqual(0);
      expect(pt.axisScores.career).toBeLessThanOrEqual(100);
      expect(pt.axisScores.finance).toBeGreaterThanOrEqual(0);
      expect(pt.axisScores.finance).toBeLessThanOrEqual(100);
      expect(pt.axisScores.love).toBeGreaterThanOrEqual(0);
      expect(pt.axisScores.love).toBeLessThanOrEqual(100);
      expect(pt.axisScores.health).toBeGreaterThanOrEqual(0);
      expect(pt.axisScores.health).toBeLessThanOrEqual(100);
      expect(pt.annualStarsCount).toBeGreaterThanOrEqual(20);
    }

    // 2033 is age 33 -> MUST be flagged as a Đại Vận transition year!
    expect(forecast.transitionYears.some((y) => y.year === 2033)).toBe(true);
    expect(forecast.peakYear.overallScore).toBeGreaterThanOrEqual(forecast.cautionYear.overallScore);

    const decades = computeDecadeLifecycleForecast(baseChart);
    expect(decades).toHaveLength(10);
    for (const d of decades) {
      expect(d.score).toBeGreaterThanOrEqual(0);
      expect(d.score).toBeLessThanOrEqual(100);
      expect(d.endAge).toBe(d.startAge + 9);
    }
    expect(decades.filter((d) => d.isCurrentDecade)).toHaveLength(1);
  });

  it('scores all 12 palaces (0–100, 5 weighted layers, Top 2 Best / Bottom 2 Caution) with strict monotonicity', () => {
    const report = scoreAllPalaces(baseChart);
    expect(report.ranked).toHaveLength(12);
    expect(report.bestPalaces).toHaveLength(2);
    expect(report.worstPalaces).toHaveLength(2);

    for (let i = 0; i < report.ranked.length; i++) {
      const p = report.ranked[i];
      expect(p.score).toBeGreaterThanOrEqual(0);
      expect(p.score).toBeLessThanOrEqual(100);
      expect(p.rank).toBe(i + 1);
      expect(p.layers).toHaveLength(5);
      const totalWeight = p.layers.reduce((sum, l) => sum + l.weightPercent, 0);
      expect(totalWeight).toBe(100);
      expect(p.shortAdvice.length).toBeGreaterThan(15);
      if (i > 0) {
        expect(report.ranked[i - 1].score).toBeGreaterThanOrEqual(p.score);
      }
    }

    expect(report.bestPalaces[0].palaceKey).toBe(report.ranked[0].palaceKey);
    expect(report.worstPalaces[0].palaceKey).toBe(report.ranked[11].palaceKey);

    // Monotonicity check: adding Lục Cát + Lộc Tồn strictly raises score; adding Lục Sát strictly lowers score
    const targetKey = 'quan_loc' as const;
    const baseScore = report.byPalace[targetKey].score;

    const cloneWithExtraStars = (extra: PlacedStar[]): ZiWeiChart => ({
      ...baseChart,
      deepAnalytics: undefined,
      palaces: baseChart.palaces.map((p) =>
        p.palaceKey === targetKey ? { ...p, stars: [...p.stars, ...extra] } : p,
      ),
    });

    const catStars: PlacedStar[] = [
      { id: 't_tp', registryId: 'ta_phu', name: 'Tả Phụ', category: 'luc_cat', nature: 'cat', element: 'Thổ', brightness: 'M', temporalLayer: 'natal', ruleId: 'TEST_CAT', transformations: [] },
      { id: 't_hb', registryId: 'huu_bat', name: 'Hữu Bật', category: 'luc_cat', nature: 'cat', element: 'Thủy', brightness: 'M', temporalLayer: 'natal', ruleId: 'TEST_CAT', transformations: [] },
      { id: 't_tk', registryId: 'thien_khoi', name: 'Thiên Khôi', category: 'luc_cat', nature: 'cat', element: 'Hỏa', brightness: 'M', temporalLayer: 'natal', ruleId: 'TEST_CAT', transformations: [] },
      { id: 't_lt', registryId: 'loc_ton', name: 'Lộc Tồn', category: 'phu_tinh', nature: 'cat', element: 'Thổ', brightness: 'M', temporalLayer: 'natal', ruleId: 'TEST_CAT', transformations: [] },
    ];
    const satStars: PlacedStar[] = [
      { id: 't_dk', registryId: 'dia_khong', name: 'Địa Không', category: 'luc_sat', nature: 'hung', element: 'Hỏa', brightness: 'H', temporalLayer: 'natal', ruleId: 'TEST_SAT', transformations: [] },
      { id: 't_dk2', registryId: 'dia_kiep', name: 'Địa Kiếp', category: 'luc_sat', nature: 'hung', element: 'Hỏa', brightness: 'H', temporalLayer: 'natal', ruleId: 'TEST_SAT', transformations: [] },
      { id: 't_kd', registryId: 'kinh_duong', name: 'Kình Dương', category: 'luc_sat', nature: 'hung', element: 'Kim', brightness: 'H', temporalLayer: 'natal', ruleId: 'TEST_SAT', transformations: [] },
      { id: 't_dl', registryId: 'da_la', name: 'Đà La', category: 'luc_sat', nature: 'hung', element: 'Kim', brightness: 'H', temporalLayer: 'natal', ruleId: 'TEST_SAT', transformations: [] },
    ];

    const boostedScore = scoreAllPalaces(cloneWithExtraStars(catStars)).byPalace[targetKey].score;
    const penalizedScore = scoreAllPalaces(cloneWithExtraStars(satStars)).byPalace[targetKey].score;

    expect(boostedScore).toBeGreaterThan(baseScore);
    expect(penalizedScore).toBeLessThan(baseScore);
  });

  it('scores overall chart across 5 weighted pillars (25/20/20/20/15%) matching overallScore', () => {
    const overall = scoreOverallChart(baseChart);
    expect(overall.overallScore).toBeGreaterThanOrEqual(0);
    expect(overall.overallScore).toBeLessThanOrEqual(100);
    expect(overall.pillars).toHaveLength(5);

    const weightSum = overall.pillars.reduce((acc, p) => acc + p.weightPercent, 0);
    expect(weightSum).toBe(100);
    expect(overall.pillars.map((p) => p.weightPercent)).toEqual([25, 20, 20, 20, 15]);

    const recomputedBase = Math.round(
      overall.pillars.reduce((acc, p) => acc + (p.score * p.weightPercent) / 100, 0),
    );
    expect(Math.abs(overall.basePillarScore - recomputedBase)).toBeLessThanOrEqual(1);
    expect(overall.overallScore).toBe(
      Math.max(0, Math.min(100, overall.basePillarScore + overall.patternAdjustment)),
    );

    expect(overall.top3Strengths).toHaveLength(3);
    expect(overall.top3Watchouts).toHaveLength(3);
    expect(overall.menhThanBalance.thanPalaceName).toBe(baseChart.thanCuPalaceName);
  });
});

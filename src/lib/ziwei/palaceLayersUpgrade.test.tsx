/**
 * Comprehensive Verification Suite for the 12-Layer Palace Upgrade:
 * - Phase 1: 12 Zodiacs + Branch Groups (Tứ Sinh / Tứ Vượng / Tứ Mộ), 12 Vòng Trường Sinh energy groups,
 *            Ngũ Hổ Độn Lunar Month Stem-Branch (all 5 year-stem pairs + 2026 Bính Ngọ),
 *            12 rotated palaces for Đại Vận, Lưu Niên, Tiểu Vận (`isCurrentMinorLimit`), Lưu Nguyệt,
 *            bidirectional 12×4 Phi Hóa (`palaceFlyingStars` & `incomingFlyingStars`), and `layeredPalaceSummary`.
 * - Phase 2: `NatalChartGrid` temporal/layer controls, deduplicated Tứ Hóa badges, zero `[L.Khoa]` raw text.
 * - Phase 3: `PalaceInspector` "Hồ Sơ Định Vị & Vận Hạn Của Cung" 7-section block & `buildZiWeiChartSvg` PNG export.
 * - Phase 4: RAG, LLM contexts, deep fallback & Q&A integration with 0 `hallucinatedStars` across all 12 palaces.
 * - Constraint: Strictly 1 Vercel Serverless Function (`api/index.ts`).
 */

import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BRANCHES, type BranchName } from '../calendar/index.js';
import {
  BRANCH_ZODIAC_META,
  CHANG_SHENG_ENERGY_META,
  PALACE_SEQUENCE,
  STARS_REGISTRY,
  buildDeepPalaceFallbackMarkdown,
  buildFullChartSynthesisFallbackMarkdown,
  buildStructuredQaFallbackMarkdown,
  buildTargetedZiWeiQaContext,
  calculateZiWeiChart,
  computeLunarMonthPillar,
  computePalaceLayeredMetadata,
  computeTemporalSnapshot,
  describeZodiacChangShengSynergy,
  getBranchZodiacInfo,
  getChangShengStageInfo,
  getLunarMonthPillarForYear,
  queryZiWeiDeepRag,
  type PalaceKey,
  type ZiWeiChartInput,
} from './index.js';
import { buildChartOverviewContext, buildPalaceDeepContext } from '../ai/ziweiContextBuilder.js';
import { validateZiWeiOutput } from '../ai/ziweiPrompt.js';
import { NatalChartGrid, partitionPalaceStarsForDisplay } from '../../components/ziwei/NatalChartGrid.js';
import { PalaceInspector } from '../../components/ziwei/PalaceInspector.js';
import { buildZiWeiChartSvg } from '../../utils/export/exportZiWeiPng.js';

const ALL_TWELVE_PALACE_KEYS: readonly PalaceKey[] = PALACE_SEQUENCE.map((p) => p.key);

const SAMPLE_MALE_INPUT: ZiWeiChartInput = {
  fullName: 'Kiểm Định 12 Lớp Cung',
  gender: 'male',
  calendarType: 'solar',
  year: 1998,
  month: 10,
  day: 12,
  hour: 10,
  minute: 30,
  timeStandard: 'local_clock',
  targetYear: 2026,
  targetMonth: 10,
};

const SAMPLE_FEMALE_INPUT: ZiWeiChartInput = {
  fullName: 'Kiểm Định Nữ Mệnh',
  gender: 'female',
  calendarType: 'solar',
  year: 1995,
  month: 4,
  day: 18,
  hour: 15,
  minute: 0,
  timeStandard: 'local_clock',
  targetYear: 2026,
  targetMonth: 7,
};

describe('Giai đoạn 1 — Core Engine 12 Lớp Thông Tin cho Từng Cung', () => {
  it('maps all 12 Earthly Branches accurately to 12 Zodiac animals, directions, and Tứ Sinh / Tứ Vượng / Tứ Mộ groups', () => {
    const expected: Record<
      BranchName,
      { animal: string; direction: string; group: 'Tứ Sinh' | 'Tứ Vượng' | 'Tứ Mộ'; role: string }
    > = {
      'Tý': { animal: 'Chuột', direction: 'Bắc', group: 'Tứ Vượng', role: 'Đào Hoa' },
      'Sửu': { animal: 'Trâu', direction: 'Đông Bắc', group: 'Tứ Mộ', role: 'Kho tàng' },
      'Dần': { animal: 'Hổ', direction: 'Đông Bắc', group: 'Tứ Sinh', role: 'Dịch Mã' },
      'Mão': { animal: 'Mèo', direction: 'Đông', group: 'Tứ Vượng', role: 'Đào Hoa' },
      'Thìn': { animal: 'Rồng', direction: 'Đông Nam', group: 'Tứ Mộ', role: 'Kho tàng' },
      'Tỵ': { animal: 'Rắn', direction: 'Đông Nam', group: 'Tứ Sinh', role: 'Dịch Mã' },
      'Ngọ': { animal: 'Ngựa', direction: 'Nam', group: 'Tứ Vượng', role: 'Đào Hoa' },
      'Mùi': { animal: 'Dê', direction: 'Tây Nam', group: 'Tứ Mộ', role: 'Kho tàng' },
      'Thân': { animal: 'Khỉ', direction: 'Tây Nam', group: 'Tứ Sinh', role: 'Dịch Mã' },
      'Dậu': { animal: 'Gà', direction: 'Tây', group: 'Tứ Vượng', role: 'Đào Hoa' },
      'Tuất': { animal: 'Chó', direction: 'Tây Bắc', group: 'Tứ Mộ', role: 'Kho tàng' },
      'Hợi': { animal: 'Lợn', direction: 'Tây Bắc', group: 'Tứ Sinh', role: 'Dịch Mã' },
    };

    for (const branch of BRANCHES) {
      const info = getBranchZodiacInfo(branch);
      expect(info).toEqual(BRANCH_ZODIAC_META[branch]);
      expect(info.animal).toBe(expected[branch].animal);
      expect(info.direction).toBe(expected[branch].direction);
      expect(info.branchGroup).toBe(expected[branch].group);
      expect(info.branchGroupRole).toBe(expected[branch].role);
      expect(info.zodiacLabel).toBe(`${branch} (${expected[branch].animal})`);
    }

    // Verify all 12 Vòng Trường Sinh stages have valid energy groups and contextualized meanings
    const all12Stages = Object.keys(CHANG_SHENG_ENERGY_META);
    expect(all12Stages).toHaveLength(12);
    for (const stage of all12Stages) {
      const detail = getChangShengStageInfo(stage, 'dien_trach');
      expect(['Khởi sinh', 'Thịnh vượng', 'Thu liễm', 'Chuyển hóa']).toContain(detail.energyGroup);
      expect(detail.shortTooltip.length).toBeGreaterThan(10);
      expect(detail.palaceInterpretation.length).toBeGreaterThan(15);
    }
  });

  it('computes exact Ngũ Hổ Độn Lunar Month Stem-Branch for all 5 Heavenly Stem pairs and verifies 2026 Bính Ngọ', () => {
    // 5 pairs of year stems -> Month 1 (Dần) & Month 12 (Sửu)
    const pairExpectations: Array<{
      stemIndices: [number, number];
      month1: string;
      month7: string;
      month10: string;
      month12: string;
    }> = [
      { stemIndices: [0, 5], month1: 'Bính Dần', month7: 'Nhâm Thân', month10: 'Ất Hợi', month12: 'Đinh Sửu' }, // Giáp / Kỷ
      { stemIndices: [1, 6], month1: 'Mậu Dần', month7: 'Giáp Thân', month10: 'Đinh Hợi', month12: 'Kỷ Sửu' }, // Ất / Canh
      { stemIndices: [2, 7], month1: 'Canh Dần', month7: 'Bính Thân', month10: 'Kỷ Hợi', month12: 'Tân Sửu' }, // Bính / Tân
      { stemIndices: [3, 8], month1: 'Nhâm Dần', month7: 'Mậu Thân', month10: 'Tân Hợi', month12: 'Quý Sửu' }, // Đinh / Nhâm
      { stemIndices: [4, 9], month1: 'Giáp Dần', month7: 'Canh Thân', month10: 'Quý Hợi', month12: 'Ất Sửu' }, // Mậu / Quý
    ];

    for (const pair of pairExpectations) {
      for (const stemIdx of pair.stemIndices) {
        expect(computeLunarMonthPillar(stemIdx, 1).label).toBe(pair.month1);
        expect(computeLunarMonthPillar(stemIdx, 7).label).toBe(pair.month7);
        expect(computeLunarMonthPillar(stemIdx, 10).label).toBe(pair.month10);
        expect(computeLunarMonthPillar(stemIdx, 12).label).toBe(pair.month12);
      }
    }

    // Explicit verification for 2026 Bính Ngọ
    expect(getLunarMonthPillarForYear(2026, 1).label).toBe('Canh Dần');
    expect(getLunarMonthPillarForYear(2026, 7).label).toBe('Bính Thân');
    expect(getLunarMonthPillarForYear(2026, 10).label).toBe('Kỷ Hợi');
    expect(getLunarMonthPillarForYear(2026, 12).label).toBe('Tân Sửu');

    // Verify all 12 months progress Dần -> Mão -> ... -> Sửu
    const expectedBranches: BranchName[] = [
      'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi',
      'Thân', 'Dậu', 'Tuất', 'Hợi', 'Tý', 'Sửu',
    ];
    for (let m = 1; m <= 12; m++) {
      expect(getLunarMonthPillarForYear(2026, m).branch).toBe(expectedBranches[m - 1]);
    }
  });

  it('places all 12 rotated Đại Vận, Lưu Niên, Tiểu Vận (`isCurrentMinorLimit`), and Lưu Nguyệt palaces accurately for both genders', () => {
    for (const input of [SAMPLE_MALE_INPUT, SAMPLE_FEMALE_INPUT]) {
      const chart = calculateZiWeiChart(input);
      const expectedYearBranch = chart.annualLayer.yearPillar.branch;
      const expectedMonth = input.targetMonth!;

      expect(chart.annualLayer.targetLunarMonth).toBe(expectedMonth);
      expect(chart.annualLayer.viewLunarMonthPillar.label).toBe(
        getLunarMonthPillarForYear(input.targetYear!, expectedMonth).label,
      );

      // Exactly 1 active Đại Vận, 1 Lưu Niên Mệnh (Lưu Thái Tuế), 1 Tiểu Vận hiện hành, 1 Tháng xem hạn
      const activeDv = chart.palaces.filter((p) => p.layeredMeta.isCurrentMajorPeriod);
      const activeLn = chart.palaces.filter((p) => p.layeredMeta.isAnnualNatalPalace);
      const activeTv = chart.palaces.filter((p) => p.layeredMeta.isCurrentMinorLimit);
      const activeLNg = chart.palaces.filter((p) => p.layeredMeta.isSelectedLunarMonth);

      expect(activeDv).toHaveLength(1);
      expect(activeLn).toHaveLength(1);
      expect(activeTv).toHaveLength(1);
      expect(activeLNg).toHaveLength(1);

      expect(activeDv[0].layeredMeta.majorPeriodPalaceName).toBe('ĐV. Mệnh');
      expect(activeLn[0].layeredMeta.annualPalaceName).toBe('LN. Mệnh');
      expect(activeLn[0].branch).toBe(expectedYearBranch);
      expect(activeTv[0].layeredMeta.minorLimitBranch).toBe(expectedYearBranch);
      expect(activeTv[0].layeredMeta.minorLimitPalaceName).toBe('TV. Mệnh');
      expect(activeLNg[0].layeredMeta.lunarMonthNumber).toBe(expectedMonth);
      expect(activeLNg[0].layeredMeta.monthlyPalaceName).toBe('LNg. Mệnh');

      // All 12 rotated names are complete permutations of PALACE_SEQUENCE
      const dvNames = new Set(chart.palaces.map((p) => p.layeredMeta.majorPeriodPalaceName));
      const lnNames = new Set(chart.palaces.map((p) => p.layeredMeta.annualPalaceName));
      const tvNames = new Set(chart.palaces.map((p) => p.layeredMeta.minorLimitPalaceName));
      const lngNames = new Set(chart.palaces.map((p) => p.layeredMeta.monthlyPalaceName));
      const monthNums = new Set(chart.palaces.map((p) => p.layeredMeta.lunarMonthNumber));

      expect(dvNames.size).toBe(12);
      expect(lnNames.size).toBe(12);
      expect(tvNames.size).toBe(12);
      expect(lngNames.size).toBe(12);
      expect(monthNums.size).toBe(12);

      // Verify exact counter-clockwise placement formula on every palace
      for (const p of chart.palaces) {
        const lm = p.layeredMeta;
        expect(lm.lunarMonthStemBranch).toBe(
          getLunarMonthPillarForYear(input.targetYear!, lm.lunarMonthNumber).label,
        );
        expect(lm.layeredPalaceSummary).toContain(`Bản mệnh: ${p.palaceName}`);
        expect(lm.layeredPalaceSummary).toContain(`Đại Vận: ${lm.majorPeriodPalaceName}`);
        expect(lm.layeredPalaceSummary).toContain(`Lưu Niên ${input.targetYear}: ${lm.annualPalaceName}`);
        expect(lm.layeredPalaceSummary).toContain(`Tiểu Vận: ${lm.minorLimitPalaceName}`);
        expect(lm.layeredPalaceSummary).toContain(`Lưu Nguyệt: Tháng ${lm.lunarMonthNumber} (${lm.lunarMonthStemBranch})`);
      }

      // Dynamic recomputation via temporalEngine matches fresh calculation
      const recomputed = computePalaceLayeredMetadata(chart, 2027, 3);
      const snap = computeTemporalSnapshot(chart, 2027, 3);
      expect(snap.viewLunarMonth).toBe(3);
      expect(snap.viewLunarMonthPillar.label).toBe(getLunarMonthPillarForYear(2027, 3).label);
      expect(recomputed.menh.viewYear).toBe(2027);
      expect(recomputed.menh.viewLunarMonth).toBe(3);
      expect(snap.palaceLayers.menh).toEqual(recomputed.menh);
    }
  });

  it('computes bidirectional 12×4 Phi Hóa (`palaceFlyingStars` & `incomingFlyingStars`) with exact inverse consistency', () => {
    const chart = calculateZiWeiChart(SAMPLE_MALE_INPUT);
    const palaceByKey = new Map(chart.palaces.map((p) => [p.palaceKey, p]));

    let totalOutgoing = 0;
    let totalIncoming = 0;

    for (const p of chart.palaces) {
      const pf = p.layeredMeta.palaceFlyingStars;
      expect(pf.sourceStem).toBe(p.stem);

      const arrows = [pf.loc, pf.quyen, pf.khoa, pf.ky];
      totalOutgoing += arrows.length;
      totalIncoming += p.layeredMeta.incomingFlyingStars.length;

      for (const arrow of arrows) {
        const dst = palaceByKey.get(arrow.targetPalaceKey);
        expect(dst).toBeDefined();
        expect(arrow.targetPalace).toBe(dst!.palaceName);
        expect(arrow.targetBranch).toBe(dst!.branch);
        expect(arrow.isSelf).toBe(dst!.branchIdx === p.branchIdx);
        expect(arrow.isOppositeSelf).toBe(dst!.branchIdx === p.oppositeBranchIndex);

        // Exact matching entry must appear in destination palace's incomingFlyingStars
        const matchingIncoming = dst!.layeredMeta.incomingFlyingStars.find(
          (inc) =>
            inc.sourcePalaceKey === p.palaceKey &&
            inc.transformation === arrow.transformation &&
            inc.star === arrow.star,
        );
        expect(matchingIncoming).toBeDefined();
        expect(matchingIncoming!.isSelf).toBe(arrow.isSelf);
        expect(matchingIncoming!.isOppositeSelf).toBe(arrow.isOppositeSelf);
      }
    }

    expect(totalOutgoing).toBe(48);
    expect(totalIncoming).toBe(48);
  });
});

describe('Giai đoạn 2 & 3 — UI Deduplication, Layer Controls, PalaceInspector & PNG Export', () => {
  const chart = calculateZiWeiChart(SAMPLE_MALE_INPUT);

  it('deduplicates Tứ Hóa rows in `partitionPalaceStarsForDisplay` and renders clean badges with zero `[L.Khoa]` raw text in `NatalChartGrid`', () => {
    // 1. Unit-check partitioner on every palace
    for (const p of chart.palaces) {
      const { leftGoodStars, rightBadStars } = partitionPalaceStarsForDisplay(p);
      const displayedAuxNames = [...leftGoodStars, ...rightBadStars].map((s) => s.name);

      // Every natal transformation whose host star resides in this palace MUST NOT appear again as a standalone aux row
      for (const nt of p.layeredMeta.natalTransformations) {
        expect(
          displayedAuxNames,
          `Palace ${p.palaceName} duplicated standalone ${nt.type} alongside host star ${nt.starName}`,
        ).not.toContain(nt.type);
      }
    }

    // 2. SSR render NatalChartGrid with all 5 layers enabled
    const html = renderToStaticMarkup(
      React.createElement(NatalChartGrid, {
        chart,
        selectedPalaceKey: 'dien_trach',
        onSelectPalace: () => {},
        options: {
          showLinks: true,
          showMinorStars: true,
          showSixHarmony: true,
          showFlanking: true,
          showAnnualLayer: true,
          showTuHoaBadges: true,
          showMajorPeriodLayer: true,
          showAnnualPalaceLayer: true,
          showMinorLimitLayer: true,
          showLunarMonthLayer: true,
          showFlyingStarsLayer: true,
        },
        onChangeTargetYear: () => {},
        onChangeTargetLunarMonth: () => {},
        onUpdateDisplayOptions: () => {},
      }),
    );

    // Controls bar present
    expect(html).toContain('Năm hạn');
    expect(html).toContain('Tháng ÂL');
    expect(html).toContain('Đại Vận');
    expect(html).toContain('Lưu Niên');
    expect(html).toContain('Tiểu Vận');
    expect(html).toContain('Lưu Nguyệt');
    expect(html).toContain('Phi Hóa');

    // No raw bracketed `[L.Khoa]` / `[L.Lộc]` / `[L.Quyền]` / `[L.Kỵ]` text
    expect(html).not.toMatch(/\[L\.(?:Lộc|Quyền|Khoa|Kỵ)\]/);

    // Unified badge prefixes + clear footer labels present
    expect(html).toContain('ĐV. Mệnh');
    expect(html).toContain('LN. Mệnh');
    expect(html).toContain('TV: ');
    expect(html).toContain('Kỷ Hợi');
    expect(html).toContain('Lộc→');

    // Zero snake_case UI leaks
    expect(html).not.toMatch(/\b(?:major_period|minor_limit|palace_key|chinh_tinh|tu_hoa)\b/);
  });

  it('renders complete 7-section "Hồ Sơ Định Vị & Vận Hạn Của Cung" in `PalaceInspector` and clean 108-star SVG for PNG export', () => {
    const html = renderToStaticMarkup(
      React.createElement(PalaceInspector, {
        chart,
        selectedPalaceKey: 'dien_trach',
        onSelectPalace: () => {},
      }),
    );

    expect(html).toContain('Hồ Sơ Định Vị &amp; Vận Hạn Của Cung');
    expect(html).toContain('Can Chi &amp; Con Giáp');
    expect(html).toContain('Đất Vòng Trường Sinh');
    expect(html).toContain('Đại Vận');
    expect(html).toContain('Lưu Niên (Năm xem hạn)');
    expect(html).toContain('Tiểu Vận (Tiểu Hạn)');
    expect(html).toContain('Lưu Nguyệt (Tháng xem hạn)');
    expect(html).toContain('Phi Tinh Tứ Hóa từ Can');
    expect(html).toContain('Phi Hóa bay vào cung');

    // Verify SVG export integrity (all 108 stars present, no CSS vars, includes layered tags)
    const svg = buildZiWeiChartSvg(chart);
    expect(svg).toContain('width="1480"');
    expect(svg).toContain('height="1280"');
    expect(svg).not.toContain('var(--');
    expect(svg).toContain('Tháng 10 ÂL (Kỷ Hợi)');
    for (const s of STARS_REGISTRY) {
      expect(svg, `Missing star ${s.name} in SVG export`).toContain(s.name);
    }
  });
});

describe('Giai đoạn 4 & 5 — Analysis Integration, RAG, Validator Safety & Single Vercel Function', () => {
  const chart = calculateZiWeiChart(SAMPLE_MALE_INPUT);

  it('integrates Zodiac×ChangSheng, 4-layer stacking, and bidirectional Phi Hóa across all 12 palaces with 0 hallucinatedStars', () => {
    for (const pk of ALL_TWELVE_PALACE_KEYS) {
      const palace = chart.palaces.find((p) => p.palaceKey === pk)!;
      const lm = palace.layeredMeta;

      // 1. Deep fallback markdown
      const md = buildDeepPalaceFallbackMarkdown(chart, pk);
      expect(md).toContain(lm.branchGroup);
      expect(md).toContain(lm.majorPeriodPalaceName);
      expect(md).toContain(lm.annualPalaceName);
      expect(md).toContain(lm.minorLimitPalaceName);
      expect(md).toContain(lm.lunarMonthStemBranch);
      expect(md).toContain('Chiều Phi Hóa bay vào');

      const report = validateZiWeiOutput(md, chart, { mode: 'palace_deep', palaceKey: pk });
      expect(report.hallucinatedStars, `Palace ${pk} hallucinated stars`).toEqual([]);
      expect(report.hallucinatedDoubleStars, `Palace ${pk} hallucinated double stars`).toEqual([]);
      expect(report.missingSections, `Palace ${pk} missing sections`).toEqual([]);

      // 2. LLM Context Builder
      const ctxText = buildPalaceDeepContext(chart, pk);
      expect(ctxText).toContain(lm.layeredPalaceSummary);
      expect(ctxText).toContain('PHI HÓA BAY VÀO CUNG');
    }

    // 3. Full-Chart Synthesis & Q&A Context/Fallback
    const overviewCtx = buildChartOverviewContext(chart);
    expect(overviewCtx).toContain('Tháng 10 Âm lịch (Kỷ Hợi)');

    const fullMd = buildFullChartSynthesisFallbackMarkdown(chart);
    expect(fullMd).toContain('Tháng 10 Âm lịch (Kỷ Hợi)');
    expect(fullMd).toContain('Tiểu Vận');

    const qaBundle = buildTargetedZiWeiQaContext(chart, 'Nhà cửa và điền trạch năm 2026 thế nào?', 'dien_trach');
    expect(qaBundle.contextMarkdown).toContain('Chồng cung 4 tầng');
    expect(qaBundle.contextMarkdown).toContain('Phi Tinh nhận vào');

    const qaMd = buildStructuredQaFallbackMarkdown(chart, 'Nhà cửa và điền trạch năm 2026 thế nào?', 'dien_trach');
    expect(qaMd).toContain('Mạch Phi Tinh Tứ Hóa 2 chiều');

    // 4. Curated RAG & Synergy helper
    const synergy = describeZodiacChangShengSynergy('dien_trach', 'Hợi', 'Bệnh');
    expect(synergy).toContain('Tứ Sinh (Dịch Mã)');
    expect(synergy).toContain('Bệnh');

    const ragHits = queryZiWeiDeepRag({
      query: 'Tứ Sinh Bệnh Hợi Vòng Trường Sinh',
      stars: ['Bệnh'],
      limit: 5,
    });
    expect(ragHits.some((h) => h.id === 'zw-deep-branch-tu-sinh-cs')).toBe(true);
  });

  it('maintains strictly 1 top-level Vercel Serverless Function entrypoint (`api/index.ts`)', () => {
    const apiDir = resolve(process.cwd(), 'api');
    const topLevelFunctions = readdirSync(apiDir).filter(
      (name) => /\.(?:ts|js|mjs|cjs)$/.test(name) && !name.startsWith('_'),
    );
    expect(topLevelFunctions).toEqual(['index.ts']);
  });
});

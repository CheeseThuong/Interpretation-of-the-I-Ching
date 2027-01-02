import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BRANCH_INDEX_TO_KEY,
  BRIGHTNESS_TABLES,
  GRADED_AUX_STAR_NAMES_20,
  MAJOR_STAR_NAMES_14,
  buildDeepPalaceFallbackMarkdown,
  calculateZiWeiChart,
  computeZiWeiDeepAnalytics,
  getSchoolPresetRuleConfig,
  getStarBrightness,
  isBrightnessGradedStar,
  scoreAllPalaces,
  validateChartIntegrity,
  type BranchKey,
  type PalaceKey,
  type StarBrightness,
  type ZiWeiChartInput,
} from './index.js';

const TU_SINH_BRANCHES = new Set([2, 5, 8, 11]); // Dần, Tỵ, Thân, Hợi
const TU_CHINH_BRANCHES = new Set([0, 3, 6, 9]); // Tý, Mão, Ngọ, Dậu
const TU_MO_BRANCHES = new Set([1, 4, 7, 10]); // Sửu, Thìn, Mùi, Tuất

/**
 * Expected audited Nam Phái auxiliary star brightness rules across all 12 branches.
 */
const EXPECTED_NAM_PHAI_AUX_RULES: Record<
  (typeof GRADED_AUX_STAR_NAMES_20)[number],
  Record<BranchKey, StarBrightness>
> = {
  'Kình Dương': {
    ty: 'H', suu: 'Đ', dan: null, mao: 'H', thin: 'Đ', ty_: null,
    ngo: 'H', mui: 'Đ', than: null, dau: 'H', tuat: 'Đ', hoi: null,
  },
  'Đà La': {
    ty: null, suu: 'Đ', dan: 'H', mao: null, thin: 'Đ', ty_: 'H',
    ngo: null, mui: 'Đ', than: 'H', dau: null, tuat: 'Đ', hoi: 'H',
  },
  'Địa Không': {
    ty: 'H', suu: 'H', dan: 'Đ', mao: 'H', thin: 'H', ty_: 'Đ',
    ngo: 'H', mui: 'H', than: 'Đ', dau: 'H', tuat: 'H', hoi: 'Đ',
  },
  'Địa Kiếp': {
    ty: 'H', suu: 'H', dan: 'Đ', mao: 'H', thin: 'H', ty_: 'Đ',
    ngo: 'H', mui: 'H', than: 'Đ', dau: 'H', tuat: 'H', hoi: 'Đ',
  },
  'Hỏa Tinh': {
    ty: 'H', suu: 'H', dan: 'Đ', mao: 'Đ', thin: 'H', ty_: 'Đ',
    ngo: 'Đ', mui: 'H', than: 'H', dau: 'H', tuat: 'H', hoi: 'H',
  },
  'Linh Tinh': {
    ty: 'H', suu: 'H', dan: 'Đ', mao: 'Đ', thin: 'H', ty_: 'Đ',
    ngo: 'Đ', mui: 'H', than: 'H', dau: 'H', tuat: 'H', hoi: 'H',
  },
  'Văn Xương': {
    ty: 'H', suu: 'Đ', dan: 'H', mao: 'H', thin: 'Đ', ty_: 'Đ',
    ngo: 'H', mui: 'Đ', than: 'H', dau: 'B', tuat: 'Đ', hoi: 'Đ',
  },
  'Văn Khúc': {
    ty: 'H', suu: 'Đ', dan: 'H', mao: 'H', thin: 'Đ', ty_: 'Đ',
    ngo: 'H', mui: 'Đ', than: 'H', dau: 'B', tuat: 'Đ', hoi: 'Đ',
  },
  'Tả Phụ': {
    ty: 'B', suu: 'M', dan: 'Đ', mao: 'B', thin: 'M', ty_: 'Đ',
    ngo: 'B', mui: 'M', than: 'Đ', dau: 'B', tuat: 'M', hoi: 'Đ',
  },
  'Hữu Bật': {
    ty: 'B', suu: 'M', dan: 'Đ', mao: 'B', thin: 'M', ty_: 'Đ',
    ngo: 'B', mui: 'M', than: 'Đ', dau: 'B', tuat: 'M', hoi: 'Đ',
  },
  'Thiên Khôi': {
    ty: 'Đ', suu: 'Đ', dan: 'Đ', mao: 'Đ', thin: 'B', ty_: 'B',
    ngo: 'Đ', mui: 'Đ', than: 'B', dau: 'B', tuat: 'B', hoi: 'Đ',
  },
  'Thiên Việt': {
    ty: 'B', suu: 'Đ', dan: 'Đ', mao: 'Đ', thin: 'B', ty_: 'Đ',
    ngo: 'B', mui: 'Đ', than: 'Đ', dau: 'Đ', tuat: 'B', hoi: 'B',
  },
  'Thiên Mã': {
    ty: null, suu: null, dan: 'Đ', mao: null, thin: null, ty_: 'Đ',
    ngo: null, mui: null, than: 'H', dau: null, tuat: null, hoi: 'H',
  },
  'Thiên Hình': {
    ty: 'H', suu: 'H', dan: 'Đ', mao: 'Đ', thin: 'H', ty_: 'H',
    ngo: 'H', mui: 'H', than: 'Đ', dau: 'Đ', tuat: 'H', hoi: 'H',
  },
  'Thiên Riêu': {
    ty: 'H', suu: 'H', dan: 'Đ', mao: 'Đ', thin: 'H', ty_: 'H',
    ngo: 'H', mui: 'H', than: 'Đ', dau: 'Đ', tuat: 'H', hoi: 'H',
  },
  'Tang Môn': {
    ty: 'H', suu: 'H', dan: 'Đ', mao: 'Đ', thin: 'H', ty_: 'H',
    ngo: 'H', mui: 'H', than: 'Đ', dau: 'Đ', tuat: 'H', hoi: 'H',
  },
  'Bạch Hổ': {
    ty: 'H', suu: 'H', dan: 'Đ', mao: 'Đ', thin: 'H', ty_: 'H',
    ngo: 'H', mui: 'H', than: 'Đ', dau: 'Đ', tuat: 'H', hoi: 'H',
  },
  'Thiên Khốc': {
    ty: 'Đ', suu: 'H', dan: 'Đ', mao: 'Đ', thin: 'H', ty_: 'H',
    ngo: 'Đ', mui: 'H', than: 'Đ', dau: 'Đ', tuat: 'H', hoi: 'H',
  },
  'Thiên Hư': {
    ty: 'Đ', suu: 'H', dan: 'Đ', mao: 'Đ', thin: 'H', ty_: 'H',
    ngo: 'Đ', mui: 'H', than: 'Đ', dau: 'Đ', tuat: 'H', hoi: 'H',
  },
  'Hóa Kỵ': {
    ty: 'Đ', suu: 'Đ', dan: 'H', mao: 'H', thin: 'Đ', ty_: 'H',
    ngo: 'H', mui: 'Đ', than: 'H', dau: 'H', tuat: 'Đ', hoi: 'Đ',
  },
};

function makeDeterministicCharts(count: number): ZiWeiChartInput[] {
  const inputs: ZiWeiChartInput[] = [];
  let seed = 20270102;
  const nextInt = (max: number) => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed % max;
  };

  for (let i = 0; i < count; i++) {
    const year = 1954 + (i % 60); // Full 60-year Lục Thập Hoa Giáp coverage (10 Stems × 12 Branches)
    const month = 1 + (nextInt(12));
    const day = 1 + (nextInt(28));
    const hour = ((i % 12) * 2 + 1) % 24; // All 12 Earthly-Branch double-hours covered uniformly
    const gender = i % 2 === 0 ? 'male' : 'female';
    const school = i % 5 === 0 ? 'toan_thu' : 'nam_phai';
    const targetYear = 2024 + (i % 6);

    inputs.push({
      fullName: `Kiểm Toán #${i + 1}`,
      gender,
      calendarType: 'solar',
      year,
      month,
      day,
      hour,
      minute: 15,
      timeStandard: 'local_clock',
      targetYear,
      schoolId: school === 'toan_thu' ? 'toan_thu_v1' : 'nam_phai_vn_v1',
      ruleConfig: getSchoolPresetRuleConfig(school),
    });
  }
  return inputs;
}

describe('Stage 4 Exhaustive Brightness, Position, Unabridged & Deduplication Audit', () => {
  it('1. Audits 100% of 14 Major Stars × 12 Branches × 2 Schools (336 cells) & 20 Graded Aux Stars × 12 Branches (240 cells)', () => {
    for (const school of ['nam_phai', 'toan_thu'] as const) {
      for (const major of MAJOR_STAR_NAMES_14) {
        const map = BRIGHTNESS_TABLES[school].majorStars[major];
        expect(Object.keys(map)).toHaveLength(12);
        for (let b = 0; b < 12; b++) {
          const val = getStarBrightness(major, b, school);
          expect(['M', 'V', 'Đ', 'B', 'H']).toContain(val);
        }
      }
    }

    // Explicitly assert all 20 Nam Phái auxiliary star brightness maps cell-by-cell
    let auxCellsChecked = 0;
    for (const aux of GRADED_AUX_STAR_NAMES_20) {
      for (let b = 0; b < 12; b++) {
        const key = BRANCH_INDEX_TO_KEY[b];
        expect(
          getStarBrightness(aux, b, 'nam_phai'),
          `nam_phai aux mismatch: ${aux} @ ${key}`,
        ).toBe(EXPECTED_NAM_PHAI_AUX_RULES[aux][key]);
        auxCellsChecked++;
      }
    }
    expect(auxCellsChecked).toBe(240);

    // Explicitly confirm ungraded stars receive strictly null
    for (const ungraded of ['Lộc Tồn', 'Bác Sĩ', 'Thiên Quan', 'Thiên Phúc', 'Tướng Quân', 'Quan Phù', 'Quan Phủ']) {
      expect(isBrightnessGradedStar(ungraded)).toBe(false);
      for (let b = 0; b < 12; b++) {
        expect(getStarBrightness(ungraded, b, 'nam_phai')).toBeNull();
        expect(getStarBrightness(ungraded, b, 'toan_thu')).toBeNull();
      }
    }
  });

  it('2. Property-Based Audit across 540 real engine.ts charts: 0 Kình Dương in Tứ Sinh, 0 Thiên Mã outside Tứ Sinh, 0 brightness or VCD borrowed mismatches', () => {
    const inputs = makeDeterministicCharts(540);
    let kinhDuongInTuSinh = 0;
    let daLaInTuChinh = 0;
    let thienMaOutsideTuSinh = 0;
    let brightnessMismatches = 0;
    let ungradedLabeled = 0;
    let borrowedMismatches = 0;
    let annualMismatches = 0;
    let integrityFailures = 0;
    let vcdPalacesChecked = 0;

    for (const inp of inputs) {
      const chart = calculateZiWeiChart(inp);
      const school = chart.ruleConfig.brightnessTable;
      const integrity = validateChartIntegrity(chart);
      if (!integrity.valid) {
        integrityFailures++;
      }

      const byBranch = new Map(chart.palaces.map((p) => [p.branchIdx, p]));

      for (const palace of chart.palaces) {
        for (const star of palace.stars) {
          if (star.temporalLayer !== 'natal') continue;
          if (star.name === 'Kình Dương' && TU_SINH_BRANCHES.has(palace.branchIdx)) {
            kinhDuongInTuSinh++;
          }
          if (star.name === 'Đà La' && TU_CHINH_BRANCHES.has(palace.branchIdx)) {
            daLaInTuChinh++;
          }
          if (star.name === 'Thiên Mã' && !TU_SINH_BRANCHES.has(palace.branchIdx)) {
            thienMaOutsideTuSinh++;
          }

          if (isBrightnessGradedStar(star.name)) {
            const expected = getStarBrightness(star.name, palace.branchIdx, school);
            if (star.brightness !== expected) {
              brightnessMismatches++;
            }
          } else if (star.brightness !== null) {
            ungradedLabeled++;
          }
        }

        // Verify Vô Chính Diệu borrowed major stars strictly preserve the opposite palace's brightness
        if (palace.isVoChinhDieu && palace.borrowedMajorStars && palace.borrowedMajorStars.length > 0) {
          vcdPalacesChecked++;
          const opp = byBranch.get(palace.oppositeBranchIndex);
          expect(opp).toBeDefined();
          for (const borrowed of palace.borrowedMajorStars) {
            const expectedOppBrightness = getStarBrightness(borrowed.name, opp!.branchIdx, school);
            if (borrowed.brightness !== expectedOppBrightness) {
              borrowedMismatches++;
            }
          }
        }
      }

      // Verify annual star brightness (if graded) matches its hosted branch
      for (const ann of chart.annualStars ?? []) {
        const expectedAnn = isBrightnessGradedStar(ann.baseStarName)
          ? getStarBrightness(ann.baseStarName, ann.branchIdx, school)
          : null;
        if ((ann.brightness ?? null) !== expectedAnn) {
          annualMismatches++;
        }
      }
    }

    expect(inputs.length).toBe(540);
    expect(vcdPalacesChecked).toBeGreaterThan(200);
    expect(kinhDuongInTuSinh).toBe(0);
    expect(daLaInTuChinh).toBe(0);
    expect(thienMaOutsideTuSinh).toBe(0);
    expect(brightnessMismatches).toBe(0);
    expect(ungradedLabeled).toBe(0);
    expect(borrowedMismatches).toBe(0);
    expect(annualMismatches).toBe(0);
    expect(integrityFailures).toBe(0);
    expect(TU_MO_BRANCHES.size).toBe(4);
  }, 20000);

  it('3. Unabridged 100% Star Coverage & Zero Verbatim Paragraph Repetition across all 12 palaces of a real chart', () => {
    const chart = calculateZiWeiChart({
      fullName: 'Nguyễn Minh Triết',
      gender: 'male',
      calendarType: 'solar',
      year: 1990,
      month: 9,
      day: 14,
      hour: 7,
      minute: 30,
      timeStandard: 'local_clock',
      targetYear: 2026,
    });

    for (const palace of chart.palaces) {
      const md = buildDeepPalaceFallbackMarkdown(chart, palace.palaceKey, {
        detailMode: 'unabridged',
      });

      // 100% of natal resident stars (all majors + all non-Tràng Sinh auxiliaries) must be named in the essay
      const residentStars = palace.stars.filter(
        (s) => s.temporalLayer === 'natal' && s.category !== 'trang_sinh',
      );
      expect(residentStars.length).toBeGreaterThan(0);
      for (const s of residentStars) {
        expect(
          md,
          `Missing resident star "${s.name}" in unabridged essay for palace ${palace.palaceKey}`,
        ).toContain(s.name);
      }

      // Zero verbatim duplicated long clauses (>= 72 chars) inside the same essay
      const seenLongLines = new Map<string, number>();
      for (const rawLine of md.split('\n')) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#') || line.startsWith('---')) continue;
        const normalized = line
          .replace(/^[-*>]\s+/, '')
          .replace(/\*\*[^*:]+:\*\*\s*/g, '')
          .replace(/\s+/g, ' ')
          .trim()
          .toLowerCase();
        if (normalized.length < 72) continue;
        const count = (seenLongLines.get(normalized) ?? 0) + 1;
        seenLongLines.set(normalized, count);
        expect(
          count,
          `Repeated long paragraph in palace ${palace.palaceKey}: "${normalized.slice(0, 90)}..."`,
        ).toBe(1);
      }
    }
  });

  it('4. Candid All-Palace Discipline: Đại Cát palace exposes intrinsic shadows & Hãm element dynamics never sugarcoats', () => {
    const sampleInputs = makeDeterministicCharts(60);
    let foundDaiCat = false;
    let foundHamMajorSupport = false;
    let foundHamMaleficSupport = false;

    for (const inp of sampleInputs) {
      const chart = calculateZiWeiChart(inp);
      const scores = scoreAllPalaces(chart);
      const analytics = computeZiWeiDeepAnalytics(chart);

      // Verify Đại Cát palace still surfaces candid shadows & blind spots
      if (!foundDaiCat) {
        const daiCat = scores.ranked.find((r) => r.tier === 'Đại Cát');
        if (daiCat) {
          foundDaiCat = true;
          const md = buildDeepPalaceFallbackMarkdown(chart, daiCat.palaceKey);
          expect(md).toMatch(/Mặt trái|cạm bẫy cố hữu|KHÔNG miễn nhiễm/i);
        }
      }

      // Verify Hãm major stars & Hãm malefics NEVER trigger "giúp lực sao ổn định và bền khí"
      for (const pk of Object.keys(analytics.palaceElementDynamics) as PalaceKey[]) {
        const dyn = analytics.palaceElementDynamics[pk];
        const palace = chart.palaces.find((p) => p.palaceKey === pk)!;
        const majors = palace.stars.filter((s) => s.category === 'chinh_tinh');
        const allMajorsHam = majors.length > 0 && majors.every((s) => s.brightness === 'H');
        if (allMajorsHam && /sinh phù|tỷ hòa/i.test(dyn.summaryVi)) {
          foundHamMajorSupport = true;
          expect(dyn.summaryVi).not.toContain('giúp lực sao ổn định và bền khí');
          expect(dyn.summaryVi).not.toContain('chuyển hóa tính sát thành sức bền');
        }
        if (dyn.maleficSupportFlags.length > 0) {
          foundHamMaleficSupport = true;
          for (const flag of dyn.maleficSupportFlags) {
            expect(flag.explanationVi).not.toContain('giúp lực sao ổn định và bền khí');
            expect(flag.explanationVi).not.toContain('chuyển hóa tính sát thành sức bền');
          }
        }
      }

      if (foundDaiCat && foundHamMajorSupport && foundHamMaleficSupport) break;
    }

    expect(foundDaiCat).toBe(true);
    expect(foundHamMajorSupport).toBe(true);
    expect(foundHamMaleficSupport).toBe(true);
  });

  it('5. Vercel Hobby Guard: api/ contains strictly 1 Serverless Function entrypoint (api/index.ts)', () => {
    const apiDir = path.resolve(process.cwd(), 'api');
    const entries = fs
      .readdirSync(apiDir, { withFileTypes: true })
      .filter((e) => e.isFile() && /\.(ts|js|mjs|cjs)$/.test(e.name))
      .map((e) => e.name);
    expect(entries).toEqual(['index.ts']);
  });
});

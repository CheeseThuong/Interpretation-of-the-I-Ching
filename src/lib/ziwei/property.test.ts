import { describe, expect, it } from 'vitest';
import { jdFromDate, jdToDate } from '../calendar';
import { buildZiWeiChartSvg } from '../../utils/export/exportZiWeiPng';
import { TU_HOA_TABLES } from './config';
import { calculateZiWeiChart, compileNatalChartJson } from './engine';
import { NatalChartSchemaV1 } from './schema';
import { STARS_REGISTRY, getStarCoverageReport } from './stars.registry';
import type { GenderRule, ZiWeiChartInput } from './types';

/** Deterministic seeded PRNG (Mulberry32) so 5,000+ random test cases are 100% reproducible. */
function createSeededRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MAJOR_STAR_NAMES = [
  'Tử Vi',
  'Thiên Cơ',
  'Thái Dương',
  'Vũ Khúc',
  'Thiên Đồng',
  'Liêm Trinh',
  'Thiên Phủ',
  'Thái Âm',
  'Tham Lang',
  'Cự Môn',
  'Thiên Tướng',
  'Thiên Lương',
  'Thất Sát',
  'Phá Quân',
] as const;

const STEM_ORDER = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];

function assertChartInvariants(input: ZiWeiChartInput, label: string) {
  const json = compileNatalChartJson(input);

  // 0. Strict Zod Schema v1.0 compliance
  const parsed = NatalChartSchemaV1.safeParse(json);
  expect(parsed.success, `${label}: Zod schema failed`).toBe(true);

  // 1. 12 non-null palaces covering indices 0..11 and 12 distinct palace names
  expect(json.palaces.length).toBe(12);
  const palaceNames = new Set<string>();
  for (let i = 0; i < 12; i++) {
    const p = json.palaces[i];
    expect(p, `${label}: palace[${i}] null/undefined`).toBeDefined();
    expect(p.index).toBe(i);
    palaceNames.add(p.name);
  }
  expect(palaceNames.size, `${label}: must have 12 unique palace names`).toBe(12);

  // 2. Total star count === 108 and every star has valid fields
  const allStars = json.palaces.flatMap((p) => p.stars);
  expect(allStars.length, `${label}: expected 108 stars`).toBe(108);
  expect(json.audit.starCount).toBe(108);

  // 3. Each of the 14 major stars appears EXACTLY once with valid M/V/Đ/B/H status
  const majorCounts = new Map<string, number>();
  for (const s of allStars) {
    if (s.group === 'chinh_tinh') {
      majorCounts.set(s.name, (majorCounts.get(s.name) ?? 0) + 1);
      expect(['M', 'V', 'Đ', 'B', 'H'].includes(s.status), `${label}: ${s.name} missing brightness`).toBe(true);
    }
  }
  expect(majorCounts.size, `${label}: expected 14 distinct major stars`).toBe(14);
  for (const mName of MAJOR_STAR_NAMES) {
    expect(majorCounts.get(mName), `${label}: major star ${mName} count !== 1`).toBe(1);
  }

  // 4. Every 12-star ring (Thái Tuế, Bác Sĩ, Tràng Sinh) covers ALL 12 palaces (1 per palace)
  for (const ringId of ['vong_thai_tue', 'vong_bac_si', 'vong_trang_sinh'] as const) {
    const branchesCovered = new Set<number>();
    const namesInRing = new Set<string>();
    for (const p of json.palaces) {
      for (const s of p.stars) {
        if (s.ring === ringId) {
          branchesCovered.add(p.index);
          namesInRing.add(s.name);
        }
      }
    }
    expect(branchesCovered.size, `${label}: ring ${ringId} must span all 12 palaces`).toBe(12);
    expect(namesInRing.size, `${label}: ring ${ringId} must have 12 distinct stars`).toBe(12);
  }

  // 5. Tuần and Triệt each mark EXACTLY 2 palaces
  expect(json.palaces.filter((p) => p.tuan).length, `${label}: Tuần must mark 2 palaces`).toBe(2);
  expect(json.palaces.filter((p) => p.triet).length, `${label}: Triệt must mark 2 palaces`).toBe(2);

  // 6. Tứ Hóa attaches to 4 distinct base stars matching Year Stem table, plus 4 placed tu_hoa stars
  const yearStemName = json.calendar.canChi.year.split(' ')[0];
  const yearStemIdx = STEM_ORDER.indexOf(yearStemName);
  const tableVariant = json.input.config.tuHoaTable ?? 'nam_phai_ttl';
  const expectedTuHoaTargets = TU_HOA_TABLES[tableVariant][yearStemIdx];

  const taggedStars = allStars.filter((s) => s.tuHoa !== null);
  expect(taggedStars.length, `${label}: expected 4 tuHoa-tagged base stars`).toBe(4);
  expect(new Set(taggedStars.map((s) => s.name)).size, `${label}: 4 distinct tuHoa stars`).toBe(4);
  expect(new Set(taggedStars.map((s) => s.tuHoa)).size, `${label}: 4 distinct tuHoa types`).toBe(4);

  const expectedTypes = ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'] as const;
  expectedTypes.forEach((tType, idx) => {
    const found = taggedStars.find((s) => s.tuHoa === tType);
    expect(found?.name, `${label}: ${tType} target mismatch for stem ${yearStemName}`).toBe(
      expectedTuHoaTargets[idx],
    );
  });

  const placedTuHoaStars = allStars.filter((s) => s.group === 'tu_hoa');
  expect(placedTuHoaStars.length).toBe(4);

  // 7. Tiểu Hạn covers all 12 Earthly Branches and Nguyệt Hạn covers Th1..Th12
  expect(new Set(json.palaces.map((p) => p.tieuHan)).size).toBe(12);
  const allMonths = json.palaces.flatMap((p) => p.nguyetHan);
  expect(allMonths.length).toBe(12);
  expect(new Set(allMonths).size).toBe(12);
}

describe('Phase 1 — Star Registry Coverage & SVG Export Integrity', () => {
  it('verifies 108 unique stars in registry with zero duplicate IDs and full group accounting', () => {
    const report = getStarCoverageReport();
    expect(report.totalStars).toBe(108);
    expect(new Set(STARS_REGISTRY.map((s) => s.id)).size).toBe(108);
    expect(new Set(STARS_REGISTRY.map((s) => s.name)).size).toBe(108);
    expect(report.byGroup).toEqual({
      chinh_tinh: 14,
      luc_cat: 6,
      luc_sat: 6,
      loc_ma: 2,
      tu_hoa: 4,
      phu_tinh: 76,
    });
  });

  it('renders all 108 placed stars into standalone SVG export without dropping any star or leaking CSS vars', () => {
    const chart = calculateZiWeiChart({
      gender: 'male',
      calendarType: 'solar',
      year: 1990,
      month: 8,
      day: 15,
      hour: 9,
      minute: 30,
      timeStandard: 'local_clock',
      targetYear: 2026,
    });
    const svg = buildZiWeiChartSvg(chart);
    expect(svg).not.toContain('var(--');
    for (const star of STARS_REGISTRY) {
      expect(svg.includes(star.name), `SVG export dropped star: ${star.name}`).toBe(true);
    }
  });
});

describe('Phase 1 — Boundary Cases (Zi Hour 23h vs 0h, Leap Month, Tết vs Lập Xuân, 4 Yin/Yang×Gender)', () => {
  it('synchronizes 23:30 day D with 00:30 day D+1 under early_zi_next_day, and separates them under midnight_split', () => {
    const earlyZi = compileNatalChartJson({
      gender: 'female',
      calendarType: 'solar',
      year: 1991,
      month: 10,
      day: 19,
      hour: 23,
      minute: 30,
      timeStandard: 'local_clock',
      ruleConfig: { tyHourMode: 'early_zi_next_day' },
    });
    const lateZiNextDay = compileNatalChartJson({
      gender: 'female',
      calendarType: 'solar',
      year: 1991,
      month: 10,
      day: 20,
      hour: 0,
      minute: 30,
      timeStandard: 'local_clock',
      ruleConfig: { tyHourMode: 'early_zi_next_day' },
    });
    const midnightSplit = compileNatalChartJson({
      gender: 'female',
      calendarType: 'solar',
      year: 1991,
      month: 10,
      day: 19,
      hour: 23,
      minute: 30,
      timeStandard: 'local_clock',
      ruleConfig: { tyHourMode: 'midnight_split' },
    });

    expect(earlyZi.calendar).toEqual(lateZiNextDay.calendar);
    expect(earlyZi.thienBan).toEqual(lateZiNextDay.thienBan);
    expect(earlyZi.calendar.lunar.day).toBe(midnightSplit.calendar.lunar.day + 1);
  });

  it('handles leap month days <= 15 vs > 15 across split_15th, keep_current, and next_month', () => {
    // 2023 leap month 2: 2023-03-25 is 4/2 nhuận (<=15); 2023-04-10 is 20/2 nhuận (>15)
    const day4Split = compileNatalChartJson({
      gender: 'male',
      calendarType: 'solar',
      year: 2023,
      month: 3,
      day: 25,
      hour: 14,
      minute: 0,
      timeStandard: 'local_clock',
      ruleConfig: { leapMonthRule: 'split_15th' },
    });
    const day20Split = compileNatalChartJson({
      gender: 'male',
      calendarType: 'solar',
      year: 2023,
      month: 4,
      day: 10,
      hour: 14,
      minute: 0,
      timeStandard: 'local_clock',
      ruleConfig: { leapMonthRule: 'split_15th' },
    });
    const day20Keep = compileNatalChartJson({
      gender: 'male',
      calendarType: 'solar',
      year: 2023,
      month: 4,
      day: 10,
      hour: 14,
      minute: 0,
      timeStandard: 'local_clock',
      ruleConfig: { leapMonthRule: 'keep_current' },
    });
    const day4Next = compileNatalChartJson({
      gender: 'male',
      calendarType: 'solar',
      year: 2023,
      month: 3,
      day: 25,
      hour: 14,
      minute: 0,
      timeStandard: 'local_clock',
      ruleConfig: { leapMonthRule: 'next_month' },
    });

    expect(day4Split.calendar.lunar.isLeap).toBe(true);
    expect(day4Split.calendar.lunar.effectiveMonth).toBe(2);
    expect(day20Split.calendar.lunar.effectiveMonth).toBe(3);
    expect(day20Keep.calendar.lunar.effectiveMonth).toBe(2);
    expect(day4Next.calendar.lunar.effectiveMonth).toBe(3);
  });

  it('distinguishes Lunar New Year vs Lập Xuân yearBoundary on 2024-02-05 (after Lập Xuân, before Tết Giáp Thìn)', () => {
    const tetRule = compileNatalChartJson({
      gender: 'female',
      calendarType: 'solar',
      year: 2024,
      month: 2,
      day: 5,
      hour: 6,
      minute: 0,
      timeStandard: 'local_clock',
      ruleConfig: { yearBoundary: 'lunar_new_year' },
    });
    const lichunRule = compileNatalChartJson({
      gender: 'female',
      calendarType: 'solar',
      year: 2024,
      month: 2,
      day: 5,
      hour: 6,
      minute: 0,
      timeStandard: 'local_clock',
      ruleConfig: { yearBoundary: 'lichun' },
    });

    expect(tetRule.calendar.canChi.year).toBe('Quý Mão');
    expect(tetRule.thienBan.amDuong).toBe('Âm Nữ');
    expect(lichunRule.calendar.canChi.year).toBe('Giáp Thìn');
    expect(lichunRule.thienBan.amDuong).toBe('Dương Nữ');
  });

  it('covers all 4 Yin/Yang × Gender combinations (Dương Nam, Âm Nữ, Âm Nam, Dương Nữ) with correct Đại Hạn progression', () => {
    const cases: Array<{
      year: number;
      gender: GenderRule;
      expectedAmDuong: string;
      clockwise: boolean;
    }> = [
      { year: 1990, gender: 'male', expectedAmDuong: 'Dương Nam', clockwise: true },
      { year: 1991, gender: 'female', expectedAmDuong: 'Âm Nữ', clockwise: true },
      { year: 1991, gender: 'male', expectedAmDuong: 'Âm Nam', clockwise: false },
      { year: 1990, gender: 'female', expectedAmDuong: 'Dương Nữ', clockwise: false },
    ];

    for (const c of cases) {
      const chart = calculateZiWeiChart({
        gender: c.gender,
        calendarType: 'solar',
        year: c.year,
        month: 6,
        day: 15,
        hour: 10,
        minute: 0,
        timeStandard: 'local_clock',
      });
      expect(chart.yinYangGender).toBe(c.expectedAmDuong);
      expect(chart.isClockwiseMajorPeriod).toBe(c.clockwise);
      // Verify step 1 of Đại Hạn moves +1 (Phụ Mẫu) when clockwise, -1 (Huynh Đệ) when counter-clockwise
      expect(chart.majorPeriods[1].branchIdx).toBe(
        c.clockwise ? (chart.menhBranchIdx + 1) % 12 : (chart.menhBranchIdx + 11) % 12,
      );
      assertChartInvariants(chart.input, c.expectedAmDuong);
    }
  });
});

describe('Phase 1 — Property-Based Invariants Across 5,100+ Random & Edge Birth Inputs', () => {
  it('holds all structural, ring, Tuần/Triệt, Tứ Hóa, and Zod invariants for 5,100 dates/hours (1901–2099)', () => {
    const rng = createSeededRng(20261211);
    const minJdn = jdFromDate(1, 3, 1901);
    const maxJdn = jdFromDate(1, 11, 2099);
    const span = maxJdn - minJdn;

    const tyModes = ['early_zi_next_day', 'midnight_split'] as const;
    const leapModes = ['split_15th', 'keep_current', 'next_month'] as const;
    const yearModes = ['lunar_new_year', 'lichun'] as const;

    // 1. 100 explicit edge cases (hours 0 and 23, leap-year dates, New Year transitions)
    const explicitEdges: Array<[number, number, number, number, GenderRule]> = [
      [1945, 5, 10, 23, 'male'],
      [1968, 2, 29, 0, 'female'],
      [1975, 4, 30, 23, 'male'],
      [1984, 2, 2, 23, 'female'],
      [2000, 2, 29, 12, 'male'],
      [2020, 5, 25, 23, 'female'], // 2020 leap month 4
      [2023, 3, 22, 0, 'male'],    // 2023 leap month 2 start
      [2023, 4, 18, 23, 'female'], // 2023 leap month 2 end
      [2024, 2, 9, 23, 'male'],    // Giao thừa Giáp Thìn
      [2025, 8, 10, 15, 'female'], // 2025 leap month 6 (>15)
    ];

    for (const [y, m, d, h, g] of explicitEdges) {
      for (const tyHourMode of tyModes) {
        for (const leapMonthRule of leapModes) {
          assertChartInvariants(
            {
              gender: g,
              calendarType: 'solar',
              year: y,
              month: m,
              day: d,
              hour: h,
              minute: 30,
              timeStandard: 'local_clock',
              ruleConfig: { tyHourMode, leapMonthRule },
            },
            `edge-${y}-${m}-${d}-H${h}-${tyHourMode}-${leapMonthRule}`,
          );
        }
      }
    }

    // 2. 5,050 seeded random birth timestamps across 1901–2099
    for (let i = 0; i < 5050; i++) {
      const jdn = minJdn + Math.floor(rng() * span);
      const [day, month, year] = jdToDate(jdn);
      const hour = Math.floor(rng() * 24);
      const minute = Math.floor(rng() * 60);
      const gender: GenderRule = rng() < 0.5 ? 'male' : 'female';
      const tyHourMode = tyModes[i % 2];
      const leapMonthRule = leapModes[i % 3];
      const yearBoundary = i % 17 === 0 ? yearModes[1] : yearModes[0];

      assertChartInvariants(
        {
          gender,
          calendarType: 'solar',
          year,
          month,
          day,
          hour,
          minute,
          timeStandard: 'local_clock',
          ruleConfig: { tyHourMode, leapMonthRule, yearBoundary },
        },
        `rand#${i}(${year}-${month}-${day} ${hour}:${minute})`,
      );
    }
  }, 60000);
});


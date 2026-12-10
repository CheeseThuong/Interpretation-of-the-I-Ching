import { describe, expect, it } from 'vitest';
import {
  computeBaZiPillarsFromUtc,
  computeSolarTime,
  computeZiWeiPillars,
  equationOfTimeMinutes,
  getLeapMonthOfLunarYear,
  isValidSolarDate,
  jdFromDate,
  lunarToSolar,
  resolveBirthTimeCandidates,
  resolveLocalWallClock,
  solarToLunar,
} from './index';

describe('Shared Calendar Engine — Lunar ↔ Gregorian & Leap Months', () => {
  it('validates Gregorian leap years and rejects invalid dates', () => {
    expect(isValidSolarDate(29, 2, 2024)).toBe(true);
    expect(isValidSolarDate(29, 2, 2000)).toBe(true);
    expect(isValidSolarDate(29, 2, 1900)).toBe(false);
    expect(isValidSolarDate(29, 2, 2023)).toBe(false);
    expect(isValidSolarDate(31, 4, 2024)).toBe(false);
    expect(isValidSolarDate(1, 1, 1899)).toBe(false);
  });

  it('converts canonical Vietnamese Tết dates accurately (bidirectional)', () => {
    // Tết Giáp Thìn: 2024-02-10 -> 01/01/2024 ÂL
    const tet2024 = solarToLunar(10, 2, 2024);
    expect(tet2024.day).toBe(1);
    expect(tet2024.month).toBe(1);
    expect(tet2024.year).toBe(2024);
    expect(tet2024.isLeap).toBe(false);
    expect(tet2024.isSoc).toBe(true);
    expect(tet2024.isVong).toBe(false);

    // Round-trip
    const back2024 = lunarToSolar(1, 1, 2024, false);
    expect(back2024).toEqual({ day: 10, month: 2, year: 2024, jdn: tet2024.jdn });

    // Tết Quý Mão: 2023-01-22
    const tet2023 = solarToLunar(22, 1, 2023);
    expect([tet2023.day, tet2023.month, tet2023.year]).toEqual([1, 1, 2023]);

    // Tết Ất Tỵ: 2025-01-29
    const tet2025 = solarToLunar(29, 1, 2025);
    expect([tet2025.day, tet2025.month, tet2025.year]).toEqual([1, 1, 2025]);
  });

  it('handles leap lunar months accurately (2023 nhuận tháng 2, 2025 nhuận tháng 6)', () => {
    expect(getLeapMonthOfLunarYear(2023)).toBe(2);
    expect(getLeapMonthOfLunarYear(2024)).toBeNull();
    expect(getLeapMonthOfLunarYear(2025)).toBe(6);

    // 2023-03-22 is 01/02 nhuận 2023
    const leap2023 = solarToLunar(22, 3, 2023);
    expect(leap2023.month).toBe(2);
    expect(leap2023.isLeap).toBe(true);
    expect(leap2023.day).toBe(1);

    const roundTrip = lunarToSolar(1, 2, 2023, true);
    expect(roundTrip).toEqual({ day: 22, month: 3, year: 2023, jdn: leap2023.jdn });

    // Invalid leap month in non-leap year returns null
    expect(lunarToSolar(1, 2, 2024, true)).toBeNull();
  });
});

describe('Shared Calendar Engine — Tử Vi vs Bát Tự Sexagenary Separation', () => {
  it('distinguishes Tử Vi (Lunar New Year) from Bát Tự (Lập Xuân) on 2024-02-06', () => {
    // 2024-02-06 12:00 UTC+7: AFTER Lập Xuân (2024-02-04 15:27 UTC+7), BEFORE Tết (2024-02-10)
    const lunar = solarToLunar(6, 2, 2024);
    expect(lunar.year).toBe(2023); // Still lunar year Quý Mão

    const ziwei = computeZiWeiPillars({
      lunarYear: lunar.year,
      lunarMonth: lunar.month,
      solarJdn: lunar.jdn,
      hour: 12,
    });
    expect(ziwei.year.label).toBe('Quý Mão');

    const wall = resolveLocalWallClock({
      year: 2024,
      month: 2,
      day: 6,
      hour: 12,
      minute: 0,
      timeZone: 'Asia/Ho_Chi_Minh',
    });
    const bazi = computeBaZiPillarsFromUtc({
      utcMs: wall.utcMs,
      localSolarYear: 2024,
      localSolarMonth: 2,
      localSolarDay: 6,
      localHour: 12,
    });
    expect(bazi.year.label).toBe('Giáp Thìn');
    expect(bazi.month.label).toBe('Bính Dần'); // Tháng Dần (Lập Xuân)
    expect(bazi.currentSolarTerm).toBe('Lập Xuân');
  });

  it('handles Giờ Tý (23:30) day advancement rule cleanly', () => {
    const jdn = jdFromDate(10, 2, 2024); // Giáp Thìn
    const earlyNext = computeZiWeiPillars({
      lunarYear: 2024,
      lunarMonth: 1,
      solarJdn: jdn,
      hour: 23,
      ziHourRule: 'early_zi_next_day',
    });
    const midnightSplit = computeZiWeiPillars({
      lunarYear: 2024,
      lunarMonth: 1,
      solarJdn: jdn,
      hour: 23,
      ziHourRule: 'midnight_split',
    });
    expect(earlyNext.day.label).toBe('Ất Tỵ');
    expect(earlyNext.hour.label).toBe('Bính Tý');
    expect(midnightSplit.day.label).toBe('Giáp Thìn');
    expect(midnightSplit.hour.label).toBe('Giáp Tý');
  });
});

describe('Shared Calendar Engine — Historical Timezone, DST & True Solar Time', () => {
  it('computes historical DST offset for America/New_York (winter vs summer)', () => {
    const winter = resolveLocalWallClock({
      year: 2024,
      month: 1,
      day: 15,
      hour: 12,
      minute: 0,
      timeZone: 'America/New_York',
    });
    const summer = resolveLocalWallClock({
      year: 2024,
      month: 7,
      day: 15,
      hour: 12,
      minute: 0,
      timeZone: 'America/New_York',
    });
    expect(winter.utcOffsetMinutes).toBe(-300);
    expect(winter.isDst).toBe(false);
    expect(summer.utcOffsetMinutes).toBe(-240);
    expect(summer.isDst).toBe(true);
  });

  it('detects day shift and canh giờ change under True Solar Time (Urumqi 00:30)', () => {
    // Urumqi is at 87.62°E on UTC+8 (120°E standard meridian) -> ~ -129.5 min longitude shift
    const tst = computeSolarTime({
      year: 2024,
      month: 5,
      day: 15,
      hour: 0,
      minute: 30,
      longitude: 87.6168,
      timeZone: 'Asia/Shanghai',
      standard: 'true_solar',
    });
    expect(tst.standardMeridianDeg).toBe(120);
    expect(tst.longitudeCorrectionMinutes).toBeLessThan(-125);
    expect(tst.dayShift).toBe(-1);
    expect(tst.effectiveTime.day).toBe(14);
    expect(tst.clockBranch).toBe('Tý');
    expect(tst.effectiveBranch).toBe('Hợi');
    expect(tst.branchChanged).toBe(true);
  });

  it('returns Equation of Time within physical bounds (-17 to +17 min)', () => {
    const eotFeb = equationOfTimeMinutes(jdFromDate(11, 2, 2024));
    const eotNov = equationOfTimeMinutes(jdFromDate(3, 11, 2024));
    expect(eotFeb).toBeLessThan(-10);
    expect(eotFeb).toBeGreaterThan(-17);
    expect(eotNov).toBeGreaterThan(12);
    expect(eotNov).toBeLessThan(18);
  });
});

describe('Shared Calendar Engine — Birth Time Accuracy Candidates', () => {
  it('resolves exact, period (including overnight), and unknown birth times', () => {
    const exact = resolveBirthTimeCandidates({ mode: 'exact', hour: 9 });
    expect(exact.isUncertain).toBe(false);
    expect(exact.branchNames).toEqual(['Tỵ']);

    const lateNight = resolveBirthTimeCandidates({ mode: 'period', periodPreset: 'late_night' });
    expect(lateNight.isUncertain).toBe(true);
    expect(lateNight.branchNames).toEqual(['Hợi', 'Tý', 'Sửu']);

    const unknown = resolveBirthTimeCandidates({ mode: 'unknown' });
    expect(unknown.isUncertain).toBe(true);
    expect(unknown.candidates.length).toBe(12);
  });
});

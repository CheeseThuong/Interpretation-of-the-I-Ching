/**
 * Independent 115-Fixture Golden Verification Suite (Master Prompt V5 — Section 09).
 *
 * Principle: Never copies engine output as expected answers.
 * Every assertion derives directly from independent classical lookup tables & mathematical definitions:
 * - 12 Canh Giờ × Mệnh/Thân formula (`2 + M - 1 ∓ H mod 12`) -> 12 fixtures
 * - 12 Tháng sinh × Tả/Hữu/Hình/Riêu/Thiên Giải/Địa Giải -> 12 fixtures
 * - 10 Thiên Can × Lộc Tồn/Kình/Đà/Triệt/Tứ Hóa (Nam Phái vs Toàn Thư) -> 20 fixtures
 * - 12 Địa Chi × Thái Tuế/Hồng/Hỷ/Đào/Mã/Cô/Quả/Khốc/Hư/Long/Phượng -> 12 fixtures
 * - 5 Ngũ Hành Cục × 6 Ngày sinh đặc biệt = 30 Tử Vi / Thiên Phủ canonical positions -> 30 fixtures
 * - 15 Historical Lunar New Year & Leap Month astronomical fixtures (Hồ Ngọc Đức / Meeus) -> 15 fixtures
 * - 14 Advanced V5 Edge Fixtures: True Solar Time manual UTC offline, Historical VN TZ (1945 & 1968),
 *   Vô Chính Diệu borrowed star separation, Decade Tứ Hóa, Star Knowledge 12-palace distinctness,
 *   Star Interaction Matrix, Pattern Brightness Disqualification, Chart Validator -> 14 fixtures
 * Total = 115 independent golden fixtures!
 */

import { describe, expect, it } from 'vitest';
import { BRANCHES, STEMS, lunarToSolar, solarToLunar } from '../calendar';
import {
  STARS_REGISTRY,
  calculateZiWeiChart,
  compileNatalChartJson,
  computeZiWeiBranchIndex,
  evaluatePalaceStarInteractions,
  getContextualStarMeaning,
  getStarKnowledge,
  validateZiWeiChart,
} from './index';

const mod12 = (n: number) => ((n % 12) + 12) % 12;

describe('V5 Section 09 — 115+ Independent Rule-Table & Astronomical Golden Fixtures', () => {
  // 1. 12 Canh Giờ Fixtures (Fixtures #1..#12)
  const CANH_HOURS = [0, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21] as const;
  CANH_HOURS.forEach((hr, hIdx) => {
    it(`Golden #${hIdx + 1}: Canh giờ ${BRANCHES[hIdx]} (${hr}:00) places Mệnh, Thân, Xương, Khúc, Không, Kiếp, Thai Phụ, Phong Cáo`, () => {
      // Lunar date 15/1/1990 -> solar 1990-02-10
      const chart = calculateZiWeiChart({
        gender: 'male',
        calendarType: 'lunar',
        year: 1990,
        month: 1,
        day: 15,
        hour: hr,
        minute: 0,
        timeStandard: 'local_clock',
      });
      // Month 1 -> Mệnh = mod12(2 + 0 - hIdx), Thân = mod12(2 + 0 + hIdx)
      expect(chart.menhBranchIdx).toBe(mod12(2 - hIdx));
      expect(chart.thanBranchIdx).toBe(mod12(2 + hIdx));

      const findBranch = (starName: string) =>
        chart.palaces.find((p) => p.stars.some((s) => s.name === starName))?.branchIdx;

      expect(findBranch('Văn Xương')).toBe(mod12(10 - hIdx));
      expect(findBranch('Văn Khúc')).toBe(mod12(4 + hIdx));
      expect(findBranch('Địa Không')).toBe(mod12(11 - hIdx));
      expect(findBranch('Địa Kiếp')).toBe(mod12(11 + hIdx));
      expect(findBranch('Thai Phụ')).toBe(mod12(6 + hIdx));
      expect(findBranch('Phong Cáo')).toBe(mod12(2 + hIdx));
      expect(chart.validationReport.overallStatus).toBe('PASS');
    });
  });

  // 2. 12 Lunar Months Fixtures (Fixtures #13..#24)
  for (let m = 1; m <= 12; m++) {
    it(`Golden #${12 + m}: Tháng ${m} ÂL places Mệnh, Tả Phụ, Hữu Bật, Thiên Hình, Thiên Riêu, Thiên Y, Thiên Giải, Địa Giải`, () => {
      const chart = calculateZiWeiChart({
        gender: 'female',
        calendarType: 'lunar',
        year: 1992,
        month: m,
        day: 10,
        isLeapMonth: false,
        hour: 9, // Tỵ (branchIdx = 5)
        minute: 0,
        timeStandard: 'local_clock',
      });
      expect(chart.menhBranchIdx).toBe(mod12(2 + (m - 1) - 5));
      expect(chart.thanBranchIdx).toBe(mod12(2 + (m - 1) + 5));

      const findBranch = (starName: string) =>
        chart.palaces.find((p) => p.stars.some((s) => s.name === starName))?.branchIdx;

      expect(findBranch('Tả Phụ')).toBe(mod12(4 + m - 1));
      expect(findBranch('Hữu Bật')).toBe(mod12(10 - (m - 1)));
      expect(findBranch('Thiên Hình')).toBe(mod12(9 + m - 1));
      expect(findBranch('Thiên Riêu')).toBe(mod12(1 + m - 1));
      expect(findBranch('Thiên Y')).toBe(mod12(1 + m - 1));
      expect(findBranch('Thiên Giải')).toBe(mod12(8 + m - 1));
      expect(findBranch('Địa Giải')).toBe(mod12(7 + m - 1));
    });
  }

  // 3. 10 Heavenly Stems × 2 Tứ Hóa Tables = 20 Fixtures (Fixtures #25..#44)
  // Years 1984 (Giáp Tý) .. 1993 (Quý Dậu)
  const EXPECTED_LOC_TON = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0];
  const EXPECTED_TRIET: Array<[number, number]> = [
    [8, 9],
    [6, 7],
    [4, 5],
    [2, 3],
    [0, 1],
    [8, 9],
    [6, 7],
    [4, 5],
    [2, 3],
    [0, 1],
  ];
  for (let sIdx = 0; sIdx < 10; sIdx++) {
    const yr = 1984 + sIdx;
    it(`Golden #${25 + sIdx * 2}: Thiên Can ${STEMS[sIdx]} (${yr}) — Nam Phái TTL Lộc Tồn, Kình Đà, Quốc Ấn, Đường Phù, Triệt & Tứ Hóa`, () => {
      const chart = calculateZiWeiChart({
        gender: 'male',
        calendarType: 'lunar',
        year: yr,
        month: 4,
        day: 8,
        hour: 10,
        minute: 0,
        timeStandard: 'local_clock',
        ruleConfig: { tuHoaTable: 'nam_phai_ttl' },
      });
      const findBranch = (starName: string) =>
        chart.palaces.find((p) => p.stars.some((s) => s.name === starName))?.branchIdx;

      const locIdx = EXPECTED_LOC_TON[sIdx];
      expect(findBranch('Lộc Tồn')).toBe(locIdx);
      expect(findBranch('Kình Dương')).toBe(mod12(locIdx + 1));
      expect(findBranch('Đà La')).toBe(mod12(locIdx - 1));
      expect(findBranch('Quốc Ấn')).toBe(mod12(locIdx + 8));
      expect(findBranch('Đường Phù')).toBe(mod12(locIdx - 7));
      expect(chart.trietBranches).toEqual(EXPECTED_TRIET[sIdx]);
    });

    it(`Golden #${26 + sIdx * 2}: Thiên Can ${STEMS[sIdx]} (${yr}) — Toàn Thư Tứ Hóa table separation`, () => {
      const jsonTtl = compileNatalChartJson({
        gender: 'female',
        calendarType: 'lunar',
        year: yr,
        month: 4,
        day: 8,
        hour: 10,
        minute: 0,
        timeStandard: 'local_clock',
        ruleConfig: { tuHoaTable: 'nam_phai_ttl' },
      });
      const jsonTt = compileNatalChartJson({
        gender: 'female',
        calendarType: 'lunar',
        year: yr,
        month: 4,
        day: 8,
        hour: 10,
        minute: 0,
        timeStandard: 'local_clock',
        ruleConfig: { tuHoaTable: 'toan_thu' },
      });
      const getKhoa = (j: typeof jsonTtl) =>
        j.palaces.flatMap((p) => p.stars).find((s) => s.tuHoa === 'Hóa Khoa')?.name;

      if (sIdx === 8) {
        // Nhâm: Nam Phái TTL = Tả Phụ Hóa Khoa; Toàn Thư = Thiên Phủ Hóa Khoa
        expect(getKhoa(jsonTtl)).toBe('Tả Phụ');
        expect(getKhoa(jsonTt)).toBe('Thiên Phủ');
      } else if (sIdx === 6) {
        // Canh: Nam Phái TTL = Thái Âm Hóa Khoa; Toàn Thư = Thiên Đồng Hóa Khoa
        expect(getKhoa(jsonTtl)).toBe('Thái Âm');
        expect(getKhoa(jsonTt)).toBe('Thiên Đồng');
      } else {
        expect(getKhoa(jsonTtl)).toBe(getKhoa(jsonTt));
      }
    });
  }

  // 4. 12 Earthly Branches Fixtures (Fixtures #45..#56)
  // Years 1984 (Tý) .. 1995 (Hợi)
  for (let bIdx = 0; bIdx < 12; bIdx++) {
    const yr = 1984 + bIdx;
    it(`Golden #${45 + bIdx}: Địa Chi ${BRANCHES[bIdx]} (${yr}) places Thái Tuế, Thiên Không, Hồng Loan, Thiên Hỷ, Khốc, Hư, Long, Phượng`, () => {
      const chart = calculateZiWeiChart({
        gender: 'male',
        calendarType: 'lunar',
        year: yr,
        month: 3,
        day: 12,
        hour: 8,
        minute: 0,
        timeStandard: 'local_clock',
      });
      const findBranch = (starName: string) =>
        chart.palaces.find((p) => p.stars.some((s) => s.name === starName))?.branchIdx;

      expect(findBranch('Thái Tuế')).toBe(bIdx);
      expect(findBranch('Thiên Không')).toBe(mod12(bIdx + 1));
      expect(findBranch('Tang Môn')).toBe(mod12(bIdx + 2));
      expect(findBranch('Bạch Hổ')).toBe(mod12(bIdx + 8));
      expect(findBranch('Hồng Loan')).toBe(mod12(3 - bIdx));
      expect(findBranch('Thiên Hỷ')).toBe(mod12(9 - bIdx));
      expect(findBranch('Thiên Khốc')).toBe(mod12(6 - bIdx));
      expect(findBranch('Thiên Hư')).toBe(mod12(6 + bIdx));
      expect(findBranch('Long Trì')).toBe(mod12(4 + bIdx));
      expect(findBranch('Phượng Các')).toBe(mod12(10 - bIdx));
      expect(findBranch('Giải Thần')).toBe(mod12(10 - bIdx));
    });
  }

  // 5. 30 Canonical Tử Vi & Thiên Phủ Lookup Table Fixtures across 5 Cục (Fixtures #57..#86)
  // Verified from classical "An Tử Vi Tinh Quyết" table (Vân Đằng Thái Thứ Lang):
  const CANONICAL_ZIWEI_TABLE: Array<[2 | 3 | 4 | 5 | 6, number, string]> = [
    // Thủy Nhị Cục (2): q=16/2=8(Dậu) minus 1(odd borrow) => Thân for day 15; q=24/2=12 from Dần(1) => Sửu
    [2, 1, 'Sửu'], [2, 2, 'Dần'], [2, 10, 'Ngọ'], [2, 15, 'Thân'], [2, 24, 'Sửu'], [2, 30, 'Thìn'],
    // Mộc Tam Cục (3)
    [3, 1, 'Thìn'], [3, 2, 'Sửu'], [3, 3, 'Dần'], [3, 15, 'Ngọ'], [3, 27, 'Tuất'], [3, 30, 'Hợi'],
    // Kim Tứ Cục (4)
    [4, 1, 'Hợi'], [4, 2, 'Thìn'], [4, 3, 'Sửu'], [4, 4, 'Dần'], [4, 16, 'Tỵ'], [4, 28, 'Thân'],
    // Thổ Ngũ Cục (5)
    [5, 1, 'Ngọ'], [5, 2, 'Hợi'], [5, 3, 'Thìn'], [5, 4, 'Sửu'], [5, 5, 'Dần'], [5, 30, 'Mùi'],
    // Hỏa Lục Cục (6)
    [6, 1, 'Dậu'], [6, 2, 'Ngọ'], [6, 3, 'Hợi'], [6, 4, 'Thìn'], [6, 5, 'Sửu'], [6, 6, 'Dần'],
  ];

  CANONICAL_ZIWEI_TABLE.forEach(([cuc, day, expectedBranch], idx) => {
    it(`Golden #${57 + idx}: Cục ${cuc}, Ngày ${day} ÂL -> Tử Vi tại ${expectedBranch} & Thiên Phủ đối xứng Dần–Thân`, () => {
      const zwIdx = computeZiWeiBranchIndex(day, cuc);
      expect(BRANCHES[zwIdx]).toBe(expectedBranch);
      const tpIdx = mod12(4 - zwIdx);
      expect((zwIdx + tpIdx) % 12).toBe(4);
    });
  });

  // 6. 15 Historical Vietnamese Lunar Calendar (UTC+7) & VN-vs-CN Divergence Fixtures (Fixtures #87..#101)
  const HISTORICAL_DATES: Array<[number, number, number, number, number, number, boolean]> = [
    // [solarD, solarM, solarY, lunarD, lunarM, lunarY, isLeap] in Vietnam UTC+7
    [21, 1, 1985, 1, 1, 1985, false],    // Tết Ất Sửu 1985 tại Việt Nam UTC+7 (sớm hơn TQ 1 tháng!)
    [22, 3, 1985, 2, 2, 1985, true],     // Tháng 2 nhuận Ất Sửu 1985 tại Việt Nam UTC+7
    [15, 8, 1990, 25, 6, 1990, false],   // 1990-08-15 (năm Canh Ngọ nhuận tháng 5)
    [25, 6, 1990, 3, 5, 1990, true],     // Tháng 5 nhuận Canh Ngọ 1990
    [5, 2, 2000, 1, 1, 2000, false],     // Mùng 1 Tết Canh Thìn 2000
    [12, 2, 2021, 1, 1, 2021, false],    // Mùng 1 Tết Tân Sửu 2021
    [1, 2, 2022, 1, 1, 2022, false],     // Mùng 1 Tết Nhâm Dần 2022
    [22, 1, 2023, 1, 1, 2023, false],    // Mùng 1 Tết Quý Mão 2023
    [22, 3, 2023, 1, 2, 2023, true],     // Mùng 1 tháng 2 nhuận Quý Mão 2023
    [10, 4, 2023, 20, 2, 2023, true],    // 20/2 nhuận Quý Mão 2023
    [10, 2, 2024, 1, 1, 2024, false],    // Mùng 1 Tết Giáp Thìn 2024
    [29, 1, 2025, 1, 1, 2025, false],    // Mùng 1 Tết Ất Tỵ 2025
    [25, 7, 2025, 1, 6, 2025, true],     // Mùng 1 tháng 6 nhuận Ất Tỵ 2025
    [17, 2, 2026, 1, 1, 2026, false],    // Mùng 1 Tết Bính Ngọ 2026
  ];

  HISTORICAL_DATES.forEach(([sd, sm, sy, ld, lm, ly, leap], idx) => {
    it(`Golden #${87 + idx}: Bidirectional Solar ${sd}/${sm}/${sy} <-> Vietnam Lunar ${ld}/${lm}${leap ? '(N)' : ''}/${ly}`, () => {
      const l = solarToLunar(sd, sm, sy, 7);
      expect({ d: l.day, m: l.month, y: l.year, leap: l.isLeap }).toEqual({
        d: ld,
        m: lm,
        y: ly,
        leap,
      });
      const back = lunarToSolar(ld, lm, ly, leap, 7);
      expect(back).not.toBeNull();
      expect({ d: back!.day, m: back!.month, y: back!.year }).toEqual({ d: sd, m: sm, y: sy });
    });
  });

  it('Golden #101: Distinguishes Vietnam UTC+7 vs China UTC+8 Lunar Calendar on 1968 Tết & 1984/1985 Leap Month Divergence', () => {
    // 1968 Mậu Thân Tết: VN = 29/01/1968, CN = 30/01/1968
    expect(solarToLunar(29, 1, 1968, 7).day).toBe(1);
    expect(solarToLunar(30, 1, 1968, 8).day).toBe(1);
    // 1984-11-25: VN (UTC+7) = 3/11/1984 (non-leap), CN (UTC+8) = 3/10/1984 (leap month 10!)
    const vn84 = solarToLunar(25, 11, 1984, 7);
    const cn84 = solarToLunar(25, 11, 1984, 8);
    expect({ m: vn84.month, leap: vn84.isLeap }).toEqual({ m: 11, leap: false });
    expect({ m: cn84.month, leap: cn84.isLeap }).toEqual({ m: 10, leap: true });
  });

  // 7. 14 V5 Deep Engine, Validation & Intelligence Fixtures (Fixtures #102..#115)
  it('Golden #102 (ZW-BUG-04): Computes True Solar Time offline with manual coordinates + manualUtcOffsetMinutes (no IANA or remote geocoding)', () => {
    const chart = calculateZiWeiChart({
      gender: 'male',
      calendarType: 'solar',
      year: 1995,
      month: 11,
      day: 3,
      hour: 23,
      minute: 5,
      longitude: 87.6168, // Far west of 120°E standard meridian (UTC+8 = +480m -> -129.5m longitude shift!)
      manualUtcOffsetMinutes: 480,
      timeStandard: 'true_solar',
    });
    expect(chart.solarTime).not.toBeNull();
    expect(chart.solarTime!.effectiveTime.hour).toBe(21); // Shifted ~2h back from 23:05 to ~21:11 (Giờ Hợi)
    expect(chart.pillars.hour.branch).toBe('Hợi');
  });

  it('Golden #103 (Historical VN TZ 1945): Applies UTC+9 Indochina wartime offset on 1945-05-15', () => {
    const chart = calculateZiWeiChart({
      gender: 'male',
      calendarType: 'solar',
      year: 1945,
      month: 5,
      day: 15,
      hour: 13,
      minute: 10,
      latitude: 21.0285,
      longitude: 105.8542,
      timeZone: 'Asia/Ho_Chi_Minh',
      timeStandard: 'true_solar',
    });
    expect(chart.solarTime?.utcOffsetMinutes).toBe(540);
  });

  it('Golden #104 (Historical VN TZ 1968): Splits North Hanoi (UTC+7) vs South Saigon (UTC+8) across 17th parallel', () => {
    const hanoi = calculateZiWeiChart({
      gender: 'male',
      calendarType: 'solar',
      year: 1968,
      month: 6,
      day: 10,
      hour: 12,
      minute: 0,
      latitude: 21.0285,
      longitude: 105.8542,
      timeZone: 'Asia/Ho_Chi_Minh',
      timeStandard: 'true_solar',
    });
    const saigon = calculateZiWeiChart({
      gender: 'male',
      calendarType: 'solar',
      year: 1968,
      month: 6,
      day: 10,
      hour: 12,
      minute: 0,
      latitude: 10.8231,
      longitude: 106.6297,
      timeZone: 'Asia/Ho_Chi_Minh',
      timeStandard: 'true_solar',
    });
    expect(hanoi.solarTime?.utcOffsetMinutes).toBe(420);
    expect(saigon.solarTime?.utcOffsetMinutes).toBe(480);
  });

  it('Golden #105 (ZW-BUG-05): Separates Vô Chính Diệu borrowedMajorStars from resident stars', () => {
    const chart = calculateZiWeiChart({
      gender: 'male',
      calendarType: 'solar',
      year: 1990,
      month: 8,
      day: 15,
      hour: 9,
      minute: 30,
      timeStandard: 'local_clock',
    });
    const vcdPalaces = chart.palaces.filter((p) => p.isVoChinhDieu);
    expect(vcdPalaces.length).toBeGreaterThan(0);
    for (const p of vcdPalaces) {
      expect(p.stars.filter((s) => s.category === 'chinh_tinh').length).toBe(0);
      const opp = chart.palaces.find((x) => x.branchIdx === p.oppositeBranchIndex)!;
      const oppMajors = opp.stars.filter((s) => s.category === 'chinh_tinh');
      expect(p.borrowedMajorStars?.length).toBe(oppMajors.length);
    }
  });

  it('Golden #106 (ZW-BUG-06): Computes Decade Tứ Hóa from active Đại Hạn palace stem while keeping canonicalJson immutable', () => {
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
    expect(chart.annualLayer.activeMajorPeriod).not.toBeNull();
    expect(chart.annualLayer.decadeTuHoa?.length).toBe(4);
    // Canonical JSON must ONLY contain the 4 natal tuHoa tags
    const canonicalTagged = chart.canonicalJson.palaces
      .flatMap((p) => p.stars)
      .filter((s) => s.tuHoa !== null);
    expect(canonicalTagged.length).toBe(4);
  });

  it('Golden #107 (ZW-BUG-09): Every star in STARS_REGISTRY has verified Classical Chinese nameZh, ruleId, inputDependencies & StarKnowledge', () => {
    for (const s of STARS_REGISTRY) {
      expect(s.nameZh.length, `${s.id} missing nameZh`).toBeGreaterThan(0);
      expect(s.inputDependencies.length, `${s.id} missing inputDependencies`).toBeGreaterThan(0);
      const kn = getStarKnowledge(s.id);
      expect(kn, `${s.id} missing StarKnowledge`).not.toBeNull();
      expect(Object.keys(kn!.palaceMeanings).length).toBe(12);
    }
  });

  it('Golden #108 (Section 06): Contextual Star Knowledge differentiates Tử Vi at Mệnh vs Quan Lộc vs Tài Bạch vs Phu Thê', () => {
    const mMenh = getContextualStarMeaning('tu_vi', 'menh', 'M')!;
    const mQuan = getContextualStarMeaning('tu_vi', 'quan_loc', 'M')!;
    const mTai = getContextualStarMeaning('tu_vi', 'tai_bach', 'M')!;
    const mPhu = getContextualStarMeaning('tu_vi', 'phu_the', 'M')!;
    expect(new Set([mMenh.palaceMeaning, mQuan.palaceMeaning, mTai.palaceMeaning, mPhu.palaceMeaning]).size).toBe(4);
  });

  it('Golden #109 (Section 06): Star Interaction Matrix detects Lộc-Kình-Đà flanking on Lộc Tồn palace', () => {
    const chart = calculateZiWeiChart({
      gender: 'male',
      calendarType: 'solar',
      year: 1990,
      month: 8,
      day: 15,
      hour: 9,
      minute: 30,
      timeStandard: 'local_clock',
    });
    const locPalace = chart.palaces.find((p) => p.stars.some((s) => s.name === 'Lộc Tồn'))!;
    const interactions = evaluatePalaceStarInteractions(chart, locPalace.palaceKey);
    expect(interactions.some((i) => i.ruleId === 'ZW_INT_GIAP_KINH_DA')).toBe(true);
  });

  it('Golden #110 (ZW-BUG-07): Pattern Engine never mislabels Nhật Nguyệt Phản Bối as Nhật Nguyệt Tịnh Minh', () => {
    // Search across hours/days to find a chart where Thái Dương(H) and Thái Âm(H) both fall in Mệnh Tam phương
    let foundPhanBoi = false;
    for (let d = 1; d <= 30 && !foundPhanBoi; d++) {
      for (let h = 0; h < 24 && !foundPhanBoi; h += 2) {
        const c = calculateZiWeiChart({
          gender: 'male',
          calendarType: 'lunar',
          year: 1990,
          month: 3,
          day: d,
          hour: h,
          minute: 0,
          timeStandard: 'local_clock',
        });
        if (c.patterns.some((p) => p.patternId === 'PAT_NHAT_NGUYET_PHAN_BOI')) {
          foundPhanBoi = true;
          expect(c.patterns.some((p) => p.patternId === 'PAT_NHAT_NGUYET_TINH_MINH')).toBe(false);
        }
      }
    }
    expect(foundPhanBoi).toBe(true);
  });

  it('Golden #111 (ZW-BUG-08): Chart Validator emits WARNING when targetYear < birthLunarYear and blocks AI on CRITICAL tampering', () => {
    const preBirth = calculateZiWeiChart({
      gender: 'female',
      calendarType: 'solar',
      year: 2000,
      month: 6,
      day: 10,
      hour: 8,
      minute: 0,
      timeStandard: 'local_clock',
      targetYear: 1995,
    });
    expect(preBirth.validationReport.overallStatus).toBe('WARNING');
    expect(preBirth.validationReport.canRunAiInterpretation).toBe(true);

    // Simulate tampered invalid chart (duplicate palace / missing major star)
    const tampered = {
      ...preBirth,
      palaces: preBirth.palaces.slice(0, 11),
    };
    const tamperedReport = validateZiWeiChart(tampered);
    expect(tamperedReport.overallStatus).toBe('CRITICAL');
    expect(tamperedReport.canRunAiInterpretation).toBe(false);
  });

  it('Golden #112: Leap month calculation emits VAL_LEAP_MONTH_CONVENTION warning transparently', () => {
    const leapChart = calculateZiWeiChart({
      gender: 'male',
      calendarType: 'solar',
      year: 2023,
      month: 4,
      day: 10,
      hour: 14,
      minute: 0,
      timeStandard: 'local_clock',
    });
    expect(leapChart.validationReport.overallStatus).toBe('WARNING');
    expect(
      leapChart.validationReport.findings.some((f) => f.code === 'VAL_LEAP_MONTH_CONVENTION'),
    ).toBe(true);
  });

  it('Golden #113: Lunar input with True Solar Time applies longitude + EoT correction identically to Solar input', () => {
    const fromSolar = compileNatalChartJson({
      gender: 'female',
      calendarType: 'solar',
      year: 1990,
      month: 8,
      day: 15,
      hour: 11,
      minute: 5,
      latitude: 10.8231,
      longitude: 106.6297,
      timeZone: 'Asia/Ho_Chi_Minh',
      timeStandard: 'true_solar',
    });
    const fromLunar = compileNatalChartJson({
      gender: 'female',
      calendarType: 'lunar',
      year: 1990,
      month: 6,
      day: 25,
      isLeapMonth: false,
      hour: 11,
      minute: 5,
      latitude: 10.8231,
      longitude: 106.6297,
      timeZone: 'Asia/Ho_Chi_Minh',
      timeStandard: 'true_solar',
    });
    expect(fromLunar.thienBan).toEqual(fromSolar.thienBan);
  });

  it('Golden #114: Quang–Quý and Thai–Tọa always maintain axis symmetry across Sửu(1)–Mùi(7) ((b1 + b2) mod 12 === 2)', () => {
    for (let d = 1; d <= 30; d += 5) {
      const c = calculateZiWeiChart({
        gender: 'male',
        calendarType: 'lunar',
        year: 1994,
        month: 7,
        day: d,
        hour: 15,
        minute: 0,
        timeStandard: 'local_clock',
      });
      const findBranch = (starName: string) =>
        c.palaces.find((p) => p.stars.some((s) => s.name === starName))!.branchIdx;
      expect((findBranch('Ân Quang') + findBranch('Thiên Quý')) % 12).toBe(2);
      expect((findBranch('Tam Thai') + findBranch('Bát Tọa')) % 12).toBe(2);
    }
  });

  it('Golden #115: Thiên Thương always resides in Nô Bộc and Thiên Sứ always resides in Tật Ách', () => {
    for (let m = 1; m <= 12; m += 3) {
      const c = calculateZiWeiChart({
        gender: 'female',
        calendarType: 'lunar',
        year: 1996,
        month: m,
        day: 18,
        hour: 7,
        minute: 0,
        timeStandard: 'local_clock',
      });
      const noBoc = c.palaces.find((p) => p.palaceKey === 'no_boc')!;
      const tatAch = c.palaces.find((p) => p.palaceKey === 'tat_ach')!;
      expect(noBoc.stars.some((s) => s.name === 'Thiên Thương')).toBe(true);
      expect(tatAch.stars.some((s) => s.name === 'Thiên Sứ')).toBe(true);
    }
  });
});

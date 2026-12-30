import { describe, expect, it } from 'vitest';
import {
  computeAnnualFlyingStars,
  evaluateAgeCompatibility,
  evaluateApartmentFloorAndHouseNumber,
  evaluateConstructionYear,
  getAnnualCenterFlyingStar,
  getLifestyleFengShuiRecommendations,
  scanBestConstructionYears,
  suggestAgeBorrowCandidates,
} from './fengShuiExtendedEngine.js';
import { computeBatTrachProfile, evaluateHouseOrientation } from './batTrachEngine.js';
import { evaluateHopBan } from '../synastry/hopBanEngine.js';

describe('Phase 3 — Multi-Year Feng Shui, Hà Đồ Living Space, Construction Scanner & 2-Chart Synastry', () => {
  it('computes classical Huyền Không Phi Tinh & 5 Afflictions accurately for 2026, 2027, 2028', () => {
    // Center stars: 2026 = 1, 2027 = 9, 2028 = 8
    expect(getAnnualCenterFlyingStar(2026)).toBe(1);
    expect(getAnnualCenterFlyingStar(2027)).toBe(9);
    expect(getAnnualCenterFlyingStar(2028)).toBe(8);

    const fs2026 = computeAnnualFlyingStars(2026, 6);
    const fs2027 = computeAnnualFlyingStars(2027, 1);
    const fs2028 = computeAnnualFlyingStars(2028, 10);

    // Every year has 9 unique sectors with distinct stars 1..9
    for (const report of [fs2026, fs2027, fs2028]) {
      expect(report.cells).toHaveLength(9);
      const starNums = new Set(report.cells.map((c) => c.annualStar.number));
      expect(starNums.size).toBe(9);
      const monthlyNums = new Set(report.cells.map((c) => c.monthlyStar?.number));
      expect(monthlyNums.size).toBe(9);
      expect(report.activations.taiLoc.length).toBeGreaterThan(0);
      expect(report.activations.vanXuong.length).toBeGreaterThan(0);
      expect(report.activations.daoHoa.length).toBeGreaterThan(0);
    }

    // Exact Ngũ Hoàng & Nhị Hắc & Thái Tuế & Tam Sát positions
    expect(fs2026.afflictions.nguHoang.sector).toBe('Nam');
    expect(fs2026.afflictions.nhiHac.sector).toBe('Tây Bắc');
    expect(fs2026.afflictions.thaiTue.sector).toBe('Nam');
    expect(fs2026.afflictions.tamSat.sector).toBe('Bắc');

    expect(fs2027.afflictions.nguHoang.sector).toBe('Bắc');
    expect(fs2027.afflictions.nhiHac.sector).toBe('Tây');
    expect(fs2027.afflictions.thaiTue.sector).toBe('Tây Nam');
    expect(fs2027.afflictions.tamSat.sector).toBe('Tây');

    expect(fs2028.afflictions.nguHoang.sector).toBe('Tây Nam');
    expect(fs2028.afflictions.nhiHac.sector).toBe('Đông Bắc');
    expect(fs2028.afflictions.thaiTue.sector).toBe('Tây Nam');
    expect(fs2028.afflictions.tamSat.sector).toBe('Nam');
  });

  it('scores Bát Trạch house orientation (%) accurately with 4-part remediation', () => {
    const profile = computeBatTrachProfile(1995, 'male');
    const bestDir = profile.goodDirections[0].direction;
    const worstDir = profile.badDirections[0].direction;

    const goodEval = evaluateHouseOrientation(profile, bestDir);
    const badEval = evaluateHouseOrientation(profile, worstDir);

    expect(goodEval.compatibilityPercent).toBeGreaterThanOrEqual(85);
    expect(goodEval.starInfo.isAuspicious).toBe(true);
    expect(badEval.compatibilityPercent).toBeLessThan(60);
    expect(badEval.starInfo.isAuspicious).toBe(false);
    expect(badEval.remediationPlan.stoveAdvice.length).toBeGreaterThan(20);
    expect(badEval.remediationPlan.mediatorColors.length).toBeGreaterThan(20);
    expect(badEval.remediationPlan.altarPlacement.length).toBeGreaterThan(20);
    expect(badEval.remediationPlan.bedAndDeskAdvice.length).toBeGreaterThan(20);
  });

  it('applies exact Hà Đồ last-digit element mapping (1–6 Thủy, 2–7 Hỏa, 3–8 Mộc, 4–9 Kim, 5–0 Thổ)', () => {
    const expectedElementByDigit: Record<number, string> = {
      1: 'Thủy',
      6: 'Thủy',
      2: 'Hỏa',
      7: 'Hỏa',
      3: 'Mộc',
      8: 'Mộc',
      4: 'Kim',
      9: 'Kim',
      5: 'Thổ',
      0: 'Thổ',
    };

    for (const [digitStr, expectedEl] of Object.entries(expectedElementByDigit)) {
      const num = 10 + Number(digitStr);
      const res = evaluateApartmentFloorAndHouseNumber('Kim', num);
      expect(res.lastDigit).toBe(Number(digitStr));
      expect(res.digitElement).toBe(expectedEl);
    }

    // Owner Kim: Thổ (5/0) generates Kim -> 94%, Hỏa (2/7) controls Kim -> 38%
    const sinhKim = evaluateApartmentFloorAndHouseNumber('Kim', 15);
    const khacKim = evaluateApartmentFloorAndHouseNumber('Kim', 17);
    expect(sinhKim.scorePercent).toBe(94);
    expect(khacKim.scorePercent).toBe(38);
    expect(sinhKim.scorePercent).toBeGreaterThan(khacKim.scorePercent);

    const lifestyle = getLifestyleFengShuiRecommendations('Mộc');
    expect(lifestyle.generatingElement).toBe('Thủy');
    expect(lifestyle.luckyDigits).toEqual(expect.arrayContaining([3, 8, 1, 6]));
    expect(lifestyle.luckyPlants.length).toBeGreaterThanOrEqual(3);
  });

  it('evaluates Tam Tai / Kim Lâu / Hoang Ốc / Thái Tuế across 15 years and returns strictly clean borrow-age candidates', () => {
    const ev2026 = evaluateConstructionYear(1992, 2026);
    expect(ev2026.lunarAge).toBe(35);
    expect(ev2026.score).toBeGreaterThanOrEqual(10);
    expect(ev2026.score).toBeLessThanOrEqual(100);

    const scan = scanBestConstructionYears(1992, 2026, 15);
    expect(scan.allYears).toHaveLength(15);
    expect(scan.top5BestYears).toHaveLength(5);
    for (let i = 1; i < scan.top5BestYears.length; i++) {
      expect(scan.top5BestYears[i - 1].score).toBeGreaterThanOrEqual(scan.top5BestYears[i].score);
    }

    const candidates = suggestAgeBorrowCandidates(2027);
    expect(candidates.length).toBeGreaterThan(0);
    for (const c of candidates) {
      const check = evaluateConstructionYear(c.birthYear, 2027);
      expect(check.tamTai.isHit).toBe(false);
      expect(check.kimLau.isHit).toBe(false);
      expect(check.hoangOc.isHit).toBe(false);
      expect(check.thaiTue.isHit).toBe(false);
    }
  });

  it('evaluates Age Compatibility and 2-Chart Tử Vi Synastry with Mệnh–Phu Thê / Nô Bộc highlights', () => {
    const compat = evaluateAgeCompatibility({
      yearA: 1995,
      genderA: 'male',
      yearB: 1997,
      genderB: 'female',
    });
    expect(compat.overallScore).toBeGreaterThanOrEqual(0);
    expect(compat.overallScore).toBeLessThanOrEqual(100);
    expect(compat.criteria).toHaveLength(4);

    const synastry = evaluateHopBan({
      personAInput: {
        fullName: 'Người A',
        gender: 'male',
        calendarType: 'solar',
        year: 1995,
        month: 5,
        day: 12,
        hour: 9,
        minute: 0,
        timeStandard: 'local_clock',
        targetYear: 2026,
      },
      personBInput: {
        fullName: 'Người B',
        gender: 'female',
        calendarType: 'solar',
        year: 1997,
        month: 9,
        day: 20,
        hour: 15,
        minute: 0,
        timeStandard: 'local_clock',
        targetYear: 2026,
      },
      mode: 'HON_NHAN',
    });
    expect((synastry.elementSynergySummary ?? '').length).toBeGreaterThan(15);
    expect((synastry.menhCrossPalaceHighlights ?? []).length).toBeGreaterThanOrEqual(2);
    expect(synastry.crossPhiHoa.length).toBeGreaterThan(0);
  });
});

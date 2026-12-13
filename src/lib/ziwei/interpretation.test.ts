import { describe, expect, it } from 'vitest';
import { calculateZiWeiChart } from './engine';
import { buildFullNatalReport } from './interpretationEngine';
import { runConsistencyValidation } from './consistencyValidator';

describe('Phase 07 — Full 12-Palace Report, 4+4 Axes, 8 Chapters & Consistency Validation', () => {
  const chart = calculateZiWeiChart({
    fullName: 'Nghiên cứu mẫu 1990',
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

  it('generates complete A–M sections for all 12 palaces, dedicated Cung Thân, 4+4 axes, and 8 3-tier chapters', () => {
    const report = buildFullNatalReport(chart);

    expect(report.part2HumanProfile.length).toBe(10);
    expect(report.part3TwelvePalaces.length).toBe(12);
    for (const p of report.part3TwelvePalaces) {
      expect(p.sections.A_overview.length).toBeGreaterThan(20);
      expect(p.sections.B_residentStars.length).toBeGreaterThan(0);
      expect(p.sections.C_starCombinations.length).toBeGreaterThan(10);
      expect(p.sections.D_trineAnalysis.length).toBe(2);
      expect(p.sections.E_oppositeAnalysis.length).toBeGreaterThan(10);
      expect(p.sections.F_additionalRelations.length).toBeGreaterThan(10);
      expect(p.sections.G_favorablePoints.length).toBeGreaterThan(0);
      expect(p.sections.H_cautionPoints.length).toBeGreaterThan(0);
      expect(p.sections.I_logicalSynthesis.length).toBeGreaterThan(10);
      expect(p.sections.J_temporalContext).toContain('2026');
      expect(p.sections.K_realLifeInterpretation.length).toBeGreaterThan(10);
      expect(p.sections.L_practicalAdvice.length).toBeGreaterThan(0);
      expect(p.sections.M_classicalEvidence.ruleIds.length).toBeGreaterThan(0);
      // V5 Section 10 & 11: Full A–N 14 sections + 8-layer reasoning trace
      expect(p.sectionsV5.B_majorStars.length).toBeGreaterThan(0);
      expect(p.sectionsV5.N_classicalCitations.length).toBeGreaterThan(0);
      expect(p.eightLayerTrace.length).toBe(8);
    }

    // Cung Thân dedicated analysis does not assert absolute age 30 rule
    expect(report.part3ThanPalace.thanPalaceName).toBe(chart.thanCuPalaceName);
    expect(report.part3ThanPalace.temporalNote).toContain('không ấn định cứng');

    // 4 Structural Tam Phương Tứ Chính + 4 Thematic groups properly distinguished
    expect(report.part4Axes.length).toBe(8);
    expect(report.part4Axes.filter((a) => a.relationCategory === 'tam_phuong_tu_chinh').length).toBe(4);
    expect(report.part4Axes.filter((a) => a.relationCategory === 'thematic_group').length).toBe(4);

    // 12 Chapters with 4-tier layout (V3 Section 17)
    expect(report.part4Chapters.length).toBe(12);
    for (const ch of report.part4Chapters) {
      expect(ch.tier1Practical.overview.length).toBeGreaterThan(10);
      expect(ch.tier2Technical.starsAndCombinations.length).toBeGreaterThan(10);
      expect(ch.tier3InterPalace.crossPalaceLogic.length).toBeGreaterThan(10);
      expect(ch.tier4Evidence.ruleIds.length).toBeGreaterThan(0);
    }
  });

  it('passes Consistency Validation Engine cleanly and catches fabricated numeric scores or absolutes', () => {
    const report = buildFullNatalReport(chart);
    const cleanAudit = runConsistencyValidation(chart, report);
    expect(cleanAudit.passed).toBe(true);
    expect(cleanAudit.failedChecks).toBe(0);

    // Inject forbidden fake score (81/100) and medical absolute -> validator MUST catch both!
    const taintedAudit = runConsistencyValidation(chart, report, [
      'Điểm vận khí đạt 81/100 và chắc chắn sẽ mắc bệnh năm nay.',
    ]);
    expect(taintedAudit.passed).toBe(false);
    expect(taintedAudit.checks.find((c) => c.checkId === 'SEM_NO_FAKE_SCORES')?.passed).toBe(false);
    expect(taintedAudit.checks.find((c) => c.checkId === 'SEM_NO_FORBIDDEN_ABSOLUTES')?.passed).toBe(false);
  });
});


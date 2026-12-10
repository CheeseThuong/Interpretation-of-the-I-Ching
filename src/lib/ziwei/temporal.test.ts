import { describe, expect, it } from 'vitest';
import { calculateZiWeiChart } from './engine';
import {
  buildHistoricalReview,
  compareBirthTimeCandidates,
  computeTemporalSnapshot,
  computeTieuHanBranch,
} from './temporalEngine';
import { BRANCHES } from '../calendar';

describe('Phase 08 — Temporal Engine, Tiểu Hạn, Lưu Nguyệt, Historical Review & Birth Time Explorer', () => {
  const baseInput = {
    fullName: 'Temporal Test 1990',
    gender: 'male' as const,
    calendarType: 'solar' as const,
    year: 1990,
    month: 8,
    day: 15,
    hour: 9,
    minute: 30,
    timeStandard: 'local_clock' as const,
    targetYear: 2026,
  };
  const chart = calculateZiWeiChart(baseInput);

  it('computes Tiểu Hạn separately from Lưu Thái Tuế (Male clockwise vs Female counter-clockwise)', () => {
    // 1990 Canh Ngọ (branchIdx=6, nhóm Dần-Ngọ-Tuất) -> khởi Thìn (4)
    expect(BRANCHES[computeTieuHanBranch(6, 1, 'male')]).toBe('Thìn');
    expect(BRANCHES[computeTieuHanBranch(6, 2, 'male')]).toBe('Tỵ');
    expect(BRANCHES[computeTieuHanBranch(6, 2, 'female')]).toBe('Mão');
  });

  it('produces 12 Lưu Nguyệt months with leap-month detection and preserves natal invariance', () => {
    const snap2025 = computeTemporalSnapshot(chart, 2025); // 2025 has leap month 6
    const snap2026 = computeTemporalSnapshot(chart, 2026);

    expect(snap2025.months.length).toBe(12);
    expect(snap2025.leapLunarMonth).toBe(6);
    expect(snap2025.months.find((m) => m.lunarMonth === 6)?.isLeapMonthYear).toBe(true);
    expect(snap2026.leapLunarMonth).toBeNull();
    expect(snap2026.yearPillar.label).toBe('Bính Ngọ');
    expect(snap2026.luuThaiTueBranch).toBe('Ngọ');
  });

  it('generates 3 preceding years by default for Historical Review', () => {
    const history = buildHistoricalReview(chart, 2026, 3);
    expect(history.map((h) => h.year)).toEqual([2023, 2024, 2025]);
    expect(history.every((h) => h.months.length === 12)).toBe(true);
  });

  it('compares multiple birth time candidates qualitatively without fabricated probabilities', () => {
    const cmp = compareBirthTimeCandidates(baseInput, [8, 10, 12]);
    expect(cmp.candidates.length).toBe(3);
    expect(cmp.invariants.some((x) => x.includes('Canh Ngọ'))).toBe(true);
    // Different hours shift Mệnh branch cleanly
    const uniqueMenh = new Set(cmp.candidates.map((c) => c.menhBranch));
    expect(uniqueMenh.size).toBe(3);
  });
});


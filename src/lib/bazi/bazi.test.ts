import { describe, expect, it } from 'vitest';
import { calculateBaZiChart, computeTenGod, synthesizeZiWeiAndBaZi } from './index';
import { calculateZiWeiChart } from '../ziwei';

describe('Phase 09 — Bát Tự Engine & Tử Vi × Bát Tự Cross-Method Synthesis', () => {
  it('computes canonical Ten Gods (Thập Thần) accurately for Giáp Day Master', () => {
    // Giáp (0, Dương Mộc): Giáp=Tỷ Kiên, Ất=Kiếp Tài, Bính=Thực Thần, Đinh=Thương Quan,
    // Mậu=Thiên Tài, Kỷ=Chính Tài, Canh=Thất Sát, Tân=Chính Quan, Nhâm=Thiên Ấn, Quý=Chính Ấn
    expect(computeTenGod(0, 0)).toBe('Tỷ Kiên');
    expect(computeTenGod(0, 1)).toBe('Kiếp Tài');
    expect(computeTenGod(0, 2)).toBe('Thực Thần');
    expect(computeTenGod(0, 3)).toBe('Thương Quan');
    expect(computeTenGod(0, 4)).toBe('Thiên Tài');
    expect(computeTenGod(0, 5)).toBe('Chính Tài');
    expect(computeTenGod(0, 6)).toBe('Thất Sát');
    expect(computeTenGod(0, 7)).toBe('Chính Quan');
    expect(computeTenGod(0, 8)).toBe('Thiên Ấn');
    expect(computeTenGod(0, 9)).toBe('Chính Ấn');
  });

  it('computes Four Pillars via Solar Terms, Tàng Can, Vượng Suy & 8 Đại Vận cycles', () => {
    const bazi = calculateBaZiChart({
      gender: 'male',
      calendarType: 'solar',
      year: 1990,
      month: 8,
      day: 15,
      hour: 9,
      minute: 30,
      targetYear: 2026,
    });

    expect(bazi.pillars.year.pillar.label).toBe('Canh Ngọ');
    // 1990-08-15 is after Lập Thu (~Aug 7-8) -> Tháng Thân (Giáp Thân for Canh year)
    expect(bazi.pillars.month.pillar.label).toBe('Giáp Thân');
    expect(bazi.pillars.day.stemTenGod).toBe('Nhật Chủ');
    expect(bazi.pillars.year.hiddenStems.length).toBeGreaterThan(0);
    expect(bazi.luckCycles.length).toBe(8);
    expect(bazi.luckDirection).toBe('Thuận hành'); // Dương Nam (Canh = Dương, male)
    expect(bazi.strengthAssessment.methodNote).toContain('không đếm số lượng Ngũ Hành');
  });

  it('synthesizes Tử Vi × Bát Tự across 6 structured axes without conflating Cục and Nhật Chủ', () => {
    const input = {
      fullName: 'Hội Luận 1990',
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
    const ziwei = calculateZiWeiChart(input);
    const bazi = calculateBaZiChart(input);
    const synthesis = synthesizeZiWeiAndBaZi(ziwei, bazi);

    expect(synthesis.axes.length).toBe(6);
    expect(synthesis.methodologyDisclaimer).toContain('không đồng nhất Ngũ Hành Cục');
    for (const axis of synthesis.axes) {
      expect(axis.ziweiFinding.length).toBeGreaterThan(10);
      expect(axis.baziFinding.length).toBeGreaterThan(10);
      expect(axis.differences.length).toBeGreaterThan(10);
      expect(axis.synthesis.length).toBeGreaterThan(10);
    }
  });
});


import { describe, expect, it } from 'vitest';
import { calculateZiWeiChart } from './engine';

/**
 * TDD Reproduction & Independent Fixture Suite (Phase 1 — Gate 1).
 *
 * Principle 3: Never copy engine output as expected answers.
 * - First 3 tests reproduce exact mathematically-defined bugs from AUDIT.md (R1, R4, R5).
 * - Next 5 `it.todo` items reserve independent Nam Phái fixtures documented in FIXTURES_NEEDED.md.
 */
describe('Phase 1 TDD — Reproducing Missing Stars & Calendar Boundary Bugs', () => {
  it('R1: places all 108 canonical Nam Phái stars (not just 64) including Đào Hoa, Hồng Loan, Thiên Hình, Thiên Riêu, Quang Quý, Thai Tọa', () => {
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

    const natalStars = chart.palaces.flatMap((p) =>
      p.stars.filter((s) => s.temporalLayer === 'natal'),
    );
    const names = new Set(natalStars.map((s) => s.name));

    expect(natalStars.length).toBe(108);
    for (const mustExist of [
      'Đào Hoa',
      'Hồng Loan',
      'Thiên Hỷ',
      'Thiên Hình',
      'Thiên Riêu',
      'Thiên Y',
      'Cô Thần',
      'Quả Tú',
      'Long Trì',
      'Phượng Các',
      'Giải Thần',
      'Thiên Khốc',
      'Thiên Hư',
      'Ân Quang',
      'Thiên Quý',
      'Tam Thai',
      'Bát Tọa',
      'Thai Phụ',
      'Phong Cáo',
      'Quốc Ấn',
      'Đường Phù',
      'Lưu Hà',
      'Thiên Trù',
      'Thiên Quan',
      'Thiên Phúc',
      'Thiên Không',
      'Thiên Đức',
      'Nguyệt Đức',
      'Hoa Cái',
      'Kiếp Sát',
      'Phá Toái',
      'Thiên Giải',
      'Địa Giải',
      'Thiên Tài',
      'Thiên Thọ',
      'Đẩu Quân',
      'Thiên La',
      'Địa Võng',
      'Thiên Thương',
      'Thiên Sứ',
    ]) {
      expect(names.has(mustExist), `Missing star: ${mustExist}`).toBe(true);
    }
  });

  it('R5a: advances BOTH lunarDate and day/year pillars on Early Zi (23:30 on Lunar New Year Eve 2024-02-09 -> Mùng 1 Tết Giáp Thìn 2024)', () => {
    // Astronomical fact: Mùng 1 Tết Giáp Thìn is 2024-02-10 (UTC+7).
    // At 23:30 on 2024-02-09 (30 Tết Quý Mão) under `early_zi_next_day`, the chart MUST belong to Mùng 1/1/2024 Giáp Thìn!
    const chart = calculateZiWeiChart({
      gender: 'female',
      calendarType: 'solar',
      year: 2024,
      month: 2,
      day: 9,
      hour: 23,
      minute: 30,
      timeStandard: 'local_clock',
      ziHourRule: 'early_zi_next_day',
      targetYear: 2026,
    });

    expect(chart.lunarDate.year).toBe(2024);
    expect(chart.lunarDate.month).toBe(1);
    expect(chart.lunarDate.day).toBe(1);
    expect(chart.pillars.year.label).toBe('Giáp Thìn');
  });

  it('R5c: applies leapMonthRule = split_15th on leap month day > 15 (2023-04-10 = 20/2 nhuận Quý Mão -> Mệnh/Thân/Tả Hữu computed as month 3)', () => {
    // Independent rule arithmetic:
    // 2023-04-10 is 20/2 nhuận (day 20 > 15) -> effective month = 3, hour 14:15 = Mùi (branchIdx = 7).
    // Mệnh formula from Dần(2): mod12(2 + (3 - 1) - 7) = mod12(-3) = 9 (Dậu).
    // (Whereas bug without split_15th used month 2 -> mod12(2 + 1 - 7) = 8 = Thân!)
    const chart = calculateZiWeiChart({
      gender: 'male',
      calendarType: 'solar',
      year: 2023,
      month: 4,
      day: 10,
      hour: 14,
      minute: 15,
      timeStandard: 'local_clock',
      targetYear: 2026,
    });

    expect(chart.lunarDate.isLeap).toBe(true);
    expect(chart.lunarDate.month).toBe(2);
    expect(chart.lunarDate.day).toBe(20);
    expect(chart.menhBranchIdx).toBe(9); // Dậu under default split_15th
  });
});

describe('Phase 1 Independent Reference Chart Fixtures (FIXTURES_NEEDED.md)', () => {
  it.todo('Fixture 1 (Dương Nam ca thường — 15/08/1990 09:30): đối chiếu 108 sao từ nguồn Nam Phái độc lập của người dùng');
  it.todo('Fixture 2A (Âm Nữ giờ Tý sớm — 19/10/1991 23:30): đối chiếu ranh giới giờ Tý sớm sang ngày 20/10');
  it.todo('Fixture 2B (Âm Nữ giờ Tý muộn — 20/10/1991 00:30): đối chiếu đồng nhất với 2A ở chế độ early_zi_next_day');
  it.todo('Fixture 3 (Âm Nam tháng nhuận ngày > 15 — 10/04/2023 14:15, 20/2 nhuận Quý Mão): đối chiếu quy tắc split_15th');
  it.todo('Fixture 4 (Dương Nữ giáp ranh trước/sau Mùng 1 Tết — 05/02/2024 vs 12/02/2024 06:00): đối chiếu mốc đổi năm Tết Âm lịch vs Lập Xuân');
});


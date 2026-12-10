import { describe, expect, it } from 'vitest';
import { castQiMenBoard } from './qimenEngine';

describe('Phase R9 / P10-01 — Thời Gia Kỳ Môn Độn Giáp (Sách Bổ Chuyển Bàn)', () => {
  it('computes valid Dương Độn board with 9 unique palaces, 8 unique stars, 8 unique doors & 8 unique deities', () => {
    // 2024-02-10 10:00 (Lập Xuân, Giáp Thìn ngày -> Phù Đầu Giáp Thìn -> Hạ Nguyên -> Lập Xuân Hạ Nguyên = Dương Độn Nhị Cục [8,5,2])
    const board = castQiMenBoard({
      year: 2024,
      month: 2,
      day: 10,
      hour: 10,
      minute: 0,
    });

    expect(board.solarTerm).toBe('Lập Xuân');
    expect(board.dunType).toBe('Dương Độn');
    expect(board.yuanName).toBe('Hạ Nguyên');
    expect(board.juNumber).toBe(2);
    expect(board.palaces.length).toBe(9);

    const outer = board.palaces.filter((p) => p.palaceNumber !== 5);
    expect(new Set(outer.map((p) => p.star)).size).toBe(8);
    expect(new Set(outer.map((p) => p.door)).size).toBe(8);
    expect(new Set(outer.map((p) => p.deity)).size).toBe(8);
    expect(new Set(board.palaces.map((p) => p.earthStem)).size).toBe(9);
  });

  it('switches cleanly to Âm Độn after Hạ Chí', () => {
    const summer = castQiMenBoard({
      year: 2026,
      month: 7,
      day: 15,
      hour: 14,
      minute: 0,
    });
    expect(summer.dunType).toBe('Âm Độn');
    expect(summer.juNumber).toBeGreaterThanOrEqual(1);
    expect(summer.juNumber).toBeLessThanOrEqual(9);
    expect(summer.palaces.filter((p) => p.isZhiFuPalace).length).toBe(1);
    expect(summer.palaces.filter((p) => p.isZhiShiPalace).length).toBe(1);
  });
});


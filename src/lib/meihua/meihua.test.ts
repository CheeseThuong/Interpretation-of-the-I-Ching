import { describe, expect, it } from 'vitest';
import { castMeiHua } from './meihuaEngine';

describe('Phase R9 / P10-01 — Mai Hoa Dịch Số Engine', () => {
  it('casts deterministic time-based Mai Hoa hexagram with Primary, Nuclear, Changed & Thể-Dụng', () => {
    // 2024-02-10 = 01/01/2024 ÂL, Giáp Thìn (branchIdx=4 -> yearNum=5), hour 10:00 (Tỵ, branchIdx=5 -> hourNum=6)
    // upperSeed = 5 + 1 + 1 = 7 (Cấn 001), lowerSeed = 7 + 6 = 13 -> mod 8 = 5 (Tốn 011), movingLine = 13 -> mod 6 = 1
    // Primary = Sơn Phong Cổ (#18: upper 001, lower 011), moving line 1 (lower) -> Thể = Cấn (Thổ), Dụng = Tốn (Mộc)
    const res = castMeiHua({
      method: 'time',
      question: 'Kiểm chứng thuật toán Mai Hoa theo thời gian',
      year: 2024,
      month: 2,
      day: 10,
      hour: 10,
      minute: 0,
    });

    expect(res.primary.upper.name).toBe('Cấn');
    expect(res.primary.lower.name).toBe('Tốn');
    expect(res.primary.no).toBe(18); // Sơn Phong Cổ
    expect(res.movingLine).toBe(1);
    expect(res.theDung.thePosition).toBe('upper');
    expect(res.theDung.theTrigram.name).toBe('Cấn');
    expect(res.theDung.dungTrigram.name).toBe('Tốn');
    // Flip line 1 of '011' -> '111' (Càn) => Sơn Thiên Đại Súc (#26)
    expect(res.changed.no).toBe(26);
    expect(res.changed.lower.name).toBe('Càn');
  });

  it('casts number-based Mai Hoa hexagram accurately', () => {
    // num1=1 (Càn 111), num2=8 (Khôn 000), num3=3 -> moving = (1+8+3)=12 -> line 6 (upper moving)
    const res = castMeiHua({
      method: 'numbers',
      question: 'Khởi quẻ theo số 1, 8, 3',
      year: 2026,
      month: 5,
      day: 15,
      hour: 12,
      num1: 1,
      num2: 8,
      num3: 3,
    });
    expect(res.primary.no).toBe(12); // Thiên Địa Bĩ
    expect(res.movingLine).toBe(6);
    expect(res.theDung.thePosition).toBe('lower'); // upper moved -> lower is Thể
    expect(res.theDung.theTrigram.name).toBe('Khôn');
    // Flip line 6 of Càn '111' -> '110' (Đoài) => Trạch Địa Tụy (#45)
    expect(res.changed.no).toBe(45);
  });
});


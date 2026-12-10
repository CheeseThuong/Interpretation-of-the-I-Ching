import { describe, expect, it } from 'vitest';
import {
  calculateZiWeiChart,
  computeTuanBranches,
  computeZiWeiBranchIndex,
  extractPalaceSubgraph,
  type PalaceKey,
} from './index';
import { BRANCHES } from '../calendar';

describe('Tử Vi Core Engine (nam_phai_vn_v1) — Golden & Structural Tests', () => {
  it('computes canonical Tử Vi star branch positions for Thủy Nhị Cục (days 1..6)', () => {
    // Thủy Nhị Cục: day 1 -> Sửu(1), day 2 -> Dần(2), day 3 -> Dần(2), day 4 -> Mão(3), day 5 -> Mão(3), day 6 -> Thìn(4)
    expect(BRANCHES[computeZiWeiBranchIndex(1, 2)]).toBe('Sửu');
    expect(BRANCHES[computeZiWeiBranchIndex(2, 2)]).toBe('Dần');
    expect(BRANCHES[computeZiWeiBranchIndex(3, 2)]).toBe('Dần');
    expect(BRANCHES[computeZiWeiBranchIndex(4, 2)]).toBe('Mão');
    expect(BRANCHES[computeZiWeiBranchIndex(5, 2)]).toBe('Mão');
    expect(BRANCHES[computeZiWeiBranchIndex(6, 2)]).toBe('Thìn');
  });

  it('computes canonical Tuần Trung Không Vong pairs', () => {
    // Giáp Tý (0,0) -> Tuất(10), Hợi(11)
    expect(computeTuanBranches(0, 0).map((b) => BRANCHES[b])).toEqual(['Tuất', 'Hợi']);
    // Giáp Thìn (0,4) -> Dần(2), Mão(3)
    expect(computeTuanBranches(0, 4).map((b) => BRANCHES[b])).toEqual(['Dần', 'Mão']);
  });

  it('places 12 unique palaces, 14 unique major stars, Mệnh/Thân, Cục, Tứ Hóa, Tuần/Triệt', () => {
    // Golden Case: Nam sinh 15/08/1990 Dương lịch, 09:30 (giờ Tỵ) -> Canh Ngọ
    const chart = calculateZiWeiChart({
      fullName: 'Golden Case 1990',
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

    // Basic structural invariants
    expect(chart.palaces.length).toBe(12);
    const uniqueBranches = new Set(chart.palaces.map((p) => p.branchIdx));
    const uniqueKeys = new Set(chart.palaces.map((p) => p.palaceKey));
    expect(uniqueBranches.size).toBe(12);
    expect(uniqueKeys.size).toBe(12);

    // Year pillar: 1990 = Canh Ngọ (Lộ Bàng Thổ, Dương Nam)
    expect(chart.pillars.year.label).toBe('Canh Ngọ');
    expect(chart.banMenh.name).toBe('Lộ Bàng Thổ');
    expect(chart.yinYangGender).toBe('Dương Nam');
    expect(chart.isClockwiseMajorPeriod).toBe(true);

    // Exactly 14 major stars across all 12 palaces
    const allMajors = chart.palaces.flatMap((p) =>
      p.stars.filter((s) => s.category === 'chinh_tinh'),
    );
    expect(allMajors.length).toBe(14);
    expect(new Set(allMajors.map((s) => s.name)).size).toBe(14);

    // Thân must reside on one of the 6 canonical palaces
    expect(['Mệnh', 'Phúc Đức', 'Quan Lộc', 'Thiên Di', 'Tài Bạch', 'Phu Thê']).toContain(
      chart.thanCuPalaceName,
    );

    // Exactly 4 natal Tứ Hóa tags across the chart (Canh: Nhật Lộc, Vũ Quyền, Âm Khoa, Đồng Kỵ)
    const natalTransformations = chart.palaces.flatMap((p) =>
      p.stars.flatMap((s) =>
        s.transformations
          .filter((t) => t.layer === 'natal')
          .map((t) => `${t.type}:${s.name}`),
      ),
    );
    expect(natalTransformations).toEqual(
      expect.arrayContaining([
        'Hóa Lộc:Thái Dương',
        'Hóa Quyền:Vũ Khúc',
        'Hóa Khoa:Thái Âm',
        'Hóa Kỵ:Thiên Đồng',
      ]),
    );

    // Tuần and Triệt each mark exactly 2 palaces
    expect(chart.palaces.filter((p) => p.hasTuan).length).toBe(2);
    expect(chart.palaces.filter((p) => p.hasTriet).length).toBe(2);
  });

  it('keeps natal chart invariant when targetYear changes (temporal consistency)', () => {
    const base = {
      gender: 'female' as const,
      calendarType: 'solar' as const,
      year: 1995,
      month: 5,
      day: 20,
      hour: 14,
      minute: 15,
      timeStandard: 'local_clock' as const,
    };
    const chart2025 = calculateZiWeiChart({ ...base, targetYear: 2025 });
    const chart2026 = calculateZiWeiChart({ ...base, targetYear: 2026 });

    expect(chart2025.inputFingerprint).toBe(chart2026.inputFingerprint);
    expect(chart2025.menhBranchIdx).toBe(chart2026.menhBranchIdx);
    expect(chart2025.thanBranchIdx).toBe(chart2026.thanBranchIdx);
    expect(chart2025.cuc.name).toBe(chart2026.cuc.name);
    expect(chart2025.annualLayer.yearPillar.label).toBe('Ất Tỵ');
    expect(chart2026.annualLayer.yearPillar.label).toBe('Bính Ngọ');
  });

  it('does not alter star placements when personalContext (occupation/goal) changes', () => {
    const base = {
      gender: 'male' as const,
      calendarType: 'solar' as const,
      year: 1992,
      month: 11,
      day: 8,
      hour: 7,
      minute: 0,
      timeStandard: 'local_clock' as const,
      targetYear: 2026,
    };
    const a = calculateZiWeiChart({ ...base, personalContext: { occupation: 'Kỹ sư phần mềm' } });
    const b = calculateZiWeiChart({ ...base, personalContext: { occupation: 'Bác sĩ' } });
    expect(a.inputFingerprint).toBe(b.inputFingerprint);
    expect(a.palaces.map((p) => p.stars.map((s) => s.id))).toEqual(
      b.palaces.map((p) => p.stars.map((s) => s.id)),
    );
  });
});

describe('Chart Relationship Engine — Canonical 12/12 Tam Phương Tứ Chính Table', () => {
  it('verifies all 12 palaces trine & opposite relationships from actual Earthly Branch coordinates', () => {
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

    const expectedTable: Record<PalaceKey, { trines: [string, string]; opposite: string }> = {
      menh: { trines: ['Tài Bạch', 'Quan Lộc'], opposite: 'Thiên Di' },
      phu_mau: { trines: ['Tử Tức', 'Nô Bộc'], opposite: 'Tật Ách' },
      phuc_duc: { trines: ['Phu Thê', 'Thiên Di'], opposite: 'Tài Bạch' },
      dien_trach: { trines: ['Huynh Đệ', 'Tật Ách'], opposite: 'Tử Tức' },
      quan_loc: { trines: ['Mệnh', 'Tài Bạch'], opposite: 'Phu Thê' },
      no_boc: { trines: ['Phụ Mẫu', 'Tử Tức'], opposite: 'Huynh Đệ' },
      thien_di: { trines: ['Phúc Đức', 'Phu Thê'], opposite: 'Mệnh' },
      tat_ach: { trines: ['Điền Trạch', 'Huynh Đệ'], opposite: 'Phụ Mẫu' },
      tai_bach: { trines: ['Mệnh', 'Quan Lộc'], opposite: 'Phúc Đức' },
      tu_tuc: { trines: ['Phụ Mẫu', 'Nô Bộc'], opposite: 'Điền Trạch' },
      phu_the: { trines: ['Phúc Đức', 'Thiên Di'], opposite: 'Quan Lộc' },
      huynh_de: { trines: ['Điền Trạch', 'Tật Ách'], opposite: 'Nô Bộc' },
    };

    for (const [key, expected] of Object.entries(expectedTable) as Array<
      [PalaceKey, { trines: [string, string]; opposite: string }]
    >) {
      const sub = extractPalaceSubgraph(chart, key);
      const actualTrines = sub.trines.map((p) => p.palaceName).sort();
      expect(actualTrines).toEqual([...expected.trines].sort());
      expect(sub.opposite.palaceName).toBe(expected.opposite);
      expect(sub.claims.length).toBeGreaterThan(0);
    }
  });
});


import { describe, expect, it } from 'vitest';
import {
  ZiWeiDeepAnalyticsSchemaV1,
  calculateZiWeiChart,
  computePalaceElementDynamics,
  type PalaceData,
  type ZiWeiChartInput,
} from './index';

describe('Stage 1 — 5-Layer Deep ZiWei Core Engine & Zod Schema', () => {
  it('detects Thổ (Mùi) conflict mediation for Liêm Trinh – Thất Sát and Hỏa (Tỵ) malefic boost for Không Kiếp', () => {
    // Search across real compiled charts to verify genuine charts with Liêm–Sát at Mùi and Không/Kiếp at Tỵ
    let foundLiemSatAtMui = false;
    let foundKhongKiepAtTy = false;

    for (let day = 1; day <= 30 && (!foundLiemSatAtMui || !foundKhongKiepAtTy); day++) {
      for (const hour of [1, 11, 13, 15]) {
        const chart = calculateZiWeiChart({
          gender: 'male',
          calendarType: 'lunar',
          year: 1991,
          month: 5,
          day,
          hour,
          minute: 0,
          timeStandard: 'local_clock',
          targetYear: 2027,
        });

        for (const p of chart.palaces) {
          const names = new Set(p.stars.map((s) => s.name));
          if (p.branch === 'Mùi' && names.has('Liêm Trinh') && names.has('Thất Sát')) {
            const dyn = chart.palaceElementDynamics![p.palaceKey];
            expect(dyn.branch).toBe('Mùi');
            expect(dyn.branchElement).toBe('Thổ');
            expect(dyn.hasConflictMediation).toBe(true);
            expect(
              dyn.conflictMediations.some(
                (m) => m.stars.includes('Liêm Trinh') && m.stars.includes('Thất Sát') && m.palaceElement === 'Thổ',
              ),
            ).toBe(true);
            foundLiemSatAtMui = true;
          }
          if (p.branch === 'Tỵ' && (names.has('Địa Không') || names.has('Địa Kiếp'))) {
            const dyn = chart.palaceElementDynamics![p.palaceKey];
            expect(dyn.branch).toBe('Tỵ');
            expect(dyn.branchElement).toBe('Hỏa');
            expect(dyn.hasMaleficElementBoost).toBe(true);
            expect(
              dyn.maleficSupportFlags.some(
                (f) =>
                  (f.starName === 'Địa Không' || f.starName === 'Địa Kiếp') &&
                  f.palaceElement === 'Hỏa' &&
                  f.status === 'sinh_phu_dac_dia',
              ),
            ).toBe(true);
            foundKhongKiepAtTy = true;
          }
        }
      }
    }

    expect(foundLiemSatAtMui).toBe(true);
    expect(foundKhongKiepAtTy).toBe(true);

    // Direct synthetic check on computePalaceElementDynamics as well
    const sample = calculateZiWeiChart({
      gender: 'female',
      calendarType: 'solar',
      year: 1991,
      month: 6,
      day: 12,
      hour: 11,
      minute: 30,
      timeStandard: 'local_clock',
      targetYear: 2027,
    });
    const recomputed = computePalaceElementDynamics(sample.palaces as PalaceData[]);
    expect(Object.keys(recomputed)).toHaveLength(12);
  });

  it('populates extended roles, grouped auxiliaries, Vòng Tràng Sinh & relations for all 12 palaces', () => {
    const chart = calculateZiWeiChart({
      fullName: 'Mẫu Kiểm Thử 1991',
      gender: 'male',
      calendarType: 'solar',
      year: 1991,
      month: 8,
      day: 20,
      hour: 10,
      minute: 15,
      timeStandard: 'local_clock',
      targetYear: 2027,
    });

    const ctx = chart.palaceContext!;
    expect(Object.keys(ctx)).toHaveLength(12);
    expect(ctx.huynh_de.extendedRoles.shortRole).toContain('Điền Tài chi khố');
    expect(ctx.tu_tuc.extendedRoles.shortRole).toContain('đào hoa');
    expect(ctx.tat_ach.extendedRoles.shortRole).toContain('nội tâm riêng tư');
    expect(ctx.phuc_duc.extendedRoles.shortRole).toContain('nguồn sinh tài');
    expect(ctx.no_boc.extendedRoles.shortRole).toContain('đối tác');

    for (const pCtx of Object.values(ctx)) {
      expect(pCtx.relations.tamHop).toHaveLength(2);
      expect(pCtx.relations.giapCung).toHaveLength(2);
      expect(pCtx.trangSinhStage.name.length).toBeGreaterThan(0);
    }
  });

  it('computes all 20 annual stars and detects exact Song Tinh pairs in 2027 (Đinh Mùi) for a Mùi-year chart', () => {
    // 1991 Tân Mùi examined in 2027 Đinh Mùi -> đồng cung trùng phùng toàn bộ hệ sao theo Chi Mùi!
    const input2027: ZiWeiChartInput = {
      fullName: 'Đương Số Tân Mùi 2027',
      gender: 'male',
      calendarType: 'solar',
      year: 1991,
      month: 7,
      day: 18,
      hour: 10,
      minute: 0,
      timeStandard: 'local_clock',
      targetYear: 2027,
    };

    const chart = calculateZiWeiChart(input2027);
    expect(chart.annualLayer.yearPillar.label).toBe('Đinh Mùi');

    const annualNames = new Set(chart.annualStars!.map((s) => s.name));
    const expectedAnnualStars = [
      'Lưu Thái Tuế',
      'Lưu Lộc Tồn',
      'Lưu Kình Dương',
      'Lưu Đà La',
      'Lưu Thiên Mã',
      'Lưu Thiên Khốc',
      'Lưu Thiên Hư',
      'Lưu Tuế Phá',
      'Lưu Bạch Hổ',
      'Lưu Tang Môn',
      'Lưu Thiên Khôi',
      'Lưu Thiên Việt',
      'Lưu Hồng Loan',
      'Lưu Đào Hoa',
      'Lưu Văn Xương',
      'Lưu Văn Khúc',
      'Lưu Kiếp Sát',
      'Lưu Phi Liêm',
      'Lưu Quan Phù',
      'Lưu Hóa Lộc',
      'Lưu Hóa Quyền',
      'Lưu Hóa Khoa',
      'Lưu Hóa Kỵ',
    ];
    for (const name of expectedAnnualStars) {
      expect(annualNames.has(name), `Missing annual star: ${name}`).toBe(true);
    }

    const detectedPairs = new Set(chart.doubleStarResonances!.map((r) => r.pairName));
    expect(detectedPairs.has('Song Mã')).toBe(true);
    expect(detectedPairs.has('Song Khốc')).toBe(true);
    expect(detectedPairs.has('Song Hư')).toBe(true);
    expect(detectedPairs.has('Song Tuế Phá')).toBe(true);
    expect(detectedPairs.has('Song Bạch Hổ')).toBe(true);
    expect(detectedPairs.has('Song Hồng Loan')).toBe(true);
    expect(detectedPairs.has('Song Đào Hoa')).toBe(true);
    expect(detectedPairs.has('Song Kiếp Sát')).toBe(true);
    expect(detectedPairs.has('Lưu Thái Tuế trùng Thái Tuế gốc')).toBe(true);

    // Every Song Tinh resonance must have valid activated palace and non-empty meaning/advice
    for (const r of chart.doubleStarResonances!) {
      expect(r.activatedPalaceName.length).toBeGreaterThan(0);
      expect(r.practicalMeaning.length).toBeGreaterThan(20);
      expect(r.mitigationAdvice.length).toBeGreaterThan(20);
    }
  });

  it('builds complete flyingStarsByPalace (12x4 arrows) and 4 annualDomainPacks passing strict Zod schema', () => {
    const chart = calculateZiWeiChart({
      fullName: 'Đương Số Kiểm Định Phi Tinh',
      gender: 'female',
      calendarType: 'solar',
      year: 1995,
      month: 9,
      day: 12,
      hour: 14,
      minute: 20,
      timeStandard: 'local_clock',
      targetYear: 2027,
    });

    // Strict Zod parse
    expect(ZiWeiDeepAnalyticsSchemaV1.safeParse(chart.deepAnalytics).success).toBe(true);
    expect(chart.validationReport.overallStatus).toBe('PASS');

    // flyingStarsByPalace
    const flights = chart.flyingStarsByPalace!;
    expect(Object.keys(flights)).toHaveLength(12);
    for (const row of Object.values(flights)) {
      for (const arrow of [row.locTo, row.quyenTo, row.khoaTo, row.kyTo]) {
        expect(arrow.starName.length).toBeGreaterThan(1);
        expect(arrow.targetPalaceName.length).toBeGreaterThan(1);
        expect(arrow.targetExtendedRole.length).toBeGreaterThan(5);
        expect(arrow.causalSummaryVi.length).toBeGreaterThan(20);
      }
    }

    // annualDomainPacks
    const packs = chart.annualDomainPacks!;
    expect(Object.keys(packs).sort()).toEqual(['career', 'family', 'finance', 'love']);
    expect(packs.career.linkedPalaceKeys).toEqual(
      expect.arrayContaining(['quan_loc', 'menh', 'thien_di', 'no_boc', 'tu_tuc']),
    );
    expect(packs.finance.linkedPalaceKeys).toEqual(
      expect.arrayContaining(['tai_bach', 'huynh_de', 'quan_loc', 'dien_trach']),
    );
    expect(packs.love.linkedPalaceKeys).toEqual(
      expect.arrayContaining(['phu_the', 'menh', 'phuc_duc', 'tu_tuc', 'no_boc']),
    );
    expect(packs.family.linkedPalaceKeys).toEqual(
      expect.arrayContaining(['dien_trach', 'phu_mau', 'huynh_de', 'tu_tuc']),
    );

    for (const pack of Object.values(packs)) {
      expect(pack.targetYear).toBe(2027);
      expect(pack.headlineTag.length).toBeGreaterThan(10);
      expect(pack.palaceSnapshots.length).toBeGreaterThanOrEqual(5);
      expect(pack.relevantFlyingStars.length).toBeGreaterThanOrEqual(4);
    }
  });
});

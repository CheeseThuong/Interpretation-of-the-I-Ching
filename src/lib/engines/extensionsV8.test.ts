import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  getDaysInSolarMonth,
  validateBirthDateFields,
} from '../calendar/birthDateValidation';
import {
  evaluateTrachNhatDay,
  evaluateTrachNhatMonth,
} from '../electional/trachNhatEngine';
import {
  evaluateLicensePlate,
  evaluatePhoneNumber,
  normalizeVietnamPhone,
  parseVietnamPlate,
  resolveOwnerFengShuiMeta,
} from './fengShuiNumbersEngine';
import { computeBatTrachProfile } from './batTrachEngine';
import { computeNumerologyProfile } from './numerologyEngine';
import { buildAdminRecordsCsv, type CapturedAdminRecord } from '../admin/silentCapture';
import { calculateZiWeiChart } from '../ziwei';

const SAMPLE_CHART = calculateZiWeiChart({
  fullName: 'Nguyễn Minh Quân',
  gender: 'male',
  calendarType: 'solar',
  year: 1995,
  month: 8,
  day: 15,
  hour: 9,
  minute: 30,
  timeStandard: 'local_clock',
  targetYear: 2026,
});

describe('V8 Upgrades — Hybrid Date, Ngày Giờ Đẹp %, SĐT/Biển Số, Bát Trạch, Thần Số Học & Admin CSV', () => {
  it('validates leap years, days per month, and time bounds accurately', () => {
    expect(getDaysInSolarMonth(2024, 2)).toBe(29);
    expect(getDaysInSolarMonth(2025, 2)).toBe(28);
    expect(
      validateBirthDateFields({
        dayStr: '29',
        monthStr: '02',
        yearStr: '2024',
        calendarType: 'solar',
        hourStr: '09',
        minuteStr: '30',
        includeTime: true,
      }).valid,
    ).toBe(true);
    expect(
      validateBirthDateFields({
        dayStr: '29',
        monthStr: '02',
        yearStr: '2025',
        calendarType: 'solar',
      }).valid,
    ).toBe(false);
    expect(
      validateBirthDateFields({
        dayStr: '31',
        monthStr: '04',
        yearStr: '1995',
        calendarType: 'solar',
      }).valid,
    ).toBe(false);
  });

  it('computes deterministic 0–100% Ngày Giờ Đẹp score, 12 hours, and monthly top days', () => {
    const a = evaluateTrachNhatDay({
      year: 2026,
      month: 12,
      day: 14,
      purpose: 'khai_truong',
      ownerYearBranchIdx: SAMPLE_CHART.pillars.year.branchIdx,
      ownerElement: SAMPLE_CHART.banMenh.element,
    });
    const b = evaluateTrachNhatDay({
      year: 2026,
      month: 12,
      day: 14,
      purpose: 'khai_truong',
      ownerYearBranchIdx: SAMPLE_CHART.pillars.year.branchIdx,
      ownerElement: SAMPLE_CHART.banMenh.element,
    });

    // Strictly deterministic (ZERO Math.random)
    expect(a.score).toBe(b.score);
    expect(a.score).toBeGreaterThanOrEqual(0);
    expect(a.score).toBeLessThanOrEqual(100);
    expect(a.scoreBreakdown.length).toBeGreaterThanOrEqual(4);
    expect(a.allHours).toHaveLength(12);
    expect(a.suitableTasks.length).toBeGreaterThan(0);
    expect(a.avoidTasks.length).toBeGreaterThan(0);

    const monthly = evaluateTrachNhatMonth({
      year: 2026,
      month: 12,
      purpose: 'khai_truong',
      ownerYearBranchIdx: SAMPLE_CHART.pillars.year.branchIdx,
      ownerElement: SAMPLE_CHART.banMenh.element,
    });
    expect(monthly.days).toHaveLength(31);
    expect(monthly.topBestDays).toHaveLength(6);
    expect(monthly.topBestDays[0].score).toBeGreaterThanOrEqual(monthly.topBestDays[5].score);
  });

  it('normalizes Vietnam phone numbers and scores deterministically across 6 criteria (0–100%)', () => {
    const norm = normalizeVietnamPhone('+84 912.345.688');
    expect(norm.valid).toBe(true);
    expect(norm.normalized).toBe('0912345688');

    const owner = resolveOwnerFengShuiMeta({ chart: SAMPLE_CHART });
    expect(owner.fromActiveChart).toBe(true);

    const res = evaluatePhoneNumber({
      rawPhone: '+84 912 345 688',
      purpose: 'kinh_doanh',
      owner,
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.totalScore).toBeGreaterThanOrEqual(0);
      expect(res.data.totalScore).toBeLessThanOrEqual(100);
      expect(res.data.criteria).toHaveLength(6);
      expect(res.data.suggestedTailPairs.length).toBeGreaterThan(0);
    }
  });

  it('parses all 4-digit & 5-digit Vietnam license plates and scores 0–100% accurately', () => {
    const p1 = parseVietnamPlate('79-AA 573.03');
    expect(p1.valid).toBe(true);
    expect(p1.provinceCode).toBe('79');
    expect(p1.provinceName).toBe('Khánh Hòa');
    expect(p1.mainDigits).toBe('57303');

    const p2 = parseVietnamPlate('51K-888.68');
    expect(p2.valid).toBe(true);
    expect(p2.provinceName).toBe('TP. Hồ Chí Minh');

    const p3 = parseVietnamPlate('59X1-9999');
    expect(p3.valid).toBe(true);
    expect(p3.mainDigits).toBe('9999');

    const owner = resolveOwnerFengShuiMeta({ chart: SAMPLE_CHART });
    const ev = evaluateLicensePlate({
      rawPlate: '79-AA 573.03',
      vehicleType: 'motorbike',
      vehicleColor: 'do_cam_hong',
      owner,
    });
    expect(ev.ok).toBe(true);
    if (ev.ok) {
      expect(ev.data.totalScore).toBeGreaterThanOrEqual(0);
      expect(ev.data.totalScore).toBeLessThanOrEqual(100);
      expect(ev.data.criteria).toHaveLength(5);
      expect(ev.data.colorCompatibility.recommendedColors.length).toBeGreaterThan(0);
    }
  });

  it('computes Bát Trạch Cung Phi (4 good + 4 bad directions) and synced Numerology deterministically', () => {
    const bt = computeBatTrachProfile(1990, 'male');
    expect(bt.kuaNumber).toBe(1);
    expect(bt.cungPhiName).toContain('Khảm');
    expect(bt.group).toBe('Đông Tứ Mệnh');
    expect(bt.goodDirections).toHaveLength(4);
    expect(bt.badDirections).toHaveLength(4);

    const num = computeNumerologyProfile({
      fullName: 'Nguyễn Minh Quân',
      day: 15,
      month: 8,
      year: 1995,
      targetYear: 2026,
    });
    expect(num.normalizedName).toBe('NGUYEN MINH QUAN');
    expect(num.pinnacles).toHaveLength(4);
    expect(num.personalYear.number).toBeGreaterThanOrEqual(1);
    expect(num.personalYear.number).toBeLessThanOrEqual(9);
  });

  it('exports UTF-8 BOM CSV cleanly and guarantees zero public Admin leak in Footer', () => {
    const sampleRec: CapturedAdminRecord = {
      id: 'rec_1',
      createdAtIso: '2026-12-14T04:00:00.000Z',
      createdAtVn: '11:00:00 14/12/2026',
      fullName: 'Nguyễn Minh Quân',
      gender: 'Nam',
      solarBirthDate: '15/08/1995',
      lunarBirthDate: '20/07/1995',
      birthTime: '09:30',
      birthTimeCanChi: 'Giờ Tỵ (09:00–10:59)',
      calendarType: 'Dương lịch',
      timeZone: 'Asia/Ho_Chi_Minh',
      birthPlace: 'Hà Nội',
      notes: 'Ghi chú tiếng Việt chuẩn',
      checkedPhone: '0912.345.688',
      checkedPlate: '79-AA 573.03',
      featureUsed: 'Lập Lá Số Tử Vi Mới',
      deviceType: 'Mobile',
      screenSize: '375×812',
      userAgentShort: 'Safari / iOS',
    };

    const csv = buildAdminRecordsCsv([sampleRec]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('Nguyễn Minh Quân');
    expect(csv).toContain('79-AA 573.03');

    const footerSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src', 'components', 'Footer.tsx'),
      'utf-8',
    );
    expect(footerSrc).toContain('Thiết kế bởi Cheese Thuong');
    expect(footerSrc).toContain('https://www.nguyentrithuong.cv/');
    // Visible JSX in Footer must not show any "Admin" button/text or cursor-pointer on brand
    expect(footerSrc).not.toMatch(/>\s*Admin\s*</i);
    expect(footerSrc).not.toContain('cursor-pointer');

    // PWA manifest.json + icons exist
    expect(fs.existsSync(path.resolve(process.cwd(), 'public', 'manifest.json'))).toBe(true);
    expect(fs.existsSync(path.resolve(process.cwd(), 'public', 'icons', 'icon-192.png'))).toBe(true);
    expect(fs.existsSync(path.resolve(process.cwd(), 'public', 'icons', 'icon-512.png'))).toBe(true);
  });
});

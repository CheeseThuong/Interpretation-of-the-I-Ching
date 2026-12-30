import { describe, expect, it } from 'vitest';
import {
  BRANCH_INDEX_TO_KEY,
  BRIGHTNESS_TABLES,
  GRADED_AUX_STAR_NAMES_20,
  MAJOR_STAR_NAMES_14,
  calculateZiWeiChart,
  getSchoolPresetRuleConfig,
  getStarBrightness,
  getStarBrightnessTable,
  isBrightnessGradedStar,
  type BranchKey,
  type StarBrightness,
} from './index.js';

/**
 * Expected 14 Major Stars × 12 Earthly Branches = 168 cells for `nam_phai`
 * (Tử Vi Đẩu Số Tân Biên — Vân Đằng Thái Thứ Lang).
 */
const EXPECTED_NAM_PHAI_168: Record<(typeof MAJOR_STAR_NAMES_14)[number], Record<BranchKey, StarBrightness>> = {
  'Tử Vi': {
    ty: 'B', suu: 'M', dan: 'M', mao: 'V', thin: 'Đ', ty_: 'V',
    ngo: 'M', mui: 'M', than: 'V', dau: 'B', tuat: 'Đ', hoi: 'V',
  },
  'Thiên Cơ': {
    ty: 'M', suu: 'H', dan: 'Đ', mao: 'V', thin: 'M', ty_: 'B',
    ngo: 'M', mui: 'H', than: 'Đ', dau: 'V', tuat: 'M', hoi: 'B',
  },
  'Thái Dương': {
    ty: 'H', suu: 'H', dan: 'V', mao: 'M', thin: 'V', ty_: 'V',
    ngo: 'M', mui: 'Đ', than: 'B', dau: 'H', tuat: 'H', hoi: 'H',
  },
  'Vũ Khúc': {
    ty: 'V', suu: 'M', dan: 'Đ', mao: 'H', thin: 'M', ty_: 'B',
    ngo: 'V', mui: 'M', than: 'Đ', dau: 'H', tuat: 'M', hoi: 'B',
  },
  'Thiên Đồng': {
    ty: 'V', suu: 'H', dan: 'Đ', mao: 'B', thin: 'H', ty_: 'M',
    ngo: 'H', mui: 'H', than: 'V', dau: 'H', tuat: 'H', hoi: 'M',
  },
  'Liêm Trinh': {
    ty: 'V', suu: 'Đ', dan: 'M', mao: 'H', thin: 'V', ty_: 'H',
    ngo: 'V', mui: 'Đ', than: 'M', dau: 'H', tuat: 'V', hoi: 'H',
  },
  'Thiên Phủ': {
    ty: 'M', suu: 'M', dan: 'M', mao: 'B', thin: 'V', ty_: 'Đ',
    ngo: 'V', mui: 'M', than: 'Đ', dau: 'V', tuat: 'M', hoi: 'Đ',
  },
  'Thái Âm': {
    ty: 'M', suu: 'M', dan: 'H', mao: 'H', thin: 'H', ty_: 'H',
    ngo: 'H', mui: 'H', than: 'B', dau: 'V', tuat: 'V', hoi: 'M',
  },
  'Tham Lang': {
    ty: 'V', suu: 'M', dan: 'B', mao: 'H', thin: 'M', ty_: 'H',
    ngo: 'V', mui: 'M', than: 'B', dau: 'H', tuat: 'M', hoi: 'H',
  },
  'Cự Môn': {
    ty: 'V', suu: 'H', dan: 'M', mao: 'M', thin: 'H', ty_: 'H',
    ngo: 'V', mui: 'H', than: 'Đ', dau: 'Đ', tuat: 'H', hoi: 'V',
  },
  'Thiên Tướng': {
    ty: 'V', suu: 'Đ', dan: 'M', mao: 'H', thin: 'V', ty_: 'Đ',
    ngo: 'V', mui: 'Đ', than: 'M', dau: 'H', tuat: 'V', hoi: 'Đ',
  },
  'Thiên Lương': {
    ty: 'M', suu: 'V', dan: 'M', mao: 'M', thin: 'V', ty_: 'H',
    ngo: 'M', mui: 'V', than: 'H', dau: 'Đ', tuat: 'V', hoi: 'H',
  },
  'Thất Sát': {
    ty: 'M', suu: 'Đ', dan: 'M', mao: 'H', thin: 'V', ty_: 'B',
    ngo: 'M', mui: 'Đ', than: 'M', dau: 'H', tuat: 'V', hoi: 'B',
  },
  'Phá Quân': {
    ty: 'M', suu: 'V', dan: 'H', mao: 'H', thin: 'V', ty_: 'H',
    ngo: 'M', mui: 'V', than: 'H', dau: 'H', tuat: 'V', hoi: 'H',
  },
};

/**
 * Expected 14 Major Stars × 12 Earthly Branches = 168 cells for `toan_thu`
 * (Tử Vi Đẩu Số Toàn Thư).
 */
const EXPECTED_TOAN_THU_168: Record<(typeof MAJOR_STAR_NAMES_14)[number], Record<BranchKey, StarBrightness>> = {
  'Tử Vi': {
    ty: 'B', suu: 'M', dan: 'M', mao: 'V', thin: 'B', ty_: 'V',
    ngo: 'M', mui: 'M', than: 'V', dau: 'B', tuat: 'B', hoi: 'V',
  },
  'Thiên Cơ': {
    ty: 'M', suu: 'H', dan: 'V', mao: 'V', thin: 'M', ty_: 'B',
    ngo: 'M', mui: 'H', than: 'Đ', dau: 'V', tuat: 'M', hoi: 'B',
  },
  'Thái Dương': {
    ty: 'H', suu: 'B', dan: 'V', mao: 'M', thin: 'V', ty_: 'V',
    ngo: 'M', mui: 'Đ', than: 'Đ', dau: 'B', tuat: 'H', hoi: 'H',
  },
  'Vũ Khúc': {
    ty: 'V', suu: 'M', dan: 'Đ', mao: 'B', thin: 'M', ty_: 'B',
    ngo: 'V', mui: 'M', than: 'Đ', dau: 'B', tuat: 'M', hoi: 'B',
  },
  'Thiên Đồng': {
    ty: 'V', suu: 'B', dan: 'B', mao: 'M', thin: 'B', ty_: 'M',
    ngo: 'H', mui: 'B', than: 'V', dau: 'B', tuat: 'B', hoi: 'M',
  },
  'Liêm Trinh': {
    ty: 'B', suu: 'Đ', dan: 'M', mao: 'B', thin: 'Đ', ty_: 'H',
    ngo: 'B', mui: 'Đ', than: 'M', dau: 'B', tuat: 'Đ', hoi: 'H',
  },
  'Thiên Phủ': {
    ty: 'M', suu: 'M', dan: 'M', mao: 'Đ', thin: 'M', ty_: 'Đ',
    ngo: 'V', mui: 'M', than: 'Đ', dau: 'B', tuat: 'M', hoi: 'Đ',
  },
  'Thái Âm': {
    ty: 'M', suu: 'M', dan: 'H', mao: 'H', thin: 'H', ty_: 'H',
    ngo: 'H', mui: 'B', than: 'B', dau: 'V', tuat: 'V', hoi: 'M',
  },
  'Tham Lang': {
    ty: 'V', suu: 'M', dan: 'B', mao: 'Đ', thin: 'M', ty_: 'H',
    ngo: 'V', mui: 'M', than: 'B', dau: 'Đ', tuat: 'M', hoi: 'H',
  },
  'Cự Môn': {
    ty: 'V', suu: 'B', dan: 'M', mao: 'M', thin: 'B', ty_: 'B',
    ngo: 'V', mui: 'H', than: 'M', dau: 'M', tuat: 'V', hoi: 'V',
  },
  'Thiên Tướng': {
    ty: 'M', suu: 'M', dan: 'M', mao: 'H', thin: 'V', ty_: 'Đ',
    ngo: 'V', mui: 'Đ', than: 'M', dau: 'H', tuat: 'Đ', hoi: 'Đ',
  },
  'Thiên Lương': {
    ty: 'M', suu: 'V', dan: 'M', mao: 'M', thin: 'V', ty_: 'H',
    ngo: 'M', mui: 'V', than: 'H', dau: 'B', tuat: 'V', hoi: 'H',
  },
  'Thất Sát': {
    ty: 'V', suu: 'M', dan: 'M', mao: 'V', thin: 'Đ', ty_: 'B',
    ngo: 'V', mui: 'M', than: 'M', dau: 'V', tuat: 'Đ', hoi: 'B',
  },
  'Phá Quân': {
    ty: 'M', suu: 'V', dan: 'Đ', mao: 'H', thin: 'V', ty_: 'B',
    ngo: 'M', mui: 'V', than: 'Đ', dau: 'H', tuat: 'V', hoi: 'B',
  },
};

describe('Brightness Tables — 100% 14 Major Stars × 12 Branches (168 × 2) & 20 Graded Aux Stars', () => {
  it('verifies all 168 Major Star cells for nam_phai (Thái Thứ Lang) including all 5 reported bug fixes', () => {
    let checked = 0;
    for (const starName of MAJOR_STAR_NAMES_14) {
      const table = getStarBrightnessTable(starName, 'nam_phai');
      expect(table, `Missing nam_phai table for ${starName}`).not.toBeNull();
      for (let branchIdx = 0; branchIdx < 12; branchIdx++) {
        const key = BRANCH_INDEX_TO_KEY[branchIdx];
        const expected = EXPECTED_NAM_PHAI_168[starName][key];
        expect(
          getStarBrightness(starName, branchIdx, 'nam_phai'),
          `nam_phai mismatch for ${starName} @ ${key} (branchIdx=${branchIdx})`,
        ).toBe(expected);
        expect(table![key]).toBe(expected);
        checked++;
      }
    }
    expect(checked).toBe(168);

    // Explicitly assert the 5 production bug cases reported in the audit
    expect(getStarBrightness('Thất Sát', 4, 'nam_phai')).toBe('V'); // Thìn
    expect(getStarBrightness('Tử Vi', 7, 'nam_phai')).toBe('M'); // Mùi
    expect(getStarBrightness('Thiên Phủ', 9, 'nam_phai')).toBe('V'); // Dậu
    expect(getStarBrightness('Thiên Tướng', 1, 'nam_phai')).toBe('Đ'); // Sửu
    expect(getStarBrightness('Thiên Đồng', 2, 'nam_phai')).toBe('Đ'); // Dần
  });

  it('verifies all 168 Major Star cells for toan_thu (Tử Vi Đẩu Số Toàn Thư)', () => {
    let checked = 0;
    for (const starName of MAJOR_STAR_NAMES_14) {
      const table = getStarBrightnessTable(starName, 'toan_thu');
      expect(table, `Missing toan_thu table for ${starName}`).not.toBeNull();
      for (let branchIdx = 0; branchIdx < 12; branchIdx++) {
        const key = BRANCH_INDEX_TO_KEY[branchIdx];
        const expected = EXPECTED_TOAN_THU_168[starName][key];
        expect(
          getStarBrightness(starName, branchIdx, 'toan_thu'),
          `toan_thu mismatch for ${starName} @ ${key} (branchIdx=${branchIdx})`,
        ).toBe(expected);
        expect(table![key]).toBe(expected);
        checked++;
      }
    }
    expect(checked).toBe(168);

    // Verify canonical differences between nam_phai and toan_thu
    expect(getStarBrightness('Thất Sát', 4, 'toan_thu')).toBe('Đ');
    expect(getStarBrightness('Thiên Phủ', 9, 'toan_thu')).toBe('B');
    expect(getStarBrightness('Thiên Tướng', 1, 'toan_thu')).toBe('M');
  });

  it('grades all 20 classical auxiliary stars and strictly returns null for ungraded stars like Lộc Tồn', () => {
    expect(GRADED_AUX_STAR_NAMES_20).toHaveLength(20);
    for (const school of ['nam_phai', 'toan_thu'] as const) {
      for (const aux of GRADED_AUX_STAR_NAMES_20) {
        expect(isBrightnessGradedStar(aux)).toBe(true);
        const table = BRIGHTNESS_TABLES[school].auxStars[aux];
        expect(table).toBeDefined();
        expect(Object.keys(table)).toHaveLength(12);
      }
    }

    // Ungraded stars must NEVER receive fabricated `(M)` labels
    const ungradedStars = [
      'Lộc Tồn',
      'Thái Tuế',
      'Bác Sĩ',
      'Long Trì',
      'Phượng Các',
      'Quan Phù',
      'Quan Phủ',
      'Hồng Loan',
      'Thiên Hỷ',
    ];
    for (const star of ungradedStars) {
      expect(isBrightnessGradedStar(star)).toBe(false);
      for (let b = 0; b < 12; b++) {
        expect(getStarBrightness(star, b, 'nam_phai')).toBeNull();
        expect(getStarBrightness(star, b, 'toan_thu')).toBeNull();
      }
    }
  });

  it('synchronizes brightness table, Tứ Hóa table, and Hỏa/Linh mode when switching school preset', () => {
    const baseInput = {
      fullName: 'Kiểm thử Trường phái',
      gender: 'male' as const,
      calendarType: 'solar' as const,
      year: 1995,
      month: 5,
      day: 15,
      hour: 9,
      minute: 0,
      timeStandard: 'local_clock' as const,
      targetYear: 2026,
    };

    const namPhaiChart = calculateZiWeiChart({
      ...baseInput,
      schoolId: 'nam_phai_vn_v1',
      ruleConfig: getSchoolPresetRuleConfig('nam_phai'),
    });
    const toanThuChart = calculateZiWeiChart({
      ...baseInput,
      schoolId: 'toan_thu_v1',
      ruleConfig: getSchoolPresetRuleConfig('toan_thu'),
    });

    expect(namPhaiChart.ruleConfig.brightnessTable).toBe('nam_phai');
    expect(namPhaiChart.ruleConfig.tuHoaTable).toBe('nam_phai_ttl');
    expect(namPhaiChart.ruleConfig.hoaLinhMode).toBe('yin_yang_uck');

    expect(toanThuChart.ruleConfig.brightnessTable).toBe('toan_thu');
    expect(toanThuChart.ruleConfig.tuHoaTable).toBe('toan_thu');
    expect(toanThuChart.ruleConfig.hoaLinhMode).toBe('fixed_hoa_cw_linh_ccw');

    // Confirm every major star on BOTH charts matches its own school brightness table
    for (const chart of [namPhaiChart, toanThuChart]) {
      const school = chart.ruleConfig.brightnessTable;
      for (const palace of chart.palaces) {
        for (const star of palace.stars) {
          if (star.category === 'chinh_tinh') {
            expect(star.brightness).toBe(getStarBrightness(star.name, palace.branchIdx, school));
          }
          if (star.name === 'Lộc Tồn') {
            expect(star.brightness).toBeNull();
          }
        }
      }
    }
  });
});

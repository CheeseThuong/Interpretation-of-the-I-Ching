/**
 * Centralized School & Rule Variant Configuration (`TuViRuleConfig`).
 *
 * Principle 2: Zero scattered hard-coded school variants.
 * Default profile: Tử Vi Nam Phái Việt Nam — Vân Đằng Thái Thứ Lang (`nam_phai_thai_thu_lang`).
 * Reference documentation: `docs/tuvi-rules.md`.
 */

import type { BrightnessSchoolId } from './brightnessTables.js';

export type TyHourMode = 'early_zi_next_day' | 'midnight_split';
export type LeapMonthRule = 'split_15th' | 'keep_current' | 'next_month';
export type YearBoundaryRule = 'lunar_new_year' | 'lichun';
export type HoaLinhMode = 'yin_yang_uck' | 'fixed_hoa_cw_linh_ccw';
export type TuHoaTableVariant = 'nam_phai_ttl' | 'toan_thu';
export type KhoiVietTableVariant = 'nam_phai_ttl' | 'alt_canh_tan_suu_mui';
export type NguyetHanMode = 'from_tieu_han' | 'from_luu_thai_tue';

export interface TuViRuleConfig {
  brightnessTable: BrightnessSchoolId;
  tyHourMode: TyHourMode;
  leapMonthRule: LeapMonthRule;
  yearBoundary: YearBoundaryRule;
  hoaLinhMode: HoaLinhMode;
  tuHoaTable: TuHoaTableVariant;
  khoiVietTable: KhoiVietTableVariant;
  nguyetHanMode: NguyetHanMode;
}

export const TUVI_RULES_VERSION = '1.2.0-namphai-ttl';

/**
 * Approved default rule configuration:
 * Tử Vi Nam Phái Việt Nam (Vân Đằng Thái Thứ Lang, Tử Vi Đẩu Số Tân Biên).
 */
export const DEFAULT_TUVI_RULE_CONFIG: Readonly<TuViRuleConfig> = Object.freeze({
  brightnessTable: 'nam_phai',
  tyHourMode: 'early_zi_next_day',
  leapMonthRule: 'split_15th',
  yearBoundary: 'lunar_new_year',
  hoaLinhMode: 'yin_yang_uck',
  tuHoaTable: 'nam_phai_ttl',
  khoiVietTable: 'nam_phai_ttl',
  nguyetHanMode: 'from_tieu_han',
});

/**
 * Returns the synchronized school-level rule defaults (brightness table, Tứ Hóa table, Hỏa/Linh rule)
 * when switching between Nam Phái (default) and Toàn Thư (advanced).
 */
export function getSchoolPresetRuleConfig(
  school: BrightnessSchoolId,
): Pick<TuViRuleConfig, 'brightnessTable' | 'tuHoaTable' | 'hoaLinhMode'> {
  if (school === 'toan_thu') {
    return {
      brightnessTable: 'toan_thu',
      tuHoaTable: 'toan_thu',
      hoaLinhMode: 'fixed_hoa_cw_linh_ccw',
    };
  }
  return {
    brightnessTable: 'nam_phai',
    tuHoaTable: 'nam_phai_ttl',
    hoaLinhMode: 'yin_yang_uck',
  };
}

export function resolveTuViRuleConfig(overrides?: Partial<TuViRuleConfig>): TuViRuleConfig {
  const cleanOverrides = overrides
    ? (Object.fromEntries(
        Object.entries(overrides).filter(([, v]) => v !== undefined),
      ) as Partial<TuViRuleConfig>)
    : {};
  const presetDefaults =
    cleanOverrides.brightnessTable === 'toan_thu'
      ? getSchoolPresetRuleConfig('toan_thu')
      : getSchoolPresetRuleConfig('nam_phai');
  return {
    ...DEFAULT_TUVI_RULE_CONFIG,
    ...presetDefaults,
    ...cleanOverrides,
  } as TuViRuleConfig;
}

/**
 * Tứ Hóa tables by Year Stem (0=Giáp .. 9=Quý): [Hóa Lộc, Hóa Quyền, Hóa Khoa, Hóa Kỵ].
 * - `nam_phai_ttl`: Vân Đằng Thái Thứ Lang (Mậu: Hữu Bật Khoa; Canh: Nhật–Vũ–Âm–Đồng; Nhâm: Tả Phụ Khoa; Quý: Phá–Cự–Âm–Tham).
 * - `toan_thu`: Tử Vi Đẩu Số Toàn Thư (Canh: Nhật–Vũ–Đồng–Âm / Phủ; Nhâm: Lương–Tử–Phủ–Vũ).
 */
export const TU_HOA_TABLES: Record<
  TuHoaTableVariant,
  readonly [string, string, string, string][]
> = {
  nam_phai_ttl: [
    ['Liêm Trinh', 'Phá Quân', 'Vũ Khúc', 'Thái Dương'],   // 0: Giáp
    ['Thiên Cơ', 'Thiên Lương', 'Tử Vi', 'Thái Âm'],       // 1: Ất
    ['Thiên Đồng', 'Thiên Cơ', 'Văn Xương', 'Liêm Trinh'], // 2: Bính
    ['Thái Âm', 'Thiên Đồng', 'Thiên Cơ', 'Cự Môn'],       // 3: Đinh
    ['Tham Lang', 'Thái Âm', 'Hữu Bật', 'Thiên Cơ'],       // 4: Mậu
    ['Vũ Khúc', 'Tham Lang', 'Thiên Lương', 'Văn Khúc'],   // 5: Kỷ
    ['Thái Dương', 'Vũ Khúc', 'Thái Âm', 'Thiên Đồng'],    // 6: Canh
    ['Cự Môn', 'Thái Dương', 'Văn Khúc', 'Văn Xương'],     // 7: Tân
    ['Thiên Lương', 'Tử Vi', 'Tả Phụ', 'Vũ Khúc'],         // 8: Nhâm
    ['Phá Quân', 'Cự Môn', 'Thái Âm', 'Tham Lang'],        // 9: Quý
  ],
  toan_thu: [
    ['Liêm Trinh', 'Phá Quân', 'Vũ Khúc', 'Thái Dương'],   // 0: Giáp
    ['Thiên Cơ', 'Thiên Lương', 'Tử Vi', 'Thái Âm'],       // 1: Ất
    ['Thiên Đồng', 'Thiên Cơ', 'Văn Xương', 'Liêm Trinh'], // 2: Bính
    ['Thái Âm', 'Thiên Đồng', 'Thiên Cơ', 'Cự Môn'],       // 3: Đinh
    ['Tham Lang', 'Thái Âm', 'Hữu Bật', 'Thiên Cơ'],       // 4: Mậu
    ['Vũ Khúc', 'Tham Lang', 'Thiên Lương', 'Văn Khúc'],   // 5: Kỷ
    ['Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Thái Âm'],    // 6: Canh (Toàn Thư dị bản)
    ['Cự Môn', 'Thái Dương', 'Văn Khúc', 'Văn Xương'],     // 7: Tân
    ['Thiên Lương', 'Tử Vi', 'Thiên Phủ', 'Vũ Khúc'],      // 8: Nhâm (Toàn Thư: Thiên Phủ Khoa)
    ['Phá Quân', 'Cự Môn', 'Thái Âm', 'Tham Lang'],        // 9: Quý
  ],
};

export function getTuHoaForStem(
  stemIdx: number,
  ruleConfig?: Partial<TuViRuleConfig>,
): readonly [string, string, string, string] {
  const variant = ruleConfig?.tuHoaTable ?? DEFAULT_TUVI_RULE_CONFIG.tuHoaTable;
  const table = TU_HOA_TABLES[variant] ?? TU_HOA_TABLES.nam_phai_ttl;
  return table[((stemIdx % 10) + 10) % 10];
}

/**
 * Thiên Khôi & Thiên Việt tables by Year Stem (0=Giáp .. 9=Quý) -> [Khôi branchIdx, Việt branchIdx].
 */
export const KHOI_VIET_TABLES: Record<KhoiVietTableVariant, readonly [number, number][]> = {
  nam_phai_ttl: [
    [1, 7],   // Giáp: Sửu, Mùi
    [0, 8],   // Ất: Tý, Thân
    [11, 9],  // Bính: Hợi, Dậu
    [11, 9],  // Đinh: Hợi, Dậu
    [1, 7],   // Mậu: Sửu, Mùi
    [0, 8],   // Kỷ: Tý, Thân
    [6, 2],   // Canh: Ngọ, Dần
    [6, 2],   // Tân: Ngọ, Dần
    [3, 5],   // Nhâm: Mão, Tỵ
    [3, 5],   // Quý: Mão, Tỵ
  ],
  alt_canh_tan_suu_mui: [
    [1, 7],   // Giáp
    [0, 8],   // Ất
    [11, 9],  // Bính
    [11, 9],  // Đinh
    [1, 7],   // Mậu
    [0, 8],   // Kỷ
    [1, 7],   // Canh: Sửu, Mùi (dị bản)
    [6, 2],   // Tân: Ngọ, Dần
    [3, 5],   // Nhâm
    [3, 5],   // Quý
  ],
};


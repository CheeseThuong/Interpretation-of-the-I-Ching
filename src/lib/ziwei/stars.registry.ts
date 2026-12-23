/**
 * Canonical 108-Star Registry ("Bách Linh Bát Tinh") for Tử Vi Đẩu Số Nam Phái Việt Nam.
 *
 * Primary Authority: Vân Đằng Thái Thứ Lang, "Tử Vi Đẩu Số Tân Biên" (Sài Gòn, 1956).
 * Cross-referenced in `docs/tuvi-rules.md` with school variants parameterized via `TuViRuleConfig`.
 *
 * Zero filler stars: Every single entry has a deterministic pure placement function,
 * Five Element, Yin/Yang polarity, auspicious/inauspicious UI column classification,
 * brightness lookup (where applicable), and explicit rule reference.
 */

import type { FiveElement } from '../../types/index.js';
import { KHOI_VIET_TABLES, TUVI_RULES_VERSION, type TuViRuleConfig } from './config.js';
import { MAJOR_STAR_BRIGHTNESS } from './constants.js';
import type { StarBrightness } from './types.js';

export type StarGroupId =
  | 'chinh_tinh'
  | 'luc_cat'
  | 'luc_sat'
  | 'loc_ma'
  | 'tu_hoa'
  | 'phu_tinh';

export type StarRingId =
  | 'vong_tu_vi'
  | 'vong_thien_phu'
  | 'vong_thai_tue'
  | 'vong_bac_si'
  | 'vong_trang_sinh'
  | 'vong_loc_ton'
  | 'theo_can_nam'
  | 'theo_chi_nam'
  | 'theo_thang'
  | 'theo_ngay'
  | 'theo_gio'
  | 'co_dinh'
  | 'none';

export type StarNature = 'cat' | 'hung';

export interface StarPlacementContext {
  config: TuViRuleConfig;
  yearStemIdx: number;          // 0=Giáp .. 9=Quý
  yearBranchIdx: number;        // 0=Tý .. 11=Hợi
  effectiveLunarMonth: number;  // 1..12 (after leapMonthRule)
  lunarDay: number;             // 1..30
  hourBranchIdx: number;        // 0=Tý .. 11=Hợi
  isClockwise: boolean;         // Dương Nam / Âm Nữ = true; Âm Nam / Dương Nữ = false
  cucNumber: 2 | 3 | 4 | 5 | 6;
  cucElement: FiveElement;
  menhBranchIdx: number;
  thanBranchIdx: number;
  ziweiBranchIdx: number;
  thienPhuBranchIdx: number;
  locTonBranchIdx: number;
  taPhuBranchIdx: number;
  huuBatBranchIdx: number;
  vanXuongBranchIdx: number;
  vanKhucBranchIdx: number;
  /** Map of already-placed base star name -> branchIdx (used by Tứ Hóa step) */
  placedBranchByName: ReadonlyMap<string, number>;
  /** Map of Tứ Hóa star id ('hoa_loc'..) -> resolved branchIdx */
  tuHoaBranchById: Readonly<Record<'hoa_loc' | 'hoa_quyen' | 'hoa_khoa' | 'hoa_ky', number>>;
}

interface RawStarRegistryEntry {
  id: string;
  name: string;
  group: StarGroupId;
  ring: StarRingId;
  element: FiveElement | 'cuc_element';
  yinYang: 'Dương' | 'Âm';
  nature: StarNature;
  ruleId: string;
  source: string;
  verificationNote?: string;
  place: (ctx: StarPlacementContext) => number;
  getBrightness?: (branchIdx: number) => StarBrightness;
}

export interface StarRegistryEntry extends RawStarRegistryEntry {
  nameZh: string;
  aliases: readonly string[];
  placementRule: string;
  inputDependencies: readonly string[];
  schoolId: 'nam_phai_vn_v1';
  engineVersion: string;
}

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

/** Lộc Tồn by Year Stem (0=Giáp .. 9=Quý). */
export const LOC_TON_BRANCH_BY_STEM: readonly number[] = [
  2,  // Giáp -> Dần
  3,  // Ất -> Mão
  5,  // Bính -> Tỵ
  6,  // Đinh -> Ngọ
  5,  // Mậu -> Tỵ
  6,  // Kỷ -> Ngọ
  8,  // Canh -> Thân
  9,  // Tân -> Dậu
  11, // Nhâm -> Hợi
  0,  // Quý -> Tý
];

/** Lưu Hà by Year Stem: Giáp Kê(9), Ất Khuyển(10), Bính Dương(7), Đinh Hầu(8), Mậu Xà(5), Kỷ Mã(6), Canh Thố(3), Tân Long(4), Nhâm Trư(11), Quý Hổ(2). */
const LUU_HA_BY_STEM: readonly number[] = [9, 10, 7, 8, 5, 6, 3, 4, 11, 2];

/** Thiên Trù by Year Stem: Giáp/Đinh Tỵ(5), Ất/Mậu/Tân Ngọ(6), Bính Tý(0), Kỷ Thân(8), Canh Dần(2), Nhâm Dậu(9), Quý Tuất(10). */
const THIEN_TRU_BY_STEM: readonly number[] = [5, 6, 0, 5, 6, 8, 2, 6, 9, 10];

/** Thiên Quan by Year Stem: Giáp Mùi(7), Ất Thìn(4), Bính Tỵ(5), Đinh Dần(2), Mậu Mão(3), Kỷ Dậu(9), Canh Hợi(11), Tân Dậu(9), Nhâm Tuất(10), Quý Ngọ(6). */
const THIEN_QUAN_BY_STEM: readonly number[] = [7, 4, 5, 2, 3, 9, 11, 9, 10, 6];

/** Thiên Phúc by Year Stem: Giáp Dậu(9), Ất Thân(8), Bính Tý(0), Đinh Hợi(11), Mậu Mão(3), Kỷ Dần(2), Canh Ngọ(6), Tân Tỵ(5), Nhâm Ngọ(6), Quý Tỵ(5). */
const THIEN_PHUC_BY_STEM: readonly number[] = [9, 8, 0, 11, 3, 2, 6, 5, 6, 5];

/** Cung khởi Tràng Sinh theo Ngũ Hành Cục: Thủy(2)/Thổ(5)->Thân(8), Mộc(3)->Hợi(11), Kim(4)->Tỵ(5), Hỏa(6)->Dần(2). */
const TRANG_SINH_START: Record<2 | 3 | 4 | 5 | 6, number> = {
  2: 8,
  3: 11,
  4: 5,
  5: 8,
  6: 2,
};

function getHoaLinhStartBranches(yearBranchIdx: number): { hoaStart: number; linhStart: number } {
  if (yearBranchIdx === 2 || yearBranchIdx === 6 || yearBranchIdx === 10) {
    return { hoaStart: 1, linhStart: 3 }; // Dần-Ngọ-Tuất -> Sửu, Mão
  }
  if (yearBranchIdx === 8 || yearBranchIdx === 0 || yearBranchIdx === 4) {
    return { hoaStart: 2, linhStart: 10 }; // Thân-Tý-Thìn -> Dần, Tuất
  }
  if (yearBranchIdx === 5 || yearBranchIdx === 9 || yearBranchIdx === 1) {
    return { hoaStart: 3, linhStart: 10 }; // Tỵ-Dậu-Sửu -> Mão, Tuất
  }
  return { hoaStart: 9, linhStart: 10 }; // Hợi-Mão-Mùi -> Dậu, Tuất
}

/** Brightness tables for key auxiliary & malefic stars (Vân Đằng Thái Thứ Lang). */
const MINOR_BRIGHTNESS: Record<string, readonly StarBrightness[]> = {
  //                Tý    Sửu   Dần   Mão   Thìn  Tỵ    Ngọ   Mùi   Thân  Dậu   Tuất  Hợi
  van_xuong:     ['H',  'Đ',  'H',  'H',  'Đ',  'Đ',  'H',  'Đ',  'H',  'Đ',  'Đ',  'Đ'],
  van_khuc:      ['H',  'Đ',  'H',  'H',  'Đ',  'Đ',  'H',  'Đ',  'H',  'Đ',  'Đ',  'Đ'],
  kinh_duong:    ['H',  'Đ',  null, 'H',  'Đ',  null, 'H',  'Đ',  null, 'H',  'Đ',  null],
  da_la:         [null, 'Đ',  'Đ',  null, 'Đ',  'H',  null, 'Đ',  'Đ',  null, 'Đ',  'H'],
  hoa_tinh:      ['H',  'H',  'Đ',  'Đ',  'Đ',  'Đ',  'Đ',  'H',  'H',  'H',  'Đ',  'H'],
  linh_tinh:     ['H',  'H',  'Đ',  'Đ',  'Đ',  'Đ',  'Đ',  'H',  'H',  'H',  'Đ',  'H'],
  dia_khong:     ['H',  'H',  'Đ',  'H',  'H',  'Đ',  'H',  'H',  'Đ',  'H',  'H',  'Đ'],
  dia_kiep:      ['H',  'H',  'Đ',  'H',  'H',  'Đ',  'H',  'H',  'Đ',  'H',  'H',  'Đ'],
  thien_ma:      [null, null, 'Đ',  null, null, 'Đ',  null, null, 'H',  null, null, 'H'],
  thien_hinh:    ['H',  'H',  'Đ',  'Đ',  'H',  'H',  'H',  'H',  'Đ',  'Đ',  'H',  'H'],
  thien_rieu:    ['H',  'H',  'Đ',  'Đ',  'H',  'H',  'H',  'H',  'H',  'Đ',  'Đ',  'H'],
  hoa_ky:        ['H',  'Đ',  'H',  'H',  'Đ',  'H',  'H',  'Đ',  'H',  'H',  'Đ',  'H'],
};

const TTL_SOURCE = 'Tử Vi Đẩu Số Tân Biên — Vân Đằng Thái Thứ Lang';

function majorEntry(
  id: string,
  name: string,
  ring: 'vong_tu_vi' | 'vong_thien_phu',
  element: FiveElement,
  yinYang: 'Dương' | 'Âm',
  place: (ctx: StarPlacementContext) => number,
): RawStarRegistryEntry {
  return {
    id,
    name,
    group: 'chinh_tinh',
    ring,
    element,
    yinYang,
    nature: 'cat',
    ruleId: ring === 'vong_tu_vi' ? 'ZW_VONG_TU_VI' : 'ZW_VONG_THIEN_PHU',
    source: TTL_SOURCE,
    place,
    getBrightness: (b) => MAJOR_STAR_BRIGHTNESS[name]?.[b] ?? null,
  };
}

/**
 * Complete 108-star ordered registry.
 * Note: Tứ Hóa entries (indices 104..107) sit at the end so all 104 base stars are resolved first.
 */
const RAW_STARS_REGISTRY: readonly RawStarRegistryEntry[] = [
  // ================= 1. 14 CHÍNH TINH (6 Vòng Tử Vi + 8 Vòng Thiên Phủ) =================
  majorEntry('tu_vi', 'Tử Vi', 'vong_tu_vi', 'Thổ', 'Dương', (c) => c.ziweiBranchIdx),
  majorEntry('thien_co', 'Thiên Cơ', 'vong_tu_vi', 'Mộc', 'Âm', (c) => mod12(c.ziweiBranchIdx - 1)),
  majorEntry('thai_duong', 'Thái Dương', 'vong_tu_vi', 'Hỏa', 'Dương', (c) => mod12(c.ziweiBranchIdx - 3)),
  majorEntry('vu_khuc', 'Vũ Khúc', 'vong_tu_vi', 'Kim', 'Âm', (c) => mod12(c.ziweiBranchIdx - 4)),
  majorEntry('thien_dong', 'Thiên Đồng', 'vong_tu_vi', 'Thủy', 'Dương', (c) => mod12(c.ziweiBranchIdx - 5)),
  majorEntry('liem_trinh', 'Liêm Trinh', 'vong_tu_vi', 'Hỏa', 'Âm', (c) => mod12(c.ziweiBranchIdx - 8)),

  majorEntry('thien_phu', 'Thiên Phủ', 'vong_thien_phu', 'Thổ', 'Âm', (c) => c.thienPhuBranchIdx),
  majorEntry('thai_am', 'Thái Âm', 'vong_thien_phu', 'Thủy', 'Âm', (c) => mod12(c.thienPhuBranchIdx + 1)),
  majorEntry('tham_lang', 'Tham Lang', 'vong_thien_phu', 'Mộc', 'Dương', (c) => mod12(c.thienPhuBranchIdx + 2)),
  majorEntry('cu_mon', 'Cự Môn', 'vong_thien_phu', 'Thủy', 'Âm', (c) => mod12(c.thienPhuBranchIdx + 3)),
  majorEntry('thien_tuong', 'Thiên Tướng', 'vong_thien_phu', 'Thủy', 'Dương', (c) => mod12(c.thienPhuBranchIdx + 4)),
  majorEntry('thien_luong', 'Thiên Lương', 'vong_thien_phu', 'Mộc', 'Âm', (c) => mod12(c.thienPhuBranchIdx + 5)),
  majorEntry('that_sat', 'Thất Sát', 'vong_thien_phu', 'Kim', 'Dương', (c) => mod12(c.thienPhuBranchIdx + 6)),
  majorEntry('pha_quan', 'Phá Quân', 'vong_thien_phu', 'Thủy', 'Âm', (c) => mod12(c.thienPhuBranchIdx + 10)),

  // ================= 2. VÒNG THÁI TUẾ (12 sao — khởi Chi năm đi thuận) =================
  { id: 'thai_tue', name: 'Thái Tuế', group: 'phu_tinh', ring: 'vong_thai_tue', element: 'Hỏa', yinYang: 'Dương', nature: 'hung', ruleId: 'ZW_VONG_THAI_TUE', source: TTL_SOURCE, place: (c) => mod12(c.yearBranchIdx + 0) },
  { id: 'thieu_duong', name: 'Thiếu Dương', group: 'phu_tinh', ring: 'vong_thai_tue', element: 'Hỏa', yinYang: 'Dương', nature: 'cat', ruleId: 'ZW_VONG_THAI_TUE', source: TTL_SOURCE, place: (c) => mod12(c.yearBranchIdx + 1) },
  { id: 'tang_mon', name: 'Tang Môn', group: 'phu_tinh', ring: 'vong_thai_tue', element: 'Mộc', yinYang: 'Dương', nature: 'hung', ruleId: 'ZW_VONG_THAI_TUE', source: TTL_SOURCE, place: (c) => mod12(c.yearBranchIdx + 2) },
  { id: 'thieu_am', name: 'Thiếu Âm', group: 'phu_tinh', ring: 'vong_thai_tue', element: 'Thủy', yinYang: 'Âm', nature: 'cat', ruleId: 'ZW_VONG_THAI_TUE', source: TTL_SOURCE, place: (c) => mod12(c.yearBranchIdx + 3) },
  { id: 'quan_phu_tt', name: 'Quan Phù', group: 'phu_tinh', ring: 'vong_thai_tue', element: 'Hỏa', yinYang: 'Dương', nature: 'hung', ruleId: 'ZW_VONG_THAI_TUE', source: TTL_SOURCE, place: (c) => mod12(c.yearBranchIdx + 4) },
  { id: 'tu_phu', name: 'Tử Phù', group: 'phu_tinh', ring: 'vong_thai_tue', element: 'Hỏa', yinYang: 'Âm', nature: 'hung', ruleId: 'ZW_VONG_THAI_TUE', source: TTL_SOURCE, place: (c) => mod12(c.yearBranchIdx + 5) },
  { id: 'tue_pha', name: 'Tuế Phá', group: 'phu_tinh', ring: 'vong_thai_tue', element: 'Hỏa', yinYang: 'Dương', nature: 'hung', ruleId: 'ZW_VONG_THAI_TUE', source: TTL_SOURCE, place: (c) => mod12(c.yearBranchIdx + 6) },
  { id: 'long_duc', name: 'Long Đức', group: 'phu_tinh', ring: 'vong_thai_tue', element: 'Thủy', yinYang: 'Âm', nature: 'cat', ruleId: 'ZW_VONG_THAI_TUE', source: TTL_SOURCE, place: (c) => mod12(c.yearBranchIdx + 7) },
  { id: 'bach_ho', name: 'Bạch Hổ', group: 'phu_tinh', ring: 'vong_thai_tue', element: 'Kim', yinYang: 'Dương', nature: 'hung', ruleId: 'ZW_VONG_THAI_TUE', source: TTL_SOURCE, place: (c) => mod12(c.yearBranchIdx + 8) },
  { id: 'phuc_duc_sao', name: 'Phúc Đức', group: 'phu_tinh', ring: 'vong_thai_tue', element: 'Thổ', yinYang: 'Âm', nature: 'cat', ruleId: 'ZW_VONG_THAI_TUE', source: TTL_SOURCE, place: (c) => mod12(c.yearBranchIdx + 9) },
  { id: 'dieu_khach', name: 'Điếu Khách', group: 'phu_tinh', ring: 'vong_thai_tue', element: 'Hỏa', yinYang: 'Dương', nature: 'hung', ruleId: 'ZW_VONG_THAI_TUE', source: TTL_SOURCE, place: (c) => mod12(c.yearBranchIdx + 10) },
  { id: 'truc_phu', name: 'Trực Phù', group: 'phu_tinh', ring: 'vong_thai_tue', element: 'Hỏa', yinYang: 'Âm', nature: 'hung', ruleId: 'ZW_VONG_THAI_TUE', source: TTL_SOURCE, place: (c) => mod12(c.yearBranchIdx + 11) },

  // ================= 3. LỘC TỒN & VÒNG BÁC SĨ (1 + 12 sao) =================
  { id: 'loc_ton', name: 'Lộc Tồn', group: 'loc_ma', ring: 'vong_loc_ton', element: 'Thổ', yinYang: 'Dương', nature: 'cat', ruleId: 'ZW_LOC_TON', source: TTL_SOURCE, place: (c) => c.locTonBranchIdx, getBrightness: () => 'M' },

  { id: 'bac_si', name: 'Bác Sĩ', group: 'phu_tinh', ring: 'vong_bac_si', element: 'Thủy', yinYang: 'Dương', nature: 'cat', ruleId: 'ZW_VONG_BAC_SI', source: TTL_SOURCE, place: (c) => c.locTonBranchIdx },
  { id: 'luc_si', name: 'Lực Sĩ', group: 'phu_tinh', ring: 'vong_bac_si', element: 'Hỏa', yinYang: 'Dương', nature: 'cat', ruleId: 'ZW_VONG_BAC_SI', source: TTL_SOURCE, place: (c) => mod12(c.locTonBranchIdx + (c.isClockwise ? 1 : -1)) },
  { id: 'thanh_long', name: 'Thanh Long', group: 'phu_tinh', ring: 'vong_bac_si', element: 'Thủy', yinYang: 'Âm', nature: 'cat', ruleId: 'ZW_VONG_BAC_SI', source: TTL_SOURCE, place: (c) => mod12(c.locTonBranchIdx + (c.isClockwise ? 2 : -2)) },
  { id: 'tieu_hao', name: 'Tiểu Hao', group: 'phu_tinh', ring: 'vong_bac_si', element: 'Hỏa', yinYang: 'Âm', nature: 'hung', ruleId: 'ZW_VONG_BAC_SI', source: TTL_SOURCE, place: (c) => mod12(c.locTonBranchIdx + (c.isClockwise ? 3 : -3)) },
  { id: 'tuong_quan', name: 'Tướng Quân', group: 'phu_tinh', ring: 'vong_bac_si', element: 'Mộc', yinYang: 'Dương', nature: 'cat', ruleId: 'ZW_VONG_BAC_SI', source: TTL_SOURCE, place: (c) => mod12(c.locTonBranchIdx + (c.isClockwise ? 4 : -4)) },
  { id: 'tau_thu', name: 'Tấu Thư', group: 'phu_tinh', ring: 'vong_bac_si', element: 'Kim', yinYang: 'Âm', nature: 'cat', ruleId: 'ZW_VONG_BAC_SI', source: TTL_SOURCE, place: (c) => mod12(c.locTonBranchIdx + (c.isClockwise ? 5 : -5)) },
  { id: 'phi_liem', name: 'Phi Liêm', group: 'phu_tinh', ring: 'vong_bac_si', element: 'Hỏa', yinYang: 'Dương', nature: 'hung', ruleId: 'ZW_VONG_BAC_SI', source: TTL_SOURCE, place: (c) => mod12(c.locTonBranchIdx + (c.isClockwise ? 6 : -6)) },
  { id: 'hy_than', name: 'Hỷ Thần', group: 'phu_tinh', ring: 'vong_bac_si', element: 'Hỏa', yinYang: 'Âm', nature: 'cat', ruleId: 'ZW_VONG_BAC_SI', source: TTL_SOURCE, place: (c) => mod12(c.locTonBranchIdx + (c.isClockwise ? 7 : -7)) },
  { id: 'benh_phu', name: 'Bệnh Phù', group: 'phu_tinh', ring: 'vong_bac_si', element: 'Thổ', yinYang: 'Âm', nature: 'hung', ruleId: 'ZW_VONG_BAC_SI', source: TTL_SOURCE, place: (c) => mod12(c.locTonBranchIdx + (c.isClockwise ? 8 : -8)) },
  { id: 'dai_hao', name: 'Đại Hao', group: 'phu_tinh', ring: 'vong_bac_si', element: 'Hỏa', yinYang: 'Dương', nature: 'hung', ruleId: 'ZW_VONG_BAC_SI', source: TTL_SOURCE, place: (c) => mod12(c.locTonBranchIdx + (c.isClockwise ? 9 : -9)) },
  { id: 'phuc_binh', name: 'Phục Binh', group: 'phu_tinh', ring: 'vong_bac_si', element: 'Hỏa', yinYang: 'Âm', nature: 'hung', ruleId: 'ZW_VONG_BAC_SI', source: TTL_SOURCE, place: (c) => mod12(c.locTonBranchIdx + (c.isClockwise ? 10 : -10)) },
  { id: 'quan_phu_bs', name: 'Quan Phủ', group: 'phu_tinh', ring: 'vong_bac_si', element: 'Hỏa', yinYang: 'Dương', nature: 'hung', ruleId: 'ZW_VONG_BAC_SI', source: TTL_SOURCE, place: (c) => mod12(c.locTonBranchIdx + (c.isClockwise ? 11 : -11)) },

  // ================= 4. VÒNG TRÀNG SINH (12 sao — khởi theo Ngũ Hành Cục) =================
  ...(
    [
      ['trang_sinh', 'Tràng Sinh', 'cat'],
      ['moc_duc', 'Mộc Dục', 'hung'],
      ['quan_doi', 'Quan Đới', 'cat'],
      ['lam_quan', 'Lâm Quan', 'cat'],
      ['de_vuong', 'Đế Vượng', 'cat'],
      ['suy', 'Suy', 'hung'],
      ['benh', 'Bệnh', 'hung'],
      ['tu', 'Tử', 'hung'],
      ['mo', 'Mộ', 'cat'],
      ['tuyet', 'Tuyệt', 'hung'],
      ['thai', 'Thai', 'cat'],
      ['duong', 'Dưỡng', 'cat'],
    ] as const
  ).map(([id, name, nature], offset): RawStarRegistryEntry => ({
    id,
    name,
    group: 'phu_tinh',
    ring: 'vong_trang_sinh',
    element: 'cuc_element',
    yinYang: offset % 2 === 0 ? 'Dương' : 'Âm',
    nature,
    ruleId: 'ZW_VONG_TRANG_SINH',
    source: TTL_SOURCE,
    place: (c) => {
      const start = TRANG_SINH_START[c.cucNumber];
      return c.isClockwise ? mod12(start + offset) : mod12(start - offset);
    },
  })),

  // ================= 5. LỤC CÁT TINH (6 sao) =================
  { id: 'ta_phu', name: 'Tả Phụ', group: 'luc_cat', ring: 'none', element: 'Thổ', yinYang: 'Dương', nature: 'cat', ruleId: 'ZW_TA_HUU', source: TTL_SOURCE, place: (c) => c.taPhuBranchIdx },
  { id: 'huu_bat', name: 'Hữu Bật', group: 'luc_cat', ring: 'none', element: 'Thủy', yinYang: 'Âm', nature: 'cat', ruleId: 'ZW_TA_HUU', source: TTL_SOURCE, place: (c) => c.huuBatBranchIdx },
  {
    id: 'van_xuong',
    name: 'Văn Xương',
    group: 'luc_cat',
    ring: 'none',
    element: 'Kim',
    yinYang: 'Dương',
    nature: 'cat',
    ruleId: 'ZW_XUONG_KHUC',
    source: TTL_SOURCE,
    verificationNote: '[CẦN XÁC MINH] Độ sáng Xương/Khúc tại Hợi/Mão có dị bản Bình/Đắc giữa các ấn bản Nam Phái.',
    place: (c) => c.vanXuongBranchIdx,
    getBrightness: (b) => MINOR_BRIGHTNESS.van_xuong[b],
  },
  {
    id: 'van_khuc',
    name: 'Văn Khúc',
    group: 'luc_cat',
    ring: 'none',
    element: 'Thủy',
    yinYang: 'Âm',
    nature: 'cat',
    ruleId: 'ZW_XUONG_KHUC',
    source: TTL_SOURCE,
    place: (c) => c.vanKhucBranchIdx,
    getBrightness: (b) => MINOR_BRIGHTNESS.van_khuc[b],
  },
  {
    id: 'thien_khoi',
    name: 'Thiên Khôi',
    group: 'luc_cat',
    ring: 'none',
    element: 'Hỏa',
    yinYang: 'Dương',
    nature: 'cat',
    ruleId: 'ZW_KHOI_VIET',
    source: TTL_SOURCE,
    place: (c) => KHOI_VIET_TABLES[c.config.khoiVietTable][c.yearStemIdx][0],
  },
  {
    id: 'thien_viet',
    name: 'Thiên Việt',
    group: 'luc_cat',
    ring: 'none',
    element: 'Hỏa',
    yinYang: 'Âm',
    nature: 'cat',
    ruleId: 'ZW_KHOI_VIET',
    source: TTL_SOURCE,
    place: (c) => KHOI_VIET_TABLES[c.config.khoiVietTable][c.yearStemIdx][1],
  },

  // ================= 6. LỤC SÁT TINH (6 sao) & THIÊN MÃ (1 sao) =================
  {
    id: 'kinh_duong',
    name: 'Kình Dương',
    group: 'luc_sat',
    ring: 'none',
    element: 'Kim',
    yinYang: 'Dương',
    nature: 'hung',
    ruleId: 'ZW_KINH_DA',
    source: TTL_SOURCE,
    place: (c) => mod12(c.locTonBranchIdx + 1),
    getBrightness: (b) => MINOR_BRIGHTNESS.kinh_duong[b],
  },
  {
    id: 'da_la',
    name: 'Đà La',
    group: 'luc_sat',
    ring: 'none',
    element: 'Kim',
    yinYang: 'Âm',
    nature: 'hung',
    ruleId: 'ZW_KINH_DA',
    source: TTL_SOURCE,
    place: (c) => mod12(c.locTonBranchIdx - 1),
    getBrightness: (b) => MINOR_BRIGHTNESS.da_la[b],
  },
  {
    id: 'hoa_tinh',
    name: 'Hỏa Tinh',
    group: 'luc_sat',
    ring: 'none',
    element: 'Hỏa',
    yinYang: 'Dương',
    nature: 'hung',
    ruleId: 'ZW_HOA_LINH',
    source: TTL_SOURCE,
    place: (c) => {
      const { hoaStart } = getHoaLinhStartBranches(c.yearBranchIdx);
      const cw = c.config.hoaLinhMode === 'fixed_hoa_cw_linh_ccw' ? true : c.isClockwise;
      return cw ? mod12(hoaStart + c.hourBranchIdx) : mod12(hoaStart - c.hourBranchIdx);
    },
    getBrightness: (b) => MINOR_BRIGHTNESS.hoa_tinh[b],
  },
  {
    id: 'linh_tinh',
    name: 'Linh Tinh',
    group: 'luc_sat',
    ring: 'none',
    element: 'Hỏa',
    yinYang: 'Âm',
    nature: 'hung',
    ruleId: 'ZW_HOA_LINH',
    source: TTL_SOURCE,
    place: (c) => {
      const { linhStart } = getHoaLinhStartBranches(c.yearBranchIdx);
      const ccw = c.config.hoaLinhMode === 'fixed_hoa_cw_linh_ccw' ? true : c.isClockwise;
      return ccw ? mod12(linhStart - c.hourBranchIdx) : mod12(linhStart + c.hourBranchIdx);
    },
    getBrightness: (b) => MINOR_BRIGHTNESS.linh_tinh[b],
  },
  {
    id: 'dia_khong',
    name: 'Địa Không',
    group: 'luc_sat',
    ring: 'none',
    element: 'Hỏa',
    yinYang: 'Âm',
    nature: 'hung',
    ruleId: 'ZW_KHONG_KIEP',
    source: TTL_SOURCE,
    place: (c) => mod12(11 - c.hourBranchIdx),
    getBrightness: (b) => MINOR_BRIGHTNESS.dia_khong[b],
  },
  {
    id: 'dia_kiep',
    name: 'Địa Kiếp',
    group: 'luc_sat',
    ring: 'none',
    element: 'Hỏa',
    yinYang: 'Dương',
    nature: 'hung',
    ruleId: 'ZW_KHONG_KIEP',
    source: TTL_SOURCE,
    place: (c) => mod12(11 + c.hourBranchIdx),
    getBrightness: (b) => MINOR_BRIGHTNESS.dia_kiep[b],
  },
  {
    id: 'thien_ma',
    name: 'Thiên Mã',
    group: 'loc_ma',
    ring: 'none',
    element: 'Hỏa',
    yinYang: 'Dương',
    nature: 'cat',
    ruleId: 'ZW_THIEN_MA',
    source: TTL_SOURCE,
    place: (c) => {
      if (c.yearBranchIdx === 2 || c.yearBranchIdx === 6 || c.yearBranchIdx === 10) return 8; // Thân
      if (c.yearBranchIdx === 8 || c.yearBranchIdx === 0 || c.yearBranchIdx === 4) return 2; // Dần
      if (c.yearBranchIdx === 5 || c.yearBranchIdx === 9 || c.yearBranchIdx === 1) return 11; // Hợi
      return 5; // Tỵ
    },
    getBrightness: (b) => MINOR_BRIGHTNESS.thien_ma[b],
  },

  // ================= 7. PHỤ TINH THEO THIÊN CAN NĂM (6 sao) =================
  {
    id: 'luu_ha',
    name: 'Lưu Hà',
    group: 'phu_tinh',
    ring: 'theo_can_nam',
    element: 'Thủy',
    yinYang: 'Âm',
    nature: 'hung',
    ruleId: 'ZW_LUU_HA',
    source: TTL_SOURCE,
    verificationNote: '[CẦN XÁC MINH] Dị bản Can Đinh/Mậu/Canh giữa các ấn bản Nam Phái.',
    place: (c) => LUU_HA_BY_STEM[c.yearStemIdx],
  },
  {
    id: 'thien_tru',
    name: 'Thiên Trù',
    group: 'phu_tinh',
    ring: 'theo_can_nam',
    element: 'Thổ',
    yinYang: 'Dương',
    nature: 'cat',
    ruleId: 'ZW_THIEN_TRU',
    source: TTL_SOURCE,
    verificationNote: '[CẦN XÁC MINH] Can Quý an tại Tuất (dị bản an tại Hợi).',
    place: (c) => THIEN_TRU_BY_STEM[c.yearStemIdx],
  },
  {
    id: 'thien_quan',
    name: 'Thiên Quan',
    group: 'phu_tinh',
    ring: 'theo_can_nam',
    element: 'Hỏa',
    yinYang: 'Dương',
    nature: 'cat',
    ruleId: 'ZW_THIEN_QUAN_PHUC',
    source: TTL_SOURCE,
    place: (c) => THIEN_QUAN_BY_STEM[c.yearStemIdx],
  },
  {
    id: 'thien_phuc',
    name: 'Thiên Phúc',
    group: 'phu_tinh',
    ring: 'theo_can_nam',
    element: 'Thổ',
    yinYang: 'Dương',
    nature: 'cat',
    ruleId: 'ZW_THIEN_QUAN_PHUC',
    source: TTL_SOURCE,
    place: (c) => THIEN_PHUC_BY_STEM[c.yearStemIdx],
  },
  {
    id: 'quoc_an',
    name: 'Quốc Ấn',
    group: 'phu_tinh',
    ring: 'theo_can_nam',
    element: 'Thổ',
    yinYang: 'Dương',
    nature: 'cat',
    ruleId: 'ZW_QUOC_AN_DUONG_PHU',
    source: TTL_SOURCE,
    place: (c) => mod12(c.locTonBranchIdx + 8),
  },
  {
    id: 'duong_phu',
    name: 'Đường Phù',
    group: 'phu_tinh',
    ring: 'theo_can_nam',
    element: 'Mộc',
    yinYang: 'Dương',
    nature: 'cat',
    ruleId: 'ZW_QUOC_AN_DUONG_PHU',
    source: TTL_SOURCE,
    place: (c) => mod12(c.locTonBranchIdx - 7),
  },

  // ================= 8. PHỤ TINH THEO ĐỊA CHI NĂM (19 sao) =================
  {
    id: 'thien_khong',
    name: 'Thiên Không',
    group: 'phu_tinh',
    ring: 'theo_chi_nam',
    element: 'Hỏa',
    yinYang: 'Dương',
    nature: 'hung',
    ruleId: 'ZW_THIEN_KHONG',
    source: TTL_SOURCE,
    place: (c) => mod12(c.yearBranchIdx + 1),
  },
  {
    id: 'long_tri',
    name: 'Long Trì',
    group: 'phu_tinh',
    ring: 'theo_chi_nam',
    element: 'Thủy',
    yinYang: 'Dương',
    nature: 'cat',
    ruleId: 'ZW_LONG_PHUONG',
    source: TTL_SOURCE,
    place: (c) => mod12(4 + c.yearBranchIdx),
  },
  {
    id: 'phuong_cac',
    name: 'Phượng Các',
    group: 'phu_tinh',
    ring: 'theo_chi_nam',
    element: 'Thổ',
    yinYang: 'Âm',
    nature: 'cat',
    ruleId: 'ZW_LONG_PHUONG',
    source: TTL_SOURCE,
    place: (c) => mod12(10 - c.yearBranchIdx),
  },
  {
    id: 'giai_than',
    name: 'Giải Thần',
    group: 'phu_tinh',
    ring: 'theo_chi_nam',
    element: 'Mộc',
    yinYang: 'Dương',
    nature: 'cat',
    ruleId: 'ZW_GIAI_THAN',
    source: TTL_SOURCE,
    place: (c) => mod12(10 - c.yearBranchIdx),
  },
  {
    id: 'thien_khoc',
    name: 'Thiên Khốc',
    group: 'phu_tinh',
    ring: 'theo_chi_nam',
    element: 'Thủy',
    yinYang: 'Dương',
    nature: 'hung',
    ruleId: 'ZW_KHOC_HU',
    source: TTL_SOURCE,
    place: (c) => mod12(6 - c.yearBranchIdx),
  },
  {
    id: 'thien_hu',
    name: 'Thiên Hư',
    group: 'phu_tinh',
    ring: 'theo_chi_nam',
    element: 'Thủy',
    yinYang: 'Âm',
    nature: 'hung',
    ruleId: 'ZW_KHOC_HU',
    source: TTL_SOURCE,
    place: (c) => mod12(6 + c.yearBranchIdx),
  },
  {
    id: 'thien_duc',
    name: 'Thiên Đức',
    group: 'phu_tinh',
    ring: 'theo_chi_nam',
    element: 'Hỏa',
    yinYang: 'Dương',
    nature: 'cat',
    ruleId: 'ZW_THIEN_NGUYET_DUC',
    source: TTL_SOURCE,
    place: (c) => mod12(9 + c.yearBranchIdx),
  },
  {
    id: 'nguyet_duc',
    name: 'Nguyệt Đức',
    group: 'phu_tinh',
    ring: 'theo_chi_nam',
    element: 'Hỏa',
    yinYang: 'Âm',
    nature: 'cat',
    ruleId: 'ZW_THIEN_NGUYET_DUC',
    source: TTL_SOURCE,
    place: (c) => mod12(5 + c.yearBranchIdx),
  },
  {
    id: 'hong_loan',
    name: 'Hồng Loan',
    group: 'phu_tinh',
    ring: 'theo_chi_nam',
    element: 'Thủy',
    yinYang: 'Âm',
    nature: 'cat',
    ruleId: 'ZW_HONG_HY',
    source: TTL_SOURCE,
    place: (c) => mod12(3 - c.yearBranchIdx),
  },
  {
    id: 'thien_hy',
    name: 'Thiên Hỷ',
    group: 'phu_tinh',
    ring: 'theo_chi_nam',
    element: 'Thủy',
    yinYang: 'Dương',
    nature: 'cat',
    ruleId: 'ZW_HONG_HY',
    source: TTL_SOURCE,
    place: (c) => mod12(9 - c.yearBranchIdx),
  },
  {
    id: 'co_than',
    name: 'Cô Thần',
    group: 'phu_tinh',
    ring: 'theo_chi_nam',
    element: 'Thổ',
    yinYang: 'Dương',
    nature: 'hung',
    ruleId: 'ZW_CO_QUA',
    source: TTL_SOURCE,
    place: (c) => {
      if (c.yearBranchIdx === 11 || c.yearBranchIdx === 0 || c.yearBranchIdx === 1) return 2; // Dần
      if (c.yearBranchIdx === 2 || c.yearBranchIdx === 3 || c.yearBranchIdx === 4) return 5;  // Tỵ
      if (c.yearBranchIdx === 5 || c.yearBranchIdx === 6 || c.yearBranchIdx === 7) return 8;  // Thân
      return 11; // Hợi
    },
  },
  {
    id: 'qua_tu',
    name: 'Quả Tú',
    group: 'phu_tinh',
    ring: 'theo_chi_nam',
    element: 'Thổ',
    yinYang: 'Âm',
    nature: 'hung',
    ruleId: 'ZW_CO_QUA',
    source: TTL_SOURCE,
    place: (c) => {
      if (c.yearBranchIdx === 11 || c.yearBranchIdx === 0 || c.yearBranchIdx === 1) return 10; // Tuất
      if (c.yearBranchIdx === 2 || c.yearBranchIdx === 3 || c.yearBranchIdx === 4) return 1;   // Sửu
      if (c.yearBranchIdx === 5 || c.yearBranchIdx === 6 || c.yearBranchIdx === 7) return 4;   // Thìn
      return 7; // Mùi
    },
  },
  {
    id: 'dao_hoa',
    name: 'Đào Hoa',
    group: 'phu_tinh',
    ring: 'theo_chi_nam',
    element: 'Mộc',
    yinYang: 'Âm',
    nature: 'cat',
    ruleId: 'ZW_DAO_HOA',
    source: TTL_SOURCE,
    place: (c) => {
      if (c.yearBranchIdx === 2 || c.yearBranchIdx === 6 || c.yearBranchIdx === 10) return 3; // Mão
      if (c.yearBranchIdx === 8 || c.yearBranchIdx === 0 || c.yearBranchIdx === 4) return 9;  // Dậu
      if (c.yearBranchIdx === 5 || c.yearBranchIdx === 9 || c.yearBranchIdx === 1) return 6;  // Ngọ
      return 0; // Tý
    },
  },
  {
    id: 'hoa_cai',
    name: 'Hoa Cái',
    group: 'phu_tinh',
    ring: 'theo_chi_nam',
    element: 'Kim',
    yinYang: 'Dương',
    nature: 'cat',
    ruleId: 'ZW_HOA_CAI',
    source: TTL_SOURCE,
    place: (c) => {
      if (c.yearBranchIdx === 2 || c.yearBranchIdx === 6 || c.yearBranchIdx === 10) return 10; // Tuất
      if (c.yearBranchIdx === 8 || c.yearBranchIdx === 0 || c.yearBranchIdx === 4) return 4;   // Thìn
      if (c.yearBranchIdx === 5 || c.yearBranchIdx === 9 || c.yearBranchIdx === 1) return 1;   // Sửu
      return 7; // Mùi
    },
  },
  {
    id: 'kiep_sat',
    name: 'Kiếp Sát',
    group: 'phu_tinh',
    ring: 'theo_chi_nam',
    element: 'Hỏa',
    yinYang: 'Dương',
    nature: 'hung',
    ruleId: 'ZW_KIEP_SAT',
    source: TTL_SOURCE,
    place: (c) => {
      if (c.yearBranchIdx === 8 || c.yearBranchIdx === 0 || c.yearBranchIdx === 4) return 5;   // Tỵ
      if (c.yearBranchIdx === 11 || c.yearBranchIdx === 3 || c.yearBranchIdx === 7) return 8;  // Thân
      if (c.yearBranchIdx === 2 || c.yearBranchIdx === 6 || c.yearBranchIdx === 10) return 11; // Hợi
      return 2; // Dần
    },
  },
  {
    id: 'pha_toai',
    name: 'Phá Toái',
    group: 'phu_tinh',
    ring: 'theo_chi_nam',
    element: 'Hỏa',
    yinYang: 'Âm',
    nature: 'hung',
    ruleId: 'ZW_PHA_TOAI',
    source: TTL_SOURCE,
    place: (c) => {
      if (c.yearBranchIdx === 2 || c.yearBranchIdx === 8 || c.yearBranchIdx === 5 || c.yearBranchIdx === 11) {
        return 9; // Dậu
      }
      if (c.yearBranchIdx === 0 || c.yearBranchIdx === 6 || c.yearBranchIdx === 3 || c.yearBranchIdx === 9) {
        return 5; // Tỵ
      }
      return 1; // Sửu
    },
  },
  {
    id: 'thien_tai',
    name: 'Thiên Tài',
    group: 'phu_tinh',
    ring: 'theo_chi_nam',
    element: 'Thổ',
    yinYang: 'Dương',
    nature: 'cat',
    ruleId: 'ZW_THIEN_TAI_THO',
    source: TTL_SOURCE,
    place: (c) => mod12(c.menhBranchIdx + c.yearBranchIdx),
  },
  {
    id: 'thien_tho',
    name: 'Thiên Thọ',
    group: 'phu_tinh',
    ring: 'theo_chi_nam',
    element: 'Thổ',
    yinYang: 'Âm',
    nature: 'cat',
    ruleId: 'ZW_THIEN_TAI_THO',
    source: TTL_SOURCE,
    place: (c) => mod12(c.thanBranchIdx + c.yearBranchIdx),
  },
  {
    id: 'dau_quan',
    name: 'Đẩu Quân',
    group: 'phu_tinh',
    ring: 'theo_chi_nam',
    element: 'Hỏa',
    yinYang: 'Dương',
    nature: 'hung',
    ruleId: 'ZW_DAU_QUAN',
    source: TTL_SOURCE,
    place: (c) => mod12(c.yearBranchIdx - (c.effectiveLunarMonth - 1) + c.hourBranchIdx),
  },

  // ================= 9. PHỤ TINH THEO THÁNG SINH ÂM LỊCH (5 sao) =================
  {
    id: 'thien_hinh',
    name: 'Thiên Hình',
    group: 'phu_tinh',
    ring: 'theo_thang',
    element: 'Hỏa',
    yinYang: 'Dương',
    nature: 'hung',
    ruleId: 'ZW_HINH_RIEU_Y',
    source: TTL_SOURCE,
    place: (c) => mod12(9 + c.effectiveLunarMonth - 1),
    getBrightness: (b) => MINOR_BRIGHTNESS.thien_hinh[b],
  },
  {
    id: 'thien_rieu',
    name: 'Thiên Riêu',
    group: 'phu_tinh',
    ring: 'theo_thang',
    element: 'Thủy',
    yinYang: 'Âm',
    nature: 'hung',
    ruleId: 'ZW_HINH_RIEU_Y',
    source: TTL_SOURCE,
    verificationNote: '[CẦN XÁC MINH] Độ sáng Thiên Riêu tại Dần/Hợi có dị bản giữa các tác giả Nam Phái.',
    place: (c) => mod12(1 + c.effectiveLunarMonth - 1),
    getBrightness: (b) => MINOR_BRIGHTNESS.thien_rieu[b],
  },
  {
    id: 'thien_y',
    name: 'Thiên Y',
    group: 'phu_tinh',
    ring: 'theo_thang',
    element: 'Thủy',
    yinYang: 'Dương',
    nature: 'cat',
    ruleId: 'ZW_HINH_RIEU_Y',
    source: TTL_SOURCE,
    place: (c) => mod12(1 + c.effectiveLunarMonth - 1),
  },
  {
    id: 'thien_giai',
    name: 'Thiên Giải',
    group: 'phu_tinh',
    ring: 'theo_thang',
    element: 'Hỏa',
    yinYang: 'Dương',
    nature: 'cat',
    ruleId: 'ZW_THIEN_DIA_GIAI',
    source: TTL_SOURCE,
    place: (c) => mod12(8 + c.effectiveLunarMonth - 1),
  },
  {
    id: 'dia_giai',
    name: 'Địa Giải',
    group: 'phu_tinh',
    ring: 'theo_thang',
    element: 'Thổ',
    yinYang: 'Âm',
    nature: 'cat',
    ruleId: 'ZW_THIEN_DIA_GIAI',
    source: TTL_SOURCE,
    place: (c) => mod12(7 + c.effectiveLunarMonth - 1),
  },

  // ================= 10. PHỤ TINH THEO NGÀY SINH ÂM LỊCH (4 sao) =================
  {
    id: 'tam_thai',
    name: 'Tam Thai',
    group: 'phu_tinh',
    ring: 'theo_ngay',
    element: 'Thổ',
    yinYang: 'Dương',
    nature: 'cat',
    ruleId: 'ZW_THAI_TOA',
    source: TTL_SOURCE,
    place: (c) => mod12(c.taPhuBranchIdx + c.lunarDay - 1),
  },
  {
    id: 'bat_toa',
    name: 'Bát Tọa',
    group: 'phu_tinh',
    ring: 'theo_ngay',
    element: 'Mộc',
    yinYang: 'Âm',
    nature: 'cat',
    ruleId: 'ZW_THAI_TOA',
    source: TTL_SOURCE,
    place: (c) => mod12(c.huuBatBranchIdx - (c.lunarDay - 1)),
  },
  {
    id: 'an_quang',
    name: 'Ân Quang',
    group: 'phu_tinh',
    ring: 'theo_ngay',
    element: 'Mộc',
    yinYang: 'Dương',
    nature: 'cat',
    ruleId: 'ZW_QUANG_QUY',
    source: TTL_SOURCE,
    place: (c) => mod12(c.vanXuongBranchIdx + c.lunarDay - 2),
  },
  {
    id: 'thien_quy',
    name: 'Thiên Quý',
    group: 'phu_tinh',
    ring: 'theo_ngay',
    element: 'Thổ',
    yinYang: 'Âm',
    nature: 'cat',
    ruleId: 'ZW_QUANG_QUY',
    source: TTL_SOURCE,
    place: (c) => mod12(c.vanKhucBranchIdx - c.lunarDay + 2),
  },

  // ================= 11. PHỤ TINH THEO GIỜ SINH (2 sao) =================
  {
    id: 'thai_phu',
    name: 'Thai Phụ',
    group: 'phu_tinh',
    ring: 'theo_gio',
    element: 'Kim',
    yinYang: 'Dương',
    nature: 'cat',
    ruleId: 'ZW_THAI_PHU_PHONG_CAO',
    source: TTL_SOURCE,
    place: (c) => mod12(6 + c.hourBranchIdx),
  },
  {
    id: 'phong_cao',
    name: 'Phong Cáo',
    group: 'phu_tinh',
    ring: 'theo_gio',
    element: 'Thổ',
    yinYang: 'Âm',
    nature: 'cat',
    ruleId: 'ZW_THAI_PHU_PHONG_CAO',
    source: TTL_SOURCE,
    place: (c) => mod12(2 + c.hourBranchIdx),
  },

  // ================= 12. PHỤ TINH CỐ ĐỊNH (4 sao) =================
  {
    id: 'thien_la',
    name: 'Thiên La',
    group: 'phu_tinh',
    ring: 'co_dinh',
    element: 'Kim',
    yinYang: 'Dương',
    nature: 'hung',
    ruleId: 'ZW_LA_VONG_THUONG_SU',
    source: TTL_SOURCE,
    place: () => 4, // Thìn
  },
  {
    id: 'dia_vong',
    name: 'Địa Võng',
    group: 'phu_tinh',
    ring: 'co_dinh',
    element: 'Kim',
    yinYang: 'Âm',
    nature: 'hung',
    ruleId: 'ZW_LA_VONG_THUONG_SU',
    source: TTL_SOURCE,
    place: () => 10, // Tuất
  },
  {
    id: 'thien_thuong',
    name: 'Thiên Thương',
    group: 'phu_tinh',
    ring: 'co_dinh',
    element: 'Thổ',
    yinYang: 'Dương',
    nature: 'hung',
    ruleId: 'ZW_LA_VONG_THUONG_SU',
    source: TTL_SOURCE,
    place: (c) => mod12(c.menhBranchIdx - 7), // Cung Nô Bộc
  },
  {
    id: 'thien_su',
    name: 'Thiên Sứ',
    group: 'phu_tinh',
    ring: 'co_dinh',
    element: 'Thủy',
    yinYang: 'Âm',
    nature: 'hung',
    ruleId: 'ZW_LA_VONG_THUONG_SU',
    source: TTL_SOURCE,
    place: (c) => mod12(c.menhBranchIdx - 5), // Cung Tật Ách
  },

  // ================= 13. TỨ HÓA BẢN MỆNH (4 sao — đặt theo cung sao gốc được hóa) =================
  {
    id: 'hoa_loc',
    name: 'Hóa Lộc',
    group: 'tu_hoa',
    ring: 'none',
    element: 'Mộc',
    yinYang: 'Dương',
    nature: 'cat',
    ruleId: 'ZW_TU_HOA_BAN_MENH',
    source: TTL_SOURCE,
    place: (c) => c.tuHoaBranchById.hoa_loc,
  },
  {
    id: 'hoa_quyen',
    name: 'Hóa Quyền',
    group: 'tu_hoa',
    ring: 'none',
    element: 'Mộc',
    yinYang: 'Dương',
    nature: 'cat',
    ruleId: 'ZW_TU_HOA_BAN_MENH',
    source: TTL_SOURCE,
    place: (c) => c.tuHoaBranchById.hoa_quyen,
  },
  {
    id: 'hoa_khoa',
    name: 'Hóa Khoa',
    group: 'tu_hoa',
    ring: 'none',
    element: 'Thủy',
    yinYang: 'Dương',
    nature: 'cat',
    ruleId: 'ZW_TU_HOA_BAN_MENH',
    source: TTL_SOURCE,
    place: (c) => c.tuHoaBranchById.hoa_khoa,
  },
  {
    id: 'hoa_ky',
    name: 'Hóa Kỵ',
    group: 'tu_hoa',
    ring: 'none',
    element: 'Thủy',
    yinYang: 'Âm',
    nature: 'hung',
    ruleId: 'ZW_TU_HOA_BAN_MENH',
    source: TTL_SOURCE,
    place: (c) => c.tuHoaBranchById.hoa_ky,
    getBrightness: (b) => MINOR_BRIGHTNESS.hoa_ky[b],
  },
] as const;

/** Verified Classical Chinese characters (`nameZh`) & aliases for all 108 stars (Section 05.4). */
const STAR_METADATA_BY_ID: Record<string, { zh: string; aliases?: string[]; rule?: string }> = {
  tu_vi: { zh: '紫微', aliases: ['Đế Tinh', 'Bắc Đẩu Đế Quân'], rule: 'An theo Ngày sinh ÂL và Ngũ Hành Cục' },
  thien_co: { zh: '天機', aliases: ['Cơ', 'Thiện Tinh'], rule: 'Từ Tử Vi đi nghịch 1 cung' },
  thai_duong: { zh: '太陽', aliases: ['Nhật', 'Quý Tinh'], rule: 'Từ Tử Vi đi nghịch 3 cung' },
  vu_khuc: { zh: '武曲', aliases: ['Vũ', 'Tài Tinh'], rule: 'Từ Tử Vi đi nghịch 4 cung' },
  thien_dong: { zh: '天同', aliases: ['Đồng', 'Phúc Tinh'], rule: 'Từ Tử Vi đi nghịch 5 cung' },
  liem_trinh: { zh: '廉貞', aliases: ['Liêm', 'Đào Hoa Thứ'], rule: 'Từ Tử Vi đi nghịch 8 cung' },
  thien_phu: { zh: '天府', aliases: ['Phủ', 'Nam Đẩu Đế Tinh'], rule: 'Đối xứng Tử Vi qua trục Dần–Thân' },
  thai_am: { zh: '太陰', aliases: ['Nguyệt', 'Phú Tinh'], rule: 'Từ Thiên Phủ đi thuận 1 cung' },
  tham_lang: { zh: '貪狼', aliases: ['Tham', 'Chính Đào Hoa'], rule: 'Từ Thiên Phủ đi thuận 2 cung' },
  cu_mon: { zh: '巨門', aliases: ['Cự', 'Ám Tinh'], rule: 'Từ Thiên Phủ đi thuận 3 cung' },
  thien_tuong: { zh: '天相', aliases: ['Tướng', 'Ấn Tinh'], rule: 'Từ Thiên Phủ đi thuận 4 cung' },
  thien_luong: { zh: '天梁', aliases: ['Lương', 'Ấm Tinh'], rule: 'Từ Thiên Phủ đi thuận 5 cung' },
  that_sat: { zh: '七殺', aliases: ['Sát', 'Quyền Sát Tinh'], rule: 'Từ Thiên Phủ đi thuận 6 cung' },
  pha_quan: { zh: '破軍', aliases: ['Phá', 'Hao Tinh'], rule: 'Từ Thiên Phủ đi thuận 10 cung' },
  thai_tue: { zh: '太歲', aliases: ['Tuế'] },
  thieu_duong: { zh: '少陽' },
  tang_mon: { zh: '喪門', aliases: ['Tang'] },
  thieu_am: { zh: '少陰' },
  quan_phu_tt: { zh: '官符' },
  tu_phu: { zh: '死符' },
  tue_pha: { zh: '歲破' },
  long_duc: { zh: '龍德' },
  bach_ho: { zh: '白虎', aliases: ['Hổ'] },
  phuc_duc_sao: { zh: '福德', aliases: ['Phúc Đức Tinh'] },
  dieu_khach: { zh: '弔客' },
  truc_phu: { zh: '直符' },
  loc_ton: { zh: '祿存', aliases: ['Lộc'] },
  bac_si: { zh: '博士' },
  luc_si: { zh: '力士' },
  thanh_long: { zh: '青龍' },
  tieu_hao: { zh: '小耗', aliases: ['Song Hao'] },
  tuong_quan: { zh: '將軍' },
  tau_thu: { zh: '奏書' },
  phi_liem: { zh: '飛廉' },
  hy_than: { zh: '喜神' },
  benh_phu: { zh: '病符' },
  dai_hao: { zh: '大耗', aliases: ['Song Hao'] },
  phuc_binh: { zh: '伏兵' },
  quan_phu_bs: { zh: '官府' },
  trang_sinh: { zh: '長生', aliases: ['Trường Sinh'] },
  moc_duc: { zh: '沐浴' },
  quan_doi: { zh: '冠帶' },
  lam_quan: { zh: '臨官' },
  de_vuong: { zh: '帝旺' },
  suy: { zh: '衰' },
  benh: { zh: '病' },
  tu: { zh: '死' },
  mo: { zh: '墓' },
  tuyet: { zh: '絕' },
  thai: { zh: '胎' },
  duong: { zh: '養' },
  ta_phu: { zh: '左輔', aliases: ['Tả'] },
  huu_bat: { zh: '右弼', aliases: ['Hữu'] },
  van_xuong: { zh: '文昌', aliases: ['Xương'] },
  van_khuc: { zh: '文曲', aliases: ['Khúc'] },
  thien_khoi: { zh: '天魁', aliases: ['Khôi', 'Thiên Ất Quý Nhân'] },
  thien_viet: { zh: '天鉞', aliases: ['Việt', 'Ngọc Đường Quý Nhân'] },
  kinh_duong: { zh: '擎羊', aliases: ['Kình', 'Dương Nhận'] },
  da_la: { zh: '陀羅', aliases: ['Đà'] },
  hoa_tinh: { zh: '火星', aliases: ['Hỏa'] },
  linh_tinh: { zh: '鈴星', aliases: ['Linh'] },
  dia_khong: { zh: '地空', aliases: ['Không'] },
  dia_kiep: { zh: '地劫', aliases: ['Kiếp'] },
  thien_ma: { zh: '天馬', aliases: ['Mã', 'Dịch Mã'] },
  luu_ha: { zh: '流霞' },
  thien_tru: { zh: '天廚' },
  thien_quan: { zh: '天官', aliases: ['Thiên Quan Quý Nhân'] },
  thien_phuc: { zh: '天福', aliases: ['Thiên Phúc Quý Nhân'] },
  quoc_an: { zh: '國印' },
  duong_phu: { zh: '唐符' },
  thien_khong: { zh: '天空' },
  long_tri: { zh: '龍池', aliases: ['Long'] },
  phuong_cac: { zh: '鳳閣', aliases: ['Phượng'] },
  giai_than: { zh: '解神' },
  thien_khoc: { zh: '天哭', aliases: ['Khốc'] },
  thien_hu: { zh: '天虛', aliases: ['Hư'] },
  thien_duc: { zh: '天德' },
  nguyet_duc: { zh: '月德' },
  hong_loan: { zh: '紅鸞', aliases: ['Hồng'] },
  thien_hy: { zh: '天喜', aliases: ['Hỷ'] },
  co_than: { zh: '孤辰', aliases: ['Cô'] },
  qua_tu: { zh: '寡宿', aliases: ['Quả'] },
  dao_hoa: { zh: '桃花', aliases: ['Đào', 'Hàm Trì'] },
  hoa_cai: { zh: '華蓋' },
  kiep_sat: { zh: '劫殺' },
  pha_toai: { zh: '破碎' },
  thien_tai: { zh: '天才' },
  thien_tho: { zh: '天壽' },
  dau_quan: { zh: '斗君' },
  thien_hinh: { zh: '天刑', aliases: ['Hình'] },
  thien_rieu: { zh: '天姚', aliases: ['Riêu'] },
  thien_y: { zh: '天醫' },
  thien_giai: { zh: '天解' },
  dia_giai: { zh: '地解' },
  tam_thai: { zh: '三台', aliases: ['Thai'] },
  bat_toa: { zh: '八座', aliases: ['Tọa'] },
  an_quang: { zh: '恩光', aliases: ['Quang'] },
  thien_quy: { zh: '天貴', aliases: ['Quý'] },
  thai_phu: { zh: '台輔' },
  phong_cao: { zh: '封誥' },
  thien_la: { zh: '天羅', aliases: ['La'] },
  dia_vong: { zh: '地網', aliases: ['Võng'] },
  thien_thuong: { zh: '天傷' },
  thien_su: { zh: '天使' },
  hoa_loc: { zh: '化祿', aliases: ['Lộc Hóa'] },
  hoa_quyen: { zh: '化權', aliases: ['Quyền'] },
  hoa_khoa: { zh: '化科', aliases: ['Khoa'] },
  hoa_ky: { zh: '化忌', aliases: ['Kỵ'] },
};

function inferDependencies(entry: RawStarRegistryEntry): readonly string[] {
  if (entry.group === 'chinh_tinh') return ['lunarDay', 'cucNumber'];
  if (entry.group === 'tu_hoa') return ['yearStem', 'tuHoaTable'];
  if (entry.ring === 'vong_thai_tue' || entry.ring === 'theo_chi_nam') {
    if (entry.id === 'dau_quan') return ['yearBranch', 'effectiveLunarMonth', 'hourBranch'];
    if (entry.id === 'thien_tai') return ['menhBranch', 'yearBranch'];
    if (entry.id === 'thien_tho') return ['thanBranch', 'yearBranch'];
    return ['yearBranch'];
  }
  if (entry.ring === 'vong_bac_si') return ['yearStem', 'yinYangGender'];
  if (entry.ring === 'vong_trang_sinh') return ['cucNumber', 'yinYangGender'];
  if (entry.ring === 'vong_loc_ton' || entry.ring === 'theo_can_nam') return ['yearStem'];
  if (entry.ring === 'theo_thang' || entry.id === 'ta_phu' || entry.id === 'huu_bat') return ['effectiveLunarMonth'];
  if (entry.ring === 'theo_ngay') return ['lunarDay', 'effectiveLunarMonth', 'hourBranch'];
  if (entry.ring === 'theo_gio' || entry.id === 'van_xuong' || entry.id === 'van_khuc' || entry.id === 'dia_khong' || entry.id === 'dia_kiep') {
    return ['hourBranch'];
  }
  if (entry.id === 'hoa_tinh' || entry.id === 'linh_tinh') return ['yearBranch', 'hourBranch', 'yinYangGender', 'hoaLinhMode'];
  if (entry.id === 'thien_khoi' || entry.id === 'thien_viet') return ['yearStem', 'khoiVietTable'];
  if (entry.id === 'kinh_duong' || entry.id === 'da_la') return ['yearStem'];
  if (entry.id === 'thien_ma') return ['yearBranch'];
  if (entry.id === 'thien_thuong' || entry.id === 'thien_su') return ['menhBranch'];
  return ['fixedBranch'];
}

function inferPlacementRule(entry: RawStarRegistryEntry, override?: string): string {
  if (override) return override;
  switch (entry.ring) {
    case 'vong_thai_tue':
      return 'Khởi Thái Tuế tại Chi năm sinh, an thuận 12 cung';
    case 'vong_bac_si':
      return 'Khởi Bác Sĩ tại Lộc Tồn; Dương Nam/Âm Nữ thuận, Âm Nam/Dương Nữ nghịch';
    case 'vong_trang_sinh':
      return 'Khởi Tràng Sinh theo Ngũ Hành Cục; Dương Nam/Âm Nữ thuận, Âm Nam/Dương Nữ nghịch';
    case 'vong_loc_ton':
    case 'theo_can_nam':
      return 'An theo Thiên Can năm sinh (Nam Phái — Vân Đằng Thái Thứ Lang)';
    case 'theo_chi_nam':
      return 'An theo Địa Chi năm sinh (Nam Phái — Vân Đằng Thái Thứ Lang)';
    case 'theo_thang':
      return 'An theo tháng sinh Âm lịch hiệu lực (sau leapMonthRule)';
    case 'theo_ngay':
      return 'An từ Tả/Hữu hoặc Xương/Khúc đếm theo ngày sinh Âm lịch';
    case 'theo_gio':
      return 'An theo canh giờ sinh Địa Chi';
    case 'co_dinh':
      return 'Vị trí cố định theo Thìn/Tuất hoặc cung Nô Bộc/Tật Ách';
    default:
      if (entry.group === 'tu_hoa') return 'An theo sao gốc được Tứ Hóa từ Thiên Can năm sinh';
      if (entry.group === 'luc_cat') return 'Lục Cát Tinh an theo Tháng/Giờ/Can năm sinh';
      if (entry.group === 'luc_sat') return 'Lục Sát Tinh an theo Lộc Tồn / Giờ sinh / Tam hợp Chi năm';
      return 'An theo Tam hợp Chi năm sinh';
  }
}

export const STARS_REGISTRY: readonly StarRegistryEntry[] = RAW_STARS_REGISTRY.map((raw) => {
  const meta = STAR_METADATA_BY_ID[raw.id];
  return {
    ...raw,
    nameZh: meta?.zh ?? '',
    aliases: meta?.aliases ?? [],
    placementRule: inferPlacementRule(raw, meta?.rule),
    inputDependencies: inferDependencies(raw),
    schoolId: 'nam_phai_vn_v1',
    engineVersion: TUVI_RULES_VERSION,
  };
});

export const STAR_REGISTRY_BY_ID: ReadonlyMap<string, StarRegistryEntry> = new Map(
  STARS_REGISTRY.map((s) => [s.id, s]),
);

export const STAR_REGISTRY_BY_NAME: ReadonlyMap<string, StarRegistryEntry> = new Map(
  STARS_REGISTRY.map((s) => [s.name, s]),
);

export interface StarCoverageSummary {
  totalStars: number;
  byGroup: Record<StarGroupId, number>;
  byRing: Record<StarRingId, number>;
  byNature: Record<StarNature, number>;
  needsVerificationCount: number;
}

export function getStarCoverageReport(): StarCoverageSummary {
  const byGroup: Record<StarGroupId, number> = {
    chinh_tinh: 0,
    luc_cat: 0,
    luc_sat: 0,
    loc_ma: 0,
    tu_hoa: 0,
    phu_tinh: 0,
  };
  const byRing: Record<StarRingId, number> = {
    vong_tu_vi: 0,
    vong_thien_phu: 0,
    vong_thai_tue: 0,
    vong_bac_si: 0,
    vong_trang_sinh: 0,
    vong_loc_ton: 0,
    theo_can_nam: 0,
    theo_chi_nam: 0,
    theo_thang: 0,
    theo_ngay: 0,
    theo_gio: 0,
    co_dinh: 0,
    none: 0,
  };
  const byNature: Record<StarNature, number> = { cat: 0, hung: 0 };
  let needsVerificationCount = 0;

  for (const s of STARS_REGISTRY) {
    byGroup[s.group]++;
    byRing[s.ring]++;
    byNature[s.nature]++;
    if (s.verificationNote) needsVerificationCount++;
  }

  return {
    totalStars: STARS_REGISTRY.length,
    byGroup,
    byRing,
    byNature,
    needsVerificationCount,
  };
}


/**
 * Canonical Brightness Lookup Tables (Miếu – Vượng – Đắc – Bình – Hãm)
 * for 14 Major Stars + 20 Brightness-Graded Auxiliary Stars across 2 Independent School Presets:
 *
 * 1. `nam_phai` (Default): Tử Vi Đẩu Số Tân Biên — Vân Đằng Thái Thứ Lang.
 * 2. `toan_thu` (Advanced): Tử Vi Đẩu Số Toàn Thư (Trần Đoàn / La Hồng Tiên).
 *
 * Architecture invariant:
 * - Every table uses explicit Earthly Branch keys (`{ ty, suu, dan, mao, thin, ty_, ngo, mui, than, dau, tuat, hoi }`)
 *   instead of raw numeric arrays so `Tý=0` vs `Dần=0` index shifts can NEVER happen again.
 * - Stars without classical brightness grading (e.g. Lộc Tồn, Bác Sĩ, Thái Tuế, Long Trì...) strictly return `null`.
 */

import type { BranchName } from '../calendar/index.js';
import type { StarBrightness } from './types.js';

export type BrightnessSchoolId = 'nam_phai' | 'toan_thu';

export type BranchKey =
  | 'ty'
  | 'suu'
  | 'dan'
  | 'mao'
  | 'thin'
  | 'ty_'
  | 'ngo'
  | 'mui'
  | 'than'
  | 'dau'
  | 'tuat'
  | 'hoi';

export type StarBrightnessByBranch = Readonly<Record<BranchKey, StarBrightness>>;

export const BRANCH_INDEX_TO_KEY: readonly BranchKey[] = [
  'ty',
  'suu',
  'dan',
  'mao',
  'thin',
  'ty_',
  'ngo',
  'mui',
  'than',
  'dau',
  'tuat',
  'hoi',
] as const;

export const BRANCH_KEY_TO_NAME: Readonly<Record<BranchKey, BranchName>> = {
  ty: 'Tý',
  suu: 'Sửu',
  dan: 'Dần',
  mao: 'Mão',
  thin: 'Thìn',
  ty_: 'Tỵ',
  ngo: 'Ngọ',
  mui: 'Mùi',
  than: 'Thân',
  dau: 'Dậu',
  tuat: 'Tuất',
  hoi: 'Hợi',
};

export const MAJOR_STAR_NAMES_14 = [
  'Tử Vi',
  'Thiên Cơ',
  'Thái Dương',
  'Vũ Khúc',
  'Thiên Đồng',
  'Liêm Trinh',
  'Thiên Phủ',
  'Thái Âm',
  'Tham Lang',
  'Cự Môn',
  'Thiên Tướng',
  'Thiên Lương',
  'Thất Sát',
  'Phá Quân',
] as const;

export const GRADED_AUX_STAR_NAMES_20 = [
  'Kình Dương',
  'Đà La',
  'Địa Không',
  'Địa Kiếp',
  'Hỏa Tinh',
  'Linh Tinh',
  'Văn Xương',
  'Văn Khúc',
  'Tả Phụ',
  'Hữu Bật',
  'Thiên Khôi',
  'Thiên Việt',
  'Thiên Mã',
  'Thiên Hình',
  'Thiên Riêu',
  'Tang Môn',
  'Bạch Hổ',
  'Thiên Khốc',
  'Thiên Hư',
  'Hóa Kỵ',
] as const;

export interface SchoolBrightnessPreset {
  school: BrightnessSchoolId;
  label: string;
  sourceBook: string;
  majorStars: Readonly<Record<(typeof MAJOR_STAR_NAMES_14)[number], StarBrightnessByBranch>>;
  auxStars: Readonly<Record<(typeof GRADED_AUX_STAR_NAMES_20)[number], StarBrightnessByBranch>>;
}

/**
 * 1. NAM PHÁI (Mặc định — Chuẩn Tử Vi Đẩu Số Tân Biên / Vân Đằng Thái Thứ Lang)
 */
const NAM_PHAI_MAJOR_BRIGHTNESS: Readonly<
  Record<(typeof MAJOR_STAR_NAMES_14)[number], StarBrightnessByBranch>
> = {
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

const NAM_PHAI_AUX_BRIGHTNESS: Readonly<
  Record<(typeof GRADED_AUX_STAR_NAMES_20)[number], StarBrightnessByBranch>
> = {
  // Kình Dương: Đắc tại Tứ Mộ (Thìn Tuất Sửu Mùi), Hãm tại Tứ Chính (Tý Ngọ Mão Dậu); không đóng Tứ Sinh
  'Kình Dương': {
    ty: 'H', suu: 'Đ', dan: null, mao: 'H', thin: 'Đ', ty_: null,
    ngo: 'H', mui: 'Đ', than: null, dau: 'H', tuat: 'Đ', hoi: null,
  },
  // Đà La: Đắc tại Tứ Mộ (Thìn Tuất Sửu Mùi), Hãm tại Tứ Sinh (Dần Thân Tỵ Hợi); không đóng Tứ Chính
  'Đà La': {
    ty: null, suu: 'Đ', dan: 'H', mao: null, thin: 'Đ', ty_: 'H',
    ngo: null, mui: 'Đ', than: 'H', dau: null, tuat: 'Đ', hoi: 'H',
  },
  // Địa Không & Địa Kiếp: Đắc tại Tứ Sinh (Dần Thân Tỵ Hợi), Hãm tại 8 cung còn lại
  'Địa Không': {
    ty: 'H', suu: 'H', dan: 'Đ', mao: 'H', thin: 'H', ty_: 'Đ',
    ngo: 'H', mui: 'H', than: 'Đ', dau: 'H', tuat: 'H', hoi: 'Đ',
  },
  'Địa Kiếp': {
    ty: 'H', suu: 'H', dan: 'Đ', mao: 'H', thin: 'H', ty_: 'Đ',
    ngo: 'H', mui: 'H', than: 'Đ', dau: 'H', tuat: 'H', hoi: 'Đ',
  },
  // Hỏa Tinh & Linh Tinh (Nam Phái chuẩn): Đắc tại Dần, Mão, Tỵ, Ngọ; Hãm tại 8 cung còn lại
  'Hỏa Tinh': {
    ty: 'H', suu: 'H', dan: 'Đ', mao: 'Đ', thin: 'H', ty_: 'Đ',
    ngo: 'Đ', mui: 'H', than: 'H', dau: 'H', tuat: 'H', hoi: 'H',
  },
  'Linh Tinh': {
    ty: 'H', suu: 'H', dan: 'Đ', mao: 'Đ', thin: 'H', ty_: 'Đ',
    ngo: 'Đ', mui: 'H', than: 'H', dau: 'H', tuat: 'H', hoi: 'H',
  },
  // Văn Xương & Văn Khúc: Đắc tại Thìn, Tuất, Sửu, Mùi, Tỵ, Hợi; Bình/Hãm tại các cung còn lại
  'Văn Xương': {
    ty: 'H', suu: 'Đ', dan: 'H', mao: 'H', thin: 'Đ', ty_: 'Đ',
    ngo: 'H', mui: 'Đ', than: 'H', dau: 'B', tuat: 'Đ', hoi: 'Đ',
  },
  'Văn Khúc': {
    ty: 'H', suu: 'Đ', dan: 'H', mao: 'H', thin: 'Đ', ty_: 'Đ',
    ngo: 'H', mui: 'Đ', than: 'H', dau: 'B', tuat: 'Đ', hoi: 'Đ',
  },
  // Tả Phụ & Hữu Bật: Miếu tại Tứ Mộ, Đắc tại Tứ Sinh, Bình tại Tứ Chính (không Hãm)
  'Tả Phụ': {
    ty: 'B', suu: 'M', dan: 'Đ', mao: 'B', thin: 'M', ty_: 'Đ',
    ngo: 'B', mui: 'M', than: 'Đ', dau: 'B', tuat: 'M', hoi: 'Đ',
  },
  'Hữu Bật': {
    ty: 'B', suu: 'M', dan: 'Đ', mao: 'B', thin: 'M', ty_: 'Đ',
    ngo: 'B', mui: 'M', than: 'Đ', dau: 'B', tuat: 'M', hoi: 'Đ',
  },
  // Thiên Khôi & Thiên Việt: Quý nhân tinh không Hãm (Đắc tại các cung an chính, Bình ở cung khác)
  'Thiên Khôi': {
    ty: 'Đ', suu: 'Đ', dan: 'Đ', mao: 'Đ', thin: 'B', ty_: 'B',
    ngo: 'Đ', mui: 'Đ', than: 'B', dau: 'B', tuat: 'B', hoi: 'Đ',
  },
  'Thiên Việt': {
    ty: 'B', suu: 'Đ', dan: 'Đ', mao: 'Đ', thin: 'B', ty_: 'Đ',
    ngo: 'B', mui: 'Đ', than: 'Đ', dau: 'Đ', tuat: 'B', hoi: 'B',
  },
  // Thiên Mã: Chỉ an tại Tứ Sinh — Đắc tại Dần, Tỵ; Hãm tại Thân, Hợi
  'Thiên Mã': {
    ty: null, suu: null, dan: 'Đ', mao: null, thin: null, ty_: 'Đ',
    ngo: null, mui: null, than: 'H', dau: null, tuat: null, hoi: 'H',
  },
  // Thiên Hình: Đắc tại Dần, Mão, Thân, Dậu; Hãm tại 8 cung còn lại
  'Thiên Hình': {
    ty: 'H', suu: 'H', dan: 'Đ', mao: 'Đ', thin: 'H', ty_: 'H',
    ngo: 'H', mui: 'H', than: 'Đ', dau: 'Đ', tuat: 'H', hoi: 'H',
  },
  // Thiên Riêu: Đắc tại Mão, Dậu, Dần, Thân; Hãm tại 8 cung còn lại
  'Thiên Riêu': {
    ty: 'H', suu: 'H', dan: 'Đ', mao: 'Đ', thin: 'H', ty_: 'H',
    ngo: 'H', mui: 'H', than: 'Đ', dau: 'Đ', tuat: 'H', hoi: 'H',
  },
  // Tang Môn & Bạch Hổ: Đắc tại Dần, Mão, Thân, Dậu; Hãm tại 8 cung còn lại
  'Tang Môn': {
    ty: 'H', suu: 'H', dan: 'Đ', mao: 'Đ', thin: 'H', ty_: 'H',
    ngo: 'H', mui: 'H', than: 'Đ', dau: 'Đ', tuat: 'H', hoi: 'H',
  },
  'Bạch Hổ': {
    ty: 'H', suu: 'H', dan: 'Đ', mao: 'Đ', thin: 'H', ty_: 'H',
    ngo: 'H', mui: 'H', than: 'Đ', dau: 'Đ', tuat: 'H', hoi: 'H',
  },
  // Thiên Khốc & Thiên Hư: Đắc tại Tý, Ngọ, Mão, Dậu, Dần, Thân; Hãm tại 6 cung còn lại
  'Thiên Khốc': {
    ty: 'Đ', suu: 'H', dan: 'Đ', mao: 'Đ', thin: 'H', ty_: 'H',
    ngo: 'Đ', mui: 'H', than: 'Đ', dau: 'Đ', tuat: 'H', hoi: 'H',
  },
  'Thiên Hư': {
    ty: 'Đ', suu: 'H', dan: 'Đ', mao: 'Đ', thin: 'H', ty_: 'H',
    ngo: 'Đ', mui: 'H', than: 'Đ', dau: 'Đ', tuat: 'H', hoi: 'H',
  },
  // Hóa Kỵ: Đắc tại Tứ Mộ (Thìn, Tuất, Sửu, Mùi) + Tý, Hợi; Hãm tại 6 cung còn lại
  'Hóa Kỵ': {
    ty: 'Đ', suu: 'Đ', dan: 'H', mao: 'H', thin: 'Đ', ty_: 'H',
    ngo: 'H', mui: 'Đ', than: 'H', dau: 'H', tuat: 'Đ', hoi: 'Đ',
  },
};

/**
 * 2. TOÀN THƯ (Tùy chọn nâng cao — Tử Vi Đẩu Số Toàn Thư)
 */
const TOAN_THU_MAJOR_BRIGHTNESS: Readonly<
  Record<(typeof MAJOR_STAR_NAMES_14)[number], StarBrightnessByBranch>
> = {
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

const TOAN_THU_AUX_BRIGHTNESS: Readonly<
  Record<(typeof GRADED_AUX_STAR_NAMES_20)[number], StarBrightnessByBranch>
> = {
  'Kình Dương': {
    ty: 'H', suu: 'M', dan: null, mao: 'H', thin: 'M', ty_: null,
    ngo: 'H', mui: 'M', than: null, dau: 'H', tuat: 'M', hoi: null,
  },
  'Đà La': {
    ty: null, suu: 'M', dan: 'H', mao: null, thin: 'M', ty_: 'H',
    ngo: null, mui: 'M', than: 'H', dau: null, tuat: 'M', hoi: 'H',
  },
  'Địa Không': {
    ty: 'B', suu: 'H', dan: 'H', mao: 'B', thin: 'H', ty_: 'M',
    ngo: 'M', mui: 'B', than: 'M', dau: 'M', tuat: 'H', hoi: 'V',
  },
  'Địa Kiếp': {
    ty: 'H', suu: 'H', dan: 'B', mao: 'B', thin: 'H', ty_: 'Đ',
    ngo: 'M', mui: 'B', than: 'M', dau: 'B', tuat: 'B', hoi: 'V',
  },
  // Hỏa/Linh Toàn Thư: Miếu tại Tam hợp Hỏa (Dần Ngọ Tuất), Vượng Mão Tỵ, Đắc Thìn Mùi, Bình Tý Hợi, Hãm Sửu Thân Dậu
  'Hỏa Tinh': {
    ty: 'B', suu: 'H', dan: 'M', mao: 'V', thin: 'Đ', ty_: 'V',
    ngo: 'M', mui: 'Đ', than: 'H', dau: 'H', tuat: 'M', hoi: 'B',
  },
  'Linh Tinh': {
    ty: 'B', suu: 'H', dan: 'M', mao: 'V', thin: 'Đ', ty_: 'V',
    ngo: 'M', mui: 'Đ', than: 'H', dau: 'H', tuat: 'M', hoi: 'B',
  },
  'Văn Xương': {
    ty: 'B', suu: 'M', dan: 'H', mao: 'B', thin: 'Đ', ty_: 'M',
    ngo: 'H', mui: 'B', than: 'Đ', dau: 'M', tuat: 'H', hoi: 'Đ',
  },
  'Văn Khúc': {
    ty: 'M', suu: 'M', dan: 'B', mao: 'V', thin: 'M', ty_: 'M',
    ngo: 'H', mui: 'V', than: 'Đ', dau: 'M', tuat: 'H', hoi: 'V',
  },
  'Tả Phụ': {
    ty: 'B', suu: 'M', dan: 'Đ', mao: 'V', thin: 'M', ty_: 'Đ',
    ngo: 'B', mui: 'M', than: 'Đ', dau: 'V', tuat: 'M', hoi: 'Đ',
  },
  'Hữu Bật': {
    ty: 'B', suu: 'M', dan: 'Đ', mao: 'V', thin: 'M', ty_: 'Đ',
    ngo: 'B', mui: 'M', than: 'Đ', dau: 'V', tuat: 'M', hoi: 'Đ',
  },
  'Thiên Khôi': {
    ty: 'V', suu: 'M', dan: 'V', mao: 'M', thin: 'B', ty_: 'B',
    ngo: 'M', mui: 'V', than: 'B', dau: 'B', tuat: 'B', hoi: 'V',
  },
  'Thiên Việt': {
    ty: 'B', suu: 'V', dan: 'M', mao: 'V', thin: 'B', ty_: 'V',
    ngo: 'B', mui: 'M', than: 'V', dau: 'M', tuat: 'B', hoi: 'B',
  },
  'Thiên Mã': {
    ty: null, suu: null, dan: 'V', mao: null, thin: null, ty_: 'Đ',
    ngo: null, mui: null, than: 'B', dau: null, tuat: null, hoi: 'H',
  },
  'Thiên Hình': {
    ty: 'H', suu: 'H', dan: 'M', mao: 'M', thin: 'H', ty_: 'H',
    ngo: 'H', mui: 'H', than: 'Đ', dau: 'M', tuat: 'Đ', hoi: 'H',
  },
  'Thiên Riêu': {
    ty: 'H', suu: 'H', dan: 'Đ', mao: 'M', thin: 'H', ty_: 'H',
    ngo: 'H', mui: 'H', than: 'Đ', dau: 'M', tuat: 'H', hoi: 'H',
  },
  'Tang Môn': {
    ty: 'H', suu: 'H', dan: 'Đ', mao: 'Đ', thin: 'B', ty_: 'H',
    ngo: 'H', mui: 'H', than: 'Đ', dau: 'Đ', tuat: 'B', hoi: 'H',
  },
  'Bạch Hổ': {
    ty: 'H', suu: 'H', dan: 'Đ', mao: 'Đ', thin: 'B', ty_: 'H',
    ngo: 'H', mui: 'H', than: 'Đ', dau: 'Đ', tuat: 'B', hoi: 'H',
  },
  'Thiên Khốc': {
    ty: 'Đ', suu: 'H', dan: 'Đ', mao: 'Đ', thin: 'H', ty_: 'H',
    ngo: 'Đ', mui: 'H', than: 'Đ', dau: 'Đ', tuat: 'H', hoi: 'H',
  },
  'Thiên Hư': {
    ty: 'Đ', suu: 'H', dan: 'Đ', mao: 'Đ', thin: 'H', ty_: 'H',
    ngo: 'Đ', mui: 'H', than: 'Đ', dau: 'Đ', tuat: 'H', hoi: 'H',
  },
  'Hóa Kỵ': {
    ty: 'Đ', suu: 'M', dan: 'H', mao: 'H', thin: 'Đ', ty_: 'H',
    ngo: 'H', mui: 'M', than: 'H', dau: 'H', tuat: 'Đ', hoi: 'Đ',
  },
};

export const BRIGHTNESS_TABLES: Readonly<Record<BrightnessSchoolId, SchoolBrightnessPreset>> = {
  nam_phai: {
    school: 'nam_phai',
    label: 'Nam Phái (Vân Đằng Thái Thứ Lang)',
    sourceBook: 'Tử Vi Đẩu Số Tân Biên — Vân Đằng Thái Thứ Lang',
    majorStars: NAM_PHAI_MAJOR_BRIGHTNESS,
    auxStars: NAM_PHAI_AUX_BRIGHTNESS,
  },
  toan_thu: {
    school: 'toan_thu',
    label: 'Toàn Thư (Tử Vi Đẩu Số Toàn Thư)',
    sourceBook: 'Tử Vi Đẩu Số Toàn Thư — Trần Đoàn / La Hồng Tiên',
    majorStars: TOAN_THU_MAJOR_BRIGHTNESS,
    auxStars: TOAN_THU_AUX_BRIGHTNESS,
  },
};

const GRADED_STAR_SET = new Set<string>([
  ...MAJOR_STAR_NAMES_14,
  ...GRADED_AUX_STAR_NAMES_20,
]);

/** Returns true if this star has a canonical brightness grading table in the school system. */
export function isBrightnessGradedStar(starName: string): boolean {
  return GRADED_STAR_SET.has(starName);
}

/** Converts Earthly Branch index (0=Tý .. 11=Hợi) to explicit `BranchKey`. */
export function branchIndexToKey(branchIdx: number): BranchKey {
  const normalized = ((branchIdx % 12) + 12) % 12;
  return BRANCH_INDEX_TO_KEY[normalized];
}

/**
 * Returns the full 12-branch brightness map (`{ ty, suu, ... hoi }`) for a star in the chosen school,
 * or `null` if the star does not carry classical Miếu/Vượng/Đắc/Bình/Hãm grading (e.g. Lộc Tồn).
 */
export function getStarBrightnessTable(
  starName: string,
  school: BrightnessSchoolId = 'nam_phai',
): StarBrightnessByBranch | null {
  const preset = BRIGHTNESS_TABLES[school] ?? BRIGHTNESS_TABLES.nam_phai;
  if (starName in preset.majorStars) {
    return preset.majorStars[starName as (typeof MAJOR_STAR_NAMES_14)[number]];
  }
  if (starName in preset.auxStars) {
    return preset.auxStars[starName as (typeof GRADED_AUX_STAR_NAMES_20)[number]];
  }
  return null;
}

/**
 * Deterministic lookup of star brightness at `branchIdx` (0=Tý .. 11=Hợi) or explicit `BranchKey`
 * for the selected school preset (`nam_phai` default, `toan_thu` advanced).
 */
export function getStarBrightness(
  starName: string,
  branch: number | BranchKey,
  school: BrightnessSchoolId = 'nam_phai',
): StarBrightness {
  const table = getStarBrightnessTable(starName, school);
  if (!table) return null;
  const key = typeof branch === 'number' ? branchIndexToKey(branch) : branch;
  return table[key] ?? null;
}

/**
 * Projects a `StarBrightnessByBranch` map into a 12-element ordered tuple (`[Tý..Hợi]`)
 * for backward-compatible consumers.
 */
export function brightnessMapToArray(map: StarBrightnessByBranch): readonly StarBrightness[] {
  return BRANCH_INDEX_TO_KEY.map((k) => map[k]);
}

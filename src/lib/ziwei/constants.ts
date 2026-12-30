/**
 * Canonical Rule Tables for Tử Vi Nam Phái Việt Nam (`nam_phai_vn_v1`).
 *
 * Every table is explicitly scoped to `nam_phai_vn_v1` so future school profiles
 * (Trung Châu, Bắc Phái Phi Tinh) never silently overwrite or mix rules.
 */

import type { FiveElement } from '../../types/index.js';
import type { BranchName } from '../calendar/index.js';
import {
  BRIGHTNESS_TABLES,
  MAJOR_STAR_NAMES_14,
  brightnessMapToArray,
} from './brightnessTables.js';
import type { PalaceKey, StarBrightness, TransformationType, ZiWeiRuleProfile } from './types.js';

export const ZIWEI_ENGINE_VERSION = '1.2.0-namphai';

export const NAM_PHAI_VN_PROFILE: ZiWeiRuleProfile = {
  schoolId: 'nam_phai_vn_v1',
  name: 'Tử Vi Nam Phái Việt Nam',
  version: '1.2.0',
  calendarConvention:
    'Năm sinh chuyển theo Mùng 1 Tết Âm Lịch; tháng theo tháng Âm Lịch (tháng nhuận phân mốc 15 theo quy tắc Nam Phái). Giờ Tý 23:00–23:59 hỗ trợ tùy chọn quy tắc Tý sớm.',
  starPlacementRules:
    'An Mệnh/Thân từ cung Dần; 14 chính tinh (vòng Tử Vi nghịch, vòng Thiên Phủ thuận đối xứng trục Dần–Thân); Lục Cát, Lộc Mã, Lục Sát, vòng Thái Tuế, vòng Bác Sĩ, vòng Tràng Sinh, Tuần Trung, Triệt Lộ.',
  transformationRules:
    'Tứ Hóa Nam Phái (Vân Đằng Thái Thứ Lang) theo 10 Thiên Can (bản mệnh tách biệt với Đại Hạn & Lưu Niên Tứ Hóa).',
  interpretationRules:
    'Luận Tam phương tứ chính kết hợp Nhị hợp, Giáp cung, Vô Chính Diệu xét đối cung và Tuần/Triệt theo ngữ cảnh cung.',
  supportedFeatures: [
    '14 Chính tinh + 20 Phụ tinh độ sáng Miếu/Vượng/Đắc/Bình/Hãm chuẩn Tân Biên',
    'Lục Cát, Lục Sát, Lộc Tồn, Thiên Mã, Tứ Hóa bản mệnh, Đại Hạn & Lưu niên',
    'Vòng Thái Tuế (Quan Phù), Vòng Bác Sĩ (Quan Phủ), Vòng Tràng Sinh, Tuần Trung, Triệt Lộ',
    'Tam phương tứ chính, Nhị hợp, Giáp cung, Phi Tinh Tứ Hóa 4 chiều',
    'Đại Hạn 12 cung, Tiểu Hạn, Lưu Niên, Lưu Nguyệt & Lưu Nhật',
  ],
  knownLimitations: [
    'Tháng nhuận âm lịch hỗ trợ 3 chế độ cấu hình (chia mốc ngày 15, giữ tháng chính, sang tháng sau).',
  ],
};

export const TOAN_THU_PROFILE: ZiWeiRuleProfile = {
  schoolId: 'toan_thu_v1',
  name: 'Tử Vi Đẩu Số Toàn Thư',
  version: '1.2.0',
  calendarConvention:
    'Năm sinh chuyển theo Mùng 1 Tết Âm Lịch (hỗ trợ tùy chọn Lập Xuân); tháng theo tháng Âm Lịch.',
  starPlacementRules:
    'An 108 sao theo quy tắc Tử Vi Đẩu Số Toàn Thư; Hỏa Tinh luôn thuận, Linh Tinh luôn nghịch.',
  transformationRules:
    'Tứ Hóa Toàn Thư (Can Canh: Nhật–Vũ–Đồng–Âm; Can Nhâm: Lương–Tử–Phủ–Vũ).',
  interpretationRules:
    'Luận Tam phương tứ chính kết hợp độ sáng 14 Chính tinh & 20 Phụ tinh chuẩn Toàn Thư.',
  supportedFeatures: [
    '14 Chính tinh + 20 Phụ tinh độ sáng Miếu/Vượng/Đắc/Bình/Hãm chuẩn Toàn Thư',
    'Tứ Hóa Toàn Thư & Hỏa/Linh cố định thuận/nghịch',
    'Vòng Thái Tuế, Vòng Bác Sĩ, Vòng Tràng Sinh, Tuần Trung, Triệt Lộ',
    'Tam phương tứ chính, Nhị hợp, Giáp cung, Phi Tinh Tứ Hóa 4 chiều',
  ],
  knownLimitations: [
    'Một số phụ tinh dị bản giữa các ấn bản Toàn Thư được chuẩn hóa theo hệ 108 sao thống nhất.',
  ],
};

/** 12 Palaces ordered counter-clockwise starting from Mệnh (offset = -i mod 12). */
export const PALACE_SEQUENCE: ReadonlyArray<{ key: PalaceKey; name: string }> = [
  { key: 'menh', name: 'Mệnh' },
  { key: 'huynh_de', name: 'Huynh Đệ' },
  { key: 'phu_the', name: 'Phu Thê' },
  { key: 'tu_tuc', name: 'Tử Tức' },
  { key: 'tai_bach', name: 'Tài Bạch' },
  { key: 'tat_ach', name: 'Tật Ách' },
  { key: 'thien_di', name: 'Thiên Di' },
  { key: 'no_boc', name: 'Nô Bộc' },
  { key: 'quan_loc', name: 'Quan Lộc' },
  { key: 'dien_trach', name: 'Điền Trạch' },
  { key: 'phuc_duc', name: 'Phúc Đức' },
  { key: 'phu_mau', name: 'Phụ Mẫu' },
] as const;

export const CUC_BY_ELEMENT: Record<FiveElement, { number: 2 | 3 | 4 | 5 | 6; name: string }> = {
  Thủy: { number: 2, name: 'Thủy Nhị Cục' },
  Mộc: { number: 3, name: 'Mộc Tam Cục' },
  Kim: { number: 4, name: 'Kim Tứ Cục' },
  Thổ: { number: 5, name: 'Thổ Ngũ Cục' },
  Hỏa: { number: 6, name: 'Hỏa Lục Cục' },
};

/** Mệnh Chủ theo Địa Chi cung Mệnh (0=Tý .. 11=Hợi). */
export const MENH_CHU_BY_BRANCH: readonly string[] = [
  'Tham Lang', 'Cự Môn', 'Lộc Tồn', 'Văn Khúc', 'Liêm Trinh', 'Vũ Khúc',
  'Phá Quân', 'Vũ Khúc', 'Liêm Trinh', 'Văn Khúc', 'Lộc Tồn', 'Cự Môn',
];

/** Thân Chủ theo Địa Chi năm sinh (0=Tý .. 11=Hợi). */
export const THAN_CHU_BY_YEAR_BRANCH: readonly string[] = [
  'Linh Tinh', 'Thiên Tướng', 'Thiên Lương', 'Thiên Đồng', 'Văn Xương', 'Thiên Cơ',
  'Linh Tinh', 'Thiên Tướng', 'Thiên Lương', 'Thiên Đồng', 'Văn Xương', 'Thiên Cơ',
];

/** Ngũ Hành của 14 chính tinh. */
export const MAJOR_STAR_ELEMENTS: Record<string, FiveElement> = {
  'Tử Vi': 'Thổ',
  'Thiên Cơ': 'Mộc',
  'Thái Dương': 'Hỏa',
  'Vũ Khúc': 'Kim',
  'Thiên Đồng': 'Thủy',
  'Liêm Trinh': 'Hỏa',
  'Thiên Phủ': 'Thổ',
  'Thái Âm': 'Thủy',
  'Tham Lang': 'Mộc',
  'Cự Môn': 'Thủy',
  'Thiên Tướng': 'Thủy',
  'Thiên Lương': 'Mộc',
  'Thất Sát': 'Kim',
  'Phá Quân': 'Thủy',
};

/**
 * Bảng Miếu (M), Vượng (V), Đắc (Đ), Bình (B), Hãm (H) của 14 chính tinh theo 12 cung Địa Chi (Tý..Hợi)
 * cho rule profile `nam_phai_vn_v1` — trích xuất trực tiếp từ Single Source of Truth `BRIGHTNESS_TABLES.nam_phai`.
 */
export const MAJOR_STAR_BRIGHTNESS: Record<string, readonly StarBrightness[]> = Object.fromEntries(
  MAJOR_STAR_NAMES_14.map((starName) => [
    starName,
    brightnessMapToArray(BRIGHTNESS_TABLES.nam_phai.majorStars[starName]),
  ]),
);

/**
 * Tứ Hóa Nam Phái Việt Nam theo Thiên Can (0=Giáp .. 9=Quý): [Hóa Lộc, Hóa Quyền, Hóa Khoa, Hóa Kỵ].
 */
export const TU_HOA_BY_STEM: readonly [string, string, string, string][] = [
  ['Liêm Trinh', 'Phá Quân', 'Vũ Khúc', 'Thái Dương'],   // Giáp
  ['Thiên Cơ', 'Thiên Lương', 'Tử Vi', 'Thái Âm'],       // Ất
  ['Thiên Đồng', 'Thiên Cơ', 'Văn Xương', 'Liêm Trinh'], // Bính
  ['Thái Âm', 'Thiên Đồng', 'Thiên Cơ', 'Cự Môn'],       // Đinh
  ['Tham Lang', 'Thái Âm', 'Hữu Bật', 'Thiên Cơ'],       // Mậu
  ['Vũ Khúc', 'Tham Lang', 'Thiên Lương', 'Văn Khúc'],   // Kỷ
  ['Thái Dương', 'Vũ Khúc', 'Thái Âm', 'Thiên Đồng'],    // Canh
  ['Cự Môn', 'Thái Dương', 'Văn Khúc', 'Văn Xương'],     // Tân
  ['Thiên Lương', 'Tử Vi', 'Tả Phụ', 'Vũ Khúc'],         // Nhâm
  ['Phá Quân', 'Cự Môn', 'Thái Âm', 'Tham Lang'],        // Quý
];

export const TRANSFORMATION_TYPES: readonly TransformationType[] = [
  'Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ',
];

/** Lộc Tồn theo Thiên Can (0=Giáp .. 9=Quý) -> Địa Chi index (0=Tý .. 11=Hợi). */
export const LOC_TON_BY_STEM: readonly number[] = [
  2, // Giáp -> Dần
  3, // Ất -> Mão
  5, // Bính -> Tỵ
  6, // Đinh -> Ngọ
  5, // Mậu -> Tỵ
  6, // Kỷ -> Ngọ
  8, // Canh -> Thân
  9, // Tân -> Dậu
  11, // Nhâm -> Hợi
  0, // Quý -> Tý
];

/** Thiên Khôi & Thiên Việt theo Thiên Can (Nam Phái: Giáp Mậu Sửu Mùi, Ất Kỷ Tý Thân, Canh Tân Ngọ Dần, Bính Đinh Hợi Dậu, Nhâm Quý Mão Tỵ). */
export const KHOI_VIET_BY_STEM: readonly [number, number][] = [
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
];

/** Triệt Lộ Không Vong theo Thiên Can năm sinh (cặp cung bị Triệt). */
export const TRIET_BY_STEM: readonly [number, number][] = [
  [8, 9],   // Giáp, Kỷ -> Thân, Dậu
  [6, 7],   // Ất, Canh -> Ngọ, Mùi
  [4, 5],   // Bính, Tân -> Thìn, Tỵ
  [2, 3],   // Đinh, Nhâm -> Dần, Mão
  [0, 1],   // Mậu, Quý -> Tý, Sửu
];

export const THAI_TUE_RING: ReadonlyArray<{ name: string; element: FiveElement }> = [
  { name: 'Thái Tuế', element: 'Hỏa' },
  { name: 'Thiếu Dương', element: 'Hỏa' },
  { name: 'Tang Môn', element: 'Mộc' },
  { name: 'Thiếu Âm', element: 'Thủy' },
  { name: 'Quan Phù', element: 'Hỏa' },
  { name: 'Tử Phù', element: 'Hỏa' },
  { name: 'Tuế Phá', element: 'Hỏa' },
  { name: 'Long Đức', element: 'Thủy' },
  { name: 'Bạch Hổ', element: 'Kim' },
  { name: 'Phúc Đức', element: 'Thổ' },
  { name: 'Điếu Khách', element: 'Hỏa' },
  { name: 'Trực Phù', element: 'Hỏa' },
];

export const BAC_SI_RING: ReadonlyArray<{ name: string; element: FiveElement }> = [
  { name: 'Bác Sĩ', element: 'Thủy' },
  { name: 'Lực Sĩ', element: 'Hỏa' },
  { name: 'Thanh Long', element: 'Thủy' },
  { name: 'Tiểu Hao', element: 'Hỏa' },
  { name: 'Tướng Quân', element: 'Mộc' },
  { name: 'Tấu Thư', element: 'Kim' },
  { name: 'Phi Liêm', element: 'Hỏa' },
  { name: 'Hỷ Thần', element: 'Hỏa' },
  { name: 'Bệnh Phù', element: 'Thổ' },
  { name: 'Đại Hao', element: 'Hỏa' },
  { name: 'Phục Binh', element: 'Hỏa' },
  { name: 'Quan Phủ', element: 'Hỏa' },
];

export const TRANG_SINH_RING: readonly string[] = [
  'Tràng Sinh', 'Mộc Dục', 'Quan Đới', 'Lâm Quan', 'Đế Vượng', 'Suy',
  'Bệnh', 'Tử', 'Mộ', 'Tuyệt', 'Thai', 'Dưỡng',
];

/** Cung khởi Tràng Sinh theo Ngũ Hành Cục: Thủy(2)->Thân(8), Mộc(3)->Hợi(11), Kim(4)->Tỵ(5), Thổ(5)->Thân(8), Hỏa(6)->Dần(2). */
export const TRANG_SINH_START_BY_CUC: Record<2 | 3 | 4 | 5 | 6, number> = {
  2: 8,
  3: 11,
  4: 5,
  5: 8,
  6: 2,
};

/** Nhị Hợp Địa Chi (Six Harmonies): Tý–Sửu, Dần–Hợi, Mão–Tuất, Thìn–Dậu, Tỵ–Thân, Ngọ–Mùi. */
export const SIX_HARMONY_BRANCH: readonly number[] = [
  1, 0, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2,
];

export type BranchGroupType = 'Tứ Sinh' | 'Tứ Vượng' | 'Tứ Mộ';

export interface BranchZodiacMeta {
  branch: BranchName;
  animal: string;
  zodiacLabel: string;
  direction: string;
  branchGroup: BranchGroupType;
  branchGroupRole: 'Dịch Mã' | 'Đào Hoa' | 'Kho tàng';
  branchGroupLabel: string;
  groupMeaningVi: string;
}

/**
 * Ánh xạ chuẩn 12 Địa Chi → 12 Con Giáp + Phương vị + Nhóm Đất (Tứ Sinh / Tứ Vượng / Tứ Mộ).
 */
export const BRANCH_ZODIAC_META: Readonly<Record<BranchName, BranchZodiacMeta>> = {
  Tý: {
    branch: 'Tý',
    animal: 'Chuột',
    zodiacLabel: 'Tý (Chuột)',
    direction: 'Bắc',
    branchGroup: 'Tứ Vượng',
    branchGroupRole: 'Đào Hoa',
    branchGroupLabel: 'Tứ Vượng (Đào Hoa)',
    groupMeaningVi: 'Đất đỉnh điểm khí chất, biểu đạt rõ nét, giàu sức hút và dễ trở thành tâm điểm giao tế.',
  },
  Sửu: {
    branch: 'Sửu',
    animal: 'Trâu',
    zodiacLabel: 'Sửu (Trâu)',
    direction: 'Đông Bắc',
    branchGroup: 'Tứ Mộ',
    branchGroupRole: 'Kho tàng',
    branchGroupLabel: 'Tứ Mộ (Kho tàng)',
    groupMeaningVi: 'Đất kho tàng tích lũy, chín chậm nhưng bền chắc, thiên về chiều sâu và nội tâm kín đáo.',
  },
  Dần: {
    branch: 'Dần',
    animal: 'Hổ',
    zodiacLabel: 'Dần (Hổ)',
    direction: 'Đông Bắc',
    branchGroup: 'Tứ Sinh',
    branchGroupRole: 'Dịch Mã',
    branchGroupLabel: 'Tứ Sinh (Dịch Mã)',
    groupMeaningVi: 'Đất khởi động và dịch chuyển, hay thay đổi môi trường và phát triển mạnh từ sự mở rộng.',
  },
  Mão: {
    branch: 'Mão',
    animal: 'Mèo',
    zodiacLabel: 'Mão (Mèo)',
    direction: 'Đông',
    branchGroup: 'Tứ Vượng',
    branchGroupRole: 'Đào Hoa',
    branchGroupLabel: 'Tứ Vượng (Đào Hoa)',
    groupMeaningVi: 'Đất đỉnh điểm khí chất, biểu đạt rõ nét, giàu sức hút và dễ trở thành tâm điểm giao tế.',
  },
  Thìn: {
    branch: 'Thìn',
    animal: 'Rồng',
    zodiacLabel: 'Thìn (Rồng)',
    direction: 'Đông Nam',
    branchGroup: 'Tứ Mộ',
    branchGroupRole: 'Kho tàng',
    branchGroupLabel: 'Tứ Mộ (Kho tàng)',
    groupMeaningVi: 'Đất kho tàng tích lũy, chín chậm nhưng bền chắc, thiên về chiều sâu và nội tâm kín đáo.',
  },
  Tỵ: {
    branch: 'Tỵ',
    animal: 'Rắn',
    zodiacLabel: 'Tỵ (Rắn)',
    direction: 'Đông Nam',
    branchGroup: 'Tứ Sinh',
    branchGroupRole: 'Dịch Mã',
    branchGroupLabel: 'Tứ Sinh (Dịch Mã)',
    groupMeaningVi: 'Đất khởi động và dịch chuyển, hay thay đổi môi trường và phát triển mạnh từ sự mở rộng.',
  },
  Ngọ: {
    branch: 'Ngọ',
    animal: 'Ngựa',
    zodiacLabel: 'Ngọ (Ngựa)',
    direction: 'Nam',
    branchGroup: 'Tứ Vượng',
    branchGroupRole: 'Đào Hoa',
    branchGroupLabel: 'Tứ Vượng (Đào Hoa)',
    groupMeaningVi: 'Đất đỉnh điểm khí chất, biểu đạt rõ nét, giàu sức hút và dễ trở thành tâm điểm giao tế.',
  },
  Mùi: {
    branch: 'Mùi',
    animal: 'Dê',
    zodiacLabel: 'Mùi (Dê)',
    direction: 'Tây Nam',
    branchGroup: 'Tứ Mộ',
    branchGroupRole: 'Kho tàng',
    branchGroupLabel: 'Tứ Mộ (Kho tàng)',
    groupMeaningVi: 'Đất kho tàng tích lũy, chín chậm nhưng bền chắc, thiên về chiều sâu và nội tâm kín đáo.',
  },
  Thân: {
    branch: 'Thân',
    animal: 'Khỉ',
    zodiacLabel: 'Thân (Khỉ)',
    direction: 'Tây Nam',
    branchGroup: 'Tứ Sinh',
    branchGroupRole: 'Dịch Mã',
    branchGroupLabel: 'Tứ Sinh (Dịch Mã)',
    groupMeaningVi: 'Đất khởi động và dịch chuyển, hay thay đổi môi trường và phát triển mạnh từ sự mở rộng.',
  },
  Dậu: {
    branch: 'Dậu',
    animal: 'Gà',
    zodiacLabel: 'Dậu (Gà)',
    direction: 'Tây',
    branchGroup: 'Tứ Vượng',
    branchGroupRole: 'Đào Hoa',
    branchGroupLabel: 'Tứ Vượng (Đào Hoa)',
    groupMeaningVi: 'Đất đỉnh điểm khí chất, biểu đạt rõ nét, giàu sức hút và dễ trở thành tâm điểm giao tế.',
  },
  Tuất: {
    branch: 'Tuất',
    animal: 'Chó',
    zodiacLabel: 'Tuất (Chó)',
    direction: 'Tây Bắc',
    branchGroup: 'Tứ Mộ',
    branchGroupRole: 'Kho tàng',
    branchGroupLabel: 'Tứ Mộ (Kho tàng)',
    groupMeaningVi: 'Đất kho tàng tích lũy, chín chậm nhưng bền chắc, thiên về chiều sâu và nội tâm kín đáo.',
  },
  Hợi: {
    branch: 'Hợi',
    animal: 'Lợn',
    zodiacLabel: 'Hợi (Lợn)',
    direction: 'Tây Bắc',
    branchGroup: 'Tứ Sinh',
    branchGroupRole: 'Dịch Mã',
    branchGroupLabel: 'Tứ Sinh (Dịch Mã)',
    groupMeaningVi: 'Đất khởi động và dịch chuyển, hay thay đổi môi trường và phát triển mạnh từ sự mở rộng.',
  },
};

export type ChangShengEnergyGroup = 'Khởi sinh' | 'Thịnh vượng' | 'Thu liễm' | 'Chuyển hóa';

export interface ChangShengEnergyMeta {
  name: string;
  energyGroup: ChangShengEnergyGroup;
  shortTooltip: string;
}

/** 12 đất Vòng Tràng Sinh kèm nhóm năng lượng & giải thích nhanh cho tooltip. */
export const CHANG_SHENG_ENERGY_META: Readonly<Record<string, ChangShengEnergyMeta>> = {
  'Tràng Sinh': {
    name: 'Tràng Sinh',
    energyGroup: 'Khởi sinh',
    shortTooltip: 'Khởi sinh dồi dào, giàu sinh khí nảy nở và sức bật bền bỉ đường dài.',
  },
  'Mộc Dục': {
    name: 'Mộc Dục',
    energyGroup: 'Chuyển hóa',
    shortTooltip: 'Đất đổi mới, nhạy cảm thẩm mỹ và cảm xúc; dễ biến chuyển theo môi trường.',
  },
  'Quan Đới': {
    name: 'Quan Đới',
    energyGroup: 'Thịnh vượng',
    shortTooltip: 'Đất trưởng thành, định hình uy tín, chuẩn mực và vai trò trách nhiệm.',
  },
  'Lâm Quan': {
    name: 'Lâm Quan',
    energyGroup: 'Thịnh vượng',
    shortTooltip: 'Đất chín muồi năng lực thực thi, tự chủ cao và sẵn sàng gánh vác lớn.',
  },
  'Đế Vượng': {
    name: 'Đế Vượng',
    energyGroup: 'Thịnh vượng',
    shortTooltip: 'Đỉnh cao khí lực, tự tin quyết đoán và sức chịu tải lớn.',
  },
  Suy: {
    name: 'Suy',
    energyGroup: 'Thu liễm',
    shortTooltip: 'Khí lực thu liễm, cần làm chắc từng bước và bảo trì nền tảng thay vì dàn trải.',
  },
  'Bệnh': {
    name: 'Bệnh',
    energyGroup: 'Thu liễm',
    shortTooltip: 'Đất nhạy cảm cần chăm chút, bảo trì định kỳ và tránh quá tải kéo dài.',
  },
  'Tử': {
    name: 'Tử',
    energyGroup: 'Thu liễm',
    shortTooltip: 'Đất tĩnh tại sâu sắc, thu lực vào bên trong, hợp chiêm nghiệm và kỷ luật kín đáo.',
  },
  'Mộ': {
    name: 'Mộ',
    energyGroup: 'Thu liễm',
    shortTooltip: 'Đất kho tàng tích trữ âm thầm, giữ kín nguồn lực và bền bỉ theo năm tháng.',
  },
  'Tuyệt': {
    name: 'Tuyệt',
    energyGroup: 'Chuyển hóa',
    shortTooltip: 'Đất chuyển giao giữa chu kỳ cũ và mới; cần tái tạo động lực để bật sáng.',
  },
  Thai: {
    name: 'Thai',
    energyGroup: 'Khởi sinh',
    shortTooltip: 'Đất ấp ủ mầm ý tưởng và tiềm năng mới, cần thời gian nuôi dưỡng.',
  },
  'Dưỡng': {
    name: 'Dưỡng',
    energyGroup: 'Khởi sinh',
    shortTooltip: 'Đất bồi đắp và nuôi dưỡng nền tảng ổn định từng bước một.',
  },
};

/** Quan hệ Sinh / Khắc Ngũ Hành giữa Bản Mệnh và Ngũ Hành Cục. */
export function describeElementRelation(menh: FiveElement, cuc: FiveElement): string {
  if (menh === cuc) return `Mệnh Cục đồng hành (${menh} – ${cuc}): bình hòa, tự chủ.`;
  const generates: Record<FiveElement, FiveElement> = {
    Kim: 'Thủy', Thủy: 'Mộc', Mộc: 'Hỏa', Hỏa: 'Thổ', Thổ: 'Kim',
  };
  const controls: Record<FiveElement, FiveElement> = {
    Kim: 'Mộc', Mộc: 'Thổ', Thổ: 'Thủy', Thủy: 'Hỏa', Hỏa: 'Kim',
  };
  if (generates[cuc] === menh) return `Cục sinh Mệnh (${cuc} sinh ${menh}): hoàn cảnh dễ nâng đỡ bản mệnh.`;
  if (generates[menh] === cuc) return `Mệnh sinh Cục (${menh} sinh ${cuc}): chủ động đóng góp, dễ tiêu hao sức lực.`;
  if (controls[menh] === cuc) return `Mệnh khắc Cục (${menh} khắc ${cuc}): có nội lực chế ngự hoàn cảnh nhưng cần kiên trì.`;
  if (controls[cuc] === menh) return `Cục khắc Mệnh (${cuc} khắc ${menh}): môi trường nhiều áp lực, đòi hỏi rèn luyện thích nghi.`;
  return `${menh} – ${cuc}`;
}

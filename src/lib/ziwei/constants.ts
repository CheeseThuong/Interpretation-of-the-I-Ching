/**
 * Canonical Rule Tables for Tử Vi Nam Phái Việt Nam (`nam_phai_vn_v1`).
 *
 * Every table is explicitly scoped to `nam_phai_vn_v1` so future school profiles
 * (Trung Châu, Bắc Phái Phi Tinh) never silently overwrite or mix rules.
 */

import type { FiveElement } from '../../types/index.js';
import type { PalaceKey, StarBrightness, TransformationType, ZiWeiRuleProfile } from './types.js';

export const ZIWEI_ENGINE_VERSION = '1.0.0-namphai';

export const NAM_PHAI_VN_PROFILE: ZiWeiRuleProfile = {
  schoolId: 'nam_phai_vn_v1',
  name: 'Tử Vi Nam Phái Việt Nam',
  version: '1.0.0',
  calendarConvention:
    'Năm sinh chuyển theo Mùng 1 Tết Âm Lịch; tháng theo tháng Âm Lịch (tháng nhuận giữ nguyên số tháng trong v1, có cảnh báo). Giờ Tý 23:00–23:59 hỗ trợ tùy chọn quy tắc Tý sớm.',
  starPlacementRules:
    'An Mệnh/Thân từ cung Dần; 14 chính tinh (vòng Tử Vi nghịch, vòng Thiên Phủ thuận đối xứng trục Dần–Thân); Lục Cát, Lộc Mã, Lục Sát, vòng Thái Tuế, vòng Bác Sĩ, vòng Tràng Sinh, Tuần Trung, Triệt Lộ.',
  transformationRules:
    'Tứ Hóa Nam Phái theo 10 Thiên Can (bản mệnh tách biệt với Lưu Niên Tứ Hóa).',
  interpretationRules:
    'Luận Tam phương tứ chính kết hợp Nhị hợp, Giáp cung, Vô Chính Diệu xét đối cung và Tuần/Triệt theo ngữ cảnh cung.',
  supportedFeatures: [
    '14 Chính tinh + độ sáng Miếu/Vượng/Đắc/Bình/Hãm',
    'Lục Cát, Lục Sát, Lộc Tồn, Thiên Mã, Tứ Hóa bản mệnh & Lưu niên',
    'Vòng Thái Tuế, Vòng Bác Sĩ, Vòng Tràng Sinh, Tuần Trung, Triệt Lộ',
    'Tam phương tứ chính, Nhị hợp, Giáp cung, Knowledge Graph',
    'Đại Hạn 12 cung & Lưu Niên cơ bản',
  ],
  knownLimitations: [
    'Chưa triển khai Phi Hóa / Tự Hóa Bắc Phái.',
    'Lưu Nguyệt và Tiểu Hạn chuyên sâu được mở rộng ở Phase 08.',
    'Tháng nhuận âm lịch dùng quy ước giữ tháng hiện tại (sẽ bổ sung tùy chọn nửa tháng ở bản nâng cấp).',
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
  'Hỏa Tinh', 'Thiên Tướng', 'Thiên Lương', 'Thiên Đồng', 'Văn Xương', 'Thiên Cơ',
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
 * cho rule profile `nam_phai_vn_v1`.
 */
export const MAJOR_STAR_BRIGHTNESS: Record<string, readonly StarBrightness[]> = {
  //                Tý   Sửu  Dần  Mão  Thìn Tỵ   Ngọ  Mùi  Thân Dậu  Tuất Hợi
  'Tử Vi':        ['B', 'Đ', 'M', 'B', 'V', 'M', 'M', 'Đ', 'M', 'B', 'V', 'B'],
  'Thiên Cơ':     ['M', 'H', 'Đ', 'V', 'M', 'B', 'M', 'H', 'Đ', 'V', 'M', 'B'],
  'Thái Dương':   ['H', 'H', 'V', 'M', 'V', 'V', 'M', 'Đ', 'B', 'H', 'H', 'H'],
  'Vũ Khúc':      ['V', 'M', 'Đ', 'B', 'M', 'B', 'V', 'M', 'Đ', 'B', 'M', 'B'],
  'Thiên Đồng':   ['V', 'H', 'M', 'Đ', 'B', 'M', 'H', 'H', 'V', 'B', 'B', 'M'],
  'Liêm Trinh':   ['V', 'Đ', 'M', 'H', 'V', 'H', 'V', 'Đ', 'M', 'H', 'V', 'H'],
  'Thiên Phủ':    ['M', 'M', 'M', 'B', 'M', 'Đ', 'V', 'M', 'M', 'B', 'M', 'Đ'],
  'Thái Âm':      ['M', 'M', 'H', 'H', 'H', 'H', 'H', 'B', 'Đ', 'V', 'V', 'M'],
  'Tham Lang':    ['V', 'M', 'B', 'H', 'M', 'H', 'V', 'M', 'B', 'H', 'M', 'H'],
  'Cự Môn':       ['V', 'H', 'M', 'M', 'H', 'H', 'V', 'H', 'M', 'M', 'H', 'V'],
  'Thiên Tướng':  ['M', 'M', 'M', 'H', 'V', 'Đ', 'V', 'Đ', 'M', 'H', 'V', 'Đ'],
  'Thiên Lương':  ['M', 'V', 'M', 'M', 'V', 'H', 'M', 'V', 'H', 'Đ', 'V', 'H'],
  'Thất Sát':     ['M', 'Đ', 'M', 'H', 'H', 'B', 'M', 'Đ', 'M', 'H', 'H', 'B'],
  'Phá Quân':     ['M', 'V', 'H', 'H', 'Đ', 'H', 'M', 'V', 'H', 'H', 'Đ', 'H'],
};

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

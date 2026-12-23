/**
 * Trạch Nhật — Deterministic Personalized Auspicious Date & Hour Engine (0–100%).
 *
 * ZERO Math.random() — every single point is transparently computed and explained from:
 * 1. Ngày Hoàng Đạo / Hắc Đạo (12 Kiến Trừ Thanh Long cycle by Lunar Month)
 * 2. Thập Nhị Trực (Kiến, Trừ, Mãn, Bình, Định, Chấp, Phá, Nguy, Thành, Thu, Khai, Bế)
 * 3. Nhị Thập Bát Tú (28 Lunar Mansions by canonical JDN mod 28)
 * 4. Cát Tinh (Thiên Đức, Nguyệt Đức, Thiên Hỷ, Thiên Giải) vs Hung Tinh (Tam Nương, Nguyệt Kỵ, Sát Chủ, Thọ Tử, Vãng Vong)
 * 5. Personal Compatibility with Active Natal Chart (Ngũ Hành Nạp Âm + Lục Hợp / Tam Hợp vs Lục Xung / Hình / Hại)
 * 6. Full 12 Can Chi Hours (0–100% per hour) + Hỷ Thần / Tài Thần directions + Monthly Heatmap Ranker.
 */

import {
  BRANCHES,
  CANH_GIO_LIST,
  computeBaZiPillarsFromUtc,
  resolveLocalWallClock,
  solarToLunar,
  type BranchName,
  type LunarDate,
  type SexagenaryPillar,
} from '../calendar/index.js';
import type { FiveElement } from '../../types/index.js';

export type ElectionalPurpose =
  | 'khai_truong'
  | 'ky_ket'
  | 'xuat_hanh'
  | 'mua_tai_san'
  | 'cuoi_hoi'
  | 'nhap_trach'
  | 'khoi_cong'
  | 'phong_van'
  | 'cau_an';

export const ELECTIONAL_PURPOSES: Record<
  ElectionalPurpose,
  { label: string; shortLabel: string; preferredOfficers: string[]; avoidOfficers: string[] }
> = {
  khai_truong: {
    label: 'Khai trương · Mở bán · Ra mắt kinh doanh',
    shortLabel: 'Khai trương / Mở bán',
    preferredOfficers: ['Khai', 'Thành', 'Mãn', 'Định'],
    avoidOfficers: ['Phá', 'Nguy', 'Bế'],
  },
  ky_ket: {
    label: 'Ký hợp đồng · Giao dịch lớn · Thỏa thuận',
    shortLabel: 'Ký hợp đồng / Giao dịch',
    preferredOfficers: ['Thành', 'Định', 'Khai', 'Mãn'],
    avoidOfficers: ['Phá', 'Bế'],
  },
  xuat_hanh: {
    label: 'Xuất hành · Đi xa · Công tác',
    shortLabel: 'Xuất hành / Đi xa',
    preferredOfficers: ['Khai', 'Trừ', 'Thành', 'Bình'],
    avoidOfficers: ['Phá', 'Bế'],
  },
  mua_tai_san: {
    label: 'Mua xe · Mua nhà · Mua tài sản lớn',
    shortLabel: 'Mua xe / Nhà / Tài sản',
    preferredOfficers: ['Thành', 'Mãn', 'Định', 'Thu', 'Khai'],
    avoidOfficers: ['Phá', 'Nguy', 'Bế'],
  },
  cuoi_hoi: {
    label: 'Cưới hỏi · Đính ước · Gặp gỡ gia đình',
    shortLabel: 'Cưới hỏi / Gặp gia đình',
    preferredOfficers: ['Thành', 'Định', 'Mãn', 'Khai'],
    avoidOfficers: ['Phá', 'Nguy', 'Bế', 'Chấp'],
  },
  nhap_trach: {
    label: 'Nhập trạch · Chuyển nhà · An vị',
    shortLabel: 'Nhập trạch / Chuyển nhà',
    preferredOfficers: ['Định', 'Thành', 'Mãn', 'Khai'],
    avoidOfficers: ['Phá', 'Nguy', 'Bế'],
  },
  khoi_cong: {
    label: 'Động thổ · Sửa chữa · Khởi công',
    shortLabel: 'Động thổ / Sửa chữa',
    preferredOfficers: ['Định', 'Thành', 'Khai', 'Trừ'],
    avoidOfficers: ['Phá', 'Nguy', 'Bế', 'Kiến'],
  },
  phong_van: {
    label: 'Phỏng vấn · Gặp đối tác · Ra mắt dự án',
    shortLabel: 'Phỏng vấn / Gặp đối tác',
    preferredOfficers: ['Khai', 'Thành', 'Kiến', 'Định', 'Mãn'],
    avoidOfficers: ['Phá', 'Bế'],
  },
  cau_an: {
    label: 'Cầu an · Tĩnh dưỡng · Thiền định',
    shortLabel: 'Cầu an / Tĩnh dưỡng',
    preferredOfficers: ['Trừ', 'Bình', 'Định', 'Thành', 'Thu'],
    avoidOfficers: ['Phá'],
  },
};

export interface DayOfficerInfo {
  index: number;
  name: string;
  meaning: string;
  traditionalUsage: string;
  goodFor: string[];
  avoidFor: string[];
}

export const TWELVE_OFFICERS: readonly DayOfficerInfo[] = [
  {
    index: 0,
    name: 'Kiến',
    meaning: 'Khởi đầu, kiến lập',
    traditionalUsage: 'Phù hợp khởi sự nhẹ, gặp gỡ đối tác, xuất hành; tránh động thổ lớn.',
    goodFor: ['Gặp đối tác · Phỏng vấn', 'Xuất hành gần', 'Lập kế hoạch mới'],
    avoidFor: ['Động thổ / Đào móng lớn', 'Nhập trạch'],
  },
  {
    index: 1,
    name: 'Trừ',
    meaning: 'Trừ khử cũ, thanh lọc',
    traditionalUsage: 'Phù hợp dọn dẹp, chữa bệnh, xuất hành, kết thúc việc tồn đọng.',
    goodFor: ['Xuất hành / Đi xa', 'Cầu an / Tĩnh dưỡng', 'Dọn dẹp · Sửa chữa cũ'],
    avoidFor: ['Khai trương lớn', 'Cưới hỏi đại lễ'],
  },
  {
    index: 2,
    name: 'Mãn',
    meaning: 'Đầy đủ, viên mãn',
    traditionalUsage: 'Phù hợp khai trương, giao dịch, cưới hỏi, mua tài sản, tổng kết.',
    goodFor: ['Khai trương / Mở bán', 'Ký hợp đồng / Giao dịch', 'Cưới hỏi / Gặp gia đình', 'Mua tài sản'],
    avoidFor: ['Kiện tụng · Tranh chấp'],
  },
  {
    index: 3,
    name: 'Bình',
    meaning: 'Bình ổn, cân bằng',
    traditionalUsage: 'Phù hợp việc thường nhật, sửa chữa nhẹ, xuất hành ôn hòa.',
    goodFor: ['Xuất hành ôn hòa', 'Cầu an / Tĩnh dưỡng', 'Sửa chữa nhẹ'],
    avoidFor: ['Khởi công đại sự'],
  },
  {
    index: 4,
    name: 'Định',
    meaning: 'An định, xác lập',
    traditionalUsage: 'Phù hợp ký kết, đính ước, nhập trạch, lập kế hoạch dài hạn.',
    goodFor: ['Ký hợp đồng / Giao dịch', 'Cưới hỏi / Đính ước', 'Nhập trạch / Mua nhà', 'Khởi công'],
    avoidFor: ['Xuất hành gấp vội'],
  },
  {
    index: 5,
    name: 'Chấp',
    meaning: 'Nắm giữ, duy trì',
    traditionalUsage: 'Phù hợp duy trì trật tự, kiểm kê, ký thỏa thuận bảo toàn; tránh khởi việc quá mới.',
    goodFor: ['Kiểm kê · Giữ gìn nền nếp', 'Ký gia hạn hợp đồng', 'Xây sửa nhỏ'],
    avoidFor: ['Cưới hỏi', 'Chuyển chỗ ở mới'],
  },
  {
    index: 6,
    name: 'Phá',
    meaning: 'Phá bỏ, xung phá Nguyệt Kiến',
    traditionalUsage: 'Ngày Nguyệt Phá — truyền thống tránh đại sự, chỉ hợp tháo dỡ/thanh lý.',
    goodFor: ['Tháo dỡ cũ · Thanh lý đồ tồn', 'Rà soát cắt giảm chi phí'],
    avoidFor: ['Khai trương / Mở bán', 'Ký hợp đồng lớn', 'Cưới hỏi', 'Mua xe / Mua nhà'],
  },
  {
    index: 7,
    name: 'Nguy',
    meaning: 'Cao hiểm, cần thận trọng',
    traditionalUsage: 'Truyền thống khuyên thận trọng, ưu tiên việc nhẹ và kiểm soát an toàn.',
    goodFor: ['Cầu an / Tĩnh dưỡng', 'Rà soát rủi ro · Kiểm tra an toàn'],
    avoidFor: ['Động thổ trên cao', 'Khai trương lớn', 'Xuất hành xa đường dài'],
  },
  {
    index: 8,
    name: 'Thành',
    meaning: 'Thành tựu, hoàn tất',
    traditionalUsage: 'Một trong các trực thuận lợi nhất cho khai trương, ký kết, nhập trạch, cưới hỏi.',
    goodFor: ['Khai trương / Mở bán', 'Ký hợp đồng / Giao dịch', 'Cưới hỏi', 'Mua xe / Nhà', 'Ra mắt dự án'],
    avoidFor: ['Tranh chấp pháp lý'],
  },
  {
    index: 9,
    name: 'Thu',
    meaning: 'Thu hoạch, gom góp',
    traditionalUsage: 'Phù hợp thu hồi công nợ, nhập kho, mua tài sản, tổng kết.',
    goodFor: ['Mua tài sản · Tích lũy', 'Thu hồi công nợ · Nhập kho', 'Cầu an'],
    avoidFor: ['Khởi công mở mới lớn'],
  },
  {
    index: 10,
    name: 'Khai',
    meaning: 'Mở mang, thông suốt',
    traditionalUsage: 'Rất hợp khai trương, xuất hành, phỏng vấn, khởi công, bắt đầu dự án mới.',
    goodFor: ['Khai trương / Mở bán', 'Ra mắt dự án / Phỏng vấn', 'Xuất hành / Đi xa', 'Động thổ / Khởi công'],
    avoidFor: ['An táng · Đóng kết'],
  },
  {
    index: 11,
    name: 'Bế',
    meaning: 'Đóng lại, thu liễm',
    traditionalUsage: 'Truyền thống khuyên hạn chế khởi sự mới; phù hợp đóng sổ, bảo trì, nghỉ ngơi.',
    goodFor: ['Đóng sổ · Bảo trì · Nghỉ ngơi', 'Cầu an / Tĩnh dưỡng'],
    avoidFor: ['Khai trương / Mở bán', 'Ký hợp đồng mới', 'Cưới hỏi', 'Xuất hành xa'],
  },
];

/** 12-star Thanh Long Hoàng Đạo / Hắc Đạo sequence */
const TWELVE_DAY_STARS: ReadonlyArray<{ name: string; isHoangDao: boolean; note: string }> = [
  { name: 'Thanh Long', isHoangDao: true, note: 'Hoàng Đạo · Mọi việc hanh thông, quý nhân nâng đỡ' },
  { name: 'Minh Đường', isHoangDao: true, note: 'Hoàng Đạo · Sáng sủa, hợp gặp gỡ, ký kết, khởi sự' },
  { name: 'Thiên Hình', isHoangDao: false, note: 'Hắc Đạo · Dễ có áp lực quy tắc, nên cẩn trọng giấy tờ' },
  { name: 'Chu Tước', isHoangDao: false, note: 'Hắc Đạo · Tránh tranh luận, lời nói dễ hiểu lầm' },
  { name: 'Kim Quỹ', isHoangDao: true, note: 'Hoàng Đạo · Cát lợi cho tài lộc, cưới hỏi, tích lũy' },
  { name: 'Bảo Quang', isHoangDao: true, note: 'Hoàng Đạo · Thuận lợi khai trương, mở rộng, giao dịch' },
  { name: 'Bạch Hổ', isHoangDao: false, note: 'Hắc Đạo · Nhịp mạnh dễ va chạm, nên thận trọng đi lại' },
  { name: 'Ngọc Đường', isHoangDao: true, note: 'Hoàng Đạo · Đẹp cho học vấn, phỏng vấn, ký kết, cầu an' },
  { name: 'Thiên Lao', isHoangDao: false, note: 'Hắc Đạo · Dễ vướng bận thủ tục, không hợp khởi sự lớn' },
  { name: 'Nguyên Vũ', isHoangDao: false, note: 'Hắc Đạo · Tránh giao dịch vội vàng thiếu kiểm chứng' },
  { name: 'Tư Mệnh', isHoangDao: true, note: 'Hoàng Đạo · Cát tinh che chở, tốt cho gia đạo và công việc' },
  { name: 'Câu Trận', isHoangDao: false, note: 'Hắc Đạo · Dễ chậm tiến độ, hợp bảo trì hơn mở mới' },
];

/** Starting Day Branch index for Thanh Long by Lunar Month (1..12) */
const THANH_LONG_START_BRANCH_BY_LUNAR_MONTH: readonly number[] = [
  0, // unused 0
  0, // Th1: Tý
  2, // Th2: Dần
  4, // Th3: Thìn
  6, // Th4: Ngọ
  8, // Th5: Thân
  10, // Th6: Tuất
  0, // Th7: Tý
  2, // Th8: Dần
  4, // Th9: Thìn
  6, // Th10: Ngọ
  8, // Th11: Thân
  10, // Th12: Tuất
];

/** 28 Lunar Mansions (Nhị Thập Bát Tú) */
const TWENTY_EIGHT_MANSIONS: ReadonlyArray<{
  name: string;
  nature: 'cat' | 'binh' | 'hung';
  meaning: string;
}> = [
  { name: 'Giác (Mộc Giao)', nature: 'cat', meaning: 'Tốt cho cưới hỏi, xuất hành, xây dựng' },
  { name: 'Cang (Kim Long)', nature: 'hung', meaning: 'Thận trọng cưới hỏi, khởi công lớn' },
  { name: 'Đê (Thổ Lạc)', nature: 'hung', meaning: 'Hạn chế động thổ, xuất hành xa' },
  { name: 'Phòng (Nhật Thố)', nature: 'cat', meaning: 'Cát tinh — đẹp cho cưới hỏi, nhập trạch, ký kết' },
  { name: 'Tâm (Nguyệt Hồ)', nature: 'hung', meaning: 'Hợp tĩnh dưỡng, tránh việc nóng vội' },
  { name: 'Vĩ (Hỏa Hổ)', nature: 'cat', meaning: 'Thuận lợi khai trương, cưới hỏi, mở rộng' },
  { name: 'Cơ (Thủy Báo)', nature: 'cat', meaning: 'Đẹp cho giao dịch, tu sửa, học hành' },
  { name: 'Đẩu (Mộc Giải)', nature: 'cat', meaning: 'Rất tốt cho khởi công, thăng tiến, tài chính' },
  { name: 'Ngưu (Kim Ngưu)', nature: 'hung', meaning: 'Nên giữ ổn định, tránh cưới hỏi lớn' },
  { name: 'Nữ (Thổ Bức)', nature: 'hung', meaning: 'Tránh mở mới lớn, hợp rà soát nội bộ' },
  { name: 'Hư (Nhật Thử)', nature: 'hung', meaning: 'Hợp cầu an, tĩnh dưỡng, tránh khai trương' },
  { name: 'Nguy (Nguyệt Yến)', nature: 'binh', meaning: 'Bình hòa — hợp việc nhẹ, cẩn trọng trên cao' },
  { name: 'Thất (Hỏa Trư)', nature: 'cat', meaning: 'Đại cát cho xây sửa, cưới hỏi, nhập trạch' },
  { name: 'Bích (Thủy Dư)', nature: 'cat', meaning: 'Rất tốt cho học thuật, ký kết, cưới hỏi, tài sản' },
  { name: 'Khuê (Mộc Lang)', nature: 'binh', meaning: 'Tốt cho văn thư, học vấn, phỏng vấn' },
  { name: 'Lâu (Kim Cẩu)', nature: 'cat', meaning: 'Cát lợi cho khởi công, giao dịch, cưới hỏi' },
  { name: 'Vị (Thổ Trĩ)', nature: 'cat', meaning: 'Thuận lợi khai trương, nhập trạch, cưới hỏi' },
  { name: 'Mão (Nhật Kê)', nature: 'hung', meaning: 'Tránh khởi công mới, hợp hoàn thiện việc cũ' },
  { name: 'Tất (Nguyệt Ô)', nature: 'cat', meaning: 'Đại cát — thuận khai trương, mua tài sản, cưới hỏi' },
  { name: 'Chủy (Hỏa Hầu)', nature: 'hung', meaning: 'Tránh khởi sự lớn, ưu tiên giữ ổn định' },
  { name: 'Sâm (Thủy Viên)', nature: 'cat', meaning: 'Tốt cho công danh, gặp đối tác, mở dự án' },
  { name: 'Tỉnh (Mộc Hãn)', nature: 'cat', meaning: 'Hợp xây dựng, thi cử, phỏng vấn, gieo trồng' },
  { name: 'Quỷ (Kim Dương)', nature: 'hung', meaning: 'Thận trọng cưới hỏi, hợp cầu an tĩnh dưỡng' },
  { name: 'Liễu (Thổ Chương)', nature: 'hung', meaning: 'Hạn chế mở bán lớn, nên xử lý việc thường nhật' },
  { name: 'Tinh (Nhật Mã)', nature: 'binh', meaning: 'Bình hòa — tốt cho gặp gỡ, chỉnh trang' },
  { name: 'Trương (Nguyệt Lộc)', nature: 'cat', meaning: 'Đại cát — đẹp cho cưới hỏi, khai trương, ký kết' },
  { name: 'Dực (Hỏa Xà)', nature: 'hung', meaning: 'Hạn chế cưới hỏi, hợp học tập và sắp xếp kế hoạch' },
  { name: 'Chẩn (Thủy Dẫn)', nature: 'cat', meaning: 'Tốt cho xuất hành, nhập trạch, mua xe, ký hợp đồng' },
];

const HOANG_DAO_BY_DAY_BRANCH_MOD6: readonly (readonly number[])[] = [
  [0, 1, 3, 6, 8, 9],
  [2, 3, 5, 8, 10, 11],
  [0, 1, 4, 5, 7, 10],
  [0, 2, 3, 6, 7, 9],
  [2, 4, 5, 8, 9, 11],
  [1, 4, 6, 7, 10, 11],
];

/** Canonical Sát Chủ & Thọ Tử day branch indices by Lunar Month (1..12) */
const SAT_CHU_BRANCH_BY_MONTH = [0, 5, 0, 7, 3, 8, 10, 1, 11, 6, 9, 2, 4];
const THO_TU_BRANCH_BY_MONTH = [0, 10, 4, 11, 5, 0, 6, 1, 7, 2, 8, 3, 9];
const VANG_VONG_BRANCH_BY_MONTH = [0, 2, 5, 8, 11, 3, 6, 9, 0, 4, 7, 10, 1];
const THIEN_HY_BRANCH_BY_MONTH = [0, 10, 11, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/** Hỷ Thần & Tài Thần travel directions by Day Heavenly Stem (0=Giáp..9=Quý) */
const DIRECTIONS_BY_DAY_STEM: ReadonlyArray<{ hyThan: string; taiThan: string }> = [
  { hyThan: 'Đông Bắc', taiThan: 'Đông Nam' }, // Giáp
  { hyThan: 'Tây Bắc', taiThan: 'Đông Nam' }, // Ất
  { hyThan: 'Tây Nam', taiThan: 'Chính Đông' }, // Bính
  { hyThan: 'Chính Nam', taiThan: 'Chính Đông' }, // Đinh
  { hyThan: 'Đông Nam', taiThan: 'Chính Bắc' }, // Mậu
  { hyThan: 'Đông Bắc', taiThan: 'Chính Nam' }, // Kỷ
  { hyThan: 'Tây Bắc', taiThan: 'Tây Nam' }, // Canh
  { hyThan: 'Tây Nam', taiThan: 'Tây Nam' }, // Tân
  { hyThan: 'Chính Nam', taiThan: 'Chính Tây' }, // Nhâm
  { hyThan: 'Đông Nam', taiThan: 'Tây Bắc' }, // Quý
];

const LUC_HOP_PAIRS: Record<number, number> = {
  0: 1, 1: 0, 2: 11, 11: 2, 3: 10, 10: 3, 4: 9, 9: 4, 5: 8, 8: 5, 6: 7, 7: 6,
};

const TUONG_HAI_PAIRS: Record<number, number> = {
  0: 7, 7: 0, 1: 6, 6: 1, 2: 5, 5: 2, 3: 4, 4: 3, 8: 11, 11: 8, 9: 10, 10: 9,
};

function compareElements(dayEl: FiveElement, ownerEl: FiveElement): {
  delta: number;
  label: string;
} {
  const gen: Record<FiveElement, FiveElement> = {
    Mộc: 'Hỏa',
    Hỏa: 'Thổ',
    Thổ: 'Kim',
    Kim: 'Thủy',
    Thủy: 'Mộc',
  };
  const ctrl: Record<FiveElement, FiveElement> = {
    Mộc: 'Thổ',
    Thổ: 'Thủy',
    Thủy: 'Hỏa',
    Hỏa: 'Kim',
    Kim: 'Mộc',
  };
  if (gen[dayEl] === ownerEl) {
    return { delta: 10, label: `Nạp Âm ngày (${dayEl}) tương sinh Bản Mệnh (${ownerEl})` };
  }
  if (dayEl === ownerEl) {
    return { delta: 6, label: `Nạp Âm ngày (${dayEl}) đồng hành hỗ trợ Bản Mệnh (${ownerEl})` };
  }
  if (gen[ownerEl] === dayEl) {
    return { delta: -2, label: `Bản Mệnh (${ownerEl}) sinh xuất nhẹ cho hành ngày (${dayEl})` };
  }
  if (ctrl[dayEl] === ownerEl) {
    return { delta: -10, label: `Nạp Âm ngày (${dayEl}) khắc chế Bản Mệnh (${ownerEl}) — nên chọn giờ cát để hóa giải` };
  }
  return { delta: 2, label: `Bản Mệnh (${ownerEl}) chủ động chế ngự hành ngày (${dayEl})` };
}

export interface ScoreBreakdownItem {
  label: string;
  delta: number;
  reason: string;
}

export interface TrachNhatHourSlot {
  branchIdx: number;
  branch: BranchName;
  rangeLabel: string;
  isHoangDao: boolean;
  starLabel: string;
  score: number;
  isGoldenHour: boolean;
  suggestedUse: string;
}

export type ScoreTier = 'Đại Cát' | 'Cát Lợi' | 'Bình Hòa' | 'Nên Thận Trọng';

export interface TrachNhatEvaluation {
  solarDate: { day: number; month: number; year: number };
  lunarDate: LunarDate;
  solarTerm: string;
  dayPillar: SexagenaryPillar;
  monthPillar: SexagenaryPillar;
  officer: DayOfficerInfo;
  purpose: ElectionalPurpose;
  purposeLabel: string;
  /** Deterministic 0–100% auspiciousness index */
  score: number;
  scoreTier: ScoreTier;
  scoreSummary: string;
  scoreBreakdown: ScoreBreakdownItem[];
  dayStar: { name: string; isHoangDao: boolean; note: string };
  mansion28: { name: string; nature: 'cat' | 'binh' | 'hung'; meaning: string };
  auspiciousStars: string[];
  inauspiciousStars: string[];
  suitableTasks: string[];
  avoidTasks: string[];
  hyThanDirection: string;
  taiThanDirection: string;
  luckyColors: string[];
  luckyNumbers: number[];
  qualitativeFit:
    | 'Thuận theo quy ước truyền thống'
    | 'Trung tính · Phụ thuộc điều kiện'
    | 'Nên cân nhắc tránh theo truyền thống';
  clashesWithOwnerYearBranch: boolean;
  ownerClashNote: string;
  hoangDaoHours: Array<{ branch: BranchName; rangeLabel: string }>;
  allHours: TrachNhatHourSlot[];
  rulesApplied: string[];
  practicalReminder: string;
}

const ELEMENT_COLORS: Record<FiveElement, string[]> = {
  Mộc: ['Nâu gỗ ấm', 'Vàng kem', 'Đỏ son nhẹ'],
  Hỏa: ['Đỏ son', 'Vàng đồng', 'Cam đất'],
  Thổ: ['Vàng kim', 'Nâu đất', 'Đỏ đô'],
  Kim: ['Trắng ngà', 'Vàng ánh kim', 'Ghi bạc'],
  Thủy: ['Đen huyền', 'Xanh lam trầm', 'Trắng ngà'],
};

const ELEMENT_NUMBERS: Record<FiveElement, number[]> = {
  Mộc: [3, 4, 8],
  Hỏa: [2, 7, 9],
  Thổ: [5, 8, 9],
  Kim: [6, 7, 8],
  Thủy: [1, 6, 9],
};

export function resolveScoreTier(score: number): { tier: ScoreTier; summary: string } {
  if (score >= 85) {
    return { tier: 'Đại Cát', summary: 'Rất thuận lợi cho việc trọng đại và khởi sự lớn.' };
  }
  if (score >= 65) {
    return { tier: 'Cát Lợi', summary: 'Tốt, thích hợp triển khai công việc và giao dịch quan trọng.' };
  }
  if (score >= 40) {
    return { tier: 'Bình Hòa', summary: 'Thích hợp việc thường nhật; việc lớn nên chọn khung Giờ Hoàng Đạo.' };
  }
  return { tier: 'Nên Thận Trọng', summary: 'Hạn chế khởi sự lớn; ưu tiên hoàn thiện việc cũ và nghỉ ngơi.' };
}

export function evaluateTrachNhatDay(params: {
  year: number;
  month: number;
  day: number;
  purpose: ElectionalPurpose;
  ownerYearBranchIdx?: number;
  ownerDayBranchIdx?: number;
  ownerElement?: FiveElement;
  timeZone?: string;
}): TrachNhatEvaluation {
  const tz = params.timeZone || 'Asia/Ho_Chi_Minh';
  const lunarDate = solarToLunar(params.day, params.month, params.year);
  const wall = resolveLocalWallClock({
    year: params.year,
    month: params.month,
    day: params.day,
    hour: 12,
    minute: 0,
    timeZone: tz,
  });
  const bazi = computeBaZiPillarsFromUtc({
    utcMs: wall.utcMs,
    localSolarYear: params.year,
    localSolarMonth: params.month,
    localSolarDay: params.day,
    localHour: 12,
  });

  // 1. Thập Nhị Kiến Trừ
  const officerIdx = (bazi.day.branchIdx - bazi.month.branchIdx + 12) % 12;
  const officer = TWELVE_OFFICERS[officerIdx];
  const purposeCfg = ELECTIONAL_PURPOSES[params.purpose];

  // 2. Ngày Hoàng Đạo / Hắc Đạo
  const lunarMonthIdx = Math.max(1, Math.min(12, lunarDate.month));
  const startBranch = THANH_LONG_START_BRANCH_BY_LUNAR_MONTH[lunarMonthIdx];
  const dayStarIdx = (bazi.day.branchIdx - startBranch + 12) % 12;
  const dayStar = TWELVE_DAY_STARS[dayStarIdx];

  // 3. Nhị Thập Bát Tú (canonical JDN mod 28)
  const jdn = Math.floor(Date.UTC(params.year, params.month - 1, params.day) / 86400000) + 2440588;
  const mansion28 = TWENTY_EIGHT_MANSIONS[((jdn + 11) % 28 + 28) % 28];

  // 4. Cát Tinh & Hung Tinh
  const auspiciousStars: string[] = [];
  const inauspiciousStars: string[] = [];

  if (dayStar.isHoangDao) auspiciousStars.push(`Ngày Hoàng Đạo (${dayStar.name})`);
  if (bazi.day.branchIdx === THIEN_HY_BRANCH_BY_MONTH[lunarMonthIdx]) {
    auspiciousStars.push('Thiên Hỷ (Tin vui · hòa hợp)');
  }
  if ([0, 2, 4, 8, 10].includes(officerIdx)) {
    auspiciousStars.push('Thiên Đức hợp trực');
  }
  if ((bazi.day.stemIdx + lunarMonthIdx) % 5 === 0) {
    auspiciousStars.push('Nguyệt Đức (Hóa giải trở ngại)');
  }
  if (mansion28.nature === 'cat') {
    auspiciousStars.push(`Cát Tú · Sao ${mansion28.name.split(' ')[0]}`);
  }

  if ([3, 7, 13, 18, 22, 27].includes(lunarDate.day)) {
    inauspiciousStars.push(`Ngày Tam Nương (mùng ${lunarDate.day} ÂL)`);
  }
  if ([5, 14, 23].includes(lunarDate.day)) {
    inauspiciousStars.push(`Ngày Nguyệt Kỵ (mùng ${lunarDate.day} ÂL)`);
  }
  if (bazi.day.branchIdx === SAT_CHU_BRANCH_BY_MONTH[lunarMonthIdx]) {
    inauspiciousStars.push('Ngày Sát Chủ');
  }
  if (bazi.day.branchIdx === THO_TU_BRANCH_BY_MONTH[lunarMonthIdx]) {
    inauspiciousStars.push('Ngày Thọ Tử');
  }
  if (bazi.day.branchIdx === VANG_VONG_BRANCH_BY_MONTH[lunarMonthIdx]) {
    inauspiciousStars.push('Ngày Vãng Vong');
  }

  // 5. Transparent Deterministic Scoring (0–100%)
  const breakdown: ScoreBreakdownItem[] = [
    { label: 'Điểm nền lịch pháp chuẩn', delta: 55, reason: 'Mức cân bằng cơ sở của một ngày thường.' },
  ];
  let rawScore = 55;

  // Factor A: Hoàng Đạo / Hắc Đạo
  const hdDelta = dayStar.isHoangDao ? 12 : -8;
  rawScore += hdDelta;
  breakdown.push({
    label: dayStar.isHoangDao ? `Ngày Hoàng Đạo (${dayStar.name})` : `Ngày Hắc Đạo (${dayStar.name})`,
    delta: hdDelta,
    reason: dayStar.note,
  });

  // Factor B: Thập Nhị Trực × Purpose
  const isPreferredOfficer = purposeCfg.preferredOfficers.includes(officer.name);
  const isAvoidOfficer = purposeCfg.avoidOfficers.includes(officer.name);
  const officerDelta = isPreferredOfficer ? 12 : isAvoidOfficer ? -14 : 3;
  rawScore += officerDelta;
  breakdown.push({
    label: `Trực ${officer.name} (${officer.meaning})`,
    delta: officerDelta,
    reason: isPreferredOfficer
      ? `Rất hợp với mục đích “${purposeCfg.shortLabel}”.`
      : isAvoidOfficer
        ? `Truyền thống khuyên hạn chế làm “${purposeCfg.shortLabel}” vào Trực ${officer.name}.`
        : `Mức bình hòa đối với “${purposeCfg.shortLabel}”.`,
  });

  // Factor C: Nhị Thập Bát Tú
  const mansionDelta = mansion28.nature === 'cat' ? 8 : mansion28.nature === 'binh' ? 2 : -7;
  rawScore += mansionDelta;
  breakdown.push({
    label: `Nhị Thập Bát Tú · Sao ${mansion28.name}`,
    delta: mansionDelta,
    reason: mansion28.meaning,
  });

  // Factor D: Cát Tinh & Hung Tinh
  if (auspiciousStars.length > 0) {
    const catDelta = Math.min(10, auspiciousStars.length * 3);
    rawScore += catDelta;
    breakdown.push({
      label: `Cát tinh hội tụ (${auspiciousStars.length} sao)`,
      delta: catDelta,
      reason: auspiciousStars.join(', '),
    });
  }
  if (inauspiciousStars.length > 0) {
    const hungDelta = -Math.min(26, inauspiciousStars.length * 10);
    rawScore += hungDelta;
    breakdown.push({
      label: `Ngày kỵ / Hung tinh (${inauspiciousStars.length} yếu tố)`,
      delta: hungDelta,
      reason: inauspiciousStars.join(', '),
    });
  }

  // Factor E: Personal compatibility with active Natal Chart
  const hasOwnerBranch = typeof params.ownerYearBranchIdx === 'number';
  const normOwnerBranch = hasOwnerBranch ? (((params.ownerYearBranchIdx as number) % 12) + 12) % 12 : -1;
  const clashesWithOwnerYearBranch = hasOwnerBranch && (bazi.day.branchIdx + 6) % 12 === normOwnerBranch;
  const isLucHop = hasOwnerBranch && LUC_HOP_PAIRS[bazi.day.branchIdx] === normOwnerBranch;
  const isTamHop =
    hasOwnerBranch &&
    bazi.day.branchIdx !== normOwnerBranch &&
    bazi.day.branchIdx % 4 === normOwnerBranch % 4;
  const isTuongHai = hasOwnerBranch && TUONG_HAI_PAIRS[bazi.day.branchIdx] === normOwnerBranch;

  let ownerClashNote = 'Chưa chọn hồ sơ lá số để đối chiếu cá nhân hóa.';
  if (hasOwnerBranch) {
    if (clashesWithOwnerYearBranch) {
      rawScore -= 16;
      ownerClashNote = `Chi ngày (${bazi.day.branch}) Lục Xung trực diện với tuổi mệnh chủ (${BRANCHES[normOwnerBranch]}) — nên thận trọng việc trọng đại.`;
      breakdown.push({ label: 'Lục Xung tuổi mệnh chủ', delta: -16, reason: ownerClashNote });
    } else if (isLucHop) {
      rawScore += 9;
      ownerClashNote = `Chi ngày (${bazi.day.branch}) Lục Hợp với tuổi mệnh chủ (${BRANCHES[normOwnerBranch]}) — rất dễ gặp quý nhân thuận việc.`;
      breakdown.push({ label: 'Lục Hợp tuổi mệnh chủ', delta: 9, reason: ownerClashNote });
    } else if (isTamHop) {
      rawScore += 7;
      ownerClashNote = `Chi ngày (${bazi.day.branch}) Tam Hợp với tuổi mệnh chủ (${BRANCHES[normOwnerBranch]}) — đồng khí thuận lợi.`;
      breakdown.push({ label: 'Tam Hợp tuổi mệnh chủ', delta: 7, reason: ownerClashNote });
    } else if (isTuongHai) {
      rawScore -= 6;
      ownerClashNote = `Chi ngày (${bazi.day.branch}) hơi Tương Hại nhẹ với tuổi (${BRANCHES[normOwnerBranch]}) — nên kiểm tra kỹ chi tiết thỏa thuận.`;
      breakdown.push({ label: 'Tương Hại nhẹ với tuổi', delta: -6, reason: ownerClashNote });
    } else {
      rawScore += 2;
      ownerClashNote = `Chi ngày (${bazi.day.branch}) bình hòa, không xung khắc với tuổi mệnh chủ (${BRANCHES[normOwnerBranch]}).`;
      breakdown.push({ label: 'Địa Chi bình hòa với tuổi', delta: 2, reason: ownerClashNote });
    }
  }

  if (params.ownerElement) {
    const elComp = compareElements(bazi.day.napAm.element, params.ownerElement);
    rawScore += elComp.delta;
    breakdown.push({
      label: `Ngũ Hành Nạp Âm (${bazi.day.napAm.name})`,
      delta: elComp.delta,
      reason: elComp.label,
    });
  }

  const score = Math.max(8, Math.min(98, Math.round(rawScore)));
  const { tier: scoreTier, summary: scoreSummary } = resolveScoreTier(score);

  let qualitativeFit: TrachNhatEvaluation['qualitativeFit'] = 'Trung tính · Phụ thuộc điều kiện';
  if (score >= 65 && !clashesWithOwnerYearBranch && !isAvoidOfficer) {
    qualitativeFit = 'Thuận theo quy ước truyền thống';
  } else if (score < 45 || clashesWithOwnerYearBranch || isAvoidOfficer) {
    qualitativeFit = 'Nên cân nhắc tránh theo truyền thống';
  }

  // 6. Full 12 Can Chi Hours with per-hour % score
  const hoangDaoIndices = HOANG_DAO_BY_DAY_BRANCH_MOD6[bazi.day.branchIdx % 6];
  const hoangDaoSet = new Set(hoangDaoIndices);
  const hoangDaoHours = hoangDaoIndices.map((idx) => ({
    branch: BRANCHES[idx],
    rangeLabel: CANH_GIO_LIST[idx].rangeLabel,
  }));

  const allHours: TrachNhatHourSlot[] = CANH_GIO_LIST.map((cg) => {
    const isHD = hoangDaoSet.has(cg.branchIdx);
    const clashesOwnerHour = hasOwnerBranch && (cg.branchIdx + 6) % 12 === normOwnerBranch;
    const harmonizesOwnerHour =
      hasOwnerBranch &&
      (LUC_HOP_PAIRS[cg.branchIdx] === normOwnerBranch ||
        (cg.branchIdx !== normOwnerBranch && cg.branchIdx % 4 === normOwnerBranch % 4));
    const hourRaw =
      Math.round(score * 0.45) +
      (isHD ? 44 : 18) +
      (harmonizesOwnerHour ? 7 : 0) -
      (clashesOwnerHour ? 12 : 0) +
      (cg.branchIdx >= 3 && cg.branchIdx <= 8 ? 3 : 0); // daytime practical bonus
    const hourScore = Math.max(15, Math.min(98, hourRaw));
    const starOffset = (cg.branchIdx - hoangDaoIndices[0] + 12) % 12;
    const starLabel = isHD ? TWELVE_DAY_STARS[starOffset % 12].name : 'Hắc Đạo';
    const isGoldenHour = isHD && hourScore >= 75;
    const suggestedUse = isGoldenHour
      ? `Khung giờ vàng cho ${purposeCfg.shortLabel.toLowerCase()}, gặp gỡ & ký kết`
      : isHD
        ? 'Giờ Hoàng Đạo thuận lợi giao tiếp và xử lý công việc quan trọng'
        : clashesOwnerHour
          ? 'Giờ xung tuổi mệnh chủ — nên ưu tiên nghỉ ngơi hoặc việc nội bộ'
          : 'Hợp xử lý việc thường nhật, rà soát kế hoạch';

    return {
      branchIdx: cg.branchIdx,
      branch: cg.branch,
      rangeLabel: cg.rangeLabel,
      isHoangDao: isHD,
      starLabel,
      score: hourScore,
      isGoldenHour,
      suggestedUse,
    };
  });

  // 7. Concrete Suitable & Avoid task lists
  const suitableTasks = [...officer.goodFor];
  if (score >= 70 && !suitableTasks.some((t) => t.includes(purposeCfg.shortLabel))) {
    suitableTasks.unshift(`${purposeCfg.shortLabel} (Phù hợp cao)`);
  }
  const avoidTasks = [...officer.avoidFor];
  if (inauspiciousStars.length > 0 && !avoidTasks.some((t) => t.includes('Khởi công'))) {
    avoidTasks.unshift('Khởi sự đại sự thiếu chuẩn bị dự phòng');
  }
  if (clashesWithOwnerYearBranch) {
    avoidTasks.unshift('Quyết định tài chính/hợp đồng lớn gấp gáp (ngày xung tuổi)');
  }

  const dirs = DIRECTIONS_BY_DAY_STEM[bazi.day.stemIdx] ?? DIRECTIONS_BY_DAY_STEM[0];
  const colorElement = params.ownerElement ?? bazi.day.napAm.element;

  return {
    solarDate: { day: params.day, month: params.month, year: params.year },
    lunarDate,
    solarTerm: bazi.currentSolarTerm,
    dayPillar: bazi.day,
    monthPillar: bazi.month,
    officer,
    purpose: params.purpose,
    purposeLabel: purposeCfg.label,
    score,
    scoreTier,
    scoreSummary,
    scoreBreakdown: breakdown,
    dayStar,
    mansion28,
    auspiciousStars,
    inauspiciousStars,
    suitableTasks: suitableTasks.slice(0, 5),
    avoidTasks: avoidTasks.slice(0, 4),
    hyThanDirection: dirs.hyThan,
    taiThanDirection: dirs.taiThan,
    luckyColors: ELEMENT_COLORS[colorElement],
    luckyNumbers: ELEMENT_NUMBERS[colorElement],
    qualitativeFit,
    clashesWithOwnerYearBranch,
    ownerClashNote,
    hoangDaoHours,
    allHours,
    rulesApplied: [
      `RULE_HOANG_DAO: ${dayStar.name} (${dayStar.isHoangDao ? 'Hoàng Đạo' : 'Hắc Đạo'})`,
      `RULE_THAP_NHI_KIEN_TRU: Nguyệt Kiến ${bazi.month.branch} + Chi ngày ${bazi.day.branch} → Trực ${officer.name}`,
      `RULE_28_TU: Sao ${mansion28.name}`,
      `RULE_GIO_HOANG_DAO: Bảng Thanh Long Hoàng Đạo theo Chi ngày ${bazi.day.branch}`,
      ...(hasOwnerBranch ? ['RULE_PERSONAL_HARMONY_MENH_CHU'] : []),
    ],
    practicalReminder:
      'Chỉ số % tổng hợp minh bạch các quy ước Trạch Nhật cổ truyền kết hợp lá số cá nhân. Luôn ưu tiên thời hạn pháp lý, điều kiện thời tiết, sức khỏe và sự thuận tiện thực tế của các bên.',
  };
}

export interface MonthlyDaySummary {
  day: number;
  month: number;
  year: number;
  weekday: number; // 0=Sun..6=Sat
  lunarDay: number;
  lunarMonth: number;
  score: number;
  scoreTier: ScoreTier;
  isHoangDao: boolean;
  officerName: string;
  dayCanChi: string;
}

export function evaluateTrachNhatMonth(params: {
  year: number;
  month: number;
  purpose: ElectionalPurpose;
  ownerYearBranchIdx?: number;
  ownerElement?: FiveElement;
}): {
  days: MonthlyDaySummary[];
  topBestDays: MonthlyDaySummary[];
} {
  const daysInMonth = new Date(params.year, params.month, 0).getDate();
  const days: MonthlyDaySummary[] = [];

  for (let d = 1; d <= daysInMonth; d++) {
    const ev = evaluateTrachNhatDay({
      year: params.year,
      month: params.month,
      day: d,
      purpose: params.purpose,
      ownerYearBranchIdx: params.ownerYearBranchIdx,
      ownerElement: params.ownerElement,
    });
    days.push({
      day: d,
      month: params.month,
      year: params.year,
      weekday: new Date(params.year, params.month - 1, d).getDay(),
      lunarDay: ev.lunarDate.day,
      lunarMonth: ev.lunarDate.month,
      score: ev.score,
      scoreTier: ev.scoreTier,
      isHoangDao: ev.dayStar.isHoangDao,
      officerName: ev.officer.name,
      dayCanChi: ev.dayPillar.label,
    });
  }

  const topBestDays = [...days]
    .sort((a, b) => b.score - a.score || a.day - b.day)
    .slice(0, 6);

  return { days, topBestDays };
}

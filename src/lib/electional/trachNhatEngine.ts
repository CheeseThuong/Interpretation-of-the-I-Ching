/**
 * Trạch Nhật — Transparent Traditional Electional Calendar Engine (V3 Section 21).
 *
 * Computes strictly documented traditional indicators:
 * - Solar & Lunar date, Sexagenary Day Pillar (Can Chi ngày), Exact Solar Term (Tiết khí)
 * - Thập Nhị Kiến Trừ (12 Day Officers: Kiến, Trừ, Mãn, Bình, Định, Chấp, Phá, Nguy, Thành, Thu, Khai, Bế)
 *   computed deterministically from `(dayBranchIdx - solarMonthBranchIdx + 12) % 12`
 * - Giờ Hoàng Đạo (6 auspicious 2-hour slots by canonical Thanh Long table)
 * - Optional Birth-Year Branch clash check (Lục Xung với tuổi mệnh chủ)
 *
 * Strictly NO arbitrary "good/bad numeric score" (e.g. 88/100). Clearly distinguishes
 * traditional electional conventions from real-world legal, safety, and scheduling constraints.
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
} from '../calendar';

export type ElectionalPurpose =
  | 'khai_truong'
  | 'ky_ket'
  | 'nhap_trach'
  | 'xuat_hanh'
  | 'cuoi_hoi'
  | 'khoi_cong';

export const ELECTIONAL_PURPOSES: Record<
  ElectionalPurpose,
  { label: string; preferredOfficers: string[]; avoidOfficers: string[] }
> = {
  khai_truong: {
    label: 'Khai trương · Mở cửa hàng / Dự án',
    preferredOfficers: ['Khai', 'Thành', 'Mãn', 'Định'],
    avoidOfficers: ['Phá', 'Nguy', 'Bế'],
  },
  ky_ket: {
    label: 'Ký kết · Giao dịch · Thỏa thuận',
    preferredOfficers: ['Thành', 'Định', 'Khai', 'Mãn'],
    avoidOfficers: ['Phá', 'Bế'],
  },
  nhap_trach: {
    label: 'Nhập trạch · Chuyển nơi ở',
    preferredOfficers: ['Định', 'Thành', 'Mãn', 'Khai'],
    avoidOfficers: ['Phá', 'Nguy', 'Bế'],
  },
  xuat_hanh: {
    label: 'Xuất hành · Công tác xa',
    preferredOfficers: ['Khai', 'Trừ', 'Thành', 'Bình'],
    avoidOfficers: ['Phá', 'Bế'],
  },
  cuoi_hoi: {
    label: 'Cưới hỏi · Đính ước',
    preferredOfficers: ['Thành', 'Định', 'Mãn', 'Khai'],
    avoidOfficers: ['Phá', 'Nguy', 'Bế', 'Chấp'],
  },
  khoi_cong: {
    label: 'Khởi công · Bắt đầu công trình',
    preferredOfficers: ['Định', 'Thành', 'Khai', 'Trừ'],
    avoidOfficers: ['Phá', 'Nguy', 'Bế'],
  },
};

export interface DayOfficerInfo {
  index: number;
  name: string;
  meaning: string;
  traditionalUsage: string;
}

/** 12 Trực (Thập Nhị Kiến Trừ — Hiệp Kỷ Biện Phương Thư convention). */
export const TWELVE_OFFICERS: readonly DayOfficerInfo[] = [
  { index: 0, name: 'Kiến', meaning: 'Khởi đầu, kiến lập', traditionalUsage: 'Phù hợp khởi sự nhẹ, gặp gỡ; thường tránh động thổ lớn.' },
  { index: 1, name: 'Trừ', meaning: 'Trừ khử cũ, thanh lọc', traditionalUsage: 'Phù hợp dọn dẹp, điều chỉnh, xuất hành, kết thúc việc tồn đọng.' },
  { index: 2, name: 'Mãn', meaning: 'Đầy đủ, viên mãn', traditionalUsage: 'Phù hợp khai trương, giao dịch, cưới hỏi, tổng kết.' },
  { index: 3, name: 'Bình', meaning: 'Bình ổn, cân bằng', traditionalUsage: 'Phù hợp việc thường nhật, sửa chữa, xuất hành ôn hòa.' },
  { index: 4, name: 'Định', meaning: 'An định, xác lập', traditionalUsage: 'Phù hợp ký kết, đính ước, nhập trạch, lập kế hoạch dài hạn.' },
  { index: 5, name: 'Chấp', meaning: 'Nắm giữ, duy trì', traditionalUsage: 'Phù hợp duy trì trật tự, kiểm kê; thường tránh khởi việc quá mới.' },
  { index: 6, name: 'Phá', meaning: 'Phá bỏ, xung phá Nguyệt Kiến', traditionalUsage: 'Ngày Nguyệt Phá — truyền thống thường tránh đại sự, chỉ hợp tháo dỡ/sửa bỏ.' },
  { index: 7, name: 'Nguy', meaning: 'Cao hiểm, cần thận trọng', traditionalUsage: 'Truyền thống khuyên thận trọng, ưu tiên việc nhẹ và kiểm soát an toàn.' },
  { index: 8, name: 'Thành', meaning: 'Thành tựu, hoàn tất', traditionalUsage: 'Một trong các trực thuận lợi nhất cho khai trương, ký kết, nhập trạch, cưới hỏi.' },
  { index: 9, name: 'Thu', meaning: 'Thu hoạch, gom góp', traditionalUsage: 'Phù hợp thu hồi công nợ, nhập kho, tổng kết; ít dùng cho khởi sự lớn.' },
  { index: 10, name: 'Khai', meaning: 'Mở mang, thông suốt', traditionalUsage: 'Rất hợp khai trương, xuất hành, khởi công, bắt đầu dự án mới.' },
  { index: 11, name: 'Bế', meaning: 'Đóng lại, thu liễm', traditionalUsage: 'Truyền thống khuyên hạn chế khởi sự mới; phù hợp đóng sổ, bảo trì, nghỉ ngơi.' },
];

/**
 * Canonical Giờ Hoàng Đạo (6 auspicious branches per Day Branch pair — Thanh Long Hoàng Đạo):
 * Tý/Ngọ -> Tý, Sửu, Mão, Ngọ, Thân, Dậu
 * Sửu/Mùi -> Dần, Mão, Tỵ, Thân, Tuất, Hợi
 * Dần/Thân -> Tý, Sửu, Thìn, Tỵ, Mùi, Tuất
 * Mão/Dậu -> Tý, Dần, Mão, Ngọ, Mùi, Dậu
 * Thìn/Tuất -> Dần, Thìn, Tỵ, Thân, Dậu, Hợi
 * Tỵ/Hợi -> Sửu, Thìn, Ngọ, Mùi, Tuất, Hợi
 */
const HOANG_DAO_BY_DAY_BRANCH_MOD6: readonly (readonly number[])[] = [
  [0, 1, 3, 6, 8, 9],
  [2, 3, 5, 8, 10, 11],
  [0, 1, 4, 5, 7, 10],
  [0, 2, 3, 6, 7, 9],
  [2, 4, 5, 8, 9, 11],
  [1, 4, 6, 7, 10, 11],
];

export interface TrachNhatEvaluation {
  solarDate: { day: number; month: number; year: number };
  lunarDate: LunarDate;
  solarTerm: string;
  dayPillar: SexagenaryPillar;
  monthPillar: SexagenaryPillar;
  officer: DayOfficerInfo;
  purpose: ElectionalPurpose;
  purposeLabel: string;
  qualitativeFit: 'Thuận theo quy ước truyền thống' | 'Trung tính · Phụ thuộc điều kiện' | 'Nên cân nhắc tránh theo truyền thống';
  clashesWithOwnerYearBranch: boolean;
  ownerClashNote: string;
  hoangDaoHours: Array<{ branch: BranchName; rangeLabel: string }>;
  rulesApplied: string[];
  practicalReminder: string;
}

export function evaluateTrachNhatDay(params: {
  year: number;
  month: number;
  day: number;
  purpose: ElectionalPurpose;
  ownerYearBranchIdx?: number;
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

  // Thập Nhị Kiến Trừ: Trực Kiến khi Chi ngày trùng Chi tháng tiết khí (Nguyệt Kiến)
  const officerIdx = (bazi.day.branchIdx - bazi.month.branchIdx + 12) % 12;
  const officer = TWELVE_OFFICERS[officerIdx];

  const purposeCfg = ELECTIONAL_PURPOSES[params.purpose];
  const clashesWithOwnerYearBranch =
    typeof params.ownerYearBranchIdx === 'number' &&
    (bazi.day.branchIdx + 6) % 12 === ((params.ownerYearBranchIdx % 12) + 12) % 12;

  let qualitativeFit: TrachNhatEvaluation['qualitativeFit'] = 'Trung tính · Phụ thuộc điều kiện';
  if (clashesWithOwnerYearBranch || purposeCfg.avoidOfficers.includes(officer.name)) {
    qualitativeFit = 'Nên cân nhắc tránh theo truyền thống';
  } else if (purposeCfg.preferredOfficers.includes(officer.name)) {
    qualitativeFit = 'Thuận theo quy ước truyền thống';
  }

  const hoangDaoIndices = HOANG_DAO_BY_DAY_BRANCH_MOD6[bazi.day.branchIdx % 6];
  const hoangDaoHours = hoangDaoIndices.map((idx) => ({
    branch: BRANCHES[idx],
    rangeLabel: CANH_GIO_LIST[idx].rangeLabel,
  }));

  const ownerClashNote =
    typeof params.ownerYearBranchIdx !== 'number'
      ? 'Chưa chọn tuổi mệnh chủ để kiểm tra Lục Xung.'
      : clashesWithOwnerYearBranch
        ? `Chi ngày (${bazi.day.branch}) Lục Xung với Chi năm sinh mệnh chủ (${BRANCHES[params.ownerYearBranchIdx]}).`
        : `Chi ngày (${bazi.day.branch}) không Lục Xung trực diện với Chi năm sinh (${BRANCHES[params.ownerYearBranchIdx]}).`;

  return {
    solarDate: { day: params.day, month: params.month, year: params.year },
    lunarDate,
    solarTerm: bazi.currentSolarTerm,
    dayPillar: bazi.day,
    monthPillar: bazi.month,
    officer,
    purpose: params.purpose,
    purposeLabel: purposeCfg.label,
    qualitativeFit,
    clashesWithOwnerYearBranch,
    ownerClashNote,
    hoangDaoHours,
    rulesApplied: [
      `RULE_THAP_NHI_KIEN_TRU: Nguyệt Kiến ${bazi.month.branch} + Chi ngày ${bazi.day.branch} → Trực ${officer.name}`,
      `RULE_GIO_HOANG_DAO: Bảng Thanh Long Hoàng Đạo theo Chi ngày ${bazi.day.branch}`,
      ...(typeof params.ownerYearBranchIdx === 'number' ? ['RULE_LUC_XUNG_MENH_CHU'] : []),
    ],
    practicalReminder:
      'Trạch Nhật mang giá trị tham khảo văn hóa truyền thống. Luôn ưu tiên thời hạn pháp lý, điều kiện thời tiết, an toàn, sức khỏe và sự thuận tiện thực tế của các bên tham gia.',
  };
}


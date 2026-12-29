/**
 * Deep ZiWei Pre-Computation Engine — 5 Deterministic Analytical Layers (Single Source of Truth).
 *
 * Pre-computes 100% of structural & temporal evidence from the canonical natal chart so
 * the interpretation layer NEVER guesses star brightness, fabricates stars, or misses
 * causal relationships across palaces, annual stars, and flying transformations:
 *
 * 1. `palaceElementDynamics` — Ngũ hành Địa Chi cung ↔ Chính tinh & Sát tinh lớn (thông quan / sinh phù).
 * 2. `palaceContext`         — Chi tiết 12 cung: Chính tinh (độ sáng thực tế), Phụ tinh phân nhóm,
 *                              Vòng Tràng Sinh 12 đất, Tuần/Triệt, Tam Hợp/Xung Chiếu/Nhị Hợp/Giáp Cung,
 *                              sao lưu năm xem & Vai trò mở rộng 12 cung (`extendedRoles`).
 * 3. `doubleStarResonances`  — Hệ thống 20 sao lưu năm xem & phát hiện Song Tinh trùng phùng.
 * 4. `flyingStarsByPalace`   — Ma trận Phi Tinh Tứ Hóa (Lộc/Quyền/Khoa/Kỵ) & Tự Hóa theo Can từng cung.
 * 5. `annualDomainPacks`     — 4 gói ngữ cảnh độc lập cho 4 trụ cột vận hạn năm
 *                              (Sự nghiệp, Tài chính, Tình cảm, Gia đạo & Điền trạch).
 */

import { BRANCHES, type BranchName, type StemName } from '../calendar/index.js';
import type { FiveElement } from '../../types/index.js';
import { KHOI_VIET_TABLES, getTuHoaForStem } from './config.js';
import { LOC_TON_BY_STEM, TRANSFORMATION_TYPES } from './constants.js';
import {
  getFlankingBranches,
  getOppositeBranch,
  getSixHarmonyBranch,
  getTrineBranches,
} from './relationships.js';
import { computeTieuHanBranch } from './temporalEngine.js';
import {
  PALACE_DOMAIN_LENS,
  buildPalaceAllowedStars,
  formatMajorStarEntries,
  formatStarWithBrightness,
  getBodyPalaceFocus,
  type BodyPalaceFocusMeta,
  type PalaceDomainLens,
} from './formattingAndAllowlist.js';
import type {
  MajorPeriodInfo,
  PalaceData,
  PalaceKey,
  StarBrightness,
  TransformationType,
  ZiWeiChart,
} from './types.js';

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

/* ============================================================================
   STATIC REFERENCE TABLES (ELEMENT RELATIONS, EXTENDED ROLES, TRÀNG SINH, ANNUAL STARS)
============================================================================ */

const ELEMENT_GENERATES: Record<FiveElement, FiveElement> = {
  Mộc: 'Hỏa',
  Hỏa: 'Thổ',
  Thổ: 'Kim',
  Kim: 'Thủy',
  Thủy: 'Mộc',
};

const ELEMENT_CONTROLS: Record<FiveElement, FiveElement> = {
  Mộc: 'Thổ',
  Thổ: 'Thủy',
  Thủy: 'Hỏa',
  Hỏa: 'Kim',
  Kim: 'Mộc',
};

export const BRIGHTNESS_FULL_LABELS: Record<Exclude<StarBrightness, null>, string> = {
  M: 'Miếu địa',
  V: 'Vượng địa',
  Đ: 'Đắc địa',
  B: 'Bình hòa',
  H: 'Hãm địa',
};

const MAJOR_MALEFIC_TRACKED = new Set([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
  'Thiên Hình',
  'Bạch Hổ',
  'Kiếp Sát',
]);

const AUSPICIOUS_RESCUE_STARS = new Set([
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
  'Thiên Khôi',
  'Thiên Việt',
  'Lộc Tồn',
  'Hóa Lộc',
  'Hóa Quyền',
  'Hóa Khoa',
  'Thiên Giải',
  'Địa Giải',
  'Giải Thần',
  'Hỷ Thần',
  'Ân Quang',
  'Thiên Quý',
  'Thiên Quan',
  'Thiên Phúc',
  'Thiên Đức',
  'Nguyệt Đức',
  'Phúc Đức',
  'Long Đức',
  'Thanh Long',
  'Bác Sĩ',
  'Quốc Ấn',
  'Đường Phù',
  'Tam Thai',
  'Bát Tọa',
  'Thai Phụ',
  'Phong Cáo',
  'Long Trì',
  'Phượng Các',
  'Thiên Tài',
  'Thiên Thọ',
  'Thiếu Dương',
  'Thiếu Âm',
  'Thiên Y',
  'Tấu Thư',
  'Lực Sĩ',
  'Tướng Quân',
  'Thiên Trù',
]);

const ROMANCE_MOBILITY_STARS = new Set([
  'Đào Hoa',
  'Hồng Loan',
  'Thiên Hỷ',
  'Thiên Riêu',
  'Hoa Cái',
  'Thiên Mã',
  'Thanh Long',
]);

const MALEFIC_CHALLENGING_STARS = new Set([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
  'Hóa Kỵ',
  'Thiên Hình',
  'Thiên Riêu',
  'Bạch Hổ',
  'Tang Môn',
  'Thiên Khốc',
  'Thiên Hư',
  'Tuế Phá',
  'Đại Hao',
  'Tiểu Hao',
  'Cô Thần',
  'Quả Tú',
  'Kiếp Sát',
  'Phá Toái',
  'Phi Liêm',
  'Phục Binh',
  'Quan Phù',
  'Quan Phủ',
  'Tử Phù',
  'Bệnh Phù',
  'Trực Phù',
  'Điếu Khách',
  'Thiên Không',
  'Lưu Hà',
  'Thiên La',
  'Địa Võng',
  'Thiên Thương',
  'Thiên Sứ',
  'Đẩu Quân',
  'Thái Tuế',
]);

export interface PalaceExtendedRoleMeta {
  palaceKey: PalaceKey;
  primaryRole: string;
  secondaryRoles: string[];
  shortRole: string;
  practicalFocus: string;
}

export const PALACE_EXTENDED_ROLES: Record<PalaceKey, PalaceExtendedRoleMeta> = {
  menh: {
    palaceKey: 'menh',
    primaryRole: 'Bản ngã cốt lõi, khí chất, tư duy chủ đạo và bản lĩnh hành động',
    secondaryRoles: [
      'Phong thái biểu đạt bên ngoài đối chiếu với nội lực bên trong',
      'Trục tiếp nhận ảnh hưởng từ Tài Bạch – Quan Lộc – Thiên Di',
    ],
    shortRole: 'Bản ngã, khí chất & nội lực tự thân',
    practicalFocus: 'Tính cách bộc lộ, điểm mạnh tự nhiên, điểm dễ hụt hơi và cách rèn bản lĩnh',
  },
  huynh_de: {
    palaceKey: 'huynh_de',
    primaryRole: 'Anh chị em ruột thịt và đồng nghiệp/cộng sự ngang hàng',
    secondaryRoles: [
      'Điền Tài chi khố — kho chứa tiền mặt, tài sản lưu động và năng lực tích lũy thực tế',
      'Cung Giáp kề trực tiếp nâng đỡ hoặc gây áp lực cho cung Mệnh và Phu Thê',
    ],
    shortRole: 'Điền Tài chi khố (tích lũy tiền mặt, tài sản lưu động) & anh em/đồng nghiệp ngang hàng',
    practicalFocus: 'Khả năng giữ tiền mặt thực tế, mức thanh khoản và quan hệ anh em – cộng sự thân cận',
  },
  phu_the: {
    palaceKey: 'phu_the',
    primaryRole: 'Người phối ngẫu, đời sống hôn nhân và tiêu chuẩn chọn bạn đời',
    secondaryRoles: [
      'Cung đối xung Quan Lộc — phản ánh nhịp cân bằng giữa sự nghiệp và gia đình',
      'Khuôn mẫu hợp tác sâu sắc và cam kết gắn bó dài hạn',
    ],
    shortRole: 'Phối ngẫu, đời sống hôn nhân & đối tác gắn bó dài hạn',
    practicalFocus: 'Chân dung người phối ngẫu, cơ duyên gặp gỡ, hòa hợp hay va chạm với cung Mệnh',
  },
  tu_tuc: {
    palaceKey: 'tu_tuc',
    primaryRole: 'Con cái, thế hệ kế thừa và năng lực nuôi dưỡng – dẫn dắt hậu bối',
    secondaryRoles: [
      'Cung đào hoa & giao tế thứ cấp (sức hút cảm xúc, đời sống tình cảm ngoài hôn nhân)',
      'Hợp tác đầu tư, hùn hạp kinh doanh và các dự án ươm mầm sáng tạo',
    ],
    shortRole: 'Con cái, đào hoa & giao tế thứ cấp / hợp tác đầu tư',
    practicalFocus: 'Đời sống con cái, duyên giao tế thứ cấp và mức độ an toàn khi hùn hạp đầu tư',
  },
  tai_bach: {
    palaceKey: 'tai_bach',
    primaryRole: 'Dòng tiền lưu thông, năng lực kiếm tiền và kỷ luật quản trị tài chính',
    secondaryRoles: [
      'Cung phản ánh cách dùng tiền trong thực tế (đối xung Phúc Đức — nguồn sinh tài)',
      'Mức độ ổn định hay biến động của thu nhập chủ động và thứ cấp',
    ],
    shortRole: 'Dòng tiền, năng lực kiếm tiền & kỷ luật tài chính',
    practicalFocus: 'Nguồn thu chính – phụ, thói quen chi tiêu và khả năng tránh thất thoát dòng tiền',
  },
  tat_ach: {
    palaceKey: 'tat_ach',
    primaryRole: 'Sức khỏe thể chất, cơ địa dễ quá tải và khả năng hồi phục (không thay y khoa)',
    secondaryRoles: [
      'Đời sống nội tâm riêng tư, thế giới cảm xúc kín đáo và áp lực âm thầm khó bộc lộ',
      'Cung tam hợp Điền Trạch – Huynh Đệ (ảnh hưởng trực tiếp nền nếp sinh hoạt gia đạo)',
    ],
    shortRole: 'Sức khỏe thể chất & đời sống nội tâm riêng tư',
    practicalFocus: 'Nhịp dưỡng sinh, giải tỏa căng thẳng nội tâm kín đáo và phòng ngừa kiệt sức',
  },
  thien_di: {
    palaceKey: 'thien_di',
    primaryRole: 'Môi trường xã hội bên ngoài, xuất hành và cơ hội lập nghiệp xa',
    secondaryRoles: [
      'Hình ảnh công chúng, ấn tượng đầu tiên và không gian phát triển sự nghiệp bên ngoài',
      'Đối cung của Mệnh — bơm năng lượng trực tiếp cho Mệnh (nhất là khi Mệnh Vô Chính Diệu)',
    ],
    shortRole: 'Môi trường xã hội bên ngoài, dịch chuyển & hình ảnh công chúng',
    practicalFocus: 'Thích nghi môi trường mới, cơ hội đi xa/công tác và độ thuận lợi giao tế xã hội',
  },
  no_boc: {
    palaceKey: 'no_boc',
    primaryRole: 'Bạn bè, đối tác, cấp dưới, nhân sự hỗ trợ và tệp khách hàng',
    secondaryRoles: [
      'Đối cung Huynh Đệ — phản ánh tác động của người ngoài lên kho tiền mặt và tài sản lưu động',
      'Chất lượng mạng lưới hỗ trợ nghề nghiệp và rủi ro tín nhiệm khi hợp tác',
    ],
    shortRole: 'Bạn bè, đối tác, cấp dưới & khách hàng',
    practicalFocus: 'Chọn cộng sự/đối tác tin cậy, quản trị nhân sự và giữ ranh giới tiền bạc minh bạch',
  },
  quan_loc: {
    palaceKey: 'quan_loc',
    primaryRole: 'Sự nghiệp, chuyên môn, phong cách làm việc và uy tín nghề nghiệp',
    secondaryRoles: [
      'Môi trường tổ chức, cơ hội thăng tiến và cách thức triển khai công việc thực chiến',
      'Tam hợp Mệnh – Tài Bạch — chuyển hóa năng lực thành thu nhập và vị thế',
    ],
    shortRole: 'Sự nghiệp, chuyên môn & uy tín công việc',
    practicalFocus: 'Nhóm ngành nghề phù hợp, phong cách điều hành và chu kỳ bứt phá sự nghiệp',
  },
  dien_trach: {
    palaceKey: 'dien_trach',
    primaryRole: 'Nhà cửa, bất động sản, tài sản tích lũy cố định và bầu không khí gia đạo',
    secondaryRoles: [
      'Tài khố lớn dài hạn (phối hợp Huynh Đệ là kho tiền mặt để tạo nền tảng giàu bền)',
      'Không gian làm việc, trụ sở hoặc môi trường sống ảnh hưởng trực tiếp tinh thần',
    ],
    shortRole: 'Nhà cửa, bất động sản, tích sản dài hạn & gia đạo',
    practicalFocus: 'Nơi ăn chốn ở, sự ấm êm trong mái ấm và chiến lược tích sản cố định an toàn',
  },
  phuc_duc: {
    palaceKey: 'phuc_duc',
    primaryRole: 'Nền tảng tinh thần, gia phong dòng tộc và khả năng giữ tâm an định',
    secondaryRoles: [
      'Nguồn sinh tài (đối cung Tài Bạch) — tư duy giá trị quyết định độ bền tài lộc',
      'Hậu thuẫn hôn nhân (tam hợp Phu Thê – Thiên Di) — độ ấm nội tâm nuôi dưỡng hạnh phúc lứa đôi',
    ],
    shortRole: 'Nền tảng tinh thần, gia phong, nguồn sinh tài & hậu thuẫn hôn nhân',
    practicalFocus: 'Chiều sâu tinh thần, phúc ấm gia đạo, nguồn nuôi dưỡng cả tài chính lẫn hôn nhân',
  },
  phu_mau: {
    palaceKey: 'phu_mau',
    primaryRole: 'Cha mẹ, trưởng bối, cấp trên trực tiếp và môi trường giáo dưỡng gốc',
    secondaryRoles: [
      'Cung Văn Thư — liên quan giấy tờ, hợp đồng, bằng cấp, pháp lý và quan hệ với cơ quan/lãnh đạo',
      'Ấn tượng sắc diện bên ngoài và nền tảng giáo dục ảnh hưởng đến tính cách',
    ],
    shortRole: 'Cha mẹ, trưởng bối, cấp trên & giấy tờ/pháp lý',
    practicalFocus: 'Quan hệ gia đình gốc, tương tác sếp/người dẫn dắt và sự minh bạch hồ sơ giấy tờ',
  },
};

export interface TrangSinhStageMeta {
  name: string;
  energyPhase: 'vượng' | 'trung_bình' | 'suy_tĩnh' | 'chuyển_giao';
  meaningVi: string;
  strongStarContrastVi: string;
}

export const TRANG_SINH_12_META: Record<string, TrangSinhStageMeta> = {
  'Tràng Sinh': {
    name: 'Tràng Sinh',
    energyPhase: 'vượng',
    meaningVi: 'Đất khởi sinh sung mãn, nguồn lực nảy nở liên tục, sức bật bền bỉ và giàu sinh khí phát triển.',
    strongStarContrastVi: 'Sao sáng gặp đất Tràng Sinh như cây gặp đất màu, tăng lực chế hóa sát tinh và dễ bền sức đường dài.',
  },
  'Mộc Dục': {
    name: 'Mộc Dục',
    energyPhase: 'chuyển_giao',
    meaningVi: 'Đất đổi mới, nhạy cảm thẩm mỹ và cảm xúc; dễ thu hút chú ý nhưng tâm lý lên xuống theo hoàn cảnh.',
    strongStarContrastVi: 'Sao mạnh gặp Mộc Dục dễ tăng tính phóng khoáng, đổi mới nhanh nhưng cần giữ kỷ luật để tránh phân tâm.',
  },
  'Quan Đới': {
    name: 'Quan Đới',
    energyPhase: 'vượng',
    meaningVi: 'Đất trưởng thành, định hình vị thế, có khát vọng khẳng định uy tín và năng lực tổ chức rõ rệt.',
    strongStarContrastVi: 'Sao mạnh gặp Quan Đới củng cố phong thái đĩnh đạc, thích hợp đảm nhận vai trò có trách nhiệm.',
  },
  'Lâm Quan': {
    name: 'Lâm Quan',
    energyPhase: 'vượng',
    meaningVi: 'Đất chín muồi năng lực thực thi, tự chủ cao, sẵn sàng gánh vác trọng trách và mở rộng quy mô.',
    strongStarContrastVi: 'Sao mạnh gặp đất Lâm Quan gia tăng mạnh mẽ lực chế hóa sát tinh và bản lĩnh điều hành thực tế.',
  },
  'Đế Vượng': {
    name: 'Đế Vượng',
    energyPhase: 'vượng',
    meaningVi: 'Đỉnh cao khí lực, tự tin, quyết đoán và sức chịu tải lớn; cần giữ sự khiêm nhường để tránh cực đoan.',
    strongStarContrastVi: 'Sao mạnh gặp Đế Vượng tạo nội lực dồi dào, chế ngự tốt sát tinh nhưng cần tiết chế cái tôi khi phối hợp.',
  },
  Suy: {
    name: 'Suy',
    energyPhase: 'suy_tĩnh',
    meaningVi: 'Đất năng lượng thu liễm, cần làm việc bằng chiến lược thông minh thay vì dốc sức dàn trải.',
    strongStarContrastVi: 'Tạo mâu thuẫn vỏ ngoài – nội lực: sao mạnh bề ngoài vẫn sắc sảo, quyết liệt nhưng bên trong dễ hụt hơi hoặc mệt ngầm nếu ôm đồm quá sức.',
  },
  'Bệnh': {
    name: 'Bệnh',
    energyPhase: 'suy_tĩnh',
    meaningVi: 'Đất nhạy cảm về thể lực, cảm xúc và nhịp nghỉ ngơi; nhắc nhở lắng nghe tín hiệu cơ thể và giảm áp lực thừa.',
    strongStarContrastVi: 'Tạo mâu thuẫn vỏ ngoài – nội lực: chính tinh mạnh khiến đương số tỏ ra cứng cỏi, tự gánh áp lực, nhưng thể lực và tinh thần bên dưới dễ quá tải âm thầm.',
  },
  'Tử': {
    name: 'Tử',
    energyPhase: 'suy_tĩnh',
    meaningVi: 'Đất tĩnh tại sâu sắc, thu năng lượng vào nội tâm; hợp nghiên cứu chuyên sâu, thận trọng và tránh bốc đồng.',
    strongStarContrastVi: 'Tạo mâu thuẫn vỏ ngoài – nội lực: bên ngoài có khí thế của sao mạnh nhưng bên trong trầm lắng, dễ suy tư kín đáo và chậm bật ra nếu thiếu ngoại lực kích hoạt.',
  },
  'Mộ': {
    name: 'Mộ',
    energyPhase: 'trung_bình',
    meaningVi: 'Đất kho tàng tích trữ âm thầm, giữ kín nguồn lực và kinh nghiệm; càng bền bỉ càng có hậu thuẫn chắc.',
    strongStarContrastVi: 'Sao mạnh gặp đất Mộ có xu hướng tích lũy sâu, ít phô trương, phát lực bền từ trung vận khi gặp kích hoạt.',
  },
  'Tuyệt': {
    name: 'Tuyệt',
    energyPhase: 'chuyển_giao',
    meaningVi: 'Đất chuyển giao giữa chu kỳ cũ và mới — năng lượng dễ chững lại nếu đứng yên nhưng bật sáng khi biết đổi mới đúng lúc.',
    strongStarContrastVi: 'Tạo mâu thuẫn vỏ ngoài – nội lực: bên ngoài vẫn mang sắc thái dứt khoát của sao mạnh nhưng dễ rơi vào cảm giác hụt đà hoặc phải tự tái tạo động lực từ bên trong.',
  },
  Thai: {
    name: 'Thai',
    energyPhase: 'trung_bình',
    meaningVi: 'Đất ấp ủ mầm ý tưởng và tiềm năng mới; giàu trực giác nhưng cần thời gian nuôi dưỡng trước khi kết quả rõ rệt.',
    strongStarContrastVi: 'Sao mạnh gặp đất Thai giàu ý tưởng tiên phong, hợp gieo hạt dài hạn và xây nền từng bước.',
  },
  'Dưỡng': {
    name: 'Dưỡng',
    energyPhase: 'trung_bình',
    meaningVi: 'Đất bồi đắp và nuôi dưỡng nền tảng; chăm chút đều đặn từng bước nhỏ sẽ tạo sức bật vững vàng về sau.',
    strongStarContrastVi: 'Sao mạnh gặp đất Dưỡng biết tích lũy kiên nhẫn, giảm bớt độ gay gắt để phát triển ổn định.',
  },
};

/** Lưu Văn Xương theo Thiên Can năm lưu (0=Giáp..9=Quý): Giáp Tỵ, Ất Ngọ, Bính/Mậu Thân, Đinh/Kỷ Dậu, Canh Hợi, Tân Tý, Nhâm Dần, Quý Mão. */
const LUU_VAN_XUONG_BY_STEM: readonly number[] = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3];
/** Lưu Văn Khúc theo Thiên Can năm lưu (0=Giáp..9=Quý): Giáp Dậu, Ất Thân, Bính/Mậu Ngọ, Đinh/Kỷ Tỵ, Canh Mão, Tân Dần, Nhâm Tý, Quý Hợi. */
const LUU_VAN_KHUC_BY_STEM: readonly number[] = [9, 8, 6, 5, 6, 5, 3, 2, 0, 11];

function getThienMaBranch(branchIdx: number): number {
  if (branchIdx === 8 || branchIdx === 0 || branchIdx === 4) return 2; // Thân-Tý-Thìn -> Dần
  if (branchIdx === 2 || branchIdx === 6 || branchIdx === 10) return 8; // Dần-Ngọ-Tuất -> Thân
  if (branchIdx === 5 || branchIdx === 9 || branchIdx === 1) return 11; // Tỵ-Dậu-Sửu -> Hợi
  return 5; // Hợi-Mão-Mùi -> Tỵ
}

function getDaoHoaBranch(branchIdx: number): number {
  if (branchIdx === 2 || branchIdx === 6 || branchIdx === 10) return 3; // Dần-Ngọ-Tuất -> Mão
  if (branchIdx === 8 || branchIdx === 0 || branchIdx === 4) return 9; // Thân-Tý-Thìn -> Dậu
  if (branchIdx === 5 || branchIdx === 9 || branchIdx === 1) return 6; // Tỵ-Dậu-Sửu -> Ngọ
  return 0; // Hợi-Mão-Mùi -> Tý
}

function getKiepSatBranch(branchIdx: number): number {
  if (branchIdx === 8 || branchIdx === 0 || branchIdx === 4) return 5; // Thân-Tý-Thìn -> Tỵ
  if (branchIdx === 11 || branchIdx === 3 || branchIdx === 7) return 8; // Hợi-Mão-Mùi -> Thân
  if (branchIdx === 2 || branchIdx === 6 || branchIdx === 10) return 11; // Dần-Ngọ-Tuất -> Hợi
  return 2; // Tỵ-Dậu-Sửu -> Dần
}

/* ============================================================================
   TYPES FOR THE 5 DEEP ANALYTICAL LAYERS
============================================================================ */

export type ElementRelationKind =
  | 'palace_generates_star'
  | 'star_generates_palace'
  | 'same_element'
  | 'palace_controls_star'
  | 'star_controls_palace';

export interface StarElementInteraction {
  starName: string;
  starRole: 'chinh_tinh' | 'sat_tinh';
  starElement: FiveElement;
  brightness: StarBrightness;
  relation: ElementRelationKind;
  relationLabel: string;
  effectNote: string;
}

export interface ElementConflictMediation {
  stars: [string, string];
  starElements: [FiveElement, FiveElement];
  palaceBranch: BranchName;
  palaceElement: FiveElement;
  mechanismLabel: string;
  explanationVi: string;
}

export interface MaleficElementFlag {
  starName: string;
  starElement: FiveElement;
  palaceBranch: BranchName;
  palaceElement: FiveElement;
  status: 'sinh_phu_dac_dia' | 'ty_hoa_tang_luc' | 'che_hoa_kiem_ham';
  label: string;
  explanationVi: string;
}

export interface PalaceElementDynamics {
  palaceKey: PalaceKey;
  palaceName: string;
  branch: BranchName;
  branchElement: FiveElement;
  starInteractions: StarElementInteraction[];
  conflictMediations: ElementConflictMediation[];
  maleficSupportFlags: MaleficElementFlag[];
  hasConflictMediation: boolean;
  hasMaleficElementBoost: boolean;
  summaryVi: string;
}

export interface AnnualStarPlacement {
  name: string;
  baseStarName: string;
  category: 'thai_tue_luu' | 'loc_ma_luu' | 'sat_luu' | 'cat_luu' | 'dao_hoa_luu' | 'tu_hoa_luu';
  polarity: 'cat' | 'hung' | 'trung_tinh';
  branchIdx: number;
  branch: BranchName;
  palaceKey: PalaceKey;
  palaceName: string;
  targetStarName?: string;
}

export interface PalaceRelationSummary {
  palaceKey: PalaceKey;
  palaceName: string;
  branch: BranchName;
  element: FiveElement;
  majorStars: string[];
  keyAuspicious: string[];
  keyMalefics: string[];
  hasTuan: boolean;
  hasTriet: boolean;
}

export interface PalaceExtendedContext {
  palaceKey: PalaceKey;
  palaceName: string;
  branchIdx: number;
  branch: BranchName;
  stem: StemName;
  element: FiveElement;
  isMenh: boolean;
  isThan: boolean;
  isBodyPalace: boolean;
  bodyPalaceFocus: BodyPalaceFocusMeta | null;
  domainLens: PalaceDomainLens;
  isVoChinhDieu: boolean;
  majorStars: Array<{
    name: string;
    element: FiveElement;
    brightness: StarBrightness;
    brightnessLabel: string;
    tuHoaNatal: TransformationType | null;
    tuHoaDecade: TransformationType | null;
    tuHoaAnnual: TransformationType | null;
  }>;
  borrowedMajorStars: Array<{
    name: string;
    element: FiveElement;
    brightness: StarBrightness;
    brightnessLabel: string;
    fromPalaceName: string;
    fromBranch: BranchName;
  }>;
  auxiliaryGroups: {
    auspiciousAndRescue: string[];
    maleficAndChallenging: string[];
    romanceAndMobility: string[];
  };
  /** Strict per-palace star allowlist (Bản cung + 2 Tam Hợp + 1 Xung Chiếu + 2 Giáp Cung + 1 Nhị Hợp + Sao lưu cụm cung) */
  allowedStars: string[];
  /** Strictly verified rescue stars present within allowedStars(P) */
  rescueStars: string[];
  /** Strictly verified pressure/malefic stars present within allowedStars(P) */
  pressureStars: string[];
  trangSinhStage: {
    name: string;
    energyPhase: 'vượng' | 'trung_bình' | 'suy_tĩnh' | 'chuyển_giao';
    meaningVi: string;
    contrastWarning: string | null;
  };
  hasTuan: boolean;
  hasTriet: boolean;
  tuanTrietNote: string | null;
  relations: {
    tamHop: [PalaceRelationSummary, PalaceRelationSummary];
    xungChieu: PalaceRelationSummary;
    nhiHop: PalaceRelationSummary;
    giapCung: [PalaceRelationSummary, PalaceRelationSummary];
    giapNotes: string[];
  };
  extendedRoles: PalaceExtendedRoleMeta;
  annualStarsAtPalace: string[];
}

export interface DoubleStarResonance {
  id: string;
  pairName: string;
  natalStar: string;
  annualStar: string;
  matchType: 'dong_cung' | 'tam_hop' | 'xung_chieu';
  matchTypeLabel: string;
  activatedPalaceKey: PalaceKey;
  activatedPalaceName: string;
  activatedBranch: BranchName;
  natalPalaceKey: PalaceKey;
  natalPalaceName: string;
  polarity: 'cat' | 'hung' | 'bien_dong';
  practicalMeaning: string;
  mitigationAdvice: string;
}

export interface FlyingStarArrow {
  transformation: TransformationType;
  starName: string;
  targetPalaceKey: PalaceKey;
  targetPalaceName: string;
  targetBranch: BranchName;
  targetExtendedRole: string;
  isSelfTransformation: boolean;
  selfTransformationKind: 'none' | 'tu_hoa_ban_cung' | 'tu_hoa_xuat_doi_cung';
  causalSummaryVi: string;
}

export interface MultiArrowTarget {
  targetPalaceKey: PalaceKey;
  targetPalaceName: string;
  targetBranch: BranchName;
  targetExtendedRole: string;
  transformations: TransformationType[];
  starNames: string[];
  arrows: FlyingStarArrow[];
  combinedPatternLabel: string;
  combinedCausalVi: string;
}

export interface PalaceFlyingStars {
  sourcePalaceKey: PalaceKey;
  sourcePalaceName: string;
  sourceBranch: BranchName;
  sourceStem: StemName;
  locTo: FlyingStarArrow;
  quyenTo: FlyingStarArrow;
  khoaTo: FlyingStarArrow;
  kyTo: FlyingStarArrow;
  /** Grouped targets when this source palace fires >= 2 Phi Tinh arrows into the same destination palace */
  multiArrowTargets: MultiArrowTarget[];
}

export type AnnualDomainKey = 'career' | 'finance' | 'love' | 'family';

export interface AnnualDomainPalaceSnapshot {
  palaceKey: PalaceKey;
  palaceName: string;
  branch: BranchName;
  stem: StemName;
  element: FiveElement;
  roleInDomain: string;
  majorStars: string[];
  auspiciousStars: string[];
  maleficStars: string[];
  trangSinh: string;
  hasTuan: boolean;
  hasTriet: boolean;
  annualStars: string[];
  elementHighlight: string;
}

export interface AnnualDomainPack {
  domainKey: AnnualDomainKey;
  domainTitle: string;
  targetYear: number;
  yearPillarLabel: string;
  lunarAge: number;
  headlineTag: string;
  linkedPalaceKeys: PalaceKey[];
  palaceSnapshots: AnnualDomainPalaceSnapshot[];
  activeMajorPeriod: MajorPeriodInfo | null;
  majorPeriodTouchesDomain: boolean;
  luuThaiTuePalaceKey: PalaceKey;
  luuThaiTuePalaceName: string;
  tieuHanPalaceKey: PalaceKey;
  tieuHanPalaceName: string;
  relevantDoubleStars: DoubleStarResonance[];
  relevantFlyingStars: Array<{
    sourcePalaceName: string;
    sourceStem: StemName;
    arrow: FlyingStarArrow;
  }>;
  relevantLuuTuHoa: Array<{
    type: TransformationType;
    starName: string;
    palaceKey: PalaceKey;
    palaceName: string;
  }>;
  opportunityFlags: string[];
  riskFlags: string[];
}

export interface OppositeAxisEvaluation {
  axisId: 'menh_di' | 'quan_phu' | 'tai_phuc' | 'dien_tu' | 'phu_tat' | 'huynh_no';
  title: string;
  palaceAKey: PalaceKey;
  palaceAName: string;
  palaceBKey: PalaceKey;
  palaceBName: string;
  dynamicType: 'nang_do' | 'giang_co' | 'can_bang';
  dynamicLabel: string;
  palaceASummary: string;
  palaceBSummary: string;
  axisNarrativeVi: string;
}

export interface RankedPalaceHighlight {
  palaceKey: PalaceKey;
  palaceName: string;
  branch: BranchName;
  strengthScore: number;
  headline: string;
  evidenceSummary: string;
}

export interface PhiTinhConvergenceHub {
  palaceKey: PalaceKey;
  palaceName: string;
  branch: BranchName;
  extendedRole: string;
  count: number;
  incomingDetails: Array<{
    sourcePalaceKey: PalaceKey;
    sourcePalaceName: string;
    transformation: TransformationType;
    starName: string;
  }>;
  summaryVi: string;
}

export interface ChartSynthesisGraph {
  foundation: {
    amDuongLy: string;
    cucMenhSummary: string;
    menhChuSummary: string;
    thanChuSummary: string;
    bodyPalace: {
      palaceKey: PalaceKey;
      palaceName: string;
      branch: BranchName;
      headline: string;
      midLifeShift: string;
      strategicMeaning: string;
    };
    tuanPalaces: string[];
    trietPalaces: string[];
  };
  sixAxes: OppositeAxisEvaluation[];
  strongestPalaces: RankedPalaceHighlight[];
  weakestPalaces: RankedPalaceHighlight[];
  phiTinhConvergence: {
    vitalityHubs: PhiTinhConvergenceHub[];
    bottleneckHubs: PhiTinhConvergenceHub[];
  };
  annualResonanceHighlights: Array<{
    palaceKey: PalaceKey;
    palaceName: string;
    headline: string;
    detail: string;
  }>;
}

export interface ZiWeiDeepAnalytics {
  targetYear: number;
  palaceElementDynamics: Record<PalaceKey, PalaceElementDynamics>;
  palaceContext: Record<PalaceKey, PalaceExtendedContext>;
  annualStars: AnnualStarPlacement[];
  doubleStarResonances: DoubleStarResonance[];
  flyingStarsByPalace: Record<PalaceKey, PalaceFlyingStars>;
  annualDomainPacks: Record<AnnualDomainKey, AnnualDomainPack>;
  chartSynthesisGraph: ChartSynthesisGraph;
}

/* ============================================================================
   LAYER 1: PALACE ELEMENT DYNAMICS
============================================================================ */

function evaluateElementRelation(
  palaceEl: FiveElement,
  starEl: FiveElement,
): { relation: ElementRelationKind; label: string } {
  if (palaceEl === starEl) {
    return { relation: 'same_element', label: `Tỷ hòa (${palaceEl} – ${starEl})` };
  }
  if (ELEMENT_GENERATES[palaceEl] === starEl) {
    return { relation: 'palace_generates_star', label: `Địa Chi sinh Sao (${palaceEl} sinh ${starEl})` };
  }
  if (ELEMENT_GENERATES[starEl] === palaceEl) {
    return { relation: 'star_generates_palace', label: `Sao sinh Địa Chi (${starEl} sinh ${palaceEl})` };
  }
  if (ELEMENT_CONTROLS[palaceEl] === starEl) {
    return { relation: 'palace_controls_star', label: `Địa Chi khắc Sao (${palaceEl} khắc ${starEl})` };
  }
  return { relation: 'star_controls_palace', label: `Sao khắc Địa Chi (${starEl} khắc ${palaceEl})` };
}

export function computePalaceElementDynamics(
  palaces: PalaceData[],
): Record<PalaceKey, PalaceElementDynamics> {
  const result = {} as Record<PalaceKey, PalaceElementDynamics>;

  for (const p of palaces) {
    const branchEl = p.element;
    const majorStars = p.stars.filter((s) => s.category === 'chinh_tinh');
    const trackedMalefics = p.stars.filter(
      (s) => s.category !== 'chinh_tinh' && MAJOR_MALEFIC_TRACKED.has(s.name),
    );

    const starInteractions: StarElementInteraction[] = [];
    for (const s of majorStars) {
      const rel = evaluateElementRelation(branchEl, s.element);
      const bLabel = s.brightness ? BRIGHTNESS_FULL_LABELS[s.brightness] : 'Bình hòa';
      let effectNote: string;
      if (rel.relation === 'palace_generates_star') {
        effectNote = `Đất ${p.branch} (${branchEl}) sinh phù ${s.name} (${s.element}, ${bLabel}), giúp lực sao ổn định và bền khí.`;
      } else if (rel.relation === 'same_element') {
        effectNote = `Đất ${p.branch} (${branchEl}) tỷ hòa với ${s.name} (${s.element}, ${bLabel}), khí chất phát huy đồng điệu.`;
      } else if (rel.relation === 'star_generates_palace') {
        effectNote = `${s.name} (${s.element}, ${bLabel}) tiết khí dưỡng đất ${p.branch} (${branchEl}) — chủ động cống hiến, tỏa năng lượng ra môi trường.`;
      } else if (rel.relation === 'palace_controls_star') {
        effectNote = `Đất ${p.branch} (${branchEl}) kiềm chế ${s.name} (${s.element}, ${bLabel}) — buộc đương số rèn kỷ luật thay vì hành động bộc phát.`;
      } else {
        effectNote = `${s.name} (${s.element}, ${bLabel}) khắc đất ${p.branch} (${branchEl}) — chủ động áp đặt ý chí nhưng dễ hao sức khi gặp trở lực.`;
      }
      starInteractions.push({
        starName: s.name,
        starRole: 'chinh_tinh',
        starElement: s.element,
        brightness: s.brightness,
        relation: rel.relation,
        relationLabel: rel.label,
        effectNote,
      });
    }

    const maleficSupportFlags: MaleficElementFlag[] = [];
    for (const s of trackedMalefics) {
      const rel = evaluateElementRelation(branchEl, s.element);
      const bLabel = s.brightness ? BRIGHTNESS_FULL_LABELS[s.brightness] : 'Bình hòa';
      starInteractions.push({
        starName: s.name,
        starRole: 'sat_tinh',
        starElement: s.element,
        brightness: s.brightness,
        relation: rel.relation,
        relationLabel: rel.label,
        effectNote:
          rel.relation === 'palace_generates_star' || rel.relation === 'same_element'
            ? `Đất ${p.branch} (${branchEl}) trợ khí cho sát tinh ${s.name} (${s.element}, ${bLabel}), làm sắc nét tính quyết liệt hoặc biên độ biến động.`
            : `Đất ${p.branch} (${branchEl}) tiết chế hoặc khắc luyện ${s.name} (${s.element}, ${bLabel}).`,
      });

      // Specific classical malefic-earth dynamics
      const isFireMalefic =
        s.name === 'Địa Không' ||
        s.name === 'Địa Kiếp' ||
        s.name === 'Hỏa Tinh' ||
        s.name === 'Linh Tinh' ||
        s.name === 'Thiên Hình' ||
        s.name === 'Kiếp Sát';
      const isMetalMalefic =
        s.name === 'Kình Dương' || s.name === 'Đà La' || s.name === 'Bạch Hổ';

      if (isFireMalefic) {
        if (branchEl === 'Hỏa') {
          maleficSupportFlags.push({
            starName: s.name,
            starElement: s.element,
            palaceBranch: p.branch,
            palaceElement: branchEl,
            status: s.brightness === 'Đ' ? 'sinh_phu_dac_dia' : 'ty_hoa_tang_luc',
            label: `Đất Hỏa (${p.branch}) sinh phù/tỷ hòa ${s.name}`,
            explanationVi: `${s.name} (hành Hỏa${s.brightness ? `, ${bLabel}` : ''}) đóng tại đất Hỏa ${p.branch} nên Hỏa khí bốc mạnh, tạo bước ngoặt nhanh, táo bạo nhưng dễ nóng nảy hoặc phát sinh biến động bất ngờ nếu thiếu cát tinh tiết chế.`,
          });
        } else if (branchEl === 'Mộc') {
          maleficSupportFlags.push({
            starName: s.name,
            starElement: s.element,
            palaceBranch: p.branch,
            palaceElement: branchEl,
            status: 'sinh_phu_dac_dia',
            label: `Đất Mộc (${p.branch}) sinh phù ${s.name}`,
            explanationVi: `Đất Mộc ${p.branch} tương sinh cho ${s.name} (hành Hỏa${s.brightness ? `, ${bLabel}` : ''}), khuếch đại tính sắc bén, quyết liệt và tốc độ hành động.`,
          });
        } else if (branchEl === 'Thủy') {
          maleficSupportFlags.push({
            starName: s.name,
            starElement: s.element,
            palaceBranch: p.branch,
            palaceElement: branchEl,
            status: 'che_hoa_kiem_ham',
            label: `Đất Thủy (${p.branch}) chế ngự Hỏa khí ${s.name}`,
            explanationVi: `Đất Thủy ${p.branch} khắc chế Hỏa khí của ${s.name}, làm giảm tính bốc đồng bột phát nhưng dễ tạo cảm giác bị kìm nén bên trong.`,
          });
        }
      } else if (isMetalMalefic) {
        if (branchEl === 'Thổ') {
          maleficSupportFlags.push({
            starName: s.name,
            starElement: s.element,
            palaceBranch: p.branch,
            palaceElement: branchEl,
            status: 'sinh_phu_dac_dia',
            label: `Đất Thổ Tứ Mộ (${p.branch}) sinh phù đắc địa cho ${s.name}`,
            explanationVi: `Đất Thổ ${p.branch} tương sinh cho ${s.name} (hành Kim${s.brightness ? `, ${bLabel}` : ''}), chuyển hóa tính sát thành sức bền, sự cương nghị và bản lĩnh chịu áp lực tốt.`,
          });
        } else if (branchEl === 'Kim') {
          maleficSupportFlags.push({
            starName: s.name,
            starElement: s.element,
            palaceBranch: p.branch,
            palaceElement: branchEl,
            status: 'ty_hoa_tang_luc',
            label: `Đất Kim (${p.branch}) tỷ hòa tăng độ sắc của ${s.name}`,
            explanationVi: `${s.name} (Kim) gặp đất Kim ${p.branch} nên tính cương trực, rạch ròi và sức va chạm tăng cao — cần nguyên tắc mềm dẻo để tránh sứt mẻ quan hệ.`,
          });
        } else if (branchEl === 'Hỏa') {
          maleficSupportFlags.push({
            starName: s.name,
            starElement: s.element,
            palaceBranch: p.branch,
            palaceElement: branchEl,
            status: 'che_hoa_kiem_ham',
            label: `Đất Hỏa (${p.branch}) tôi luyện/chế ngự ${s.name}`,
            explanationVi: `Đất Hỏa ${p.branch} khắc chế ${s.name} (Kim), giúp kiềm bớt tính cứng nhắc nhưng nếu đi cùng sát tinh Hỏa khác dễ gây áp lực căng thẳng.`,
          });
        }
      }
    }

    // Conflict Mediation Check (Địa Chi thông quan điều hòa xung khắc giữa 2 chính tinh, hoặc chính tinh – sát tinh)
    const conflictMediations: ElementConflictMediation[] = [];
    const seenPairs = new Set<string>();
    const candidateStars = [...majorStars, ...trackedMalefics.filter((m) => m.category === 'luc_sat' || m.name === 'Thiên Hình')];

    for (let i = 0; i < candidateStars.length; i++) {
      for (let j = i + 1; j < candidateStars.length; j++) {
        const a = candidateStars[i];
        const b = candidateStars[j];
        // Require at least one Chính tinh so we capture meaningful star-pair mediation
        if (a.category !== 'chinh_tinh' && b.category !== 'chinh_tinh') continue;
        const pairKey = [a.name, b.name].sort().join('|');
        if (seenPairs.has(pairKey)) continue;

        let controller: typeof a | null = null;
        let controlled: typeof a | null = null;
        if (ELEMENT_CONTROLS[a.element] === b.element) {
          controller = a;
          controlled = b;
        } else if (ELEMENT_CONTROLS[b.element] === a.element) {
          controller = b;
          controlled = a;
        }
        if (
          controller &&
          controlled &&
          ELEMENT_GENERATES[controller.element] === branchEl &&
          ELEMENT_GENERATES[branchEl] === controlled.element
        ) {
          seenPairs.add(pairKey);
          conflictMediations.push({
            stars: [controller.name, controlled.name],
            starElements: [controller.element, controlled.element],
            palaceBranch: p.branch,
            palaceElement: branchEl,
            mechanismLabel: `Đất ${p.branch} (${branchEl}) thông quan điều hòa ${controller.element} – ${controlled.element}`,
            explanationVi: `Cặp ${controller.name} (${controller.element}) và ${controlled.name} (${controlled.element}) vốn mang thế tương khắc (${controller.element} khắc ${controlled.element}), nhưng đóng tại đất ${p.branch} (hành ${branchEl}) tạo thành chuỗi tương sinh liên hoàn (${controller.element} sinh ${branchEl} → ${branchEl} sinh ${controlled.element}), giúp trung hòa xung đột gay gắt thành bản lĩnh thực chiến có kỷ cương.`,
          });
        }
      }
    }

    const summaryParts: string[] = [];
    if (conflictMediations.length > 0) {
      summaryParts.push(conflictMediations[0].explanationVi);
    }
    const boostedMalefics = maleficSupportFlags.filter(
      (f) => f.status === 'sinh_phu_dac_dia' || f.status === 'ty_hoa_tang_luc',
    );
    if (boostedMalefics.length > 0) {
      summaryParts.push(boostedMalefics[0].explanationVi);
    }
    if (summaryParts.length === 0) {
      if (starInteractions.length > 0) {
        summaryParts.push(starInteractions[0].effectNote);
      } else {
        summaryParts.push(
          `Cung ${p.palaceName} đóng tại đất ${p.branch} (hành ${branchEl}), ở thế Vô Chính Diệu nên khí ngũ hành bản cung đóng vai trò tiếp nhận và chuyển hóa lực chiếu từ đối cung.`,
        );
      }
    }

    result[p.palaceKey] = {
      palaceKey: p.palaceKey,
      palaceName: p.palaceName,
      branch: p.branch,
      branchElement: branchEl,
      starInteractions,
      conflictMediations,
      maleficSupportFlags,
      hasConflictMediation: conflictMediations.length > 0,
      hasMaleficElementBoost: boostedMalefics.length > 0,
      summaryVi: summaryParts.join(' '),
    };
  }

  return result;
}

/* ============================================================================
   LAYER 3A: FULL 20 ANNUAL STARS OVERLAY
============================================================================ */

export function computeAnnualStars(chart: ZiWeiChart): AnnualStarPlacement[] {
  const byBranch = new Map<number, PalaceData>(chart.palaces.map((p) => [p.branchIdx, p]));
  const tyStemIdx = chart.annualLayer.yearPillar.stemIdx;
  const tyBranchIdx = chart.annualLayer.yearPillar.branchIdx;
  const khoiVietVariant = chart.ruleConfig?.khoiVietTable ?? 'nam_phai_ttl';
  const [luuKhoiB, luuVietB] = KHOI_VIET_TABLES[khoiVietVariant][tyStemIdx];

  const luuLocTonB = LOC_TON_BY_STEM[tyStemIdx];
  const luuKinhB = mod12(luuLocTonB + 1);
  const luuDaB = mod12(luuLocTonB - 1);
  const luuMaB = getThienMaBranch(tyBranchIdx);
  const luuKhocB = mod12(6 - tyBranchIdx);
  const luuHuB = mod12(6 + tyBranchIdx);
  const luuTuePhaB = mod12(tyBranchIdx + 6);
  const luuBachHoB = mod12(tyBranchIdx + 8);
  const luuTangMonB = mod12(tyBranchIdx + 2);
  const luuQuanPhuB = mod12(tyBranchIdx + 4);
  const luuHongLoanB = mod12(3 - tyBranchIdx);
  const luuDaoHoaB = getDaoHoaBranch(tyBranchIdx);
  const luuXuongB = LUU_VAN_XUONG_BY_STEM[tyStemIdx];
  const luuKhucB = LUU_VAN_KHUC_BY_STEM[tyStemIdx];
  const luuKiepSatB = getKiepSatBranch(tyBranchIdx);
  const luuPhiLiemB = mod12(luuLocTonB + 6);

  const items: AnnualStarPlacement[] = [];
  const push = (
    name: string,
    baseStarName: string,
    category: AnnualStarPlacement['category'],
    polarity: AnnualStarPlacement['polarity'],
    branchIdx: number,
    targetStarName?: string,
  ) => {
    const b = mod12(branchIdx);
    const pal = byBranch.get(b)!;
    items.push({
      name,
      baseStarName,
      category,
      polarity,
      branchIdx: b,
      branch: BRANCHES[b],
      palaceKey: pal.palaceKey,
      palaceName: pal.palaceName,
      ...(targetStarName ? { targetStarName } : {}),
    });
  };

  push('Lưu Thái Tuế', 'Thái Tuế', 'thai_tue_luu', 'trung_tinh', tyBranchIdx);
  push('Lưu Lộc Tồn', 'Lộc Tồn', 'loc_ma_luu', 'cat', luuLocTonB);
  push('Lưu Kình Dương', 'Kình Dương', 'sat_luu', 'hung', luuKinhB);
  push('Lưu Đà La', 'Đà La', 'sat_luu', 'hung', luuDaB);
  push('Lưu Thiên Mã', 'Thiên Mã', 'loc_ma_luu', 'trung_tinh', luuMaB);
  push('Lưu Thiên Khốc', 'Thiên Khốc', 'sat_luu', 'hung', luuKhocB);
  push('Lưu Thiên Hư', 'Thiên Hư', 'sat_luu', 'hung', luuHuB);
  push('Lưu Tuế Phá', 'Tuế Phá', 'sat_luu', 'hung', luuTuePhaB);
  push('Lưu Bạch Hổ', 'Bạch Hổ', 'sat_luu', 'hung', luuBachHoB);
  push('Lưu Tang Môn', 'Tang Môn', 'sat_luu', 'hung', luuTangMonB);
  push('Lưu Thiên Khôi', 'Thiên Khôi', 'cat_luu', 'cat', luuKhoiB);
  push('Lưu Thiên Việt', 'Thiên Việt', 'cat_luu', 'cat', luuVietB);
  push('Lưu Hồng Loan', 'Hồng Loan', 'dao_hoa_luu', 'cat', luuHongLoanB);
  push('Lưu Đào Hoa', 'Đào Hoa', 'dao_hoa_luu', 'cat', luuDaoHoaB);
  push('Lưu Văn Xương', 'Văn Xương', 'cat_luu', 'cat', luuXuongB);
  push('Lưu Văn Khúc', 'Văn Khúc', 'cat_luu', 'cat', luuKhucB);
  push('Lưu Kiếp Sát', 'Kiếp Sát', 'sat_luu', 'hung', luuKiepSatB);
  push('Lưu Phi Liêm', 'Phi Liêm', 'sat_luu', 'hung', luuPhiLiemB);
  push('Lưu Quan Phù', 'Quan Phù', 'thai_tue_luu', 'hung', luuQuanPhuB);

  for (const lth of chart.annualLayer.luuTuHoa) {
    push(
      `Lưu ${lth.type}`,
      lth.type,
      'tu_hoa_luu',
      lth.type === 'Hóa Kỵ' ? 'hung' : 'cat',
      lth.branchIdx,
      lth.starName,
    );
  }

  return items;
}

/* ============================================================================
   LAYER 2: EXTENDED PALACE CONTEXT
============================================================================ */

function summarizePalaceRelation(p: PalaceData): PalaceRelationSummary {
  const majorStars = p.stars
    .filter((s) => s.category === 'chinh_tinh')
    .map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}`);
  const keyAuspicious = p.stars
    .filter((s) => s.category !== 'chinh_tinh' && AUSPICIOUS_RESCUE_STARS.has(s.name))
    .map((s) => s.name)
    .slice(0, 8);
  const keyMalefics = p.stars
    .filter((s) => s.category !== 'chinh_tinh' && MALEFIC_CHALLENGING_STARS.has(s.name))
    .map((s) => s.name)
    .slice(0, 8);
  return {
    palaceKey: p.palaceKey,
    palaceName: p.palaceName,
    branch: p.branch,
    element: p.element,
    majorStars,
    keyAuspicious,
    keyMalefics,
    hasTuan: p.hasTuan,
    hasTriet: p.hasTriet,
  };
}

export function computePalaceContext(
  chart: ZiWeiChart,
  annualStars: AnnualStarPlacement[],
): Record<PalaceKey, PalaceExtendedContext> {
  const byBranch = new Map<number, PalaceData>(chart.palaces.map((p) => [p.branchIdx, p]));
  const annualByPalace = new Map<PalaceKey, string[]>();
  for (const a of annualStars) {
    const label = a.targetStarName ? `${a.name} (${a.targetStarName})` : a.name;
    const list = annualByPalace.get(a.palaceKey) ?? [];
    list.push(label);
    annualByPalace.set(a.palaceKey, list);
  }

  const out = {} as Record<PalaceKey, PalaceExtendedContext>;

  for (const p of chart.palaces) {
    const majorStars = p.stars
      .filter((s) => s.category === 'chinh_tinh')
      .map((s) => ({
        name: s.name,
        element: s.element,
        brightness: s.brightness,
        brightnessLabel: s.brightness ? BRIGHTNESS_FULL_LABELS[s.brightness] : 'Bình hòa',
        tuHoaNatal: s.transformations.find((t) => t.layer === 'natal')?.type ?? null,
        tuHoaDecade: s.transformations.find((t) => t.layer === 'major_period')?.type ?? null,
        tuHoaAnnual: s.transformations.find((t) => t.layer === 'annual')?.type ?? null,
      }));

    const borrowedMajorStars = (p.borrowedMajorStars ?? []).map((b) => ({
      name: b.name,
      element: b.element,
      brightness: b.brightness,
      brightnessLabel: b.brightness ? BRIGHTNESS_FULL_LABELS[b.brightness] : 'Bình hòa',
      fromPalaceName: b.fromPalaceName,
      fromBranch: b.fromBranch,
    }));

    const auspiciousAndRescue: string[] = [];
    const maleficAndChallenging: string[] = [];
    const romanceAndMobility: string[] = [];

    for (const s of p.stars) {
      if (s.category === 'chinh_tinh' || s.category === 'trang_sinh') continue;
      const label = s.brightness ? `${s.name} (${s.brightness})` : s.name;
      if (ROMANCE_MOBILITY_STARS.has(s.name)) {
        romanceAndMobility.push(label);
      }
      if (AUSPICIOUS_RESCUE_STARS.has(s.name)) {
        auspiciousAndRescue.push(label);
      } else if (MALEFIC_CHALLENGING_STARS.has(s.name)) {
        maleficAndChallenging.push(label);
      } else if (!ROMANCE_MOBILITY_STARS.has(s.name)) {
        if ((s.nature ?? 'cat') === 'cat') auspiciousAndRescue.push(label);
        else maleficAndChallenging.push(label);
      }
    }

    const trangSinhStar = p.stars.find((s) => s.category === 'trang_sinh');
    const tsMeta =
      (trangSinhStar && TRANG_SINH_12_META[trangSinhStar.name]) || TRANG_SINH_12_META['Tràng Sinh'];
    const hasStrongBrightMajor = majorStars.some(
      (m) => m.brightness === 'M' || m.brightness === 'V' || m.brightness === 'Đ',
    );
    const contrastWarning =
      hasStrongBrightMajor &&
      (tsMeta.energyPhase === 'suy_tĩnh' || tsMeta.name === 'Tuyệt' || tsMeta.energyPhase === 'vượng')
        ? tsMeta.strongStarContrastVi
        : null;

    const [t1, t2] = getTrineBranches(p.branchIdx).map((b) => byBranch.get(b)!);
    const opp = byBranch.get(getOppositeBranch(p.branchIdx))!;
    const nhi = byBranch.get(getSixHarmonyBranch(p.branchIdx))!;
    const [leftP, rightP] = getFlankingBranches(p.branchIdx).map((b) => byBranch.get(b)!);

    const leftNames = new Set(leftP.stars.map((s) => s.name));
    const rightNames = new Set(rightP.stars.map((s) => s.name));
    const hasFlankPair = (a: string, b: string) =>
      (leftNames.has(a) && rightNames.has(b)) || (leftNames.has(b) && rightNames.has(a));

    const giapNotes: string[] = [];
    if (hasFlankPair('Tả Phụ', 'Hữu Bật')) {
      giapNotes.push('Giáp Tả Phụ – Hữu Bật: được cộng sự và quý nhân hai bên nâng đỡ.');
    }
    if (hasFlankPair('Văn Xương', 'Văn Khúc')) {
      giapNotes.push('Giáp Văn Xương – Văn Khúc: tăng cường khí chất học thuật, tư duy và danh tiếng.');
    }
    if (hasFlankPair('Thái Dương', 'Thái Âm')) {
      giapNotes.push('Nhật Nguyệt Giáp Cung: trợ lực sáng sủa cho uy tín và sự minh bạch.');
    }
    if (hasFlankPair('Thiên Khôi', 'Thiên Việt')) {
      giapNotes.push('Giáp Khôi – Việt: dễ gặp quý nhân dẫn dắt đúng lúc quan trọng.');
    }
    if (hasFlankPair('Địa Không', 'Địa Kiếp')) {
      giapNotes.push('Giáp Địa Không – Địa Kiếp: môi trường kề cạnh nhiều biến động bất ngờ, cần quỹ dự phòng.');
    }
    if (hasFlankPair('Kình Dương', 'Đà La')) {
      giapNotes.push('Giáp Kình Dương – Đà La: chịu áp lực kẹp từ hai phía (thường xảy ra khi có Lộc Tồn tọa thủ), đòi hỏi bản lĩnh mềm dẻo.');
    }
    if (hasFlankPair('Cô Thần', 'Quả Tú')) {
      giapNotes.push('Giáp Cô Thần – Quả Tú: tăng nét độc lập nội tâm, cần chủ động giao tiếp tránh khép kín.');
    }

    let tuanTrietNote: string | null = null;
    if (p.hasTuan && p.hasTriet) {
      tuanTrietNote =
        'Tuần Trung và Triệt Lộ đồng án ngữ: tiền vận chậm nhịp, buộc tự lập sớm nhưng giảm mạnh xung phá của sát tinh và mở lối chuyển hóa rõ từ trung vận.';
    } else if (p.hasTriet) {
      tuanTrietNote =
        'Triệt Lộ Không Vong án ngữ: tác động rõ nhất ở tiền vận (trước 30 tuổi), giúp sàng lọc sát tinh nhưng làm chậm hoặc đảo chiều bước khởi đầu.';
    } else if (p.hasTuan) {
      tuanTrietNote =
        'Tuần Trung Không Vong án ngữ: điều tiết nhịp cung êm dài suốt đời, làm dịu sát tinh và che chở tốt nếu cung Vô Chính Diệu.';
    }

    const allowedScope = buildPalaceAllowedStars(chart, p.palaceKey, annualStars);

    out[p.palaceKey] = {
      palaceKey: p.palaceKey,
      palaceName: p.palaceName,
      branchIdx: p.branchIdx,
      branch: p.branch,
      stem: p.stem,
      element: p.element,
      isMenh: p.isMenh,
      isThan: p.isThan,
      isBodyPalace: p.isThan,
      bodyPalaceFocus: p.isThan ? getBodyPalaceFocus(p.palaceKey) : null,
      domainLens: PALACE_DOMAIN_LENS[p.palaceKey],
      isVoChinhDieu: p.isVoChinhDieu,
      majorStars,
      borrowedMajorStars,
      auxiliaryGroups: {
        auspiciousAndRescue,
        maleficAndChallenging,
        romanceAndMobility,
      },
      allowedStars: allowedScope.allowedStars,
      rescueStars: allowedScope.rescueStars,
      pressureStars: allowedScope.pressureStars,
      trangSinhStage: {
        name: tsMeta.name,
        energyPhase: tsMeta.energyPhase,
        meaningVi: tsMeta.meaningVi,
        contrastWarning,
      },
      hasTuan: p.hasTuan,
      hasTriet: p.hasTriet,
      tuanTrietNote,
      relations: {
        tamHop: [summarizePalaceRelation(t1), summarizePalaceRelation(t2)],
        xungChieu: summarizePalaceRelation(opp),
        nhiHop: summarizePalaceRelation(nhi),
        giapCung: [summarizePalaceRelation(leftP), summarizePalaceRelation(rightP)],
        giapNotes,
      },
      extendedRoles: PALACE_EXTENDED_ROLES[p.palaceKey],
      annualStarsAtPalace: annualByPalace.get(p.palaceKey) ?? [],
    };
  }

  return out;
}

/* ============================================================================
   LAYER 3B: DOUBLE STAR RESONANCE DETECTOR (SONG TINH LƯU NIÊN)
============================================================================ */

interface ResonanceRuleSpec {
  pairName: string;
  natalNames: string[];
  annualNames: string[];
  polarity: 'cat' | 'hung' | 'bien_dong';
  samePalaceOnly?: boolean;
  practicalMeaning: (palaceName: string, matchLabel: string) => string;
  mitigationAdvice: string;
}

const DOUBLE_STAR_SPECS: readonly ResonanceRuleSpec[] = [
  {
    pairName: 'Lưu Thái Tuế trùng Thái Tuế gốc',
    natalNames: ['Thái Tuế'],
    annualNames: ['Lưu Thái Tuế'],
    polarity: 'bien_dong',
    samePalaceOnly: true,
    practicalMeaning: (pal, ml) =>
      `Năm tuổi / Trực Thái Tuế (${ml} tại cung ${pal}): mở ra chu kỳ 12 năm mới, mọi quyết định gắn với cung ${pal} đều có sức nặng định hình nhiều năm tới và dễ tạo áp lực tự đánh giá bản thân.`,
    mitigationAdvice:
      'Chủ động sắp xếp lại ưu tiên dài hạn, làm việc minh bạch đúng quy chuẩn, giữ tâm tĩnh trước lời góp ý trái chiều và tránh khởi sự cảm tính.',
  },
  {
    pairName: 'Song Lộc',
    natalNames: ['Lộc Tồn', 'Hóa Lộc'],
    annualNames: ['Lưu Lộc Tồn', 'Lưu Hóa Lộc'],
    polarity: 'cat',
    practicalMeaning: (pal, ml) =>
      `Song Lộc hội tụ (${ml} tại cung ${pal}): dòng tài lộc, nhân duyên và cơ hội thuận lợi cùng mở rộng rõ rệt ở phương diện ${pal}.`,
    mitigationAdvice:
      'Chủ động xúc tiến dự án đã chuẩn bị kỹ, ký kết hoặc mở rộng nguồn thu, nhưng vẫn tách bạch quỹ tích lũy để tránh chủ quan chi quá tay.',
  },
  {
    pairName: 'Song Kỵ',
    natalNames: ['Hóa Kỵ'],
    annualNames: ['Lưu Hóa Kỵ'],
    polarity: 'hung',
    practicalMeaning: (pal, ml) =>
      `Song Kỵ xung kích (${ml} tại cung ${pal}): dễ phát sinh nút thắt giao tiếp, hiểu lầm thủ tục, áp lực tâm lý hoặc tắc nghẽn kế hoạch liên quan tới ${pal}.`,
    mitigationAdvice:
      'Tuyệt đối kiểm tra kỹ văn bản, điều khoản tài chính; tránh hùn hạp vốn thiếu ràng buộc và giữ nguyên tắc chậm lại 24 giờ trước quyết định nhạy cảm.',
  },
  {
    pairName: 'Song Mã',
    natalNames: ['Thiên Mã'],
    annualNames: ['Lưu Thiên Mã'],
    polarity: 'bien_dong',
    practicalMeaning: (pal, ml) =>
      `Song Mã trùng phùng (${ml} tại cung ${pal}): cường độ dịch chuyển, công tác xa, đổi môi trường làm việc hoặc xoay chuyển nhịp sống tăng mạnh, dễ bồn chồn đứng ngồi không yên.`,
    mitigationAdvice:
      'Ứng tượng tích cực bằng cách chủ động đi công tác, du lịch đổi gió, mở rộng thị trường xa hoặc duy trì thể thao vận động để xả năng lượng dịch chuyển thay vì nhảy việc bốc đồng.',
  },
  {
    pairName: 'Song Khốc',
    natalNames: ['Thiên Khốc'],
    annualNames: ['Lưu Thiên Khốc'],
    polarity: 'hung',
    practicalMeaning: (pal, ml) =>
      `Song Khốc kích hoạt (${ml} tại cung ${pal}): tâm lý dễ nhạy cảm, trăn trở, nặng lòng hoặc phát sinh chuyện phải bận tâm trong lĩnh vực ${pal}.`,
    mitigationAdvice:
      'Chia sẻ áp lực với người tin cậy thay vì giữ kín một mình; chuyển năng lượng suy tư sang nghiên cứu chuyên môn, viết lách hoặc rèn luyện thiền/hít thở đều.',
  },
  {
    pairName: 'Song Hư',
    natalNames: ['Thiên Hư'],
    annualNames: ['Lưu Thiên Hư'],
    polarity: 'hung',
    practicalMeaning: (pal, ml) =>
      `Song Hư trùng phùng (${ml} tại cung ${pal}): dễ gặp kỳ vọng chưa khớp thực tế, kế hoạch chậm tiến độ hoặc cảm giác hụt hẫng tinh thần nếu quá tin vào lời hứa miệng.`,
    mitigationAdvice:
      'Kiểm chứng mọi số liệu và cam kết bằng văn bản rõ ràng; đặt mục tiêu thực tế theo từng chặng ngắn để củng cố niềm tin bằng kết quả cụ thể.',
  },
  {
    pairName: 'Song Tuế Phá',
    natalNames: ['Tuế Phá'],
    annualNames: ['Lưu Tuế Phá'],
    polarity: 'hung',
    practicalMeaning: (pal, ml) =>
      `Song Tuế Phá kích động (${ml} tại cung ${pal}): dễ phát sinh tâm lý bất mãn hiện trạng, tranh biện thẳng thừng hoặc va chạm quan điểm với người xung quanh.`,
    mitigationAdvice:
      'Chuyển tinh thần phản biện thành đề xuất cải tiến có số liệu thuyết phục; tránh tranh cãi thắng thua cảm tính và giữ gìn sức khỏe răng miệng/tiêu hóa.',
  },
  {
    pairName: 'Song Bạch Hổ',
    natalNames: ['Bạch Hổ'],
    annualNames: ['Lưu Bạch Hổ'],
    polarity: 'hung',
    practicalMeaning: (pal, ml) =>
      `Song Bạch Hổ hội tụ (${ml} tại cung ${pal}): áp lực công việc, thủ tục hoặc lo lắng về sức khỏe/gia đạo tăng cao, tinh thần căng thẳng và dễ phản ứng quyết liệt.`,
    mitigationAdvice:
      'Khám sức khỏe định kỳ, tuân thủ an toàn đi lại, minh bạch hồ sơ pháp lý và chủ động giải tỏa căng thẳng thể chất (vận động đều, hiến máu tình nguyện nếu đủ điều kiện sức khỏe).',
  },
  {
    pairName: 'Song Tang Môn',
    natalNames: ['Tang Môn'],
    annualNames: ['Lưu Tang Môn'],
    polarity: 'hung',
    practicalMeaning: (pal, ml) =>
      `Song Tang Môn trùng phùng (${ml} tại cung ${pal}): tăng nỗi lo toan cho người thân, tâm trạng dễ trầm lắng hoặc phải xử lý việc gia đạo/thay đổi cũ.`,
    mitigationAdvice:
      'Quan tâm thăm hỏi sức khỏe người lớn tuổi sớm, giữ không gian sống sáng sủa thoáng khí và chủ động sắp xếp lịch nghỉ ngơi phục hồi tinh thần.',
  },
  {
    pairName: 'Song Hồng Loan',
    natalNames: ['Hồng Loan'],
    annualNames: ['Lưu Hồng Loan'],
    polarity: 'cat',
    practicalMeaning: (pal, ml) =>
      `Song Hồng Loan hội tụ (${ml} tại cung ${pal}): nhân duyên sáng rõ, dễ có hỷ sự, tin vui tình cảm, sự kiện đáng nhớ hoặc sức hút thẩm mỹ nổi bật ở phương diện ${pal}.`,
    mitigationAdvice:
      'Người độc thân nên chủ động mở lòng qua môi trường công việc/bạn bè uy tín; người đã có đôi nên làm mới cảm xúc chung và giữ ranh giới chuẩn mực bên ngoài.',
  },
  {
    pairName: 'Song Đào Hoa',
    natalNames: ['Đào Hoa'],
    annualNames: ['Lưu Đào Hoa'],
    polarity: 'bien_dong',
    practicalMeaning: (pal, ml) =>
      `Song Đào Hoa kích hoạt (${ml} tại cung ${pal}): tăng mạnh sức hút cá nhân, duyên giao tế xã hội và cơ hội kết nối mới nhưng cũng dễ phát sinh cảm xúc phân tâm nếu thiếu chừng mực.`,
    mitigationAdvice:
      'Hướng duyên giao tế vào xây dựng thương hiệu cá nhân, sáng tạo nội dung, ngoại giao nghề nghiệp; giữ minh bạch cảm xúc để tránh thị phi tình cảm.',
  },
  {
    pairName: 'Song Kiếp Sát',
    natalNames: ['Kiếp Sát'],
    annualNames: ['Lưu Kiếp Sát'],
    polarity: 'hung',
    practicalMeaning: (pal, ml) =>
      `Song Kiếp Sát trùng phùng (${ml} tại cung ${pal}): cảnh báo sự cố bất ngờ, cạnh tranh gay gắt hoặc hao hụt ngoài dự tính do chủ quan hoặc tin người quá vội.`,
    mitigationAdvice:
      'Luôn chuẩn bị phương án B, tránh đầu tư mạo hiểm/vay mượn ngắn hạn và bảo mật chặt tài sản, dữ liệu quan trọng.',
  },
  {
    pairName: 'Song Khôi/Việt',
    natalNames: ['Thiên Khôi', 'Thiên Việt'],
    annualNames: ['Lưu Thiên Khôi', 'Lưu Thiên Việt'],
    polarity: 'cat',
    practicalMeaning: (pal, ml) =>
      `Song Khôi Việt hội tụ (${ml} tại cung ${pal}): vượng quý nhân trợ lực, dễ gặp người dẫn dắt có uy tín, cơ hội thi cử, thăng tiến hoặc tháo gỡ khó khăn đúng thời điểm.`,
    mitigationAdvice:
      'Chủ động đề xuất phương án, xin tham vấn từ bậc tiền bối/lãnh đạo và nắm bắt cơ hội học nâng bậc, chứng chỉ trong năm.',
  },
  {
    pairName: 'Song Xương/Khúc',
    natalNames: ['Văn Xương', 'Văn Khúc'],
    annualNames: ['Lưu Văn Xương', 'Lưu Văn Khúc'],
    polarity: 'cat',
    practicalMeaning: (pal, ml) =>
      `Song Xương Khúc hội chiếu (${ml} tại cung ${pal}): thuận lợi mạnh về học thuật, văn bản, hợp đồng, thi cử, sáng tác và năng lực thuyết phục đối tác.`,
    mitigationAdvice:
      'Ưu tiên hoàn thiện chứng chỉ chuyên môn, chuẩn hóa hồ sơ/hợp đồng và tận dụng truyền thông tri thức để nâng uy tín.',
  },
  {
    pairName: 'Song Kình',
    natalNames: ['Kình Dương'],
    annualNames: ['Lưu Kình Dương'],
    polarity: 'hung',
    practicalMeaning: (pal, ml) =>
      `Song Kình xung kích (${ml} tại cung ${pal}): tăng tốc độ và tính quyết liệt nhưng dễ xảy ra va chạm trực diện, nóng nảy hoặc chấn thương nhỏ khi vội vàng.`,
    mitigationAdvice:
      'Giữ kỷ luật an toàn lao động/giao thông, tránh quyết định cắt đứt nóng vội và tập trung lực quyết đoán vào mục tiêu chuyên môn khó.',
  },
  {
    pairName: 'Song Đà',
    natalNames: ['Đà La'],
    annualNames: ['Lưu Đà La'],
    polarity: 'hung',
    practicalMeaning: (pal, ml) =>
      `Song Đà dây dưa (${ml} tại cung ${pal}): dễ phát sinh trì hoãn, kéo dài thủ tục hoặc tâm lý do dự luẩn quẩn khó dứt điểm ở phương diện ${pal}.`,
    mitigationAdvice:
      'Đặt hạn chót cụ thể cho từng đầu việc, giải quyết gọn các tồn đọng cũ trước khi nhận thêm cam kết mới.',
  },
  {
    pairName: 'Song Quan Phù',
    natalNames: ['Quan Phù'],
    annualNames: ['Lưu Quan Phù'],
    polarity: 'hung',
    practicalMeaning: (pal, ml) =>
      `Song Quan Phù kích hoạt (${ml} tại cung ${pal}): nhắc nhở đặc biệt chú trọng tính pháp lý, quy trình hành chính và lời ăn tiếng nói để tránh tranh chấp giấy tờ.`,
    mitigationAdvice:
      'Lưu trữ đầy đủ chứng từ, đọc kỹ điều khoản hợp đồng và tránh tranh luận công khai thiếu căn cứ.',
  },
  {
    pairName: 'Song Phi Liêm',
    natalNames: ['Phi Liêm'],
    annualNames: ['Lưu Phi Liêm'],
    polarity: 'bien_dong',
    practicalMeaning: (pal, ml) =>
      `Song Phi Liêm trùng phùng (${ml} tại cung ${pal}): nhịp biến chuyển và luồng tin tức đến rất nhanh, dễ có tin đồn hoặc thay đổi gấp khiến khó kịp xoay xở.`,
    mitigationAdvice:
      'Xác minh nguồn tin hai chiều trước khi phản hồi và duy trì nhịp triển khai bình tĩnh, không chạy theo đám đông.',
  },
];

export function computeDoubleStarResonances(
  chart: ZiWeiChart,
  annualStars: AnnualStarPlacement[],
): DoubleStarResonance[] {
  const byBranch = new Map<number, PalaceData>(chart.palaces.map((p) => [p.branchIdx, p]));
  const natalStarBranches = new Map<string, Array<{ palace: PalaceData; starName: string }>>();

  for (const p of chart.palaces) {
    for (const s of p.stars) {
      const list = natalStarBranches.get(s.name) ?? [];
      list.push({ palace: p, starName: s.name });
      natalStarBranches.set(s.name, list);
      if (s.tuHoa) {
        const thList = natalStarBranches.get(s.tuHoa) ?? [];
        thList.push({ palace: p, starName: `${s.name} ${s.tuHoa}` });
        natalStarBranches.set(s.tuHoa, thList);
      }
    }
  }

  const resonances: DoubleStarResonance[] = [];
  const seenKey = new Set<string>();

  for (const spec of DOUBLE_STAR_SPECS) {
    const matchingAnnuals = annualStars.filter((a) => spec.annualNames.includes(a.name));
    if (matchingAnnuals.length === 0) continue;

    for (const annual of matchingAnnuals) {
      const activatedPalace = byBranch.get(annual.branchIdx)!;
      const trines = getTrineBranches(annual.branchIdx);
      const opp = getOppositeBranch(annual.branchIdx);

      for (const nKey of spec.natalNames) {
        const natalHits = natalStarBranches.get(nKey) ?? [];
        for (const nh of natalHits) {
          let matchType: DoubleStarResonance['matchType'] | null = null;
          if (nh.palace.branchIdx === annual.branchIdx) {
            matchType = 'dong_cung';
          } else if (!spec.samePalaceOnly) {
            if (nh.palace.branchIdx === opp) matchType = 'xung_chieu';
            else if (trines.includes(nh.palace.branchIdx)) matchType = 'tam_hop';
          }
          if (!matchType) continue;

          // Keep dong_cung always; for tam_hop / xung_chieu avoid duplicate spam for the same pairName + activatedPalace
          const dedupId = `${spec.pairName}:${activatedPalace.palaceKey}:${matchType}`;
          if (seenKey.has(dedupId)) continue;
          seenKey.add(dedupId);

          const matchTypeLabel =
            matchType === 'dong_cung'
              ? 'Đồng cung trùng phùng'
              : matchType === 'xung_chieu'
                ? 'Xung chiếu đối cung'
                : 'Tam hợp hội chiếu';

          resonances.push({
            id: `dsr_${spec.pairName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${activatedPalace.palaceKey}_${matchType}`,
            pairName: spec.pairName,
            natalStar: nh.starName,
            annualStar: annual.targetStarName
              ? `${annual.name} (${annual.targetStarName})`
              : annual.name,
            matchType,
            matchTypeLabel,
            activatedPalaceKey: activatedPalace.palaceKey,
            activatedPalaceName: activatedPalace.palaceName,
            activatedBranch: activatedPalace.branch,
            natalPalaceKey: nh.palace.palaceKey,
            natalPalaceName: nh.palace.palaceName,
            polarity: spec.polarity,
            practicalMeaning: spec.practicalMeaning(activatedPalace.palaceName, matchTypeLabel),
            mitigationAdvice: spec.mitigationAdvice,
          });
        }
      }
    }
  }

  // Sort: đồng cung first, then xung chiếu, then tam hợp
  const rank = { dong_cung: 0, xung_chieu: 1, tam_hop: 2 };
  resonances.sort((a, b) => rank[a.matchType] - rank[b.matchType]);
  return resonances;
}

/* ============================================================================
   LAYER 4: FLYING STARS MATRIX BY PALACE (CAUSAL PHI TINH & MULTI-ARROW GROUPING)
============================================================================ */

const SOURCE_DOMAIN_SUBJECT: Record<PalaceKey, string> = {
  menh: 'lối sống, tính cách và lựa chọn cá nhân của đương số',
  phu_mau: 'nền tảng gia đình gốc, kỳ vọng cha mẹ hoặc mối quan hệ với cấp trên',
  phuc_duc: 'trạng thái tinh thần, nếp nghĩ và phúc ấm nội tâm',
  dien_trach: 'chuyện nhà cửa, môi trường sống và nề nếp gia đạo',
  quan_loc: 'công việc, định hướng sự nghiệp và áp lực chuyên môn',
  no_boc: 'mối quan hệ bạn bè, đồng nghiệp, đối tác và khách hàng',
  thien_di: 'môi trường xã hội bên ngoài, các chuyến đi xa và giao tế công việc',
  tat_ach: 'nhịp sức khỏe, thể lực và tâm lý kín đáo bên trong',
  tai_bach: 'dòng tiền, cách kiếm tiền và thói quen chi tiêu – đầu tư',
  tu_tuc: 'chuyện con cái, giao tế cảm xúc thứ cấp hoặc các khoản hùn hạp',
  phu_the: 'đời sống hôn nhân, cách ứng xử của người phối ngẫu và chuyện tình cảm',
  huynh_de: 'quan hệ anh chị em, cộng sự ngang hàng và kho tiền mặt tích lũy',
};

const TARGET_EFFECT_BY_TRANSFORMATION: Record<PalaceKey, Record<TransformationType, string>> = {
  menh: {
    'Hóa Lộc': 'giúp đương số cảm thấy hứng khởi, mở rộng cơ hội và tự tin phát huy thế mạnh bản thân',
    'Hóa Quyền': 'thúc đẩy đương số phải đứng ra cầm trịch, chủ động nắm quyền kiểm soát và khẳng định vị thế',
    'Hóa Khoa': 'nâng đỡ uy tín cá nhân, mang lại sự tỉnh táo và cách tháo gỡ êm thấm bằng tri thức',
    'Hóa Kỵ': 'dồn áp lực trực tiếp về phía bản thân, khiến đương số dễ nặng tâm, tự gánh vác hoặc phải tự điều chỉnh thói quen cũ',
  },
  phu_mau: {
    'Hóa Lộc': 'tạo thuận lợi khi làm việc với cha mẹ, trưởng bối, cấp trên và giúp hồ sơ, thủ tục văn thư trôi chảy',
    'Hóa Quyền': 'làm tăng tiếng nói nguyên tắc với cấp trên hoặc gia đình gốc, dễ phát sinh cuộc trao đổi thẳng về quyền tự chủ',
    'Hóa Khoa': 'được bậc đi trước, lãnh đạo hoặc cố vấn tôn trọng, hỗ trợ rõ ràng về danh nghĩa và bằng cấp, giấy tờ',
    'Hóa Kỵ': 'dễ nảy sinh khác biệt quan điểm với cha mẹ/cấp trên hoặc đòi hỏi rà soát kỹ lưỡng từng điều khoản giấy tờ, pháp lý',
  },
  phuc_duc: {
    'Hóa Lộc': 'bồi đắp niềm vui tinh thần, giúp tâm thế thư thái và gián tiếp mở rộng nguồn sinh tài cho bản mệnh',
    'Hóa Quyền': 'kích hoạt tham vọng tinh thần cao, muốn sắp đặt nề nếp gia đạo và tiêu chuẩn sống theo ý mình',
    'Hóa Khoa': 'giữ được chiều sâu sáng suốt nội tâm, gặp việc căng thẳng vẫn biết tự cân bằng và có phúc ấm nâng đỡ',
    'Hóa Kỵ': 'dễ kéo theo tâm lý lo xa, trăn trở âm thầm về tinh thần và ảnh hưởng gián tiếp đến độ thoáng của dòng tiền lẫn hòa khí hôn nhân',
  },
  dien_trach: {
    'Hóa Lộc': 'tạo duyên thuận tích sản, cải thiện không gian sống và mang lại sinh khí ấm êm cho tổ ấm gia đạo',
    'Hóa Quyền': 'thúc đẩy nhu cầu làm chủ nhà cửa, chỉnh trang nơi ở hoặc thay đổi sắp xếp trong gia đình theo kỷ cương rõ ràng',
    'Hóa Khoa': 'giúp chuyện nhà đất, giấy tờ cư trú minh bạch và giữ nề nếp gia đình hài hòa, văn minh',
    'Hóa Kỵ': 'dễ phát sinh bận tâm về chỗ ở, chi phí sửa sang hoặc sự căng thẳng dồn vào bầu không khí trong nhà',
  },
  quan_loc: {
    'Hóa Lộc': 'mở rộng cơ hội nghề nghiệp, tạo duyên gặp dự án thuận lợi và tăng sức hứng thú với chuyên môn',
    'Hóa Quyền': 'đẩy mạnh tính quyết đoán trong công việc, thúc ép đương số gánh vai trò dẫn dắt hoặc cạnh tranh vị thế rõ rệt',
    'Hóa Khoa': 'củng cố danh tiếng chuyên môn, dễ được công nhận năng lực qua thành tích, chứng chỉ và phong cách làm việc bài bản',
    'Hóa Kỵ': 'dồn áp lực trách nhiệm, khối lượng việc hoặc sự khắt khe vào công việc, buộc phải xử lý dứt điểm từng nút thắt quy trình',
  },
  no_boc: {
    'Hóa Lộc': 'mở rộng nhân duyên với bạn bè, khách hàng và cộng sự, dễ nhận thiện chí hỗ trợ từ mạng lưới bên ngoài',
    'Hóa Quyền': 'tạo vị thế áp đảo hoặc sự cạnh tranh ảnh hưởng với đồng nghiệp, đối tác và đội ngũ cấp dưới',
    'Hóa Khoa': 'thu hút những người bạn, cộng sự có học thức và đáng tin cậy, giúp hóa giải hiểu lầm trong hợp tác',
    'Hóa Kỵ': 'dễ phát sinh vướng mắc tín nhiệm với bạn bè, đối tác hoặc cấp dưới; cần rạch ròi quyền lợi để tránh mang tiếng hoặc chịu thiệt',
  },
  thien_di: {
    'Hóa Lộc': 'giúp bước ra ngoài xã hội gặp nhiều duyên lành, dễ tạo thiện cảm công chúng và thuận lợi khi đi xa công tác',
    'Hóa Quyền': 'thể hiện phong thái chủ động, bản lĩnh rõ nét trước đối tác bên ngoài nhưng cũng dễ gặp môi trường cạnh tranh mạnh',
    'Hóa Khoa': 'xây dựng hình ảnh công chúng lịch thiệp, uy tín và hay gặp quý nhân chỉ đường khi rời khỏi vùng an toàn',
    'Hóa Kỵ': 'tạo áp lực thích nghi ở môi trường bên ngoài, dễ vấp phải cạnh tranh ngầm hoặc cảm giác mỏi mệt khi giao tế xã hội kéo dài',
  },
  tat_ach: {
    'Hóa Lộc': 'giúp thể chất và nội tâm dễ chịu, phục hồi sức lực tốt và giữ được tâm trạng lạc quan kín đáo',
    'Hóa Quyền': 'khiến cơ thể và thần kinh dễ rơi vào trạng thái gồng cứng khi chịu áp lực cao, cần chủ động xả căng thẳng bằng vận động',
    'Hóa Khoa': 'tăng ý thức chăm sóc dưỡng sinh, dễ tìm đúng phương pháp phục hồi sức khỏe và giữ nội tâm điềm tĩnh',
    'Hóa Kỵ': 'chuyển hóa áp lực trực tiếp thành mệt mỏi cơ thể, rối loạn giấc ngủ hoặc nỗi lo kín đáo giấu trong lòng',
  },
  tai_bach: {
    'Hóa Lộc': 'tạo dòng tiền lưu thông thuận lợi, mở thêm kênh thu nhập gắn trực tiếp với nguồn lực đang xét',
    'Hóa Quyền': 'thúc đẩy tham vọng tài chính mạnh, chủ động xoay vốn hoặc kiểm soát chặt chiến lược kiếm tiền',
    'Hóa Khoa': 'giúp quản trị dòng tiền minh bạch, kế hoạch thu chi có kỷ luật và tránh rơi vào khủng hoảng thanh khoản',
    'Hóa Kỵ': 'gây áp lực xoay vòng dòng tiền, dễ phát sinh khoản chi ngoài dự tính hoặc tâm lý sốt ruột khi kiếm và giữ tiền',
  },
  tu_tuc: {
    'Hóa Lộc': 'tăng sự ấm áp gắn kết với con cái/thế hệ sau, đồng thời mở duyên giao tế vui vẻ và thuận lợi trong các dự án sáng tạo chung',
    'Hóa Quyền': 'tạo kỳ vọng và tính kiểm soát cao đối với con cái hoặc cách điều hành các thương vụ hùn hạp, hợp tác',
    'Hóa Khoa': 'giúp việc giáo dục con cái đi vào nề nếp nhẹ nhàng và tạo sự minh bạch trong giao tế hay hợp tác đầu tư',
    'Hóa Kỵ': 'dễ phát sinh nỗi lo về con cái, vướng bận trong giao tế cảm xúc thứ cấp hoặc rủi ro kẹt vốn khi hùn hạp làm ăn chung',
  },
  phu_the: {
    'Hóa Lộc': 'nuôi dưỡng thiện cảm, sự quan tâm ấm áp và mở ra cơ duyên thuận lợi trong chuyện tình cảm – hôn nhân',
    'Hóa Quyền': 'làm tăng cái tôi, nhu cầu dẫn dắt hoặc sự quyết liệt trong cách hai người trao đổi và định đoạt việc chung',
    'Hóa Khoa': 'giúp đời sống tình cảm giữ được sự tôn trọng, biết lắng nghe lý lẽ và hóa giải bất đồng bằng đối thoại văn minh',
    'Hóa Kỵ': 'dồn áp lực, sự nhạy cảm hoặc kỳ vọng khắt khe vào chuyện tình cảm – hôn nhân, dễ sinh hiểu lầm nếu thiếu lắng nghe',
  },
  huynh_de: {
    'Hóa Lộc': 'bổ trợ tốt cho tình cảm anh chị em, cộng sự ngang hàng và giúp kho tiền mặt (Điền Tài chi khố) dễ tích đọng hơn',
    'Hóa Quyền': 'tạo cá tính mạnh và sự chủ động rõ trong mối quan hệ anh em/đồng nghiệp ngang hàng lẫn việc quản lý quỹ tiền mặt',
    'Hóa Khoa': 'giữ hòa khí anh em minh bạch, đồng đội tin cậy và duy trì mức thanh khoản tài chính ổn định',
    'Hóa Kỵ': 'dễ phát sinh khoảng cách quan điểm với anh chị em/đồng đội ngang hàng hoặc gây áp lực rút tiền mặt đột xuất khỏi kho dự trữ',
  },
};

function buildCausalPhiTinhSentence(
  srcP: PalaceData,
  targetP: PalaceData,
  transformation: TransformationType,
  starName: string,
  selfKind: FlyingStarArrow['selfTransformationKind'],
): string {
  const srcSubject = SOURCE_DOMAIN_SUBJECT[srcP.palaceKey];
  const targetEffect = TARGET_EFFECT_BY_TRANSFORMATION[targetP.palaceKey][transformation];

  if (selfKind === 'tu_hoa_ban_cung') {
    const selfMeaning =
      transformation === 'Hóa Lộc'
        ? 'cơ hội đến nhanh nhưng cũng dễ tan hoặc tiêu tán nhanh nếu thiếu kế hoạch giữ thành quả'
        : transformation === 'Hóa Quyền'
          ? 'ý chí tự chủ bộc phát mạnh tại chỗ, dễ nóng vội tự quyết rồi đổi nhịp giữa chừng'
          : transformation === 'Hóa Khoa'
            ? 'có khả năng tự điều chỉnh bằng sự tỉnh táo và uy tín học thuật ngay khi gặp vướng mắc'
            : 'năng lượng dễ tự tạo áp lực và tự phá vỡ kế hoạch cũ, cần kỷ luật để tránh làm đi làm lại';
    return `Cung ${srcP.palaceName} (Can ${srcP.stem}) **Tự Hóa ${transformation}** tại sao **${starName}** ngay tại bản cung: ${srcSubject} tự xoay chuyển rất nhanh — ${selfMeaning}.`;
  }

  if (selfKind === 'tu_hoa_xuat_doi_cung') {
    return `Cung ${srcP.palaceName} (Can ${srcP.stem}) phóng **${transformation}** (**${starName}**) thẳng sang đối cung **${targetP.palaceName} (${targetP.branch})** (Tự Hóa xuất đối cung): ${srcSubject} tác động trực diện sang trục đối diện, ${targetEffect}.`;
  }

  return `Từ cung ${srcP.palaceName} (Can ${srcP.stem}) phi **${transformation}** (**${starName}**) sang cung **${targetP.palaceName} (${targetP.branch})**: ${srcSubject} trực tiếp ${targetEffect}.`;
}

function buildMultiArrowCombinedNarrative(
  srcP: PalaceData,
  targetP: PalaceData,
  arrows: FlyingStarArrow[],
): { label: string; narrative: string } {
  const types = arrows.map((a) => a.transformation);
  const typeSet = new Set(types);
  const starPairStr = arrows.map((a) => `${a.transformation} (${a.starName})`).join(' + ');
  const srcSubject = SOURCE_DOMAIN_SUBJECT[srcP.palaceKey];
  const targetRole = PALACE_EXTENDED_ROLES[targetP.palaceKey].shortRole;

  if (typeSet.has('Hóa Quyền') && typeSet.has('Hóa Kỵ')) {
    const hasExtraLoc = typeSet.has('Hóa Lộc');
    const hasExtraKhoa = typeSet.has('Hóa Khoa');
    return {
      label: hasExtraLoc
        ? 'Lộc + Quyền + Kỵ đồng nhập (Cơ hội lớn đi kèm tranh chấp kiểm soát)'
        : hasExtraKhoa
          ? 'Quyền + Khoa + Kỵ đồng nhập (Áp lực cao nhưng có tri thức hóa giải)'
          : 'Quyền + Kỵ đồng nhập (Áp lực kiểm soát & va chạm trực diện)',
      narrative: `Cung **${srcP.palaceName}** cùng lúc phóng **${starPairStr}** dồn vào cung **${targetP.palaceName} (${targetP.branch} — ${targetRole})**. Trong đời thực, điều này tạo nên mạch nhân quả hai mặt rất rõ: ${srcSubject} vừa đẩy mạnh tính chủ động, cái tôi và nhu cầu kiểm soát sang chuyện của cung **${targetP.palaceName}**, vừa mang theo áp lực, sự khắt khe và dễ sinh va chạm trực diện${hasExtraKhoa ? ' (may có **Hóa Khoa** đi cùng làm cầu nối đối thoại tỉnh táo)' : hasExtraLoc ? ' (đi kèm **Hóa Lộc** nên vừa có duyên gắn kết lớn vừa dễ sinh tranh luận về quyền chủ động)' : ' — cần chủ động hạ tông giọng kiểm soát để chuyển áp lực thành tinh thần trách nhiệm chung'}.`,
    };
  }

  if (typeSet.has('Hóa Lộc') && typeSet.has('Hóa Kỵ')) {
    return {
      label: 'Lộc + Kỵ đồng nhập (Có duyên và kỳ vọng lớn nhưng đi kèm lo toan, hao tổn)',
      narrative: `Cung **${srcP.palaceName}** cùng lúc phóng **${starPairStr}** vào cung **${targetP.palaceName} (${targetP.branch} — ${targetRole})**. Đây là mạch "Lộc Kỵ đồng cung" điển hình: ${srcSubject} mở ra nhiều duyên thuận và sự đầu tư tâm sức cho cung **${targetP.palaceName}**, nhưng càng kỳ vọng sâu lại càng dễ phát sinh băn khoăn, áp lực giữ gìn hoặc hao tổn công sức/tài nguyên nếu thiếu ranh giới chừng mực.`,
    };
  }

  if (typeSet.has('Hóa Lộc') && typeSet.has('Hóa Khoa')) {
    return {
      label: 'Lộc + Khoa đồng nhập (Quý nhân trợ lực & duyên lành minh bạch)',
      narrative: `Cung **${srcP.palaceName}** hội tụ cả **${starPairStr}** cùng đổ vào cung **${targetP.palaceName} (${targetP.branch} — ${targetRole})**. Đây là luồng nhân quả rất đẹp: ${srcSubject} vừa mở rộng cơ hội thuận lợi, vừa đem lại sự minh bạch, uy tín và quý nhân nâng đỡ bền vững cho cung **${targetP.palaceName}**.`,
    };
  }

  if (typeSet.has('Hóa Lộc') && typeSet.has('Hóa Quyền')) {
    return {
      label: 'Lộc + Quyền đồng nhập (Mở rộng quy mô & nắm quyền chủ động)',
      narrative: `Cung **${srcP.palaceName}** đồng thời phóng **${starPairStr}** vào cung **${targetP.palaceName} (${targetP.branch} — ${targetRole})**: ${srcSubject} tạo lực đẩy rất mạnh giúp chủ động nắm bắt cơ hội, mở rộng tầm ảnh hưởng và chuyển hóa kỳ vọng thành thành quả rõ rệt tại cung **${targetP.palaceName}**.`,
    };
  }

  if (typeSet.has('Hóa Khoa') && typeSet.has('Hóa Kỵ')) {
    return {
      label: 'Khoa + Kỵ đồng nhập (Có nút thắt nhưng luôn kèm lối gỡ bằng lý lẽ & học hỏi)',
      narrative: `Cung **${srcP.palaceName}** phóng song song **${starPairStr}** vào cung **${targetP.palaceName} (${targetP.branch} — ${targetRole})**: dù ${srcSubject} tạo ra sự bận tâm hay vướng mắc nhất định cho cung **${targetP.palaceName}**, song **Hóa Khoa** đi kèm giúp đương số giữ được tỉnh táo, có quý nhân tư vấn và giải quyết ổn thỏa bằng đối thoại minh bạch thay vì bế tắc.`,
    };
  }

  // Hóa Quyền + Hóa Khoa
  return {
    label: 'Quyền + Khoa đồng nhập (Uy tín chuyên môn đi đôi năng lực điều phối)',
    narrative: `Cung **${srcP.palaceName}** đồng thời phóng **${starPairStr}** vào cung **${targetP.palaceName} (${targetP.branch} — ${targetRole})**: ${srcSubject} vừa tạo vị thế chủ động vừa bảo chứng bằng sự chuẩn mực và uy tín cho cung **${targetP.palaceName}**.`,
  };
}

export function computeFlyingStarsByPalace(
  chart: ZiWeiChart,
): Record<PalaceKey, PalaceFlyingStars> {
  const starToPalace = new Map<string, PalaceData>();
  for (const p of chart.palaces) {
    for (const s of p.stars) {
      if (s.temporalLayer === 'natal' && !starToPalace.has(s.name)) {
        starToPalace.set(s.name, p);
      }
    }
  }

  const out = {} as Record<PalaceKey, PalaceFlyingStars>;

  for (const srcP of chart.palaces) {
    const tuHoaStars = getTuHoaForStem(srcP.stemIdx, chart.ruleConfig);
    const oppBranch = getOppositeBranch(srcP.branchIdx);

    const buildArrow = (idx: 0 | 1 | 2 | 3): FlyingStarArrow => {
      const transformation = TRANSFORMATION_TYPES[idx];
      const starName = tuHoaStars[idx];
      const targetP = starToPalace.get(starName) ?? srcP;
      const targetRole = PALACE_EXTENDED_ROLES[targetP.palaceKey].shortRole;

      let selfTransformationKind: FlyingStarArrow['selfTransformationKind'] = 'none';
      if (targetP.branchIdx === srcP.branchIdx) {
        selfTransformationKind = 'tu_hoa_ban_cung';
      } else if (targetP.branchIdx === oppBranch) {
        selfTransformationKind = 'tu_hoa_xuat_doi_cung';
      }
      const isSelfTransformation = selfTransformationKind !== 'none';

      return {
        transformation,
        starName,
        targetPalaceKey: targetP.palaceKey,
        targetPalaceName: targetP.palaceName,
        targetBranch: targetP.branch,
        targetExtendedRole: targetRole,
        isSelfTransformation,
        selfTransformationKind,
        causalSummaryVi: buildCausalPhiTinhSentence(
          srcP,
          targetP,
          transformation,
          starName,
          selfTransformationKind,
        ),
      };
    };

    const locTo = buildArrow(0);
    const quyenTo = buildArrow(1);
    const khoaTo = buildArrow(2);
    const kyTo = buildArrow(3);

    // Group arrows pointing to the same destination palace (multiArrowTargets)
    const groupedByTarget = new Map<PalaceKey, FlyingStarArrow[]>();
    for (const arrow of [locTo, quyenTo, khoaTo, kyTo]) {
      const list = groupedByTarget.get(arrow.targetPalaceKey) ?? [];
      list.push(arrow);
      groupedByTarget.set(arrow.targetPalaceKey, list);
    }

    const multiArrowTargets: MultiArrowTarget[] = [];
    for (const [targetKey, arrows] of groupedByTarget.entries()) {
      if (arrows.length < 2) continue;
      const targetP = chart.palaces.find((x) => x.palaceKey === targetKey) ?? srcP;
      const combined = buildMultiArrowCombinedNarrative(srcP, targetP, arrows);
      multiArrowTargets.push({
        targetPalaceKey: targetKey,
        targetPalaceName: targetP.palaceName,
        targetBranch: targetP.branch,
        targetExtendedRole: PALACE_EXTENDED_ROLES[targetKey].shortRole,
        transformations: arrows.map((a) => a.transformation),
        starNames: arrows.map((a) => a.starName),
        arrows,
        combinedPatternLabel: combined.label,
        combinedCausalVi: combined.narrative,
      });
    }

    out[srcP.palaceKey] = {
      sourcePalaceKey: srcP.palaceKey,
      sourcePalaceName: srcP.palaceName,
      sourceBranch: srcP.branch,
      sourceStem: srcP.stem,
      locTo,
      quyenTo,
      khoaTo,
      kyTo,
      multiArrowTargets,
    };
  }

  return out;
}

/* ============================================================================
   LAYER 5: 4 ANNUAL DOMAIN PACKS (4 TRỤ CỘT VẬN HẠN NĂM)
============================================================================ */

interface AnnualDomainSpec {
  key: AnnualDomainKey;
  title: string;
  primaryPalace: PalaceKey;
  corePalaces: Array<{ key: PalaceKey; roleInDomain: string }>;
}

const ANNUAL_DOMAIN_SPECS: readonly AnnualDomainSpec[] = [
  {
    key: 'career',
    title: 'Sự nghiệp và Công việc',
    primaryPalace: 'quan_loc',
    corePalaces: [
      { key: 'quan_loc', roleInDomain: 'Trục chính công việc, chuyên môn & vị thế sự nghiệp' },
      { key: 'menh', roleInDomain: 'Nội lực, tư duy ra quyết định & bản lĩnh thực thi' },
      { key: 'thien_di', roleInDomain: 'Môi trường xã hội bên ngoài, xuất hành & cơ hội mở rộng' },
      { key: 'no_boc', roleInDomain: 'Đồng nghiệp, đối tác, cấp dưới & khách hàng' },
      { key: 'tu_tuc', roleInDomain: 'Dự án hợp tác, hùn hạp & sáng kiến mới' },
    ],
  },
  {
    key: 'finance',
    title: 'Tài chính',
    primaryPalace: 'tai_bach',
    corePalaces: [
      { key: 'tai_bach', roleInDomain: 'Dòng tiền lưu thông, thu nhập chủ động & thói quen chi tiêu' },
      { key: 'huynh_de', roleInDomain: 'Điền Tài chi khố — kho tiền mặt, thanh khoản & tích lũy thực tế' },
      { key: 'quan_loc', roleInDomain: 'Nguồn tạo tài chính từ năng lực chuyên môn & công việc' },
      { key: 'dien_trach', roleInDomain: 'Tài sản cố định dài hạn & tích sản bất động sản' },
      { key: 'phuc_duc', roleInDomain: 'Nguồn sinh tài (đối cung Tài Bạch) & tư duy giá trị' },
    ],
  },
  {
    key: 'love',
    title: 'Tình cảm và Hôn nhân',
    primaryPalace: 'phu_the',
    corePalaces: [
      { key: 'phu_the', roleInDomain: 'Trục chính hôn nhân, phối ngẫu & cam kết lứa đôi' },
      { key: 'menh', roleInDomain: 'Cái tôi, cách yêu & phản xạ cảm xúc của đương số' },
      { key: 'phuc_duc', roleInDomain: 'Hậu thuẫn tinh thần cho hôn nhân & độ ấm nội tâm' },
      { key: 'tu_tuc', roleInDomain: 'Cung đào hoa thứ cấp, cảm xúc lãng mạn & chuyện con cái' },
      { key: 'no_boc', roleInDomain: 'Môi trường gặp gỡ nhân duyên mới & các mối giao tế xung quanh' },
    ],
  },
  {
    key: 'family',
    title: 'Gia đạo và Điền trạch',
    primaryPalace: 'dien_trach',
    corePalaces: [
      { key: 'dien_trach', roleInDomain: 'Nhà cửa, không gian cư trú, tích sản & hòa khí gia đình' },
      { key: 'phu_mau', roleInDomain: 'Cha mẹ, trưởng bối, nền nếp gia phong & giấy tờ nhà đất' },
      { key: 'huynh_de', roleInDomain: 'Anh chị em ruột & tài sản lưu động nâng đỡ mái ấm' },
      { key: 'tu_tuc', roleInDomain: 'Con cái, thế hệ kế cận & tin vui mở rộng gia đình' },
      { key: 'phuc_duc', roleInDomain: 'Phúc ấm dòng tộc & nền tảng tinh thần chung của gia đạo' },
    ],
  },
];

function computeHeadlineTag(
  domainKey: AnnualDomainKey,
  opportunities: string[],
  risks: string[],
  doubleStars: DoubleStarResonance[],
): string {
  const hasDoubleLoc = doubleStars.some((d) => d.pairName === 'Song Lộc');
  const hasDoubleKy = doubleStars.some((d) => d.pairName === 'Song Kỵ');
  const hasDoubleMa = doubleStars.some((d) => d.pairName === 'Song Mã');
  const hasDoubleHongDao = doubleStars.some(
    (d) => d.pairName === 'Song Hồng Loan' || d.pairName === 'Song Đào Hoa',
  );
  const hasDoubleKhoiViet = doubleStars.some((d) => d.pairName === 'Song Khôi/Việt');
  const hasDoubleTangHo = doubleStars.some(
    (d) => d.pairName === 'Song Bạch Hổ' || d.pairName === 'Song Tang Môn',
  );
  const hasDoubleKhocHu = doubleStars.some(
    (d) => d.pairName === 'Song Khốc' || d.pairName === 'Song Hư',
  );
  const hasDoubleKiep = doubleStars.some((d) => d.pairName === 'Song Kiếp Sát');
  const hasHeavyRisk = risks.length >= 2 || hasDoubleKy || hasDoubleKiep;
  const hasStrongOpp = opportunities.length >= 2 || hasDoubleLoc || hasDoubleKhoiViet;

  switch (domainKey) {
    case 'career':
      if (hasDoubleMa && hasStrongOpp) return 'Dịch chuyển mở cơ hội bứt phá, nên chủ động tiên phong và giữ kỷ luật';
      if (hasDoubleKy || hasHeavyRisk) return 'Áp lực tái cấu trúc và cạnh tranh cao, cần minh bạch quy trình và tránh nóng vội';
      if (hasDoubleKhoiViet || hasDoubleLoc) return 'Có quý nhân nâng đỡ và điểm sáng mở rộng vai trò chuyên môn';
      return 'Vận trình đòi hỏi củng cố năng lực lõi, giữ nhịp ổn định và chọn đúng cộng sự';

    case 'finance':
      if (hasDoubleLoc && hasHeavyRisk) return 'Thu nhập có nguồn nhưng chi tiêu đột biến, kỵ đầu tư mạo hiểm và hùn hạp';
      if (hasDoubleLoc) return 'Dòng tiền hanh thông, thuận tích lũy từ chuyên môn và giữ kỷ luật kho tài';
      if (hasDoubleKy || hasDoubleKiep) return 'Biến động dòng tiền và áp lực chi phí, ưu tiên giữ tiền mặt và tránh bảo lãnh';
      return hasStrongOpp
        ? 'Thu chi cân đối theo tiến độ công việc, phù hợp tích lũy bền từng bước'
        : 'Cần kiểm soát chặt ngân sách lưu động và tránh rót vốn theo cảm tính';

    case 'love':
      if (hasDoubleHongDao && hasHeavyRisk) return 'Nhân duyên sôi nổi nhưng dễ thử thách cái tôi, cần giao tiếp rõ ràng';
      if (hasDoubleHongDao) return 'Duyên lành khởi sắc, dễ mở ra kết nối mới hoặc bước tiến gắn kết';
      if (hasDoubleKhocHu || hasDoubleKy || hasHeavyRisk) return 'Dễ nhạy cảm nội tâm hoặc lệch nhịp kỳ vọng, cần đối thoại mềm mỏng';
      return 'Nhịp tình cảm cần sự kiên nhẫn lắng nghe và cân bằng công việc với đời sống riêng';

    case 'family':
      if (hasDoubleTangHo || hasHeavyRisk) return 'Cần ưu tiên chăm sóc sức khỏe người thân và minh bạch giấy tờ điền sản';
      if (hasDoubleMa) return 'Có nhịp dịch chuyển chỗ ở, sửa sang không gian sống hoặc đi xa cùng gia đình';
      if (hasDoubleLoc || hasStrongOpp) return 'Gia đạo tương đối yên ấm, thuận lợi củng cố tổ ấm và tích sản dài hạn';
      return 'Giữ nề nếp gia đình hài hòa, thận trọng các khoản chi lớn cho nhà cửa';
  }
}

export function computeAnnualDomainPacks(
  chart: ZiWeiChart,
  palaceElementDynamics: Record<PalaceKey, PalaceElementDynamics>,
  palaceContext: Record<PalaceKey, PalaceExtendedContext>,
  doubleStarResonances: DoubleStarResonance[],
  flyingStarsByPalace: Record<PalaceKey, PalaceFlyingStars>,
  annualStars: AnnualStarPlacement[],
): Record<AnnualDomainKey, AnnualDomainPack> {
  const byBranch = new Map<number, PalaceData>(chart.palaces.map((p) => [p.branchIdx, p]));
  const targetYear = chart.annualLayer.targetYear;
  const lunarAge = chart.annualLayer.lunarAge;
  const activeMajorPeriod = chart.annualLayer.activeMajorPeriod;
  const luuThaiTuePalace = byBranch.get(chart.annualLayer.luuThaiTueBranchIdx)!;
  const tieuHanBranchIdx = computeTieuHanBranch(
    chart.pillars.year.branchIdx,
    lunarAge,
    chart.input.gender,
  );
  const tieuHanPalace = byBranch.get(tieuHanBranchIdx)!;

  const out = {} as Record<AnnualDomainKey, AnnualDomainPack>;

  for (const spec of ANNUAL_DOMAIN_SPECS) {
    const linkedKeys: PalaceKey[] = spec.corePalaces.map((c) => c.key);
    const roleMap = new Map<PalaceKey, string>(
      spec.corePalaces.map((c) => [c.key, c.roleInDomain]),
    );

    // Include active Đại Hạn / Tiểu Hạn palace if not already in core list (contextual linkage)
    if (activeMajorPeriod && !linkedKeys.includes(activeMajorPeriod.palaceKey)) {
      linkedKeys.push(activeMajorPeriod.palaceKey);
      roleMap.set(
        activeMajorPeriod.palaceKey,
        `Cung Đại Hạn ${activeMajorPeriod.startAge}–${activeMajorPeriod.endAge} tuổi (khung bối cảnh 10 năm)`,
      );
    }
    if (!linkedKeys.includes(tieuHanPalace.palaceKey)) {
      linkedKeys.push(tieuHanPalace.palaceKey);
      roleMap.set(tieuHanPalace.palaceKey, `Cung Tiểu Hạn năm ${targetYear}`);
    }

    const coreKeySet = new Set(spec.corePalaces.map((c) => c.key));
    const linkedKeySet = new Set(linkedKeys);

    const palaceSnapshots: AnnualDomainPalaceSnapshot[] = linkedKeys.map((pk) => {
      const ctx = palaceContext[pk];
      const elem = palaceElementDynamics[pk];
      return {
        palaceKey: pk,
        palaceName: ctx.palaceName,
        branch: ctx.branch,
        stem: ctx.stem,
        element: ctx.element,
        roleInDomain: roleMap.get(pk) ?? ctx.extendedRoles.shortRole,
        majorStars:
          ctx.majorStars.length > 0
            ? ctx.majorStars.map((m) => `${m.name} (${m.brightnessLabel})`)
            : ctx.borrowedMajorStars.length > 0
              ? [
                  `Vô Chính Diệu (chiếu từ ${ctx.borrowedMajorStars[0].fromPalaceName}: ${ctx.borrowedMajorStars.map((b) => `${b.name} (${b.brightnessLabel})`).join(', ')})`,
                ]
              : ['Vô Chính Diệu'],
        auspiciousStars: ctx.auxiliaryGroups.auspiciousAndRescue.slice(0, 8),
        maleficStars: ctx.auxiliaryGroups.maleficAndChallenging.slice(0, 8),
        trangSinh: ctx.trangSinhStage.name,
        hasTuan: ctx.hasTuan,
        hasTriet: ctx.hasTriet,
        annualStars: ctx.annualStarsAtPalace,
        elementHighlight: elem.summaryVi,
      };
    });

    const relevantDoubleStars = doubleStarResonances.filter(
      (r) => coreKeySet.has(r.activatedPalaceKey) || coreKeySet.has(r.natalPalaceKey),
    );

    // Flying stars: from core palaces (priority to primary + 2nd palace) or flying Kỵ/Lộc into primary palace
    const relevantFlyingStars: AnnualDomainPack['relevantFlyingStars'] = [];
    const primaryFlight = flyingStarsByPalace[spec.primaryPalace];
    for (const arrow of [
      primaryFlight.locTo,
      primaryFlight.quyenTo,
      primaryFlight.khoaTo,
      primaryFlight.kyTo,
    ]) {
      relevantFlyingStars.push({
        sourcePalaceName: primaryFlight.sourcePalaceName,
        sourceStem: primaryFlight.sourceStem,
        arrow,
      });
    }
    // Also surface any Tự Hóa or Hóa Kỵ / Hóa Lộc on other core palaces
    for (const core of spec.corePalaces.slice(1)) {
      const f = flyingStarsByPalace[core.key];
      for (const arrow of [f.locTo, f.kyTo]) {
        if (arrow.isSelfTransformation || coreKeySet.has(arrow.targetPalaceKey)) {
          relevantFlyingStars.push({
            sourcePalaceName: f.sourcePalaceName,
            sourceStem: f.sourceStem,
            arrow,
          });
        }
      }
    }

    const relevantLuuTuHoa = annualStars
      .filter((a) => a.category === 'tu_hoa_luu' && linkedKeySet.has(a.palaceKey))
      .map((a) => ({
        type: a.baseStarName as TransformationType,
        starName: a.targetStarName ?? a.name,
        palaceKey: a.palaceKey,
        palaceName: a.palaceName,
      }));

    // Deterministic opportunity & risk flags
    const opportunityFlags: string[] = [];
    const riskFlags: string[] = [];

    for (const r of relevantDoubleStars) {
      if (r.polarity === 'cat') {
        opportunityFlags.push(`${r.pairName} tại cung ${r.activatedPalaceName} (${r.matchTypeLabel})`);
      } else if (r.polarity === 'hung') {
        riskFlags.push(`${r.pairName} tại cung ${r.activatedPalaceName} (${r.matchTypeLabel})`);
      }
    }

    for (const lth of relevantLuuTuHoa) {
      if (lth.type === 'Hóa Kỵ') {
        riskFlags.push(`Lưu Hóa Kỵ (${lth.starName}) kích hoạt cung ${lth.palaceName}`);
      } else {
        opportunityFlags.push(`Lưu ${lth.type} (${lth.starName}) trợ lực cung ${lth.palaceName}`);
      }
    }

    for (const snap of palaceSnapshots.slice(0, 3)) {
      if (snap.auspiciousStars.some((s) => /Lộc Tồn|Thiên Khôi|Thiên Việt|Hóa Lộc|Hóa Khoa|Thiên Giải|Ân Quang/.test(s))) {
        opportunityFlags.push(`Cung ${snap.palaceName} có cát/phúc tinh trợ lực (${snap.auspiciousStars.slice(0, 3).join(', ')})`);
      }
      if (snap.maleficStars.some((s) => /Địa Không|Địa Kiếp|Kình Dương|Đà La|Hóa Kỵ|Đại Hao|Tiểu Hao|Bạch Hổ/.test(s))) {
        riskFlags.push(`Cung ${snap.palaceName} mang sát/hao tinh bản mệnh (${snap.maleficStars.slice(0, 3).join(', ')})`);
      }
    }

    // Specific classical warning: Tử Tức – Nô Bộc with Lưu Kỵ or Tự Hóa Kỵ => kỵ hùn hạp
    const tuTucOrNoBocKy =
      relevantLuuTuHoa.some(
        (x) => x.type === 'Hóa Kỵ' && (x.palaceKey === 'tu_tuc' || x.palaceKey === 'no_boc'),
      ) ||
      flyingStarsByPalace.tu_tuc.kyTo.isSelfTransformation ||
      flyingStarsByPalace.no_boc.kyTo.isSelfTransformation;
    if (tuTucOrNoBocKy && (spec.key === 'career' || spec.key === 'finance')) {
      riskFlags.push(
        'Trục Tử Tức – Nô Bộc chịu tác động Lưu Kỵ hoặc Tự Hóa Kỵ: đặc biệt kiêng kỵ hùn hạp vốn, đứng tên chung hay cho vay thiếu đảm bảo.',
      );
    }

    const majorPeriodTouchesDomain = Boolean(
      activeMajorPeriod && coreKeySet.has(activeMajorPeriod.palaceKey),
    );

    const dedupOpp = [...new Set(opportunityFlags)].slice(0, 6);
    const dedupRisk = [...new Set(riskFlags)].slice(0, 6);

    out[spec.key] = {
      domainKey: spec.key,
      domainTitle: spec.title,
      targetYear,
      yearPillarLabel: chart.annualLayer.yearPillar.label,
      lunarAge,
      headlineTag: computeHeadlineTag(spec.key, dedupOpp, dedupRisk, relevantDoubleStars),
      linkedPalaceKeys: linkedKeys,
      palaceSnapshots,
      activeMajorPeriod,
      majorPeriodTouchesDomain,
      luuThaiTuePalaceKey: luuThaiTuePalace.palaceKey,
      luuThaiTuePalaceName: luuThaiTuePalace.palaceName,
      tieuHanPalaceKey: tieuHanPalace.palaceKey,
      tieuHanPalaceName: tieuHanPalace.palaceName,
      relevantDoubleStars,
      relevantFlyingStars: relevantFlyingStars.slice(0, 8),
      relevantLuuTuHoa,
      opportunityFlags: dedupOpp,
      riskFlags: dedupRisk,
    };
  }

  return out;
}

/* ============================================================================
   LAYER 6: CHART SYNTHESIS GRAPH (TỔNG HỢP TOÀN BÀN: 6 TRỤC, CUNG ĐẸP/YẾU, ĐIỂM TỤ PHI TINH)
============================================================================ */

const SIX_OPPOSITE_AXES_SPEC: ReadonlyArray<{
  axisId: OppositeAxisEvaluation['axisId'];
  title: string;
  palaceA: PalaceKey;
  palaceB: PalaceKey;
  relationMeaning: string;
}> = [
  {
    axisId: 'menh_di',
    title: 'Trục Mệnh – Thiên Di (Bản ngã bên trong ↔ Môi trường xã hội bên ngoài)',
    palaceA: 'menh',
    palaceB: 'thien_di',
    relationMeaning: 'quyết định sự đồng điệu giữa cốt cách tự thân với khả năng hội nhập, đi xa và tạo ảnh hưởng bên ngoài',
  },
  {
    axisId: 'quan_phu',
    title: 'Trục Quan Lộc – Phu Thê (Sự nghiệp ↔ Hôn nhân & Bạn đời)',
    palaceA: 'quan_loc',
    palaceB: 'phu_the',
    relationMeaning: 'phản ánh độ nâng đỡ hay giằng co giữa áp lực công việc với đời sống tình cảm – tổ ấm',
  },
  {
    axisId: 'tai_phuc',
    title: 'Trục Tài Bạch – Phúc Đức (Dòng tiền lưu thông ↔ Nội tâm & Nguồn sinh tài)',
    palaceA: 'tai_bach',
    palaceB: 'phuc_duc',
    relationMeaning: 'cho thấy tư duy giá trị và độ bình an tinh thần có đang nuôi dưỡng năng lực kiếm – giữ tiền hay không',
  },
  {
    axisId: 'dien_tu',
    title: 'Trục Điền Trạch – Tử Tức (Tổ ấm & Tích sản ↔ Con cái, Giao tế & Hùn hạp)',
    palaceA: 'dien_trach',
    palaceB: 'tu_tuc',
    relationMeaning: 'liên kết trực tiếp sự ổn định nhà cửa – gia đạo với đời sống con cái và mức độ an toàn của các dự án hợp tác bên ngoài',
  },
  {
    axisId: 'phu_tat',
    title: 'Trục Phụ Mẫu – Tật Ách (Gia đình gốc, Cấp trên & Pháp lý ↔ Sức khỏe & Nội tâm riêng tư)',
    palaceA: 'phu_mau',
    palaceB: 'tat_ach',
    relationMeaning: 'phản ánh dấu ấn từ cha mẹ/cấp trên và áp lực thủ tục công việc lên sức bền thể chất cùng thế giới cảm xúc kín đáo',
  },
  {
    axisId: 'huynh_no',
    title: 'Trục Huynh Đệ – Nô Bộc (Anh em & Kho tiền mặt ↔ Bạn bè, Đối tác & Khách hàng)',
    palaceA: 'huynh_de',
    palaceB: 'no_boc',
    relationMeaning: 'cho biết mạng lưới bên ngoài (đối tác, bạn bè, nhân sự) đang bổ sung thêm nguồn lực hay làm hao hụt kho tiền mặt tích lũy',
  },
];

function scorePalaceStructureForSynthesis(
  ctx: PalaceExtendedContext,
  elemDyn: PalaceElementDynamics,
): { score: number; headline: string; evidence: string } {
  let score = 0;
  const reasonsPos: string[] = [];
  const reasonsNeg: string[] = [];

  if (ctx.majorStars.length > 0) {
    for (const m of ctx.majorStars) {
      if (m.brightness === 'M' || m.brightness === 'V') {
        score += 3;
        reasonsPos.push(`${m.name} (${m.brightnessLabel})`);
      } else if (m.brightness === 'Đ') {
        score += 2;
        reasonsPos.push(`${m.name} (${m.brightnessLabel})`);
      } else if (m.brightness === 'H') {
        score -= 2;
        reasonsNeg.push(`${m.name} (${m.brightnessLabel})`);
      } else {
        score += 1;
      }
      if (m.tuHoaNatal === 'Hóa Lộc' || m.tuHoaNatal === 'Hóa Khoa' || m.tuHoaNatal === 'Hóa Quyền') {
        score += 2;
        reasonsPos.push(`${m.name} ${m.tuHoaNatal}`);
      } else if (m.tuHoaNatal === 'Hóa Kỵ') {
        score -= 3;
        reasonsNeg.push(`${m.name} Hóa Kỵ`);
      }
    }
  } else {
    // Vô Chính Diệu
    if (ctx.hasTuan || ctx.hasTriet) {
      score += 2;
      reasonsPos.push(`Vô Chính Diệu đắc ${ctx.hasTuan && ctx.hasTriet ? 'Tuần – Triệt' : ctx.hasTuan ? 'Tuần' : 'Triệt'} che chở`);
    } else {
      score -= 1;
      reasonsNeg.push('Vô Chính Diệu không có Tuần/Triệt trấn trực tiếp');
    }
    if (ctx.borrowedMajorStars.some((b) => b.brightness === 'M' || b.brightness === 'V')) {
      score += 1;
      reasonsPos.push(`được ${formatMajorStarEntries(ctx.borrowedMajorStars, { style: 'short' })} từ đối cung ${ctx.relations.xungChieu.palaceName} chiếu sáng`);
    }
  }

  const strongGood = ctx.auxiliaryGroups.auspiciousAndRescue.filter((s) =>
    /Lộc Tồn|Tả Phụ|Hữu Bật|Văn Xương|Văn Khúc|Thiên Khôi|Thiên Việt|Hóa Lộc|Hóa Khoa|Ân Quang|Thiên Quý|Thiên Giải/.test(s),
  );
  const heavyMalefic = ctx.auxiliaryGroups.maleficAndChallenging.filter((s) =>
    /Kình Dương|Đà La|Hỏa Tinh|Linh Tinh|Địa Không|Địa Kiếp|Hóa Kỵ|Thiên Hình|Bạch Hổ/.test(s),
  );

  score += Math.min(4, strongGood.length * 1.2);
  score -= Math.min(5, heavyMalefic.length * 1.4);

  if (strongGood.length > 0) reasonsPos.push(`cát tinh ${strongGood.slice(0, 3).join(', ')}`);
  if (heavyMalefic.length > 0) reasonsNeg.push(`sát/áp lực tinh ${heavyMalefic.slice(0, 3).join(', ')}`);
  if (elemDyn.hasConflictMediation) {
    score += 1.5;
    reasonsPos.push(elemDyn.conflictMediations[0].mechanismLabel);
  }
  if (ctx.trangSinhStage.energyPhase === 'vượng') score += 1;
  else if (ctx.trangSinhStage.energyPhase === 'suy_tĩnh') score -= 0.5;
  if (ctx.relations.giapNotes.some((n) => /Tả Phụ|Văn Xương|Nhật Nguyệt|Khôi – Việt/.test(n))) score += 1.5;
  if (ctx.relations.giapNotes.some((n) => /Không – Địa Kiếp|Kình Dương – Đà La/.test(n))) score -= 1;

  const rounded = Math.round(score * 10) / 10;
  const headline =
    rounded >= 4
      ? 'Trụ cột vững sáng, giàu lực nâng đỡ'
      : rounded >= 1
        ? 'Cấu trúc khá cân bằng, phát huy tốt khi đi đúng nhịp'
        : rounded >= -1.5
          ? 'Đan xen cơ hội và lực cản, cần chủ động tiết chế'
          : 'Mắt xích nhiều áp lực nhất, cần ưu tiên quản trị và hóa giải';

  const evidenceParts: string[] = [];
  if (reasonsPos.length > 0) evidenceParts.push(`Điểm tựa: ${reasonsPos.slice(0, 3).join('; ')}.`);
  if (reasonsNeg.length > 0) evidenceParts.push(`Lực cản: ${reasonsNeg.slice(0, 3).join('; ')}.`);
  if (ctx.isBodyPalace) evidenceParts.push('Đồng thời là cung An Thân (trọng tâm hậu vận).');

  return {
    score: rounded,
    headline,
    evidence: evidenceParts.join(' ') || `Vận hành bình hòa trên đất ${ctx.trangSinhStage.name}.`,
  };
}

export function computeChartSynthesisGraph(
  chart: ZiWeiChart,
  palaceElementDynamics: Record<PalaceKey, PalaceElementDynamics>,
  palaceContext: Record<PalaceKey, PalaceExtendedContext>,
  flyingStarsByPalace: Record<PalaceKey, PalaceFlyingStars>,
  doubleStarResonances: DoubleStarResonance[],
): ChartSynthesisGraph {
  const menhPalace = chart.palaces.find((p) => p.isMenh)!;
  const thanPalace = chart.palaces.find((p) => p.isThan) ?? menhPalace;
  const bodyFocus = getBodyPalaceFocus(thanPalace.palaceKey) ?? {
    palaceKey: thanPalace.palaceKey,
    palaceName: thanPalace.palaceName,
    headline: `Thân cư ${thanPalace.palaceName}`,
    midLifeShift: `Từ trung vận trở đi, trọng tâm cuộc đời chuyển rõ sang phương diện ${thanPalace.palaceName}.`,
    strategicMeaning: `Củng cố cung ${thanPalace.palaceName} sẽ tạo đà vững chắc cho hậu vận.`,
  };

  const describeRuler = (role: 'Mệnh Chủ' | 'Thân Chủ', starName: string): string => {
    const host = chart.palaces.find((p) => p.stars.some((s) => s.name === starName));
    if (!host) return `${role} **${starName}**`;
    const starObj = host.stars.find((s) => s.name === starName);
    const formatted = formatStarWithBrightness(starName, starObj?.brightness, { bold: true, style: 'short' });
    const malefics = host.stars
      .filter((s) => MAJOR_MALEFIC_TRACKED.has(s.name))
      .map((s) => s.name);
    const flags = [
      host.hasTuan ? 'Tuần' : '',
      host.hasTriet ? 'Triệt' : '',
      malefics.length > 0 ? `đồng cung ${malefics.slice(0, 2).join(', ')}` : '',
    ].filter(Boolean);
    return `${role} ${formatted} đóng tại cung **${host.palaceName} (${host.branch})**${flags.length ? ` (${flags.join(', ')})` : ' (thế đứng tương đối yên ổn)'}`;
  };

  const tuanPalaces = chart.palaces.filter((p) => p.hasTuan).map((p) => `${p.palaceName} (${p.branch})`);
  const trietPalaces = chart.palaces.filter((p) => p.hasTriet).map((p) => `${p.palaceName} (${p.branch})`);

  // Score all 12 palaces deterministically to identify strongest & weakest + evaluate 6 axes
  const palaceScoreMap = new Map<PalaceKey, { score: number; headline: string; evidence: string }>();
  const rankedList: RankedPalaceHighlight[] = [];

  for (const p of chart.palaces) {
    const ctx = palaceContext[p.palaceKey];
    const elemDyn = palaceElementDynamics[p.palaceKey];
    const evalRes = scorePalaceStructureForSynthesis(ctx, elemDyn);
    palaceScoreMap.set(p.palaceKey, evalRes);
    rankedList.push({
      palaceKey: p.palaceKey,
      palaceName: p.palaceName,
      branch: p.branch,
      strengthScore: evalRes.score,
      headline: evalRes.headline,
      evidenceSummary: evalRes.evidence,
    });
  }

  const sortedDesc = [...rankedList].sort((a, b) => b.strengthScore - a.strengthScore);
  const strongestPalaces = sortedDesc.slice(0, 3);
  const weakestPalaces = [...sortedDesc].reverse().slice(0, 3);

  const briefPalaceCore = (pk: PalaceKey): string => {
    const c = palaceContext[pk];
    const majors =
      c.majorStars.length > 0
        ? formatMajorStarEntries(c.majorStars, { bold: true, style: 'short' })
        : c.borrowedMajorStars.length > 0
          ? `**Vô Chính Diệu** (chiếu từ ${c.relations.xungChieu.palaceName}: ${formatMajorStarEntries(c.borrowedMajorStars, { style: 'short' })})`
          : '**Vô Chính Diệu**';
    const tt = [c.hasTuan ? 'Tuần' : '', c.hasTriet ? 'Triệt' : ''].filter(Boolean).join('/');
    return `Cung **${c.palaceName} (${c.branch}${c.isBodyPalace ? ', An Thân' : ''}${tt ? `, ${tt}` : ''})** có ${majors}`;
  };

  const sixAxes: OppositeAxisEvaluation[] = SIX_OPPOSITE_AXES_SPEC.map((spec) => {
    const scA = palaceScoreMap.get(spec.palaceA)?.score ?? 0;
    const scB = palaceScoreMap.get(spec.palaceB)?.score ?? 0;
    const sum = scA + scB;
    const diff = Math.abs(scA - scB);
    let dynamicType: OppositeAxisEvaluation['dynamicType'] = 'can_bang';
    let dynamicLabel = 'Cân bằng, bổ trợ có điều kiện';

    if (sum >= 4 && scA >= 0 && scB >= 0) {
      dynamicType = 'nang_do';
      dynamicLabel = 'Hai đầu trục nâng đỡ nhau rõ rệt';
    } else if (scA <= -1.5 || scB <= -1.5 || diff >= 4.5) {
      dynamicType = 'giang_co';
      dynamicLabel = 'Có độ lệch hoặc giằng co giữa hai đầu trục';
    }

    const strongerSide = scA >= scB ? palaceContext[spec.palaceA].palaceName : palaceContext[spec.palaceB].palaceName;
    const weakerSide = scA >= scB ? palaceContext[spec.palaceB].palaceName : palaceContext[spec.palaceA].palaceName;
    const sumA = briefPalaceCore(spec.palaceA);
    const sumB = briefPalaceCore(spec.palaceB);

    const axisNarrativeVi =
      dynamicType === 'nang_do'
        ? `${sumA} đối ứng với ${sumB}. Hai đầu trục bổ trợ khá thuận, ${spec.relationMeaning} theo chiều hướng tích cực và bền nhịp.`
        : dynamicType === 'giang_co'
          ? `${sumA} đối ứng với ${sumB}. Đầu **${strongerSide}** có thế chủ động hơn trong khi đầu **${weakerSide}** chịu nhiều lực cản hơn — cần lấy thế mạnh của **${strongerSide}** làm điểm tựa kéo đỡ cho **${weakerSide}** thay vì để áp lực một bên kéo tụt bên kia.`
          : `${sumA} đối ứng với ${sumB}. Hai đầu trục giữ thế cân bằng tương đối, ${spec.relationMeaning} phụ thuộc lớn vào nhịp Đại Hạn và sự chủ động điều tiết của đương số.`;

    return {
      axisId: spec.axisId,
      title: spec.title,
      palaceAKey: spec.palaceA,
      palaceAName: palaceContext[spec.palaceA].palaceName,
      palaceBKey: spec.palaceB,
      palaceBName: palaceContext[spec.palaceB].palaceName,
      dynamicType,
      dynamicLabel,
      palaceASummary: sumA,
      palaceBSummary: sumB,
      axisNarrativeVi,
    };
  });

  // Incoming Phi Tinh Convergence across all 12 palaces
  const incomingGood = new Map<PalaceKey, PhiTinhConvergenceHub['incomingDetails']>();
  const incomingKy = new Map<PalaceKey, PhiTinhConvergenceHub['incomingDetails']>();

  for (const srcKey of Object.keys(flyingStarsByPalace) as PalaceKey[]) {
    const fl = flyingStarsByPalace[srcKey];
    for (const arrow of [fl.locTo, fl.khoaTo]) {
      const list = incomingGood.get(arrow.targetPalaceKey) ?? [];
      list.push({
        sourcePalaceKey: fl.sourcePalaceKey,
        sourcePalaceName: fl.sourcePalaceName,
        transformation: arrow.transformation,
        starName: arrow.starName,
      });
      incomingGood.set(arrow.targetPalaceKey, list);
    }
    const kyList = incomingKy.get(fl.kyTo.targetPalaceKey) ?? [];
    kyList.push({
      sourcePalaceKey: fl.sourcePalaceKey,
      sourcePalaceName: fl.sourcePalaceName,
      transformation: fl.kyTo.transformation,
      starName: fl.kyTo.starName,
    });
    incomingKy.set(fl.kyTo.targetPalaceKey, kyList);
  }

  const buildHubList = (
    sourceMap: Map<PalaceKey, PhiTinhConvergenceHub['incomingDetails']>,
    kind: 'vitality' | 'bottleneck',
  ): PhiTinhConvergenceHub[] => {
    const hubs: PhiTinhConvergenceHub[] = [];
    for (const [pk, details] of sourceMap.entries()) {
      if (details.length === 0) continue;
      const ctx = palaceContext[pk];
      const sourcesLabel = details
        .slice(0, 4)
        .map((d) => `${d.sourcePalaceName} (${d.transformation} ${d.starName})`)
        .join(', ');
      hubs.push({
        palaceKey: pk,
        palaceName: ctx.palaceName,
        branch: ctx.branch,
        extendedRole: ctx.extendedRoles.shortRole,
        count: details.length,
        incomingDetails: details,
        summaryVi:
          kind === 'vitality'
            ? `Cung **${ctx.palaceName} (${ctx.branch})** là điểm tụ sinh lực toàn bàn khi nhận tới **${details.length} luồng Lộc/Khoa** từ ${sourcesLabel} — đây là đòn bẩy dễ sinh cơ hội, quý nhân và giá trị dài hạn nhất.`
            : `Cung **${ctx.palaceName} (${ctx.branch})** là điểm tụ áp lực khi nhận tới **${details.length} mũi tên Hóa Kỵ** từ ${sourcesLabel} — các biến cố hoặc nút thắt từ nhiều lĩnh vực thường dồn ngược về cung này, cần ưu tiên tháo gỡ chủ động.`,
      });
    }
    return hubs.sort((a, b) => b.count - a.count).slice(0, 3);
  };

  const vitalityHubs = buildHubList(incomingGood, 'vitality');
  const bottleneckHubs = buildHubList(incomingKy, 'bottleneck');

  const annualResonanceHighlights: ChartSynthesisGraph['annualResonanceHighlights'] = [];
  if (chart.annualLayer.activeMajorPeriod) {
    const mp = chart.annualLayer.activeMajorPeriod;
    annualResonanceHighlights.push({
      palaceKey: mp.palaceKey,
      palaceName: mp.palaceName,
      headline: `Đại Hạn ${mp.startAge}–${mp.endAge} tuổi tại Cung ${mp.palaceName} (${mp.branch})`,
      detail: `Định hình bối cảnh 10 năm xoay quanh ${PALACE_DOMAIN_LENS[mp.palaceKey].domainTitle.toLowerCase()}.`,
    });
  }
  const lttPalace = chart.palaces.find((p) => p.branchIdx === chart.annualLayer.luuThaiTueBranchIdx);
  if (lttPalace) {
    annualResonanceHighlights.push({
      palaceKey: lttPalace.palaceKey,
      palaceName: lttPalace.palaceName,
      headline: `Lưu Thái Tuế năm ${chart.annualLayer.targetYear} nhập Cung ${lttPalace.palaceName} (${lttPalace.branch})`,
      detail: `Kéo trọng tâm sự kiện năm ${chart.annualLayer.targetYear} vào ${PALACE_DOMAIN_LENS[lttPalace.palaceKey].domainTitle.toLowerCase()}.`,
    });
  }
  const seenAnnualHighlightKeys = new Set<string>();
  for (const r of doubleStarResonances) {
    const dedupKey = `${r.pairName}|${r.activatedPalaceKey}`;
    if (seenAnnualHighlightKeys.has(dedupKey)) continue;
    seenAnnualHighlightKeys.add(dedupKey);
    const cleanedDetail = r.practicalMeaning.replace(/^[^:]+:\s*/, '');
    annualResonanceHighlights.push({
      palaceKey: r.activatedPalaceKey,
      palaceName: r.activatedPalaceName,
      headline: `${r.pairName} (${r.matchTypeLabel} tại Cung ${r.activatedPalaceName})`,
      detail: cleanedDetail.charAt(0).toUpperCase() + cleanedDetail.slice(1),
    });
    if (seenAnnualHighlightKeys.size >= 4) break;
  }

  return {
    foundation: {
      amDuongLy: chart.canonicalJson.thienBan.thuanNghich,
      cucMenhSummary: `${chart.banMenh.name} · ${chart.cuc.name} (${chart.menhCucRelation})`,
      menhChuSummary: describeRuler('Mệnh Chủ', chart.menhChu),
      thanChuSummary: describeRuler('Thân Chủ', chart.thanChu),
      bodyPalace: {
        palaceKey: thanPalace.palaceKey,
        palaceName: thanPalace.palaceName,
        branch: thanPalace.branch,
        headline: bodyFocus.headline,
        midLifeShift: bodyFocus.midLifeShift,
        strategicMeaning: bodyFocus.strategicMeaning,
      },
      tuanPalaces,
      trietPalaces,
    },
    sixAxes,
    strongestPalaces,
    weakestPalaces,
    phiTinhConvergence: {
      vitalityHubs,
      bottleneckHubs,
    },
    annualResonanceHighlights,
  };
}

/* ============================================================================
   MASTER ORCHESTRATOR FOR ALL 6 DEEP ANALYTICAL LAYERS
============================================================================ */

export function computeZiWeiDeepAnalytics(chart: ZiWeiChart): ZiWeiDeepAnalytics {
  const palaceElementDynamics = computePalaceElementDynamics(chart.palaces);
  const annualStars = computeAnnualStars(chart);
  const palaceContext = computePalaceContext(chart, annualStars);
  const doubleStarResonances = computeDoubleStarResonances(chart, annualStars);
  const flyingStarsByPalace = computeFlyingStarsByPalace(chart);
  const annualDomainPacks = computeAnnualDomainPacks(
    chart,
    palaceElementDynamics,
    palaceContext,
    doubleStarResonances,
    flyingStarsByPalace,
    annualStars,
  );
  const chartSynthesisGraph = computeChartSynthesisGraph(
    chart,
    palaceElementDynamics,
    palaceContext,
    flyingStarsByPalace,
    doubleStarResonances,
  );

  return {
    targetYear: chart.annualLayer.targetYear,
    palaceElementDynamics,
    palaceContext,
    annualStars,
    doubleStarResonances,
    flyingStarsByPalace,
    annualDomainPacks,
    chartSynthesisGraph,
  };
}

/**
 * Shared Formatting, 12-Palace Domain Lenses, An Thân Semantics & Strict Per-Palace Allowlist.
 *
 * Guarantees across ALL 12 palaces and Full-Chart Synthesis:
 * 1. Zero empty parentheses `()` when formatting stars (especially Vô Chính Diệu borrowed stars).
 * 2. Proper capitalized Vietnamese palace names (zero `mảng thiên di`, zero `snake_case` enums).
 * 3. Strict `allowedStars(P)` scoped ONLY to: Bản cung P + 2 Tam Hợp + 1 Xung Chiếu +
 *    2 Giáp Cung + 1 Nhị Hợp + Sao lưu năm xem tại cụm 7 cung đó.
 * 4. Dedicated `isBodyPalace` (An Thân) mid-to-late-life focus for all 6 valid Body Palaces.
 * 5. Distinct `domainLens` for all 12 palaces preventing cross-domain boilerplate leakage.
 */

import type { FiveElement } from '../../types/index.js';
import {
  getFlankingBranches,
  getOppositeBranch,
  getSixHarmonyBranch,
  getTrineBranches,
} from './relationships.js';
import type { PalaceData, PalaceKey, StarBrightness, ZiWeiChart } from './types.js';

/* ============================================================================
   1. CANONICAL PALACE NAMES & SAFE STAR FORMATTERS (ZERO `()` / ZERO SNAKE_CASE)
============================================================================ */

export const PALACE_DISPLAY_NAME: Record<PalaceKey, string> = {
  menh: 'Mệnh',
  phu_mau: 'Phụ Mẫu',
  phuc_duc: 'Phúc Đức',
  dien_trach: 'Điền Trạch',
  quan_loc: 'Quan Lộc',
  no_boc: 'Nô Bộc',
  thien_di: 'Thiên Di',
  tat_ach: 'Tật Ách',
  tai_bach: 'Tài Bạch',
  tu_tuc: 'Tử Tức',
  phu_the: 'Phu Thê',
  huynh_de: 'Huynh Đệ',
};

export const CANONICAL_BRIGHTNESS_LABEL: Record<Exclude<StarBrightness, null>, string> = {
  M: 'Miếu địa',
  V: 'Vượng địa',
  Đ: 'Đắc địa',
  B: 'Bình hòa',
  H: 'Hãm địa',
};

export const SHORT_BRIGHTNESS_LABEL: Record<Exclude<StarBrightness, null>, string> = {
  M: 'Miếu',
  V: 'Vượng',
  Đ: 'Đắc',
  B: 'Bình',
  H: 'Hãm',
};

export function formatPalaceDisplayName(palaceKey: PalaceKey): string {
  return PALACE_DISPLAY_NAME[palaceKey];
}

export function formatBrightnessLabel(
  brightness: StarBrightness | string | null | undefined,
  style: 'full' | 'short' = 'full',
): string | null {
  if (!brightness) return null;
  const trimmed = String(brightness).trim();
  if (!trimmed) return null;
  if (trimmed === 'M' || trimmed === 'V' || trimmed === 'Đ' || trimmed === 'B' || trimmed === 'H') {
    return style === 'short'
      ? SHORT_BRIGHTNESS_LABEL[trimmed]
      : CANONICAL_BRIGHTNESS_LABEL[trimmed];
  }
  const knownFull = new Set([
    'Miếu địa',
    'Vượng địa',
    'Đắc địa',
    'Bình hòa',
    'Hãm địa',
    'Miếu',
    'Vượng',
    'Đắc',
    'Bình',
    'Hãm',
  ]);
  return knownFull.has(trimmed) ? trimmed : null;
}

export function formatStarWithBrightness(
  name: string,
  brightness?: StarBrightness | string | null,
  options?: { bold?: boolean; style?: 'full' | 'short' },
): string {
  const cleanName = name.trim();
  if (!cleanName) return '';
  const brLabel = formatBrightnessLabel(brightness, options?.style ?? 'full');
  const wrappedName = options?.bold ? `**${cleanName}**` : cleanName;
  return brLabel ? `${wrappedName} (${brLabel})` : wrappedName;
}

export function formatMajorStarEntries(
  stars: ReadonlyArray<{ name: string; brightness?: StarBrightness | string | null }>,
  options?: { bold?: boolean; style?: 'full' | 'short'; separator?: string },
): string {
  const formatted = stars
    .map((s) => formatStarWithBrightness(s.name, s.brightness, options))
    .filter(Boolean);
  return formatted.join(options?.separator ?? ', ');
}

export function stripBrightnessFromStarLabel(starLabel: string): string {
  return starLabel.replace(/\s*\([^)]*\)/g, '').trim();
}

const KNOWN_SNAKE_CASE_REPLACEMENTS: ReadonlyArray<[RegExp, string]> = [
  [/\bvong_tu_vi\b/g, 'Vòng Tử Vi'],
  [/\bvong_thien_phu\b/g, 'Vòng Thiên Phủ'],
  [/\bvong_thai_tue\b/g, 'Vòng Thái Tuế'],
  [/\bvong_bac_si\b/g, 'Vòng Bác Sĩ'],
  [/\bvong_trang_sinh\b/g, 'Vòng Tràng Sinh'],
  [/\bvong_loc_ton\b/g, 'Vòng Lộc Tồn'],
  [/\bchinh_tinh\b/g, 'Chính tinh'],
  [/\bluc_cat\b/g, 'Lục Cát'],
  [/\bluc_sat\b/g, 'Lục Sát'],
  [/\bphu_tinh\b/g, 'Phụ tinh'],
  [/\btu_hoa\b/g, 'Tứ Hóa'],
  [/\bthien_di\b/g, 'Thiên Di'],
  [/\bphu_the\b/g, 'Phu Thê'],
  [/\bquan_loc\b/g, 'Quan Lộc'],
  [/\btai_bach\b/g, 'Tài Bạch'],
  [/\bphuc_duc\b/g, 'Phúc Đức'],
  [/\bdien_trach\b/g, 'Điền Trạch'],
  [/\btat_ach\b/g, 'Tật Ách'],
  [/\bphu_mau\b/g, 'Phụ Mẫu'],
  [/\bhuynh_de\b/g, 'Huynh Đệ'],
  [/\bno_boc\b/g, 'Nô Bộc'],
  [/\btu_tuc\b/g, 'Tử Tức'],
];

/**
 * Removes accidental empty parentheses `()`, lowercase `mảng <palace>`, and internal snake_case tokens.
 */
export function cleanZiWeiDisplayText(raw: string): string {
  let out = raw;
  // Remove empty parens like `Thái Dương ()` or `()`
  out = out.replace(/\s*\(\s*\)/g, '');
  // Replace internal snake_case identifiers if ever emitted
  for (const [re, replacement] of KNOWN_SNAKE_CASE_REPLACEMENTS) {
    out = out.replace(re, replacement);
  }
  // Fix lowercase "mảng thiên di" / "mảng quan lộc" etc. into proper Vietnamese phrasing
  const lowerPalaceMap: ReadonlyArray<[RegExp, string]> = [
    [/\bmảng\s+thiên\s+di\b/gi, 'phương diện Thiên Di'],
    [/\bmảng\s+quan\s+lộc\b/gi, 'phương diện Quan Lộc'],
    [/\bmảng\s+tài\s+bạch\b/gi, 'phương diện Tài Bạch'],
    [/\bmảng\s+phu\s+thê\b/gi, 'phương diện Phu Thê'],
    [/\bmảng\s+phúc\s+đức\b/gi, 'phương diện Phúc Đức'],
    [/\bmảng\s+điền\s+trạch\b/gi, 'phương diện Điền Trạch'],
    [/\bmảng\s+phụ\s+mẫu\b/gi, 'phương diện Phụ Mẫu'],
    [/\bmảng\s+tật\s+ách\b/gi, 'phương diện Tật Ách'],
    [/\bmảng\s+huynh\s+đệ\b/gi, 'phương diện Huynh Đệ'],
    [/\bmảng\s+nô\s+bộc\b/gi, 'phương diện Nô Bộc'],
    [/\bmảng\s+tử\s+tức\b/gi, 'phương diện Tử Tức'],
    [/\bmảng\s+mệnh\b/gi, 'bản cung Mệnh'],
  ];
  for (const [re, replacement] of lowerPalaceMap) {
    out = out.replace(re, replacement);
  }
  return out;
}

/* ============================================================================
   2. AN THÂN (BODY PALACE) SEMANTICS FOR ALL 6 VALID POSITIONS
============================================================================ */

export interface BodyPalaceFocusMeta {
  palaceKey: PalaceKey;
  palaceName: string;
  headline: string;
  midLifeShift: string;
  strategicMeaning: string;
}

export const BODY_PALACE_META: Partial<Record<PalaceKey, BodyPalaceFocusMeta>> = {
  menh: {
    palaceKey: 'menh',
    palaceName: 'Mệnh',
    headline: 'Mệnh Thân đồng cung — Trước sau như một, tự chủ xuyên suốt cuộc đời',
    midLifeShift:
      'Bước sang trung và hậu vận (sau tuổi 30–35), tính cách, lập trường và nhịp sống vẫn giữ trọn trục cốt lõi từ thời trẻ, hiếm khi thay đổi hệ giá trị gốc.',
    strategicMeaning:
      'Ưu thế là sự kiên định và bản sắc rõ nét; điểm cần rèn là giữ độ linh hoạt lắng nghe phản hồi để không trở nên bảo thủ khi hoàn cảnh đổi mới.',
  },
  phuc_duc: {
    palaceKey: 'phuc_duc',
    palaceName: 'Phúc Đức',
    headline: 'Thân cư Phúc Đức — Hậu vận hướng về chiều sâu tinh thần, gia phong và tâm an',
    midLifeShift:
      'Từ trung niên trở đi, thước đo thành công dịch chuyển rõ từ chạy theo danh lợi bên ngoài sang sự bình an nội tâm, nếp nhà êm ấm và giá trị tinh thần bền vững.',
    strategicMeaning:
      'Càng chăm sóc sức khỏe tinh thần, sống thiện lành và vun bồi gia đạo thì nửa sau cuộc đời càng hanh thông cả về tài lộc (đối cung Tài Bạch) lẫn hôn nhân (tam hợp Phu Thê).',
  },
  quan_loc: {
    palaceKey: 'quan_loc',
    palaceName: 'Quan Lộc',
    headline: 'Thân cư Quan Lộc — Hậu vận gắn chặt với sự nghiệp, uy tín chuyên môn và vị thế công việc',
    midLifeShift:
      'Càng trưởng thành, đương số càng đặt trọng tâm vào thành tựu nghề nghiệp, xây dựng vị thế vững chắc và khẳng định giá trị bản thân qua công việc thực chất.',
    strategicMeaning:
      'Sự nghiệp chính là trục nâng đỡ lớn nhất cho nửa sau cuộc đời; cần chủ động cân bằng lịch nghỉ ngơi và đời sống gia đình (đối cung Phu Thê) để không bị cuốn hoàn toàn vào công việc.',
  },
  tai_bach: {
    palaceKey: 'tai_bach',
    palaceName: 'Tài Bạch',
    headline: 'Thân cư Tài Bạch — Hậu vận trọng tự chủ tài chính, hiệu quả kinh tế và tích sản thực tế',
    midLifeShift:
      'Sau giai đoạn lập thân, mọi quyết định lớn dần xoay quanh tính thực tế, năng lực tự chủ dòng tiền, tối ưu giá trị kinh tế và củng cố nền tảng vật chất.',
    strategicMeaning:
      'Rất nhạy với cơ hội tạo ra giá trị vật chất; nên đi kèm kỷ luật giữ tài sản và nuôi dưỡng đối cung Phúc Đức để tiền bạc đi đôi với sự thảnh thơi tinh thần.',
  },
  thien_di: {
    palaceKey: 'thien_di',
    palaceName: 'Thiên Di',
    headline: 'Thân cư Thiên Di — Hậu vận mở rộng ra bên ngoài, càng đi xa và giao tế rộng càng trưởng thành',
    midLifeShift:
      'Bước vào trung và hậu vận, cuộc đời gắn chặt với môi trường xã hội bên ngoài: dễ lập nghiệp xa quê, mở rộng địa bàn công tác, đổi mới môi trường sống hoặc tạo dựng uy tín công chúng.',
    strategicMeaning:
      'Không hợp thu mình an phận trong một không gian chật hẹp; càng chủ động hội nhập, chọn môi trường văn minh và trau dồi bản lĩnh đối ngoại thì hậu vận càng rộng đường phát triển.',
  },
  phu_the: {
    palaceKey: 'phu_the',
    palaceName: 'Phu Thê',
    headline: 'Thân cư Phu Thê — Hậu vận trọng tình cảm, bạn đời và sự đồng hành trong tổ ấm',
    midLifeShift:
      'Từ trung vận trở đi, chất lượng hôn nhân, người bạn đời và sự hòa hợp gia đình trở thành yếu tố ảnh hưởng sâu sắc nhất đến tâm thế sống lẫn động lực sự nghiệp (đối cung Quan Lộc).',
    strategicMeaning:
      'Chọn người đồng hành hợp hệ giá trị và đầu tư nghiêm túc cho giao tiếp vợ chồng chính là quyết định có sức nâng đỡ lớn nhất cho nửa sau cuộc đời.',
  },
};

export function getBodyPalaceFocus(palaceKey: PalaceKey): BodyPalaceFocusMeta | null {
  return BODY_PALACE_META[palaceKey] ?? null;
}

/* ============================================================================
   3. 12-PALACE DOMAIN LENS (LĂNG KÍNH ĐỜI THỰC RIÊNG BIỆT CHO TỪNG CUNG)
============================================================================ */

export interface PalaceDomainLens {
  palaceKey: PalaceKey;
  displayName: string;
  domainTitle: string;
  lensSummary: string;
  keyTopics: string[];
  lifeFocusAreas: string[];
  adviceDiscipline: string;
  branchingContexts?: {
    labelA: string;
    labelB: string;
  };
}

export const PALACE_DOMAIN_LENS: Record<PalaceKey, PalaceDomainLens> = {
  menh: {
    palaceKey: 'menh',
    displayName: 'Mệnh',
    domainTitle: 'Cốt cách, tư duy, bản lĩnh xử lý biến cố & phong thái cá nhân',
    lensSummary: 'Soi chiếu bản chất con người, lối tư duy gốc, khí chất biểu hiện bên ngoài đối chiếu nội lực bên trong và cách đương số ứng phó trước biến cố.',
    keyTopics: ['Cốt cách bẩm sinh', 'Lối tư duy & ra quyết định', 'Bản lĩnh xử lý biến cố', 'Phong thái giao tiếp'],
    lifeFocusAreas: ['cốt cách cá nhân', 'tư duy chủ đạo', 'nội lực tự thân'],
    adviceDiscipline: 'Lời khuyên tập trung vào rèn luyện bản lĩnh, điều tiết cá tính và chọn môi trường sống phù hợp khí chất.',
  },
  phu_mau: {
    palaceKey: 'phu_mau',
    displayName: 'Phụ Mẫu',
    domainTitle: 'Quan hệ cha mẹ, nền tảng gia đình, cấp trên/người đi trước & giấy tờ pháp lý',
    lensSummary: 'Phản ánh cách gắn kết với cha mẹ và bậc trưởng bối, ảnh hưởng từ nền tảng giáo dưỡng gốc, tương tác với cấp trên trực tiếp và tính chuẩn mực trong hồ sơ – giấy tờ pháp lý.',
    keyTopics: ['Quan hệ cha mẹ & gia đình gốc', 'Tương tác cấp trên & người dẫn dắt', 'Nền tảng giáo dục', 'Hồ sơ, hợp đồng & thủ tục pháp lý'],
    lifeFocusAreas: ['gia đình gốc', 'cấp trên & người đi trước', 'giấy tờ văn thư'],
    adviceDiscipline: 'Lời khuyên chỉ xoay quanh hiếu đạo/đối thoại gia đình, cách làm việc với cấp trên/cố vấn và kiểm tra tính minh bạch của hồ sơ, giấy tờ, thủ tục (KHÔNG dùng văn mẫu tài chính/kỹ thuật).',
  },
  phuc_duc: {
    palaceKey: 'phuc_duc',
    displayName: 'Phúc Đức',
    domainTitle: 'Đời sống tinh thần, sức bền nội tâm, gia phong dòng họ & hậu thuẫn tài lộc – hôn nhân',
    lensSummary: 'Phản ánh độ bình an bên trong, khả năng tiêu hóa căng thẳng, phúc ấm gia phong và nguồn năng lượng ngầm nuôi dưỡng cả tư duy tài chính (đối cung Tài Bạch) lẫn hòa khí hôn nhân (tam hợp Phu Thê).',
    keyTopics: ['Đời sống tinh thần & tâm an', 'Sức bền cảm xúc trước áp lực', 'Gia phong dòng họ', 'Hậu thuẫn ngầm cho tài lộc & hôn nhân'],
    lifeFocusAreas: ['đời sống nội tâm', 'gia phong phúc ấm', 'khả năng hồi phục tinh thần'],
    adviceDiscipline: 'Lời khuyên xoay quanh dưỡng tâm, điều hòa cảm xúc, lối sống thiện lành và gắn kết truyền thống gia đình.',
  },
  dien_trach: {
    palaceKey: 'dien_trach',
    displayName: 'Điền Trạch',
    domainTitle: 'Nhà cửa, bất động sản, môi trường sống, sự tích sản & ổn định gia đạo',
    lensSummary: 'Phản ánh duyên an cư, cách lựa chọn không gian sống, nhịp tích lũy tài sản cố định dài hạn và bầu không khí ấm êm trong mái ấm gia đình.',
    keyTopics: ['Nhà cửa & bất động sản', 'Môi trường sống & hàng xóm', 'Chiến lược tích sản cố định', 'Sự ổn định và hòa khí gia đạo'],
    lifeFocusAreas: ['tổ ấm cư trú', 'tích sản nhà đất', 'nề nếp gia đạo'],
    adviceDiscipline: 'Lời khuyên tập trung vào pháp lý nhà đất, sắp xếp không gian sống, giữ hòa khí trong nhà và kế hoạch an cư hợp sức.',
    branchingContexts: {
      labelA: 'Nếu đang ở cùng gia đình hoặc thuê nhà ổn định',
      labelB: 'Nếu có kế hoạch mua bán, sửa sang hoặc chuyển chỗ ở',
    },
  },
  quan_loc: {
    palaceKey: 'quan_loc',
    displayName: 'Quan Lộc',
    domainTitle: 'Con đường sự nghiệp, nhóm ngành nghề hợp, vị thế công việc & cách thăng tiến',
    lensSummary: 'Phản ánh phong cách hành nghề, nhóm ngành nghề phát huy đúng sở trường, vị thế trong tổ chức và con đường xây dựng uy tín sự nghiệp bền vững.',
    keyTopics: ['Con đường sự nghiệp', 'Nhóm ngành nghề phù hợp', 'Vị thế & phong cách làm việc', 'Cách thăng tiến và xử lý áp lực công việc'],
    lifeFocusAreas: ['sự nghiệp chuyên môn', 'vị thế công việc', 'uy tín nghề nghiệp'],
    adviceDiscipline: 'Lời khuyên xoay quanh định hướng ngành nghề, nâng cấp năng lực lõi, quản trị tiến độ và văn hóa tổ chức.',
    branchingContexts: {
      labelA: 'Nếu làm việc trong tổ chức / công sở',
      labelB: 'Nếu tự kinh doanh, làm tự do hoặc điều hành dự án riêng',
    },
  },
  no_boc: {
    palaceKey: 'no_boc',
    displayName: 'Nô Bộc',
    domainTitle: 'Bạn bè, đồng nghiệp, cộng sự, cấp dưới, khách hàng & rủi ro hợp tác',
    lensSummary: 'Phản ánh chất lượng vòng quan hệ xã giao, khả năng quy tụ đồng đội/cấp dưới, độ gắn kết của tệp khách hàng và những rủi ro tín nhiệm khi hợp tác.',
    keyTopics: ['Bạn bè & đồng nghiệp', 'Cộng sự & cấp dưới', 'Khách hàng & mạng lưới hỗ trợ', 'Rủi ro tín nhiệm khi hợp tác'],
    lifeFocusAreas: ['vòng giao tế bạn bè', 'đội ngũ cộng sự & khách hàng', 'ranh giới hợp tác'],
    adviceDiscipline: 'Lời khuyên tập trung vào tiêu chí chọn bạn/đối tác, phân quyền nhân sự, giữ ranh giới tình cảm – công việc và minh bạch thỏa thuận hợp tác.',
  },
  thien_di: {
    palaceKey: 'thien_di',
    displayName: 'Thiên Di',
    domainTitle: 'Môi trường xã hội bên ngoài, xuất hành, đi xa lập nghiệp & hình ảnh công chúng',
    lensSummary: 'Phản ánh cách đương số thể hiện hình ảnh trước xã hội, mức độ gặp quý nhân hay cạnh tranh khi ra ngoài, cơ hội đi xa/công tác/lập nghiệp xa quê và năng lực thích nghi môi trường mới.',
    keyTopics: ['Môi trường xã hội bên ngoài', 'Xuất hành, đi xa & công tác', 'Cơ hội lập nghiệp xa quê', 'Hình ảnh công chúng & nghệ thuật đối ngoại'],
    lifeFocusAreas: ['giao tế xã hội bên ngoài', 'xuất hành & lập nghiệp xa', 'hình ảnh công chúng'],
    adviceDiscipline: 'Lời khuyên tập trung vào bản lĩnh đối ngoại, chuẩn bị giấy tờ/lịch trình khi đi xa, chọn môi trường hội nhập và cách giữ uy tín trước áp lực cạnh tranh bên ngoài (KHÔNG dùng văn mẫu quỹ tài chính/kỹ thuật máy móc).',
  },
  tat_ach: {
    palaceKey: 'tat_ach',
    displayName: 'Tật Ách',
    domainTitle: 'Sức khỏe thể chất, hệ cơ quan cần lưu tâm (theo ngũ hành sao/cung) & áp lực tâm lý riêng tư',
    lensSummary: 'Phản ánh cơ địa thể chất dễ nhạy cảm theo ngũ hành bản cung và chính tinh (tham chiếu dưỡng sinh, không thay chẩn đoán y khoa), đồng thời hé lộ thế giới nội tâm kín đáo và cách cơ thể phản ứng trước stress.',
    keyTopics: ['Sức khỏe thể chất & nhịp sinh hoạt', 'Hệ cơ quan cần lưu tâm theo ngũ hành', 'Áp lực tâm lý riêng tư', 'Thói quen nghỉ ngơi và hồi phục'],
    lifeFocusAreas: ['sức khỏe dưỡng sinh', 'nhịp nghỉ ngơi phục hồi', 'áp lực tâm lý kín đáo'],
    adviceDiscipline: 'Lời khuyên 100% tập trung vào giấc ngủ, vận động, chế độ ăn uống điều hòa ngũ hành, khám sức khỏe định kỳ và xả áp lực nội tâm (CẤM TUYỆT ĐỐI văn mẫu tài chính, đầu tư hay kỹ thuật công nghệ).',
  },
  tai_bach: {
    palaceKey: 'tai_bach',
    displayName: 'Tài Bạch',
    domainTitle: 'Cách tạo dòng tiền, năng lực giữ tiền, phong cách chi tiêu & rủi ro đầu tư',
    lensSummary: 'Phản ánh phương thức tạo thu nhập, độ ổn định của dòng tiền lưu thông, phong cách chi tiêu – đầu tư và mối liên thông với kho tiền mặt (Huynh Đệ) cùng nguồn sinh tài (Phúc Đức).',
    keyTopics: ['Cách tạo dòng tiền', 'Năng lực giữ tiền & thanh khoản', 'Phong cách chi tiêu', 'Quản trị rủi ro đầu tư'],
    lifeFocusAreas: ['dòng tiền thu nhập', 'kỷ luật tích lũy', 'kiểm soát rủi ro tài chính'],
    adviceDiscipline: 'Đây là cung chuyên biệt cho quản trị dòng tiền, quỹ dự phòng, kỷ luật tích lũy, phân bổ tài sản và kiểm soát rủi ro đầu tư.',
  },
  tu_tuc: {
    palaceKey: 'tu_tuc',
    displayName: 'Tử Tức',
    domainTitle: 'Con cái, cách nuôi dạy/gắn kết, đồng thời là cung giao tế thứ cấp & hùn hạp đầu tư',
    lensSummary: 'Phản ánh phong cách đồng hành và giáo dục con cái/hậu bối (không dự đoán sinh sản hay số con), đồng thời là cung phản ánh duyên giao tế cảm xúc thứ cấp và độ an toàn khi hùn hạp làm ăn chung.',
    keyTopics: ['Nuôi dạy & gắn kết con cái', 'Truyền đạt cho thế hệ kế cận', 'Giao tế tình cảm thứ cấp', 'Hùn hạp hợp tác & dự án chung'],
    lifeFocusAreas: ['đồng hành con cái', 'giao tế thứ cấp', 'hợp tác hùn hạp'],
    adviceDiscipline: 'Lời khuyên xoay quanh phương pháp lắng nghe/giáo dục con cái không áp đặt, giữ chuẩn mực trong giao tế cảm xúc và nguyên tắc minh bạch khi góp vốn hợp tác.',
  },
  phu_the: {
    palaceKey: 'phu_the',
    displayName: 'Phu Thê',
    domainTitle: 'Hình tượng/tính cách/nghề nghiệp người phối ngẫu, cơ duyên gặp gỡ & độ hòa hợp hôn nhân',
    lensSummary: 'Phản ánh nét khí chất, tác phong và nhóm nghề nghiệp dễ gặp ở người bạn đời, bối cảnh bén duyên cũng như nhịp hòa hợp – va chạm giữa hai cá tính trong đời sống hôn nhân.',
    keyTopics: ['Hình tượng, tính cách & nghề nghiệp người phối ngẫu', 'Cơ duyên & bối cảnh gặp gỡ', 'Độ hòa hợp và va chạm hôn nhân', 'Cân bằng công việc – gia đình'],
    lifeFocusAreas: ['người phối ngẫu', 'cơ duyên gặp gỡ', 'đời sống hôn nhân'],
    adviceDiscipline: 'Lời khuyên 100% xoay quanh giao tiếp vợ chồng, lựa chọn thời điểm cam kết, tôn trọng không gian riêng và tách áp lực công việc khỏi tổ ấm (CẤM văn mẫu kỹ thuật/quỹ 6 tháng máy móc).',
    branchingContexts: {
      labelA: 'Nếu đang độc thân hoặc trong giai đoạn tìm hiểu',
      labelB: 'Nếu đã có người yêu hoặc đã lập gia đình',
    },
  },
  huynh_de: {
    palaceKey: 'huynh_de',
    displayName: 'Huynh Đệ',
    domainTitle: 'Anh chị em, cộng sự ngang hàng & Điền Tài chi khố (kho tích lũy tiền mặt)',
    lensSummary: 'Phản ánh sự gắn kết, tương trợ hay khác biệt với anh chị em ruột và đồng đội ngang hàng, đồng thời giữ vai trò Điền Tài chi khố — đo khả năng giữ tiền mặt và tài sản lưu động thực tế.',
    keyTopics: ['Quan hệ anh chị em ruột', 'Cộng sự & bạn đồng hành ngang hàng', 'Điền Tài chi khố (kho tiền mặt & thanh khoản)', 'Phân định ranh giới hỗ trợ gia đình'],
    lifeFocusAreas: ['tình cảm anh chị em', 'cộng sự ngang hàng', 'kho tiền mặt lưu động'],
    adviceDiscipline: 'Lời khuyên xoay quanh giữ hòa khí anh em minh bạch quyền lợi và bảo toàn thanh khoản/kho tiền mặt thực giữ được.',
  },
};

/* ============================================================================
   4. STRICT PER-PALACE ALLOWLIST (`allowedStars(P)`) & RESCUE / PRESSURE FILTER
============================================================================ */

export const RESCUE_STAR_CATALOG = new Set<string>([
  'Thiên Giải',
  'Địa Giải',
  'Giải Thần',
  'Hỷ Thần',
  'Ân Quang',
  'Thiên Quý',
  'Thiên Phúc',
  'Thiên Quan',
  'Thiên Việt',
  'Thiên Khôi',
  'Thiên Lương',
  'Thiên Đức',
  'Nguyệt Đức',
  'Phúc Đức',
  'Long Đức',
  'Hóa Khoa',
  'Tả Phụ',
  'Hữu Bật',
  'Lộc Tồn',
  'Hóa Lộc',
  'Thanh Long',
]);

export const PRESSURE_STAR_CATALOG = new Set<string>([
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
  'Điếu Khách',
  'Thiên Không',
  'Lưu Hà',
  'Thiên La',
  'Địa Võng',
]);

export interface PalaceAllowedStarScope {
  palaceKey: PalaceKey;
  /** The 7 exact palaces forming P's structural sphere: P + 2 Tam Hợp + 1 Xung Chiếu + 2 Giáp Cung + 1 Nhị Hợp */
  clusterPalaceKeys: PalaceKey[];
  clusterBranchIndices: number[];
  /** Strict allowlist of star names actually present inside the 7-palace cluster (natal + borrowed + cluster annual) */
  allowedStars: string[];
  allowedStarSet: Set<string>;
  /** Strictly filtered rescue stars present in Bản cung P + Tam Hợp + Xung Chiếu (subset of allowedStars) */
  rescueStars: string[];
  /** Strictly filtered pressure/malefic stars present in Bản cung P + Tam Hợp + Xung Chiếu (subset of allowedStars) */
  pressureStars: string[];
}

export interface AnnualStarPlacementMinimal {
  name: string;
  baseStarName: string;
  palaceKey: PalaceKey;
  targetStarName?: string;
}

/**
 * Builds the strict `allowedStars(P)` scope for palace `P`:
 * ONLY stars actually residing in:
 * - Bản cung `P` (+ borrowed major stars from Xung Chiếu if Vô Chính Diệu)
 * - 2 cung Tam Hợp
 * - 1 cung Xung Chiếu
 * - 2 cung Giáp Cung
 * - 1 cung Nhị Hợp
 * - Sao lưu năm xem đóng tại cụm 7 cung đó
 */
export function buildPalaceAllowedStars(
  chart: ZiWeiChart,
  palaceKey: PalaceKey,
  annualStars: ReadonlyArray<AnnualStarPlacementMinimal> = [],
): PalaceAllowedStarScope {
  const byBranch = new Map<number, PalaceData>(chart.palaces.map((p) => [p.branchIdx, p]));
  const target = chart.palaces.find((p) => p.palaceKey === palaceKey);
  if (!target) {
    return {
      palaceKey,
      clusterPalaceKeys: [palaceKey],
      clusterBranchIndices: [],
      allowedStars: [],
      allowedStarSet: new Set<string>(),
      rescueStars: [],
      pressureStars: [],
    };
  }

  const trines = getTrineBranches(target.branchIdx);
  const opp = getOppositeBranch(target.branchIdx);
  const flanking = getFlankingBranches(target.branchIdx);
  const nhiHop = getSixHarmonyBranch(target.branchIdx);

  const clusterBranchSet = new Set<number>([
    target.branchIdx,
    trines[0],
    trines[1],
    opp,
    flanking[0],
    flanking[1],
    nhiHop,
  ]);

  const tamPhuongBranchSet = new Set<number>([target.branchIdx, trines[0], trines[1], opp]);

  const clusterPalaces: PalaceData[] = [];
  const clusterPalaceKeys: PalaceKey[] = [];
  const allowedStarSet = new Set<string>();
  const rescueSet = new Set<string>();
  const pressureSet = new Set<string>();

  for (const bIdx of clusterBranchSet) {
    const pal = byBranch.get(bIdx);
    if (!pal) continue;
    clusterPalaces.push(pal);
    clusterPalaceKeys.push(pal.palaceKey);
    const inTamPhuong = tamPhuongBranchSet.has(bIdx);

    for (const s of pal.stars) {
      allowedStarSet.add(s.name);
      if (s.tuHoa) allowedStarSet.add(s.tuHoa);
      if (inTamPhuong) {
        if (RESCUE_STAR_CATALOG.has(s.name)) rescueSet.add(s.name);
        if (s.tuHoa && RESCUE_STAR_CATALOG.has(s.tuHoa)) rescueSet.add(s.tuHoa);
        if (PRESSURE_STAR_CATALOG.has(s.name)) pressureSet.add(s.name);
        if (s.tuHoa === 'Hóa Kỵ') pressureSet.add('Hóa Kỵ');
      }
    }
    for (const b of pal.borrowedMajorStars ?? []) {
      allowedStarSet.add(b.name);
    }
  }

  const clusterKeySet = new Set<PalaceKey>(clusterPalaceKeys);
  for (const ann of annualStars) {
    if (!clusterKeySet.has(ann.palaceKey)) continue;
    allowedStarSet.add(ann.name);
    if (ann.targetStarName) allowedStarSet.add(ann.targetStarName);
  }

  // Strictly guarantee rescueStars & pressureStars are subsets of allowedStarSet
  const rescueStars = Array.from(rescueSet).filter((s) => allowedStarSet.has(s));
  const pressureStars = Array.from(pressureSet).filter((s) => allowedStarSet.has(s));

  return {
    palaceKey,
    clusterPalaceKeys,
    clusterBranchIndices: Array.from(clusterBranchSet),
    allowedStars: Array.from(allowedStarSet),
    allowedStarSet,
    rescueStars,
    pressureStars,
  };
}

/**
 * Helper mapping Five Elements of a palace / star to non-diagnostic traditional wellness attention areas (Tật Ách).
 */
export const FIVE_ELEMENT_WELLNESS_FOCUS: Record<FiveElement, string> = {
  Mộc: 'hệ gan mật, gân cơ, thị lực và tình trạng căng thẳng thần kinh khi thức khuya hoặc dồn nén bực dọc',
  Hỏa: 'nhịp tim mạch, huyết áp, giấc ngủ và sự bốc hỏa khi làm việc cường độ cao liên tục',
  Thổ: 'hệ tiêu hóa – dạ dày, nhịp ăn uống điều độ và sức bền cơ bắp khi ngồi lâu ít vận động',
  Kim: 'hệ hô hấp, mũi họng, da liễu và vùng xương khớp – cột sống khi thay đổi thời tiết',
  Thủy: 'hệ thận – tiết niệu, nội tiết, tuần hoàn và cảm giác lạnh tay chân hoặc suy nhược do làm việc quá sức',
};


/**
 * Deep Practical ZiWei Hybrid RAG Corpus & Metadata-Filtered Retrieval Engine (Stage 2.6).
 *
 * Compiles ALL 6 ZiWei Nam Phái Knowledge Base layers + curated practical insights into
 * 400+ metadata-tagged RAG chunks (`palace`, `star`, `stars`, `brightness`, `category`,
 * `formation`, `flying_star`, `annual_star`, `domain_group`):
 *  1. 168 Major Star × 12 Palace chunks (14 Chính Tinh × 12 Cung × độ sáng)
 *  2. 12 Vô Chính Diệu × 4 Structural State chunks (12 Cung VCD)
 *  3. 96 Auxiliary Star chunks (Lục Cát, Lục Sát, Tứ Hóa, Thái Tuế, Lộc Tồn–Bác Sĩ, Tràng Sinh, Tuần–Triệt, 41 Phụ tinh)
 *  4. 45 Classical Formations & Combinations chunks
 *  5. 12 Palace Phi Tinh Tứ Hóa Driver/Hub chunks + curated Phi Tinh rules
 *  6. 23 Annual Stars + 18 Song Tinh chunks + curated practical & ứng tượng entries
 *
 * Retrieval uses Metadata Filtering (strictly excluding chunks of OTHER palaces when `palace` is given)
 * + Hybrid Search (Vietnamese diacritic-aware Okapi BM25 + normalized fallback + structured metadata reranking).
 */

import type { PalaceKey } from './types.js';
import { PALACE_DISPLAY_NAME } from './formattingAndAllowlist.js';
import {
  ANNUAL_STARS_KB,
  CHANG_SHENG_PALACE_MATRIX,
  CHANG_SHENG_STAGES_12,
  CLASSICAL_FORMATIONS_CATALOG,
  DOUBLE_STARS_KB,
  getPalaceDomainGroup,
  LAI_NHAN_PALACE_KB,
  MAJOR_STAR_IN_PALACE_KB,
  PHI_TINH_SOURCE_DRIVER,
  SEVERE_RISK_STAR_KB,
  STAR_IN_PALACE_KB,
  TUAN_TRIET_PALACE_KB,
  VCD_IN_PALACE_KB,
  type PalaceDomainGroup,
} from './kb/index.js';

export type ZiWeiRagDomain = 'general' | 'career' | 'finance' | 'love' | 'family' | 'health';

export type ZiWeiRagKnowledgeType =
  | 'major_in_palace'
  | 'vcd_in_palace'
  | 'aux_in_palace'
  | 'formation'
  | 'element_trang_sinh'
  | 'star_combination'
  | 'annual_star'
  | 'double_star_annual'
  | 'flying_tu_hoa'
  | 'mitigation_ung_tuong';

export interface ZiWeiDeepRagEntry {
  id: string;
  topic: string;
  star?: string;
  stars: string[];
  palace: string;
  palaceKey?: PalaceKey | 'all';
  brightness?: 'bright' | 'dim' | 'all';
  category: ZiWeiRagKnowledgeType;
  formation?: string;
  flying_star?: string;
  annual_star?: string;
  domain_group?: PalaceDomainGroup | 'all';
  domain: ZiWeiRagDomain;
  type: ZiWeiRagKnowledgeType;
  title: string;
  content: string;
  practicalScenarios: string[];
  mitigationActions: string[];
  careerGroups?: string[];
}

const PALACE_TO_RAG_DOMAIN: Record<PalaceKey, ZiWeiRagDomain> = {
  menh: 'general',
  phuc_duc: 'general',
  quan_loc: 'career',
  thien_di: 'career',
  tai_bach: 'finance',
  dien_trach: 'family',
  huynh_de: 'finance',
  phu_the: 'love',
  phu_mau: 'family',
  tu_tuc: 'family',
  no_boc: 'career',
  tat_ach: 'health',
};

const PALACE_NAME_TO_KEY = new Map<string, PalaceKey>(
  (Object.entries(PALACE_DISPLAY_NAME) as Array<[PalaceKey, string]>).flatMap(([k, v]) => [
    [k.toLowerCase(), k],
    [v.toLowerCase(), k],
    [stripDiacritics(v).toLowerCase(), k],
  ]),
);

function stripDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

function tokenizeVietnameseHybrid(text: string): { exact: string[]; folded: string[] } {
  const lower = text.toLowerCase();
  const exact = lower
    .replace(/[^a-z0-9àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ\s]+/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  const folded = exact.map((t) => stripDiacritics(t));
  return { exact, folded };
}

/* ============================================================================
   CURATED PRACTICAL CORE CHUNKS (Ngũ hành, Ứng tượng, Tương tác thực chiến)
============================================================================ */

const CURATED_PRACTICAL_CHUNKS: readonly ZiWeiDeepRagEntry[] = [
  {
    id: 'zw-deep-el-tho-mediation',
    topic: 'Ngũ hành Địa Chi Thổ điều hòa Hỏa–Kim (Liêm Trinh – Thất Sát tại Sửu/Mùi)',
    stars: ['Liêm Trinh', 'Thất Sát', 'Thái Dương', 'Vũ Khúc'],
    palace: 'all',
    palaceKey: 'all',
    brightness: 'all',
    category: 'element_trang_sinh',
    domain_group: 'all',
    domain: 'general',
    type: 'element_trang_sinh',
    title: 'Đất Thổ (Thìn, Tuất, Sửu, Mùi) thông quan điều hòa cặp sao Hỏa – Kim',
    content:
      'Khi hai sao mang ngũ hành tương khắc Hỏa – Kim đồng cung (điển hình Liêm Trinh hành Hỏa gặp Thất Sát hành Kim tại Sửu hoặc Mùi), Địa Chi hành Thổ đóng vai trò cầu nối thông quan: Hỏa sinh Thổ, Thổ lại sinh Kim. Nhờ vậy xung đột gay gắt giữa nguyên tắc cảm tính (Hỏa) và tính cương liệt thực thi (Kim) được chuyển hóa thành kỷ cương sắc bén, bản lĩnh chịu áp lực và năng lực cầm trịch việc khó.',
    practicalScenarios: [
      'Người có Liêm – Sát tại Sửu/Mùi bề ngoài điềm tĩnh nhưng quyết đoán, càng vào dự án căng thẳng càng xử lý gãy gọn.',
      'Nếu không bị thêm Hóa Kỵ hay Kình Đà phá nặng, cặp sao này tạo sức bền nghề nghiệp rất cao từ sau tuổi 30.',
    ],
    mitigationActions: [
      'Chọn môi trường làm việc có quy chuẩn rõ ràng và mục tiêu thách thức thay vì công việc lặp lại đơn điệu.',
      'Duy trì thói quen thể thao nhịp đều để giải tỏa áp lực tích tụ nội tâm.',
    ],
  },
  {
    id: 'zw-deep-el-hoa-khong-kiep',
    topic: 'Đất Hỏa (Tỵ/Ngọ) và Đất Mộc (Dần/Mão) sinh phù Không Kiếp & Hỏa Linh',
    stars: ['Địa Không', 'Địa Kiếp', 'Hỏa Tinh', 'Linh Tinh', 'Thiên Hình'],
    palace: 'all',
    palaceKey: 'all',
    brightness: 'all',
    category: 'element_trang_sinh',
    domain_group: 'all',
    domain: 'general',
    type: 'element_trang_sinh',
    title: 'Địa Chi Hỏa – Mộc sinh phù/đắc địa cho Sát tinh hành Hỏa',
    content:
      'Địa Không, Địa Kiếp, Hỏa Tinh, Linh Tinh đều thuộc hành Hỏa. Khi đóng tại cung Tỵ/Ngọ (đất Hỏa tỷ hòa, đặc biệt Tỵ là đất đắc địa của Không Kiếp) hoặc Dần/Mão (Mộc sinh Hỏa), năng lượng đột phá, tốc độ quyết định và tính phản ứng tức thời tăng lên rất mạnh. Nếu đồng cung với sao chủ sáng hoặc cát tinh chế hóa sẽ thành thế khai phá táo bạo; nếu thiếu cát tinh hoặc gặp Hóa Kỵ dễ tạo biến động bất ngờ kiểu lên nhanh xuống nhanh.',
    practicalScenarios: [
      'Trong công việc dễ nảy ra ý tưởng vượt khuôn mẫu, dám thay đổi phương án ngay khi thị trường biến động.',
      'Trong tình cảm hoặc tài chính dễ phát sinh bước ngoặt đột ngột (yêu nhanh/chốt nhanh hoặc phát sinh khoản chi ngoài dự tính).',
    ],
    mitigationActions: [
      'Duy trì quy tắc tạm dừng 24 giờ để rà soát kỹ dữ kiện thực tế trước mỗi bước ngoặt hoặc quyết định đột xuất.',
      'Chủ động phân chia mục tiêu thành từng chặng nhỏ có giới hạn an toàn thay vì phản ứng bốc đồng.',
    ],
  },
  {
    id: 'zw-deep-el-kinh-da-kim-tho',
    topic: 'Đất Tứ Mộ (Thổ) sinh phù & Đất Kim (Thân/Dậu) tăng sắc Kình Dương – Đà La',
    stars: ['Kình Dương', 'Đà La', 'Bạch Hổ'],
    palace: 'all',
    palaceKey: 'all',
    brightness: 'all',
    category: 'element_trang_sinh',
    domain_group: 'all',
    domain: 'general',
    type: 'element_trang_sinh',
    title: 'Tương tác Ngũ hành cung Thổ – Kim – Hỏa với Kình Dương, Đà La, Bạch Hổ',
    content:
      'Kình Dương, Đà La và Bạch Hổ thuộc hành Kim. Tại đất Thổ Tứ Mộ (Thìn, Tuất, Sửu, Mùi), Thổ sinh Kim giúp Kình Đà đắc địa, chuyển hóa tính va chạm thành sự gan dạ, kỷ luật và sức bền chuyên môn. Tại đất Kim (Thân, Dậu), Kim khí vượng làm tăng độ thẳng thắn và sắc cạnh — rất lợi cho kỹ thuật, pháp chế, phẫu thuật nhưng cần tiết chế lời nói để tránh sứt mẻ hòa khí.',
    practicalScenarios: [
      'Kình Đà tại Tứ Mộ thường tạo mẫu người làm việc kiên trì, chịu được cường độ cao trong kỹ thuật, tài chính, kiểm toán.',
      'Nếu rơi cung Mão/Dậu/Tý/Ngọ hãm địa mà hội thêm Hóa Kỵ dễ gặp áp lực tranh cãi hoặc mỏi mệt thể chất.',
    ],
    mitigationActions: [
      'Đặt quy tắc giao tiếp mềm mỏng với người thân, dành sự sắc bén cho xử lý công việc chuyên môn.',
      'Chú ý an toàn giao thông và khởi động kỹ khi tập luyện thể chất.',
    ],
  },
  {
    id: 'zw-deep-ts-suy-benh-tu-tuyet',
    topic: 'Sao mạnh gặp đất Suy, Bệnh, Tử, Tuyệt trong Vòng Tràng Sinh',
    stars: ['Suy', 'Bệnh', 'Tử', 'Tuyệt', 'Thất Sát', 'Liêm Trinh', 'Tử Vi', 'Vũ Khúc', 'Thái Dương'],
    palace: 'all',
    palaceKey: 'all',
    brightness: 'all',
    category: 'element_trang_sinh',
    domain_group: 'all',
    domain: 'general',
    type: 'element_trang_sinh',
    title: 'Độ lệch vỏ ngoài mạnh mẽ – sức bền nội tại khi sao sáng gặp đất Suy/Bệnh/Tử/Tuyệt',
    content:
      'Khi các chính tinh mạnh hoặc ở thế Miếu/Vượng/Đắc lại tọa thủ trên đất Suy, Bệnh, Tử hoặc Tuyệt của Vòng Tràng Sinh, sẽ xuất hiện độ lệch giữa khí chất biểu hiện bên ngoài và sức bền bên dưới. Bề ngoài vẫn giữ phong thái tự chủ, quyết liệt nhưng nội lực hoặc thể lực dễ hụt hơi nếu phải chạy đường dài liên tục không nghỉ; ở cung Điền Trạch đất Suy báo hiệu tích sản chậm chắc và nhà cần bảo trì định kỳ.',
    practicalScenarios: [
      'Tại cung Mệnh: tỏ ra cứng cỏi trước tập thể nhưng về nhà dễ cạn năng lượng, cần không gian yên tĩnh để hồi phục.',
      'Tại cung Điền Trạch: mua tích lũy bất động sản chậm từng bước và nên chăm bảo trì nhà cửa đều đặn.',
    ],
    mitigationActions: [
      'Phân nhịp công việc và nghỉ ngơi hợp lý theo từng chặng ngắn thay vì cậy sức liên tục.',
      'Chủ động bảo trì nền tảng (sức khỏe, nhà cửa, quy trình) từ sớm trước khi phát sinh xuống cấp.',
    ],
  },
  {
    id: 'zw-deep-ts-vuong-che-hoa',
    topic: 'Sao mạnh gặp đất Tràng Sinh, Lâm Quan, Đế Vượng trong Vòng Tràng Sinh',
    stars: ['Tràng Sinh', 'Lâm Quan', 'Đế Vượng', 'Quan Đới'],
    palace: 'all',
    palaceKey: 'all',
    brightness: 'all',
    category: 'element_trang_sinh',
    domain_group: 'all',
    domain: 'general',
    type: 'element_trang_sinh',
    title: 'Đất Tràng Sinh – Lâm Quan – Đế Vượng tăng sức bật và lực chế hóa sát tinh',
    content:
      'Cung đóng tại đất Tràng Sinh, Quan Đới, Lâm Quan hoặc Đế Vượng cung cấp nền khí lực sung mãn cho các sao tọa thủ. Nhờ nền năng lượng dồi dào này, chính tinh sáng tăng đáng kể khả năng chế ngự sát tinh (Kình Đà, Không Kiếp, Hỏa Linh), biến áp lực thành sức bật thực chiến.',
    practicalScenarios: [
      'Cung Mệnh hoặc Quan Lộc ở Lâm Quan/Đế Vượng có sức chịu tải công việc cao và tự phục hồi nhanh sau thử thách.',
    ],
    mitigationActions: [
      'Dùng sức bền nội lực để theo đuổi các mục tiêu dài hạn đòi hỏi kỷ luật cao và giữ thái độ lắng nghe tập thể.',
    ],
  },
  {
    id: 'zw-deep-branch-tu-sinh-cs',
    topic: 'Nhóm Tứ Sinh (Dần, Thân, Tỵ, Hợi · Dịch Mã) kết hợp 12 đất Vòng Trường Sinh',
    stars: ['Tràng Sinh', 'Mộc Dục', 'Quan Đới', 'Lâm Quan', 'Đế Vượng', 'Suy', 'Bệnh', 'Tử', 'Mộ', 'Tuyệt', 'Thai', 'Dưỡng'],
    palace: 'all',
    palaceKey: 'all',
    brightness: 'all',
    category: 'element_trang_sinh',
    domain_group: 'all',
    domain: 'general',
    type: 'element_trang_sinh',
    title: 'Đất Tứ Sinh (Dần, Thân, Tỵ, Hợi — Dịch Mã) × Vòng Trường Sinh',
    content:
      'Bốn cung Tứ Sinh (Dần – Hổ, Thân – Khỉ, Tỵ – Rắn, Hợi – Lợn) là đất khởi động, mang khí Dịch Mã nên hay dịch chuyển, thay đổi môi trường và phát triển mạnh nhờ mở rộng. Khi phối cùng Vòng Trường Sinh: gặp đất Khởi sinh/Thịnh vượng (Tràng Sinh, Quan Đới, Lâm Quan, Đế Vượng) tạo sức bật khai phá nhanh và dễ thành công khi đi xa; gặp đất Thu liễm/Chuyển hóa (Suy, Bệnh, Tử, Mộ, Tuyệt) nhắc cần giữ sức bền, bảo trì nền tảng và tránh thay đổi dồn dập thiếu chuẩn bị (ví dụ Điền Trạch tại Hợi – Tứ Sinh trên đất Bệnh báo hiệu nhà cửa hay thay đổi/di chuyển và dễ cần sửa chữa bảo trì định kỳ).',
    practicalScenarios: [
      'Cung Quan Lộc hoặc Thiên Di tại Tứ Sinh thường có nhịp công tác, mở rộng địa bàn hoặc thay đổi phương án làm việc linh hoạt.',
      'Cung Điền Trạch đóng tại Tứ Sinh trên đất Suy/Bệnh hay có xu hướng chuyển nhà, cải tạo hoặc bảo trì không gian sống theo chặng.',
    ],
    mitigationActions: [
      'Lập kế hoạch dịch chuyển và dự trù quỹ bảo trì từ sớm thay vì xoay xở bị động khi biến động xuất hiện.',
    ],
  },
  {
    id: 'zw-deep-branch-tu-vuong-cs',
    topic: 'Nhóm Tứ Vượng (Tý, Ngọ, Mão, Dậu · Đào Hoa) kết hợp 12 đất Vòng Trường Sinh',
    stars: ['Tràng Sinh', 'Mộc Dục', 'Quan Đới', 'Lâm Quan', 'Đế Vượng', 'Suy', 'Bệnh', 'Tử', 'Mộ', 'Tuyệt', 'Thai', 'Dưỡng'],
    palace: 'all',
    palaceKey: 'all',
    brightness: 'all',
    category: 'element_trang_sinh',
    domain_group: 'all',
    domain: 'general',
    type: 'element_trang_sinh',
    title: 'Đất Tứ Vượng (Tý, Ngọ, Mão, Dậu — Đào Hoa) × Vòng Trường Sinh',
    content:
      'Bốn cung Tứ Vượng (Tý – Chuột, Ngọ – Ngựa, Mão – Mèo, Dậu – Gà) là đất đỉnh điểm khí chất, biểu đạt rõ nét, có sức hút mạnh và dễ trở thành tâm điểm giao tế. Khi kết hợp đất Thịnh vượng của Vòng Trường Sinh, dấu ấn cá nhân và sức lan tỏa xã hội bộc lộ rất mạnh; khi đi cùng đất Thu liễm hoặc Chuyển hóa, bề ngoài vẫn giữ nét nổi bật nhưng bên trong cần chủ động giữ ranh giới cảm xúc và cân bằng thời gian nghỉ ngơi để không hao tổn năng lượng vào chuyện bên lề.',
    practicalScenarios: [
      'Cung Mệnh, Phu Thê hoặc Nô Bộc tại Tứ Vượng thường dễ tạo ấn tượng mạnh ngay lần đầu gặp và thu hút nhiều tương tác xã hội.',
      'Cung Quan Lộc tại Tứ Vượng thuận lợi xây dựng thương hiệu cá nhân nhưng cần tiết chế cái tôi và giữ tiêu chuẩn chuyên môn sắc nét.',
    ],
    mitigationActions: [
      'Chuyển hóa sức hút giao tế thành uy tín nghề nghiệp và giữ ranh giới minh bạch trong quan hệ xã hội.',
    ],
  },
  {
    id: 'zw-deep-branch-tu-mo-cs',
    topic: 'Nhóm Tứ Mộ (Thìn, Tuất, Sửu, Mùi · Kho tàng) kết hợp 12 đất Vòng Trường Sinh',
    stars: ['Tràng Sinh', 'Mộc Dục', 'Quan Đới', 'Lâm Quan', 'Đế Vượng', 'Suy', 'Bệnh', 'Tử', 'Mộ', 'Tuyệt', 'Thai', 'Dưỡng'],
    palace: 'all',
    palaceKey: 'all',
    brightness: 'all',
    category: 'element_trang_sinh',
    domain_group: 'all',
    domain: 'general',
    type: 'element_trang_sinh',
    title: 'Đất Tứ Mộ (Thìn, Tuất, Sửu, Mùi — Kho tàng) × Vòng Trường Sinh',
    content:
      'Bốn cung Tứ Mộ (Thìn – Rồng, Tuất – Chó, Sửu – Trâu, Mùi – Dê) là đất kho tàng, thiên về tích lũy, chín chậm nhưng bền vững và nội tâm kín đáo. Phối với Vòng Trường Sinh: gặp đất Khởi sinh/Thịnh vượng giúp tích tụ tài sản, tri thức và uy tín rất dày; gặp đất Mộ/Tuyệt/Suy càng tăng tính thu liễm và chọn lọc sâu (ví dụ Nô Bộc tại Sửu – Tứ Mộ trên đất Mộ cho thấy vòng quan hệ thu gọn, kín đáo, ít kết bạn mới ồ ạt nhưng có tính tích lũy gắn bó lâu năm).',
    practicalScenarios: [
      'Cung Tài Bạch, Điền Trạch hoặc Huynh Đệ tại Tứ Mộ rất hợp chiến lược tích lũy bền bỉ dài hạn thay vì lướt sóng ngắn hạn.',
      'Cung Nô Bộc hoặc Phúc Đức tại Tứ Mộ trên đất Mộ thường kín đáo, chọn lọc kỹ bạn bè và ưu tiên chiều sâu nội tâm.',
    ],
    mitigationActions: [
      'Kiên trì chiến lược tích lũy từng bước và chủ động mở lòng chia sẻ đúng người tin cậy để tránh dồn nén nội tâm.',
    ],
  },
  {
    id: 'zw-deep-layered-temporal-phi-hoa',
    topic: 'Chồng cung vận hạn 4 tầng (Đại Vận, Lưu Niên, Tiểu Vận, Lưu Nguyệt Ngũ Hổ Độn) và Phi Hóa 2 chiều',
    stars: ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'],
    palace: 'all',
    palaceKey: 'all',
    brightness: 'all',
    category: 'flying_tu_hoa',
    domain_group: 'all',
    domain: 'general',
    type: 'flying_tu_hoa',
    title: 'Nguyên tắc luận chồng cung 4 tầng & Phi Hóa 2 chiều (phóng đi – nhận vào)',
    content:
      'Một sự kiện lớn trong năm và tháng chỉ kích hoạt mạnh khi nhiều tầng vận hạn chồng khít lên cùng một cung hoặc trục cung: Bản Mệnh (nền gốc) × Đại Vận (khung 10 năm ĐV. Mệnh → ĐV. Huynh Đệ) × Lưu Niên (nhịp năm LN. Mệnh → LN. Huynh Đệ) × Tiểu Vận (TV. Mệnh) & Lưu Nguyệt (Tháng Âm lịch kèm Can Chi tính theo Ngũ Hổ Độn). Đồng thời, Phi Hóa của một cung luôn có hai chiều: chiều phóng đi từ Thiên Can bản cung (cho thấy cung này đang tác động sang lĩnh vực nào) và chiều nhận vào từ các cung khác (cho thấy lĩnh vực nào đang rót Lộc/Quyền/Khoa hỗ trợ hay đẩy Kỵ gây áp lực về đây).',
    practicalScenarios: [
      'Khi cung Bản Mệnh đồng thời là cung Đại Vận hoặc Tiểu Vận và trùng tháng Lưu Nguyệt xem hạn, chủ đề của cung đó sẽ trở thành tâm điểm quyết định trong tháng.',
      'Một cung nhận nhiều Phi Hóa Lộc/Khoa từ các cung khác là điểm tụ tài nguyên, còn cung nhận nhiều Phi Hóa Kỵ là nút thắt cần giữ kỷ luật phòng ngừa.',
    ],
    mitigationActions: [
      'Đối chiếu đồng thời tầng năm và tháng xem hạn để chốt thời điểm hành động thuận nhịp và giảm áp lực tại cung nhận Kỵ.',
    ],
  },
  {
    id: 'zw-deep-combo-phuc-thien-che-sat',
    topic: 'Phúc thiện tinh chế giải Sát tinh trong thực chiến',
    stars: ['Thiên Giải', 'Địa Giải', 'Giải Thần', 'Hỷ Thần', 'Ân Quang', 'Thiên Quý', 'Thiên Phúc', 'Thiên Việt', 'Thiên Lương', 'Thất Sát', 'Địa Không', 'Địa Kiếp', 'Kình Dương', 'Đà La', 'Thiên Hình'],
    palace: 'all',
    palaceKey: 'all',
    brightness: 'all',
    category: 'star_combination',
    domain_group: 'all',
    domain: 'general',
    type: 'star_combination',
    title: 'Cơ chế Phúc Thiện Tinh chế giải Sát Tinh (chuyển nguy thành an)',
    content:
      'Nhóm Phúc Thiện Tinh (Thiên Giải, Địa Giải, Giải Thần, Hỷ Thần, Ân Quang, Thiên Quý, Thiên Phúc, Thiên Việt, Thiên Lương) đồng cung hoặc tam hợp chiếu đóng vai trò bộ giảm xóc đạo đức và quý nhân giúp làm mềm cạnh sắc của Thất Sát, Không Kiếp, Kình Đà và Thiên Hình, mở lối tháo gỡ đúng lúc căng thẳng nhất.',
    practicalScenarios: [
      'Gặp sự cố công việc, thủ tục hay áp lực tưởng chừng bế tắc nhưng lại có người hướng dẫn hoặc phương án gỡ rối kịp thời.',
    ],
    mitigationActions: [
      'Giữ thái độ ôn hòa, minh bạch ngay từ lúc thuận lợi và luôn chuẩn bị phương án dự phòng hợp lý.',
    ],
  },
  {
    id: 'zw-deep-combo-hinh-qua-career',
    topic: 'Tổ hợp Thiên Hình + Quả Tú / Cô Thần: Chân dung & nhóm ngành nghề chuyên sâu',
    stars: ['Thiên Hình', 'Quả Tú', 'Cô Thần', 'Vũ Khúc', 'Thất Sát', 'Liêm Trinh'],
    palace: 'Quan Lộc',
    palaceKey: 'quan_loc',
    brightness: 'all',
    category: 'star_combination',
    domain_group: 'quan_di',
    domain: 'career',
    type: 'star_combination',
    title: 'Thiên Hình hội Cô Quả — Khí chất kỷ luật nghiêm minh & 6 nhóm ngành nghề chuyên sâu',
    content:
      'Chỉ khi Thiên Hình cùng Quả Tú hoặc Cô Thần thực sự hiện diện trong trục Quan Lộc – Mệnh – Tài – Phu, tổ hợp này mới khắc họa khí chất rạch ròi, nguyên tắc cao, làm việc độc lập chuẩn xác — rất hợp kỹ thuật chính xác, tài chính – kiểm toán, pháp luật – tuân thủ, y tế – chuyên khoa, quản trị chất lượng và lực lượng an ninh.',
    practicalScenarios: [
      'Được tin tưởng giao khâu rà soát lỗi, kiểm soát chất lượng, pháp chế hoặc vận hành hệ thống chuẩn mực.',
    ],
    mitigationActions: [
      'Đặt tính kỷ luật của Thiên Hình vào nghề nghiệp chuyên môn thay vì mang giọng phán xét về nhà.',
    ],
    careerGroups: ['Kỹ thuật chính xác', 'Tài chính – Kiểm toán', 'Pháp luật – Pháp chế', 'Y tế – Chuyên khoa', 'Quản trị chất lượng'],
  },
  {
    id: 'zw-deep-combo-ma-tuong-khongkiep',
    topic: 'Tổ hợp Thiên Mã + Thiên Tướng + Không Kiếp đắc địa: Chân dung năng động & ngành nghề',
    stars: ['Thiên Mã', 'Thiên Tướng', 'Địa Không', 'Địa Kiếp'],
    palace: 'Quan Lộc',
    palaceKey: 'quan_loc',
    brightness: 'all',
    category: 'star_combination',
    domain_group: 'quan_di',
    domain: 'career',
    type: 'star_combination',
    title: 'Thiên Mã – Thiên Tướng hội Không Kiếp đắc địa — Phong thái năng động, ngoại giao & công nghệ',
    content:
      'Thiên Tướng trọng chữ tín, Thiên Mã đem lại tốc độ dịch chuyển, Không Kiếp đắc địa bổ sung tư duy đột phá ngoài kịch bản: rất hợp kinh doanh phát triển thị trường, ngoại giao – đối ngoại, sản phẩm số, quản lý dự án đa khu vực và logistics.',
    practicalScenarios: [
      'Càng có cơ hội đi công tác, mở rộng đối tác hoặc xử lý bài toán mới càng tỏa sáng.',
    ],
    mitigationActions: [
      'Chọn vai trò cho phép di chuyển/đối ngoại và thiết lập quy trình kiểm soát tiến độ chặt.',
    ],
    careerGroups: ['Kinh doanh – Phát triển thị trường', 'Ngoại giao – Đối ngoại', 'Công nghệ thông tin – Sản phẩm số', 'Logistics – Thương mại quốc tế'],
  },
  {
    id: 'zw-deep-phi-huynh-de-kho',
    topic: 'Phi Tinh Tứ Hóa nhập cung Huynh Đệ (Điền Tài chi khố — tích lũy tiền mặt)',
    stars: ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'],
    palace: 'Huynh Đệ',
    palaceKey: 'huynh_de',
    brightness: 'all',
    category: 'flying_tu_hoa',
    flying_star: 'Huynh Đệ',
    domain_group: 'tai_dien_huynh',
    domain: 'finance',
    type: 'flying_tu_hoa',
    title: 'Phi Tinh nhập Huynh Đệ (Điền Tài chi khố — kho tiền mặt & thanh khoản)',
    content:
      'Cung Huynh Đệ là cung Điền Trạch của Tài Bạch (Điền Tài chi khố), biểu thị lượng tiền mặt thực giữ được và năng lực thanh khoản. Phi Lộc/Khoa nhập Huynh Đệ giúp tiền kiếm được dễ đọng thành tích lũy thực; phi Kỵ nhập Huynh Đệ hoặc Tự Hóa Kỵ nhắc lập tài khoản tiết kiệm khóa kỳ hạn tránh hao hụt thanh khoản.',
    practicalScenarios: [
      'Tài Bạch phi Lộc nhập Huynh Đệ: kiếm được và giữ được tiền mặt tốt.',
      'Tài Bạch phi Kỵ nhập Huynh Đệ: dễ tốn tiền mặt đột xuất hoặc chi hỗ trợ người thân.',
    ],
    mitigationActions: [
      'Tự động trích 20–30% thu nhập ngay khi tiền về sang tài khoản tích lũy tách biệt.',
    ],
  },
  {
    id: 'zw-deep-phi-tat-ach-noi-tam',
    topic: 'Phi Tinh Tứ Hóa nhập cung Tật Ách (Đời sống nội tâm riêng tư & sức khỏe)',
    stars: ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'],
    palace: 'Tật Ách',
    palaceKey: 'tat_ach',
    brightness: 'all',
    category: 'flying_tu_hoa',
    flying_star: 'Tật Ách',
    domain_group: 'tat_ach',
    domain: 'health',
    type: 'flying_tu_hoa',
    title: 'Phi Tinh nhập Tật Ách (Nội tâm riêng tư, cảm xúc ẩn & thể lực)',
    content:
      'Cung Tật Ách phản ánh cả sức khỏe thể chất lẫn thế giới nội tâm kín đáo nhất. Phi Lộc/Khoa nhập Tật Ách giúp tâm bình an, hồi phục tốt; Quan Lộc hay Phu Thê phi Kỵ nhập Tật Ách khiến áp lực công việc hoặc tình cảm dồn thẳng thành mất ngủ và mệt mỏi nội tâm.',
    practicalScenarios: [
      'Quan Lộc phi Kỵ nhập Tật Ách: thường mang lo âu công việc về nhà, dễ kiệt sức nếu thiếu giờ nghỉ rõ.',
    ],
    mitigationActions: [
      'Thiết lập ranh giới giờ nghỉ sau làm việc và duy trì đi bộ/thiền buổi tối, khám sức khỏe định kỳ.',
    ],
  },
  {
    id: 'zw-deep-phi-tu-tuc-giao-te',
    topic: 'Phi Tinh Tứ Hóa nhập cung Tử Tức (Đào hoa thứ cấp & Hợp tác đầu tư)',
    stars: ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'],
    palace: 'Tử Tức',
    palaceKey: 'tu_tuc',
    brightness: 'all',
    category: 'flying_tu_hoa',
    flying_star: 'Tử Tức',
    domain_group: 'phu_tu_no',
    domain: 'love',
    type: 'flying_tu_hoa',
    title: 'Phi Tinh nhập Tử Tức (Con cái, đào hoa thứ cấp & hợp tác góp vốn)',
    content:
      'Cung Tử Tức kiêm 3 vai trò lớn: con cái, đào hoa/giao tế thứ cấp và hợp tác góp vốn đầu tư chung. Phi Lộc nhập Tử Tức thuận duyên con cái và hợp tác; phi Kỵ nhập Tử Tức cảnh báo kỵ góp vốn chung thiếu kiểm soát sổ sách và giữ chuẩn mực trong giao tế cảm xúc.',
    practicalScenarios: [
      'Tài Bạch phi Kỵ nhập Tử Tức: cực kỵ góp vốn hùn hạp theo cảm tình vì dễ kẹt dòng tiền.',
    ],
    mitigationActions: [
      'Mọi thương vụ hùn hạp đều phải có hợp đồng cổ đông rõ quyền kiểm soát và rút vốn.',
    ],
  },
  {
    id: 'zw-deep-phi-phuc-duc-no-boc',
    topic: 'Phi Tinh nhập Phúc Đức (nguồn sinh tài & hậu thuẫn hôn nhân) và Nô Bộc',
    stars: ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'],
    palace: 'Phúc Đức',
    palaceKey: 'phuc_duc',
    brightness: 'all',
    category: 'flying_tu_hoa',
    flying_star: 'Phúc Đức',
    domain_group: 'menh_phuc',
    domain: 'general',
    type: 'flying_tu_hoa',
    title: 'Phi Tinh nhập Phúc Đức — Nguồn sinh tài (đối cung Tài) & Hậu thuẫn hôn nhân (tam hợp Phu Thê)',
    content:
      'Phúc Đức là đối cung Tài Bạch (nguồn sinh tài) và tam hợp Phu Thê (hậu thuẫn tinh thần hôn nhân). Phi Lộc/Khoa nhập Phúc Đức giúp tâm an, gia đạo thuận và tài lộc bền; phi Kỵ nhập Phúc Đức dễ sinh lo xa ảnh hưởng đồng thời tới cả tiền bạc lẫn hôn nhân.',
    practicalScenarios: [
      'Chăm sóc sự bình an tinh thần trực tiếp nâng đỡ hiệu quả quyết định tài chính và độ ấm hôn nhân.',
    ],
    mitigationActions: [
      'Ưu tiên các thói quen dưỡng tâm và giữ không gian nghỉ ngơi tinh thần đều đặn hằng tuần.',
    ],
  },
  {
    id: 'zw-deep-phi-tu-hoa',
    topic: 'Cơ chế Tự Hóa tại bản cung và Tự Hóa xuất sang đối cung',
    stars: ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'],
    palace: 'all',
    palaceKey: 'all',
    brightness: 'all',
    category: 'flying_tu_hoa',
    flying_star: 'Tự Hóa',
    domain_group: 'all',
    domain: 'general',
    type: 'flying_tu_hoa',
    title: 'Luận giải Tự Hóa bản cung (ly tâm) & Tự Hóa xuất đối cung',
    content:
      'Khi Thiên Can của cung tự hóa vào chính sao nằm tại cung đó (Tự Hóa bản cung) hoặc phóng thẳng sang đối cung (Tự Hóa xuất đối cung), năng lượng cung biến đổi rất nhanh. Tự Hóa Lộc dễ có cơ hội nhanh nhưng nhanh tản; Tự Hóa Quyền dễ bùng phát cái tôi; Tự Hóa Khoa tự điều chỉnh tỉnh táo; Tự Hóa Kỵ dễ tự tạo áp lực và làm lại từ đầu.',
    practicalScenarios: [
      'Tài Bạch Tự Hóa Lộc/Kỵ: tiền vào xoay vòng nhanh, cần cơ chế trích tiết kiệm tự động.',
    ],
    mitigationActions: [
      'Thiết lập quy trình tự động hóa và trì hoãn 72 giờ trước khi hủy bỏ hoặc đổi hướng đột ngột.',
    ],
  },
  {
    id: 'zw-deep-mit-song-ma',
    topic: 'Chế hóa ứng tượng Song Mã bằng dịch chuyển chủ động',
    stars: ['Thiên Mã', 'Lưu Thiên Mã', 'Song Mã'],
    palace: 'Thiên Di',
    palaceKey: 'thien_di',
    brightness: 'all',
    category: 'mitigation_ung_tuong',
    annual_star: 'Song Mã',
    domain_group: 'quan_di',
    domain: 'career',
    type: 'mitigation_ung_tuong',
    title: 'Ứng tượng Song Mã — Chủ động dịch chuyển để biến bồn chồn thành cơ hội',
    content:
      'Năng lượng Song Mã đòi hỏi vận động có chủ đích: chủ động nhận lịch công tác xa, mở rộng địa bàn đối tác, lên kế hoạch du lịch đổi không gian và duy trì thể thao vận động thay vì ngồi yên sinh bức bối rồi đổi việc nóng vội.',
    practicalScenarios: [
      'Nhận dự án triển khai đa khu vực giúp vừa xả năng lượng dịch chuyển vừa tăng nguồn thu.',
    ],
    mitigationActions: [
      'Lên lịch 2–3 chuyến đi đổi gió/công tác chủ động và bảo dưỡng phương tiện di chuyển định kỳ.',
    ],
  },
  {
    id: 'zw-deep-mit-khong-kiep-marriage',
    topic: 'Chế hóa ứng tượng Không Kiếp trong hôn nhân',
    stars: ['Địa Không', 'Địa Kiếp', 'Thất Sát', 'Phá Quân'],
    palace: 'Phu Thê',
    palaceKey: 'phu_the',
    brightness: 'all',
    category: 'mitigation_ung_tuong',
    domain_group: 'phu_the',
    domain: 'love',
    type: 'mitigation_ung_tuong',
    title: 'Ứng tượng Không Kiếp tại Phu Thê — Chín chắn cam kết & tôn trọng không gian tự chủ',
    content:
      'Địa Không – Địa Kiếp tạo nhịp cảm xúc đột biến và cá tính khác biệt. Cách ứng tượng lành mạnh là kết hôn khi cả hai đã chín chắn, chọn bạn đời từng trải có nét khác biệt vùng miền/ngành nghề và giữ nguyên tắc tôn trọng không gian cá nhân minh bạch.',
    practicalScenarios: [
      'Cặp đôi cùng có công việc độc lập và nhịp không gian riêng hợp lý giữ hòa khí bền hơn kiểu kiểm soát sát sao.',
    ],
    mitigationActions: [
      'Tìm hiểu kỹ hệ giá trị sống trước cam kết và minh bạch nguyên tắc tài chính chung – riêng.',
    ],
  },
  {
    id: 'zw-deep-mit-vu-pha-hoa-loc',
    topic: 'Chế hóa ứng tượng Vũ Khúc – Phá Quân Hóa Lộc',
    stars: ['Vũ Khúc', 'Phá Quân', 'Hóa Lộc', 'Lưu Hóa Lộc'],
    palace: 'Quan Lộc',
    palaceKey: 'quan_loc',
    brightness: 'all',
    category: 'mitigation_ung_tuong',
    domain_group: 'quan_di',
    domain: 'career',
    type: 'mitigation_ung_tuong',
    title: 'Ứng tượng Vũ Phá Hóa Lộc — Chủ động nhận việc cải tổ quy trình & nâng chứng chỉ',
    content:
      'Phá Quân chủ cải cách phá cũ lập mới, Vũ Khúc chủ kỷ luật thực chiến; gặp Hóa Lộc mở ra nguồn thu từ chính việc tối ưu hệ thống cũ. Chủ động nhận dự án sửa sai quy trình, học thêm chứng chỉ chuyên sâu và nâng cấp công cụ hành nghề.',
    practicalScenarios: [
      'Chủ động đề xuất cải tiến quy trình đang tắc nghẽn giúp ghi điểm rõ rệt với lãnh đạo.',
    ],
    mitigationActions: [
      'Hoàn thành ít nhất 1 chứng chỉ chuyên môn nâng bậc hoặc dự án cải tiến quy trình trong năm.',
    ],
  },
  {
    id: 'zw-deep-mit-tu-tuc-no-boc-ky',
    topic: 'Kiêng kỵ hùn hạp khi trục Tử Tức – Nô Bộc chịu Lưu Kỵ hoặc Tự Hóa Kỵ',
    stars: ['Hóa Kỵ', 'Lưu Hóa Kỵ', 'Song Kỵ', 'Địa Không', 'Địa Kiếp', 'Kiếp Sát'],
    palace: 'Nô Bộc',
    palaceKey: 'no_boc',
    brightness: 'all',
    category: 'mitigation_ung_tuong',
    domain_group: 'phu_tu_no',
    domain: 'finance',
    type: 'mitigation_ung_tuong',
    title: 'Kiêng kỵ hùn hạp đầu tư khi trục Tử Tức – Nô Bộc bị Lưu Kỵ hoặc Tự Hóa Kỵ',
    content:
      'Trục Tử Tức (hợp tác góp vốn) – Nô Bộc (bạn bè, đối tác, cấp dưới) khi bị Lưu Hóa Kỵ, Song Kỵ hoặc Tự Hóa Kỵ kích hoạt cảnh báo rõ rủi ro mất lòng vì tiền bạc hoặc kẹt vốn kéo dài. Ưu tiên làm chủ dòng tiền độc lập, tuyệt đối không bảo lãnh hay hùn hạp cảm tính.',
    practicalScenarios: [
      'Người quen rủ góp vốn mở rộng kinh doanh thiếu cơ chế kiểm toán minh bạch.',
    ],
    mitigationActions: [
      'Không hùn hạp vốn lớn hay bảo lãnh vay mượn hộ; mọi hợp tác bắt buộc có hợp đồng phân rõ trách nhiệm.',
    ],
  },
];

/* ============================================================================
   PROGRAMMATIC COMPILATION OF ALL 6 KB LAYERS INTO METADATA-TAGGED RAG CHUNKS
============================================================================ */

function compileExpandedZiWeiRagCorpus(): ZiWeiDeepRagEntry[] {
  const chunks: ZiWeiDeepRagEntry[] = [...CURATED_PRACTICAL_CHUNKS];

  // Layer 1A: 14 Major Stars × 12 Palaces = 168 chunks
  for (const [starName, byPalace] of Object.entries(MAJOR_STAR_IN_PALACE_KB)) {
    for (const [pKeyRaw, rec] of Object.entries(byPalace)) {
      const pKey = pKeyRaw as PalaceKey;
      const pName = PALACE_DISPLAY_NAME[pKey];
      const domainGroup = getPalaceDomainGroup(pKey);
      chunks.push({
        id: `zw-kb-major-${stripDiacritics(starName).toLowerCase().replace(/\s+/g, '_')}-${pKey}`,
        topic: `${starName} tọa thủ cung ${pName}`,
        star: starName,
        stars: [starName],
        palace: pName,
        palaceKey: pKey,
        brightness: 'all',
        category: 'major_in_palace',
        domain_group: domainGroup,
        domain: PALACE_TO_RAG_DOMAIN[pKey],
        type: 'major_in_palace',
        title: `${starName} đóng cung ${pName} — Luận giải đời thực & Độ sáng`,
        content: `${rec.coreInPalace} Khi Miếu/Vượng/Đắc: ${rec.brightNuance} Khi Bình/Hãm: ${rec.dimNuance}`,
        practicalScenarios: [rec.brightNuance, rec.dimNuance],
        mitigationActions: [rec.watchout],
      });
    }
  }

  // Layer 1B: 12 Palaces Vô Chính Diệu (12 chunks covering 48 structural states)
  for (const [pKeyRaw, vcd] of Object.entries(VCD_IN_PALACE_KB)) {
    const pKey = pKeyRaw as PalaceKey;
    const pName = PALACE_DISPLAY_NAME[pKey];
    const domainGroup = getPalaceDomainGroup(pKey);
    chunks.push({
      id: `zw-kb-vcd-${pKey}`,
      topic: `Cung ${pName} Vô Chính Diệu (Tuần/Triệt, Nhật Nguyệt chiếu, Sát tinh độc thủ)`,
      star: 'Vô Chính Diệu',
      stars: ['Vô Chính Diệu', 'Tuần', 'Triệt'],
      palace: pName,
      palaceKey: pKey,
      brightness: 'all',
      category: 'vcd_in_palace',
      domain_group: domainGroup,
      domain: PALACE_TO_RAG_DOMAIN[pKey],
      type: 'vcd_in_palace',
      title: `Cung ${pName} Vô Chính Diệu — Cách luận chuẩn 4 trạng thái`,
      content: `${vcd.plainBorrowed} Có Tuần/Triệt trấn: ${vcd.withTuanTriet} Nhật Nguyệt sáng chiếu: ${vcd.withBrightNhatNguyet} Sát tinh độc thủ: ${vcd.withSoloMalefic}`,
      practicalScenarios: [vcd.withTuanTriet, vcd.withBrightNhatNguyet, vcd.withSoloMalefic],
      mitigationActions: [vcd.plainBorrowed],
    });
  }

  // Layer 2: 96 Auxiliary Stars (Lục Cát, Lục Sát, Tứ Hóa, Thái Tuế, Bác Sĩ, Tràng Sinh, Tuần–Triệt, 41 Phụ tinh)
  for (const [starName, rec] of Object.entries(STAR_IN_PALACE_KB)) {
    const groupText = [
      `Mệnh/Phúc: ${rec.byGroup.menh_phuc}`,
      `Quan/Di: ${rec.byGroup.quan_di}`,
      `Tài/Điền/Huynh: ${rec.byGroup.tai_dien_huynh}`,
      `Phu Thê: ${rec.byGroup.phu_the}`,
      `Phụ/Tử/Nô: ${rec.byGroup.phu_tu_no}`,
      `Tật Ách: ${rec.byGroup.tat_ach}`,
    ].join(' ');
    chunks.push({
      id: `zw-kb-aux-${stripDiacritics(starName).toLowerCase().replace(/\s+/g, '_')}`,
      topic: `Phụ tinh ${starName} theo ngữ cảnh 12 cung (${rec.shortRole})`,
      star: starName,
      stars: [starName],
      palace: 'all',
      palaceKey: 'all',
      brightness: 'all',
      category: rec.category === 'vong_trang_sinh' ? 'element_trang_sinh' : 'aux_in_palace',
      domain_group: 'all',
      domain: 'general',
      type: rec.category === 'vong_trang_sinh' ? 'element_trang_sinh' : 'aux_in_palace',
      title: `Phụ tinh ${starName} — ${rec.shortRole}`,
      content: groupText,
      practicalScenarios: [rec.byGroup.quan_di, rec.byGroup.tai_dien_huynh, rec.byGroup.phu_the],
      mitigationActions: [rec.byGroup.menh_phuc, rec.byGroup.tat_ach],
    });
  }

  // Layer 3: 45 Classical Formations
  for (const f of CLASSICAL_FORMATIONS_CATALOG) {
    chunks.push({
      id: `zw-kb-form-${f.id}`,
      topic: `Cách cục ${f.name} — Điều kiện kích hoạt, Phá cách & ứng dụng theo cung`,
      stars: f.keyStars,
      palace: 'all',
      palaceKey: 'all',
      brightness: 'all',
      category: 'formation',
      formation: f.name,
      domain_group: 'all',
      domain: 'general',
      type: 'formation',
      title: `Cách cục ${f.name}`,
      content: `Điều kiện kích hoạt: ${f.activationRuleVi} Điều kiện phá cách: ${f.breakingConditionVi} Mệnh/Phúc: ${f.byGroup.menh_phuc} Quan/Di: ${f.byGroup.quan_di} Tài/Điền/Huynh: ${f.byGroup.tai_dien_huynh} Phu Thê: ${f.byGroup.phu_the}`,
      practicalScenarios: [f.byGroup.quan_di, f.byGroup.tai_dien_huynh, f.byGroup.phu_the],
      mitigationActions: [f.breakingConditionVi],
    });
  }

  // Layer 4: 12 Palace Phi Tinh Source Hub chunks
  for (const [pKeyRaw, driver] of Object.entries(PHI_TINH_SOURCE_DRIVER)) {
    const pKey = pKeyRaw as PalaceKey;
    const pName = PALACE_DISPLAY_NAME[pKey];
    chunks.push({
      id: `zw-kb-phi-src-${pKey}`,
      topic: `Phi Tinh Tứ Hóa xuất phát từ cung ${pName}`,
      stars: ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'],
      palace: pName,
      palaceKey: pKey,
      brightness: 'all',
      category: 'flying_tu_hoa',
      flying_star: pName,
      domain_group: getPalaceDomainGroup(pKey),
      domain: PALACE_TO_RAG_DOMAIN[pKey],
      type: 'flying_tu_hoa',
      title: `Mạch Phi Tinh Tứ Hóa xuất phát từ cung ${pName}`,
      content: `Khi cung ${pName} phi Tứ Hóa sang cung đích, động lực xuất phát từ ${driver.noun}: Hóa Lộc mở duyên thuận, Hóa Quyền thúc đẩy chủ động kiểm soát, Hóa Khoa mang lý trí và uy tín hóa giải, Hóa Kỵ chỉ ra nút thắt nhân quả cần tháo gỡ.`,
      practicalScenarios: [
        `Lộc từ ${pName} bay tới cung nào thì ${driver.noun} nuôi dưỡng thuận lợi cho cung đó.`,
        `Kỵ từ ${pName} bay tới cung nào thì áp lực từ ${driver.noun} dồn về cung đó.`,
      ],
      mitigationActions: [
        `Quản trị tốt ${driver.noun} giúp hóa giải tận gốc điểm nén Hóa Kỵ xuất phát từ cung ${pName}.`,
      ],
    });
  }

  // Layer 5A: 23 Annual Stars
  for (const [name, rec] of Object.entries(ANNUAL_STARS_KB)) {
    chunks.push({
      id: `zw-kb-ann-${stripDiacritics(name).toLowerCase().replace(/\s+/g, '_')}`,
      topic: `Sao lưu năm xem hạn: ${name}`,
      star: name,
      stars: [name],
      palace: 'all',
      palaceKey: 'all',
      brightness: 'all',
      category: 'annual_star',
      annual_star: name,
      domain_group: 'all',
      domain: 'general',
      type: 'annual_star',
      title: `${name} — ${rec.shortEffect}`,
      content: `Mệnh/Phúc: ${rec.byGroup.menh_phuc} Quan/Di: ${rec.byGroup.quan_di} Tài/Điền/Huynh: ${rec.byGroup.tai_dien_huynh} Phu Thê: ${rec.byGroup.phu_the} Phụ/Tử/Nô: ${rec.byGroup.phu_tu_no} Tật Ách: ${rec.byGroup.tat_ach}`,
      practicalScenarios: [rec.byGroup.quan_di, rec.byGroup.tai_dien_huynh],
      mitigationActions: [rec.shortEffect],
    });
  }

  // Layer 5B: 18 Song Tinh Pairs
  for (const [pairName, rec] of Object.entries(DOUBLE_STARS_KB)) {
    chunks.push({
      id: `zw-kb-ds-${stripDiacritics(pairName).toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
      topic: `Song Tinh lưu niên: ${pairName}`,
      star: pairName,
      stars: [pairName],
      palace: 'all',
      palaceKey: 'all',
      brightness: 'all',
      category: 'double_star_annual',
      annual_star: pairName,
      domain_group: 'all',
      domain: 'general',
      type: 'double_star_annual',
      title: `${pairName} — ${rec.shortTrigger}`,
      content: `Mệnh/Phúc: ${rec.byGroup.menh_phuc} Quan/Di: ${rec.byGroup.quan_di} Tài/Điền/Huynh: ${rec.byGroup.tai_dien_huynh} Phu Thê: ${rec.byGroup.phu_the} Phụ/Tử/Nô: ${rec.byGroup.phu_tu_no} Tật Ách: ${rec.byGroup.tat_ach}`,
      practicalScenarios: [rec.byGroup.quan_di, rec.byGroup.tai_dien_huynh, rec.byGroup.phu_the],
      mitigationActions: [rec.domainMitigation.quan_di, rec.domainMitigation.tai_dien_huynh, rec.domainMitigation.tat_ach],
    });
  }

  // Layer 6: 144-Cell Vòng Trường Sinh × 12 Cung (strictly palace-scoped)
  for (const stage of CHANG_SHENG_STAGES_12) {
    const stageRow = CHANG_SHENG_PALACE_MATRIX[stage];
    for (const [pKeyRaw, cell] of Object.entries(stageRow)) {
      const pKey = pKeyRaw as PalaceKey;
      const pName = PALACE_DISPLAY_NAME[pKey];
      const domainGroup = getPalaceDomainGroup(pKey);
      chunks.push({
        id: `zw-kb-cs-${stripDiacritics(stage).toLowerCase().replace(/\s+/g, '_')}-${pKey}`,
        topic: `Vòng Trường Sinh: đất ${stage} tại cung ${pName}`,
        stars: [stage],
        palace: pName,
        palaceKey: pKey,
        brightness: 'all',
        category: 'element_trang_sinh',
        domain_group: domainGroup,
        domain: PALACE_TO_RAG_DOMAIN[pKey],
        type: 'element_trang_sinh',
        title: `Đất ${stage} đóng tại cung ${pName} — Luận giải thực tế`,
        content: `${cell.shortTooltip} ${cell.detailedMeaning}`,
        practicalScenarios: [cell.detailedMeaning],
        mitigationActions: [cell.practicalAdvice],
      });
    }
  }

  // Layer 7A: 12 Lai Nhân Cung (palace-scoped) + 12 Tuần – Triệt theo cung (palace-scoped)
  for (const [pKeyRaw, ln] of Object.entries(LAI_NHAN_PALACE_KB)) {
    const pKey = pKeyRaw as PalaceKey;
    const pName = PALACE_DISPLAY_NAME[pKey];
    const domainGroup = getPalaceDomainGroup(pKey);
    chunks.push({
      id: `zw-kb-lainhan-${pKey}`,
      topic: `Lai Nhân Cung đóng tại cung ${pName}`,
      stars: ['Lai Nhân Cung'],
      palace: pName,
      palaceKey: pKey,
      brightness: 'all',
      category: 'flying_tu_hoa',
      domain_group: domainGroup,
      domain: PALACE_TO_RAG_DOMAIN[pKey],
      type: 'flying_tu_hoa',
      title: `Lai Nhân Cung tại ${pName} (${ln.categoryLabelVi})`,
      content: `${ln.lifeOriginThemeVi} ${ln.karmaDynamicsVi}`,
      practicalScenarios: [ln.karmaDynamicsVi],
      mitigationActions: [ln.practicalGuidanceVi],
    });
  }

  for (const [pKeyRaw, tt] of Object.entries(TUAN_TRIET_PALACE_KB)) {
    const pKey = pKeyRaw as PalaceKey;
    const pName = PALACE_DISPLAY_NAME[pKey];
    const domainGroup = getPalaceDomainGroup(pKey);
    chunks.push({
      id: `zw-kb-tuantriet-${pKey}`,
      topic: `Tuần Trung và Triệt Lộ tại cung ${pName}`,
      stars: ['Tuần', 'Triệt'],
      palace: pName,
      palaceKey: pKey,
      brightness: 'all',
      category: 'element_trang_sinh',
      domain_group: domainGroup,
      domain: PALACE_TO_RAG_DOMAIN[pKey],
      type: 'element_trang_sinh',
      title: `Phân tích Tuần – Triệt đóng tại cung ${pName}`,
      content: `Khi gặp Tuần: ${tt.tuanOnly} Khi gặp Triệt: ${tt.trietOnly} Khi Tuần–Triệt đồng cung: ${tt.dongCung}`,
      practicalScenarios: [tt.tuanOnly, tt.trietOnly],
      mitigationActions: [tt.dongCung],
    });
  }

  // Layer 7B: Core Foundation Principles (Âm Dương, Mệnh–Cục, Lai Nhân Cung rule, Mệnh/Thân Chủ)
  chunks.push(
    {
      id: 'zw-kb-foundation-am-duong-menh-cuc',
      topic: 'Âm Dương Thuận Lý / Nghịch Lý và 5 trạng thái Mệnh – Cục',
      stars: ['Âm Dương', 'Mệnh Cục'],
      palace: 'all',
      palaceKey: 'all',
      brightness: 'all',
      category: 'element_trang_sinh',
      domain_group: 'all',
      domain: 'general',
      type: 'element_trang_sinh',
      title: 'Nguyên lý Âm Dương Thuận/Nghịch Lý & Ngũ Hành Mệnh – Cục',
      content:
        'Âm Dương Thuận Lý (Can năm sinh đồng cực Dương/Âm với Địa Chi cung Mệnh) giúp bản thân dễ hòa nhịp môi trường; Âm Dương Nghịch Lý đòi hỏi tôi luyện sớm nhưng rèn bản lĩnh sâu sắc. Mệnh–Cục gồm 5 thế: Cục sinh Mệnh (thời thế nâng đỡ), Mệnh sinh Cục (tự bỏ công xây dựng trước khi thu quả), Mệnh khắc Cục (chủ động xoay chuyển hoàn cảnh), Cục khắc Mệnh (thời cuộc thử thách đòi hỏi kiên trì), và Tỷ Hòa (ổn định tự lực).',
      practicalScenarios: [
        'Cục khắc Mệnh đi kèm Âm Dương Nghịch Lý thường vất vả tuổi trẻ nhưng bền chí và vững vàng trung hậu vận.',
      ],
      mitigationActions: [
        'Thuận thời thì tiến mạnh, gặp thế Cục khắc Mệnh thì tập trung rèn thực lực lõi và chọn đúng thời điểm.',
      ],
    },
    {
      id: 'zw-kb-foundation-lainhan-rule',
      topic: 'Quy tắc xác định Lai Nhân Cung (loại trừ Tý và Sửu)',
      stars: ['Lai Nhân Cung', 'Tứ Hóa'],
      palace: 'all',
      palaceKey: 'all',
      brightness: 'all',
      category: 'flying_tu_hoa',
      domain_group: 'all',
      domain: 'general',
      type: 'flying_tu_hoa',
      title: 'Lai Nhân Cung & Gốc Sinh Niên Tứ Hóa (Loại trừ Tý – Sửu)',
      content:
        'Lai Nhân Cung là cung có Thiên Can trùng Thiên Can năm sinh, áp dụng quy tắc loại trừ tuyệt đối 2 cung Tý và Sửu (nếu trùng ở Tý và Dần thì lấy Dần; trùng ở Sửu và Mão thì lấy Mão). Lai Nhân Cung ở Ngã cung (đặc biệt Mệnh–Tài–Quan) thuộc Tự Lực Cách; ở Tha cung (Phụ–Huynh–Phu–Tử–Nô–Di) thuộc Tha Lực / Nhân Duyên Cách và là điểm phát khởi 4 sao Sinh Niên Tứ Hóa.',
      practicalScenarios: [
        'Lai Nhân Cung ở Quan Lộc nhấn mạnh tự thân lập nghiệp bằng dấu ấn công việc.',
      ],
      mitigationActions: [
        'Tập trung đầu tư đúng trục cung Lai Nhân để kích hoạt thuận lợi nguồn năng lượng gốc của lá số.',
      ],
    },
  );

  // Layer 7: Candid Severe Shadow, Activation Condition & Defensive Protocol for Malefics & Hãm Majors
  for (const [starName, rec] of Object.entries(SEVERE_RISK_STAR_KB)) {
    const slug = starName
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/gi, 'd')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    chunks.push({
      id: `zw-kb-severe-risk-${slug}`,
      topic: `Cảnh báo thẳng mặt trái & rủi ro nghiêm trọng của ${starName}`,
      stars: [starName],
      palace: 'all',
      palaceKey: 'all',
      brightness: rec.group === 'chinh_tinh_ham' ? 'dim' : 'all',
      category: 'formation',
      domain_group: 'all',
      domain: 'general',
      type: 'formation',
      title: `Rủi Ro Nghiêm Trọng & Phòng Thủ — ${starName}`,
      content: `[Mặt tàn phá/Rủi ro nặng] ${rec.severeShadowAndRisk} [Điều kiện kích hoạt] ${rec.activationCondition}`,
      practicalScenarios: [rec.severeShadowAndRisk],
      mitigationActions: [rec.defensiveProtocol],
    });
  }

  return chunks;
}

export const ZIWEI_DEEP_RAG_CORPUS: readonly ZiWeiDeepRagEntry[] = compileExpandedZiWeiRagCorpus();

/* ============================================================================
   HYBRID VIETNAMESE BM25 + METADATA FILTERING INDEX (LAZY SINGLETON)
============================================================================ */

interface DeepRagBm25Index {
  exactPostings: Map<string, Array<{ idx: number; tf: number }>>;
  foldedPostings: Map<string, Array<{ idx: number; tf: number }>>;
  docLengths: Uint32Array;
  avgDocLen: number;
  exactIdf: Map<string, number>;
  foldedIdf: Map<string, number>;
}

let cachedBm25: DeepRagBm25Index | null = null;

function getDeepRagBm25(): DeepRagBm25Index {
  if (cachedBm25) return cachedBm25;

  const N = ZIWEI_DEEP_RAG_CORPUS.length;
  const exactPostings = new Map<string, Array<{ idx: number; tf: number }>>();
  const foldedPostings = new Map<string, Array<{ idx: number; tf: number }>>();
  const docLengths = new Uint32Array(N);
  let totalLen = 0;

  for (let i = 0; i < N; i++) {
    const e = ZIWEI_DEEP_RAG_CORPUS[i];
    const text = [
      e.title,
      e.title,
      e.topic,
      e.palace !== 'all' ? `${e.palace} ${e.palace}` : '',
      e.star ? `${e.star} ${e.star}` : '',
      e.stars.join(' '),
      e.formation ?? '',
      e.annual_star ?? '',
      e.content,
    ].join(' ');

    const { exact, folded } = tokenizeVietnameseHybrid(text);
    docLengths[i] = exact.length || 1;
    totalLen += docLengths[i];

    const exactTf = new Map<string, number>();
    for (const t of exact) exactTf.set(t, (exactTf.get(t) ?? 0) + 1);
    for (const [tok, tf] of exactTf.entries()) {
      let arr = exactPostings.get(tok);
      if (!arr) {
        arr = [];
        exactPostings.set(tok, arr);
      }
      arr.push({ idx: i, tf });
    }

    const foldedTf = new Map<string, number>();
    for (const t of folded) foldedTf.set(t, (foldedTf.get(t) ?? 0) + 1);
    for (const [tok, tf] of foldedTf.entries()) {
      let arr = foldedPostings.get(tok);
      if (!arr) {
        arr = [];
        foldedPostings.set(tok, arr);
      }
      arr.push({ idx: i, tf });
    }
  }

  const exactIdf = new Map<string, number>();
  for (const [tok, list] of exactPostings.entries()) {
    exactIdf.set(tok, Math.log(1 + (N - list.length + 0.5) / (list.length + 0.5)));
  }
  const foldedIdf = new Map<string, number>();
  for (const [tok, list] of foldedPostings.entries()) {
    foldedIdf.set(tok, Math.log(1 + (N - list.length + 0.5) / (list.length + 0.5)));
  }

  cachedBm25 = {
    exactPostings,
    foldedPostings,
    docLengths,
    avgDocLen: N > 0 ? totalLen / N : 1,
    exactIdf,
    foldedIdf,
  };
  return cachedBm25;
}

export interface ZiWeiDeepRagFilter {
  topic?: string;
  query?: string;
  star?: string;
  stars?: string[];
  palace?: string;
  brightness?: 'bright' | 'dim' | 'all';
  category?: ZiWeiRagKnowledgeType;
  formation?: string;
  formations?: string[];
  flying_star?: string;
  annual_star?: string;
  annualTriggers?: string[];
  domain_group?: PalaceDomainGroup;
  domain?: ZiWeiRagDomain;
  type?: ZiWeiRagKnowledgeType;
  limit?: number;
}

function resolvePalaceKey(palaceInput?: string): PalaceKey | null {
  if (!palaceInput) return null;
  const trimmed = palaceInput.trim().toLowerCase();
  if (!trimmed || trimmed === 'all') return null;
  return (
    PALACE_NAME_TO_KEY.get(trimmed) ??
    PALACE_NAME_TO_KEY.get(stripDiacritics(trimmed)) ??
    null
  );
}

/**
 * Hybrid Metadata-Filtered + Vietnamese Diacritic-Aware BM25 + Reranking retrieval.
 *
 * Crucial cross-palace isolation rule:
 * When `palace` is provided (e.g. "Quan Lộc" or "quan_loc"), chunks explicitly tied to a DIFFERENT
 * palace (e.g. "Tật Ách" or "Phu Thê") are strictly excluded — ZERO cross-palace RAG noise!
 */
export function queryZiWeiDeepRag(filter: ZiWeiDeepRagFilter): ZiWeiDeepRagEntry[] {
  const {
    topic,
    query,
    star,
    stars = [],
    palace,
    brightness,
    category,
    formation,
    formations = [],
    flying_star,
    annual_star,
    annualTriggers = [],
    domain_group,
    domain,
    type,
    limit = 6,
  } = filter;

  const effectiveType = type ?? category;
  const targetPalaceKey = resolvePalaceKey(palace);
  const targetDomainGroup = domain_group ?? (targetPalaceKey ? getPalaceDomainGroup(targetPalaceKey) : undefined);

  const allQueryStars = [
    ...(star ? [star] : []),
    ...stars,
  ]
    .map((s) => s.replace(/\s*\([^)]*\)/g, '').trim().toLowerCase())
    .filter(Boolean);
  const starSet = new Set(allQueryStars);

  const formationSet = new Set(
    [...(formation ? [formation] : []), ...formations]
      .map((f) => f.trim().toLowerCase())
      .filter(Boolean),
  );
  const annualSet = new Set(
    [...(annual_star ? [annual_star] : []), ...annualTriggers]
      .map((a) => a.replace(/\s*\([^)]*\)/g, '').trim().toLowerCase())
      .filter(Boolean),
  );
  const flyingLower = flying_star?.trim().toLowerCase() ?? '';

  // Channel 1: Vietnamese Diacritic-Aware BM25 score map
  const queryText = [topic ?? '', query ?? ''].join(' ').trim();
  const bm25Scores = new Map<number, number>();
  if (queryText.length > 0) {
    const bm25 = getDeepRagBm25();
    const { exact, folded } = tokenizeVietnameseHybrid(queryText);
    const k1 = 1.4;
    const b = 0.72;

    for (const tok of exact) {
      const list = bm25.exactPostings.get(tok);
      if (!list) continue;
      const idf = bm25.exactIdf.get(tok) ?? 0;
      for (const { idx, tf } of list) {
        const dl = bm25.docLengths[idx];
        const s = idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * dl) / bm25.avgDocLen)));
        bm25Scores.set(idx, (bm25Scores.get(idx) ?? 0) + s * 1.0);
      }
    }
    for (const tok of folded) {
      const list = bm25.foldedPostings.get(tok);
      if (!list) continue;
      const idf = bm25.foldedIdf.get(tok) ?? 0;
      for (const { idx, tf } of list) {
        const dl = bm25.docLengths[idx];
        const s = idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * dl) / bm25.avgDocLen)));
        bm25Scores.set(idx, (bm25Scores.get(idx) ?? 0) + s * 0.35);
      }
    }
  }

  // Channel 2: Strict Metadata Filter + Hybrid Weighted Reranker
  const scored: Array<{ entry: ZiWeiDeepRagEntry; score: number }> = [];

  for (let i = 0; i < ZIWEI_DEEP_RAG_CORPUS.length; i++) {
    const entry = ZIWEI_DEEP_RAG_CORPUS[i];

    // Strict Metadata Filters
    if (effectiveType && entry.type !== effectiveType) continue;
    if (domain && entry.domain !== domain && entry.domain !== 'general') continue;
    if (brightness && brightness !== 'all' && entry.brightness && entry.brightness !== 'all' && entry.brightness !== brightness) {
      continue;
    }
    // CRITICAL CROSS-PALACE ISOLATION: If caller specifies a palace, NEVER return a chunk belonging to ANOTHER palace!
    if (targetPalaceKey && entry.palaceKey && entry.palaceKey !== 'all' && entry.palaceKey !== targetPalaceKey) {
      continue;
    }
    if (domain_group && entry.domain_group && entry.domain_group !== 'all' && entry.domain_group !== domain_group) {
      continue;
    }

    let score = 0;

    // Palace exact affinity boost (massive priority for exact palace × star matches!)
    if (targetPalaceKey && entry.palaceKey === targetPalaceKey) {
      score += 6.0;
    } else if (targetDomainGroup && entry.domain_group === targetDomainGroup) {
      score += 2.2;
    } else if (entry.palace === 'all') {
      score += 0.35;
    }

    if (domain && entry.domain === domain) score += 2.0;

    // Star exact match scoring
    let starMatches = 0;
    if (entry.star && starSet.has(entry.star.toLowerCase())) {
      starMatches++;
      score += entry.palaceKey === targetPalaceKey ? 8.5 : 4.5;
    }
    for (const s of entry.stars) {
      if (starSet.has(s.toLowerCase())) {
        starMatches++;
        score += 3.2;
      }
    }

    // Formation match scoring
    if (entry.formation && formationSet.has(entry.formation.toLowerCase())) {
      score += 7.5;
    }

    // Annual / Double Star match scoring
    if (entry.annual_star && annualSet.has(entry.annual_star.toLowerCase())) {
      score += 6.5;
    }

    // Flying star hub scoring
    if (flyingLower && entry.flying_star && entry.flying_star.toLowerCase().includes(flyingLower)) {
      score += 5.5;
    }

    // Hybrid BM25 contribution (normalized smoothly so metadata + lexical work harmoniously)
    const bm25Raw = bm25Scores.get(i) ?? 0;
    if (bm25Raw > 0) {
      score += Math.min(8.0, bm25Raw * 0.65);
    }

    const hasExplicitFilter =
      starSet.size > 0 ||
      formationSet.size > 0 ||
      annualSet.size > 0 ||
      flyingLower.length > 0 ||
      queryText.length > 0;

    if (score >= 1.5 || (!hasExplicitFilter && (effectiveType || domain || targetPalaceKey))) {
      // Slight diversity tie-breaker favoring specific palace-star & formation chunks over broad generic chunks
      if (entry.type === 'major_in_palace' && targetPalaceKey && starMatches > 0) score += 1.5;
      scored.push({ entry, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((x) => x.entry);
}

export function getZiWeiDeepRagStats(): {
  totalChunks: number;
  byCategory: Record<ZiWeiRagKnowledgeType, number>;
} {
  const byCategory: Record<ZiWeiRagKnowledgeType, number> = {
    major_in_palace: 0,
    vcd_in_palace: 0,
    aux_in_palace: 0,
    formation: 0,
    element_trang_sinh: 0,
    star_combination: 0,
    annual_star: 0,
    double_star_annual: 0,
    flying_tu_hoa: 0,
    mitigation_ung_tuong: 0,
  };
  for (const e of ZIWEI_DEEP_RAG_CORPUS) {
    byCategory[e.category]++;
  }
  return {
    totalChunks: ZIWEI_DEEP_RAG_CORPUS.length,
    byCategory,
  };
}

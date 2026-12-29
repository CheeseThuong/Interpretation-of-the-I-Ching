/**
 * ZiWei Nam Phái Classical Formations & Star Combinations Library (45 Formations)
 * with Strict Per-Palace Scope Isolation (`detectPalaceFormations`).
 *
 * Invariants:
 * 1. ONLY reads `ownStars` + `tamPhuongStars` (+ `flankingStars` strictly for explicit flanking formations).
 *    NEVER reads `nhiHopStars` or scans the full 12-palace star list.
 * 2. Every matched formation records `starsWithSource` (e.g., `Thái Dương (từ cung Mệnh)`),
 *    `isBroken` + `breakReasons` (Phá Cách), and a palace-domain-adapted explanation (`adaptedExplanation`).
 * 3. `Lộc Mã Giao Trì` ONLY activates when Lộc (Lộc Tồn/Hóa Lộc) and Thiên Mã are:
 *    - Đồng cung (same palace within own or tamPhuong), OR
 *    - Xung chiếu directly opposite each other across the palace axis, OR
 *    - One resides directly in `ownStars` and the other in `tamPhuongStars`.
 *    (Two stars sitting in two non-opposite outer Tam Hợp / Xung Chiếu palaces — e.g. Dậu & Hợi from Tỵ — DO NOT trigger it!)
 */

import {
  getFlankingBranches,
  getOppositeBranch,
  getTrineBranches,
} from '../relationships.js';
import type { PalaceData, PalaceKey, ZiWeiChart } from '../types.js';
import { getPalaceDomainGroup, type PalaceDomainGroup, type SixGroupTextMap } from './domainGroups.js';

export type FormationCategory =
  | 'dai_cach_cuc'
  | 'tu_hoa_loc_ma'
  | 'cat_tinh_hoi'
  | 'giap_cung'
  | 'sat_pha_dac_thu';

export interface FormationSpec {
  id: string;
  name: string;
  category: FormationCategory;
  polarity: 'cat' | 'hung' | 'bien_dong';
  activationRuleVi: string;
  breakingConditionVi: string;
  keyStars: string[];
  byGroup: SixGroupTextMap;
}

export interface DetectedPalaceFormation {
  id: string;
  name: string;
  category: FormationCategory;
  polarity: 'cat' | 'hung' | 'bien_dong';
  palaceKey: PalaceKey;
  palaceName: string;
  starsWithSource: string[];
  scopeUsed: 'own' | 'tam_phuong' | 'giap_cung';
  isBroken: boolean;
  breakReasons: string[];
  activationNote: string;
  adaptedExplanation: string;
}

export const CLASSICAL_FORMATIONS_CATALOG: readonly FormationSpec[] = [
  /* ==================== 1. ĐẠI CÁCH CỤC CHÍNH TINH (16) ==================== */
  {
    id: 'tu_phu_vu_tuong',
    name: 'Tử Phủ Vũ Tướng',
    category: 'dai_cach_cuc',
    polarity: 'cat',
    activationRuleVi: 'Trục Tam Hợp hội tụ bộ Tử Vi – Thiên Phủ – Vũ Khúc – Thiên Tướng.',
    breakingConditionVi: 'Bị Địa Không – Địa Kiếp xung phá hoặc thiếu Tả Hữu trợ lực (Cô quân / Không khố).',
    keyStars: ['Tử Vi', 'Thiên Phủ', 'Vũ Khúc', 'Thiên Tướng'],
    byGroup: {
      menh_phuc: 'Cốt cách chững chạc, trọng chữ tín, giỏi tổ chức và có nền tảng tinh thần vững vàng, quy củ.',
      quan_di: 'Năng lực quản trị, điều hành tổ chức, kiểm soát quy trình và tạo uy tín lãnh đạo rất rõ nét.',
      tai_dien_huynh: 'Tạo thế kho bất động sản vững chắc và năng lực tích sản – giữ dòng tiền bài bản, trọng an toàn dài hạn.',
      phu_the: 'Hướng tới hôn nhân nề nếp, bạn đời đĩnh đạc, đáng tin cậy và cùng xây nền tảng kinh tế ổn định.',
      phu_tu_no: 'Gia đình gốc quy củ, dễ thu hút cộng sự chuyên nghiệp và xây dựng mối quan hệ dựa trên uy tín dài lâu.',
      tat_ach: 'Thể lực nền khá vững, hợp dưỡng sinh điều độ theo kỷ luật; cần tránh gồng gánh trách nhiệm quá tải.',
    },
  },
  {
    id: 'sat_pha_tham',
    name: 'Sát Phá Tham',
    category: 'dai_cach_cuc',
    polarity: 'bien_dong',
    activationRuleVi: 'Trục Tam Hợp hội tụ bộ Thất Sát – Phá Quân – Tham Lang.',
    breakingConditionVi: 'Hội dày Lục Sát Hãm địa cùng Hóa Kỵ mà thiếu Lộc/Khoa chế hóa dễ thành biến động hao sức.',
    keyStars: ['Thất Sát', 'Phá Quân', 'Tham Lang'],
    byGroup: {
      menh_phuc: 'Cá tính hành động mạnh, ưa khai phá đổi mới, chịu va chạm giỏi nhưng nội tâm ít khi chịu đứng yên.',
      quan_di: 'Đột phá mạnh trong lĩnh vực tiên phong, kinh doanh mở thị trường, công nghệ mới, tái cấu trúc hoặc điều hành thực chiến.',
      tai_dien_huynh: 'Dòng tiền và tích sản biến thiên theo chu kỳ đột phá: dám đầu tư đổi mới lớn nhưng cần khóa lợi nhuận vào tài sản chắc.',
      phu_the: 'Tình cảm mạnh mẽ, dám yêu dám quyết; hợp kết hôn khi đã chín chắn hoặc bạn đời năng động, tôn trọng sự tự chủ.',
      phu_tu_no: 'Quan hệ xã hội năng động, nhiều cơ hội hợp tác mới nhưng cũng dễ sàng lọc mạnh theo từng chặng biến đổi.',
      tat_ach: 'Cơ thể chịu tải tốt nhưng dễ tiêu hao năng lượng mạnh vì chạy liên tục; cần kiểm soát chấn thương nhỏ và nhịp nghỉ.',
    },
  },
  {
    id: 'co_nguyet_dong_luong',
    name: 'Cơ Nguyệt Đồng Lương',
    category: 'dai_cach_cuc',
    polarity: 'cat',
    activationRuleVi: 'Trục Tam Hợp hoặc Tứ Chính hội tụ bộ Thiên Cơ – Thái Âm – Thiên Đồng – Thiên Lương.',
    breakingConditionVi: 'Bị Kình Đà – Không Kiếp – Hỏa Linh xâm phạm nặng làm mất sự êm đềm bài bản.',
    keyStars: ['Thiên Cơ', 'Thái Âm', 'Thiên Đồng', 'Thiên Lương'],
    byGroup: {
      menh_phuc: 'Tâm tính ôn hòa, giàu trí tuệ phân tích, ưa nếp sống bình an và biết tích lũy chiều sâu tinh thần.',
      quan_di: 'Đặc biệt vượng cho vai trò hoạch định chiến lược, tham mưu, giáo dục, nghiên cứu, y dược, tài chính bài bản hoặc làm trong tổ chức lớn.',
      tai_dien_huynh: 'Thu nhập và tích lũy nhà đất đi lên đều đặn, bền vững theo chuyên môn và uy tín hơn là đánh quả mạo hiểm.',
      phu_the: 'Hôn nhân thiên về sự êm ấm, đồng điệu tri thức và chăm sóc tinh tế lâu dài.',
      phu_tu_no: 'Gia đình gốc có nếp giáo dưỡng hiền hòa, con cái dễ bảo, bạn bè và cấp trên đa phần là giới trí thức ôn nhã.',
      tat_ach: 'Thể trạng ưa nhịp sống điều độ, dưỡng sinh nhẹ nhàng; chú ý tránh suy nghĩ quá nhiều gây mỏi thần kinh.',
    },
  },
  {
    id: 'cu_nhat_dong_cung',
    name: 'Cự Nhật Đồng Lâm / Hội Chiếu',
    category: 'dai_cach_cuc',
    polarity: 'cat',
    activationRuleVi: 'Cự Môn gặp Thái Dương đồng cung (Dần/Thân) hoặc Xung chiếu sáng sủa.',
    breakingConditionVi: 'Thái Dương Hãm địa kèm Hóa Kỵ – Kình Đà dễ hóa thành thị phi lời nói.',
    keyStars: ['Cự Môn', 'Thái Dương'],
    byGroup: {
      menh_phuc: 'Tư duy phản biện sắc bén đi kèm tấm lòng quang minh; ánh sáng Thái Dương giúp xua tan sự đa nghi của Cự Môn.',
      quan_di: 'Rất sáng trong các ngành ngôn luận, luật pháp, đào tạo, truyền thông, ngoại giao và tư vấn chuyên sâu.',
      tai_dien_huynh: 'Tạo nguồn thu từ năng lực đàm phán, thuyết phục và uy tín minh bạch; nhà cửa ưa sáng sủa thoáng rộng.',
      phu_the: 'Giao tiếp thẳng thắn, rõ ràng; giữ sự ấm áp khi trao đổi giúp hôn nhân tránh tranh luận thắng thua.',
      phu_tu_no: 'Tạo ảnh hưởng tốt nhờ lý lẽ thuyết phục với cấp trên, khách hàng và thế hệ sau.',
      tat_ach: 'Chú ý cân bằng giữa thị lực, thần kinh và giảm căng thẳng do tranh luận kéo dài.',
    },
  },
  {
    id: 'nhat_nguyet_tinh_minh',
    name: 'Nhật Nguyệt Tịnh Minh',
    category: 'dai_cach_cuc',
    polarity: 'cat',
    activationRuleVi: 'Thái Dương và Thái Âm đều ở thế Miếu/Vượng cùng chiếu vào bản cung (đặc biệt trục Thìn–Tuất hoặc VCD tại Sửu/Mùi được Nhật Nguyệt sáng chiếu).',
    breakingConditionVi: 'Hóa Kỵ hoặc Không Kiếp che mờ ánh sáng của cả Nhật lẫn Nguyệt.',
    keyStars: ['Thái Dương', 'Thái Âm'],
    byGroup: {
      menh_phuc: 'Tâm trí sáng rõ, cân bằng giữa lý trí cởi mở và trực giác tinh tế, có quý nhân và phúc khí dày.',
      quan_di: 'Vị thế sự nghiệp và hình ảnh công chúng sáng sủa, dễ đạt danh tiếng rộng và có bước tiến nổi bật khi bước ra xã hội.',
      tai_dien_huynh: 'Vừa có khả năng mở nguồn thu rộng (Dương) vừa giỏi giữ tích sản, bất động sản bền vững (Âm).',
      phu_the: 'Cặp đôi bổ sung hài hòa giữa người hướng ngoại gánh vác và người tinh tế chăm lo hậu phương.',
      phu_tu_no: 'Cha mẹ hòa hợp, được cấp trên nâng đỡ và có mạng lưới quan hệ xã hội rộng mở, văn minh.',
      tat_ach: 'Âm dương điều hòa giúp thể trạng cân bằng, hồi phục nhanh khi biết giữ nhịp ngày làm – đêm nghỉ chuẩn.',
    },
  },
  {
    id: 'nhat_nguyet_dong_lam',
    name: 'Nhật Nguyệt Đồng Lâm (Sửu / Mùi)',
    category: 'dai_cach_cuc',
    polarity: 'bien_dong',
    activationRuleVi: 'Thái Dương và Thái Âm đồng cung tại Sửu hoặc Mùi (hoặc xung chiếu trực tiếp từ đối cung).',
    breakingConditionVi: 'Hội nhiều sát kỵ thiếu Tuần/Triệt hoặc Khoa Quyền Lộc điều tiết khiến sáng–tối giằng co.',
    keyStars: ['Thái Dương', 'Thái Âm'],
    byGroup: {
      menh_phuc: 'Tính cách đa chiều, vừa muốn cống hiến hướng ngoại vừa cần khoảng lặng tinh tế bên trong; dễ dao động nhịp cảm xúc nếu thiếu điểm neo.',
      quan_di: 'Linh hoạt đảm đương cả mảng đối ngoại lẫn phân tích hậu trường; hợp công việc đa nhiệm hoặc kết nối nhiều bộ phận.',
      tai_dien_huynh: 'Dòng tiền và chuyện nhà cửa có giai đoạn thay đổi rõ giữa tiền vận và hậu vận, càng về sau càng định hình vững.',
      phu_the: 'Hai bên mang hai sắc thái bổ trợ nhau nhưng dễ đổi nhịp cảm xúc; cần giữ sự thống nhất trong mục tiêu chung.',
      phu_tu_no: 'Quan hệ gia đình và đồng nghiệp đa dạng góc nhìn, cần khéo dung hòa giữa tình và lý.',
      tat_ach: 'Chú ý cân bằng nhịp sinh học ngày – đêm, thị lực và giấc ngủ sâu.',
    },
  },
  {
    id: 'nhat_nguyet_phan_boi',
    name: 'Nhật Nguyệt Phản Bối',
    category: 'dai_cach_cuc',
    polarity: 'bien_dong',
    activationRuleVi: 'Thái Dương và Thái Âm cùng rơi vào vị trí Hãm địa trong cùng cụm Tam Phương Tứ Chính.',
    breakingConditionVi: 'Hội thêm Hóa Kỵ – Không Kiếp tăng vất vả; ngược lại có Tuần/Triệt hoặc Khoa Quyền Lộc lại chuyển hóa thành “phản bối thành kỳ”.',
    keyStars: ['Thái Dương', 'Thái Âm'],
    byGroup: {
      menh_phuc: 'Nội tâm hay tự gánh vác âm thầm, trải qua nhiều tự lập sớm mới rèn được bản lĩnh thấu hiểu đời sâu sắc.',
      quan_di: 'Sự nghiệp thường phải tự lực gầy dựng từ khó khăn, ít nhờ sẵn nhưng về trung hậu vận lại có thành tựu vững chắc.',
      tai_dien_huynh: 'Cần quản trị tài chính thực tế, tránh cả nể chi cho người khác trước khi bảo đảm nền tảng tích sản của mình.',
      phu_the: 'Đôi bên dễ lệch nhịp giờ giấc hoặc cách thể hiện tình cảm; cần chủ động lắng nghe để tránh hiểu lầm.',
      phu_tu_no: 'Có khoảng cách địa lý hoặc thế hệ với cha mẹ thời trẻ; quan hệ bạn bè cần chọn lọc người thật lòng.',
      tat_ach: 'Chú ý thị lực, giấc ngủ ban đêm, khí huyết và không nên thức khuya kéo dài.',
    },
  },
  {
    id: 'minh_chau_xuat_hai',
    name: 'Minh Châu Xuất Hải',
    category: 'dai_cach_cuc',
    polarity: 'cat',
    activationRuleVi: 'Cung bản mệnh/mục tiêu Vô Chính Diệu tại Mùi được Thái Dương (Mão) và Thái Âm (Hợi) Miếu Vượng hội chiếu cùng Cự Cơ/Đồng Lương sáng.',
    breakingConditionVi: 'Bị Kình Đà – Không Kiếp – Hóa Kỵ xâm phạm trực tiếp bản cung.',
    keyStars: ['Thái Dương', 'Thái Âm'],
    byGroup: {
      menh_phuc: 'Khí chất sáng trong, tài năng càng trưởng thành càng tỏa sáng rực rỡ sau giai đoạn tích lũy âm thầm.',
      quan_di: 'Uy tín nghề nghiệp và vị thế xã hội vươn xa rõ rệt, đặc biệt thuận khi phát triển ở môi trường rộng lớn.',
      tai_dien_huynh: 'Khả năng tích lũy tài sản và gây dựng cơ ngơi khang trang bền vững từ trung vận.',
      phu_the: 'Duyên hôn nhân sáng đẹp, bạn đời mang lại sự bổ trợ tốt cả về hình ảnh lẫn hậu phương.',
      phu_tu_no: 'Được quý nhân, cấp trên nâng đỡ và có vòng quan hệ xã hội chất lượng cao.',
      tat_ach: 'Ánh sáng Nhật Nguyệt cân bằng giúp tinh thần sáng suốt và khả năng hồi phục tốt.',
    },
  },
  {
    id: 'duong_luong_xuong_loc',
    name: 'Dương Lương Xương Lộc',
    category: 'dai_cach_cuc',
    polarity: 'cat',
    activationRuleVi: 'Thái Dương sáng hội Thiên Lương, Văn Xương và Lộc Tồn (hoặc Hóa Lộc) trong Tam Phương Tứ Chính.',
    breakingConditionVi: 'Gặp Hóa Kỵ hoặc Không Kiếp làm giảm tính thanh quý.',
    keyStars: ['Thái Dương', 'Thiên Lương', 'Văn Xương', 'Lộc Tồn'],
    byGroup: {
      menh_phuc: 'Cách cục học thuật thanh quý hàng đầu: tư duy minh bạch, đạo đức chuẩn mực và trí tuệ sâu sắc.',
      quan_di: 'Rất lợi cho thi cử đỉnh cao, học vị, nghiên cứu, sư phạm, tư vấn chuyên gia và danh tiếng bền vững.',
      tai_dien_huynh: 'Tài lộc đến từ tri thức, uy tín nghề nghiệp thanh liêm và tích sản bền bỉ theo năm tháng.',
      phu_the: 'Bạn đời có học thức, đứng đắn, coi trọng lễ nghĩa và đời sống tinh thần văn minh.',
      phu_tu_no: 'Gia đình trọng học vấn, con cái giỏi giang, dễ gặp thầy giỏi và lãnh đạo công tâm.',
      tat_ach: 'Thiên Lương ấm tinh kết hợp ánh sáng Thái Dương giúp hóa giải nhiều rủi ro sức khỏe.',
    },
  },
  {
    id: 'tu_phu_dong_cung',
    name: 'Tử Phủ Đồng Cung',
    category: 'dai_cach_cuc',
    polarity: 'cat',
    activationRuleVi: 'Tử Vi và Thiên Phủ đồng cung tại Dần hoặc Thân trong bản cung.',
    breakingConditionVi: 'Vắng bóng Tả Hữu hoặc bị Địa Không – Địa Kiếp phá kho.',
    keyStars: ['Tử Vi', 'Thiên Phủ'],
    byGroup: {
      menh_phuc: 'Cốt cách vương giả chững chạc, vừa có tầm bao quát vừa có sự thận trọng bảo toàn nội lực.',
      quan_di: 'Xuất sắc trong vai trò điều phối hệ thống, quản trị tài nguyên lớn và tạo vị thế uy tín cao.',
      tai_dien_huynh: 'Tài khố đầy đặn, rất có duyên tích lũy nhà đất bề thế và bảo toàn khối tài sản lớn.',
      phu_the: 'Hôn nhân trọng nề nếp, vững vàng về vật chất; cần thêm sự mềm mại để tránh khô khan.',
      phu_tu_no: 'Gia đình gốc có nền tảng vững, dễ quy tụ cộng sự trọng chữ tín.',
      tat_ach: 'Nền tảng thể trạng khá tốt; chú ý hệ tiêu hóa – dạ dày và duy trì vận động đều.',
    },
  },
  {
    id: 'tu_sat_hoa_quyen',
    name: 'Tử Sát Hóa Quyền',
    category: 'dai_cach_cuc',
    polarity: 'cat',
    activationRuleVi: 'Tử Vi đồng cung Thất Sát tại Tỵ hoặc Hợi.',
    breakingConditionVi: 'Tứ Sát – Hóa Kỵ vây dày làm tăng tính chuyên quyền và áp lực.',
    keyStars: ['Tử Vi', 'Thất Sát'],
    byGroup: {
      menh_phuc: 'Tử Vi chế hóa Thất Sát biến tính cương mãnh thành bản lĩnh quyết đoán, có uy tín tự nhiên.',
      quan_di: 'Rất hợp quản trị điều hành, xử lý khủng hoảng, kỹ thuật mũi nhọn hoặc dẫn dắt đội nhóm chinh phục mục tiêu khó.',
      tai_dien_huynh: 'Dám quyết định các thương vụ lớn để tạo bước nhảy tài sản; nên giữ kỷ luật kiểm soát rủi ro.',
      phu_the: 'Bạn đời mạnh mẽ, quyết liệt và giàu trách nhiệm; cần tránh tranh phần áp đặt lẫn nhau.',
      phu_tu_no: 'Cấp trên hoặc đối tác có bản lĩnh rõ ràng; hợp tác hiệu quả khi mục tiêu và quyền hạn minh bạch.',
      tat_ach: 'Chú ý giải tỏa căng thẳng do tự gồng gánh áp lực cao, giữ nhịp tim mạch và huyết áp ổn định.',
    },
  },
  {
    id: 'tu_pha_dong_cung',
    name: 'Tử Phá Đồng Cung',
    category: 'dai_cach_cuc',
    polarity: 'bien_dong',
    activationRuleVi: 'Tử Vi đồng cung Phá Quân tại Sửu hoặc Mùi.',
    breakingConditionVi: 'Thiếu Tả Hữu – Lộc – Khoa mà gặp sát kỵ dễ thành cải tổ thiếu kiểm soát.',
    keyStars: ['Tử Vi', 'Phá Quân'],
    byGroup: {
      menh_phuc: 'Vừa có uy thế tổ chức vừa có máu cải cách mạnh mẽ, không chịu khuôn mẫu trì trệ.',
      quan_di: 'Rất hợp tái cấu trúc doanh nghiệp, khởi xướng hướng đi mới và cải tiến hệ thống cũ lỗi thời.',
      tai_dien_huynh: 'Dòng tiền gắn với các đợt đầu tư đổi mới/nâng cấp tài sản; cần hoạch định khâu “lập sau khi phá”.',
      phu_the: 'Cá tính mạnh, cần sự đồng chí hướng và tôn trọng tự do cá nhân để tổ ấm êm bền.',
      phu_tu_no: 'Thường đổi mới vòng quan hệ theo từng giai đoạn phát triển, hợp người cùng tư duy cầu tiến.',
      tat_ach: 'Chú ý tiêu hóa và tránh làm việc thất thường khi đang dốc sức cho kế hoạch đổi mới.',
    },
  },
  {
    id: 'vu_tham_dong_hanh',
    name: 'Vũ Tham Đồng Hành (Sửu / Mùi)',
    category: 'dai_cach_cuc',
    polarity: 'cat',
    activationRuleVi: 'Vũ Khúc và Tham Lang đồng cung tại Sửu hoặc Mùi.',
    breakingConditionVi: 'Gặp Hóa Kỵ – Không Kiếp phá mạnh; đặc thù phát chậm chắc từ sau tuổi 30.',
    keyStars: ['Vũ Khúc', 'Tham Lang'],
    byGroup: {
      menh_phuc: 'Rèn giũa thực tế thời trẻ, càng trưởng thành càng sắc sảo, thực tế và bản lĩnh vững vàng.',
      quan_di: 'Phát triển mạnh từ trung vận trong kinh doanh, tài chính, kỹ thuật thương mại hoặc phát triển thị trường.',
      tai_dien_huynh: 'Tài tinh hội khai phá tại Tứ Mộ: tích lũy chậm ban đầu nhưng hậu vận tụ tài và bất động sản rất chắc.',
      phu_the: 'Tình cảm chín muồi dần theo thời gian; kết hôn muộn hoặc cùng nhau lập nghiệp sẽ rất bền.',
      phu_tu_no: 'Mạng lưới đối tác thực tế, gắn kết lâu dài trên lợi ích minh bạch và cùng phát triển.',
      tat_ach: 'Sức bền tốt, lưu ý cân bằng giữa cường độ làm việc kiếm tiền và chăm sóc giấc ngủ.',
    },
  },
  {
    id: 'co_luong_thien_dam_binh',
    name: 'Cơ Lương Thiện Đàm Binh',
    category: 'dai_cach_cuc',
    polarity: 'cat',
    activationRuleVi: 'Thiên Cơ và Thiên Lương đồng cung (Thìn/Tuất) hoặc Xung chiếu trực tiếp.',
    breakingConditionVi: 'Hội Kình Đà – Hỏa Linh – Hóa Kỵ khiến mưu lược hóa thành lo âu do dự.',
    keyStars: ['Thiên Cơ', 'Thiên Lương'],
    byGroup: {
      menh_phuc: 'Tư duy chiến lược chín chắn, nhân hậu, giỏi phân tích sâu và có khả năng tự điều tiết tâm lý tốt.',
      quan_di: 'Xuất sắc ở vị trí cố vấn chiến lược, giảng dạy, kiến trúc hệ thống, phân tích và giám sát chuẩn mực.',
      tai_dien_huynh: 'Quản lý tài sản theo kế hoạch dài hạn cẩn mật, ít rơi vào cạm bẫy đầu cơ cảm tính.',
      phu_the: 'Hôn nhân dựa trên sự thấu hiểu, chia sẻ lý lẽ chín chắn và che chở nhau bền lâu.',
      phu_tu_no: 'Có duyên gặp cố vấn, cấp trên tận tâm và đào tạo thế hệ sau rất mát tay.',
      tat_ach: 'Rất có duyên với dưỡng sinh khoa học, y học cổ truyền/hiện đại; tránh suy tư quá khuya.',
    },
  },
  {
    id: 'thach_trung_an_ngoc',
    name: 'Thạch Trung Ẩn Ngọc',
    category: 'dai_cach_cuc',
    polarity: 'cat',
    activationRuleVi: 'Cự Môn tọa thủ Tý hoặc Ngọ hội Khoa/Quyền/Lộc (hoặc Lộc Tồn).',
    breakingConditionVi: 'Gặp Hóa Kỵ – Kình Đà – Không Kiếp phá ngọc làm tăng thị phi.',
    keyStars: ['Cự Môn', 'Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Lộc Tồn'],
    byGroup: {
      menh_phuc: 'Tài năng sâu sắc được mài giũa qua thử thách rồi tỏa sáng bền bỉ, càng khiêm nhường càng đắc phúc.',
      quan_di: 'Nổi trội về chuyên môn sâu, nghiên cứu, tư vấn chiến lược hoặc giảng dạy; tỏa sáng nhờ thực lực không cần phô trương.',
      tai_dien_huynh: 'Tích lũy tài sản kín đáo mà vững chắc, giá trị tăng dần theo uy tín nghề nghiệp.',
      phu_the: 'Tình cảm càng ở bên nhau lâu càng thấy chiều sâu chân thành và độ tin cậy.',
      phu_tu_no: 'Ít phô trương quan hệ nhưng có những người bạn, đối tác thực sự quý trọng tài đức.',
      tat_ach: 'Chú ý hệ tiêu hóa – họng và giữ nhịp sống điềm tĩnh tránh suy nghĩ dồn nén.',
    },
  },
  {
    id: 'nguyet_lang_thien_mon',
    name: 'Nguyệt Lãng Thiên Môn',
    category: 'dai_cach_cuc',
    polarity: 'cat',
    activationRuleVi: 'Thái Âm Miếu địa tọa thủ tại cung Hợi hội cát tinh (Lộc Tồn / Xương Khúc / Tả Hữu / Khoa Quyền Lộc).',
    breakingConditionVi: 'Gặp Hóa Kỵ hoặc Địa Không – Địa Kiếp làm vẩn đục ánh trăng.',
    keyStars: ['Thái Âm'],
    byGroup: {
      menh_phuc: 'Tâm hồn thanh sáng, sâu sắc, trí tuệ tinh tế và có phúc ấm tinh thần rất dày.',
      quan_di: 'Thuận lợi lớn cho tài chính, đầu tư dài hạn, học thuật, nghệ thuật và uy tín xã hội cao đẹp.',
      tai_dien_huynh: 'Cách cục cực vượng về tích lũy tiền tài và bất động sản bền vững, gia đạo êm ấm sung túc.',
      phu_the: 'Duyên hôn nhân thanh nhã, bạn đời tinh tế, chu đáo và mang lại sự bình an cho gia đình.',
      phu_tu_no: 'Cha mẹ phúc hậu, con cái thanh tú, vòng quan hệ xã hội lịch thiệp và hỗ trợ tốt.',
      tat_ach: 'Thể trạng điều hòa, tinh thần an tĩnh giúp dễ duy trì sức khỏe bền lâu.',
    },
  },

  /* ==================== 2. TỨ HÓA – LỘC MÃ – HỎA LINH THAM (8) ==================== */
  {
    id: 'hoa_tham_tuong_phung',
    name: 'Hỏa Tham Tương Phùng',
    category: 'tu_hoa_loc_ma',
    polarity: 'cat',
    activationRuleVi: 'Tham Lang gặp Hỏa Tinh đồng cung (đẹp nhất tại Thìn/Tuất/Sửu/Mùi) hoặc hội chiếu trực tiếp.',
    breakingConditionVi: 'Gặp Địa Không – Địa Kiếp – Hóa Kỵ làm bạo phát kèm bạo tàn.',
    keyStars: ['Tham Lang', 'Hỏa Tinh'],
    byGroup: {
      menh_phuc: 'Sức bật táo bạo, nắm bắt thời cơ rất nhanh và giàu khát vọng bứt phá khỏi giới hạn cũ.',
      quan_di: 'Có cơ hội tạo bước nhảy vọt bất ngờ về vị thế hoặc doanh số khi dám hành động đúng thời điểm.',
      tai_dien_huynh: 'Tượng bùng nổ tài lộc hoặc có bước ngoặt gia tăng tài sản nhanh; bắt buộc khóa lợi nhuận vào kênh an toàn sau mỗi nhịp thắng.',
      phu_the: 'Nhân duyên đến nhanh và mãnh liệt; giữ sự kiên nhẫn lắng nghe giúp ngọn lửa tình cảm bền lâu.',
      phu_tu_no: 'Dễ gặp cơ hội hợp tác đột phá qua mạng lưới giao tế rộng nhưng cần rà soát kỹ điều khoản.',
      tat_ach: 'Chú ý nhịp tim, nóng trong và tránh tiêu hao sức lực theo cơn hưng phấn ngắn hạn.',
    },
  },
  {
    id: 'linh_tham_tuong_phung',
    name: 'Linh Tham Tương Phùng',
    category: 'tu_hoa_loc_ma',
    polarity: 'cat',
    activationRuleVi: 'Tham Lang gặp Linh Tinh đồng cung hoặc hội chiếu trực tiếp.',
    breakingConditionVi: 'Gặp Không Kiếp – Hóa Kỵ khiến chiến lược bị lệch nhịp hoặc hao hụt bất ngờ.',
    keyStars: ['Tham Lang', 'Linh Tinh'],
    byGroup: {
      menh_phuc: 'Mưu lược sắc sảo, kiên nhẫn chờ thời và biết ra đòn quyết định đúng điểm rơi.',
      quan_di: 'Phát triển bền và sâu hơn Hỏa Tham: giỏi nhìn ra ngách thị trường ít người thấy để bứt phá.',
      tai_dien_huynh: 'Tạo bước tiến tài chính và tích sản bất ngờ từ chiến lược âm thầm chuẩn bị kỹ lưỡng.',
      phu_the: 'Cảm xúc sâu kín nhưng mãnh liệt; cởi mở chia sẻ suy nghĩ giúp đôi bên gắn kết hơn.',
      phu_tu_no: 'Xây dựng được mạng lưới đối tác ngầm hiệu quả nếu giữ minh bạch quyền lợi.',
      tat_ach: 'Chú ý giải tỏa căng thẳng thần kinh âm ỉ và giữ giấc ngủ sâu.',
    },
  },
  {
    id: 'song_loc_trieu_vien',
    name: 'Song Lộc Triều Viên / Đồng Độ',
    category: 'tu_hoa_loc_ma',
    polarity: 'cat',
    activationRuleVi: 'Lộc Tồn và Hóa Lộc cùng hội trong bản cung hoặc Tam Phương Tứ Chính.',
    breakingConditionVi: 'Bị Địa Không – Địa Kiếp – Hóa Kỵ xâm phạm trực tiếp thành Lộc Phùng Xung Phá.',
    keyStars: ['Lộc Tồn', 'Hóa Lộc'],
    byGroup: {
      menh_phuc: 'Phúc khí và duyên lành dồi dào, tâm thế lạc quan và dễ thu hút nguồn lực thuận lợi.',
      quan_di: 'Sự nghiệp hanh thông, nhiều cơ hội dự án sinh lợi và được môi trường bên ngoài đón nhận nồng hậu.',
      tai_dien_huynh: 'Đại cát về tài chính, bất động sản và kho tiền mặt: vừa dễ kiếm tiền vừa có lực tích lũy dày.',
      phu_the: 'Hôn nhân ấm áp, bạn đời mang lại thêm duyên tài lộc và sự đủ đầy cho tổ ấm.',
      phu_tu_no: 'Gia đình gốc có nền tảng tốt, tệp khách hàng và cộng sự đem lại lợi ích bền vững.',
      tat_ach: 'Tâm thế thoải mái, có điều kiện chăm sóc sức khỏe tốt; chỉ lưu ý điều độ ăn uống.',
    },
  },
  {
    id: 'loc_ma_giao_tri',
    name: 'Lộc Mã Giao Trì',
    category: 'tu_hoa_loc_ma',
    polarity: 'cat',
    activationRuleVi: 'Lộc Tồn (hoặc Hóa Lộc) và Thiên Mã đồng cung, hoặc đối xung trực tiếp, hoặc 1 sao tại bản cung hội sao còn lại trong Tam Phương Tứ Chính.',
    breakingConditionVi: 'Gặp Tuần/Triệt, Địa Không – Địa Kiếp hoặc Kình Đà ngăn bước khiến đi nhiều mà hao lực.',
    keyStars: ['Lộc Tồn', 'Hóa Lộc', 'Thiên Mã'],
    byGroup: {
      menh_phuc: 'Càng năng động dịch chuyển, mở rộng tầm nhìn thì nội lực và phúc khí càng hanh thông.',
      quan_di: 'Phát mạnh khi đi công tác xa, mở rộng địa bàn, giao thương đa vùng hoặc lập nghiệp ngoài quê hương.',
      tai_dien_huynh: 'Tài lộc nảy nở từ sự luân chuyển dòng tiền, giao dịch thương mại và bất động sản gắn với vị trí lưu thông tốt.',
      phu_the: 'Duyên gặp bạn đời qua dịch chuyển/công tác hoặc người phối ngẫu năng động giúp gia tăng tài lộc chung.',
      phu_tu_no: 'Mạng lưới đối tác và khách hàng ở xa mang lại nhiều hợp đồng, cơ hội thiết thực.',
      tat_ach: 'Vận động đều đặn và thay đổi không gian hợp lý giúp khí huyết lưu thông, tinh thần phấn chấn.',
    },
  },
  {
    id: 'tam_ky_gia_hoi',
    name: 'Tam Kỳ Gia Hội (Khoa – Quyền – Lộc)',
    category: 'tu_hoa_loc_ma',
    polarity: 'cat',
    activationRuleVi: 'Hóa Lộc, Hóa Quyền và Hóa Khoa cùng hội tụ trong Tam Phương Tứ Chính của cung.',
    breakingConditionVi: 'Bị Hóa Kỵ kèm Không Kiếp đánh trực diện vào bản cung làm phân tán sức tập trung.',
    keyStars: ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa'],
    byGroup: {
      menh_phuc: 'Ba nguồn lực duyên lành – thực thi – uy tín tri thức cùng nâng đỡ, tạo tầm vóc và sức bật hiếm có.',
      quan_di: 'Rất sáng về danh vọng, chức quyền, năng lực thực chiến lẫn sự công nhận rộng rãi ngoài xã hội.',
      tai_dien_huynh: 'Kiếm tiền thuận (Lộc), chủ động mở rộng quy mô (Quyền) và giữ nền tài sản minh bạch vững chắc (Khoa).',
      phu_the: 'Người phối ngẫu có cả năng lực, uy tín lẫn sự quan tâm chu đáo, nâng tầm chất lượng gia đình.',
      phu_tu_no: 'Được hậu thuẫn mạnh từ bậc trên, đội ngũ cộng sự giỏi và mạng lưới khách hàng đẳng cấp.',
      tat_ach: 'Sức tự điều chỉnh và cơ hội gặp đúng chuyên gia chăm sóc sức khỏe rất cao.',
    },
  },
  {
    id: 'loc_phung_xung_pha',
    name: 'Lộc Phùng Xung Phá',
    category: 'tu_hoa_loc_ma',
    polarity: 'hung',
    activationRuleVi: 'Lộc Tồn hoặc Hóa Lộc tọa thủ bản cung gặp Địa Không, Địa Kiếp, Đại Hao hoặc Hóa Kỵ đồng cung / xung chiếu.',
    breakingConditionVi: 'Có Hóa Khoa, Thiên Giải, Địa Giải đồng hội sẽ giảm mạnh mức hao tán.',
    keyStars: ['Lộc Tồn', 'Hóa Lộc', 'Địa Không', 'Địa Kiếp', 'Hóa Kỵ'],
    byGroup: {
      menh_phuc: 'Cơ hội tốt thường đi kèm thử thách giữ gìn, dễ tốn công sức hoặc thất vọng nếu kỳ vọng quá trơn tru.',
      quan_di: 'Dự án sinh lợi lớn nhưng đi kèm biến số phát sinh hoặc cạnh tranh sát nút; luôn cần kịch bản phòng rủi ro.',
      tai_dien_huynh: 'Tiền vào tốt nhưng rất dễ có khoản chi đột xuất hoặc rủi ro đầu tư làm mỏng quỹ; nên tách riêng quỹ khóa an toàn ngay khi có thu.',
      phu_the: 'Dễ phát sinh tranh luận quanh chuyện tiền bạc hoặc kỳ vọng vật chất trong đời sống chung.',
      phu_tu_no: 'Tránh hùn hạp góp vốn hoặc bảo lãnh tài chính thiếu ràng buộc với bạn bè, đối tác.',
      tat_ach: 'Chú ý khoản chi y tế đột xuất và chủ động dự phòng bảo hiểm chăm sóc sức khỏe.',
    },
  },
  {
    id: 'kinh_da_giap_loc',
    name: 'Kình Đà Giáp Lộc',
    category: 'giap_cung',
    polarity: 'bien_dong',
    activationRuleVi: 'Lộc Tồn đóng tại bản cung nên luôn có Kình Dương và Đà La giáp hai cung kề.',
    breakingConditionVi: 'Nếu bản cung có thêm Hóa Kỵ sẽ thành Kình Đà Giáp Kỵ rất căng thẳng.',
    keyStars: ['Lộc Tồn', 'Kình Dương', 'Đà La'],
    byGroup: {
      menh_phuc: 'Có nền tảng tự chủ nhưng luôn cảm thấy áp lực phòng thủ xung quanh, khó hoàn toàn thả lỏng.',
      quan_di: 'Vị thế có lợi ích thực chất nên dễ bị cạnh tranh kẹp hai phía; cần bản lĩnh điềm tĩnh và quy trình chặt.',
      tai_dien_huynh: 'Có lộc tích lũy chắc nhưng luôn có sức ép chi phí hoặc cạnh tranh vây quanh kho tài sản; giữ kín kế hoạch tài chính sẽ có lợi.',
      phu_the: 'Gia đình có nền tảng kinh tế nhưng dễ chịu tác động từ họ hàng/ngoại cảnh hai bên.',
      phu_tu_no: 'Cần giữ ranh giới công bằng và minh bạch khi hợp tác để tránh sự so bì từ những người xung quanh.',
      tat_ach: 'Nhắc giữ tinh thần mềm dẻo, tránh căng cứng vai gáy và áp lực phòng thủ kéo dài.',
    },
  },
  {
    id: 'kinh_da_giap_ky',
    name: 'Kình Đà Giáp Kỵ',
    category: 'giap_cung',
    polarity: 'hung',
    activationRuleVi: 'Hóa Kỵ tọa thủ bản cung và hai cung Giáp có Kình Dương – Đà La kẹp hai bên.',
    breakingConditionVi: 'Có Hóa Khoa, Thiên Giải hoặc Tuần/Triệt điều tiết sẽ hạ đáng kể sức ép kẹp.',
    keyStars: ['Hóa Kỵ', 'Kình Dương', 'Đà La'],
    byGroup: {
      menh_phuc: 'Áp lực tinh thần kẹp chặt từ hai phía, dễ tự dằn vặt hoặc cảm thấy bế tắc nếu cố chống chọi một mình.',
      quan_di: 'Công việc vướng áp lực kép về tiến độ và thủ tục; cần giải quyết từng nút thắt bằng văn bản rõ ràng.',
      tai_dien_huynh: 'Cảnh báo rõ về kẹt dòng tiền, chi phí phát sinh hoặc vướng mắc pháp lý nhà đất; tuyệt đối không vay nóng mạo hiểm.',
      phu_the: 'Dễ phát sinh áp lực từ hai phía gia đình hoặc hiểu lầm dồn nén; cần đối thoại thẳng nhưng thật nhẹ nhàng.',
      phu_tu_no: 'Rất cần minh bạch giấy tờ với cấp trên, đối tác và tránh đứng giữa tranh chấp của người khác.',
      tat_ach: 'Cảnh báo stress nặng ảnh hưởng giấc ngủ, tiêu hóa và cơ xương khớp; cần chủ động giảm tải lịch trình.',
    },
  },

  /* ==================== 3. CÁT TINH HỘI HỢP (9) ==================== */
  {
    id: 'ta_huu_hoi_hop',
    name: 'Tả Hữu Hội Hợp',
    category: 'cat_tinh_hoi',
    polarity: 'cat',
    activationRuleVi: 'Tả Phụ và Hữu Bật cùng hội trong bản cung hoặc Tam Phương Tứ Chính.',
    breakingConditionVi: 'Gặp Không Kiếp – Hóa Kỵ làm đội ngũ dễ xáo trộn.',
    keyStars: ['Tả Phụ', 'Hữu Bật'],
    byGroup: {
      menh_phuc: 'Không đơn độc trên hành trình: có cộng sự, bạn hữu và quý nhân chung sức nâng đỡ.',
      quan_di: 'Năng lực phối hợp tập thể mạnh, dễ được tin giao quản lý đội nhóm và mở rộng uy tín công việc.',
      tai_dien_huynh: 'Mở rộng nhiều nguồn thu song hành, có người thân/đồng đội hỗ trợ khi gây dựng nhà cửa và tích sản.',
      phu_the: 'Vợ chồng biết chia sẻ việc nhà; chỉ lưu ý giữ ranh giới chuẩn mực với các mối giao tế bên ngoài.',
      phu_tu_no: 'Đội ngũ cấp dưới, cộng sự và mạng lưới bạn bè đông đảo, sẵn sàng trợ lực thực tế.',
      tat_ach: 'Khi cần chăm sóc sức khỏe luôn có người thân và đội ngũ y tế hỗ trợ kịp thời.',
    },
  },
  {
    id: 'xuong_khuc_gia_hoi',
    name: 'Xương Khúc Gia Hội',
    category: 'cat_tinh_hoi',
    polarity: 'cat',
    activationRuleVi: 'Văn Xương và Văn Khúc cùng hội trong bản cung hoặc Tam Phương Tứ Chính.',
    breakingConditionVi: 'Gặp Xương/Khúc Hóa Kỵ hoặc Phá Quân Hãm dễ vướng giấy tờ hoặc suy tư thái quá.',
    keyStars: ['Văn Xương', 'Văn Khúc'],
    byGroup: {
      menh_phuc: 'Tài hoa văn nhã, kết hợp giữa tư duy hệ thống và cảm xúc thẩm mỹ sâu sắc.',
      quan_di: 'Cực kỳ lợi cho học thuật, truyền thông, sáng tác, giảng dạy, pháp chế, thiết kế và thuyết phục công chúng.',
      tai_dien_huynh: 'Tạo thu nhập tốt từ tri thức và kỹ năng mềm; không gian sống giàu tính văn hóa, ngăn nắp đẹp mắt.',
      phu_the: 'Tình cảm lãng mạn, đồng điệu tri thức và ứng xử lịch thiệp tinh tế.',
      phu_tu_no: 'Gia đình trọng học thức, con cái thông minh, bạn bè và đối tác văn minh.',
      tat_ach: 'Cân bằng giờ đọc – làm việc trí óc với nghỉ ngơi mắt và thư giãn thần kinh.',
    },
  },
  {
    id: 'khoi_viet_hoi',
    name: 'Khôi Việt Hội Hợp (Tọa Quý Hướng Quý)',
    category: 'cat_tinh_hoi',
    polarity: 'cat',
    activationRuleVi: 'Thiên Khôi và Thiên Việt cùng hội trong Tam Phương Tứ Chính (đặc biệt một ở bản cung, một ở đối cung).',
    breakingConditionVi: 'Gặp sát kỵ nặng làm quý nhân khó giúp trọn vẹn ngay lập tức.',
    keyStars: ['Thiên Khôi', 'Thiên Việt'],
    byGroup: {
      menh_phuc: 'Vượng quý nhân cả công khai lẫn âm thầm, gặp bước ngoặt thường có người sáng suốt chỉ đường.',
      quan_di: 'Thuận lợi lớn cho thi cử, ứng tuyển, thăng tiến và làm việc với giới lãnh đạo, tổ chức uy tín.',
      tai_dien_huynh: 'Dễ gặp cơ hội tài chính và nhà đất tốt thông qua sự giới thiệu từ người có vị thế.',
      phu_the: 'Bạn đời có học thức, phong thái đàng hoàng và nhận được sự ủng hộ từ gia đình hai bên.',
      phu_tu_no: 'Cha mẹ, cấp trên và đối tác là những nhân vật có uy tín, sẵn lòng nâng đỡ thực tâm.',
      tat_ach: 'Gặp vấn đề sức khỏe thường sớm tìm được bác sĩ giỏi và hướng điều trị chuẩn xác.',
    },
  },
  {
    id: 'long_phuong_trinh_tuong',
    name: 'Long Phượng Trình Tường',
    category: 'cat_tinh_hoi',
    polarity: 'cat',
    activationRuleVi: 'Long Trì và Phượng Các cùng hội trong bản cung hoặc Tam Phương Tứ Chính.',
    breakingConditionVi: 'Bị Không Kiếp phá mạnh làm giảm sự an nhàn.',
    keyStars: ['Long Trì', 'Phượng Các'],
    byGroup: {
      menh_phuc: 'Cốt cách thanh cao, có khiếu thẩm mỹ và dễ được xã hội ghi nhận bằng sự trang trọng.',
      quan_di: 'Rất lợi cho kiến trúc, thiết kế, văn hóa – nghệ thuật, học thuật và xây dựng thương hiệu tinh tế.',
      tai_dien_huynh: 'Rất đẹp cho Điền Trạch: tăng duyên sở hữu nhà cửa khang trang, không gian sống sang sạch và tăng giá trị bền.',
      phu_the: 'Tăng hỷ sự hôn nhân, bạn đời nhã nhặn có gu thẩm mỹ và coi trọng chất lượng tổ ấm.',
      phu_tu_no: 'Gia đạo có lễ nghĩa, con cái thanh tú, vòng giao tế lịch sự.',
      tat_ach: 'Phượng Các đồng Giải Thần giúp giảm nhẹ lo âu thể chất; chú ý tai – mũi – họng.',
    },
  },
  {
    id: 'quang_quy_hoi',
    name: 'Ân Quang – Thiên Quý Hội Hợp',
    category: 'cat_tinh_hoi',
    polarity: 'cat',
    activationRuleVi: 'Ân Quang và Thiên Quý cùng hội trong bản cung hoặc Tam Phương Tứ Chính.',
    breakingConditionVi: 'Hội dày sát kỵ vẫn giữ được tấm lòng thiện nhưng phải kiên nhẫn mới thấy kết quả.',
    keyStars: ['Ân Quang', 'Thiên Quý'],
    byGroup: {
      menh_phuc: 'Phúc đức sâu dày, sống trọng tình nghĩa và hay nhận sự ưu ái đặc biệt lúc cần thiết.',
      quan_di: 'Được cấp trên tin cậy đề bạt, uy tín nghề nghiệp xây trên đạo đức và sự tử tế bền lâu.',
      tai_dien_huynh: 'Chuyện nhà cửa và tài chính hay gặp người thân hoặc quý nhân đứng ra trợ lực đúng lúc.',
      phu_the: 'Vợ chồng có duyên nợ sâu nặng, sống ân nghĩa và biết nâng đỡ nhau qua sóng gió.',
      phu_tu_no: 'Cha mẹ – con cái gắn bó hiếu thuận, bạn bè và cộng sự trọng nghĩa tình.',
      tat_ach: 'Cặp sao cứu giải mạnh giúp giảm nhẹ nguy cơ sức khỏe và gặp thầy thuốc tận tâm.',
    },
  },
  {
    id: 'tam_thai_bat_toa',
    name: 'Thai Tọa Hội Hợp',
    category: 'cat_tinh_hoi',
    polarity: 'cat',
    activationRuleVi: 'Tam Thai và Bát Tọa cùng hội trong bản cung hoặc Tam Phương Tứ Chính.',
    breakingConditionVi: 'Thiếu chính tinh sáng hoặc gặp Không Kiếp khiến sự ổn định bị chậm nhịp.',
    keyStars: ['Tam Thai', 'Bát Tọa'],
    byGroup: {
      menh_phuc: 'Phong thái ung dung, đĩnh đạc, từng bước xây dựng vị thế vững chắc.',
      quan_di: 'Thuận lợi thăng tiến theo từng nấc thang rõ ràng, uy tín ổn định tại môi trường công sở và xã hội.',
      tai_dien_huynh: 'Tích lũy nhà cửa, xe cộ và tài sản vững vàng, tăng dần đều qua từng giai đoạn.',
      phu_the: 'Hôn nhân trang trọng, điềm đạm, gia đình có nền tảng vững chãi.',
      phu_tu_no: 'Cha mẹ nề nếp, dễ xây dựng mối quan hệ cộng sự và khách hàng ổn định dài lâu.',
      tat_ach: 'Thể lực ổn định khi duy trì sinh hoạt điều độ, tránh ngồi lâu ít vận động.',
    },
  },
  {
    id: 'dao_hong_hy',
    name: 'Đào Hồng Hỷ Hội',
    category: 'cat_tinh_hoi',
    polarity: 'bien_dong',
    activationRuleVi: 'Hội ít nhất 2 trong 3 sao Đào Hoa, Hồng Loan, Thiên Hỷ trong bản cung hoặc Tam Phương Tứ Chính.',
    breakingConditionVi: 'Gặp thêm Thiên Riêu, Mộc Dục hoặc Hóa Kỵ dễ hóa thành đào hoa phức tạp nếu thiếu ranh giới.',
    keyStars: ['Đào Hoa', 'Hồng Loan', 'Thiên Hỷ'],
    byGroup: {
      menh_phuc: 'Khí sắc cuốn hút, giàu năng lượng thẩm mỹ và duyên giao tiếp vui vẻ cởi mở.',
      quan_di: 'Rất mạnh trong truyền thông, nghệ thuật, dịch vụ khách hàng, bán hàng và xây dựng sức hút công chúng.',
      tai_dien_huynh: 'Dễ kiếm tiền từ ngành làm đẹp/dịch vụ và đón tin vui gia đạo; nên kiểm soát chi tiêu giải trí.',
      phu_the: 'Nhân duyên sớm nở rộ, hỷ sự tình cảm rõ nét; người đã có đôi cần giữ ranh giới chuẩn mực bên ngoài.',
      phu_tu_no: 'Vòng bạn bè và khách hàng rất thiện cảm, con cái duyên dáng dễ mến.',
      tat_ach: 'Tinh thần lạc quan vui vẻ; cần giữ nhịp sinh hoạt điều độ, chăm sóc nội tiết và giấc ngủ.',
    },
  },
  {
    id: 'quoc_an_duong_phu',
    name: 'Ấn Phù / Thai Cáo Hội Danh Vị',
    category: 'cat_tinh_hoi',
    polarity: 'cat',
    activationRuleVi: 'Hội cặp Quốc Ấn – Đường Phù hoặc Thai Phụ – Phong Cáo trong Tam Phương Tứ Chính.',
    breakingConditionVi: 'Gặp Triệt/Tuần ngay cung Quốc Ấn làm chậm quyết định bổ nhiệm ở tiền vận.',
    keyStars: ['Quốc Ấn', 'Đường Phù', 'Thai Phụ', 'Phong Cáo'],
    byGroup: {
      menh_phuc: 'Trọng danh dự, tác phong chuẩn mực và có khát vọng đạt sự công nhận chính quy.',
      quan_di: 'Rất thuận cho bằng cấp, chứng chỉ, bổ nhiệm quản lý, ký duyệt hợp đồng và khẳng định chức danh.',
      tai_dien_huynh: 'Tài sản và nhà đất gắn với pháp lý minh bạch, sổ đỏ rõ ràng, cơ ngơi đàng hoàng.',
      phu_the: 'Hôn nhân được hai gia đình trân trọng, bạn đời có vị thế công việc ổn định.',
      phu_tu_no: 'Dễ được lãnh đạo tin cậy giao trọng trách và ghi nhận công lao rõ ràng.',
      tat_ach: 'Giữ kỷ luật sống chừng mực giúp duy trì phong độ sức khỏe bền bỉ.',
    },
  },
  {
    id: 'phuc_thien_giai_ach',
    name: 'Phúc Thiện Cứu Giải Hội',
    category: 'cat_tinh_hoi',
    polarity: 'cat',
    activationRuleVi: 'Hội tối thiểu 2 sao cứu giải (Thiên Giải, Địa Giải, Giải Thần, Thiên Quan, Thiên Phúc, Thiên Đức, Nguyệt Đức, Long Đức) trong bản cung/Tam Phương.',
    breakingConditionVi: 'Không bị phá hoàn toàn, nhưng nếu sát kỵ quá dày thì cần kết hợp hành động phòng ngừa thực tế.',
    keyStars: ['Thiên Giải', 'Địa Giải', 'Giải Thần', 'Thiên Quan', 'Thiên Phúc', 'Thiên Đức', 'Nguyệt Đức'],
    byGroup: {
      menh_phuc: 'Phúc khí che chở rõ rệt: gặp sóng gió dễ có lối thoát êm đẹp và giữ được tâm thiện an nhiên.',
      quan_di: 'Khéo hóa giải khủng hoảng công việc, giảm thiểu thị phi và gặp người đỡ lời lúc cần thiết.',
      tai_dien_huynh: 'Hạn chế tổn thất nặng về tiền bạc hay nhà đất, vướng mắc thủ tục dễ tìm được hướng gỡ.',
      phu_the: 'Giảm độ gắt của bất đồng vợ chồng, giúp hai bên dễ bao dung hàn gắn.',
      phu_tu_no: 'Gia đình giữ được hòa khí, trong hợp tác ít gặp cú sốc khó cứu vãn.',
      tat_ach: 'Rất quý tại Tật Ách: tăng khả năng gặp thầy hợp thuốc và vượt qua áp lực sức khỏe an toàn.',
    },
  },

  /* ==================== 4. CÁCH CỤC GIÁP CUNG (7 — CHỈ ĐỌC `flankingStars`) ==================== */
  {
    id: 'giap_ta_huu',
    name: 'Giáp Tả Hữu',
    category: 'giap_cung',
    polarity: 'cat',
    activationRuleVi: 'Hai cung Giáp kề bản cung có Tả Phụ và Hữu Bật che chở hai bên.',
    breakingConditionVi: 'Chính tinh bản cung quá yếu hoặc bị Không Kiếp đồng cung vẫn cần tự nỗ lực thêm.',
    keyStars: ['Tả Phụ', 'Hữu Bật'],
    byGroup: {
      menh_phuc: 'Được môi trường xung quanh và người thân cận nâng đỡ âm thầm hai bên, ít khi phải gánh một mình.',
      quan_di: 'Có hậu thuẫn bền bỉ từ đồng nghiệp và mạng lưới cộng sự kề cận khi triển khai việc lớn.',
      tai_dien_huynh: 'Dòng tiền và nhà cửa có chỗ dựa gia đình/cộng sự sẵn sàng tiếp sức lúc xoay xở.',
      phu_the: 'Hôn nhân được gia đình hai bên hỗ trợ thực tế trong đời sống hằng ngày.',
      phu_tu_no: 'Mạng lưới quan hệ kề cận hài hòa, dễ kêu gọi sự chung tay khi cần.',
      tat_ach: 'Khi sức khỏe mệt mỏi luôn có người thân cận kịp thời chăm sóc.',
    },
  },
  {
    id: 'giap_nhat_nguyet',
    name: 'Giáp Nhật Nguyệt',
    category: 'giap_cung',
    polarity: 'cat',
    activationRuleVi: 'Hai cung Giáp kề bản cung có Thái Dương và Thái Âm tỏa sáng hai bên.',
    breakingConditionVi: 'Nhật Nguyệt đều Hãm địa hoặc bị Hóa Kỵ che mờ làm giảm độ sáng trợ lực.',
    keyStars: ['Thái Dương', 'Thái Âm'],
    byGroup: {
      menh_phuc: 'Được nguồn sáng cân bằng Âm – Dương che chở hai bên, khí chất sáng rõ và giàu phúc ấm.',
      quan_di: 'Vị thế công việc và danh tiếng bên ngoài có hậu thuẫn mạnh từ cả cấp trên lẫn nền tảng nội bộ.',
      tai_dien_huynh: 'Hỗ trợ đắc lực cho tích sản dài hạn và sự ổn định thịnh vượng của ngôi nhà/tài khố.',
      phu_the: 'Đời sống tình cảm được che chở cân bằng, hai bên gia đình hỗ trợ sáng sủa.',
      phu_tu_no: 'Gia đình gốc có nền tảng sáng, dễ gặp quý nhân nâng đỡ ở các chặng quan trọng.',
      tat_ach: 'Hỗ trợ cân bằng năng lượng cơ thể và giữ tinh thần sáng suốt.',
    },
  },
  {
    id: 'giap_xuong_khuc',
    name: 'Giáp Xương Khúc',
    category: 'giap_cung',
    polarity: 'cat',
    activationRuleVi: 'Hai cung Giáp kề bản cung có Văn Xương và Văn Khúc phò tá hai bên.',
    breakingConditionVi: 'Một trong hai sao bị Hóa Kỵ cần chú ý câu chữ giấy tờ.',
    keyStars: ['Văn Xương', 'Văn Khúc'],
    byGroup: {
      menh_phuc: 'Môi trường xung quanh giàu tri thức, văn nhã, nuôi dưỡng tư duy sâu sắc và tinh tế.',
      quan_di: 'Rất lợi cho danh tiếng học thuật, văn bản, thuyết trình và làm việc trong giới chuyên môn cao.',
      tai_dien_huynh: 'Quản trị tài sản bài bản, nhà cửa gần môi trường văn minh, giáo dục tốt.',
      phu_the: 'Không khí hôn nhân thanh lịch, đôi bên coi trọng sự thấu hiểu và giao tiếp văn minh.',
      phu_tu_no: 'Cha mẹ, con cái và bạn bè thuộc môi trường tri thức, dễ trao đổi học hỏi.',
      tat_ach: 'Giữ tâm trí sáng suốt, dễ tiếp cận kiến thức chăm sóc sức khỏe khoa học.',
    },
  },
  {
    id: 'giap_quang_quy',
    name: 'Giáp Quang Quý / Khôi Việt',
    category: 'giap_cung',
    polarity: 'cat',
    activationRuleVi: 'Hai cung Giáp kề bản cung có cặp Ân Quang – Thiên Quý hoặc Thiên Khôi – Thiên Việt.',
    breakingConditionVi: 'Hiệu lực quý nhân vẫn bền nhưng cần bản thân chủ động cầu thị.',
    keyStars: ['Ân Quang', 'Thiên Quý', 'Thiên Khôi', 'Thiên Việt'],
    byGroup: {
      menh_phuc: 'Đi đâu cũng dễ có quý nhân kề cạnh chỉ lối, sống tình nghĩa nên nhận lại nhiều sự ưu ái.',
      quan_di: 'Có người nâng đỡ uy tín hai bên, dễ thuận lợi khi thăng tiến hoặc xử lý tình huống khó.',
      tai_dien_huynh: 'Nền tảng tài chính và nhà cửa có quý nhân gia đình trợ lực khi cần xoay vốn.',
      phu_the: 'Hôn nhân giàu tình nghĩa, được bậc trưởng bối hai nhà ủng hộ.',
      phu_tu_no: 'Cấp trên, gia đình và bạn bè nhiều người tử tế, sẵn lòng giúp đỡ thực tâm.',
      tat_ach: 'Tăng duyên gặp thầy hay thuốc tốt khi cần chăm sóc sức khỏe.',
    },
  },
  {
    id: 'giap_khong_kiep',
    name: 'Giáp Không Kiếp',
    category: 'giap_cung',
    polarity: 'hung',
    activationRuleVi: 'Hai cung Giáp kề bản cung có Địa Không và Địa Kiếp kẹp hai bên.',
    breakingConditionVi: 'Bản cung có Chính tinh Miếu Vượng hoặc Hóa Khoa, Thiên Giải sẽ giữ vững nền tảng không bị cuốn theo biến động.',
    keyStars: ['Địa Không', 'Địa Kiếp'],
    byGroup: {
      menh_phuc: 'Môi trường kế cận thường biến động khó lường, đòi hỏi bản lĩnh giữ trục tinh thần thật vững.',
      quan_di: 'Nơi làm việc hoặc thị trường kề cận dễ xáo trộn cơ cấu đột xuất; cần giữ năng lực lõi sắc bén và phương án dự phòng.',
      tai_dien_huynh: 'Cảnh báo tránh bị lôi kéo vào khoản chi hay đầu tư rủi ro từ người xung quanh; giữ quỹ dự phòng tách biệt tuyệt đối.',
      phu_the: 'Ngoại cảnh xung quanh đôi lúc gây xáo trộn nhịp sống chung; vợ chồng cần đồng lòng bảo vệ không gian riêng.',
      phu_tu_no: 'Cần thận trọng khi đứng ra giúp đỡ tài chính cho người xung quanh đang gặp biến cố.',
      tat_ach: 'Tránh để xáo trộn ngoại cảnh làm đảo lộn giấc ngủ và nhịp nghỉ ngơi cá nhân.',
    },
  },
  {
    id: 'tai_am_giap_an',
    name: 'Tài Ấm Giáp Ấn',
    category: 'giap_cung',
    polarity: 'cat',
    activationRuleVi: 'Thiên Tướng tọa thủ bản cung và hai cung Giáp có Hóa Lộc (hoặc Vũ Khúc/Thái Âm) cùng Thiên Lương che chở.',
    breakingConditionVi: 'Bản cung Thiên Tướng bị Tuần/Triệt nặng làm giảm bớt lực nhận trợ.',
    keyStars: ['Thiên Tướng', 'Thiên Lương', 'Hóa Lộc'],
    byGroup: {
      menh_phuc: 'Cốt cách phúc hậu, được cả nguồn lực vật chất lẫn đạo đức che chở hai bên.',
      quan_di: 'Vị thế quản trị, đại diện tổ chức rất vững, dễ nhận ủy quyền lớn và nguồn lực thực hiện đầy đủ.',
      tai_dien_huynh: 'Tài sản và nhà cửa có thế bảo chứng vững vàng, dễ thừa hưởng hoặc tích lũy bền đẹp.',
      phu_the: 'Bạn đời biết vun vén, gia đình hai bên nâng đỡ cả tinh thần lẫn vật chất.',
      phu_tu_no: 'Cấp trên tin cậy tuyệt đối, đối tác trọng chữ tín và sẵn lòng hỗ trợ lâu dài.',
      tat_ach: 'Được chăm sóc tốt, ít gặp rủi ro lớn về thể trạng.',
    },
  },
  {
    id: 'hinh_ky_giap_an',
    name: 'Hình Kỵ Giáp Ấn',
    category: 'giap_cung',
    polarity: 'hung',
    activationRuleVi: 'Thiên Tướng tọa thủ bản cung và hai cung Giáp có Hóa Kỵ (hoặc Kình Dương) cùng Thiên Hình / Thiên Lương hóa hình kẹp hai bên.',
    breakingConditionVi: 'Có Hóa Khoa, Thiên Giải hội chiếu sẽ giúp xử lý thủ tục êm thấm.',
    keyStars: ['Thiên Tướng', 'Hóa Kỵ', 'Kình Dương', 'Thiên Hình'],
    byGroup: {
      menh_phuc: 'Dễ chịu áp lực quy chế hoặc phải gánh trách nhiệm thay người khác khiến tâm lý nặng nề.',
      quan_di: 'Cực kỳ cần minh bạch chữ ký, thẩm quyền phê duyệt và tuân thủ quy trình pháp lý để tránh liên lụy.',
      tai_dien_huynh: 'Cẩn trọng giấy tờ sở hữu, hợp đồng bảo lãnh và các điều khoản pháp lý liên quan nhà đất – tài sản.',
      phu_the: 'Tránh để áp lực công việc hoặc sự xét nét quy tắc làm căng thẳng đời sống vợ chồng.',
      phu_tu_no: 'Không ký giấy tờ bảo lãnh thay bạn bè/đối tác; làm việc với cấp trên cần chứng từ rõ ràng.',
      tat_ach: 'Giảm áp lực trách nhiệm dồn nén để tránh căng thẳng thần kinh và đau mỏi vai gáy.',
    },
  },

  /* ==================== 5. CÁCH CỤC SÁT – HAO – CÔ QUẢ – ĐẶC THÙ (7) ==================== */
  {
    id: 'menh_khong_than_kiep',
    name: 'Mệnh Không Thân Kiếp (hoặc Không Kiếp Hội)',
    category: 'sat_pha_dac_thu',
    polarity: 'bien_dong',
    activationRuleVi: 'Cung Mệnh/An Thân có Địa Không – Địa Kiếp chia đóng, hoặc Không Kiếp đồng hội trong bản cung/Tam Phương.',
    breakingConditionVi: 'Đắc địa tại Dần/Thân/Tỵ/Hợi gặp Chính tinh sáng/Khoa Lộc lại thành thế đột phá sáng tạo hiếm có; Hãm địa dễ bôn ba biến động.',
    keyStars: ['Địa Không', 'Địa Kiếp'],
    byGroup: {
      menh_phuc: 'Tư duy phi truyền thống, giàu sáng tạo và trải nghiệm sâu sắc; cần kỷ luật thực tế để không rơi vào cảm giác hụt hẫng.',
      quan_di: 'Rất hợp công nghệ đột phá, nghệ thuật sáng tạo, nghiên cứu độc lập hoặc xử lý bài toán mới; kỵ đầu tư mạo hiểm thiếu nền.',
      tai_dien_huynh: 'Dòng tiền biên độ lớn, bắt buộc giữ quỹ phòng thủ riêng biệt và tránh chạy theo lợi nhuận nóng.',
      phu_the: 'Tình cảm có những bước ngoặt bất ngờ; chín chắn trong cam kết và tôn trọng không gian riêng giúp hôn nhân bền.',
      phu_tu_no: 'Hạn chế hùn hạp vốn lớn thiếu ràng buộc với bạn bè; chọn lọc đối tác thực chất.',
      tat_ach: 'Chú ý nhịp giấc ngủ, thần kinh và không để bản thân rơi vào kiệt sức đột ngột.',
    },
  },
  {
    id: 'song_hao_hoi',
    name: 'Song Hao (Đại Hao – Tiểu Hao)',
    category: 'sat_pha_dac_thu',
    polarity: 'bien_dong',
    activationRuleVi: 'Đại Hao và Tiểu Hao đồng trục Xung chiếu (Chính trục Song Hao) tác động trực tiếp vào cung.',
    breakingConditionVi: 'Đóng tại Dần/Thân (Chúng Thủy Triều Đông) gặp Phúc/Tài sáng lại thành luân chuyển lớn sinh lợi.',
    keyStars: ['Đại Hao', 'Tiểu Hao'],
    byGroup: {
      menh_phuc: 'Tính cách phóng khoáng, thích thay đổi trải nghiệm mới, không chịu bó buộc lâu một chỗ.',
      quan_di: 'Hợp thương mại luân chuyển, logistics, bán lẻ, du lịch hoặc kinh doanh dòng hàng quay vòng nhanh.',
      tai_dien_huynh: 'Tiền bạc xoay vòng ra vào liên tục, dễ có các khoản chi lớn nhỏ gối đầu; cần chuyển tiền nhàn rỗi thành tài sản khó tiêu tùy tiện.',
      phu_the: 'Cần thống nhất ngân sách sinh hoạt gia đình minh bạch để tránh bất đồng về thói quen chi tiêu.',
      phu_tu_no: 'Chi phí giao tế, hỗ trợ người thân hoặc bạn bè khá nhiều; cần đặt giới hạn hợp lý.',
      tat_ach: 'Lưu ý tiêu hóa, hấp thụ dinh dưỡng và tránh để công việc làm hao tổn thể lực liên tục.',
    },
  },
  {
    id: 'co_qua_hoi',
    name: 'Cô Quả Hội (Cô Thần – Quả Tú)',
    category: 'sat_pha_dac_thu',
    polarity: 'bien_dong',
    activationRuleVi: 'Cô Thần và Quả Tú cùng hội trong bản cung hoặc Tam Phương Tứ Chính.',
    breakingConditionVi: 'Đóng tại Điền Trạch/Tài Bạch lại giúp giữ của chặt; tại Mệnh/Phu Thê cần chủ động mở lòng.',
    keyStars: ['Cô Thần', 'Quả Tú'],
    byGroup: {
      menh_phuc: 'Nội tâm tự chủ mạnh, thích không gian riêng suy ngẫm nhưng dễ cảm thấy ít người thấu hiểu trọn vẹn.',
      quan_di: 'Xuất sắc khi làm chuyên gia độc lập, nghiên cứu sâu, kiểm định chất lượng; nên tăng tương tác nhóm để mở cơ hội.',
      tai_dien_huynh: 'Ưu thế rất rõ về giữ tiền và bảo vệ bất động sản: quản lý tài sản chặt chẽ, ít tiêu xài phung phí.',
      phu_the: 'Cần chủ động bày tỏ cảm xúc ấm áp và dành thời gian chất lượng cho nhau để tránh khoảng cách lạnh nhạt.',
      phu_tu_no: 'Giao kết ít nhưng sâu, tôn trọng ranh giới riêng tư giữa cha mẹ, con cái và bạn bè.',
      tat_ach: 'Tránh giữ áp lực tâm lý một mình kéo dài; duy trì hoạt động kết nối lành mạnh.',
    },
  },
  {
    id: 'hinh_rieu_hoi',
    name: 'Hình Riêu Hội (Thiên Hình – Thiên Riêu)',
    category: 'sat_pha_dac_thu',
    polarity: 'bien_dong',
    activationRuleVi: 'Thiên Hình và Thiên Riêu cùng hội trong bản cung hoặc Tam Phương Tứ Chính.',
    breakingConditionVi: 'Hội thêm Hóa Kỵ dễ vướng thị phi tình cảm hoặc thủ tục; biết tự kỷ luật lại tạo sức hút và tay nghề sắc.',
    keyStars: ['Thiên Hình', 'Thiên Riêu'],
    byGroup: {
      menh_phuc: 'Vừa có lý trí kỷ luật sắc cạnh vừa có cảm xúc đa tình nhạy cảm; cần giữ cân bằng để không tự mâu thuẫn.',
      quan_di: 'Hợp ngành y dược, thẩm mỹ chuyên sâu, nghệ thuật trình diễn, tâm lý hoặc pháp chế đòi hỏi sự tinh tường.',
      tai_dien_huynh: 'Kiểm soát chi tiêu cảm tính và giữ minh bạch tuyệt đối mọi giao dịch tài chính.',
      phu_the: 'Tình cảm sâu và có sức hút lớn nhưng dễ nảy sinh ghen tuông hoặc khắt khe; sự chung thủy và mềm mỏng là then chốt.',
      phu_tu_no: 'Giữ chuẩn mực rõ ràng trong giao tế đồng nghiệp, đối tác để tránh hiểu lầm tình cảm xen vào công việc.',
      tat_ach: 'Lưu tâm sức khỏe nội tiết, dị ứng và phòng chấn thương nhỏ trong sinh hoạt.',
    },
  },
  {
    id: 'hinh_ky_hoi',
    name: 'Hình Kỵ Hội (Thiên Hình – Hóa Kỵ)',
    category: 'sat_pha_dac_thu',
    polarity: 'hung',
    activationRuleVi: 'Thiên Hình gặp Hóa Kỵ đồng cung hoặc hội chiếu trong Tam Phương Tứ Chính.',
    breakingConditionVi: 'Có Hóa Khoa, Thiên Giải, Thiên Đức sẽ hóa giải đáng kể xung đột giấy tờ và nguyên tắc.',
    keyStars: ['Thiên Hình', 'Hóa Kỵ'],
    byGroup: {
      menh_phuc: 'Dễ tự khắt khe với bản thân và hay căng thẳng khi gặp sự thiếu công bằng; nên luyện tâm bao dung.',
      quan_di: 'Đòi hỏi kiểm tra rất kỹ hợp đồng, quy định pháp lý và quy trình bàn giao; rất hợp nghề kiểm định/luật nếu giữ được sự khách quan.',
      tai_dien_huynh: 'Mọi giao dịch tài sản, thuế và giấy tờ nhà đất cần đúng chuẩn pháp luật từng chi tiết để tránh tranh chấp.',
      phu_the: 'Dễ lời qua tiếng lại sắc cạnh khi bất đồng; tránh nói chuyện trong lúc đang bức xúc.',
      phu_tu_no: 'Cẩn trọng va chạm nguyên tắc với cấp trên hoặc tranh chấp điều khoản hợp tác với đối tác.',
      tat_ach: 'Chú ý an toàn đi lại, răng – xương khớp và giải tỏa căng thẳng thần kinh sớm.',
    },
  },
  {
    id: 'khoc_hu_hoi',
    name: 'Khốc Hư Hội (Thiên Khốc – Thiên Hư)',
    category: 'sat_pha_dac_thu',
    polarity: 'hung',
    activationRuleVi: 'Thiên Khốc và Thiên Hư cùng hội trong bản cung hoặc Tam Phương Tứ Chính.',
    breakingConditionVi: 'Tại Tý/Ngọ đắc địa hội Chính tinh sáng lại tạo sức vang danh và khả năng truyền cảm mạnh.',
    keyStars: ['Thiên Khốc', 'Thiên Hư'],
    byGroup: {
      menh_phuc: 'Dễ nhạy cảm cảm xúc, hay lo xa hoặc hụt hẫng ở bước đầu; rèn góc nhìn thực tế sẽ chuyển thành chiều sâu thấu cảm.',
      quan_di: 'Tiền vận nỗ lực nhiều hơn kết quả thấy ngay; khi tích đủ kinh nghiệm lại có giọng nói và uy tín rất thuyết phục.',
      tai_dien_huynh: 'Kiểm chứng kỹ giá trị thực của khoản đầu tư hoặc bất động sản, tránh tin theo lời hứa phóng đại.',
      phu_the: 'Tránh suy diễn rồi im lặng buồn phiền; đối thoại rõ ràng giúp hai người yên tâm về nhau.',
      phu_tu_no: 'Chú ý sự kỳ vọng trong gia đình và giữ cam kết thực tế với bạn bè, đối tác.',
      tat_ach: 'Chăm sóc hô hấp, răng miệng và giữ tinh thần sáng sủa bằng sinh hoạt ngoài trời.',
    },
  },
  {
    id: 'tang_ho_hoi',
    name: 'Tang Hổ Hội (Tang Môn – Bạch Hổ)',
    category: 'sat_pha_dac_thu',
    polarity: 'hung',
    activationRuleVi: 'Tang Môn và Bạch Hổ cùng hội trong bản cung hoặc Tam Phương Tứ Chính.',
    breakingConditionVi: 'Gặp Thiên Mã, Hóa Khoa, Thiên Giải sẽ chuyển áp lực thành nghị lực vượt khó phi thường.',
    keyStars: ['Tang Môn', 'Bạch Hổ'],
    byGroup: {
      menh_phuc: 'Chịu áp lực sâu, hay lo toan sớm và có bản lĩnh tự lập cứng cỏi trước nghịch cảnh.',
      quan_di: 'Càng vào việc khó, khủng hoảng hay yêu cầu kỷ luật cao càng bộc lộ sức bền; cần xả stress định kỳ.',
      tai_dien_huynh: 'Nên dự phòng ngân sách chăm lo gia đạo, sức khỏe và kiểm tra kỹ pháp lý trước khi giao dịch nhà đất.',
      phu_the: 'Dễ có áp lực tinh thần hoặc chuyện gia đình hai bên cần cùng gánh vác; chia sẻ đều đặn giúp hai người thêm gắn bó.',
      phu_tu_no: 'Chủ động quan tâm sức khỏe cha mẹ và người thân sớm hơn; giữ rõ ràng thủ tục với đối tác.',
      tat_ach: 'Ưu tiên khám sức khỏe tổng quát, chú ý khí huyết – hô hấp – xương khớp và an toàn giao thông.',
    },
  },
];

/* ============================================================================
   STRICT SCOPE-ISOLATED DETECTOR (`detectPalaceFormations`)
============================================================================ */

interface PalaceStarIndex {
  target: PalaceData;
  trine1: PalaceData;
  trine2: PalaceData;
  opp: PalaceData;
  flank1: PalaceData;
  flank2: PalaceData;
  ownSet: Set<string>;
  coreMap: Map<string, PalaceData[]>;
  flank1Set: Set<string>;
  flank2Set: Set<string>;
}

function buildPalaceStarIndex(chart: ZiWeiChart, palaceKey: PalaceKey): PalaceStarIndex | null {
  const byBranch = new Map<number, PalaceData>(chart.palaces.map((p) => [p.branchIdx, p]));
  const target = chart.palaces.find((p) => p.palaceKey === palaceKey);
  if (!target) return null;

  const [t1Idx, t2Idx] = getTrineBranches(target.branchIdx);
  const oppIdx = getOppositeBranch(target.branchIdx);
  const [f1Idx, f2Idx] = getFlankingBranches(target.branchIdx);

  const trine1 = byBranch.get(t1Idx)!;
  const trine2 = byBranch.get(t2Idx)!;
  const opp = byBranch.get(oppIdx)!;
  const flank1 = byBranch.get(f1Idx)!;
  const flank2 = byBranch.get(f2Idx)!;

  const ownSet = new Set<string>();
  const coreMap = new Map<string, PalaceData[]>();

  const registerPalace = (pal: PalaceData, isOwn: boolean) => {
    for (const s of pal.stars) {
      if (isOwn) ownSet.add(s.name);
      const list = coreMap.get(s.name) ?? [];
      if (!list.includes(pal)) list.push(pal);
      coreMap.set(s.name, list);
      if (s.tuHoa) {
        if (isOwn) ownSet.add(s.tuHoa);
        const thList = coreMap.get(s.tuHoa) ?? [];
        if (!thList.includes(pal)) thList.push(pal);
        coreMap.set(s.tuHoa, thList);
      }
    }
  };

  registerPalace(target, true);
  registerPalace(trine1, false);
  registerPalace(trine2, false);
  registerPalace(opp, false);

  const flank1Set = new Set<string>();
  for (const s of flank1.stars) {
    flank1Set.add(s.name);
    if (s.tuHoa) flank1Set.add(s.tuHoa);
  }
  const flank2Set = new Set<string>();
  for (const s of flank2.stars) {
    flank2Set.add(s.name);
    if (s.tuHoa) flank2Set.add(s.tuHoa);
  }

  return {
    target,
    trine1,
    trine2,
    opp,
    flank1,
    flank2,
    ownSet,
    coreMap,
    flank1Set,
    flank2Set,
  };
}

function formatCoreSources(idx: PalaceStarIndex, starNames: string[]): string[] {
  const out: string[] = [];
  for (const name of starNames) {
    const pals = idx.coreMap.get(name);
    if (!pals || pals.length === 0) continue;
    const p = pals[0];
    if (p.palaceKey === idx.target.palaceKey) {
      out.push(`${name} (bản cung)`);
    } else if (p.branchIdx === idx.opp.branchIdx) {
      out.push(`${name} (Xung chiếu từ cung ${p.palaceName})`);
    } else {
      out.push(`${name} (Tam hợp từ cung ${p.palaceName})`);
    }
  }
  return out;
}

function formatFlankSources(idx: PalaceStarIndex, a: string, b: string): string[] {
  if (idx.flank1Set.has(a) && idx.flank2Set.has(b)) {
    return [`${a} (Giáp tại ${idx.flank1.palaceName})`, `${b} (Giáp tại ${idx.flank2.palaceName})`];
  }
  if (idx.flank1Set.has(b) && idx.flank2Set.has(a)) {
    return [`${b} (Giáp tại ${idx.flank1.palaceName})`, `${a} (Giáp tại ${idx.flank2.palaceName})`];
  }
  return [];
}

function getStarBrightnessInCore(idx: PalaceStarIndex, starName: string): string | null {
  const pals = idx.coreMap.get(starName);
  if (!pals) return null;
  for (const p of pals) {
    const found = p.stars.find((s) => s.name === starName);
    if (found) return found.brightness;
  }
  return null;
}

function isFlankedBy(idx: PalaceStarIndex, a: string, b: string): boolean {
  return (
    (idx.flank1Set.has(a) && idx.flank2Set.has(b)) ||
    (idx.flank1Set.has(b) && idx.flank2Set.has(a))
  );
}

/**
 * Strictly isolated formation detector for palace `palaceKey`.
 * Reads ONLY `ownStars` + `tamPhuongStars` (+ `flankingStars` strictly for Giáp rules).
 * NEVER reads `nhiHopStars` or full 12-palace list.
 */
export function detectPalaceFormations(
  chart: ZiWeiChart,
  palaceKey: PalaceKey,
): DetectedPalaceFormation[] {
  const idx = buildPalaceStarIndex(chart, palaceKey);
  if (!idx) return [];

  const domainGroup: PalaceDomainGroup = getPalaceDomainGroup(palaceKey);
  const specById = new Map(CLASSICAL_FORMATIONS_CATALOG.map((f) => [f.id, f]));
  const results: DetectedPalaceFormation[] = [];

  const hasCore = (s: string) => idx.coreMap.has(s);
  const hasOwn = (s: string) => idx.ownSet.has(s);
  const ownBranches = idx.target.branchIdx;

  const checkCommonBreakReasons = (spec: FormationSpec): string[] => {
    const reasons: string[] = [];
    if (spec.polarity === 'cat') {
      const ownMalefics = ['Địa Không', 'Địa Kiếp', 'Hóa Kỵ'].filter((m) => hasOwn(m));
      if (ownMalefics.length > 0) {
        reasons.push(`Bản cung có ${ownMalefics.join(', ')} làm giảm độ trọn vẹn của cách cục.`);
      }
      if (spec.id === 'tu_phu_vu_tuong' || spec.id === 'tu_phu_dong_cung') {
        if (!hasCore('Tả Phụ') && !hasCore('Hữu Bật')) {
          reasons.push('Tam phương thiếu cặp sao phụ tá kề cận nên dễ phải tự gánh vác nhiều hơn.');
        }
      }
      if (spec.id === 'loc_ma_giao_tri' && (idx.target.hasTuan || idx.target.hasTriet)) {
        reasons.push(`Bản cung gặp ${idx.target.hasTriet ? 'Triệt' : 'Tuần'} nên bước phát triển Lộc Mã cần vượt nhịp chậm ban đầu.`);
      }
    }
    return reasons;
  };

  const add = (
    id: string,
    starsWithSource: string[],
    scopeUsed: DetectedPalaceFormation['scopeUsed'],
    activationNote: string,
    extraBreakReasons: string[] = [],
  ) => {
    const spec = specById.get(id);
    if (!spec) return;
    const breakReasons = [...checkCommonBreakReasons(spec), ...extraBreakReasons];
    results.push({
      id: spec.id,
      name: spec.name,
      category: spec.category,
      polarity: spec.polarity,
      palaceKey: idx.target.palaceKey,
      palaceName: idx.target.palaceName,
      starsWithSource,
      scopeUsed,
      isBroken: breakReasons.length > 0,
      breakReasons,
      activationNote,
      adaptedExplanation: spec.byGroup[domainGroup],
    });
  };

  // --- 1. Major Star Axis Formations (own + tamPhuong only) ---
  const tpvtPresent = ['Tử Vi', 'Thiên Phủ', 'Vũ Khúc', 'Thiên Tướng'].filter((s) => hasCore(s));
  if (tpvtPresent.length >= 3) {
    add(
      'tu_phu_vu_tuong',
      formatCoreSources(idx, tpvtPresent),
      'tam_phuong',
      `Hội ${tpvtPresent.length}/4 sao bộ Tử Phủ Vũ Tướng trong trục Tam phương tứ chính của cung ${idx.target.palaceName}.`,
    );
  }

  const sptPresent = ['Thất Sát', 'Phá Quân', 'Tham Lang'].filter((s) => hasCore(s));
  if (sptPresent.length === 3) {
    add(
      'sat_pha_tham',
      formatCoreSources(idx, sptPresent),
      'tam_phuong',
      `Trục Tam hợp của cung ${idx.target.palaceName} hội đủ bộ Thất Sát – Phá Quân – Tham Lang.`,
    );
  }

  const cndlPresent = ['Thiên Cơ', 'Thái Âm', 'Thiên Đồng', 'Thiên Lương'].filter((s) => hasCore(s));
  if (cndlPresent.length >= 3) {
    add(
      'co_nguyet_dong_luong',
      formatCoreSources(idx, cndlPresent),
      'tam_phuong',
      `Trục Tam phương tứ chính hội ${cndlPresent.length}/4 sao bộ Cơ Nguyệt Đồng Lương.`,
    );
  }

  if (hasCore('Cự Môn') && hasCore('Thái Dương')) {
    const tdOwnOrOpp =
      hasOwn('Thái Dương') || idx.opp.stars.some((s) => s.name === 'Thái Dương');
    const cmOwnOrOpp =
      hasOwn('Cự Môn') || idx.opp.stars.some((s) => s.name === 'Cự Môn');
    if (tdOwnOrOpp && cmOwnOrOpp) {
      const tdBr = getStarBrightnessInCore(idx, 'Thái Dương');
      const extraBreak =
        tdBr === 'H' ? ['Thái Dương ở thế Hãm địa nên cần tiết chế phát ngôn để tránh thị phi.'] : [];
      add(
        'cu_nhat_dong_cung',
        formatCoreSources(idx, ['Cự Môn', 'Thái Dương']),
        hasOwn('Cự Môn') && hasOwn('Thái Dương') ? 'own' : 'tam_phuong',
        'Cự Môn và Thái Dương đồng cung hoặc trực xung trên cùng trục cung.',
        extraBreak,
      );
    }
  }

  if (hasCore('Thái Dương') && hasCore('Thái Âm')) {
    const sunBr = getStarBrightnessInCore(idx, 'Thái Dương');
    const moonBr = getStarBrightnessInCore(idx, 'Thái Âm');
    const sunBright = sunBr === 'M' || sunBr === 'V' || sunBr === 'Đ';
    const moonBright = moonBr === 'M' || moonBr === 'V' || moonBr === 'Đ';

    if (
      (hasOwn('Thái Dương') && hasOwn('Thái Âm')) ||
      (idx.opp.stars.some((s) => s.name === 'Thái Dương') &&
        idx.opp.stars.some((s) => s.name === 'Thái Âm'))
    ) {
      add(
        'nhat_nguyet_dong_lam',
        formatCoreSources(idx, ['Thái Dương', 'Thái Âm']),
        hasOwn('Thái Dương') ? 'own' : 'tam_phuong',
        'Thái Dương và Thái Âm đồng cung tại trục Sửu – Mùi.',
      );
    } else if (sunBright && moonBright) {
      if (idx.target.isVoChinhDieu && ownBranches === 7) {
        add(
          'minh_chau_xuat_hai',
          formatCoreSources(idx, ['Thái Dương', 'Thái Âm']),
          'tam_phuong',
          'Cung Vô Chính Diệu tại Mùi được Thái Dương (Mão) và Thái Âm (Hợi) Miếu Vượng chiếu sáng.',
        );
      } else {
        add(
          'nhat_nguyet_tinh_minh',
          formatCoreSources(idx, ['Thái Dương', 'Thái Âm']),
          'tam_phuong',
          'Thái Dương và Thái Âm đều sáng (Miếu/Vượng/Đắc) cùng hội chiếu về cung.',
        );
      }
    } else if (sunBr === 'H' && moonBr === 'H') {
      add(
        'nhat_nguyet_phan_boi',
        formatCoreSources(idx, ['Thái Dương', 'Thái Âm']),
        'tam_phuong',
        'Cả Thái Dương và Thái Âm cùng ở thế Hãm địa trong cụm Tam phương tứ chính.',
      );
    }
  }

  if (
    hasCore('Thái Dương') &&
    hasCore('Thiên Lương') &&
    hasCore('Văn Xương') &&
    (hasCore('Lộc Tồn') || hasCore('Hóa Lộc'))
  ) {
    const locName = hasCore('Lộc Tồn') ? 'Lộc Tồn' : 'Hóa Lộc';
    add(
      'duong_luong_xuong_loc',
      formatCoreSources(idx, ['Thái Dương', 'Thiên Lương', 'Văn Xương', locName]),
      'tam_phuong',
      'Hội đủ Thái Dương – Thiên Lương – Văn Xương – Lộc trong cụm Tam phương tứ chính.',
    );
  }

  if (hasOwn('Tử Vi') && hasOwn('Thiên Phủ')) {
    add('tu_phu_dong_cung', formatCoreSources(idx, ['Tử Vi', 'Thiên Phủ']), 'own', 'Tử Vi đồng cung Thiên Phủ tại bản cung.');
  }
  if (hasOwn('Tử Vi') && hasOwn('Thất Sát')) {
    add('tu_sat_hoa_quyen', formatCoreSources(idx, ['Tử Vi', 'Thất Sát']), 'own', 'Tử Vi đồng cung Thất Sát hóa sát vi quyền tại bản cung.');
  }
  if (hasOwn('Tử Vi') && hasOwn('Phá Quân')) {
    add('tu_pha_dong_cung', formatCoreSources(idx, ['Tử Vi', 'Phá Quân']), 'own', 'Tử Vi đồng cung Phá Quân tại bản cung.');
  }
  if (hasOwn('Vũ Khúc') && hasOwn('Tham Lang')) {
    add('vu_tham_dong_hanh', formatCoreSources(idx, ['Vũ Khúc', 'Tham Lang']), 'own', 'Vũ Khúc và Tham Lang đồng hành tại Tứ Mộ (Sửu/Mùi).');
  }
  if (
    (hasOwn('Thiên Cơ') && hasOwn('Thiên Lương')) ||
    (hasOwn('Thiên Cơ') && idx.opp.stars.some((s) => s.name === 'Thiên Lương')) ||
    (hasOwn('Thiên Lương') && idx.opp.stars.some((s) => s.name === 'Thiên Cơ'))
  ) {
    add(
      'co_luong_thien_dam_binh',
      formatCoreSources(idx, ['Thiên Cơ', 'Thiên Lương']),
      hasOwn('Thiên Cơ') && hasOwn('Thiên Lương') ? 'own' : 'tam_phuong',
      'Thiên Cơ và Thiên Lương đồng cung hoặc trực chiếu trên cùng trục.',
    );
  }
  if (
    hasOwn('Cự Môn') &&
    (ownBranches === 0 || ownBranches === 6) &&
    (hasCore('Hóa Lộc') || hasCore('Hóa Quyền') || hasCore('Hóa Khoa') || hasCore('Lộc Tồn'))
  ) {
    const bonus = ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Lộc Tồn'].filter((s) => hasCore(s));
    add(
      'thach_trung_an_ngoc',
      formatCoreSources(idx, ['Cự Môn', ...bonus]),
      'own',
      `Cự Môn tọa thủ tại đất ${idx.target.branch} hội ${bonus.join(', ')}.`,
    );
  }
  if (hasOwn('Thái Âm') && ownBranches === 11) {
    add(
      'nguyet_lang_thien_mon',
      formatCoreSources(idx, ['Thái Âm']),
      'own',
      'Thái Âm Miếu địa tọa thủ tại cung Hợi (Thiên Môn).',
    );
  }

  // --- 2. Tứ Hóa, Lộc Mã, Hỏa/Linh Tham ---
  if (hasCore('Tham Lang') && hasCore('Hỏa Tinh')) {
    const thamOwn = hasOwn('Tham Lang');
    const hoaOwn = hasOwn('Hỏa Tinh');
    const samePalace = (idx.coreMap.get('Tham Lang') ?? []).some((p) =>
      (idx.coreMap.get('Hỏa Tinh') ?? []).includes(p),
    );
    if (thamOwn || hoaOwn || samePalace) {
      add(
        'hoa_tham_tuong_phung',
        formatCoreSources(idx, ['Tham Lang', 'Hỏa Tinh']),
        thamOwn && hoaOwn ? 'own' : 'tam_phuong',
        'Tham Lang và Hỏa Tinh đồng cung hoặc trực tiếp hội chiếu vào bản cung.',
      );
    }
  }
  if (hasCore('Tham Lang') && hasCore('Linh Tinh')) {
    const thamOwn = hasOwn('Tham Lang');
    const linhOwn = hasOwn('Linh Tinh');
    const samePalace = (idx.coreMap.get('Tham Lang') ?? []).some((p) =>
      (idx.coreMap.get('Linh Tinh') ?? []).includes(p),
    );
    if (thamOwn || linhOwn || samePalace) {
      add(
        'linh_tham_tuong_phung',
        formatCoreSources(idx, ['Tham Lang', 'Linh Tinh']),
        thamOwn && linhOwn ? 'own' : 'tam_phuong',
        'Tham Lang và Linh Tinh đồng cung hoặc trực tiếp hội chiếu vào bản cung.',
      );
    }
  }

  if (hasCore('Lộc Tồn') && hasCore('Hóa Lộc')) {
    add(
      'song_loc_trieu_vien',
      formatCoreSources(idx, ['Lộc Tồn', 'Hóa Lộc']),
      hasOwn('Lộc Tồn') && hasOwn('Hóa Lộc') ? 'own' : 'tam_phuong',
      'Lộc Tồn và Hóa Lộc cùng hội trong Tam phương tứ chính.',
    );
  }

  // STRICT Lộc Mã Giao Trì Rule (ZERO cross-palace false positives!)
  const locPalaces = [
    ...(idx.coreMap.get('Lộc Tồn') ?? []),
    ...(idx.coreMap.get('Hóa Lộc') ?? []),
  ];
  const maPalaces = idx.coreMap.get('Thiên Mã') ?? [];
  if (locPalaces.length > 0 && maPalaces.length > 0) {
    let locMaQualified = false;
    let locMaReason = '';
    for (const lp of locPalaces) {
      for (const mp of maPalaces) {
        if (lp.branchIdx === mp.branchIdx) {
          locMaQualified = true;
          locMaReason = `Lộc và Thiên Mã đồng cung tại ${lp.palaceName} (${lp.branch}).`;
          break;
        }
        if (getOppositeBranch(lp.branchIdx) === mp.branchIdx) {
          locMaQualified = true;
          locMaReason = `Lộc (tại ${lp.palaceName}) và Thiên Mã (tại ${mp.palaceName}) đối xung trực tiếp.`;
          break;
        }
        if (
          lp.palaceKey === idx.target.palaceKey ||
          mp.palaceKey === idx.target.palaceKey
        ) {
          locMaQualified = true;
          locMaReason = `Bản cung tọa thủ ${lp.palaceKey === idx.target.palaceKey ? 'sao Lộc' : 'Thiên Mã'} hội trực tiếp sao còn lại trong Tam phương tứ chính.`;
          break;
        }
      }
      if (locMaQualified) break;
    }
    if (locMaQualified) {
      const locStarNames = ['Lộc Tồn', 'Hóa Lộc'].filter((s) => hasCore(s));
      add(
        'loc_ma_giao_tri',
        formatCoreSources(idx, [...locStarNames, 'Thiên Mã']),
        hasOwn('Thiên Mã') || hasOwn('Lộc Tồn') || hasOwn('Hóa Lộc') ? 'own' : 'tam_phuong',
        locMaReason,
      );
    }
  }

  if (hasCore('Hóa Lộc') && hasCore('Hóa Quyền') && hasCore('Hóa Khoa')) {
    add(
      'tam_ky_gia_hoi',
      formatCoreSources(idx, ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa']),
      'tam_phuong',
      'Tam Kỳ Khoa – Quyền – Lộc cùng hội trong Tam phương tứ chính.',
    );
  }

  if (
    (hasOwn('Lộc Tồn') || hasOwn('Hóa Lộc')) &&
    (hasOwn('Địa Không') ||
      hasOwn('Địa Kiếp') ||
      hasOwn('Hóa Kỵ') ||
      idx.opp.stars.some((s) => s.name === 'Địa Không' || s.name === 'Địa Kiếp' || s.name === 'Hóa Kỵ'))
  ) {
    const involved = ['Lộc Tồn', 'Hóa Lộc', 'Địa Không', 'Địa Kiếp', 'Hóa Kỵ'].filter((s) =>
      hasCore(s),
    );
    add(
      'loc_phung_xung_pha',
      formatCoreSources(idx, involved),
      'own',
      'Sao Lộc tại bản cung gặp Không Kiếp hoặc Hóa Kỵ đồng cung / xung chiếu.',
    );
  }

  // --- 3. Auspicious Pair Convergences ---
  if (hasCore('Tả Phụ') && hasCore('Hữu Bật')) {
    add(
      'ta_huu_hoi_hop',
      formatCoreSources(idx, ['Tả Phụ', 'Hữu Bật']),
      hasOwn('Tả Phụ') && hasOwn('Hữu Bật') ? 'own' : 'tam_phuong',
      'Tả Phụ và Hữu Bật cùng hội trong Tam phương tứ chính.',
    );
  }
  if (hasCore('Văn Xương') && hasCore('Văn Khúc')) {
    add(
      'xuong_khuc_gia_hoi',
      formatCoreSources(idx, ['Văn Xương', 'Văn Khúc']),
      hasOwn('Văn Xương') && hasOwn('Văn Khúc') ? 'own' : 'tam_phuong',
      'Văn Xương và Văn Khúc cùng hội trong Tam phương tứ chính.',
    );
  }
  if (hasCore('Thiên Khôi') && hasCore('Thiên Việt')) {
    add(
      'khoi_viet_hoi',
      formatCoreSources(idx, ['Thiên Khôi', 'Thiên Việt']),
      hasOwn('Thiên Khôi') || hasOwn('Thiên Việt') ? 'own' : 'tam_phuong',
      'Thiên Khôi và Thiên Việt cùng hội chiếu trong Tam phương tứ chính.',
    );
  }
  if (hasCore('Long Trì') && hasCore('Phượng Các')) {
    add(
      'long_phuong_trinh_tuong',
      formatCoreSources(idx, ['Long Trì', 'Phượng Các']),
      hasOwn('Long Trì') || hasOwn('Phượng Các') ? 'own' : 'tam_phuong',
      'Long Trì và Phượng Các cùng hội chiếu.',
    );
  }
  if (hasCore('Ân Quang') && hasCore('Thiên Quý')) {
    add(
      'quang_quy_hoi',
      formatCoreSources(idx, ['Ân Quang', 'Thiên Quý']),
      hasOwn('Ân Quang') || hasOwn('Thiên Quý') ? 'own' : 'tam_phuong',
      'Ân Quang và Thiên Quý cùng hội chiếu.',
    );
  }
  if (hasCore('Tam Thai') && hasCore('Bát Tọa')) {
    add(
      'tam_thai_bat_toa',
      formatCoreSources(idx, ['Tam Thai', 'Bát Tọa']),
      hasOwn('Tam Thai') || hasOwn('Bát Tọa') ? 'own' : 'tam_phuong',
      'Tam Thai và Bát Tọa cùng hội chiếu.',
    );
  }
  const dhh = ['Đào Hoa', 'Hồng Loan', 'Thiên Hỷ'].filter((s) => hasCore(s));
  if (dhh.length >= 2) {
    add(
      'dao_hong_hy',
      formatCoreSources(idx, dhh),
      dhh.some((s) => hasOwn(s)) ? 'own' : 'tam_phuong',
      `Hội ${dhh.join(' – ')} trong cụm Tam phương tứ chính.`,
    );
  }
  if (
    (hasCore('Quốc Ấn') && hasCore('Đường Phù')) ||
    (hasCore('Thai Phụ') && hasCore('Phong Cáo'))
  ) {
    const present = ['Quốc Ấn', 'Đường Phù', 'Thai Phụ', 'Phong Cáo'].filter((s) => hasCore(s));
    add(
      'quoc_an_duong_phu',
      formatCoreSources(idx, present),
      'tam_phuong',
      `Hội bộ sao danh vị ${present.join(', ')} trong cụm Tam phương tứ chính.`,
    );
  }
  const phucThienOwn = [
    'Thiên Giải',
    'Địa Giải',
    'Giải Thần',
    'Thiên Quan',
    'Thiên Phúc',
    'Thiên Đức',
    'Nguyệt Đức',
    'Long Đức',
  ].filter((s) => hasCore(s));
  if (phucThienOwn.length >= 2) {
    add(
      'phuc_thien_giai_ach',
      formatCoreSources(idx, phucThienOwn.slice(0, 4)),
      phucThienOwn.some((s) => hasOwn(s)) ? 'own' : 'tam_phuong',
      `Có ${phucThienOwn.length} sao Phúc thiện cứu giải hội trong cụm Tam phương tứ chính.`,
    );
  }

  // --- 4. Explicit Flanking Rules (reads ONLY `flankingStars`!) ---
  if (isFlankedBy(idx, 'Tả Phụ', 'Hữu Bật')) {
    add('giap_ta_huu', formatFlankSources(idx, 'Tả Phụ', 'Hữu Bật'), 'giap_cung', 'Tả Phụ và Hữu Bật giáp hai cung kề.');
  }
  if (isFlankedBy(idx, 'Thái Dương', 'Thái Âm')) {
    add('giap_nhat_nguyet', formatFlankSources(idx, 'Thái Dương', 'Thái Âm'), 'giap_cung', 'Thái Dương và Thái Âm giáp hai cung kề.');
  }
  if (isFlankedBy(idx, 'Văn Xương', 'Văn Khúc')) {
    add('giap_xuong_khuc', formatFlankSources(idx, 'Văn Xương', 'Văn Khúc'), 'giap_cung', 'Văn Xương và Văn Khúc giáp hai cung kề.');
  }
  if (isFlankedBy(idx, 'Ân Quang', 'Thiên Quý')) {
    add('giap_quang_quy', formatFlankSources(idx, 'Ân Quang', 'Thiên Quý'), 'giap_cung', 'Ân Quang và Thiên Quý giáp hai cung kề.');
  } else if (isFlankedBy(idx, 'Thiên Khôi', 'Thiên Việt')) {
    add('giap_quang_quy', formatFlankSources(idx, 'Thiên Khôi', 'Thiên Việt'), 'giap_cung', 'Thiên Khôi và Thiên Việt giáp hai cung kề.');
  }
  if (isFlankedBy(idx, 'Địa Không', 'Địa Kiếp')) {
    add('giap_khong_kiep', formatFlankSources(idx, 'Địa Không', 'Địa Kiếp'), 'giap_cung', 'Địa Không và Địa Kiếp giáp hai cung kề.');
  }
  if (isFlankedBy(idx, 'Kình Dương', 'Đà La')) {
    if (hasOwn('Hóa Kỵ')) {
      add(
        'kinh_da_giap_ky',
        ['Hóa Kỵ (bản cung)', ...formatFlankSources(idx, 'Kình Dương', 'Đà La')],
        'giap_cung',
        'Hóa Kỵ tại bản cung bị Kình Dương và Đà La giáp kẹp hai bên.',
      );
    } else if (hasOwn('Lộc Tồn')) {
      add(
        'kinh_da_giap_loc',
        ['Lộc Tồn (bản cung)', ...formatFlankSources(idx, 'Kình Dương', 'Đà La')],
        'giap_cung',
        'Lộc Tồn tại bản cung luôn được Kình Dương và Đà La giáp kẹp hai bên.',
      );
    }
  }
  if (hasOwn('Thiên Tướng')) {
    if (isFlankedBy(idx, 'Thiên Lương', 'Hóa Lộc') || isFlankedBy(idx, 'Thiên Lương', 'Lộc Tồn')) {
      const locKey = isFlankedBy(idx, 'Thiên Lương', 'Hóa Lộc') ? 'Hóa Lộc' : 'Lộc Tồn';
      add(
        'tai_am_giap_an',
        ['Thiên Tướng (bản cung)', ...formatFlankSources(idx, 'Thiên Lương', locKey)],
        'giap_cung',
        `Thiên Tướng tọa thủ được ${locKey} và Thiên Lương giáp hai bên (Tài Ấm Giáp Ấn).`,
      );
    }
    if (
      isFlankedBy(idx, 'Hóa Kỵ', 'Thiên Hình') ||
      isFlankedBy(idx, 'Hóa Kỵ', 'Kình Dương') ||
      isFlankedBy(idx, 'Kình Dương', 'Thiên Hình')
    ) {
      const pair: [string, string] = isFlankedBy(idx, 'Hóa Kỵ', 'Thiên Hình')
        ? ['Hóa Kỵ', 'Thiên Hình']
        : isFlankedBy(idx, 'Hóa Kỵ', 'Kình Dương')
          ? ['Hóa Kỵ', 'Kình Dương']
          : ['Kình Dương', 'Thiên Hình'];
      add(
        'hinh_ky_giap_an',
        ['Thiên Tướng (bản cung)', ...formatFlankSources(idx, pair[0], pair[1])],
        'giap_cung',
        `Thiên Tướng tọa thủ bị ${pair[0]} – ${pair[1]} giáp hai bên (Hình Kỵ Giáp Ấn).`,
      );
    }
  }

  // --- 5. Challenging / Special Combinations (own + tamPhuong only) ---
  if (hasCore('Địa Không') && hasCore('Địa Kiếp')) {
    add(
      'menh_khong_than_kiep',
      formatCoreSources(idx, ['Địa Không', 'Địa Kiếp']),
      hasOwn('Địa Không') || hasOwn('Địa Kiếp') ? 'own' : 'tam_phuong',
      'Địa Không và Địa Kiếp cùng hội trong Tam phương tứ chính.',
    );
  }
  if (
    (hasOwn('Đại Hao') && idx.opp.stars.some((s) => s.name === 'Tiểu Hao')) ||
    (hasOwn('Tiểu Hao') && idx.opp.stars.some((s) => s.name === 'Đại Hao'))
  ) {
    add(
      'song_hao_hoi',
      formatCoreSources(idx, ['Đại Hao', 'Tiểu Hao']),
      'tam_phuong',
      'Đại Hao và Tiểu Hao trực xung trên trục bản cung – đối cung.',
    );
  }
  if (hasCore('Cô Thần') && hasCore('Quả Tú')) {
    add(
      'co_qua_hoi',
      formatCoreSources(idx, ['Cô Thần', 'Quả Tú']),
      hasOwn('Cô Thần') || hasOwn('Quả Tú') ? 'own' : 'tam_phuong',
      'Cô Thần và Quả Tú cùng hội trong Tam phương tứ chính.',
    );
  }
  if (hasCore('Thiên Hình') && hasCore('Thiên Riêu')) {
    add(
      'hinh_rieu_hoi',
      formatCoreSources(idx, ['Thiên Hình', 'Thiên Riêu']),
      hasOwn('Thiên Hình') || hasOwn('Thiên Riêu') ? 'own' : 'tam_phuong',
      'Thiên Hình và Thiên Riêu cùng hội trong Tam phương tứ chính.',
    );
  }
  if (hasCore('Thiên Hình') && hasCore('Hóa Kỵ')) {
    add(
      'hinh_ky_hoi',
      formatCoreSources(idx, ['Thiên Hình', 'Hóa Kỵ']),
      hasOwn('Thiên Hình') || hasOwn('Hóa Kỵ') ? 'own' : 'tam_phuong',
      'Thiên Hình gặp Hóa Kỵ trong cụm Tam phương tứ chính.',
    );
  }
  if (hasCore('Thiên Khốc') && hasCore('Thiên Hư')) {
    add(
      'khoc_hu_hoi',
      formatCoreSources(idx, ['Thiên Khốc', 'Thiên Hư']),
      hasOwn('Thiên Khốc') || hasOwn('Thiên Hư') ? 'own' : 'tam_phuong',
      'Thiên Khốc và Thiên Hư cùng hội trong Tam phương tứ chính.',
    );
  }
  if (hasCore('Tang Môn') && hasCore('Bạch Hổ')) {
    add(
      'tang_ho_hoi',
      formatCoreSources(idx, ['Tang Môn', 'Bạch Hổ']),
      hasOwn('Tang Môn') || hasOwn('Bạch Hổ') ? 'own' : 'tam_phuong',
      'Tang Môn và Bạch Hổ cùng hội trong Tam phương tứ chính.',
    );
  }

  return results;
}

/**
 * Structured Star Knowledge System (Master Prompt V5 — Section 06).
 *
 * Replaces generic flat blurbs with context-sensitive knowledge records containing:
 * - Palace-specific meanings across all 12 palaces (never one fixed blurb regardless of palace)
 * - Brightness effect rules (Miếu/Vượng vs Đắc/Bình vs Hãm)
 * - Supporting & limiting combinations
 * - Transformation (Tứ Hóa) & temporal effects
 * - Verified classical source references & school differences
 */

import { STAR_REGISTRY_BY_ID, STAR_REGISTRY_BY_NAME, type StarRegistryEntry } from './stars.registry.js';
import type { PalaceKey, StarBrightness } from './types.js';
import {
  MAJOR_STAR_IN_PALACE_KB,
  getAuxiliaryStarInPalaceMeaning,
} from './kb/index.js';

export interface StarKnowledgeEntry {
  starId: string;
  name: string;
  nameZh: string;
  archetype: string;
  coreAttributes: string[];
  brightnessGuidance: {
    mieuVuong: string;
    dacBinh: string;
    hamDia: string;
  };
  palaceMeanings: Record<PalaceKey, string>;
  supportingCombinations: string[];
  limitingCombinations: string[];
  transformationEffects: Partial<Record<'Hóa Lộc' | 'Hóa Quyền' | 'Hóa Khoa' | 'Hóa Kỵ', string>>;
  temporalEffect: string;
  classicalSources: string[];
  schoolDifferences: string;
  knownLimitations: string;
}

const PALACE_CONTEXT_FOCUS: Record<PalaceKey, { domain: string; action: string }> = {
  menh: { domain: 'cốt cách, tư duy chủ đạo và bản lĩnh tự thân', action: 'định hình phong thái hành xử cốt lõi' },
  phu_mau: { domain: 'nền nếp song thân, trưởng bối và môi trường giáo dưỡng', action: 'phản ánh sắc thái tương tác với bậc trên' },
  phuc_duc: { domain: 'đời sống nội tâm, căn cơ tinh thần và phúc ấm dòng tộc', action: 'chi phối sự tĩnh tại và chiều sâu tâm thức' },
  dien_trach: { domain: 'không gian cư trú, tích lũy điền sản và nề nếp gia đạo', action: 'biểu hiện tính ổn định hoặc biến đổi nơi ăn chốn ở' },
  quan_loc: { domain: 'định hướng sự nghiệp, phương thức làm việc và trách nhiệm xã hội', action: 'quy định phong cách chuyên môn và quản trị công việc' },
  no_boc: { domain: 'mạng lưới cộng sự, bằng hữu và người phối hợp', action: 'phản ánh chất lượng tương trợ trong tập thể' },
  thien_di: { domain: 'môi trường xã hội bên ngoài, xuất hành và vị thế giao tiếp', action: 'thể hiện cách thích ứng khi ra ngoài xã hội' },
  tat_ach: { domain: 'cơ địa thể chất, áp lực tiềm ẩn và cơ chế hồi phục', action: 'gợi ý cách giữ nhịp sinh hoạt, ăn ngủ và dưỡng sinh điều độ' },
  tai_bach: { domain: 'cách thức tạo lập, quản lý dòng tiền và quan niệm giá trị', action: 'định hình kỷ luật tài chính và nguồn lực' },
  tu_tuc: { domain: 'tương tác với thế hệ sau, hậu bối hoặc dự án ươm mầm', action: 'thể hiện tinh thần dẫn dắt và truyền thừa' },
  phu_the: { domain: 'quan hệ bạn đời, cam kết đồng hành và sự hòa hợp gắn bó', action: 'phản ánh kỳ vọng và cách ứng xử trong hôn nhân/đối tác sâu' },
  huynh_de: { domain: 'tình cảm anh chị em và sự sẻ chia ngang hàng', action: 'biểu hiện mức độ gắn kết và nương tựa lẫn nhau' },
};

interface MajorStarSeed {
  id: string;
  archetype: string;
  coreAttributes: string[];
  mieuVuong: string;
  dacBinh: string;
  hamDia: string;
  keyPalaces: Partial<Record<PalaceKey, string>>;
  supporting: string[];
  limiting: string[];
  tuHoa: Partial<Record<'Hóa Lộc' | 'Hóa Quyền' | 'Hóa Khoa' | 'Hóa Kỵ', string>>;
  temporal: string;
}

const MAJOR_SEEDS: readonly MajorStarSeed[] = [
  {
    id: 'tu_vi',
    archetype: 'Đế Tinh Bắc Đẩu — trung tâm điều phối, trọng danh dự, bao dung và quy củ',
    coreAttributes: ['Tư duy tổ chức & bao quát', 'Trọng uy tín & chuẩn mực', 'Cần quần thần (Tả Hữu, Khôi Việt, Xương Khúc) phụ tá'],
    mieuVuong: 'Tử Vi Miếu/Vượng phát huy trọn vẹn năng lực điều phối, điềm tĩnh, dễ quy tụ sự tín nhiệm khi có Tả Hữu hội chiếu.',
    dacBinh: 'Tử Vi Đắc/Bình địa giữ cốt cách tự trọng nhưng cần thêm cát tinh và nỗ lực thực tế để củng cố vị thế.',
    hamDia: 'Tử Vi không có cung Hãm tuyệt đối trong Nam Phái; tuy nhiên nếu thiếu Tả Hữu ("Cô Quân") mà gặp Không Kiếp, Kình Đà thì dễ cô độc, ôm đồm.',
    keyPalaces: {
      menh: 'Tử Vi tọa Mệnh tạo khí chất điềm đạm, tự trọng cao, thiên về vai trò tổ chức hoặc định hướng; cần có đội ngũ và cát tinh phò tá để tránh tự gánh vác một mình.',
      quan_loc: 'Tử Vi cư Quan Lộc hợp công việc quản trị, hoạch định, điều phối hệ thống hoặc chuyên môn đòi hỏi chuẩn mực và trách nhiệm cao.',
      tai_bach: 'Tử Vi cư Tài Bạch trọng nguồn thu minh bạch, ổn định theo vị thế chuyên môn hơn là đầu cơ ngắn hạn; càng bền vững khi có nền tảng quản trị tích lũy rõ ràng.',
      phu_the: 'Tử Vi cư Phu Thê thường đề cao sự tôn trọng và nề nếp ở người đồng hành; cần lắng nghe mềm mỏng để giảm áp lực kỳ vọng lên bạn đời.',
    },
    supporting: ['Tả Phụ – Hữu Bật ("Quân thần khánh hội")', 'Thiên Phủ / Thiên Tướng triều viên', 'Văn Xương – Văn Khúc, Thiên Khôi – Thiên Việt', 'Hóa Khoa, Hóa Quyền'],
    limiting: ['Vắng bóng Tả Hữu ("Cô quân")', 'Hội Kình Dương, Đà La, Địa Không, Địa Kiếp làm tăng biến động và sự cô lập'],
    tuHoa: {
      'Hóa Quyền': 'Can Nhâm Tử Vi Hóa Quyền tăng tính quyết đoán và năng lực dẫn dắt, nhưng cần tiết chế sự cứng rắn.',
      'Hóa Khoa': 'Can Ất Tử Vi Hóa Khoa làm sáng rõ uy tín học thuật, danh tiếng thanh nhã và khả năng hóa giải bất đồng.',
    },
    temporal: 'Khi Đại Hạn hoặc Lưu Niên nhập cung có Tử Vi cát hội, thường nổi bật nhu cầu nâng tầm trách nhiệm, chuẩn hóa vị thế hoặc đảm nhận vai trò điều phối mới.',
  },
  {
    id: 'thien_co',
    archetype: 'Mưu Tinh Nam–Bắc — linh hoạt, phân tích chiến lược, giàu sáng kiến và thích nghi nhanh',
    coreAttributes: ['Tư duy phân tích & mưu lược', 'Nhạy bén với biến chuyển', 'Dễ suy nghĩ nhiều nếu gặp sát/kỵ'],
    mieuVuong: 'Thiên Cơ Miếu/Vượng sắc bén về kế hoạch, kỹ thuật, nghiên cứu và tham mưu có chiều sâu.',
    dacBinh: 'Thiên Cơ Đắc/Bình linh hoạt nhưng cần kiên định mục tiêu dài hạn để tránh phân tán nhiều hướng.',
    hamDia: 'Thiên Cơ Hãm địa (Sửu/Mùi) dễ lo âu, thay đổi kế hoạch liên tục; cần kỷ luật thực thi và cát tinh nâng đỡ.',
    keyPalaces: {
      menh: 'Thiên Cơ tọa Mệnh chủ trí tuệ mẫn tiệp, ham học hỏi, giỏi phân tích hệ thống; cần rèn sự tĩnh định để không quá tải tâm trí.',
      quan_loc: 'Thiên Cơ cư Quan Lộc phù hợp tham mưu, công nghệ, thiết kế quy trình, giảng dạy hoặc điều phối đa nhiệm.',
      tai_bach: 'Thiên Cơ cư Tài Bạch tạo nguồn lực nhờ chất xám, chuyên môn và sự xoay xở linh hoạt; không nên để dòng tiền biến động cảm tính.',
      phu_the: 'Thiên Cơ cư Phu Thê coi trọng sự đồng điệu trí tuệ và giao tiếp; cần nhất quán cam kết khi gặp áp lực bên ngoài.',
    },
    supporting: ['Thiên Lương, Thái Âm, Thiên Đồng ("Cơ Nguyệt Đồng Lương")', 'Văn Xương – Văn Khúc, Hóa Khoa, Hóa Lộc'],
    limiting: ['Hóa Kỵ (Can Mậu) dễ gây quá tải suy nghĩ hoặc hiểu lầm thông tin', 'Hỏa Tinh, Linh Tinh, Kình Đà làm tăng tính bồn chồn'],
    tuHoa: {
      'Hóa Lộc': 'Can Ất Thiên Cơ Hóa Lộc mở ra cơ hội mới từ sáng kiến, tri thức và chuyển đổi linh hoạt.',
      'Hóa Quyền': 'Can Bính Thiên Cơ Hóa Quyền giúp mưu lược đi kèm quyết tâm triển khai thực tế.',
      'Hóa Khoa': 'Can Đinh Thiên Cơ Hóa Khoa rất lợi cho nghiên cứu, học thuật, tư vấn chuyên môn.',
      'Hóa Kỵ': 'Can Mậu Thiên Cơ Hóa Kỵ nhắc nhở tránh suy tính quá mức và kiểm chứng kỹ thông tin trước khi quyết.',
    },
    temporal: 'Đến hạn Thiên Cơ thường xuất hiện sự dịch chuyển kế hoạch, học kỹ năng mới hoặc tái cấu trúc phương pháp làm việc.',
  },
  {
    id: 'thai_duong',
    archetype: 'Quý Tinh Nhật Tượng — quang minh, hướng ngoại, cống hiến và lan tỏa ảnh hưởng',
    coreAttributes: ['Quang minh & cởi mở', 'Trọng danh dự & trách nhiệm cộng đồng', 'Phụ thuộc mạnh vào độ sáng ngày/đêm (Dần–Ngọ vs Dậu–Sửu)'],
    mieuVuong: 'Thái Dương Miếu/Vượng (Dần, Mão, Thìn, Tỵ, Ngọ) sáng sủa, nhiệt huyết, dễ đạt uy tín công khai và được quý nhân trợ lực.',
    dacBinh: 'Thái Dương Đắc/Bình (Mùi, Thân) ánh nắng xế chiều: khởi đầu tận tâm nhưng cần bền sức về hậu vận.',
    hamDia: 'Thái Dương Hãm địa (Dậu, Tuất, Hợi, Tý, Sửu) vất vả âm thầm, hay lo toan cho người khác trước khi nhận lại sự ghi nhận.',
    keyPalaces: {
      menh: 'Thái Dương tọa Mệnh chủ tính cách thẳng thắn, quang minh, trọng chữ tín và sẵn sàng gánh vác trách nhiệm tập thể.',
      quan_loc: 'Thái Dương cư Quan Lộc nổi bật ở các lĩnh vực đối ngoại, truyền thông, giáo dục, quản lý công hoặc dịch vụ cộng đồng.',
      tai_bach: 'Thái Dương cư Tài Bạch thường "trọng danh hơn lợi", tài chính gắn với uy tín và thường hay chi dùng hỗ trợ gia đình/tập thể.',
      phu_the: 'Thái Dương cư Phu Thê đem lại người đồng hành thẳng thắn, có trách nhiệm; đôi bên cần giữ đối thoại ôn hòa, tránh tranh luận gay gắt vì tự ái.',
    },
    supporting: ['Thái Âm sáng chiếu, Thiên Lương + Văn Xương + Lộc Tồn ("Dương Lương Xương Lộc")', 'Tam Thai – Bát Tọa, Ân Quang – Thiên Quý'],
    limiting: ['Hóa Kỵ (Can Giáp) làm tăng áp lực thị phi và hao tổn tâm lực', 'Kình Đà, Không Kiếp khi Thái Dương đã Hãm địa'],
    tuHoa: {
      'Hóa Lộc': 'Can Canh Thái Dương Hóa Lộc giúp uy tín chuyên môn chuyển hóa thuận lợi thành nguồn lực thực tế.',
      'Hóa Quyền': 'Can Tân Thái Dương Hóa Quyền gia tăng sức ảnh hưởng tổ chức và tiếng nói đối ngoại.',
      'Hóa Kỵ': 'Can Giáp Thái Dương Hóa Kỵ dễ gặp áp lực trách nhiệm, hiểu lầm công khai hoặc mỏi mệt thị lực/tinh thần.',
    },
    temporal: 'Vận hạn gặp Thái Dương sáng hội cát tinh thuận cho mở rộng uy tín, công bố dự án hoặc bước ra môi trường rộng lớn hơn.',
  },
  {
    id: 'vu_khuc',
    archetype: 'Chính Tài Tinh Bắc Đẩu — cương nghị, thực tiễn, kỷ luật thực thi và quản trị nguồn lực',
    coreAttributes: ['Thực tế & dứt khoát', 'Giỏi quản trị tài lực & vận hành', 'Hơi khô cứng về cảm xúc nếu thiếu cát tinh mềm hóa'],
    mieuVuong: 'Vũ Khúc Miếu/Vượng bền bỉ, kỷ luật cao, biến kế hoạch thành kết quả cụ thể và tích lũy vững chắc.',
    dacBinh: 'Vũ Khúc Đắc/Bình chăm chỉ, tự lập, cần chú trọng sự mềm dẻo trong phối hợp con người.',
    hamDia: 'Vũ Khúc không có Hãm nặng trong bảng chuẩn Nam Phái (chủ yếu Bình tại Mão/Tỵ/Dậu/Hợi), nhưng khi gặp áp lực sát kỵ dễ căng thẳng tài chính và áp lực nguyên tắc.',
    keyPalaces: {
      menh: 'Vũ Khúc tọa Mệnh tạo phong thái quyết đoán, trọng hiệu quả thực chất, nói ít làm nhiều; nên nuôi dưỡng chiều sâu cảm xúc để tránh cô đơn.',
      quan_loc: 'Vũ Khúc cư Quan Lộc rất hợp tài chính, kỹ thuật, vận hành, sản xuất, kiểm toán hoặc quản trị dự án thực chiến.',
      tai_bach: 'Vũ Khúc cư Tài Bạch ("Tài tinh đắc vị") có năng lực tạo lập và giữ kỷ luật ngân sách rõ ràng, quản trị nguồn lực bài bản và bền bỉ.',
      phu_the: 'Vũ Khúc cư Phu Thê thực tế trong đời sống chung nhưng dễ khô khan lời nói; cần sự nhường nhịn ấm áp.',
    },
    supporting: ['Thiên Phủ, Thiên Tướng, Thất Sát, Tham Lang (tại Sửu/Mùi sau tuổi trung niên)', 'Lộc Tồn, Hóa Lộc, Hóa Quyền'],
    limiting: ['Hóa Kỵ (Can Nhâm) kèm Kình Đà / Không Kiếp gây tắc nghẽn dòng tiền hoặc tranh chấp nguyên tắc', 'Cô Thần – Quả Tú làm tăng nét khép kín'],
    tuHoa: {
      'Hóa Lộc': 'Can Kỷ Vũ Khúc Hóa Lộc rất thuận cho hiệu suất công việc và tích lũy tài sản thực chất.',
      'Hóa Quyền': 'Can Canh Vũ Khúc Hóa Quyền củng cố quyền điều hành thực tế và kỷ luật tài chính.',
      'Hóa Khoa': 'Can Giáp Vũ Khúc Hóa Khoa mang lại danh tiếng chuyên môn minh bạch, làm dịu tính cương cứng của Kim.',
      'Hóa Kỵ': 'Can Nhâm Vũ Khúc Hóa Kỵ cần thận trọng cam kết tài chính, hợp đồng và tránh quyết định cứng nhắc.',
    },
    temporal: 'Vận hạn qua Vũ Khúc thường đặt trọng tâm vào bài toán tài chính, hiệu quả thực thi và trách nhiệm vật chất.',
  },
  {
    id: 'thien_dong',
    archetype: 'Phúc Tinh Nam Đẩu — ôn hòa, nhân hậu, giàu cảm xúc nghệ thuật và khả năng tái tạo',
    coreAttributes: ['Ôn nhu & bao dung', 'Ưa đời sống tinh thần hài hòa', 'Cần động lực rèn luyện để tránh an phận'],
    mieuVuong: 'Thiên Đồng Miếu/Vượng nhân hậu, lạc quan, dễ hóa giải căng thẳng và xây dựng thiện cảm bền vững.',
    dacBinh: 'Thiên Đồng Đắc/Bình linh hoạt, trải qua thử thách ban đầu mới định hình nền tảng ổn định ("bạch thủ thành gia").',
    hamDia: 'Thiên Đồng Hãm địa (Sửu, Ngọ, Mùi) dễ dao động cảm xúc, thay đổi môi trường nhiều lần trước khi an định.',
    keyPalaces: {
      menh: 'Thiên Đồng tọa Mệnh chủ tâm tính hiền hòa, giàu đồng cảm, chuộng văn hóa – thẩm mỹ; đôi khi cần một chút thử thách để bật dậy nội lực.',
      quan_loc: 'Thiên Đồng cư Quan Lộc hợp dịch vụ nhân văn, văn hóa, chăm sóc khách hàng, giáo dục, ẩm thực hoặc sáng tạo nội dung.',
      tai_bach: 'Thiên Đồng cư Tài Bạch thường tích lũy từ tay trắng bằng uy tín thân thiện, dòng tiền đều đặn khi tâm thế ổn định.',
      phu_the: 'Thiên Đồng cư Phu Thê hướng tới đời sống tình cảm nhẹ nhàng, sẻ chia; cần trưởng thành trong đối thoại khi có bất đồng.',
    },
    supporting: ['Thiên Lương, Thái Âm (tại Tý), Văn Xương – Văn Khúc, Hóa Lộc, Hóa Quyền'],
    limiting: ['Hóa Kỵ (Can Canh) gây nhạy cảm cảm xúc, dễ tủi thân hoặc trì hoãn', 'Kình Đà, Hỏa Linh làm xáo trộn sự an tĩnh'],
    tuHoa: {
      'Hóa Lộc': 'Can Bính Thiên Đồng Hóa Lộc tăng phúc khí, nhân duyên thuận hòa nhưng cần giữ kỷ luật làm việc.',
      'Hóa Quyền': 'Can Đinh Thiên Đồng Hóa Quyền bổ sung tính chủ động và nghị lực rất quý cho Phúc tinh.',
      'Hóa Kỵ': 'Can Canh Thiên Đồng Hóa Kỵ dễ trăn trở nội tâm hoặc vướng bận chuyện tình cảm/gia đạo.',
    },
    temporal: 'Hạn gặp Thiên Đồng cát lợi thích hợp hồi phục tinh thần, mở rộng quan hệ thiện lành hoặc đổi mới hướng đi nhẹ nhàng.',
  },
  {
    id: 'liem_trinh',
    archetype: 'Tù Tinh & Đào Hoa Thứ — nguyên tắc sắc sảo, kỷ cương cao song hành nội tâm mãnh liệt',
    coreAttributes: ['Chính trực & rạch ròi quy tắc', 'Cảm xúc sâu sắc, cá tính rõ nét', 'Nhạy cảm với Hình – Kỵ – Sát'],
    mieuVuong: 'Liêm Trinh Miếu/Vượng giữ kỷ cương vững, liêm chính, có sức hút cá nhân và bản lĩnh xử lý việc khó.',
    dacBinh: 'Liêm Trinh Đắc/Bình sắc sảo, làm việc có nguyên tắc nhưng cần giữ hòa khí trong giao tiếp.',
    hamDia: 'Liêm Trinh Hãm địa (Mão, Tỵ, Dậu, Hợi) nếu gặp nhiều sát kỵ hình tinh hội tụ dễ vướng tranh chấp quy định hoặc xung đột cảm xúc.',
    keyPalaces: {
      menh: 'Liêm Trinh tọa Mệnh tạo cá tính rõ rệt, tự tôn cao, làm việc có lề lối nhưng nội tâm giàu đam mê; rất cần sự mềm dẻo và cát tinh để dung hòa.',
      quan_loc: 'Liêm Trinh cư Quan Lộc ("Quan lộc chủ") hợp pháp chế, kiểm soát nội bộ, hành chính, kỹ thuật chính xác hoặc nghệ thuật biểu đạt.',
      tai_bach: 'Liêm Trinh cư Tài Bạch kiếm tiền trong môi trường cạnh tranh rõ quy chuẩn; luôn cần minh bạch thủ tục và tránh mạo hiểm pháp lý.',
      phu_the: 'Liêm Trinh cư Phu Thê tình cảm sâu đậm nhưng dễ khắt khe; cần tôn trọng ranh giới và sự mềm mỏng.',
    },
    supporting: ['Thiên Phủ, Thiên Tướng ("Liêm Tướng"), Lộc Tồn, Hóa Lộc (Can Giáp), Văn Xương – Văn Khúc'],
    limiting: ['Hóa Kỵ (Can Bính) + Thiên Hình / Bạch Hổ / Kình Đà dễ sinh va chạm thủ tục, quy chế'],
    tuHoa: {
      'Hóa Lộc': 'Can Giáp Liêm Trinh Hóa Lộc làm mềm tính cương khắc, giúp kỷ luật và nhân duyên song hành thuận lợi.',
      'Hóa Kỵ': 'Can Bính Liêm Trinh Hóa Kỵ cảnh báo kiểm soát chặt thủ tục, cảm xúc và tránh tranh cãi cực đoan.',
    },
    temporal: 'Vận hạn qua Liêm Trinh cần thượng tôn quy tắc, minh bạch giấy tờ và giữ tâm bình hòa trong các mối quan hệ.',
  },
  {
    id: 'thien_phu',
    archetype: 'Lệnh Tinh & Tài Khố Nam Đẩu — kho tàng bảo toàn, thận trọng, ổn định và che chở',
    coreAttributes: ['Quản trị tích lũy & bảo toàn', 'Điềm tĩnh, thực tế, trọng an toàn', 'Phát huy tối đa khi kho có Lộc (Lộc Tồn / Hóa Lộc)'],
    mieuVuong: 'Thiên Phủ Miếu/Vượng vững chãi, giỏi giữ gìn cơ nghiệp, bao dung và đáng tin cậy.',
    dacBinh: 'Thiên Phủ Đắc/Bình ổn định, cẩn trọng; cần có Lộc để tránh thế "Lộ khố / Không khố" (kho trống).',
    hamDia: 'Thiên Phủ không có cung Hãm trong Nam Phái, nhưng kỵ sát hao tinh và Tuần/Triệt xâm phạm làm giảm khả năng tích tụ kho tàng.',
    keyPalaces: {
      menh: 'Thiên Phủ tọa Mệnh tạo phong thái chững chạc, cẩn trọng, có năng lực quản lý nguồn lực và giữ chữ tín lâu dài.',
      quan_loc: 'Thiên Phủ cư Quan Lộc hợp ngân hàng, tài chính, hậu cần, quản trị tài sản, hành chính hoặc vận hành bền vững.',
      tai_bach: 'Thiên Phủ cư Tài Bạch là kho giữ tiền cẩn mật, ưu tiên tích lũy an toàn hơn mạo hiểm.',
      phu_the: 'Thiên Phủ cư Phu Thê hướng tới gia đạo ổn định, bạn đời biết vun vén và coi trọng nền tảng lâu dài.',
    },
    supporting: ['Thiên Tướng ("Phủ Tướng triều viên"), Tử Vi, Vũ Khúc, Lộc Tồn / Hóa Lộc, Tả Hữu'],
    limiting: ['Địa Không – Địa Kiếp, Đại/Tiểu Hao gây thế "Không khố" (hình thức vững nhưng dòng tiền hao tán)'],
    tuHoa: {},
    temporal: 'Đến hạn Thiên Phủ thuận cho củng cố tích lũy, kiện toàn hệ thống và bảo vệ thành quả thay vì mạo hiểm dàn trải.',
  },
  {
    id: 'thai_am',
    archetype: 'Phú Tinh Nguyệt Tượng — tinh tế, tích lũy bền bỉ, chiều sâu nội tâm và điền sản',
    coreAttributes: ['Nhạy cảm, thấu đáo & giàu thẩm mỹ', 'Tích lũy tài sản & điền trạch dài hạn', 'Độ sáng phụ thuộc ban đêm (Dậu–Sửu sáng, Dần–Ngọ hãm)'],
    mieuVuong: 'Thái Âm Miếu/Vượng (Dậu, Tuất, Hợi, Tý, Sửu) trong sáng, điềm tĩnh, thuận lợi về tích lũy tài sản, học thuật và đời sống gia đình.',
    dacBinh: 'Thái Âm Đắc/Bình (Mùi, Thân) mềm mỏng, cần chủ động hơn trong quyết định lớn.',
    hamDia: 'Thái Âm Hãm địa (Dần, Mão, Thìn, Tỵ, Ngọ) dễ ưu tư nội tâm, hay lo lắng âm thầm cho người thân.',
    keyPalaces: {
      menh: 'Thái Âm tọa Mệnh chủ tâm hồn tinh tế, quan sát sâu, chu đáo; giàu nét thanh nhã nội tâm và có năng lực tích lũy bền bỉ.',
      quan_loc: 'Thái Âm cư Quan Lộc hợp nghiên cứu, tài chính – đầu tư dài hạn, bất động sản, nghệ thuật, y dược hoặc tư vấn.',
      tai_bach: 'Thái Âm cư Tài Bạch tích lũy âm thầm, bền chắc theo thời gian, phù hợp chiến lược quản trị tài sản đều đặn và kín đáo.',
      phu_the: 'Thái Âm cư Phu Thê mang sắc thái dịu dàng, tinh tế và chu đáo trong chăm sóc gia đình; nên chủ động chia sẻ cảm xúc thẳng thắn thay vì giữ kín trong lòng.',
    },
    supporting: ['Thái Dương sáng hội, Văn Xương – Văn Khúc, Lộc Tồn, Tả Hữu, Hóa Lộc / Quyền / Khoa'],
    limiting: ['Hóa Kỵ (Can Ất) khi Thái Âm Hãm gây nhạy cảm nội tâm hoặc hao hụt tài chính do cả nể', 'Kình Đà, Không Kiếp'],
    tuHoa: {
      'Hóa Lộc': 'Can Đinh Thái Âm Hóa Lộc rất đẹp cho tích lũy tài chính, điền sản và sự thư thái nội tâm.',
      'Hóa Quyền': 'Can Mậu Thái Âm Hóa Quyền tăng bản lĩnh tự chủ và khả năng quản trị tài lực ngầm.',
      'Hóa Khoa': 'Can Canh & Can Quý Thái Âm Hóa Khoa nâng cao uy tín tri thức, sự tinh tế và danh dự êm đềm.',
      'Hóa Kỵ': 'Can Ất Thái Âm Hóa Kỵ nhắc nhở minh bạch sổ sách tài chính và giải tỏa áp lực cảm xúc kịp thời.',
    },
    temporal: 'Vận hạn gặp Thái Âm sáng lợi cho tích lũy nhà cửa, tài sản dài hạn, học tập chiều sâu và chăm lo gia đạo.',
  },
  {
    id: 'tham_lang',
    archetype: 'Chính Đào Hoa & Dục Vọng Khai Phá — đa tài, giao tế rộng, khát vọng đổi mới và trải nghiệm',
    coreAttributes: ['Giao tiếp cuốn hút & linh hoạt', 'Ham khám phá từ nghệ thuật đến triết lý/tâm linh', 'Biến hóa mạnh khi gặp Hỏa/Linh tại Tứ Mộ'],
    mieuVuong: 'Tham Lang Miếu/Vượng (Sửu, Mùi, Thìn, Tuất, Tý, Ngọ) năng động, giỏi đối ngoại, càng trưởng thành càng biết chắt lọc mục tiêu.',
    dacBinh: 'Tham Lang Bình (Dần, Thân) thực tế, biết xoay xở trong môi trường cạnh tranh.',
    hamDia: 'Tham Lang Hãm địa (Mão, Tỵ, Dậu, Hợi) dễ phân tâm bởi nhiều sở thích hoặc cảm xúc nhất thời; cần giữ kỷ luật bản thân.',
    keyPalaces: {
      menh: 'Tham Lang tọa Mệnh đa tài, nhạy bén nhân tâm, thích cái mới; về trung hậu vận thường chuyển hóa sang chiều sâu học thuật hoặc tu dưỡng.',
      quan_loc: 'Tham Lang cư Quan Lộc hợp kinh doanh, đối ngoại, giải trí, thương mại, ngoại giao hoặc lĩnh vực đổi mới sáng tạo.',
      tai_bach: 'Tham Lang cư Tài Bạch nhạy với cơ hội thị trường và khả năng xoay chuyển nguồn thu đa dạng; rất cần kỷ luật quản trị rủi ro để giữ trọn thành quả.',
      phu_the: 'Tham Lang cư Phu Thê đời sống tình cảm phong phú, cuốn hút; kết hôn muộn hoặc cùng chia sẻ mục tiêu phát triển sẽ bền vững hơn.',
    },
    supporting: ['Hỏa Tinh / Linh Tinh tại Thìn, Tuất, Sửu, Mùi ("Tham Hỏa / Tham Linh tương phùng")', 'Vũ Khúc (Sửu/Mùi), Hóa Lộc, Hóa Quyền'],
    limiting: ['Hóa Kỵ (Can Quý) làm khát vọng dễ lệch nhịp thực tế', 'Đào Hoa + Thiên Riêu + Kình Đà tại cung Hãm gây xao nhãng tình cảm'],
    tuHoa: {
      'Hóa Lộc': 'Can Mậu Tham Lang Hóa Lộc tăng duyên giao tế, cơ hội thương mại và sự hào sảng.',
      'Hóa Quyền': 'Can Kỷ Tham Lang Hóa Quyền biến khát vọng thành hành động có tổ chức và sức thuyết phục.',
      'Hóa Kỵ': 'Can Quý Tham Lang Hóa Kỵ nhắc nhở tiết chế ham muốn dàn trải, tập trung vào một mục tiêu cốt lõi.',
    },
    temporal: 'Hạn qua Tham Lang thường mở ra môi trường giao tế mới, khao khát bứt phá hoặc thay đổi phong cách sống.',
  },
  {
    id: 'cu_mon',
    archetype: 'Ám Tinh Bắc Đẩu — phản biện sắc sảo, ngôn ngữ chuyên sâu, truy tìm bản chất sự việc',
    coreAttributes: ['Tư duy phản biện & nghiên cứu gốc rễ', 'Năng lực ngôn ngữ, lập luận & thuyết trình', 'Dễ vướng thị phi lời nói khi Hãm hoặc gặp Hóa Kỵ'],
    mieuVuong: 'Cự Môn Miếu/Vượng (Dần, Thân, Mão, Dậu, Tý, Ngọ, Hợi) lập luận chặt chẽ, biến tài ăn nói và chuyên môn sâu thành uy tín ("Thạch trung ẩn ngọc" tại Tý/Ngọ khi có Khoa/Quyền/Lộc).',
    dacBinh: 'Cự Môn trung bình cần dùng chuyên môn thực chứng thay cho tranh biện hơn thua.',
    hamDia: 'Cự Môn Hãm địa (Sửu, Mùi, Thìn, Tuất, Tỵ) dễ gặp bất đồng quan điểm, hiểu lầm câu chữ; cần ánh sáng minh bạch, chuẩn hóa ngôn từ và chứng cứ rõ ràng.',
    keyPalaces: {
      menh: 'Cự Môn tọa Mệnh có óc quan sát tỉ mỉ, không tin điều hời hợt, giỏi lập luận; khi tu dưỡng lời nói ôn hòa sẽ trở thành chuyên gia sâu sắc.',
      quan_loc: 'Cự Môn cư Quan Lộc rất hợp luật, giảng dạy, nghiên cứu, dịch thuật, truyền thông, kiểm định hoặc tư vấn chuyên sâu.',
      tai_bach: 'Cự Môn cư Tài Bạch tạo thu nhập nhờ chuyên môn tư vấn, ngôn ngữ, đàm phán hoặc giải quyết bài toán khó.',
      phu_the: 'Cự Môn cư Phu Thê dễ thẳng lời gây chạnh lòng; cần giao tiếp xây dựng và tránh soi xét tiểu tiết.',
    },
    supporting: ['Thái Dương sáng ("Cự Nhật"), Thiên Cơ ("Cự Cơ Mão Dậu"), Hóa Lộc / Hóa Quyền / Hóa Khoa'],
    limiting: ['Hóa Kỵ (Can Đinh) + Kình Đà / Hỏa Linh dễ sinh tranh cãi, thị phi hợp đồng hoặc hiểu lầm kéo dài'],
    tuHoa: {
      'Hóa Lộc': 'Can Tân Cự Môn Hóa Lộc giúp lời nói có sức thuyết phục ấm áp, thuận lợi cho giảng dạy và thương lượng.',
      'Hóa Quyền': 'Can Quý Cự Môn Hóa Quyền làm lập luận đanh thép, có trọng lượng chuyên môn cao.',
      'Hóa Kỵ': 'Can Đinh Cự Môn Hóa Kỵ cần hết sức cẩn trọng phát ngôn, văn bản cam kết và tránh cuốn vào thị phi.',
    },
    temporal: 'Đến hạn Cự Môn nên ưu tiên làm rõ điều khoản văn bản, lắng nghe đa chiều và tránh tranh chấp khẩu thiệt.',
  },
  {
    id: 'thien_tuong',
    archetype: 'Ấn Tinh Nam Đẩu — chuẩn mực, công tâm, phò tá tin cậy và giữ gìn thể diện',
    coreAttributes: ['Trọng chữ tín & công bằng', 'Khả năng điều hòa & đại diện tổ chức', 'Chịu ảnh hưởng mạnh từ cặp Giáp cung ("Phùng Phủ khán Tướng")'],
    mieuVuong: 'Thiên Tướng Miếu/Vượng đĩnh đạc, trung hậu, giỏi giữ quy trình và tạo dựng lòng tin bền vững.',
    dacBinh: 'Thiên Tướng Đắc địa điềm đạm, làm tốt vai trò phối hợp và kiểm soát chất lượng.',
    hamDia: 'Thiên Tướng Hãm địa (Mão, Dậu) hoặc bị Hình–Kỵ giáp ("Hình Kỵ giáp Ấn") dễ chịu sức ép quy chế hoặc gánh trách nhiệm thay người khác.',
    keyPalaces: {
      menh: 'Thiên Tướng tọa Mệnh tạo phong thái lịch thiệp, trọng nguyên tắc, thích giúp người và giữ chữ tín.',
      quan_loc: 'Thiên Tướng cư Quan Lộc hợp nhân sự, hành chính, ngoại giao, pháp chế, thư ký điều hành hoặc kiểm định tiêu chuẩn.',
      tai_bach: 'Thiên Tướng cư Tài Bạch thu nhập ổn định gắn với chức trách và uy tín tổ chức, luôn song hành với Thiên Phủ trong Tam hợp.',
      phu_the: 'Thiên Tướng cư Phu Thê coi trọng lễ nghĩa và sự tương xứng, đời sống chung ổn định khi giữ sự thấu hiểu hai chiều.',
    },
    supporting: ['Thiên Phủ tam hợp ("Phủ Tướng triều viên"), Tử Vi, Vũ Khúc, Tài Ấm giáp Ấn (Hóa Lộc + Thiên Lương giáp)'],
    limiting: ['Hình Kỵ giáp Ấn (Hóa Kỵ / Kình Dương + Thiên Lương giáp), Tuần / Triệt đóng ngay cung Ấn tinh'],
    tuHoa: {},
    temporal: 'Vận hạn gặp Thiên Tướng liên quan nhiều đến chữ ký, ủy quyền, hồ sơ chức danh và uy tín đại diện.',
  },
  {
    id: 'thien_luong',
    archetype: 'Ấm Tinh Nam Đẩu — che chở, nguyên tắc đạo lý, học thuật thanh cao và hóa giải',
    coreAttributes: ['Trọng đạo lý & chiều sâu kinh nghiệm', 'Năng lực hướng dẫn, cố vấn & hóa giải khó khăn', 'Không ưa đầu cơ tiền bạc thuần túy'],
    mieuVuong: 'Thiên Lương Miếu/Vượng điềm tĩnh, nhân hậu, có uy tín cố vấn, gặp việc khó thường bình tĩnh tháo gỡ.',
    dacBinh: 'Thiên Lương Đắc địa hiền lành, cẩn trọng, có quý nhân trưởng bối nâng đỡ.',
    hamDia: 'Thiên Lương Hãm địa (Tỵ, Thân, Hợi) thích tự do xê dịch, dễ đổi hướng nghề nghiệp hoặc lo nghĩ chuyện người thân.',
    keyPalaces: {
      menh: 'Thiên Lương tọa Mệnh mang phong thái trưởng thành sớm, trọng nguyên tắc đạo đức, hợp vai trò thầy giáo, cố vấn, nghiên cứu.',
      quan_loc: 'Thiên Lương cư Quan Lộc rất hợp giáo dục, y dược, thanh tra, kiểm toán, công tác xã hội hoặc cố vấn độc lập.',
      tai_bach: 'Thiên Lương cư Tài Bạch ("Ấm tinh không chủ tài lộc bạo phát") bền vững khi thu nhập đến từ danh tiếng chuyên môn và sự minh bạch.',
      phu_the: 'Thiên Lương cư Phu Thê bạn đời thường chững chạc, biết quan tâm che chở; đôi khi hơi nghiêm khắc như bậc đàn anh/đàn chị.',
    },
    supporting: ['Thái Dương sáng ("Nhật Lương"), Thiên Cơ ("Cơ Lương"), Văn Xương – Văn Khúc, Hóa Khoa, Hóa Lộc'],
    limiting: ['Không Kiếp, Kình Đà tại Tỵ/Hợi làm tăng tính phiêu bạt và va vấp quan điểm'],
    tuHoa: {
      'Hóa Lộc': 'Can Nhâm Thiên Lương Hóa Lộc mang lại phúc ấm, sự nâng đỡ từ trưởng bối/tổ chức; nên dùng lộc một cách thanh bạch.',
      'Hóa Quyền': 'Can Ất Thiên Lương Hóa Quyền tăng uy tín giám sát, giảng dạy nhưng cần tránh áp đặt đạo lý.',
      'Hóa Khoa': 'Can Kỷ Thiên Lương Hóa Khoa cực kỳ sáng về học thuật, nghiên cứu, sư phạm và uy tín thanh liêm.',
    },
    temporal: 'Đến hạn Thiên Lương thuận cho học hỏi chuyên sâu, chuẩn hóa quy trình hoặc tìm lời khuyên từ bậc chuyên gia.',
  },
  {
    id: 'that_sat',
    archetype: 'Tướng Tinh Nam Đẩu — quyết liệt, tự lực khai mở, bản lĩnh chịu áp lực cao',
    coreAttributes: ['Độc lập & quyết đoán cao', 'Dám đối diện thử thách để mở lối riêng', 'Biến động lớn nếu thiếu cát tinh điều hòa'],
    mieuVuong: 'Thất Sát Miếu/Vượng (Dần, Thân, Tý, Ngọ) có khí phách tiên phong ("Thất Sát triều đẩu / ngưỡng đẩu"), hành động dứt khoát và gặt hái thành tựu qua thực chiến.',
    dacBinh: 'Thất Sát Đắc/Bình (Sửu, Mùi, Tỵ, Hợi) kiên cường, tự lập qua nhiều bước ngoặt rèn giũa.',
    hamDia: 'Thất Sát Hãm địa (Mão, Dậu, Thìn, Tuất) gặp thêm tứ sát dễ nóng vội, chịu nhiều áp lực cạnh tranh; cần tĩnh tâm và có kế hoạch dự phòng.',
    keyPalaces: {
      menh: 'Thất Sát tọa Mệnh chủ ý chí tự cường mạnh mẽ, ghét sự phụ thuộc, càng trong hoàn cảnh khó càng bộc lộ bản lĩnh.',
      quan_loc: 'Thất Sát cư Quan Lộc hợp kỹ thuật mũi nhọn, điều hành hiện trường, khởi nghiệp, chấn chỉnh vận hành hoặc ngành nghề kỷ luật cao.',
      tai_bach: 'Thất Sát cư Tài Bạch quyết đoán trong nắm bắt cơ hội, cần thiết lập quỹ dự phòng để giữ nhịp ổn định lâu dài.',
      phu_the: 'Thất Sát cư Phu Thê tình cảm dứt khoát nhưng cá tính đôi bên đều mạnh; tôn trọng không gian độc lập giúp quan hệ bền hơn.',
    },
    supporting: ['Tử Vi đồng cung (Tỵ/Hợi — "Hóa Sát vi Quyền"), Lộc Tồn / Hóa Lộc, Tả Hữu, Khôi Việt'],
    limiting: ['Kình Dương, Đà La, Địa Không, Địa Kiếp, Thiên Hình hội dày làm tăng rủi ro va chạm và hao sức'],
    tuHoa: {},
    temporal: 'Vận hạn qua Thất Sát thường đánh dấu giai đoạn phải tự ra quyết định dứt khoát, tái cơ cấu hoặc nhận nhiệm vụ thử thách.',
  },
  {
    id: 'pha_quan',
    archetype: 'Tiên Phong Hao Tinh Bắc Đẩu — phá cũ lập mới, cải cách táo bạo và không ngại thay đổi',
    coreAttributes: ['Tinh thần đổi mới & khai phá', 'Không chấp nhận lối mòn trì trệ', 'Dễ hao tán công sức nếu thiếu Lộc và quy hoạch sau khi phá'],
    mieuVuong: 'Phá Quân Miếu/Vượng (Tý, Ngọ, Sửu, Mùi) dám cải tổ đúng lúc ("Anh tinh nhập miếu"), mở ra cục diện mới có giá trị thực chất.',
    dacBinh: 'Phá Quân Đắc địa (Thìn, Tuất) có năng lực xoay chuyển tình thế nhưng cần kiểm soát tiến độ.',
    hamDia: 'Phá Quân Hãm địa (Dần, Thân, Mão, Dậu, Tỵ, Hợi) dễ thay đổi dở dang, hao tâm tổn sức nếu thiếu kỷ luật hoàn tất.',
    keyPalaces: {
      menh: 'Phá Quân tọa Mệnh chủ cá tính tiên phong, thẳng thắn, luôn muốn tự tay cải tiến mọi việc; thành công lớn khi học được nghệ thuật "lập sau khi phá".',
      quan_loc: 'Phá Quân cư Quan Lộc hợp R&D, tái cấu trúc doanh nghiệp, kỹ thuật sáng tạo, logistics hoặc lĩnh vực đòi hỏi đổi mới liên tục.',
      tai_bach: 'Phá Quân cư Tài Bạch dòng tiền thường luân chuyển vào đầu tư/đổi mới trước rồi mới thu về; rất cần kỷ luật giữ nguồn tích lũy để tụ tài bền vững.',
      phu_the: 'Phá Quân cư Phu Thê dễ trải qua thử thách thấu hiểu cá tính mạnh; sự đồng hành cùng chí hướng và kết hôn khi đã chín chắn rất có lợi.',
    },
    supporting: ['Hóa Lộc (Can Quý), Hóa Quyền (Can Giáp), Tử Vi đồng cung, Lộc Tồn, Tả Hữu'],
    limiting: ['Văn Xương / Văn Khúc Hóa Kỵ, Địa Không – Địa Kiếp, Hỏa Linh tại cung Hãm gây biến động hao tán'],
    tuHoa: {
      'Hóa Lộc': 'Can Quý Phá Quân Hóa Lộc giúp nỗ lực đổi mới sinh ra thành quả tài lực thực tế ("biến đổi sinh tài").',
      'Hóa Quyền': 'Can Giáp Phá Quân Hóa Quyền tăng năng lực chỉ huy cải cách có trật tự và mục tiêu rõ.',
    },
    temporal: 'Đến hạn Phá Quân thường gắn với nhu cầu đổi mới công việc, nâng cấp nơi ở hoặc khép lại giai đoạn cũ để mở hướng mới.',
  },
];

function buildMajorKnowledgeMap(): Map<string, StarKnowledgeEntry> {
  const map = new Map<string, StarKnowledgeEntry>();
  for (const seed of MAJOR_SEEDS) {
    const reg = STAR_REGISTRY_BY_ID.get(seed.id)!;
    const palaceMeanings = {} as Record<PalaceKey, string>;
    const matrixByPalace = MAJOR_STAR_IN_PALACE_KB[reg.name];
    for (const [pKey] of Object.entries(PALACE_CONTEXT_FOCUS) as Array<
      [PalaceKey, { domain: string; action: string }]
    >) {
      const matrixEntry = matrixByPalace?.[pKey];
      if (matrixEntry) {
        palaceMeanings[pKey] = matrixEntry.coreInPalace;
      } else if (seed.keyPalaces[pKey]) {
        palaceMeanings[pKey] = seed.keyPalaces[pKey]!;
      } else {
        palaceMeanings[pKey] = `${reg.name} đóng tại cung này thể hiện khí chất ${seed.archetype}.`;
      }
    }

    map.set(seed.id, {
      starId: reg.id,
      name: reg.name,
      nameZh: reg.nameZh,
      archetype: seed.archetype,
      coreAttributes: seed.coreAttributes,
      brightnessGuidance: {
        mieuVuong: seed.mieuVuong,
        dacBinh: seed.dacBinh,
        hamDia: seed.hamDia,
      },
      palaceMeanings,
      supportingCombinations: seed.supporting,
      limitingCombinations: seed.limiting,
      transformationEffects: seed.tuHoa,
      temporalEffect: seed.temporal,
      classicalSources: [
        'Tử Vi Đẩu Số Tân Biên — Vân Đằng Thái Thứ Lang (Chương Luận Các Sao)',
        'Tử Vi Đẩu Số Toàn Thư — Chư Tinh Vấn Đáp Luận',
      ],
      schoolDifferences:
        'Nam Phái Việt Nam xét độ sáng Miếu/Vượng/Đắc/Bình/Hãm kết hợp chặt với Tuần/Triệt; Bắc Phái Phi Tinh thiên về Tứ Hóa phi cung hơn độ sáng tĩnh.',
      knownLimitations:
        'Không dùng một chính tinh đơn lẻ để kết luận tuyệt đối khi chưa xét Tam phương tứ chính, Tuần/Triệt và bối cảnh Đại Hạn.',
    });
  }
  return map;
}

const MAJOR_KNOWLEDGE_BY_ID = buildMajorKnowledgeMap();

function buildAuxiliaryKnowledge(reg: StarRegistryEntry): StarKnowledgeEntry {
  const palaceMeanings = {} as Record<PalaceKey, string>;
  const rolePhrase =
    reg.group === 'luc_cat'
      ? 'trợ lực cát hóa, tăng năng lực học thuật/quý nhân và sự phối hợp nhịp nhàng'
      : reg.group === 'luc_sat'
        ? 'tạo áp lực thử thách và đòi hỏi bản lĩnh kỷ luật cao để chuyển hóa cọ xát thành sức bật thực tế'
        : reg.group === 'loc_ma'
          ? 'thúc đẩy dòng lưu chuyển nguồn lực, bổng lộc thực chất hoặc dịch chuyển năng động'
          : reg.group === 'tu_hoa'
            ? 'điểm kích hoạt động lực biến hóa trực tiếp lên sao gốc theo Thiên Can'
            : reg.ring === 'vong_trang_sinh'
              ? 'phản ánh nhịp sinh trưởng – tích lũy – lắng đọng của Ngũ Hành Cục tại cung'
              : reg.nature === 'cat'
                ? 'bổ trợ sắc thái cát tường, nhân duyên, uy tín hoặc khả năng hóa giải nhẹ nhàng'
                : 'nhắc nhở khía cạnh hao tổn, cô lập hoặc va chạm quy tắc cần tiết chế';

  for (const [pKey, focus] of Object.entries(PALACE_CONTEXT_FOCUS) as Array<
    [PalaceKey, { domain: string; action: string }]
  >) {
    const kbRes = getAuxiliaryStarInPalaceMeaning(reg.name, pKey);
    if (kbRes.meaning) {
      palaceMeanings[pKey] = kbRes.meaning;
    } else {
      palaceMeanings[pKey] =
        `Tại lĩnh vực ${focus.domain}, phụ tinh ${reg.name} (${reg.nameZh}, hành ${reg.element === 'cuc_element' ? 'theo Cục' : reg.element}) đóng vai trò ${rolePhrase}; hiệu lực thực tế luôn đi kèm chính tinh tọa thủ hoặc hệ chính tinh chiếu về.`;
    }
  }

  return {
    starId: reg.id,
    name: reg.name,
    nameZh: reg.nameZh,
    archetype: `${reg.group === 'luc_cat' ? 'Lục Cát Tinh' : reg.group === 'luc_sat' ? 'Lục Sát Tinh' : reg.group === 'tu_hoa' ? 'Tứ Hóa Tinh' : reg.group === 'loc_ma' ? 'Lộc Mã Tinh' : 'Phụ Tinh Nam Phái'} · ${reg.placementRule}`,
    coreAttributes: [
      `Nhóm: ${reg.group} (${reg.ring})`,
      `Âm Dương Ngũ Hành: ${reg.yinYang} ${reg.element === 'cuc_element' ? 'theo Cục' : reg.element}`,
      `Tính chất bổ trợ: ${reg.nature === 'cat' ? 'Cát / Phò tá' : 'Sát / Hình / Hao / Cần tiết chế'}`,
    ],
    brightnessGuidance: {
      mieuVuong: 'Khi Đắc/Miếu địa và hội cùng Chính tinh sáng, sao phát huy mặt tích cực có kiểm soát.',
      dacBinh: 'Ở vị trí trung tính, sao đóng vai trò sắc thái phụ trợ cho Chính tinh của cung.',
      hamDia: 'Khi Hãm địa hoặc hội dày sát/kỵ, cần chú ý kiểm soát rủi ro và giữ kỷ luật hành xử.',
    },
    palaceMeanings,
    supportingCombinations:
      reg.nature === 'cat'
        ? ['Hội Chính tinh Miếu/Vượng', 'Đi theo cặp đồng bộ (Tả–Hữu, Xương–Khúc, Khôi–Việt, Lộc–Mã, Đào–Hồng, Quang–Quý, Thai–Tọa)']
        : ['Đắc địa đi cùng Chính tinh vững (như Tử Phủ, Tham Lang tại Tứ Mộ gặp Hỏa/Linh) và có Khoa/Lộc chế hóa'],
    limitingCombinations:
      reg.nature === 'cat'
        ? ['Bị Hóa Kỵ hoặc Không Kiếp xung phá làm giảm hiệu lực trợ giúp']
        : ['Hội chồng nhiều sát tinh Hãm địa cùng Hóa Kỵ tại cung Vô Chính Diệu thiếu Tuần/Triệt điều tiết'],
    transformationEffects:
      reg.id === 'van_xuong'
        ? {
            'Hóa Khoa': 'Can Bính Văn Xương Hóa Khoa sáng rõ thi cử, văn chương, hợp đồng minh bạch.',
            'Hóa Kỵ': 'Can Tân Văn Xương Hóa Kỵ cần rà soát kỹ giấy tờ, điều khoản văn bản.',
          }
        : reg.id === 'van_khuc'
          ? {
              'Hóa Khoa': 'Can Tân Văn Khúc Hóa Khoa tăng tài biện thuyết, nghệ thuật và uy tín học thuật.',
              'Hóa Kỵ': 'Can Kỷ Văn Khúc Hóa Kỵ dễ vướng hiểu lầm lời nói hoặc giấy tờ cảm tính.',
            }
          : reg.id === 'ta_phu'
            ? { 'Hóa Khoa': 'Can Nhâm Tả Phụ Hóa Khoa được cộng sự đắc lực và quý nhân nâng đỡ minh bạch.' }
            : reg.id === 'huu_bat'
              ? { 'Hóa Khoa': 'Can Mậu Hữu Bật Hóa Khoa khéo léo điều phối và nhận sự hỗ trợ tinh tế.' }
              : {},
    temporalEffect:
      'Trong Đại Hạn hoặc Lưu Niên, phụ tinh này kích hoạt sắc thái bổ trợ/lưu ý tương ứng khi đồng độ hoặc hội chiếu cùng Lưu Thái Tuế và Lưu Tứ Hóa.',
    classicalSources: [reg.source],
    schoolDifferences: reg.verificationNote ?? 'Quy tắc thống nhất trong Tử Vi Nam Phái Việt Nam (Vân Đằng Thái Thứ Lang).',
    knownLimitations: 'Phụ tinh không tự quyết định toàn bộ cát hung nếu tách rời Chính tinh và cấu trúc Tam phương tứ chính.',
  };
}

export function getStarKnowledge(starIdOrName: string): StarKnowledgeEntry | null {
  const byId = MAJOR_KNOWLEDGE_BY_ID.get(starIdOrName);
  if (byId) return byId;
  const reg = STAR_REGISTRY_BY_ID.get(starIdOrName) ?? STAR_REGISTRY_BY_NAME.get(starIdOrName);
  if (!reg) return null;
  if (MAJOR_KNOWLEDGE_BY_ID.has(reg.id)) return MAJOR_KNOWLEDGE_BY_ID.get(reg.id)!;
  return buildAuxiliaryKnowledge(reg);
}

export function getContextualStarMeaning(
  starIdOrName: string,
  palaceKey: PalaceKey,
  brightness: StarBrightness,
): {
  entry: StarKnowledgeEntry;
  palaceMeaning: string;
  brightnessNote: string;
} | null {
  const entry = getStarKnowledge(starIdOrName);
  if (!entry) return null;
  const brightnessNote =
    brightness === 'M' || brightness === 'V'
      ? entry.brightnessGuidance.mieuVuong
      : brightness === 'H'
        ? entry.brightnessGuidance.hamDia
        : entry.brightnessGuidance.dacBinh;
  return {
    entry,
    palaceMeaning: entry.palaceMeanings[palaceKey],
    brightnessNote,
  };
}


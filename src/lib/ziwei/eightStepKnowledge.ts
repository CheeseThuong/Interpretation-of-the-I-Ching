/**
 * Expanded 8-Step ZiWei Knowledge Base, Plain-Language Vietnamese Glossary,
 * Past-Event Birth-Hour Verification Scorer (Step 6) & Output Guardrail Validator (Step 7).
 */

import { STARS_REGISTRY } from './stars.registry.js';
import type { PalaceKey, ZiWeiChart } from './types.js';

export interface ZiWeiGlossaryEntry {
  term: string;
  plainVietnamese: string;
  practicalExample: string;
}

/**
 * Từ điển chuyển ngữ sang tiếng Việt đời thường (Bước 7B.7).
 */
export const ZIWEI_PLAIN_LANGUAGE_GLOSSARY: readonly ZiWeiGlossaryEntry[] = [
  {
    term: 'Tam Phương Tứ Chính',
    plainVietnamese: 'Nhóm 4 cung liên kết mật thiết (bản cung + 2 cung tam hợp + 1 cung xung chiếu)',
    practicalExample: 'Muốn xem sự nghiệp (Quan Lộc) không chỉ nhìn 1 cung mà luôn phải xét thêm năng lực bản thân (Mệnh), tiền bạc (Tài Bạch) và môi trường bên ngoài (Thiên Di).',
  },
  {
    term: 'Vô Chính Diệu',
    plainVietnamese: 'Cung không có sao chính tọa thủ, mượn sức từ cung đối diện và chịu ảnh hưởng mạnh của môi trường',
    practicalExample: 'Người Mệnh Vô Chính Diệu thường giàu khả năng thích nghi, biết lắng nghe và phát huy mạnh khi chọn được môi trường hoặc người cộng sự tốt.',
  },
  {
    term: 'Sát Phá Tham',
    plainVietnamese: 'Bộ ba sao tiên phong, ưa hành động, thích đổi mới và không ngại bước vào vùng khó',
    practicalExample: 'Hợp vai trò mở thị trường, khởi nghiệp, cải tổ quy trình; cần tránh đổi hướng liên tục khi chưa hoàn thiện bước trước.',
  },
  {
    term: 'Cơ Nguyệt Đồng Lương',
    plainVietnamese: 'Bộ sao thiên về hoạch định, chuyên môn, tham mưu và xây dựng hệ thống ổn định',
    practicalExample: 'Hợp các ngành giáo dục, quản trị, kỹ thuật, tài chính, dịch vụ chuyên nghiệp — càng làm lâu càng vững uy tín.',
  },
  {
    term: 'Tử Phủ Vũ Tướng',
    plainVietnamese: 'Bộ sao quản trị, tổ chức, cầm trịch và gây dựng uy tín lãnh đạo',
    practicalExample: 'Có tố chất đứng mũi chịu sào, quản lý đội nhóm và xử lý bài toán có quy mô lớn.',
  },
  {
    term: 'Không Kiếp (Địa Không – Địa Kiếp)',
    plainVietnamese: 'Cặp sao tạo tư duy táo bạo, khác lối mòn nhưng cũng dễ mang lại biến động đột ngột',
    practicalExample: 'Có thể tạo bước nhảy sáng tạo khác biệt, nhưng luôn cần giữ quỹ dự phòng tài chính và tránh đánh cược tất tay.',
  },
  {
    term: 'Cô Quả (Cô Thần – Quả Tú)',
    plainVietnamese: 'Cặp sao đề cao không gian riêng tư, độc lập nội tâm và khó mở lòng hời hợt',
    practicalExample: 'Thường tự chủ tốt trong công việc, nhưng trong tình cảm cần chủ động chia sẻ cảm xúc nhiều hơn để tránh hiểu lầm.',
  },
  {
    term: 'Hóa Kỵ xung chiếu',
    plainVietnamese: 'Điểm tạo sự bận tâm, thử thách giao tiếp hoặc nhắc nhở cần kiểm tra thật kỹ trước khi quyết định',
    practicalExample: 'Không chỉ là điều xấu — Hóa Kỵ còn tạo sự cẩn trọng, chiều sâu chuyên môn nếu biết chuyển lo âu thành kế hoạch phòng ngừa.',
  },
  {
    term: 'Tuần Trung – Triệt Lộ',
    plainVietnamese: 'Hai yếu tố giảm tốc/điều tiết lực sao: Triệt tác động rõ trước 30 tuổi, Tuần điều hòa êm dài suốt đời',
    practicalExample: 'Gặp Tuần/Triệt ở cung nhiều sát tinh giúp giảm bớt độ gay gắt; gặp ở cung đẹp nhắc ta kiên nhẫn, chậm mà chắc.',
  },
  {
    term: 'Giáp Cung',
    plainVietnamese: 'Hai cung kề sát bên trái và bên phải tạo nên bầu không khí hỗ trợ hoặc áp lực xung quanh một cung',
    practicalExample: 'Giáp Tả Hữu hoặc Xương Khúc giống như luôn có đồng nghiệp giỏi và quý nhân hỗ trợ sát cạnh.',
  },
  {
    term: 'Phi Hóa & Tự Hóa',
    plainVietnamese: 'Dòng chuyển năng lượng nhân – quả giữa 12 lĩnh vực đời sống theo Thiên Can từng cung',
    practicalExample: 'Ví dụ cung Quan Lộc phóng Hóa Lộc về Tài Bạch cho thấy làm tốt công việc chuyên môn sẽ tự nhiên kéo theo nguồn thu bền vững.',
  },
  {
    term: 'Mệnh Chủ & Thân Chủ',
    plainVietnamese: 'Hai ngôi sao đại diện cho khí chất cốt lõi bên trong (Mệnh Chủ) và phong cách hành động thực tế (Thân Chủ)',
    practicalExample: 'Kiểm tra Mệnh Chủ – Thân Chủ đang ở cung nào, sáng hay hãm để biết nội lực tinh thần có vững vàng khi gặp thử thách không.',
  },
  {
    term: 'Miếu · Vượng · Đắc · Bình · Hãm',
    plainVietnamese: 'Năm mức độ phát huy năng lượng của ngôi sao tại từng vị trí cung (từ tỏa sáng trọn vẹn đến cần rèn luyện hóa giải)',
    practicalExample: 'Sao ở thế Miếu/Vượng như người làm đúng sở trường; sao ở thế Hãm nhắc ta cần kỷ luật, môi trường phù hợp và cộng sự bổ trợ.',
  },
  {
    term: 'Âm Dương Thuận Lý / Nghịch Lý',
    plainVietnamese: 'Sự đồng điệu hay đối lập giữa giới tính – năm sinh với vị trí âm dương của Cung Mệnh',
    practicalExample: 'Thuận lý thường dễ thể hiện bản thân tự nhiên; Nghịch lý hay tự rèn giũa nội tâm nhiều hơn và trưởng thành sâu sắc qua trải nghiệm.',
  },
  {
    term: 'Cục – Mệnh Sinh Khắc',
    plainVietnamese: 'Mối quan hệ giữa hoàn cảnh xã hội (Ngũ Hành Cục) và bản chất cá nhân (Nạp Âm Bản Mệnh)',
    practicalExample: 'Cục sinh Mệnh giống như thuận gió xuôi dòng; Cục khắc Mệnh là môi trường nhiều áp lực nhưng rèn nên bản lĩnh vượt trội.',
  },
  {
    term: 'Nhị Hợp',
    plainVietnamese: 'Hai cung hỗ trợ ngầm, gắn kết âm thầm theo cặp Địa Chi lục hợp',
    practicalExample: 'Giúp nhìn thấy yếu tố nâng đỡ hoặc kéo lùi ít lộ ra bên ngoài nhưng ảnh hưởng đều đặn lâu dài.',
  },
  {
    term: 'Đại Hạn · Lưu Niên · Tiểu Hạn',
    plainVietnamese: 'Ba lớp thời gian chồng lên nhau: chu kỳ 10 năm (Đại Hạn), bối cảnh từng năm (Lưu Niên) và điểm nhấn cá nhân trong năm (Tiểu Hạn)',
    practicalExample: 'Chỉ nên dự phóng biến chuyển quan trọng khi cả chu kỳ 10 năm và năm hiện tại cùng hội tụ tín hiệu rõ rệt.',
  },
  {
    term: 'Lộc Tồn & Thiên Mã (Lộc Mã Giao Trì)',
    plainVietnamese: 'Cặp sao tài lộc đi kèm sự chủ động di chuyển, mở rộng giao thương hoặc thay đổi môi trường tích cực',
    practicalExample: 'Càng chủ động bước ra mở rộng kết nối hoặc phát triển thị trường mới, nguồn thu càng hanh thông bền vững.',
  },
];

export interface ZiWeiEightStepRagChunk {
  id: string;
  step: number; // 1..7
  topic: string;
  stars: string[];
  palace: string;
  brightness: string;
  school: 'nam_phai_vn_v1';
  content: string;
  plain_language_mapping: string;
}

/**
 * Expanded structured 8-Step RAG Knowledge Corpus covering all 8 knowledge layers (Steps 0–7).
 */
export const ZIWEI_EIGHT_STEP_RAG_CHUNKS: readonly ZiWeiEightStepRagChunk[] = [
  {
    id: 'zw8-step0-borderline',
    step: 0,
    topic: 'Kiểm tra biên giờ sinh ±15 phút & Giờ Tý 23:00–23:59',
    stars: [],
    palace: 'Mệnh',
    brightness: 'all',
    school: 'nam_phai_vn_v1',
    content: 'Giờ sinh nằm trong ±15 phút quanh mốc đổi canh giờ (23:00, 01:00, 03:00, ..., 21:00) cần lập đối chiếu 3 lá số (giờ trước, giờ hiện tại, giờ sau). Theo chuẩn Tử Vi Nam Phái, khung 23:00–23:59 tính giờ Tý của ngày hôm sau để tránh lệch cung Mệnh và bộ sao theo giờ.',
    plain_language_mapping: 'Nếu bạn sinh sát mốc đổi giờ hoặc không chắc phút sinh, đối chiếu vài dấu mốc quá khứ với 3 canh giờ liền kề giúp chốt đúng lá số trước khi luận.',
  },
  {
    id: 'zw8-step1-thuannghich',
    step: 1,
    topic: 'Khung nền Âm Dương Thuận/Nghịch lý & Cục–Mệnh',
    stars: [],
    palace: 'Mệnh',
    brightness: 'all',
    school: 'nam_phai_vn_v1',
    content: 'Âm Dương Thuận Lý giúp nội lực và biểu đạt đồng điệu; Cục sinh Mệnh là hoàn cảnh trợ lực, Mệnh sinh Cục là tự lực cống hiến, Cục khắc Mệnh là môi trường tôi luyện bản lĩnh.',
    plain_language_mapping: 'Xem mối quan hệ giữa bạn và môi trường sống xem dễ được nâng đỡ hay cần tự rèn sức bền.',
  },
  {
    id: 'zw8-step1-menhchu-thanchu',
    step: 1,
    topic: 'Mệnh Chủ – Thân Chủ & Cung An Thân (Tiền vận → Hậu vận)',
    stars: [],
    palace: 'Mệnh',
    brightness: 'all',
    school: 'nam_phai_vn_v1',
    content: 'Mệnh Chủ an theo Địa Chi cung Mệnh, Thân Chủ an theo Địa Chi năm sinh; cần kiểm tra vị trí đóng cung, độ sáng và sát tinh xung chiếu của hai sao chủ. Cung An Thân xác định trọng tâm hành động rõ dần từ sau tuổi 30.',
    plain_language_mapping: 'Giúp nhận diện khí chất gốc bên trong và lĩnh vực cuộc sống bạn sẽ dồn nhiều tâm sức nhất từ trung niên trở đi.',
  },
  {
    id: 'zw8-step1-tuantriet',
    step: 1,
    topic: 'Tuần Trung & Triệt Lộ tiền/hậu vận',
    stars: ['Tuần', 'Triệt'],
    palace: 'all',
    brightness: 'all',
    school: 'nam_phai_vn_v1',
    content: 'Triệt Lộ ảnh hưởng rõ ở tiền vận (trước tuổi 30), có thể làm chậm bước khởi đầu để rèn nền móng; Tuần Trung điều tiết đều suốt đời và có công dụng che chở cung Vô Chính Diệu.',
    plain_language_mapping: 'Triệt giống như bài kiểm tra đầu đời giúp chín chắn hơn; Tuần giống như tấm đệm giảm xóc trước biến động.',
  },
  {
    id: 'zw8-step2-brightness',
    step: 2,
    topic: 'Độ sáng Miếu/Vượng/Đắc/Bình/Hãm & Quan hệ Tam Phương – Nhị Hợp – Giáp Cung',
    stars: [],
    palace: 'all',
    brightness: 'M/V/Đ/B/H',
    school: 'nam_phai_vn_v1',
    content: 'Không bao giờ luận đơn tinh rời rạc: phải xem đồng thời bản cung, hai cung Tam Hợp, cung Xung Chiếu, cung Nhị Hợp và hai Giáp Cung kề cạnh để đánh giá sức nâng đỡ hay áp lực bao quanh sao.',
    plain_language_mapping: 'Một ngôi sao giống như con người — năng lực phát huy tới đâu phụ thuộc rất lớn vào đội ngũ đồng hành và môi trường xung quanh.',
  },
  {
    id: 'zw8-step2-vcd',
    step: 2,
    topic: 'Quy tắc luận cung Vô Chính Diệu (3 điều kiện)',
    stars: ['Thái Dương', 'Thái Âm'],
    palace: 'Mệnh',
    brightness: 'M/V/Đ',
    school: 'nam_phai_vn_v1',
    content: 'Luận Vô Chính Diệu bắt buộc xét đủ 3 điều kiện: (1) có Tuần/Triệt trấn thủ không, (2) Nhật Nguyệt có tịnh minh chiếu không, (3) có sát tinh độc thủ không, đồng thời mượn chính tinh cung xung chiếu làm trục tham chiếu.',
    plain_language_mapping: 'Cung không có sao chính không phải xấu — người này rất linh hoạt, hợp học hỏi từ môi trường và cộng tác đúng người.',
  },
  {
    id: 'zw8-step2-cachcuc',
    step: 2,
    topic: 'Cách Cục kinh điển & Điều kiện Phá Cách',
    stars: ['Tử Vi', 'Thiên Phủ', 'Vũ Khúc', 'Thiên Tướng', 'Thất Sát', 'Phá Quân', 'Tham Lang'],
    palace: 'Mệnh',
    brightness: 'M/V',
    school: 'nam_phai_vn_v1',
    content: 'Mọi Cách Cục (Tử Phủ Vũ Tướng, Sát Phá Tham, Cơ Nguyệt Đồng Lương, Cự Nhật) chỉ kết luận đắc cách sau khi kiểm tra sự tác động của Hóa Kỵ, Không Kiếp, Kình Đà và Tuần Triệt trong Tam Phương Tứ Chính.',
    plain_language_mapping: 'Một đội hình sao mạnh vẫn cần kiểm tra xem có yếu tố gây nhiễu nào không để biết nên đẩy nhanh hay giữ nhịp chắc chắn.',
  },
  {
    id: 'zw8-step3-career-wealth',
    step: 3,
    topic: 'Ma trận Cụm cung Sự nghiệp – Tài chính – Nhà cửa',
    stars: ['Lộc Tồn', 'Thiên Mã', 'Vũ Khúc', 'Thiên Phủ'],
    palace: 'Quan Lộc',
    brightness: 'all',
    school: 'nam_phai_vn_v1',
    content: 'Sự nghiệp đối chiếu Quan Lộc – Mệnh – Thiên Di – Tài Bạch; Tài chính đối chiếu Tài Bạch – Điền Trạch – Quan Lộc – Phúc Đức; Nhà cửa & Tích sản xét Điền Trạch phối Huynh Đệ – Tài Bạch – Phúc Đức.',
    plain_language_mapping: 'Kiếm tiền (Tài Bạch) cần gắn liền với năng lực nghề (Quan Lộc) và khả năng giữ tích sản (Điền Trạch) mới bền vững.',
  },
  {
    id: 'zw8-step3-domains',
    step: 3,
    topic: 'Ma trận 9 Cụm Cung: Hôn nhân – Gia đạo – Sức khỏe – Xã hội – Cộng sự',
    stars: [],
    palace: 'all',
    brightness: 'all',
    school: 'nam_phai_vn_v1',
    content: 'Không bao giờ luận đơn lẻ 1 cung: Hôn nhân xét Phu Thê phối Mệnh–Phúc Đức–Tử Tức; Gia đạo xét Phúc Đức–Phụ Mẫu–Huynh Đệ–Điền Trạch; Sức khỏe xét Tật Ách phối Mệnh–Phúc Đức; Xã hội xét Thiên Di–Mệnh; Cộng sự xét Nô Bộc–Huynh Đệ–Quan Lộc.',
    plain_language_mapping: 'Các lĩnh vực cuộc sống luôn nối thông với nhau: làm tốt sự nghiệp nâng đỡ tài chính, tâm an nâng đỡ hôn nhân và sức khỏe.',
  },
  {
    id: 'zw8-step4-sinh-nien',
    step: 4,
    topic: 'Sinh Niên Tứ Hóa chuẩn Nam Phái (Lộc · Quyền · Khoa · Kỵ)',
    stars: ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'],
    palace: 'all',
    brightness: 'all',
    school: 'nam_phai_vn_v1',
    content: 'Sinh Niên Tứ Hóa xuất phát từ Thiên Can năm sinh theo bảng Nam Phái nhất quán: Hóa Lộc mở dòng tài nguyên & nhân duyên, Hóa Quyền tăng ý chí & quyền chủ động, Hóa Khoa tăng tri thức & quý nhân hóa giải, Hóa Kỵ chỉ điểm bận tâm cần rèn kỷ luật.',
    plain_language_mapping: 'Bốn mũi tên tự nhiên cho biết tài nguyên bẩm sinh nằm ở đâu, quyền chủ động ra sao và mảng nào bạn hay để tâm lo nghĩ nhất.',
  },
  {
    id: 'zw8-step4-phihoa',
    step: 4,
    topic: 'Mạng lưới Phi Hóa 12 Can Cung & Tự Hóa',
    stars: ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'],
    palace: 'all',
    brightness: 'all',
    school: 'nam_phai_vn_v1',
    content: 'Phi Hóa 12 cung cho thấy nhân quả giữa các lĩnh vực (cung A phóng Lộc/Quyền/Khoa/Kỵ tới cung B); Tự Hóa ly tâm tại cung hoặc hướng tâm sang đối cung phản ánh khuynh hướng tự tiêu tán hay tự điều chỉnh ngay trên trục cung.',
    plain_language_mapping: 'Cho thấy điều gì nuôi dưỡng điều gì trong cuộc sống và đâu là điểm bạn cần dành sự tập trung cẩn trọng nhất.',
  },
  {
    id: 'zw8-step5-luu-tinh',
    step: 5,
    topic: 'Bộ 8 Sao Lưu Niên & Nhịp Lưu Nguyệt 12 tháng',
    stars: ['Lộc Tồn', 'Thiên Mã', 'Kình Dương', 'Đà La', 'Thiên Khốc', 'Thiên Hư', 'Tang Môn', 'Bạch Hổ'],
    palace: 'all',
    brightness: 'all',
    school: 'nam_phai_vn_v1',
    content: 'Mỗi năm Lưu Niên kích hoạt Lưu Thái Tuế, Lưu Lộc Tồn, Lưu Kình – Đà, Lưu Thiên Mã, Lưu Khốc – Hư, Lưu Tang – Hổ và Lưu Tứ Hóa. Kết hợp với Tiểu Hạn và 12 tháng Lưu Nguyệt giúp định vị các nhịp tiến – thủ trong năm.',
    plain_language_mapping: 'Biết rõ tháng nào thuận khởi sự, tháng nào nên ưu tiên củng cố và quản trị rủi ro.',
  },
  {
    id: 'zw8-step5-convergence',
    step: 5,
    topic: 'Quy tắc Hội tụ Vận Hạn 3 tầng (Thể – Cảnh – Ứng)',
    stars: ['Lộc Tồn', 'Thiên Mã', 'Kình Dương', 'Đà La'],
    palace: 'all',
    brightness: 'all',
    school: 'nam_phai_vn_v1',
    content: 'Bản mệnh là Thể, Đại Hạn 10 năm là Cảnh, Lưu Niên và Lưu Nguyệt là điểm Ứng thời gian. Chỉ nhận định sự kiện rõ nét khi có tối thiểu 2 tầng vận hạn (Đại Hạn + Lưu Niên) cùng hội tụ chỉ dấu trên một trục cung.',
    plain_language_mapping: 'Không phán đoán chuyện tương lai chỉ dựa trên 1 tín hiệu đơn lẻ — chỉ cảnh báo hoặc gợi ý đẩy mạnh khi cả giai đoạn 10 năm và năm hiện tại cùng hội tụ.',
  },
  {
    id: 'zw8-step6-verification',
    step: 6,
    topic: 'Phương pháp Nghiệm lý quá khứ & Chỉnh giờ sinh',
    stars: [],
    palace: 'Mệnh',
    brightness: 'all',
    school: 'nam_phai_vn_v1',
    content: 'Nghiệm lý luôn đối chiếu 3–5 dấu mốc thực tế đã xảy ra (tính cách cốt lõi, bước ngoặt trước 30 tuổi, dịch chuyển xa quê, trọng tâm trung niên) trên cả 3 canh giờ liền kề. Nếu độ khớp dưới 60%, cần kiểm tra lại giờ sinh liền trước hoặc liền sau.',
    plain_language_mapping: 'Đo độ khớp bằng sự kiện đã qua trước khi xem tương lai giúp kết quả luận giải thực tế và tin cậy hơn hẳn.',
  },
  {
    id: 'zw8-step7-discipline',
    step: 7,
    topic: 'Kỷ luật Luận giải 4 phần & Chống bịa sao',
    stars: [],
    palace: 'all',
    brightness: 'all',
    school: 'nam_phai_vn_v1',
    content: 'Mọi nhận định trọng yếu phải trình bày đủ 4 mắt xích: (1) 2–3 chỉ dấu độc lập trích từ JSON lá số → (2) Xu hướng thực tế → (3) Điều kiện môi trường/lựa chọn → (4) Lời khuyên hành động. Tuyệt đối không nhắc sao nằm ngoài danh sách cho phép của lá số.',
    plain_language_mapping: 'Mỗi lời nhận xét đều có căn cứ rõ ràng, giải thích vì sao và kèm gợi ý thiết thực để bạn chủ động cải thiện cuộc sống.',
  },
  {
    id: 'zw8-step7-ethics',
    step: 7,
    topic: 'Nguyên tắc Phi Định Mệnh & Nhân văn Học thuật',
    stars: [],
    palace: 'all',
    brightness: 'all',
    school: 'nam_phai_vn_v1',
    content: 'Tử Vi mô tả xu hướng khí chất và nhịp thời vận để người xem chủ động tu dưỡng và lựa chọn khôn ngoan, tuyệt đối không hù dọa, không khẳng định định mệnh bất biến về bệnh tật, tuổi thọ, ly hôn hay phá sản.',
    plain_language_mapping: 'Biết xu hướng để chuẩn bị tốt hơn — vận mệnh luôn mở cho nỗ lực, lựa chọn và cách ứng xử của chính bạn.',
  },
];

// =========================================================================
// STEP 6 — PAST-EVENT BIRTH HOUR VERIFICATION CHECKLIST (Nghiệm lý)
// =========================================================================
export interface VerificationChecklistItem {
  id: string;
  category: 'Tính cách' | 'Sự nghiệp & Tài chính' | 'Gia đạo & Biến cố';
  label: string;
  matchChart: (chart: ZiWeiChart) => { matched: boolean; reason: string };
}

export const VERIFICATION_CHECKLIST: readonly VerificationChecklistItem[] = [
  {
    id: 'v_action_pioneer',
    category: 'Tính cách',
    label: 'Tính cách quyết đoán, thích tiên phong hành động và chấp nhận thử thách mới',
    matchChart: (c) => {
      const m = c.palaces.find((p) => p.isMenh)!;
      const hit = m.stars.some((s) => ['Thất Sát', 'Phá Quân', 'Tham Lang', 'Vũ Khúc', 'Liêm Trinh', 'Thái Dương'].includes(s.name));
      return {
        matched: hit,
        reason: hit ? 'Cung Mệnh có bộ sao hành động/chủ động mạnh.' : 'Cung Mệnh thiên về nhóm sao trầm tĩnh hoặc hoạch định hơn.',
      };
    },
  },
  {
    id: 'v_calm_planner',
    category: 'Tính cách',
    label: 'Thiên về suy nghĩ kỹ lưỡng, chuộng sự ổn định, tham mưu hoặc chuyên môn sâu',
    matchChart: (c) => {
      const m = c.palaces.find((p) => p.isMenh)!;
      const hit = m.stars.some((s) => ['Thiên Cơ', 'Thái Âm', 'Thiên Đồng', 'Thiên Lương', 'Thiên Phủ', 'Thiên Tướng'].includes(s.name)) || m.isVoChinhDieu;
      return {
        matched: hit,
        reason: hit ? 'Cung Mệnh có bộ Cơ–Nguyệt–Đồng–Lương / Phủ–Tướng hoặc Vô Chính Diệu linh hoạt.' : 'Cung Mệnh thiên về nhóm sao tiên phong mạnh.',
      };
    },
  },
  {
    id: 'v_early_obstacles',
    category: 'Gia đạo & Biến cố',
    label: 'Giai đoạn trước 30 tuổi từng có bước ngoặt chậm nhịp, phải tự lập hoặc đổi hướng sớm',
    matchChart: (c) => {
      const m = c.palaces.find((p) => p.isMenh)!;
      const hit = m.hasTriet || m.hasTuan || m.stars.some((s) => ['Địa Không', 'Địa Kiếp', 'Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh'].includes(s.name));
      return {
        matched: hit,
        reason: hit ? 'Cung Mệnh có Tuần/Triệt hoặc sát tinh rèn luyện ở tiền vận.' : 'Cung Mệnh tương đối êm, ít sát tinh cản trở đầu đời.',
      };
    },
  },
  {
    id: 'v_far_from_home',
    category: 'Sự nghiệp & Tài chính',
    label: 'Thường đi xa, làm việc môi trường đối ngoại hoặc lập nghiệp xa quê',
    matchChart: (c) => {
      const di = c.palaces.find((p) => p.palaceKey === 'thien_di')!;
      const hit = c.thanCuPalaceKey === 'thien_di' || di.stars.some((s) => s.name === 'Thiên Mã') || c.palaces.find((p) => p.isMenh)!.stars.some((s) => s.name === 'Thiên Mã');
      return {
        matched: hit,
        reason: hit ? 'Thân cư Thiên Di hoặc trục Mệnh–Di có Thiên Mã chủ dịch chuyển.' : 'Trục Mệnh–Di thiên về ổn định tại chỗ.',
      };
    },
  },
  {
    id: 'v_career_focus',
    category: 'Sự nghiệp & Tài chính',
    label: 'Từ trung niên trở đi đặt trọng tâm rất lớn vào sự nghiệp hoặc độc lập tài chính',
    matchChart: (c) => {
      const hit = c.thanCuPalaceKey === 'quan_loc' || c.thanCuPalaceKey === 'tai_bach' || c.thanCuPalaceKey === 'menh';
      return {
        matched: hit,
        reason: hit ? `Thân cư ${c.thanCuPalaceName} — trọng tâm hành động rõ vào công việc/tài chính.` : `Thân cư ${c.thanCuPalaceName} — ưu tiên tinh thần/gia đạo/đối ngoại hơn.`,
      };
    },
  },
];

export function scoreChartAgainstVerification(
  chart: ZiWeiChart,
  checkedIds: string[],
): { scorePct: number; matchedCount: number; totalChecked: number; details: string[] } {
  if (checkedIds.length === 0) {
    return { scorePct: 0, matchedCount: 0, totalChecked: 0, details: [] };
  }
  let matched = 0;
  const details: string[] = [];
  for (const id of checkedIds) {
    const item = VERIFICATION_CHECKLIST.find((x) => x.id === id);
    if (!item) continue;
    const res = item.matchChart(chart);
    if (res.matched) matched++;
    details.push(`${res.matched ? '✓' : '△'} ${item.label}: ${res.reason}`);
  }
  return {
    scorePct: Math.round((matched / checkedIds.length) * 100),
    matchedCount: matched,
    totalChecked: checkedIds.length,
    details,
  };
}

// =========================================================================
// STEP 7 — OUTPUT ALLOWLIST & GUARDRAIL VALIDATOR (Chống bịa sao & hù dọa)
// =========================================================================
const EXTRA_CANONICAL_STAR_NAMES: readonly string[] = [
  'Thái Tuế', 'Thiếu Dương', 'Tang Môn', 'Thiếu Âm', 'Quan Phù', 'Tử Phù',
  'Tuế Phá', 'Long Đức', 'Bạch Hổ', 'Phúc Đức', 'Điếu Khách', 'Trực Phù',
  'Bác Sĩ', 'Lực Sĩ', 'Thanh Long', 'Tiểu Hao', 'Tướng Quân', 'Tấu Thư',
  'Phi Liêm', 'Hỷ Thần', 'Bệnh Phù', 'Đại Hao', 'Phục Binh', 'Quan Phủ',
  'Tràng Sinh', 'Mộc Dục', 'Quan Đới', 'Lâm Quan', 'Đế Vượng',
];

const ALL_KNOWN_STAR_NAMES: readonly string[] = Array.from(
  new Set([
    ...STARS_REGISTRY.map((r) => r.name),
    ...EXTRA_CANONICAL_STAR_NAMES,
  ]),
).filter((name) => name.length >= 4);

const FATALISTIC_PATTERNS: readonly RegExp[] = [
  /chắc chắn sẽ chết/gi,
  /tuyệt mệnh không thể tránh/gi,
  /100%\s*(?:ly hôn|phá sản|tai nạn|thất bại)/gi,
  /số phận đã an bài không thể đổi/gi,
  /chắc chắn\s*(?:ly hôn|phá sản|tai nạn|bệnh nặng|đổ vỡ)/gi,
  /(?:yểu mệnh|đoản thọ)\s*(?:khó tránh|chắc chắn)/gi,
  /tuyệt tự\s*(?:không có con)?/gi,
  /khắc chết\s*(?:chồng|vợ|cha|mẹ|con)/gi,
  /cô độc suốt đời không thể đổi/gi,
  /định mệnh bất biến không thể cứu vãn/gi,
];

export function validateEightStepOutput(
  chart: ZiWeiChart,
  generatedText: string,
  scopedPalaceKey?: PalaceKey,
): {
  valid: boolean;
  sanitizedText: string;
  hallucinatedStars: string[];
  fatalisticMatches: string[];
} {
  // Build strict allowlist of all stars present on the chart (or scoped palace network)
  const allowedStars = new Set<string>();
  const targetPalaces = scopedPalaceKey
    ? (() => {
        const target = chart.palaces.find((p) => p.palaceKey === scopedPalaceKey);
        if (!target) return chart.palaces;
        const allowedBranches = new Set<number>([
          target.branchIdx,
          ...target.trineBranchIndices,
          target.oppositeBranchIndex,
          target.sixHarmonyBranchIndex,
          ...target.flankingBranchIndices,
        ]);
        return chart.palaces.filter((p) => allowedBranches.has(p.branchIdx));
      })()
    : chart.palaces;

  for (const p of targetPalaces) {
    for (const s of p.stars) allowedStars.add(s.name);
    for (const b of p.borrowedMajorStars ?? []) allowedStars.add(b.name);
  }
  // Always allow core structural ruler names
  allowedStars.add(chart.menhChu);
  allowedStars.add(chart.thanChu);

  // Strip explicit "Lưu <Star>" labels present in annualStars so valid annual star mentions never trigger natal false-positives
  let textToInspect = generatedText;
  if (chart.annualStars) {
    for (const a of chart.annualStars) {
      if (a.name.startsWith('Lưu ')) {
        textToInspect = textToInspect.split(a.name).join('');
      }
    }
  }

  const hallucinatedStars: string[] = [];
  for (const regName of ALL_KNOWN_STAR_NAMES) {
    if (!allowedStars.has(regName) && textToInspect.includes(regName)) {
      hallucinatedStars.push(regName);
    }
  }

  const fatalisticMatches: string[] = [];
  let sanitizedText = generatedText;
  for (const re of FATALISTIC_PATTERNS) {
    const matches = sanitizedText.match(re);
    if (matches && matches.length > 0) {
      fatalisticMatches.push(...matches);
      sanitizedText = sanitizedText.replace(
        re,
        'có xu hướng cần chủ động thận trọng và điều chỉnh sớm',
      );
    }
  }

  return {
    valid: hallucinatedStars.length === 0 && fatalisticMatches.length === 0,
    sanitizedText,
    hallucinatedStars,
    fatalisticMatches,
  };
}

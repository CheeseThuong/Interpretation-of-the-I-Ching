import type { CoinLineOption, DataSource, GalleryProject } from '../types/index.js';

// ============================================================
// COIN LINE OPTIONS (Lục Hào Coin Values)
// ============================================================

export const coinLineOptions: CoinLineOption[] = [
  { value: 6, label: '6 — Lão Âm',     type: 'yin',  changingTo: 'yang', note: 'Âm động, đổi thành Dương' },
  { value: 7, label: '7 — Thiếu Dương', type: 'yang', changingTo: 'yang', note: 'Dương tĩnh' },
  { value: 8, label: '8 — Thiếu Âm',   type: 'yin',  changingTo: 'yin',  note: 'Âm tĩnh' },
  { value: 9, label: '9 — Lão Dương',  type: 'yang', changingTo: 'yin',  note: 'Dương động, đổi thành Âm' },
];

// ============================================================
// DATA SOURCES LAYER
// ============================================================

export const dataSources: DataSource[] = [
  {
    title: 'Cổ bản chữ Hán',
    level: 'Core data',
    text: 'Lưu quẻ từ, hào từ, thoán truyện, tượng truyện, văn ngôn và hệ từ. Đây là nền gốc để AI không luận quá xa văn bản.',
  },
  {
    title: 'Bản dịch public-domain',
    level: 'Legal-safe',
    text: 'Dùng các bản dịch hết hạn bản quyền hoặc có giấy phép rõ ràng để tạo English/Vietnamese explanation layer.',
  },
  {
    title: 'Ontology 64 quẻ',
    level: 'Structured DB',
    text: 'Mỗi quẻ cần có số quẻ, tên Hán, pinyin, Unicode, thượng quái, hạ quái, ngũ hành, từ khóa, tình huống, rủi ro.',
  },
  {
    title: '384 hào động',
    level: 'Deep reading',
    text: 'Mỗi hào nên có nghĩa gốc, nghĩa hiện đại, lời khuyên, cảnh báo, câu hỏi phản tư và ví dụ ứng dụng.',
  },
  {
    title: 'Tình huống hiện đại',
    level: 'AI context',
    text: 'Tách theo công việc, học tập, tình cảm, tiền bạc, gia đình, dự án, sức khỏe tinh thần, quan hệ xã hội.',
  },
  {
    title: 'Decision framework',
    level: 'Reasoning layer',
    text: 'Bổ sung scoring theo rủi ro, độ gấp, khả năng đảo ngược, chi phí cơ hội, dữ kiện thiếu và hậu quả xấu nhất.',
  },
  {
    title: 'Feedback người dùng',
    level: 'Learning loop',
    text: 'Cho người dùng đánh giá kết quả: đúng trọng tâm, dễ hiểu, có ích, quá chung chung. Dữ liệu này giúp cải thiện prompt/RAG.',
  },
  {
    title: 'Safety rules',
    level: 'Guardrail',
    text: 'AI luôn nhắc đây là công cụ phản tư, không thay thế chuyên gia trong pháp lý, y tế, tài chính hoặc an toàn cá nhân.',
  },
];

// ============================================================
// GALLERY PROJECTS
// ============================================================

export const galleryProjects: GalleryProject[] = [
  {
    title: 'Luận Giải Chu Dịch & Cổ Thư',
    tag: 'Qwen AI · RAG',
    image: '/images/demo/hero-fuchun-scroll.jpg',
    width: 1280,
    height: 468,
    credit: 'Hoàng Công Vọng — Phú Xuân Sơn Cư Đồ (Public Domain · Bảo tàng Cố Cung)',
    alt: 'Tranh thủy mặc Phú Xuân Sơn Cư Đồ của Hoàng Công Vọng thời Nguyên',
    description: 'Đối chiếu Quẻ Chủ, Hào Động, Quẻ Biến cùng kho trích dẫn Tứ Thư, Kinh Thi, Sở Từ và Mông Học.',
  },
  {
    title: 'Nghi Thức Lục Hào Đồng Xu',
    tag: 'Lục hào · Nạp giáp',
    image: '/images/demo/casting-coins-antique.jpg',
    width: 1280,
    height: 912,
    credit: 'Ảnh tư liệu tiền đồng cổ Trung Hoa (CC0 1.0 · Wikimedia Commons)',
    alt: 'Những đồng xu đồng cổ lỗ vuông dùng trong nghi thức gieo quẻ Lục Hào',
    description: 'Gieo ba đồng xu hoặc nhập kết quả ngoài đời, tự động an Bát Cung, Thế/Ứng, Dụng Thần và Tuần Không.',
  },
  {
    title: 'Chiêm Tinh & Trải Bài Tarot',
    tag: 'Đông – Tây Hội Tụ',
    image: '/images/demo/dunhuang-star-chart.jpg',
    width: 1317,
    height: 1476,
    credit: 'Đôn Hoàng Tinh Đồ thời Đường Or.8210/S.3326 (CC0 · British Library)',
    alt: 'Bản đồ sao cổ Đôn Hoàng thời Đường ghi chép các chòm sao Đông phương',
    description: 'Trải bài 78 lá Rider-Waite-Smith kết hợp lăng kính hoàng đạo và phân tích tâm lý hiện đại.',
  },
  {
    title: 'Sơn Kính Xuân Hành · Thư Phòng',
    tag: 'Tâm pháp & Nhật ký',
    image: '/images/demo/ma-yuan-mountain-path.jpg',
    width: 1280,
    height: 808,
    credit: 'Mã Viễn — Sơn Kính Xuân Hành (Public Domain · Nam Tống)',
    alt: 'Tranh thủy mặc Sơn Kính Xuân Hành thời Nam Tống mô tả văn nhân dạo bước dưới cành liễu',
    description: 'Lưu giữ riêng tư toàn bộ lịch sử quẻ dịch và trải bài ngay trên trình duyệt để tự chiêm nghiệm lại.',
  },
  {
    title: 'Gương Đồng Bát Quái Cổ Đạo',
    tag: 'Kinh văn 64 quẻ',
    image: '/images/demo/song-bagua-mirror.jpg',
    width: 651,
    height: 651,
    credit: 'Gương đồng Bát Quái thời Tống (CC0 1.0 · Wikimedia Commons)',
    alt: 'Gương đồng cổ thời Tống chạm khắc Tiên Thiên Bát Quái và vòng văn tự cổ',
    description: 'Tra cứu độc lập toàn bộ 64 quẻ Chu Dịch kèm nguyên văn chữ Hán Quái từ, Đại Tượng và sáu hào.',
  },
  {
    title: 'Khê Sơn Thanh Viễn · Quyết Sách',
    tag: 'MCDA & Thủy Mặc',
    image: '/images/demo/xia-gui-streams-mountains.jpg',
    width: 1050,
    height: 709,
    credit: 'Hạ Khuê — Khê Sơn Thanh Viễn Đồ (Public Domain · Nam Tống)',
    alt: 'Tranh thủy mặc Khê Sơn Thanh Viễn Đồ của Hạ Khuê thời Nam Tống',
    description: 'Chấm điểm các phương án phân vân theo 4 trục: Khả thi, Lợi ích dài hạn, An toàn và Khả năng đảo ngược.',
  },
];

// ============================================================
// DECISION KEYWORDS
// ============================================================

export const decisionKeywords: Record<string, string[]> = {
  safe: ['ổn', 'an toàn', 'chắc', 'tiết kiệm', 'giữ', 'chờ', 'học', 'gia đình'],
  bold: ['thử', 'đổi', 'mua', 'đầu tư', 'nhảy', 'đi', 'mở', 'bắt đầu', 'apply', 'nộp'],
  social: ['gặp', 'nói', 'nhắn', 'team', 'bạn', 'người yêu', 'khách', 'gia đình'],
  risk: ['vay', 'nợ', 'nguy', 'rủi ro', 'mất', 'đắt', 'deadline', 'gấp'],
};

import type { CoinLineOption, DataSource, GalleryProject } from '../types';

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
    image: '/assets/illustrations/iching-hero-scroll.jpg',
    alt: 'Tranh thủy mặc núi non mây mù và vòng Tiên Thiên Bát Quái mạ vàng cổ điển',
    description: 'Đối chiếu Quẻ Chủ, Hào Động, Quẻ Biến cùng kho trích dẫn Tứ Thư, Kinh Thi, Sở Từ và Mông Học.',
  },
  {
    title: 'Nghi Thức Lục Hào Đồng Xu',
    tag: 'Lục hào · Nạp giáp',
    image: '/assets/illustrations/casting-coins-ritual.jpg',
    alt: 'Ba đồng xu cổ lỗ vuông, bó cỏ thi buộc chỉ đỏ chu sa, chén trà ấm và sách khâu chỉ cổ điển',
    description: 'Gieo ba đồng xu hoặc nhập kết quả ngoài đời, tự động an Bát Cung, Thế/Ứng, Dụng Thần và Tuần Không.',
  },
  {
    title: 'Chiêm Tinh & Trải Bài Tarot',
    tag: 'Đông – Tây Hội Tụ',
    image: '/assets/illustrations/celestial-tarot-east.jpg',
    alt: 'Hỗn thiên nghi mạ vàng, mặt trời, trăng lưỡi liềm và các chòm sao trên nền mây thủy mặc',
    description: 'Trải bài 78 lá Rider-Waite-Smith kết hợp lăng kính hoàng đạo và phân tích tâm lý hiện đại.',
  },
  {
    title: 'Thư Phòng Nhật Ký Chiêm Nghiệm',
    tag: 'Lưu trữ cục bộ',
    image: '/assets/illustrations/scholar-journal-scroll.svg',
    alt: 'Bàn thư phòng với nghiên mực, bút lông, cuộn trúc và khung cửa sổ tròn ngắm hoa mai núi xa',
    description: 'Lưu giữ riêng tư toàn bộ lịch sử quẻ dịch và trải bài ngay trên trình duyệt để tự chiêm nghiệm lại.',
  },
  {
    title: 'Kho Điển Tịch 64 Quẻ & 384 Hào',
    tag: 'Kinh văn gốc',
    image: '/assets/knowledge-base.svg',
    alt: 'Hình minh họa kho dữ liệu Kinh Dịch gồm 64 quẻ, 384 hào và dữ liệu ngữ cảnh',
    description: 'Tra cứu độc lập toàn bộ 64 quẻ Chu Dịch kèm nguyên văn chữ Hán Quái từ, Đại Tượng và sáu hào.',
  },
  {
    title: 'Ma Trận Quyết Định Đa Tiêu Chí',
    tag: 'MCDA Algorithm',
    image: '/assets/decision-randomizer.svg',
    alt: 'Hình minh họa la bàn quyết định đa tiêu chí theo độ khả thi, giá trị dài hạn và an toàn rủi ro',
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

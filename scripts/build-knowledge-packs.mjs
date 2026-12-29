/**
 * Master Prompt V5 — Section 20:
 * Generates checksummed static Knowledge Packs into `public/knowledge-packs/`
 * for 100% browser-local IndexedDB RAG (Zero Remote/Localhost Embedding or Search API).
 *
 * Preserves `data/rag/corpus.json` untouched while adding `pack-ziwei-metaphysics`
 * (`DIRECT_RULE_SOURCE` Nam Phái Tử Vi, Bát Tự, Mai Hoa, Kỳ Môn rule chunks).
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import {
  buildZiWeiEnrichmentChunks,
  buildMeiHuaEnrichmentChunks,
  buildQiMenEnrichmentChunks,
  buildBaZiTrachNhatEnrichmentChunks,
} from './metaphysics-enrichment.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CORPUS_PATH = path.join(ROOT, 'data', 'rag', 'corpus.json');
const OUT_DIR = path.join(ROOT, 'public', 'knowledge-packs');

const BRANCHES = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];

function buildZiWeiMetaphysicsChunks() {
  const chunks = [];
  const add = (item) => {
    const contentHash = crypto
      .createHash('sha256')
      .update(`${item.id}|${item.content_zh}|${item.content_vi}`)
      .digest('hex')
      .slice(0, 16);
    chunks.push({
      id: item.id,
      source_book: item.source_book || 'Tử Vi Đẩu Số Tân Biên (Hệ Quy Tắc Nam Phái)',
      chapter: item.chapter,
      title: item.title,
      content_zh: item.content_zh,
      content_vi: item.content_vi,
      keywords: item.keywords,
      category: 'classical_reference',
      dataset_id: 'ziwei_namphai_core',
      collection: '紫微斗數南派要訣',
      collection_vi: 'Cẩm Nang Quy Tắc Tử Vi Nam Phái & Ngũ Thuật',
      tier: 1,
      author: item.author || 'Vân Đằng Thái Thứ Lang (Tham chiếu quy tắc)',
      dynasty: 'Hiện đại / Truyền thống Việt Nam',
      genre: 'metaphysics_rule',
      domains: item.domains || ['ziwei'],
      evidence_role: 'DIRECT_RULE_SOURCE',
      normalized_text: `${item.title} ${item.content_zh} ${item.content_vi} ${item.keywords.join(' ')}`,
      license: 'Internal Deterministic Rule Summary (Chu Dịch Thư Viện V5)',
      verification_status: 'curated_core',
      translation_status: 'verified_curated',
      content_hash: contentHash,
      parser_version: '5.0.0',
      chunking_version: '5.0.0',
    });
  };

  // 1. 14 Major Stars (Chính Tinh)
  const majorStars = [
    {
      id: 'zw-star-tu-vi',
      name: 'Tử Vi',
      zh: '紫微星',
      el: 'Dương Thổ (Đế Tinh)',
      bright: ['B', 'Đ', 'M', 'B', 'V', 'M', 'M', 'Đ', 'M', 'B', 'V', 'B'],
      summary:
        'Tử Vi thuộc Dương Thổ, là Đế tinh chủ quản quan lộc, uy quyền, năng lực tổ chức, phẩm cách điềm đạm và khả năng chế giải hung tinh khi miếu vượng (Dần, Tỵ, Ngọ, Thân, Thìn, Tuất). Tử Vi tối hỷ Tả Phụ, Hữu Bật, Thiên Phủ, Thiên Tướng, Văn Xương, Văn Khúc hội chiếu (Quân Thần Khánh Hội); nếu độc tọa không có Tả Hữu phò tá gọi là Cô Quân, dễ tự đặt tiêu chuẩn cao và cô độc. Tại Tý, Mão, Dậu, Hợi ở thế Bình hòa cần cát hóa nâng đỡ.',
    },
    {
      id: 'zw-star-thien-co',
      name: 'Thiên Cơ',
      zh: '天機星',
      el: 'Âm Mộc (Thiện Tinh / Mưu Tinh)',
      bright: ['M', 'H', 'Đ', 'V', 'M', 'B', 'M', 'H', 'Đ', 'V', 'M', 'B'],
      summary:
        'Thiên Cơ thuộc Âm Mộc, chủ trí tuệ linh hoạt, mưu lược, kế hoạch, kỹ thuật, nghiên cứu và huynh đệ. Miếu Vượng tại Tý, Thìn, Ngọ, Tuất, Mão, Dậu; Hãm địa tại Sửu, Mùi. Hội Văn Xương, Văn Khúc, Hóa Khoa rất giỏi tham mưu và phân tích hệ thống; nếu gặp Kình Đà Hỏa Linh hoặc Hóa Kỵ ở thế hãm dễ suy nghĩ quá mức, lo âu, mất ngủ và hay thay đổi quyết định.',
    },
    {
      id: 'zw-star-thai-duong',
      name: 'Thái Dương',
      zh: '太陽星',
      el: 'Dương Hỏa (Quý Tinh / Quan Tinh)',
      bright: ['H', 'H', 'V', 'M', 'V', 'V', 'M', 'Đ', 'B', 'H', 'H', 'H'],
      summary:
        'Thái Dương thuộc Dương Hỏa, biểu trưng ánh sáng ban ngày, công danh, sự quang minh chính đại, tinh thần phụng sự và hình tượng người cha/nam giới. Sáng rực từ cung Dần qua Mão, Thìn, Tỵ, Ngọ đến Mùi; Hãm địa từ Dậu, Tuất, Hợi, Tý đến Sửu (Nhật trầm thủy bể). Đắc Xương Khúc, Khôi Việt, Hóa Lộc/Quyền/Khoa chủ danh tiếng bền vững; gặp Hóa Kỵ hoặc sát tinh ở cung đêm dễ lao tâm, gánh vác nặng và mỏi mắt/thần kinh.',
    },
    {
      id: 'zw-star-vu-khuc',
      name: 'Vũ Khúc',
      zh: '武曲星',
      el: 'Âm Kim (Chính Tài Tinh)',
      bright: ['V', 'M', 'Đ', 'B', 'M', 'B', 'V', 'M', 'Đ', 'B', 'M', 'B'],
      summary:
        'Vũ Khúc thuộc Âm Kim, là Chính Tài tinh chủ thực lực tài chính, kỷ luật vận hành, tính cương nghị và quyết đoán. Miếu Vượng tại Sửu, Thìn, Mùi, Tuất, Tý, Ngọ; không có vị trí Hãm địa trong bảng Nam Phái chuẩn. Vũ Khúc ưa Lộc Tồn, Hóa Lộc, Thiên Mã, Thiên Phủ, Thiên Tướng; kỵ gặp Hỏa Linh Không Kiếp và Hóa Kỵ đồng độ vì dễ gây áp lực tài chính hoặc cô khắc trong giao tiếp tình cảm.',
    },
    {
      id: 'zw-star-thien-dong',
      name: 'Thiên Đồng',
      zh: '天同星',
      el: 'Dương Thủy (Phúc Tinh)',
      bright: ['V', 'H', 'M', 'Đ', 'B', 'M', 'H', 'H', 'V', 'B', 'B', 'M'],
      summary:
        'Thiên Đồng thuộc Dương Thủy, là Phúc tinh chủ sự ôn hòa, nhân hậu, khả năng tái tạo tinh thần, nghệ thuật và đổi mới. Miếu Vượng tại Dần, Tỵ, Hợi, Tý, Thân; Hãm địa tại Sửu, Ngọ, Mùi. Thiên Đồng ưa Hóa Lộc, Hóa Quyền, Hóa Khoa để tạo động lực phấn đấu (bạch thủ thành gia); nếu quá an nhàn thiếu kích hoạt dễ thiếu quyết liệt, gặp sát tinh nặng thì tâm tư dễ dao động.',
    },
    {
      id: 'zw-star-liem-trinh',
      name: 'Liêm Trinh',
      zh: '廉貞星',
      el: 'Âm Hỏa (Tù Tinh / Thứ Đào Hoa)',
      bright: ['V', 'Đ', 'M', 'H', 'V', 'H', 'V', 'Đ', 'M', 'H', 'V', 'H'],
      summary:
        'Liêm Trinh thuộc Âm Hỏa, vừa chủ kỷ cương pháp lý, phẩm chất thanh liêm, vừa mang sắc thái thẩm mỹ và cảm xúc mạnh. Miếu Vượng tại Dần, Thân, Tý, Thìn, Ngọ, Tuất; Hãm địa tại Mão, Tỵ, Dậu, Hợi. Hội Thiên Phủ, Thiên Tướng, Văn Xương, Hóa Lộc rất giỏi quản trị và ngoại giao; nhưng nếu hãm địa gặp Kình Dương, Thiên Hình, Hóa Kỵ, Bạch Hổ cần đặc biệt giữ minh bạch giấy tờ, quy chế.',
    },
    {
      id: 'zw-star-thien-phu',
      name: 'Thiên Phủ',
      zh: '天府星',
      el: 'Dương Thổ (Lệnh Tinh / Kho Tài Lộc)',
      bright: ['M', 'M', 'M', 'B', 'M', 'Đ', 'V', 'M', 'M', 'B', 'M', 'Đ'],
      summary:
        'Thiên Phủ thuộc Dương Thổ, là Lệnh tinh Nam Đẩu và kho tàng tích lũy tài lộc, điền sản, sự khoan hòa và ổn định. Thiên Phủ không có vị trí Hãm địa, rất cần gặp Lộc Tồn hoặc Hóa Lộc để "kho đầy" (Phủ Phùng Lộc); tối kỵ gặp Địa Không, Địa Kiếp, Tuần, Triệt làm thành "Không Khố" (kho trống), khiến bề ngoài vững chãi nhưng dòng tiền thực tế hao tán.',
    },
    {
      id: 'zw-star-thai-am',
      name: 'Thái Âm',
      zh: '太陰星',
      el: 'Âm Thủy (Phú Tinh / Điền Tài Tinh)',
      bright: ['M', 'M', 'H', 'H', 'H', 'H', 'H', 'B', 'Đ', 'V', 'V', 'M'],
      summary:
        'Thái Âm thuộc Âm Thủy, biểu trưng ánh trăng ban đêm, chủ tích lũy tài sản, điền trạch, chiều sâu nội tâm, văn chương và hình tượng người mẹ/nữ giới. Miếu Vượng từ Dậu, Tuất, Hợi, Tý đến Sửu (đặc biệt tại Hợi là Nguyệt Lãng Thiên Môn); Hãm địa từ Dần qua Mão, Thìn, Tỵ đến Ngọ. Đắc Lộc Khoa Xương Khúc chủ phú túc thanh nhã; hãm địa gặp Đà Kỵ Không Kiếp dễ nhạy cảm, lo nghĩ chuyện gia đạo.',
    },
    {
      id: 'zw-star-tham-lang',
      name: 'Tham Lang',
      zh: '貪狼星',
      el: 'Dương Mộc đới Thủy (Đào Hoa / Biến Tinh)',
      bright: ['V', 'M', 'B', 'H', 'M', 'H', 'V', 'M', 'B', 'H', 'M', 'H'],
      summary:
        'Tham Lang thuộc Mộc đới căn Thủy, chủ khát vọng mở rộng, giao tế xã hội, tài nghệ đa dạng, tâm linh và sức hút cá nhân. Miếu Vượng tại Sửu, Thìn, Mùi, Tuất (Tứ Mộ), Tý, Ngọ; Hãm tại Mão, Tỵ, Dậu, Hợi. Tham Lang tại Tứ Mộ gặp Hỏa Tinh hoặc Linh Tinh miếu vượng tạo cách Tham Hỏa / Tham Linh tương phùng chủ bứt phá mạnh; nếu hãm địa gặp Đào Hồng Riêu Kỵ dễ phân tán năng lượng vào cảm xúc.',
    },
    {
      id: 'zw-star-cu-mon',
      name: 'Cự Môn',
      zh: '巨門星',
      el: 'Âm Thủy (Ám Tinh / Ngôn Luận Tinh)',
      bright: ['V', 'H', 'M', 'M', 'H', 'H', 'V', 'H', 'M', 'M', 'H', 'V'],
      summary:
        'Cự Môn thuộc Âm Thủy, chủ ngôn biện, phản biện sắc sảo, nghiên cứu chuyên sâu, luật lý, giảng dạy nhưng dễ vướng thị phi nếu thiếu ánh sáng hóa giải. Miếu Vượng tại Dần, Mão, Thân, Dậu, Tý, Ngọ, Hợi; Hãm tại Sửu, Thìn, Tỵ, Mùi, Tuất. Cự Môn tối hỷ Thái Dương sáng sủa hội chiếu (Cự Nhật Đồng Lâm) và Hóa Quyền, Hóa Lộc (quyền uy ngôn luận); kỵ Hóa Kỵ, Đà La, Linh Hỏa gây hiểu lầm lời nói.',
    },
    {
      id: 'zw-star-thien-tuong',
      name: 'Thiên Tướng',
      zh: '天相星',
      el: 'Dương Thủy (Ấn Tinh)',
      bright: ['M', 'M', 'M', 'H', 'V', 'Đ', 'V', 'Đ', 'M', 'H', 'V', 'Đ'],
      summary:
        'Thiên Tướng thuộc Dương Thủy, là Ấn tinh chủ tín nhiệm, công tâm, bảo chứng, phò tá và phẩm chất trọng chữ tín. Miếu Vượng tại Tý, Sửu, Dần, Thân, Thìn, Ngọ, Tuất; Hãm tại Mão, Dậu. Thiên Tướng rất nhạy với hai cung Giáp kề: được Hóa Lộc và Thiên Lương kề hai bên là "Tài Ấm Giáp Ấn" (rất cát), ngược lại bị Hóa Kỵ/Kình Dương kề bên với Thiên Lương là "Hình Tù Giáp Ấn" (dễ chịu sức ép thủ tục).',
    },
    {
      id: 'zw-star-thien-luong',
      name: 'Thiên Lương',
      zh: '天梁星',
      el: 'Ấm Thổ / Dương Mộc (Ấm Tinh / Thọ Tinh)',
      bright: ['M', 'V', 'M', 'M', 'V', 'H', 'M', 'V', 'H', 'Đ', 'V', 'H'],
      summary:
        'Thiên Lương trong Nam Phái thuộc Mộc (nhiều sách ghi Mộc đới Thổ), là Ấm tinh chủ che chở, y dược, giáo dục, cố vấn, thanh cao và giải ách. Miếu Vượng tại Tý, Sửu, Dần, Mão, Thìn, Ngọ, Mùi, Tuất; Hãm tại Tỵ, Thân, Hợi. Hội Thái Dương sáng, Văn Xương, Lộc Tồn tại Mão tạo cách "Dương Lương Xương Lộc" đỗ đạt học thuật; Thiên Lương quá vượng hội Hóa Lộc đôi khi gây tranh biện nguyên tắc nên ưa Hóa Khoa hơn.',
    },
    {
      id: 'zw-star-that-sat',
      name: 'Thất Sát',
      zh: '七殺星',
      el: 'Dương Kim đới Hỏa (Tướng Tinh)',
      bright: ['M', 'Đ', 'M', 'H', 'H', 'B', 'M', 'Đ', 'M', 'H', 'H', 'B'],
      summary:
        'Thất Sát thuộc Kim đới Hỏa, là Tướng tinh chủ quyền biến, dũng khí, độc lập khai phá và hành động dứt khoát trong hoàn cảnh khó. Miếu địa tại Tý, Dần, Ngọ, Thân (Thất Sát triều Đẩu / ngưỡng Đẩu); Đắc tại Sửu, Mùi; Hãm tại Mão, Thìn, Dậu, Tuất. Thất Sát miếu vượng gặp Tử Vi, Lộc Tồn, Tả Hữu chủ gánh vác trọng trách lớn; nếu hãm địa gặp Kình Đà Không Kiếp cần rèn sự điềm tĩnh, tránh nóng vội.',
    },
    {
      id: 'zw-star-pha-quan',
      name: 'Phá Quân',
      zh: '破軍星',
      el: 'Âm Thủy (Hao Tinh / Tiên Phong)',
      bright: ['M', 'V', 'H', 'H', 'Đ', 'H', 'M', 'V', 'H', 'H', 'Đ', 'H'],
      summary:
        'Phá Quân thuộc Âm Thủy, chủ tiên phong cải cách, phá cũ lập mới, tiêu hao trước rồi mới gây dựng thành tựu sau. Miếu Vượng tại Tý, Ngọ (Anh Tinh Nhập Miếu), Sửu, Mùi; Đắc tại Thìn, Tuất; Hãm tại Dần, Mão, Tỵ, Thân, Dậu, Hợi. Phá Quân rất ưa Hóa Lộc, Hóa Quyền và Tả Hữu để biến sự đột phá thành kết quả bền vững; không ưa Văn Xương, Văn Khúc đi lẻ hoặc Không Kiếp làm tăng biến động.',
    },
  ];

  for (const s of majorStars) {
    const brightTable = BRANCHES.map((b, idx) => `${b}:${s.bright[idx]}`).join(', ');
    add({
      id: s.id,
      chapter: `Chính Tinh · ${s.name}`,
      title: `Sao ${s.name} (${s.zh}) — Ngũ hành, Độ sáng 12 cung & Tinh yếu Nam Phái`,
      content_zh: `${s.zh}（${s.el}）十二宮廟旺得平陷：${brightTable}`,
      content_vi: `[Chính tinh ${s.name} (${s.zh})] Ngũ hành: ${s.el}. Bảng độ sáng 12 cung Nam Phái: ${brightTable}. ${s.summary}`,
      keywords: [s.name, s.zh, 'chính tinh', 'miếu vượng hãm', 'tử vi nam phái'],
      domains: ['ziwei'],
    });
  }

  // 2. Auxiliary Star Groups, Tứ Hóa, Tuần/Triệt, Vô Chính Diệu
  const coreRules = [
    {
      id: 'zw-rule-luc-cat',
      chapter: 'Phụ Tinh · Lục Cát Tinh',
      title: 'Lục Cát Tinh: Tả Phụ, Hữu Bật, Văn Xương, Văn Khúc, Thiên Khôi, Thiên Việt',
      content_zh: '六吉星：左輔、右弼（依生月）、文昌、文曲（依生時）、天魁、天鉞（依生年天干貴人）。',
      content_vi:
        'Lục Cát Tinh trong Tử Vi Nam Phái gồm 3 cặp trợ lực then chốt: (1) Tả Phụ (Dương Thổ, khởi Thìn thuận theo tháng sinh) và Hữu Bật (Âm Thủy, khởi Tuất nghịch theo tháng sinh) chủ phò tá, đội ngũ cộng sự, làm dày lực cho Tử Vi – Thiên Phủ; (2) Văn Xương (Dương Kim, khởi Tuất nghịch theo giờ sinh) và Văn Khúc (Âm Thủy, khởi Thìn thuận theo giờ sinh) chủ học thuật, khoa bảng, văn chương, tư duy biểu đạt; (3) Thiên Khôi (Dương Hỏa, Dương quý nhân) và Thiên Việt (Âm Hỏa, Âm quý nhân) an theo Thiên Can năm sinh chủ cơ hội nâng đỡ, quý nhân và danh vị.',
      keywords: ['Tả Phụ', 'Hữu Bật', 'Văn Xương', 'Văn Khúc', 'Thiên Khôi', 'Thiên Việt', 'Lục Cát'],
      domains: ['ziwei'],
    },
    {
      id: 'zw-rule-luc-sat',
      chapter: 'Phụ Tinh · Lục Sát Tinh',
      title: 'Lục Sát Tinh: Kình Dương, Đà La, Hỏa Tinh, Linh Tinh, Địa Không, Địa Kiếp',
      content_zh: '六煞星：擎羊、陀羅（夾祿存）、火星、鈴星（依生年支與生時順逆）、地空、地劫（依生時起亥）。',
      content_vi:
        'Lục Sát Tinh gồm: (1) Kình Dương (Dương Kim, đứng trước Lộc Tồn 1 cung) chủ va chạm trực diện, cương liệt, quyết đoán nhanh; Đà La (Âm Kim, đứng sau Lộc Tồn 1 cung) chủ dây dưa, cản trở ngầm nhưng bền bỉ nghiên cứu; (2) Hỏa Tinh (Dương Hỏa) và Linh Tinh (Âm Hỏa) an theo tam hợp Chi năm sinh và giờ sinh (chuẩn Nam Phái xét thuận nghịch theo Dương Nam/Âm Nữ thuận Hỏa nghịch Linh, Âm Nam/Dương Nữ nghịch Hỏa thuận Linh) chủ phản ứng bùng phát hoặc đột phá nhanh khi đắc địa cùng Tham Lang; (3) Địa Không (Âm Hỏa, khởi Hợi nghịch đến giờ sinh) và Địa Kiếp (Dương Hỏa, khởi Hợi thuận đến giờ sinh) chủ biến động bất ngờ, phá vỡ khuôn mẫu cũ, đòi hỏi quản trị rủi ro chặt chẽ.',
      keywords: ['Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Địa Không', 'Địa Kiếp', 'Lục Sát'],
      domains: ['ziwei'],
    },
    {
      id: 'zw-rule-loc-ma-bac-si',
      chapter: 'Phụ Tinh · Lộc Tồn, Thiên Mã & Vòng Bác Sĩ',
      title: 'Lộc Tồn, Thiên Mã & Vòng Bác Sĩ 12 Sao',
      content_zh: '祿存依生年天干定位（甲寅乙卯丙戊巳，丁己午宮庚申位，辛酉壬亥癸居子），天馬依生年地支三合衝動，博士十二神隨祿存順逆。',
      content_vi:
        'Lộc Tồn (Âm Thổ) an theo Thiên Can năm sinh (Giáp Dần, Ất Mão, Bính/Mậu Tỵ, Đinh/Kỷ Ngọ, Canh Thân, Tân Dậu, Nhâm Hợi, Quý Tý), không bao giờ nhập Tứ Mộ (Thìn Tuất Sửu Mùi), luôn bị Kình Dương và Đà La kẹp hai bên. Lộc Tồn chủ nguồn lực bền vững, tích lũy cẩn trọng và giải ách. Thiên Mã an tại Tứ Sinh (Dần Thân Tỵ Hợi) theo tam hợp Chi năm sinh (Thân Tý Thìn mã Dần, Dần Ngọ Tuất mã Thân, Tỵ Dậu Sửu mã Hợi, Hợi Mão Mùi mã Tỵ). Lộc Tồn đồng cung hoặc xung chiếu Thiên Mã tạo cách Lộc Mã Giao Trì chủ dịch chuyển sinh tài. Vòng Bác Sĩ 12 sao khởi từ Lộc Tồn đi thuận (Dương Nam/Âm Nữ) hoặc nghịch (Âm Nam/Dương Nữ).',
      keywords: ['Lộc Tồn', 'Thiên Mã', 'Lộc Mã Giao Trì', 'Bác Sĩ', 'Thanh Long', 'Tướng Quân'],
      domains: ['ziwei'],
    },
    {
      id: 'zw-rule-tu-hoa-nam-phai',
      chapter: 'Tứ Hóa · Bảng 10 Thiên Can Nam Phái & 4 Tầng Thời Gian',
      title: 'Tứ Hóa Nam Phái Việt Nam (Hóa Lộc, Hóa Quyền, Hóa Khoa, Hóa Kỵ)',
      content_zh: '南派十干四化：甲廉破武陽、乙機梁紫陰、丙同機昌廉、丁陰同機巨、戊貪陰右機、己武貪梁曲、庚陽武陰同、辛巨陽曲昌、壬梁紫左武、癸破巨陰貪。',
      content_vi:
        'Bảng Tứ Hóa chuẩn Tử Vi Nam Phái Việt Nam (Vân Đằng Thái Thứ Lang) theo 10 Thiên Can [Lộc – Quyền – Khoa – Kỵ]: Giáp (Liêm Trinh – Phá Quân – Vũ Khúc – Thái Dương); Ất (Thiên Cơ – Thiên Lương – Tử Vi – Thái Âm); Bính (Thiên Đồng – Thiên Cơ – Văn Xương – Liêm Trinh); Đinh (Thái Âm – Thiên Đồng – Thiên Cơ – Cự Môn); Mậu (Tham Lang – Thái Âm – Hữu Bật – Thiên Cơ); Kỷ (Vũ Khúc – Tham Lang – Thiên Lương – Văn Khúc); Canh (Thái Dương – Vũ Khúc – Thái Âm – Thiên Đồng); Tân (Cự Môn – Thái Dương – Văn Khúc – Văn Xương); Nhâm (Thiên Lương – Tử Vi – Tả Phụ – Vũ Khúc); Quý (Phá Quân – Cự Môn – Thái Âm – Tham Lang). Phải phân biệt 4 tầng: Tứ Hóa Bản Mệnh (nền tảng suốt đời), Tứ Hóa Đại Hạn (theo Can cung Đại Hạn 10 năm), Lưu Tứ Hóa (theo Can năm đang xét) và Tứ Hóa Lưu Nguyệt.',
      keywords: ['Tứ Hóa', 'Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ', 'Tứ Hóa Đại Hạn', 'Lưu Tứ Hóa'],
      domains: ['ziwei'],
    },
    {
      id: 'zw-rule-tuan-triet-vcd',
      chapter: 'Không Vong & Vô Chính Diệu',
      title: 'Tuần Trung Không Vong, Triệt Lộ Không Vong & Cung Vô Chính Diệu',
      content_zh: '旬中空亡依年干支旬首，截路空亡依年干五虎遁（甲己申酉、乙庚午未、丙辛辰巳、丁壬寅卯、戊癸子丑）。無正曜宮借對宮正星參看。',
      content_vi:
        'Triệt Lộ Không Vong an theo Thiên Can năm sinh (Giáp/Kỷ tại Thân–Dậu; Ất/Canh tại Ngọ–Mùi; Bính/Tân tại Thìn–Tỵ; Đinh/Nhâm tại Dần–Mão; Mậu/Quý tại Tý–Sửu), tác động mạnh ở tiền vận (trước ~30 tuổi), có tính chiết giảm cả cát lẫn hung. Tuần Trung Không Vong là 2 Địa Chi dư sau Quý trong tuần Giáp của Can Chi năm sinh, tác động bền âm ỉ về hậu vận. Cung Vô Chính Diệu (không có 14 chính tinh tọa thủ) có tính linh hoạt theo môi trường: khi luận phải tham chiếu chính tinh từ cung Xung Chiếu (nhưng phải ghi rõ là MƯỢN XUNG CHIẾU, lực chỉ bằng khoảng 60–70% tọa thủ, tuyệt đối không nhầm là sao tọa thủ trực tiếp). Cung Vô Chính Diệu gặp Tuần/Triệt án ngữ đúng cách có thể giảm xung phá của sát tinh.',
      keywords: ['Tuần', 'Triệt', 'Tuần Trung', 'Triệt Lộ', 'Vô Chính Diệu', 'mượn chính tinh xung chiếu', 'Đắc Tam Không'],
      domains: ['ziwei'],
    },
    {
      id: 'zw-rule-lien-cung',
      chapter: 'Cấu Trúc Liên Cung · Tam Phương Tứ Chính, Nhị Hợp & Giáp Cung',
      title: 'Nguyên Tắc Luận Liên Cung: Tam Phương Tứ Chính, Xung Chiếu, Nhị Hợp & Giáp Cung',
      content_zh: '三方四正（本宮、三合兩宮、對宮沖照）、六合暗合（子丑、寅亥、卯戌、辰酉、巳申、午未）、鄰宮夾制。',
      content_vi:
        'Khi luận bất kỳ cung nào trong 12 cung Tử Vi, cấm chỉ nhìn sao đơn lẻ tại bản cung mà phải xét đủ mạng lưới: (1) Bản cung (tọa thủ — trọng số trực tiếp cao nhất); (2) Hai cung Tam Hợp (cách ±4 Địa Chi: Thân–Tý–Thìn, Tỵ–Dậu–Sửu, Dần–Ngọ–Tuất, Hợi–Mão–Mùi — tạo tam giác cộng hưởng nội lực như Mệnh–Tài–Quan hay Phúc–Di–Phu); (3) Cung Xung Chiếu / Đối cung (cách 6 Địa Chi — phản ánh tương tác ngoại cảnh trực diện, đặc biệt quan trọng khi Bản cung Vô Chính Diệu); (4) Cung Nhị Hợp / Lục Hợp (Tý–Sửu, Dần–Hợi, Mão–Tuất, Thìn–Dậu, Tỵ–Thân, Ngọ–Mùi — ảnh hưởng ngầm); (5) Hai cung Giáp kề (±1 Địa Chi — tạo thế Giáp Nhật Nguyệt, Giáp Tả Hữu, Giáp Xương Khúc, Giáp Khoa Quyền Lộc hoặc bị Giáp Không Kiếp, Kình Đà).',
      keywords: ['Tam phương tứ chính', 'Tam hợp', 'Xung chiếu', 'Đối cung', 'Nhị hợp', 'Giáp cung', 'liên cung'],
      domains: ['ziwei'],
    },
    {
      id: 'zw-rule-12-cung-than',
      chapter: 'Hệ Thống 12 Cung & Cung Thân',
      title: 'Ý Nghĩa 12 Cung Chức Năng & Vị Trí Thân Cư trong Tử Vi Nam Phái',
      content_zh: '十二宮：命宮、兄弟、夫妻、子女、財帛、疾厄、遷移、奴僕（交友）、官祿（事業）、田宅、福德、父母，並重身宮所寄。',
      content_vi:
        '12 cung an ngược chiều kim đồng hồ từ Mệnh: Mệnh (cốt cách, tư duy, bản lĩnh), Huynh Đệ (anh chị em, đồng sự thân cận), Phu Thê (hôn nhân, sự đồng hành), Tử Tức (con cái, thế hệ kế thừa), Tài Bạch (quản trị dòng tiền, cách tạo thu nhập), Tật Ách (nhịp sinh hoạt, điểm dễ quá tải thể chất/tâm lý — không thay thế y khoa), Thiên Di (xã hội bên ngoài, dịch chuyển), Nô Bộc/Giao Hữu (bạn bè, mạng lưới cộng tác), Quan Lộc (sự nghiệp, chuyên môn), Điền Trạch (không gian sống, tài sản tích lũy), Phúc Đức (đời sống tinh thần, nội lực phục hồi, nếp nhà), Phụ Mẫu (cha mẹ, người dẫn dắt, thượng cấp). Cung Thân luôn gửi vào 1 trong 6 cung (Mệnh, Phúc, Quan, Di, Tài, Phu theo giờ sinh), phản ánh trọng tâm hành động từ trung vận trở đi.',
      keywords: ['12 cung', 'Mệnh', 'Thân cư', 'Phúc Đức', 'Quan Lộc', 'Tài Bạch', 'Phu Thê', 'Thiên Di', 'Điền Trạch', 'Tật Ách'],
      domains: ['ziwei'],
    },
    {
      id: 'zw-rule-cach-cuc-chinh',
      chapter: 'Cách Cục · Các Tổ Hợp Cách Cục Kinh Điển Nam Phái',
      title: 'Điều Kiện Thành Cách & Phá Cách của Các Cách Cục Trọng Yếu',
      content_zh: '紫府武相、殺破狼、機月同梁、日月並明、日月反背、明珠出海、巨日同臨、陽梁昌祿、三奇嘉會、祿馬交馳。',
      content_vi:
        'Cách cục chỉ thực sự thuần khiết (Thành Cách) khi đủ điều kiện vị trí, độ sáng và không bị Tuần/Triệt/Tứ Sát/Hóa Kỵ phá nặng: (1) Tử Phủ Vũ Tướng hội Tả Hữu Khoa Quyền Lộc: mẫu hình quản trị, điều hành chuẩn mực; (2) Sát Phá Tham miếu vượng hội Lộc Quyền/Hỏa Linh đắc địa: mẫu hình tiên phong khai phá; (3) Cơ Nguyệt Đồng Lương hội Xương Khúc Khoa Lộc: mẫu hình chuyên môn, hoạch định, hành chính – giáo dục; (4) Nhật Nguyệt Tịnh Minh (Thái Dương sáng ban ngày Dần–Ngọ hội Thái Âm sáng ban đêm Dậu–Sửu) đối lập hoàn toàn với Nhật Nguyệt Phản Bối (cả hai cùng Hãm địa, vất vả tự lập); (5) Minh Châu Xuất Hải (Mệnh Vô Chính Diệu tại Mùi có Thái Dương Mão + Thái Âm Hợi miếu chiếu); (6) Tam Kỳ Gia Hội (Hóa Khoa, Hóa Quyền, Hóa Lộc cùng hội về Tam phương tứ chính Mệnh). Khi bị sát/kỵ xen vào phải hạ xuống "Thành cách có điều kiện" hoặc "Bị phá cách một phần".',
      keywords: ['Cách cục', 'Tử Phủ Vũ Tướng', 'Sát Phá Tham', 'Cơ Nguyệt Đồng Lương', 'Nhật Nguyệt Tịnh Minh', 'Nhật Nguyệt Phản Bối', 'Minh Châu Xuất Hải', 'Tam Kỳ Gia Hội'],
      domains: ['ziwei'],
    },
    {
      id: 'zw-rule-van-han',
      chapter: 'Vận Hạn · Đại Hạn, Tiểu Hạn, Lưu Niên & Lưu Nguyệt',
      title: 'Phương Pháp Phân Tích Vận Hạn Đa Tầng (Đại Hạn 10 Năm, Lưu Niên, Tiểu Hạn, Lưu Nguyệt)',
      content_zh: '命好不如限好：本命為體，大限為十年環境，流年太歲與小限為歲運應期，流月定十二月節奏。',
      content_vi:
        'Luận vận hạn phải tuân thủ thứ bậc: Bản Mệnh là Thể (nền tảng bất biến), Đại Hạn 10 năm là bối cảnh giai đoạn (khởi từ cung Mệnh theo số Cục: Thủy 2, Mộc 3, Kim 4, Thổ 5, Hỏa 6; Dương Nam/Âm Nữ đi thuận, Âm Nam/Dương Nữ đi nghịch), Lưu Niên Thái Tuế (theo Địa Chi năm đang xét) + Tiểu Hạn (khởi theo tam hợp tuổi sinh, Nam thuận Nữ nghịch) là điểm kích hoạt sự kiện trong năm, còn Lưu Nguyệt xác định nhịp 12 tháng âm lịch. Khi Tứ Hóa Đại Hạn và Lưu Tứ Hóa trùng kích một trục cung (nhất là Song Lộc hội hợp hoặc Song Kỵ giao chiến), trục cung đó sẽ biểu hiện rõ nét nhất trong thực tế.',
      keywords: ['Đại Hạn', 'Tiểu Hạn', 'Lưu Niên', 'Lưu Nguyệt', 'Lưu Thái Tuế', 'Song Lộc', 'Song Kỵ'],
      domains: ['ziwei'],
    },
    {
      id: 'bazi-core-rules',
      chapter: 'Bát Tự · Nhật Chủ, Nguyệt Lệnh, Thập Thần & Dụng Hỷ Thần',
      title: 'Nguyên Lý Cốt Lõi Bát Tự – Tứ Trụ & Hội Luận Tử Vi × Bát Tự',
      content_zh: '四柱八字以日干為日主，審月令節氣旺相休囚死以定強弱，取扶抑、調候、通關之用神。',
      content_vi:
        'Bát Tự (Tứ Trụ) lập theo lịch Tiết Khí (đổi năm tại Lập Xuân, đổi tháng theo 12 Tiết đầu tháng), lấy Thiên Can ngày sinh làm Nhật Chủ, đối chiếu Nguyệt Lệnh (Chi tháng sinh) và sự thông căn/thấu can trên 4 trụ Năm–Tháng–Ngày–Giờ để định Vượng/Nhược. Nhật Chủ thân vượng thường ưa Khắc – Tiết – Hao (Quan Sát, Thực Thương, Tài tinh); Nhật Chủ thân nhược thường ưa Sinh – Phù (Ấn tinh, Tỷ Kiếp), kết hợp Điều Hậu (cân bằng Hàn Nhiệt Táo Thấp theo mùa sinh). Khi hội luận Tử Vi × Bát Tự, không ép hai hệ phải giống nhau tuyệt đối mà đối chiếu Dụng/Hỷ Thần Ngũ Hành của Bát Tự với hành của Đại Hạn và tổ hợp sao Tử Vi.',
      keywords: ['Bát Tự', 'Tứ Trụ', 'Nhật Chủ', 'Dụng Thần', 'Hỷ Thần', 'Kỵ Thần', 'Thập Thần', 'Tiết khí'],
      domains: ['bazi', 'ziwei'],
    },
    {
      id: 'meihua-core-rules',
      chapter: 'Mai Hoa Dịch Số · Khởi Quẻ & Sinh Khắc Thể Dụng',
      title: 'Nguyên Tắc Mai Hoa Dịch Số: Quẻ Bản, Quẻ Hỗ, Quẻ Biến & Quan Hệ Thể – Dụng',
      content_zh: '梅花易數以不動之八卦為體（己身為主），動爻所在之卦為用（事應為客）：用生體吉，體克用可成而遲，用克體凶，體生用耗損，比和順遂。',
      content_vi:
        'Trong Mai Hoa Dịch Số (Thiệu Khang Tiết), quẻ 6 hào chia thành Thượng Quái và Hạ Quái (mỗi quái 3 hào): quái không có hào động là Quẻ Thể (chủ thể/mình), quái có hào động là Quẻ Dụng (sự việc/ngoại cảnh), trải qua Quẻ Hỗ (quá trình trung gian từ hào 2-3-4 và 3-4-5) đến Quẻ Biến (kết cục). Ngũ hành Dụng sinh Thể là đại cát (được trợ lực); Thể đồng hành Dụng (Tỷ Hòa) là thuận lợi; Thể khắc Dụng là làm chủ được việc nhưng tốn công; Thể sinh Dụng là hao tổn tâm sức; Dụng khắc Thể là nghịch cảnh cần thận trọng, đồng thời xét thêm khí vượng suy của Ngũ hành theo bốn mùa Xuân Mộc, Hạ Hỏa, Thu Kim, Đông Thủy, Tứ Quý Thổ.',
      keywords: ['Mai Hoa Dịch Số', 'Quẻ Thể', 'Quẻ Dụng', 'Quẻ Hỗ', 'Quẻ Biến', 'Thiệu Khang Tiết'],
      domains: ['meihua', 'iching'],
    },
    {
      id: 'qimen-core-rules',
      chapter: 'Kỳ Môn Độn Giáp · Thời Gia Chuyển Bàn',
      title: 'Cấu Trúc Thời Gia Kỳ Môn Độn Giáp – Chuyển Bàn: Độn Cục, Cửu Tinh, Bát Môn, Bát Thần',
      content_zh: '時家奇門轉盤：冬至後陽遁順布六儀逆布三奇，夏至後陰遁逆布六儀順布三奇；旬首符頭定直符（九星）與直使（八門）。',
      content_vi:
        'Thời gia Kỳ Môn Độn Giáp (Chuyển bàn) chia năm theo 24 Tiết Khí: từ Đông Chí đến trước Hạ Chí dùng Dương Độn (1–9 cục, Lục Nghi Mậu Kỷ Canh Tân Nhâm Quý đi thuận, Tam Kỳ Đinh Bính Ất đi nghịch trên Cửu Cung Lạc Thư); từ Hạ Chí đến trước Đông Chí dùng Âm Độn (9–1 cục, Lục Nghi đi nghịch, Tam Kỳ đi thuận), mỗi tiết khí chia Thượng – Trung – Hạ nguyên. Tuần thủ của Can Chi giờ xác định Trực Phù (chủ Cửu Tinh trên Thiên Bàn xoay theo Can giờ) và Trực Sử (chủ Bát Môn trên Nhân Bàn xoay theo bước tiến Địa Chi giờ), phối hợp Bát Thần (Trực Phù, Đằng Xà, Thái Âm, Lục Hợp, Bạch Hổ, Huyền Vũ, Cửu Địa, Cửu Thiên) và Tam Cát Môn (Khai, Hưu, Sinh).',
      keywords: ['Kỳ Môn Độn Giáp', 'Dương Độn', 'Âm Độn', 'Trực Phù', 'Trực Sử', 'Bát Môn', 'Cửu Tinh', 'Bát Thần', 'Tam Kỳ Lục Nghi'],
      domains: ['qimen', 'iching'],
    },
  ];

  for (const r of coreRules) {
    add(r);
  }

  // 3. Atomic 12 Palaces + Cung Thân chunks
  const palaceChunks = [
    ['menh', 'Cung Mệnh (命宮)', 'Cung Mệnh chủ bản ngã, cốt cách bẩm sinh, khuynh hướng tư duy, khí chất ứng xử và trục điều phối toàn bộ 12 cung. Khi luận Mệnh phải xét chính tinh tọa thủ, độ sáng M/V/Đ/B/H, quan hệ Ngũ hành Bản Mệnh – Cục, Tam phương Tài Bạch – Quan Lộc và Xung chiếu Thiên Di.'],
    ['phu-mau', 'Cung Phụ Mẫu (父母宮)', 'Cung Phụ Mẫu phản ánh nền tảng gia đình gốc, sự giáo dưỡng của song thân, tương tác với bậc trưởng bối, thầy cô hoặc cấp trên trực tiếp. Giữ giới hạn đạo đức: tuyệt đối không suy đoán tuổi thọ hay bệnh lý của cha mẹ từ vị trí sao.'],
    ['phuc-duc', 'Cung Phúc Đức (福德宮)', 'Cung Phúc Đức chủ đời sống tinh thần, hệ giá trị nội tâm, khả năng phục hồi trước nghịch cảnh, nếp phúc ấm gia tộc và căn cơ bình an dài hạn. Phúc Đức đối xung Tài Bạch, nhắc nhở sự cân bằng giữa tích lũy vật chất và dưỡng tâm.'],
    ['dien-trach', 'Cung Điền Trạch (田宅宮)', 'Cung Điền Trạch chủ môi trường cư trú, sự ổn định gia đạo, năng lực tích lũy tài sản hữu hình dài hạn và không gian làm việc. Ưa Thiên Phủ, Thái Âm sáng, Vũ Khúc, Lộc Tồn; kỵ Không Kiếp, Đại Tiểu Hao làm xáo trộn chỗ ở.'],
    ['quan-loc', 'Cung Quan Lộc (官祿宮)', 'Cung Quan Lộc chủ phương thức hành nghề, định hướng chuyên môn, kỷ luật công việc, trách nhiệm tổ chức và uy tín sự nghiệp. Phải luận song hành trong tam giác Mệnh – Tài – Quan và đối cung Phu Thê (cân bằng sự nghiệp – gia đình).'],
    ['no-boc', 'Cung Nô Bộc / Giao Hữu (奴僕宮)', 'Cung Nô Bộc (Giao Hữu) chủ mạng lưới bạn bè, đồng sự, cộng sự dưới quyền hoặc đối tác phối hợp, thể hiện chất lượng tương trợ xã hội và nguyên tắc giữ ranh giới hợp tác.'],
    ['thien-di', 'Cung Thiên Di (遷移宮)', 'Cung Thiên Di đối xung trực tiếp với Mệnh, chủ môi trường xã hội bên ngoài, năng lực thích ứng khi đi xa, chuyển đổi bối cảnh sống và ấn tượng đầu tiên trước cộng đồng. Khi Mệnh Vô Chính Diệu thì Thiên Di càng đóng vai trò tham chiếu trọng yếu.'],
    ['tat-ach', 'Cung Tật Ách (疾厄宮)', 'Cung Tật Ách trong Tử Vi truyền thống biểu trưng nhịp sinh hoạt và những điểm dễ tích tụ áp lực thể chất – tinh thần khi làm việc quá sức. Luận giải Tật Ách chỉ phục vụ điều chỉnh lối sống dưỡng sinh, tuyệt đối không thay thế chẩn đoán y khoa.'],
    ['tai-bach', 'Cung Tài Bạch (財帛宮)', 'Cung Tài Bạch chủ thái độ quản trị nguồn lực, phương thức tạo thu nhập chính đáng, thói quen chi tiêu – tích lũy và độ bền dòng tiền. Ưa Vũ Khúc, Thiên Phủ, Thái Âm miếu vượng, Lộc Tồn, Hóa Lộc; kỵ Không Kiếp, Song Hao nếu thiếu kỷ luật ngân sách.'],
    ['tu-tuc', 'Cung Tử Tức (子女宮)', 'Cung Tử Tức chủ tinh thần trách nhiệm nuôi dưỡng, giáo dục thế hệ kế cận, mối liên kết với học trò, hậu bối hoặc các dự án sáng tạo dài hạn. Không dùng để ấn định cứng nhắc số con hay giới tính.'],
    ['phu-the', 'Cung Phu Thê (夫妻宮)', 'Cung Phu Thê chủ quan niệm tình cảm, cách lắng nghe và đồng hành trong hôn nhân, tiêu chuẩn chọn bạn đời và sự phối hợp vai trò giữa gia đình với sự nghiệp (đối cung Quan Lộc). Không phán đoán định mệnh tuyệt đối về chia ly.'],
    ['huynh-de', 'Cung Huynh Đệ (兄弟宮)', 'Cung Huynh Đệ chủ sự gắn kết, sẻ chia giữa anh chị em ruột thịt và những bằng hữu thân thiết ngang hàng, đồng thời tạo thế Giáp cung trực tiếp bên cạnh cung Mệnh.'],
    ['than-cu', 'Cung Thân & 6 Thế Thân Cư (身宮)', 'Cung Thân an theo tháng và giờ sinh, luôn đồng cung với 1 trong 6 cung: Thân cư Mệnh (tự chủ cao, trước sau nhất quán), Thân cư Phúc Đức (trọng đời sống tinh thần và thiện nghiệp), Thân cư Quan Lộc (lấy sự nghiệp và trách nhiệm làm trục sống), Thân cư Thiên Di (phát triển qua dịch chuyển và giao tiếp xã hội), Thân cư Tài Bạch (trọng quản trị nguồn lực thực tế), Thân cư Phu Thê (trọng sự đồng hành gia đạo).'],
  ];

  for (const [slug, title, text] of palaceChunks) {
    add({
      id: `zw-palace-${slug}`,
      chapter: `12 Cung · ${title}`,
      title: `Tinh yếu ${title} trong Tử Vi Nam Phái`,
      content_zh: title,
      content_vi: text,
      keywords: [title.split(' (')[0], '12 cung', 'tử vi nam phái'],
      domains: ['ziwei'],
    });
  }

  // 4. Additional Auxiliary Star Rings & Pairs
  const extraStarRules = [
    ['dao-hong-hy', 'Tam Minh: Đào Hoa, Hồng Loan & Thiên Hỷ', '桃花、紅鸞、天喜', 'Hồng Loan (Âm Thủy, khởi Mão nghịch theo Chi năm) và Thiên Hỷ (Dương Thủy, đối xung Hồng Loan) chủ nhân duyên chính danh, hỷ sự, thiện cảm xã hội và thẩm mỹ. Đào Hoa (Mộc, an theo tam hợp Chi năm tại Mão/Dậu/Ngọ/Tý) chủ sức hút nghệ thuật, duyên giao tiếp sớm; đi cùng Văn Xương, Văn Khúc, Thiên Cơ rất khéo léo, nhưng nếu hội Thiên Riêu, Đà La, Hóa Kỵ cần giữ chừng mực cảm xúc.'],
    ['hinh-rieu-khoc-hu', 'Thiên Hình, Thiên Riêu, Thiên Khốc & Thiên Hư', '天刑、天姚、天哭、天虛', 'Thiên Hình (Dương Hỏa, khởi Dậu thuận theo tháng sinh) chủ kỷ luật, pháp chế, kỹ thuật chính xác, y dược (hội Thiên Lương/Thái Dương miếu rất quý; hãm gặp Kình/Kỵ dễ căng thẳng quy tắc). Thiên Riêu (Âm Thủy, khởi Sửu thuận theo tháng) chủ lãng mạn, nghệ thuật hoặc đa cảm. Thiên Khốc (khởi Ngọ nghịch theo Chi năm) và Thiên Hư (khởi Ngọ thuận theo Chi năm) chủ cảm xúc sâu sắc, nghị lực vượt khó hoặc tiếng vang nghị luận khi đắc địa tại Tý/Ngọ/Mão/Dậu.'],
    ['vong-thai-tue', 'Vòng Thái Tuế 12 Sao: Thái Tuế, Thiếu Dương, Tang Môn, Thiếu Âm, Quan Phù, Tử Phù, Tuế Phá, Long Đức, Bạch Hổ, Phúc Đức, Điếu Khách, Trực Phù', '太歲十二神煞', 'Vòng Thái Tuế an thuận theo 12 Địa Chi khởi từ Chi năm sinh, phản ánh lập trường đạo lý và ứng xử xã hội: bộ Thái Tuế – Quan Phù – Bạch Hổ chủ lý lẽ sắc bén, quyết liệt công việc; bộ Thiếu Dương – Tử Phù – Phúc Đức (Thiên Không đi kèm Thiếu Dương) chủ minh triết, khéo hóa giải; bộ Tang Môn – Tuế Phá – Điếu Khách chủ hay trăn trở, đổi mới; bộ Thiếu Âm – Long Đức – Trực Phù chủ nhường nhịn, nhân hậu, tích phúc giải hung.'],
    ['vong-trang-sinh', 'Vòng Tràng Sinh 12 Sao theo Ngũ Hành Cục', '長生十二神：長生、沐浴、冠帶、臨官、帝旺、衰、病、死、墓、絕、胎、養', 'Vòng Tràng Sinh khởi theo Ngũ Hành Cục (Thủy/Thổ Cục khởi Thân, Mộc Cục khởi Hợi, Kim Cục khởi Tỵ, Hỏa Cục khởi Dần; Dương Nam/Âm Nữ đi thuận, Âm Nam/Dương Nữ đi nghịch), mô tả nhịp sinh trưởng – chín muồi – thu tàng – ấp ủ của khí lực tại từng cung và từng Đại Hạn 10 năm.'],
    ['co-qua-long-phuong', 'Cô Thần – Quả Tú, Long Trì – Phượng Các & Giải Thần', '孤辰寡宿、龍池鳳閣、解神', 'Cô Thần và Quả Tú (an theo phương vị tam hội Chi năm sinh) chủ tính độc lập tự chủ cao, chiều sâu nghiên cứu độc lập nhưng đôi khi khó mở lòng chia sẻ. Long Trì (khởi Thìn thuận theo Chi năm) và Phượng Các (khởi Tuất nghịch theo Chi năm, đồng độ Giải Thần) chủ cốt cách thanh nhã, khiếu kiến trúc – nghệ thuật, nhạy cảm văn hóa và khả năng hóa giải bất hòa.'],
  ];

  for (const [slug, title, zh, vi] of extraStarRules) {
    add({
      id: `zw-aux-${slug}`,
      chapter: `Phụ Tinh · ${title.split(':')[0]}`,
      title,
      content_zh: zh,
      content_vi: vi,
      keywords: title.replace(/[:&,]/g, ' ').split(/\s+/).filter((w) => w.length > 2),
      domains: ['ziwei'],
    });
  }

  // 5. Individual Classic Pattern Chunks
  const patternChunks = [
    ['nhat-nguyet-tinh-minh', 'Cách Nhật Nguyệt Tịnh Minh vs Nhật Nguyệt Phản Bối', '日月並明與日月反背', 'Nhật Nguyệt Tịnh Minh thành lập khi Thái Dương ở cung ban ngày (Dần, Mão, Thìn, Tỵ, Ngọ) sáng sủa đồng thời Thái Âm ở cung ban đêm (Dậu, Tuất, Hợi, Tý, Sửu) miếu vượng hội chiếu về Mệnh (tiêu biểu Mệnh tại Sửu/Mùi hoặc Dần/Thân đắc cách), chủ trí tuệ quang minh, công danh thuận lợi. Ngược lại, nếu Thái Dương rơi vào Dậu–Sửu (đêm) và Thái Âm rơi vào Dần–Ngọ (ngày) đều Hãm địa gọi là Nhật Nguyệt Phản Bối, chủ tự thân lập nghiệp vất vả, cần Khoa Lộc hoặc Tuần/Triệt điều hòa.'],
    ['minh-chau-xuat-hai', 'Cách Minh Châu Xuất Hải', '明珠出海格', 'Mệnh an tại cung Mùi Vô Chính Diệu, có Thái Dương Miếu tại Mão và Thái Âm Miếu tại Hợi cùng Thiên Đồng – Cự Môn/Thiên Lương sáng sủa tam hợp xung chiếu về, không bị Tứ Sát hay Hóa Kỵ phá vỡ: ví như ngọc sáng nhô lên mặt biển, chủ học vấn sâu rộng, danh vọng thanh cao.'],
    ['duong-luong-xuong-loc', 'Cách Dương Lương Xương Lộc', '陽梁昌祿格', 'Thái Dương và Thiên Lương miếu vượng (đặc biệt tại Mão) hội hợp Văn Xương và Lộc Tồn (hoặc Hóa Lộc), không bị sát kỵ xung phá: đại cát cho nghiên cứu khoa học, học thuật, khảo thí, giảng dạy và cố vấn chuyên môn cao.'],
    ['cu-nhat-dong-lam', 'Cách Cự Nhật Đồng Lâm', '巨日同臨格', 'Cự Môn và Thái Dương đồng cung tại Dần (hoặc hội chiếu sáng sủa tại Thân khi Thái Dương còn khí lực, tốt nhất tại Dần): ánh sáng Thái Dương xua tan cái ám của Cự Môn, biến khẩu tài thành năng lực thuyết phục, ngoại giao, pháp luật và truyền thông chuẩn mực.'],
    ['tai-am-hinh-tu-giap-an', 'Cách Tài Ấm Giáp Ấn & Hình Tù Giáp Ấn', '財蔭夾印與刑囚夾印', 'Thiên Tướng là Ấn tinh rất trọng hai cung giáp kề: khi Thiên Lương (Ấm tinh) ở một bên và Hóa Lộc (Tài tinh, thường đi cùng Cự Môn Hóa Lộc) ở bên kia kẹp Thiên Tướng thì thành "Tài Ấm Giáp Ấn" chủ phúc lộc, uy tín vững vàng; ngược lại nếu Hóa Kỵ hoặc Kình Dương (Hình/Tù) cùng Thiên Lương kẹp hai bên Thiên Tướng thì thành "Hình Tù Giáp Ấn", nhắc nhở cẩn trọng quy trình pháp lý và sức ép trách nhiệm.'],
  ];

  for (const [slug, title, zh, vi] of patternChunks) {
    add({
      id: `zw-pattern-${slug}`,
      chapter: `Cách Cục · ${title}`,
      title,
      content_zh: zh,
      content_vi: vi,
      keywords: [title, 'cách cục', 'tử vi nam phái'],
      domains: ['ziwei'],
    });
  }

  return chunks;
}

function sha256Hex(str) {
  return crypto.createHash('sha256').update(str, 'utf8').digest('hex');
}

async function loadExpandedZiWeiKbChunks() {
  const vite = await createViteServer({
    root: ROOT,
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  });
  try {
    const mod = await vite.ssrLoadModule('/src/lib/ziwei/deepKnowledgeRag.ts');
    const corpus = mod.ZIWEI_DEEP_RAG_CORPUS || [];
    return corpus.map((entry) => {
      const contentVi = [
        entry.content,
        entry.practicalScenarios?.length ? `Tình huống thực tế: ${entry.practicalScenarios.join(' ')}` : '',
        entry.mitigationActions?.length ? `Ứng xử & chế hóa: ${entry.mitigationActions.join(' ')}` : '',
      ]
        .filter(Boolean)
        .join(' ');
      const keywords = Array.from(
        new Set(
          [
            ...(entry.stars || []),
            entry.star,
            entry.palace !== 'all' ? entry.palace : '',
            entry.formation,
            entry.annual_star,
            entry.flying_star,
            entry.category,
            'tử vi nam phái',
          ].filter(Boolean),
        ),
      );
      const contentHash = crypto
        .createHash('sha256')
        .update(`${entry.id}|${entry.title}|${contentVi}`)
        .digest('hex')
        .slice(0, 16);
      return {
        id: entry.id,
        source_book: 'Tử Vi Đẩu Số Nam Phái — Kho Tri Thức 6 Lớp Đầy Đủ 12 Cung',
        chapter: `Kho Tử Vi · ${entry.category}`,
        title: entry.title,
        content_zh: entry.topic,
        content_vi: contentVi,
        keywords,
        category: 'classical_reference',
        dataset_id: 'ziwei_namphai_6layer_kb',
        collection: '紫微斗數十二宮實戰全庫',
        collection_vi: 'Kho Tri Thức Tử Vi Nam Phái 12 Cung & Tứ Hóa',
        tier: 1,
        author: 'Hệ Tri Thức Chu Dịch Thư Viện (Nam Phái)',
        dynasty: 'Truyền thống Việt Nam',
        genre: 'metaphysics_rule',
        domains: ['ziwei'],
        evidence_role: 'DIRECT_RULE_SOURCE',
        normalized_text: `${entry.title} ${entry.topic} ${contentVi} ${keywords.join(' ')}`,
        license: 'Chu Dịch Thư Viện Curated Academic Reference',
        verification_status: 'curated_core',
        translation_status: 'verified_curated',
        content_hash: contentHash,
        parser_version: '7.0.0',
        chunking_version: '7.0.0',
        topic: entry.topic,
        star: entry.star,
        stars: entry.stars,
        palace: entry.palace,
        brightness: entry.brightness,
        ziwei_category: entry.category,
        formation: entry.formation,
        flying_star: entry.flying_star,
        annual_star: entry.annual_star,
        domain_group: entry.domain_group,
        knowledge_type: entry.type,
      };
    });
  } finally {
    await vite.close();
  }
}

async function main() {
  if (!fs.existsSync(CORPUS_PATH)) {
    throw new Error(`Missing corpus at ${CORPUS_PATH}`);
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const rawCorpus = JSON.parse(fs.readFileSync(CORPUS_PATH, 'utf8'));
  const expandedZiWeiChunks = await loadExpandedZiWeiKbChunks();
  const seenZiWeiIds = new Set();
  const ziweiMetaphysicsChunks = [
    ...buildZiWeiMetaphysicsChunks(),
    ...buildZiWeiEnrichmentChunks(),
    ...expandedZiWeiChunks,
  ].filter((c) => {
    if (seenZiWeiIds.has(c.id)) return false;
    seenZiWeiIds.add(c.id);
    return true;
  });

  const ichingChunks = [...buildMeiHuaEnrichmentChunks()];
  const confucianChunks = [...buildQiMenEnrichmentChunks()];
  const literaryChunks = [...buildBaZiTrachNhatEnrichmentChunks()];

  const confucianSourceHints = new Set([
    '四书五经',
    '论语',
  ]);
  const confucianTitleHints = ['朱子家训', '增广贤文', '弟子规', '三字经', '千字文', 'Chu Tử Gia Huấn', 'Tăng Quảng Hiền Văn', 'Đệ Tử Quy', 'Tam Tự Kinh', 'Thiên Tự Văn'];

  for (const chunk of rawCorpus) {
    // Strip any heavy accidental vector array if present
    const clean = { ...chunk };
    delete clean.embedding;
    delete clean.vector;

    if (clean.category === 'iching_core' || clean.dataset_id === '周易' || clean.collection === '周易') {
      ichingChunks.push(clean);
    } else if (
      confucianSourceHints.has(clean.collection) ||
      confucianSourceHints.has(clean.dataset_id) ||
      confucianTitleHints.some((h) => (clean.source_book || '').includes(h) || (clean.title || '').includes(h))
    ) {
      confucianChunks.push(clean);
    } else {
      literaryChunks.push(clean);
    }
  }

  const packDefinitions = [
    {
      packId: 'pack-ziwei-metaphysics',
      filename: 'pack-ziwei-metaphysics.json',
      title: 'Gói 1 · Tử Vi Nam Phái (14 Chính Tinh, 100+ Phụ Tinh, Cách Cục & Tứ Hóa)',
      subtitle: '14 Chính Tinh kèm độ sáng, Lục Cát/Sát, Vòng Thái Tuế/Bác Sĩ/Tràng Sinh, Tứ Hóa 3 tầng, Tuần/Triệt & Tam Phương Tứ Chính',
      tier: 'core',
      autoInstall: true,
      domains: ['ziwei', 'bazi', 'meihua', 'qimen'],
      evidenceRoleSummary: 'DIRECT_RULE_SOURCE',
      license: 'Chu Dịch Thư Viện Curated Metaphysics Rules',
      chunks: ziweiMetaphysicsChunks,
    },
    {
      packId: 'pack-iching-core',
      filename: 'pack-iching-core.json',
      title: 'Gói 2 · Kinh Dịch (64 Quẻ · 384 Hào Từ) & Mai Hoa Dịch Số',
      subtitle: '64 Quẻ Kinh Dịch, 384 Hào từ song ngữ, Bát Quái loại tượng, Thể–Dụng & Vượng–Tướng–Hưu–Tù–Tử 4 mùa',
      tier: 'core',
      autoInstall: true,
      domains: ['iching', 'liuyao', 'meihua'],
      evidenceRoleSummary: 'DIRECT_RULE_SOURCE',
      license: 'Public Domain Classical Text + Curated Vietnamese Commentary',
      chunks: ichingChunks,
    },
    {
      packId: 'pack-confucian-classics',
      filename: 'pack-confucian-classics.json',
      title: 'Gói 3 · Kỳ Môn Độn Giáp (100 Khắc Ứng) & Tứ Thư Triết Lý',
      subtitle: 'Cửu Cung, Bát Môn, Cửu Tinh, Bát Thần, đủ 100 tổ hợp Thập Thiên Can Khắc Ứng, Dụng Thần cùng Đại Học – Trung Dung – Luận Ngữ',
      tier: 'core',
      autoInstall: true,
      domains: ['qimen', 'confucian_classics', 'classical_philosophy', 'ethics', 'self_cultivation'],
      evidenceRoleSummary: 'DIRECT_RULE_SOURCE',
      license: 'MIT / Public Domain + Curated Kỳ Môn Reference',
      chunks: confucianChunks,
    },
    {
      packId: 'pack-classical-prose-poetry',
      filename: 'pack-classical-prose-poetry.json',
      title: 'Gói 4 · Bát Tự Tứ Trụ (60 Hoa Giáp), Trạch Nhật (28 Tú) & Cổ Văn',
      subtitle: '60 Hoa Giáp & Nạp Âm, Tàng Can, Thập Thần, 12 Trực, 28 Tú, Hoàng Đạo cùng Cổ Văn Quan Chỉ, Kinh Thi, Sở Từ & Đường Thi',
      tier: 'core',
      autoInstall: true,
      domains: ['bazi', 'ziwei', 'classical_prose', 'shijing', 'chuci', 'tang_poetry', 'cultural_reference'],
      evidenceRoleSummary: 'DOCTRINAL_SOURCE',
      license: 'MIT / Public Domain + Curated Bát Tự & Trạch Nhật Reference',
      chunks: literaryChunks,
    },
  ];

  const manifestPacks = [];
  let totalChunksAcrossPacks = 0;

  for (const def of packDefinitions) {
    const packPayload = {
      packId: def.packId,
      version: '6.0.0',
      generatedAt: new Date().toISOString(),
      title: def.title,
      subtitle: def.subtitle,
      tier: def.tier,
      domains: def.domains,
      evidenceRoleSummary: def.evidenceRoleSummary,
      license: def.license,
      chunkCount: def.chunks.length,
      chunks: def.chunks,
    };
    const jsonStr = JSON.stringify(packPayload);
    const sha256 = sha256Hex(jsonStr);
    const byteSize = Buffer.byteLength(jsonStr, 'utf8');
    fs.writeFileSync(path.join(OUT_DIR, def.filename), jsonStr, 'utf8');

    const uniqueDocs = new Set(def.chunks.map((c) => c.parent_doc_id || `${c.source_book}:${c.chapter}`)).size;
    totalChunksAcrossPacks += def.chunks.length;

    manifestPacks.push({
      packId: def.packId,
      version: '6.0.0',
      url: `/knowledge-packs/${def.filename}`,
      title: def.title,
      subtitle: def.subtitle,
      tier: def.tier,
      autoInstall: def.autoInstall,
      domains: def.domains,
      evidenceRoleSummary: def.evidenceRoleSummary,
      license: def.license,
      chunkCount: def.chunks.length,
      documentCount: uniqueDocs,
      sizeBytes: byteSize,
      sizeKB: Math.round(byteSize / 1024),
      sha256,
    });
  }

  const manifest = {
    schemaVersion: '6.0.0',
    generatedAt: new Date().toISOString(),
    retrievalEngine: 'Browser-Local IndexedDB + Okapi BM25 + CJK/Viet-Han Cross-Lingual Expansion',
    vectorMode: 'lexical_only_local',
    sourceCommit: 'b8594f81a89752241442f2ce267d6f66f96704ee',
    totalPacks: manifestPacks.length,
    totalChunks: totalChunksAcrossPacks,
    packs: manifestPacks,
  };

  fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  console.log(
    `Built ${manifestPacks.length} Knowledge Packs (${totalChunksAcrossPacks} total chunks) into public/knowledge-packs/:`,
  );
  for (const p of manifestPacks) {
    console.log(`  - ${p.packId}: ${p.chunkCount} chunks (${p.sizeKB} KB, sha256=${p.sha256.slice(0, 12)}...)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

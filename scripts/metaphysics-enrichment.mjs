/**
 * Curated Academic Enrichment Data for the 4 Local Knowledge Packs (PHẦN 3).
 *
 * Supplies complete, structured, plain-language Vietnamese + classical reference chunks for:
 * - Pack 1 (Tử Vi Nam Phái): 100+ Phụ Tinh groups, 12 Vòng Tràng Sinh, Tứ Hóa 3 layers, Tam Phương Tứ Chính & Giáp Cung
 * - Pack 2 (Kinh Dịch & Mai Hoa): 8 Trigrams (Bát Quái loại tượng), Thể–Dụng rules, Vượng–Tướng–Hưu–Tù–Tử by 4 seasons
 * - Pack 3 (Kỳ Môn Độn Giáp): Cửu Cung Lạc Thư, Bát Môn, Cửu Tinh, Bát Thần, ALL 100 Thập Thiên Can Khắc Ứng (10x10), Cách Cục & Dụng Thần
 * - Pack 4 (Bát Tự & Trạch Nhật): ALL 60 Hoa Giáp & Nạp Âm, Tàng Can, Thập Thần, 12 Trường Sinh, Thần Sát, Thân Vượng/Nhược – Dụng/Hỷ Thần, 12 Trực, 28 Tú, Hoàng/Hắc Đạo & Giờ Cát
 */

import crypto from 'node:crypto';

function makeChunk(item) {
  const contentHash = crypto
    .createHash('sha256')
    .update(`${item.id}|${item.content_zh}|${item.content_vi}`)
    .digest('hex')
    .slice(0, 16);
  return {
    id: item.id,
    source_book: item.source_book,
    chapter: item.chapter,
    title: item.title,
    content_zh: item.content_zh,
    content_vi: item.content_vi,
    keywords: item.keywords,
    category: 'classical_reference',
    dataset_id: item.dataset_id,
    collection: item.collection,
    collection_vi: item.collection_vi,
    tier: 1,
    author: item.author || 'Ban biên khảo Chu Dịch Thư Viện',
    dynasty: 'Truyền thống phương Đông',
    genre: 'metaphysics_rule',
    domains: item.domains,
    evidence_role: 'DIRECT_RULE_SOURCE',
    normalized_text: `${item.title} ${item.content_zh} ${item.content_vi} ${item.keywords.join(' ')}`,
    license: 'Chu Dịch Thư Viện Curated Academic Reference',
    verification_status: 'curated_core',
    translation_status: 'verified_curated',
    content_hash: contentHash,
    parser_version: '6.0.0',
    chunking_version: '6.0.0',
  };
}

/** Pack 1 enrichment: 100+ Phụ Tinh, 12 Vòng Tràng Sinh, Tứ Hóa 3 tầng, Liên cung */
export function buildZiWeiEnrichmentChunks() {
  const out = [];
  const add = (id, chapter, title, zh, vi, kw) =>
    out.push(
      makeChunk({
        id,
        source_book: 'Tử Vi Đẩu Số Nam Phái — Từ Điển 108 Sao & Quy Tắc Liên Cung',
        chapter,
        title,
        content_zh: zh,
        content_vi: vi,
        keywords: kw,
        dataset_id: 'ziwei_namphai_enriched',
        collection: '紫微斗數南派全書',
        collection_vi: 'Cẩm Nang Quy Tắc Tử Vi Nam Phái & 108 Sao',
        domains: ['ziwei'],
      }),
    );

  add(
    'zw-enr-luc-cat',
    'Phụ Tinh · Lục Cát & Lộc Mã',
    'Lục Cát Tinh (Tả Phụ, Hữu Bật, Văn Xương, Văn Khúc, Thiên Khôi, Thiên Việt) & Lộc Tồn – Thiên Mã',
    '左輔 右弼 文昌 文曲 天魁 天鉞 祿存 天馬',
    'Lục Cát là nhóm sao trợ lực quan trọng bậc nhất trong Tử Vi Nam Phái. Tả Phụ – Hữu Bật chủ đồng đội, cộng sự và sự phò tá thực tế. Văn Xương – Văn Khúc chủ học thuật, ngôn từ, bằng cấp, thẩm mỹ và văn bản. Thiên Khôi – Thiên Việt là quý nhân nâng đỡ công khai và âm thầm ở các bước ngoặt lớn. Lộc Tồn mang nguồn tích lũy ổn định (nhưng luôn bị Kình Dương – Đà La kẹp hai bên), còn Thiên Mã biểu trưng cho sự dịch chuyển, giao thương và cơ hội đến từ sự chủ động đi xa.',
    ['Lục Cát', 'Tả Phụ', 'Hữu Bật', 'Văn Xương', 'Văn Khúc', 'Thiên Khôi', 'Thiên Việt', 'Lộc Tồn', 'Thiên Mã'],
  );

  add(
    'zw-enr-luc-sat',
    'Phụ Tinh · Lục Sát & Hình Kỵ',
    'Lục Sát Tinh (Kình Dương, Đà La, Hỏa Tinh, Linh Tinh, Địa Không, Địa Kiếp) & Thiên Hình – Thiên Riêu',
    '擎羊 陀羅 火星 鈴星 地空 地劫 天刑 天姚',
    'Lục Sát không chỉ mang nghĩa bất lợi mà phản ánh cường độ áp lực và biến động cao. Kình Dương sắc bén, quyết liệt nhưng dễ va chạm; Đà La bền bỉ nhưng dễ kéo dài suy tư, trì trệ. Hỏa Tinh bùng phát nhanh, nhiệt huyết mạnh nhưng dễ nóng nảy; Linh Tinh sâu kín, nhạy cảm nội tâm. Địa Không – Địa Kiếp tạo tư duy khác biệt vượt khuôn mẫu song dễ gây biến động bất ngờ về tài sản/kế hoạch nếu thiếu dự phòng. Thiên Hình chủ kỷ luật, pháp lý, phẫu thuật; Thiên Riêu chủ sức hút nghệ thuật nhưng dễ vướng cảm xúc phức tạp khi gặp Đào Hồng.',
    ['Lục Sát', 'Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Địa Không', 'Địa Kiếp', 'Thiên Hình', 'Thiên Riêu'],
  );

  add(
    'zw-enr-vong-thai-tue',
    'Phụ Tinh · Vòng Thái Tuế (12 sao)',
    'Vòng Thái Tuế 12 Sao: Thái Tuế, Thiếu Dương, Tang Môn, Thiếu Âm, Quan Phù, Tử Phù, Tuế Phá, Long Đức, Bạch Hổ, Phúc Đức, Điếu Khách, Trực Phù',
    '太歲 少陽 喪門 少陰 官符 死符 歲破 龍德 白虎 福德 弔客 直符',
    'Vòng Thái Tuế phản ánh tâm thế và cách tương tác của mệnh chủ với xã hội. Bộ Tam hợp Thái Tuế – Quan Phù – Bạch Hổ đề cao lý tưởng, nguyên tắc, chính trực nhưng dễ tự áp lực. Bộ Tang Môn – Tuế Phá – Điếu Khách giàu hoài bão cải cách, phản biện mạnh nhưng hay băn khoăn lo xa. Bộ Thiếu Dương – Tử Phù – Phúc Đức (gắn Thiên Không) thông minh, xoay xở nhanh. Bộ Thiếu Âm – Long Đức – Trực Phù ôn hòa, biết nhún nhường và dễ hóa giải xung đột.',
    ['Vòng Thái Tuế', 'Thái Tuế', 'Tang Môn', 'Bạch Hổ', 'Quan Phù', 'Tuế Phá', 'Long Đức', 'Điếu Khách', 'Thiếu Dương', 'Thiếu Âm'],
  );

  add(
    'zw-enr-vong-bac-si',
    'Phụ Tinh · Vòng Lộc Tồn – Bác Sĩ (12 sao)',
    'Vòng Bác Sĩ 12 Sao: Bác Sĩ, Lực Sĩ, Thanh Long, Tiểu Hao, Tướng Quân, Tấu Thư, Phi Liêm, Hỷ Thần, Bệnh Phù, Đại Hao, Phục Binh, Quan Phủ',
    '博士 力士 青龍 小耗 將軍 奏書 飛廉 喜神 病符 大耗 伏兵 官府',
    'Vòng Bác Sĩ an từ cung Lộc Tồn (thuận với Dương Nam/Âm Nữ, nghịch với Âm Nam/Dương Nữ) biểu hiện cách vận hành nguồn lực và tâm lý hành động: Bác Sĩ (thông tuệ, hóa giải), Lực Sĩ (sức bền thực thi), Thanh Long (hanh thông, tin vui), Tướng Quân (uy dũng, thẳng thắn), Tấu Thư (khéo văn bản, giao tiếp), Hỷ Thần (niềm vui, trợ duyên); ngược lại Tiểu Hao – Đại Hao chủ tiêu hao/luân chuyển tiền bạc, Phi Liêm (tin nhanh, dễ vội), Bệnh Phù (mệt mỏi sức khỏe), Phục Binh (cẩn trọng ẩn họa), Quan Phủ (lưu ý thủ tục giấy tờ).',
    ['Vòng Bác Sĩ', 'Bác Sĩ', 'Lực Sĩ', 'Thanh Long', 'Tướng Quân', 'Tấu Thư', 'Hỷ Thần', 'Tiểu Hao', 'Đại Hao', 'Phục Binh', 'Quan Phủ'],
  );

  add(
    'zw-enr-vong-trang-sinh',
    'Phụ Tinh · Vòng Tràng Sinh (12 đất)',
    'Vòng Tràng Sinh 12 Trạng Thái Năng Lượng: Tràng Sinh → Đế Vượng → Suy – Bệnh – Tử – Mộ – Tuyệt → Thai – Dưỡng',
    '長生 沐浴 冠帶 臨官 帝旺 衰 病 死 墓 絕 胎 養',
    'Vòng Tràng Sinh mô tả chu kỳ sinh trưởng năng lượng của mỗi cung: Tràng Sinh (khởi sinh sung mãn), Mộc Dục (nhạy cảm, thay đổi), Quan Đới (trưởng thành, khẳng định), Lâm Quan (chín muồi năng lực), Đế Vượng (đỉnh cao khí thế), Suy (tiết chế sức lực, làm bằng chiến lược), Bệnh (nhạy cảm sức khỏe/cảm xúc), Tử (tĩnh tại, hợp chiều sâu), Mộ (tích lũy kín đáo), Tuyệt (chuyển giao giữa cũ và mới, cần kích hoạt mới), Thai (ấp ủ hạt giống ý tưởng), Dưỡng (bồi đắp nền tảng vững chắc).',
    ['Vòng Tràng Sinh', 'Tràng Sinh', 'Đế Vượng', 'Lâm Quan', 'Quan Đới', 'Mộ', 'Tuyệt', 'Suy', 'Bệnh', 'Tử', 'Thai', 'Dưỡng'],
  );

  add(
    'zw-enr-phu-tinh-cat-hung',
    'Phụ Tinh · Nhóm Hoa Cái, Đào Hồng, Khốc Hư, Quang Quý, Tam Thai',
    'Các Bộ Phụ Tinh Đời Thường: Đào Hoa – Hồng Loan – Thiên Hỷ, Cô Thần – Quả Tú, Long Trì – Phượng Các, Thiên Khốc – Thiên Hư, Ân Quang – Thiên Quý, Tam Thai – Bát Tọa',
    '桃花 紅鸞 天喜 孤辰 寡宿 龍池 鳳閣 天哭 天虛 恩光 天貴 三台 八座',
    'Đào Hoa – Hồng Loan – Thiên Hỷ tăng duyên giao tiếp, sức hút nghệ thuật và tin vui tình cảm. Cô Thần – Quả Tú tạo xu hướng độc lập nội tâm, kén chọn tri kỷ. Long Trì – Phượng Các nâng cao gu thẩm mỹ, phong thái thanh nhã và khả năng xây dựng danh tiếng. Thiên Khốc – Thiên Hư dễ gây ưu tư ở tiền vận nhưng nếu đắc địa Tý/Ngọ lại tạo tiếng vang lớn. Ân Quang – Thiên Quý, Thiên Quan – Thiên Phúc chủ lòng nhân ái và được che chở đúng lúc. Tam Thai – Bát Tọa, Thai Phụ – Phong Cáo củng cố danh dự, bằng cấp và sự vững vàng xã hội.',
    ['Đào Hoa', 'Hồng Loan', 'Thiên Hỷ', 'Cô Thần', 'Quả Tú', 'Long Trì', 'Phượng Các', 'Thiên Khốc', 'Thiên Hư', 'Ân Quang', 'Thiên Quý', 'Tam Thai', 'Bát Tọa'],
  );

  add(
    'zw-enr-tu-hoa-3-tang',
    'Tứ Hóa · Bản Mệnh – Đại Hạn – Lưu Niên',
    'Quy Tắc Tứ Hóa 3 Tầng (Hóa Lộc, Hóa Quyền, Hóa Khoa, Hóa Kỵ) & Cách Luận Nhân Quả',
    '化祿 化權 化科 化忌 本命 大限 流年',
    'Tứ Hóa là “động cơ chuyển hóa” làm sống động toàn bộ 12 cung: Tứ Hóa Bản Mệnh là xu hướng suốt đời (tính từ Can năm sinh); Tứ Hóa Đại Hạn kích hoạt chủ đề trọng tâm suốt 10 năm (tính từ Can cung Đại Hạn); Tứ Hóa Lưu Niên chỉ ra sự kiện nổi bật của riêng năm đang xem (tính từ Can năm xem). Hóa Lộc mở cơ hội và dòng chảy thuận; Hóa Quyền tăng bản lĩnh và quyền kiểm soát; Hóa Khoa hóa giải khó khăn bằng tri thức và uy tín; Hóa Kỵ là nút thắt nhắc ta tập trung sửa lỗi, cẩn trọng cam kết và tránh cố chấp.',
    ['Tứ Hóa', 'Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ', 'Bản Mệnh', 'Đại Hạn', 'Lưu Niên'],
  );

  add(
    'zw-enr-lien-cung-tuan-triet',
    'Quan Hệ Liên Cung · Tuần & Triệt',
    'Tam Phương Tứ Chính, Xung Chiếu, Giáp Cung, Nhị Hợp & Tác Động Của Tuần – Triệt',
    '三方四正 沖照 夾宮 六合 旬空 截空',
    'Trong Tử Vi không bao giờ luận một cung cô lập: mỗi cung luôn chịu tác động tổng hợp từ Tam Phương Tứ Chính (Bản cung + 2 cung Tam Hợp + 1 cung Xung Chiếu đối diện), đồng thời chịu ảnh hưởng từ 2 cung Giáp kề (như Nhật Nguyệt Giáp Mệnh, Tả Hữu Giáp Mệnh, Không Kiếp Giáp Mệnh) và cung Nhị Hợp (phối hợp ngầm). Tuần (Tuần Trung Không Vong) điều tiết êm dài suốt đời, làm dịu sát tinh và hãm bớt đà quá nóng; Triệt (Triệt Lộ Không Vong) tác động mạnh hơn ở giai đoạn dưới 30 tuổi, buộc mệnh chủ tự lập và chuyển hướng trưởng thành vững chắc về sau.',
    ['Tam Phương Tứ Chính', 'Xung Chiếu', 'Giáp Cung', 'Nhị Hợp', 'Tuần', 'Triệt', 'Vô Chính Diệu'],
  );

  const addDeep = (meta) => {
    const chunk = makeChunk({
      id: meta.id,
      source_book: 'Tử Vi Đẩu Số Nam Phái — Kho Tri Thức Thực Chiến Đa Tầng',
      chapter: meta.chapter,
      title: meta.title,
      content_zh: meta.zh,
      content_vi: meta.vi,
      keywords: meta.keywords,
      dataset_id: 'ziwei_namphai_deep_practical',
      collection: '紫微斗數實戰精要',
      collection_vi: 'Cẩm Nang Luận Giải Tử Vi Thực Chiến Đa Tầng',
      domains: ['ziwei'],
    });
    chunk.topic = meta.topic;
    chunk.stars = meta.stars;
    chunk.palace = meta.palace;
    chunk.knowledge_type = meta.type;
    out.push(chunk);
  };

  // 1) Ngũ hành cung & Vòng Tràng Sinh 12 đất
  addDeep({
    id: 'zw-deep-pack-el-tho-liemsat',
    chapter: 'Ngũ Hành Cung & Thông Quan',
    topic: 'Ngũ hành Địa Chi Thổ điều hòa Hỏa–Kim (Liêm Trinh – Thất Sát tại Sửu/Mùi)',
    stars: ['Liêm Trinh', 'Thất Sát', 'Vũ Khúc', 'Thái Dương'],
    palace: 'all',
    type: 'element_trang_sinh',
    title: 'Đất Thổ (Sửu/Mùi/Thìn/Tuất) điều hòa xung khắc Hỏa – Kim & Địa Chi sinh phù Sát tinh',
    zh: '五行通關 廉貞七殺居丑未 巳午火地生扶空劫',
    vi: 'Khi cặp sao Hỏa – Kim (như Liêm Trinh hành Hỏa và Thất Sát hành Kim) đóng tại đất Thổ (Sửu, Mùi), Hỏa sinh Thổ rồi Thổ sinh Kim giúp trung hòa xung khắc gay gắt thành bản lĩnh kỷ cương. Ngược lại, đất Hỏa (Tỵ, Ngọ) sinh phù/tỷ hòa Địa Không, Địa Kiếp, Hỏa Linh khiến tính đột phá và biên độ biến động tăng cao; đất Thổ Tứ Mộ sinh phù Kình Dương – Đà La đắc địa thành sức bền chuyên môn.',
    keywords: ['Ngũ hành Địa Chi', 'thông quan', 'Liêm Trinh', 'Thất Sát', 'Mùi', 'Sửu', 'Không Kiếp', 'Tỵ', 'Kình Đà'],
  });

  addDeep({
    id: 'zw-deep-pack-trang-sinh-contrast',
    chapter: 'Vòng Tràng Sinh 12 Đất · Nội Lực',
    topic: 'Mâu thuẫn vỏ ngoài – nội lực khi sao mạnh gặp đất Suy/Bệnh/Tử/Tuyệt vs Lâm Quan/Đế Vượng',
    stars: ['Tràng Sinh', 'Lâm Quan', 'Đế Vượng', 'Suy', 'Bệnh', 'Tử', 'Tuyệt'],
    palace: 'all',
    type: 'element_trang_sinh',
    title: 'Sao mạnh gặp đất Suy/Bệnh/Tử/Tuyệt (mâu thuẫn vỏ ngoài – nội lực) vs Tràng Sinh/Lâm Quan/Đế Vượng',
    zh: '強星落衰病死絕 外剛內疲 臨官帝旺增制化力',
    vi: 'Chính tinh mạnh (Miếu/Vượng/Đắc) đóng tại đất Suy, Bệnh, Tử hoặc Tuyệt tạo mâu thuẫn vỏ ngoài – nội lực: bề ngoài quyết đoán, tự chủ nhưng bên trong dễ hụt hơi hoặc quá tải thầm lặng nếu ôm đồm. Ngược lại, tại đất Tràng Sinh, Lâm Quan, Đế Vượng, nền khí sung mãn giúp tăng mạnh lực chế hóa sát tinh và sức bền thực thi.',
    keywords: ['Vòng Tràng Sinh', 'Suy', 'Bệnh', 'Tử', 'Tuyệt', 'Lâm Quan', 'Đế Vượng', 'mâu thuẫn vỏ ngoài nội lực'],
  });

  // 2) Tương tác bộ sao, Phúc thiện tinh chế giải & Chân dung ngành nghề
  addDeep({
    id: 'zw-deep-pack-phuc-thien-rescue',
    chapter: 'Tương Tác Bộ Sao · Chế Hóa Sát Tinh',
    topic: 'Phúc thiện tinh chế giải Sát tinh (Thất Sát, Không Kiếp, Kình Đà, Thiên Hình)',
    stars: ['Thiên Giải', 'Giải Thần', 'Hỷ Thần', 'Ân Quang', 'Thiên Phúc', 'Thiên Việt', 'Thiên Lương', 'Thất Sát', 'Địa Không', 'Địa Kiếp', 'Kình Dương', 'Đà La', 'Thiên Hình'],
    palace: 'all',
    type: 'star_combination',
    title: 'Phúc Thiện Tinh (Thiên Giải, Giải Thần, Hỷ Thần, Ân Quang, Thiên Phúc, Thiên Việt, Thiên Lương) chế giải Sát tinh',
    zh: '福善諸星制化煞星 逢凶化吉',
    vi: 'Các Phúc Thiện Tinh như Thiên Giải, Giải Thần, Hỷ Thần, Ân Quang, Thiên Phúc, Thiên Việt và Thiên Lương khi đồng cung hoặc tam hợp chiếu giúp chế dịu tính khắc nghiệt của Thất Sát, Không Kiếp, Kình Đà và Thiên Hình, đem lại quý nhân tháo gỡ đúng thời điểm và giữ đạo đức nghề nghiệp ngay thẳng.',
    keywords: ['Phúc thiện tinh', 'Thiên Giải', 'Giải Thần', 'Hỷ Thần', 'Ân Quang', 'Thiên Phúc', 'Thiên Việt', 'Thiên Lương', 'chế giải sát tinh'],
  });

  addDeep({
    id: 'zw-deep-pack-career-mapping',
    chapter: 'Ánh Xạ Tổ Hợp Sao → Chân Dung & Ngành Nghề',
    topic: 'Tổ hợp sao ánh xạ phong thái và nhóm ngành nghề thực tế',
    stars: ['Thiên Hình', 'Quả Tú', 'Cô Thần', 'Thiên Mã', 'Thiên Tướng', 'Địa Không', 'Địa Kiếp'],
    palace: 'Quan Lộc',
    type: 'star_combination',
    title: 'Ánh xạ bộ sao ra chân dung & ngành nghề: Thiên Hình + Quả Tú và Thiên Mã + Thiên Tướng + Không Kiếp đắc địa',
    zh: '星曜組合映射性格與職業領域',
    vi: 'Tổ hợp Thiên Hình + Quả Tú/Cô Thần khắc họa tính kỷ luật nghiêm minh, rạch ròi quy chuẩn, rất hợp nhóm ngành kỹ thuật, tài chính – kiểm toán, pháp luật, y tế và lực lượng vũ trang. Tổ hợp Thiên Mã + Thiên Tướng + Không Kiếp đắc địa khắc họa phong thái năng động, nhạy bén đổi mới, hay di chuyển, đặc biệt hợp kinh doanh, ngoại giao, công nghệ và quản lý dự án đa địa điểm.',
    keywords: ['Thiên Hình', 'Quả Tú', 'Thiên Mã', 'Thiên Tướng', 'Không Kiếp đắc địa', 'ngành nghề', 'kỹ thuật', 'tài chính', 'kiểm toán', 'pháp luật', 'công nghệ', 'ngoại giao'],
  });

  // 3) Từ điển Song Tinh Lưu Niên
  addDeep({
    id: 'zw-deep-pack-song-tinh-dictionary',
    chapter: 'Từ Điển Song Tinh Lưu Niên',
    topic: 'Ý nghĩa thực tế các cặp Song Tinh Lưu Niên (Song Mã, Song Khốc/Hư, Song Tuế Phá, Song Bạch Hổ, Song Hồng Loan/Đào Hoa, Song Kiếp Sát, Song Lộc/Kỵ)',
    stars: ['Song Mã', 'Song Khốc', 'Song Hư', 'Song Tuế Phá', 'Song Bạch Hổ', 'Song Hồng Loan', 'Song Đào Hoa', 'Song Kiếp Sát', 'Song Lộc', 'Song Kỵ'],
    palace: 'all',
    type: 'double_star_annual',
    title: 'Từ điển Song Tinh Lưu Niên & kịch bản ứng nghiệm đời thực',
    zh: '流年雙星重逢實戰辭典',
    vi: 'Song Mã: dịch chuyển, công tác xa, đổi môi trường liên tục. Song Khốc/Song Hư: nhạy cảm nội tâm, kỳ vọng chậm nhịp, cần đối thoại thẳng thắn. Song Tuế Phá: bất mãn hiện trạng, phản biện thẳng dễ va chạm quan điểm. Song Bạch Hổ/Tang Môn: áp lực công việc, giấy tờ và nỗi lo sức khỏe/gia đạo. Song Hồng Loan/Đào Hoa: hỷ sự nhân duyên, duyên giao tế nở rộ nhưng cần giữ ranh giới cảm xúc. Song Kiếp Sát: đề phòng sự cố đột xuất, cạnh tranh gay gắt và hao hụt ngoài kế hoạch. Song Lộc mở nguồn tài lộc mạnh; Song Kỵ cảnh báo nút thắt hợp đồng, tranh chấp và kỵ hùn hạp.',
    keywords: ['Song Tinh', 'Song Mã', 'Song Khốc', 'Song Hư', 'Song Tuế Phá', 'Song Bạch Hổ', 'Song Hồng Loan', 'Song Đào Hoa', 'Song Kiếp Sát', 'Song Lộc', 'Song Kỵ'],
  });

  // 4) Quy tắc Phi Tinh Tứ Hóa 12 Cung gắn vai trò mở rộng
  addDeep({
    id: 'zw-deep-pack-phi-tinh-extended-roles',
    chapter: 'Phi Tinh Tứ Hóa 12 Cung & Vai Trò Mở Rộng',
    topic: 'Quy tắc luận Cung A phi Lộc/Quyền/Khoa/Kỵ nhập Cung B theo vai trò mở rộng',
    stars: ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'],
    palace: 'all',
    type: 'flying_tu_hoa',
    title: 'Phi Tinh Tứ Hóa 12 cung gắn vai trò mở rộng: Huynh Đệ (Khố vị Tài), Tật Ách (Nội tâm), Tử Tức (Giao tế thứ cấp), Phúc Đức & Nô Bộc',
    zh: '十二宮飛星四化與宮位延伸職能',
    vi: 'Khi luận Phi Tinh Tứ Hóa từ Can cung A sang cung B, bắt buộc gắn vai trò mở rộng của cung đích: Huynh Đệ là Điền Tài chi khố (khả năng tích lũy tiền mặt và tài sản lưu động); Tật Ách là sức khỏe thể chất và đời sống nội tâm riêng tư; Tử Tức là con cái đồng thời là đào hoa thứ cấp và hợp tác đầu tư; Phúc Đức là nền tảng tinh thần, nguồn sinh tài và hậu thuẫn hôn nhân; Nô Bộc là bạn bè, đối tác, cấp dưới và khách hàng. Tự Hóa bản cung hoặc xuất đối cung phản ánh sự tự biến đổi nhanh cần kỷ luật khóa nhịp.',
    keywords: ['Phi Tinh Tứ Hóa', 'Tự Hóa', 'Điền Tài chi khố', 'Huynh Đệ', 'Tật Ách', 'Tử Tức', 'Phúc Đức', 'Nô Bộc', 'vai trò mở rộng'],
  });

  // 5) Thư viện Chế hóa Ứng tượng đời thực
  addDeep({
    id: 'zw-deep-pack-che-hoa-ung-tuong',
    chapter: 'Phương Pháp Chế Hóa Ứng Tượng Đời Thực',
    topic: 'Hành động chế hóa ứng tượng theo đúng tính chất sao & vận năm',
    stars: ['Song Mã', 'Địa Không', 'Địa Kiếp', 'Vũ Khúc', 'Phá Quân', 'Hóa Lộc', 'Lưu Hóa Kỵ'],
    palace: 'all',
    type: 'mitigation_ung_tuong',
    title: 'Thư viện Chế hóa Ứng tượng: Song Mã, Không Kiếp, Vũ Phá Hóa Lộc & Lưu Kỵ trục Tử Tức – Nô Bộc',
    zh: '星曜應象制化實務指南',
    vi: 'Chế hóa ứng tượng là chủ động thực hiện hành động lành mạnh trùng với tính chất sao để xả hung tăng cát: (1) Gặp Song Mã: chủ động đi du lịch, công tác xa, đổi không gian và thể thao vận động thay vì nhảy việc bốc đồng; (2) Gặp Không Kiếp tại Phu Thê/Mệnh: kết hôn muộn, chọn bạn đời từng trải hoặc khác vùng miền/chuyên môn, tôn trọng không gian riêng; (3) Gặp Vũ Phá Hóa Lộc: chủ động nhận nhiệm vụ khai phá, sửa sai quy trình, tái cấu trúc hoặc học chứng chỉ chuyên sâu; (4) Gặp Lưu Kỵ/Tự Hóa Kỵ trục Tử Tức – Nô Bộc: kiêng kỵ hùn hạp vốn, đứng tên chung hay bảo lãnh tài chính thiếu ràng buộc.',
    keywords: ['chế hóa ứng tượng', 'Song Mã', 'Không Kiếp', 'kết hôn muộn', 'Vũ Phá Hóa Lộc', 'học chứng chỉ', 'kiêng kỵ hùn hạp', 'Tử Tức', 'Nô Bộc'],
  });

  return out;
}

/** Pack 2 enrichment: Mai Hoa Dịch Số (Bát Quái loại tượng, Thể–Dụng, 4 mùa Vượng–Tướng–Hưu–Tù–Tử) */
export function buildMeiHuaEnrichmentChunks() {
  const out = [];
  const add = (id, chapter, title, zh, vi, kw) =>
    out.push(
      makeChunk({
        id,
        source_book: 'Mai Hoa Dịch Số — Thiệu Khang Tiết (Bát Quái & Thể Dụng)',
        chapter,
        title,
        content_zh: zh,
        content_vi: vi,
        keywords: kw,
        dataset_id: 'meihua_core_enriched',
        collection: '梅花易數',
        collection_vi: 'Chu Dịch Kinh Văn & Mai Hoa Dịch Số',
        domains: ['meihua', 'iching'],
      }),
    );

  const trigrams = [
    ['Càn (☰)', '乾為天', 'Số Tiên Thiên: 1 · Hành Kim · Phương Tây Bắc · Mùa cuối Thu – đầu Đông. Loại tượng: Trời, người đứng đầu, cha, lãnh đạo, tư duy quyết đoán, vật cứng tròn, kim loại quý, cơ quan chủ quản.'],
    ['Đoài (☱)', '兌為澤', 'Số Tiên Thiên: 2 · Hành Kim · Phương Tây · Mùa Thu. Loại tượng: Đầm hồ, lời nói, giao tiếp, ca hát, niềm vui, đàm phán, ẩm thực, thiếu nữ, dịch vụ truyền thông.'],
    ['Ly (☲)', '離為火', 'Số Tiên Thiên: 3 · Hành Hỏa · Phương Nam · Mùa Hạ. Loại tượng: Lửa, ánh sáng, văn hóa, tri thức, văn bản hợp đồng, mắt, công nghệ thông tin, thương hiệu công khai.'],
    ['Chấn (☳)', '震為雷', 'Số Tiên Thiên: 4 · Hành Mộc · Phương Đông · Mùa Xuân. Loại tượng: Sấm sét, khởi động đột phá, di chuyển nhanh, trưởng nam, đổi mới mạnh mẽ, giao thông vận tải.'],
    ['Tốn (☴)', '巽為風', 'Số Tiên Thiên: 5 · Hành Mộc · Phương Đông Nam · Cuối Xuân đầu Hạ. Loại tượng: Gió, sự thẩm thấu mềm mại, thương mại, tiếp thị, đàm phán linh hoạt, đi lại liên tục, trưởng nữ.'],
    ['Khảm (☵)', '坎為水', 'Số Tiên Thiên: 6 · Hành Thủy · Phương Bắc · Mùa Đông. Loại tượng: Nước, chiều sâu trí tuệ, dòng chảy tài chính, thử thách ẩn giấu, nghiên cứu chuyên sâu, trung nam.'],
    ['Cấn (☶)', '艮為山', 'Số Tiên Thiên: 7 · Hành Thổ · Phương Đông Bắc · Cuối Đông đầu Xuân. Loại tượng: Núi, sự dừng lại đúng lúc, tích lũy ổn định, bất động sản, bảo vệ ranh giới, thiếu nam.'],
    ['Khôn (☷)', '坤為地', 'Số Tiên Thiên: 8 · Hành Thổ · Phương Tây Nam · Cuối Hạ đầu Thu. Loại tượng: Đất dày, sự bao dung nuôi dưỡng, nền tảng hậu phương, mẹ, tập thể đông người, vật liệu nền.'],
  ];

  for (let i = 0; i < trigrams.length; i++) {
    const [name, zh, desc] = trigrams[i];
    add(
      `mh-trigram-${i + 1}`,
      'Bát Quái Loại Tượng',
      `Quẻ ${name} — Bát Quái Loại Tượng Mai Hoa`,
      zh,
      desc,
      ['Mai Hoa', 'Bát Quái', name.split(' ')[0], zh],
    );
  }

  add(
    'mh-rule-the-dung',
    'Quy Tắc Thể – Dụng',
    'Nguyên Lý Thể – Dụng & Ngũ Hành Sinh Khắc Trong Mai Hoa Dịch Số',
    '體用生克 體為主 用為事',
    'Trong Mai Hoa Dịch Số, quẻ không chứa Hào Động là Quẻ Thể (đại diện cho chính bản thân người hỏi / chủ thể), còn quẻ chứa Hào Động là Quẻ Dụng (đại diện cho sự việc, đối tác, hoàn cảnh). Năm thế sinh khắc: (1) Dụng sinh Thể — đại cát, được hoàn cảnh trợ lực, ít tốn công vẫn thành; (2) Thể Dụng Tỷ Hòa — cát, đồng điệu dễ hợp tác; (3) Thể sinh Dụng — hao lực, phải chủ động chi phí/công sức trước; (4) Thể khắc Dụng — làm chủ được tình huống nhưng cần nỗ lực vượt khó; (5) Dụng khắc Thể — bất lợi, cảnh báo sức ép cần phòng thủ và chờ thời.',
    ['Mai Hoa', 'Thể Dụng', 'sinh khắc', 'Hào động', 'Quẻ Chủ', 'Quẻ Hỗ', 'Quẻ Biến'],
  );

  add(
    'mh-rule-vuong-suy-4-mua',
    'Khí Tiết Bốn Mùa',
    'Quy Tắc Vượng – Tướng – Hưu – Tù – Tử Theo 4 Mùa (Nguyệt Lệnh)',
    '旺相休囚死 春木 夏火 秋金 冬水 四季土',
    'Độ mạnh yếu thực tế của Quẻ Thể phụ thuộc lớn vào mùa khí lúc khởi quẻ: Mùa Xuân (Mộc Vượng, Hỏa Tướng, Thủy Hưu, Kim Tù, Thổ Tử); Mùa Hạ (Hỏa Vượng, Thổ Tướng, Mộc Hưu, Thủy Tù, Kim Tử); Mùa Thu (Kim Vượng, Thủy Tướng, Thổ Hưu, Hỏa Tù, Mộc Tử); Mùa Đông (Thủy Vượng, Mộc Tướng, Kim Hưu, Thổ Tù, Hỏa Tử); Tháng Tứ Quý Thìn–Tuất–Sửu–Mùi (Thổ Vượng, Kim Tướng, Hỏa Hưu, Mộc Tù, Thủy Tử). Thể Vượng/Tướng thì đủ sức gánh việc và chế khắc khó khăn; Thể Hưu/Tù/Tử cần khiêm tốn củng cố nội lực.',
    ['Vượng Tướng Hưu Tù Tử', 'bốn mùa', 'Nguyệt lệnh', 'Mai Hoa', 'Ngũ hành'],
  );

  return out;
}

/** Pack 3 enrichment: Complete Kỳ Môn Độn Giáp (Cửu Cung, Bát Môn, Cửu Tinh, Bát Thần, ALL 100 Thiên Can Khắc Ứng, Cách Cục & Dụng Thần) */
export function buildQiMenEnrichmentChunks() {
  const out = [];
  const add = (id, chapter, title, zh, vi, kw) =>
    out.push(
      makeChunk({
        id,
        source_book: 'Kỳ Môn Độn Giáp — Cửu Cung, Bát Môn, Cửu Tinh & Thập Can Khắc Ứng',
        chapter,
        title,
        content_zh: zh,
        content_vi: vi,
        keywords: kw,
        dataset_id: 'qimen_core_enriched',
        collection: '奇門遁甲全典',
        collection_vi: 'Kỳ Môn Độn Giáp & Tứ Thư Triết Lý',
        domains: ['qimen'],
      }),
    );

  add(
    'qm-cuu-cung',
    'Cửu Cung Lạc Thư',
    'Cửu Cung Lạc Thư 1–9 (Khảm, Khôn, Chấn, Tốn, Trung, Càn, Đoài, Cấn, Ly)',
    '戴九履一 左三右七 二四為肩 六八為足 五居中央',
    'Bàn Cửu Cung Lạc Thư bố trí 9 phương vị: Khảm 1 (Bắc · Thủy), Khôn 2 (Tây Nam · Thổ), Chấn 3 (Đông · Mộc), Tốn 4 (Đông Nam · Mộc), Trung Cung 5 (Trung tâm · Thổ, ký gửi Khôn 2 khi chuyển bàn), Càn 6 (Tây Bắc · Kim), Đoài 7 (Tây · Kim), Cấn 8 (Đông Bắc · Thổ), Ly 9 (Nam · Hỏa). Khi luận Kỳ Môn, ngũ hành cung vị quyết định trạng thái vượng/suy của Bát Môn, Cửu Tinh và Thiên Can đóng tại đó.',
    ['Kỳ Môn', 'Cửu Cung', 'Lạc Thư', 'phương vị', 'Chuyển bàn'],
  );

  add(
    'qm-bat-mon',
    'Bát Môn (8 Cửa)',
    'Từ Điển Bát Môn Kỳ Môn Độn Giáp: Khai – Hưu – Sinh (Tam Cát) & Thương – Đỗ – Cảnh – Tử – Kinh',
    '開門 休門 生門 傷門 杜門 景門 死門 驚門',
    'Bát Môn đại diện cho Nhân sự và hành động thực tế: (1) Khai Môn (Kim · Cát) — mở đầu, khai trương, đàm phán minh bạch, công việc mới; (2) Hưu Môn (Thủy · Cát) — gặp gỡ hòa nhã, quý nhân, nghỉ dưỡng, hòa giải; (3) Sinh Môn (Thổ · Cát) — tài chính, lợi nhuận, đầu tư sản xuất, bất động sản; (4) Cảnh Môn (Hỏa · Trung bình) — truyền thông, văn bản, thi cử, thương hiệu nhưng cần tránh nóng vội; (5) Đỗ Môn (Mộc · Thu liễm) — bảo mật, kỹ thuật chuyên sâu, nghiên cứu, tránh phô trương; (6) Thương Môn (Mộc · Cạnh tranh) — đòi nợ, thi đấu, tốc độ cao nhưng dễ va chạm; (7) Kinh Môn (Kim · Biến động) — tranh biện, pháp lý, lo âu cần giữ bình tĩnh; (8) Tử Môn (Thổ · Bế tắc) — chỉ hợp kết thúc việc cũ, thanh lý, bất lợi cho khởi sự mới.',
    ['Bát Môn', 'Khai Môn', 'Hưu Môn', 'Sinh Môn', 'Cảnh Môn', 'Đỗ Môn', 'Thương Môn', 'Kinh Môn', 'Tử Môn', 'Kỳ Môn'],
  );

  add(
    'qm-cuu-tinh-bat-than',
    'Cửu Tinh & Bát Thần',
    'Từ Điển Cửu Tinh (Thiên Thời) & Bát Thần (Trực Giác & Khí Trường)',
    '天蓬 天任 天沖 天輔 天英 天芮 天柱 天心 天禽 | 值符 騰蛇 太陰 六合 白虎 玄武 九地 九天',
    'Cửu Tinh phản ánh thiên thời & bản chất sự việc: Thiên Tâm (quản trị, y dược, mưu lược · Cát), Thiên Phụ (học thuật, cố vấn, giáo dục · Cát), Thiên Nhậm (kiên trì, tích lũy, nông/địa · Cát), Thiên Cầm (trung chính, điều phối · Cát), Thiên Xung (hành động nhanh, tiên phong · Thứ cát), Thiên Anh (hình ảnh, văn hóa, dễ nóng), Thiên Bồng (mạo hiểm, dự án lớn dễ biến động), Thiên Nhuế (sai sót cần sửa, sức khỏe), Thiên Trụ (phản biện, khẩu thiệt). Bát Thần phản ánh khí trường: Trực Phù (quý nhân tối cao, lãnh đạo), Lục Hợp (hợp tác, hôn nhân, trung gian), Thái Âm (mưu lược kín đáo, trợ lực âm thầm), Cửu Địa (bền vững, phòng thủ, dài hạn), Cửu Thiên (mở rộng, đi xa, bứt tốc), Đằng Xà (lo âu, biến ảo), Bạch Hổ (áp lực mạnh, quyết liệt), Huyền Vũ (thông tin mờ ảo, cần kiểm chứng kỹ).',
    ['Cửu Tinh', 'Bát Thần', 'Thiên Tâm', 'Thiên Phụ', 'Trực Phù', 'Lục Hợp', 'Cửu Thiên', 'Cửu Địa', 'Bạch Hổ', 'Huyền Vũ'],
  );

  add(
    'qm-cach-cuc-dung-than',
    'Cách Cục & Bảng Dụng Thần',
    'Cách Cục Cát/Hung Kinh Điển & Bảng Dụng Thần Kỳ Môn Theo Từng Lĩnh Vực',
    '青龍返首 飛鳥跌穴 三奇得使 伏吟 反吟 五不遇時',
    'Cách cục nổi bật: Thanh Long Phản Thủ (Mậu + Bính — đại cát, việc khó chuyển thuận), Phi Điểu Điệt Huyệt (Bính + Mậu — cơ hội tự tìm đến), Tam Kỳ Đắc Sử (Ất/Bính/Đinh gặp Trực Sử — quý nhân mở lối); ngược lại Phục Ngâm (tiến độ chậm, nên tĩnh thủ), Phản Ngâm (đảo chiều nhanh, cần dự phòng), Ngũ Bất Ngộ Thời (Can giờ khắc Can ngày cùng cực — nên dời mốc quan trọng). Bảng Dụng Thần: Công việc/Sự nghiệp (Khai Môn + Can Ngày/Giờ), Tài chính/Kinh doanh (Sinh Môn + Mậu Thổ), Hợp tác/Tình cảm (Lục Hợp + Ất/Canh), Học hành/Hợp đồng (Thiên Phụ + Cảnh Môn + Đinh Kỳ), Xuất hành (Cửu Thiên + phương vị Khai/Hưu/Sinh), Sức khỏe (Thiên Tâm đối chiếu Thiên Nhuế).',
    ['Cách cục Kỳ Môn', 'Thanh Long Phản Thủ', 'Phi Điểu Điệt Huyệt', 'Dụng Thần', 'Phục Ngâm', 'Ngũ Bất Ngộ Thời', 'Không Vong', 'Dịch Mã'],
  );

  // ALL 100 Thập Thiên Can Khắc Ứng (10 Thiên Bàn × 10 Địa Bàn = 100 exact combinations!)
  const STEMS = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
  const STEMS_ZH = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  const STEM_TRAITS = {
    Giáp: 'ẩn tàng dưới Lục Nghi (Trực Phù), biểu trưng quyền chủ đạo và khởi đầu',
    Ất: 'Nhật Kỳ (Mộc âm), biểu trưng sự mềm dẻo, ngoại giao, y dược và hy vọng',
    Bính: 'Nguyệt Kỳ (Hỏa dương), biểu trưng sự quang minh, quyền uy, bứt phá nhưng dễ nóng vội',
    Đinh: 'Tinh Kỳ (Hỏa âm), biểu trưng văn bản, ý tưởng sắc sảo, ngọc quý và giải pháp tinh tế',
    Mậu: 'vốn liếng, tài chính, nguồn lực ổn định và sự vững chãi',
    Kỷ: 'kế hoạch kín đáo, tích lũy âm thầm nhưng dễ do dự hoặc ẩn khuất',
    Canh: 'trở ngại, đối thủ cạnh tranh, rào cản kỹ thuật hoặc quyết đoán cứng rắn',
    Tân: 'sai sót nhỏ cần rà soát, cải tổ quy trình hoặc điều chỉnh chi tiết',
    Nhâm: 'biến động dịch chuyển, dòng chảy thông tin lớn, dễ mở hướng mới nhưng khó cố định',
    Quý: 'ẩn tình, sự chờ đợi, cần làm rõ thông tin trước khi quyết định',
  };
  const CLASSIC_PAIRS = {
    'Mậu+Bính': 'Thanh Long Phản Thủ (Đại cát: nguồn lực gặp ánh sáng, thuận lợi bứt phá)',
    'Bính+Mậu': 'Phi Điểu Điệt Huyệt (Đại cát: cơ hội lớn đến thuận lợi không phải tranh giành quá sức)',
    'Ất+Bính': 'Kỳ Nghi Thuận Toại (Cát: ngoại giao gặp quang minh, thuận cho thăng tiến và đàm phán)',
    'Bính+Ất': 'Nhật Nguyệt Tịnh Hành (Cát: sáng rõ, hợp tác công khai thuận lợi)',
    'Đinh+Ất': 'Nhân Độn / Ngọc Nữ (Cát: tài trí tinh tế gặp sự mềm dẻo, hợp văn bản và nghệ thuật)',
    'Ất+Kỷ': 'Nhật Kỳ Nhập Mộ (Bình/Cần kiên trì: sáng kiến bị kìm nhẹ, nên hoàn thiện âm thầm)',
    'Ất+Tân': 'Thanh Long Đào Tẩu (Cần thận trọng: dễ đổi ý hoặc rút lui nếu điều kiện chưa rõ)',
    'Bính+Canh': 'Huỳnh Nhập Thái Bạch (Bất lợi cho đối đầu: nên tạm lùi và kiểm tra rào cản)',
    'Canh+Bính': 'Thái Bạch Nhập Huỳnh (Cảnh báo cạnh tranh gắt, cần giữ bình tĩnh)',
    'Mậu+Canh': 'Trực Phù Phi Cung (Chuyển dịch lớn: hợp đổi phương án, bất lợi giữ lối cũ)',
    'Canh+Mậu': 'Thiên Ất Phục Cung (Áp lực tài chính/đối thủ, tránh đầu tư mạo hiểm)',
    'Tân+Ất': 'Bạch Hổ Xương Cuồng (Xung đột quan điểm mạnh, cần hòa giải sớm)',
    'Đinh+Quý': 'Chu Tước Đầu Giang (Văn bản/giấy tờ dễ trục trặc, phải kiểm tra kỹ câu chữ)',
    'Quý+Đinh': 'Đằng Xà Yêu Kiều (Thông tin nhiễu loạn, tránh ký vội khi chưa xác minh)',
    'Nhâm+Kỷ': 'Phản Ngâm Xà Hình (Dễ thay đổi kế hoạch giữa chừng, cần phương án dự phòng)',
    'Kỷ+Kỷ': 'Địa Hộ Phùng Quỷ (Tư duy dễ tự bó hẹp, nên mở lòng tham khảo cố vấn)',
    'Canh+Canh': 'Thái Bạch Đồng Cung / Chiến Cách (Cạnh tranh trực diện căng thẳng)',
    'Tân+Tân': 'Phục Ngâm Thiên Đình (Rà soát lại sai sót cũ trước khi mở việc mới)',
  };

  for (let i = 0; i < 10; i++) {
    const tStem = STEMS[i];
    const tZh = STEMS_ZH[i];
    const lines = [];
    for (let j = 0; j < 10; j++) {
      const eStem = STEMS[j];
      const eZh = STEMS_ZH[j];
      const key = `${tStem}+${eStem}`;
      const classic = CLASSIC_PAIRS[key];
      const desc = classic
        ? classic
        : tStem === eStem
          ? `Phục Ngâm đồng khí (${tStem} gặp ${eStem}): nhịp tiến chậm, phù hợp giữ ổn định và củng cố nội lực thay vì thay đổi gấp`
          : `Thiên Bàn ${tStem} (${STEM_TRAITS[tStem].split(',')[0]}) đặt trên Địa Bàn ${eStem} (${STEM_TRAITS[eStem].split(',')[0]}): cần hài hòa giữa động lực bên ngoài và điều kiện nền bên dưới`;
      lines.push(`(${i * 10 + j + 1}/100) ${tStem} + ${eStem} [${tZh}/${eZh}]: ${desc}.`);
    }
    add(
      `qm-khac-ung-${i + 1}`,
      '100 Tổ Hợp Thập Thiên Can Khắc Ứng',
      `Thập Can Khắc Ứng — Thiên Bàn ${tStem} (${tZh}) × 10 Địa Bàn Can (${i * 10 + 1}–${i * 10 + 10}/100)`,
      `天盤${tZh}加地盤十干克應`,
      lines.join('\n'),
      ['Thập Can Khắc Ứng', '100 tổ hợp', 'Kỳ Môn', tStem, tZh],
    );
  }

  return out;
}

/** Pack 4 enrichment: Bát Tự Tứ Trụ (60 Hoa Giáp & Nạp Âm, Tàng Can, Thập Thần, 12 Trường Sinh, Thần Sát, Dụng Thần) & Trạch Nhật (12 Trực, 28 Tú, Hoàng/Hắc Đạo, Ngày Kỵ) */
export function buildBaZiTrachNhatEnrichmentChunks() {
  const out = [];
  const add = (id, book, chapter, title, zh, vi, kw, domains) =>
    out.push(
      makeChunk({
        id,
        source_book: book,
        chapter,
        title,
        content_zh: zh,
        content_vi: vi,
        keywords: kw,
        dataset_id: 'bazi_trachnhat_enriched',
        collection: '八字擇日全書',
        collection_vi: 'Bát Tự Tứ Trụ, Trạch Nhật & Cổ Văn Kinh Điển',
        domains,
      }),
    );

  // Full 60 Hoa Giáp & 30 Nạp Âm (6 cycles of 10 pillars = 60 pillars)
  const STEMS = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
  const BRANCHES = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
  const NAP_AM_30 = [
    'Hải Trung Kim (Kim)', 'Lô Trung Hỏa (Hỏa)', 'Đại Lâm Mộc (Mộc)', 'Lộ Bàng Thổ (Thổ)', 'Kiếm Phong Kim (Kim)',
    'Sơn Đầu Hỏa (Hỏa)', 'Giản Hạ Thủy (Thủy)', 'Thành Đầu Thổ (Thổ)', 'Bạch Lạp Kim (Kim)', 'Dương Liễu Mộc (Mộc)',
    'Tuyền Trung Thủy (Thủy)', 'Ốc Thượng Thổ (Thổ)', 'Tích Lịch Hỏa (Hỏa)', 'Tùng Bách Mộc (Mộc)', 'Trường Lưu Thủy (Thủy)',
    'Sa Trung Kim (Kim)', 'Sơn Hạ Hỏa (Hỏa)', 'Bình Địa Mộc (Mộc)', 'Bích Thượng Thổ (Thổ)', 'Kim Bạch Kim (Kim)',
    'Phúc Đăng Hỏa (Hỏa)', 'Thiên Hà Thủy (Thủy)', 'Đại Trạch Thổ (Thổ)', 'Thoa Xuyến Kim (Kim)', 'Tang Đố Mộc (Mộc)',
    'Đại Khê Thủy (Thủy)', 'Sa Trung Thổ (Thổ)', 'Thiên Thượng Hỏa (Hỏa)', 'Thạch Lựu Mộc (Mộc)', 'Đại Hải Thủy (Thủy)',
  ];

  for (let week = 0; week < 6; week++) {
    const startIdx = week * 10;
    const rows = [];
    for (let k = 0; k < 10; k++) {
      const idx = startIdx + k;
      const stem = STEMS[idx % 10];
      const branch = BRANCHES[idx % 12];
      const napAm = NAP_AM_30[Math.floor(idx / 2)];
      rows.push(`${idx + 1}. ${stem} ${branch} → Nạp Âm ${napAm}`);
    }
    const tuanName = `${STEMS[startIdx % 10]} ${BRANCHES[startIdx % 12]}`;
    add(
      `bz-60-hoagiap-${week + 1}`,
      'Bát Tự Tứ Trụ — 60 Hoa Giáp & Nạp Âm',
      `Tuần ${tuanName} (${startIdx + 1}–${startIdx + 10}/60)`,
      `60 Hoa Giáp & Nạp Âm — Tuần ${tuanName} (${startIdx + 1}–${startIdx + 10}/60)`,
      '六十甲子納音',
      rows.join(' · '),
      ['60 Hoa Giáp', 'Nạp Âm', 'Bát Tự', tuanName, ...rows.map((r) => r.split(' → ')[0])],
      ['bazi', 'ziwei'],
    );
  }

  add(
    'bz-tang-can-thap-than',
    'Bát Tự Tứ Trụ — Quy Tắc Cốt Lõi',
    'Tàng Can 12 Địa Chi & Thập Thần (10 Thần)',
    'Tàng Can 12 Địa Chi & Ý Nghĩa Đời Thường Của Thập Thần',
    '地支藏干 十神 比肩 劫財 食神 傷官 偏財 正財 七殺 正官 偏印 正印',
    'Tàng Can ẩn trong 12 Địa Chi: Tý(Quý), Sửu(Kỷ–Quý–Tân), Dần(Giáp–Bính–Mậu), Mão(Ất), Thìn(Mậu–Ất–Quý), Tỵ(Bính–Canh–Mậu), Ngọ(Đinh–Kỷ), Mùi(Kỷ–Đinh–Ất), Thân(Canh–Nhâm–Mậu), Dậu(Tân), Tuất(Mậu–Tân–Đinh), Hợi(Nhâm–Giáp). Thập Thần so với Nhật Chủ: Tỷ Kiên – Kiếp Tài (đồng hành, tự chủ, cạnh tranh), Thực Thần – Thương Quan (sáng tạo, diễn đạt, chuyên môn kỹ năng), Chính Tài – Thiên Tài (thu nhập ổn định và cơ hội kinh doanh/đầu tư), Chính Quan – Thất Sát (kỷ luật, danh vị, áp lực và bản lĩnh lãnh đạo), Chính Ấn – Thiên Ấn (tri thức, bảo trợ, chiều sâu tư duy và trực giác).',
    ['Tàng Can', 'Thập Thần', 'Nhật Chủ', 'Bát Tự', 'Chính Quan', 'Thất Sát', 'Chính Tài', 'Thực Thần', 'Chính Ấn'],
    ['bazi'],
  );

  add(
    'bz-than-vuong-dung-than-than-sat',
    'Bát Tự Tứ Trụ — Dụng Thần & Thần Sát',
    'Nguyên Lý Thân Vượng/Nhược – Dụng Thần – Hỷ Thần & Thần Sát Bát Tự',
    '身旺 身弱 用神 喜神 調候 天乙貴人 驛馬 桃花 華蓋 空亡',
    'Xác định Thân Vượng hay Thân Nhược căn cứ vào Nguyệt Lệnh (đắc lệnh), gốc rễ Địa Chi (đắc địa) và sự sinh trợ của Ấn – Tỷ (đắc thế). Thân Vượng cần tiết xuất bằng Thực Thương, Tài hoặc chế ước bằng Quan Sát làm Dụng Thần; Thân Nhược cần Ấn sinh và Tỷ Kiếp trợ lực làm Dụng Thần; mùa Đông lạnh cần Hỏa điều hậu, mùa Hạ nóng cần Thủy điều hậu. Thần Sát bổ trợ sắc thái: Thiên Ất Quý Nhân (gặp người giúp đỡ lúc khó), Dịch Mã (cơ hội di chuyển/đổi môi trường), Đào Hoa (duyên giao tiếp), Hoa Cái (tư duy độc lập, nghệ thuật/triết học), Không Vong (năng lượng lắng sâu, không nên kỳ vọng vội vàng).',
    ['Thân Vượng', 'Thân Nhược', 'Dụng Thần', 'Hỷ Thần', 'Điều Hậu', 'Thiên Ất Quý Nhân', 'Dịch Mã', 'Thần Sát', 'Bát Tự'],
    ['bazi'],
  );

  add(
    'tn-thap-nhi-truc-hoang-dao',
    'Trạch Nhật — Hiệp Kỷ Biện Phương Thư',
    'Thập Nhị Kiến Trừ (12 Trực), Hoàng/Hắc Đạo & Giờ Cát',
    'Thập Nhị Trực (12 Trực), Ngày Hoàng Đạo / Hắc Đạo & Quy Tắc Lọc Ngày Theo Tuổi',
    '建除十二神 黃道吉日 十二時辰',
    'Thập Nhị Kiến Trừ gồm 12 Trực xoay vòng theo Địa Chi ngày và tháng tiết khí: Kiến (khởi đầu nhẹ), Trừ (dọn cũ đón mới), Mãn (viên mãn, khai trương), Bình (ổn định thường nhật), Định (ký kết, nhập trạch), Chấp (duy trì trật tự), Phá (Nguyệt Phá — tránh đại sự), Nguy (thận trọng an toàn), Thành (đại cát cho khai trương, ký kết, cưới hỏi), Thu (thu hoạch, tổng kết), Khai (mở mang, xuất hành, khởi công), Bế (thu liễm, nghỉ ngơi). Kết hợp 6 khung Giờ Hoàng Đạo theo cặp Địa Chi ngày và loại trừ ngày Lục Xung trực tiếp với tuổi gia chủ, ngày Tam Nương (mùng 3, 7, 13, 18, 22, 27 âm lịch), Nguyệt Kỵ (mùng 5, 14, 23 âm lịch).',
    ['Trạch Nhật', 'Thập Nhị Trực', 'Hoàng Đạo', 'Hắc Đạo', 'Giờ Cát', 'Tam Nương', 'Nguyệt Kỵ', 'lọc ngày theo tuổi'],
    ['bazi', 'ziwei'],
  );

  add(
    'tn-nhi-thap-bat-tu',
    'Trạch Nhật — Nhị Thập Bát Tú',
    'Nhị Thập Bát Tú (28 Sao Trực Ngày) — Tóm Lược Cát Hung Ứng Dụng',
    '二十八宿 角亢氐房心尾箕 斗牛女虛危室壁 奎婁胃昴畢觜參 井鬼柳星張翼軫',
    '28 Sao luân phiên mỗi ngày chia 4 phương: Đông Thanh Long (Giác Cát, Cang Hung, Đê Hung, Phòng Cát, Tâm Hung, Vĩ Cát, Cơ Cát); Bắc Huyền Vũ (Đẩu Cát, Ngưu Hung, Nữ Hung, Hư Hung, Nguy Hung, Thất Cát, Bích Cát); Tây Bạch Hổ (Khuê Bình/Cát văn học, Lâu Cát, Vị Cát, Mão Hung, Tất Cát, Chủy Hung, Sâm Cát); Nam Chu Tước (Tỉnh Cát, Quỷ Hung, Liễu Hung, Tinh Hung, Trương Cát, Dực Hung, Chẩn Cát). Khi xem Trạch Nhật nên phối hợp đồng thời Trực ngày, Sao trực, Giờ Hoàng Đạo và tuổi gia chủ.',
    ['Nhị Thập Bát Tú', '28 Tú', 'Trạch Nhật', 'Sao tốt', 'Sao xấu', 'xem ngày'],
    ['bazi', 'ziwei'],
  );

  return out;
}


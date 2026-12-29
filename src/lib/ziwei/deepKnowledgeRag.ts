/**
 * Deep Practical ZiWei RAG Corpus & Filterable Knowledge Dictionary.
 *
 * Covers 5 specialized practical domains with full filterable metadata
 * (`topic`, `stars`, `palace`, `domain`, `type`):
 * 1. Ngũ hành cung & Vòng Tràng Sinh 12 đất (điều hòa xung khắc, mâu thuẫn vỏ ngoài – nội lực)
 * 2. Tương tác bộ sao, Phúc thiện tinh chế giải Sát tinh & ánh xạ chân dung – ngành nghề
 * 3. Từ điển Song Tinh Lưu Niên (ý nghĩa thực tế & kịch bản ứng nghiệm)
 * 4. Quy tắc Luận Phi Tinh Tứ Hóa 12 Cung (gắn vai trò mở rộng của cung đích & Tự Hóa)
 * 5. Thư viện Phương pháp Chế hóa Ứng tượng đời thực
 */

export type ZiWeiRagDomain = 'general' | 'career' | 'finance' | 'love' | 'family' | 'health';

export type ZiWeiRagKnowledgeType =
  | 'element_trang_sinh'
  | 'star_combination'
  | 'double_star_annual'
  | 'flying_tu_hoa'
  | 'mitigation_ung_tuong';

export interface ZiWeiDeepRagEntry {
  id: string;
  topic: string;
  stars: string[];
  palace: string;
  domain: ZiWeiRagDomain;
  type: ZiWeiRagKnowledgeType;
  title: string;
  content: string;
  practicalScenarios: string[];
  mitigationActions: string[];
  careerGroups?: string[];
}

export const ZIWEI_DEEP_RAG_CORPUS: readonly ZiWeiDeepRagEntry[] = [
  /* ==========================================================================
     1. TRI THỨC NGŨ HÀNH CUNG & VÒNG TRÀNG SINH 12 ĐẤT
  ========================================================================== */
  {
    id: 'zw-deep-el-tho-mediation',
    topic: 'Ngũ hành Địa Chi Thổ điều hòa Hỏa–Kim (Liêm Trinh – Thất Sát tại Sửu/Mùi)',
    stars: ['Liêm Trinh', 'Thất Sát', 'Thái Dương', 'Vũ Khúc'],
    palace: 'all',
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
      'Chủ động phân chia mục tiêu thành từng chặng nhỏ có giới hạn an toàn thay vì phản ứng bốc đồng theo cảm hứng nhất thời.',
    ],
  },
  {
    id: 'zw-deep-el-kinh-da-kim-tho',
    topic: 'Đất Tứ Mộ (Thổ) sinh phù & Đất Kim (Thân/Dậu) tăng sắc Kình Dương – Đà La',
    stars: ['Kình Dương', 'Đà La', 'Bạch Hổ'],
    palace: 'all',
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
    domain: 'general',
    type: 'element_trang_sinh',
    title: 'Mâu thuẫn vỏ ngoài mạnh mẽ – nội lực dễ hụt hơi khi sao sáng gặp đất Suy/Bệnh/Tử/Tuyệt',
    content:
      'Khi các chính tinh mạnh hoặc ở thế Miếu/Vượng/Đắc lại tọa thủ trên đất Suy, Bệnh, Tử hoặc Tuyệt của Vòng Tràng Sinh, sẽ xuất hiện độ lệch giữa khí chất biểu hiện bên ngoài và sức bền bên dưới. Bề ngoài đương số vẫn giữ phong thái tự chủ, quyết liệt và gánh vác tốt, nhưng nội tâm hoặc thể lực bên trong dễ mệt mỏi âm thầm, chững đà nếu phải chạy đường dài liên tục không nghỉ.',
    practicalScenarios: [
      'Tại cung Mệnh: tỏ ra cứng cỏi trước tập thể nhưng về nhà dễ cạn năng lượng, suy tư nhiều và cần không gian yên tĩnh để hồi phục.',
      'Tại cung Quan Lộc hoặc Tài Bạch: ý tưởng và năng lực tốt nhưng nếu tự ôm toàn bộ khâu thực thi sẽ dễ hụt sức giữa chặng.',
    ],
    mitigationActions: [
      'Làm việc theo chiến lược thông minh, chia khối tập trung sâu xen kẽ nhịp nghỉ phục hồi thay vì cậy sức.',
      'Chủ động phân quyền, tìm cộng sự bổ trợ vận hành và duy trì giấc ngủ, vận động nhẹ đều đặn.',
    ],
  },
  {
    id: 'zw-deep-ts-vuong-che-hoa',
    topic: 'Sao mạnh gặp đất Tràng Sinh, Lâm Quan, Đế Vượng trong Vòng Tràng Sinh',
    stars: ['Tràng Sinh', 'Lâm Quan', 'Đế Vượng', 'Quan Đới'],
    palace: 'all',
    domain: 'general',
    type: 'element_trang_sinh',
    title: 'Đất Tràng Sinh – Lâm Quan – Đế Vượng tăng sức bật và lực chế hóa sát tinh',
    content:
      'Cung đóng tại đất Tràng Sinh (khởi sinh dồi dào), Quan Đới (trưởng thành), Lâm Quan (chín muồi) hoặc Đế Vượng (đỉnh cao nội lực) cung cấp nền khí lực vững mạnh cho các sao tọa thủ. Nhờ nền năng lượng sung mãn này, chính tinh sáng tăng đáng kể khả năng chế ngự sát tinh (Kình Đà, Không Kiếp, Hỏa Linh), biến áp lực thành sức bật thực chiến.',
    practicalScenarios: [
      'Người có cung Mệnh hoặc Quan Lộc ở Lâm Quan/Đế Vượng thường có sức chịu tải công việc cao và tự phục hồi nhanh sau thử thách.',
      'Riêng đất Đế Vượng đi cùng sao quá cương (Thất Sát, Vũ Khúc, Kình Dương) cần lưu ý tiết chế cái tôi để tránh va chạm cấp trên hoặc bạn đời.',
    ],
    mitigationActions: [
      'Dùng sức bền nội lực để theo đuổi các mục tiêu dài hạn đòi hỏi kỷ luật cao.',
      'Rèn thói quen lắng nghe và chia sẻ công trạng để giữ tập thể đồng lòng.',
    ],
  },

  /* ==========================================================================
     2. TRI THỨC TƯƠNG TÁC BỘ SAO, CHẾ HÓA & ÁNH XẠ CHÂN DUNG – NGÀNH NGHỀ
  ========================================================================== */
  {
    id: 'zw-deep-combo-phuc-thien-che-sat',
    topic: 'Phúc thiện tinh chế giải Sát tinh trong thực chiến',
    stars: ['Thiên Giải', 'Địa Giải', 'Giải Thần', 'Hỷ Thần', 'Ân Quang', 'Thiên Quý', 'Thiên Phúc', 'Thiên Việt', 'Thiên Lương', 'Thất Sát', 'Địa Không', 'Địa Kiếp', 'Kình Dương', 'Đà La', 'Thiên Hình'],
    palace: 'all',
    domain: 'general',
    type: 'star_combination',
    title: 'Cơ chế Phúc Thiện Tinh chế giải Sát Tinh (chuyển nguy thành an)',
    content:
      'Sự hiện diện của nhóm Phúc Thiện Tinh (Thiên Giải, Địa Giải, Giải Thần, Hỷ Thần, Ân Quang, Thiên Quý, Thiên Phúc, Thiên Việt, Thiên Lương) đồng cung hoặc tam hợp chiếu đóng vai trò “bộ giảm xóc đạo đức và quý nhân” giúp làm mềm cạnh sắc của Thất Sát, Không Kiếp, Kình Đà và Thiên Hình. Sát tinh vẫn mang lại thử thách và áp lực thực tế, nhưng nhờ Phúc Thiện Tinh mà đương số giữ được tâm thiện, hành xử đúng mực và thường gặp người tháo gỡ hoặc hướng thoát hiểm ngay sát thời điểm căng thẳng nhất.',
    practicalScenarios: [
      'Gặp sự cố công việc, tranh chấp thủ tục hay áp lực tài chính tưởng chừng bế tắc nhưng lại có người hướng dẫn hoặc phương án gỡ rối đúng lúc.',
      'Tính cách bên ngoài có thể quyết liệt nhưng sâu bên trong trọng nghĩa khí, không làm điều trái lương tâm.',
    ],
    mitigationActions: [
      'Giữ thái độ ôn hòa, minh bạch và ứng xử có chừng mực ngay từ lúc thuận lợi để duy trì sự tin cậy và nâng đỡ bền vững.',
      'Luôn đối chiếu kỹ thực tế và chuẩn bị phương án dự phòng hợp lý, không chủ quan dù có cát tinh trợ lực.',
    ],
  },
  {
    id: 'zw-deep-combo-hinh-qua-career',
    topic: 'Tổ hợp Thiên Hình + Quả Tú / Cô Thần: Chân dung & nhóm ngành nghề chuyên sâu',
    stars: ['Thiên Hình', 'Quả Tú', 'Cô Thần', 'Vũ Khúc', 'Thất Sát', 'Liêm Trinh'],
    palace: 'Quan Lộc',
    domain: 'career',
    type: 'star_combination',
    title: 'Thiên Hình hội Cô Quả — Khí chất kỷ luật nghiêm minh & 6 nhóm ngành nghề phù hợp',
    content:
      'Khi Thiên Hình đi cùng Quả Tú hoặc Cô Thần tại Mệnh, Quan Lộc hay Phu Thê, đương số mang khí chất rạch ròi, nguyên tắc cao, làm việc độc lập chuẩn xác, trọng quy trình và ít thỏa hiệp với sự cẩu thả. Đây là tổ hợp rất hợp các ngành đòi hỏi tính kỷ luật, bảo mật và tiêu chuẩn khắt khe như: kỹ thuật chính xác, tài chính – kiểm toán, pháp luật – tuân thủ, y tế – phẫu thuật, nghiên cứu chuyên sâu và lực lượng vũ trang/an ninh.',
    practicalScenarios: [
      'Trong công việc dễ được tin tưởng giao khâu rà soát lỗi, kiểm soát chất lượng, pháp chế hoặc quản lý vận hành hệ thống chuẩn mực.',
      'Trong đời sống tình cảm (nếu đóng Phu Thê) đối phương thường chững chạc, ít nói lời hoa mỹ nhưng sống có trách nhiệm; đôi bên cần học cách biểu đạt ấm áp hơn.',
    ],
    mitigationActions: [
      'Đặt tính kỷ luật của Thiên Hình vào nghề nghiệp chuyên môn để gặt hái uy tín lớn.',
      'Chủ động chia sẻ cảm xúc và tránh mang giọng điệu đánh giá/kiểm tra về nhà với người thân.',
    ],
    careerGroups: ['Kỹ thuật chính xác', 'Tài chính – Kiểm toán', 'Pháp luật – Pháp chế', 'Y tế – Chuyên khoa', 'Lực lượng vũ trang – An ninh', 'Quản trị chất lượng'],
  },
  {
    id: 'zw-deep-combo-ma-tuong-khongkiep',
    topic: 'Tổ hợp Thiên Mã + Thiên Tướng + Không Kiếp đắc địa: Chân dung năng động & ngành nghề',
    stars: ['Thiên Mã', 'Thiên Tướng', 'Địa Không', 'Địa Kiếp'],
    palace: 'Quan Lộc',
    domain: 'career',
    type: 'star_combination',
    title: 'Thiên Mã – Thiên Tướng hội Không Kiếp đắc địa — Phong thái năng động, ngoại giao & công nghệ',
    content:
      'Thiên Tướng mang phong thái đĩnh đạc, trọng chữ tín và giỏi kết nối; Thiên Mã đem lại tốc độ dịch chuyển, sự xông xáo đi xa; Không Kiếp đắc địa (Dần, Thân, Tỵ, Hợi) bổ sung tư duy táo bạo, phản xạ nhanh và khả năng xoay chuyển tình thế ngoài kịch bản. Tổ hợp này khắc họa mẫu người năng động, ưa xê dịch, có duyên ngoại giao – kinh doanh, công nghệ số, phát triển thị trường hoặc quản lý dự án đa địa điểm.',
    practicalScenarios: [
      'Khó ngồi yên một chỗ làm việc giấy tờ đơn điệu; càng có cơ hội đi công tác, mở rộng đối tác hoặc xử lý bài toán mới càng tỏa sáng.',
      'Nếu đóng tại cung Phu Thê, người phối ngẫu thường năng động, có chuyên môn công nghệ/kinh doanh/ngoại giao, hay di chuyển hoặc xuất thân khác vùng miền.',
    ],
    mitigationActions: [
      'Chọn vai trò cho phép di chuyển, giao tiếp đối ngoại hoặc triển khai dự án đổi mới sáng tạo.',
      'Thiết lập quy trình kiểm soát tiến độ và dự phòng rủi ro để biến tốc độ thành kết quả bền vững.',
    ],
    careerGroups: ['Kinh doanh – Phát triển thị trường', 'Ngoại giao – Đối ngoại', 'Công nghệ thông tin – Sản phẩm số', 'Quản lý dự án năng động', 'Logistics – Thương mại quốc tế'],
  },
  {
    id: 'zw-deep-combo-vu-pha-tham',
    topic: 'Tổ hợp Vũ Khúc – Phá Quân / Tham Lang: Tài chính khai phá & tái cấu trúc',
    stars: ['Vũ Khúc', 'Phá Quân', 'Tham Lang', 'Hóa Lộc', 'Hóa Quyền'],
    palace: 'Tài Bạch',
    domain: 'finance',
    type: 'star_combination',
    title: 'Vũ Phá / Vũ Tham hội Lộc Quyền — Kiếm tiền từ khai phá, sửa sai và tối ưu hệ thống',
    content:
      'Vũ Khúc là chính tài tinh thực chiến kết hợp Phá Quân (cải tổ phá cũ lập mới) hoặc Tham Lang (khai mở thị trường, giao tế rộng) tạo kiểu dòng tiền đến từ hành động mạnh, nhận dự án khó, tái cấu trúc quy trình hoặc thương mại năng động. Đặc biệt khi có Hóa Lộc (như Vũ Khúc Hóa Lộc hay Phá Quân Hóa Lộc), năng lực biến khủng hoảng/điểm nghẽn cũ thành nguồn thu mới rất rõ rệt.',
    practicalScenarios: [
      'Thường kiếm tiền tốt nhất khi bước vào vị trí cải tiến hệ thống, phát triển sản phẩm mới hoặc mở kênh kinh doanh riêng có chuyên môn kỹ thuật đi kèm.',
      'Dòng tiền có biên độ dao động cao theo từng chiến dịch dự án chứ ít khi đều đặn phẳng lặng.',
    ],
    mitigationActions: [
      'Chủ động nhận nhiệm vụ khai phá, sửa lỗi hệ thống hoặc nâng cấp chứng chỉ chuyên môn cao để ứng tượng Vũ Phá Hóa Lộc.',
      'Tách riêng tài khoản vận hành dự án và quỹ tích lũy an toàn để giữ trọn thành quả sau mỗi đợt bứt phá.',
    ],
    careerGroups: ['Tài chính doanh nghiệp & tái cấu trúc', 'Kinh doanh thương mại', 'Kỹ thuật – Sản xuất – Xây dựng', 'Quản trị vận hành & chuyển đổi số'],
  },
  {
    id: 'zw-deep-combo-co-nguyet-dong-luong',
    topic: 'Bộ Cơ Nguyệt Đồng Lương: Hoạch định, tham mưu, giáo dục & chuyên môn bền vững',
    stars: ['Thiên Cơ', 'Thái Âm', 'Thiên Đồng', 'Thiên Lương', 'Văn Xương', 'Văn Khúc', 'Hóa Khoa'],
    palace: 'Quan Lộc',
    domain: 'career',
    type: 'star_combination',
    title: 'Cơ Nguyệt Đồng Lương hội Xương Khúc Khoa — Chuyên gia hoạch định, cố vấn & giáo dục',
    content:
      'Tổ hợp Thiên Cơ (mưu lược), Thái Âm (tinh tế, tài chính dài hạn), Thiên Đồng (nhân văn, điều hòa) và Thiên Lương (đạo lý, cố vấn) tạo phong thái chín chắn, trọng chiều sâu tri thức và quy trình bài bản. Khi hội Văn Xương, Văn Khúc hoặc Hóa Khoa, đương số đặc biệt xuất sắc ở vai trò chuyên gia tư vấn, phân tích dữ liệu, giáo dục – đào tạo, y dược, kiến trúc, hành chính chiến lược và quản trị tài sản.',
    practicalScenarios: [
      'Phát triển sự nghiệp theo đường cong tích lũy bền vững: càng dày kinh nghiệm và uy tín học thuật, vị thế càng vững chắc.',
      'Không hợp kiểu đánh quả ngắn hạn rủi ro cao; tỏa sáng khi được tin tưởng làm “bộ não hoạch định” cho tổ chức.',
    ],
    mitigationActions: [
      'Đầu tư bài bản vào bằng cấp, nghiên cứu chuyên sâu và xây dựng hệ thống tri thức cá nhân.',
      'Rèn tính quyết đoán chốt kế hoạch đúng hạn để tránh phân tích quá lâu dẫn tới lỡ nhịp cơ hội.',
    ],
    careerGroups: ['Phân tích – Hoạch định chiến lược', 'Giáo dục – Nghiên cứu', 'Công nghệ & Kiến trúc hệ thống', 'Tư vấn tài chính – Y dược', 'Quản trị công & Doanh nghiệp bài bản'],
  },
  {
    id: 'zw-deep-combo-tu-phu-vu-tuong',
    topic: 'Bộ Tử Phủ Vũ Tướng: Quản trị tổ chức, điều hành & bảo toàn nguồn lực',
    stars: ['Tử Vi', 'Thiên Phủ', 'Vũ Khúc', 'Thiên Tướng', 'Tả Phụ', 'Hữu Bật'],
    palace: 'Quan Lộc',
    domain: 'career',
    type: 'star_combination',
    title: 'Tử Phủ Vũ Tướng hội Tả Hữu — Khí chất điều hành, giữ chuẩn mực & quản trị quy mô',
    content:
      'Tử Vi (điều phối tổng thể), Thiên Phủ (kho tàng bảo toàn), Vũ Khúc (kỷ luật thực thi) và Thiên Tướng (công tâm, bảo chứng) tạo mẫu hình quản trị chuyên nghiệp, trọng uy tín và tầm nhìn dài hạn. Khi có Tả Phụ – Hữu Bật hoặc Khôi – Việt hội chiếu, đương số dễ quy tụ đội ngũ mạnh để đảm đương vị trí quản lý, điều hành tài chính – ngân hàng, vận hành chuỗi cung ứng hoặc phát triển doanh nghiệp bền vững.',
    practicalScenarios: [
      'Thích hợp xây dựng hệ thống quy củ, dẫn dắt đội nhóm và quản lý nguồn lực lớn.',
      'Nếu thiếu Tả Hữu hoặc gặp Không Kiếp, dễ có xu hướng tự ôm đồm gánh vác thay người khác.',
    ],
    mitigationActions: [
      'Chủ trọng xây dựng đội ngũ kế cận và cơ chế phân quyền rõ ràng.',
      'Giữ sự cởi mở trước góc nhìn phản biện để tránh bảo thủ khi thị trường đổi mới.',
    ],
    careerGroups: ['Quản trị doanh nghiệp & Điều hành', 'Ngân hàng – Quản lý tài sản', 'Hậu cần – Chuỗi cung ứng', 'Hành chính – Tổ chức nhân sự'],
  },
  {
    id: 'zw-deep-combo-cu-nhat',
    topic: 'Bộ Cự Môn – Thái Dương: Ngôn luận, pháp lý, truyền thông & giảng dạy',
    stars: ['Cự Môn', 'Thái Dương', 'Văn Xương', 'Văn Khúc', 'Hóa Quyền', 'Hóa Lộc'],
    palace: 'Quan Lộc',
    domain: 'career',
    type: 'star_combination',
    title: 'Cự Nhật hội Xương Khúc Lộc Quyền — Uy tín ngôn luận, tư vấn & đối ngoại',
    content:
      'Cự Môn chủ phản biện sắc sảo và đào sâu bản chất vấn đề; Thái Dương sáng sủa soi rọi giúp xua tan sự nghi kỵ và biến khả năng ăn nói thành sức thuyết phục công khai. Tổ hợp này đặc biệt hợp ngành luật, truyền thông, đào tạo, tư vấn chiến lược, ngoại giao và bán hàng giải pháp chuyên sâu.',
    practicalScenarios: [
      'Thuyết phục người khác bằng lập luận chặt chẽ, minh bạch và thái độ quang minh.',
      'Nếu Thái Dương hãm hoặc gặp Hóa Kỵ thì cần cẩn trọng phát ngôn công khai để tránh hiểu lầm thành thị phi.',
    ],
    mitigationActions: [
      'Chuẩn hóa lập luận bằng dữ liệu thực tế và giữ giọng điệu xây dựng khi phản biện.',
      'Tận dụng viết lách, thuyết trình hoặc đào tạo để nhân rộng uy tín cá nhân.',
    ],
    careerGroups: ['Luật – Tư vấn pháp lý', 'Truyền thông – Đối ngoại', 'Giảng dạy – Đào tạo', 'Bán hàng giải pháp B2B'],
  },

  /* ==========================================================================
     3. TỪ ĐIỂN SONG TINH LƯU NIÊN
  ========================================================================== */
  {
    id: 'zw-deep-ds-song-ma',
    topic: 'Song Mã lưu niên (Thiên Mã gốc trùng/hội Lưu Thiên Mã)',
    stars: ['Thiên Mã', 'Lưu Thiên Mã', 'Song Mã'],
    palace: 'all',
    domain: 'career',
    type: 'double_star_annual',
    title: 'Song Mã trùng phùng — Cường độ dịch chuyển, công tác xa & chuyển dịch nhịp sống',
    content:
      'Song Mã là tín hiệu điển hình của năm biến động không gian và tốc độ cao: đi công tác liên tục, chuyển chỗ ở/chỗ làm, mở rộng thị trường xa hoặc nội tâm luôn thôi thúc phải thay đổi. Nếu hội Lộc Tồn / Hóa Lộc thành thế Lộc Mã Giao Trì sẽ đi xa sinh tài; nếu hội Kình Đà / Không Kiếp / Tuế Phá dễ vất vả bôn ba hoặc di chuyển gấp gáp thiếu chuẩn bị.',
    practicalScenarios: [
      'Phát sinh lịch công tác, chuyển chi nhánh, đổi môi trường làm việc hoặc kế hoạch du lịch/di trú trong năm.',
      'Tâm lý dễ đứng ngồi không yên nếu phải làm công việc cố định đơn điệu.',
    ],
    mitigationActions: [
      'Chủ động lên lịch du lịch đổi gió, công tác mở rộng khách hàng xa hoặc duy trì chạy bộ/bơi lội để xả năng lượng Song Mã lành mạnh.',
      'Kiểm tra kỹ phương tiện di chuyển và lịch trình trước mỗi chuyến đi xa.',
    ],
  },
  {
    id: 'zw-deep-ds-song-khoc-hu',
    topic: 'Song Khốc và Song Hư lưu niên (Thiên Khốc / Thiên Hư trùng phùng)',
    stars: ['Thiên Khốc', 'Thiên Hư', 'Lưu Thiên Khốc', 'Lưu Thiên Hư', 'Song Khốc', 'Song Hư'],
    palace: 'all',
    domain: 'love',
    type: 'double_star_annual',
    title: 'Song Khốc / Song Hư — Nhạy cảm nội tâm, áp lực kỳ vọng & khoảng trống cảm xúc',
    content:
      'Song Khốc kích hoạt sự nhạy cảm cảm xúc, nỗi trăn trở âm thầm hoặc chuyện gia đạo/tình cảm khiến đương số dễ nặng lòng; Song Hư tạo cảm giác kỳ vọng thực tế bị chậm nhịp, dễ hụt hẫng nếu tin vào lời hứa thiếu chứng cứ. Cả hai đều tác động mạnh nhất lên tầng tâm lý nội tại.',
    practicalScenarios: [
      'Trong tình cảm dễ cảm thấy đối phương chưa thấu hiểu mình trọn vẹn, dễ suy diễn hoặc im lặng chịu đựng.',
      'Trong công việc dễ nản lòng ở giai đoạn đầu khi thành quả chưa thấy ngay dù đã bỏ nhiều công sức.',
    ],
    mitigationActions: [
      'Nói thẳng nhu cầu và cảm xúc theo cách ôn hòa thay vì giữ kín chờ đối phương tự đoán.',
      'Đo lường tiến độ công việc bằng cột mốc nhỏ hằng tuần và duy trì sinh hoạt ngoài trời để nâng khí sắc.',
    ],
  },
  {
    id: 'zw-deep-ds-song-tue-pha',
    topic: 'Song Tuế Phá lưu niên (Tuế Phá gốc gặp Lưu Tuế Phá)',
    stars: ['Tuế Phá', 'Lưu Tuế Phá', 'Song Tuế Phá'],
    palace: 'all',
    domain: 'career',
    type: 'double_star_annual',
    title: 'Song Tuế Phá — Tâm lý phản biện mạnh, bất mãn hiện trạng & va chạm quan điểm',
    content:
      'Tuế Phá nằm ở thế đối xung Thái Tuế, đại diện cho tâm lý muốn thay đổi cái cũ và không chấp nhận sự áp đặt vô lý. Khi Song Tuế Phá trùng phùng trong năm, đương số dễ bất đồng quan điểm với cấp trên, đồng nghiệp hoặc người thân, có xu hướng phát ngôn thẳng gay gắt nếu bị chạm tự ái.',
    practicalScenarios: [
      'Dễ cảm thấy cơ chế hiện tại bất hợp lý và muốn cải tổ hoặc đổi môi trường ngay lập tức.',
      'Có thể phát sinh vấn đề nhỏ về răng miệng hoặc căng thẳng do tranh luận kéo dài.',
    ],
    mitigationActions: [
      'Biến sự bất mãn thành đề xuất giải pháp cụ thể kèm số liệu thay vì chỉ trích trực diện.',
      'Khám chăm sóc răng miệng định kỳ và tập thói quen dừng 10 giây trước khi phản bác trong cuộc họp.',
    ],
  },
  {
    id: 'zw-deep-ds-song-bach-ho-tang-mon',
    topic: 'Song Bạch Hổ và Song Tang Môn lưu niên',
    stars: ['Bạch Hổ', 'Tang Môn', 'Lưu Bạch Hổ', 'Lưu Tang Môn', 'Song Bạch Hổ', 'Song Tang Môn'],
    palace: 'all',
    domain: 'family',
    type: 'double_star_annual',
    title: 'Song Bạch Hổ / Song Tang Môn — Áp lực sức khỏe, hồ sơ thủ tục & nỗi lo gia đạo',
    content:
      'Song Bạch Hổ làm tăng cường độ áp lực, tính căng thẳng thần kinh, yêu cầu chặt chẽ về thủ tục giấy tờ/pháp lý hoặc nhắc nhở chú ý sức khỏe xương khớp – khí huyết – đi lại. Song Tang Môn nhấn mạnh sự lo âu cho người thân, chuyện nhà cửa hoặc những thay đổi cần thu vén trong gia đạo.',
    practicalScenarios: [
      'Áp lực tiến độ hoặc thủ tục hành chính dồn lại khiến đương số căng thẳng kéo dài.',
      'Phải dành thêm thời gian và ngân sách chăm sóc sức khỏe cho bản thân hoặc người lớn tuổi trong nhà.',
    ],
    mitigationActions: [
      'Chủ động khám sức khỏe tổng quát, hiến máu tình nguyện (nếu đủ điều kiện) hoặc chăm sóc nha khoa nhẹ nhàng để ứng tượng lành mạnh.',
      'Hoàn tất hồ sơ pháp lý minh bạch, tuân thủ an toàn giao thông và thăm hỏi người thân thường xuyên.',
    ],
  },
  {
    id: 'zw-deep-ds-song-hong-dao',
    topic: 'Song Hồng Loan và Song Đào Hoa lưu niên',
    stars: ['Hồng Loan', 'Đào Hoa', 'Lưu Hồng Loan', 'Lưu Đào Hoa', 'Song Hồng Loan', 'Song Đào Hoa'],
    palace: 'Phu Thê',
    domain: 'love',
    type: 'double_star_annual',
    title: 'Song Hồng Loan / Song Đào Hoa — Hỷ sự nhân duyên, sức hút xã hội & ranh giới cảm xúc',
    content:
      'Song Hồng Loan chủ hỷ sự chính danh, cơ hội gặp gỡ đối tượng nghiêm túc, tiến tới đính hôn/kết hôn hoặc đón tin vui con cái/thành tựu đáng tự hào. Song Đào Hoa khuếch đại sức hút cá nhân, sự nổi bật trong giao tiếp xã hội và nghệ thuật — rất cát cho người độc thân mở duyên hoặc người làm truyền thông/kinh doanh, nhưng người đã có đôi cần giữ ranh giới cảm xúc chuẩn mực.',
    practicalScenarios: [
      'Người độc thân dễ gặp nhân duyên sáng giá thông qua công việc, sự kiện xã hội hoặc người quen giới thiệu.',
      'Người đã có gia đình dễ được nhiều người quý mến ngoài xã hội; nếu thiếu tinh tế có thể gây hiểu lầm ghen tuông.',
    ],
    mitigationActions: [
      'Người độc thân nên chủ động tham gia hoạt động cộng đồng chất lượng và tìm hiểu chậm rãi trước khi cam kết.',
      'Người đã có đôi nên chủ động tổ chức chuyến đi hoặc buổi hẹn riêng để hâm nóng tình cảm, giữ minh bạch mọi giao tiếp xã giao.',
    ],
  },
  {
    id: 'zw-deep-ds-song-kiep-sat',
    topic: 'Song Kiếp Sát lưu niên (Kiếp Sát gốc trùng/hội Lưu Kiếp Sát)',
    stars: ['Kiếp Sát', 'Lưu Kiếp Sát', 'Song Kiếp Sát'],
    palace: 'all',
    domain: 'finance',
    type: 'double_star_annual',
    title: 'Song Kiếp Sát — Đề phòng hao hụt bất ngờ, cạnh tranh gay gắt & sự cố ngoài kế hoạch',
    content:
      'Song Kiếp Sát đánh dấu điểm nhạy cảm dễ xảy ra sự cố gấp rút, cạnh tranh không lành mạnh, thất thoát tài sản nhỏ hoặc khoản chi ngoài dự tính do chủ quan. Khi rơi vào trục Tài Bạch – Huynh Đệ – Điền Trạch hoặc Nô Bộc càng cần cẩn trọng bảo vệ dòng tiền và dữ liệu.',
    practicalScenarios: [
      'Phát sinh chi phí sửa chữa thiết bị, xe cộ, nhà cửa đột xuất hoặc bị đối tác trì hoãn thanh toán.',
      'Dễ gặp lời mời đầu tư lợi nhuận cao bất thường tiềm ẩn rủi ro mất vốn.',
    ],
    mitigationActions: [
      'Tuyệt đối tránh đầu tư lướt sóng theo tin đồn, không cho vay hoặc đứng tên bảo lãnh tài sản.',
      'Sao lưu dữ liệu quan trọng, mua bảo hiểm cần thiết và giữ quỹ tiền mặt dự phòng.',
    ],
  },
  {
    id: 'zw-deep-ds-song-loc-ky',
    topic: 'Song Lộc và Song Kỵ lưu niên',
    stars: ['Lộc Tồn', 'Hóa Lộc', 'Lưu Lộc Tồn', 'Lưu Hóa Lộc', 'Hóa Kỵ', 'Lưu Hóa Kỵ', 'Song Lộc', 'Song Kỵ'],
    palace: 'Tài Bạch',
    domain: 'finance',
    type: 'double_star_annual',
    title: 'Song Lộc (Mở nguồn tài lộc) vs Song Kỵ (Nút thắt thủ tục, thị phi & hao tổn)',
    content:
      'Song Lộc hội tụ tạo lực đẩy thuận lợi hiếm có về cơ hội thu nhập, nhân duyên hợp tác và khả năng sinh lời từ năng lực lõi. Ngược lại, Song Kỵ (Hóa Kỵ bản mệnh gặp Lưu Hóa Kỵ hoặc Đại Hạn Hóa Kỵ) là cảnh báo đỏ về nút thắt giao tiếp, sai sót hợp đồng, chậm thanh toán hoặc áp lực tinh thần dồn nén. Nếu Song Lộc đi kèm Song Kỵ trong cùng tam phương thì gọi là “Lộc phùng Kỵ xung”: có nguồn tiền vào nhưng dễ đi kèm chi phí phát sinh đột biến hoặc rắc rối giấy tờ.',
    practicalScenarios: [
      'Song Lộc tại Quan – Tài: tăng thu nhập nhờ dự án mới, thưởng hiệu suất hoặc mở thêm nguồn thu chuyên môn.',
      'Song Kỵ tại Tài – Huynh – Nô – Tử: dễ bị kẹt dòng tiền do hùn hạp, hiểu lầm điều khoản hoặc chi tiêu vượt kiểm soát.',
    ],
    mitigationActions: [
      'Tận dụng Song Lộc để đẩy mạnh công việc tạo giá trị thực và khóa lợi nhuận vào tài sản an toàn.',
      'Khi gặp Song Kỵ, mọi giao dịch tiền bạc/hợp đồng đều phải đối chiếu hai lần bằng văn bản, không ký vội trong lúc căng thẳng.',
    ],
  },

  /* ==========================================================================
     4. QUY TẮC LUẬN PHI TINH TỨ HÓA 12 CUNG (GẮN VAI TRÒ MỞ RỘNG CUNG ĐÍCH)
  ========================================================================== */
  {
    id: 'zw-deep-phi-huynh-de-kho',
    topic: 'Phi Tinh Tứ Hóa nhập cung Huynh Đệ (Điền Tài chi khố — tích lũy tiền mặt)',
    stars: ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'],
    palace: 'Huynh Đệ',
    domain: 'finance',
    type: 'flying_tu_hoa',
    title: 'Cung A phi Tứ Hóa nhập Huynh Đệ (Điền Tài chi khố — tiền mặt & thanh khoản)',
    content:
      'Trong Tử Vi thực chiến, cung Huynh Đệ là cung Điền Trạch của Tài Bạch (Điền Tài chi khố), biểu thị lượng tiền mặt thực giữ được và năng lực thanh khoản. Khi Mệnh, Quan Lộc hoặc Tài Bạch phi Hóa Lộc/Khoa nhập Huynh Đệ, tiền kiếm được dễ đọng lại thành tích lũy thực chất và có anh em/đồng nghiệp ngang hàng trợ lực. Ngược lại, nếu phi Hóa Kỵ nhập Huynh Đệ (hoặc Huynh Đệ Tự Hóa Kỵ) thì dòng tiền dễ bị rút ra cho việc phát sinh, hỗ trợ người thân hoặc hụt kho tiền mặt dù thu nhập bề ngoài không thấp.',
    practicalScenarios: [
      'Tài Bạch phi Lộc nhập Huynh Đệ: kiếm được và giữ được tiền mặt tốt, dòng tiền lưu động dồi dào.',
      'Tài Bạch / Mệnh phi Kỵ nhập Huynh Đệ: dễ tốn tiền mặt bất ngờ, cần lập tài khoản tiết kiệm khóa kỳ hạn.',
    ],
    mitigationActions: [
      'Tự động trích 20–30% thu nhập ngay khi tiền về sang tài khoản tích lũy tách biệt.',
      'Minh bạch giới hạn hỗ trợ tài chính với người thân và cộng sự ngang hàng.',
    ],
  },
  {
    id: 'zw-deep-phi-tat-ach-noi-tam',
    topic: 'Phi Tinh Tứ Hóa nhập cung Tật Ách (Đời sống nội tâm riêng tư & sức khỏe)',
    stars: ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'],
    palace: 'Tật Ách',
    domain: 'health',
    type: 'flying_tu_hoa',
    title: 'Cung A phi Tứ Hóa nhập Tật Ách (Nội tâm riêng tư, cảm xúc ẩn & thể lực)',
    content:
      'Cung Tật Ách không chỉ nói về sức khỏe thể chất mà còn là thế giới nội tâm riêng tư sâu kín nhất. Khi Mệnh hoặc Phu Thê phi Hóa Lộc/Khoa nhập Tật Ách, đương số dễ tìm được sự bình an bên trong hoặc có duyên thấu hiểu sâu sắc với bạn đời. Nếu Quan Lộc hay Phu Thê phi Hóa Kỵ nhập Tật Ách, áp lực công việc hoặc chuyện tình cảm dễ dồn trực tiếp thành mệt mỏi nội tâm, căng thẳng giấc ngủ và tự chịu đựng kín đáo.',
    practicalScenarios: [
      'Quan Lộc phi Kỵ nhập Tật Ách: thường mang lo âu công việc về nhà, dễ kiệt sức nếu không đặt giờ nghỉ rõ ràng.',
      'Phu Thê phi Lộc nhập Tật Ách: bạn đời quan tâm chăm sóc sức khỏe và đời sống tinh thần của đương số.',
    ],
    mitigationActions: [
      'Thiết lập ranh giới giờ nghỉ sau làm việc, tập thói quen viết nhật ký xả áp lực hoặc thiền/đi bộ buổi tối.',
      'Khám sức khỏe định kỳ thay vì đợi cơ thể phát tín hiệu quá tải mới xử lý.',
    ],
  },
  {
    id: 'zw-deep-phi-tu-tuc-giao-te',
    topic: 'Phi Tinh Tứ Hóa nhập cung Tử Tức (Đào hoa thứ cấp & Hợp tác đầu tư)',
    stars: ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'],
    palace: 'Tử Tức',
    domain: 'love',
    type: 'flying_tu_hoa',
    title: 'Cung A phi Tứ Hóa nhập Tử Tức (Con cái, đào hoa thứ cấp & hợp tác đầu tư)',
    content:
      'Cung Tử Tức kiêm 3 vai trò lớn: con cái, đào hoa/giao tế thứ cấp và hợp tác đầu tư hùn hạp. Khi Mệnh hoặc Tài Bạch phi Hóa Lộc nhập Tử Tức, đương số có duyên mở rộng hợp tác, dễ kiếm tiền qua đối tác hoặc rất hào phóng chi cho con cái và trải nghiệm đời sống. Khi phi Hóa Kỵ nhập Tử Tức (hoặc Tử Tức Tự Hóa Kỵ), dễ vướng rắc rối khi hùn hạp làm ăn, tốn kém vì đối tác/con cái hoặc phát sinh cảm xúc phức tạp ngoài kế hoạch.',
    practicalScenarios: [
      'Tài Bạch phi Kỵ nhập Tử Tức: cực kỵ góp vốn chung thiếu kiểm soát dòng tiền, dễ đầu tư vào dự án kéo dài khó thu hồi.',
      'Phu Thê phi Lộc nhập Tử Tức: hôn nhân gắn kết hơn khi có con cái hoặc cùng nuôi dưỡng mục tiêu gia đình chung.',
    ],
    mitigationActions: [
      'Mọi thương vụ hùn hạp phải có hợp đồng cổ đông rõ quyền phủ quyết và kiểm toán định kỳ; tránh góp vốn theo cảm tình.',
      'Giữ chuẩn mực rõ ràng trong các mối giao tế xã hội bên ngoài.',
    ],
  },
  {
    id: 'zw-deep-phi-phuc-duc-no-boc',
    topic: 'Phi Tinh Tứ Hóa nhập Phúc Đức (nguồn sinh tài & hậu thuẫn hôn nhân) và Nô Bộc (đối tác, khách hàng)',
    stars: ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'],
    palace: 'Phúc Đức',
    domain: 'general',
    type: 'flying_tu_hoa',
    title: 'Phi Tinh nhập Phúc Đức (nguồn sinh tài, hậu thuẫn hôn nhân) & Nô Bộc (khách hàng, đối tác)',
    content:
      'Phúc Đức là đối cung Tài Bạch (nguồn sinh tài, tư duy giá trị) và tam hợp Phu Thê (hậu thuẫn tinh thần của hôn nhân). Phi Lộc/Khoa nhập Phúc Đức giúp tâm an, gia đạo thuận và dễ gặp cơ hội tài chính bền vững; phi Kỵ nhập Phúc Đức dễ sinh tâm lý lo nghĩ nhiều, tự gây áp lực lên cả tiền bạc lẫn tình cảm. Trong khi đó, Nô Bộc đại diện cho khách hàng, đối tác và cấp dưới: phi Lộc nhập Nô Bộc rất có duyên khách hàng/cộng sự, còn phi Kỵ nhập Nô Bộc nhắc nhở không đặt niềm tin mù quáng vào đối tác hay cấp dưới thiếu kiểm soát.',
    practicalScenarios: [
      'Quan Lộc phi Lộc nhập Nô Bộc: công việc phát triển mạnh nhờ tệp khách hàng trung thành và đội ngũ cộng sự giỏi.',
      'Tài Bạch phi Kỵ nhập Nô Bộc hoặc Phúc Đức: dễ tốn tiền vì bạn bè/đối tác hoặc chi tiêu giải tỏa stress.',
    ],
    mitigationActions: [
      'Chăm sóc nền tảng tinh thần (Phúc Đức) như gốc rễ của cả tài chính lẫn hôn nhân.',
      'Khi làm việc với đối tác/cấp dưới (Nô Bộc), luôn phân tách tình cảm cá nhân với KPI và cam kết pháp lý.',
    ],
  },
  {
    id: 'zw-deep-phi-tu-hoa',
    topic: 'Cơ chế Tự Hóa tại bản cung và Tự Hóa xuất sang đối cung',
    stars: ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'],
    palace: 'all',
    domain: 'general',
    type: 'flying_tu_hoa',
    title: 'Luận giải Tự Hóa bản cung (ly tâm) & Tự Hóa xuất đối cung',
    content:
      'Khi Thiên Can của một cung tự hóa vào chính ngôi sao nằm trong cung đó (Tự Hóa bản cung) hoặc phóng thẳng vào sao ở cung đối diện (Tự Hóa xuất đối cung), năng lượng của cung mang tính tự biến đổi nhanh và khó giữ trạng thái cố định. Tự Hóa Lộc dễ có cơ hội nhanh nhưng cũng nhanh chi tiêu/đổi hứng; Tự Hóa Quyền dễ bùng phát cái tôi kiểm soát; Tự Hóa Khoa có khả năng tự điều chỉnh bằng tri thức; Tự Hóa Kỵ dễ tự tạo áp lực, tự phá vỡ kế hoạch cũ hoặc phải làm đi làm lại mới hoàn thiện.',
    practicalScenarios: [
      'Tài Bạch Tự Hóa Lộc hoặc Tự Hóa Kỵ: tiền vào rồi dễ xoay vòng ra nhanh nếu không chủ động chuyển sang tài sản cố định.',
      'Phu Thê Tự Hóa Kỵ: tâm lý dễ khắt khe hoặc tự rút lui khi gặp hiểu lầm nhỏ, cần học kỹ năng đối thoại bình tĩnh.',
    ],
    mitigationActions: [
      'Thiết lập quy trình tự động hóa (tiết kiệm tự động, checklist công việc) để bù đắp tính biến động nhanh của Tự Hóa.',
      'Khi nhận thấy cảm xúc muốn buông bỏ hoặc đổi hướng đột ngột, hãy trì hoãn quyết định ít nhất 72 giờ.',
    ],
  },

  /* ==========================================================================
     5. THƯ VIỆN PHƯƠNG PHÁP CHẾ HÓA ỨNG TƯỢNG ĐỜI THỰC
  ========================================================================== */
  {
    id: 'zw-deep-mit-song-ma',
    topic: 'Chế hóa ứng tượng Song Mã bằng du lịch, công tác và dịch chuyển chủ động',
    stars: ['Thiên Mã', 'Lưu Thiên Mã', 'Song Mã'],
    palace: 'Thiên Di',
    domain: 'career',
    type: 'mitigation_ung_tuong',
    title: 'Ứng tượng Song Mã — Chủ động dịch chuyển để biến bồn chồn thành cơ hội sinh tài',
    content:
      'Năng lượng Song Mã đòi hỏi sự vận động liên tục. Nếu cố gò bó ngồi yên một chỗ, năng lượng này dễ hóa thành tâm lý bức bối, đứng núi này trông núi nọ hoặc nhảy việc thiếu tính toán. Cách chế hóa ứng tượng hiệu quả nhất là chủ động “động có chủ đích”: đăng ký đi công tác, mở rộng đối tác ở tỉnh/thành phố khác, sắp xếp các chuyến du lịch ngắn ngày tái tạo năng lượng và duy trì thể thao vận động.',
    practicalScenarios: [
      'Năm có Song Mã tại Mệnh – Di – Quan: nhận dự án triển khai đa khu vực hoặc chuyển sang làm việc kết hợp di chuyển giúp vừa xả sát khí vừa tăng thu nhập.',
    ],
    mitigationActions: [
      'Lên lịch tối thiểu 2–3 chuyến đi đổi không gian/công tác chủ động trong năm.',
      'Duy trì thể thao vận động 3 buổi/tuần và kiểm tra bảo dưỡng phương tiện đi lại định kỳ.',
    ],
  },
  {
    id: 'zw-deep-mit-khong-kiep-marriage',
    topic: 'Chế hóa ứng tượng Không Kiếp trong hôn nhân và cuộc sống',
    stars: ['Địa Không', 'Địa Kiếp', 'Thất Sát', 'Phá Quân'],
    palace: 'Phu Thê',
    domain: 'love',
    type: 'mitigation_ung_tuong',
    title: 'Ứng tượng Không Kiếp tại Phu Thê/Mệnh — Kết hôn muộn, bạn đời từng trải & không gian tự chủ',
    content:
      'Địa Không – Địa Kiếp tạo cá tính khác biệt, nhịp cảm xúc đột biến và dễ phá vỡ khuôn mẫu hôn nhân truyền thống gò bó. Phương pháp chế hóa ứng tượng kinh điển mà rất hiện đại là: kết hôn khi cả hai đã chín chắn (muộn hơn trung bình), chọn bạn đời từng trải, có sự khác biệt nhất định (tuổi tác, vùng miền, ngành nghề hoặc lịch trình di chuyển linh hoạt) và tôn trọng không gian cá nhân/tài chính minh bạch của nhau.',
    practicalScenarios: [
      'Cặp đôi cùng làm việc độc lập, có nhịp đi công tác xen kẽ ("tiểu biệt thắng tân hôn") thường giữ hòa khí tốt hơn nhiều so với ở sát nhau kiểm soát từng chi tiết.',
    ],
    mitigationActions: [
      'Ưu tiên tìm hiểu kỹ chiều sâu giá trị sống trước khi tiến tới hôn nhân; không vội vàng cam kết theo cảm xúc bộc phát.',
      'Thống nhất nguyên tắc tài chính chung – riêng rõ ràng và giữ khoảng không gian riêng lành mạnh cho mỗi người.',
    ],
  },
  {
    id: 'zw-deep-mit-vu-pha-hoa-loc',
    topic: 'Chế hóa ứng tượng Vũ Khúc – Phá Quân Hóa Lộc bằng khai phá, sửa sai và học chứng chỉ',
    stars: ['Vũ Khúc', 'Phá Quân', 'Hóa Lộc', 'Lưu Hóa Lộc'],
    palace: 'Quan Lộc',
    domain: 'career',
    type: 'mitigation_ung_tuong',
    title: 'Ứng tượng Vũ Phá Hóa Lộc — Chủ động nhận việc khai phá, sửa sai quy trình & nâng chứng chỉ',
    content:
      'Phá Quân mang tượng “phá cũ lập mới”, Vũ Khúc mang tượng “kỷ luật tài chính – kỹ thuật thực chiến”, gặp Hóa Lộc sẽ mở ra nguồn thu mới từ chính quá trình tái cấu trúc. Thay vì đợi hoàn cảnh ép phải thay đổi, đương số nên chủ động ứng tượng bằng cách nhận các dự án xử lý sự cố/tối ưu quy trình cũ, học thêm chứng chỉ chuyên môn nâng bậc hoặc nâng cấp công cụ làm việc.',
    practicalScenarios: [
      'Chủ động đề xuất cải tiến quy trình đang tắc nghẽn tại nơi làm việc giúp ghi điểm trực tiếp với lãnh đạo và mở ra khoản thưởng/thăng chức.',
    ],
    mitigationActions: [
      'Đăng ký ít nhất 1 chứng chỉ chuyên sâu hoặc dự án cải tổ quy trình trong năm.',
      'Dành một khoản chi đầu tư có kế hoạch cho tri thức/công cụ hành nghề để ứng tượng “chi có ích sinh tài”.',
    ],
  },
  {
    id: 'zw-deep-mit-tu-tuc-no-boc-ky',
    topic: 'Kiêng kỵ hùn hạp khi trục Tử Tức – Nô Bộc bị Lưu Kỵ / Tự Hóa Kỵ',
    stars: ['Hóa Kỵ', 'Lưu Hóa Kỵ', 'Song Kỵ', 'Địa Không', 'Địa Kiếp', 'Kiếp Sát'],
    palace: 'Nô Bộc',
    domain: 'finance',
    type: 'mitigation_ung_tuong',
    title: 'Kiêng kỵ hùn hạp đầu tư khi trục Tử Tức – Nô Bộc chịu Lưu Kỵ hoặc Tự Hóa Kỵ',
    content:
      'Trục Tử Tức (hợp tác đầu tư) – Nô Bộc (bạn bè, đối tác, cấp dưới) khi bị Lưu Hóa Kỵ, Song Kỵ hoặc Tự Hóa Kỵ chiếu kích là tín hiệu cảnh báo rõ rệt về rủi ro mất lòng vì tiền bạc, đối tác thiếu minh bạch hoặc dự án góp vốn chậm thu hồi. Nguyên tắc vàng trong năm này là ưu tiên làm chủ dòng tiền độc lập, tuyệt đối không hùn hạp theo cảm tính hay đứng tên bảo lãnh vay mượn hộ.',
    practicalScenarios: [
      'Bạn bè hoặc người quen rủ góp vốn mở rộng kinh doanh, đầu tư lướt sóng nhưng thiếu cơ chế kiểm soát sổ sách rõ ràng.',
    ],
    mitigationActions: [
      'Kiêng kỵ hùn hạp vốn lớn, không cho vay tín chấp hoặc đứng tên chung tài sản trong năm kích hoạt Kỵ.',
      'Nếu bắt buộc hợp tác công việc, phải ký hợp đồng phân định rõ giới hạn trách nhiệm, tiến độ thanh toán và quyền rút vốn.',
    ],
  },
];

export interface ZiWeiDeepRagFilter {
  topic?: string;
  stars?: string[];
  palace?: string;
  domain?: ZiWeiRagDomain;
  type?: ZiWeiRagKnowledgeType;
  limit?: number;
}

/**
 * Queries the curated ZiWei deep RAG dictionary with deterministic multi-axis filtering
 * by `topic`, `stars`, `palace`, `domain`, and `type`.
 */
export function queryZiWeiDeepRag(filter: ZiWeiDeepRagFilter): ZiWeiDeepRagEntry[] {
  const { topic, stars = [], palace, domain, type, limit = 5 } = filter;
  const starSet = new Set(stars.map((s) => s.toLowerCase().trim()));
  const topicLower = topic?.toLowerCase().trim() ?? '';
  const palaceLower = palace?.toLowerCase().trim() ?? '';

  const scored: Array<{ entry: ZiWeiDeepRagEntry; score: number }> = [];

  for (const entry of ZIWEI_DEEP_RAG_CORPUS) {
    if (type && entry.type !== type) continue;
    if (domain && entry.domain !== domain && entry.domain !== 'general') continue;

    let score = 0;
    if (domain && entry.domain === domain) score += 2.5;
    if (palaceLower && entry.palace.toLowerCase() === palaceLower) score += 3.0;
    else if (entry.palace === 'all') score += 0.5;

    let starMatches = 0;
    for (const s of entry.stars) {
      if (starSet.has(s.toLowerCase())) {
        starMatches++;
        score += 3.5;
      }
    }

    if (topicLower) {
      const hay = `${entry.topic} ${entry.title} ${entry.content}`.toLowerCase();
      const tokens = topicLower.split(/\s+/).filter((t) => t.length >= 2);
      for (const tok of tokens) {
        if (hay.includes(tok)) score += 1.0;
      }
    }

    // Keep entries that matched meaningfully (or if pure type/domain browse)
    if (score > 0.5 || (!topicLower && starMatches === 0 && (type || domain))) {
      scored.push({ entry, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((x) => x.entry);
}

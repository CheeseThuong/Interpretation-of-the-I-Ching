/**
 * Classical Foundation Dictionaries for Tử Vi Nam Phái:
 * 1. Lai Nhân Cung across all 12 Palaces (Tự Lực / Ngã Cung vs Tha Lực / Tha Cung)
 * 2. Tuần – Triệt across all 12 Palaces (Tuần only, Triệt only, Tuần–Triệt đồng cung)
 * 3. Mệnh Chủ (7 stars) & Thân Chủ (6 stars) real-life meanings
 * 4. Âm Dương Thuận/Nghịch Lý & 5 Mệnh–Cục relationships
 */

import type { PalaceKey } from '../types.js';

export interface LaiNhanPalaceKbEntry {
  palaceKey: PalaceKey;
  palaceName: string;
  category: 'tu_luc' | 'tha_luc';
  isCoreSelfTriangle: boolean;
  categoryLabelVi: string;
  lifeOriginThemeVi: string;
  karmaDynamicsVi: string;
  practicalGuidanceVi: string;
}

export const LAI_NHAN_PALACE_KB: Record<PalaceKey, LaiNhanPalaceKbEntry> = {
  menh: {
    palaceKey: 'menh',
    palaceName: 'Mệnh',
    category: 'tu_luc',
    isCoreSelfTriangle: true,
    categoryLabelVi: 'Tự Lực Cách (Tam Hợp Bản Mệnh — Ngã Cung)',
    lifeOriginThemeVi: 'Tự thân tạo lập, đứng mũi chịu sào cho toàn bộ bước ngoặt cuộc đời.',
    karmaDynamicsVi:
      'Lai Nhân Cung đóng ngay tại Mệnh cho thấy thành bại, được mất phần lớn bắt nguồn từ chính tư duy, lựa chọn và nỗ lực của bản thân chứ không lệ thuộc hoàn cảnh bên ngoài.',
    practicalGuidanceVi:
      'Hãy chủ động rèn năng lực lõi, tin vào quyết định có cơ sở của mình và không chờ đợi cơ hội từ sự sắp đặt của người khác.',
  },
  tai_bach: {
    palaceKey: 'tai_bach',
    palaceName: 'Tài Bạch',
    category: 'tu_luc',
    isCoreSelfTriangle: true,
    categoryLabelVi: 'Tự Lực Cách (Tam Hợp Bản Mệnh — Ngã Cung)',
    lifeOriginThemeVi: 'Tự thân xoay xở tài chính, lập nghiệp bằng thực lực kinh tế và kỹ năng tạo giá trị.',
    karmaDynamicsVi:
      'Lai Nhân Cung tại Tài Bạch đặt trọng tâm cuộc đời vào bài toán tự chủ kinh tế, quản trị dòng tiền và khả năng chuyển hóa năng lực thành thu nhập thực tế.',
    practicalGuidanceVi:
      'Ưu tiên xây dựng nghề tạo dòng tiền bền bỉ và giữ kỷ luật tài chính minh bạch, vì sự vững vàng tiền bạc kéo theo sự ổn định toàn bàn.',
  },
  quan_loc: {
    palaceKey: 'quan_loc',
    palaceName: 'Quan Lộc',
    category: 'tu_luc',
    isCoreSelfTriangle: true,
    categoryLabelVi: 'Tự Lực Cách (Tam Hợp Bản Mệnh — Ngã Cung)',
    lifeOriginThemeVi: 'Tự thân lập nghiệp qua công việc, chức nghiệp và dấu ấn chuyên môn.',
    karmaDynamicsVi:
      'Lai Nhân Cung tại Quan Lộc cho thấy động lực sống lớn nhất nằm ở sự nghiệp, hành động thực thi và khát vọng khẳng định giá trị bản thân qua công việc.',
    practicalGuidanceVi:
      'Chọn một lĩnh vực chuyên môn dài hạn để đào sâu tới độ tinh thông; khi sự nghiệp đứng vững thì các phương diện khác tự khắc hanh thông.',
  },
  dien_trach: {
    palaceKey: 'dien_trach',
    palaceName: 'Điền Trạch',
    category: 'tu_luc',
    isCoreSelfTriangle: false,
    categoryLabelVi: 'Tự Lực Cách (Ngã Cung — Gia Đạo & Tích Sản)',
    lifeOriginThemeVi: 'Gắn sâu với mái ấm gia đình, đất đai, nơi an cư và tích sản bền vững.',
    karmaDynamicsVi:
      'Lai Nhân Cung rơi vào Điền Trạch cho thấy chữ "An cư lạc nghiệp" là trục lõi: gia phong, bất động sản hoặc môi trường sống ảnh hưởng trực tiếp tới vận trình cả đời.',
    practicalGuidanceVi:
      'Chăm chút hòa khí gia đình, xây dựng nền tích sản an toàn và ưu tiên môi trường sống/làm việc vững chãi.',
  },
  phuc_duc: {
    palaceKey: 'phuc_duc',
    palaceName: 'Phúc Đức',
    category: 'tu_luc',
    isCoreSelfTriangle: false,
    categoryLabelVi: 'Tự Lực Cách (Ngã Cung — Tâm Thức & Gia Phong)',
    lifeOriginThemeVi: 'Gắn với đời sống tinh thần, tâm thức nội tại, giá trị sống và phúc ấm dòng họ.',
    karmaDynamicsVi:
      'Lai Nhân Cung tại Phúc Đức phản ánh vận mệnh vận hành theo trạng thái tâm lý và chiều sâu đạo lý: tâm càng sáng, biết tích đức và nuôi dưỡng trí tuệ thì vận càng mở.',
    practicalGuidanceVi:
      'Giữ đời sống tinh thần cân bằng, làm việc có giá trị nhân văn và nuôi dưỡng sự bình tĩnh trước mọi quyết định lớn.',
  },
  tat_ach: {
    palaceKey: 'tat_ach',
    palaceName: 'Tật Ách',
    category: 'tu_luc',
    isCoreSelfTriangle: false,
    categoryLabelVi: 'Tự Lực Cách (Ngã Cung — Thể Lực & Nội Tâm Sâu)',
    lifeOriginThemeVi: 'Gắn chặt với sức bền thể chất, năng lực tự phục hồi và sự rèn luyện kỷ luật bản thân.',
    karmaDynamicsVi:
      'Lai Nhân Cung tại Tật Ách nhấn mạnh "thân khỏe thì trí minh": công việc và bước ngoặt đời người gắn trực tiếp với sức chịu đựng thể lực, tâm lý và chuyên môn thực chiến.',
    practicalGuidanceVi:
      'Đặt sức khỏe, giấc ngủ và nhịp nghỉ ngơi làm nền tảng số một; rèn một kỹ năng chuyên sâu đòi hỏi độ tập trung cao.',
  },
  phu_mau: {
    palaceKey: 'phu_mau',
    palaceName: 'Phụ Mẫu',
    category: 'tha_luc',
    isCoreSelfTriangle: false,
    categoryLabelVi: 'Tha Lực / Nhân Duyên Cách (Tha Cung — Trưởng Bối & Quy Chuẩn)',
    lifeOriginThemeVi: 'Gắn duyên sâu với cha mẹ, thầy cô, cấp trên, tổ chức và hệ thống học vấn/pháp lý.',
    karmaDynamicsVi:
      'Lai Nhân Cung đóng tại Phụ Mẫu cho thấy xuất thân, nếp giáo dưỡng, cấp trên hoặc các cơ quan/quy chuẩn chính thống tạo ảnh hưởng mạnh đến hướng đi cuộc đời.',
    practicalGuidanceVi:
      'Tận dụng uy tín bằng cấp, giữ mối quan hệ chuẩn mực với bậc trưởng bối/lãnh đạo và luôn rõ ràng về văn bản pháp lý.',
  },
  huynh_de: {
    palaceKey: 'huynh_de',
    palaceName: 'Huynh Đệ',
    category: 'tha_luc',
    isCoreSelfTriangle: false,
    categoryLabelVi: 'Tha Lực / Nhân Duyên Cách (Tha Cung — Đồng Đội & Kho Tiền Mặt)',
    lifeOriginThemeVi: 'Gắn với anh chị em, cộng sự ngang hàng và năng lực quản trị dòng tiền mặt thực giữ.',
    karmaDynamicsVi:
      'Lai Nhân Cung tại Huynh Đệ cho thấy duyên hợp tác cùng đồng đội, anh em và kỷ luật giữ thanh khoản (Điền Tài chi khố) đóng vai trò quyết định thành bại.',
    practicalGuidanceVi:
      'Chọn cộng sự ngang hàng tin cậy, minh bạch quyền lợi và luôn giữ quỹ dự phòng tiền mặt vững chắc.',
  },
  phu_the: {
    palaceKey: 'phu_the',
    palaceName: 'Phu Thê',
    category: 'tha_luc',
    isCoreSelfTriangle: false,
    categoryLabelVi: 'Tha Lực / Nhân Duyên Cách (Tha Cung — Hôn Nhân & Đối Tác Đồng Hành)',
    lifeOriginThemeVi: 'Gắn nghiệp duyên sâu với người bạn đời, tình cảm lứa đôi và các mối hợp tác gắn bó.',
    karmaDynamicsVi:
      'Lai Nhân Cung tại Phu Thê cho thấy nhân duyên tình cảm và sự đồng hành của người phối ngẫu tác động trực tiếp đến tâm thế, lựa chọn và bước ngoặt sự nghiệp (đối cung Quan Lộc).',
    practicalGuidanceVi:
      'Chọn người đồng hành cùng hệ giá trị sống, nuôi dưỡng sự lắng nghe và giữ ranh giới hài hòa giữa tình cảm và sự nghiệp.',
  },
  tu_tuc: {
    palaceKey: 'tu_tuc',
    palaceName: 'Tử Tức',
    category: 'tha_luc',
    isCoreSelfTriangle: false,
    categoryLabelVi: 'Tha Lực / Nhân Duyên Cách (Tha Cung — Thế Hệ Sau & Hợp Tác Góp Vốn)',
    lifeOriginThemeVi: 'Gắn với con cái, học trò, thế hệ trẻ, các dự án sáng tạo và hợp tác góp vốn.',
    karmaDynamicsVi:
      'Lai Nhân Cung tại Tử Tức cho thấy duyên lớn với việc đào tạo, chăm lo thế hệ sau hoặc liên kết góp vốn/cộng tác cùng nhiều đối tác bên ngoài.',
    practicalGuidanceVi:
      'Chú trọng giáo dục, truyền nghề và luôn kiểm tra chặt điều khoản minh bạch khi góp vốn đầu tư chung.',
  },
  no_boc: {
    palaceKey: 'no_boc',
    palaceName: 'Nô Bộc',
    category: 'tha_luc',
    isCoreSelfTriangle: false,
    categoryLabelVi: 'Tha Lực / Nhân Duyên Cách (Tha Cung — Chúng Sinh, Bạn Bè & Khách Hàng)',
    lifeOriginThemeVi: 'Gắn sâu với mạng lưới bạn bè, đồng nghiệp, nhân sự và tệp khách hàng rộng lớn.',
    karmaDynamicsVi:
      'Lai Nhân Cung tại Nô Bộc phản ánh vận mệnh gắn với con người và cộng đồng: thành công lớn đến khi phục vụ tốt số đông, còn rủi ro cũng thường phát sinh từ việc chọn nhầm đối tác.',
    practicalGuidanceVi:
      'Xây dựng mạng lưới khách hàng/đồng đội chất lượng cao, sàng lọc kỹ người tin cậy và đặt quy chế hợp tác minh bạch.',
  },
  thien_di: {
    palaceKey: 'thien_di',
    palaceName: 'Thiên Di',
    category: 'tha_luc',
    isCoreSelfTriangle: false,
    categoryLabelVi: 'Tha Lực / Nhân Duyên Cách (Tha Cung — Ngoại Cảnh & Xã Hội Rộng)',
    lifeOriginThemeVi: 'Gắn với môi trường bên ngoài, cơ hội đi xa, giao thương và hình ảnh trước xã hội.',
    karmaDynamicsVi:
      'Lai Nhân Cung tại Thiên Di cho thấy đất dụng võ nằm ngoài vùng quen thuộc: càng chủ động bước ra xã hội, đi xa hoặc kết nối thị trường rộng thì càng dễ gặp quý nhân mở vận.',
    practicalGuidanceVi:
      'Mạnh dạn mở rộng tầm nhìn đối ngoại, rèn ngoại ngữ/kỹ năng giao tiếp quốc tế và giữ bản lĩnh vững khi hòa nhập môi trường mới.',
  },
};

export interface TuanTrietPalaceKbEntry {
  tuanOnly: string;
  trietOnly: string;
  dongCung: string;
}

export const TUAN_TRIET_PALACE_KB: Record<PalaceKey, TuanTrietPalaceKbEntry> = {
  menh: {
    tuanOnly:
      'Tuần tại Mệnh tạo lớp màng điều tiết bền bỉ cả đời: tính cách kín đáo, chín chậm nhưng chắc, giảm bớt xung động liều lĩnh và rất có lợi nếu Mệnh Vô Chính Diệu hoặc gặp sát tinh.',
    trietOnly:
      'Triệt tại Mệnh tác động rõ nhất trước tuổi 30: tuổi trẻ dễ đổi hướng học tập/nghề nghiệp, phải tự lập sớm và vượt qua giai đoạn chật vật ban đầu; sau 30 tuổi sức cản dịu dần, bản lĩnh cứng cáp hơn nhiều.',
    dongCung:
      'Tuần – Triệt đồng cung tại Mệnh khiến chặng khởi đầu nhiều thử thách và dễ rẽ sang con đường khác hẳn dự tính ban đầu; nhưng càng về sau càng giàu nội lực tự lập và bản lĩnh chịu áp lực rất cao.',
  },
  phu_mau: {
    tuanOnly:
      'Tuần tại Phụ Mẫu tạo khoảng cách nhất định về quan điểm thế hệ hoặc ít ở gần cha mẹ thường xuyên, giúp đương số hình thành thói quen tự chủ sớm.',
    trietOnly:
      'Triệt tại Phụ Mẫu nhắc tiền vận sớm rời vòng tay gia đình tự lập hoặc có giai đoạn thiếu đồng điệu với cha mẹ/cấp trên; cần cẩn trọng văn bản giấy tờ trong những năm đầu sự nghiệp.',
    dongCung:
      'Tuần – Triệt đồng cung tại Phụ Mẫu cho thấy đương số tự lực trưởng thành là chính, ít nhờ cậy nền tảng sẵn từ gia đình và cần minh bạch giấy tờ hành chính.',
  },
  phuc_duc: {
    tuanOnly:
      'Tuần tại Phúc Đức giúp nội tâm lắng lại, giảm bớt lo âu cực đoan nếu có sát tinh, nhưng cũng khiến đương số có xu hướng giữ nỗi niềm kín đáo ít bộc lộ.',
    trietOnly:
      'Triệt tại Phúc Đức dễ khiến tuổi trẻ hay trăn trở tinh thần, sống xa họ hàng hoặc khó cảm thấy trọn vẹn trước tuổi 30; sang trung vận tâm thế an tĩnh và thoáng đạt hơn hẳn.',
    dongCung:
      'Tuần – Triệt đồng cung tại Phúc Đức nhắc đương số chủ động xây đời sống tinh thần lành mạnh, tự tìm bình an nội tại thay vì kỳ vọng sự vỗ về từ ngoại cảnh.',
  },
  dien_trach: {
    tuanOnly:
      'Tuần tại Điền Trạch làm nhịp tích lũy nhà đất diễn ra chậm rãi, chắc chắn từng bước và giữ tài sản bền hơn là mua bán lướt sóng nhanh.',
    trietOnly:
      'Triệt tại Điền Trạch khiến trước tuổi 30 dễ thay đổi chỗ ở, ở thuê hoặc chưa ổn định nhà cửa ngay; sau tuổi 30 khả năng an cư và tự mua dựng tổ ấm sáng rõ hơn.',
    dongCung:
      'Tuần – Triệt đồng cung tại Điền Trạch cho thấy hành trình tạo dựng nhà cửa cần kiên trì và kiểm tra kỹ pháp lý bất động sản, đổi lại khi đã vượt qua giai đoạn đầu sẽ rất biết trân trọng tổ ấm.',
  },
  quan_loc: {
    tuanOnly:
      'Tuần tại Quan Lộc giữ nhịp sự nghiệp đi theo đường dài chậm mà chắc; không hợp đường tắt nóng vội mà phát triển bền nhờ chiều sâu chuyên môn.',
    trietOnly:
      'Triệt tại Quan Lộc thường tạo bước ngoặt đổi nghề, đổi môi trường hoặc thử thách khởi nghiệp ở tiền vận (trước ~30 tuổi); qua giai đoạn sàng lọc sẽ tìm đúng vị trí phát huy mạnh.',
    dongCung:
      'Tuần – Triệt đồng cung tại Quan Lộc phản ánh sự nghiệp tiền vận nhiều ngã rẽ, thậm chí làm nghề khác ngành học; càng bình tĩnh tích lũy năng lực thực chiến thì hậu vận càng vững.',
  },
  no_boc: {
    tuanOnly:
      'Tuần tại Nô Bộc thu gọn vòng bạn bè theo hướng ít mà tinh, giúp hạn chế bớt thị phi hoặc sự lợi dụng từ các mối quan hệ hời hợt.',
    trietOnly:
      'Triệt tại Nô Bộc cho thấy thời trẻ dễ gặp cảnh thay đổi cộng sự, ít được bạn bè hỗ trợ thực chất lúc khó khăn; cần thận trọng khi tin tưởng hoặc cho vay mượn.',
    dongCung:
      'Tuần – Triệt đồng cung tại Nô Bộc nhắc giữ nguyên tắc tự chủ trong công việc, chọn lọc đối tác thật kỹ và tách bạch tình cảm với quyền lợi tài chính.',
  },
  thien_di: {
    tuanOnly:
      'Tuần tại Thiên Di khiến khi ra xã hội ban đầu hơi dè dặt, chậm hòa nhập nhưng càng tiếp xúc lâu càng tạo được sự tin cậy và tránh va chạm ồn ào.',
    trietOnly:
      'Triệt tại Thiên Di tạo trở ngại hoặc cảm giác lạ lẫm khi đi xa, xuất hành ở tiền vận; cần chuẩn bị kỹ kế hoạch hậu cần khi công tác hay đổi môi trường sống.',
    dongCung:
      'Tuần – Triệt đồng cung tại Thiên Di cho thấy môi trường bên ngoài nhiều biến số ở giai đoạn đầu đời; nên xây nội lực vững trước khi vươn ra địa bàn mới.',
  },
  tat_ach: {
    tuanOnly:
      'Tuần tại Tật Ách có tác dụng tích cực là chặn bớt hung khí của sát tinh và giảm nhẹ mức độ tai họa bất ngờ, giúp cơ thể dễ tự điều chỉnh khi sống điều độ.',
    trietOnly:
      'Triệt tại Tật Ách giúp chặt giảm bớt sức công phá của bệnh tật/sát tinh ở tiền vận, song vẫn nhắc không chủ quan với các cơn mệt bất chợt do làm việc quá sức.',
    dongCung:
      'Tuần – Triệt đồng cung tại Tật Ách thường mang ý nghĩa giải ách, làm giảm nhẹ nguy cơ biến cố lớn; chỉ cần duy trì nhịp khám định kỳ và giải tỏa stress lành mạnh.',
  },
  tai_bach: {
    tuanOnly:
      'Tuần tại Tài Bạch tạo kiểu tích lũy chậm rãi, tiền vào có kiểm soát; nếu gặp sát tinh sẽ giúp ngăn hao tài ồ ạt nhưng nếu gặp tài tinh vượng thì tiền đến chậm hơn dự kiến.',
    trietOnly:
      'Triệt tại Tài Bạch khiến dòng tiền trước tuổi 30 dễ lên xuống thất thường, kiếm được nhưng hay có khoản chi bất ngờ; từ sau tuổi 30 kỷ luật giữ tiền tốt lên rõ rệt.',
    dongCung:
      'Tuần – Triệt đồng cung tại Tài Bạch nhắc tuyệt đối tránh đầu cơ mạo hiểm hay dùng đòn bẩy nợ lớn ở tiền vận; ưu tiên tích lũy từng bước chắc chắn sẽ bảo toàn được tài chính.',
  },
  tu_tuc: {
    tuanOnly:
      'Tuần tại Tử Tức khiến duyên con cái hoặc các dự án hợp tác chung đến theo nhịp chậm rãi, chín chắn; nhắc kiên nhẫn đồng hành thay vì áp đặt kỳ vọng.',
    trietOnly:
      'Triệt tại Tử Tức dễ tạo khoảng cách hoặc chậm nhịp ở giai đoạn đầu với chuyện con cái/đối tác góp vốn; khi hợp tác làm ăn chung cần hợp đồng rõ ràng từng điều khoản.',
    dongCung:
      'Tuần – Triệt đồng cung tại Tử Tức nhắc giữ tâm thế nhẹ nhàng, tránh hùn hạp vốn thiếu kiểm soát và vun đắp giao tiếp cởi mở với thế hệ trẻ.',
  },
  phu_the: {
    tuanOnly:
      'Tuần tại Phu Thê tạo xu hướng kết hôn muộn một chút hoặc cần thời gian tìm hiểu kỹ mới chín muồi; nhờ vậy tránh được quyết định bồng bột và giữ nền hôn nhân bền hơn.',
    trietOnly:
      'Triệt tại Phu Thê khiến chuyện tình cảm tiền vận dễ trải qua thử thách, chia xa hoặc hiểu lầm trước khi gặp đúng người phù hợp; kết hôn chín chắn giúp giảm hẳn sóng gió.',
    dongCung:
      'Tuần – Triệt đồng cung tại Phu Thê báo hiệu tình duyên buổi đầu nhiều trắc trở hoặc chậm duyên; càng biết lắng nghe, tôn trọng không gian riêng và chọn bạn đời chín chắn thì càng êm ấm.',
  },
  huynh_de: {
    tuanOnly:
      'Tuần tại Huynh Đệ cho thấy anh chị em có xu hướng sống tự lập riêng rẽ, ít phụ thuộc nhau; về mặt tài chính (Điền Tài chi khố), tiền mặt tích lũy chậm nhưng chắc.',
    trietOnly:
      'Triệt tại Huynh Đệ khiến giai đoạn đầu đời ít gần gũi anh em hoặc kho tiền mặt dự phòng dễ bị hụt bởi chi phí đột xuất; sau tuổi 30 khoản tích lũy ổn định dần.',
    dongCung:
      'Tuần – Triệt đồng cung tại Huynh Đệ nhắc giữ sự tôn trọng độc lập với anh em, hạn chế bảo lãnh tài chính và luôn duy trì một quỹ dự phòng cố định tách riêng.',
  },
};

export const MENH_CHU_KB: Record<string, { role: string; strength: string; watchout: string }> = {
  'Tham Lang': {
    role: 'chủ về khát vọng trải nghiệm, năng lực giao tế đa chiều và sự nhạy bén nắm bắt cơ hội đời sống',
    strength: 'linh hoạt, đa tài, dễ hòa nhập nhiều môi trường và biết tạo sức hút cá nhân',
    watchout: 'cần giữ định hướng tập trung để không phân tán sức lực vào quá nhiều sở thích cùng lúc',
  },
  'Cự Môn': {
    role: 'chủ về tư duy phân tích sắc bén, năng lực ngôn từ, phản biện và đào sâu bản chất vấn đề',
    strength: 'nhìn rõ chi tiết ẩn, giỏi nghiên cứu, tư vấn và xử lý bài toán phức tạp',
    watchout: 'nên rèn cách diễn đạt ôn hòa để tránh hiểu lầm hoặc tranh luận gay gắt không cần thiết',
  },
  'Lộc Tồn': {
    role: 'chủ về tính cẩn trọng, năng lực giữ gìn nguồn lực, tích lũy bền bỉ và sự tự chủ kinh tế',
    strength: 'biết tính toán an toàn, giữ chữ tín và tích cóp vững vàng theo thời gian',
    watchout: 'tránh quá khép kín hoặc dè dặt thái quá khiến bỏ lỡ cơ hội mở rộng hợp tác tốt',
  },
  'Văn Khúc': {
    role: 'chủ về sự tinh tế trong cảm thụ, tài ăn nói khéo léo, thẩm mỹ và khả năng ứng biến linh hoạt',
    strength: 'giàu trực giác, diễn đạt truyền cảm và dễ tạo thiện cảm trong giao tiếp',
    watchout: 'cần giữ lý trí vững vàng khi đứng trước quyết định quan trọng để tránh bị cảm xúc chi phối',
  },
  'Liêm Trinh': {
    role: 'chủ về nguyên tắc sống rõ ràng, lòng tự tôn, óc tổ chức và ý chí giữ chuẩn mực cá nhân',
    strength: 'cương nghị, có trách nhiệm cao và giỏi xử lý công việc đòi hỏi độ chuẩn xác',
    watchout: 'học cách mềm dẻo hơn dưới áp lực để không tự tạo căng thẳng với người xung quanh',
  },
  'Vũ Khúc': {
    role: 'chủ về tinh thần thực tế, kỷ luật hành động, sự quyết đoán và sức bền quản trị tài chính',
    strength: 'nói đi đôi với làm, kiên định theo đuổi mục tiêu đến cùng',
    watchout: 'bổ sung sự mềm mại và lắng nghe trong quan hệ gia đình, tình cảm',
  },
  'Phá Quân': {
    role: 'chủ về tinh thần tiên phong cải tổ, dám phá bỏ lối mòn cũ để mở ra không gian mới',
    strength: 'can đảm, sáng tạo đột phá và có sức bật mạnh trong hoàn cảnh thay đổi',
    watchout: 'luôn chuẩn bị phương án dự phòng an toàn trước khi thay đổi lớn để tránh hao sức',
  },
};

export const THAN_CHU_KB: Record<string, { role: string; lateLifeDirection: string }> = {
  'Linh Tinh': {
    role: 'chủ về nội lực bền bỉ âm thầm, sự nhạy bén phản ứng và khả năng chịu áp lực sâu ở hậu vận',
    lateLifeDirection: 'nửa đời sau càng bình tĩnh, tiết chế cảm xúc nóng nảy thì càng phát huy trí tuệ sắc sảo',
  },
  'Thiên Tướng': {
    role: 'chủ về phong thái chững chạc, chữ tín, tinh thần công minh và vai trò điều phối đáng tin cậy',
    lateLifeDirection: 'hậu vận vững lên nhờ uy tín cá nhân, sự trung thực và vai trò cầu nối trong tập thể',
  },
  'Thiên Lương': {
    role: 'chủ về chiều sâu đạo lý, tinh thần che chở, kinh nghiệm cố vấn và khả năng hóa giải sóng gió',
    lateLifeDirection: 'càng có tuổi càng sáng tỏ kinh nghiệm sống, dễ trở thành chỗ dựa tinh thần cho gia đình và cộng sự',
  },
  'Thiên Đồng': {
    role: 'chủ về tâm hồn khoan hòa, yêu sự bình yên, biết tận hưởng giá trị tinh thần và thích nghi nhẹ nhàng',
    lateLifeDirection: 'hậu vận hướng tới đời sống hài hòa, cân bằng giữa công việc vừa sức và niềm vui tinh thần',
  },
  'Văn Xương': {
    role: 'chủ về tư duy mạch lạc, học thuật, văn bản chuẩn mực và sự tôn trọng tri thức dài hạn',
    lateLifeDirection: 'nửa đời sau phát triển bền vững qua tri thức, giảng dạy, viết lách hoặc chuyên môn tinh sâu',
  },
  'Thiên Cơ': {
    role: 'chủ về trí tuệ linh hoạt, khả năng hoạch định chiến lược và đổi mới không ngừng theo thời đại',
    lateLifeDirection: 'hậu vận giữ được sự minh mẫn, luôn cập nhật cái mới và xoay chuyển tình thế khéo léo',
  },
};

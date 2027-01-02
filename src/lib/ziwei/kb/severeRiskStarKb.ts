/**
 * Candid Severe Shadow, Activation Condition & Defensive Protocol Knowledge Base
 * for:
 * - 6 Lục Sát Tinh (Kình Dương, Đà La, Địa Không, Địa Kiếp, Hỏa Tinh, Linh Tinh)
 * - Hóa Kỵ
 * - 19 Hung / Bại Tinh (Thiên Hình, Bạch Hổ, Tang Môn, Kiếp Sát, Lưu Hà, Thiên Không,
 *   Phá Toái, Quan Phù, Đại Hao, Tiểu Hao, Cô Thần, Quả Tú, Thiên Khốc, Thiên Hư,
 *   Phục Binh, Bệnh Phù, Tử Phù, Thiên La, Địa Võng)
 * - 14 Chính Tinh at Hãm địa
 *
 * Every entry MUST state the unvarnished worst-case risk (no whitewashing / no silver-lining spin),
 * exact activation condition vs mitigation condition, and concrete survival/asset-defense protocol.
 */

export interface SevereStarRiskRecord {
  starName: string;
  group: 'luc_sat' | 'hoa_ky' | 'bai_hung_tinh' | 'chinh_tinh_ham';
  /** Plain, candid worst-case destructive reality when Hãm or clustered with malefics */
  severeShadowAndRisk: string;
  /** Exact boundary between moderate manageable pressure vs severe calamity activation */
  activationCondition: string;
  /** Concrete survival, safety, legal or capital-preservation protocol (never hollow clichés) */
  defensiveProtocol: string;
}

export const SEVERE_RISK_STAR_KB: Readonly<Record<string, SevereStarRiskRecord>> = {
  /* ==================== 1. LỤC SÁT TINH (6) ==================== */
  'Kình Dương': {
    starName: 'Kình Dương',
    group: 'luc_sat',
    severeShadowAndRisk:
      'Sát khí hành Kim cực sắc (Dương Nhẫn), chủ thương tích đổ máu, tai nạn giao thông va đập mạnh, phẫu thuật cấp cứu, xung đột bạo lực, tranh chấp kiện tụng gay gắt và phá tan thành quả trong phút nóng nảy.',
    activationCondition:
      'Đắc địa tại Tứ Mộ (Thìn Tuất Sửu Mùi) có cát tinh/Tuần–Triệt chế hóa thì nghiêng về áp lực cạnh tranh quyết liệt. Khi Hãm địa (Tý Ngọ Mão Dậu) hoặc hội Thiên Hình, Bạch Hổ, Kiếp Sát, Hóa Kỵ, Lưu Kình thì bùng phát thành tai họa va chạm, dao kéo hoặc tranh chấp nặng.',
    defensiveProtocol:
      'Tuyệt đối tránh lái xe tốc độ cao, tránh xô xát đôi co ngoài đường và không tự xử lý máy móc sắc nhọn lúc mệt mỏi; mọi tranh chấp lợi ích phải đưa về văn bản pháp lý thay vì đối đầu trực diện.',
  },
  'Đà La': {
    starName: 'Đà La',
    group: 'luc_sat',
    severeShadowAndRisk:
      'Sát tinh hành Kim mang tính ngấm ngầm, chủ tai họa kéo dài dai dẳng, mắc kẹt nợ xấu, bị chơi xấu sau lưng, bệnh mạn tính/u cục khó chữa dứt hoặc tai nạn vấp ngã, gãy xương từ sự chủ quan kéo dài.',
    activationCondition:
      'Đắc địa Tứ Mộ có cứu giải chỉ gây chậm tiến độ, trắc trở ban đầu. Khi Hãm địa (Dần Thân Tỵ Hợi) hội Hóa Kỵ, Phục Binh, Bệnh Phù, Lưu Đà dễ biến thành bế tắc dây dưa, hao kiệt vốn liếng hoặc bệnh âm ỉ chuyển nặng.',
    defensiveProtocol:
      'Cắt lỗ dứt khoát thay vì cố gỡ khi đầu tư sai hướng; không để dây dưa hồ sơ pháp lý hay triệu chứng cơ thể bất thường quá 2 tuần mà không kiểm tra chuyên khoa.',
  },
  'Địa Không': {
    starName: 'Địa Không',
    group: 'luc_sat',
    severeShadowAndRisk:
      'Đại sát tinh chủ phá tán cực nhanh và khoảng trống sụp đổ đột ngột: có thể làm mất sạch tài sản, trắng tay sự nghiệp gây dựng nhiều năm chỉ sau một biến cố bất ngờ, đổ vỡ niềm tin hoặc gặp tai họa khó lường từ trên trời rơi xuống.',
    activationCondition:
      'Chỉ bớt dữ khi Đắc địa Tứ Sinh (Dần Thân Tỵ Hợi) đi cùng Chính tinh Miếu sáng và phúc tinh cứu giải dày. Khi Hãm địa hoặc đi cùng Địa Kiếp, Đại Hao, Hóa Kỵ, đất Tuyệt/Tử là thế bạo phát bạo tàn, dễ sụp đổ toàn diện nếu đánh cược lớn.',
    defensiveProtocol:
      'Cấm tuyệt đối vay đòn bẩy tài chính, cấm tất tay (all-in) vào đầu cơ hay kinh doanh rủi ro cao; khóa tối thiểu 40–50% tài sản vào kênh thanh khoản an toàn tách biệt hoàn toàn khỏi nguồn vốn làm ăn.',
  },
  'Địa Kiếp': {
    starName: 'Địa Kiếp',
    group: 'luc_sat',
    severeShadowAndRisk:
      'Sát tinh cướp phá trực diện, chủ bị cướp đoạt thành quả, lừa đảo trắng tay, vỡ nợ dây chuyền, phá sản đột ngột hoặc gặp tai nạn bất ngờ, sự cố gây tổn hại nghiêm trọng thân thể và vật chất.',
    activationCondition:
      'Khi đồng cung/giáp cung với Địa Không (Mệnh Không Thân Kiếp hoặc Không Kiếp giáp Tài/Mệnh) kèm Song Hao, Hóa Kỵ, Kình Đà hoặc gặp năm Lưu Kỵ kích hoạt sẽ dễ xảy ra tổn thất nặng nề không kịp trở tay.',
    defensiveProtocol:
      'Không đứng tên vay hộ, bảo lãnh hay góp vốn theo lời hứa miệng; thiết lập giới hạn cắt lỗ cứng và bảo hiểm tai nạn/tài sản đầy đủ trước khi bước vào các năm hạn có Không Kiếp hội Lưu Sát.',
  },
  'Hỏa Tinh': {
    starName: 'Hỏa Tinh',
    group: 'luc_sat',
    severeShadowAndRisk:
      'Sát tinh bạo phát hành Hỏa, chủ hỏa hoạn, cháy nổ, tai nạn điện/nhiệt, bộc phát bệnh cấp tính (tim mạch, huyết áp, đột quỵ, viêm cấp), xung đột bốc đồng dẫn tới đổ vỡ hôn nhân hoặc phá hỏng dự án chỉ trong tích tắc.',
    activationCondition:
      'Đắc địa (Dần Mão Tỵ Ngọ) gặp Tham Lang Miếu mới hóa thành thế bùng nổ có kiểm soát. Khi Hãm địa hoặc hội Linh Tinh, Liêm/Phá/Thất Sát hãm, Hóa Kỵ, Kình Dương dễ bùng phát thành sự cố cháy nổ, chấn thương hoặc tai biến đột ngột.',
    defensiveProtocol:
      'Kiểm tra nghiêm ngặt an toàn điện, gas, phương tiện nhiệt; tuyệt đối không ra quyết định tài chính hay tranh cãi lúc đang nóng giận; kiểm soát huyết áp và tránh làm việc kiệt sức kéo dài.',
  },
  'Linh Tinh': {
    starName: 'Linh Tinh',
    group: 'luc_sat',
    severeShadowAndRisk:
      'Ám hỏa sát tinh mang tính âm ỉ rồi nổ bất ngờ: chủ tai họa đột xuất khó phòng, sốc tâm lý nặng, suy nhược thần kinh, tim mạch cấp tính, bỏng/sự cố điện hoặc mâu thuẫn dồn nén bùng nổ gây rạn nứt không thể hàn gắn.',
    activationCondition:
      'Đắc địa tại Dần Mão Tỵ Ngọ thì áp lực phần nào tập trung hơn. Khi Hãm địa kết hợp Hỏa Tinh, Địa Không, Địa Kiếp, Hóa Kỵ, Tang Môn hoặc Lưu Sát trong năm hạn dễ kích phát khủng hoảng đột ngột về sức khỏe tinh thần/tim mạch hoặc tai nạn bất ngờ.',
    defensiveProtocol:
      'Không nén căng thẳng kéo dài; theo dõi sát các dấu hiệu tim mạch – thần kinh, kiểm soát an toàn lửa điện nơi ở và tránh tham gia môi trường mạo hiểm trong các năm hạn có Linh Tinh hội Kỵ.',
  },

  /* ==================== 2. HÓA KỴ ==================== */
  'Hóa Kỵ': {
    starName: 'Hóa Kỵ',
    group: 'hoa_ky',
    severeShadowAndRisk:
      'Ám tinh chủ nghẽn tắc, thị phi, phản bội, sai lầm quyết định chí mạng, mất tiền vì tin nhầm người, kiện tụng tranh chấp và biến chứng bệnh tật khó lường; khi trùng phùng nhiều tầng Kỵ cực dễ gây đổ vỡ hoặc tai họa nặng.',
    activationCondition:
      'Đắc địa tại Tứ Mộ (Thìn Tuất Sửu Mùi) và Tý Hợi có Hóa Khoa/Thiên Phủ Miếu cứu giải thì áp lực ở mức cảnh tỉnh. Khi Hãm địa, hội Kình Đà, Không Kiếp, Thiên Hình, Liêm Trinh hãm hoặc gặp Lưu Hóa Kỵ tạo Song Kỵ/Tam Kỵ thì rủi ro phá tài, kiện cáo hoặc tai nạn tăng vọt.',
    defensiveProtocol:
      'Mọi hợp đồng, giao dịch tiền bạc và cam kết phải rà soát pháp lý độc lập hai lần; trong năm hạn Kỵ trùng phùng tuyệt đối thủ thế, không mở rộng đầu tư, không bảo lãnh và tránh phát ngôn gây thù chuốc oán.',
  },

  /* ==================== 3. BẠI TINH & HUNG TINH TRỌNG YẾU (19) ==================== */
  'Thiên Hình': {
    starName: 'Thiên Hình',
    group: 'bai_hung_tinh',
    severeShadowAndRisk:
      'Hình sát tinh chủ dao kéo phẫu thuật, tai nạn cắt rách/gãy xương, kỷ luật nghiêm khắc, án phạt hành chính hoặc vướng vòng kiện tụng, tranh chấp pháp lý nặng nếu làm sai quy chuẩn.',
    activationCondition:
      'Đắc địa (Dần Mão Thân Dậu) hợp ngành y/pháp chế khi có cát tinh. Khi Hãm địa hoặc hội Kình Dương, Bạch Hổ, Quan Phù, Liêm Trinh Hóa Kỵ thì nguy cơ đổ máu, phẫu thuật khẩn hoặc dính án pháp lý rất cao.',
    defensiveProtocol:
      'Tuân thủ tuyệt đối pháp luật, thuế, hợp đồng và quy định an toàn lao động/giao thông; khám tầm soát định kỳ để xử lý sớm thay vì để biến chứng phải mổ cấp cứu.',
  },
  'Bạch Hổ': {
    starName: 'Bạch Hổ',
    group: 'bai_hung_tinh',
    severeShadowAndRisk:
      'Hung tinh chủ huyết quang (đổ máu), tai nạn giao thông, phẫu thuật, tang chế, kiện tụng công đường và áp lực tâm lý nặng nề; khi gặp hình sát hoặc lưu tinh trùng phùng dễ kích hoạt tai nạn thân thể nghiêm trọng.',
    activationCondition:
      'Hãm địa kết hợp Tang Môn, Kình Dương, Thiên Hình, Kiếp Sát, Hóa Kỵ hoặc Lưu Bạch Hổ hội trục Mệnh – Tật – Di là tín hiệu cảnh báo đỏ về tai nạn đổ máu hoặc kiện tụng.',
    defensiveProtocol:
      'Cẩn trọng tối đa khi tham gia giao thông đường dài, máy móc nặng và thể thao va chạm; kiểm tra chỉ số huyết học/tim mạch định kỳ và không dính vào tranh chấp có yếu tố công quyền.',
  },
  'Tang Môn': {
    starName: 'Tang Môn',
    group: 'bai_hung_tinh',
    severeShadowAndRisk:
      'Bại tinh chủ biến cố đau buồn trong gia đạo, suy sụp tinh thần, tổn thất nặng về người thân/sức khỏe hoặc đổ vỡ khiến hao kiệt sinh khí; khi gặp hạn trùng phùng nguy cơ tang chế hoặc biến cố lớn tăng mạnh.',
    activationCondition:
      'Hãm địa hội Bạch Hổ, Thiên Khốc, Thiên Hư, Bệnh Phù, Hóa Kỵ hoặc Song Tang Hổ ở trục Mệnh – Phụ Mẫu – Tật Ách – Phúc Đức dễ phát sinh chuyện buồn lớn hoặc suy kiệt thể chất.',
    defensiveProtocol:
      'Chủ động tầm soát sức khỏe cho bản thân và cha mẹ lớn tuổi; không đi một mình tới khu vực hẻo lánh nguy hiểm và giữ kết nối nâng đỡ tinh thần khi gia đạo có biến động.',
  },
  'Kiếp Sát': {
    starName: 'Kiếp Sát',
    group: 'bai_hung_tinh',
    severeShadowAndRisk:
      'Sát tinh tai biến bất ngờ, chủ bị cướp giật, trộm cắp tài sản, bị tấn công bất ngờ, tai nạn đột ngột trên đường hoặc tổn thương cơ thể cấp tính không báo trước.',
    activationCondition:
      'Hội Lưu Hà, Kình Dương, Bạch Hổ, Thiên Hình, Địa Kiếp tại Mệnh – Tật Ách – Thiên Di hoặc gặp Lưu Kiếp Sát kích hoạt là dấu hiệu rủi ro an toàn thân thể và di chuyển rất cao.',
    defensiveProtocol:
      'Tránh di chuyển đêm khuya ở nơi vắng vẻ, không mang nhiều tài sản/tiền mặt phô trương, kiểm tra kỹ an toàn phương tiện và tránh các khu vực sông nước/địa hình hiểm trở.',
  },
  'Lưu Hà': {
    starName: 'Lưu Hà',
    group: 'bai_hung_tinh',
    severeShadowAndRisk:
      'Hung tinh chủ tai nạn sông nước, đuối nước, trơn trượt đường ướt, xuất huyết/biến chứng sản khoa hoặc tai nạn bất ngờ khi đi xa qua vùng thủy đạo.',
    activationCondition:
      'Gặp Kiếp Sát, Kình Dương, Bạch Hổ, Hóa Kỵ hoặc Sát tinh tại Thiên Di / Tật Ách / Mệnh khiến rủi ro tai nạn sông nước, di chuyển xa và xuất huyết tăng cao rõ rệt.',
    defensiveProtocol:
      'Tuyệt đối tránh bơi lội nơi nước sâu/sông biển khi thời tiết xấu, không chủ quan khi lái xe dưới mưa lớn; phụ nữ mang thai/người có tiền sử xuất huyết cần theo dõi y khoa sát sao.',
  },
  'Thiên Không': {
    starName: 'Thiên Không',
    group: 'bai_hung_tinh',
    severeShadowAndRisk:
      'Bại tinh chủ ảo vọng, mưu sự bất thành, tiền bạc và danh vọng dễ hóa thành mây khói ("bán thiên chiết sí" — gãy cánh giữa trời) khi đi cùng sao đào hoa hoặc sát tinh.',
    activationCondition:
      'Hội Địa Không, Địa Kiếp, Đại Hao, Hóa Kỵ tại Mệnh – Tài – Quan khiến các kế hoạch bành trướng thiếu nền tảng dễ sụp đổ đột ngột, mất sạch thành quả.',
    defensiveProtocol:
      'Tuyệt đối không chạy theo các mô hình làm giàu nhanh, dự án bánh vẽ hay đầu cơ ảo; chỉ triển khai kế hoạch có dòng tiền thực và tài sản bảo đảm rõ ràng.',
  },
  'Phá Toái': {
    starName: 'Phá Toái',
    group: 'bai_hung_tinh',
    severeShadowAndRisk:
      'Bại tinh chủ vỡ vụn, hỏng việc vào phút chót, rạn nứt quan hệ, hư hại tài sản/phương tiện và dễ gặp tổn thương vùng đầu – cổ – họng khi hội sát tinh.',
    activationCondition:
      'Đi cùng Địa Không, Địa Kiếp, Kình Dương, Hóa Kỵ hoặc Phá Quân hãm dễ làm vỡ kế hoạch lớn, hỏng hợp đồng sát giờ ký hoặc va chạm làm hư hại nặng.',
    defensiveProtocol:
      'Luôn chuẩn bị phương án dự phòng B, kiểm tra kỹ hợp đồng và kỹ thuật trước giờ chốt; tránh liều lĩnh đặt toàn bộ danh dự/tiền bạc vào một thương vụ duy nhất.',
  },
  'Quan Phù': {
    starName: 'Quan Phù',
    group: 'bai_hung_tinh',
    severeShadowAndRisk:
      'Hung tinh chủ kiện tụng, tranh chấp pháp lý, thanh kiểm tra gắt gao, thị phi công đường và phạt nặng nếu sai sót hồ sơ hoặc vi phạm quy chế.',
    activationCondition:
      'Hội Liêm Trinh (H), Hóa Kỵ, Bạch Hổ, Thiên Hình, Kình Dương hoặc Song Quan Phù năm hạn là cảnh báo mạnh về nguy cơ tranh chấp tòa án, kiện tụng hợp đồng hoặc kỷ luật nặng.',
    defensiveProtocol:
      'Chuẩn hóa 100% chứng từ, thuế, hóa đơn và hợp đồng có luật sư/chuyên gia thẩm định; tuyệt đối không làm tắt quy trình hay đứng tên giùm hồ sơ pháp lý.',
  },
  'Đại Hao': {
    starName: 'Đại Hao',
    group: 'bai_hung_tinh',
    severeShadowAndRisk:
      'Bại tinh hao tán lớn: chủ thất thoát tiền bạc quy mô lớn, thua lỗ đầu tư nặng, vỡ kế hoạch tài chính, phải bán tháo tài sản để bù lỗ hoặc chi phí cấp cứu/sự cố khổng lồ.',
    activationCondition:
      'Hội Địa Không, Địa Kiếp, Tiểu Hao (Song Hao), Hóa Kỵ, Phá Quân/Tham Lang hãm tại Tài – Điền – Mệnh khiến dòng tiền rò rỉ cực nhanh, nguy cơ cạn kiệt vốn hoặc vỡ nợ rất cao.',
    defensiveProtocol:
      'Khóa chặt hạn mức chi tiêu và tuyệt đối không vay nợ đầu cơ; chuyển phần lớn thặng dư sang tài sản phòng thủ khó rút bốc đồng và thiết lập quỹ khẩn cấp tối thiểu 12 tháng.',
  },
  'Tiểu Hao': {
    starName: 'Tiểu Hao',
    group: 'bai_hung_tinh',
    severeShadowAndRisk:
      'Bại tinh chủ rò rỉ tiền bạc liên tục, hao hụt tích lũy nhỏ nhưng dai dẳng, gặp chuyện vặt tốn kém hoặc bị ăn mòn vốn nếu đi kèm song hao, sát tinh nặng và khí kỵ.',
    activationCondition:
      'Khi hội Đại Hao (Song Hao), Không Kiếp, Hóa Kỵ tại Tài Bạch/Điền Trạch/Huynh Đệ làm kho tiền mặt thủng đáy, tích lũy nhiều năm không giữ được.',
    defensiveProtocol:
      'Kiểm toán chi tiêu hằng tháng, cắt bỏ toàn bộ khoản rò rỉ và không cho vay cảm tính hay tham gia các khoản góp vốn nhỏ thiếu minh bạch.',
  },
  'Cô Thần': {
    starName: 'Cô Thần',
    group: 'bai_hung_tinh',
    severeShadowAndRisk:
      'Hung tinh chủ cô độc, lạnh nhạt, tự thu mình cực đoan, chia ly người thân và khoảng cách không thể lấp đầy trong hôn nhân hoặc gia đạo.',
    activationCondition:
      'Đóng tại Phu Thê, Mệnh hoặc Phúc Đức cùng Quả Tú, Thiên Hình, Không Kiếp, Hóa Kỵ, Vũ Khúc/Phá Quân hãm dễ dẫn đến đổ vỡ hôn nhân, ly thân hoặc sống cô độc kéo dài.',
    defensiveProtocol:
      'Không tự cô lập hay giữ im lặng lạnh lùng khi mâu thuẫn; chủ động thiết lập nguyên tắc đối thoại thẳng thắn và giữ sự tôn trọng ranh giới cảm xúc đôi bên.',
  },
  'Quả Tú': {
    starName: 'Quả Tú',
    group: 'bai_hung_tinh',
    severeShadowAndRisk:
      'Hung tinh chủ trống trải, chia cách, hôn nhân nguội lạnh hoặc gánh nặng cô đơn hậu vận, dễ gây cảm giác bị bỏ rơi và đứt gãy gắn kết gia đình.',
    activationCondition:
      'Hội Cô Thần, Không Kiếp, Thiên Hình, Hóa Kỵ tại Phu Thê hoặc Điền Trạch khiến gia đạo nguội lạnh, dễ rạn nứt sâu và ly tán.',
    defensiveProtocol:
      'Xây dựng cam kết chia sẻ trách nhiệm cụ thể trong hôn nhân, tránh lấy công việc làm lý do tách rời đời sống gia đình và chủ động tìm hỗ trợ tư vấn sớm khi rạn nứt kéo dài.',
  },
  'Thiên Khốc': {
    starName: 'Thiên Khốc',
    group: 'bai_hung_tinh',
    severeShadowAndRisk:
      'Bại tinh chủ ưu sầu, tang thương, bi quan trầm cảm, suy sụp tinh thần sau thất bại và các vấn đề đường hô hấp/phế khí suy giảm.',
    activationCondition:
      'Hãm địa hội Thiên Hư, Tang Môn, Bạch Hổ, Hóa Kỵ hoặc Song Khốc năm hạn dễ đẩy tâm lý rơi vào bế tắc, mất phương hướng hoặc gặp chuyện buồn nặng trong gia đình.',
    defensiveProtocol:
      'Không tự chịu đựng khủng hoảng một mình; kiểm soát sức khỏe tâm thần, khám chuyên khoa khi mất ngủ/trầm cảm kéo dài và tuyệt đối không ra quyết định tài chính lúc tâm lý bất ổn.',
  },
  'Thiên Hư': {
    starName: 'Thiên Hư',
    group: 'bai_hung_tinh',
    severeShadowAndRisk:
      'Bại tinh chủ hư hao, rỗng tuếch bên trong, suy nhược thể lực, dự án có tiếng mà không có miếng hoặc thất bại vì đánh giá sai thực lực.',
    activationCondition:
      'Hãm địa hội Thiên Khốc, Địa Không, Đại Hao, Hóa Kỵ tạo nguy cơ phá sản ngầm, mất sức đề kháng hoặc suy kiệt năng lượng kéo dài.',
    defensiveProtocol:
      'Đánh giá tài chính và sức khỏe bằng số liệu thực tế thay vì cảm giác chủ quan; ưu tiên nghỉ ngơi phục hồi thể lực và cắt gọn các dự án lỗ kéo dài.',
  },
  'Phục Binh': {
    starName: 'Phục Binh',
    group: 'bai_hung_tinh',
    severeShadowAndRisk:
      'Ám tinh chủ tiểu nhân hãm hại sau lưng, lừa đảo gài bẫy, bị đâm sau lưng trong hợp tác/tình cảm hoặc tai họa phục kích bất ngờ khó lường.',
    activationCondition:
      'Hội Hóa Kỵ, Đà La, Địa Kiếp, Thiên Hình, Quan Phù tại Nô Bộc – Tài Bạch – Phu Thê – Mệnh khiến nguy cơ bị lừa tiền, phản bội hoặc gài bẫy pháp lý rất cao.',
    defensiveProtocol:
      'Tuyệt đối không tin lời hứa không giấy tờ, không giao toàn quyền tài khoản/con dấu cho người khác và luôn kiểm tra chéo thông tin từ nhiều nguồn độc lập.',
  },
  'Bệnh Phù': {
    starName: 'Bệnh Phù',
    group: 'bai_hung_tinh',
    severeShadowAndRisk:
      'Bại tinh chủ bệnh tật kéo dài, suy giảm miễn dịch, cơ thể dễ mắc bệnh mạn tính hoặc tái phát bệnh cũ nặng hơn khi lao lực.',
    activationCondition:
      'Đóng tại Tật Ách hoặc Mệnh gặp Sát tinh (Kình Đà, Không Kiếp, Hỏa Linh, Hóa Kỵ) trên đất Bệnh/Tử/Tuyệt cảnh báo nguy cơ bệnh chuyển nặng đột xuất hoặc nhập viện điều trị dài ngày.',
    defensiveProtocol:
      'Khám tầm soát toàn diện định kỳ 6 tháng/lần, tuân thủ điều trị y khoa dứt điểm các bệnh nền và tuyệt đối không thức khuya hay bỏ qua triệu chứng cảnh báo sớm.',
  },
  'Tử Phù': {
    starName: 'Tử Phù',
    group: 'bai_hung_tinh',
    severeShadowAndRisk:
      'Hung tinh chủ bế tắc, đình trệ nặng, suy kiệt sinh lực, hao tổn bất ngờ và các vụ việc liên quan đến mất mát, chia ly hoặc rủi ro pháp lý – tang chế.',
    activationCondition:
      'Hội Sát tinh nặng (Không Kiếp, Kình Đà, Tang Hổ, Hóa Kỵ) trên đất Tử/Tuyệt làm tăng rủi ro suy sụp sức khỏe, đổ vỡ kế hoạch hoặc biến cố bất ngờ.',
    defensiveProtocol:
      'Thu gọn quy mô rủi ro trong các năm hạn có Tử Phù hội sát tinh; ưu tiên bảo toàn vốn, chăm sóc sức khỏe và kiểm tra kỹ thủ tục pháp lý trước mọi bước đi.',
  },
  'Thiên La': {
    starName: 'Thiên La',
    group: 'bai_hung_tinh',
    severeShadowAndRisk:
      'Lưới trời giam hãm tại cung Thìn: chủ bế tắc vòng vây, kẹt pháp lý, tai họa khó thoát hoặc áp lực dồn nén kéo dài không lối mở nếu không chủ động phá bẫy sớm.',
    activationCondition:
      'Khi cung Thìn tụ Sát tinh (Kình Đà, Không Kiếp, Hỏa Linh), Thiên Hình, Hóa Kỵ hoặc bước vào Đại/Tiểu hạn tại Thiên La gặp Lưu Sát dễ vướng rắc rối pháp luật, tai nạn hoặc kẹt nợ nặng.',
    defensiveProtocol:
      'Giữ minh bạch tuyệt đối pháp lý và tài chính trước khi bước vào hạn Thìn; tuyệt đối không đi đường tắt, không dính vào vùng xám pháp luật và tránh tranh chấp đối đầu.',
  },
  'Địa Võng': {
    starName: 'Địa Võng',
    group: 'bai_hung_tinh',
    severeShadowAndRisk:
      'Lưới đất ràng buộc tại cung Tuất: chủ mắc bẫy tình cảm – tài chính – pháp lý, vướng kiện tụng, bị bao vây cô lập hoặc tai họa dồn tới từ nhiều phía cùng lúc.',
    activationCondition:
      'Khi cung Tuất hội Sát tinh, Hóa Kỵ, Thiên Hình, Quan Phù hoặc Đại/Tiểu hạn đi vào Địa Võng gặp Lưu Kỵ/Lưu Sát thì rủi ro vỡ nợ, kiện cáo hoặc sự cố nghiêm trọng tăng rất mạnh.',
    defensiveProtocol:
      'Trước khi vào hạn Tuất phải tất toán nợ rủi ro, rút khỏi hợp tác mập mờ và thiết lập ranh giới an toàn chặt chẽ về pháp lý lẫn di chuyển.',
  },

  /* ==================== 4. 14 CHÍNH TINH Ở TRẠNG THÁI HÃM ĐỊA ==================== */
  'Tử Vi': {
    starName: 'Tử Vi',
    group: 'chinh_tinh_ham',
    severeShadowAndRisk:
      'Tử Vi lạc hãm/bình yếu mà cô quân (thiếu tả hữu trợ tinh và cát tinh phò tá) lại gặp sát tinh và khí kỵ vây phá biến thành độc đoán, bảo thủ, đánh giá sai thực lực, dễ mất uy tín và sụp đổ quyền lực.',
    activationCondition:
      'Xấu nặng khi không có Tả Phụ – Hữu Bật phò tá mà bị Không Kiếp, Kình Đà, Hóa Kỵ vây phá ("tại dã cô quân").',
    defensiveProtocol:
      'Tuyệt đối tránh độc đoán tự quyết các thương vụ lớn; buộc phải có hội đồng phản biện độc lập và kiểm toán minh bạch trước khi ký kết.',
  },
  'Thiên Cơ': {
    starName: 'Thiên Cơ',
    group: 'chinh_tinh_ham',
    severeShadowAndRisk:
      'Thiên Cơ Hãm địa chủ tính toán sai lầm, mưu sâu nhưng rối trí, đứng núi này trông núi nọ dẫn tới phá vỡ nền tảng; khi gặp khí kỵ và sát tinh tụ phá dễ suy nhược thần kinh nặng hoặc tai nạn xe cộ/chấn thương tay chân.',
    activationCondition:
      'Đặc biệt nguy hiểm khi Thiên Cơ Hãm (Sửu, Mùi) hóa Kỵ hoặc hội Không Kiếp, Hỏa Linh, Kình Dương ở trục Mệnh – Tật – Di.',
    defensiveProtocol:
      'Cấm đầu cơ lướt sóng hay thay đổi chiến lược liên tục; chú ý an toàn lái xe tuyệt đối và kiểm soát tình trạng mất ngủ, rối loạn lo âu.',
  },
  'Thái Dương': {
    starName: 'Thái Dương',
    group: 'chinh_tinh_ham',
    severeShadowAndRisk:
      'Thái Dương Hãm địa (phản bối: Tý, Sửu, Dậu, Tuất, Hợi) chủ lao lực kiệt quệ, danh lợi hư ảo, tổn thương nặng mắt/tim mạch/huyết áp hoặc tai họa công danh, kiện cáo nếu hóa Kỵ gặp sát tinh.',
    activationCondition:
      'Xấu nặng khi Thái Dương Hãm gặp Hóa Kỵ, Kình Đà, Không Kiếp, Hỏa Linh mà thiếu Thiên Lương/Thái Âm sáng hoặc Tuần/Triệt cứu giải.',
    defensiveProtocol:
      'Không ôm đồm gánh vác vượt sức hay đứng tên chịu trách nhiệm pháp lý thay người khác; tầm soát định kỳ tim mạch, huyết áp và thị lực.',
  },
  'Vũ Khúc': {
    starName: 'Vũ Khúc',
    group: 'chinh_tinh_ham',
    severeShadowAndRisk:
      'Vũ Khúc Hãm địa (Mão, Dậu) đặc biệt khi mang khí kỵ hội sát hao tinh là đại hung tượng về vỡ nợ, phá sản, tranh chấp tiền bạc gay gắt, cô độc đổ vỡ hôn nhân hoặc tai nạn kim khí/phẫu thuật.',
    activationCondition:
      'Bùng phát dữ dội nhất ở tổ hợp Vũ Khúc Hóa Kỵ + Phá/Tham + Không Kiếp/Kình Đà tại Tài Bạch, Mệnh, Phu Thê hoặc Tật Ách.',
    defensiveProtocol:
      'Giữ kỷ luật dòng tiền tuyệt đối, không vay vốn mạo hiểm hay bảo lãnh nợ; trong hôn nhân tránh cứng nhắc áp đặt và giữ an toàn tuyệt đối với kim khí/giao thông.',
  },
  'Thiên Đồng': {
    starName: 'Thiên Đồng',
    group: 'chinh_tinh_ham',
    severeShadowAndRisk:
      'Thiên Đồng Hãm địa (Sửu, Thìn, Ngọ, Mùi, Dậu, Tuất) chủ nhu nhược thiếu quyết đoán, dễ sa đà hưởng lạc, bị lợi dụng lừa gạt tài sản hoặc đổ vỡ sự nghiệp vì trì hoãn xử lý khủng hoảng; về sức khỏe dễ suy thận, tiết niệu, tiêu hóa nặng.',
    activationCondition:
      'Nặng khi Thiên Đồng Hãm gặp Hóa Kỵ, Đà La, Không Kiếp, Đại Hao mà không có cát hóa chế ngự.',
    defensiveProtocol:
      'Thiết lập kỷ luật tài chính cứng có người kiểm soát chéo; không cả tin giao tiền cho người khác và tầm soát sớm hệ tiêu hóa – tiết niệu – chuyển hóa.',
  },
  'Liêm Trinh': {
    starName: 'Liêm Trinh',
    group: 'chinh_tinh_ham',
    severeShadowAndRisk:
      'Liêm Trinh Hãm địa (Mão, Tỵ, Dậu, Hợi) là Tù tinh cực dữ khi gặp khí kỵ và hình sát tụ phá: chủ vướng lao lý kiện tụng nặng, tai nạn đổ máu nghiêm trọng, bệnh máu huyết/ung bướu/tim mạch cấp tính hoặc phá sản vì sai phạm pháp luật.',
    activationCondition:
      'Đỉnh điểm nguy hiểm ở thế Liêm Tham Tỵ Hợi Hãm hoặc Liêm Sát gặp Hóa Kỵ, Bạch Hổ, Thiên Hình, Kình Đà, Quan Phù mà không có phúc tinh mạnh cứu giải.',
    defensiveProtocol:
      'Tuyệt đối không vi phạm pháp luật, không làm ăn vùng xám, không dính vào cờ bạc/tín dụng đen; khám tầm soát huyết học – tim mạch định kỳ và cực kỳ thận trọng khi di chuyển xa.',
  },
  'Thiên Phủ': {
    starName: 'Thiên Phủ',
    group: 'chinh_tinh_ham',
    severeShadowAndRisk:
      'Thiên Phủ gặp Không Kiếp – Tuần Triệt – hao tinh tạo cách "Phủ phùng Không Tiệt / Lộ Khố" (kho rỗng thủng đáy): bề ngoài tưởng vững nhưng bên trong thất thoát ngầm, dễ mất trắng tích lũy vì quản trị lỏng lẻo hoặc bị rút ruột.',
    activationCondition:
      'Tuy Thiên Phủ không có Hãm nhưng khi ở Bình (Mão) hoặc bị Không Kiếp, Đại Hao, Hóa Kỵ vây phá mà thiếu Lộc Tồn/Tả Hữu thì kho tài sản suy kiệt nghiêm trọng.',
    defensiveProtocol:
      'Kiểm toán định kỳ mọi tài sản và dòng tiền; không để người khác toàn quyền giữ quỹ chung và khóa tài sản dài hạn bằng pháp lý chặt chẽ.',
  },
  'Thái Âm': {
    starName: 'Thái Âm',
    group: 'chinh_tinh_ham',
    severeShadowAndRisk:
      'Thái Âm Hãm địa (Dần, Mão, Thìn, Tỵ, Ngọ, Mùi — phản bối) chủ hao tán nhà đất/tài sản ngầm, trầm cảm/rối loạn tâm lý nặng, đổ vỡ tình cảm vì đa nghi hoặc tổn hại nghiêm trọng sức khỏe nội tiết, mắt và phụ khoa/thận.',
    activationCondition:
      'Nguy hiểm khi Thái Âm Hãm gặp Hóa Kỵ, Không Kiếp, Đà La, Hỏa Linh, Tang Môn tại Điền Trạch, Tài Bạch, Phu Thê hoặc Tật Ách.',
    defensiveProtocol:
      'Tránh giao dịch bất động sản mập mờ pháp lý hay vay mua đất vượt sức trả; chăm sóc sức khỏe tinh thần/nội tiết và tuyệt đối tránh đầu tư theo cảm xúc.',
  },
  'Tham Lang': {
    starName: 'Tham Lang',
    group: 'chinh_tinh_ham',
    severeShadowAndRisk:
      'Tham Lang Hãm địa (Mão, Tỵ, Dậu, Hợi) chủ dục vọng quá độ, đầu cơ cờ bạc, bê bối tình ái dẫn tới tán gia bại sản, mất uy tín nặng hoặc ngộ độc/bệnh gan mật – truyền nhiễm nghiêm trọng.',
    activationCondition:
      'Cực hung ở thế Liêm Tham Tỵ Hợi hoặc Tham Lang Hãm gặp Hóa Kỵ, Địa Không, Địa Kiếp, Đại Hao, Thiên Riêu, Đà La ("Phong lưu thái trượng").',
    defensiveProtocol:
      'Cấm tuyệt đối cờ bạc, đầu cơ đòn bẩy, quan hệ ngoài luồng thiếu kiểm soát và chất kích thích; giữ ranh giới nghiêm ngặt giữa tiền bạc và tình cảm.',
  },
  'Cự Môn': {
    starName: 'Cự Môn',
    group: 'chinh_tinh_ham',
    severeShadowAndRisk:
      'Cự Môn Hãm địa (Sửu, Thìn, Tỵ, Mùi, Tuất) là Ám tinh cực nặng về khẩu thiệt, kiện tụng, vu khống, bị cô lập tẩy chay, tai họa từ lời nói bất cẩn hoặc bệnh nặng vùng hô hấp/tiêu hóa/khối u kín đáo.',
    activationCondition:
      'Đặc biệt nguy hiểm khi Cự Môn Hãm Hóa Kỵ gặp Kình Đà, Thiên Hình, Quan Phù, Bạch Hổ, Không Kiếp ("Cự Kỵ Hỏa Kình").',
    defensiveProtocol:
      'Kiểm soát chặt mọi phát ngôn công khai và văn bản ký kết; không tranh cãi hơn thua trên mạng hay tại công sở; tầm soát định kỳ tiêu hóa và hô hấp.',
  },
  'Thiên Tướng': {
    starName: 'Thiên Tướng',
    group: 'chinh_tinh_ham',
    severeShadowAndRisk:
      'Thiên Tướng Hãm địa (Mão, Dậu) hoặc dính cách "Hình Kỵ giáp Ấn" / "Triệt đáo Ấn tinh" chủ mất chức, sụp đổ uy tín, bị đổ oan chịu trách nhiệm thay, tranh chấp giấy tờ con dấu hoặc chấn thương vùng mặt – đầu.',
    activationCondition:
      'Nguy hiểm cao khi Thiên Tướng Hãm gặp Kình Dương, Thiên Hình, Hóa Kỵ, Địa Không, Địa Kiếp hoặc bị Kình Đà/Hình Kỵ giáp hai bên.',
    defensiveProtocol:
      'Tuyệt đối không ký tên bảo lãnh, không đứng tên giấy phép/con dấu hộ người khác và giữ an toàn vùng đầu – mặt khi di chuyển.',
  },
  'Thiên Lương': {
    starName: 'Thiên Lương',
    group: 'chinh_tinh_ham',
    severeShadowAndRisk:
      'Thiên Lương Hãm địa (Tỵ, Thân, Hợi) chủ phiêu bạt bất ổn, bảo thủ cố chấp gây hỏng việc lớn, bị liên lụy vì bao đồng hoặc gặp biến cố sức khỏe/tai nạn bất ngờ khi đi xa nếu dính sát tinh nặng và khí kỵ.',
    activationCondition:
      'Xấu nặng ở thế Thiên Lương Hãm tại Tỵ/Hợi gặp Thiên Mã + Không Kiếp + Kình Đà + Hóa Kỵ ("Lương Mã phiêu đãng" gặp sát phá).',
    defensiveProtocol:
      'Không đứng ra gánh nợ hay giải quyết rắc rối pháp lý thay người khác; thận trọng an toàn giao thông khi công tác xa nhà.',
  },
  'Thất Sát': {
    starName: 'Thất Sát',
    group: 'chinh_tinh_ham',
    severeShadowAndRisk:
      'Thất Sát Hãm địa (Mão, Dậu) là đại sát tướng tinh thất thế: chủ tai nạn nghiêm trọng, va chạm đổ máu, phẫu thuật lớn, bạo lực/xung đột sinh tử, cô độc gãy đổ sự nghiệp hoặc phá sản vì quyết định liều lĩnh cực đoan.',
    activationCondition:
      'Cực kỳ nguy hiểm khi Thất Sát Hãm hoặc đồng cung Liêm Trinh/Vũ Khúc gặp Kình Dương, Thiên Hình, Bạch Hổ, Không Kiếp, Hỏa Linh, Hóa Kỵ tại Mệnh – Tật Ách – Thiên Di.',
    defensiveProtocol:
      'Tuyệt đối tránh hành động liều lĩnh, tránh xung đột trực diện và tuân thủ nghiêm ngặt an toàn giao thông/lao động; không đặt cược toàn bộ vốn liếng vào một nước cờ.',
  },
  'Phá Quân': {
    starName: 'Phá Quân',
    group: 'chinh_tinh_ham',
    severeShadowAndRisk:
      'Phá Quân Hãm địa (Dần, Mão, Tỵ, Thân, Dậu, Hợi) là Hao tinh phá hoại cực mạnh: chủ phá tan cơ nghiệp, trắng tay vì đập bỏ làm lại thiếu tính toán, đổ vỡ hôn nhân dữ dội hoặc tai nạn bất ngờ gây thương tổn nặng.',
    activationCondition:
      'Nguy hiểm cấp đỏ khi Phá Quân Hãm hội Địa Không, Địa Kiếp, Đại Hao, Hóa Kỵ, Kình Đà, Hỏa Linh tại Mệnh – Tài – Điền – Phu Thê – Tật Ách.',
    defensiveProtocol:
      'Cấm phá bỏ công việc/tài sản cũ khi chưa có phương án dự phòng an toàn tối thiểu 12 tháng; khóa chặt vốn cốt lõi và tránh mọi quyết định cực đoan trong giai đoạn vận xấu.',
  },
};

export function getSevereStarRiskRecord(starName: string): SevereStarRiskRecord | null {
  const clean = starName.replace(/\s*\([^)]*\)/g, '').trim();
  return SEVERE_RISK_STAR_KB[clean] ?? null;
}

export function getAllSevereRiskStarNames(): string[] {
  return Object.keys(SEVERE_RISK_STAR_KB);
}

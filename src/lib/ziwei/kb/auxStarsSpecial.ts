/**
 * ZiWei Nam Phái Auxiliary Stars Knowledge Base — Part 3: Remaining 41 Auxiliary Stars
 * Covers all remaining stars in `STARS_REGISTRY` (total aux KB = 30 + 25 + 41 = 96 entries):
 * Đào Hoa, Hồng Loan, Thiên Hỷ, Thiên Mã, Thiên Trù, Cô Thần, Quả Tú, Thiên Hình, Thiên Riêu,
 * Thiên Khốc, Thiên Hư, Long Trì, Phượng Các, Thai Phụ, Phong Cáo, Quốc Ấn, Đường Phù,
 * Ân Quang, Thiên Quý, Thiên Quan, Thiên Phúc, Thiên Giải, Địa Giải, Giải Thần, Thiên Y,
 * Phá Toái, Thiên Không, Kiếp Sát, Lưu Hà, Thiên La, Địa Võng, Hoa Cái, Tam Thai, Bát Tọa,
 * Thiên Tài, Thiên Thọ, Thiên Thương, Thiên Sứ, Đẩu Quân, Thiên Đức, Nguyệt Đức.
 */

import type { AuxStarPalaceRecord } from './auxStarsCore.js';

export const AUX_STARS_SPECIAL_KB: Record<string, AuxStarPalaceRecord> = {
  'Đào Hoa': {
    name: 'Đào Hoa',
    category: 'phu_tinh_dac_biet',
    polarity: 'cat',
    shortRole: 'Sức hút cá nhân, duyên giao tế thẩm mỹ và sức hấp dẫn tình cảm',
    byGroup: {
      menh_phuc:
        'Phong thái cuốn hút, yêu cái đẹp, khéo giao tiếp và dễ tạo thiện cảm ngay từ cái nhìn đầu tiên; đời sống tinh thần giàu cảm xúc nghệ thuật.',
      quan_di:
        'Lợi thế lớn cho ngành truyền thông, nghệ thuật, thời trang, kinh doanh, dịch vụ khách hàng và đối ngoại: ra ngoài dễ được chú ý và quý mến.',
      tai_dien_huynh:
        'Kiếm tiền thuận từ sức hút cá nhân, thẩm mỹ hoặc dịch vụ hướng đến khách hàng; cần kiểm soát chi tiêu làm đẹp, giải trí và giữ hòa khí trong nhà.',
      phu_the:
        'Người phối ngẫu có ngoại hình duyên dáng, thu hút và tình cảm lãng mạn; cả hai cần giữ ranh giới chuẩn mực với các mối quan hệ bên ngoài để tránh ghen tuông.',
      phu_tu_no:
        'Mạng lưới bạn bè, khách hàng rộng và dễ mến, con cái có nét duyên thẩm mỹ; chú ý giữ ranh giới công tư rõ ràng trong giao tế đồng nghiệp.',
      tat_ach:
        'Nhắc giữ lối sống điều độ, chăm sóc sức khỏe sinh sản – nội tiết và tránh để cảm xúc tình cảm chi phối quá mạnh đến giấc ngủ.',
    },
  },
  'Hồng Loan': {
    name: 'Hồng Loan',
    category: 'phu_tinh_dac_biet',
    polarity: 'cat',
    shortRole: 'Hỷ sự nhân duyên chính danh, khiếu thẩm mỹ và duyên sớm nở',
    byGroup: {
      menh_phuc:
        'Tâm hồn tinh tế, yêu cái đẹp, phong thái duyên dáng và dễ gặp nhân duyên tốt đẹp nuôi dưỡng niềm vui tinh thần.',
      quan_di:
        'Rất lợi cho thiết kế, nghệ thuật, giáo dục, ngoại giao, dịch vụ cao cấp và xây dựng thương hiệu cá nhân; bước ra xã hội dễ được người khác giới hỗ trợ.',
      tai_dien_huynh:
        'Dễ có tin vui về tài chính hoặc chuyện nhà cửa khang trang, đẹp mắt; thuận cho kinh doanh các sản phẩm liên quan thẩm mỹ, nội thất, dịch vụ.',
      phu_the:
        'Sao chủ hỷ sự hôn nhân: người phối ngẫu thanh tú, duyên dáng, tình cảm ngọt ngào và dễ có cơ duyên tiến tới gắn kết chính thức.',
      phu_tu_no:
        'Gia đình gốc ấm áp, con cái xinh xắn giàu khiếu thẩm mỹ, khách hàng và bạn bè dành nhiều thiện cảm chân thành.',
      tat_ach:
        'Lưu ý khí huyết, tuần hoàn và tránh thức khuya hay căng thẳng tình cảm làm ảnh hưởng sắc diện.',
    },
  },
  'Thiên Hỷ': {
    name: 'Thiên Hỷ',
    category: 'phu_tinh_dac_biet',
    polarity: 'cat',
    shortRole: 'Niềm vui lan tỏa, tin mừng gia đạo và năng lượng kết nối ấm áp',
    byGroup: {
      menh_phuc:
        'Tính cách cởi mở, vui vẻ, hay mang lại tiếng cười cho người xung quanh và dễ đón tin mừng giúp tinh thần phấn chấn.',
      quan_di:
        'Thuận cho sự kiện, truyền thông, dịch vụ, bán hàng và mở rộng mối quan hệ xã hội nhờ năng lượng thân thiện, dễ gần.',
      tai_dien_huynh:
        'Gia đạo thường có tin vui, nhà cửa rộn ràng ấm cúng; dòng tiền có lộc bất ngờ nhỏ từ các dịp hợp tác vui vẻ.',
      phu_the:
        'Bầu không khí tình cảm tươi vui, dễ có hỷ sự cưới hỏi hoặc đón tin vui thành viên mới trong gia đình.',
      phu_tu_no:
        'Đặc biệt đẹp về duyên con cái và sự gắn kết ấm áp giữa các thế hệ; vòng bạn bè thân thiện, hay có dịp chia vui cùng nhau.',
      tat_ach:
        'Tinh thần lạc quan giúp giảm nhẹ áp lực cơ thể; lưu ý giữ nhịp ăn ngủ ổn định sau các dịp tụ họp.',
    },
  },
  'Thiên Mã': {
    name: 'Thiên Mã',
    category: 'phu_tinh_dac_biet',
    polarity: 'cat',
    shortRole: 'Dịch chuyển năng động, công tác xa, tốc độ xoay chuyển và xông pha',
    byGroup: {
      menh_phuc:
        'Năng động, thích dịch chuyển, không chịu ngồi yên một chỗ quá lâu; tinh thần luôn hướng về trải nghiệm mới và tự do khám phá.',
      quan_di:
        'Rất hợp logistics, thương mại, phát triển thị trường, du lịch, công tác xa hoặc lập nghiệp ngoài quê hương: càng xông pha mở rộng địa bàn càng nhiều cơ hội.',
      tai_dien_huynh:
        'Tiền bạc đến từ sự luân chuyển, giao thương và nắm bắt nhịp nhanh; tại Điền Trạch hay gắn với việc chuyển nhà, đi công tác xa nhà hoặc có duyên với bất động sản ở xa/phương tiện đi lại.',
      phu_the:
        'Người phối ngẫu năng động, hay di chuyển công tác hoặc xuất thân khác vùng miền; cặp đôi có nhịp sống linh hoạt sẽ hòa hợp hơn kiểu gò bó.',
      phu_tu_no:
        'Cha mẹ, con cái hoặc đối tác thường ở xa hoặc có lối sống năng động; mạng lưới khách hàng và cộng sự mở rộng ra nhiều địa bàn.',
      tat_ach:
        'Nhắc chăm sóc khớp chân – tay, cột sống, giữ an toàn giao thông và giải tỏa mệt mỏi sau các chuyến đi dài.',
    },
  },
  'Thiên Trù': {
    name: 'Thiên Trù',
    category: 'phu_tinh_dac_biet',
    polarity: 'cat',
    shortRole: 'Lộc ăn uống sung túc, gu ẩm thực và nền tảng hậu cần vững',
    byGroup: {
      menh_phuc:
        'Có khẩu vị tinh tế, biết thưởng thức cuộc sống, hào sảng mời đãi và có phúc khí đủ đầy về vật chất cơ bản.',
      quan_di:
        'Rất có duyên với ngành ẩm thực, F&B, khách sạn, dinh dưỡng, hậu cần hoặc đối ngoại tiếp khách hiệu quả.',
      tai_dien_huynh:
        'Bếp lửa gia đình ấm cúng, ít lo thiếu thốn sinh hoạt căn bản; dễ tích lũy tốt khi biết kiểm soát chi tiêu thưởng thức hợp lý.',
      phu_the:
        'Đời sống vợ chồng gắn kết qua những bữa cơm chung ấm áp, bạn đời biết chăm lo đời sống gia đình chu đáo.',
      phu_tu_no:
        'Gia đình gốc hiếu khách, bạn bè và đối tác dễ gắn bó thân tình qua những buổi gặp gỡ, ăn uống.',
      tat_ach:
        'Lưu tâm chế độ dinh dưỡng cân bằng, hệ tiêu hóa và cân nặng; tránh ăn uống quá đà hoặc ăn khuya.',
    },
  },
  'Cô Thần': {
    name: 'Cô Thần',
    category: 'phu_tinh_dac_biet',
    polarity: 'hung',
    shortRole: 'Độc lập tự chủ mạnh, khép kín nội tâm và ranh giới cá nhân cao',
    byGroup: {
      menh_phuc:
        'Tư duy độc lập, tự lực cao và thích có không gian riêng để suy ngẫm; nhưng dễ cảm thấy khó ai hiểu trọn mình nên cần chủ động mở lòng hơn.',
      quan_di:
        'Làm việc độc lập sắc bén, hợp nghiên cứu, kỹ thuật chuyên sâu, kiểm định hoặc tự quản dự án; khi làm việc nhóm cần tăng cường tương tác để tránh bị cô lập.',
      tai_dien_huynh:
        'Có ý thức giữ tài sản và tích lũy rất chặt, không thích chung chạ mập mờ; tại Điền Trạch thường thích không gian sống yên tĩnh, riêng tư.',
      phu_the:
        'Cả hai dễ giữ cái tôi độc lập hoặc cần khoảng không gian riêng rõ rệt; hôn nhân bền hơn khi kết hôn chín chắn và chủ động thể hiện sự gần gũi.',
      phu_tu_no:
        'Quan hệ với cha mẹ, con cái hoặc bạn bè tuy trọng nghĩa nhưng ít thể hiện tình cảm ra ngoài; dễ chọn kết giao ít người nhưng chất lượng.',
      tat_ach:
        'Đề phòng cảm giác cô đơn nội tâm kéo dài hoặc tự chịu đựng mệt mỏi một mình không chịu đi khám sớm.',
    },
  },
  'Quả Tú': {
    name: 'Quả Tú',
    category: 'phu_tinh_dac_biet',
    polarity: 'hung',
    shortRole: 'Giữ khoảng cách an toàn, kỹ tính chọn lọc và xu hướng thu mình',
    byGroup: {
      menh_phuc:
        'Sống nội tâm, thận trọng trong giao kết và giữ chặt nguyên tắc riêng; mặt tốt là biết tự bảo toàn năng lượng, mặt cần điều chỉnh là tránh khép cửa lòng quá mức.',
      quan_di:
        'Tỉ mỉ, giữ bí mật nghề nghiệp tốt, hợp vai trò chuyên gia độc lập hoặc bảo mật – chất lượng; khi ra ngoài nên cởi mở kết nối thay vì đứng ngoài cuộc.',
      tai_dien_huynh:
        'Giữ của kỹ, quản lý nhà cửa và kho tiền mặt rất chặt chẽ, ít tiêu pha lãng phí; thích môi trường sống yên bình, tách biệt ồn ào.',
      phu_the:
        'Có xu hướng kén chọn kỹ trước khi mở lòng, dễ tạo cảm giác lạnh lùng hoặc giữ khoảng cách nếu thiếu đối thoại ấm áp hằng ngày.',
      phu_tu_no:
        'Quan hệ anh em, bạn bè hay thế hệ sau thường giữ sự tôn trọng độc lập, không thích can thiệp sâu vào đời tư của nhau.',
      tat_ach:
        'Nhắc chăm sóc tâm lý kín đáo, tránh suy nghĩ tiêu cực một mình và nên duy trì sinh hoạt cộng đồng nhẹ nhàng.',
    },
  },
  'Thiên Hình': {
    name: 'Thiên Hình',
    category: 'phu_tinh_dac_biet',
    polarity: 'hung',
    shortRole: 'Kỷ luật nghiêm minh, rạch ròi quy chuẩn và cảnh báo va chạm sắc cạnh',
    byGroup: {
      menh_phuc:
        'Sống có kỷ luật, trọng nguyên tắc và thẳng thắn; khi tiết chế sự khắt khe quá mức sẽ biến thành bản lĩnh tự giác rất đáng nể.',
      quan_di:
        'Rất đắc dụng cho pháp luật, kiểm toán, kỹ thuật chính xác, y khoa – phẫu thuật, quản trị chất lượng hoặc công việc kỷ luật cao; cần tránh nóng nảy dẫn tới va chạm quy chế.',
      tai_dien_huynh:
        'Quản lý tài chính và giấy tờ nhà đất theo chuẩn mực nghiêm ngặt, minh bạch tuyệt đối để tránh tranh chấp hợp đồng hay phạt hành chính.',
      phu_the:
        'Đôi bên đều có nguyên tắc mạnh, dễ xảy ra va chạm nếu góp ý theo giọng điệu phán xét; mềm mỏng và tôn trọng nhau giúp hóa giải rất tốt.',
      phu_tu_no:
        'Cha mẹ hoặc cấp trên nghiêm khắc, yêu cầu kỷ luật cao; trong hợp tác với đối tác nên lập quy chuẩn và hợp đồng rõ từng điều khoản.',
      tat_ach:
        'Lưu tâm chấn thương nhỏ, dao kéo/phẫu thuật, răng xương khớp hoặc căng thẳng do tự ép mình quá chặt; đi lại và lao động cần tuân thủ an toàn.',
    },
  },
  'Thiên Riêu': {
    name: 'Thiên Riêu',
    category: 'phu_tinh_dac_biet',
    polarity: 'hung',
    shortRole: 'Sức hút huyền bí, đa cảm nghệ thuật và dễ vướng mê luyến nếu thiếu tỉnh táo',
    byGroup: {
      menh_phuc:
        'Trực giác mạnh, giàu tưởng tượng, có duyên với nghệ thuật, tâm lý hoặc học thuật huyền bí; cần giữ lý trí tỉnh táo để không bị cảm xúc chi phối.',
      quan_di:
        'Hợp lĩnh vực sáng tạo, giải trí, thẩm mỹ, truyền thông, tâm lý hoặc y dược; cần giữ sự minh bạch trong giao tế công việc để tránh hiểu lầm tình cảm.',
      tai_dien_huynh:
        'Dễ chi tiêu theo cảm xúc hoặc sở thích đặc biệt; cần tránh đầu tư theo lời rủ rê mờ ám thiếu cơ sở rõ ràng.',
      phu_the:
        'Sức hút tình cảm rất mạnh và sâu nhưng dễ sinh ghen tuông, suy diễn hoặc cám dỗ bên ngoài; sự thủy chung minh bạch là nền tảng giữ hôn nhân yên ấm.',
      phu_tu_no:
        'Mạng lưới xã giao phong phú nhưng cần chọn lọc bạn bè lành mạnh, tránh bị lôi kéo vào thói quen thiếu kỷ luật.',
      tat_ach:
        'Lưu tâm hệ nội tiết, thận – tiết niệu, dị ứng và giữ lịch sinh hoạt lành mạnh, tránh lệ thuộc chất kích thích.',
    },
  },
  'Thiên Khốc': {
    name: 'Thiên Khốc',
    category: 'phu_tinh_dac_biet',
    polarity: 'hung',
    shortRole: 'Cảm xúc sâu lắng, dễ nặng lòng nhưng giàu sức lay động ngôn từ',
    byGroup: {
      menh_phuc:
        'Dễ xúc động và hay trăn trở chuyện nhân sinh; nếu biết chuyển hóa thành viết lách, giảng giải hoặc nghệ thuật lại có sức truyền cảm rất mạnh.',
      quan_di:
        'Giai đoạn đầu sự nghiệp có phần vất vả, nhưng càng dày trải nghiệm thì giọng nói và khả năng thuyết phục càng có trọng lượng.',
      tai_dien_huynh:
        'Hay lo lắng về tiền bạc hoặc chuyện gia đạo; quản lý kế hoạch tài chính rõ ràng theo từng chặng giúp giải tỏa cảm giác bất an.',
      phu_the:
        'Dễ tủi thân hoặc nhạy cảm trước lời nói vô ý của bạn đời; nên bày tỏ thẳng mong muốn để hai bên hiểu nhau hơn.',
      phu_tu_no:
        'Hay bận tâm cho cha mẹ, con cái hoặc dễ cảm thấy cô đơn khi bạn bè chưa hiểu hết áp lực mình đang gánh.',
      tat_ach:
        'Lưu tâm hệ hô hấp, họng – phổi, dị ứng thời tiết và giải tỏa nỗi buồn âm thầm để tránh suy nhược tinh thần.',
    },
  },
  'Thiên Hư': {
    name: 'Thiên Hư',
    category: 'phu_tinh_dac_biet',
    polarity: 'hung',
    shortRole: 'Kỳ vọng dễ lệch thực tế, cảm giác trống trải và bài học kiểm chứng cụ thể',
    byGroup: {
      menh_phuc:
        'Đôi khi cảm thấy hụt hẫng hoặc chưa hài lòng dù đã cố gắng; xây dựng thành tựu từ những cột mốc cụ thể đo đếm được sẽ giúp tâm vững hơn.',
      quan_di:
        'Cần kiểm chứng kỹ lời hứa hẹn dự án hoặc đãi ngộ trước khi nhận lời; tránh bỏ công cho kế hoạch thiếu nguồn lực thực tế.',
      tai_dien_huynh:
        'Tránh đầu tư vào lời hứa lợi nhuận ảo hoặc mua bán tài sản thiếu thẩm định thực tế; luôn kiểm tra giá trị thật và dòng tiền thật.',
      phu_the:
        'Tránh đặt kỳ vọng quá lý tưởng hóa rồi thất vọng vì những điều nhỏ nhặt trong đời sống chung; hãy ghi nhận những nỗ lực thực tế của nhau.',
      phu_tu_no:
        'Cẩn trọng với lời hứa xã giao từ bạn bè hoặc đối tác mới quen; hợp tác dựa trên kết quả bàn giao thực tế thay vì lời nói suông.',
      tat_ach:
        'Chú ý tình trạng mệt mỏi hư nhược, răng miệng, thiếu ngủ và bồi bổ dinh dưỡng đều đặn.',
    },
  },
  'Long Trì': {
    name: 'Long Trì',
    category: 'phu_tinh_dac_biet',
    polarity: 'cat',
    shortRole: 'Thanh nhã tinh tế, duyên nhà cửa khang trang và khiếu thẩm mỹ không gian',
    byGroup: {
      menh_phuc:
        'Phong thái thanh lịch, yêu thích sự gọn gàng đẹp mắt và có chiều sâu cảm thụ nghệ thuật – kiến trúc.',
      quan_di:
        'Lợi cho kiến trúc, thiết kế, văn hóa, học thuật và xây dựng hình ảnh chuyên nghiệp, tinh tế trước xã hội.',
      tai_dien_huynh:
        'Rất đẹp tại Điền Trạch: có duyên ở nơi khang trang, sạch đẹp, giá trị bất động sản dễ tăng theo thời gian và đời sống gia đình văn minh.',
      phu_the:
        'Bạn đời có phong thái nhã nhặn, gu thẩm mỹ tốt và coi trọng chất lượng không gian sống chung.',
      phu_tu_no:
        'Gia đình gốc nề nếp, con cái sáng dạ thanh tú, dễ giao lưu với môi trường bạn bè lịch sự.',
      tat_ach:
        'Giữ gìn vùng tai – mũi và không gian nghỉ ngơi sạch thoáng giúp cơ thể phục hồi rất tốt.',
    },
  },
  'Phượng Các': {
    name: 'Phượng Các',
    category: 'phu_tinh_dac_biet',
    polarity: 'cat',
    shortRole: 'Cốt cách cao nhã, duyên bất động sản đẹp và khả năng hóa giải nhẹ nhàng',
    byGroup: {
      menh_phuc:
        'Gu thẩm mỹ tinh tế, cốt cách đàng hoàng và ưa môi trường sống văn minh; tinh thần dễ tìm thấy niềm vui thanh cao.',
      quan_di:
        'Hỗ trợ tốt cho uy tín cá nhân, bằng cấp, nghệ thuật, thiết kế và các vai trò đòi hỏi phong thái lịch lãm.',
      tai_dien_huynh:
        'Đặc biệt vượng cho Điền Trạch (nhất là khi hội Long Trì): thuận lợi xây dựng, sửa sang hoặc sở hữu ngôi nhà thoáng sáng, có giá trị bền.',
      phu_the:
        'Người phối ngẫu thanh lịch, biết chăm chút hình ảnh và giữ lễ nghĩa đẹp trong hôn nhân.',
      phu_tu_no:
        'Cha mẹ trọng lễ giáo, con cái có năng khiếu nghệ thuật/ngôn ngữ, vòng quan hệ xã hội văn minh.',
      tat_ach:
        'Mang tính bảo hộ nhẹ (đồng cung với Giải Thần), giúp giảm bớt lo âu sức khỏe và chú ý giữ gìn thính giác – răng hàm.',
    },
  },
  'Thai Phụ': {
    name: 'Thai Phụ',
    category: 'phu_tinh_dac_biet',
    polarity: 'cat',
    shortRole: 'Bằng cấp chứng chỉ, sự ghi nhận công trạng và nền tảng học thuật',
    byGroup: {
      menh_phuc:
        'Coi trọng danh dự, sự công nhận chính đáng và nỗ lực học hỏi bài bản để khẳng định giá trị.',
      quan_di:
        'Rất lợi cho bằng cấp, chứng chỉ hành nghề, khen thưởng tổ chức và uy tín chuyên môn lâu dài.',
      tai_dien_huynh:
        'Thu nhập và tài sản tăng theo năng lực chuyên môn được chứng nhận chính thức; giấy tờ sở hữu minh bạch.',
      phu_the:
        'Bạn đời có học thức hoặc công việc ổn định, trọng danh dự gia đình.',
      phu_tu_no:
        'Gia đình coi trọng giáo dục, con cái học hành tiến bộ, dễ gặp cấp trên biết ghi nhận thành tích.',
      tat_ach:
        'Tâm lý an tâm hơn khi áp dụng phương pháp chăm sóc sức khỏe có cơ sở khoa học rõ ràng.',
    },
  },
  'Phong Cáo': {
    name: 'Phong Cáo',
    category: 'phu_tinh_dac_biet',
    polarity: 'cat',
    shortRole: 'Phong tặng danh dự, quyết định bổ nhiệm và uy tín chính thức',
    byGroup: {
      menh_phuc:
        'Có chí hướng tạo dựng uy tín công khai, làm việc nghiêm túc để đạt sự ghi nhận xứng đáng.',
      quan_di:
        'Thuận cho thăng chức, bổ nhiệm, nhận giải thưởng, cấp phép dự án hoặc mở rộng danh tiếng nghề nghiệp.',
      tai_dien_huynh:
        'Nguồn thu đi lên cùng vị thế chức danh; giấy tờ chứng nhận tài sản, nhà đất thuận lợi hoàn tất.',
      phu_the:
        'Chuyện hôn nhân được hai bên gia đình trân trọng, ủng hộ và tiến hành trang trọng, rõ ràng.',
      phu_tu_no:
        'Dễ nhận sự tin cậy, đề bạt từ cấp trên và sự tự hào từ cha mẹ, con cái.',
      tat_ach:
        'Đem lại tâm thế tự tin, lạc quan; tránh áp lực chạy theo thành tích làm giảm thời gian nghỉ ngơi.',
    },
  },
  'Quốc Ấn': {
    name: 'Quốc Ấn',
    category: 'phu_tinh_dac_biet',
    polarity: 'cat',
    shortRole: 'Ấn tín chức quyền, chữ ký bảo chứng và năng lực quản trị chính quy',
    byGroup: {
      menh_phuc:
        'Trọng chữ tín, làm việc có trách nhiệm và có phong thái chững chạc đáng tin cậy.',
      quan_di:
        'Rất đẹp cho sự nghiệp quản lý, hành chính, pháp chế, điều hành doanh nghiệp hoặc vị trí có thẩm quyền phê duyệt và ký kết.',
      tai_dien_huynh:
        'Tài chính gắn với hợp đồng chính quy và quyền sở hữu minh bạch; thuận lợi về sổ đỏ, giấy phép nhà đất.',
      phu_the:
        'Bạn đời là người đứng đắn, có vị thế công việc rõ ràng và giữ cam kết nghiêm túc trong gia đình.',
      phu_tu_no:
        'Cấp trên hoặc đối tác là người có thẩm quyền thực tế; dễ nhận sự bảo chứng uy tín khi hợp tác.',
      tat_ach:
        'Giữ nề nếp sinh hoạt kỷ luật giúp sức khỏe ổn định; tránh tự tạo áp lực trách nhiệm quá lớn.',
    },
  },
  'Đường Phù': {
    name: 'Đường Phù',
    category: 'phu_tinh_dac_biet',
    polarity: 'cat',
    shortRole: 'Bề thế tổ ấm, vị thế đĩnh đạc và duyên xây dựng cơ ngơi',
    byGroup: {
      menh_phuc:
        'Phong thái đĩnh đạc, coi trọng nền nếp đàng hoàng và sự bền vững dài lâu.',
      quan_di:
        'Hợp quản trị tổ chức, xây dựng – bất động sản, hành chính và tạo uy tín vững vàng tại nơi làm việc.',
      tai_dien_huynh:
        'Rất cát tại Điền Trạch: tăng duyên sở hữu nhà cửa rộng rãi, sáng sủa, xây dựng cơ ngơi vững chãi.',
      phu_the:
        'Hướng tới gia đình bề thế, nề nếp, bạn đời chín chắn và trọng sự ổn định.',
      phu_tu_no:
        'Gia đình gốc có nền tảng quy củ, đối tác và cấp trên tôn trọng sự chuyên nghiệp.',
      tat_ach:
        'Không gian sống và làm việc gọn gàng, thoáng đãng tác động rất tích cực đến sức khỏe thể chất lẫn tinh thần.',
    },
  },
  'Ân Quang': {
    name: 'Ân Quang',
    category: 'phu_tinh_dac_biet',
    polarity: 'cat',
    shortRole: 'Ân tình quý nhân, tấm lòng nghĩa hiệp và phúc khí nâng đỡ',
    byGroup: {
      menh_phuc:
        'Sống tình nghĩa, trọng đạo đức và hay giúp đỡ người khác; nhờ vậy gặp lúc ngặt nghèo thường có người xuất hiện tương trợ.',
      quan_di:
        'Dễ nhận sự nâng đỡ, tiến cử từ người đi trước và xây dựng uy tín nghề nghiệp dựa trên chữ tâm và lòng biết ơn.',
      tai_dien_huynh:
        'Tài lộc và chuyện nhà cửa thường được gia đình, người thân hoặc quý nhân giúp sức đúng lúc quan trọng.',
      phu_the:
        'Vợ chồng sống có nghĩa có tình, biết trân trọng công sức của nhau và dễ hóa giải khúc mắc nhờ lòng bao dung.',
      phu_tu_no:
        'Cha mẹ yêu thương, con cái hiếu thuận, gặp được bạn bè và cộng sự trọng ân nghĩa.',
      tat_ach:
        'Phúc thiện tinh mạnh giúp giảm nhẹ nguy cơ sức khỏe và dễ gặp thầy thuốc tận tâm.',
    },
  },
  'Thiên Quý': {
    name: 'Thiên Quý',
    category: 'phu_tinh_dac_biet',
    polarity: 'cat',
    shortRole: 'Quý khí nâng tầm, danh dự thanh cao và cơ duyên được ưu ái',
    byGroup: {
      menh_phuc:
        'Cốt cách thanh cao, tự trọng và biết cư xử lễ độ; đời sống tinh thần được nuôi dưỡng bởi những giá trị thiện lành.',
      quan_di:
        'Thuận lợi thi cử, thăng tiến và làm việc trong môi trường chuyên nghiệp; dễ được lãnh đạo tin cậy giao việc quan trọng.',
      tai_dien_huynh:
        'Nguồn thu thanh bạch, tài sản tích lũy vững vàng và gia đạo giữ được nền nếp trang trọng.',
      phu_the:
        'Người phối ngẫu có nhân cách tốt, biết giữ thể diện cho nhau và tạo nên mái ấm đàng hoàng.',
      phu_tu_no:
        'Con cái ngoan ngoãn có triển vọng, cấp trên công tâm và dễ kết giao với những người bạn có uy tín.',
      tat_ach:
        'Hỗ trợ hóa giải bớt rủi ro sức khỏe và giữ tâm trí an nhiên khi đối diện áp lực.',
    },
  },
  'Thiên Quan': {
    name: 'Thiên Quan',
    category: 'phu_tinh_dac_biet',
    polarity: 'cat',
    shortRole: 'Phúc khí nghề nghiệp, tính công minh và quý nhân nơi công sở',
    byGroup: {
      menh_phuc:
        'Sống ngay thẳng, giàu lòng thương người và trọng đạo lý; tâm tính điềm đạm giúp dễ tích lũy phúc đức.',
      quan_di:
        'Rất lợi cho công việc công ích, giáo dục, y tế, quản trị nhân sự hoặc tổ chức chuẩn mực: dễ được cấp trên tin dùng.',
      tai_dien_huynh:
        'Thu nhập bền từ công việc chính quy, ít lo biến cố lớn nhờ lối quản lý minh bạch và ngay thẳng.',
      phu_the:
        'Hôn nhân đề cao sự tử tế, trách nhiệm và tôn trọng lẫn nhau trong từng việc nhỏ.',
      phu_tu_no:
        'Cha mẹ mẫu mực, cấp trên công bằng, cộng sự làm việc có trách nhiệm và đáng tin.',
      tat_ach:
        'Giúp tinh thần an ổn, giảm tác động tiêu cực từ sát tinh lên thể chất.',
    },
  },
  'Thiên Phúc': {
    name: 'Thiên Phúc',
    category: 'phu_tinh_dac_biet',
    polarity: 'cat',
    shortRole: 'Phúc tinh thiện lành, cứu giải tai ách và tâm thái bình an',
    byGroup: {
      menh_phuc:
        'Tấm lòng thiện lương, dễ cảm thấy đủ đầy, thích làm việc có ích và thường có phúc khí che chở trước sóng gió.',
      quan_di:
        'Hợp ngành giáo dục, y tế, tư vấn, cộng đồng hoặc môi trường đề cao giá trị nhân văn; ra ngoài dễ gặp người tốt giúp đỡ.',
      tai_dien_huynh:
        'Tuy không chuộng làm giàu bằng đường mạo hiểm nhưng tiền bạc và mái ấm luôn giữ được sự bình yên, đủ đầy lâu dài.',
      phu_the:
        'Vợ chồng hòa thuận, sống thiện lành và biết nương tựa nhau lúc khó khăn.',
      phu_tu_no:
        'Gia đình gốc có phúc ấm, con cái hiền lành, bạn bè đa phần là người thiện chí.',
      tat_ach:
        'Cát tinh cứu giải quý tại Tật Ách: giúp chuyển nặng thành nhẹ và duy trì tuổi thọ, sức bền tinh thần.',
    },
  },
  'Thiên Giải': {
    name: 'Thiên Giải',
    category: 'phu_tinh_dac_biet',
    polarity: 'cat',
    shortRole: 'Giải trừ trắc trở, tháo gỡ khủng hoảng và giữ sự điềm tĩnh',
    byGroup: {
      menh_phuc:
        'Gặp chuyện căng thẳng thường giữ được đầu óc tỉnh táo để tìm lối ra; mang tấm lòng bao dung nên ít giữ oán giận.',
      quan_di:
        'Khả năng xử lý sự cố và tháo gỡ bế tắc công việc tốt; khi ra ngoài gặp rắc rối thủ tục hay cạnh tranh thường tìm được cách hóa giải êm đẹp.',
      tai_dien_huynh:
        'Giảm nhẹ rủi ro hao tài nặng hoặc tranh chấp nhà đất: dù có vướng mắc ban đầu vẫn tháo gỡ được về sau.',
      phu_the:
        'Có khả năng hóa giải hiểu lầm vợ chồng, hạ nhiệt căng thẳng trước khi mâu thuẫn đi quá xa.',
      phu_tu_no:
        'Giúp dung hòa khác biệt giữa các thế hệ trong nhà và tháo gỡ vướng mắc khi hợp tác với đối tác.',
      tat_ach:
        'Sao giải ách rất tốt tại Tật Ách: giúp phát hiện hướng điều trị đúng và phục hồi thuận lợi.',
    },
  },
  'Địa Giải': {
    name: 'Địa Giải',
    category: 'phu_tinh_dac_biet',
    polarity: 'cat',
    shortRole: 'Hóa giải thực tế từ nền tảng, ổn định chỗ ở và giảm bớt va vấp',
    byGroup: {
      menh_phuc:
        'Tâm thế vững vàng, giải quyết vấn đề theo hướng thực tế từng bước và ít bị hoảng loạn trước biến cố.',
      quan_di:
        'Giúp ổn định vị thế công việc sau giai đoạn xáo trộn và giảm thiểu thiệt hại nếu dự án gặp sự cố ngoài dự tính.',
      tai_dien_huynh:
        'Rất có lợi cho nhà đất và tích sản: hỗ trợ gỡ vướng giấy tờ cư trú, bảo vệ nền tảng tài sản cốt lõi.',
      phu_the:
        'Giúp đời sống chung từng bước đi vào ổn định, giải tỏa dần các áp lực đời thường.',
      phu_tu_no:
        'Tạo sự bao dung thực tế trong gia đình và giảm bớt rủi ro khi xử lý sự cố cùng cộng sự.',
      tat_ach:
        'Hỗ trợ giảm nhẹ tác động của sát tinh đến cơ thể và giúp nhịp hồi phục chắc chắn hơn.',
    },
  },
  'Giải Thần': {
    name: 'Giải Thần',
    category: 'phu_tinh_dac_biet',
    polarity: 'cat',
    shortRole: 'Gỡ rối tranh chấp, hóa giải thị phi và xoa dịu căng thẳng',
    byGroup: {
      menh_phuc:
        'Biết tự giải tỏa áp lực nội tâm, không ôm buồn phiền quá lâu và khéo hòa giải xung đột.',
      quan_di:
        'Giúp giảm nhẹ thị phi công sở, tháo gỡ bế tắc đàm phán và giữ hòa khí trong môi trường làm việc.',
      tai_dien_huynh:
        'Hỗ trợ giải quyết êm thấm các vướng mắc nhỏ về tài chính, thanh toán hoặc tranh chấp lân cận nơi ở.',
      phu_the:
        'Giảm độ gắt của tranh cãi vợ chồng; tuy nhiên nếu hội nhiều sát/kỵ tinh thì cần chủ động giữ gắn kết thay vì buông xuôi.',
      phu_tu_no:
        'Hóa giải hiểu lầm với bạn bè, cấp trên và người thân một cách nhẹ nhàng, giữ được thể diện hai bên.',
      tat_ach:
        'Giúp giảm bớt áp lực tâm lý và hỗ trợ quá trình hồi phục thể trạng thuận lợi.',
    },
  },
  'Thiên Y': {
    name: 'Thiên Y',
    category: 'phu_tinh_dac_biet',
    polarity: 'cat',
    shortRole: 'Duyên y dược – dưỡng sinh, năng lực chăm sóc và phục hồi sức khỏe',
    byGroup: {
      menh_phuc:
        'Có ý thức giữ gìn sức khỏe, thích tìm hiểu dưỡng sinh, tâm lý trị liệu hoặc lối sống sạch lành mạnh.',
      quan_di:
        'Rất có duyên với ngành y dược, chăm sóc sức khỏe, dinh dưỡng, tâm lý, thẩm mỹ y khoa hoặc nghiên cứu sinh học.',
      tai_dien_huynh:
        'Có thể tạo thu nhập từ dịch vụ chăm sóc sức khỏe/đời sống; chú ý đầu tư hợp lý cho môi trường sống sạch và chăm sóc sức khỏe gia đình.',
      phu_the:
        'Bạn đời biết quan tâm chăm sóc sức khỏe, có thể làm trong ngành y tế/giáo dục/dịch vụ chăm sóc hoặc sống rất chu đáo.',
      phu_tu_no:
        'Gặp được người chỉ dẫn chăm sóc sức khỏe đáng tin cậy cho gia đình; con cái và người thân được chăm lo kỹ lưỡng.',
      tat_ach:
        'Rất quý tại Tật Ách: dù có bệnh vặt cũng dễ gặp thầy hay thuốc hợp, đáp ứng tốt với chế độ ăn uống và điều dưỡng khoa học.',
    },
  },
  'Phá Toái': {
    name: 'Phá Toái',
    category: 'phu_tinh_dac_biet',
    polarity: 'hung',
    shortRole: 'Gián đoạn vụn vặt, trục trặc nhỏ giữa chừng và tính khó chiều tiểu tiết',
    byGroup: {
      menh_phuc:
        'Cầu toàn ở tiểu tiết nên dễ bực dọc khi việc không trơn tru hoàn hảo; cần học cách chấp nhận sai số nhỏ để giữ tâm nhẹ.',
      quan_di:
        'Công việc đôi lúc phát sinh lỗi vặt, sửa đi sửa lại ở phút chót hoặc gián đoạn lịch trình; checklist kiểm tra trước khi bàn giao sẽ hóa giải rất tốt.',
      tai_dien_huynh:
        'Dễ tốn tiền sửa chữa đồ dùng, thiết bị trong nhà hoặc chia nhỏ dòng tiền vào nhiều khoản lặt vặt.',
      phu_the:
        'Dễ va chạm vì những chuyện nhỏ nhặt đời thường; tránh nhắc lại lỗi nhỏ nhiều lần gây sứt mẻ tình cảm.',
      phu_tu_no:
        'Trong hợp tác dễ xảy ra trục trặc nhỏ ở khâu phối hợp chi tiết; phân công rạch ròi giúp giảm ma sát.',
      tat_ach:
        'Lưu tâm vùng cổ họng, giọng nói, răng miệng hoặc các vết xước/đau nhức nhỏ khi làm việc vội.',
    },
  },
  'Thiên Không': {
    name: 'Thiên Không',
    category: 'phu_tinh_dac_biet',
    polarity: 'hung',
    shortRole: 'Tư duy siêu thoát sáng tạo, nhanh giác ngộ nhưng kỵ tham vọng quá sức',
    byGroup: {
      menh_phuc:
        'Trí tuệ sắc bén, dễ nhìn thấu bản chất phù du và có chiều sâu triết lý/tâm linh; nhưng dễ hụt hẫng nếu chạy theo tham vọng vượt quá nền tảng thực.',
      quan_di:
        'Giỏi sáng tạo ý tưởng độc đáo, hoạch định chiến lược hoặc nghiên cứu tinh thần; cần bám sát thực tế để tránh kế hoạch hay trên giấy nhưng khó triển khai.',
      tai_dien_huynh:
        'Cảnh báo tránh đầu cơ quá tham vọng vì dễ gặp cảnh được nhanh mất nhanh; càng làm ăn chân thật, giữ quỹ an toàn thì càng vững.',
      phu_the:
        'Tình cảm đề cao sự đồng điệu tinh thần hơn hình thức; tránh kỳ vọng quá cao rồi sinh chán nản, lạnh nhạt.',
      phu_tu_no:
        'Dễ trải qua sự sàng lọc mạnh trong vòng bạn bè/đối tác, từ đó nhận ra ai thực sự đồng hành lâu dài.',
      tat_ach:
        'Nhắc giữ tâm an, tránh căng thẳng thần kinh hoặc mất ngủ vì suy nghĩ quá xa thực tế.',
    },
  },
  'Kiếp Sát': {
    name: 'Kiếp Sát',
    category: 'phu_tinh_dac_biet',
    polarity: 'hung',
    shortRole: 'Áp lực đột ngột, cạnh tranh quyết liệt và đề phòng hao hụt bất ngờ',
    byGroup: {
      menh_phuc:
        'Nhanh nhạy ứng phó tình huống khẩn cấp nhưng dễ căng thẳng cao độ khi có sự cố ngoài dự kiến.',
      quan_di:
        'Môi trường làm việc cạnh tranh sắc bén, đòi hỏi bảo mật kế hoạch tốt và luôn có phương án dự phòng.',
      tai_dien_huynh:
        'Nhắc bảo vệ chặt tài sản, hợp đồng và tránh tin theo lời mời đầu tư sinh lời nhanh bất thường; trong nhà chú ý an ninh và phòng sự cố thiết bị.',
      phu_the:
        'Tránh để áp lực bên ngoài hoặc chuyện tiền bạc làm bùng phát xung đột đột ngột trong đời sống vợ chồng.',
      phu_tu_no:
        'Cẩn trọng khi giao dịch tài chính với bạn bè, đối tác hoặc cấp dưới; luôn phân tách rõ quyền hạn và kiểm soát.',
      tat_ach:
        'Chú ý an toàn giao thông, phòng va chạm đột xuất và không chủ quan trước các triệu chứng sức khỏe cấp tính.',
    },
  },
  'Lưu Hà': {
    name: 'Lưu Hà',
    category: 'phu_tinh_dac_biet',
    polarity: 'hung',
    shortRole: 'Lưu loát khẩu tài, liên quan sông nước – khí huyết và cần giữ chừng mực',
    byGroup: {
      menh_phuc:
        'Nói chuyện trôi chảy, giàu sức biểu đạt và dễ thuyết phục người nghe; nhưng cần tránh bốc đồng cảm xúc.',
      quan_di:
        'Hợp truyền thông, giảng dạy, dẫn chương trình, thương mại hoặc ngành liên quan vận tải thủy – đồ uống; đi công tác đường thủy/mưa bão cần thận trọng.',
      tai_dien_huynh:
        'Dòng tiền luân chuyển nhanh như nước chảy; cần lập kênh giữ tiền chắc chắn và kiểm tra hệ thống cấp thoát nước trong nhà cẩn thận.',
      phu_the:
        'Giao tiếp mềm mại, tình cảm dạt dào; lưu ý giữ gìn sức khỏe cho bạn đời (đặc biệt trong giai đoạn thai sản nếu có kế hoạch sinh con).',
      phu_tu_no:
        'Quan hệ xã giao cởi mở, nói chuyện hợp gu; nhưng nên hạn chế tiệc rượu quá đà gây mất kiểm soát lời nói.',
      tat_ach:
        'Cảnh báo chú ý khí huyết, hạn chế rượu bia, cẩn trọng khi đi lại gần sông nước/mưa lớn và chăm sóc sức khỏe sinh sản cẩn thận.',
    },
  },
  'Thiên La': {
    name: 'Thiên La',
    category: 'phu_tinh_dac_biet',
    polarity: 'hung',
    shortRole: 'Lưới ràng buộc tại cung Thìn — chậm bước bứt phá nhưng rèn sức bền kỷ luật',
    byGroup: {
      menh_phuc:
        'Thường cảm thấy bị ràng buộc bởi trách nhiệm, quy tắc hoặc hoàn cảnh trước khi tìm được cách bứt ra; càng kiên nhẫn rèn kỷ luật thì sức bật sau này càng lớn.',
      quan_di:
        'Giai đoạn đầu dễ gặp rào cản cơ chế hoặc tiến độ chậm hơn kỳ vọng; cần đi đúng quy trình từng bước thay vì phá rào nóng vội.',
      tai_dien_huynh:
        'Tài sản hoặc giao dịch nhà đất hay bị vướng thủ tục kéo dài; kiểm tra kỹ giấy tờ pháp lý ngay từ đầu sẽ tránh kẹt vốn.',
      phu_the:
        'Hôn nhân gắn kết chặt bởi trách nhiệm gia đình; cần giữ đối thoại cởi mở để cảm giác gắn bó không biến thành sự gò bó.',
      phu_tu_no:
        'Quan hệ với gia đình gốc, cấp trên hoặc đối tác có nhiều ràng buộc nghĩa vụ cần xử lý khéo léo.',
      tat_ach:
        'Lưu ý giải tỏa cảm giác bí bách tinh thần bằng vận động đều đặn và tránh tích tụ mệt mỏi mãn tính.',
    },
  },
  'Địa Võng': {
    name: 'Địa Võng',
    category: 'phu_tinh_dac_biet',
    polarity: 'hung',
    shortRole: 'Lưới ràng buộc tại cung Tuất — bài học thận trọng và vượt rào cản hoàn cảnh',
    byGroup: {
      menh_phuc:
        'Nội tâm dễ cảm thấy vướng mắc bởi trách nhiệm hoặc suy nghĩ nhiều chiều; khi tập trung vào một mục tiêu rõ ràng sẽ thoát khỏi cảm giác luẩn quẩn.',
      quan_di:
        'Đòi hỏi sự bền bỉ vượt qua các nút thắt quy định hoặc môi trường cạnh tranh chặt; hợp vai trò đòi hỏi bám sát quy trình và kiên trì.',
      tai_dien_huynh:
        'Tránh các khoản đầu tư bị khóa thanh khoản lâu hoặc ràng buộc hợp đồng bất lợi; ưu tiên tính minh bạch và chủ động tài chính.',
      phu_the:
        'Tránh để sự kiểm soát quá chặt hoặc những khúc mắc cũ kéo dài làm nặng nề đời sống vợ chồng.',
      phu_tu_no:
        'Cẩn trọng cam kết nghĩa vụ chung với bạn bè, đối tác; làm rõ quyền lợi và lối thoát ngay khi ký kết.',
      tat_ach:
        'Chú ý tình trạng căng thẳng thần kinh, khó ngủ và duy trì thói quen thư giãn để không bị bí bách năng lượng.',
    },
  },
  'Hoa Cái': {
    name: 'Hoa Cái',
    category: 'phu_tinh_dac_biet',
    polarity: 'cat',
    shortRole: 'Khí chất thanh cao, gu thẩm mỹ riêng biệt và chiều sâu nghệ thuật – tâm linh',
    byGroup: {
      menh_phuc:
        'Ưa cái đẹp tinh tế, tự trọng cao, có phong cách riêng khó trộn lẫn và dễ có duyên với triết học, nghệ thuật hay tu dưỡng tinh thần.',
      quan_di:
        'Lợi cho thiết kế, nghệ thuật, thương hiệu cao cấp, kiến trúc, nghiên cứu văn hóa – triết lý; nhưng cần giữ sự gần gũi để tránh bị hiểu là kiêu kỳ.',
      tai_dien_huynh:
        'Ưa chất lượng sống cao, thích nhà cửa đẹp và sang trọng; cần cân đối ngân sách để gu thẩm mỹ đi đôi với năng lực tích lũy.',
      phu_the:
        'Bạn đời có khí chất thanh lịch, gu riêng rõ ràng và khá kỹ tính; sự trân trọng tinh tế sẽ giữ lửa tình cảm bền đẹp.',
      phu_tu_no:
        'Mạng lưới bạn bè chọn lọc theo gu thẩm mỹ và chiều sâu tư duy; con cái có năng khiếu nghệ thuật hoặc phong thái nổi bật.',
      tat_ach:
        'Giữ tinh thần thanh thản qua nghệ thuật, thiền định và không gian sống sạch đẹp giúp thể trạng ổn định.',
    },
  },
  'Tam Thai': {
    name: 'Tam Thai',
    category: 'phu_tinh_dac_biet',
    polarity: 'cat',
    shortRole: 'Vững chãi vị thế, phong thái đàng hoàng và sự nâng đỡ từng bậc',
    byGroup: {
      menh_phuc:
        'Cốt cách điềm đạm, tự tin, làm việc có trình tự và ưa sự ổn định bền lâu.',
      quan_di:
        'Thăng tiến từng bước chắc chắn, dễ xây dựng uy tín vững trong tổ chức và gặp thuận lợi khi mở rộng quan hệ xã hội.',
      tai_dien_huynh:
        'Nền tảng tài sản và nhà cửa ngày càng khang trang, tích lũy ổn định theo nhịp tăng dần đều.',
      phu_the:
        'Hôn nhân điềm đạm, hướng tới nền tảng gia đình đàng hoàng, có vị thế xã hội tốt.',
      phu_tu_no:
        'Gia đình gốc nề nếp, dễ có cộng sự và khách hàng tin cậy đồng hành lâu dài.',
      tat_ach:
        'Thể lực tương đối ổn định khi giữ nề nếp sinh hoạt đều đặn, tránh tăng cân do ít vận động.',
    },
  },
  'Bát Tọa': {
    name: 'Bát Tọa',
    category: 'phu_tinh_dac_biet',
    polarity: 'cat',
    shortRole: 'An vị vững vàng, sự ung dung và nền tảng uy tín êm đềm',
    byGroup: {
      menh_phuc:
        'Phong thái ung dung, bình tĩnh, biết tận hưởng cuộc sống nhưng vẫn giữ chuẩn mực lịch sự.',
      quan_di:
        'Phù hợp vị trí chuyên môn ổn định, quản trị nền tảng hoặc vai trò cố vấn đáng tin cậy; ra ngoài tạo ấn tượng chững chạc.',
      tai_dien_huynh:
        'Thuận cho an cư lạc nghiệp, giữ gìn nhà cửa bền vững và quản lý tài sản theo hướng an toàn.',
      phu_the:
        'Đời sống vợ chồng êm ả, đề cao sự tôn trọng và nhịp sống thư thái cùng nhau.',
      phu_tu_no:
        'Cha mẹ an nhàn, con cái nề nếp, quan hệ bạn bè và cộng sự hòa nhã bền lâu.',
      tat_ach:
        'Giữ tâm thế ung dung có lợi cho sức khỏe; cần duy trì vận động hằng ngày tránh lối sống quá tĩnh.',
    },
  },
  'Thiên Tài': {
    name: 'Thiên Tài',
    category: 'phu_tinh_dac_biet',
    polarity: 'cat',
    shortRole: 'Năng khiếu sắc sảo, trí tuệ nhạy bén và khả năng ứng biến nhanh',
    byGroup: {
      menh_phuc:
        'Thông minh, sáng kiến nhanh và dễ nắm bắt cốt lõi vấn đề; càng học hỏi có hệ thống càng phát huy tài năng rõ nét.',
      quan_di:
        'Ghi điểm bằng năng lực chuyên môn nổi bật và giải pháp sáng tạo; ra xã hội dễ tạo dấu ấn cá nhân nhờ sự sắc sảo.',
      tai_dien_huynh:
        'Tạo nguồn thu tốt từ chất xám, tay nghề hoặc ý tưởng khác biệt; biết cách tối ưu giá trị tài sản.',
      phu_the:
        'Người bạn đời thông minh, nhanh nhạy và mang lại nhiều góc nhìn thú vị trong đời sống chung.',
      phu_tu_no:
        'Con cái sáng dạ, dễ gặp bạn bè và cộng sự có năng lực chuyên môn tốt.',
      tat_ach:
        'Tránh làm việc trí óc quá khuya khiến hệ thần kinh căng thẳng; cân bằng giữa học tập và nghỉ ngơi.',
    },
  },
  'Thiên Thọ': {
    name: 'Thiên Thọ',
    category: 'phu_tinh_dac_biet',
    polarity: 'cat',
    shortRole: 'Chững chạc điềm đạm, sức bền lâu dài và phúc thọ an nhiên',
    byGroup: {
      menh_phuc:
        'Chín chắn, nhẫn nại, biết nhìn xa trông rộng và giữ tâm thái khoan thai trước thăng trầm.',
      quan_di:
        'Phát triển sự nghiệp theo đường dài, càng có thâm niên uy tín càng cao; hợp công việc cần sự cẩn trọng và bền bỉ.',
      tai_dien_huynh:
        'Tích lũy tài sản và nhà đất theo tư duy dài hạn, giữ của bền qua nhiều năm.',
      phu_the:
        'Bạn đời chững chạc, điềm đạm (hoặc có sự chênh lệch tuổi tác/trải nghiệm nhất định) giúp hôn nhân bền vững lâu dài.',
      phu_tu_no:
        'Cha mẹ có phúc thọ, quan hệ với bậc trưởng bối thuận hòa, hợp tác làm ăn thiên về bền lâu.',
      tat_ach:
        'Rất tốt tại Tật Ách: hỗ trợ sức bền thể chất, ý thức dưỡng sinh tốt và khả năng hồi phục ổn định.',
    },
  },
  'Thiên Thương': {
    name: 'Thiên Thương',
    category: 'phu_tinh_dac_biet',
    polarity: 'hung',
    shortRole: 'Điểm nhạy cảm hao tổn ở cung Nô Bộc — bài học thận trọng tín nhiệm',
    byGroup: {
      menh_phuc:
        'Nhắc giữ ranh giới cảm xúc lành mạnh để tránh tự làm mình tổn thương vì kỳ vọng quá nhiều ở người ngoài.',
      quan_di:
        'Khi làm việc nhóm hay giao dịch bên ngoài cần quy chuẩn rõ ràng để tránh bị liên lụy vì sai sót của người khác.',
      tai_dien_huynh:
        'Không nên cho vay mượn thiếu ràng buộc hoặc góp vốn cảm tính kẻo hao hụt dòng tiền.',
      phu_the:
        'Tránh để tác động từ bạn bè bên ngoài gây hiểu lầm giữa hai vợ chồng.',
      phu_tu_no:
        'Cố định tại cung Nô Bộc: nhắc nhở đặc biệt cẩn trọng trong việc chọn bạn, quản lý cấp dưới và thẩm định đối tác; luôn phân tách rõ tình cảm cá nhân với lợi ích tiền bạc.',
      tat_ach:
        'Lưu ý giữ sức khỏe tinh thần và tránh căng thẳng kéo dài vì chuyện quan hệ xã hội.',
    },
  },
  'Thiên Sứ': {
    name: 'Thiên Sứ',
    category: 'phu_tinh_dac_biet',
    polarity: 'hung',
    shortRole: 'Điểm nhắc nhở sức khỏe & áp lực kín đáo cố định tại cung Tật Ách',
    byGroup: {
      menh_phuc:
        'Nhắc giữ sự tỉnh táo, tránh tự dồn ép tinh thần và học cách buông bỏ áp lực đúng lúc.',
      quan_di:
        'Cân bằng giữa nhịp làm việc cường độ cao với lịch nghỉ ngơi để không kiệt sức giữa chặng.',
      tai_dien_huynh:
        'Luôn dành quỹ dự phòng chăm sóc sức khỏe và bảo hiểm thiết yếu để chủ động trước phát sinh.',
      phu_the:
        'Cùng bạn đời duy trì lối sống lành mạnh và thăm khám định kỳ cho cả hai.',
      phu_tu_no:
        'Quan tâm nhắc nhở người thân trong gia đình chăm sóc sức khỏe sớm thay vì đợi mệt mới xử lý.',
      tat_ach:
        'Cố định tại cung Tật Ách: đóng vai trò tín hiệu nhắc nhở tôn trọng giới hạn cơ thể, đặc biệt vào các năm Đại Hạn/Lưu Niên kích hoạt, nên giữ chế độ ăn ngủ điều độ và khám sức khỏe định kỳ.',
    },
  },
  'Đẩu Quân': {
    name: 'Đẩu Quân',
    category: 'phu_tinh_dac_biet',
    polarity: 'trung_tinh',
    shortRole: 'Chặt chẽ kỷ luật, tiết kiệm kiểm soát và nghiêm khắc với bản thân',
    byGroup: {
      menh_phuc:
        'Nghiêm túc, sống có khuôn phép, giỏi tự kiểm soát nhưng đôi khi hơi khắt khe hoặc khó tính với chính mình và người xung quanh.',
      quan_di:
        'Mạnh trong kiểm soát chất lượng, quản lý ngân sách, kiểm toán và tuân thủ quy trình nghiêm ngặt.',
      tai_dien_huynh:
        'Cực kỳ giỏi giữ tiền, chi tiêu chừng mực và quản lý nhà cửa gọn gàng ngăn nắp; rất hợp làm tay hòm chìa khóa nhưng cần tránh quá chặt với niềm vui chính đáng.',
      phu_the:
        'Bạn đời sống kỷ luật, biết thu vén gia đình nhưng hơi nguyên tắc; cần thêm sự ấm áp, linh hoạt trong giao tiếp.',
      phu_tu_no:
        'Trong gia đình hay đội ngũ có phong cách quản lý nghiêm cẩn; cần cân bằng giữa kỷ luật và động viên.',
      tat_ach:
        'Chú ý không tự gò ép bản thân quá mức gây căng thẳng thần kinh hoặc rối loạn tiêu hóa.',
    },
  },
  'Thiên Đức': {
    name: 'Thiên Đức',
    category: 'phu_tinh_dac_biet',
    polarity: 'cat',
    shortRole: 'Đức độ quang minh, thiện tâm bảo hộ và hóa giải điều không may',
    byGroup: {
      menh_phuc:
        'Tâm tính lương thiện, cư xử quang minh chính đại nên được người xung quanh quý trọng và dễ gặp may mắn khi làm việc đúng đạo lý.',
      quan_di:
        'Xây dựng uy tín nghề nghiệp sạch sẽ, bền vững; ra ngoài dễ gặp người thiện chí hỗ trợ lúc cần.',
      tai_dien_huynh:
        'Tài lộc và nhà cửa hưởng phúc ấm bình an, giảm nhẹ rủi ro hao tán từ sát tinh.',
      phu_the:
        'Vợ chồng sống nhân hậu, giữ đạo nghĩa và biết nhường nhịn nhau giữ ấm mái nhà.',
      phu_tu_no:
        'Gia đình gốc nhân đức, con cái ngoan hiền, kết giao được bạn bè tử tế đáng tin cậy.',
      tat_ach:
        'Cát tinh hóa giải rất tốt cho sức khỏe tinh thần lẫn thể chất, giảm độ nặng của rủi ro.',
    },
  },
  'Nguyệt Đức': {
    name: 'Nguyệt Đức',
    category: 'phu_tinh_dac_biet',
    polarity: 'cat',
    shortRole: 'Nhân hậu dịu dàng, khéo giữ hòa khí và phúc ấm kín đáo',
    byGroup: {
      menh_phuc:
        'Tâm hồn dịu dàng, giàu lòng trắc ẩn, ứng xử mềm mỏng nên ít tạo kẻ thù và dễ giữ nội tâm an ổn.',
      quan_di:
        'Khéo léo dung hòa tập thể, được đồng nghiệp và đối tác quý mến nhờ sự tinh tế và thiện chí.',
      tai_dien_huynh:
        'Giúp tài chính ổn định êm đềm, bầu không khí trong gia đình nhẹ nhàng, ít va chạm lớn.',
      phu_the:
        'Tăng sự dịu dàng, cảm thông và khả năng hàn gắn trong đời sống vợ chồng.',
      phu_tu_no:
        'Gia đình gốc ấm áp, quan hệ với người thân, cấp dưới và khách hàng dễ giữ được thiện cảm lâu dài.',
      tat_ach:
        'Giúp làm dịu căng thẳng nội tâm và hỗ trợ cơ thể hồi phục êm ái sau giai đoạn mệt mỏi.',
    },
  },
};

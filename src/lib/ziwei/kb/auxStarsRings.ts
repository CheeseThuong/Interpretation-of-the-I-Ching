/**
 * ZiWei Nam Phái Auxiliary Stars Knowledge Base — Part 2: Annual & Prosperity Rings (25 entries)
 * - Vòng Thái Tuế (12): Thái Tuế, Thiếu Dương, Tang Môn, Thiếu Âm, Quan Phù, Tử Phù,
 *                        Tuế Phá, Long Đức, Bạch Hổ, Phúc Đức, Điếu Khách, Trực Phù
 * - Vòng Lộc Tồn – Bác Sĩ (13): Lộc Tồn, Bác Sĩ, Lực Sĩ, Thanh Long, Tiểu Hao, Tướng Quân,
 *                                Tấu Thư, Phi Liêm, Hỷ Thần, Bệnh Phù, Đại Hao, Phục Binh, Quan Phủ
 */

import type { AuxStarPalaceRecord } from './auxStarsCore.js';

export const AUX_STARS_RINGS_KB: Record<string, AuxStarPalaceRecord> = {
  /* ==================== VÒNG THÁI TUẾ (12 SAO) ==================== */
  'Thái Tuế': {
    name: 'Thái Tuế',
    category: 'vong_thai_tue',
    polarity: 'trung_tinh',
    shortRole: 'Chính trực, trọng lý lẽ công bằng, sắc bén ngôn từ và hay tự đặt chuẩn cao',
    byGroup: {
      menh_phuc:
        'Tính cách chính trực, giữ lập trường rõ ràng, thích phân định đúng sai minh bạch; nhưng dễ thẳng lời, nghiêm nghị và hay suy nghĩ nặng về trách nhiệm.',
      quan_di:
        'Rất hợp pháp chế, quản lý công, giảng dạy, kiểm định hoặc vai trò cần tiếng nói uy nghiêm; khi ra xã hội giữ chữ tín nhưng cần mềm giọng để tránh tranh cãi lý lẽ.',
      tai_dien_huynh:
        'Kiếm tiền bằng con đường chính danh, minh bạch; trong giao dịch nhà đất hay tiền bạc với anh em luôn đòi hỏi giấy tờ và nguyên tắc sòng phẳng.',
      phu_the:
        'Đề cao sự trung thực và rõ ràng trong hôn nhân, nhưng hai người dễ tranh luận đúng – sai khá gắt nếu thiếu sự mềm mỏng lắng nghe.',
      phu_tu_no:
        'Cha mẹ, cấp trên hoặc đối tác là người nguyên tắc, trọng chữ tín; mọi hợp tác cần minh bạch điều khoản ngay từ đầu để tránh hiểu lầm pháp lý.',
      tat_ach:
        'Nhắc giữ tâm bình hòa, tránh căng thẳng tinh thần vì ôm đồm trách nhiệm hoặc tranh cãi kéo dài ảnh hưởng giấc ngủ và huyết áp.',
    },
  },
  'Thiếu Dương': {
    name: 'Thiếu Dương',
    category: 'vong_thai_tue',
    polarity: 'cat',
    shortRole: 'Thông minh sáng dạ, nhanh nhẹn ứng biến và hào sảng giúp người',
    byGroup: {
      menh_phuc:
        'Đầu óc sáng sủa, lạc quan, rộng lượng và nhanh nắm bắt vấn đề; đời sống tinh thần ưa sự thẳng thắn, tích cực.',
      quan_di:
        'Xử lý tình huống nhanh nhạy, khéo kết nối và dễ ghi điểm nhờ sự minh bạch, nhiệt tình khi làm việc cùng tập thể hay đối tác bên ngoài.',
      tai_dien_huynh:
        'Nhạy bén nhận ra cơ hội kiếm tiền mới, nhưng cần kiểm soát tính hào phóng chi tiêu cho người khác để giữ lại tích lũy thực.',
      phu_the:
        'Người phối ngẫu sáng sủa, cởi mở và biết tạo không khí tích cực; cần tránh hấp tấp trong các quyết định chung.',
      phu_tu_no:
        'Gia đình, con cái và bạn bè cởi mở, dễ trao đổi; hợp tác công việc diễn ra nhanh gọn khi mục tiêu rõ ràng.',
      tat_ach:
        'Sinh khí tốt, hồi phục nhanh sau mệt mỏi; chú ý giữ mắt và giấc ngủ khi làm việc cường độ cao.',
    },
  },
  'Tang Môn': {
    name: 'Tang Môn',
    category: 'vong_thai_tue',
    polarity: 'hung',
    shortRole: 'Nỗi lo toan âm thầm, tâm trạng trầm lắng và sự bận tâm gia đạo',
    byGroup: {
      menh_phuc:
        'Giàu chiều sâu suy tư nhưng dễ mang nỗi lo xa, hay bận lòng chuyện cũ hoặc nặng gánh lo cho người thân, khiến tinh thần kém thư thái.',
      quan_di:
        'Làm việc có trách nhiệm nhưng dễ thấy áp lực nặng nề hoặc chán nản khi tiến độ chậm; ra ngoài cần giữ khí sắc cởi mở để thu hút năng lượng tích cực.',
      tai_dien_huynh:
        'Hay lo nghĩ về an toàn tài chính và các khoản chi chăm lo gia đạo/nhà cửa; cần dự phòng ngân sách đều đặn để giảm áp lực bất ngờ.',
      phu_the:
        'Đời sống tình cảm dễ vương nỗi buồn thầm lặng hoặc có giai đoạn xa cách, lo toan chuyện gia đình hai bên; cần sẻ chia thường xuyên thay vì giấu kín.',
      phu_tu_no:
        'Nhắc quan tâm thăm hỏi sức khỏe cha mẹ và người thân sớm hơn; với bạn bè hay cộng sự tránh mang tâm trạng nặng nề vào giao tiếp công việc.',
      tat_ach:
        'Lưu tâm hệ hô hấp, khí huyết, cảm giác mệt mỏi trầm lắng và chăm sóc sức khỏe tinh thần bằng vận động ngoài trời có ánh nắng.',
    },
  },
  'Thiếu Âm': {
    name: 'Thiếu Âm',
    category: 'vong_thai_tue',
    polarity: 'cat',
    shortRole: 'Nhân hậu kín đáo, biết nhường nhịn và khéo hóa giải bất đồng',
    byGroup: {
      menh_phuc:
        'Tâm tính hiền hòa, chu đáo, biết nghĩ cho người khác và giải quyết việc khó bằng sự mềm mỏng; nội tâm dễ tìm thấy sự an yên.',
      quan_di:
        'Khéo léo điều hòa mối quan hệ công sở, được lòng đồng nghiệp và đối tác nhờ thái độ khiêm nhường, không tranh công đổ lỗi.',
      tai_dien_huynh:
        'Tích lũy bền bỉ, chi tiêu chừng mực; nhà cửa giữ được nếp ấm cúng yên ả, anh em biết nhường nhịn hỗ trợ nhau.',
      phu_the:
        'Hôn nhân có sự dịu dàng, nhẫn nại và biết lắng nghe; người bạn đời tinh tế, sống tình nghĩa.',
      phu_tu_no:
        'Cha mẹ hiền hòa, con cái tình cảm, bạn bè và cấp dưới dễ gặp người chân thành, thiện chí giúp đỡ âm thầm.',
      tat_ach:
        'Giúp làm dịu sự căng thẳng thể chất và thần kinh; chú ý không nhẫn nhịn quá mức dẫn đến dồn nén cảm xúc.',
    },
  },
  'Quan Phù': {
    name: 'Quan Phù',
    category: 'vong_thai_tue',
    polarity: 'hung',
    shortRole: 'Ràng buộc thủ tục, lý lẽ pháp lý và dễ vướng thị phi giấy tờ',
    byGroup: {
      menh_phuc:
        'Tư duy chặt chẽ, ưa lập luận nhưng dễ bực dọc khi thấy điều bất công và có xu hướng tranh luận gắt khiến tâm trí mệt mỏi.',
      quan_di:
        'Hợp ngành luật, tuân thủ, thanh tra hoặc kiểm soát hồ sơ; nhưng cần giữ chứng từ đầy đủ và tránh tranh cãi công khai để khỏi vướng thị phi công sở.',
      tai_dien_huynh:
        'Mọi giao dịch tài chính, thuế phí và giấy tờ mua bán nhà đất đều phải minh bạch đúng luật; tránh thỏa thuận miệng dễ phát sinh tranh chấp về sau.',
      phu_the:
        'Khi bất đồng dễ nói lý lẽ sắc lạnh như đang tranh tụng; nên dùng thái độ cảm thông thay vì phân định thắng thua.',
      phu_tu_no:
        'Lưu ý hồ sơ hợp đồng với đối tác, cấp trên hoặc khách hàng; giữ chuẩn mực giấy tờ giúp tránh hoàn toàn rắc rối kiện tụng hay hiểu lầm.',
      tat_ach:
        'Căng thẳng do lo nghĩ giấy tờ, thủ tục dễ gây đau đầu, mất ngủ; nên xử lý dứt điểm việc hành chính sớm.',
    },
  },
  'Tử Phù': {
    name: 'Tử Phù',
    category: 'vong_thai_tue',
    polarity: 'hung',
    shortRole: 'Mệt mỏi tiềm ẩn, hao lực âm ỉ và dễ sinh tâm lý chán nản',
    byGroup: {
      menh_phuc:
        'Dễ cảm thấy đuối sức tinh thần khi kéo dài công việc đơn điệu; cần làm mới mục tiêu sống và tránh suy nghĩ bi quan.',
      quan_di:
        'Nhắc kiểm tra kỹ các khâu dễ rò rỉ tiến độ hoặc rủi ro ẩn trong dự án; tránh để công việc tồn đọng kéo dài làm giảm nhiệt huyết.',
      tai_dien_huynh:
        'Cẩn trọng các khoản chi hao hụt âm thầm hoặc tài sản xuống cấp không kịp bảo trì; rà soát định kỳ ngân sách và hiện trạng nhà cửa.',
      phu_the:
        'Tránh để sự bận rộn và im lặng làm nguội dần cảm xúc chung; chủ động tạo thói quen trò chuyện và chăm sóc lẫn nhau.',
      phu_tu_no:
        'Đề phòng hiểu lầm nhỏ tích tụ với bạn bè, cộng sự hoặc sự xa cách dần do ít liên lạc với gia đình gốc.',
      tat_ach:
        'Nhắc không chủ quan với dấu hiệu mệt mỏi kéo dài, suy giảm đề kháng hoặc bệnh cũ tái phát; cần nghỉ ngơi đúng lúc.',
    },
  },
  'Tuế Phá': {
    name: 'Tuế Phá',
    category: 'vong_thai_tue',
    polarity: 'hung',
    shortRole: 'Phản biện mạnh, không chịu khuôn cũ và dễ va chạm quan điểm',
    byGroup: {
      menh_phuc:
        'Cá tính độc lập, hay nhìn ra điểm bất hợp lý của quy trình cũ nhưng dễ bức bối, nói thẳng gay gắt khi bị gò ép.',
      quan_di:
        'Có năng lực phản biện và cải tiến quy trình nếu trình bày kèm số liệu thuyết phục; nhưng nếu phản ứng cảm tính dễ va chạm trực diện với cấp trên hoặc đối tác.',
      tai_dien_huynh:
        'Dễ phát sinh khoản chi sửa chữa, thay mới đồ đạc/nhà cửa hoặc thay đổi kế hoạch tài chính giữa chừng vì không hài lòng phương án cũ.',
      phu_the:
        'Dễ xảy ra cãi vã khẩu thiệt, bất đồng cách sống hoặc lời qua tiếng lại khó nhường nhau; cần học cách góp ý nhẹ nhàng.',
      phu_tu_no:
        'Dễ khác quan điểm với cha mẹ, bậc lớn tuổi hoặc cấp trên; nên chọn thời điểm bình tĩnh để đề xuất giải pháp thay vì phản bác ngay lập tức.',
      tat_ach:
        'Rất đặc trưng ở lưu ý chăm sóc răng miệng, họng, tiêu hóa và giải tỏa cơn bực dọc tránh ảnh hưởng thần kinh.',
    },
  },
  'Long Đức': {
    name: 'Long Đức',
    category: 'vong_thai_tue',
    polarity: 'cat',
    shortRole: 'Hòa khí nhân hậu, đức độ hóa giải trắc trở và biết nhẫn nhịn',
    byGroup: {
      menh_phuc:
        'Tâm tính ôn hòa, thiện lương, biết lấy nhu thắng cương; nhờ ứng xử nhân hậu mà gặp khó thường được hóa giải nhẹ nhàng.',
      quan_di:
        'Tạo uy tín bền vững nhờ phong thái điềm đạm, công tâm; ra ngoài dễ gặp người thiện chí hỗ trợ khi gặp vướng mắc.',
      tai_dien_huynh:
        'Tài lộc đến từ sự chân thành, làm ăn có tâm và giữ chữ tín; gia đạo êm ấm, anh em biết nhường nhịn nhau.',
      phu_the:
        'Hôn nhân giàu lòng bao dung, khi có sóng gió vẫn dễ tìm được tiếng nói chung nhờ thái độ biết nhường bước.',
      phu_tu_no:
        'Cha mẹ nhân hậu, con cái ngoan hiền, cộng sự và khách hàng tôn trọng lối ứng xử văn minh có trước có sau.',
      tat_ach:
        'Phúc tinh giải ách nhẹ: giúp giảm nhẹ áp lực bệnh tật, dễ gặp người chỉ dẫn cách dưỡng sinh và điều trị hiệu quả.',
    },
  },
  'Bạch Hổ': {
    name: 'Bạch Hổ',
    category: 'vong_thai_tue',
    polarity: 'hung',
    shortRole: 'Bản lĩnh quyết liệt, áp lực cao và cảnh báo huyết quang – pháp lý',
    byGroup: {
      menh_phuc:
        'Ý chí cứng cỏi, chịu áp lực tốt, làm việc dứt khoát và có khí chất mạnh; nhưng nội tâm dễ căng cứng, ít chịu chia sẻ nỗi lo.',
      quan_di:
        'Phù hợp công việc đòi hỏi bản lĩnh cao như pháp chế, y tế – phẫu thuật, quản lý khủng hoảng, kỹ thuật hoặc kiểm soát kỷ luật; cần tránh nóng nảy dẫn đến tranh chấp.',
      tai_dien_huynh:
        'Dám chốt thương vụ lớn nhưng cần kiểm soát chặt rủi ro pháp lý trong mua bán nhà đất và hợp đồng tiền bạc; tránh để phát sinh chi phí sự cố bất ngờ.',
      phu_the:
        'Cá tính hai bên dễ sắc cạnh hoặc có giai đoạn áp lực công việc – gia đạo đè nặng lên tình cảm; cần mềm hóa lời nói và chia sẻ áp lực cùng nhau.',
      phu_tu_no:
        'Cấp trên hoặc đối tác nghiêm khắc, yêu cầu cao; chú ý thăm hỏi sức khỏe người thân và hoàn tất đầy đủ hồ sơ giấy tờ khi hợp tác.',
      tat_ach:
        'Cảnh báo rõ về khí huyết, xương khớp, chấn thương khi đi lại hoặc căng thẳng thần kinh cao độ; nên khám sức khỏe tổng quát, đi lại cẩn trọng và tập giãn cơ đều.',
    },
  },
  'Phúc Đức': {
    name: 'Phúc Đức',
    category: 'vong_thai_tue',
    polarity: 'cat',
    shortRole: 'Thiện tâm an lành, phúc khí bảo hộ và giải tỏa muộn phiền',
    byGroup: {
      menh_phuc:
        'Tâm hồn hướng thiện, dễ tìm thấy sự thanh thản và hay gặp may mắn bất ngờ vào lúc cần thiết nhờ gieo duyên lành.',
      quan_di:
        'Làm việc bằng uy tín và cái tâm nên dễ có người giúp đỡ, hóa giải được cạnh tranh xấu khi bước ra môi trường bên ngoài.',
      tai_dien_huynh:
        'Giúp tài chính và nhà cửa giữ được độ bình ổn, tránh được những rủi ro thất thoát nặng; gia đạo có nếp sống hiền hòa.',
      phu_the:
        'Tăng sự ấm áp, vị tha và duyên lành nâng đỡ đời sống hôn nhân qua những giai đoạn thử thách.',
      phu_tu_no:
        'Gia đình gốc có phúc ấm, con cái hiền thảo, dễ kết giao được bạn bè và cộng sự sống có tình có nghĩa.',
      tat_ach:
        'Giúp giảm bớt gánh nặng bệnh tật và nhanh chóng lấy lại cân bằng tinh thần sau căng thẳng.',
    },
  },
  'Điếu Khách': {
    name: 'Điếu Khách',
    category: 'vong_thai_tue',
    polarity: 'hung',
    shortRole: 'Giao tiếp hoạt ngôn, ưa sôi nổi xã giao nhưng dễ hao tán hoặc lỡ lời',
    byGroup: {
      menh_phuc:
        'Nói chuyện lôi cuốn, hoạt bát nhưng đôi khi nói nhanh hơn nghĩ hoặc dễ bị cuốn theo cảm xúc đám đông khiến tinh thần xao nhãng.',
      quan_di:
        'Có duyên bán hàng, truyền thông, kết nối khách hàng nhờ tài ăn nói; tuy nhiên cần giữ lời hứa sát thực tế để tránh mất uy tín vì hứa quá đà.',
      tai_dien_huynh:
        'Dễ tốn tiền cho tiệc tùng, giao tế, sở thích nhất thời hoặc đầu tư mạo hiểm kiểu ăn thua; cần giới hạn ngân sách chi tiêu xã giao rõ ràng.',
      phu_the:
        'Tránh lời nói bông đùa quá trớn hoặc dành quá nhiều thời gian cho cuộc vui bên ngoài khiến bạn đời cảm thấy bị bỏ quên.',
      phu_tu_no:
        'Vòng bạn bè xã giao đông vui nhưng cần phân biệt rõ bạn chơi và đối tác làm ăn thực chất, tránh cả nể mà hao tài.',
      tat_ach:
        'Chú ý giữ sức khi di chuyển xa, hạn chế bia rượu/thức khuya giao tế và phòng va chạm nhỏ do bất cẩn.',
    },
  },
  'Trực Phù': {
    name: 'Trực Phù',
    category: 'vong_thai_tue',
    polarity: 'hung',
    shortRole: 'Tâm lý tự ti hoặc lo xa, dễ gặp trục trặc nhỏ cần kiên nhẫn',
    byGroup: {
      menh_phuc:
        'Thận trọng, hay suy xét thiệt hơn và đôi khi hơi dè dặt trước cơ hội mới; rèn sự tự tin thực tế sẽ giúp phát huy năng lực tốt hơn.',
      quan_di:
        'Công việc đôi lúc gặp vướng mắc hành chính nhỏ hoặc bị chậm công nhận thành tích; cứ kiên trì làm chuẩn sẽ dần chứng minh giá trị.',
      tai_dien_huynh:
        'Chi tiêu thận trọng, dễ lo lắng trước các khoản phát sinh nhỏ; nên dự phòng quỹ cố định để yên tâm xoay xở.',
      phu_the:
        'Đôi khi dễ tự suy diễn hoặc ngại mở lời khi có khúc mắc; trò chuyện chân thành sẽ gỡ bỏ cảm giác bất an nhanh chóng.',
      phu_tu_no:
        'Cần rõ ràng trong phân công trách nhiệm với đồng nghiệp và đối tác để tránh phải gánh phần việc bị sót lại.',
      tat_ach:
        'Chú ý tình trạng mệt mỏi do lo nghĩ vụn vặt và giữ nhịp ăn ngủ đều để cơ thể không bị suy nhược nhẹ kéo dài.',
    },
  },

  /* ==================== LỘC TỒN & VÒNG BÁC SĨ (13 SAO) ==================== */
  'Lộc Tồn': {
    name: 'Lộc Tồn',
    category: 'vong_loc_ton_bac_si',
    polarity: 'cat',
    shortRole: 'Chính tài bảo thủ, kho dự trữ bền chắc, giải ách và kéo theo Kình–Đà giáp hai bên',
    byGroup: {
      menh_phuc:
        'Tính cách cẩn trọng, thực tế, biết tự bảo vệ nguồn lực và có phúc khí tự thân; vì luôn bị Kình Dương – Đà La giáp hai bên nên hơi khép kín, khó mở lòng tuyệt đối.',
      quan_di:
        'Xây dựng sự nghiệp chắc chắn, có chuyên môn hái ra tiền và được tổ chức tin giao quản trị nguồn lực; ra ngoài dễ gặp cơ hội sinh lợi nhưng cũng đi kèm sự dè chừng cạnh tranh.',
      tai_dien_huynh:
        'Đại cát tinh về tích sản và giữ tiền: biết tích cóp bền vững, tạo quỹ dự phòng dày và có duyên tích lũy bất động sản lâu dài (miễn tránh Không Kiếp phá ngay bản cung).',
      phu_the:
        'Bạn đời sống thực tế, biết vun vén kinh tế và chăm lo nền tảng vật chất cho gia đình; cần tránh tính toán quá chặt khiến không khí tình cảm bớt lãng mạn.',
      phu_tu_no:
        'Cha mẹ có nền tảng tích lũy, con cái biết giữ của; trong làm ăn với đối tác và khách hàng thường có dòng lợi ích rõ ràng nhưng cần chia sẻ công bằng.',
      tat_ach:
        'Có khả năng giải ách tốt nhờ nền tảng tài lực và ý thức chăm sóc sức khỏe chủ động; chỉ tránh ôm lo giữ của quá mức gây căng thẳng.',
    },
  },
  'Bác Sĩ': {
    name: 'Bác Sĩ',
    category: 'vong_loc_ton_bac_si',
    polarity: 'cat',
    shortRole: 'Thông minh học rộng, tư duy sắc sảo và giải quyết vấn đề bài bản',
    byGroup: {
      menh_phuc:
        'Ham học hỏi, tư duy logic, biết lắng nghe và phân tích thấu đáo; tâm thế điềm tĩnh giúp giải quyết rắc rối rất êm.',
      quan_di:
        'Rất lợi cho nghiên cứu, học thuật, tư vấn chuyên môn và các vị trí cần kiến thức sâu rộng; ra xã hội dễ được đánh giá là người hiểu chuyện, có trình độ.',
      tai_dien_huynh:
        'Quản lý tiền bạc và kế hoạch mua bán nhà đất bằng sự tìm hiểu kỹ càng, ít khi xuống tiền theo cảm tính đám đông.',
      phu_the:
        'Người bạn đời thông minh, biết lý lẽ và dễ trao đổi sâu về tri thức lẫn định hướng tương lai chung.',
      phu_tu_no:
        'Có duyên gặp thầy giỏi, cố vấn uy tín, con cái sáng dạ và bạn bè thuộc giới học thức.',
      tat_ach:
        'Sáng suốt trong chăm sóc sức khỏe, dễ tìm hiểu đúng kiến thức dưỡng sinh và gặp bác sĩ có chuyên môn vững.',
    },
  },
  'Lực Sĩ': {
    name: 'Lực Sĩ',
    category: 'vong_loc_ton_bac_si',
    polarity: 'cat',
    shortRole: 'Sức bật thực thi, năng lực gánh vác và tinh thần xông xáo',
    byGroup: {
      menh_phuc:
        'Giàu năng lượng hành động, không ngại việc khó và sẵn sàng ra tay giúp đỡ người khác; cần tránh ôm đồm quá sức.',
      quan_di:
        'Thực thi công việc mạnh mẽ, dứt khoát và có sức cày bền; hợp môi trường cần năng lực triển khai thực tế hơn là bàn giấy suông.',
      tai_dien_huynh:
        'Kiếm tiền bằng công sức thực chất, chịu khó gây dựng nhà cửa và tài sản từ bàn tay tự lực.',
      phu_the:
        'Người phối ngẫu tháo vát, chịu thương chịu khó và sẵn sàng gánh vác việc nặng trong gia đình.',
      phu_tu_no:
        'Có cộng sự hoặc cấp dưới chịu khó làm việc; trong gia đình gốc mọi người có tinh thần đỡ đần thực tế.',
      tat_ach:
        'Thể lực khá bền và có sức chịu đựng tốt; nhớ giãn cơ và nghỉ ngơi hợp lý sau vận động mạnh để tránh căng cơ, đau lưng.',
    },
  },
  'Thanh Long': {
    name: 'Thanh Long',
    category: 'vong_loc_ton_bac_si',
    polarity: 'cat',
    shortRole: 'Hanh thông cơ hội, tin vui danh vị và khí sắc thanh tú',
    byGroup: {
      menh_phuc:
        'Tâm thế sáng sủa, lạc quan, phong thái lịch sự và dễ đón tin vui bất ngờ khi kiên trì theo đuổi mục tiêu.',
      quan_di:
        'Rất đẹp cho thi cử, phỏng vấn, ký kết và thăng tiến công việc; ra ngoài dễ gặp quý nhân mở đường và thuận lợi trong giao dịch.',
      tai_dien_huynh:
        'Dòng tiền hanh thông hơn, dễ có duyên thuận khi tìm nhà, cải tạo chỗ ở hoặc đón tin vui tài sản trong gia đình.',
      phu_the:
        'Mang sắc thái hỷ sự, thuận lợi cho chuyện cưới hỏi, gặp người phối ngẫu thanh tú và giữ không khí hôn nhân tươi mới.',
      phu_tu_no:
        'Gia đình dễ đón tin vui, con cái sáng sủa, đối tác và khách hàng mang lại cơ hội hợp tác thuận chiều.',
      tat_ach:
        'Hỗ trợ phục hồi thể trạng nhanh và giữ tinh thần tích cực, nhẹ nhõm.',
    },
  },
  'Tiểu Hao': {
    name: 'Tiểu Hao',
    category: 'vong_loc_ton_bac_si',
    polarity: 'hung',
    shortRole: 'Chi tiêu lặt vặt, luân chuyển nhỏ và tâm lý thích đổi mới nhanh',
    byGroup: {
      menh_phuc:
        'Thoáng tính, không câu nệ tiểu tiết và thích thay đổi trải nghiệm mới; nhưng dễ mất tập trung nếu không quản lý thời gian chặt.',
      quan_di:
        'Hợp ngành thương mại, luân chuyển hàng hóa, dịch vụ năng động; tránh nhảy việc liên tục vì chán nhanh.',
      tai_dien_huynh:
        'Dễ rò rỉ tiền vào các khoản chi tiêu nhỏ hằng ngày, mua sắm theo hứng hoặc phí bảo trì nhà cửa lặt vặt; rất cần theo dõi ngân sách hằng tháng.',
      phu_the:
        'Cần thống nhất thói quen chi tiêu đời thường để tránh bực bội vì những khoản tiêu nhỏ tích tụ lâu ngày.',
      phu_tu_no:
        'Hay chi tiêu đãi bạn bè, mua sắm cho con cái hoặc phát sinh phí giao tế nhỏ trong hợp tác.',
      tat_ach:
        'Chú ý hao sức do thức khuya, ăn uống thất thường hoặc các vấn đề tiêu hóa nhẹ.',
    },
  },
  'Tướng Quân': {
    name: 'Tướng Quân',
    category: 'vong_loc_ton_bac_si',
    polarity: 'cat',
    shortRole: 'Uy phong cầm trịch, khí phách tự tin và tinh thần dẫn đầu',
    byGroup: {
      menh_phuc:
        'Khí phách thẳng thắn, tự tôn cao và có phong thái lãnh đạo tự nhiên; cần giữ sự mềm dẻo để tránh cứng nhắc.',
      quan_di:
        'Thích hợp vai trò quản lý nhóm, điều hành vận hành hoặc đại diện đàm phán; dễ tạo uy tín dẫn dắt khi kết hợp chuyên môn vững.',
      tai_dien_huynh:
        'Chủ động quyết định các thương vụ tài chính hoặc nhà đất lớn; nên tham khảo thêm góc nhìn phản biện trước khi chốt giao dịch.',
      phu_the:
        'Người bạn đời có bản lĩnh, rõ ràng quan điểm và thường muốn đứng ra bảo vệ tổ ấm; cần tránh tranh phần chỉ huy trong nhà.',
      phu_tu_no:
        'Cha mẹ hoặc cấp trên có phong thái nghiêm nghị, quyết đoán; trong quản lý cấp dưới cần kết hợp uy nghiêm với sự lắng nghe.',
      tat_ach:
        'Thể lực khỏe nhưng dễ căng thẳng vùng đầu, huyết áp hoặc vai gáy khi chịu áp lực cầm trịch lâu ngày.',
    },
  },
  'Tấu Thư': {
    name: 'Tấu Thư',
    category: 'vong_loc_ton_bac_si',
    polarity: 'cat',
    shortRole: 'Văn thư chuẩn chỉnh, khéo trình bày và nhạy bén thính giác – ngôn ngữ',
    byGroup: {
      menh_phuc:
        'Óc tinh tế, ăn nói có duyên, viết lách mạch lạc và nhạy cảm với âm thanh, ngữ điệu của người đối diện.',
      quan_di:
        'Rất lợi cho hồ sơ xin việc, báo cáo, truyền thông, biên soạn hợp đồng, giảng dạy và thuyết trình thuyết phục đối tác.',
      tai_dien_huynh:
        'Thuận lợi trong giấy tờ tài chính, sổ đỏ nhà đất và thỏa thuận rõ ràng bằng văn bản; giảm thiểu sai sót hành chính.',
      phu_the:
        'Giao tiếp vợ chồng nhẹ nhàng, khéo dùng lời nói ấm áp để xoa dịu căng thẳng và tăng sự thấu hiểu.',
      phu_tu_no:
        'Hồ sơ giấy tờ với cơ quan/cấp trên trôi chảy; dễ nhận phản hồi tích cực từ khách hàng và đối tác qua thư từ, đề xuất.',
      tat_ach:
        'Giữ gìn thính giác, tai – mũi – họng và hạn chế môi trường quá ồn ào gây căng thẳng thần kinh.',
    },
  },
  'Phi Liêm': {
    name: 'Phi Liêm',
    category: 'vong_loc_ton_bac_si',
    polarity: 'hung',
    shortRole: 'Tốc độ gấp gáp, tin tức lan nhanh và dễ sinh lời đồn bất ngờ',
    byGroup: {
      menh_phuc:
        'Phản xạ nhanh, thích làm gọn việc nhưng dễ vội vàng và hay bị tác động tâm lý bởi tin đồn hay nhận xét xung quanh.',
      quan_di:
        'Tiến độ công việc và thông tin biến chuyển rất nhanh; hợp mảng truyền thông nhanh, kinh doanh năng động nhưng cần kiểm chứng tin tức để tránh thị phi.',
      tai_dien_huynh:
        'Cơ hội lẫn khoản chi đến khá đột ngột; tránh xuống tiền theo tin nóng chưa kiểm chứng khi đầu tư hay giao dịch nhà đất.',
      phu_the:
        'Cẩn trọng lời bàn tán từ người ngoài xen vào chuyện tình cảm; nên nghe trực tiếp từ bạn đời thay vì tin lời đồn.',
      phu_tu_no:
        'Trong môi trường đồng nghiệp, bạn bè dễ phát sinh chuyện truyền tai sai lệch; giữ phát ngôn chừng mực và minh bạch thông tin.',
      tat_ach:
        'Nhắc giữ cẩn trọng khi di chuyển nhanh, phòng va quẹt nhỏ và tránh hấp tấp trong sinh hoạt hằng ngày.',
    },
  },
  'Hỷ Thần': {
    name: 'Hỷ Thần',
    category: 'vong_loc_ton_bac_si',
    polarity: 'cat',
    shortRole: 'Hỷ khí vui vẻ, hóa giải căng thẳng và tăng thiện cảm tự nhiên',
    byGroup: {
      menh_phuc:
        'Tâm hồn vui vẻ, lạc quan, dễ lan tỏa năng lượng tích cực và giúp tinh thần mau chóng vượt qua nỗi buồn.',
      quan_di:
        'Tạo bầu không khí làm việc thân thiện, dễ đón tin vui công việc và gặp thuận lợi trong giao tiếp xã hội.',
      tai_dien_huynh:
        'Thường có khoản lộc vui nhỏ, gia đạo hay có dịp tụ họp mừng vui hoặc không khí trong nhà ấm áp, dễ chịu.',
      phu_the:
        'Tăng duyên tình cảm, hỷ sự cưới hỏi và sự hài hước ấm áp giúp đời sống vợ chồng bớt khô khan.',
      phu_tu_no:
        'Gia đình gốc hòa vui, con cái mang lại nhiều niềm phấn khởi, bạn bè và khách hàng dễ mến.',
      tat_ach:
        'Tinh thần vui vẻ giúp hệ miễn dịch và tiêu hóa ổn định hơn; chú ý giữ vệ sinh tiêu hóa – đường ruột khi ăn uống tiệc tùng.',
    },
  },
  'Bệnh Phù': {
    name: 'Bệnh Phù',
    category: 'vong_loc_ton_bac_si',
    polarity: 'hung',
    shortRole: 'Suy giảm sức bền, hay ốm vặt và dấu hiệu cần nghỉ ngơi sớm',
    byGroup: {
      menh_phuc:
        'Sức bền thể chất và tinh thần dễ xuống dốc nếu thức khuya hay làm việc quá tải; cần giữ nhịp sống điều độ, không cậy sức.',
      quan_di:
        'Dễ có cảm giác uể oải hoặc mất tập trung khi lịch làm việc dày đặc; phân chia khối việc xen kẽ nghỉ ngắn sẽ duy trì hiệu suất tốt hơn.',
      tai_dien_huynh:
        'Nên trích sẵn khoản dự phòng cho chăm sóc sức khỏe và sửa chữa nhà cửa nhỏ phát sinh theo mùa.',
      phu_the:
        'Nhắc hai người quan tâm chăm sóc sức khỏe cho nhau nhiều hơn và tránh để mệt mỏi cơ thể biến thành cáu gắt.',
      phu_tu_no:
        'Lưu ý thăm khám định kỳ cho cha mẹ và con nhỏ; trong công việc tránh nhận thêm việc khi đội ngũ đã quá tải.',
      tat_ach:
        'Tín hiệu trực tiếp nhắc giữ ấm, tăng sức đề kháng, phòng cảm cúm/ốm vặt kéo dài và kiểm tra sức khỏe định kỳ hằng năm.',
    },
  },
  'Đại Hao': {
    name: 'Đại Hao',
    category: 'vong_loc_ton_bac_si',
    polarity: 'hung',
    shortRole: 'Chi tiêu quy mô lớn, biến động tài sản mạnh và tính phóng khoáng',
    byGroup: {
      menh_phuc:
        'Phóng khoáng, nhìn xa và không chịu cảnh tù túng; nhưng dễ hào phóng quá tay hoặc thay đổi kế hoạch lớn khi cảm xúc lên cao.',
      quan_di:
        'Hợp kinh doanh dòng tiền lớn, thương mại xuất nhập khẩu, đầu tư luân chuyển hoặc tái cấu trúc quy mô; cần kiểm soát chặt ngân sách dự án.',
      tai_dien_huynh:
        'Cảnh báo rõ về khoản chi lớn (mua sắm tài sản, sửa nhà, đầu tư hoặc hao hụt nếu tính sai): nên chuyển dòng tiền nhàn rỗi sang tài sản an toàn hoặc chi đầu tư có kế hoạch sinh lời.',
      phu_the:
        'Dễ phát sinh khoản chi lớn cho tổ ấm hoặc chênh lệch quan điểm tiêu dùng giữa hai người; cần bàn bạc minh bạch mọi khoản chi trên mức nhất định.',
      phu_tu_no:
        'Tránh bảo lãnh tài chính, cho bạn bè vay khoản lớn hoặc hùn hạp vốn thiếu kiểm soát dòng tiền.',
      tat_ach:
        'Chú ý hao tổn nguyên khí do làm việc quá sức, giảm cân thất thường hoặc hệ tiêu hóa hấp thụ kém khi căng thẳng.',
    },
  },
  'Phục Binh': {
    name: 'Phục Binh',
    category: 'vong_loc_ton_bac_si',
    polarity: 'hung',
    shortRole: 'Rủi ro ẩn giấu, cạnh tranh ngầm và bài học đề phòng chủ quan',
    byGroup: {
      menh_phuc:
        'Tâm lý cảnh giác cao, có óc quan sát chiều sâu nhưng đôi khi dễ đa nghi hoặc mất bình an nếu quá lo người khác chơi xấu.',
      quan_di:
        'Môi trường làm việc hoặc thị trường bên ngoài dễ có cạnh tranh ngầm, tiểu nhân gièm pha hoặc điều khoản ẩn; cần giữ hồ sơ minh bạch và nói chuyện có chứng cứ.',
      tai_dien_huynh:
        'Đề phòng chi phí ẩn, rủi ro lừa đảo tài chính hoặc khuyết điểm kỹ thuật/pháp lý bị che giấu khi mua bán bất động sản.',
      phu_the:
        'Tránh giữ bí mật gây hiểu lầm hoặc để người thứ ba tác động kín đáo vào tình cảm; minh bạch lịch trình và cảm xúc là cách bảo vệ tốt nhất.',
      phu_tu_no:
        'Cần sàng lọc kỹ đối tác, cộng sự và cấp dưới trước khi giao quyền tài chính hay bí mật nghề nghiệp; không tin tuyệt đối theo cảm tình.',
      tat_ach:
        'Nhắc kiểm tra sức khỏe tầm soát định kỳ để phát hiện sớm các vấn đề tiềm ẩn trước khi bộc phát rõ triệu chứng.',
    },
  },
  'Quan Phủ': {
    name: 'Quan Phủ',
    category: 'vong_loc_ton_bac_si',
    polarity: 'hung',
    shortRole: 'Giám sát hành chính, quy chuẩn chặt chẽ và áp lực thủ tục công quyền',
    byGroup: {
      menh_phuc:
        'Trọng kỷ cương, ý thức rõ về luật lệ nhưng dễ căng thẳng khi phải xử lý nhiều thủ tục rườm rà.',
      quan_di:
        'Hợp làm việc trong tổ chức lớn, hành chính công, pháp chế hoặc kiểm soát tuân thủ; cần bảo đảm quy trình làm việc chuẩn chỉnh để tránh bị nhắc nhở.',
      tai_dien_huynh:
        'Đặt nặng sự hợp lệ về thuế, hóa đơn, sổ sách tài chính và giấy phép xây dựng/mua bán nhà đất.',
      phu_the:
        'Cần tránh thái độ kiểm tra, xét nét như quản lý hành chính trong đời sống vợ chồng.',
      phu_tu_no:
        'Cấp trên hoặc đối tác làm việc rất nguyên tắc theo quy định; mọi thỏa thuận hợp tác nên lập văn bản rõ ràng ngay từ đầu.',
      tat_ach:
        'Áp lực hồ sơ công việc kéo dài dễ gây căng cơ, đau đầu; nên sắp xếp giải quyết thủ tục theo danh mục từng bước.',
    },
  },
};

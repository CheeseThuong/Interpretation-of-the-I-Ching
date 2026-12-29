/**
 * Layer 1B: 7 Major Stars (Thái Âm, Tham Lang, Cự Môn, Thiên Tướng, Thiên Lương, Thất Sát, Phá Quân)
 * × All 12 Palaces × Brightness Nuances (84 curated palace records)
 * + 12-Palace Vô Chính Diệu Matrix (48 contextual variants).
 */

import type { PalaceKey } from '../types.js';
import type { TwelvePalaceMajorMap } from './majorStarsPart1.js';

export const MAJOR_STARS_PART2: Record<string, TwelvePalaceMajorMap> = {
  'Thái Âm': {
    menh: {
      coreInPalace: 'Tâm hồn tinh tế, quan sát sâu sắc, chu đáo, giàu cảm thụ thẩm mỹ và giỏi tích lũy bền bỉ trong thầm lặng.',
      brightNuance: 'Ở cung đêm sáng sủa (Dậu–Sửu) tạo phong thái thanh nhã, điềm tĩnh, rất lợi về tích sản và chiều sâu trí tuệ.',
      dimNuance: 'Ở cung ngày Hãm địa dễ ưu tư kín đáo, hay lo xa cho người thân và tự chịu áp lực âm thầm.',
      watchout: 'Biến sự nhạy cảm thành kế hoạch rõ ràng, tránh giữ quá nhiều suy nghĩ một mình về đêm.',
    },
    phu_mau: {
      coreInPalace: 'Hình tượng người mẹ và nếp chăm sóc dịu dàng trong gia đình có dấu ấn sâu sắc; cấp trên thường tinh tế, chú trọng sự chu đáo và chiều sâu chất lượng.',
      brightNuance: 'Nhận được sự yêu thương, chăm lo tinh tế từ gia đình gốc và dễ gặp người dẫn dắt điềm đạm.',
      dimNuance: 'Người mẹ hoặc gia đình dễ có giai đoạn vất vả thầm lặng; khoảng cách tâm sự cần được chủ động nối lại.',
      watchout: 'Quan tâm chăm sóc tinh thần cho cha mẹ và cẩn trọng độ chính xác chi tiết trong hồ sơ văn thư.',
    },
    phuc_duc: {
      coreInPalace: 'Nội tâm sâu lắng, yêu vẻ đẹp thanh tịnh, có trực giác tốt và khả năng tự nuôi dưỡng sự bình an qua không gian riêng tư.',
      brightNuance: 'Phúc khí êm dịu, tinh thần sâu sắc và tạo hậu thuẫn cực tốt cho tích lũy tài sản ở đối cung Tài Bạch.',
      dimNuance: 'Khi Hãm địa dễ nhạy cảm, hay hoài niệm hoặc bận tâm chuyện gia đạo kéo dài.',
      watchout: 'Giữ giấc ngủ sớm, chăm chút không gian nghỉ ngơi yên tĩnh và tránh suy diễn quá mức.',
    },
    dien_trach: {
      coreInPalace: 'Điền Tài chủ tinh: rất có duyên an cư và tích lũy bất động sản bền vững; thích ngôi nhà ấm áp, tinh tế, sạch đẹp và yên bình.',
      brightNuance: 'Khả năng sở hữu nhà đẹp, tích sản bất động sản tăng giá ổn định và gia đạo êm ấm rất rõ.',
      dimNuance: 'Tích lũy nhà đất diễn ra từ tốn, cần chọn thời điểm chắc chắn về tài chính và pháp lý.',
      watchout: 'Kiểm tra kỹ độ ẩm, ánh sáng và tính minh bạch giấy tờ trước khi mua bán nhà đất.',
    },
    quan_loc: {
      coreInPalace: 'Sự nghiệp hợp nghiên cứu, tài chính dài hạn, bất động sản, nghệ thuật – thiết kế, y dược, giáo dục hoặc công việc cần độ tỉ mỉ và thẩm mỹ cao.',
      brightNuance: 'Uy tín nghề nghiệp bền bỉ, càng dày kinh nghiệm càng được tin cậy ở các vị trí quản trị tài sản hoặc chuyên gia.',
      dimNuance: 'Dễ phải làm việc thầm lặng phía sau sân khấu, cần chủ động thể hiện thành quả rõ hơn.',
      watchout: 'Đặt mục tiêu tăng trưởng rõ ràng thay vì ngại cạnh tranh rồi lùi về phía sau.',
    },
    no_boc: {
      coreInPalace: 'Bạn bè, đồng nghiệp và khách hàng thường nhẹ nhàng, tinh tế, đặc biệt có duyên với tệp khách hàng nữ hoặc ngành dịch vụ – chăm sóc – thẩm mỹ.',
      brightNuance: 'Vòng giao tế ấm áp, có cộng sự chu đáo và khách hàng trung thành lâu dài.',
      dimNuance: 'Dễ cả nể bạn bè hoặc gặp sự hiểu lầm ngầm do hai bên ngại nói thẳng.',
      watchout: 'Trao đổi rõ ràng kỳ vọng và tránh cho người quen vay mượn thiếu thỏa thuận.',
    },
    thien_di: {
      coreInPalace: 'Bước ra xã hội tạo cảm giác dễ chịu, lịch thiệp và kín đáo; hợp phát triển ở môi trường văn minh, làm việc từ xa hoặc công tác trong lĩnh vực dịch vụ – tài chính.',
      brightNuance: 'Ra ngoài dễ được quý nhân (nhất là nữ giới hoặc người lớn tuổi) nâng đỡ êm thấm.',
      dimNuance: 'Khi đi xa dễ nhớ nhà hoặc tốn thời gian thích nghi ban đầu với môi trường quá ồn ào.',
      watchout: 'Chuẩn bị kỹ lịch trình di chuyển buổi tối và chọn môi trường đối ngoại có văn hóa tinh tế.',
    },
    tat_ach: {
      coreInPalace: 'Thuộc Âm Thủy: cần chú ý dưỡng sinh hệ nội tiết, thận – tiết niệu, thị lực, giấc ngủ sâu và những cảm xúc lắng đọng bên trong.',
      brightNuance: 'Cơ thể giữ nhịp điều hòa tốt khi sinh hoạt điều độ và tinh thần thư thái.',
      dimNuance: 'Dễ mệt ngầm, lạnh tay chân, thiếu ngủ sâu hoặc nhạy cảm tâm lý khi phải lo lắng kéo dài.',
      watchout: 'Ngủ đủ giấc trước 23h, giữ ấm cơ thể và chia sẻ nỗi bận tâm thay vì giấu kín.',
    },
    tai_bach: {
      coreInPalace: 'Phú tinh đắc vị: tích lũy tiền bạc âm thầm, đều đặn và bền vững qua tiết kiệm, tài sản dài hạn, bất động sản hoặc chuyên môn tinh tế.',
      brightNuance: 'Dòng tiền càng về sau càng dày, giàu ngầm vững chắc và ít phô trương.',
      dimNuance: 'Kiếm tiền cần sự kiên nhẫn đường dài, tránh sốt ruột chạy theo lợi nhuận nhanh rồi hao hụt.',
      watchout: 'Rà soát sổ sách định kỳ và không để tình cảm chi phối quyết định tài chính.',
    },
    tu_tuc: {
      coreInPalace: 'Con cái thường tinh tế, ngoan ngoãn, giàu cảm xúc nghệ thuật; trong hùn hạp đầu tư chuộng dự án tích lũy dài hạn, dịch vụ hoặc bất động sản.',
      brightNuance: 'Tình cảm cha mẹ – con cái dịu dàng, gắn bó bền chặt và rất biết quan tâm nhau.',
      dimNuance: 'Dễ lo lắng thái quá cho từng bước đi của con hoặc ngại góp ý thẳng với đối tác làm chung.',
      watchout: 'Khuyến khích con tự lập và minh bạch quyền lợi tài chính khi hùn hạp.',
    },
    phu_the: {
      coreInPalace: 'Người phối ngẫu có nét dịu dàng, tinh tế, biết chăm chút tổ ấm và quan tâm chu đáo đến đời sống cảm xúc của bạn đời.',
      brightNuance: 'Hôn nhân êm đẹp, bạn đời mang lại cảm giác bình yên và hỗ trợ tốt về tích lũy gia đình.',
      dimNuance: 'Khi Hãm địa dễ nhạy cảm, hay suy nghĩ ngầm hoặc giận dỗi trong im lặng nếu thiếu sự vỗ về.',
      watchout: 'Chủ động hỏi han cảm xúc thật và xây thói quen chia sẻ thẳng thắn nhưng ấm áp.',
    },
    huynh_de: {
      coreInPalace: 'Anh chị em sống tình cảm, tế nhị; ở vai trò Điền Tài chi khố, Thái Âm sáng giúp kho tiền mặt tích tụ kín đáo và bền bỉ theo năm tháng.',
      brightNuance: 'Năng lực giữ tiền mặt lưu động rất tốt và tình cảm anh em êm thuận, biết chăm lo cho nhau.',
      dimNuance: 'Nếu Hãm địa dễ có khoảng cách tâm sự nhỏ hoặc tốn tiền mặt cho việc gia đình đột xuất.',
      watchout: 'Giữ quỹ tiết kiệm tách biệt và duy trì liên lạc ấm áp với anh chị em.',
    },
  },

  'Tham Lang': {
    menh: {
      coreInPalace: 'Đa tài, năng động, giỏi giao tế xã hội, giàu khát vọng trải nghiệm và luôn nhìn ra cơ hội mới trong những thị trường sôi động.',
      brightNuance: 'Bản lĩnh đối ngoại sắc sảo, linh hoạt ứng biến và càng về trung vận càng chắt lọc được chiều sâu.',
      dimNuance: 'Ở thế Hãm địa dễ phân tán năng lượng vào quá nhiều sở thích hoặc bị cuốn theo cảm hứng ngắn hạn.',
      watchout: 'Chọn đúng 1–2 mũi nhọn dài hạn và duy trì kỷ luật hoàn thành đến cùng.',
    },
    phu_mau: {
      coreInPalace: 'Cha mẹ hoặc cấp trên thường là người năng động, giao tiếp rộng, hiểu tâm lý con người và có nhiều trải nghiệm xã hội thực tế.',
      brightNuance: 'Học được kỹ năng đối nhân xử thế linh hoạt từ gia đình và gặp lãnh đạo cởi mở, chuộng sáng tạo.',
      dimNuance: 'Đôi khi quan điểm sống giữa các thế hệ khác biệt về lối sống hoặc tiêu chuẩn an toàn.',
      watchout: 'Giữ lời hứa và chứng minh kết quả rõ ràng khi làm việc với cấp trên.',
    },
    phuc_duc: {
      coreInPalace: 'Đời sống tinh thần phong phú, yêu thích trải nghiệm mới, nghệ thuật, văn hóa và về sau rất có duyên với triết lý hoặc tu dưỡng chiều sâu.',
      brightNuance: 'Tâm thế cởi mở, giàu sức sống và biết biến khát vọng thành động lực nâng cấp chất lượng đời sống.',
      dimNuance: 'Dễ thấy thiếu thỏa mãn nếu cuộc sống lặp lại đơn điệu, tâm trí hay chạy theo nhiều mong muốn cùng lúc.',
      watchout: 'Tìm niềm vui tinh thần bền vững (học sâu, thiện nguyện, nghệ thuật) thay vì tiêu khiển chóng chán.',
    },
    dien_trach: {
      coreInPalace: 'Ưa không gian sống sinh động, tiện nghi, có gu thẩm mỹ cá tính và thuận tiện giao lưu; có duyên với nhà đất ở khu vực thương mại phát triển.',
      brightNuance: 'Dễ cải thiện chất lượng nơi ở rõ rệt từ trung vận và có khả năng nhìn ra bất động sản giàu tiềm năng.',
      dimNuance: 'Dễ thay đổi trang trí, đổi chỗ ở hoặc chi nhiều cho mua sắm tiện nghi nếu thiếu dự toán.',
      watchout: 'Giữ nếp gia đạo ấm áp và kiểm soát chặt ngân sách khi mua bán, nâng cấp nhà cửa.',
    },
    quan_loc: {
      coreInPalace: 'Sự nghiệp tỏa sáng ở kinh doanh – thương mại, phát triển thị trường, ngoại giao, truyền thông, giải trí, thiết kế sáng tạo hoặc dịch vụ cao cấp.',
      brightNuance: 'Nhạy bén xu hướng, mở rộng khách hàng cực nhanh và dễ tạo bước nhảy vọt khi gặp đúng thời cơ.',
      dimNuance: 'Dễ muốn thử nhiều nghề cùng lúc ở tiền vận, cần tránh ôm đồm làm loãng thương hiệu cá nhân.',
      watchout: 'Gắn sự linh hoạt thương mại với một nền tảng chuyên môn lõi vững chắc.',
    },
    no_boc: {
      coreInPalace: 'Mạng lưới bạn bè, đối tác và khách hàng rất rộng, nhiều màu sắc, sôi nổi giao lưu và mang lại nhiều cơ hội kết nối bất ngờ.',
      brightNuance: 'Dễ thu hút khách hàng tiềm năng, đối tác thương mại và bạn bè đa ngành hỗ trợ mở cửa.',
      dimNuance: 'Vòng xã giao đông nhưng cần sàng lọc kỹ giữa bạn chân thành với mối quan hệ chỉ vui chốc lát.',
      watchout: 'Giữ ranh giới tài chính và chọn lọc đối tác dựa trên uy tín dài hạn.',
    },
    thien_di: {
      coreInPalace: 'Ra ngoài xã hội cực kỳ cuốn hút, năng động, dễ hòa nhập nhiều tầng lớp và càng đi xa giao thương càng mở thêm vận hội.',
      brightNuance: 'Đi xa dễ gặp cơ hội thương mại lớn, được nhiều người quý mến và tạo sức ảnh hưởng mạnh.',
      dimNuance: 'Ra ngoài dễ tốn kém cho giao lưu xã giao hoặc phân tâm trước nhiều lời mời hấp dẫn.',
      watchout: 'Giữ nguyên tắc chọn lọc cuộc hẹn và kiểm soát chi phí tiếp khách, di chuyển.',
    },
    tat_ach: {
      coreInPalace: 'Thuộc Mộc đới Thủy: cần lưu tâm dưỡng sinh hệ gan mật, thận – nội tiết, đường tiêu hóa và cân bằng sinh hoạt khi thường xuyên tiệc tùng hoặc thức khuya.',
      brightNuance: 'Sinh lực dồi dào, thể chất năng động nếu giữ nhịp ăn ngủ và vận động hợp lý.',
      dimNuance: 'Dễ quá tải gan, rối loạn giấc ngủ hoặc mỏi mệt do ăn uống – giao lưu thiếu điều độ.',
      watchout: 'Tiết chế đồ uống có cồn, ngủ đủ giấc và duy trì thể thao đều để giữ sức bền.',
    },
    tai_bach: {
      coreInPalace: 'Rất nhạy với cơ hội thị trường, kiếm tiền từ giao thương, sáng tạo, đa nguồn thu và sẵn sàng nắm bắt xu hướng mới.',
      brightNuance: 'Tài lộc có sức bật lớn từ trung vận, đặc biệt mạnh khi có kỷ luật chốt lời và tích lũy.',
      dimNuance: 'Tiền vào tốt nhưng cũng dễ chi thoáng cho trải nghiệm, giao tế hoặc thử nghiệm đầu tư rủi ro.',
      watchout: 'Tách riêng quỹ tích lũy an toàn không chạm tới trước khi dùng vốn cho cơ hội mới.',
    },
    tu_tuc: {
      coreInPalace: 'Con cái lanh lợi, đa tài, giàu sức hút và thích khám phá; về mặt mở rộng, cung Tử Tức có lực giao tế thứ cấp và sức hút xã hội rất mạnh.',
      brightNuance: 'Con cái năng động, nhiều năng khiếu; các dự án hợp tác sáng tạo – thương mại dễ mở rộng nhanh.',
      dimNuance: 'Cần giữ chừng mực cảm xúc trong giao tế bên ngoài và thận trọng với lời mời góp vốn hấp dẫn quá mức.',
      watchout: 'Hướng năng lượng sáng tạo vào dự án chung minh bạch và giữ chuẩn mực trong các mối quan hệ.',
    },
    phu_the: {
      coreInPalace: 'Người phối ngẫu có sức hút ngoại hình hoặc phong thái năng động, giao tiếp khéo, đa tài và yêu thích cuộc sống phong phú sắc màu.',
      brightNuance: 'Đời sống tình cảm sôi nổi, nhiều cảm xúc tươi mới và hai người có thể cùng phát triển sự nghiệp.',
      dimNuance: 'Ở thế Hãm địa dễ gặp thử thách về sự đào hoa, cái tôi hoặc cảm xúc thay đổi nếu thiếu gắn kết sâu.',
      watchout: 'Kết hôn khi đã chín chắn, giữ ranh giới rõ trong giao tế xã hội và thường xuyên làm mới trải nghiệm chung.',
    },
    huynh_de: {
      coreInPalace: 'Anh chị em năng động, mỗi người có tài lẻ và lối sống phóng khoáng; ở vai trò Điền Tài chi khố, tiền mặt lưu thông nhanh theo nhu cầu trải nghiệm và đầu tư.',
      brightNuance: 'Anh em giỏi xoay xở, có thể hỗ trợ nhau mở rộng quan hệ xã hội và cơ hội làm ăn.',
      dimNuance: 'Kho tiền mặt khó giữ yên nếu hay chi thoáng hoặc đứng ra hùn hạp không kiểm soát.',
      watchout: 'Khóa một phần tiền mặt vào kênh tích lũy định kỳ để giữ thanh khoản bền vững.',
    },
  },

  'Cự Môn': {
    menh: {
      coreInPalace: 'Tư duy phản biện sắc bén, hay truy tìm gốc rễ vấn đề, giỏi lập luận – ngôn ngữ và không dễ tin vào bề nổi hời hợt.',
      brightNuance: 'Ở thế Miếu/Vượng biến khả năng phân tích và lời nói có trọng lượng thành uy tín chuyên gia vững chắc.',
      dimNuance: 'Ở thế Hãm địa dễ mang tâm lý hoài nghi, thẳng lời gây chạnh lòng hoặc vướng thị phi không đáng có.',
      watchout: 'Dùng ngôn từ xây dựng, kiểm chứng dữ kiện trước khi kết luận và lắng nghe nhiều hơn.',
    },
    phu_mau: {
      coreInPalace: 'Cha mẹ hoặc cấp trên thường có quan điểm sắc sảo, thẳng tính, hay góp ý kỹ vào tiểu tiết; cung Văn Thư nhấn mạnh độ chặt chẽ của ngôn từ và hợp đồng.',
      brightNuance: 'Được rèn khả năng lập luận chặt chẽ từ gia đình và làm việc hiệu quả với lãnh đạo trọng lý lẽ.',
      dimNuance: 'Dễ xảy ra tranh luận thẳng hoặc hiểu lầm câu chữ với cha mẹ và cấp trên trực tiếp.',
      watchout: 'Đọc kỹ mọi điều khoản giấy tờ pháp lý và giữ giọng nói ôn hòa khi khác ý kiến với bậc trên.',
    },
    phuc_duc: {
      coreInPalace: 'Nội tâm hay phân tích sâu, dễ bận tâm trước những điều mập mờ chưa rõ trắng đen; tìm thấy sự bình yên khi mọi việc minh bạch.',
      brightNuance: 'Chiều sâu suy ngẫm giúp đưa ra quyết định tài chính và đời sống cực kỳ tỉnh táo, ít bị đánh lừa.',
      dimNuance: 'Khi Hãm địa dễ suy diễn, lo âu kéo dài hoặc nặng lòng vì lời nói vô tình của người khác.',
      watchout: 'Tập buông bớt thói quen mổ xẻ chuyện cũ và chọn môi trường sống cởi mở, ít thị phi.',
    },
    dien_trach: {
      coreInPalace: 'Rất để ý sự yên tĩnh, cách âm, hàng xóm và tính rõ ràng pháp lý của chỗ ở; mua bán nhà đất cần kiểm tra cực kỹ giấy tờ.',
      brightNuance: 'Biết đánh giá sâu giá trị thật của bất động sản, tránh mua hớ và giữ nền nếp nhà cửa rạch ròi.',
      dimNuance: 'Dễ xảy ra tranh luận nhỏ trong nhà hoặc bất tiện với hàng xóm, thủ tục cư trú.',
      watchout: 'Mọi giao dịch thuê mua nhà đất phải công chứng rõ ràng và giữ lời ăn tiếng nói nhẹ nhàng trong mái ấm.',
    },
    quan_loc: {
      coreInPalace: 'Sự nghiệp rất hợp luật – pháp lý, nghiên cứu chuyên sâu, giảng dạy, tư vấn chiến lược, truyền thông, kiểm định, dịch thuật hoặc đàm phán giải pháp.',
      brightNuance: 'Kiếm uy tín và vị thế bằng năng lực thuyết phục sắc bén và chiều sâu chuyên môn khó thay thế.',
      dimNuance: 'Dễ vướng cạnh tranh lời nói, áp lực giải trình hoặc bất đồng quan điểm nơi công sở.',
      watchout: 'Chốt mọi thỏa thuận công việc bằng văn bản và dùng số liệu thay cho tranh cãi cảm tính.',
    },
    no_boc: {
      coreInPalace: 'Vòng giao tế thiên về những người có chiều sâu tư duy, thích trao đổi quan điểm; tuy nhiên rất dễ nảy sinh thị phi nếu không giữ kín thông tin.',
      brightNuance: 'Kết nối được với đối tác trí thức, chuyên gia tư vấn và khách hàng trân trọng sự minh bạch.',
      dimNuance: 'Dễ gặp hiểu lầm lời qua tiếng lại với đồng nghiệp, bạn bè hoặc đối tác thiếu rõ ràng.',
      watchout: 'Hạn chế bàn chuyện riêng của người khác và minh bạch ranh giới trách nhiệm khi hợp tác.',
    },
    thien_di: {
      coreInPalace: 'Bước ra xã hội nổi bật ở khả năng thuyết trình, đàm phán, ngoại giao bằng ngôn từ và năng lực nhìn thấu tâm lý đối phương.',
      brightNuance: 'Đi xa hoặc làm đối ngoại rất thuận cho tư vấn, thương lượng, giảng dạy và mở rộng ảnh hưởng.',
      dimNuance: 'Ra ngoài dễ gặp lời ra tiếng vào hoặc va chạm quan điểm nếu phát ngôn thiếu tiết chế.',
      watchout: 'Giữ phong thái điềm đạm nơi công cộng và xác minh thông tin hai chiều trước khi lên tiếng.',
    },
    tat_ach: {
      coreInPalace: 'Thuộc Âm Thủy chủ khẩu – tiêu hóa và khí huyết: cần lưu tâm dưỡng sinh vùng họng – thanh quản, răng miệng, dạ dày – tiêu hóa và căng thẳng do suy nghĩ nhiều.',
      brightNuance: 'Ý thức tìm hiểu kiến thức chăm sóc sức khỏe kỹ lưỡng nên dễ chủ động phòng ngừa sớm.',
      dimNuance: 'Dễ đau họng, rối loạn tiêu hóa hoặc mất ngủ khi lo lắng, bức bối vì chuyện tranh cãi.',
      watchout: 'Giữ ấm cổ họng, ăn uống đúng bữa và giải tỏa áp lực tinh thần thay vì giữ hoài nghi trong lòng.',
    },
    tai_bach: {
      coreInPalace: 'Thu nhập đến từ năng lực ngôn ngữ, tư vấn chuyên sâu, pháp lý, giảng dạy, đàm phán hoặc giải quyết các bài toán hóc búa.',
      brightNuance: 'Càng đào sâu chuyên môn lõi càng tạo nguồn thu bền vững và thuyết phục được khách hàng lớn.',
      dimNuance: 'Dễ vướng tranh chấp thanh toán, chậm thu hồi công nợ hoặc hiểu lầm điều khoản tài chính.',
      watchout: 'Kiểm tra chặt hợp đồng dịch vụ, mốc thanh toán và tránh đầu tư theo lời đồn miệng.',
    },
    tu_tuc: {
      coreInPalace: 'Con cái thông minh, hay đặt câu hỏi sâu và có chính kiến sớm; trong hùn hạp đầu tư bắt buộc phải minh bạch tuyệt đối điều khoản bằng văn bản.',
      brightNuance: 'Cha mẹ và con cái có thể trò chuyện sâu sắc về tri thức, rèn khả năng tư duy phản biện rất tốt.',
      dimNuance: 'Dễ tranh luận thẳng với con ở tuổi trưởng thành hoặc phát sinh bất đồng hợp đồng khi góp vốn chung.',
      watchout: 'Tôn trọng góc nhìn của con bằng lắng nghe trước khi phản biện; kỵ góp vốn theo lời hứa miệng.',
    },
    phu_the: {
      coreInPalace: 'Người phối ngẫu thường có đầu óc sắc sảo, nói năng rõ ràng, coi trọng sự thẳng thắn và chiều sâu trò chuyện trong đời sống chung.',
      brightNuance: 'Vợ chồng trao đổi thẳng thắn, dễ đồng điệu về quan điểm sống và tư vấn công việc tốt cho nhau.',
      dimNuance: 'Ở thế Hãm địa rất dễ nảy sinh cãi vã vụn vặt, soi xét lời nói hoặc hiểu lầm tích tụ thành khoảng cách.',
      watchout: 'Tránh nói lời sắc cạnh lúc nóng giận; ưu tiên hỏi lại để hiểu đúng ý nhau thay vì suy diễn.',
    },
    huynh_de: {
      coreInPalace: 'Anh chị em có chính kiến mạnh, nói năng thẳng thắn; về vai trò Điền Tài chi khố, cần giữ sổ sách rõ ràng để kho tiền mặt không bị sứt mẻ vì hiểu lầm quyền lợi.',
      brightNuance: 'Anh em góp ý thực chất cho nhau và quản trị quỹ tiền mặt khá thận trọng, chắc chắn.',
      dimNuance: 'Dễ khác quan điểm khi bàn việc chung trong gia đình nếu thiếu sự mềm mỏng.',
      watchout: 'Giữ giao tiếp tôn trọng với anh em và minh bạch rõ mọi khoản chi chung – riêng.',
    },
  },

  'Thiên Tướng': {
    menh: {
      coreInPalace: 'Phong thái lịch thiệp, công minh, trọng chữ tín, khéo dung hòa các bên và có tinh thần trách nhiệm cao với tập thể.',
      brightNuance: 'Đĩnh đạc, đáng tin cậy, dễ trở thành cầu nối điều phối được cả cấp trên lẫn đồng nghiệp nể trọng.',
      dimNuance: 'Ở thế Hãm địa dễ nể nang người quen, để ý thể diện hoặc chịu áp lực từ hai cung giáp kề.',
      watchout: 'Học cách nói không lịch sự khi yêu cầu vượt quá nguyên tắc và sức của mình.',
    },
    phu_mau: {
      coreInPalace: 'Cha mẹ giữ nền nếp lịch sự, trọng lễ nghĩa và chữ tín; cấp trên thường là người chững chạc, đề cao quy chuẩn và hình ảnh chuyên nghiệp.',
      brightNuance: 'Được gia đình rèn tác phong đàng hoàng và dễ được lãnh đạo bảo chứng, nâng đỡ vị thế.',
      dimNuance: 'Cấp trên hoặc bậc trên đôi khi đặt nặng thể diện và thủ tục hành chính khắt khe.',
      watchout: 'Giữ hồ sơ, chứng từ và chữ ký pháp lý luôn chuẩn chỉnh, rõ ràng.',
    },
    phuc_duc: {
      coreInPalace: 'Đời sống tinh thần ưa sự hài hòa, thẩm mỹ, lễ nghĩa và cảm thấy bình yên khi các mối quan hệ xung quanh công bằng, êm đẹp.',
      brightNuance: 'Tâm tính khoan hòa, biết giữ chừng mực và mang lại phúc khí ổn định cho cả tài chính lẫn gia đạo.',
      dimNuance: 'Dễ thấy nặng lòng khi buộc phải đứng giữa giải quyết mâu thuẫn của người khác.',
      watchout: 'Chăm sóc nhu cầu tinh thần của chính mình thay vì luôn ưu tiên làm hài lòng tất cả mọi người.',
    },
    dien_trach: {
      coreInPalace: 'Ưa ngôi nhà tươm tất, chỉn chu, vị trí đàng hoàng và không khí gia đình tôn trọng lễ nghĩa, ngăn nắp.',
      brightNuance: 'Dễ xây dựng cơ ngơi ổn định, gia đạo hòa thuận và giữ được giá trị tài sản nhà đất bền lâu.',
      dimNuance: 'Cần cẩn trọng giấy tờ, ranh giới đất đai và tránh đứng tên hộ tài sản cho người khác.',
      watchout: 'Kiểm tra đầy đủ hồ sơ pháp lý trước khi ký kết mọi giao dịch cư trú hoặc bất động sản.',
    },
    quan_loc: {
      coreInPalace: 'Ấn tinh tại Quan Lộc: rất hợp quản lý điều phối, nhân sự, hành chính, ngoại giao, pháp chế, tư vấn doanh nghiệp, kiểm định chất lượng hoặc đại diện thương hiệu.',
      brightNuance: 'Uy tín nghề nghiệp vững vàng, dễ giữ vị trí quản lý trung – cao cấp và được tin cậy trao quyền ký duyệt.',
      dimNuance: 'Dễ phải gánh trách nhiệm xử lý thủ tục thay người khác hoặc chịu sức ép từ cơ chế tổ chức.',
      watchout: 'Luôn kiểm tra kỹ văn bản trước khi đặt bút ký hoặc đứng ra bảo chứng.',
    },
    no_boc: {
      coreInPalace: 'Bạn bè, đồng nghiệp và đối tác phần lớn đàng hoàng, trọng chữ tín và sẵn sàng hợp tác theo chuẩn mực công bằng.',
      brightNuance: 'Mạng lưới quan hệ văn minh, có cộng sự phò tá đắc lực và khách hàng đáng tin cậy.',
      dimNuance: 'Dễ vì cả nể thể diện mà nhận phần thiệt về mình khi phối hợp với đối tác.',
      watchout: 'Giữ nguyên tắc bình đẳng quyền lợi và tránh bảo lãnh trách nhiệm thay bạn bè.',
    },
    thien_di: {
      coreInPalace: 'Bước ra xã hội tạo ấn tượng lịch lãm, chững chạc và dễ nhận sự tin cậy ngay; rất thuận cho công tác đối ngoại, đại diện và mở rộng quan hệ.',
      brightNuance: 'Ra ngoài dễ gặp quý nhân nâng đỡ, uy tín xã hội cao và thuận lợi khi làm việc liên vùng.',
      dimNuance: 'Cần chú ý môi trường xung quanh vì Thiên Tướng chịu tác động mạnh từ chất lượng cộng đồng nơi đến.',
      watchout: 'Chọn môi trường đối ngoại minh bạch và giữ vững chuẩn mực nghề nghiệp.',
    },
    tat_ach: {
      coreInPalace: 'Thuộc Dương Thủy: cần chú ý dưỡng sinh vùng da liễu, thận – tiết niệu, răng miệng và sự mệt mỏi do phải giữ hình ảnh hoàn hảo trước người khác.',
      brightNuance: 'Biết chăm chút ngoại hình và giữ nhịp sinh hoạt gọn gàng, sạch sẽ nên sức khỏe tương đối ổn định.',
      dimNuance: 'Dễ nhạy cảm da, tiểu tiện hoặc căng thẳng thầm lặng khi gánh quá nhiều kỳ vọng xung quanh.',
      watchout: 'Uống đủ nước, giữ chế độ sinh hoạt điều độ và cho phép bản thân thả lỏng ở nhà.',
    },
    tai_bach: {
      coreInPalace: 'Thu nhập ổn định gắn với uy tín, chức trách, vai trò điều phối hoặc dịch vụ chuyên nghiệp; luôn liên thông chặt với Thiên Phủ để tích lũy đều.',
      brightNuance: 'Dòng tiền rõ ràng, bền vững và có năng lực quản trị ngân sách công bằng, minh bạch.',
      dimNuance: 'Ít phù hợp đầu cơ may rủi; cần cẩn trọng thất thoát nếu nể nang cho vay hoặc bảo lãnh.',
      watchout: 'Tách bạch tiền công – tiền tư và không ký bảo lãnh tài chính thay người khác.',
    },
    tu_tuc: {
      coreInPalace: 'Con cái có tác phong lễ phép, biết giữ chừng mực và chuộng sự công bằng; trong hùn hạp đầu tư đề cao hợp đồng minh bạch và uy tín đối tác.',
      brightNuance: 'Dễ nuôi dưỡng nếp sống văn minh cho con và hợp tác êm đẹp với cộng sự đáng tin.',
      dimNuance: 'Đôi khi quá kỳ vọng vào hình ảnh chỉn chu của con cái khiến cả hai thêm áp lực.',
      watchout: 'Khuyến khích sự chân thành nơi con cái và rà kỹ quyền lợi pháp lý khi góp vốn chung.',
    },
    phu_the: {
      coreInPalace: 'Người phối ngẫu có ngoại hình hoặc tác phong chững chạc, lịch sự, trọng gia đình và thường tương xứng về nền tảng học vấn, công việc.',
      brightNuance: 'Hôn nhân hòa nhã, tôn trọng lẫn nhau và cùng giữ gìn thể diện, nề nếp ấm êm cho tổ ấm.',
      dimNuance: 'Đôi lúc vì giữ ý hoặc sợ mất hòa khí mà ngại nói thẳng những điều chưa vừa lòng.',
      watchout: 'Chia sẻ trung thực cảm xúc thật ngay khi còn nhỏ để tránh dồn nén lâu ngày.',
    },
    huynh_de: {
      coreInPalace: 'Anh chị em sống lịch sự, biết giữ chừng mực và hỗ trợ nhau đàng hoàng; ở vai trò Điền Tài chi khố, kho tiền mặt được quản lý khá ngăn nắp và ổn định.',
      brightNuance: 'Tình cảm anh em hòa thuận, tin cậy và khả năng duy trì thanh khoản gia đình vững vàng.',
      dimNuance: 'Đôi khi vì giữ thể diện với người quen bên ngoài (đối cung Nô Bộc) mà tốn kém khoản chi không cần thiết.',
      watchout: 'Bảo vệ quỹ tiền mặt cốt lõi và tránh chi tiêu vì nể nang xã giao.',
    },
  },

  'Thiên Lương': {
    menh: {
      coreInPalace: 'Điềm đạm, chín chắn sớm, trọng đạo lý, giàu tư chất cố vấn – che chở và thường giữ được cái đầu lạnh khi xử lý khủng hoảng.',
      brightNuance: 'Ở thế Miếu/Vượng có uy tín thanh cao, hay gặp may mắn hóa giải khó khăn và được người xung quanh tìm tới xin lời khuyên.',
      dimNuance: 'Ở thế Hãm địa dễ ưa xê dịch, hay lo chuyện bao đồng cho người khác hoặc hơi bảo thủ theo nguyên tắc cũ.',
      watchout: 'Trao quyền tự chủ cho người khác thay vì luôn tự đứng ra gánh vác hộ.',
    },
    phu_mau: {
      coreInPalace: 'Cha mẹ thường là người sống đạo đức, giàu kinh nghiệm và thích che chở, dạy bảo con cái cẩn thận; cấp trên hay đóng vai người thầy nghiêm nghị nhưng có tâm.',
      brightNuance: 'Nhận được phúc ấm giáo dưỡng rất tốt từ gia đình và dễ gặp bậc tiền bối, lãnh đạo tận tâm dìu dắt.',
      dimNuance: 'Đôi khi cha mẹ hoặc cấp trên hơi truyền thống, kỹ tính và góp ý dài khiến người trẻ thấy gò bó.',
      watchout: 'Lắng nghe giá trị cốt lõi trong lời khuyên của bậc trên, đồng thời trao đổi mềm dẻo về bối cảnh mới.',
    },
    phuc_duc: {
      coreInPalace: 'Ấm tinh tại Phúc Đức: nền tảng tinh thần sâu sắc, giàu lòng trắc ẩn, ưa cuộc sống thanh thản và có năng lực tự hóa giải sóng gió nội tâm rất mạnh.',
      brightNuance: 'Phúc khí dày dặn, tâm an vững vàng và thường nhận được sự nâng đỡ đúng lúc khi gặp chuyện khó.',
      dimNuance: 'Dễ hay lo lắng cho người thân, dòng họ hoặc suy nghĩ nghiêm trọng hóa vấn đề đạo lý.',
      watchout: 'Giữ tâm thế nhẹ nhõm, bao dung cả với chính mình thay vì tự trách quá khắt khe.',
    },
    dien_trach: {
      coreInPalace: 'Có duyên với nhà cửa lâu năm, không gian truyền thống, yên tĩnh và ấm cúng; dễ được gia đình hỗ trợ nền tảng an cư hoặc giữ nhà bền vững.',
      brightNuance: 'Tổ ấm yên bình, thuận lợi kế thừa hoặc tích lũy bất động sản có giá trị sử dụng lâu dài.',
      dimNuance: 'Thường cần tu sửa, nâng cấp nhà cũ hoặc kiên nhẫn tích góp từng bước mới ổn định.',
      watchout: 'Chú ý bảo trì định kỳ kết cấu nhà và cập nhật tiện nghi sinh hoạt hiện đại.',
    },
    quan_loc: {
      coreInPalace: 'Sự nghiệp đặc biệt hợp giáo dục – giảng dạy, y tế – dược phẩm, cố vấn chuyên môn, thanh tra – kiểm toán, pháp lý, nghiên cứu hoặc công tác xã hội.',
      brightNuance: 'Xây dựng uy tín bền vững nhờ chiều sâu kinh nghiệm và đạo đức nghề nghiệp thanh liêm.',
      dimNuance: 'Không hợp kiểu kinh doanh chụp giật; dễ đổi môi trường nếu thấy nơi làm việc thiếu chuẩn mực.',
      watchout: 'Cập nhật công nghệ và phương pháp mới để kinh nghiệm lâu năm luôn sắc bén.',
    },
    no_boc: {
      coreInPalace: 'Bạn bè, đồng nghiệp và đối tác thường chín chắn, lớn tuổi hơn hoặc là người sống nguyên tắc, đáng tin cậy khi cần tham vấn.',
      brightNuance: 'Gặp nhiều bạn tốt, cộng sự trung thực và quý nhân sẵn sàng hỗ trợ lúc gian nan.',
      dimNuance: 'Một số người quen dễ nhờ vả dựa dẫm vào lòng tốt hoặc có sự khác biệt về thế hệ.',
      watchout: 'Giúp người có chừng mực và đặt tiêu chuẩn phối hợp công bằng trong tập thể.',
    },
    thien_di: {
      coreInPalace: 'Bước ra xã hội tạo phong thái đáng tin, điềm đạm và chín chắn; đi xa dễ gặp bậc trưởng bối, người có kinh nghiệm che chở và dẫn đường.',
      brightNuance: 'Xuất hành bình an, được xã hội nể trọng về uy tín và dễ hóa giải trục trặc ngoài dự kiến.',
      dimNuance: 'Khi Hãm địa dễ có nhịp di chuyển nhiều, tự bươn chải trước khi tìm được chỗ đứng yên ổn.',
      watchout: 'Linh hoạt thích nghi văn hóa mới thay vì giữ khuôn mẫu cũ quá cứng nhắc.',
    },
    tat_ach: {
      coreInPalace: 'Ấm tinh giải ách: có sức bền hồi phục tốt; theo ngũ hành Mộc đới Thổ cần lưu tâm dưỡng sinh hệ tiêu hóa – dạ dày, gan mật và xương khớp khi tuổi tăng.',
      brightNuance: 'Sức đề kháng tinh thần tốt, gặp trục trặc sức khỏe thường tìm được thầy giỏi hoặc hướng chăm sóc phù hợp.',
      dimNuance: 'Dễ mệt do ôm lo việc người khác, ăn uống thất thường hoặc căng thẳng dạ dày.',
      watchout: 'Duy trì khám định kỳ, ăn chín uống sôi đều bữa và dành thời gian nghỉ ngơi thực sự.',
    },
    tai_bach: {
      coreInPalace: 'Ấm tinh không chủ làm giàu chộp giật: nguồn thu bền vững nhất đến từ danh tiếng chuyên môn, tư vấn, giáo dục, y dược hoặc quản trị minh bạch.',
      brightNuance: 'Tài chính thanh bạch, đủ đầy ổn định và ít rơi vào cảnh túng thiếu nhờ biết chi tiêu chừng mực.',
      dimNuance: 'Nếu chạy theo đầu cơ rủi ro cao rất dễ vướng tranh cãi hoặc hao tổn tâm sức.',
      watchout: 'Kiên định kiếm tiền bằng uy tín chuyên môn và ưu tiên kênh tích lũy an toàn.',
    },
    tu_tuc: {
      coreInPalace: 'Phong cách nuôi dạy con thiên về dạy đạo lý, làm gương và bảo bọc chu đáo; trong hợp tác đầu tư ưu tiên dự án bền vững, giàu giá trị cộng đồng.',
      brightNuance: 'Con cái hiểu chuyện, sống có nền nếp và gia đình có sự truyền thừa văn hóa tốt đẹp.',
      dimNuance: 'Đôi khi quá lo lắng, nhắc nhở nhiều khiến con cảm thấy thiếu không gian tự thử nghiệm.',
      watchout: 'Tin tưởng để con tự chịu trách nhiệm ở mức phù hợp độ tuổi và minh bạch thỏa thuận hợp tác.',
    },
    phu_the: {
      coreInPalace: 'Người phối ngẫu thường chín chắn, chững chạc (có thể lớn tuổi hơn hoặc trưởng thành hơn tuổi), biết quan tâm che chở và sống trọng tình nghĩa.',
      brightNuance: 'Hôn nhân bền chặt, bạn đời là chỗ dựa tinh thần vững vàng và biết nhường nhịn nhau.',
      dimNuance: 'Đôi khi một bên có xu hướng khuyên bảo kiểu “đàn anh/đàn chị” làm đối phương thấy bị quản.',
      watchout: 'Giữ sự bình đẳng, vui vẻ trong giao tiếp vợ chồng và lắng nghe thay vì chỉ đưa lời khuyên.',
    },
    huynh_de: {
      coreInPalace: 'Anh chị em sống trọng tình nghĩa, hay bảo ban nhau; ở vai trò Điền Tài chi khố, tiền mặt được tích lũy thận trọng, ít tiêu hoang.',
      brightNuance: 'Anh em sẵn lòng nâng đỡ nhau lúc khó khăn và kho tiền mặt có tính phòng thủ rất tốt.',
      dimNuance: 'Đôi khi dễ tranh luận về nguyên tắc sống hoặc tự gánh phần lo toan chung cho gia đình.',
      watchout: 'Hỗ trợ anh em trong giới hạn hợp lý và tôn trọng lựa chọn riêng của mỗi người.',
    },
  },

  'Thất Sát': {
    menh: {
      coreInPalace: 'Bản lĩnh độc lập mạnh mẽ, quyết đoán dứt khoát, dũng khí tiên phong và càng bước vào hoàn cảnh thử thách càng bộc lộ khí phách.',
      brightNuance: 'Ở thế Miếu/Vượng/Đắc địa tạo năng lực cắt quyết sắc bén, chịu tải áp lực cực cao và tự tay dựng nghiệp lớn.',
      dimNuance: 'Ở thế Hãm địa dễ nóng vội, tự tạo cảm giác cô độc hoặc chịu nhiều va chạm khắc nghiệt trước khi trưởng thành.',
      watchout: 'Bổ sung bước kiểm tra rủi ro 24 giờ và lắng nghe cộng sự trước quyết định bước ngoặt.',
    },
    phu_mau: {
      coreInPalace: 'Cha mẹ hoặc cấp trên thường có cá tính mạnh, nghiêm khắc, tự lực cao và dạy con trưởng thành bằng kỷ luật thực tế thay vì nuông chiều.',
      brightNuance: 'Rèn được tinh thần độc lập rất sớm và biết cách làm việc hiệu quả với lãnh đạo quyết liệt.',
      dimNuance: 'Dễ xảy ra khoảng cách hoặc va chạm thẳng thắn giữa hai thế hệ vì cả hai đều có lập trường cứng.',
      watchout: 'Dùng sự điềm tĩnh và kết quả cụ thể khi trao đổi với cha mẹ hoặc cấp trên.',
    },
    phuc_duc: {
      coreInPalace: 'Đời sống tinh thần mang nhịp độ nhanh, luôn muốn hành động và chinh phục mục tiêu mới; khó ngồi yên thụ động khi thấy việc chưa xong.',
      brightNuance: 'Nội lực tinh thần cứng cáp, dám đối diện biến cố và phục hồi ý chí rất nhanh sau thất bại.',
      dimNuance: 'Dễ rơi vào trạng thái căng thẳng kéo dài, tự ép bản thân quá mức và khó thư giãn sâu.',
      watchout: 'Duy trì thể thao vận động mạnh có kiểm soát để xả áp lực và học cách nghỉ đúng lúc.',
    },
    dien_trach: {
      coreInPalace: 'Tự tay gây dựng nhà cửa từ thực lực, không ngại cải tạo mạnh hoặc đổi không gian sống khi sự nghiệp bước sang chặng mới.',
      brightNuance: 'Có quyết tâm cao trong tích sản và dễ sở hữu bất động sản khang trang sau giai đoạn nỗ lực mạnh.',
      dimNuance: 'Tiền vận dễ thay đổi chỗ ở hoặc phát sinh chi phí sửa chữa lớn, không khí gia đạo đôi lúc căng.',
      watchout: 'Giữ hòa khí trong nhà và kiểm tra kỹ pháp lý, dự toán trước khi mua bán hay cải tạo nhà đất.',
    },
    quan_loc: {
      coreInPalace: 'Sự nghiệp hợp kỹ thuật thực chiến, điều hành dự án khai phá, kinh doanh mũi nhọn, an ninh – lực lượng vũ trang, phẫu thuật – cấp cứu hoặc tái cơ cấu vận hành.',
      brightNuance: 'Tỏa sáng ở những bài toán khó nhất, dễ vươn lên vị trí cầm trịch thực chiến bằng kết quả đột phá.',
      dimNuance: 'Môi trường làm việc áp lực lớn, cạnh tranh trực diện và dễ biến động vị trí ở giai đoạn đầu.',
      watchout: 'Xây quy trình quản trị rủi ro rõ ràng và giữ đội ngũ hậu phương tin cậy.',
    },
    no_boc: {
      coreInPalace: 'Bạn bè, đối tác và cấp dưới thường có cá tính mạnh, thẳng thắn; môi trường hợp tác mang tính cạnh tranh cao, rõ thắng – thua.',
      brightNuance: 'Quy tụ được cộng sự gan dạ, làm việc dứt khoát và dám nhận nhiệm vụ áp lực lớn.',
      dimNuance: 'Dễ xảy ra bất đồng gay gắt, nhân sự rời đi đột ngột hoặc đối tác cạnh tranh ngược nếu thiếu ràng buộc.',
      watchout: 'Phân quyền đi kèm cơ chế kiểm soát rõ ràng và hợp đồng minh bạch ngay từ đầu.',
    },
    thien_di: {
      coreInPalace: 'Bước ra xã hội có phong thái mạnh mẽ, độc lập và bản lĩnh xông pha; đi xa lập nghiệp càng va chạm thực tế càng mau trưởng thành.',
      brightNuance: 'Ra ngoài tạo được uy lực rõ rệt, dễ lập công danh khi bước vào thị trường mới đầy thử thách.',
      dimNuance: 'Ra ngoài dễ gặp cạnh tranh gay gắt, áp lực di chuyển nhanh hoặc va chạm nếu nóng tính.',
      watchout: 'Giữ kỷ luật an toàn giao thông và thái độ mềm dẻo trong giao tiếp công cộng.',
    },
    tat_ach: {
      coreInPalace: 'Thuộc Kim đới Hỏa: cần lưu tâm dưỡng sinh vùng hô hấp, xương khớp – cơ gân, huyết áp và phòng ngừa va chạm, chấn thương nhỏ khi làm việc hoặc di chuyển gấp.',
      brightNuance: 'Sức chịu đựng thể lực tốt nhưng dễ chủ quan bỏ qua dấu hiệu mệt mỏi ban đầu.',
      dimNuance: 'Dễ căng cơ, đau nhức xương khớp, nóng trong hoặc kiệt sức đột ngột sau đợt chạy việc căng.',
      watchout: 'Khởi động kỹ khi vận động, tuân thủ an toàn đi lại và khám kiểm tra định kỳ.',
    },
    tai_bach: {
      coreInPalace: 'Kiếm tiền bằng quyết đoán, hành động nhanh và dám nhận dự án khó; biên độ thu nhập có thể bứt phá mạnh theo từng chiến dịch.',
      brightNuance: 'Khả năng xoay chuyển cục diện tài chính sắc bén, biết nắm thời cơ lớn để tăng tài sản.',
      dimNuance: 'Dòng tiền lên xuống mạnh, dễ hao hụt đột ngột nếu quyết định đầu tư quá gấp theo cảm tính.',
      watchout: 'Khóa quỹ dự phòng an toàn tối thiểu 6 tháng và đặt ngưỡng cắt lỗ rõ ràng.',
    },
    tu_tuc: {
      coreInPalace: 'Con cái có cá tính độc lập, mạnh mẽ và sớm bộc lộ bản lĩnh riêng; trong hùn hạp đầu tư chuộng dự án tăng trưởng nhanh nhưng cần kiểm soát rủi ro chặt.',
      brightNuance: 'Rèn cho thế hệ sau sự tự tin, dũng cảm; dự án chung có tốc độ triển khai rất nhanh.',
      dimNuance: 'Dễ xảy ra tranh cãi vì cả cha mẹ lẫn con đều cứng cỏi; hùn hạp dễ đứt gãy nếu thiếu nguyên tắc.',
      watchout: 'Tôn trọng cá tính của con bằng đối thoại bình đẳng và ký hợp đồng cổ đông chặt chẽ.',
    },
    phu_the: {
      coreInPalace: 'Người phối ngẫu có cá tính độc lập, quyết đoán, năng động và không ngại thử thách; tình cảm thường đến nhanh và rõ ràng.',
      brightNuance: 'Hai vợ chồng cùng mạnh mẽ, hỗ trợ nhau bứt phá cuộc sống và tôn trọng sự tự chủ của nhau.',
      dimNuance: 'Dễ nảy sinh va chạm trực diện vì cả hai đều mạnh cái tôi, khó chịu sự kiểm soát gò bó.',
      watchout: 'Tôn trọng khoảng không gian riêng, tránh quyết định chia cắt nóng vội lúc giận dữ.',
    },
    huynh_de: {
      coreInPalace: 'Anh chị em đều tự lập sớm, cá tính thẳng thắn; về vai trò Điền Tài chi khố, tiền mặt thường xoay vòng nhanh phục vụ mục tiêu mở rộng nên cần khóa quỹ dự phòng.',
      brightNuance: 'Anh em độc lập không ỷ lại, có thể hỗ trợ nhau dứt khoát trong tình huống cấp bách.',
      dimNuance: 'Dễ ít gắn bó gần gũi hoặc bất đồng thẳng khi dính chuyện quyền lợi chung; tiền mặt dễ chi mạnh tay.',
      watchout: 'Tách riêng tài khoản tiết kiệm cố định để bảo vệ thanh khoản trước biến động bất ngờ.',
    },
  },

  'Phá Quân': {
    menh: {
      coreInPalace: 'Tinh thần tiên phong cải tổ mạnh mẽ, dám phá bỏ lối mòn cũ để dựng mô hình mới; sống thẳng thắn, ưa trải nghiệm đột phá hơn là lặp lại an phận.',
      brightNuance: 'Ở thế Miếu/Vượng tạo năng lực tái cấu trúc xuất sắc, dám đổi mới đúng lúc để mở cục diện lớn.',
      dimNuance: 'Ở thế Hãm địa dễ nhanh chán, đổi hướng dở dang hoặc hao tốn công sức tích lũy cũ.',
      watchout: 'Chỉ “phá” cái cũ khi đã chuẩn bị xong bản thiết kế “lập” cái mới vững vàng.',
    },
    phu_mau: {
      coreInPalace: 'Gia đình gốc thường từng trải qua thay đổi lớn về nghề nghiệp hoặc chỗ ở; cha mẹ và cấp trên có phong cách thẳng thắn, yêu cầu khả năng tự lập sớm.',
      brightNuance: 'Rèn được tinh thần thích nghi với đổi mới từ nhỏ và hợp với lãnh đạo ưa cải cách.',
      dimNuance: 'Dễ khác biệt quan điểm mạnh với thế hệ trước hoặc thay đổi cấp trên/đơn vị công tác vài lần.',
      watchout: 'Giữ đối thoại tôn trọng với gia đình và chuẩn hóa kỹ văn bản bàn giao khi đổi vị trí.',
    },
    phuc_duc: {
      coreInPalace: 'Nội tâm luôn khao khát thay đổi và tìm kiếm bước ngoặt mới; khó yên lòng với trạng thái trì trệ nhưng cũng dễ tự mệt nếu liên tục xoay hướng.',
      brightNuance: 'Tư duy đột phá giúp dám bỏ cách nghĩ cũ kỹ để mở đường tài lộc và đời sống tươi mới hơn.',
      dimNuance: 'Dễ bồn chồn, bứt rứt, suy nghĩ nhiều về những điều muốn cải tạo mà chưa làm xong.',
      watchout: 'Giữ một vài thói quen tĩnh tâm cố định mỗi tuần để neo lại sự cân bằng tinh thần.',
    },
    dien_trach: {
      coreInPalace: 'Có duyên cải tạo nhà cũ thành mới, mua bán chuyển đổi chỗ ở hoặc thay đổi không gian sống theo từng giai đoạn sự nghiệp.',
      brightNuance: 'Biết nhìn ra tiềm năng nhà đất cần nâng cấp để gia tăng giá trị tài sản đáng kể.',
      dimNuance: 'Dễ tốn chi phí sửa sang phát sinh, chuyển nhà nhiều lần hoặc có giai đoạn gia đạo xáo trộn nhịp sinh hoạt.',
      watchout: 'Lập dự toán dự phòng 15–20% khi sửa nhà và rà kỹ pháp lý trước khi đổi chỗ ở.',
    },
    quan_loc: {
      coreInPalace: 'Sự nghiệp đặc biệt hợp tái cấu trúc doanh nghiệp, công nghệ đổi mới, R&D, xây dựng – sản xuất, phát triển sản phẩm mới hoặc mở thị trường chưa ai làm.',
      brightNuance: 'Ghi dấu ấn đậm nét ở những dự án chuyển đổi khó, biến điểm nghẽn cũ thành lợi thế mới.',
      dimNuance: 'Dễ nhảy việc hoặc đổi mô hình kinh doanh vài lần trước khi tìm được lĩnh vực trụ cột.',
      watchout: 'Hoàn tất trọn vẹn từng giai đoạn dự án để thành quả tích lũy thành uy tín bền vững.',
    },
    no_boc: {
      coreInPalace: 'Vòng bạn bè, đồng nghiệp, nhân sự và khách hàng thường thay đổi mạnh theo từng chặng phát triển; hợp tác tốt nhất trong các dự án ngắn – trung hạn có mục tiêu rõ.',
      brightNuance: 'Kết nối được những cộng sự táo bạo, dám thử nghiệm ý tưởng mới và đột phá thị trường.',
      dimNuance: 'Ở thế Hãm địa rất dễ biến động nhân sự, đối tác đổi ý giữa chừng hoặc hao hụt vì tin sai người.',
      watchout: 'Chia nhỏ mốc nghiệm thu, minh bạch hợp đồng và không phụ thuộc hoàn toàn vào một đối tác duy nhất.',
    },
    thien_di: {
      coreInPalace: 'Bước ra xã hội năng động, thích khai phá địa bàn mới và chấp nhận va chạm để mở lối đi riêng; càng đổi mới môi trường có kế hoạch càng trưởng thành.',
      brightNuance: 'Đi xa lập nghiệp dễ tạo bước ngoặt lớn, vượt khỏi giới hạn môi trường cũ.',
      dimNuance: 'Ra ngoài dễ bôn ba vất vả, lịch trình thay đổi đột ngột hoặc tốn kém chi phí dịch chuyển.',
      watchout: 'Chuẩn bị kỹ phương án dự phòng và tìm hiểu văn hóa địa bàn trước khi mở rộng.',
    },
    tat_ach: {
      coreInPalace: 'Thuộc Âm Thủy chủ tiêu hao và thay đổi: cần chú ý dưỡng sinh hệ tiết niệu – thận, tiêu hóa, răng miệng và trạng thái hao lực khi thức khuya làm việc cường độ cao.',
      brightNuance: 'Khả năng thay đổi thói quen sống dứt khoát khi đã quyết tâm chăm sóc sức khỏe.',
      dimNuance: 'Dễ suy nhược nhanh sau những đợt lao lực dồn sức hoặc rối loạn sinh hoạt do lịch trình thất thường.',
      watchout: 'Giữ lịch ngủ – ăn ổn định và đi khám kiểm tra định kỳ khi thấy cơ thể xuống sức.',
    },
    tai_bach: {
      coreInPalace: 'Dòng tiền vận hành theo kiểu “chi ra trước để đầu tư/đổi mới rồi mới thu về lớn”; ít khi đi ngang phẳng lặng mà thường lên xuống theo chu kỳ dự án.',
      brightNuance: 'Khả năng biến sự cải tổ thành nguồn thu bứt phá rất tốt, đặc biệt khi có Hóa Lộc trợ lực.',
      dimNuance: 'Dễ hao tán vốn vào thử nghiệm dàn trải hoặc chi tiêu mạnh tay trước khi dòng tiền kịp hồi.',
      watchout: 'Tách biệt vốn đầu tư thử nghiệm với quỹ sinh hoạt – tích lũy an toàn.',
    },
    tu_tuc: {
      coreInPalace: 'Con cái thường cá tính, hiếu động, giàu óc khám phá và không thích bị rập khuôn; trong hùn hạp đầu tư dễ thay đổi cơ cấu nên cần điều khoản thoát vốn rõ.',
      brightNuance: 'Khơi mở được tư duy sáng tạo vượt trội cho con và tạo đột phá ở các dự án ươm mầm mới.',
      dimNuance: 'Quá trình đồng hành cùng con cần nhiều kiên nhẫn; góp vốn chung dễ phát sinh hao hụt nếu thiếu kiểm soát.',
      watchout: 'Giữ kỷ luật nhẹ nhàng nhưng nhất quán với con và kiểm soát chặt dòng tiền khi hùn hạp.',
    },
    phu_the: {
      coreInPalace: 'Người phối ngẫu có cá tính rõ nét, thẳng thắn, năng động và ưa lối sống mới mẻ thay vì khuôn phép truyền thống gò bó.',
      brightNuance: 'Hai vợ chồng dám cùng nhau bứt phá, xây dựng cuộc sống năng động và không ngừng làm mới tổ ấm.',
      dimNuance: 'Ở thế Hãm địa dễ trải qua biến động tình cảm hoặc thử thách thấu hiểu cá tính mạnh ở giai đoạn đầu.',
      watchout: 'Kết hôn khi đã chín chắn, thống nhất nguyên tắc tài chính – sinh hoạt và tránh quyết định nóng vội.',
    },
    huynh_de: {
      coreInPalace: 'Anh chị em có cá tính độc lập, lối đi khác biệt nhau rõ rệt; ở vai trò Điền Tài chi khố, dòng tiền mặt dễ xoay chuyển mạnh nên rất cần khóa quỹ tích lũy riêng.',
      brightNuance: 'Anh em tự lập mạnh mẽ và sẵn sàng hỗ trợ tạo bước ngoặt khi gia đình cần thay đổi.',
      dimNuance: 'Dễ khác quan điểm sống với anh em và kho tiền mặt khó đọng lâu nếu để chung tài khoản chi tiêu.',
      watchout: 'Chuyển đều tiền mặt dư sang tài sản tích lũy cố định và giữ ranh giới tài chính minh bạch.',
    },
  },
};

export interface VcdPalaceVariants {
  withTuanTriet: string;
  withBrightNhatNguyet: string;
  withSoloMalefic: string;
  plainBorrowed: string;
}

/**
 * Complete 12-Palace Vô Chính Diệu Matrix (12 palaces × 4 classical structural states = 48 records).
 */
export const VCD_IN_PALACE_KB: Record<PalaceKey, VcdPalaceVariants> = {
  menh: {
    withTuanTriet: 'Cung Mệnh Vô Chính Diệu có Tuần/Triệt trấn giữ như có hàng rào bảo vệ tự nhiên: tư duy linh hoạt, biết quan sát thời thế trước khi hành động và hạn chế được nhiều rủi ro bốc đồng từ sát tinh.',
    withBrightNhatNguyet: 'Cung Mệnh Vô Chính Diệu được Thái Dương – Thái Âm sáng sủa hội chiếu (thế Minh Châu / Nhật Nguyệt chiếu): đầu óc sáng suốt, tầm nhìn rộng mở và dễ hấp thụ tinh hoa môi trường văn minh để tỏa sáng.',
    withSoloMalefic: 'Cung Mệnh Vô Chính Diệu nhưng có sát tinh mạnh độc thủ khiến cá tính sắc cạnh, tự lực sớm và phản ứng mạnh trước ngoại cảnh — rất cần giữ kỷ luật và chọn người đồng hành chín chắn.',
    plainBorrowed: 'Cung Mệnh Vô Chính Diệu không đồng nghĩa với thiếu năng lực, mà biểu thị sự linh hoạt thích nghi cao: cốt cách chịu ảnh hưởng trực tiếp từ chính tinh đối cung Thiên Di chiếu về và chất lượng môi trường bạn lựa chọn.',
  },
  phu_mau: {
    withTuanTriet: 'Cung Phụ Mẫu Vô Chính Diệu gặp Tuần/Triệt trấn giữ giúp giảm bớt va chạm trực diện với cha mẹ và cấp trên, nhưng cũng cho thấy bạn sớm tự lập suy nghĩ, ít dựa dẫm vào nền tảng sẵn có.',
    withBrightNhatNguyet: 'Cung Phụ Mẫu Vô Chính Diệu được Nhật Nguyệt sáng chiếu: gia đình gốc và các bậc dẫn dắt vẫn là điểm tựa tinh thần sáng sủa, giấy tờ văn thư dễ minh bạch khi chủ động kiểm tra.',
    withSoloMalefic: 'Cung Phụ Mẫu Vô Chính Diệu có sát tinh đóng trực tiếp: dễ có khác biệt quan điểm thế hệ hoặc áp lực khắt khe từ cấp trên, đặc biệt cần cẩn trọng khi ký kết hồ sơ pháp lý.',
    plainBorrowed: 'Cung Phụ Mẫu Vô Chính Diệu mượn khí từ đối cung Tật Ách: mối quan hệ với cha mẹ, cấp trên và sự trôi chảy của văn thư phụ thuộc lớn vào cách bạn giữ thái độ điềm tĩnh, minh bạch.',
  },
  phuc_duc: {
    withTuanTriet: 'Cung Phúc Đức Vô Chính Diệu có Tuần/Triệt án ngữ tạo lớp đệm chắn bớt tạp nhiễu tinh thần: tâm thế biết thu liễm, tự lập về giá trị sống và dần an định rõ hơn từ trung vận.',
    withBrightNhatNguyet: 'Cung Phúc Đức Vô Chính Diệu được Nhật Nguyệt sáng chiếu: đời sống tinh thần thoáng đãng, sáng suốt, là nguồn hậu thuẫn rất tốt cho cả Tài Bạch lẫn Phu Thê.',
    withSoloMalefic: 'Cung Phúc Đức Vô Chính Diệu có sát tinh độc thủ: nội tâm dễ suy nghĩ căng, bồn chồn hoặc hay trăn trở chuyện gia đạo — rất cần kỷ luật nghỉ ngơi và dưỡng tâm đều đặn.',
    plainBorrowed: 'Cung Phúc Đức Vô Chính Diệu chịu lực chiếu trực tiếp từ đối cung Tài Bạch: trạng thái bình an tinh thần gắn rất chặt với cảm giác ổn định về tài chính và môi trường sống hằng ngày.',
  },
  dien_trach: {
    withTuanTriet: 'Cung Điền Trạch Vô Chính Diệu gặp Tuần/Triệt: tiền vận thường tự lập từ thuê nhà hoặc thay đổi chỗ ở rồi mới an cư chắc chắn vào trung vận, đồng thời Tuần/Triệt giúp giảm bớt rủi ro tranh chấp nhà đất.',
    withBrightNhatNguyet: 'Cung Điền Trạch Vô Chính Diệu được Nhật Nguyệt sáng chiếu: không gian sống sáng thoáng, từng bước tích lũy được bất động sản vững vàng và bầu không khí gia đình ôn hòa.',
    withSoloMalefic: 'Cung Điền Trạch Vô Chính Diệu có sát tinh đóng trực tiếp: chỗ ở dễ có biến động sửa chữa, di dời hoặc căng thẳng sinh hoạt gia đạo — mọi giao dịch nhà đất phải kiểm tra pháp lý thật kỹ.',
    plainBorrowed: 'Cung Điền Trạch Vô Chính Diệu mượn lực từ đối cung Tử Tức: kế hoạch an cư và không khí gia đạo gắn liền với nhịp phát triển gia đình nhỏ, con cái và các khoản tích lũy chung.',
  },
  quan_loc: {
    withTuanTriet: 'Cung Quan Lộc Vô Chính Diệu có Tuần/Triệt trấn giữ: khởi đầu sự nghiệp có thể chuyển hướng một vài lần để tìm đúng nghề, nhưng nhờ sự linh hoạt và bản lĩnh sàng lọc nên từ trung vận vị thế rất vững.',
    withBrightNhatNguyet: 'Cung Quan Lộc Vô Chính Diệu được Nhật Nguyệt sáng từ Tam Hợp Mệnh – Tài chiếu rọi: sự nghiệp cực kỳ linh hoạt, đa năng, tỏa sáng mạnh khi chọn đúng môi trường tri thức, quản trị hoặc đối ngoại.',
    withSoloMalefic: 'Cung Quan Lộc Vô Chính Diệu có sát tinh độc thủ: con đường công việc mang tính thực chiến, cạnh tranh sắc bén, hợp làm kỹ thuật chuyên sâu, xử lý khủng hoảng hoặc tự mở hướng riêng.',
    plainBorrowed: 'Cung Quan Lộc Vô Chính Diệu mượn chính tinh từ đối cung Phu Thê kết hợp Tam Hợp Mệnh – Tài: bạn không bị bó cứng vào một lối nghề duy nhất mà phát triển mạnh nhất khi chọn đúng môi trường cộng hưởng với thế mạnh bản mệnh.',
  },
  no_boc: {
    withTuanTriet: 'Cung Nô Bộc Vô Chính Diệu có Tuần/Triệt án ngữ: vòng giao tế thiên về tinh gọn ít nhưng chất, tự nhiên sàng lọc bớt mối quan hệ xã giao hời hợt và giảm rủi ro bị lợi dụng.',
    withBrightNhatNguyet: 'Cung Nô Bộc Vô Chính Diệu được Nhật Nguyệt sáng chiếu: dễ gặp bạn bè, đồng nghiệp và khách hàng văn minh, minh bạch, sẵn lòng hỗ trợ thiết thực.',
    withSoloMalefic: 'Cung Nô Bộc Vô Chính Diệu có sát tinh độc thủ: dễ gặp biến động nhân sự, cạnh tranh ngầm từ đồng nghiệp hoặc rủi ro tín nhiệm — tuyệt đối không hợp tác thiếu hợp đồng.',
    plainBorrowed: 'Cung Nô Bộc Vô Chính Diệu chịu lực chiếu từ đối cung Huynh Đệ: chất lượng bạn bè, đối tác và khách hàng biến đổi rõ theo môi trường công việc và mức độ rạch ròi tài chính của bạn.',
  },
  thien_di: {
    withTuanTriet: 'Cung Thiên Di Vô Chính Diệu có Tuần/Triệt trấn giữ (“Vô Chính Diệu đắc Không Vong”): khi bước ra xã hội biết quan sát chậm một nhịp, linh hoạt hòa nhập và có tấm khiên che chắn trước va chạm bốc đồng bên ngoài.',
    withBrightNhatNguyet: 'Cung Thiên Di Vô Chính Diệu được Nhật Nguyệt sáng chiếu: bước ra xã hội dễ tạo thiện cảm, uy tín công khai sáng sủa và thuận lợi cho công tác xa, học tập hoặc mở rộng đối ngoại.',
    withSoloMalefic: 'Cung Thiên Di Vô Chính Diệu có sát tinh độc thủ: môi trường bên ngoài nhiều cạnh tranh trực diện và biến động nhanh — càng chuẩn bị kỹ lịch trình, giấy tờ và giữ tâm tĩnh càng dễ thắng thế.',
    plainBorrowed: 'Cung Thiên Di Vô Chính Diệu tiếp nhận lực chiếu trực tiếp từ đối cung Mệnh: ấn tượng công chúng và kết quả khi đi xa phụ thuộc lớn vào cách bạn phát huy bản lĩnh gốc và chọn đúng cộng đồng hội nhập.',
  },
  tat_ach: {
    withTuanTriet: 'Cung Tật Ách Vô Chính Diệu có Tuần/Triệt trấn giữ được xem là tín hiệu khá lành trong dưỡng sinh: giúp tiết giảm bớt cường độ xung động của sát tinh, miễn là bạn duy trì nhịp sinh hoạt điều độ.',
    withBrightNhatNguyet: 'Cung Tật Ách Vô Chính Diệu được Nhật Nguyệt sáng chiếu: khả năng hồi phục thể lực và tinh thần khá tốt, dễ giữ thói quen sống tích cực và chủ động phòng ngừa từ sớm.',
    withSoloMalefic: 'Cung Tật Ách Vô Chính Diệu có sát tinh đóng trực tiếp: cơ thể và tâm lý kín đáo dễ phản ứng nhạy khi căng thẳng hoặc thiếu ngủ — cần ưu tiên kiểm tra sức khỏe định kỳ và xả stress đều.',
    plainBorrowed: 'Cung Tật Ách Vô Chính Diệu mượn lực chiếu từ đối cung Phụ Mẫu: sức bền thể chất và tâm lý riêng tư chịu ảnh hưởng mạnh từ lối sống hằng ngày, di truyền nền tảng và áp lực công việc.',
  },
  tai_bach: {
    withTuanTriet: 'Cung Tài Bạch Vô Chính Diệu có Tuần/Triệt án ngữ: tiền bạc tiền vận tích lũy chậm và buộc tự lực quản trị chặt, nhưng càng về trung vận càng giữ của chắc nhờ rút ra kỷ luật tài chính sớm.',
    withBrightNhatNguyet: 'Cung Tài Bạch Vô Chính Diệu được Nhật Nguyệt sáng chiếu: có nhiều kênh tạo thu nhập linh hoạt nhờ uy tín và chuyên môn, tiền bạc lưu thông thoáng và minh bạch.',
    withSoloMalefic: 'Cung Tài Bạch Vô Chính Diệu có sát tinh độc thủ: dòng tiền biến động mạnh theo từng đợt đột phá — hợp kiếm tiền thực chiến nhưng bắt buộc phải khóa quỹ dự phòng để tránh hao hụt đột ngột.',
    plainBorrowed: 'Cung Tài Bạch Vô Chính Diệu mượn chính tinh từ đối cung Phúc Đức: cách kiếm tiền và giữ tiền phản ánh trực tiếp tư duy giá trị, độ bình an tinh thần và uy tín công việc ở tam hợp Quan Lộc.',
  },
  tu_tuc: {
    withTuanTriet: 'Cung Tử Tức Vô Chính Diệu gặp Tuần/Triệt: phong cách đồng hành với con cái đề cao sự tự lập sớm; trong hùn hạp đầu tư nên thận trọng và ưu tiên tự chủ vốn ở tiền vận.',
    withBrightNhatNguyet: 'Cung Tử Tức Vô Chính Diệu được Nhật Nguyệt sáng chiếu: không khí nuôi dạy con cái cởi mở, sáng sủa và các dự án hợp tác sáng tạo dễ đi theo hướng minh bạch.',
    withSoloMalefic: 'Cung Tử Tức Vô Chính Diệu có sát tinh độc thủ: cần kiên nhẫn lắng nghe khi nuôi dạy con, giữ ranh giới chuẩn mực trong giao tế thứ cấp và tuyệt đối thận trọng khi góp vốn chung.',
    plainBorrowed: 'Cung Tử Tức Vô Chính Diệu chịu lực chiếu từ đối cung Điền Trạch: đời sống con cái và hiệu quả các dự án hợp tác gắn chặt với nền nếp ổn định của gia đình.',
  },
  phu_the: {
    withTuanTriet: 'Cung Phu Thê Vô Chính Diệu có Tuần/Triệt trấn giữ: nhân duyên tiền vận thường trải qua giai đoạn thử thách hoặc kết hôn muộn một nhịp sẽ chín chắn và bền vững hơn nhiều.',
    withBrightNhatNguyet: 'Cung Phu Thê Vô Chính Diệu được Nhật Nguyệt sáng chiếu: dễ gặp người phối ngẫu có nền tảng văn minh, tư duy sáng sủa và biết chia sẻ công việc – gia đình.',
    withSoloMalefic: 'Cung Phu Thê Vô Chính Diệu có sát tinh độc thủ: tình cảm dễ đến nhanh nhưng cũng dễ va chạm cái tôi — tôn trọng không gian riêng và chọn thời điểm cam kết chín chắn là chìa khóa giữ bền.',
    plainBorrowed: 'Cung Phu Thê Vô Chính Diệu mượn chính tinh từ đối cung Quan Lộc: cơ duyên gặp gỡ và tính cách người phối ngẫu gắn bó rất chặt với môi trường sự nghiệp và quỹ đạo phấn đấu của chính bạn.',
  },
  huynh_de: {
    withTuanTriet: 'Cung Huynh Đệ Vô Chính Diệu có Tuần/Triệt án ngữ: anh chị em thường mỗi người tự lập một phương ít dựa dẫm nhau; về Điền Tài chi khố, cần chủ động tạo kỷ luật tiết kiệm tự động để kho tiền mặt dày dần.',
    withBrightNhatNguyet: 'Cung Huynh Đệ Vô Chính Diệu được Nhật Nguyệt sáng chiếu: tình cảm anh em hòa nhã, minh bạch và khả năng luân chuyển thanh khoản tiền mặt khá thuận lợi.',
    withSoloMalefic: 'Cung Huynh Đệ Vô Chính Diệu có sát tinh độc thủ: cần giữ ranh giới tài chính rạch ròi với anh em/cộng sự ngang hàng để kho tiền mặt dự phòng không bị rút mỏng đột xuất.',
    plainBorrowed: 'Cung Huynh Đệ Vô Chính Diệu mượn khí từ đối cung Nô Bộc: quan hệ anh em và độ dày của kho tiền mặt chịu ảnh hưởng trực tiếp từ chất lượng vòng giao tế và các mối hợp tác bên ngoài.',
  },
};

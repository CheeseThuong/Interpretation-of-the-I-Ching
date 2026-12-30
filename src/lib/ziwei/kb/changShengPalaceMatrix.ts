/**
 * Complete 144-Cell Matrix: 12 Đất Vòng Trường Sinh × 12 Cung Chức Năng (Phase 2).
 *
 * Every single `(stage, palaceKey)` cell is handcrafted specifically for that exact domain
 * in plain, practical Vietnamese — zero shared templates, zero off-scope star names.
 */

import type { PalaceKey } from '../types.js';

export type ChangShengStageName =
  | 'Tràng Sinh'
  | 'Mộc Dục'
  | 'Quan Đới'
  | 'Lâm Quan'
  | 'Đế Vượng'
  | 'Suy'
  | 'Bệnh'
  | 'Tử'
  | 'Mộ'
  | 'Tuyệt'
  | 'Thai'
  | 'Dưỡng';

export const CHANG_SHENG_STAGES_12: readonly ChangShengStageName[] = [
  'Tràng Sinh',
  'Mộc Dục',
  'Quan Đới',
  'Lâm Quan',
  'Đế Vượng',
  'Suy',
  'Bệnh',
  'Tử',
  'Mộ',
  'Tuyệt',
  'Thai',
  'Dưỡng',
] as const;

export interface ChangShengPalaceCell {
  stage: ChangShengStageName;
  palaceKey: PalaceKey;
  shortTooltip: string;
  detailedMeaning: string;
  practicalAdvice: string;
}

type RawCell = Omit<ChangShengPalaceCell, 'stage' | 'palaceKey'>;

const RAW_MATRIX: Record<ChangShengStageName, Record<PalaceKey, RawCell>> = {
  'Tràng Sinh': {
    menh: {
      shortTooltip: 'Mệnh đóng đất Tràng Sinh: sinh khí dồi dào, tư duy cầu tiến, giàu sức sống và độ bền đường dài.',
      detailedMeaning:
        'Bản mệnh có nền sinh lực tươi mới, tính tình rộng rãi, ham học hỏi và luôn giữ được niềm tin vào khởi đầu mới. Khi gặp khó khăn bạn có sức bật tự nhiên tốt, càng đi đường dài càng tích tụ được nội lực vững vàng.',
      practicalAdvice:
        'Duy trì thói quen rèn luyện thể chất và học thêm kỹ năng mới đều đặn để nuôi dưỡng đà tăng trưởng bền bỉ.',
    },
    phu_mau: {
      shortTooltip: 'Phụ Mẫu tại Tràng Sinh: gia đình giàu sinh khí, cha mẹ sống cởi mở, nâng đỡ tinh thần từ sớm.',
      detailedMeaning:
        'Mối liên kết với cha mẹ, bậc trưởng bối và cấp trên mang sắc thái ấm áp, giàu sức sống và hướng thiện. Gia phong thường chú trọng nuôi dưỡng nếp sống lành mạnh, tạo nền xuất phát tương đối thuận lợi về giáo dưỡng.',
      practicalAdvice:
        'Giữ thói quen thăm hỏi, tri ân cha mẹ và học hỏi kinh nghiệm từ những người lãnh đạo có tâm.',
    },
    phuc_duc: {
      shortTooltip: 'Phúc Đức tại Tràng Sinh: nguồn phúc khí nảy nở, tâm tính lạc quan và dễ gặp may mắn đúng lúc.',
      detailedMeaning:
        'Đời sống tinh thần dồi dào sinh khí, tâm hồn rộng mở nên ít chấp niệm lâu vào chuyện buồn. Dòng họ có nền nếp hướng thiện, bản thân càng sống tử tế càng dễ gặp cơ duyên thuận lợi trong lúc cần thiết.',
      practicalAdvice:
        'Nuôi dưỡng thói quen thiện nguyện nhỏ đều đặn và giữ không gian nghỉ ngơi tinh thần thoáng đãng.',
    },
    dien_trach: {
      shortTooltip: 'Điền Trạch tại Tràng Sinh: nhà cửa sáng sủa, có duyên mở rộng nơi ở và gia tăng tích sản dần.',
      detailedMeaning:
        'Môi trường sống thường thông thoáng, dễ sinh khí hoặc có xu hướng nâng cấp, mở mang chỗ ở ngày một khang trang hơn. Gia đạo có nhịp sinh hoạt tươi mới, có duyên tích lũy dần tài sản đất đai theo thời gian.',
      practicalAdvice:
        'Ưu tiên không gian sống nhiều ánh sáng tự nhiên, cây xanh và tích lũy bất động sản theo từng nấc an toàn.',
    },
    quan_loc: {
      shortTooltip: 'Quan Lộc tại Tràng Sinh: sự nghiệp có sức bật khởi đầu tốt, càng làm lâu càng mở rộng quy mô.',
      detailedMeaning:
        'Công việc giàu dư địa phát triển, dễ đón nhận dự án mới hoặc mở ra hướng đi mới đầy triển vọng. Bạn hợp với các môi trường năng động nơi sáng kiến được ghi nhận và có lộ trình thăng tiến dài hạn.',
      practicalAdvice:
        'Chủ động đề xuất sáng kiến và xây dựng nền tảng chuyên môn sâu ngay từ giai đoạn đầu sự nghiệp.',
    },
    no_boc: {
      shortTooltip: 'Nô Bộc tại Tràng Sinh: vòng bạn bè, cộng sự ngày càng mở rộng, nhiều người trẻ trung nhiệt tình.',
      detailedMeaning:
        'Các mối quan hệ đồng nghiệp, khách hàng và cộng sự thường có nhịp tăng trưởng tích cực, dễ kết giao với người năng động, giàu năng lượng. Hợp tác làm việc nhóm thường khởi đầu thuận lợi và nhiều ý tưởng mới.',
      practicalAdvice:
        'Xây dựng mạng lưới cộng sự đa thế hệ và thiết lập nguyên tắc phân công minh bạch ngay từ đầu.',
    },
    thien_di: {
      shortTooltip: 'Thiên Di tại Tràng Sinh: bước ra ngoài dễ gặp đất lành, có cơ duyên mở rộng tầm nhìn ở phương xa.',
      detailedMeaning:
        'Khi rời vùng an toàn, đi công tác hoặc phát triển ở môi trường mới, bạn dễ đón được luồng sinh khí thuận lợi. Hình ảnh bên ngoài tạo cảm giác thân thiện, cởi mở nên dễ được người lạ giúp đỡ.',
      practicalAdvice:
        'Mạnh dạn mở rộng giao lưu liên vùng hoặc tham gia cộng đồng chuyên môn lớn hơn để đón cơ hội mới.',
    },
    tat_ach: {
      shortTooltip: 'Tật Ách tại Tràng Sinh: nền tảng thể chất có sức hồi phục nhanh, ít bị suy kiệt kéo dài.',
      detailedMeaning:
        'Khả năng tự phục hồi của cơ thể và tinh thần nhìn chung khá tốt; nếu chẳng may ốm vặt hay mệt mỏi thì chỉ cần nghỉ ngơi đúng cách sẽ nhanh lấy lại phong độ. Tuy nhiên không nên vì thấy khỏe mà sinh hoạt thiếu điều độ.',
      practicalAdvice:
        'Giữ nhịp ăn ngủ khoa học và vận động đều đặn để bảo toàn sức bền tự nhiên lâu dài.',
    },
    tai_bach: {
      shortTooltip: 'Tài Bạch tại Tràng Sinh: dòng tiền sinh sôi đều đặn, biết mở thêm nguồn thu mới theo thời gian.',
      detailedMeaning:
        'Tài chính mang tính tăng trưởng tự nhiên như cây non lớn dần thành cổ thụ: không nhất thiết giàu đột ngột sau một đêm nhưng dòng tiền liên tục được bồi đắp và tái đầu tư hiệu quả.',
      practicalAdvice:
        'Áp dụng cơ chế trích lập tiết kiệm và tái đầu tư đều đặn hàng tháng để tận dụng sức mạnh lãi kép.',
    },
    tu_tuc: {
      shortTooltip: 'Tử Tức tại Tràng Sinh: duyên con cái tươi sáng, con cháu lanh lợi và dự án chung dễ nảy mầm.',
      detailedMeaning:
        'Đường con cái mang sinh khí tốt, con nhỏ thường giàu năng lượng, ham học hỏi và mang lại nhiều niềm vui cho gia đình. Với công việc, các dự án khởi tạo hoặc đào tạo lớp kế cận dễ bén rễ nhanh.',
      practicalAdvice:
        'Khuyến khích sự tự lập, tò mò lành mạnh của con trẻ và dành thời gian đồng hành chất lượng.',
    },
    phu_the: {
      shortTooltip: 'Phu Thê tại Tràng Sinh: tình cảm có sức sống lâu bền, càng chung sống càng biết làm mới nhau.',
      detailedMeaning:
        'Mối quan hệ hôn nhân mang hơi thở tích cực, hai người dễ cùng nhau trưởng thành và tạo dựng cuộc sống ngày một khởi sắc. Ngay cả khi có bất đồng nhỏ, cả hai vẫn còn thiện chí hàn gắn và bước tiếp.',
      practicalAdvice:
        'Duy trì những thói quen hẹn hò nhỏ và cùng nhau đặt mục tiêu chung mỗi năm để giữ lửa hôn nhân.',
    },
    huynh_de: {
      shortTooltip: 'Huynh Đệ tại Tràng Sinh: tình cảm anh chị em hòa thuận, dòng tiền mặt dự phòng sinh sôi dần.',
      detailedMeaning:
        'Anh chị em hoặc bạn bè thân thiết có sự tương trợ lành mạnh, dễ động viên nhau cùng tiến bộ. Xét ở góc độ kho tiền mặt, khả năng tích lũy vốn lưu động có xu hướng tăng dần qua từng giai đoạn.',
      practicalAdvice:
        'Giữ sự kết nối ấm áp với anh chị em và duy trì quỹ dự phòng riêng tách bạch cho gia đình.',
    },
  },

  'Mộc Dục': {
    menh: {
      shortTooltip: 'Mệnh đóng đất Mộc Dục: tinh tế, yêu cái đẹp, cảm xúc nhạy bén nhưng dễ đổi ý khi thiếu điểm tựa.',
      detailedMeaning:
        'Bạn có gu thẩm mỹ rõ nét, chú trọng diện mạo, sống giàu cảm xúc và dễ tạo sức hút tự nhiên trong đám đông. Điểm cần rèn là tính nhất quán, vì tâm trạng và hứng thú đôi khi thay đổi nhanh theo môi trường xung quanh.',
      practicalAdvice:
        'Chuyển hóa sự nhạy bén thẩm mỹ thành kỹ năng sáng tạo hoặc giao tiếp chuyên nghiệp, đồng thời giữ kỷ luật hoàn thành mục tiêu.',
    },
    phu_mau: {
      shortTooltip: 'Phụ Mẫu tại Mộc Dục: cha mẹ sống giàu cảm xúc, quan tâm hình thức nhưng cách giao tiếp dễ nhạy cảm.',
      detailedMeaning:
        'Không khí gia đình hoặc quan hệ với cấp trên có nhiều yếu tố cảm tính, đôi lúc nồng ấm gần gũi nhưng cũng dễ giận hờn vì lời nói thiếu khéo léo. Cha mẹ thường coi trọng nếp sống sạch đẹp, chỉn chu.',
      practicalAdvice:
        'Giao tiếp mềm mỏng, giữ lễ nghi tinh tế và tránh tranh luận vào lúc hai bên đang căng thẳng cảm xúc.',
    },
    phuc_duc: {
      shortTooltip: 'Phúc Đức tại Mộc Dục: đời sống tinh thần giàu lãng mạn, dễ bị chi phối bởi cảm xúc và sở thích riêng.',
      detailedMeaning:
        'Bạn có nhu cầu tận hưởng cái đẹp, âm nhạc, nghệ thuật và không gian sống dễ chịu để cân bằng tâm lý. Tuy nhiên tâm trạng dễ xao động theo chuyện tình cảm hoặc lời khen chê bên ngoài nếu thiếu điểm tựa nội tâm.',
      practicalAdvice:
        'Duy trì một bộ môn nghệ thuật hoặc thiền thở nhẹ nhàng để làm lắng cảm xúc thay vì chạy theo hưởng thụ nhất thời.',
    },
    dien_trach: {
      shortTooltip: 'Điền Trạch tại Mộc Dục: thích trang hoàng nhà cửa đẹp mắt, dễ sửa sang hoặc thay đổi chỗ ở vài lần.',
      detailedMeaning:
        'Bạn rất quan tâm đến thẩm mỹ không gian sống, thích nhà cửa sạch đẹp, gần khu vực tiện ích, sông nước hoặc dịch vụ chăm sóc đời sống. Chỗ ở có xu hướng được tân trang, làm mới hoặc chuyển đổi theo từng chặng đời.',
      practicalAdvice:
        'Kiểm tra kỹ hệ thống cấp thoát nước, chống ẩm mốc trong nhà và lập ngân sách rõ ràng mỗi khi sửa sang nội thất.',
    },
    quan_loc: {
      shortTooltip: 'Quan Lộc tại Mộc Dục: hợp nghề sáng tạo, làm đẹp, dịch vụ tinh tế; dễ đổi việc khi hết cảm hứng.',
      detailedMeaning:
        'Sự nghiệp dễ khởi sắc trong các ngành đòi hỏi gu thẩm mỹ, truyền thông, thiết kế, chăm sóc khách hàng, ẩm thực hoặc nghệ thuật. Nếu làm công việc quá khô khan lặp lại, bạn dễ chán nản và muốn đổi môi trường.',
      practicalAdvice:
        'Chọn lĩnh vực cho phép thể hiện dấu ấn sáng tạo nhưng vẫn gắn với quy trình đo lường hiệu quả rõ ràng.',
    },
    no_boc: {
      shortTooltip: 'Nô Bộc tại Mộc Dục: dễ kết bạn với người duyên dáng, phóng khoáng; cần rõ ranh giới tình cảm – công việc.',
      detailedMeaning:
        'Môi trường bạn bè, đồng nghiệp thường sôi nổi, có nhiều người hoạt bát, tinh tế về ngoại hình và giao tiếp. Tuy vậy các mối quan hệ dễ xen lẫn cảm tính hoặc chuyện thị phi tình cảm nếu không giữ chuẩn mực rõ ràng.',
      practicalAdvice:
        'Giữ ranh giới lành mạnh giữa đồng nghiệp và đời tư, tránh vướng vào những câu chuyện đồn đoán chốn công sở.',
    },
    thien_di: {
      shortTooltip: 'Thiên Di tại Mộc Dục: ra ngoài dễ gây thiện cảm nhờ phong thái cuốn hút nhưng cũng dễ bị chú ý lời ra tiếng vào.',
      detailedMeaning:
        'Khi giao tiếp xã hội, bạn dễ nổi bật nhờ diện mạo chỉn chu, cách ứng xử mềm mại và sức hút tự nhiên với người khác giới. Đi xa dễ có những trải nghiệm thú vị nhưng cần giữ sự tỉnh táo trước lời mời gọi thiếu thực chất.',
      practicalAdvice:
        'Chăm chút phong thái chuyên nghiệp, giữ nguyên tắc ứng xử chừng mực để sức hút cá nhân trở thành uy tín xã hội.',
    },
    tat_ach: {
      shortTooltip: 'Tật Ách tại Mộc Dục: dễ nhạy cảm da liễu, dị ứng, hệ bài tiết – nội tiết và dễ nhiễm lạnh khi sinh hoạt thất thường.',
      detailedMeaning:
        'Cơ thể khá nhạy cảm với thay đổi môi trường, nguồn nước, mỹ phẩm hoặc thời tiết: dễ gặp các vấn đề về da liễu, dị ứng, hệ bài tiết – nội tiết/sinh lý, hoặc dễ nhiễm lạnh và suy nhược khi thức khuya, cảm xúc thất thường. Ngoài yếu tố thể chất, trạng thái tâm lý và thói quen chăm sóc bản thân ảnh hưởng trực tiếp tới sức đề kháng.',
      practicalAdvice:
        'Giữ cân bằng cảm xúc, chú trọng vệ sinh cá nhân, uống đủ nước ấm, ngủ đúng giờ và kiểm tra định kỳ nội tiết – da liễu.',
    },
    tai_bach: {
      shortTooltip: 'Tài Bạch tại Mộc Dục: tiền bạc xoay vòng nhanh, dễ chi mạnh cho ngoại hình, trải nghiệm và sở thích cá nhân.',
      detailedMeaning:
        'Bạn có khả năng kiếm tiền tốt từ các lĩnh vực dịch vụ, thẩm mỹ, giao tiếp hoặc xu hướng thị trường, nhưng tiền vào cũng dễ chảy ra cho ăn mặc, làm đẹp, quà tặng và hưởng thụ cảm xúc nếu thiếu kế hoạch giữ tiền.',
      practicalAdvice:
        'Tách riêng tài khoản tiết kiệm cố định ngay khi nhận thu nhập và đặt hạn mức rõ ràng cho chi tiêu cảm tính.',
    },
    tu_tuc: {
      shortTooltip: 'Tử Tức tại Mộc Dục: con cái khéo léo, giàu cảm xúc nghệ thuật nhưng cần rèn nếp sinh hoạt kỷ luật từ nhỏ.',
      detailedMeaning:
        'Con cái thường có ngoại hình sáng, thích cái đẹp và nhạy cảm với thái độ của cha mẹ. Trong hợp tác góp vốn, dễ hào hứng khởi đầu nhanh nhưng cần quản lý cảm xúc để không bỏ dở giữa chừng.',
      practicalAdvice:
        'Lắng nghe cảm xúc của con một cách tôn trọng đồng thời thiết lập thói quen sinh hoạt đều đặn ngay từ sớm.',
    },
    phu_the: {
      shortTooltip: 'Phu Thê tại Mộc Dục: tình cảm lãng mạn, coi trọng ngoại hình và cảm xúc; cần giữ ranh giới trước cám dỗ bên ngoài.',
      detailedMeaning:
        'Đời sống tình cảm giàu sắc thái lãng mạn, hai người dễ bị thu hút bởi ngoại hình, sự tinh tế và cảm xúc nồng nhiệt. Tuy nhiên cả hai bên đều dễ nhạy cảm với sự mới mẻ bên ngoài, nên nếu thiếu sự sẻ chia thẳng thắn sẽ dễ sinh ghen tuông hoặc lung lay.',
      practicalAdvice:
        'Giữ ranh giới minh bạch với các mối quan hệ khác giới và ưu tiên đối thoại chân thành thay vì im lặng suy diễn.',
    },
    huynh_de: {
      shortTooltip: 'Huynh Đệ tại Mộc Dục: anh em có cá tính cảm tính khác nhau, tiền mặt dự phòng dễ hụt vì chi tiêu hứng thú.',
      detailedMeaning:
        'Anh chị em thường có gu sống riêng, dễ thân thiết nhưng cũng dễ chạnh lòng nếu thiếu tinh tế trong ứng xử. Về phương diện kho tiền mặt, thanh khoản có xu hướng dao động theo các đợt mua sắm hoặc đầu tư theo trào lưu.',
      practicalAdvice:
        'Tôn trọng phong cách sống riêng của anh em và khóa một phần quỹ dự phòng vào kênh khó rút tùy hứng.',
    },
  },

  'Quan Đới': {
    menh: {
      shortTooltip: 'Mệnh đóng đất Quan Đới: sớm ý thức về danh dự, chuẩn mực, phong thái chững chạc và khát vọng khẳng định vị thế.',
      detailedMeaning:
        'Bạn có ý thức tự trọng cao, coi trọng hình ảnh cá nhân, học vấn và vị trí xã hội. Càng trưởng thành phong thái càng đĩnh đạc, thích làm việc có quy củ và có khả năng gánh vác vai trò đại diện.',
      practicalAdvice:
        'Giữ sự cầu thị song hành với lòng tự tôn để uy tín cá nhân được xây dựng trên thực lực vững chắc.',
    },
    phu_mau: {
      shortTooltip: 'Phụ Mẫu tại Quan Đới: cha mẹ nề nếp, coi trọng học vấn, lễ nghĩa và sớm rèn kỷ luật trưởng thành.',
      detailedMeaning:
        'Gia đình đề cao danh dự, giáo dục và phép tắc ứng xử; cha mẹ hoặc cấp trên thường có vị thế nhất định và đặt kỳ vọng cao ở bạn. Chính khuôn khổ này giúp bạn sớm hình thành tác phong chuyên nghiệp.',
      practicalAdvice:
        'Trân trọng nền nếp gia đình đồng thời trao đổi ôn hòa để cân bằng kỳ vọng của trưởng bối với định hướng riêng.',
    },
    phuc_duc: {
      shortTooltip: 'Phúc Đức tại Quan Đới: coi trọng thanh danh dòng họ, tâm hướng về các giá trị chuẩn mực và đạo lý.',
      detailedMeaning:
        'Đời sống tinh thần gắn liền với niềm tự hào về uy tín và phẩm giá; bạn cảm thấy an lòng nhất khi công việc và cách sống được xã hội tôn trọng. Đôi khi hơi đặt nặng sĩ diện nên dễ tự tạo áp lực cho mình.',
      practicalAdvice:
        'Phân biệt giữa uy tín thực chất và áp lực giữ thể diện hình thức để tâm trí luôn nhẹ nhõm.',
    },
    dien_trach: {
      shortTooltip: 'Điền Trạch tại Quan Đới: nhà cửa khang trang, ngay ngắn, ưu tiên vị trí đẹp và môi trường văn minh.',
      detailedMeaning:
        'Bạn có xu hướng chọn nơi ở sạch sẽ, có tính thẩm mỹ nghiêm trang, hàng xóm trí thức hoặc gần trung tâm hành chính, trường học. Gia phong coi trọng trật tự, nếp nhà rõ ràng.',
      practicalAdvice:
        'Giữ giấy tờ nhà đất chuẩn chỉnh pháp lý và duy trì không khí ấm áp bên cạnh nếp nhà quy củ.',
    },
    quan_loc: {
      shortTooltip: 'Quan Lộc tại Quan Đới: lộ trình công danh rõ nét, dễ đạt chức danh, bằng cấp hoặc vai trò quản lý trung – cao cấp.',
      detailedMeaning:
        'Đất Quan Đới rất hợp cung Quan Lộc vì tượng trưng cho mũ áo và chức vị: bạn có tố chất đi theo con đường chính quy, bài bản, dễ xây dựng thương hiệu cá nhân uy tín trong cơ quan hoặc tổ chức lớn.',
      practicalAdvice:
        'Đầu tư nghiêm túc cho bằng cấp, chứng chỉ chuyên ngành và phong thái lãnh đạo mẫu mực.',
    },
    no_boc: {
      shortTooltip: 'Nô Bộc tại Quan Đới: kết giao nhiều đồng nghiệp, đối tác có trình độ, tác phong chuyên nghiệp và trọng thể diện.',
      detailedMeaning:
        'Vòng quan hệ xã hội thiên về những người làm việc bài bản, có chức danh hoặc tiêu chuẩn cao. Khi hợp tác, sự minh bạch, đúng hẹn và tôn trọng vai trò của nhau là chìa khóa tạo nên mối liên kết lâu bền.',
      practicalAdvice:
        'Ứng xử lịch thiệp, giữ đúng cam kết và ghi nhận xứng đáng đóng góp của cộng sự.',
    },
    thien_di: {
      shortTooltip: 'Thiên Di tại Quan Đới: ra ngoài giữ phong thái đĩnh đạc, dễ được xã hội nể trọng và mời đảm nhận vai trò đại diện.',
      detailedMeaning:
        'Hình ảnh của bạn trước công chúng hoặc đối tác mang nét chỉn chu, đáng tin cậy. Đi ra ngoài làm việc dễ tiếp xúc với giới chuyên môn, tổ chức uy tín và mở rộng danh tiếng cá nhân.',
      practicalAdvice:
        'Chuẩn bị kỹ phong thái trình bày, giao tiếp đối ngoại vì ấn tượng đầu tiên mở ra rất nhiều cánh cửa tốt.',
    },
    tat_ach: {
      shortTooltip: 'Tật Ách tại Quan Đới: thể lực nhìn chung ổn định nhưng dễ căng thẳng vai gáy, huyết áp nhẹ do áp lực trách nhiệm.',
      detailedMeaning:
        'Sức khỏe nền khá vững khi giữ nhịp sống đều đặn, song thói quen tự đặt tiêu chuẩn cao và gồng gánh thể diện dễ gây căng cơ cổ vai gáy, đau đầu căng thẳng hoặc rối loạn giấc ngủ nhẹ.',
      practicalAdvice:
        'Giải tỏa áp lực bằng thể thao nhịp độ vừa và cho phép bản thân nghỉ ngơi trọn vẹn sau giờ làm việc.',
    },
    tai_bach: {
      shortTooltip: 'Tài Bạch tại Quan Đới: tiền bạc gắn liền với uy tín nghề nghiệp, chức vị và nguồn thu chính danh.',
      detailedMeaning:
        'Nguồn tài chính ổn định và tăng tiến theo nấc thang danh tiếng, chuyên môn hoặc vị trí quản lý. Bạn phù hợp kiếm tiền theo con đường minh bạch, chuẩn mực hơn là những khoản lợi nhuận chụp giật thiếu uy tín.',
      practicalAdvice:
        'Dùng uy tín nghề nghiệp làm đòn bẩy tăng thu nhập và luôn giữ hồ sơ thuế, tài chính trong sạch.',
    },
    tu_tuc: {
      shortTooltip: 'Tử Tức tại Quan Đới: con cái sáng dạ, sớm ý thức tự trọng và có năng lực học hành bài bản.',
      detailedMeaning:
        'Con trẻ thường thích được tôn trọng như người lớn, sớm bộc lộ tinh thần trách nhiệm và năng lực tổ chức. Với các mối hợp tác, chọn đối tác có danh tiếng tốt sẽ giúp dự án đi đường dài vững chắc.',
      practicalAdvice:
        'Tạo môi trường giáo dục nền nếp nhưng khuyến khích đối thoại bình đẳng thay vì áp đặt mệnh lệnh.',
    },
    phu_the: {
      shortTooltip: 'Phu Thê tại Quan Đới: bạn đời có phong thái đàng hoàng, coi trọng gia phong, danh dự và sự tương xứng.',
      detailedMeaning:
        'Mối quan hệ hôn nhân đề cao sự tôn trọng lẫn nhau, nề nếp gia đình và hình ảnh đẹp trước hai bên họ hàng. Tuy nhiên cần tránh vì cái tôi hay sĩ diện mà ngại xin lỗi khi xảy ra va chạm.',
      practicalAdvice:
        'Đề cao sự tôn trọng nơi công cộng và giữ sự mềm mại, ấm áp khi trở về sau cánh cửa gia đình.',
    },
    huynh_de: {
      shortTooltip: 'Huynh Đệ tại Quan Đới: anh chị em có chí tiến thủ, tôn trọng ranh giới; kho tiền mặt được quản lý có quy củ.',
      detailedMeaning:
        'Anh chị em thường tự giác gây dựng vị thế riêng, cư xử đàng hoàng và giữ thể diện cho gia đình. Tài chính dự phòng có xu hướng được hoạch định rõ mục tiêu, ít chi tiêu bừa bãi.',
      practicalAdvice:
        'Duy trì sự tôn trọng độc lập với anh em và tiếp tục quản trị quỹ thanh khoản theo kế hoạch định kỳ.',
    },
  },

  'Lâm Quan': {
    menh: {
      shortTooltip: 'Mệnh đóng đất Lâm Quan: bản lĩnh tự chủ cao, năng lực thực thi mạnh mẽ và tinh thần sẵn sàng gánh vác lớn.',
      detailedMeaning:
        'Khí lực bản mệnh đang ở độ chín đầy sinh động: bạn suy nghĩ thực tế, hành động dứt khoát, không ngại nhận trách nhiệm và có khả năng tự đứng trên đôi chân của mình để gây dựng sự nghiệp.',
      practicalAdvice:
        'Kết hợp sức mạnh hành động với kỹ năng lắng nghe và ủy quyền để tiến xa mà không bị quá tải cá nhân.',
    },
    phu_mau: {
      shortTooltip: 'Phụ Mẫu tại Lâm Quan: cha mẹ tự lập, bản lĩnh, giàu kinh nghiệm sống và là tấm gương về tinh thần trách nhiệm.',
      detailedMeaning:
        'Bậc sinh thành hoặc cấp trên trực tiếp thường là người có năng lực thực tế, tự chủ và quyết đoán. Bạn học được từ họ tác phong làm việc nghiêm túc, dù đôi lúc khoảng cách thế hệ tạo nên sự thẳng tính.',
      practicalAdvice:
        'Trân trọng tinh thần tự lập được truyền lại và chia sẻ thành quả công việc để cha mẹ yên tâm.',
    },
    phuc_duc: {
      shortTooltip: 'Phúc Đức tại Lâm Quan: nội tâm vững vàng, tự tin làm chủ cuộc sống và phúc khí sinh ra từ hành động thiết thực.',
      detailedMeaning:
        'Tâm lý ổn định, ít trông chờ may rủi thụ động mà tin vào luật nhân quả qua nỗ lực thực tế. Bạn tìm thấy niềm vui sâu sắc khi tự tay hoàn thành mục tiêu có ích cho gia đình và cộng đồng.',
      practicalAdvice:
        'Biết dừng lại tận hưởng thành quả sau mỗi chặng nỗ lực để đời sống tinh thần thêm phong phú.',
    },
    dien_trach: {
      shortTooltip: 'Điền Trạch tại Lâm Quan: tự lực tạo lập cơ ngơi vững chãi, nhà cửa có khí thế thịnh vượng và giá trị bền lâu.',
      detailedMeaning:
        'Đất Lâm Quan mang lại sức nâng rất tốt cho nhà cửa và tài sản cố định: bạn có năng lực tự gây dựng bất động sản bằng chính sức lao động, nơi ở ngày càng tiện nghi và có giá trị gia tăng tốt.',
      practicalAdvice:
        'Lập lộ trình tích sản rõ ràng theo từng giai đoạn 3–5 năm, ưu tiên tài sản có giá trị khai thác thực tế.',
    },
    quan_loc: {
      shortTooltip: 'Quan Lộc tại Lâm Quan: khí thế sự nghiệp mạnh mẽ, dễ nắm thực quyền, đứng đầu bộ phận hoặc tự lập nghiệp vững vàng.',
      detailedMeaning:
        'Đây là một trong những đất đẹp nhất cho sự nghiệp: bạn có năng lực thực chiến sắc bén, dám nghĩ dám làm và sớm chứng tỏ năng lực dẫn dắt. Dù làm chuyên gia đầu ngành, quản lý cấp cao hay tự khởi nghiệp, bạn đều có sức bật rất tốt.',
      practicalAdvice:
        'Chủ động đón nhận những dự án mũi nhọn và xây dựng đội ngũ kế cận tin cậy để mở rộng quy mô bền vững.',
    },
    no_boc: {
      shortTooltip: 'Nô Bộc tại Lâm Quan: quy tụ được cộng sự giỏi giang, thực chiến và có năng lực tự chủ trong công việc.',
      detailedMeaning:
        'Bạn bè, nhân sự và đối tác thường là những người có năng lực thật, làm được việc và có tham vọng phát triển rõ ràng. Nếu biết trao quyền công bằng, đây là mạng lưới hậu thuẫn cực kỳ đắc lực.',
      practicalAdvice:
        'Xây dựng cơ chế chia sẻ lợi ích minh bạch và tôn trọng năng lực chuyên môn của đồng đội.',
    },
    thien_di: {
      shortTooltip: 'Thiên Di tại Lâm Quan: bước ra xã hội dễ tạo vị thế vững vàng, càng đi xa hoặc va chạm lớn càng bật lên năng lực.',
      detailedMeaning:
        'Môi trường bên ngoài là sân khấu lý tưởng để bạn thể hiện bản lĩnh: giao tiếp tự tin, đàm phán sắc sảo và dễ nắm bắt cơ hội tại các thị trường rộng lớn hơn quê nhà.',
      practicalAdvice:
        'Đừng ngại nhận nhiệm vụ đối ngoại, mở thị trường mới hoặc phát triển sự nghiệp ở các trung tâm kinh tế lớn.',
    },
    tat_ach: {
      shortTooltip: 'Tật Ách tại Lâm Quan: sức bền thể lực tốt, ít ốm vặt nhưng dễ làm việc quá sức do quá tin vào sức khỏe bản thân.',
      detailedMeaning:
        'Nền tảng sức khỏe dẻo dai và khả năng chịu áp lực cao. Rủi ro lớn nhất không nằm ở thể trạng yếu mà ở thói quen làm việc cường độ dày kéo dài khiến cơ thể tích lũy mệt mỏi ngầm.',
      practicalAdvice:
        'Lập lịch khám sức khỏe định kỳ mỗi năm và phân bổ đều nhịp làm việc – nghỉ ngơi thay vì dồn sức quá mức.',
    },
    tai_bach: {
      shortTooltip: 'Tài Bạch tại Lâm Quan: năng lực kiếm tiền chủ động, nguồn thu tăng trưởng vững nhờ thực lực và quyền quyết định.',
      detailedMeaning:
        'Khả năng tạo lập tài chính mạnh mẽ, dòng tiền có gốc rễ rõ ràng từ công sức, chuyên môn hoặc kinh doanh thực chất. Bạn biết nắm bắt cơ hội sinh lời và giữ được thế chủ động về kinh tế.',
      practicalAdvice:
        'Đa dạng hóa danh mục tích lũy an toàn bên cạnh nguồn thu chính để tài sản tăng trưởng đều qua mọi chu kỳ.',
    },
    tu_tuc: {
      shortTooltip: 'Tử Tức tại Lâm Quan: con cái sớm trưởng thành, tự tin, có năng lực độc lập và chí hướng rõ ràng.',
      detailedMeaning:
        'Thế hệ sau mang khí chất mạnh mẽ, dám tự quyết và sớm có chính kiến trong học tập lẫn nghề nghiệp. Các dự án hợp tác chiến lược có cơ sở phát triển thành quả cụ thể.',
      practicalAdvice:
        'Làm người cố vấn tin cậy thay vì kiểm soát chi tiết để con cái phát huy tối đa tinh thần tự chủ.',
    },
    phu_the: {
      shortTooltip: 'Phu Thê tại Lâm Quan: bạn đời bản lĩnh, tự chủ kinh tế và đồng hành thực tế; cần tránh tranh phần đúng sai.',
      detailedMeaning:
        'Người phối ngẫu thường là người có năng lực, sống độc lập và biết lo toan thực tế cho tổ ấm. Vì cả hai đều có cá tính mạnh và chính kiến rõ ràng, chìa khóa hạnh phúc là tinh thần đồng đội thay vì hơn thua.',
      practicalAdvice:
        'Phân chia rõ trách nhiệm gia đình và dành sự công nhận chân thành cho nỗ lực của bạn đời.',
    },
    huynh_de: {
      shortTooltip: 'Huynh Đệ tại Lâm Quan: anh chị em mạnh mẽ, tự lập thành đạt; kho tiền mặt dự phòng vững vàng, chủ động.',
      detailedMeaning:
        'Anh chị em có năng lực tự đứng vững trong cuộc sống, đôi bên hỗ trợ nhau trên tinh thần tôn trọng và sòng phẳng. Kho thanh khoản cá nhân thường được duy trì ở mức an toàn, sẵn sàng cho cơ hội tốt.',
      practicalAdvice:
        'Giữ sự minh bạch trong mọi giao dịch chung và tận dụng sự tham vấn kinh nghiệm thực tế từ anh chị em.',
    },
  },

  'Đế Vượng': {
    menh: {
      shortTooltip: 'Mệnh đóng đất Đế Vượng: khí lực sung mãn bậc nhất, ý chí kiên định, sức chịu tải lớn nhưng cần tránh cố chấp.',
      detailedMeaning:
        'Đế Vượng là đỉnh cao năng lượng của vòng Trường Sinh: bạn có nội lực mạnh mẽ, tự tin, quyết đoán và không dễ khuất phục trước sóng gió. Tuy nhiên khi đứng ở thế cực thịnh, sự tự tin quá đà có thể biến thành bảo thủ nếu thiếu lắng nghe.',
      practicalAdvice:
        'Giữ tâm thế khiêm tốn, biết cương nhu đúng lúc và luôn mở kênh phản biện từ người có chuyên môn.',
    },
    phu_mau: {
      shortTooltip: 'Phụ Mẫu tại Đế Vượng: cha mẹ có uy thế, tính cách mạnh mẽ, trụ cột vững vàng nhưng đôi lúc khá nghiêm khắc.',
      detailedMeaning:
        'Bậc sinh thành hoặc cấp trên thường có cá tính quyết liệt, tầm ảnh hưởng rõ rệt và khả năng bảo bọc gia đình/tổ chức rất tốt. Bạn nhận được nền tảng khí chất mạnh mẽ nhưng cũng cần học cách dung hòa khi bất đồng quan điểm.',
      practicalAdvice:
        'Tôn trọng uy tín của cha mẹ và cấp trên, chọn cách thuyết phục bằng kết quả thực tế thay vì đối đầu trực diện.',
    },
    phuc_duc: {
      shortTooltip: 'Phúc Đức tại Đế Vượng: phúc khí dày dặn, tâm lực mạnh mẽ giúp vượt qua nghịch cảnh lớn một cách ngoạn mục.',
      detailedMeaning:
        'Nền tảng tinh thần kiên cường, có khả năng tự vực dậy rất nhanh ngay cả sau những biến cố nặng nề. Dòng họ thường có người thành đạt hoặc gia phong mạnh mẽ tạo chỗ dựa tinh thần sâu xa.',
      practicalAdvice:
        'Dùng sức mạnh nội tâm để lan tỏa sự nâng đỡ cho người yếu thế hơn — đó là cách giữ phúc khí bền nhất.',
    },
    dien_trach: {
      shortTooltip: 'Điền Trạch tại Đế Vượng: điền sản vượng phát, nhà cửa bề thế vững chắc và có sức tụ khí tốt cho gia đạo.',
      detailedMeaning:
        'Cung nhà cửa và tích sản mang thế cực vượng: bạn có duyên sở hữu chỗ ở rộng rãi, kiên cố hoặc danh mục bất động sản giá trị cao theo thời gian. Không gian sống tạo cảm giác uy nghi, vững chãi.',
      practicalAdvice:
        'Chú trọng hài hòa tình cảm giữa các thành viên trong nhà để tổ ấm vừa bề thế vừa ấm áp.',
    },
    quan_loc: {
      shortTooltip: 'Quan Lộc tại Đế Vượng: đỉnh cao khí thế công danh, có tố chất lãnh đạo đầu tàu, gánh vác tổ chức quy mô lớn.',
      detailedMeaning:
        'Sự nghiệp mang tầm vóc lớn và sức bền vượt trội: bạn có khả năng chèo lái tập thể qua giai đoạn khó khăn, tạo dấu ấn uy quyền và đạt vị thế dẫn đầu trong lĩnh vực của mình. Điều cần tránh duy nhất là độc đoán khi đã thành công.',
      practicalAdvice:
        'Xây dựng văn hóa quản trị minh bạch, trọng dụng nhân tài giỏi hơn mình ở từng mảng để cơ nghiệp đứng vững lâu dài.',
    },
    no_boc: {
      shortTooltip: 'Nô Bộc tại Đế Vượng: đông đảo cộng sự, khách hàng và nhân sự mạnh; cần bản lĩnh điều phối để tập thể đồng lòng.',
      detailedMeaning:
        'Mạng lưới quan hệ xã hội rộng và có nhiều nhân vật cá tính mạnh, năng lực cao. Nếu bạn giữ được tầm nhìn công tâm và uy tín lớn, tập thể này sẽ tạo nên sức mạnh cộng hưởng rất đáng nể.',
      practicalAdvice:
        'Quản trị bằng cơ chế công bằng, rõ quyền hạn để biến cá tính mạnh của cộng sự thành động lực chung.',
    },
    thien_di: {
      shortTooltip: 'Thiên Di tại Đế Vượng: ra ngoài có phong thái uy nghiêm, sức ảnh hưởng lớn và dễ làm tâm điểm ở môi trường rộng.',
      detailedMeaning:
        'Bạn tỏa ra khí chất tự tin và tầm ảnh hưởng mạnh khi giao tiếp xã hội hoặc công tác xa. Dễ gặp các môi trường cạnh tranh lớn nhưng chính sức ép đó lại giúp bạn khẳng định tầm vóc vượt trội.',
      practicalAdvice:
        'Giữ thái độ điềm đạm, hòa nhã nơi công cộng để sức mạnh cá nhân tạo ra sự kính nể thay vì e ngại.',
    },
    tat_ach: {
      shortTooltip: 'Tật Ách tại Đế Vượng: thể lực sung mãn nhưng dễ phát sinh triệu chứng thể thực (nóng trong, huyết áp, căng thẳng quá tải).',
      detailedMeaning:
        'Cơ thể có sức chịu đựng cao nên ít khi để ý những dấu hiệu cảnh báo sớm; khi phát bệnh thường thiên về thể thừa/bốc hỏa như huyết áp cao, gan nóng, viêm cấp hoặc kiệt sức vì ôm đồm quá nhiều việc.',
      practicalAdvice:
        'Chủ động tiết giảm thực phẩm cay nóng, rượu bia, luyện tập xả căng thẳng và kiểm tra định kỳ tim mạch – huyết áp.',
    },
    tai_bach: {
      shortTooltip: 'Tài Bạch tại Đế Vượng: năng lực vận hành dòng tiền quy mô lớn, khí thế kiếm tiền mạnh nhưng cần tránh tham vội lúc đỉnh.',
      detailedMeaning:
        'Dòng tài chính có sức bật lớn, bạn có gan làm lớn và khả năng xoay chuyển nguồn vốn ấn tượng. Quy tắc vàng của đất Đế Vượng là biết chốt lời đúng lúc, vì sau cực thịnh luôn cần bước đệm bảo toàn vốn.',
      practicalAdvice:
        'Trích một phần lợi nhuận giai đoạn đỉnh cao sang tài sản phòng thủ an toàn thay vì tất tay mở rộng liên tục.',
    },
    tu_tuc: {
      shortTooltip: 'Tử Tức tại Đế Vượng: con cái khỏe mạnh, cá tính nổi bật, giàu hoài bão; cần định hướng mềm dẻo thay vì áp chế.',
      detailedMeaning:
        'Con trẻ mang nguồn năng lượng dồi dào, thông minh và có chính kiến mạnh ngay từ nhỏ. Nếu cha mẹ biết hướng nguồn năng lượng này vào thể thao, học thuật và hoạt động lãnh đạo nhóm thì con phát triển rất nổi bật.',
      practicalAdvice:
        'Kiên nhẫn lắng nghe, đặt nguyên tắc rõ ràng nhưng tôn trọng cá tính độc lập của con.',
    },
    phu_the: {
      shortTooltip: 'Phu Thê tại Đế Vượng: hôn nhân có nội lực vững nhưng cái tôi đôi bên đều cao, cần biết nhường nhịn đúng lúc.',
      detailedMeaning:
        'Bạn đời thường là người có cá tính mạnh, giàu năng lượng và có tiếng nói trọng lượng trong gia đình. Hai người có thể cùng nhau gây dựng cơ nghiệp đáng nể nếu tránh biến mái nhà thành nơi phân định ai làm chủ.',
      practicalAdvice:
        'Thống nhất nguyên tắc "trong nhà trọng tình, ngoài việc trọng lý" và biết hạ giọng trước khi tranh cãi leo thang.',
    },
    huynh_de: {
      shortTooltip: 'Huynh Đệ tại Đế Vượng: anh chị em có người cá tính mạnh và thành đạt; kho tiền mặt dồi dào nhưng cần tránh đầu tư quá tay.',
      detailedMeaning:
        'Anh chị em thường có khí chất độc lập, mạnh mẽ, mỗi người có chỗ đứng riêng khá rõ. Nguồn lực tiền mặt lưu động có giai đoạn rất dồi dào, tạo điều kiện tốt để nắm bắt cơ hội lớn khi thị trường thuận lợi.',
      practicalAdvice:
        'Giữ thái độ bình đẳng với anh chị em và duy trì kỷ luật quản trị rủi ro cho khoản vốn lưu động.',
    },
  },

  Suy: {
    menh: {
      shortTooltip: 'Mệnh đóng đất Suy: tính tình trầm tĩnh, thận trọng, chín chắn sớm; hợp chiến lược chắc chắn hơn là mạo hiểm ồ ạt.',
      detailedMeaning:
        'Đất Suy không có nghĩa là yếu kém mà biểu thị nhịp khí bắt đầu thu liễm vào chiều sâu: bạn sống điềm đạm, thực tế, biết lượng sức mình và ít khi hành động bốc đồng. Sức mạnh của bạn nằm ở sự kiên trì và bền bỉ.',
      practicalAdvice:
        'Tập trung sâu vào một đến hai thế mạnh cốt lõi, giữ nhịp làm việc đều đặn để tích tiểu thành đại.',
    },
    phu_mau: {
      shortTooltip: 'Phụ Mẫu tại Suy: cha mẹ hiền lành, sống giản dị, có phần vất vả lo toan nên sớm dạy bạn đức tính tiết kiệm và tự lập.',
      detailedMeaning:
        'Quan hệ với cha mẹ thiên về sự sẻ chia lặng lẽ, không phô trương; đôi khi cha mẹ sức khỏe giảm sớm hoặc gánh nặng cuộc sống khiến bạn sớm trưởng thành và biết lo nghĩ cho gia đình.',
      practicalAdvice:
        'Quan tâm đều đặn đến sức khỏe của cha mẹ và thể hiện sự chăm sóc bằng những hành động nhỏ thiết thực.',
    },
    phuc_duc: {
      shortTooltip: 'Phúc Đức tại Suy: nội tâm thiên về sự bình yên, thích cuộc sống vừa đủ, dễ suy tư sâu nhưng tránh bi quan thái quá.',
      detailedMeaning:
        'Đời sống tinh thần trầm lắng, bạn không chuộng sự ồn ào hào nhoáng mà tìm thấy sự thư thái trong nhịp sống giản dị, có trật tự. Khi mệt mỏi, bạn dễ có xu hướng thu mình và lo xa hơi nhiều.',
      practicalAdvice:
        'Duy trì kết nối với bạn bè tích cực và rèn thói quen vận động ngoài trời để giữ tinh thần tươi sáng.',
    },
    dien_trach: {
      shortTooltip: 'Điền Trạch tại Suy: nhà cửa giản dị, có thể có duyên mua nhà cũ cải tạo lại; nên ưu tiên bảo trì định kỳ.',
      detailedMeaning:
        'Không gian sống thiên về sự kín đáo, yên tĩnh hơn là hào nhoáng. Bạn thường hợp mua lại nhà đất đã qua sử dụng rồi sửa sang gọn gàng, đồng thời cần chú ý bảo trì các hạng mục xuống cấp theo thời gian.',
      practicalAdvice:
        'Lập quỹ bảo trì nhà cửa nhỏ hàng năm và giữ ngôi nhà gọn gàng, sáng sủa để tăng sinh khí.',
    },
    quan_loc: {
      shortTooltip: 'Quan Lộc tại Suy: sự nghiệp đi theo nhịp chắc chắn, phù hợp vai trò chuyên môn sâu, kiểm soát chất lượng hoặc vận hành bền vững.',
      detailedMeaning:
        'Công việc ít có kiểu bùng nổ đột biến sớm nhưng lại rất vững ở những vai trò cần sự tỉ mỉ, thận trọng, bảo toàn hệ thống, nghiên cứu hoặc quản trị rủi ro. Càng làm lâu kinh nghiệm tích lũy càng trở thành lợi thế khó thay thế.',
      practicalAdvice:
        'Đừng so sánh tốc độ ngắn hạn với người khác; kiên trì tích lũy chuyên môn sâu sẽ tạo ra vị thế cực bền.',
    },
    no_boc: {
      shortTooltip: 'Nô Bộc tại Suy: vòng bạn bè không quá đông nhưng chọn lọc, ít hợp kiểu giao tế xã giao ồn ào.',
      detailedMeaning:
        'Số lượng bạn bè hoặc cộng sự thân thiết thường gọn gàng, thiên về những người trầm tính, chín chắn và ít màu mè. Đôi khi việc hỗ trợ từ đội ngũ hơi chậm nhịp nên bạn cần chủ động kiểm tra tiến độ.',
      practicalAdvice:
        'Chăm chút một nhóm nhỏ cộng sự đáng tin cậy thay vì dàn trải vào quá nhiều mối quan hệ xã giao.',
    },
    thien_di: {
      shortTooltip: 'Thiên Di tại Suy: ra ngoài ứng xử điềm đạm, khiêm nhường; cần chuẩn bị kỹ trước mỗi chuyến đi xa hay thay đổi môi trường.',
      detailedMeaning:
        'Bạn không thích phô trương khi ra xã hội mà tạo thiện cảm bằng sự chân thành, chừng mực. Khi bước sang môi trường mới, bạn cần một khoảng thời gian thích nghi chậm rãi trước khi phát huy hết phong độ.',
      practicalAdvice:
        'Chuẩn bị kỹ thông tin, kế hoạch và sức khỏe trước khi chuyển địa bàn hoặc nhận nhiệm vụ xa nhà.',
    },
    tat_ach: {
      shortTooltip: 'Tật Ách tại Suy: thể trạng dễ mệt mỏi âm ỉ nếu thiếu ngủ kéo dài; nên ưu tiên dưỡng sức và phòng bệnh từ sớm.',
      detailedMeaning:
        'Sức bền thể chất có xu hướng giảm nhanh khi làm việc quá giờ hoặc bỏ bữa, dễ gặp tình trạng suy nhược nhẹ, tiêu hóa chậm hoặc đau mỏi cơ khớp khi thời tiết đổi mùa.',
      practicalAdvice:
        'Ăn uống ấm bụng, ngủ đủ giấc và tập các bộ môn dưỡng sinh nhẹ như đi bộ nhanh, bơi hoặc yoga đều đặn.',
    },
    tai_bach: {
      shortTooltip: 'Tài Bạch tại Suy: tài chính theo hướng tiết kiệm tích góp chắc chắn, tuyệt đối tránh đầu cơ mạo hiểm.',
      detailedMeaning:
        'Dòng tiền không ào ạt nhưng rất có kỷ luật nếu biết tích tiểu thành đại. Bạn giữ tiền giỏi hơn nhiều người ở giai đoạn biến động, miễn là không vì sốt ruột mà bỏ vốn vào những kênh rủi ro cao.',
      practicalAdvice:
        'Ưu tiên chiến lược tích lũy đều đặn vào tài sản an toàn và giữ chi phí cố định ở mức gọn nhẹ.',
    },
    tu_tuc: {
      shortTooltip: 'Tử Tức tại Suy: con cái trầm tính, ngoan ngoãn và biết suy nghĩ; trong hợp tác nên chọn quy mô vừa sức.',
      detailedMeaning:
        'Con trẻ thường không quá hiếu động ồn ào mà có chiều sâu nội tâm, biết quan tâm đến người thân. Khi góp vốn làm ăn chung, nên đi từng bước thử nghiệm nhỏ trước khi cam kết dài hạn.',
      practicalAdvice:
        'Khuyến khích con tham gia các hoạt động ngoài trời và bày tỏ mong muốn một cách cởi mở.',
    },
    phu_the: {
      shortTooltip: 'Phu Thê tại Suy: tình cảm thiên về sự êm đềm, thực tế và bền bỉ hơn là lãng mạn kịch tính.',
      detailedMeaning:
        'Đời sống hôn nhân nhẹ nhàng, ít sóng gió ồn ào nhưng dễ trở nên đơn điệu nếu cả hai quá bận rộn mưu sinh mà quên chăm sóc cảm xúc. Sự quan tâm giản dị hàng ngày chính là sợi dây gắn kết bền chặt nhất.',
      practicalAdvice:
        'Chủ động tạo những khoảng thời gian trò chuyện riêng và chia sẻ việc nhà để giữ sự ấm áp lâu dài.',
    },
    huynh_de: {
      shortTooltip: 'Huynh Đệ tại Suy: anh em ít tụ họp ồn ào nhưng khi cần vẫn giúp nhau lặng lẽ; quỹ tiền mặt cần tích cóp đều tay.',
      detailedMeaning:
        'Mỗi anh chị em thường có nhịp sống riêng khá trầm lắng, ít can thiệp sâu vào chuyện của nhau. Về dòng tiền dự phòng, duy trì thói quen trích tiết kiệm đều đặn hàng tháng sẽ giúp nền tài chính rất chắc chắn.',
      practicalAdvice:
        'Chủ động giữ liên lạc định kỳ với anh em và duy trì kỷ luật tiết kiệm nhỏ nhưng liên tục.',
    },
  },

  'Bệnh': {
    menh: {
      shortTooltip: 'Mệnh đóng đất Bệnh: tâm hồn nhạy cảm, giàu lòng trắc ẩn và óc quan sát tinh tế, nhưng dễ tự lo âu và hay mệt khi quá tải.',
      detailedMeaning:
        'Đất Bệnh tại Mệnh phản ánh độ nhạy cảm rất cao về cả thể chất lẫn cảm xúc: bạn tinh ý nhận ra những vấn đề người khác bỏ qua, giàu sự đồng cảm và hợp với vai trò tư vấn, chăm sóc hay chẩn đoán giải pháp. Tuy nhiên bạn dễ suy nghĩ nhiều và nhanh xuống sức nếu căng thẳng kéo dài.',
      practicalAdvice:
        'Học cách buông bớt nỗi lo không thuộc trách nhiệm của mình và bảo vệ giấc ngủ như một nguyên tắc sống còn.',
    },
    phu_mau: {
      shortTooltip: 'Phụ Mẫu tại Bệnh: cần đặc biệt quan tâm sức khỏe cha mẹ và giữ sự nhẫn nại khi chăm sóc bậc sinh thành.',
      detailedMeaning:
        'Mối duyên với cha mẹ gắn nhiều với sự lo lắng, chăm nom hoặc cha mẹ dễ có bệnh nền mạn tính cần theo dõi định kỳ. Trong công việc, đôi khi gặp cấp trên khá kỹ tính hoặc hay lo xa.',
      practicalAdvice:
        'Chủ động đưa cha mẹ đi kiểm tra sức khỏe định kỳ và giao tiếp nhẹ nhàng, giàu sự lắng nghe.',
    },
    phuc_duc: {
      shortTooltip: 'Phúc Đức tại Bệnh: tâm lý nhạy cảm, dễ bận lòng vì chuyện cũ; cần chăm sóc sức khỏe tinh thần chủ động.',
      detailedMeaning:
        'Bạn dễ mang tâm tư sâu nặng, đôi khi tự dằn vặt hoặc lo lắng trước những việc chưa xảy ra. Khi biết hướng sự nhạy cảm này vào việc thấu hiểu con người và chăm sóc sức khỏe tinh thần, bạn sẽ tìm lại sự an nhiên rất sâu.',
      practicalAdvice:
        'Giảm tiếp xúc với tin tức tiêu cực, viết nhật ký giải tỏa suy nghĩ và duy trì thói quen thư giãn mỗi tối.',
    },
    dien_trach: {
      shortTooltip: 'Điền Trạch tại Bệnh: nhà cửa dễ có lỗi kỹ thuật nhỏ (ẩm thấm, điện nước) cần sửa chữa bảo trì thường xuyên.',
      detailedMeaning:
        'Chỗ ở dễ phát sinh các hỏng hóc lặt vặt về hệ thống kỹ thuật, độ ẩm hoặc không gian hơi thiếu ánh sáng nếu không chăm chút. Ngoài ra, tâm trạng các thành viên trong nhà ảnh hưởng rất rõ đến không khí gia đạo.',
      practicalAdvice:
        'Kiểm tra kỹ hiện trạng kỹ thuật trước khi thuê/mua nhà, giữ không gian khô ráo thoáng khí và bảo trì định kỳ.',
    },
    quan_loc: {
      shortTooltip: 'Quan Lộc tại Bệnh: nhạy bén phát hiện lỗ hổng hệ thống, rất hợp nghề y tế, sửa chữa, kiểm toán hoặc tối ưu quy trình.',
      detailedMeaning:
        'Bạn có con mắt tinh tường nhìn ra "điểm yếu" của một sản phẩm, quy trình hay kế hoạch để khắc phục — rất hợp các nghề chăm sóc sức khỏe, kiểm thử, tư vấn giải pháp, bảo trì kỹ thuật. Chỉ cần tránh ôm đồm quá sức gây kiệt sức nghề nghiệp.',
      practicalAdvice:
        'Phát huy năng lực chẩn đoán – xử lý sự cố và thiết lập ranh giới giờ làm việc rõ ràng để giữ sức bền.',
    },
    no_boc: {
      shortTooltip: 'Nô Bộc tại Bệnh: dễ gặp bạn bè hay cộng sự cần mình hỗ trợ, chia sẻ tâm sự; cần tránh gánh thay vấn đề của người khác.',
      detailedMeaning:
        'Bạn dễ thu hút những người đang gặp khó khăn tìm đến giãi bày hoặc nhờ giúp đỡ. Trong làm việc nhóm, đôi lúc cộng sự thiếu sức bền hoặc vướng việc riêng làm chậm nhịp chung.',
      practicalAdvice:
        'Giúp đỡ trong giới hạn lành mạnh, đặt tiêu chuẩn bàn giao rõ ràng và luôn có phương án dự phòng nhân sự.',
    },
    thien_di: {
      shortTooltip: 'Thiên Di tại Bệnh: dễ nhạy cảm khi đổi khí hậu, múi giờ hoặc môi trường lạ; cần chuẩn bị kỹ sức khỏe mỗi khi đi xa.',
      detailedMeaning:
        'Khi di chuyển đường dài hoặc thay đổi môi trường đột ngột, cơ thể và tinh thần bạn dễ bị ảnh hưởng bởi thời tiết, đồ ăn hay lịch trình dày đặc. Sự chuẩn bị chu đáo giúp mỗi chuyến đi vẫn êm xuôi.',
      practicalAdvice:
        'Mang theo thuốc cơ bản khi đi công tác, tránh xếp lịch di chuyển quá sát và ưu tiên nghỉ ngơi đủ giấc.',
    },
    tat_ach: {
      shortTooltip: 'Tật Ách tại Bệnh: thể trạng nhạy cảm với thời tiết và áp lực, dễ tích mệt mạn tính nếu chủ quan bỏ qua dấu hiệu nhỏ.',
      detailedMeaning:
        'Đất Bệnh đóng đúng cung Tật Ách nhắc rõ về nhịp sức khỏe dễ bị tích tụ mệt mỏi âm ỉ: nhạy cảm khi giao mùa, dễ gặp các chứng mạn tính nhẹ về tiêu hóa, hô hấp, giấc ngủ hoặc đau mỏi kéo dài nếu làm việc quá sức. Điểm tích cực là bạn sớm nhận ra dấu hiệu bất thường để chăm sóc kịp thời.',
      practicalAdvice:
        'Tuyệt đối không lơ là các triệu chứng kéo dài; xây dựng chế độ dinh dưỡng ấm lành, kiểm tra sức khỏe 6–12 tháng/lần.',
    },
    tai_bach: {
      shortTooltip: 'Tài Bạch tại Bệnh: cần phòng các khoản chi phát sinh cho sức khỏe, sửa chữa hoặc rò rỉ tài chính lặt vặt.',
      detailedMeaning:
        'Dòng tiền đôi khi bị rò rỉ bởi các chi phí bảo trì, thuốc men, sửa chữa hoặc những quyết định chi tiêu khi tâm trạng mệt mỏi. Quản lý chặt các khoản chi nhỏ định kỳ sẽ giúp tài chính khỏe mạnh lên rõ rệt.',
      practicalAdvice:
        'Lập sẵn quỹ dự phòng y tế – bảo trì riêng và rà soát lại các khoản chi định kỳ hàng quý.',
    },
    tu_tuc: {
      shortTooltip: 'Tử Tức tại Bệnh: cần chăm chút sức khỏe và tâm lý con nhỏ cẩn thận, tránh tạo áp lực học tập quá dày.',
      detailedMeaning:
        'Con cái có thể hơi nhạy cảm về thể chất lúc nhỏ (dễ ốm vặt theo mùa) hoặc giàu cảm xúc nên cần sự chăm sóc dịu dàng của cha mẹ. Với các dự án chung, cần sớm kiểm tra lỗi nhỏ trước khi mở rộng.',
      practicalAdvice:
        'Tăng cường vận động tự nhiên, dinh dưỡng cân bằng cho con và theo dõi lịch tiêm chủng/khám định kỳ.',
    },
    phu_the: {
      shortTooltip: 'Phu Thê tại Bệnh: hai người gắn bó qua sự chăm sóc nhau lúc mệt mỏi, nhưng cần tránh để áp lực đời sống làm nguội cảm xúc.',
      detailedMeaning:
        'Mối quan hệ hôn nhân đòi hỏi nhiều sự cảm thông và chăm sóc sức khỏe tinh thần cho nhau. Đôi khi một trong hai người hay lo âu hoặc sức khỏe nhạy cảm khiến cả hai cần kiên nhẫn đồng hành hơn bình thường.',
      practicalAdvice:
        'Lắng nghe nhau với thái độ dịu dàng, cùng xây dựng lối sống lành mạnh và không giữ ấm ức kéo dài.',
    },
    huynh_de: {
      shortTooltip: 'Huynh Đệ tại Bệnh: dễ bận tâm lo lắng cho anh chị em; kho tiền mặt cần tránh bị bào mòn bởi các khoản chi vụn.',
      detailedMeaning:
        'Tình cảm anh chị em có sự quan tâm lẫn nhau nhưng đôi lúc có người gặp khó khăn sức khỏe hoặc công việc cần hỗ trợ. Kho tiền dự phòng nên được bảo vệ kỹ khỏi các khoản chi phát sinh không kế hoạch.',
      practicalAdvice:
        'Hỗ trợ anh em trong khả năng thực tế và giữ nguyên tắc ghi chép minh bạch dòng tiền mặt dự phòng.',
    },
  },

  'Tử': {
    menh: {
      shortTooltip: 'Mệnh đóng đất Tử: nội tâm sâu sắc, trầm tĩnh, tư duy hướng nội và khả năng tập trung cao vào nghiên cứu chiều sâu.',
      detailedMeaning:
        'Đất Tử biểu trưng cho sự lắng đọng cực độ của ngoại lực để chuyển toàn bộ năng lượng vào chiều sâu tinh thần: bạn ít phô trương, suy nghĩ kỹ lưỡng, có sức bền chịu đựng tĩnh lặng và hợp những việc cần sự tập trung cao độ.',
      practicalAdvice:
        'Mở lòng chia sẻ cảm xúc với người tin cậy và tránh để sự trầm mặc kéo dài thành khép kín quá mức.',
    },
    phu_mau: {
      shortTooltip: 'Phụ Mẫu tại Tử: mối quan hệ với cha mẹ trầm lắng, ít bày tỏ lời hoa mỹ, có xu hướng sớm sống xa nhà hoặc tự lập sớm.',
      detailedMeaning:
        'Tình cảm với bậc sinh thành thường ẩn sâu bên trong hơn là thể hiện ồn ào ra ngoài; đôi khi có khoảng cách địa lý hoặc sự khác biệt trong cách trò chuyện giữa hai thế hệ.',
      practicalAdvice:
        'Chủ động phá bỏ sự ngại ngùng bằng những cuộc gọi hỏi thăm đều đặn và lời cảm ơn chân thành.',
    },
    phuc_duc: {
      shortTooltip: 'Phúc Đức tại Tử: chiều sâu tâm linh và khả năng chiêm nghiệm rất mạnh; cần tránh suy nghĩ nặng nề kéo dài.',
      detailedMeaning:
        'Bạn có thiên hướng suy ngẫm sâu về nhân sinh, triết lý, lịch sử hoặc đời sống tinh thần. Sự tĩnh tại giúp bạn nhìn thấu bản chất sự việc, song cần giữ sự tươi mới để không rơi vào cảm giác cô đơn hay bi quan.',
      practicalAdvice:
        'Cân bằng giữa không gian tĩnh lặng đọc sách và các hoạt động giao lưu vui vẻ cùng người thân.',
    },
    dien_trach: {
      shortTooltip: 'Điền Trạch tại Tử: thích nhà yên tĩnh, kín đáo, ít biến động; nên chú ý tăng ánh sáng và sinh khí cho không gian sống.',
      detailedMeaning:
        'Nơi ở thường mang không khí trầm tĩnh, ít ồn ào hoặc bạn có xu hướng ở ổn định rất lâu tại một chỗ. Nếu ngôi nhà quá tối, ẩm hoặc đóng kín thường xuyên sẽ dễ tạo cảm giác nặng nề.',
      practicalAdvice:
        'Mở rộng cửa đón gió trời, ánh sáng tự nhiên và bài trí màu sắc ấm áp để kích hoạt sinh khí trong nhà.',
    },
    quan_loc: {
      shortTooltip: 'Quan Lộc tại Tử: hợp công việc nghiên cứu sâu, lưu trữ, phân tích độc lập hoặc tái cấu trúc hệ thống cũ.',
      detailedMeaning:
        'Bạn không hợp môi trường chạy theo bề nổi ồn ào mà phát huy cực tốt ở các công việc đòi hỏi sự tập trung tĩnh lặng, nghiên cứu học thuật, phân tích dữ liệu, pháp lý hoặc xử lý những hồ sơ phức tạp kéo dài.',
      practicalAdvice:
        'Chủ động báo cáo thành quả định kỳ để giá trị công việc thầm lặng của bạn được tổ chức ghi nhận đúng mức.',
    },
    no_boc: {
      shortTooltip: 'Nô Bộc tại Tử: ít bạn xã giao, vòng quan hệ thu hẹp có chọn lọc và ưa làm việc độc lập hơn dựa vào đám đông.',
      detailedMeaning:
        'Bạn không cảm thấy thoải mái trong các cuộc tụ tập đông người thiếu chiều sâu nên mạng lưới bạn bè thường rất tinh gọn. Khi hợp tác, bạn đề cao sự kín tiếng và đáng tin cậy.',
      practicalAdvice:
        'Duy trì một vài mối quan hệ tri kỷ chất lượng và chủ động cập nhật liên lạc để không bị tách rời mạng lưới nghề nghiệp.',
    },
    thien_di: {
      shortTooltip: 'Thiên Di tại Tử: ra ngoài kín đáo, ít thể hiện cảm xúc; phù hợp môi trường làm việc yên tĩnh, chuyên sâu.',
      detailedMeaning:
        'Khi tiếp xúc với người lạ, bạn thường giữ vẻ ngoài trầm tĩnh, quan sát nhiều hơn nói. Điều này tạo cảm giác chín chắn nhưng đôi khi khiến người mới gặp khó bắt chuyện ngay.',
      practicalAdvice:
        'Chủ động mở lời thân thiện hơn trong các buổi kết nối chuyên môn để không bỏ lỡ quý nhân.',
    },
    tat_ach: {
      shortTooltip: 'Tật Ách tại Tử: thể lực dễ trì trệ khí huyết nếu ngồi lâu ít vận động; hồi phục chậm hơn khi để kiệt sức sâu.',
      detailedMeaning:
        'Khác với đất Bệnh (mệt vặt theo mùa) hay đất Tuyệt (sụt nhanh rồi chuyển hẳn), đất Tử tại Tật Ách biểu hiện ở nhịp trao đổi chất và lưu thông khí huyết hơi trầm: nếu ít vận động hoặc nén cảm xúc lâu sẽ dễ trì trệ, ngủ không sâu và phục hồi chậm.',
      practicalAdvice:
        'Duy trì vận động làm ấm cơ thể mỗi ngày (đi bộ nhanh, kéo giãn, hít thở sâu) để khai thông khí huyết.',
    },
    tai_bach: {
      shortTooltip: 'Tài Bạch tại Tử: dòng tiền vận hành chậm, kín đáo và thận trọng; hợp kênh nắm giữ dài hạn ít biến động.',
      detailedMeaning:
        'Bạn không thích mạo hiểm lướt sóng ngắn hạn mà thiên về giữ tiền thật chắc, chi tiêu tối giản và tích lũy âm thầm. Tuy nhiên tránh để tiền nằm chết quá lâu mà không có kế hoạch bảo toàn giá trị trước lạm phát.',
      practicalAdvice:
        'Phân bổ vốn vào các kênh an toàn có dòng sinh lời ổn định thay vì chỉ giữ yên một chỗ.',
    },
    tu_tuc: {
      shortTooltip: 'Tử Tức tại Tử: con cái trầm tĩnh, sống nội tâm, ít chia sẻ ồn ào nên cha mẹ cần kiên nhẫn gợi mở.',
      detailedMeaning:
        'Con trẻ thường có thế giới nội tâm phong phú nhưng ít biểu lộ cảm xúc ra ngoài. Trong làm ăn góp vốn, cần tránh để dự án rơi vào trạng thái đình trệ thiếu truyền thông giữa các bên.',
      practicalAdvice:
        'Tạo không gian trò chuyện không phán xét để con cảm thấy an toàn chia sẻ suy nghĩ sâu kín.',
    },
    phu_the: {
      shortTooltip: 'Phu Thê tại Tử: tình cảm sâu nhưng ít lời hoa mỹ; cần tránh chiến tranh lạnh khiến khoảng cách lớn dần.',
      detailedMeaning:
        'Mối quan hệ hôn nhân thiên về sự trầm lắng, chín chắn và ít phô trương. Điểm cần lưu ý lớn nhất là xu hướng im lặng chịu đựng khi có bất đồng, khiến không khí gia đình dễ rơi vào lạnh nhạt kéo dài.',
      practicalAdvice:
        'Thống nhất nguyên tắc không để giận hờn qua đêm và tập nói lời quan tâm thành tiếng thường xuyên hơn.',
    },
    huynh_de: {
      shortTooltip: 'Huynh Đệ tại Tử: anh chị em sống độc lập, ít can dự đời tư nhau; tiền dự phòng được giữ kín đáo.',
      detailedMeaning:
        'Mỗi người trong gia đình có không gian riêng biệt, ít chia sẻ thường xuyên nhưng vẫn giữ lễ nghĩa căn bản. Kho dự phòng cá nhân có xu hướng cất giữ riêng tư và ít để lộ ra bên ngoài.',
      practicalAdvice:
        'Tạo vài dịp sum họp ấm cúng trong năm để giữ sợi dây tình thân không bị nguội theo thời gian.',
    },
  },

  'Mộ': {
    menh: {
      shortTooltip: 'Mệnh đóng đất Mộ: tính cách kín đáo, giàu năng lực tích lũy, suy tính sâu xa và rất biết giữ gìn thành quả.',
      detailedMeaning:
        'Đất Mộ là đất kho tàng: bạn sống thực tế, không thích khoe khoang, biết gom góp kiến thức, kinh nghiệm lẫn tài sản một cách bền bỉ. Nội tâm sâu kín giúp bạn giữ được lợi thế dài hạn, chỉ cần tránh quá khép mình hoặc giữ tâm sự quá lâu.',
      practicalAdvice:
        'Kết hợp bản năng tích trữ vững chắc với sự cởi mở đúng chỗ để nguồn lực được luân chuyển sinh lợi tốt hơn.',
    },
    phu_mau: {
      shortTooltip: 'Phụ Mẫu tại Mộ: gia đình có truyền thống tích cóp căn cơ, cha mẹ sống kín đáo và luôn lo để dành cho con cái.',
      detailedMeaning:
        'Bậc sinh thành thường có tư duy tiết kiệm, giữ gìn nếp nhà truyền thống và ít thể hiện tình cảm qua lời nói nhưng âm thầm chuẩn bị nền tảng cho gia đình.',
      practicalAdvice:
        'Trân trọng đức tính cần kiệm của gia đình và nhẹ nhàng chia sẻ để cha mẹ biết tận hưởng cuộc sống hơn.',
    },
    phuc_duc: {
      shortTooltip: 'Phúc Đức tại Mộ: phúc khí tích tụ sâu kín, có duyên giữ gìn truyền thống gia tộc và tâm thức vững bền.',
      detailedMeaning:
        'Đời sống tinh thần có chiều sâu lưu giữ ký ức và giá trị truyền thống rất tốt. Bạn biết trân trọng cội nguồn, sống thâm trầm nhưng cần tránh giữ mãi những chuyện buồn cũ trong lòng.',
      practicalAdvice:
        'Giữ lòng biết ơn tổ tiên, đồng thời học cách buông nhẹ những chuyện đã qua để tâm trí luôn thoáng rộng.',
    },
    dien_trach: {
      shortTooltip: 'Điền Trạch tại Mộ: có duyên tích giữ đất đai, kho tàng kín đáo, thích nhà kín cổng cao tường nhưng dễ giữ lâu khó bán nhanh.',
      detailedMeaning:
        'Đất Mộ ở Điền Trạch mang tượng "kho tài sản": bạn rất có duyên tích cóp nhà đất, chuộng không gian sống an toàn, kín đáo, ít bị dòm ngó và thường nắm giữ bất động sản rất dài hạn. Tuy nhiên tính thanh khoản có thể chậm hơn bình thường hoặc trong nhà dễ tích nhiều đồ đạc cũ.',
      practicalAdvice:
        'Định kỳ dọn gọn vật dụng không còn dùng để nhà thông thoáng khí, và cân nhắc tính thanh khoản khi đầu tư thêm nhà đất.',
    },
    quan_loc: {
      shortTooltip: 'Quan Lộc tại Mộ: hợp nghề quản trị kho vận, tài sản, tài chính, lưu trữ dữ liệu hoặc tích lũy chuyên môn lâu năm.',
      detailedMeaning:
        'Sự nghiệp phát triển theo kiểu "tích lũy kho tri thức": càng gắn bó lâu trong một lĩnh vực bạn càng nắm nhiều bí quyết và nguồn lực giá trị. Hợp với vai trò hậu cần chiến lược, quản lý tài sản, ngân hàng, kho bãi hoặc nghiên cứu chuyên sâu.',
      practicalAdvice:
        'Chủ động cập nhật công nghệ và thể hiện năng lực đúng thời điểm để không bị chìm khuất sau hậu trường.',
    },
    no_boc: {
      shortTooltip: 'Nô Bộc tại Mộ: vòng quan hệ kín đáo, ít bạn mới nhưng có tính tích lũy lâu năm và giữ bí mật tốt.',
      detailedMeaning:
        'Bạn không dễ mở lòng ngay với người lạ nên số lượng bạn bè mới tăng chậm, bù lại những người đã gắn bó lâu năm thường rất bền chặt và kín tiếng. Trong quản lý nhân sự, hợp làm việc với đội ngũ ổn định lâu dài.',
      practicalAdvice:
        'Mở rộng có chọn lọc thêm vài mối quan hệ chuyên môn mới mỗi năm để tránh bị giới hạn góc nhìn.',
    },
    thien_di: {
      shortTooltip: 'Thiên Di tại Mộ: ra ngoài hành xử kín kẽ, ít phô trương và thường âm thầm quan sát trước khi mở lời.',
      detailedMeaning:
        'Phong thái bên ngoài của bạn mang nét thận trọng, sâu sắc, không dễ để người khác đoán hết ý định. Bạn phù hợp làm việc với các đối tác thích sự bảo mật, chắc chắn hơn là phong cách ồn ào.',
      practicalAdvice:
        'Chủ động chia sẻ thông tin cần thiết một cách rõ ràng để tạo sự tin cậy nhanh hơn trong hợp tác.',
    },
    tat_ach: {
      shortTooltip: 'Tật Ách tại Mộ: dễ tích tụ căng thẳng ẩn sâu hoặc chậm đào thải (tiêu hóa, mỡ máu); cần giải tỏa và vận động đều.',
      detailedMeaning:
        'Đất Mộ ở Tật Ách mang tính "tích tụ kín": các vấn đề sức khỏe thường âm thầm tích lũy qua năm tháng như rối loạn chuyển hóa, đầy trệ tiêu hóa hoặc căng thẳng dồn nén không nói ra.',
      practicalAdvice:
        'Ăn thanh đạm giàu chất xơ, tăng vận động đổ mồ hôi và kiểm tra các chỉ số chuyển hóa định kỳ.',
    },
    tai_bach: {
      shortTooltip: 'Tài Bạch tại Mộ: đất kho tiền cực tốt cho giữ của, biết tiết kiệm kín đáo và xây dựng khối tài sản tích lũy bền vững.',
      detailedMeaning:
        'Đây là vị trí rất có lợi cho khả năng giữ tiền và tích sản: tiền vào tay bạn khó thất thoát vô ích, bạn có bản năng gom góp từ nhỏ thành lớn và thường có khoản dự phòng kín đáng nể.',
      practicalAdvice:
        'Kết hợp kỷ luật giữ tiền với việc phân bổ đầu tư thông minh để tài sản trong "kho" luôn sinh sôi.',
    },
    tu_tuc: {
      shortTooltip: 'Tử Tức tại Mộ: con cái sống tình cảm sâu kín, biết tiết kiệm; cha mẹ nên khuyến khích con cởi mở giao lưu.',
      detailedMeaning:
        'Con trẻ thường chín chắn, thích giữ không gian riêng và ít bộc lộ ồn ào nhưng rất thương gia đình. Các khoản đầu tư dài hạn cho tương lai con cái có tính tích lũy tốt.',
      practicalAdvice:
        'Khuyến khích con tham gia hoạt động tập thể và chia sẻ cảm xúc tự nhiên trong gia đình.',
    },
    phu_the: {
      shortTooltip: 'Phu Thê tại Mộ: hôn nhân gắn bó bền chặt, coi trọng gia đình và tài sản chung; cần tránh giữ ấm ức trong lòng.',
      detailedMeaning:
        'Mối quan hệ vợ chồng mang tính kín đáo, thủy chung và cùng nhau vun vén tích lũy cho tổ ấm. Tuy nhiên nếu cả hai đều ít nói ra điều mình không hài lòng, hiểu lầm nhỏ có thể tích tụ lâu ngày.',
      practicalAdvice:
        'Duy trì thói quen trò chuyện thẳng thắn định kỳ và minh bạch mục tiêu tài chính gia đình.',
    },
    huynh_de: {
      shortTooltip: 'Huynh Đệ tại Mộ: kho tiền mặt cực vững, có thói quen dự trữ tốt; anh chị em kín đáo nhưng bền tình lâu năm.',
      detailedMeaning:
        'Huynh Đệ vốn là kho tiền mặt nay gặp đất Mộ càng nhấn mạnh khả năng dự trữ thanh khoản và chi tiêu căn cơ. Anh chị em tuy ít ồn ào nhưng luôn giữ tình nghĩa bền sâu.',
      practicalAdvice:
        'Giữ quỹ khẩn cấp ổn định và duy trì sự gắn kết chân thành với anh chị em trong những dịp gia đình.',
    },
  },

  'Tuyệt': {
    menh: {
      shortTooltip: 'Mệnh đóng đất Tuyệt: tư duy đột phá không theo lối mòn, giỏi dứt khoát bỏ cũ làm mới và có sức tái sinh mạnh mẽ.',
      detailedMeaning:
        'Đất Tuyệt không phải là bế tắc mà là điểm giao chuyển giữa hai chu kỳ: bạn có khả năng cắt bỏ thứ không còn phù hợp một cách dứt khoát để tái sinh theo hướng hoàn toàn mới. Đời sống dễ có những bước ngoặt rẽ nhánh ấn tượng.',
      practicalAdvice:
        'Rèn sự kiên trì trong giai đoạn chuyển giao để không bỏ cuộc quá sớm ngay trước lúc bước sang chu kỳ sáng.',
    },
    phu_mau: {
      shortTooltip: 'Phụ Mẫu tại Tuyệt: sớm hình thành tư duy độc lập khác thế hệ trước, dễ tự mở lối đi riêng ngoài khuôn mẫu gia đình.',
      detailedMeaning:
        'Quan điểm sống hoặc nghề nghiệp của bạn thường khác biệt khá rõ với cha mẹ hay cấp trên truyền thống, khiến bạn sớm tự bước ra xây dựng con đường riêng thay vì nối nghiệp lối cũ.',
      practicalAdvice:
        'Giữ lòng hiếu thảo và tôn trọng sự khác biệt thế hệ, lấy thành quả thực tế để tạo sự yên tâm cho cha mẹ.',
    },
    phuc_duc: {
      shortTooltip: 'Phúc Đức tại Tuyệt: nội tâm dễ buông bỏ dứt khoát khi đã thông suốt, hợp tái tạo tư duy và tìm ý nghĩa sống mới.',
      detailedMeaning:
        'Đời sống tinh thần trải qua vài đợt "lột xác" lớn về nhân sinh quan: một khi đã hiểu rõ vấn đề, bạn cắt đứt chấp niệm cũ rất gọn để bước vào giai đoạn sống nhẹ nhõm, tỉnh táo hơn.',
      practicalAdvice:
        'Khi cảm thấy cạn động lực, hãy chủ động đổi không gian nghỉ ngơi hoặc học một góc nhìn hoàn toàn mới.',
    },
    dien_trach: {
      shortTooltip: 'Điền Trạch tại Tuyệt: dễ thay đổi hẳn môi trường sống, chuyển sang khu vực mới hoặc xây mới hoàn toàn trên nền cũ.',
      detailedMeaning:
        'Đời sống cư trú có xu hướng xuất hiện một hoặc vài mốc chuyển đổi rõ rệt: rời quê lập nghiệp xa, bán nhà cũ đổi hẳn không gian mới hoặc cải tạo toàn diện từ gốc.',
      practicalAdvice:
        'Chuẩn bị phương án tài chính và pháp lý kỹ lưỡng trước mỗi quyết định chuyển chỗ ở hoặc giao dịch nhà đất lớn.',
    },
    quan_loc: {
      shortTooltip: 'Quan Lộc tại Tuyệt: dễ có bước ngoặt đổi nghề, tái định vị sự nghiệp hoặc tiên phong mở mảng hoàn toàn mới.',
      detailedMeaning:
        'Khác với Lâm Quan/Đế Vượng đi theo đà thăng tiến tuyến tính, Quan Lộc gặp Tuyệt thường báo hiệu sự chuyển hướng nghề nghiệp dứt khoát: đóng lại một chặng cũ đã hết dư địa để tái sinh rực rỡ hơn ở lĩnh vực mới mẻ, độc đáo.',
      practicalAdvice:
        'Luôn chuẩn bị sẵn "kỹ năng cầu nối" và quỹ đệm 6 tháng trước khi quyết định rẽ hướng sự nghiệp.',
    },
    no_boc: {
      shortTooltip: 'Nô Bộc tại Tuyệt: vòng bạn bè thay đổi rõ rệt qua từng chặng đời, ít giữ quan hệ xã giao hời hợt.',
      detailedMeaning:
        'Khi bạn bước sang giai đoạn sống mới, các mối quan hệ cũ không còn chung tần số thường tự nhiên khép lại để nhường chỗ cho lớp cộng sự hoàn toàn mới. Hợp tác cần quy chuẩn rõ để tránh đứt gãy đột ngột.',
      practicalAdvice:
        'Chấp nhận sự sàng lọc tự nhiên của các mối quan hệ và trân trọng những cộng sự đồng hành cùng hệ giá trị hiện tại.',
    },
    thien_di: {
      shortTooltip: 'Thiên Di tại Tuyệt: đi xa dễ mở ra chương đời mới hoàn toàn khác biệt, đòi hỏi bản lĩnh thích nghi nhanh.',
      detailedMeaning:
        'Mỗi chuyến đi xa hoặc đợt chuyển môi trường sống mang ý nghĩa tái khởi động rất mạnh, giúp bạn thoát khỏi sự trì trệ cũ. Giai đoạn đầu ở nơi mới thường đòi hỏi tự lực hoàn toàn.',
      practicalAdvice:
        'Tìm hiểu kỹ văn hóa, pháp lý nơi đến mới và giữ kết nối với ít nhất một điểm tựa tin cậy.',
    },
    tat_ach: {
      shortTooltip: 'Tật Ách tại Tuyệt: khi quá tải dễ sụt sức đột ngột, nhưng cũng có khả năng dứt điểm dứt khoát thói quen/bệnh cũ nếu đổi lối sống.',
      detailedMeaning:
        'Cơ thể phản ứng theo kiểu "ngưỡng chuyển": lúc bình thường bạn cố gắng rất tốt nhưng khi vượt ngưỡng chịu đựng dễ tụt năng lượng đột ngột. Bù lại, một khi quyết tâm thay đổi chế độ ăn ngủ và sinh hoạt, bạn có khả năng cắt đứt dứt điểm bệnh cũ rất ấn tượng.',
      practicalAdvice:
        'Tuyệt đối không thức trắng đêm hay bỏ bữa liên tiếp; nhận diện sớm dấu hiệu chạm ngưỡng để dừng lại phục hồi ngay.',
    },
    tai_bach: {
      shortTooltip: 'Tài Bạch tại Tuyệt: dòng tiền dễ trải qua chu kỳ khép nguồn cũ – mở nguồn mới; cần giữ quỹ dự phòng cho giai đoạn chuyển đổi.',
      detailedMeaning:
        'Mô hình kiếm tiền của bạn hiếm khi giữ nguyên một kiểu suốt đời mà thường có bước chuyển hẳn sang nguồn thu mới tốt hơn sau khi mô hình cũ bão hòa. Nếu thiếu quỹ dự phòng, khoảng trống giữa hai chu kỳ dễ gây căng thẳng.',
      practicalAdvice:
        'Luôn giữ quỹ an toàn tối thiểu 6–12 tháng chi phí và chủ động xây nguồn thu thứ hai trước khi dừng nguồn cũ.',
    },
    tu_tuc: {
      shortTooltip: 'Tử Tức tại Tuyệt: cần giữ tâm thế nhẹ nhàng với chuyện con cái/kế hoạch chung; dự án hợp tác cần điều khoản rút lui rõ ràng.',
      detailedMeaning:
        'Tư duy nuôi dạy con cái của bạn thường phá vỡ khuôn mẫu cũ theo hướng hiện đại, tôn trọng cá tính riêng. Trong hợp tác đầu tư chung, cần chốt rõ lộ trình kết thúc hoặc chuyển giao từng giai đoạn.',
      practicalAdvice:
        'Chăm sóc sức khỏe sinh sản chủ động và luôn minh bạch điều khoản thoái vốn trong mọi dự án hùn hạp.',
    },
    phu_the: {
      shortTooltip: 'Phu Thê tại Tuyệt: tình cảm rất rõ ràng dứt khoát — yêu hết lòng nhưng khi đã mất niềm tin sẽ khó quay lại lối cũ.',
      detailedMeaning:
        'Đời sống tình cảm thường có một bước chuyển nhận thức sâu sắc: mối tình non trẻ dễ khép lại để bạn gặp được người phù hợp hơn, hoặc hai vợ chồng cần làm mới hoàn toàn cách chung sống khi bước sang chặng mới.',
      practicalAdvice:
        'Tránh nói lời chia tay lúc nóng giận và chủ động làm mới đời sống gia đình thay vì để nguội lạnh đến mức cực đoan.',
    },
    huynh_de: {
      shortTooltip: 'Huynh Đệ tại Tuyệt: anh chị em mỗi người một phương hướng độc lập; kho tiền mặt cần tránh để cạn kiệt rồi mới gom lại.',
      detailedMeaning:
        'Anh chị em có thể sống cách xa nhau hoặc theo đuổi con đường hoàn toàn khác biệt nên ít dựa dẫm qua lại. Về quản trị thanh khoản, cần duy trì hạn mức sàn cố định để không bao giờ rơi vào cảnh cạn tiền mặt.',
      practicalAdvice:
        'Thiết lập mức sàn quỹ khẩn cấp không được đụng tới và giữ liên lạc chân thành với anh chị em ở xa.',
    },
  },

  Thai: {
    menh: {
      shortTooltip: 'Mệnh đóng đất Thai: giàu trí tưởng tượng, nhiều ý tưởng mới mẻ, nhạy cảm với môi trường và đầy tiềm năng chờ khai mở.',
      detailedMeaning:
        'Đất Thai là hạt mầm đang hình thành: bạn có trực giác tốt, nhiều dự định sáng tạo, ham khám phá cái mới và rất dễ tiếp thu ảnh hưởng từ môi trường xung quanh. Điểm cần rèn là biến ý tưởng thành hành động cụ thể đến cùng.',
      practicalAdvice:
        'Chọn lọc 1–2 ý tưởng khả thi nhất để thực thi trọn vẹn thay vì cùng lúc ấp ủ quá nhiều kế hoạch dang dở.',
    },
    phu_mau: {
      shortTooltip: 'Phụ Mẫu tại Thai: cha mẹ giàu tình thương, hay kỳ vọng và ấp ủ nhiều dự định cho tương lai con cái.',
      detailedMeaning:
        'Gia đình có sự gắn bó tinh thần sớm, cha mẹ thường dõi theo và muốn định hướng từng bước phát triển của bạn. Sự đồng cảm giữa hai thế hệ sẽ sâu sắc hơn khi đôi bên chia sẻ cởi mở.',
      practicalAdvice:
        'Lắng nghe thiện ý phía sau lời khuyên của cha mẹ và từng bước chứng minh khả năng tự lập của mình.',
    },
    phuc_duc: {
      shortTooltip: 'Phúc Đức tại Thai: tâm hồn giàu mộng mơ, có nhiều khát vọng đẹp và dễ đón nhận nguồn cảm hứng tinh thần mới.',
      detailedMeaning:
        'Nội tâm bạn luôn ấp ủ những ý tưởng sống tốt đẹp, có niềm tin vào cơ hội tương lai và nhạy bén với các giá trị văn hóa, sáng tạo. Chỉ cần giữ đôi chân trên mặt đất để cảm hứng trở thành giá trị thực.',
      practicalAdvice:
        'Ghi chép lại các ý tưởng tinh thần đẹp và biến chúng thành hành động tử tế cụ thể hàng tuần.',
    },
    dien_trach: {
      shortTooltip: 'Điền Trạch tại Thai: thường ấp ủ kế hoạch mua nhà, sửa nhà hoặc xây dựng tổ ấm mới trong tương lai gần.',
      detailedMeaning:
        'Bạn hay suy tính đến việc cải thiện chỗ ở, thiết kế lại không gian sống hoặc đầu tư vào những khu vực mới hình thành có tiềm năng tăng giá dài hạn. Cần kiểm tra kỹ tiến độ và pháp lý nếu mua tài sản hình thành trong tương lai.',
      practicalAdvice:
        'Ưu tiên bất động sản có pháp lý minh bạch và lập kế hoạch tài chính từng giai đoạn trước khi đặt cọc.',
    },
    quan_loc: {
      shortTooltip: 'Quan Lộc tại Thai: rất hợp giai đoạn lên ý tưởng, ươm mầm dự án mới, nghiên cứu sản phẩm và khởi nghiệp sáng tạo.',
      detailedMeaning:
        'Bạn giỏi nhìn thấy cơ hội từ khi thị trường mới chớm hình thành và có nhiều sáng kiến độc đáo. Để đạt thành công lớn, bạn cần kết hợp óc ý tưởng với kỷ luật triển khai hoặc đồng hành cùng người giỏi thực thi.',
      practicalAdvice:
        'Đưa mỗi ý tưởng công việc qua bước kiểm chứng nhỏ thực tế trước khi dồn toàn bộ nguồn lực.',
    },
    no_boc: {
      shortTooltip: 'Nô Bộc tại Thai: dễ kết nối với cộng sự trẻ trung, giàu ý tưởng mới nhưng cần thời gian thử thách mới rõ độ bền.',
      detailedMeaning:
        'Các mối quan hệ hợp tác thường bắt đầu từ cảm hứng chung hoặc những dự án đang ấp ủ. Ban đầu đôi bên rất hào hứng, song cần có cam kết bằng văn bản và lộ trình rõ ràng để đi cùng nhau lâu dài.',
      practicalAdvice:
        'Thử việc cùng nhau qua một dự án nhỏ trước khi cam kết hợp tác dài hạn hoặc góp vốn lớn.',
    },
    thien_di: {
      shortTooltip: 'Thiên Di tại Thai: hay ấp ủ dự định đi xa, chuyển môi trường sống hoặc mở rộng học tập – làm việc ở chân trời mới.',
      detailedMeaning:
        'Trong lòng bạn luôn có sức hút hướng về những vùng đất mới, trải nghiệm mới và cơ hội học hỏi ngoài phạm vi quen thuộc. Khi đi ra ngoài, bạn học nhanh và dễ tiếp nhận văn hóa mới.',
      practicalAdvice:
        'Biến kế hoạch đi xa thành lộ trình chuẩn bị cụ thể về ngoại ngữ, tài chính và kỹ năng thích nghi.',
    },
    tat_ach: {
      shortTooltip: 'Tật Ách tại Thai: cơ thể nhạy cảm với thói quen ăn ngủ và nội tiết; phòng ngừa từ gốc hiệu quả hơn nhiều so với chữa muộn.',
      detailedMeaning:
        'Các dấu hiệu sức khỏe thường hình thành rất sớm từ lối sống hàng ngày (dinh dưỡng, giấc ngủ, nội tiết, hệ tiêu hóa và sức khỏe sinh sản). Chỉ cần điều chỉnh sớm ngay khi mới chớm mệt là cơ thể hồi phục rất êm.',
      practicalAdvice:
        'Chú trọng dinh dưỡng sạch, cân bằng nội tiết và không để các thói quen xấu kéo dài thành nền bệnh.',
    },
    tai_bach: {
      shortTooltip: 'Tài Bạch tại Thai: nhiều ý tưởng kiếm tiền mới, hợp đầu tư hạt giống quy mô nhỏ và nuôi dưỡng nguồn thu tương lai.',
      detailedMeaning:
        'Bạn nhạy với các xu hướng kiếm tiền mới mẻ và thích tìm tòi kênh thu nhập tiềm năng. Điểm cần lưu ý là tránh rót vốn lớn vào những dự án còn quá non nớt chưa có dòng tiền thực chứng.',
      practicalAdvice:
        'Chỉ dành một tỷ lệ nhỏ vốn nhàn rỗi cho các cơ hội mới hình thành, giữ phần lớn tài sản ở kênh vững chắc.',
    },
    tu_tuc: {
      shortTooltip: 'Tử Tức tại Thai: có duyên sớm với con cái hoặc sớm ấp ủ tâm huyết nuôi dạy thế hệ sau và các dự án tâm huyết.',
      detailedMeaning:
        'Đất Thai rất thuận cho ý nghĩa sinh sôi và ươm mầm tại cung Tử Tức: gia đình có duyên đón tin vui con cái, con trẻ giàu trí tưởng tượng và cần sự nâng niu đúng cách ngay từ những năm đầu đời.',
      practicalAdvice:
        'Chú trọng giáo dục sớm nhẹ nhàng, giữ môi trường gia đình ấm áp để nuôi dưỡng tiềm năng của con.',
    },
    phu_the: {
      shortTooltip: 'Phu Thê tại Thai: tình cảm khởi nguồn từ sự đồng điệu tâm hồn và cảm hứng chung; cần nuôi dưỡng bằng thực tế đời sống.',
      detailedMeaning:
        'Chuyện tình cảm thường có sự rung động tinh tế, nhiều dự định đẹp về tương lai chung và dễ gắn bó sâu sắc khi hai người cùng chia sẻ lý tưởng sống. Đôi khi kỳ vọng lý tưởng quá cao dễ gây hụt hẫng nhỏ.',
      practicalAdvice:
        'Gắn kết những ước mơ chung với trách nhiệm thực tế hàng ngày để tình yêu chín muồi bền vững.',
    },
    huynh_de: {
      shortTooltip: 'Huynh Đệ tại Thai: anh chị em giàu tình cảm, hay bàn bạc dự định chung; quỹ dự phòng đang ở giai đoạn gieo nền.',
      detailedMeaning:
        'Anh em thường có sự gắn bó tinh thần và hay chia sẻ ý tưởng, dự định tương lai với nhau. Kho tiền mặt dự phòng cần được nuôi dưỡng kiên nhẫn từng bước để lớn dần thành nguồn lực vững.',
      practicalAdvice:
        'Bắt đầu xây quỹ dự phòng ngay từ những khoản nhỏ đều đặn và bàn bạc thực tế trước khi cùng làm ăn.',
    },
  },

  'Dưỡng': {
    menh: {
      shortTooltip: 'Mệnh đóng đất Dưỡng: tính tình điềm đạm, bao dung, biết tự bồi đắp bản thân và phát triển bền vững theo năm tháng.',
      detailedMeaning:
        'Đất Dưỡng mang khí chất nuôi dưỡng và vun bồi: bạn có sự kiên nhẫn đáng quý, biết học hỏi từng bước, sống nhân hậu và có sức bền lâu dài. Không cần ồn ào vội vã, bạn càng trưởng thành càng toát lên vẻ vững chãi đáng tin cậy.',
      practicalAdvice:
        'Tin vào nhịp tiến bộ đều đặn của bản thân và tiếp tục đầu tư cho tri thức, sức khỏe mỗi ngày.',
    },
    phu_mau: {
      shortTooltip: 'Phụ Mẫu tại Dưỡng: cha mẹ giàu lòng chăm sóc, nuôi dưỡng chu đáo và gia đình có nền tảng tình thân ấm áp.',
      detailedMeaning:
        'Mối quan hệ với cha mẹ và bậc trưởng bối mang sắc thái nuôi dưỡng, bao bọc và nâng đỡ lâu dài. Bạn nhận được nhiều bài học về lòng kiên nhẫn, sự tử tế và cách chăm lo gia đình từ thế hệ trước.',
      practicalAdvice:
        'Đáp đền công dưỡng dục bằng sự hiện diện ấm áp và chăm sóc tinh thần đều đặn cho cha mẹ.',
    },
    phuc_duc: {
      shortTooltip: 'Phúc Đức tại Dưỡng: tâm thức bình hòa, biết tự chữa lành và nuôi dưỡng phúc khí dày dặn cho hậu vận.',
      detailedMeaning:
        'Đây là vị trí rất êm ấm cho đời sống tinh thần: bạn biết cách giữ tâm bình khí hòa, ít bị cuốn vào tranh đoạt cực đoan và có khả năng lan tỏa cảm giác an toàn, dễ chịu tới người xung quanh.',
      practicalAdvice:
        'Duy trì lối sống biết ơn, đọc sách dưỡng tâm và chăm sóc những niềm vui giản dị hàng ngày.',
    },
    dien_trach: {
      shortTooltip: 'Điền Trạch tại Dưỡng: mái ấm nuôi dưỡng bình an, nhà cửa ấm cúng và tài sản được bồi đắp vững dần qua từng năm.',
      detailedMeaning:
        'Không gian sống mang lại cảm giác dễ chịu, phục hồi năng lượng rất tốt sau mỗi ngày làm việc. Bạn có duyên chăm chút nhà cửa ngày một tươm tất và bồi đắp nền tích sản ổn định cho gia đình.',
      practicalAdvice:
        'Giữ gian bếp ấm lửa, góc nghỉ ngơi yên bình và tiếp tục tích lũy nhà cửa theo nhịp tài chính an toàn.',
    },
    quan_loc: {
      shortTooltip: 'Quan Lộc tại Dưỡng: sự nghiệp phát triển bền bỉ, rất hợp giáo dục, y tế, nhân sự, chăm sóc khách hàng hoặc xây dựng thương hiệu dài hạn.',
      detailedMeaning:
        'Bạn phù hợp với những công việc cần sự chăm chút tỉ mỉ, nuôi dưỡng khách hàng, đào tạo con người hoặc xây dựng hệ thống phát triển đường dài. Thành quả không đến quá gấp nhưng một khi đã vững thì rất khó lay chuyển.',
      practicalAdvice:
        'Kiên trì xây dựng uy tín chuyên môn và chất lượng dịch vụ vượt trội để khách hàng tự quay lại gắn bó.',
    },
    no_boc: {
      shortTooltip: 'Nô Bộc tại Dưỡng: có duyên vun đắp tình bạn và đội ngũ trung thành nhờ cách đối đãi chân thành, ân cần.',
      detailedMeaning:
        'Bạn biết quan tâm và nâng đỡ cộng sự nên dễ xây dựng được tập thể gắn bó lâu năm, ít biến động nhân sự. Các mối quan hệ đối tác phát triển tốt nhất qua sự tin cậy tích lũy theo thời gian.',
      practicalAdvice:
        'Tiếp tục nuôi dưỡng quan hệ chân thành song vẫn giữ tiêu chuẩn hiệu suất công việc rõ ràng.',
    },
    thien_di: {
      shortTooltip: 'Thiên Di tại Dưỡng: ra ngoài tạo cảm giác thân thiện, dễ mến, đi đến đâu cũng dễ hòa nhập và nhận được thiện chí.',
      detailedMeaning:
        'Phong thái ôn hòa, biết lắng nghe giúp bạn nhanh chóng tạo thiện cảm trong môi trường mới. Bạn có duyên gặp người tốt sẵn lòng chỉ dẫn và giúp đỡ âm thầm mỗi khi bước ra ngoài làm việc.',
      practicalAdvice:
        'Chủ động mở rộng giao lưu ở các cộng đồng tích cực để nhân rộng thêm những cơ duyên quý giá.',
    },
    tat_ach: {
      shortTooltip: 'Tật Ách tại Dưỡng: cơ thể phản hồi rất tốt với chế độ dưỡng sinh, ăn ngủ điều độ và chăm sóc phòng bệnh chủ động.',
      detailedMeaning:
        'Nền tảng sức khỏe có tính thích nghi và bồi đắp cao: chỉ cần duy trì ăn uống lành mạnh, ngủ đủ giấc và giữ tinh thần thư thái thì thể lực ngày càng dẻo dai, ít gặp bệnh nặng đột ngột.',
      practicalAdvice:
        'Biến việc ăn uống điều độ, ngủ sớm và vận động nhẹ nhàng thành thói quen hằng ngày suốt đời.',
    },
    tai_bach: {
      shortTooltip: 'Tài Bạch tại Dưỡng: tài lộc được bồi đắp vững chắc theo thời gian, càng kiên trì tích lũy hậu vận càng dư dả.',
      detailedMeaning:
        'Dòng tiền của bạn giống như dòng suối đều đặn nuôi dưỡng cánh đồng: thu nhập tăng ổn định theo kinh nghiệm và uy tín, ít bị sốc tài chính nếu giữ nguyên tắc tích lũy bền bỉ.',
      practicalAdvice:
        'Kiên định với kế hoạch tích lũy dài hạn, tránh sốt ruột chạy theo những lời hứa lợi nhuận nóng.',
    },
    tu_tuc: {
      shortTooltip: 'Tử Tức tại Dưỡng: có duyên nuôi dưỡng con cái chu đáo, con ngoan hiền biết hiếu thảo và giàu tình cảm gia đình.',
      detailedMeaning:
        'Không khí nuôi dạy con cái ấm áp, giàu sự kiên nhẫn và bao dung; con cái lớn lên có nền tảng cảm xúc vững vàng và tình cảm sâu đậm với cha mẹ. Các dự án dài hạn cũng phát triển êm thuận.',
      practicalAdvice:
        'Nuôi dưỡng con bằng sự đồng hành ấm áp kết hợp khuyến khích tinh thần tự lập dần theo độ tuổi.',
    },
    phu_the: {
      shortTooltip: 'Phu Thê tại Dưỡng: hôn nhân ấm áp, biết chăm sóc và nâng đỡ nhau từng chút một, càng về lâu càng bền sâu.',
      detailedMeaning:
        'Mối quan hệ vợ chồng phát triển bền bỉ nhờ sự chăm lo chu đáo trong từng việc nhỏ thường ngày. Tình cảm không quá ồn ào phô trương nhưng tạo cảm giác bình yên, nương tựa vững vàng suốt đường dài.',
      practicalAdvice:
        'Trân trọng những cử chỉ quan tâm giản dị mỗi ngày và cùng nhau bồi đắp sức khỏe, tinh thần cho cả hai.',
    },
    huynh_de: {
      shortTooltip: 'Huynh Đệ tại Dưỡng: tình anh chị em ấm áp, sẵn lòng đùm bọc nhau; kho tiền mặt được bồi đắp đều và chắc.',
      detailedMeaning:
        'Mối quan hệ anh chị em có sự quan tâm dịu dàng, biết đỡ đần nhau lúc khó khăn. Kho tài chính dự phòng có xu hướng đầy dần lên một cách ổn định nhờ lối sống điều độ và biết tính xa.',
      practicalAdvice:
        'Giữ gìn truyền thống gắn kết gia đình và duy trì thói quen bồi đắp quỹ dự phòng đều đặn.',
    },
  },
};

export const CHANG_SHENG_PALACE_MATRIX: Record<
  ChangShengStageName,
  Record<PalaceKey, ChangShengPalaceCell>
> = Object.fromEntries(
  CHANG_SHENG_STAGES_12.map((stage) => [
    stage,
    Object.fromEntries(
      (Object.entries(RAW_MATRIX[stage]) as Array<[PalaceKey, RawCell]>).map(([palaceKey, raw]) => [
        palaceKey,
        { stage, palaceKey, ...raw },
      ]),
    ),
  ]),
) as Record<ChangShengStageName, Record<PalaceKey, ChangShengPalaceCell>>;

/**
 * Normalizes stage spelling (`Trường Sinh` -> `Tràng Sinh`) and returns the exact
 * handcrafted `(stage, palaceKey)` cell from the 144-cell matrix.
 */
export function getChangShengPalaceMatrixEntry(
  stageName: string,
  palaceKey: PalaceKey,
): ChangShengPalaceCell {
  const normalized = (
    stageName === 'Trường Sinh' ? 'Tràng Sinh' : stageName
  ) as ChangShengStageName;
  const stageRow =
    CHANG_SHENG_PALACE_MATRIX[normalized] ?? CHANG_SHENG_PALACE_MATRIX['Tràng Sinh'];
  return stageRow[palaceKey] ?? stageRow.menh;
}

/** Returns exact count of populated cells in the 12 × 12 matrix (always 144). */
export function getChangShengMatrixCoverageCount(): number {
  let count = 0;
  for (const stage of CHANG_SHENG_STAGES_12) {
    count += Object.keys(CHANG_SHENG_PALACE_MATRIX[stage]).length;
  }
  return count;
}

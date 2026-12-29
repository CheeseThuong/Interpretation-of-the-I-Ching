/**
 * Layer 1A: 7 Major Stars (Tử Vi, Thiên Cơ, Thái Dương, Vũ Khúc, Thiên Đồng, Liêm Trinh, Thiên Phủ)
 * × All 12 Palaces × Brightness Nuances (84 curated, domain-distinct palace interpretations).
 *
 * Zero copy-paste across palaces; zero generic Mệnh blurbs pasted into non-Mệnh palaces.
 */

import type { PalaceKey } from '../types.js';

export interface MajorStarPalaceEntry {
  /** Real-life meaning of this Major Star specifically inside this palace */
  coreInPalace: string;
  /** Nuance when Miếu / Vượng / Đắc địa */
  brightNuance: string;
  /** Nuance when Bình hòa / Hãm địa */
  dimNuance: string;
  /** Specific real-life watchout inside this palace */
  watchout: string;
}

export type TwelvePalaceMajorMap = Record<PalaceKey, MajorStarPalaceEntry>;

export const MAJOR_STARS_PART1: Record<string, TwelvePalaceMajorMap> = {
  'Tử Vi': {
    menh: {
      coreInPalace: 'Cốt cách chững chạc, tự trọng cao, thích nhìn bức tranh tổng thể và tự cầm lái cuộc đời thay vì phụ thuộc.',
      brightNuance: 'Đứng ở thế sáng nên khí chất đĩnh đạc, dễ tạo niềm tin tự nhiên và quy tụ người giỏi đồng hành.',
      dimNuance: 'Ở thế Bình hòa dễ nặng tính tự ái hoặc đơn độc tự gánh vác nếu thiếu cộng sự phụ tá nâng đỡ.',
      watchout: 'Tránh ôm đồm mọi khâu vì sợ người khác làm chưa đạt chuẩn của mình.',
    },
    phu_mau: {
      coreInPalace: 'Cha mẹ thường là người có uy tín, nền nếp gia giáo nghiêm túc và kỳ vọng cao vào sự trưởng thành của con cái; cấp trên trực tiếp cũng hay là người có vị thế.',
      brightNuance: 'Được cha mẹ định hướng bài bản từ nhỏ và dễ gặp cấp trên biết trọng dụng người có thực lực.',
      dimNuance: 'Dễ thấy khoảng cách thế hệ vì bậc trên hơi nghiêm khắc hoặc ít biểu lộ sự gần gũi bằng lời nói.',
      watchout: 'Nên đối thoại tôn trọng, minh bạch kế hoạch với cha mẹ và sếp thay vì im lặng làm ngược ý.',
    },
    phuc_duc: {
      coreInPalace: 'Đời sống tinh thần ưa sự đàng hoàng, tự tôn và có tiêu chuẩn cao về giá trị sống; dòng họ thường có nếp gia phong trọng danh dự.',
      brightNuance: 'Tâm thế vững vàng, biết tự cân bằng trước sóng gió và hưởng phúc ấm dài lâu về hậu vận.',
      dimNuance: 'Dễ tự tạo áp lực phải hoàn hảo hoặc khó thả lỏng hoàn toàn khi công việc chưa xong.',
      watchout: 'Tập buông bớt tâm lý phải kiểm soát mọi thứ để giữ đầu óc thư thái.',
    },
    dien_trach: {
      coreInPalace: 'Hợp nhà cửa khang trang, địa thế cao ráo, khu dân cư văn minh; có xu hướng tích sản bền vững và chú trọng sự tươm tất của tổ ấm.',
      brightNuance: 'Dễ sở hữu bất động sản có giá trị giữ giá tốt, không gian sống mang lại cảm giác vững chãi và ấm áp.',
      dimNuance: 'Gây dựng nhà cửa phải đi từng bước từ sức mình, cần thời gian tích lũy dài hơi.',
      watchout: 'Tránh vay quá sức chỉ để mua nhà vượt tầm tài chính nhằm giữ hình thức.',
    },
    quan_loc: {
      coreInPalace: 'Con đường sự nghiệp hợp vai trò quản trị, điều phối tổng thể, hoạch định chiến lược hoặc vị trí chuyên môn đứng đầu bộ phận.',
      brightNuance: 'Uy tín nghề nghiệp lên đều, dễ được giao trọng trách điều hành hoặc xây dựng hệ thống quy củ.',
      dimNuance: 'Thường phải tự chứng minh năng lực qua nhiều thử thách thực tế trước khi được trao toàn quyền.',
      watchout: 'Cần xây dựng cộng sự kế cận và học cách ủy quyền rõ ràng.',
    },
    no_boc: {
      coreInPalace: 'Vòng giao tế thường có những người bạn, đối tác hoặc khách hàng có vị thế xã hội, tự trọng cao và coi trọng sự chuyên nghiệp.',
      brightNuance: 'Kết giao được với cộng sự chất lượng, khách hàng lớn và đồng nghiệp biết tôn trọng ranh giới.',
      dimNuance: 'Cấp dưới hoặc bạn bè có cá tính mạnh, khó chiều nếu giao việc thiếu quy chuẩn rõ ràng.',
      watchout: 'Hợp tác phải đặt nguyên tắc công bằng và tôn trọng thể diện đôi bên lên hàng đầu.',
    },
    thien_di: {
      coreInPalace: 'Khi bước ra xã hội tạo ấn tượng điềm đạm, đáng tin cậy và có sức nặng lời nói; càng ra môi trường lớn càng dễ phát huy năng lực.',
      brightNuance: 'Ra ngoài dễ gặp quý nhân có địa vị, thuận lợi mở rộng đối ngoại và xây uy tín công chúng.',
      dimNuance: 'Khi mới đến môi trường lạ thường phải tự khẳng định uy tín từ con số không trước khi được nể trọng.',
      watchout: 'Giữ thái độ khiêm nhường và hòa nhã để tránh bị xem là xa cách.',
    },
    tat_ach: {
      coreInPalace: 'Thể trạng nền tương đối vững nhờ khí Thổ trung hòa, nhưng khi căng thẳng kéo dài dễ ảnh hưởng tiêu hóa, dạ dày và cảm giác áp lực tinh thần tự đặt ra.',
      brightNuance: 'Sức phục hồi tốt và có ý thức giữ gìn lối sống điều độ, ít để mệt mỏi vượt tầm kiểm soát.',
      dimNuance: 'Dễ bị rối loạn tiêu hóa, đầy trướng hoặc căng đầu khi ôm nhiều trách nhiệm không chia sẻ.',
      watchout: 'Ăn uống đúng giờ, giảm đồ nặng bụng và giữ lịch kiểm tra sức khỏe tổng quát hằng năm.',
    },
    tai_bach: {
      coreInPalace: 'Kiếm tiền dựa trên uy tín, vị thế quản trị và giá trị chuyên môn cao; chuộng nguồn thu minh bạch, đường hoàng hơn là đầu cơ mạo hiểm.',
      brightNuance: 'Khả năng điều phối dòng tiền lớn tốt, tài chính ổn định và tăng trưởng bền theo thâm niên.',
      dimNuance: 'Thu nhập gắn chặt với nỗ lực tự thân, đôi khi chi tiêu rộng tay cho thể diện hoặc quan hệ.',
      watchout: 'Luôn kiểm soát chi phí cố định và không đầu tư theo tâm lý sĩ diện.',
    },
    tu_tuc: {
      coreInPalace: 'Con cái hoặc thế hệ kế cận thường có cá tính độc lập, tự trọng cao và có tố chất dẫn dắt; trong hùn hạp đầu tư chuộng dự án quy củ, minh bạch.',
      brightNuance: 'Dễ nuôi dưỡng tinh thần tự chủ cho con cái và gặt hái uy tín ở các dự án ươm mầm dài hạn.',
      dimNuance: 'Phong cách giáo dục đôi khi hơi khắt khe hoặc đặt tiêu chuẩn cao khiến khoảng cách giao tiếp tăng.',
      watchout: 'Lắng nghe mong muốn riêng của con và minh bạch quyền quản trị khi góp vốn làm chung.',
    },
    phu_the: {
      coreInPalace: 'Người phối ngẫu thường có phong thái chững chạc, tự lập, trọng thể diện và có vị thế riêng trong công việc hoặc gia đình.',
      brightNuance: 'Vợ chồng tôn trọng nhau, cùng nâng đỡ vị thế và giữ nền nếp gia đình đàng hoàng.',
      dimNuance: 'Cả hai dễ giữ cái tôi cao, ngại xuống nước trước khi xảy ra tranh luận quan điểm.',
      watchout: 'Ưu tiên sự mềm mỏng trong tổ ấm, tránh biến gia đình thành nơi phân định đúng – sai cứng nhắc.',
    },
    huynh_de: {
      coreInPalace: 'Anh chị em hoặc cộng sự ngang hàng có tinh thần tự lập, trọng chữ tín; về vai trò Điền Tài chi khố, kho tiền mặt được quản lý khá chặt chẽ và có trật tự.',
      brightNuance: 'Anh em có vị thế riêng, hỗ trợ nhau đàng hoàng khi cần và năng lực giữ tiền mặt lưu động vững.',
      dimNuance: 'Mỗi người theo đuổi hướng đi riêng nên ít gần gũi thường xuyên; quỹ tiền mặt dễ tốn cho việc chung gia đình.',
      watchout: 'Giữ rạch ròi tài chính giữa quỹ tiết kiệm cá nhân và các khoản chi hỗ trợ ngang hàng.',
    },
  },

  'Thiên Cơ': {
    menh: {
      coreInPalace: 'Đầu óc nhanh nhạy, giỏi phân tích quy luật, xoay xở tình huống linh hoạt và luôn muốn tối ưu cách làm thay vì đi theo lối mòn.',
      brightNuance: 'Tư duy mạch lạc, sắc sảo về kế hoạch và học hỏi kỹ năng mới rất nhanh.',
      dimNuance: 'Ở thế Bình/Hãm dễ nghĩ quá nhiều, hay đổi phương án giữa chừng và căng thẳng thần kinh.',
      watchout: 'Chốt tối đa 1–2 mục tiêu ưu tiên mỗi giai đoạn và ấn định hạn hành động rõ ràng.',
    },
    phu_mau: {
      coreInPalace: 'Cha mẹ thường là người nhạy bén, hay lo nghĩ hoặc từng trải qua nhiều thay đổi chỗ ở/công việc; cấp trên thường trọng tư duy giải pháp và tốc độ xử lý.',
      brightNuance: 'Tiếp thu được nếp tư duy linh hoạt từ gia đình và dễ hợp rơ với lãnh đạo có đầu óc đổi mới.',
      dimNuance: 'Quan điểm giữa hai thế hệ đôi lúc khác nhau về nhịp sống hoặc cách chọn nghề, dễ tranh luận nhỏ.',
      watchout: 'Trình bày phương án bằng lập luận gọn gàng, thực tế khi trao đổi với cha mẹ và cấp trên.',
    },
    phuc_duc: {
      coreInPalace: 'Đời sống tinh thần vận hành liên tục, đầu óc giàu ý tưởng nhưng cũng hay suy tư, tính trước nhiều kịch bản nên khó thật sự ngồi yên.',
      brightNuance: 'Tâm trí sáng suốt, giàu khả năng tự học hỏi, chiêm nghiệm và tháo gỡ nỗi lo bằng tư duy tỉnh táo.',
      dimNuance: 'Ở thế Bình/Hãm dễ rơi vào vòng lặp nghĩ ngợi về đêm, bồn chồn hoặc lo xa cho chuyện chưa tới.',
      watchout: 'Rèn thói quen viết nỗi lo ra giấy và ngắt thiết bị trước giờ ngủ để làm dịu hệ thần kinh.',
    },
    dien_trach: {
      coreInPalace: 'Chỗ ở dễ có nhịp dịch chuyển, sửa sang hoặc thay đổi bố cục theo từng chặng công việc; thích không gian sống gọn gàng, thông minh và gần trục giao thông.',
      brightNuance: 'Linh hoạt nắm bắt cơ hội mua bán, nâng cấp nhà ở hoặc chọn được vị trí nhà rất tiện cho công việc.',
      dimNuance: 'Khó ở yên một chỗ quá lâu ở tiền vận, dễ phải chuyển thuê hoặc đổi không gian sống vài lần.',
      watchout: 'Kiểm tra kỹ quy hoạch, hợp đồng thuê/mua và tránh đổi nhà liên tục gây hao hụt chi phí.',
    },
    quan_loc: {
      coreInPalace: 'Rất hợp công việc dùng chất xám, phân tích hệ thống, công nghệ, tham mưu chiến lược, thiết kế quy trình, giảng dạy hoặc điều phối đa nhiệm.',
      brightNuance: 'Giỏi giải quyết bài toán phức tạp, dễ trở thành “bộ não hoạch định” không thể thiếu của tổ chức.',
      dimNuance: 'Dễ ôm nhiều hướng cùng lúc hoặc nhanh chán việc lặp lại đơn điệu, dẫn đến nhảy việc khi chưa kịp gặt quả.',
      watchout: 'Đào sâu một mũi nhọn chuyên môn lõi trước khi mở rộng sang nhánh phụ.',
    },
    no_boc: {
      coreInPalace: 'Bạn bè, đồng nghiệp và khách hàng đa dạng, năng động, hay thay đổi theo từng giai đoạn dự án; dễ kết nối với người làm trí thức, kỹ thuật, truyền thông.',
      brightNuance: 'Mạng lưới quan hệ thông minh, nhiều ý tưởng mới và trao đổi thông tin hữu ích cho công việc.',
      dimNuance: 'Độ gắn kết nhân sự dễ biến động nhanh, ít mối quan hệ đi đường dài nếu thiếu cơ chế phối hợp rõ.',
      watchout: 'Giữ cam kết bằng văn bản rõ ràng để tránh hiểu lầm khi đối tác đổi ý nhanh.',
    },
    thien_di: {
      coreInPalace: 'Ra ngoài xã hội rất nhanh thích nghi, giỏi quan sát thời thế và xoay xở khéo trong môi trường mới; hợp đi công tác, học hỏi liên vùng hoặc đổi mới địa bàn.',
      brightNuance: 'Càng bước ra môi trường năng động càng bật sáng ý tưởng, dễ gặp cộng sự ăn ý bên ngoài.',
      dimNuance: 'Lịch trình di chuyển nhiều dễ gây mệt mỏi hoặc phân tán mục tiêu nếu đi mà thiếu kế hoạch.',
      watchout: 'Lập lộ trình công tác, lịch trình di chuyển gọn gàng và ưu tiên chiều sâu kết nối.',
    },
    tat_ach: {
      coreInPalace: 'Hệ thần kinh, giấc ngủ, gan mật và vùng gân cơ – vai gáy là nhóm dễ nhạy cảm nhất khi đầu óc phải suy tính liên tục.',
      brightNuance: 'Nhạy bén lắng nghe tín hiệu cơ thể và biết tự điều chỉnh lối sống khoa học kịp thời.',
      dimNuance: 'Dễ mất ngủ, căng thẳng thần kinh, mỏi mắt hoặc đau mỏi cổ vai gáy khi làm việc khuya.',
      watchout: 'Giữ khung giờ ngủ cố định, tăng vận động giãn cơ nhẹ và tránh lạm dụng chất kích thích thần kinh.',
    },
    tai_bach: {
      coreInPalace: 'Dòng tiền sinh ra từ chất xám, kỹ năng chuyên môn, tư vấn, công nghệ hoặc khả năng xoay vòng cơ hội nhanh nhạy.',
      brightNuance: 'Kiếm tiền linh hoạt từ nhiều đầu việc trí tuệ, biết tối ưu hiệu suất nguồn lực.',
      dimNuance: 'Tiền vào – ra nhanh theo nhịp dự án, dễ thất thoát nếu đầu tư lướt sóng theo cảm tính.',
      watchout: 'Chuyển đều phần dư từ thu nhập trí tuệ sang kênh tích lũy cố định thay vì xoay vòng liên tục.',
    },
    tu_tuc: {
      coreInPalace: 'Con cái hoặc hậu bối thường lanh lợi, ham hỏi, giàu óc sáng tạo; trong hùn hạp đầu tư chuộng dự án linh hoạt, thiên về công nghệ hoặc dịch vụ mới.',
      brightNuance: 'Không khí nuôi dạy gần gũi như bạn đồng hành, dễ khơi mở tư duy độc lập cho con.',
      dimNuance: 'Dễ hay lo lắng chi tiết hoặc thay đổi phương pháp dạy/kế hoạch hợp tác khiến bên kia khó theo kịp.',
      watchout: 'Giữ nguyên tắc nhất quán với con cái và chốt rõ mô hình chia lợi ích khi góp vốn.',
    },
    phu_the: {
      coreInPalace: 'Người phối ngẫu thường trẻ trung hơn tuổi hoặc có tư duy lanh lợi, giỏi chuyên môn, thích trò chuyện sâu về ý tưởng và cuộc sống.',
      brightNuance: 'Hai vợ chồng dễ đồng điệu về trí tuệ, hỗ trợ nhau tốt trong việc lập kế hoạch gia đình.',
      dimNuance: 'Dễ suy diễn nhạy cảm hoặc hay đổi tâm trạng trước áp lực, làm nhịp tình cảm lên xuống.',
      watchout: 'Nói thẳng suy nghĩ bằng giọng ôn hòa thay vì đoán ý nhau trong im lặng.',
    },
    huynh_de: {
      coreInPalace: 'Anh chị em thông minh, mỗi người có cá tính và quỹ đạo riêng; ở vai trò Điền Tài chi khố, tiền mặt lưu động xoay vòng khá nhanh theo các kế hoạch cá nhân.',
      brightNuance: 'Anh em trao đổi ý tưởng tốt, biết hỗ trợ nhau về thông tin và giải pháp khi cần.',
      dimNuance: 'Ít ở gần nhau dài lâu hoặc dễ khác quan điểm; tiền mặt khó đọng lâu nếu không khóa tiết kiệm riêng.',
      watchout: 'Tách riêng quỹ dự phòng tiền mặt cố định để không bị rút ra cho các dự định bộc phát.',
    },
  },

  'Thái Dương': {
    menh: {
      coreInPalace: 'Cốt cách quang minh, thẳng thắn, nhiệt thành và sẵn sàng đứng ra gánh vác trách nhiệm cho tập thể lẫn người thân.',
      brightNuance: 'Tọa cung sáng (Dần–Ngọ) nên phong thái rạng rỡ, uy tín công khai cao và truyền năng lượng tích cực rất rõ.',
      dimNuance: 'Ở thế Bình/Hãm dễ vất vả âm thầm, làm nhiều cho người khác trước khi bản thân được ghi nhận xứng đáng.',
      watchout: 'Biết từ chối phần việc ngoài trách nhiệm để không tự bào mòn sức bền.',
    },
    phu_mau: {
      coreInPalace: 'Hình tượng người cha, trưởng bối hoặc cấp trên trực tiếp có sức ảnh hưởng rõ rệt, thiên về sự thẳng thắn, trách nhiệm và minh bạch.',
      brightNuance: 'Gia đình gốc có uy tín tốt, cha mẹ hoặc lãnh đạo hỗ trợ công khai, rõ ràng về học vấn và sự nghiệp.',
      dimNuance: 'Cha mẹ hoặc cấp trên hay phải gánh vác vất vả, dễ có khoảng cách địa lý hoặc ít thời gian trò chuyện nhẹ nhàng.',
      watchout: 'Thể hiện sự trân trọng cụ thể với cha mẹ và trình bày báo cáo minh bạch với cấp trên.',
    },
    phuc_duc: {
      coreInPalace: 'Đời sống tinh thần hướng ngoại, ưa hoạt động có ích cho cộng đồng và tìm thấy niềm vui khi được cống hiến, lan tỏa giá trị.',
      brightNuance: 'Tâm thế rộng mở, lạc quan, ít để bụng chuyện nhỏ và có phúc ấm danh dự từ gia phong.',
      dimNuance: 'Dễ ôm nỗi lo cho gia đình hoặc tập thể vào lòng, càng nghĩ nhiều càng hao sức tinh thần.',
      watchout: 'Dành thời gian nghỉ ngơi ngoài trời ánh sáng tự nhiên và học cách san sẻ trách nhiệm.',
    },
    dien_trach: {
      coreInPalace: 'Ưa không gian sống rộng thoáng, nhiều ánh sáng tự nhiên, mặt tiền sáng sủa; không khí gia đình cởi mở và hiếu khách.',
      brightNuance: 'Nhà cửa sáng đẹp, dễ tạo dựng được cơ ngơi đàng hoàng và bầu không khí gia đạo đầy sinh khí.',
      dimNuance: 'Cần kiên nhẫn tự lực gây dựng chỗ ở, dễ tốn công lo toan chi phí sửa sang cho cả đại gia đình.',
      watchout: 'Chú ý hướng nắng, thông gió và tính toán kỹ ngân sách cải tạo nhà cửa.',
    },
    quan_loc: {
      coreInPalace: 'Sự nghiệp nổi bật ở các ngành cần uy tín công khai, truyền thông, giáo dục, đối ngoại, quản lý công, pháp lý hoặc phục vụ cộng đồng.',
      brightNuance: 'Công danh rộng mở, dễ có tiếng nói trọng lượng và được tập thể tin tưởng trao vai trò đại diện.',
      dimNuance: 'Thường phải gánh khối lượng việc lớn phía sau hậu trường, cần bền bỉ mới được ghi nhận đúng mức.',
      watchout: 'Đo lường thành quả bằng kết quả cụ thể thay vì chỉ dựa vào nhiệt huyết cá nhân.',
    },
    no_boc: {
      coreInPalace: 'Dễ kết giao rộng rãi, hay đóng vai trò người dẫn dắt hoặc sẵn lòng giúp đỡ bạn bè, đồng nghiệp và khách hàng.',
      brightNuance: 'Quanh mình có nhiều bạn bè thẳng thắn, nhiệt tình và đối tác minh bạch đáng tin cậy.',
      dimNuance: 'Dễ rơi vào cảnh cho đi nhiều hơn nhận lại hoặc bị người quen ỷ lại vào sự nhiệt tình của mình.',
      watchout: 'Giữ ranh giới hỗ trợ vừa sức để quan hệ bạn bè luôn bền lâu, không sinh mệt mỏi.',
    },
    thien_di: {
      coreInPalace: 'Bước ra xã hội tỏa phong thái cởi mở, đàng hoàng và dễ gây ấn tượng tốt ngay từ lần gặp đầu; rất thuận đi xa mở rộng tầm ảnh hưởng.',
      brightNuance: 'Càng bước ra sân chơi rộng càng gặp quý nhân nâng đỡ và thuận lợi cho công tác, đối ngoại.',
      dimNuance: 'Ra ngoài dễ bôn ba vất vả, phải tự xoay xở nhiều việc cùng lúc mới đứng vững địa bàn.',
      watchout: 'Giữ lịch trình công tác vừa sức và tránh phát ngôn quá thẳng nơi đông người.',
    },
    tat_ach: {
      coreInPalace: 'Nhóm cơ quan cần lưu tâm dưỡng sinh là thị lực (mắt), nhịp tim mạch – huyết áp, đầu óc và tình trạng nóng trong khi làm việc căng thẳng kéo dài.',
      brightNuance: 'Dương khí dồi dào, sức bật thể lực tốt nếu giữ được nhịp ngủ nghỉ điều độ.',
      dimNuance: 'Dễ mỏi mắt, đau đầu, mất ngủ hoặc tăng áp lực tim mạch khi lao lực và thức khuya.',
      watchout: 'Cho mắt nghỉ ngơi theo nhịp 20–20–20, ngủ sớm và kiểm tra huyết áp/thị lực định kỳ.',
    },
    tai_bach: {
      coreInPalace: 'Tài chính gắn liền với uy tín, danh tiếng và năng lực cống hiến; thường “trọng danh hơn lợi” và hay chi dùng rộng rãi cho người thân, tập thể.',
      brightNuance: 'Uy tín tốt giúp thu nhập tăng trưởng bền, dễ có nguồn thu công khai minh bạch.',
      dimNuance: 'Tiền kiếm bằng công sức nhiều nhưng cũng dễ chi ra nhanh vì hào phóng hoặc gánh việc giúp người khác.',
      watchout: 'Đặt hạn mức chi tiêu hỗ trợ người khác và tự động trích tiết kiệm trước khi tiêu.',
    },
    tu_tuc: {
      coreInPalace: 'Con cái hoặc thế hệ kế cận mang tinh thần cởi mở, hoạt bát, giàu năng lượng; trong hợp tác đầu tư ưu tiên dự án công khai, minh bạch pháp lý.',
      brightNuance: 'Dễ truyền lửa tự tin và tinh thần trách nhiệm cho con cái; dự án chung có sức lan tỏa tốt.',
      dimNuance: 'Vì bận rộn việc bên ngoài nên đôi khi thiếu thời gian hiện diện trọn vẹn cạnh con.',
      watchout: 'Ưu tiên chất lượng thời gian bên con và kiểm tra kỹ cơ chế minh bạch khi hùn hạp.',
    },
    phu_the: {
      coreInPalace: 'Người phối ngẫu có tính cách thẳng thắn, năng động, có tinh thần trách nhiệm cao và thường có công việc hướng ngoại.',
      brightNuance: 'Tình cảm rõ ràng, ấm áp, đôi bên dễ nâng đỡ nhau về danh dự và định hướng sống.',
      dimNuance: 'Dễ xảy ra cảnh một bên quá bận rộn gánh vác bên ngoài hoặc tranh luận thẳng gây chạm tự ái.',
      watchout: 'Học cách hạ giọng khi tranh luận và dành lịch hẹn riêng cố định cho hai vợ chồng.',
    },
    huynh_de: {
      coreInPalace: 'Anh chị em sống thẳng thắn, trọng nghĩa tình; về mặt Điền Tài chi khố, dòng tiền mặt luân chuyển khá thoáng nên cần kỷ luật giữ phần tích lũy.',
      brightNuance: 'Anh em quang minh, sẵn lòng hỗ trợ nhau khi có việc lớn trong gia đình.',
      dimNuance: 'Dễ có xu hướng tự gánh phần chi tiêu giúp người thân khiến quỹ tiền mặt mỏng đi.',
      watchout: 'Minh bạch khả năng hỗ trợ với anh em và bảo vệ quỹ dự phòng thanh khoản của riêng mình.',
    },
  },

  'Vũ Khúc': {
    menh: {
      coreInPalace: 'Cốt cách cương nghị, thực tế, kỷ luật cao, nói ít làm nhiều và lấy kết quả đo lường được làm thước đo giá trị.',
      brightNuance: 'Ý chí sắt đá, năng lực quản trị nguồn lực và thực thi mục tiêu đường dài cực kỳ bền bỉ.',
      dimNuance: 'Ở thế Bình hòa dễ chịu áp lực tài chính – công việc sớm và hơi khô cứng trong biểu đạt cảm xúc.',
      watchout: 'Giữ sự sắc bén cho công việc, còn với người thân hãy thêm lời hỏi han ấm áp.',
    },
    phu_mau: {
      coreInPalace: 'Cha mẹ có nếp sống thực tế, kỷ luật, chú trọng dạy con tính tự lập và quản lý tiền bạc; cấp trên thường đánh giá thẳng qua hiệu suất công việc.',
      brightNuance: 'Thừa hưởng nền tảng tác phong nghiêm túc, tự chủ và được lãnh đạo nể trọng về độ tin cậy.',
      dimNuance: 'Không khí gia đình hoặc quan hệ với sếp hơi nghiêm nghị, ít lời ngọt ngào vỗ về.',
      watchout: 'Thể hiện sự quan tâm bằng hành động cụ thể và trao đổi với cấp trên bằng số liệu rõ ràng.',
    },
    phuc_duc: {
      coreInPalace: 'Tâm thế thực tế, tìm thấy sự yên tâm khi cuộc sống có nền tảng vật chất và kế hoạch tài chính vững chắc; ít mơ mộng viển vông.',
      brightNuance: 'Nội tâm kiên định, chịu áp lực tốt và càng vững về trung hậu vận nhờ tích lũy thực chất.',
      dimNuance: 'Dễ tự thấy căng thẳng tinh thần mỗi khi công việc hoặc tiền bạc chưa đạt đúng mục tiêu đặt ra.',
      watchout: 'Tập cho phép bản thân nghỉ ngơi thư giãn mà không cảm thấy có lỗi với hiệu suất.',
    },
    dien_trach: {
      coreInPalace: 'Rất có duyên tích lũy nhà đất và tài sản hữu hình bằng thực lực; chuộng không gian sống gọn gàng, chắc chắn và tiện ích thực tế.',
      brightNuance: 'Năng lực giữ và nhân rộng tài sản bất động sản rất vững, càng về sau cơ ngơi càng chắc.',
      dimNuance: 'Mua sắm nhà cửa phải tính toán chặt dòng tiền, tránh ôm nợ vay quá căng ở giai đoạn đầu.',
      watchout: 'Giữ không khí gia đình mềm mại thay vì quá chú trọng kỷ luật cứng nhắc trong nhà.',
    },
    quan_loc: {
      coreInPalace: 'Sự nghiệp đặc biệt hợp tài chính – ngân hàng, kiểm toán, kỹ thuật, sản xuất, xây dựng, quản trị vận hành hoặc các dự án thực chiến cần kỷ luật sắt.',
      brightNuance: 'Thăng tiến chắc chắn nhờ hiệu suất vượt trội, uy tín thực thi và năng lực kiểm soát chất lượng.',
      dimNuance: 'Công việc đòi hỏi tự lực cày sâu, dễ va chạm với đồng nghiệp thiếu kỷ luật.',
      watchout: 'Kết hợp năng lực chuyên môn cứng với kỹ năng phối hợp mềm để đi lên vai trò lãnh đạo.',
    },
    no_boc: {
      coreInPalace: 'Bạn bè, đối tác và khách hàng thiên về nhóm thực tế, trọng hiệu quả và chữ tín công việc hơn là xã giao hình thức.',
      brightNuance: 'Thu hút được đối tác làm ăn nghiêm túc, sòng phẳng và khách hàng có năng lực thanh toán tốt.',
      dimNuance: 'Vòng bạn thân không quá đông vì tiêu chuẩn chọn người khá chặt và ít khéo xã giao.',
      watchout: 'Mọi hợp tác tiền bạc với bạn bè đều nên viết rõ điều khoản ngay từ đầu.',
    },
    thien_di: {
      coreInPalace: 'Bước ra xã hội tạo hình ảnh chuyên nghiệp, dứt khoát và đáng tin cậy; thích hợp ra ngoài kiếm tiền, giao thương hoặc nhận dự án thực tế.',
      brightNuance: 'Đi xa làm ăn có lộc thực tế, dễ khẳng định vị thế bằng bản lĩnh tự thân.',
      dimNuance: 'Ra ngoài hay gặp môi trường cạnh tranh thẳng thắn, phải tự lực xoay xở khá vất vả.',
      watchout: 'Giữ thái độ linh hoạt, mềm mỏng trong đàm phán đối ngoại để mở thêm quý nhân.',
    },
    tat_ach: {
      coreInPalace: 'Thuộc hành Kim nên nhóm cơ quan cần chú ý dưỡng sinh là hệ hô hấp (mũi họng, phế), da liễu, xương khớp – cột sống và căng cơ do lao lực.',
      brightNuance: 'Thể trạng rắn rỏi, chịu bền tốt nếu không làm việc quá sức kéo dài.',
      dimNuance: 'Dễ nhạy cảm đường hô hấp khi giao mùa, đau mỏi vai lưng hoặc chấn thương nhỏ khi vội vàng.',
      watchout: 'Giữ ấm vùng cổ ngực, khởi động kỹ khi tập thể thao và không chủ quan trước dấu hiệu mỏi mệt.',
    },
    tai_bach: {
      coreInPalace: 'Chính Tài tinh đắc vị: kiếm tiền bằng thực lực, kỷ luật vận hành và đầu óc tính toán thực tế; rất có năng lực kiểm soát ngân sách và tích lũy.',
      brightNuance: 'Tài chính vững mạnh, dòng tiền đều và có bản lĩnh quản trị nguồn vốn quy mô lớn.',
      dimNuance: 'Kiếm tiền vất vả bằng mồ hôi công sức, cần tránh đầu tư mạo hiểm thiếu biên an toàn.',
      watchout: 'Luôn duy trì kỷ luật phân bổ tài sản và đề phòng tắc thanh khoản khi mở rộng nhanh.',
    },
    tu_tuc: {
      coreInPalace: 'Con cái có tính tự lập và cá tính rõ từ sớm; trong hùn hạp làm ăn coi trọng tính minh bạch sổ sách và hiệu quả tài chính rõ ràng.',
      brightNuance: 'Rèn cho thế hệ sau ý thức tự chủ và trách nhiệm rất tốt; hợp tác đầu tư chắc tay.',
      dimNuance: 'Dễ hơi nghiêm khắc hoặc ít biểu lộ tình cảm mềm mại với con; hùn hạp dễ bất đồng về chia lợi nhuận.',
      watchout: 'Khen ngợi và lắng nghe con nhiều hơn; góp vốn chung bắt buộc có báo cáo tài chính định kỳ.',
    },
    phu_the: {
      coreInPalace: 'Người phối ngẫu có bản lĩnh tự lập, thực tế, chăm chỉ làm ăn và sống có trách nhiệm, nhưng phong cách giao tiếp thường thẳng và ít hoa mỹ.',
      brightNuance: 'Vợ chồng cùng chung chí hướng xây dựng kinh tế gia đình vững chắc và tôn trọng lời hứa.',
      dimNuance: 'Dễ thiếu sự lãng mạn hoặc tranh luận cứng khi cả hai đều giữ nguyên tắc cá nhân cao.',
      watchout: 'Chủ động thể hiện sự dịu dàng, chia sẻ cảm xúc thường xuyên thay vì chỉ nói chuyện công việc – tiền bạc.',
    },
    huynh_de: {
      coreInPalace: 'Anh chị em sống tự lập, rạch ròi; ở vai trò Điền Tài chi khố, đây là tín hiệu rất tốt cho kỷ luật giữ tiền mặt và bảo toàn thanh khoản.',
      brightNuance: 'Kho tiền mặt thực giữ chắc chắn, anh em ít dựa dẫm và sẵn sàng hỗ trợ đúng việc khi cần.',
      dimNuance: 'Tình cảm anh em đôi lúc hơi kín đáo, ít tâm sự sâu; tránh tranh luận tiền bạc chung.',
      watchout: 'Duy trì sự gần gũi ấm áp với anh em đồng thời giữ rõ nguyên tắc quản lý quỹ dự phòng.',
    },
  },

  'Thiên Đồng': {
    menh: {
      coreInPalace: 'Tâm tính nhân hậu, ôn hòa, giàu cảm thụ thẩm mỹ, ưa hòa khí và có khả năng tự làm mới tinh thần rất tốt sau những giai đoạn căng thẳng.',
      brightNuance: 'Dễ tạo thiện cảm tự nhiên, cuộc sống thuận hòa và càng trưởng thành càng biết kết hợp sự mềm mại với bản lĩnh.',
      dimNuance: 'Ở thế Bình/Hãm dễ bị cảm xúc dẫn dắt, trải qua vài lần đổi hướng hoặc thử thách mới thực sự cứng cáp.',
      watchout: 'Đặt kỷ luật nhẹ nhàng hằng ngày để tránh trì hoãn những việc quan trọng nhưng khô khan.',
    },
    phu_mau: {
      coreInPalace: 'Cha mẹ thường hiền hòa, tình cảm và quan tâm đến đời sống tinh thần của con cái; cấp trên dễ là người cởi mở, chuộng môi trường hợp tác thân thiện.',
      brightNuance: 'Không khí gia đình gốc ấm áp, dễ nhận sự động viên tinh thần và gặp lãnh đạo dễ gần.',
      dimNuance: 'Cha mẹ đôi khi hay lo lắng cảm tính hoặc giai đoạn đầu gia đình phải tự xoay xở nhiều.',
      watchout: 'Giữ sự chủ động và kỷ luật tiến độ khi làm việc dưới người lãnh đạo ôn hòa.',
    },
    phuc_duc: {
      coreInPalace: 'Phúc tinh đắc vị: đời sống tinh thần giàu khả năng tận hưởng niềm vui giản dị, tâm hồn mềm mại, trọng thiện tâm và dễ hồi phục sau áp lực.',
      brightNuance: 'Nội tâm an yên, lạc quan, là nguồn hậu thuẫn tinh thần rất đẹp cho cả hôn nhân lẫn tài chính.',
      dimNuance: 'Khi gặp biến động dễ buồn vu vơ, nhạy cảm trước không khí xung quanh hoặc ngại đối diện xung đột.',
      watchout: 'Nuôi dưỡng sở thích nghệ thuật, âm nhạc hoặc thiên nhiên để giữ mạch phúc khí ổn định.',
    },
    dien_trach: {
      coreInPalace: 'Thích không gian sống ấm cúng, thoải mái, gần cây xanh hoặc tiện ích thư giãn; khả năng gây dựng cơ ngơi thường theo hướng “từ nhỏ đến lớn” bền bỉ.',
      brightNuance: 'Gia đạo hòa ái, tổ ấm mang lại cảm giác dễ chịu và từng bước tích lũy được chỗ ở như ý.',
      dimNuance: 'Tiền vận dễ thay đổi chỗ ở hoặc thuê nhà trước khi an cư vững vàng vào trung vận.',
      watchout: 'Lập kế hoạch tích lũy mua nhà có kỷ luật thay vì chi tiêu quá nhiều cho tiện nghi ngắn hạn.',
    },
    quan_loc: {
      coreInPalace: 'Hợp môi trường làm việc nhân văn, sáng tạo, dịch vụ khách hàng, văn hóa – nội dung, ẩm thực – du lịch, giáo dục hoặc công việc cần khả năng tạo thiện cảm.',
      brightNuance: 'Công việc phát triển êm bền nhờ uy tín thân thiện, sức sáng tạo và khả năng hòa giải tập thể.',
      dimNuance: 'Dễ đổi ngành hoặc đổi môi trường ở giai đoạn đầu trước khi tìm thấy công việc đúng đam mê.',
      watchout: 'Giữ cam kết deadline rõ ràng để không mất đà khi cảm hứng lên xuống.',
    },
    no_boc: {
      coreInPalace: 'Bạn bè, đồng nghiệp và khách hàng thường thân thiện, hòa đồng; dễ xây dựng tệp khách hàng trung thành nhờ thái độ tận tâm, dễ mến.',
      brightNuance: 'Mạng lưới xã hội rộng và ấm áp, hay gặp người đồng hành thiện chí giúp đỡ nhẹ nhàng.',
      dimNuance: 'Dễ cả nể bạn bè hoặc gặp người cộng tác hơi thiếu kỷ luật nếu không phân công rạch ròi.',
      watchout: 'Giữ ranh giới công việc rõ ràng để tình bạn không bị ảnh hưởng bởi chuyện quyền lợi.',
    },
    thien_di: {
      coreInPalace: 'Bước ra xã hội dễ gây thiện cảm bởi phong thái gần gũi, dễ hòa nhập và hay gặp người giúp đỡ trên đường đi lại, công tác.',
      brightNuance: 'Ra ngoài thuận lợi về nhân duyên, mở rộng giao tế nhẹ nhàng và dễ tìm thấy môi trường sống hợp gu.',
      dimNuance: 'Khi thay đổi môi trường mới dễ thấy bỡ ngỡ lúc đầu nhưng sẽ thích nghi nhanh nếu có người dẫn dắt.',
      watchout: 'Chủ động chọn môi trường tích cực vì tâm lý dễ chịu ảnh hưởng bởi không khí xung quanh.',
    },
    tat_ach: {
      coreInPalace: 'Thuộc hành Thủy chủ cảm xúc và lưu thông: cần chú ý dưỡng sinh vùng thận – tiết niệu, tuần hoàn, tiêu hóa và cân bằng cân nặng khi sinh hoạt thiếu đều.',
      brightNuance: 'Cơ địa dễ phục hồi khi được nghỉ ngơi đúng nhịp và giữ tâm trạng vui vẻ.',
      dimNuance: 'Dễ suy nhược nhẹ, rối loạn giấc ngủ hoặc ăn uống thất thường mỗi khi buồn phiền kéo dài.',
      watchout: 'Uống đủ nước, tập thể dục đều đặn và giữ tinh thần nhẹ nhõm thay vì nén cảm xúc.',
    },
    tai_bach: {
      coreInPalace: 'Thu nhập đến từ sự khéo léo, dịch vụ nhân văn, sáng tạo và khả năng xây dựng từ nền tảng nhỏ (“bạch thủ thành gia”); thích chi tiền cho trải nghiệm và chất lượng sống.',
      brightNuance: 'Dòng tiền lưu thông êm, càng làm bằng chữ tín thân thiện thì nguồn thu càng đều và bền.',
      dimNuance: 'Tiền dễ trôi theo cảm hứng chi tiêu hoặc chậm tích tụ ở giai đoạn đầu nếu thiếu kỷ luật ngân sách.',
      watchout: 'Cài đặt tiết kiệm tự động ngay đầu tháng trước khi chi cho sở thích cá nhân.',
    },
    tu_tuc: {
      coreInPalace: 'Con cái thường tình cảm, dễ thương, có khiếu thẩm mỹ; trong hợp tác đầu tư chuộng các dự án dịch vụ, sáng tạo, trải nghiệm người dùng.',
      brightNuance: 'Mối quan hệ cha mẹ – con cái gần gũi, cởi mở và tràn đầy niềm vui sinh hoạt gia đình.',
      dimNuance: 'Đôi khi dễ chiều theo cảm xúc của con hoặc cả nể đối tác khi góp vốn chung.',
      watchout: 'Kết hợp sự ấm áp với nguyên tắc kỷ luật rõ ràng trong cả nuôi dạy con lẫn hợp tác.',
    },
    phu_the: {
      coreInPalace: 'Người phối ngẫu có nét tâm hồn mềm mại, trọng tình cảm, thích sự sẻ chia ấm áp và không khí gia đình nhẹ nhàng.',
      brightNuance: 'Hôn nhân hòa ái, đôi bên biết chiều chuộng cảm xúc nhau và giữ được sự tươi mới dài lâu.',
      dimNuance: 'Ở thế Hãm địa dễ nhạy cảm, tủi thân hoặc kỳ vọng lãng mạn quá cao dẫn đến hụt hẫng khi va chạm đời thường.',
      watchout: 'Học cách trò chuyện chín chắn về trách nhiệm thực tế song song với việc giữ lửa tình cảm.',
    },
    huynh_de: {
      coreInPalace: 'Anh chị em tình cảm, dễ sẻ chia; về vai trò Điền Tài chi khố, tiền mặt có xu hướng lưu chuyển nhẹ nhàng để phục vụ sinh hoạt và trải nghiệm gia đình.',
      brightNuance: 'Hòa khí anh em tốt, sẵn lòng đùm bọc nhau lúc khó khăn và dòng tiền lưu động khá thoáng.',
      dimNuance: 'Dễ chi tiền mặt theo cảm tính hoặc hỗ trợ nhau thiếu kế hoạch khiến quỹ tích lũy tăng chậm.',
      watchout: 'Xây quỹ dự phòng tách biệt để vừa giữ tình cảm anh em vừa đảm bảo thanh khoản an toàn.',
    },
  },

  'Liêm Trinh': {
    menh: {
      coreInPalace: 'Cá tính sắc nét, nguyên tắc rõ ràng, tự tôn cao, làm việc có lề lối nhưng bên trong giàu đam mê và cảm xúc mãnh liệt.',
      brightNuance: 'Chính trực, bản lĩnh xử lý tình huống phức tạp rất sắc bén và có sức hút cá nhân nổi bật.',
      dimNuance: 'Ở thế Hãm địa khi chịu áp lực dễ nóng nảy, khắt khe với bản thân hoặc vướng căng thẳng về quy định.',
      watchout: 'Giữ quy trình minh bạch giấy tờ và tạm dừng hít thở sâu trước khi phản ứng lúc nóng giận.',
    },
    phu_mau: {
      coreInPalace: 'Cha mẹ và cấp trên thường là người thẳng tính, có nguyên tắc rõ ràng và yêu cầu cao về kỷ luật, sự trung thực.',
      brightNuance: 'Được rèn nền nếp nghiêm chỉnh từ sớm và dễ được lãnh đạo tin giao việc nhạy cảm, đòi hỏi liêm chính.',
      dimNuance: 'Dễ xảy ra bất đồng thẳng thắn với cha mẹ hoặc cấp trên khi hai bên đều giữ lập trường cứng.',
      watchout: 'Tuân thủ chặt quy chế văn thư, hợp đồng và chọn thời điểm mềm mỏng khi góp ý với bậc trên.',
    },
    phuc_duc: {
      coreInPalace: 'Nội tâm sâu sắc, nhạy cảm với sự công bằng và dễ bận tâm lâu trước những việc chưa thỏa đáng; luôn khao khát khẳng định giá trị riêng.',
      brightNuance: 'Ý chí tinh thần vững, biết biến áp lực thành động lực rèn luyện bản lĩnh và phẩm chất thanh liêm.',
      dimNuance: 'Dễ tích tụ bức bối ngầm, khó ngủ yên khi đang vướng tranh chấp hoặc chuyện chưa giải quyết dứt điểm.',
      watchout: 'Tìm kênh giải tỏa lành mạnh (thể thao, nghệ thuật, viết lách) thay vì dồn nén cảm xúc.',
    },
    dien_trach: {
      coreInPalace: 'Chú trọng gu thẩm mỹ riêng, tính riêng tư và trật tự rõ ràng trong không gian sống; nhà cửa nên minh bạch tuyệt đối về giấy tờ pháp lý.',
      brightNuance: 'Từng bước xây dựng được tổ ấm ngăn nắp, có cá tính thẩm mỹ và nền nếp sinh hoạt rõ ràng.',
      dimNuance: 'Dễ phát sinh tranh cãi nhỏ trong nhà do cái tôi hoặc rắc rối thủ tục khi mua bán, sửa chữa.',
      watchout: 'Kiểm tra kỹ sổ đỏ, hợp đồng thuê/mua và giữ lời nói mềm mỏng trong gia đình.',
    },
    quan_loc: {
      coreInPalace: 'Quan Lộc chủ tinh: rất hợp pháp chế – tuân thủ, kiểm soát nội bộ, quản trị dự án áp lực cao, kỹ thuật chính xác, hành chính hoặc nghệ thuật biểu đạt có cá tính.',
      brightNuance: 'Giữ kỷ cương vững, xử lý khủng hoảng sắc sảo và dễ tạo uy tín chuyên môn rất cao trong tổ chức.',
      dimNuance: 'Môi trường làm việc nhiều cạnh tranh quy chế, dễ áp lực giấy tờ hoặc mâu thuẫn nội bộ.',
      watchout: 'Thượng tôn chuẩn mực pháp lý và lưu trữ đầy đủ bằng chứng công việc.',
    },
    no_boc: {
      coreInPalace: 'Chọn bạn và đối tác rất kỹ theo tiêu chuẩn sòng phẳng, trung thực; quan hệ xã giao có sức hút nhưng dễ phân định rạch ròi yêu – ghét.',
      brightNuance: 'Kết nối được với cộng sự có bản lĩnh, làm việc đúng quy chuẩn và khách hàng có gu.',
      dimNuance: 'Dễ vướng thị phi quyền lợi, tranh cãi hợp đồng hoặc mất lòng với bạn bè nếu thiếu minh bạch.',
      watchout: 'Tuyệt đối tránh làm ăn kiểu tin miệng không hợp đồng với người quen.',
    },
    thien_di: {
      coreInPalace: 'Bước ra xã hội có khí chất nổi bật, tự tin, giỏi giao tế nhưng cũng dễ thu hút sự chú ý và cạnh tranh gay gắt từ môi trường bên ngoài.',
      brightNuance: 'Đi xa hoặc ra môi trường lớn dễ tỏa sáng bản lĩnh, xây dựng thương hiệu cá nhân sắc nét.',
      dimNuance: 'Ra ngoài cần cẩn trọng thủ tục, giao thông và lời ăn tiếng nói để tránh rắc rối không đáng có.',
      watchout: 'Giữ phong thái điềm tĩnh, chuẩn mực pháp lý và tuân thủ kỷ luật nơi công cộng.',
    },
    tat_ach: {
      coreInPalace: 'Thuộc Âm Hỏa chủ khí huyết và cảm xúc căng: cần lưu tâm dưỡng sinh về tim mạch, huyết áp, giấc ngủ, nóng trong và phản ứng stress nội tâm.',
      brightNuance: 'Khả năng chịu tải tốt và tự điều chỉnh nhịp sinh hoạt kỷ luật khi ý thức chăm sóc bản thân.',
      dimNuance: 'Dễ nổi nóng, bốc hỏa, mệt tim hoặc nổi mụn/dị ứng khi thức khuya và căng thẳng kéo dài.',
      watchout: 'Duy trì chế độ ăn thanh mát, vận động xả stress và khám sức khỏe định kỳ.',
    },
    tai_bach: {
      coreInPalace: 'Kiếm tiền trong môi trường cạnh tranh rõ ràng, từ chuyên môn sắc bén, quản trị dự án hoặc lĩnh vực thẩm mỹ – dịch vụ cao cấp.',
      brightNuance: 'Biết nắm bắt cơ hội giá trị cao và kiểm soát dòng tiền theo nguyên tắc chặt chẽ.',
      dimNuance: 'Dòng tiền biến động theo dự án; cực kỵ tranh chấp hợp đồng hoặc đầu tư vào vùng xám pháp lý.',
      watchout: 'Minh bạch thuế, chứng từ và chỉ tham gia các kênh tài chính đúng quy định.',
    },
    tu_tuc: {
      coreInPalace: 'Con cái có cá tính mạnh, giàu cảm xúc và năng khiếu thẩm mỹ; trong hợp tác đầu tư đòi hỏi thỏa thuận pháp lý chặt chẽ và ranh giới rõ ràng.',
      brightNuance: 'Dạy con sự ngay thẳng và bản lĩnh tự lập sớm; dự án sáng tạo chung có dấu ấn riêng.',
      dimNuance: 'Dễ xảy ra va chạm cái tôi với con ở tuổi lớn hoặc tranh cãi điều khoản khi hùn hạp.',
      watchout: 'Lắng nghe cảm xúc của con trước khi uốn nắn và giữ ranh giới chuẩn mực trong giao tế thứ cấp.',
    },
    phu_the: {
      coreInPalace: 'Tình cảm sâu đậm, mãnh liệt nhưng tiêu chuẩn cao; người phối ngẫu thường có cá tính rõ nét, sắc sảo và coi trọng lòng chung thủy.',
      brightNuance: 'Gắn bó sâu sắc, có sức hút dài lâu và cùng nhau giữ vững kỷ cương gia đình.',
      dimNuance: 'Dễ ghen tuông, khắt khe hoặc chiến tranh lạnh khi cảm thấy không được tôn trọng.',
      watchout: 'Tôn trọng không gian riêng của bạn đời và giải quyết hiểu lầm bằng đối thoại bình tĩnh.',
    },
    huynh_de: {
      coreInPalace: 'Anh chị em đều có cá tính mạnh và lập trường riêng; về vai trò Điền Tài chi khố, tiền mặt cần quản lý kỷ luật để tránh chi đột xuất vì thủ tục hay cảm xúc.',
      brightNuance: 'Anh em sòng phẳng, có bản lĩnh riêng và biết hỗ trợ đúng lúc khi có việc quan trọng.',
      dimNuance: 'Dễ xảy ra khác biệt quan điểm thẳng thắn nếu dính dáng quyền lợi chung.',
      watchout: 'Minh bạch tài chính chung và giữ quỹ tiền mặt dự phòng tách bạch khỏi rủi ro pháp lý.',
    },
  },

  'Thiên Phủ': {
    menh: {
      coreInPalace: 'Phong thái điềm tĩnh, chín chắn, thực tế, biết bảo toàn nguồn lực và mang lại cảm giác an tâm, tin cậy cho người xung quanh.',
      brightNuance: 'Bản lĩnh quản lý vững vàng, biết tích lũy dài hạn và giữ nhịp cuộc sống ổn định, đàng hoàng.',
      dimNuance: 'Đôi khi quá chuộng an toàn, ngại đổi mới hoặc bề ngoài vững nhưng bên trong tự lo về nguồn dự trữ.',
      watchout: 'Giữ nền an toàn làm gốc nhưng nên mở một phần nhỏ có kiểm soát cho sáng kiến mới.',
    },
    phu_mau: {
      coreInPalace: 'Cha mẹ thường là người chu đáo, coi trọng nền tảng gia đình ổn định và sự tích lũy bền vững; cấp trên chuộng phong cách làm việc chắc chắn, đáng tin.',
      brightNuance: 'Gia đình gốc tạo điểm tựa tinh thần – vật chất vững vàng và dễ được lãnh đạo tin cậy giao giữ nguồn lực.',
      dimNuance: 'Cách giáo dưỡng thiên về truyền thống, đôi lúc hơi thận trọng trước lựa chọn táo bạo của con.',
      watchout: 'Chứng minh tính khả thi và độ an toàn của kế hoạch khi xin sự đồng thuận từ gia đình hay sếp.',
    },
    phuc_duc: {
      coreInPalace: 'Đời sống tinh thần bình ổn, điềm đạm, thích sự đủ đầy yên ấm hơn là mạo hiểm kịch tính; gia phong trọng nền nếp tích đức.',
      brightNuance: 'Tâm thế khoan hòa, biết trân trọng hiện tại và tạo nền phúc khí vững chãi cho tài vận lẫn hôn nhân.',
      dimNuance: 'Dễ bận tâm khi cảm thấy nền an toàn tài chính hay gia đạo bị lung lay.',
      watchout: 'Nuôi dưỡng lòng hào sảng vừa mực và chia sẻ phúc lành với người thân.',
    },
    dien_trach: {
      coreInPalace: 'Tài Khố đắc vị tại Điền Trạch: rất có duyên tích lũy nhà đất, ưa tổ ấm rộng rãi, ấm cúng, đồ đạc đủ đầy và gia đạo nề nếp.',
      brightNuance: 'Nền tảng bất động sản vững chắc, khả năng giữ nhà và mở rộng tích sản dài hạn rất cao.',
      dimNuance: 'Cần phòng thế “kho rỗng” nếu gặp Không Kiếp/Hao tinh khiến chi phí duy trì nhà cửa tăng cao.',
      watchout: 'Chú ý bảo toàn sổ sách tài sản cố định và không dùng nhà đất thế chấp cho dự án rủi ro.',
    },
    quan_loc: {
      coreInPalace: 'Sự nghiệp hợp ngân hàng, quản lý tài sản, hậu cần – chuỗi cung ứng, hành chính quản trị, bất động sản hoặc vận hành tổ chức quy mô ổn định.',
      brightNuance: 'Vị thế nghề nghiệp lên bền bỉ, được tin tưởng giữ vị trí quản trị nguồn lực và ngân sách.',
      dimNuance: 'Tiến chậm mà chắc; đôi khi chậm bứt phá nếu ở môi trường cần cải tổ quá gấp.',
      watchout: 'Chủ động cập nhật công cụ quản trị hiện đại để tăng sức cạnh tranh.',
    },
    no_boc: {
      coreInPalace: 'Vòng bạn bè, đối tác và khách hàng thường chín chắn, ổn định, coi trọng hợp tác lâu dài và uy tín thực chất.',
      brightNuance: 'Dễ gặp đối tác có tiềm lực tốt, khách hàng gắn bó nhiều năm và nhân sự biết giữ nề nếp.',
      dimNuance: 'Một số cộng sự có thể hơi chậm đổi mới hoặc ngại nhận nhiệm vụ mạo hiểm.',
      watchout: 'Xây cơ chế phối hợp công bằng, rõ ràng để giữ chân đội ngũ tin cậy.',
    },
    thien_di: {
      coreInPalace: 'Ra ngoài xã hội gây ấn tượng đĩnh đạc, đáng tin, khéo giữ thể diện và biết tạo dựng quan hệ bền bỉ ở nơi mới.',
      brightNuance: 'Đi xa làm ăn hoặc công tác dễ gặp môi trường ổn định và quý nhân hỗ trợ thực tế.',
      dimNuance: 'Thường cân nhắc kỹ trước khi rời vùng quen thuộc, cần chuẩn bị kỹ hậu phương mới yên tâm đi xa.',
      watchout: 'Mạnh dạn mở rộng kết nối mới thay vì chỉ quanh quẩn trong vòng quen biết cũ.',
    },
    tat_ach: {
      coreInPalace: 'Thuộc Dương Thổ: nhóm cơ quan cần lưu tâm dưỡng sinh là hệ tiêu hóa – dạ dày, tỳ vị, chuyển hóa đường/mỡ và thói quen ngồi nhiều ít vận động.',
      brightNuance: 'Thể trạng bền bỉ, sức đề kháng nền khá vững nếu duy trì ăn uống chừng mực.',
      dimNuance: 'Dễ đầy bụng, tăng cân chậm chuyển hóa hoặc mỏi cơ lưng khi ít vận động thể chất.',
      watchout: 'Giữ chế độ ăn cân bằng, hạn chế đồ quá ngọt/béo và duy trì đi bộ nhanh hằng ngày.',
    },
    tai_bach: {
      coreInPalace: 'Kho tài lộc vững vàng: giỏi giữ tiền, kiểm soát chi tiêu và tích lũy bền bỉ theo chiến lược an toàn dài hạn.',
      brightNuance: 'Khả năng bảo toàn vốn và xây dựng tài sản tích lũy rất cao nhờ tư duy giữ kho chặt chẽ và dòng tích sản bền.',
      dimNuance: 'Nếu thiếu Lộc hoặc gặp Không Kiếp/Song Hao dễ bị “lộ khố”, tiền vào nhiều nhưng cũng phải chi lớn.',
      watchout: 'Giữ kỷ luật phân tầng tài sản (dự phòng – tích sản – tăng trưởng) và tránh cho vay thiếu đảm bảo.',
    },
    tu_tuc: {
      coreInPalace: 'Con cái thường điềm đạm, biết vun vén và coi trọng gia đình; trong hùn hạp đầu tư chuộng dự án thực tế, dòng tiền chắc và ít rủi ro.',
      brightNuance: 'Không khí nuôi dạy ổn định, tạo cho con cảm giác an toàn và nền tảng học vấn vững vàng.',
      dimNuance: 'Đôi khi bao bọc con khá kỹ nên cần khuyến khích con tự trải nghiệm sớm hơn.',
      watchout: 'Tạo không gian tự lập cho con và kiểm tra kỹ thanh khoản trước khi góp vốn dài hạn.',
    },
    phu_the: {
      coreInPalace: 'Người phối ngẫu thường chín chắn, thực tế, biết chăm lo kinh tế – nhà cửa và coi trọng sự bền vững của tổ ấm.',
      brightNuance: 'Hôn nhân êm ấm, bạn đời là hậu phương vững chắc giúp gia đình tích lũy ngày càng khấm khá.',
      dimNuance: 'Đôi lúc nhịp sống vợ chồng hơi đều đều, thiếu bất ngờ lãng mạn hoặc ngại thay đổi thói quen cũ.',
      watchout: 'Chủ động làm mới những buổi hẹn hò và chia sẻ mong muốn cảm xúc thay vì chỉ lo chuyện cơm áo.',
    },
    huynh_de: {
      coreInPalace: 'Anh chị em sống chững chạc, biết nâng đỡ nhau thực tế; ở vai trò Điền Tài chi khố, đây là một trong những cấu trúc giữ tiền mặt và thanh khoản tốt nhất.',
      brightNuance: 'Kho tiền mặt dồi dào, giữ của bền và tình cảm anh em hòa thuận, đáng tin cậy.',
      dimNuance: 'Nếu gặp sát hao tinh cần giữ kỹ sổ sách chi tiêu chung để tránh hao hụt quỹ dự trữ.',
      watchout: 'Bảo toàn quỹ thanh khoản cốt lõi và minh bạch mọi khoản đóng góp trong gia đình.',
    },
  },
};

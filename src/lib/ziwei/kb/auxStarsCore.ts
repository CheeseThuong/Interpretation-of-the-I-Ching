/**
 * ZiWei Nam Phái Auxiliary Stars Knowledge Base — Part 1: Core Stars (30 entries)
 * - Lục Cát Tinh (6): Tả Phụ, Hữu Bật, Văn Xương, Văn Khúc, Thiên Khôi, Thiên Việt
 * - Lục Sát Tinh (6): Kình Dương, Đà La, Địa Không, Địa Kiếp, Hỏa Tinh, Linh Tinh
 * - Tứ Hóa Tinh (4): Hóa Lộc, Hóa Quyền, Hóa Khoa, Hóa Kỵ
 * - Vòng Tràng Sinh (12): Tràng Sinh → Dưỡng (with palace overrides, e.g. Suy at Điền Trạch)
 * - Không Vong (2): Tuần, Triệt
 */

import type { PalaceKey } from '../types.js';
import type { SixGroupTextMap } from './domainGroups.js';

export type AuxStarCategory =
  | 'luc_cat'
  | 'luc_sat'
  | 'tu_hoa'
  | 'vong_trang_sinh'
  | 'vong_thai_tue'
  | 'vong_loc_ton_bac_si'
  | 'tuan_triet'
  | 'phu_tinh_dac_biet';

export interface AuxStarPalaceRecord {
  name: string;
  category: AuxStarCategory;
  polarity: 'cat' | 'hung' | 'trung_tinh';
  shortRole: string;
  byGroup: SixGroupTextMap;
  palaceOverrides?: Partial<Record<PalaceKey, string>>;
}

export const AUX_STARS_CORE_KB: Record<string, AuxStarPalaceRecord> = {
  /* ==================== LỤC CÁT TINH (6) ==================== */
  'Tả Phụ': {
    name: 'Tả Phụ',
    category: 'luc_cat',
    polarity: 'cat',
    shortRole: 'Trợ lực đồng đội, phò tá thực tế và tăng sức bền tập thể',
    byGroup: {
      menh_phuc:
        'Tăng tính bao dung, khéo tổ chức và biết lắng nghe tập thể; trong đời sống tinh thần thường có bạn đồng hành hoặc quý nhân đứng cạnh nâng đỡ lúc gian nan.',
      quan_di:
        'Rất lợi cho vai trò điều phối, quản trị nhóm và mở rộng quan hệ xã hội: đi làm dễ gặp đồng nghiệp hỗ trợ thật tâm, ra ngoài có người giới thiệu cơ hội.',
      tai_dien_huynh:
        'Mở rộng nguồn thu từ sự cộng tác và làm ăn tập thể; tại nhà đất dễ có người thân góp sức dựng nhà, tại Huynh Đệ cho thấy anh em đoàn kết và kho tiền mặt có lực bồi đắp.',
      phu_the:
        'Tăng tinh thần chia sẻ việc nhà và đồng cam cộng khổ; tuy nhiên vẫn cần giữ ranh giới cảm xúc rõ ràng với người ngoài để hôn nhân trọn vẹn niềm tin.',
      phu_tu_no:
        'Cha mẹ, con cái hoặc đội ngũ cấp dưới/cộng sự sẵn sàng sát cánh thực tế; dễ xây dựng mạng lưới cộng sự trung thành, làm việc ăn ý.',
      tat_ach:
        'Tăng khả năng hồi phục nhờ gặp thầy gặp thuốc và có người thân kề cận chăm sóc khi trái gió trở trời.',
    },
  },
  'Hữu Bật': {
    name: 'Hữu Bật',
    category: 'luc_cat',
    polarity: 'cat',
    shortRole: 'Hỗ trợ linh hoạt, khéo ứng biến và cầu nối mềm dẻo',
    byGroup: {
      menh_phuc:
        'Giúp tâm tính uyển chuyển, nhạy bén nhân tâm và giỏi xoay xở trong tình huống khó; nội tâm giàu thiện chí nên dễ nhận sự giúp đỡ bất ngờ từ người xung quanh.',
      quan_di:
        'Nâng cao năng lực ngoại giao mềm, xử lý khủng hoảng êm thấm và được cộng sự đứng sau hậu thuẫn; đi xa hay làm việc đa môi trường đều nhanh hòa nhập.',
      tai_dien_huynh:
        'Tạo thêm kênh thu phụ song song thu nhập chính; trong nhà đất giúp dễ tìm được môi giới hoặc người hướng dẫn uy tín khi giao dịch, giữ dòng tiền lưu động linh hoạt.',
      phu_the:
        'Người bạn đời tinh tế, khéo chiều chuộng và biết lắng nghe; nếu gặp thêm sao đào hoa thì cần minh bạch mọi mối giao tế bên ngoài để hôn nhân trọn vẹn niềm tin.',
      phu_tu_no:
        'Dễ có cộng sự mẫn tiệp, trợ lý đắc lực hoặc bạn bè khéo léo đứng ra kết nối cơ hội; trong gia đình gốc và với con cái tạo bầu không khí trao đổi nhẹ nhàng.',
      tat_ach:
        'Phản ứng cơ thể thích nghi tốt với phương pháp điều dưỡng nhẹ nhàng; tâm lý kín đáo dễ tìm được người tâm giao để chia sẻ.',
    },
  },
  'Văn Xương': {
    name: 'Văn Xương',
    category: 'luc_cat',
    polarity: 'cat',
    shortRole: 'Chính quy học thuật, văn bản hợp đồng, lý lẽ mạch lạc',
    byGroup: {
      menh_phuc:
        'Mang khí chất nho nhã, yêu thích tri thức, đọc hiểu nhanh và suy luận có hệ thống; đời sống tinh thần ưa sự thanh cao, học hỏi và thưởng thức văn hóa.',
      quan_di:
        'Lợi thế lớn trong thi cử, bằng cấp, viết lách, pháp chế, giảng dạy và trình bày trước đám đông; ra ngoài tạo ấn tượng lịch thiệp, ăn nói có trọng lượng.',
      tai_dien_huynh:
        'Kiếm tiền bằng chuyên môn trí óc, hợp đồng rõ ràng và sổ sách minh bạch; chuyện mua bán nhà đất thường chú trọng pháp lý đầy đủ, sổ đỏ rõ ràng.',
      phu_the:
        'Người phối ngẫu có học thức, ăn nói chừng mực, đề cao sự đồng điệu về tri thức và cách ứng xử lịch sự; chú ý nếu đi cùng Hóa Kỵ thì tránh tranh luận câu chữ nhỏ nhặt.',
      phu_tu_no:
        'Cha mẹ trọng nề nếp học hành, con cái ham học hoặc có năng khiếu ngôn ngữ; cấp trên và cộng sự thường là giới trí thức, làm việc theo văn bản chuẩn chỉnh.',
      tat_ach:
        'Cơ địa nhạy với căng thẳng do lao lực trí óc, đọc màn hình nhiều hoặc mất ngủ vì suy nghĩ; cần chăm sóc mắt, hệ thần kinh và giữ giờ nghỉ điều độ.',
    },
  },
  'Văn Khúc': {
    name: 'Văn Khúc',
    category: 'luc_cat',
    polarity: 'cat',
    shortRole: 'Tài hoa nghệ thuật, ăn nói duyên dáng và trực giác tinh tế',
    byGroup: {
      menh_phuc:
        'Giàu cảm xúc thẩm mỹ, trực giác nhạy bén, giỏi diễn đạt có hồn và có năng khiếu nghệ thuật/sáng tạo; tinh thần dễ tìm niềm vui từ âm nhạc, sách vở, du ngoạn.',
      quan_di:
        'Thuận lợi cho ngành sáng tạo, truyền thông, tư vấn, giáo dục, thiết kế và đối ngoại; khi bước ra xã hội dễ tạo thiện cảm nhờ cách nói chuyện linh hoạt, duyên dáng.',
      tai_dien_huynh:
        'Kiếm tiền nhờ tài lẻ, kỹ năng mềm, dịch vụ chất lượng cao hoặc sáng tạo nội dung; không gian sống thường được bày biện tinh tế, có gu thẩm mỹ riêng.',
      phu_the:
        'Đời sống tình cảm lãng mạn, có sức hút tinh tế và coi trọng sự ngọt ngào trong giao tiếp; nếu gặp Văn Khúc Hóa Kỵ cần tránh đa nghi hoặc hiểu lầm vì lời nói bóng gió.',
      phu_tu_no:
        'Bạn bè, khách hàng và con cái giàu năng khiếu, giao tiếp cởi mở; dễ gặp cấp trên hoặc đối tác đề cao sự sáng tạo và khả năng thuyết phục.',
      tat_ach:
        'Nhạy cảm về cảm xúc và giấc ngủ khi gặp chuyện buồn phiền; dưỡng sinh bằng âm nhạc, đi bộ ngoài trời và sinh hoạt nghệ thuật giúp giải tỏa rất nhanh.',
    },
  },
  'Thiên Khôi': {
    name: 'Thiên Khôi',
    category: 'luc_cat',
    polarity: 'cat',
    shortRole: 'Quý nhân dương (đề bạt công khai), vị thế tiên phong và danh dự',
    byGroup: {
      menh_phuc:
        'Cốt cách đàng hoàng, tự trọng cao, thường có xu hướng đứng mũi chịu sào; đời sống tinh thần được bậc trưởng bối hoặc tổ ấm nâng đỡ rõ rệt lúc bước ngoặt.',
      quan_di:
        'Cát tinh hàng đầu cho thi cử, ứng tuyển và thăng tiến: dễ lọt vào mắt xanh lãnh đạo, được trao cơ hội công khai và gặp quý nhân mở cửa khi ra xã hội.',
      tai_dien_huynh:
        'Tài lộc gắn với uy tín và cơ hội lớn từ người có vị thế giới thiệu; chuyện nhà đất dễ chọn được vị trí khang trang, sáng sủa, có giá trị lâu dài.',
      phu_the:
        'Người phối ngẫu có phong thái đĩnh đạc, gia cảnh hoặc học vấn khá, trọng danh dự và biết nâng tầm hình ảnh cho gia đình chung.',
      phu_tu_no:
        'Cha mẹ hoặc cấp trên là người có uy tín, sẵn sàng dìu dắt; con cái có chí hướng vươn lên, tệp khách hàng/đối tác có nhiều nhân vật vị thế cao.',
      tat_ach:
        'Gặp sự cố sức khỏe thường sớm phát hiện và gặp được bác sĩ, chuyên gia giỏi hướng dẫn kịp thời.',
    },
  },
  'Thiên Việt': {
    name: 'Thiên Việt',
    category: 'luc_cat',
    polarity: 'cat',
    shortRole: 'Quý nhân âm (nâng đỡ âm thầm), cơ duyên bất ngờ và che chở tinh tế',
    byGroup: {
      menh_phuc:
        'Mang khí chất thanh nhã, dễ nhận sự ưu ái kín đáo từ người xung quanh; khi tâm lý chông chênh hay gặp tình huống khó thường có cơ duyên mở lối nhẹ nhàng.',
      quan_di:
        'Hay gặp người hỗ trợ âm thầm sau hậu trường, giới thiệu việc tốt hoặc tạo điều kiện thuận lợi khi công tác, chuyển việc hay mở rộng quan hệ đối ngoại.',
      tai_dien_huynh:
        'Dễ có nguồn hỗ trợ tài chính đúng lúc cần vốn xoay vòng hoặc mua nhà; trong anh em có người biết nghĩ, kín đáo giúp nhau lúc cần thiết.',
      phu_the:
        'Cơ duyên gặp bạn đời thường qua sự mai mối mát tay hoặc môi trường văn minh; người phối ngẫu thanh lịch, biết ứng xử mềm mỏng và hỗ trợ hậu phương.',
      phu_tu_no:
        'Dễ được nữ quý nhân, cố vấn hoặc đối tác thiện chí tạo điều kiện trong công việc và học tập; môi trường gia đình gốc có nét ấm áp, biết đỡ đần nhau.',
      tat_ach:
        'Hóa giải bớt sự nặng nề của áp lực thể chất và tâm lý; dễ gặp phương pháp dưỡng sinh hợp cơ địa giúp phục hồi êm ái.',
    },
  },

  /* ==================== LỤC SÁT TINH (6) ==================== */
  'Kình Dương': {
    name: 'Kình Dương',
    category: 'luc_sat',
    polarity: 'hung',
    shortRole: 'Xung lực sắc bén, quyết liệt thẳng thừng và dễ va chạm trực diện',
    byGroup: {
      menh_phuc:
        'Tính cách bộc trực, quyết đoán nhanh và không chịu khuất phục; mặt trái là dễ nóng nảy, nói thẳng gây mất lòng và tự tạo căng thẳng tinh thần vì muốn mọi việc dứt điểm ngay.',
      quan_di:
        'Mạnh về kỹ thuật mũi nhọn, thực chiến, phẫu thuật, cơ khí hoặc xử lý việc khó cần quyết đoán; khi ra xã hội dễ gặp cạnh tranh trực diện nên cần giữ bình tĩnh để tránh va chạm.',
      tai_dien_huynh:
        'Kiếm tiền quyết liệt, dám xông pha việc khó nhưng dễ có khoản chi bất ngờ vì nóng vội; chuyện nhà đất hoặc tiền bạc với anh em cần giấy tờ rạch ròi để tránh sứt mẻ.',
      phu_the:
        'Tình cảm mãnh liệt, yêu ghét rõ ràng nhưng rất dễ tranh cãi trực diện khi bất đồng; cần quy tắc hạ nhiệt kịp thời và tránh nói lời tổn thương lúc nóng giận.',
      phu_tu_no:
        'Quan hệ với cha mẹ, cấp trên hoặc cộng sự dễ phát sinh tranh luận thẳng thắn về nguyên tắc; cần tách biệt góp ý công việc khỏi cái tôi cá nhân.',
      tat_ach:
        'Cảnh báo chú ý an toàn khi di chuyển, dùng dụng cụ sắc nhọn, chấn thương thể thao nhỏ, vùng đầu mặt – xương khớp hoặc tình trạng viêm nhiễm cấp tính (nên kiểm tra sức khỏe định kỳ).',
    },
  },
  'Đà La': {
    name: 'Đà La',
    category: 'luc_sat',
    polarity: 'hung',
    shortRole: 'Sức ì kéo dài, trì hoãn âm thầm và độ bền chịu đựng cao',
    byGroup: {
      menh_phuc:
        'Làm việc kỹ lưỡng, có sức chịu đựng bền bỉ nhưng dễ suy nghĩ luẩn quẩn, ôm ấp chuyện cũ lâu nguôi; tinh thần hay tự tạo cảm giác vướng bận khó buông.',
      quan_di:
        'Tiến độ công việc hay bị kéo dài ở khâu phê duyệt hoặc phải sửa đi sửa lại mới xong; nếu hướng vào nghiên cứu sâu, kiểm định hay kỹ thuật tỉ mỉ lại biến thành lợi thế kiên trì.',
      tai_dien_huynh:
        'Dòng tiền hoặc giao dịch nhà đất dễ bị chậm thanh toán, vướng thủ tục kéo dài; kho tiền mặt cần tránh để tiền kẹt trong các khoản cho vay dây dưa khó thu hồi.',
      phu_the:
        'Tình cảm dễ rơi vào trạng thái chiến tranh lạnh, giận ngầm lâu ngày hoặc trục trặc cũ lặp đi lặp lại không chịu nói thẳng để giải quyết dứt điểm.',
      phu_tu_no:
        'Tương tác với gia đình gốc, đối tác hoặc cấp dưới dễ có sự chậm trễ tiến độ, hiểu lầm ngầm kéo dài; cần đặt mốc thời gian rõ ràng cho từng đầu việc.',
      tat_ach:
        'Lưu tâm các biểu hiện mỏi mệt kéo dài, răng miệng, xương khớp, vai gáy hoặc căng thẳng tích tụ âm ỉ vì hay nhịn và chịu đựng một mình.',
    },
  },
  'Địa Không': {
    name: 'Địa Không',
    category: 'luc_sat',
    polarity: 'hung',
    shortRole: 'Tư duy đột phá phi truyền thống, biến động bất ngờ và khoảng hẫng thực tế',
    byGroup: {
      menh_phuc:
        'Đầu óc sáng tạo táo bạo, nhìn vấn đề khác số đông và giàu trực giác triết lý/tâm linh; nhưng tâm lý dễ hụt hẫng bất chợt, hay chán lối mòn cũ và khó thấy đủ với hiện tại.',
      quan_di:
        'Hợp lĩnh vực sáng tạo, công nghệ mới, kiến trúc, nghiên cứu độc lập hoặc xử lý bài toán chưa có tiền lệ; ra ngoài dễ gặp cơ hội lẫn thử thách xoay chiều bất ngờ ngoài kịch bản.',
      tai_dien_huynh:
        'Dòng tiền lên xuống biên độ lớn, kỵ đầu cơ dàn trải hoặc tin vào dự án thiếu nền tảng; chuyện nhà đất và tích lũy tiền mặt cần khóa vào kênh an toàn, tránh lỗ hổng ngân sách đột xuất.',
      phu_the:
        'Tình cảm dễ gặp bước ngoặt bất ngờ (bén duyên nhanh hoặc thay đổi kế hoạch đột ngột); hợp với bạn đời cởi mở, cá tính độc lập và tôn trọng khoảng trời riêng.',
      phu_tu_no:
        'Quan hệ bạn bè, đối tác hoặc hợp tác hùn hạp khó đoán định bền lâu theo kiểu truyền thống; nên ưu tiên cam kết rõ ràng, không đặt kỳ vọng tuyệt đối vào lời hứa miệng.',
      tat_ach:
        'Lưu tâm tình trạng suy nhược đột ngột, chóng mặt, rối loạn giấc ngủ, căng thẳng thần kinh hoặc cảm giác trống rỗng nội tâm khi mất cân bằng nhịp sống.',
    },
  },
  'Địa Kiếp': {
    name: 'Địa Kiếp',
    category: 'luc_sat',
    polarity: 'hung',
    shortRole: 'Bùng nổ hành động, hao tổn đột biến và bản lĩnh tái thiết từ thử thách',
    byGroup: {
      menh_phuc:
        'Hành động nhanh, dám chấp nhận rủi ro và có sức bật mạnh sau va vấp; song cần kiểm soát sự bốc đồng cảm xúc để không tự phá vỡ thành quả đang xây.',
      quan_di:
        'Mạnh trong vai trò khởi nghiệp, mở thị trường mới, chuyển đổi số hoặc cứu dự án khủng hoảng; nhưng khi bước ra xã hội cần đề phòng cạnh tranh khốc liệt và biến cố tiến độ bất ngờ.',
      tai_dien_huynh:
        'Cảnh báo lớn về hao hụt tài sản đột xuất nếu đầu tư nóng vội hoặc thiếu quỹ dự phòng; nhà cửa/tài sản lớn cần bảo hiểm và kiểm tra kỹ chất lượng lẫn pháp lý trước khi xuống tiền.',
      phu_the:
        'Đời sống tình cảm nhiều cung bậc thăng trầm, dễ tranh cãi bộc phát vì khác biệt nhịp sống; kết hôn muộn hoặc chọn người từng trải, biết nhường nhịn sẽ hóa giải rất tốt.',
      phu_tu_no:
        'Dễ chịu thiệt thòi khi quá tin bạn bè, đối tác hoặc góp vốn chung thiếu kiểm soát; trong quan hệ cấp trên/gia đình nên tránh phản ứng nóng nảy nhất thời.',
      tat_ach:
        'Nhắc nhở phòng ngừa tai nạn nhỏ do vội vàng, kiệt sức vì làm việc quá đà và các vấn đề tuần hoàn, hô hấp hoặc đau nhức bất chợt khi bỏ bê nghỉ ngơi.',
    },
  },
  'Hỏa Tinh': {
    name: 'Hỏa Tinh',
    category: 'luc_sat',
    polarity: 'hung',
    shortRole: 'Nhiệt huyết bùng phát, tốc độ cao và áp lực nóng nảy',
    byGroup: {
      menh_phuc:
        'Phản ứng nhanh, giàu nhiệt huyết và dám làm ngay khi thấy cơ hội; tuy nhiên dễ nóng ruột, mất kiên nhẫn và khó ngồi yên thư giãn khi tâm trí đang bị kích thích.',
      quan_di:
        'Rất hiệu quả với công việc cần tốc độ, bán hàng bùng nổ, kỹ thuật điện – nhiệt – công nghệ hoặc chiến dịch ngắn hạn; ra ngoài cần kiềm chế tính vội vàng để không vướng va chạm.',
      tai_dien_huynh:
        'Có khả năng tạo khoản thu bứt phá nhanh (nhất là khi đi cùng Tham Lang), nhưng cũng dễ chi tiêu bốc đồng; trong nhà cần chú ý an toàn điện – nhiệt và giữ hòa khí tránh cãi vã nóng nảy.',
      phu_the:
        'Tình cảm bùng cháy nhanh, thẳng thắn nhưng dễ bùng nổ tranh cãi vì thiếu kiên nhẫn lắng nghe; cần hạ nhiệt ngay trước khi tranh luận chuyện lớn.',
      phu_tu_no:
        'Dễ có sự nóng tính giữa các thế hệ hoặc áp lực tiến độ gấp từ cấp trên và đối tác; giao tiếp mềm mỏng sẽ tránh sứt mẻ không đáng có.',
      tat_ach:
        'Chú ý biểu hiện nóng trong, huyết áp, tim mạch, mất ngủ, viêm da hoặc bốc hỏa do stress; nên uống đủ nước, hạn chế chất kích thích và tập thở chậm.',
    },
  },
  'Linh Tinh': {
    name: 'Linh Tinh',
    category: 'luc_sat',
    polarity: 'hung',
    shortRole: 'Sắc sảo ngầm, tính toán sâu và căng thẳng dồn nén bên trong',
    byGroup: {
      menh_phuc:
        'Nội tâm sâu sắc, quan sát tinh tường và nhớ lâu; nhưng dễ giữ bức xúc âm ỉ bên trong rồi bùng lên bất ngờ, khiến tinh thần hay căng thẳng kéo dài.',
      quan_di:
        'Giỏi xử lý chiến lược ngầm, phân tích dữ liệu, kỹ thuật tinh vi và làm việc độc lập cường độ cao; khi ra xã hội nên cởi mở chia sẻ thông tin để tránh bị hiểu nhầm là khó gần.',
      tai_dien_huynh:
        'Nhạy bén nắm bắt cơ hội tài chính kín đáo và biết tích lũy theo mục tiêu; nhưng cần cẩn trọng các khoản chi phát sinh lặt vặt kéo dài hoặc bất đồng ngầm về tài sản chung.',
      phu_the:
        'Cảm xúc sâu đậm nhưng dễ để bụng tiểu tiết và hay suy diễn ý tứ của đối phương; đối thoại chân thành, thẳng thắn là chìa khóa gỡ căng thẳng.',
      phu_tu_no:
        'Quan hệ với cha mẹ, cấp trên hoặc đồng đội dễ có khoảng cách cảm xúc ngầm nếu hai bên không chịu nói rõ kỳ vọng của mình.',
      tat_ach:
        'Chú ý căng thẳng thần kinh kéo dài, đau đầu, tim mạch, tai – họng hoặc rối loạn giấc ngủ vì hay suy tư ban đêm.',
    },
  },

  /* ==================== TỨ HÓA TINH (4) ==================== */
  'Hóa Lộc': {
    name: 'Hóa Lộc',
    category: 'tu_hoa',
    polarity: 'cat',
    shortRole: 'Mở rộng duyên lành, sinh tài tự nhiên và tâm thế cởi mở',
    byGroup: {
      menh_phuc:
        'Tăng sự lạc quan, duyên giao tiếp và khả năng thu hút cơ hội thuận lợi; đời sống tinh thần hào sảng, biết tận hưởng cuộc sống và có phúc khí nuôi dưỡng.',
      quan_di:
        'Công việc gặp nhiều thuận duyên, dễ có dự án sinh lợi và được đồng nghiệp, khách hàng yêu mến; ra xã hội dễ tạo thiện cảm ngay từ lần gặp đầu tiên.',
      tai_dien_huynh:
        'Mở rộng kênh thu nhập chủ động lẫn phụ, dòng tiền xoay vòng thoáng; nhà cửa dễ khang trang ấm cúng, kho tiền mặt và tình anh em thêm sung túc.',
      phu_the:
        'Tình cảm ấm áp, quan tâm chăm sóc nhau chu đáo và dễ có duyên lành thuận lợi; hai người dễ cùng nhau gia tăng tài lộc sau khi gắn bó.',
      phu_tu_no:
        'Gia đình gốc thuận hòa, con cái tình cảm, tệp khách hàng/bạn bè mang lại nhiều cơ hội làm ăn và niềm vui thiết thực.',
      tat_ach:
        'Tâm trạng thoải mái giúp cơ thể phục hồi nhanh; chỉ cần lưu ý kiểm soát chế độ ăn uống và cân nặng vì dễ có khẩu vị tốt, ưa thưởng thức ngon miệng.',
    },
  },
  'Hóa Quyền': {
    name: 'Hóa Quyền',
    category: 'tu_hoa',
    polarity: 'cat',
    shortRole: 'Năng lực thực thi, tính chủ động kiểm soát và vị thế dẫn dắt',
    byGroup: {
      menh_phuc:
        'Củng cố ý chí tự chủ, quyết đoán và không ngại gánh trách nhiệm lớn; cần tiết chế xu hướng muốn kiểm soát mọi thứ để giữ sự nhẹ nhàng trong tâm trí.',
      quan_di:
        'Đẩy mạnh vị thế lãnh đạo, quyền quyết định chuyên môn và sức ảnh hưởng thực tế; ra ngoài thể hiện bản lĩnh rõ ràng, dễ đứng ra cầm trịch dự án.',
      tai_dien_huynh:
        'Chủ động điều phối dòng tiền lớn, dám đầu tư mở rộng quy mô hoặc làm chủ tài sản nhà đất; cần tránh độc đoán khi bàn chuyện tiền bạc với người thân.',
      phu_the:
        'Người bạn đời có cá tính mạnh, quyết đoán và hay chủ động cầm lái việc gia đình; đôi bên nên phân rõ lĩnh vực phụ trách để tránh tranh quyền nhau.',
      phu_tu_no:
        'Cha mẹ hoặc cấp trên có uy quyền và kỳ vọng cao; con cái có cá tính độc lập mạnh; trong đội nhóm cần phân quyền rạch ròi thay vì ôm đồm.',
      tat_ach:
        'Thể lực chịu tải tốt nhưng dễ rơi vào trạng thái gồng căng cơ thể hoặc cứng cổ vai gáy vì tự ép bản thân chạy cường độ cao.',
    },
  },
  'Hóa Khoa': {
    name: 'Hóa Khoa',
    category: 'tu_hoa',
    polarity: 'cat',
    shortRole: 'Uy tín tri thức, thanh danh minh bạch và hóa giải xung đột',
    byGroup: {
      menh_phuc:
        'Tăng sự điềm tĩnh, minh triết và uy tín cá nhân; gặp sóng gió tinh thần luôn biết tự soi chiếu bằng lý trí và có quý nhân chỉ lối hóa giải.',
      quan_di:
        'Rất đẹp cho học vị, chứng chỉ, nghiên cứu, danh tiếng chuyên môn và uy tín công chúng; ra ngoài được tôn trọng nhờ phong thái văn minh, có trước có sau.',
      tai_dien_huynh:
        'Tài chính tuy không bạo phát kiểu đầu cơ nhưng rất đều đặn, minh bạch và ít rơi vào khủng hoảng; nhà đất và sổ sách rõ ràng, anh em cư xử có lễ nghĩa.',
      phu_the:
        'Hôn nhân xây trên sự tôn trọng, hiểu biết và đối thoại văn minh; người phối ngẫu thường thanh lịch, có học thức và biết xử lý mâu thuẫn nhẹ nhàng.',
      phu_tu_no:
        'Cha mẹ, cấp trên hoặc cố vấn là người có tri thức, sẵn lòng nâng đỡ; bạn bè và đối tác thuộc giới làm việc bài bản, giữ chữ tín.',
      tat_ach:
        'Đệ nhất giải ách: tăng ý thức dưỡng sinh khoa học, dễ phát hiện sớm bất ổn sức khỏe và gặp đúng phương pháp điều trị phù hợp.',
    },
  },
  'Hóa Kỵ': {
    name: 'Hóa Kỵ',
    category: 'tu_hoa',
    polarity: 'hung',
    shortRole: 'Điểm dồn tâm lực, nút thắt giao tiếp/thủ tục và bài học rèn kỹ lưỡng',
    byGroup: {
      menh_phuc:
        'Dễ tự tạo áp lực cho bản thân, suy nghĩ nhiều, hay để tâm lời nhận xét và cầu toàn quá mức; nếu biết chuyển sự tỉ mỉ này vào nghiên cứu chuyên sâu lại trở thành điểm mạnh.',
      quan_di:
        'Công việc hay gặp nút thắt quy trình, áp lực trách nhiệm hoặc hiểu lầm giao tiếp với đồng nghiệp/khách hàng; đòi hỏi làm việc có văn bản xác nhận và kiên nhẫn tháo gỡ từng bước.',
      tai_dien_huynh:
        'Rất coi trọng tiền bạc và sự an toàn tài sản nhưng dễ lo âu về dòng tiền, gặp chậm trễ thanh toán hoặc phát sinh chi phí sửa sang ngoài dự kiến; cần sổ sách chặt chẽ.',
      phu_the:
        'Tình cảm sâu sắc nhưng dễ vướng ghen tuông, hiểu lầm lời nói hoặc đặt kỳ vọng quá khắt khe lên bạn đời; cần học cách nói thẳng nhu cầu trong bình tĩnh.',
      phu_tu_no:
        'Dễ phát sinh bất đồng quan điểm với cha mẹ/cấp trên, lo lắng nhiều cho con cái hoặc vướng rắc rối tín nhiệm khi hợp tác với bạn bè, đối tác thiếu ràng buộc.',
      tat_ach:
        'Cảnh báo dễ mệt mỏi nội tâm, rối loạn giấc ngủ, căng thẳng hệ thần kinh – tiêu hóa – nội tiết do ôm ấp lo âu quá lâu; cần chủ động xả stress và khám định kỳ.',
    },
  },

  /* ==================== VÒNG TRÀNG SINH (12 ĐẤT) ==================== */
  'Tràng Sinh': {
    name: 'Tràng Sinh',
    category: 'vong_trang_sinh',
    polarity: 'cat',
    shortRole: 'Đất khởi sinh dồi dào, năng lượng nảy nở bền bỉ',
    byGroup: {
      menh_phuc:
        'Nền khí lực tươi mới, tinh thần cầu tiến, sức hồi phục nhanh và có phúc ấm sinh sôi lâu dài.',
      quan_di:
        'Sự nghiệp có đà tăng trưởng bền bỉ từ gốc, càng học hỏi và tích lũy càng mở rộng không gian phát triển; bước ra xã hội dễ gặp môi trường thuận để trưởng thành.',
      tai_dien_huynh:
        'Nguồn thu và tài sản có sức sinh sôi đều đặn theo thời gian; nhà cửa giàu sinh khí, kho tiền mặt dễ bồi đắp dần từ nhỏ đến lớn.',
      phu_the:
        'Tình cảm có sức sống lâu bền, dễ cùng nhau phát triển và làm mới cảm xúc qua từng giai đoạn hôn nhân.',
      phu_tu_no:
        'Gia đình gốc, con cái và mạng lưới bạn bè mang lại nguồn năng lượng tích cực, càng gắn bó lâu càng thêm hỗ trợ thực chất.',
      tat_ach:
        'Nền tảng thể lực và khả năng tự phục hồi tốt; duy trì vận động nhẹ nhàng giúp cơ thể luôn giữ được sức bền dẻo dai.',
    },
  },
  'Mộc Dục': {
    name: 'Mộc Dục',
    category: 'vong_trang_sinh',
    polarity: 'trung_tinh',
    shortRole: 'Đất đổi mới, nhạy cảm thẩm mỹ và dao động cảm xúc',
    byGroup: {
      menh_phuc:
        'Tâm hồn nhạy cảm với cái đẹp, thích đổi mới hình ảnh và trải nghiệm; cần giữ sự ổn định cảm xúc để không dễ thay đổi quyết định theo hứng.',
      quan_di:
        'Hợp ngành làm đẹp, thiết kế, nghệ thuật, truyền thông hoặc dịch vụ trải nghiệm; nhưng trong sự nghiệp cần kiên trì hoàn tất mục tiêu thay vì đổi hướng quá nhanh.',
      tai_dien_huynh:
        'Dễ chi tiêu cho thẩm mỹ, nâng cấp ngoại hình hoặc trang hoàng nhà cửa; cần ngân sách rõ ràng để dòng tiền không trôi theo cảm hứng.',
      phu_the:
        'Tình cảm giàu sức hút lãng mạn và coi trọng cảm xúc tươi mới; đôi bên cần giữ sự thủy chung và minh bạch ranh giới với các mối giao tế bên ngoài.',
      phu_tu_no:
        'Mối quan hệ bạn bè, đối tác hoặc giao tế xã hội phong phú, dễ kết nối nhanh nhưng cần thời gian sàng lọc độ bền vững.',
      tat_ach:
        'Chú ý dị ứng da, hệ nội tiết, giấc ngủ thất thường hoặc nhạy cảm với thay đổi môi trường nước – thời tiết.',
    },
  },
  'Quan Đới': {
    name: 'Quan Đới',
    category: 'vong_trang_sinh',
    polarity: 'cat',
    shortRole: 'Đất trưởng thành, định hình uy tín và trách nhiệm xã hội',
    byGroup: {
      menh_phuc:
        'Ý thức khẳng định bản thân sớm, coi trọng hình ảnh đàng hoàng và chuẩn mực sống; tinh thần giàu khát vọng tiến bộ.',
      quan_di:
        'Thuận lợi xây dựng chức danh, học vị và uy tín nghề nghiệp; ra ngoài tạo ấn tượng chỉn chu, có năng lực đảm nhận vị trí đại diện.',
      tai_dien_huynh:
        'Tài chính và tài sản bắt đầu định hình quy củ rõ rệt: ưu tiên tích lũy gắn với danh vị, nhà cửa tươm tất và minh bạch sở hữu.',
      phu_the:
        'Hướng tới hôn nhân đàng hoàng, rõ ràng trách nhiệm và coi trọng sự tương xứng về nếp sống, học thức của bạn đời.',
      phu_tu_no:
        'Gia đình gốc có nề nếp, cấp trên trọng quy chuẩn; con cái và cộng sự dễ trưởng thành tốt khi được giao trách nhiệm cụ thể.',
      tat_ach:
        'Thể trạng ở giai đoạn sung sức nhưng dễ chịu áp lực vai gáy hoặc căng thẳng vì tự đặt tiêu chuẩn cao cho bản thân.',
    },
  },
  'Lâm Quan': {
    name: 'Lâm Quan',
    category: 'vong_trang_sinh',
    polarity: 'cat',
    shortRole: 'Đất chín muồi thực lực, tự chủ và sẵn sàng gánh trọng trách',
    byGroup: {
      menh_phuc:
        'Nội lực tự lập vững vàng, chín chắn trong suy nghĩ và ít ỷ lại; tâm thế tự tin giúp dễ vượt qua thử thách tinh thần.',
      quan_di:
        'Giai đoạn chín muồi để đảm đương vai trò chủ chốt, điều hành chuyên môn hoặc tự gây dựng sự nghiệp độc lập; ra ngoài có tiếng nói đáng tin cậy.',
      tai_dien_huynh:
        'Năng lực tự tạo nguồn thu và tích sản vững chắc, quản lý tài sản có kế hoạch và đủ khả năng tự chủ nhà cửa lẫn quỹ dự phòng.',
      phu_the:
        'Bạn đời là người chững chạc, tự lập và có tinh thần trách nhiệm cao trong việc cùng gánh vác gia đình.',
      phu_tu_no:
        'Gặp nhiều cộng sự, đối tác hoặc cấp trên có năng lực thực chiến; con cái có xu hướng tự lập sớm.',
      tat_ach:
        'Sức đề kháng và độ bền thể lực tốt; chỉ cần tránh làm việc quá sức liên tục khiến cơ thể tích tụ mỏi mệt.',
    },
  },
  'Đế Vượng': {
    name: 'Đế Vượng',
    category: 'vong_trang_sinh',
    polarity: 'cat',
    shortRole: 'Đỉnh cao khí lực, tự tin mạnh mẽ và sức chịu tải lớn',
    byGroup: {
      menh_phuc:
        'Khí chất mạnh mẽ, quyết đoán, có sức chịu đựng cao và không dễ lung lay; cần giữ sự khiêm tốn để tránh cái tôi quá lớn gây áp lực lên chính mình.',
      quan_di:
        'Bản lĩnh cầm trịch tốt, dám nhận dự án quy mô lớn và khẳng định vị thế nổi bật ngoài xã hội; nên lắng nghe tập thể để uy tín đi đôi với sự đồng lòng.',
      tai_dien_huynh:
        'Tiềm lực tích lũy tài chính và nhà đất dồi dào, có tham vọng sở hữu tài sản lớn; lưu ý tránh đầu tư dàn trải quá đà khi đang ở đà hưng phấn.',
      phu_the:
        'Cả hai dễ có cá tính mạnh và lập trường rõ ràng; tôn trọng vai trò của nhau sẽ tạo gia đình vững vàng, ngược lại tranh phần đúng dễ sinh căng thẳng.',
      phu_tu_no:
        'Gia đình gốc hoặc đội ngũ cộng sự đông đảo, có nhiều người cá tính mạnh; cần nghệ thuật phối hợp khéo léo thay vì áp đặt.',
      tat_ach:
        'Nội lực thể chất dồi dào nhưng cần đề phòng huyết áp, căng thẳng thần kinh hoặc chủ quan bỏ qua các dấu hiệu mệt mỏi sớm.',
    },
  },
  Suy: {
    name: 'Suy',
    category: 'vong_trang_sinh',
    polarity: 'trung_tinh',
    shortRole: 'Đất năng lượng thu liễm, cần giữ nhịp vừa sức và bảo trì nền tảng',
    byGroup: {
      menh_phuc:
        'Bề ngoài có thể vẫn giữ vẻ cứng cỏi nhưng sức bền tâm lý bên trong dễ hụt hơi nếu gồng quá lâu; cần nhịp sống tĩnh tại, ít phô trương và nạp lại năng lượng đều đặn.',
      quan_di:
        'Hợp làm việc bằng chiều sâu chuyên môn, chiến lược thông minh và phân công rõ ràng thay vì chạy theo số lượng hay cày kiệt sức; ra xã hội ưu tiên chọn môi trường chất lượng hơn số đông.',
      tai_dien_huynh:
        'Tốc độ tích lũy đi theo nhịp chậm mà chắc, cần chú trọng bảo toàn gốc và kiểm soát hao hụt âm thầm hơn là mạo hiểm mở rộng ồ ạt.',
      phu_the:
        'Cảm xúc vợ chồng dễ đi vào nhịp trầm lắng, ít lãng mạn ồn ào nếu cả hai đều bận rộn; cần chủ động dành thời gian chăm chút và hâm nóng định kỳ.',
      phu_tu_no:
        'Mạng lưới quan hệ thu gọn vào một vài người thực sự tin cậy thay vì giao du rộng; cần chú ý sức khỏe cha mẹ và sự gắn kết thường xuyên hơn.',
      tat_ach:
        'Cơ địa dễ xuống sức âm thầm khi thiếu ngủ hoặc làm việc liên tục không nghỉ; ưu tiên dưỡng sinh bền bỉ, ngủ đủ giấc và vận động vừa sức.',
    },
    palaceOverrides: {
      dien_trach:
        'Đất Suy tại Điền Trạch cho thấy quá trình mua và tích lũy nhà đất thường diễn ra chậm rãi từng bước, nhà ở dễ cần bảo trì, nâng cấp điện nước/kết cấu định kỳ và ưu tiên sự yên tĩnh, gọn gàng hơn là nhà quá rộng khó quán xuyến.',
      tai_bach:
        'Đất Suy tại Tài Bạch nhắc nhở giữ nhịp dòng tiền chắc tay, thu gom từ chuyên môn bền vững và tránh dàn trải đầu tư nhiều đầu mối cùng lúc gây hụt vốn.',
      huynh_de:
        'Đất Suy tại Huynh Đệ cho thấy anh em sống kín tiếng hoặc mỗi người tự lo phần mình; kho tiền mặt cần tích cóp đều đặn và tránh các khoản chi lặt vặt làm mỏng dần quỹ dự phòng.',
    },
  },
  Bệnh: {
    name: 'Bệnh',
    category: 'vong_trang_sinh',
    polarity: 'hung',
    shortRole: 'Đất nhạy cảm cần chăm sóc, dễ quá tải âm thầm và giàu lòng trắc ẩn',
    byGroup: {
      menh_phuc:
        'Tâm hồn nhạy cảm, dễ đồng cảm với người khác nhưng hay lo nghĩ vụn vặt và dễ mỏi mệt tinh thần khi phải gánh chuyện của quá nhiều người.',
      quan_di:
        'Công việc cần nhịp độ khoa học, không hợp môi trường chạy đua kiệt sức kéo dài; hợp các ngành chăm sóc, y tế, tư vấn, phân tích sâu hoặc xử lý lỗi hệ thống.',
      tai_dien_huynh:
        'Dễ có khoản chi định kỳ cho sức khỏe, bảo dưỡng nhà cửa hoặc chăm sóc người thân; nên lập quỹ dự phòng riêng để dòng tiền không bị động.',
      phu_the:
        'Đời sống tình cảm giàu sự quan tâm chăm sóc lẫn nhau, nhưng dễ nảy sinh nhạy cảm, tủi thân ngầm nếu thiếu những lời hỏi han đúng lúc.',
      phu_tu_no:
        'Nhắc nhở quan tâm sớm tới sức khỏe của cha mẹ, con cái hoặc người thân; trong hợp tác công việc cần kiểm tra kỹ điểm yếu tiềm ẩn của kế hoạch trước khi triển khai.',
      tat_ach:
        'Cơ thể phát tín hiệu sớm khi lịch sinh hoạt bị xáo trộn; rất cần duy trì khám sức khỏe định kỳ, ăn ngủ đúng giờ và lắng nghe nhịp hồi phục tự nhiên.',
    },
    palaceOverrides: {
      dien_trach:
        'Đất Bệnh tại Điền Trạch nhắc chú trọng độ thông thoáng, ánh sáng, độ ẩm trong nhà và bảo trì kịp thời các hạng mục xuống cấp để không gian sống luôn khỏe mạnh.',
    },
  },
  'Tử': {
    name: 'Tử',
    category: 'vong_trang_sinh',
    polarity: 'trung_tinh',
    shortRole: 'Đất tĩnh tại sâu sắc, thu năng lượng vào nội tâm và thận trọng cao',
    byGroup: {
      menh_phuc:
        'Nội tâm trầm lắng, suy tư sâu sắc, ít bộc lộ cảm xúc ra ngoài và rất thận trọng trước khi tin hay quyết định điều gì.',
      quan_di:
        'Hợp nghiên cứu chuyên sâu, công việc đòi hỏi sự tập trung cao độ, kiểm định kỹ thuật hoặc làm việc độc lập; khi ra ngoài không ưa ồn ào náo nhiệt.',
      tai_dien_huynh:
        'Quản lý tài sản thận trọng, thích giữ sự an toàn và kín tiếng; nhà cửa thường ở khu yên tĩnh hoặc có xu hướng ít muốn thay đổi nơi ở khi đã ổn định.',
      phu_the:
        'Cách thể hiện tình cảm trầm tĩnh, ít nói lời hoa mỹ; cần chủ động chia sẻ cảm xúc để tránh tạo cảm giác lạnh nhạt hay khoảng cách trong hôn nhân.',
      phu_tu_no:
        'Quan hệ bạn bè ít nhưng chọn lọc kỹ; với gia đình gốc hay con cái nên cởi mở trò chuyện để không rơi vào im lặng kéo dài.',
      tat_ach:
        'Cần tránh lối sống quá khép kín hoặc ít vận động khiến khí huyết trì trệ; vận động nhẹ ngoài trời mỗi ngày giúp nâng sinh khí rất tốt.',
    },
  },
  'Mộ': {
    name: 'Mộ',
    category: 'vong_trang_sinh',
    polarity: 'cat',
    shortRole: 'Đất kho tàng tích trữ kín đáo, giữ của và tích lũy bền sâu',
    byGroup: {
      menh_phuc:
        'Tính cách kín đáo, biết giữ chuyện, tích lũy kinh nghiệm sâu và ít phô trương thành quả ra bên ngoài.',
      quan_di:
        'Bền bỉ tích lũy năng lực ngầm, hợp quản trị kho dữ liệu, tài sản, nghiên cứu dài hạn hoặc xây dựng uy tín vững chắc theo thời gian.',
      tai_dien_huynh:
        'Rất có lợi cho giữ tiền, tích lũy bất động sản và tạo kho dự trữ kín đáo: tiền bạc hoặc nhà đất một khi đã tích được thường giữ khá bền.',
      phu_the:
        'Tình cảm sâu lắng, coi trọng sự ổn định lâu dài của tổ ấm; đôi khi hơi giữ cảm xúc trong lòng nên cần chia sẻ cởi mở hơn với bạn đời.',
      phu_tu_no:
        'Gia đình gốc hoặc đối tác có nền tảng tích lũy kín đáo; trong hợp tác thường giữ chữ tín và làm ăn dài hơi hơn là ngắn hạn.',
      tat_ach:
        'Thường giấu mệt mỏi trong lòng ít than vãn; nên chủ động kiểm tra sức khỏe tiêu hóa – chuyển hóa và tránh tích tụ căng thẳng lâu ngày.',
    },
  },
  'Tuyệt': {
    name: 'Tuyệt',
    category: 'vong_trang_sinh',
    polarity: 'trung_tinh',
    shortRole: 'Đất chuyển giao chu kỳ, khép cũ mở mới và sức bật từ đổi thay',
    byGroup: {
      menh_phuc:
        'Nội tâm dễ rơi vào giai đoạn chững đà nếu đứng yên quá lâu, nhưng lại có khả năng tự làm mới tư duy mạnh mẽ khi dám khép lại lối mòn cũ.',
      quan_di:
        'Sự nghiệp có thể trải qua một hoặc vài lần chuyển hướng rõ rệt để tìm đúng môi trường phát huy; khi bước ra môi trường mới lại bật lên bất ngờ.',
      tai_dien_huynh:
        'Dòng tiền và chuyện nhà cửa không đi theo đường thẳng mãi mà có điểm chuyển đổi giai đoạn (bán cũ mua mới, đổi kênh tích lũy); cần dự phòng cho các bước chuyển.',
      phu_the:
        'Chuyện tình cảm cần tránh sự lặp lại nhàm chán hoặc để khoảng trống giao tiếp kéo dài; biết cùng nhau làm mới nhịp sống sẽ chuyển hóa rất tích cực.',
      phu_tu_no:
        'Mạng lưới bạn bè, đối tác có sự sàng lọc tự nhiên theo từng chặng đời: khép lại mối quan hệ không còn chung hướng để mở chỗ cho cộng sự mới phù hợp hơn.',
      tat_ach:
        'Nhắc không nên cố ép cơ thể chạy khi đã báo mệt; thay đổi thói quen sinh hoạt cũ thiếu lành mạnh sẽ giúp thể trạng phục hồi rõ rệt.',
    },
  },
  Thai: {
    name: 'Thai',
    category: 'vong_trang_sinh',
    polarity: 'cat',
    shortRole: 'Đất ấp ủ mầm ý tưởng mới, giàu trực giác và tiềm năng khởi đầu',
    byGroup: {
      menh_phuc:
        'Giàu trí tưởng tượng, hay nảy ra ý tưởng mới và có trực giác tốt; cần kiên trì nuôi dưỡng dự định từ phác thảo thành kết quả cụ thể.',
      quan_di:
        'Mạnh ở giai đoạn khởi xướng dự án, ươm mầm sản phẩm mới và nghiên cứu sáng tạo; cần gắn kết với đội ngũ thực thi tốt để ý tưởng đi tới đích.',
      tai_dien_huynh:
        'Thích hợp tích sản sớm từ những khoản nhỏ đều đặn hoặc đầu tư vào kế hoạch dài hạn đang ở giai đoạn đầu thay vì chờ ăn xổi.',
      phu_the:
        'Tình cảm giàu hy vọng, dễ gắn kết sâu hơn khi cả hai cùng ấp ủ kế hoạch xây tổ ấm và tương lai chung.',
      phu_tu_no:
        'Có duyên nuôi dưỡng thế hệ sau, hướng dẫn hậu bối hoặc khởi đầu những dự án hợp tác mới giàu tiềm năng.',
      tat_ach:
        'Nhắc giữ thói quen sống lành mạnh, chăm sóc sức khỏe sinh sản – nội tiết và nuôi dưỡng năng lượng từ giấc ngủ, dinh dưỡng cân bằng.',
    },
  },
  'Dưỡng': {
    name: 'Dưỡng',
    category: 'vong_trang_sinh',
    polarity: 'cat',
    shortRole: 'Đất bồi đắp và nuôi dưỡng bền bỉ từng bước',
    byGroup: {
      menh_phuc:
        'Tâm tính ôn hòa, kiên nhẫn bồi đắp bản thân mỗi ngày và biết chăm lo cho đời sống tinh thần bền vững.',
      quan_di:
        'Phát triển sự nghiệp theo hướng nuôi dưỡng uy tín và kỹ năng dài hạn, hợp giáo dục, chăm sóc, phát triển khách hàng và quản trị bền vững.',
      tai_dien_huynh:
        'Tích lũy tài sản và chăm chút nhà cửa theo phương pháp góp gió thành bão: càng kiên trì chăm bón nền tảng thì hậu vận càng vững vàng.',
      phu_the:
        'Hôn nhân ấm áp nhờ sự chăm sóc đời thường kiên nhẫn và thái độ bao dung, vun đắp từng chút một.',
      phu_tu_no:
        'Gắn bó sâu với gia đình gốc, mát tay chăm sóc con cái/đào tạo cấp dưới và xây dựng quan hệ đối tác tin cậy lâu dài.',
      tat_ach:
        'Rất thuận cho các phương pháp dưỡng sinh bền bỉ, điều chỉnh ăn uống – tập luyện đều đặn giúp thể lực cải thiện rõ qua từng năm.',
    },
  },

  /* ==================== TUẦN – TRIỆT (2) ==================== */
  'Tuần': {
    name: 'Tuần',
    category: 'tuan_triet',
    polarity: 'trung_tinh',
    shortRole: 'Tuần Trung Không Vong — điều tiết nhịp chậm bền, hãm bớt sát khí và bảo vệ Vô Chính Diệu',
    byGroup: {
      menh_phuc:
        'Tạo độ chững và sự suy xét chín chắn xuyên suốt: nếu cung có nhiều sát tinh hoặc Vô Chính Diệu thì Tuần như tấm khiên giữ ổn định nội tâm; nếu cung sáng sẵn thì cần kiên nhẫn vượt nhịp chậm ban đầu.',
      quan_di:
        'Sự nghiệp và con đường đối ngoại phát triển theo kiểu chậm chắc, tự lực từng bước; giảm bớt xung phá từ cạnh tranh gay gắt nhưng đòi hỏi kế hoạch dài hơi.',
      tai_dien_huynh:
        'Tiền bạc và nhà đất không dễ đến ồ ạt một sớm một chiều mà tích tụ dần theo tuổi đời; mặt tốt là giúp chặn bớt lỗ hổng hao tán đột biến từ sát tinh.',
      phu_the:
        'Duyên hôn nhân thường cần thời gian tìm hiểu kỹ hoặc kết hôn chín chắn sẽ bền hơn; giúp giảm độ gắt của sát tinh trong đời sống chung.',
      phu_tu_no:
        'Quan hệ với cha mẹ, con cái hoặc cộng sự phát triển chậm mà sâu, có khoảng cách nhất định ban đầu nhưng càng về sau càng hiểu nhau.',
      tat_ach:
        'Rất có lợi tại Tật Ách khi làm dịu bớt cường độ sát tinh và giảm nguy cơ biến cố sức khỏe bất ngờ.',
    },
  },
  'Triệt': {
    name: 'Triệt',
    category: 'tuan_triet',
    polarity: 'trung_tinh',
    shortRole: 'Triệt Lộ Không Vong — đảo chiều mạnh tiền vận (trước 30 tuổi), sàng lọc sát tinh và buộc tự lập',
    byGroup: {
      menh_phuc:
        'Tiền vận nhiều thử thách tự lập và dễ thay đổi hướng đi so với dự tính ban đầu; bước sang trung vận lực cản dịu dần, giúp bản lĩnh vững vàng và tinh thần thông suốt hơn.',
      quan_di:
        'Giai đoạn đầu sự nghiệp hoặc khi mới ra xã hội hay gặp trở ngại thủ tục, đổi việc hoặc phải tự mở lối riêng; sau tuổi 30 khi nền móng đã chắc sẽ chuyển mình rõ rệt.',
      tai_dien_huynh:
        'Tiền vận khó tụ tài nhanh hoặc chuyện nhà cửa/tài sản dễ gặp trở ngại bước đầu; rất cần tránh đầu tư nóng sớm và tập trung xây nền chắc cho giai đoạn sau.',
      phu_the:
        'Chuyện tình cảm thời trẻ dễ lận đận, gián đoạn hoặc khó thành với mối duyên quá sớm; kết hôn muộn hoặc sau khi cả hai đã ổn định sự nghiệp sẽ êm ấm hơn nhiều.',
      phu_tu_no:
        'Ít nhờ cậy được sẵn từ gia đình gốc hoặc bạn bè thời trẻ mà phải tự đứng trên đôi chân mình; bù lại giúp cắt giảm phần lớn rắc rối nếu cung tụ sát tinh.',
      tat_ach:
        'Đóng tại Tật Ách có tác dụng tích cực trong việc triệt giảm lực xung của sát tinh, giúp nhiều áp lực sức khỏe hóa lớn thành nhỏ.',
    },
  },
};

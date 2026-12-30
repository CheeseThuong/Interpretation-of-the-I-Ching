/**
 * Cân Xương Tính Số (Cân Lượng Viên Thiên Cang — 51 Bậc Từ 2 Lượng 1 Chỉ Đến 7 Lượng 1 Chỉ).
 *
 * Pure, deterministic, Zod-validated module:
 * - Exact 60 Hoa Giáp year weights (`5..19 chỉ`)
 * - 12 Lunar Month weights (`5..18 chỉ`)
 * - 30 Lunar Day weights (`5..18 chỉ`)
 * - 12 Earthly-Branch Hour weights (`6..16 chỉ`)
 * -> Guaranteed mathematical range: `21 chỉ (2 lượng 1 chỉ)` .. `71 chỉ (7 lượng 1 chỉ)` (exact 51 ranks).
 */

import { z } from 'zod';
import type { ZiWeiChart } from './types.js';

export const YEAR_WEIGHTS_60: Record<string, number> = {
  // Giáp
  'Giáp Tý': 12,
  'Giáp Tuất': 15,
  'Giáp Thân': 5,
  'Giáp Ngọ': 15,
  'Giáp Thìn': 8,
  'Giáp Dần': 12,
  // Ất
  'Ất Sửu': 9,
  'Ất Hợi': 9,
  'Ất Dậu': 15,
  'Ất Mùi': 6,
  'Ất Tỵ': 7,
  'Ất Mão': 8,
  // Bính
  'Bính Dần': 6,
  'Bính Tý': 16,
  'Bính Tuất': 6,
  'Bính Thân': 5,
  'Bính Ngọ': 13,
  'Bính Thìn': 8,
  // Đinh
  'Đinh Mão': 7,
  'Đinh Sửu': 8,
  'Đinh Hợi': 16,
  'Đinh Dậu': 14,
  'Đinh Mùi': 5,
  'Đinh Tỵ': 6,
  // Mậu
  'Mậu Thìn': 12,
  'Mậu Dần': 8,
  'Mậu Tý': 15,
  'Mậu Tuất': 14,
  'Mậu Thân': 14,
  'Mậu Ngọ': 19,
  // Kỷ
  'Kỷ Tỵ': 5,
  'Kỷ Mão': 19,
  'Kỷ Sửu': 8,
  'Kỷ Hợi': 9,
  'Kỷ Dậu': 5,
  'Kỷ Mùi': 6,
  // Canh
  'Canh Ngọ': 9,
  'Canh Thìn': 12,
  'Canh Dần': 9,
  'Canh Tý': 7,
  'Canh Tuất': 9,
  'Canh Thân': 8,
  // Tân
  'Tân Mùi': 8,
  'Tân Tỵ': 6,
  'Tân Mão': 12,
  'Tân Sửu': 7,
  'Tân Hợi': 17,
  'Tân Dậu': 16,
  // Nhâm
  'Nhâm Thân': 7,
  'Nhâm Ngọ': 8,
  'Nhâm Thìn': 10,
  'Nhâm Dần': 9,
  'Nhâm Tý': 5,
  'Nhâm Tuất': 10,
  // Quý
  'Quý Dậu': 8,
  'Quý Mùi': 7,
  'Quý Tỵ': 7,
  'Quý Mão': 12,
  'Quý Sửu': 7,
  'Quý Hợi': 7,
};

/** Lunar Month weights (index 0 = Tháng 1 .. index 11 = Tháng 12), in chỉ. */
export const LUNAR_MONTH_WEIGHTS_12: readonly number[] = [
  6, // Tháng 1
  7, // Tháng 2
  18, // Tháng 3
  9, // Tháng 4
  5, // Tháng 5
  16, // Tháng 6
  9, // Tháng 7
  15, // Tháng 8
  18, // Tháng 9
  8, // Tháng 10
  9, // Tháng 11
  5, // Tháng 12
];

/** Lunar Day weights (index 0 = Ngày 1 .. index 29 = Ngày 30), in chỉ. */
export const LUNAR_DAY_WEIGHTS_30: readonly number[] = [
  5, 10, 8, 15, 16, 15, 8, 16, 8, 16,
  9, 17, 8, 17, 10, 8, 9, 18, 5, 15,
  10, 9, 8, 9, 15, 18, 7, 8, 16, 6,
];

/** 12 Earthly-Branch Hour weights (0 = Tý .. 11 = Hợi), in chỉ. */
export const HOUR_WEIGHTS_12: readonly number[] = [
  16, // Tý
  6, // Sửu
  7, // Dần
  10, // Mão
  9, // Thìn
  16, // Tỵ
  10, // Ngọ
  8, // Mùi
  8, // Thân
  9, // Dậu
  6, // Tuất
  6, // Hợi
];

export interface CanLuongRankEntry {
  totalChi: number;
  luong: number;
  chi: number;
  label: string;
  tierLabel: 'Tự Lập Tôi Luyện' | 'Trung Bình Vững' | 'Trung Hậu Khởi Sắc' | 'Phúc Lộc Dồi Dào' | 'Thượng Cách Phú Quý';
  classicalPoemVi: string;
  plainMeaningVi: string;
  lifePhases: {
    earlyLife: string;
    midLife: string;
    lateLife: string;
  };
}

interface RawRankSeed {
  poem: string;
  meaning: string;
  early: string;
  mid: string;
  late: string;
  tier: CanLuongRankEntry['tierLabel'];
}

const RAW_51_RANKS: Record<number, RawRankSeed> = {
  21: {
    tier: 'Tự Lập Tôi Luyện',
    poem: 'Đoản mệnh phi tai sự bất chu, chung thân lao khổ kỷ thì hưu; lục thân cốt nhục vô y kháo, bôn tẩu tha hương độ tuế thu.',
    meaning: 'Tuổi trẻ dễ gặp nhiều thử thách, ít chỗ dựa sẵn từ gia đình nên phải tự bươn chải sớm và rèn sức chịu đựng bền bỉ.',
    early: 'Khởi đầu gian nan, dễ đổi nơi ở hoặc tự lập sớm.',
    mid: 'Cần giữ kỷ luật nghề nghiệp và tránh mạo hiểm nóng vội để ổn định đời sống.',
    late: 'Biết tích tiểu thành đại và giữ tâm an sẽ giảm dần vất vả, có chốn nương thân yên ổn.',
  },
  22: {
    tier: 'Tự Lập Tôi Luyện',
    poem: 'Thân hàn cốt lãnh khổ linh đinh, thử mệnh sinh lai lộ bất bình; lao lục bôn ba vô định sở, tảo niên tân khổ vãn niên ninh.',
    meaning: 'Đường đời ban đầu gập ghềnh, hay phải chạy vạy lo toan nhưng càng kiên nhẫn rèn một nghề chuyên sâu thì về sau càng đỡ nhọc.',
    early: 'Gặp nhiều va vấp giúp sớm trưởng thành và hiểu đời.',
    mid: 'Ổn định dần khi tìm được môi trường phù hợp và biết giữ quỹ dự phòng.',
    late: 'Vãn niên bớt sóng gió, tinh thần thanh thản hơn thời trẻ.',
  },
  23: {
    tier: 'Tự Lập Tôi Luyện',
    poem: 'Thử mệnh thôi lai cốt nhục khinh, cầu mưu tác sự sự nan thành; thê nhi huynh đệ ưng nan kháo, chỉ hảo tha hương tác khách nhân.',
    meaning: 'Ít được nhờ vả họ hàng gần, hợp đi xa lập nghiệp tự tạo dựng uy tín bằng đôi tay và kinh nghiệm thực chiến của bản thân.',
    early: 'Khó dựa vào nếp cũ của gia đình, cần chủ động mở lối riêng.',
    mid: 'Phát triển tốt hơn ở phương xa hoặc môi trường mới năng động.',
    late: 'Gầy dựng được chỗ đứng tự chủ nhờ bền bỉ tích lũy.',
  },
  24: {
    tier: 'Tự Lập Tôi Luyện',
    poem: 'Thử mệnh thôi lai phúc lộc khuy, gia môn cốt nhục tổng nan y; tha hương phiêu bạc kinh niên cửu, vãn cảnh phương năng đắc tự trì.',
    meaning: 'Phúc lộc sẵn có không dày nên phải tự tích đức, học nghề chắc tay; lập nghiệp xa quê giúp mở ra cơ hội mới bền vững hơn.',
    early: 'Lận đận ban đầu, phải thử sai nhiều lần mới định hướng rõ.',
    mid: 'Kinh nghiệm tích lũy giúp công việc dần vào guồng ổn định.',
    late: 'Hậu vận tự chủ được đời sống, ít phải lệ thuộc người khác.',
  },
  25: {
    tier: 'Tự Lập Tôi Luyện',
    poem: 'Thử mệnh thôi lai tổ nghiệp vi, môn đình doanh vụ cánh hi kỳ; lục thân cốt nhục như băng thán, nhất thế cần lao tự chủ trì.',
    meaning: 'Tổ nghiệp để lại mỏng, tính cách tự trọng thích tự lo liệu; cần cù và minh bạch tài chính là chìa khóa tạo dựng cơ ngơi.',
    early: 'Tự thân vận động từ con số nhỏ, rèn tính kỷ luật cao.',
    mid: 'Nhờ chăm chỉ và giữ chữ tín mà từng bước tạo được nguồn thu ổn định.',
    late: 'Thành quả tuy đến muộn nhưng chắc chắn do chính mình gây dựng.',
  },
  26: {
    tier: 'Tự Lập Tôi Luyện',
    poem: 'Bình sinh y lộc khổ trung cầu, độc tự kinh doanh sự bất hưu; ly tổ xuất môn phương hữu kế, trung niên vận chí thủy vô ưu.',
    meaning: 'Cơm áo đều từ công sức lao động mà nên, sớm tự lập rời quê hương hoặc thoát khỏi vùng an toàn thì trung niên mới mở vận hanh thông.',
    early: 'Khá vất vả, phải xoay xở nhiều việc để tìm đúng sở trường.',
    mid: 'Từ trung niên vận trình chuyển sáng rõ, công việc và thu nhập ổn định hơn.',
    late: 'Giữ được nhịp sống an ổn, không còn lo âu nhiều như thuở thiếu thời.',
  },
  27: {
    tier: 'Tự Lập Tôi Luyện',
    poem: 'Nhất sinh tác sự thiếu thương lượng, nan kháo tổ tông tác chủ trương; độc mã đơn thương không tố khứ, tảo niên vãn cảnh tổng bình thường.',
    meaning: 'Cá tính độc lập, hay tự quyết một mình; nếu biết lắng nghe cố vấn đáng tin cậy và cộng tác đúng người thì đường sự nghiệp sẽ đỡ tốn sức hơn.',
    early: 'Đơn thương độc mã tự gây dựng, trải qua nhiều bài học tự lập.',
    mid: 'Tập trung vào một lĩnh vực chuyên môn sẽ giúp tích lũy đều đặn.',
    late: 'Đời sống bình yên, ổn định và tự tại.',
  },
  28: {
    tier: 'Trung Bình Vững',
    poem: 'Nhất sinh tác sự tự phiêu bồng, tổ nghiệp căn cơ tự mộng trung; nhược bất quá phòng cải tính thị, dã đương di tỉ nhị tam thông.',
    meaning: 'Cuộc đời dễ có nhiều lần chuyển dịch chỗ ở hoặc đổi môi trường nghề nghiệp; càng linh hoạt thích nghi với thay đổi thì càng dễ tìm thấy cơ hội tốt.',
    early: 'Dễ thay đổi hướng học tập hoặc nơi sinh sống trong tuổi trẻ.',
    mid: 'Ổn định dần sau khi chọn được địa bàn và mô hình làm việc phù hợp.',
    late: 'Biết an cư và giữ hòa khí gia đạo sẽ có hậu vận bình hòa.',
  },
  29: {
    tier: 'Trung Bình Vững',
    poem: 'Sơ niên vận hạn vị từng hanh, túng hữu công danh tại hậu thành; tu quá tứ tuần phương khả lập, di cư cải nghiệp thủy vi trinh.',
    meaning: 'Tiền vận chưa dễ bứt phá ngay mà công danh thành tựu nghiêng về giai đoạn chín muồi; dám đổi mới phương pháp làm việc sẽ mở bước ngoặt.',
    early: 'Chưa gặp thời bùng nổ, chủ yếu tích lũy kinh nghiệm và kỹ năng.',
    mid: 'Từ ngưỡng 35–40 tuổi trở đi sự nghiệp rõ nét và vững vàng hơn.',
    late: 'Đạt được độ chín nghề nghiệp và sự yên ổn bền lâu.',
  },
  30: {
    tier: 'Trung Bình Vững',
    poem: 'Lao lao lục lục khổ trung cầu, đông bôn tây tẩu kỷ thì hưu; nhược sử trung niên năng cần kiệm, vãn cảnh y thực tự vô ưu.',
    meaning: 'Cần cù bôn ba, ít chịu ngồi yên; nếu trung niên giữ kỷ luật tiết kiệm và quản trị dòng tiền chặt thì hậu vận đủ đầy, không thiếu thốn.',
    early: 'Năng động, di chuyển nhiều và tự rèn bản lĩnh thực tế.',
    mid: 'Chăm chỉ tích cóp, từng bước tạo dựng nền tảng tài sản.',
    late: 'Cơm áo no đủ, tâm thế thư thái về già.',
  },
  31: {
    tier: 'Trung Bình Vững',
    poem: 'Mang mang lục lục khổ trung cầu, nhật xuất vân khai sự khả mưu; tảo niên tân khổ trung niên lập, vãn cảnh phong y túc thực lưu.',
    meaning: 'Ban đầu phải nỗ lực nhiều như vượt qua mây mù, nhưng khi vận mở sẽ nhìn rõ đường đi, trung niên đứng vững và hậu vận sung túc.',
    early: 'Vất vả gieo mầm, nhiều việc phải tự tay gánh vác.',
    mid: 'Mây tan nắng rạng, công việc có cơ hội khẳng định vị thế.',
    late: 'Đời sống vật chất đủ đầy, an hưởng thành quả lao động.',
  },
  32: {
    tier: 'Trung Bình Vững',
    poem: 'Sơ niên vận thác sự nan mưu, tiệm hữu tài nguyên như thủy lưu; đáo đắc trung niên y thực vượng, na thì danh lợi nhất tề thu.',
    meaning: 'Tiền vận còn trắc trở nhưng dòng tài lộc về sau khơi thông dần như nước chảy, đến trung niên vừa có tiếng vừa có của.',
    early: 'Kế hoạch ban đầu hay gặp chậm trễ, cần kiên nhẫn tích lực.',
    mid: 'Tài nguyên khơi thông, thu nhập và uy tín cùng tăng trưởng.',
    late: 'Gặt hái thành quả tròn vẹn cả danh tiếng lẫn đời sống.',
  },
  33: {
    tier: 'Trung Bình Vững',
    poem: 'Tảo niên tác sự sự nan thành, bách kế đồ mưu uổng phí tâm; bán thế tự như lưu thủy khứ, hậu lai vận chí đắc hoàng kim.',
    meaning: 'Tuổi trẻ tính nhiều việc nhưng chưa gặp đúng thời nên dễ hao tâm; nửa đời sau khi gặp đúng vận hội thì công sức tích lũy kết trái ngọt.',
    early: 'Dễ tốn công sức cho những thử nghiệm chưa tới độ chín.',
    mid: 'Dần chắt lọc được hướng đi tinh gọn và hiệu quả hơn.',
    late: 'Hậu vận gặp thời thuận, tài lộc và sự vững vàng tăng rõ rệt.',
  },
  34: {
    tier: 'Trung Bình Vững',
    poem: 'Thử mệnh phúc khí quả như hà, tăng đạo môn trung cận Phật gia; ly tổ xuất gia phương đắc kế, triêu văn kinh quyển mộ văn ca.',
    meaning: 'Tâm hồn giàu chiều sâu nội tâm, có duyên với tri thức, đạo lý và đời sống tinh thần; thoát khỏi khuôn mẫu cũ giúp tìm thấy sự bình an và thành công bền vững.',
    early: 'Sớm suy tư sâu sắc, có nhu cầu tìm ý nghĩa riêng trong cuộc sống.',
    mid: 'Phát huy tốt trong các ngành tri thức, giáo dục, cố vấn hoặc môi trường xa quê.',
    late: 'Đời sống tinh thần phong phú, tâm an và gia đạo hòa thuận.',
  },
  35: {
    tier: 'Trung Bình Vững',
    poem: 'Sinh bình phúc lượng bất chu toàn, tổ nghiệp căn cơ giác thiểu truyền; doanh sự mô vi tu cẩn thận, vãn lai y thực thắng tiền niên.',
    meaning: 'Ít thừa hưởng sẵn nên mọi bước đầu tư kinh doanh cần cẩn trọng chắc chắn; càng về hậu vận đời sống càng khấm khá hơn hẳn thuở ban đầu.',
    early: 'Nền tảng khởi đầu vừa phải, cần chú trọng học nghề thực tế.',
    mid: 'Làm ăn theo nguyên tắc an toàn sẽ tích lũy vững chắc.',
    late: 'Hậu vận đầy đủ, sung túc và bình yên hơn nhiều so với tiền vận.',
  },
  36: {
    tier: 'Trung Hậu Khởi Sắc',
    poem: 'Bất tu lao lục quá bình sinh, độc tự thành gia phúc bất khinh; tảo hữu phúc tinh thường chiếu mệnh, nhậm quân hành xứ hữu tiền trình.',
    meaning: 'Số tự tay dựng nên cơ nghiệp khá vững, ít khi rơi vào đường cùng vì thường có quý nhân hoặc cơ duyên tốt nâng đỡ đúng lúc.',
    early: 'Chủ động tự lập, có năng lực thích nghi và sớm biết lo cho tương lai.',
    mid: 'Sự nghiệp từng bước hanh thông, tự tạo dựng cơ ngơi đáng nể.',
    late: 'Phúc khí dày dặn, gia đình êm ấm và đủ đầy.',
  },
  37: {
    tier: 'Trung Hậu Khởi Sắc',
    poem: 'Thử mệnh bàn lai sự bất thành, đệ huynh thiểu lực tự cô hành; tuy nhiên tổ nghiệp tu vi hữu, lai đắc minh thời khước bất thanh.',
    meaning: 'Tính cách tự lập, ít dựa vào anh em họ hàng; dù có chút nền tảng ban đầu nhưng phải trải qua giai đoạn tự rèn mới đạt sự trong sáng, vững vàng.',
    early: 'Cần tự mình chứng minh bản lĩnh, tránh ỷ lại vào người xung quanh.',
    mid: 'Chắt lọc mối quan hệ chất lượng và giữ chữ tín giúp sự nghiệp vững chắc.',
    late: 'Tự chủ tài chính và có cuộc sống thanh nhàn hơn.',
  },
  38: {
    tier: 'Trung Hậu Khởi Sắc',
    poem: 'Nhất thân cốt nhục tối thanh cao, tảo tuế khoa danh tính tự hào; đãi đáo niên phương tam thập lục, y sam hoán tác cẩm bào bào.',
    meaning: 'Cốt cách thanh cao, có khiếu học vấn hoặc chuyên môn sắc sảo; càng trưởng thành (đặc biệt qua mốc 36 tuổi) càng dễ nâng tầm vị thế và uy tín.',
    early: 'Có tố chất học hành, sớm bộc lộ năng lực chuyên môn nổi bật.',
    mid: 'Từ sau tuổi 35–36 dễ có bước chuyển vị thế nghề nghiệp rõ rệt.',
    late: 'Danh dự và đời sống vật chất đều được nể trọng, vững vàng.',
  },
  39: {
    tier: 'Trung Hậu Khởi Sắc',
    poem: 'Thử mệnh chung thân vận bất thông, lao tâm tác sự tận giai không; khổ tâm kiệt lực thành gia kế, đáo đắc na thì nhất tràng mộng.',
    meaning: 'Dễ gặp bài học về sự kỳ vọng quá lớn hoặc đầu tư dàn trải; nếu chuyển từ làm theo cảm hứng sang quản trị rủi ro chắc chắn và sống biết đủ sẽ giữ trọn thành quả.',
    early: 'Dốc nhiều tâm sức nhưng dễ gặp biến động nếu thiếu kế hoạch dự phòng.',
    mid: 'Cần tập trung vào giá trị thực, tránh chạy theo danh lợi hư ảo.',
    late: 'Giữ kỷ luật tích lũy an toàn sẽ bảo toàn được mái ấm và sự bình an.',
  },
  40: {
    tier: 'Trung Hậu Khởi Sắc',
    poem: 'Bình sinh y lộc thị miên trường, kiện kiện tâm trung tự chủ trương; tiền diện phong sương đa thụ quá, hậu lai tất định hưởng an khang.',
    meaning: 'Y lộc bền bỉ lâu dài, tính tình tự chủ quyết đoán; dù chặng đầu có trải qua phong sương thử thách nhưng hậu vận chắc chắn an khang.',
    early: 'Trải qua vài đợt thử thách giúp tôi luyện ý chí vững vàng.',
    mid: 'Tự chủ sự nghiệp, thu nhập ổn định và bền bỉ theo năm tháng.',
    late: 'Cuộc sống an khang, tinh thần thư thái và gia đạo thuận hòa.',
  },
  41: {
    tier: 'Trung Hậu Khởi Sắc',
    poem: 'Thử mệnh thôi lai sự bất đồng, vi nhân năng cán dị phàm dung; trung niên hoàn hữu tiêu dao phúc, bất tỷ tiền niên vận vị thông.',
    meaning: 'Người có năng lực tháo vát, tư duy linh hoạt hơn số đông; tuy thuở đầu vận chưa thật thông nhưng từ trung niên trở đi ngày càng thảnh thơi, hanh thông.',
    early: 'Giỏi xoay xở nhưng cần thời gian chờ đúng vận hội để tỏa sáng.',
    mid: 'Trung niên mở vận rõ rệt, gặt hái thành quả xứng đáng với tài năng.',
    late: 'Hậu vận tiêu dao, sung túc và ít phải bận tâm lo toan.',
  },
  42: {
    tier: 'Trung Hậu Khởi Sắc',
    poem: 'Đắc khoan hoài xứ thả khoan hoài, hà dụng trung niên sự bất khai; mệnh vận tương phùng đa cát khánh, tự nhiên danh lợi nhất tề lai.',
    meaning: 'Giữ tâm thế rộng rãi, điềm đạm thì từ trung niên mọi nút thắt đều khai thông, nhiều tin vui cát khánh và danh lợi đến tự nhiên.',
    early: 'Tích lũy từng bước, rèn thái độ điềm tĩnh trước biến động.',
    mid: 'Gặp vận hội thuận lợi, công việc mở mang và có quý nhân đồng hành.',
    late: 'Danh tiếng đi liền tài lộc, đời sống viên mãn, an vui.',
  },
  43: {
    tier: 'Trung Hậu Khởi Sắc',
    poem: 'Vi nhân tâm tính tối thông minh, tác sự hiên ngang cận quý nhân; y lộc nhất sinh thiên chú định, bất tu lao lục tự phong doanh.',
    meaning: 'Thông minh, chính trực, phong thái đàng hoàng nên dễ được quý nhân tin cậy; năng lực cốt lõi giúp tạo ra cuộc sống sung túc, vững vàng.',
    early: 'Tư chất sáng sủa, sớm tạo được thiện cảm với thầy cô và cấp trên.',
    mid: 'Sự nghiệp mở rộng nhờ uy tín cá nhân và sự trợ lực của người giỏi.',
    late: 'Đời sống vật chất đầy đủ, tinh thần an nhàn, được nhiều người kính mến.',
  },
  44: {
    tier: 'Trung Hậu Khởi Sắc',
    poem: 'Vạn sự do thiên mạc khổ cầu, tu tri phúc lộc thắng tiền thu; niên lai tài bạch như xuân thảo, đáo lão vinh hoa bất dụng sầu.',
    meaning: 'Thuận theo quy luật, kiên trì làm tốt việc của mình thì phúc lộc ngày một dày như cỏ mùa xuân, càng về sau càng vinh hoa, ít lo âu.',
    early: 'Đặt nền móng chắc chắn, không cần nóng vội cưỡng cầu.',
    mid: 'Tài lộc tăng trưởng đều đặn, tích lũy tài sản bền vững.',
    late: 'Tuổi già vinh hoa, con cháu sum vầy, tinh thần khoan khoái.',
  },
  45: {
    tier: 'Phúc Lộc Dồi Dào',
    poem: 'Danh lợi thôi lai cánh bất nan, tiền trình hiển đạt sự vô gian; trung niên phúc lộc tương tùy chí, vãn cảnh vinh xương phúc thọ toàn.',
    meaning: 'Đường danh lợi tương đối hanh thông, ít chướng ngại kéo dài; từ trung niên phúc lộc song hành và hậu vận vừa vững tài vừa trọn phúc thọ.',
    early: 'Thuận đà học tập và sớm định hình con đường phát triển rõ ràng.',
    mid: 'Sự nghiệp hiển đạt, vị thế chuyên môn và tài chính tăng vững.',
    late: 'Vinh xương, sức khỏe và phúc khí trọn vẹn.',
  },
  46: {
    tier: 'Phúc Lộc Dồi Dào',
    poem: 'Đông tây nam bắc tận giai thông, xuất tính di cư cánh giác long; y lộc vô khuy thiên số định, trung niên vãn cảnh nhất bàn đồng.',
    meaning: 'Bốn phương đều dễ thông thuận, càng mở rộng giao lưu hoặc phát triển ở địa bàn mới càng hưng thịnh; tài lộc đều đặn từ trung niên đến hậu vận.',
    early: 'Linh hoạt, dễ thích nghi với nhiều môi trường làm việc khác nhau.',
    mid: 'Mở rộng quy mô công việc thuận lợi, nguồn thu dồi dào.',
    late: 'Giữ vững phong độ sung túc và bình an suốt chặng hậu vận.',
  },
  47: {
    tier: 'Phúc Lộc Dồi Dào',
    poem: 'Thử mệnh thôi lai vượng vãn niên, thê tài tử lộc tự thiên duyên; bình sinh nguyên hữu vinh hoa phúc, tảo tuế cần lao hậu tự nhiên.',
    meaning: 'Hậu vận rất vượng về gia đạo và tài lộc; thuở trẻ chăm chỉ đặt nền móng tốt thì nửa đời sau hưởng vinh hoa tự nhiên, ấm êm.',
    early: 'Cần mẫn học hỏi và rèn tay nghề, xây dựng chữ tín bền bỉ.',
    mid: 'Gia đạo hài hòa, tài sản tích lũy dày lên rõ rệt.',
    late: 'Vãn niên thịnh vượng, đủ đầy cả tình thân lẫn vật chất.',
  },
  48: {
    tier: 'Phúc Lộc Dồi Dào',
    poem: 'Sơ niên vận đạo vị từng hanh, nhược thị trung niên thủy đắc thành; huynh đệ lục thân giai vô kháo, nhất sinh nghiệp lực tự doanh doanh.',
    meaning: 'Thuở trẻ chưa bứt tốc ngay và tự lực là chính, nhưng từ trung niên trở đi sự nghiệp tự tay dựng nên rất bề thế, vững chắc.',
    early: 'Tự lập rèn bản lĩnh, ít phụ thuộc vào sự nâng đỡ có sẵn.',
    mid: 'Bước vào thời kỳ thu hoạch mạnh mẽ, cơ nghiệp tự chủ vững vàng.',
    late: 'Hậu vận đầy đủ, tự hào về thành quả do chính mình kiến tạo.',
  },
  49: {
    tier: 'Phúc Lộc Dồi Dào',
    poem: 'Thử mệnh thôi lai phúc bất khinh, tự thành tự lập hiển môn đình; tòng lai phú quý nhân khâm ngưỡng, sử tỷ cha huynh cánh hữu thanh.',
    meaning: 'Phúc khí dày, có khí chất tự lập làm rạng danh gia đình; năng lực và thành quả dễ được xã hội trọng vọng, vượt trội hơn nền tảng xuất phát.',
    early: 'Có chí tiến thủ rõ rệt, sớm nuôi dưỡng khát vọng vươn lên.',
    mid: 'Tự tay gây dựng cơ nghiệp vững, uy tín lan tỏa rộng.',
    late: 'Phú quý bền bỉ, gia đạo hưng thịnh và được kính trọng.',
  },
  50: {
    tier: 'Phúc Lộc Dồi Dào',
    poem: 'Vi nhân đả lực chấn gia thanh, văn võ song toàn sự nghiệp thành; trung niên phúc lộc thiên ban hỷ, vãn cảnh thanh nhàn bất dụng tranh.',
    meaning: 'Cốt cách kiên cường, vừa có tư duy chiến lược vừa giỏi thực thi nên sự nghiệp dễ thành công lớn; trung niên nhiều tin vui, hậu vận thanh nhàn.',
    early: 'Năng động, cầu tiến và giàu tinh thần trách nhiệm với gia đình.',
    mid: 'Sự nghiệp bứt phá, tài lộc và uy tín song hành.',
    late: 'An hưởng thành quả, đời sống thanh nhàn, ít tranh chấp.',
  },
  51: {
    tier: 'Phúc Lộc Dồi Dào',
    poem: 'Nhất thế vinh hoa sự sự thông, bất tu lao lục tự hanh thông; đệ huynh thúc bá giai như ý, gia nghiệp thành thì phúc lộc long.',
    meaning: 'Đường đời nhiều điểm thuận lợi, công việc hanh thông, quan hệ gia đình họ hàng dễ hòa thuận; cơ nghiệp càng về sau càng thịnh vượng.',
    early: 'Nền tảng phát triển khá êm thuận, có sự ủng hộ từ người thân.',
    mid: 'Công việc trôi chảy, tích lũy cơ nghiệp vững chắc.',
    late: 'Phúc lộc hưng thịnh, gia đạo đầm ấm yên vui.',
  },
  52: {
    tier: 'Phúc Lộc Dồi Dào',
    poem: 'Nhất sinh hanh thông sự sự năng, bất tu lao lực tự nhiên thành; tông tộc hân nhiên tâm khoái lạc, gia môn phong túc hưởng thái bình.',
    meaning: 'Khả năng xoay xở tốt, làm việc đâu ra đó nên dễ đạt thành tựu mà không quá lao tâm cực nhọc; gia môn sung túc, thái bình.',
    early: 'Thông tuệ, sớm tìm được môi trường phát huy đúng sở trường.',
    mid: 'Sự nghiệp hanh thông, được đồng nghiệp và gia đình tin yêu.',
    late: 'Sống sung túc, tâm an lạc và gia đạo bền chặt.',
  },
  53: {
    tier: 'Phúc Lộc Dồi Dào',
    poem: 'Thử cách thôi lai khí tượng chân, tự nhiên phúc lộc mãn gia môn; tuy nhiên trung vận đa hưng vượng, canh hỷ vãn niên phúc thọ tồn.',
    meaning: 'Khí tượng đoan chính, phúc lộc đầy đặn trong gia đạo; trung vận hưng thịnh mạnh mẽ và hậu vận vẫn giữ trọn cả tài lực lẫn sức khỏe.',
    early: 'Định hình nhân cách vững vàng, sống có nguyên tắc và chữ tín.',
    mid: 'Trung vận phát đạt rõ nét, mở rộng ảnh hưởng và tích sản lớn.',
    late: 'Vãn niên trường thọ, phúc lộc dồi dào, con cháu thảo hiền.',
  },
  54: {
    tier: 'Phúc Lộc Dồi Dào',
    poem: 'Thử mệnh thôi lai hậu thả thanh, thi thư mãn phúc hiển công danh; y thực phong doanh vô khiếm khuyết, bình sinh tự tại lạc thanh bình.',
    meaning: 'Cốt cách đôn hậu, sáng trí, hợp con đường học thuật, quản trị hoặc chuyên môn cao; công danh hiển đạt và đời sống dư dả, thanh bình.',
    early: 'Ham học hỏi, nền tảng tri thức dày dặn giúp mở nhiều cánh cửa tốt.',
    mid: 'Khẳng định danh vị chuyên môn, tài lộc dồi dào không thiếu thốn.',
    late: 'Tự tại an nhiên, được nhiều người trọng vọng về học thức và nhân cách.',
  },
  55: {
    tier: 'Phúc Lộc Dồi Dào',
    poem: 'Tẩu mã dương tiên tranh lợi danh, thiếu niên tác sự phí tâm tình; nhất triêu phú quý tài nguyên chí, phú túc vinh hoa hiển tổ tông.',
    meaning: 'Tuổi trẻ xông xáo, dốc nhiều tâm huyết tạo dựng sự nghiệp; khi bước vào vận phát thì tài nguyên hội tụ mạnh, vinh hoa rạng rỡ gia phong.',
    early: 'Nhiệt huyết, dám dấn thân và nỗ lực không ngừng nghỉ.',
    mid: 'Vận hội chín muồi, thu hút nguồn lực và bứt phá tài chính mạnh.',
    late: 'Phú túc vinh hoa, để lại nền tảng vững chắc cho thế hệ sau.',
  },
  56: {
    tier: 'Phúc Lộc Dồi Dào',
    poem: 'Thử cách thôi lai lễ nghĩa thông, nhất sinh phúc lộc tự vô cùng; điền viên phong hậu đa tài sản, phú quý vinh hoa vạn sự đồng.',
    meaning: 'Người hiểu lễ nghĩa, đối nhân xử thế khéo léo nên phúc lộc dồi dào bền bỉ; đặc biệt có duyên tích lũy điền sản và xây dựng gia nghiệp lớn.',
    early: 'Cư xử chuẩn mực, sớm tích lũy được mạng lưới quan hệ quý giá.',
    mid: 'Điền sản và tài chính tăng trưởng dày dặn, sự nghiệp hưng vượng.',
    late: 'Vinh hoa phú quý trọn vẹn, gia đạo an khang.',
  },
  57: {
    tier: 'Phúc Lộc Dồi Dào',
    poem: 'Phúc lộc doanh doanh vạn sự toàn, nhất sinh vinh hiển bất tầm thường; uy danh hiển hách nhân khâm kính, phú quý trường lưu thế thượng truyền.',
    meaning: 'Phúc lộc sung mãn, có tố chất dẫn dắt và tạo ảnh hưởng xã hội rõ nét; càng giữ tâm chính trực thì uy danh và tài sản càng bền lâu.',
    early: 'Bộc lộ phong thái nổi bật và tầm nhìn vượt trội so với đồng trang lứa.',
    mid: 'Đạt vị thế lãnh đạo hoặc chuyên gia hàng đầu, uy tín lan rộng.',
    late: 'Phú quý bền vững, để lại di sản tinh thần và vật chất đáng quý.',
  },
  58: {
    tier: 'Phúc Lộc Dồi Dào',
    poem: 'Bình sinh phúc lộc tự nhiên lai, danh lợi kiêm toàn thọ khảo giai; nhạn tháp đề danh vi quý khách, tử bào kim đới tọa cao đài.',
    meaning: 'Phúc lộc hội tụ tự nhiên, danh lợi và sức khỏe đều hài hòa; có duyên thi cử, học vị cao hoặc đảm nhiệm trọng trách lớn trong tổ chức.',
    early: 'Thuận lợi học hành, thi cử và sớm tạo dấu ấn nổi bật.',
    mid: 'Công danh tài lộc song toàn, nắm giữ vị thế trọng yếu.',
    late: 'Phúc thọ khang ninh, đời sống tôn quý và bình an.',
  },
  59: {
    tier: 'Thượng Cách Phú Quý',
    poem: 'Tế thôi thử cách diệu thả thanh, tài cao học quảng hiển công danh; nhược phi khoa giáp đăng kim bảng, định thị thương trường tác cự khanh.',
    meaning: 'Cách cục thanh quý, tài năng và học vấn sâu rộng; dù đi theo con đường học thuật – quản trị hay kinh doanh đều dễ đạt tầm vóc lớn.',
    early: 'Trí tuệ sắc bén, sớm thể hiện chiều sâu tư duy và khả năng tổ chức.',
    mid: 'Đạt thành tựu xuất sắc, nổi danh trong ngành hoặc xây dựng doanh nghiệp lớn.',
    late: 'Hậu vận hưng vượng, uy tín vững bền và gia đạo hạnh phúc.',
  },
  60: {
    tier: 'Thượng Cách Phú Quý',
    poem: 'Nhất triêu kim bảng tự đề danh, vinh hiển tông đường phúc lộc sinh; y thực phong doanh vô khiếm khuyết, tử tôn xương thịnh vạn niên thanh.',
    meaning: 'Công danh rạng rỡ, phúc lộc hưng thịnh làm sáng gia phong; tài chính sung túc, gia đạo và con cháu đều có nền tảng phát triển tốt đẹp.',
    early: 'Khởi đầu giàu tiềm năng, dễ gặp môi trường bồi dưỡng tốt.',
    mid: 'Tỏa sáng trên đỉnh cao sự nghiệp, tài sản tích lũy dồi dào.',
    late: 'An hưởng vinh hiển, gia phong hưng thịnh qua nhiều thế hệ.',
  },
  61: {
    tier: 'Thượng Cách Phú Quý',
    poem: 'Bất tác triêu trung kim mã khách, định vi thế thượng đại tài ông; thông minh đặc đạt đa kỳ lược, nhất thế vinh hoa phúc lộc phong.',
    meaning: 'Thông minh, mưu lược khác thường; nếu không giữ vị trí trọng yếu trong cơ quan/tổ chức thì cũng dễ trở thành nhà kinh doanh, quản trị tài sản tầm cỡ.',
    early: 'Giỏi hoạch định, có bản lĩnh lãnh đạo và tầm nhìn dài hạn.',
    mid: 'Sự nghiệp bứt phá vượt bậc, tạo lập quy mô tài sản lớn.',
    late: 'Vinh hoa trọn đời, phúc lộc sung mãn.',
  },
  62: {
    tier: 'Thượng Cách Phú Quý',
    poem: 'Thử mệnh sinh lai phúc bất cùng, độc thư tất định hiển gia phong; tử y kim đới vi khanh tướng, phú quý vinh hoa nhất thế đồng.',
    meaning: 'Phúc khí sâu dày, càng trau dồi học vấn và đạo đức càng dễ giữ trọng trách lớn, cuộc đời vinh hoa phú quý đi liền uy tín cao.',
    early: 'Đam mê tri thức, nền tảng học thuật tạo đòn bẩy vững chắc.',
    mid: 'Nắm giữ vai trò trụ cột, thành tựu vừa có danh vừa có thực lực.',
    late: 'Phú quý bền lâu, được kính trọng và gia đạo êm ấm.',
  },
  63: {
    tier: 'Thượng Cách Phú Quý',
    poem: 'Mệnh chủ vi quan phúc lộc trường, đắc lai phú quý bất tầm thường; danh đề kim bảng nhân khâm ngưỡng, phúc thọ miên trường thế sở dương.',
    meaning: 'Số có tư chất quản trị điều hành cao, phúc lộc trường tồn, danh tiếng và tài sản đều vững chắc, hậu vận thọ khang.',
    early: 'Sớm được giao phó trọng trách và rèn luyện trong môi trường chuẩn mực.',
    mid: 'Uy tín lãnh đạo và nguồn lực tài chính cùng đạt đỉnh cao.',
    late: 'Phúc thọ miên trường, đời sống viên mãn.',
  },
  64: {
    tier: 'Thượng Cách Phú Quý',
    poem: 'Thử cách uy quyền bất khả đương, tử bào kim đới tọa cao đường; vinh hoa phú quý thùy năng cập, tích ngọc đôi kim mãn nhất sương.',
    meaning: 'Khí thế uy quyền lớn, năng lực điều phối xuất sắc; tài sản và vị thế đều thuộc nhóm thượng cách khi biết dùng quyền lực kèm sự công minh.',
    early: 'Bản lĩnh mạnh mẽ, sớm bộc lộ khí chất thủ lĩnh.',
    mid: 'Quyền lực nghề nghiệp và tích lũy tài sản đều vượt trội.',
    late: 'Cơ nghiệp bề thế, gia đạo hưng thịnh, tôn nghiêm.',
  },
  65: {
    tier: 'Thượng Cách Phú Quý',
    poem: 'Tế thôi thử mệnh phúc bất khinh, định quốc an bang cực phẩm nhân; văn kiện thao lược kiêm ưu tú, vinh hoa phú quý mãn gia đình.',
    meaning: 'Tài thao lược toàn diện, có thể gánh vác sứ mệnh lớn mang lại giá trị cho cộng đồng và tổ chức; gia đình hưởng trọn phúc khí vinh hoa.',
    early: 'Tư duy hệ thống sắc sảo, có chí lớn và tinh thần phụng sự.',
    mid: 'Đảm nhận vai trò cốt lõi, tạo ảnh hưởng sâu rộng và thành quả lớn.',
    late: 'Danh vọng và gia nghiệp vẹn toàn, phúc đức lưu truyền.',
  },
  66: {
    tier: 'Thượng Cách Phú Quý',
    poem: 'Thử cách nhân gian nhất phúc nhân, đôi kim tích ngọc mãn đường xuân; tòng lai phú quý do thiên định, chính bảng đề danh hưởng lộc trân.',
    meaning: 'Phúc khí hiếm có, dễ hội tụ cả tài lộc, nhân hòa lẫn danh vị; biết chia sẻ và giữ tâm khiêm nhường sẽ giữ mùa xuân thịnh vượng rất lâu dài.',
    early: 'Thuận lợi về môi trường phát triển, nhiều cơ duyên quý nhân.',
    mid: 'Tài sản dày dặn, sự nghiệp hưng thịnh và danh vị rõ ràng.',
    late: 'An vui hưởng lộc, gia đạo ấm no, trọn vẹn.',
  },
  67: {
    tier: 'Thượng Cách Phú Quý',
    poem: 'Thử mệnh sinh lai tự bất đồng, điền viên gia nghiệp tận hưng long; nhất sinh phúc lộc thiên ban hỷ, kim ngọc mãn đường thế thượng phong.',
    meaning: 'Bẩm sinh mang khí tượng nổi trội, điền sản và gia nghiệp đều hưng vượng, cuộc đời nhiều cơ hội cát lành và thành tựu sung túc.',
    early: 'Sớm có nền tảng thuận lợi và tầm nhìn mở rộng.',
    mid: 'Sự nghiệp và tài sản tích lũy phát triển bùng nổ, bền chắc.',
    late: 'Phúc lộc viên mãn, đời sống an khang thịnh vượng.',
  },
  68: {
    tier: 'Thượng Cách Phú Quý',
    poem: 'Phú quý do thiên mạc khổ cầu, vạn kim gia kế bất tu mưu; thập niên bất phụ bình sinh chí, nhất thế vinh hoa vạn sự hưu.',
    meaning: 'Cơ duyên tài lộc cực vượng, kế hoạch lớn dễ gặp thời thuận đẩy lên; giữ vững chí hướng và đạo đức nghề nghiệp sẽ hưởng vinh hoa trọn đời.',
    early: 'Gặp nhiều thuận duyên giúp sớm khẳng định năng lực.',
    mid: 'Thập niên bứt phá mạnh, xây dựng cơ nghiệp quy mô lớn.',
    late: 'An hưởng thành quả viên mãn, ít gặp sóng gió lớn.',
  },
  69: {
    tier: 'Thượng Cách Phú Quý',
    poem: 'Quân thị nhân gian y lộc tinh, nhất sinh phú quý chúng nhân khâm; túng nhiên bất đắc đăng kim bảng, định thị tài nguyên quán cổ kim.',
    meaning: 'Tượng ngôi sao y lộc giữa đời, được nhiều người nể phục; dù theo con đường công danh hay thương nghiệp đều dễ đạt thành tựu lớn.',
    early: 'Tố chất nổi bật, dễ thu hút sự nâng đỡ và nguồn lực tốt.',
    mid: 'Danh vị và tài nguyên dồi dào, giữ vai trò có sức ảnh hưởng lớn.',
    late: 'Phú quý trường tồn, gia đạo thịnh vượng, thanh cao.',
  },
  70: {
    tier: 'Thượng Cách Phú Quý',
    poem: 'Thử mệnh thôi lai phúc bất khinh, bất tu sầu lự khổ lao tâm; nhất sinh tự hữu y lộc phúc, phú quý vinh hoa quá nhất sinh.',
    meaning: 'Phúc khí cực dày, đường đời hanh thông ít phải vướng bận lo âu cực nhọc; tài lộc và sự thuận lợi đồng hành xuyên suốt cuộc đời.',
    early: 'Môi trường trưởng thành thuận lợi, sớm có bước đệm tốt.',
    mid: 'Công danh và tài lộc phát triển thuận buồm xuôi gió.',
    late: 'Hậu vận sung túc, thanh nhàn và phúc thọ dồi dào.',
  },
  71: {
    tier: 'Thượng Cách Phú Quý',
    poem: 'Thử mệnh sinh lai đại bất đồng, công hầu khanh tướng tại kỳ trung; nhất sinh tự hữu tiêu dao phúc, phú quý vinh hoa cực phẩm long.',
    meaning: 'Bậc cao nhất trong 51 bậc Cân Lượng Viên Thiên Cang — tượng khí cách lớn, phúc lộc dày và tầm ảnh hưởng rộng; càng khiêm hòa, phụng sự cộng đồng thì càng bền vững.',
    early: 'Khí chất nổi bật từ sớm, tầm nhìn lớn và giàu sức hút tự nhiên.',
    mid: 'Đạt đỉnh cao uy tín và cơ nghiệp, dẫn dắt tập thể phát triển bền vững.',
    late: 'Phúc lộc toàn mỹ, tiêu dao an lạc và để lại tiếng thơm lâu dài.',
  },
};

export const CAN_LUONG_51_RANKS: Record<number, CanLuongRankEntry> = Object.fromEntries(
  Object.entries(RAW_51_RANKS).map(([chiKey, seed]) => {
    const totalChi = Number(chiKey);
    const luong = Math.floor(totalChi / 10);
    const chi = totalChi % 10;
    const label = chi === 0 ? `${luong} lượng` : `${luong} lượng ${chi} chỉ`;
    return [
      totalChi,
      {
        totalChi,
        luong,
        chi,
        label,
        tierLabel: seed.tier,
        classicalPoemVi: seed.poem,
        plainMeaningVi: seed.meaning,
        lifePhases: {
          earlyLife: seed.early,
          midLife: seed.mid,
          lateLife: seed.late,
        },
      },
    ];
  }),
);

export const CanLuongProfileSchema = z.object({
  totalChi: z.number().int().min(21).max(71),
  luong: z.number().int().min(2).max(7),
  chi: z.number().int().min(0).max(9),
  label: z.string().min(1),
  tierLabel: z.string().min(1),
  breakdown: z.object({
    yearLabel: z.string(),
    yearChi: z.number().int(),
    lunarMonth: z.number().int().min(1).max(12),
    monthChi: z.number().int(),
    lunarDay: z.number().int().min(1).max(30),
    dayChi: z.number().int(),
    hourBranch: z.string(),
    hourChi: z.number().int(),
  }),
  classicalPoemVi: z.string().min(1),
  plainMeaningVi: z.string().min(1),
  lifePhases: z.object({
    earlyLife: z.string(),
    midLife: z.string(),
    lateLife: z.string(),
  }),
  comparisonWithZiWeiVi: z.string().min(1),
  disclaimerVi: z.string().min(1),
});

export type CanLuongProfile = z.infer<typeof CanLuongProfileSchema>;

/**
 * Pure Cân Lượng (Cân Xương Tính Số Viên Thiên Cang) calculator.
 * Accepts exact lunar birth pillars and returns a Zod-validated profile from `2 lượng 1 chỉ` to `7 lượng 1 chỉ`.
 */
export function computeCanLuongFromBirthParts(params: {
  yearPillarLabel: string;
  lunarMonth: number;
  lunarDay: number;
  hourBranchIdx: number;
  hourBranchLabel: string;
  overallZiWeiScore?: number;
}): CanLuongProfile {
  const yearChi = YEAR_WEIGHTS_60[params.yearPillarLabel] ?? 8;
  const safeMonth = Math.max(1, Math.min(12, Math.round(params.lunarMonth)));
  const safeDay = Math.max(1, Math.min(30, Math.round(params.lunarDay)));
  const safeHourIdx = ((Math.round(params.hourBranchIdx) % 12) + 12) % 12;

  const monthChi = LUNAR_MONTH_WEIGHTS_12[safeMonth - 1];
  const dayChi = LUNAR_DAY_WEIGHTS_30[safeDay - 1];
  const hourChi = HOUR_WEIGHTS_12[safeHourIdx];

  const rawTotal = yearChi + monthChi + dayChi + hourChi;
  const totalChi = Math.max(21, Math.min(71, rawTotal));
  const rank = CAN_LUONG_51_RANKS[totalChi];

  let comparisonWithZiWeiVi: string;
  if (typeof params.overallZiWeiScore === 'number') {
    const canLuongNorm = Math.round(((totalChi - 21) / 50) * 100);
    const diff = Math.abs(canLuongNorm - params.overallZiWeiScore);
    if (diff <= 18) {
      comparisonWithZiWeiVi = `Mức Cân Lượng ${rank.label} (${rank.tierLabel}) khá đồng điệu với Điểm Tổng Thể lá số Tử Vi (${params.overallZiWeiScore}/100), cùng củng cố xu hướng vận trình chung.`;
    } else if (params.overallZiWeiScore > canLuongNorm) {
      comparisonWithZiWeiVi = `Điểm Tổng Thể Tử Vi (${params.overallZiWeiScore}/100) cao hơn tương đối so với bậc Cân Lượng ${rank.label}: cho thấy dù khởi điểm dân gian thiên về tự lập rèn luyện, bố cục 12 cung Tử Vi vẫn có nhiều tổ hợp sao tốt để bứt phá khi chủ động nắm bắt.`;
    } else {
      comparisonWithZiWeiVi = `Bậc Cân Lượng ${rank.label} sáng hơn mức điểm Tử Vi (${params.overallZiWeiScore}/100): phản ánh phúc khí nền khá thuận nhưng một vài cung chức năng trên lá số Tử Vi vẫn cần chủ động hóa giải áp lực sát tinh để phát huy trọn vẹn.`;
    }
  } else {
    comparisonWithZiWeiVi = `Bậc Cân Lượng ${rank.label} (${rank.tierLabel}) phản ánh sắc thái chung về nhịp tiền – trung – hậu vận, nên đọc song song với bố cục 12 cung Tử Vi.`;
  }

  return CanLuongProfileSchema.parse({
    totalChi,
    luong: rank.luong,
    chi: rank.chi,
    label: rank.label,
    tierLabel: rank.tierLabel,
    breakdown: {
      yearLabel: params.yearPillarLabel,
      yearChi,
      lunarMonth: safeMonth,
      monthChi,
      lunarDay: safeDay,
      dayChi,
      hourBranch: params.hourBranchLabel,
      hourChi,
    },
    classicalPoemVi: rank.classicalPoemVi,
    plainMeaningVi: rank.plainMeaningVi,
    lifePhases: rank.lifePhases,
    comparisonWithZiWeiVi,
    disclaimerVi:
      'Cân Lượng (Viên Thiên Cang) là hệ quy chiếu dân gian mang tính tham khảo bổ trợ, không thay thế phân tích chuyên sâu 12 cung và vận hạn Tử Vi.',
  });
}

export function computeCanLuongProfile(
  chart: ZiWeiChart,
  overallZiWeiScore?: number,
): CanLuongProfile {
  return computeCanLuongFromBirthParts({
    yearPillarLabel: chart.pillars.year.label,
    lunarMonth: chart.lunarDate.month,
    lunarDay: chart.lunarDate.day,
    hourBranchIdx: chart.pillars.hour.branchIdx,
    hourBranchLabel: chart.pillars.hour.branch,
    overallZiWeiScore,
  });
}

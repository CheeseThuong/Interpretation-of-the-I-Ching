/**
 * ZiWei Annual Stars (23 sao lưu) & Song Tinh Pairs (18 cặp Song Tinh) Knowledge Base
 * contextualized across all 6 Palace Domain Groups (`annualAndDoubleStarsKb.ts`).
 */

import type { PalaceKey } from '../types.js';
import { getPalaceDomainGroup, type SixGroupTextMap } from './domainGroups.js';

export interface AnnualStarKbRecord {
  name: string;
  polarity: 'cat' | 'hung' | 'bien_dong';
  shortEffect: string;
  byGroup: SixGroupTextMap;
}

export interface DoubleStarKbRecord {
  pairName: string;
  polarity: 'cat' | 'hung' | 'bien_dong';
  shortTrigger: string;
  byGroup: SixGroupTextMap;
  domainMitigation: SixGroupTextMap;
}

export const ANNUAL_STARS_KB: Readonly<Record<string, AnnualStarKbRecord>> = {
  'Lưu Thái Tuế': {
    name: 'Lưu Thái Tuế',
    polarity: 'bien_dong',
    shortEffect: 'Điểm hội tụ tâm điểm của năm xem hạn — mọi biến chuyển chính đều xoay quanh cung này',
    byGroup: {
      menh_phuc: 'Năm đặt trọng tâm vào việc định vị lại bản thân, hệ giá trị sống và sức bền tinh thần.',
      quan_di: 'Năm có dấu ấn nổi bật về bước ngoặt công việc, trách nhiệm mới hoặc mở rộng hiện diện ngoài xã hội.',
      tai_dien_huynh: 'Năm tập trung xử lý bài toán dòng tiền, kế hoạch mua bán/sửa sang nhà cửa hoặc sắp xếp lại tích sản.',
      phu_the: 'Năm chuyện tình cảm, hôn nhân hoặc cam kết gắn bó trở thành chủ đề được chú ý nhất.',
      phu_tu_no: 'Năm có nhiều việc cần quan tâm tới gia đình gốc, con cái, cấp trên hoặc các mối quan hệ đối tác trọng yếu.',
      tat_ach: 'Năm cơ thể và nhịp sinh hoạt đòi hỏi sự quan tâm chủ động hơn: nên ưu tiên chăm sóc sức khỏe và giải tỏa stress.',
    },
  },
  'Lưu Lộc Tồn': {
    name: 'Lưu Lộc Tồn',
    polarity: 'cat',
    shortEffect: 'Kích hoạt nguồn tích lũy thực tế và cơ hội sinh lợi chắc chắn trong năm',
    byGroup: {
      menh_phuc: 'Tâm thế vững vàng hơn nhờ nền tảng vật chất và sự an tâm được bồi đắp rõ rệt.',
      quan_di: 'Công việc mang lại đãi ngộ tốt hơn, có cơ hội nhận dự án sinh lợi hoặc thưởng thực tế.',
      tai_dien_huynh: 'Rất thuận cho tăng thu nhập, tích cóp tiền mặt và nâng giá trị tài sản nhà đất trong năm.',
      phu_the: 'Đời sống gia đình ổn định hơn về kinh tế, bạn đời mang lại sự hỗ trợ thực tế.',
      phu_tu_no: 'Nhận được sự giúp sức thiết thực từ gia đình gốc, khách hàng hoặc đối tác đáng tin cậy.',
      tat_ach: 'Tăng khả năng giải ách nhẹ và có điều kiện đầu tư tốt hơn cho chế độ chăm sóc sức khỏe.',
    },
  },
  'Lưu Kình Dương': {
    name: 'Lưu Kình Dương',
    polarity: 'hung',
    shortEffect: 'Tăng tính gấp rút, quyết liệt nhưng dễ gây va chạm trực diện nếu nóng vội',
    byGroup: {
      menh_phuc: 'Dễ nóng ruột muốn giải quyết mọi việc ngay trong năm; giữ nhịp bình tĩnh sẽ biến xung lực thành sức bật.',
      quan_di: 'Áp lực cạnh tranh và tốc độ công việc tăng mạnh; hành động dứt khoát nhưng tránh tranh cãi trực diện với đồng nghiệp/đối tác.',
      tai_dien_huynh: 'Dễ phát sinh khoản chi đột xuất hoặc quyết định mua bán vội vàng; kiểm tra kỹ trước khi xuống tiền.',
      phu_the: 'Dễ nảy sinh cãi vã bộc phát nếu cả hai cùng nóng tính; giữ quy tắc tạm dừng khi bất đồng.',
      phu_tu_no: 'Cần mềm giọng khi trao đổi với cha mẹ, cấp trên hoặc đối tác để tránh va chạm thẳng thừng.',
      tat_ach: 'Chú ý an toàn đi lại, thể thao và tránh va chạm vật sắc nhọn hoặc căng thẳng cấp tính.',
    },
  },
  'Lưu Đà La': {
    name: 'Lưu Đà La',
    polarity: 'hung',
    shortEffect: 'Tạo độ chậm nhịp, thủ tục kéo dài hoặc tâm lý dây dưa khó dứt điểm',
    byGroup: {
      menh_phuc: 'Dễ suy nghĩ luẩn quẩn chuyện cũ trong năm; cần viết ra kế hoạch cụ thể để dứt khoát từng việc.',
      quan_di: 'Một số hồ sơ, dự án hoặc quyết định nghề nghiệp có thể bị chậm tiến độ hơn dự kiến, đòi hỏi sự kiên nhẫn.',
      tai_dien_huynh: 'Thanh toán, thu hồi công nợ hoặc thủ tục giấy tờ nhà đất dễ bị kéo dài; cần dự trù thời gian đệm.',
      phu_the: 'Dễ xảy ra giận ngầm hoặc trì hoãn giải quyết khúc mắc cũ; nên nói chuyện thẳng thắn nhưng ôn hòa.',
      phu_tu_no: 'Phối hợp với đối tác, cấp dưới hoặc người thân đôi lúc chậm nhịp, cần theo sát hạn chót.',
      tat_ach: 'Chú ý tình trạng mỏi mệt kéo dài, răng miệng hoặc đau nhức vai gáy không nên để dây dưa.',
    },
  },
  'Lưu Thiên Mã': {
    name: 'Lưu Thiên Mã',
    polarity: 'bien_dong',
    shortEffect: 'Thúc đẩy dịch chuyển, đi công tác, đổi môi trường hoặc tăng tốc nhịp sống',
    byGroup: {
      menh_phuc: 'Tâm lý muốn đổi gió, đi đây đi đó và trải nghiệm điều mới nổi bật rõ trong năm.',
      quan_di: 'Phát sinh lịch công tác xa, đổi địa điểm làm việc, mở rộng địa bàn hoặc thay đổi vị trí nghề nghiệp.',
      tai_dien_huynh: 'Dòng tiền luân chuyển nhanh hơn, có thể sửa sang/chuyển chỗ ở hoặc phát sinh chi phí cho việc đi lại, xe cộ.',
      phu_the: 'Hai người có thể có những chuyến đi cùng nhau hoặc tạm xa nhau ngắn ngày do lịch công tác.',
      phu_tu_no: 'Tăng tương tác với bạn bè, khách hàng ở xa hoặc thay đổi nhân sự trong đội nhóm.',
      tat_ach: 'Lưu ý giữ sức khỏe chân tay, khớp gối và kiểm tra an toàn phương tiện trong các chuyến đi.',
    },
  },
  'Lưu Thiên Khốc': {
    name: 'Lưu Thiên Khốc',
    polarity: 'hung',
    shortEffect: 'Dễ nhạy cảm tâm lý, nặng lòng hoặc phát sinh nỗi bận tâm âm thầm',
    byGroup: {
      menh_phuc: 'Tâm trạng trong năm có lúc trầm lắng, hay suy tư sâu về những điều chưa trọn vẹn.',
      quan_di: 'Dễ cảm thấy áp lực công việc chưa được ghi nhận kịp lúc ở nửa đầu năm; kiên trì sẽ sáng dần về sau.',
      tai_dien_huynh: 'Có mối bận tâm quanh chuyện tiền bạc hoặc sửa sang tổ ấm khiến tâm lý hơi nặng.',
      phu_the: 'Dễ nhạy cảm, chạnh lòng vì thiếu lời hỏi han; chia sẻ cảm xúc kịp thời giúp hóa giải nhanh.',
      phu_tu_no: 'Dễ bận lòng vì chuyện của cha mẹ, con cái hoặc hiểu lầm với người quen.',
      tat_ach: 'Chăm sóc hô hấp, họng và giải tỏa nỗi lo tinh thần sớm thay vì giữ kín trong lòng.',
    },
  },
  'Lưu Thiên Hư': {
    name: 'Lưu Thiên Hư',
    polarity: 'hung',
    shortEffect: 'Cảnh báo kỳ vọng thiếu thực tế, kế hoạch chậm khớp hoặc cảm giác hụt hơi',
    byGroup: {
      menh_phuc: 'Tránh tự so sánh quá mức dẫn tới cảm giác trống trải; neo niềm vui vào mục tiêu vừa tầm.',
      quan_di: 'Cần xác minh bằng văn bản các cam kết dự án hoặc cơ hội mới, tránh tin vào lời hứa miệng.',
      tai_dien_huynh: 'Kiểm tra kỹ giá trị thực trước khi mua bán hay đầu tư, không chạy theo lời chào mời phóng đại.',
      phu_the: 'Giữ kỳ vọng thực tế về nhau và ghi nhận những cử chỉ quan tâm nhỏ hằng ngày.',
      phu_tu_no: 'Đánh giá đối tác và bạn bè qua hành động bàn giao thực tế thay vì lời hứa xã giao.',
      tat_ach: 'Chú ý giấc ngủ, răng miệng và bồi bổ thể lực khi cảm thấy mệt mỏi kéo dài.',
    },
  },
  'Lưu Tuế Phá': {
    name: 'Lưu Tuế Phá',
    polarity: 'hung',
    shortEffect: 'Kích hoạt tâm lý phản biện mạnh, bất mãn lối cũ và dễ va chạm quan điểm',
    byGroup: {
      menh_phuc: 'Muốn phá bỏ thói quen cũ không còn phù hợp nhưng dễ cáu gắt nếu bị người khác áp đặt.',
      quan_di: 'Dễ bất đồng với quy trình hiện tại hoặc tranh luận thẳng với cấp trên, đồng nghiệp; hãy đề xuất giải pháp kèm dữ liệu.',
      tai_dien_huynh: 'Dễ phát sinh khoản chi sửa đồ, thay mới thiết bị hoặc đổi phương án tài chính giữa chừng.',
      phu_the: 'Tránh lời qua tiếng lại gay gắt vì chuyện nhỏ; giữ thái độ lắng nghe sẽ tránh rạn nứt.',
      phu_tu_no: 'Cẩn trọng khác biệt thế hệ với cha mẹ hoặc tranh cãi nguyên tắc với đối tác.',
      tat_ach: 'Nhắc chăm sóc răng miệng, họng, tiêu hóa và tránh tích tụ cơn bực dọc.',
    },
  },
  'Lưu Bạch Hổ': {
    name: 'Lưu Bạch Hổ',
    polarity: 'hung',
    shortEffect: 'Áp lực căng thẳng tăng cao, đòi hỏi chặt chẽ về thủ tục và an toàn sức khỏe',
    byGroup: {
      menh_phuc: 'Áp lực tâm lý năm nay khá mạnh nhưng cũng tôi luyện sự cứng cỏi và quyết đoán.',
      quan_di: 'Khối lượng việc và yêu cầu kỷ luật cao; hoàn tất chuẩn chỉnh hồ sơ giấy tờ sẽ tránh rắc rối.',
      tai_dien_huynh: 'Kiểm tra chặt pháp lý khi giao dịch tài sản/nhà đất và dự phòng khoản chi đột xuất.',
      phu_the: 'Tránh mang sự căng thẳng từ bên ngoài trút lên người bạn đời; cần chia sẻ áp lực nhẹ nhàng.',
      phu_tu_no: 'Quan tâm thăm khám sức khỏe người thân và làm rõ điều khoản pháp lý với đối tác.',
      tat_ach: 'Nên khám sức khỏe định kỳ, chú ý khí huyết, xương khớp và tuân thủ nghiêm an toàn giao thông.',
    },
  },
  'Lưu Tang Môn': {
    name: 'Lưu Tang Môn',
    polarity: 'hung',
    shortEffect: 'Tăng mối lo toan cho gia đạo, tâm trạng trầm hơn hoặc phải thu vén việc cũ',
    byGroup: {
      menh_phuc: 'Cần chăm sóc sức khỏe tinh thần chủ động hơn, tránh suy nghĩ tiêu cực kéo dài.',
      quan_di: 'Có thể có giai đoạn giảm hứng thú với môi trường cũ; sắp xếp lại mục tiêu từng quý giúp lấy lại nhịp.',
      tai_dien_huynh: 'Nên chuẩn bị khoản dự phòng cho việc gia đình hoặc bảo dưỡng nhà cửa trong năm.',
      phu_the: 'Động viên và lắng nghe nhau nhiều hơn khi gia đình có việc phải lo toan chung.',
      phu_tu_no: 'Đặc biệt chú ý thăm hỏi sức khỏe cha mẹ và bậc lớn tuổi trong họ hàng.',
      tat_ach: 'Giữ ấm hệ hô hấp, ngủ đủ giấc và tăng vận động ngoài trời có ánh sáng tự nhiên.',
    },
  },
  'Lưu Thiên Khôi': {
    name: 'Lưu Thiên Khôi',
    polarity: 'cat',
    shortEffect: 'Quý nhân công khai xuất hiện nâng đỡ, thuận thi cử – đề bạt trong năm',
    byGroup: {
      menh_phuc: 'Tinh thần phấn chấn, dễ nhận được lời khuyên sáng suốt từ bậc tiền bối uy tín.',
      quan_di: 'Cơ hội sáng cho phỏng vấn, thi chứng chỉ, thăng chức hoặc được lãnh đạo tin cậy giao việc lớn.',
      tai_dien_huynh: 'Dễ gặp người có kinh nghiệm hướng dẫn cơ hội tài chính hoặc tìm được nhà đất tốt.',
      phu_the: 'Chuyện tình cảm nhận được thiện cảm và sự ủng hộ tốt từ gia đình, người lớn.',
      phu_tu_no: 'Cấp trên công tâm nâng đỡ, có thêm đối tác hoặc khách hàng vị thế cao.',
      tat_ach: 'Dễ gặp đúng bác sĩ, chuyên gia giỏi nếu cần thăm khám hay tư vấn sức khỏe.',
    },
  },
  'Lưu Thiên Việt': {
    name: 'Lưu Thiên Việt',
    polarity: 'cat',
    shortEffect: 'Quý nhân âm thầm hỗ trợ, mở cửa cơ hội thuận duyên bất ngờ',
    byGroup: {
      menh_phuc: 'Khi gặp tình huống khó thường có cơ duyên mở lối nhẹ nhàng, giúp tâm an hơn.',
      quan_di: 'Dễ được người quen giới thiệu công việc, dự án tốt hoặc hỗ trợ sau hậu trường.',
      tai_dien_huynh: 'Thuận lợi xoay nguồn vốn hợp lý hoặc nhận sự trợ giúp kín đáo từ người thân.',
      phu_the: 'Người độc thân dễ có duyên gặp gỡ qua mai mối uy tín; người có đôi thêm gắn kết êm đềm.',
      phu_tu_no: 'Nhận được sự giúp sức thiện chí từ nữ quý nhân, cộng sự hoặc khách hàng thân thiết.',
      tat_ach: 'Giúp giảm nhẹ áp lực sức khỏe và tìm được phương pháp dưỡng sinh hợp cơ thể.',
    },
  },
  'Lưu Hồng Loan': {
    name: 'Lưu Hồng Loan',
    polarity: 'cat',
    shortEffect: 'Kích hoạt hỷ sự nhân duyên, niềm vui thẩm mỹ và tin mừng trong năm',
    byGroup: {
      menh_phuc: 'Khí sắc tươi tắn, yêu đời, muốn chăm chút bản thân và đón nhận năng lượng tích cực.',
      quan_di: 'Tạo thiện cảm tốt với công chúng, thuận cho mảng dịch vụ, truyền thông, sáng tạo và đối ngoại.',
      tai_dien_huynh: 'Dễ có tin vui sửa sang trang hoàng nhà cửa đẹp hơn hoặc gia đạo đón dịp mừng.',
      phu_the: 'Năm rất sáng cho nhân duyên: người độc thân dễ gặp người nghiêm túc, người có đôi thuận bàn chuyện cưới hỏi/hâm nóng.',
      phu_tu_no: 'Gia đình đón tin vui, bạn bè và khách hàng dành nhiều sự quý mến chân thành.',
      tat_ach: 'Tinh thần vui vẻ giúp khí sắc tốt lên; lưu ý chăm sóc tuần hoàn và giấc ngủ.',
    },
  },
  'Lưu Đào Hoa': {
    name: 'Lưu Đào Hoa',
    polarity: 'bien_dong',
    shortEffect: 'Tăng sức hút giao tiếp xã hội, mở rộng duyên mới nhưng cần giữ ranh giới',
    byGroup: {
      menh_phuc: 'Sức hút cá nhân tăng rõ, cởi mở kết nối xã hội và giàu cảm hứng sáng tạo.',
      quan_di: 'Rất lợi cho bán hàng, đối ngoại, truyền thông và xây dựng thương hiệu cá nhân ngoài xã hội.',
      tai_dien_huynh: 'Kiếm tiền thuận qua giao tế và dịch vụ thẩm mỹ; chú ý kiểm soát chi tiêu xã giao.',
      phu_the: 'Người độc thân dễ mở duyên mới; người đã có đôi cần giữ khoảng cách chuẩn mực bên ngoài để tránh hiểu lầm.',
      phu_tu_no: 'Mạng lưới bạn bè và khách hàng mở rộng sôi nổi; giữ ranh giới công – tư rõ ràng.',
      tat_ach: 'Giữ sinh hoạt điều độ, tránh thức khuya tiệc tùng ảnh hưởng sức khỏe.',
    },
  },
  'Lưu Văn Xương': {
    name: 'Lưu Văn Xương',
    polarity: 'cat',
    shortEffect: 'Thuận lợi thi cử, học hỏi, ký kết hợp đồng và hoàn thiện hồ sơ văn bản',
    byGroup: {
      menh_phuc: 'Đầu óc minh mẫn, ham đọc học và tìm thấy niềm vui từ việc trau dồi tri thức mới.',
      quan_di: 'Rất tốt cho thi chứng chỉ, thăng hạng chuyên môn, viết đề án và đàm phán hợp đồng.',
      tai_dien_huynh: 'Giấy tờ tài chính, sổ sách và thủ tục nhà đất diễn ra mạch lạc, rõ ràng.',
      phu_the: 'Giao tiếp hai bên có lý lẽ, lịch sự và dễ thống nhất kế hoạch tương lai.',
      phu_tu_no: 'Con cái học hành tiến bộ, hồ sơ giấy tờ với cơ quan/cấp trên suôn sẻ.',
      tat_ach: 'Chú ý nghỉ mắt hợp lý khi làm việc với tài liệu và màn hình cường độ cao.',
    },
  },
  'Lưu Văn Khúc': {
    name: 'Lưu Văn Khúc',
    polarity: 'cat',
    shortEffect: 'Khơi dậy tài hoa sáng tạo, ăn nói duyên dáng và cảm hứng nghệ thuật',
    byGroup: {
      menh_phuc: 'Tâm hồn giàu cảm xúc, trực giác nhạy và tìm được nhiều niềm vui tinh thần qua nghệ thuật.',
      quan_di: 'Lợi cho thuyết trình, truyền thông, thiết kế, giảng dạy và các công việc cần sự mềm mại khéo léo.',
      tai_dien_huynh: 'Có thêm cơ hội thu nhập từ kỹ năng mềm, sáng tạo hoặc cải thiện thẩm mỹ không gian sống.',
      phu_the: 'Không khí tình cảm thêm lãng mạn, ngọt ngào và dễ bày tỏ yêu thương.',
      phu_tu_no: 'Kết nối ăn ý với bạn bè, khách hàng qua sự khéo léo và tinh tế trong ứng xử.',
      tat_ach: 'Thư giãn bằng âm nhạc, nghệ thuật giúp giải tỏa căng thẳng tinh thần rất tốt.',
    },
  },
  'Lưu Kiếp Sát': {
    name: 'Lưu Kiếp Sát',
    polarity: 'hung',
    shortEffect: 'Cảnh báo biến cố bất ngờ, cạnh tranh sắc bén hoặc khoản chi phát sinh gấp',
    byGroup: {
      menh_phuc: 'Giữ tâm thế chủ động dự phòng, tránh phản ứng nóng vội trước tình huống đột xuất.',
      quan_di: 'Đề phòng cạnh tranh bất ngờ hoặc thay đổi gấp từ đối tác; bảo mật kỹ kế hoạch quan trọng.',
      tai_dien_huynh: 'Tránh đầu tư mạo hiểm, không cho vay nóng và kiểm tra kỹ an ninh, thiết bị trong nhà.',
      phu_the: 'Tránh để chuyện bên ngoài hoặc tiền bạc làm nổ ra mâu thuẫn bất ngờ giữa hai người.',
      phu_tu_no: 'Cẩn trọng tín nhiệm khi làm ăn với đối tác mới, luôn chốt điều khoản bằng văn bản.',
      tat_ach: 'Chú ý an toàn giao thông và thăm khám kịp thời nếu có dấu hiệu sức khỏe bất thường.',
    },
  },
  'Lưu Phi Liêm': {
    name: 'Lưu Phi Liêm',
    polarity: 'bien_dong',
    shortEffect: 'Tin tức đến nhanh, nhịp sự kiện gấp gáp và dễ xuất hiện lời đồn đoán',
    byGroup: {
      menh_phuc: 'Bình tĩnh kiểm chứng thông tin, không để lời bàn tán bên ngoài làm xáo trộn tâm trạng.',
      quan_di: 'Nhịp công việc dồn nhanh và có thể gặp tin đồn công sở; làm việc minh bạch chứng cứ sẽ đứng vững.',
      tai_dien_huynh: 'Tránh quyết định tài chính theo tin nóng truyền tai chưa kiểm chứng.',
      phu_the: 'Tin tưởng đối thoại trực tiếp với bạn đời thay vì nghe lời đồn thổi từ người ngoài.',
      phu_tu_no: 'Giữ phát ngôn cẩn trọng trong tập thể bạn bè, đồng nghiệp để tránh tam sao thất bản.',
      tat_ach: 'Đi lại từ tốn, tránh hấp tấp dễ gây va quẹt nhỏ.',
    },
  },
  'Lưu Quan Phù': {
    name: 'Lưu Quan Phù',
    polarity: 'hung',
    shortEffect: 'Nhấn mạnh tính tuân thủ pháp lý, chứng từ hành chính và cẩn trọng phát ngôn',
    byGroup: {
      menh_phuc: 'Tránh tranh luận đúng sai quá căng thẳng kẻo tự làm mệt tinh thần.',
      quan_di: 'Giữ chuẩn quy trình, chứng từ công việc và hạn chế tranh cãi công khai tại nơi làm việc.',
      tai_dien_huynh: 'Làm đầy đủ nghĩa vụ thuế, hóa đơn và kiểm tra kỹ giấy tờ pháp lý nhà đất.',
      phu_the: 'Tránh giọng điệu bắt lỗi như xét xử khi trao đổi việc gia đình.',
      phu_tu_no: 'Rà soát kỹ hợp đồng với đối tác, cấp trên để phòng ngừa tranh chấp thủ tục.',
      tat_ach: 'Xử lý gọn các thủ tục tồn đọng sớm để tránh lo âu kéo dài ảnh hưởng giấc ngủ.',
    },
  },
  'Lưu Hóa Lộc': {
    name: 'Lưu Hóa Lộc',
    polarity: 'cat',
    shortEffect: 'Mở khóa cơ hội mới, dòng tiền thoáng và niềm vui thực tế trong năm',
    byGroup: {
      menh_phuc: 'Năm dễ đón niềm vui mới, tâm lý cởi mở và thu hút nhiều thuận duyên.',
      quan_di: 'Cơ hội mở rộng dự án, tăng thu nhập từ công việc hoặc gặp đối tác thiện chí ngoài xã hội.',
      tai_dien_huynh: 'Dòng tiền khởi sắc rõ rệt, thuận cho tích lũy, mua sắm tài sản hoặc cải thiện tổ ấm.',
      phu_the: 'Tình cảm ngọt ngào, dễ gắn kết sâu hơn hoặc mở ra nhân duyên sáng sủa.',
      phu_tu_no: 'Nhận được sự ủng hộ ấm áp từ gia đình và cơ hội hợp tác sinh lợi từ khách hàng/bạn bè.',
      tat_ach: 'Tâm trạng thoải mái hỗ trợ thể trạng tốt; giữ ăn uống điều độ tránh tăng cân.',
    },
  },
  'Lưu Hóa Quyền': {
    name: 'Lưu Hóa Quyền',
    polarity: 'cat',
    shortEffect: 'Tăng quyền chủ động, bước tiến vai trò và quyết tâm hành động trong năm',
    byGroup: {
      menh_phuc: 'Ý chí chủ động tăng mạnh, muốn tự nắm quyền định đoạt hướng đi cho năm mới.',
      quan_di: 'Cơ hội nhận trọng trách lớn hơn, thể hiện bản lĩnh dẫn dắt và nâng tầm vị thế nghề nghiệp.',
      tai_dien_huynh: 'Quyết đoán hơn trong kế hoạch đầu tư, tái cơ cấu ngân sách hoặc làm chủ tài sản nhà đất.',
      phu_the: 'Nên chia sẻ quyền quyết định cân bằng với bạn đời thay vì áp đặt một chiều.',
      phu_tu_no: 'Nắm vai trò chủ động trong đội nhóm nhưng cần lắng nghe phản hồi của cộng sự và người thân.',
      tat_ach: 'Giảm thói quen gồng căng làm việc quá tải, dành thời gian giãn cơ và nghỉ ngơi.',
    },
  },
  'Lưu Hóa Khoa': {
    name: 'Lưu Hóa Khoa',
    polarity: 'cat',
    shortEffect: 'Nâng uy tín, sáng tỏ hướng gỡ rối và mang lại quý nhân tri thức trong năm',
    byGroup: {
      menh_phuc: 'Giữ được sự điềm tĩnh sáng suốt, gặp nút thắt đều có hướng tháo gỡ êm thấm.',
      quan_di: 'Rất đẹp cho nâng cấp bằng cấp, uy tín chuyên môn và tạo hình ảnh đáng tin cậy trước xã hội.',
      tai_dien_huynh: 'Giúp tài chính và giấy tờ tài sản vận hành minh bạch, giảm thiểu rủi ro thất thoát.',
      phu_the: 'Hóa giải hiểu lầm bằng đối thoại văn minh, tăng sự trân trọng và thấu hiểu lẫn nhau.',
      phu_tu_no: 'Gặp người tư vấn sáng suốt, cấp trên đánh giá cao và quan hệ bạn bè hài hòa.',
      tat_ach: 'Tín hiệu giải ách tốt: thuận lợi kiểm tra sức khỏe và áp dụng chế độ dưỡng sinh hiệu quả.',
    },
  },
  'Lưu Hóa Kỵ': {
    name: 'Lưu Hóa Kỵ',
    polarity: 'hung',
    shortEffect: 'Nút thắt trọng tâm của năm — nơi dễ dồn áp lực, hiểu lầm hoặc phải sửa sai kỹ lưỡng',
    byGroup: {
      menh_phuc: 'Dễ tự tạo áp lực tâm lý hoặc lo lắng thái quá trong năm; tập trung làm gọn từng mục tiêu thay vì ôm đồm.',
      quan_di: 'Công việc dễ gặp nút thắt quy trình, áp lực KPI hoặc hiểu lầm giao tiếp; mọi thỏa thuận cần ghi rõ bằng văn bản.',
      tai_dien_huynh: 'Cảnh báo nút thắt dòng tiền, khoản chi phát sinh hoặc rắc rối nhỏ về nhà cửa; kỵ đầu tư mạo hiểm và cho vay cảm tính.',
      phu_the: 'Chuyện tình cảm dễ nhạy cảm, sinh hiểu lầm lời nói; kiên nhẫn lắng nghe và tránh quyết định nóng vội trong lúc căng thẳng.',
      phu_tu_no: 'Cẩn trọng bất đồng quan điểm với cha mẹ/cấp trên hoặc rủi ro tín nhiệm khi hùn hạp cùng bạn bè, đối tác.',
      tat_ach: 'Dễ mệt mỏi nội tâm, rối loạn giấc ngủ hoặc sức khỏe xuống nhịp do stress; ưu tiên nghỉ ngơi và khám định kỳ.',
    },
  },
};

export const DOUBLE_STARS_KB: Readonly<Record<string, DoubleStarKbRecord>> = {
  'Lưu Thái Tuế trùng Thái Tuế gốc': {
    pairName: 'Lưu Thái Tuế trùng Thái Tuế gốc',
    polarity: 'bien_dong',
    shortTrigger: 'Năm tuổi / Trực Thái Tuế — bước ngoặt chu kỳ 12 năm đòi hỏi định vị lại ưu tiên cốt lõi',
    byGroup: {
      menh_phuc: 'Bước sang chu kỳ 12 năm mới: tâm lý tự soi chiếu mạnh, muốn khẳng định lại giá trị sống và buông bỏ thói quen cũ.',
      quan_di: 'Năm bản lề định hình hướng đi sự nghiệp dài hạn và vị thế xã hội cho chặng đường kế tiếp.',
      tai_dien_huynh: 'Năm đánh giá lại cấu trúc tài sản, cách quản trị dòng tiền và định hướng an cư dài hạn.',
      phu_the: 'Mối quan hệ tình cảm bước vào ngưỡng định hình cam kết rõ ràng hoặc điều chỉnh cách đồng hành.',
      phu_tu_no: 'Sàng lọc và định vị lại các mối quan hệ trọng yếu với gia đình, cấp trên và đối tác chiến lược.',
      tat_ach: 'Năm nên kiểm tra sức khỏe tổng thể và thiết lập nền nếp dưỡng sinh mới cho cả chu kỳ tiếp theo.',
    },
    domainMitigation: {
      menh_phuc: 'Viết rõ 2–3 ưu tiên lớn nhất của bản thân, giữ tâm bình tĩnh và không phản ứng cực đoan trước lời góp ý.',
      quan_di: 'Tập trung hoàn thiện năng lực cốt lõi, làm việc minh bạch đúng quy chuẩn và tránh nhảy việc theo cảm xúc.',
      tai_dien_huynh: 'Rà soát toàn bộ tài sản – công nợ, ưu tiên tích lũy an toàn thay vì đặt cược lớn.',
      phu_the: 'Cùng bạn đời ngồi lại thống nhất kế hoạch chung và giữ sự kiên nhẫn khi trao đổi khác biệt.',
      phu_tu_no: 'Cư xử công tâm, rõ ràng giấy tờ với cấp trên/đối tác và dành thêm sự quan tâm cho người thân.',
      tat_ach: 'Khám sức khỏe tổng quát sớm trong năm và duy trì lịch ngủ – vận động đều đặn.',
    },
  },
  'Song Lộc': {
    pairName: 'Song Lộc',
    polarity: 'cat',
    shortTrigger: 'Song Lộc trùng phùng — lực mở rộng cơ hội, duyên lành và tăng trưởng mạnh nhất trong năm',
    byGroup: {
      menh_phuc: 'Tinh thần phấn chấn, nhiều niềm vui thực tế và dễ đón cơ hội thuận chiều bất ngờ.',
      quan_di: 'Rất sáng cho mở rộng dự án, ký kết hợp đồng mới, thăng tiến hoặc tăng độ phủ uy tín bên ngoài.',
      tai_dien_huynh: 'Cơ hội vàng để tăng thu nhập, cải thiện dòng tiền hoặc đón tin vui liên quan nhà cửa, tích sản.',
      phu_the: 'Tình cảm ấm áp, thuận lợi gắn kết sâu hơn và cùng nhau nâng chất lượng đời sống gia đình.',
      phu_tu_no: 'Gặp khách hàng lớn, đối tác thiện chí và nhận nhiều sự ủng hộ thiết thực từ gia đình.',
      tat_ach: 'Tâm thế vui vẻ giúp thể lực phấn chấn; chú ý cân đối dinh dưỡng khi tham dự nhiều dịp vui.',
    },
    domainMitigation: {
      menh_phuc: 'Tận dụng tâm thế tích cực để khởi động mục tiêu học hỏi hoặc kế hoạch sống đã ấp ủ.',
      quan_di: 'Chủ động đề xuất sáng kiến, mở rộng tệp khách hàng và chốt sớm các cơ hội đã chín muồi.',
      tai_dien_huynh: 'Khóa ngay một phần lợi nhuận tăng thêm vào kênh tích lũy bền vững, tránh chi tiêu phóng tay.',
      phu_the: 'Dành thời gian vun đắp kỷ niệm chung và chia sẻ kế hoạch tương lai cùng bạn đời.',
      phu_tu_no: 'Tri ân và củng cố gắn kết với những đối tác, người thân đã hỗ trợ mình.',
      tat_ach: 'Duy trì vận động đều để cân bằng chế độ ăn uống phong phú trong năm.',
    },
  },
  'Song Kỵ': {
    pairName: 'Song Kỵ',
    polarity: 'hung',
    shortTrigger: 'Song Kỵ xung kích — cảnh báo đỏ về nút thắt giao tiếp, sai sót thủ tục hoặc áp lực dồn nén',
    byGroup: {
      menh_phuc: 'Áp lực tâm lý dễ nhân đôi khiến bạn hay tự trách, lo âu quá mức hoặc bức bối kéo dài.',
      quan_di: 'Dễ phát sinh vướng mắc quy trình, hiểu lầm nghiêm trọng trong giao tiếp công việc hoặc chậm tiến độ.',
      tai_dien_huynh: 'Cảnh báo rõ về kẹt dòng tiền, chi phí phát sinh ngoài dự tính hoặc vướng thủ tục nhà đất.',
      phu_the: 'Nhạy cảm cảm xúc lên cao, dễ bùng phát hiểu lầm kéo dài nếu hai bên thiếu kiên nhẫn đối thoại.',
      phu_tu_no: 'Rủi ro cao về rạn nứt tín nhiệm với bạn bè, đối tác hoặc bất đồng căng thẳng với cấp trên.',
      tat_ach: 'Căng thẳng kéo dài dễ ảnh hưởng rõ rệt đến giấc ngủ, hệ tiêu hóa và sức khỏe tinh thần.',
    },
    domainMitigation: {
      menh_phuc: 'Giảm bớt cầu toàn, tạm dừng 24 giờ trước quyết định nhạy cảm và chia sẻ áp lực với người tin cậy.',
      quan_di: 'Mọi trao đổi, bàn giao và điều khoản công việc đều xác nhận bằng văn bản/email rõ ràng.',
      tai_dien_huynh: 'Không đầu tư mạo hiểm, không hùn hạp góp vốn hay bảo lãnh vay mượn; giữ quỹ dự phòng tiền mặt.',
      phu_the: 'Tránh tranh cãi lúc mệt mỏi, nói rõ mong muốn bằng ngôn từ mềm mỏng thay vì im lặng suy diễn.',
      phu_tu_no: 'Tách bạch tình cảm cá nhân với công việc và rà soát kỹ từng điều khoản hợp đồng trước khi ký.',
      tat_ach: 'Ưu tiên giấc ngủ, cắt giảm nguồn gây stress không cần thiết và đi khám sớm khi thấy cơ thể báo mệt.',
    },
  },
  'Song Mã': {
    pairName: 'Song Mã',
    polarity: 'bien_dong',
    shortTrigger: 'Song Mã trùng phùng — cường độ dịch chuyển, công tác xa và thúc giục thay đổi tăng rất mạnh',
    byGroup: {
      menh_phuc: 'Tâm lý bồn chồn khó đứng yên, luôn thôi thúc phải đổi mới không gian và nhịp sống.',
      quan_di: 'Năm dịch chuyển dày đặc: công tác xa, mở rộng địa bàn, chuyển chi nhánh hoặc thay đổi vị trí công việc.',
      tai_dien_huynh: 'Dòng tiền xoay vòng nhanh theo các kế hoạch di chuyển, có thể sửa nhà, chuyển nơi ở hoặc đổi phương tiện.',
      phu_the: 'Nhịp sống hai người năng động, dễ có những chuyến đi xa cùng nhau hoặc lịch công tác xa nhà xen kẽ.',
      phu_tu_no: 'Mở rộng giao lưu với bạn bè, đối tác ở khu vực khác; dễ có sự thay đổi nhân sự xung quanh.',
      tat_ach: 'Dễ mỏi mệt thể lực do di chuyển nhiều; cần chú ý khớp chân tay và an toàn đường sá.',
    },
    domainMitigation: {
      menh_phuc: 'Chủ động lên lịch du lịch đổi gió hoặc thể thao vận động (chạy bộ, bơi) để xả năng lượng dịch chuyển lành mạnh.',
      quan_di: 'Chủ động nhận dự án đa khu vực hoặc mở rộng thị trường xa thay vì nhảy việc bốc đồng.',
      tai_dien_huynh: 'Kiểm soát chi phí di chuyển/đổi chỗ ở theo ngân sách định trước và bảo dưỡng phương tiện định kỳ.',
      phu_the: 'Chủ động tổ chức chuyến đi chơi đổi không gian cùng bạn đời và giữ liên lạc ấm áp khi đi công tác.',
      phu_tu_no: 'Tận dụng các chuyến đi để chăm sóc khách hàng, đối tác xa và mở rộng mạng lưới chất lượng.',
      tat_ach: 'Nghỉ ngơi đủ sau các chặng đi dài, giãn cơ thường xuyên và lái xe cẩn trọng.',
    },
  },
  'Song Khốc': {
    pairName: 'Song Khốc',
    polarity: 'hung',
    shortTrigger: 'Song Khốc kích hoạt — nhạy cảm nội tâm, dễ nặng lòng và suy tư kéo dài',
    byGroup: {
      menh_phuc: 'Dễ xúc động, hay nhớ chuyện cũ hoặc cảm thấy chùng xuống tinh thần khi gặp áp lực.',
      quan_di: 'Cảm thấy gánh nặng công việc lớn nhưng ít được chia sẻ; cần kiên trì vượt giai đoạn trầm lắng.',
      tai_dien_huynh: 'Hay lo âu chuyện tích lũy hoặc phát sinh việc cần chi cho gia đình khiến tâm lý nặng nề.',
      phu_the: 'Dễ tủi thân hoặc nhạy cảm trước thái độ lạnh nhạt của đối phương.',
      phu_tu_no: 'Hay bận tâm cho cha mẹ, con cái hoặc cảm thấy khó tìm người đồng cảm trong vòng bạn bè.',
      tat_ach: 'Chú ý đường hô hấp, cổ họng và giữ tinh thần thoáng bằng vận động ngoài trời.',
    },
    domainMitigation: {
      menh_phuc: 'Viết nhật ký xả cảm xúc, duy trì đi bộ buổi sáng đón nắng và trò chuyện với người hiểu mình.',
      quan_di: 'Chia nhỏ mục tiêu theo tuần để nhìn thấy tiến độ cụ thể, tránh tự gây áp lực vô hình.',
      tai_dien_huynh: 'Lập bảng thu chi rõ ràng để loại bỏ cảm giác bất an mơ hồ về tài chính.',
      phu_the: 'Nói thẳng nhu cầu được lắng nghe một cách nhẹ nhàng thay vì chờ bạn đời tự đoán.',
      phu_tu_no: 'Chủ động hỏi thăm người thân thường xuyên hơn để sớm nắm tình hình và yên tâm.',
      tat_ach: 'Giữ ấm cổ họng, tập thở sâu và duy trì nhịp ngủ sớm.',
    },
  },
  'Song Hư': {
    pairName: 'Song Hư',
    polarity: 'hung',
    shortTrigger: 'Song Hư trùng phùng — dễ hụt hẫng vì kỳ vọng chậm khớp thực tế hoặc lời hứa thiếu chứng cứ',
    byGroup: {
      menh_phuc: 'Dễ nản lòng giữa chừng nếu kết quả chưa tới nhanh như kỳ vọng ban đầu.',
      quan_di: 'Kế hoạch dễ gặp khoảng trống nguồn lực hoặc lời hứa đãi ngộ chậm thành hiện thực.',
      tai_dien_huynh: 'Tránh đầu tư theo kỳ vọng ảo hoặc tin vào cam kết miệng chưa có bảo đảm thực tế.',
      phu_the: 'Dễ thất vọng vì đối chiếu thực tế hôn nhân với kỳ vọng quá lý tưởng.',
      phu_tu_no: 'Một vài lời hứa hỗ trợ từ bạn bè hoặc đối tác khó thành hiện thực đúng hạn.',
      tat_ach: 'Cơ thể dễ có cảm giác uể oải, thiếu năng lượng và cần lưu ý răng miệng.',
    },
    domainMitigation: {
      menh_phuc: 'Đo lường tiến bộ bằng những kết quả nhỏ kiểm chứng được hằng tuần.',
      quan_di: 'Luôn kiểm tra năng lực nguồn lực và chốt cam kết công việc trên văn bản cụ thể.',
      tai_dien_huynh: 'Chỉ xuống tiền khi đã kiểm chứng giá trị thực, dòng tiền thật và pháp lý rõ.',
      phu_the: 'Trân trọng nỗ lực đời thường của bạn đời và trao đổi thực tế về mong muốn của cả hai.',
      phu_tu_no: 'Chủ động tự lực phần lõi, coi sự hỗ trợ từ bên ngoài là điểm cộng thay vì lệ thuộc.',
      tat_ach: 'Khám nha khoa định kỳ, ăn uống đủ chất và duy trì tập luyện tăng sức bền.',
    },
  },
  'Song Tuế Phá': {
    pairName: 'Song Tuế Phá',
    polarity: 'hung',
    shortTrigger: 'Song Tuế Phá kích động — tâm lý bất mãn hiện trạng và dễ tranh biện gay gắt',
    byGroup: {
      menh_phuc: 'Dễ khó chịu với những khuôn mẫu bất hợp lý và phản ứng thẳng thừng hơn thường lệ.',
      quan_di: 'Dễ va chạm quan điểm với cấp trên hoặc muốn thay đổi quy trình làm việc đang vận hành.',
      tai_dien_huynh: 'Dễ tốn tiền sửa chữa đồ dùng hỏng hóc hoặc thay đổi kế hoạch tài chính giữa chừng.',
      phu_the: 'Dễ lời qua tiếng lại gay gắt quanh thói quen sinh hoạt hằng ngày.',
      phu_tu_no: 'Dễ tranh cãi quan điểm với bậc lớn tuổi, đồng nghiệp hoặc đối tác.',
      tat_ach: 'Cảnh báo rõ về răng miệng, hàm họng, tiêu hóa và căng thẳng vì bực dọc.',
    },
    domainMitigation: {
      menh_phuc: 'Tập thói quen dừng 10 giây trước khi phản bác và chuyển năng lượng phản biện vào việc cải tiến có ích.',
      quan_di: 'Trình bày đề xuất cải tổ bằng số liệu thuyết phục thay vì chỉ trích trực diện.',
      tai_dien_huynh: 'Chủ động bảo dưỡng đồ đạc, nhà cửa sớm để tránh hỏng lớn tốn kém.',
      phu_the: 'Thống nhất góp ý vào hành vi cụ thể thay vì công kích tính cách của nhau.',
      phu_tu_no: 'Giữ thái độ tôn trọng khi khác góc nhìn, chọn thời điểm bình tĩnh để trao đổi.',
      tat_ach: 'Chăm sóc răng miệng định kỳ và giữ chế độ ăn nhẹ nhàng cho dạ dày.',
    },
  },
  'Song Bạch Hổ': {
    pairName: 'Song Bạch Hổ',
    polarity: 'hung',
    shortTrigger: 'Song Bạch Hổ hội tụ — áp lực thần kinh, thủ tục pháp lý và an toàn sức khỏe tăng cao',
    byGroup: {
      menh_phuc: 'Căng thẳng nội tâm và áp lực trách nhiệm dồn mạnh, dễ phản ứng cứng rắn.',
      quan_di: 'Công việc đòi hỏi tuân thủ pháp lý, quy chuẩn chặt chẽ dưới áp lực tiến độ cao.',
      tai_dien_huynh: 'Cẩn trọng thủ tục pháp lý tài sản – nhà đất và dự phòng khoản chi y tế/sự cố.',
      phu_the: 'Căng thẳng bên ngoài dễ làm bầu không khí gia đình trở nên nghiêm nghị, thiếu mềm mại.',
      phu_tu_no: 'Quan tâm sát sức khỏe cha mẹ và giữ hồ sơ hợp tác với đối tác thật kín kẽ.',
      tat_ach: 'Cảnh báo mạnh về khí huyết, xương khớp, chấn thương khi đi lại và stress thần kinh.',
    },
    domainMitigation: {
      menh_phuc: 'Chủ động giải tỏa căng thẳng thể chất bằng vận động đều đặn và giữ đầu óc mềm dẻo.',
      quan_di: 'Rà soát kỹ hồ sơ pháp lý, quy trình phê duyệt và không ký vội khi chưa đọc hết điều khoản.',
      tai_dien_huynh: 'Minh bạch giấy tờ sở hữu, mua đủ bảo hiểm thiết yếu cho tài sản và sức khỏe.',
      phu_the: 'Chủ động hạ giọng mềm mỏng và chia sẻ áp lực cùng bạn đời thay vì gồng một mình.',
      phu_tu_no: 'Đưa người thân đi khám định kỳ sớm và làm việc với đối tác dựa trên chứng từ rõ ràng.',
      tat_ach: 'Khám sức khỏe tổng quát, đi lại cẩn trọng và có thể hiến máu tình nguyện (nếu đủ điều kiện y tế).',
    },
  },
  'Song Tang Môn': {
    pairName: 'Song Tang Môn',
    polarity: 'hung',
    shortTrigger: 'Song Tang Môn trùng phùng — tăng nỗi lo gia đạo và tâm trạng dễ trầm lắng',
    byGroup: {
      menh_phuc: 'Tâm trạng dễ trầm hơn thường lệ, hay nghĩ nhiều về trách nhiệm gia đình.',
      quan_di: 'Cần giữ động lực làm việc ổn định, tránh để chuyện riêng làm giảm phong độ công sở.',
      tai_dien_huynh: 'Có khoản chi chăm lo cho người thân hoặc chỉnh trang lại không gian sống.',
      phu_the: 'Cần sự đồng hành chia sẻ ấm áp khi hai bên gia đình có việc phải thu vén.',
      phu_tu_no: 'Ưu tiên quan tâm sớm tới sức khỏe cha mẹ, ông bà và bậc lớn tuổi.',
      tat_ach: 'Chú ý đường hô hấp, suy giảm đề kháng và giữ tinh thần sáng sủa.',
    },
    domainMitigation: {
      menh_phuc: 'Giữ không gian sống ngập ánh sáng, tập thể dục buổi sáng và giữ kết nối với người tích cực.',
      quan_di: 'Sắp xếp lịch làm việc vừa sức để còn dư thời gian chăm lo việc nhà.',
      tai_dien_huynh: 'Chuẩn bị sẵn quỹ dự phòng gia đình để chủ động xoay xở khi cần.',
      phu_the: 'Cùng nhau chia sẻ trách nhiệm gia đình hai bên bằng thái độ nhẹ nhàng, thấu hiểu.',
      phu_tu_no: 'Thăm hỏi và sắp lịch kiểm tra sức khỏe định kỳ cho người lớn tuổi từ sớm.',
      tat_ach: 'Giữ ấm cơ thể khi giao mùa, ngủ đủ giấc và tập hít thở ngoài trời.',
    },
  },
  'Song Hồng Loan': {
    pairName: 'Song Hồng Loan',
    polarity: 'cat',
    shortTrigger: 'Song Hồng Loan hội tụ — hỷ sự nhân duyên sáng rõ, tin vui gia đạo và sức hút thẩm mỹ',
    byGroup: {
      menh_phuc: 'Khí sắc rạng rỡ, tâm thế tươi vui và dễ đón sự kiện đáng nhớ trong năm.',
      quan_di: 'Rất thuận cho thương hiệu cá nhân, truyền thông, thiết kế, nghệ thuật và giao tiếp đối ngoại.',
      tai_dien_huynh: 'Dễ có tin vui làm đẹp tổ ấm, mua sắm đồ nội thất đẹp hoặc gia đình có hỷ sự.',
      phu_the: 'Năm cực sáng cho cưới hỏi, đính hôn, đón tin vui con cái hoặc gặp nhân duyên nghiêm túc.',
      phu_tu_no: 'Gia đình rộn ràng tin mừng, khách hàng và bạn bè dành nhiều thiện cảm.',
      tat_ach: 'Tinh thần phấn chấn giúp sắc diện tươi sáng; chú ý giữ nhịp ngủ đều.',
    },
    domainMitigation: {
      menh_phuc: 'Chủ động làm mới hình ảnh bản thân và đón nhận những trải nghiệm văn hóa, nghệ thuật đẹp.',
      quan_di: 'Đẩy mạnh hoạt động đối ngoại, truyền thông sản phẩm hoặc xuất hiện trước công chúng.',
      tai_dien_huynh: 'Chi tiêu nâng cấp không gian sống trong khung ngân sách hợp lý để vừa đẹp vừa bền.',
      phu_the: 'Người độc thân mở lòng qua môi trường uy tín; người có đôi dành thời gian hâm nóng hôn nhân.',
      phu_tu_no: 'Tăng cường gặp gỡ đối tác, khách hàng chất lượng và chia vui cùng gia đình.',
      tat_ach: 'Duy trì chế độ chăm sóc da, khí huyết và nghỉ ngơi đầy đủ.',
    },
  },
  'Song Đào Hoa': {
    pairName: 'Song Đào Hoa',
    polarity: 'bien_dong',
    shortTrigger: 'Song Đào Hoa kích hoạt — sức hút cá nhân tăng mạnh, duyên xã giao rộng nhưng cần giữ ranh giới',
    byGroup: {
      menh_phuc: 'Thu hút sự chú ý tự nhiên, nhiều cảm hứng sáng tạo nhưng dễ phân tâm cảm xúc.',
      quan_di: 'Đắc lực cho bán hàng, đối ngoại, giải trí, truyền thông và mở rộng mạng lưới quen biết.',
      tai_dien_huynh: 'Có thêm cơ hội kiếm tiền từ dịch vụ khách hàng; tránh chi quá đà cho tiệc tùng, giao tế.',
      phu_the: 'Người độc thân rất dễ mở duyên; người có đôi phải giữ ranh giới minh bạch để tránh ghen tuông.',
      phu_tu_no: 'Vòng xã giao đông vui nhưng cần tách bạch rõ tình cảm cá nhân với hợp tác công việc.',
      tat_ach: 'Hạn chế thức khuya giao tế và giữ lối sống sinh hoạt điều độ.',
    },
    domainMitigation: {
      menh_phuc: 'Chuyển hóa sức hút tự nhiên vào học tập sáng tạo và xây dựng uy tín tích cực.',
      quan_di: 'Tận dụng duyên giao tiếp để phát triển khách hàng, thương hiệu và giữ phong thái chuyên nghiệp.',
      tai_dien_huynh: 'Đặt hạn mức chi tiêu giải trí – giao tế hằng tháng rõ ràng.',
      phu_the: 'Minh bạch mọi mối quan hệ xã giao và ưu tiên thời gian riêng chất lượng cho bạn đời.',
      phu_tu_no: 'Giữ chuẩn mực ứng xử rõ ràng với đồng nghiệp, khách hàng khác giới.',
      tat_ach: 'Giữ giấc ngủ đúng giờ và hạn chế chất kích thích trong các buổi tiệc.',
    },
  },
  'Song Kiếp Sát': {
    pairName: 'Song Kiếp Sát',
    polarity: 'hung',
    shortTrigger: 'Song Kiếp Sát trùng phùng — đề phòng sự cố bất ngờ, cạnh tranh gắt và hao hụt ngoài dự tính',
    byGroup: {
      menh_phuc: 'Tránh chủ quan trước tình huống phát sinh gấp; giữ cái đầu lạnh sẽ xử lý gọn.',
      quan_di: 'Cạnh tranh thị trường sắc bén, cần bảo mật thông tin và luôn chuẩn bị phương án dự phòng.',
      tai_dien_huynh: 'Cảnh báo mất tiền do đầu tư rủi ro, đối tác chậm trả hoặc sửa chữa đột xuất trong nhà.',
      phu_the: 'Không để áp lực tài chính hay sự cố bất ngờ làm nóng nảy rạn nứt tình cảm.',
      phu_tu_no: 'Cẩn trọng tín nhiệm với bạn bè/đối tác, không bảo lãnh tài chính hay góp vốn cảm tính.',
      tat_ach: 'Cẩn thận an toàn giao thông, lao động và không lơ là các dấu hiệu sức khỏe cấp tính.',
    },
    domainMitigation: {
      menh_phuc: 'Luôn kiểm tra kỹ phương án B và tránh hành động bốc đồng khi bị thúc ép.',
      quan_di: 'Sao lưu dữ liệu, bảo mật tài liệu công việc và làm rõ mốc thanh toán/bàn giao.',
      tai_dien_huynh: 'Tuyệt đối tránh lướt sóng theo tin đồn, giữ quỹ tiền mặt dự phòng và mua bảo hiểm cần thiết.',
      phu_the: 'Thống nhất nguyên tắc xử lý sự cố bình tĩnh, không đổ lỗi cho nhau.',
      phu_tu_no: 'Ký hợp đồng chặt chẽ về trách nhiệm và giới hạn rủi ro trước khi hợp tác.',
      tat_ach: 'Tuân thủ an toàn di chuyển và thăm khám ngay nếu xuất hiện triệu chứng bất thường.',
    },
  },
  'Song Khôi/Việt': {
    pairName: 'Song Khôi/Việt',
    polarity: 'cat',
    shortTrigger: 'Song Khôi Việt hội tụ — vượng quý nhân trợ lực, thuận thi cử, thăng tiến và tháo gỡ việc khó',
    byGroup: {
      menh_phuc: 'Nhiều cơ duyên gặp người thầy, bậc tiền bối chỉ dẫn giúp mở mang tầm nhìn.',
      quan_di: 'Rất sáng cho thăng tiến, trúng tuyển, nhận dự án lớn hoặc được lãnh đạo đề bạt.',
      tai_dien_huynh: 'Có người uy tín giới thiệu cơ hội tăng thu hoặc hỗ trợ thuận lợi khi giao dịch nhà đất.',
      phu_the: 'Nhận được sự vun vén, ủng hộ từ gia đình và bậc lớn tuổi hai bên.',
      phu_tu_no: 'Cấp trên công tâm nâng đỡ, đối tác có vị thế tin cậy sẵn sàng hợp tác.',
      tat_ach: 'Rất có duyên gặp bác sĩ giỏi hoặc chuyên gia tư vấn dưỡng sinh uy tín.',
    },
    domainMitigation: {
      menh_phuc: 'Chủ động học hỏi, lắng nghe góp ý từ những người đi trước giàu kinh nghiệm.',
      quan_di: 'Mạnh dạn ứng tuyển vị trí cao hơn, thi chứng chỉ hoặc đề xuất kế hoạch lên lãnh đạo.',
      tai_dien_huynh: 'Tham vấn chuyên gia tài chính/pháp lý uy tín trước các quyết định tài sản lớn.',
      phu_the: 'Chủ động kết nối thăm hỏi gia đình hai bên để tăng sự gắn bó ủng hộ.',
      phu_tu_no: 'Duy trì sự cầu thị và uy tín để giữ vững mối quan hệ với quý nhân và cấp trên.',
      tat_ach: 'Chủ động kiểm tra sức khỏe tại cơ sở chuyên khoa uy tín.',
    },
  },
  'Song Xương/Khúc': {
    pairName: 'Song Xương/Khúc',
    polarity: 'cat',
    shortTrigger: 'Song Xương Khúc hội chiếu — vượng học thuật, chứng chỉ, văn bản và sức thuyết phục',
    byGroup: {
      menh_phuc: 'Đầu óc sáng suốt, học nhanh hiểu sâu và giàu cảm hứng sáng tạo tri thức.',
      quan_di: 'Thuận lợi lớn cho thi cử, báo cáo, viết sách/nội dung, đào tạo và đàm phán hợp đồng.',
      tai_dien_huynh: 'Kiếm tiền thuận bằng tri thức và hoàn thiện minh bạch các giấy tờ tài sản, sổ đỏ.',
      phu_the: 'Giao tiếp tinh tế, dễ đồng điệu sâu về suy nghĩ và kế hoạch tương lai.',
      phu_tu_no: 'Con cái học tốt, hồ sơ làm việc với cấp trên/cơ quan suôn sẻ rõ ràng.',
      tat_ach: 'Chú ý chăm sóc mắt và giấc ngủ khi tập trung học tập, nghiên cứu nhiều.',
    },
    domainMitigation: {
      menh_phuc: 'Đầu tư khóa học chuyên sâu hoặc rèn kỹ năng viết – trình bày trong năm.',
      quan_di: 'Hoàn thiện chứng chỉ hành nghề, chuẩn hóa hồ sơ năng lực và mạnh dạn thuyết trình đề án.',
      tai_dien_huynh: 'Rà soát chuẩn hóa hợp đồng tài chính và giấy tờ sở hữu nhà đất.',
      phu_the: 'Dành thời gian chia sẻ sách hay, ý tưởng sống và đối thoại sâu cùng bạn đời.',
      phu_tu_no: 'Trình bày đề xuất với cấp trên và đối tác bằng tài liệu mạch lạc, chuyên nghiệp.',
      tat_ach: 'Áp dụng quy tắc nghỉ mắt định kỳ và thư giãn nhẹ trước giờ ngủ.',
    },
  },
  'Song Kình': {
    pairName: 'Song Kình',
    polarity: 'hung',
    shortTrigger: 'Song Kình xung kích — tăng mạnh tính quyết liệt nhưng dễ va chạm nóng vội',
    byGroup: {
      menh_phuc: 'Nội lực hành động cao nhưng dễ bốc hỏa, khó kiềm chế lời nói thẳng khi bị kích động.',
      quan_di: 'Cạnh tranh quyết liệt, cần tập trung sự sắc bén vào xử lý việc khó thay vì va chạm đồng nghiệp.',
      tai_dien_huynh: 'Dễ chi tiêu hoặc quyết định mua bán nóng vội gây hao hụt; cần rà soát kỹ hợp đồng.',
      phu_the: 'Dễ xảy ra tranh cãi trực diện căng thẳng; cần học cách tạm dừng hạ nhiệt.',
      phu_tu_no: 'Tránh xung đột thẳng thừng với cấp trên, người thân hoặc đối tác.',
      tat_ach: 'Cảnh báo va quẹt giao thông, chấn thương thể thao nhỏ và vật sắc nhọn.',
    },
    domainMitigation: {
      menh_phuc: 'Xả năng lượng dư thừa qua thể thao có kiểm soát và đếm chậm trước khi phản ứng.',
      quan_di: 'Dồn sự quyết đoán vào mục tiêu chuyên môn khó, giữ lời ăn tiếng nói chừng mực.',
      tai_dien_huynh: 'Áp dụng quy tắc chờ 48 giờ trước mọi khoản chi hay giao dịch tài sản lớn.',
      phu_the: 'Không nói lời cắt đứt lúc đang nóng giận; hẹn trao đổi lại khi cả hai đã bình tĩnh.',
      phu_tu_no: 'Dùng quy trình khách quan để giải quyết bất đồng thay vì đối đầu cảm xúc.',
      tat_ach: 'Khởi động kỹ trước khi tập luyện và tuân thủ nghiêm an toàn đi lại, lao động.',
    },
  },
  'Song Đà': {
    pairName: 'Song Đà',
    polarity: 'hung',
    shortTrigger: 'Song Đà dây dưa — tiến độ trì hoãn, thủ tục kéo dài hoặc tâm lý do dự luẩn quẩn',
    byGroup: {
      menh_phuc: 'Dễ chần chừ trước quyết định quan trọng và ôm ấp suy nghĩ cũ lâu nguôi.',
      quan_di: 'Hồ sơ, dự án dễ bị kéo dài khâu duyệt hoặc phải chỉnh sửa nhiều vòng mới xong.',
      tai_dien_huynh: 'Chậm thanh toán công nợ hoặc kéo dài thủ tục giao dịch nhà đất.',
      phu_the: 'Khúc mắc nhỏ dễ bị kéo dài thành im lặng lạnh nhạt nếu không chịu nói rõ.',
      phu_tu_no: 'Công việc phối hợp với đội ngũ hoặc đối tác dễ trễ hạn nếu thiếu đôn đốc.',
      tat_ach: 'Chú ý triệu chứng mỏi mệt, răng miệng hoặc cơ xương khớp kéo dài không dứt.',
    },
    domainMitigation: {
      menh_phuc: 'Đặt hạn chót cụ thể cho từng quyết định và giải quyết dứt điểm việc tồn đọng trước.',
      quan_di: 'Chia dự án thành cột mốc nhỏ kiểm tra tiến độ hằng tuần và chủ động dự phòng thời gian.',
      tai_dien_huynh: 'Không để công nợ dây dưa, siết điều khoản thanh toán rõ ngày giờ.',
      phu_the: 'Giải quyết hiểu lầm trong ngày, không để chiến tranh lạnh kéo dài qua nhiều tuần.',
      phu_tu_no: 'Chốt rõ người phụ trách và hạn bàn giao cho từng đầu việc hợp tác.',
      tat_ach: 'Đi khám dứt điểm các dấu hiệu đau mỏi kéo dài thay vì chịu đựng cho qua.',
    },
  },
  'Song Quan Phù': {
    pairName: 'Song Quan Phù',
    polarity: 'hung',
    shortTrigger: 'Song Quan Phù kích hoạt — đặc biệt lưu tâm quy trình hành chính, chứng từ và thị phi giấy tờ',
    byGroup: {
      menh_phuc: 'Dễ căng thẳng khi đối diện quy định rườm rà hoặc bị cuốn vào tranh luận đúng sai.',
      quan_di: 'Cần giữ hồ sơ công việc, báo cáo và quy trình tuân thủ thật chuẩn chỉnh.',
      tai_dien_huynh: 'Rà soát chặt hóa đơn, thuế phí và hợp đồng mua bán nhà đất tránh sai sót pháp lý.',
      phu_the: 'Tránh tranh cãi lý lẽ căng thẳng hoặc để người ngoài can thiệp vào chuyện riêng.',
      phu_tu_no: 'Mọi thỏa thuận với đối tác, cấp trên cần văn bản rõ ràng để tránh tranh chấp.',
      tat_ach: 'Giải quyết sớm giấy tờ tồn đọng để giảm áp lực đau đầu, mất ngủ.',
    },
    domainMitigation: {
      menh_phuc: 'Giữ thái độ điềm tĩnh, tránh tranh cãi công khai trên mạng xã hội hay nơi đông người.',
      quan_di: 'Lưu trữ đầy đủ biên bản, email xác nhận và tuân thủ đúng quy định tổ chức.',
      tai_dien_huynh: 'Nhờ kiểm tra pháp lý kỹ lưỡng trước khi ký hợp đồng tài chính hoặc bất động sản.',
      phu_the: 'Ưu tiên giải quyết chuyện nhà bằng sự cảm thông thay vì phân định đúng sai lạnh lùng.',
      phu_tu_no: 'Không ký giấy tờ hộ hoặc thỏa thuận miệng thiếu điều khoản bảo vệ.',
      tat_ach: 'Sắp xếp lịch làm việc – nghỉ ngơi khoa học để tránh stress hành chính.',
    },
  },
  'Song Phi Liêm': {
    pairName: 'Song Phi Liêm',
    polarity: 'bien_dong',
    shortTrigger: 'Song Phi Liêm trùng phùng — nhịp sự kiện và tin tức xoay chuyển rất nhanh, dễ gặp tin đồn',
    byGroup: {
      menh_phuc: 'Thông tin xung quanh dồn dập dễ khiến tâm lý xao động nếu thiếu sàng lọc.',
      quan_di: 'Thay đổi kế hoạch công việc diễn ra gấp, cần kiểm chứng tin tức nội bộ trước khi phản hồi.',
      tai_dien_huynh: 'Cơ hội lẫn biến động giá cả đến nhanh; tránh xuống tiền theo tâm lý đám đông.',
      phu_the: 'Đề phòng lời đồn đoán bên ngoài tác động vào niềm tin giữa hai người.',
      phu_tu_no: 'Cẩn trọng lời truyền tai trong vòng bạn bè, đồng nghiệp gây hiểu lầm.',
      tat_ach: 'Giữ nhịp di chuyển và sinh hoạt từ tốn, tránh vội vàng dẫn đến va quẹt nhỏ.',
    },
    domainMitigation: {
      menh_phuc: 'Kiểm chứng thông tin hai chiều và giữ nhịp sinh hoạt bình tĩnh.',
      quan_di: 'Xác nhận lại các thay đổi gấp qua kênh chính thức trước khi triển khai.',
      tai_dien_huynh: 'Bám sát kế hoạch ngân sách đã định, không chạy theo tin nóng đầu cơ.',
      phu_the: 'Trao đổi trực tiếp rõ ràng với bạn đời ngay khi nghe điều khiến mình băn khoăn.',
      phu_tu_no: 'Hạn chế bàn chuyện người khác và truyền đạt thông tin ngắn gọn, chính xác.',
      tat_ach: 'Dành thời gian tĩnh lặng mỗi ngày để hạ tốc độ hệ thần kinh.',
    },
  },
};

export function getAnnualStarInPalaceMeaning(
  annualStarName: string,
  palaceKey: PalaceKey,
): { record: AnnualStarKbRecord | null; meaning: string } {
  const baseName = annualStarName.replace(/\s*\([^)]*\)/g, '').trim();
  const record = ANNUAL_STARS_KB[baseName] ?? null;
  if (!record) return { record: null, meaning: '' };
  const group = getPalaceDomainGroup(palaceKey);
  return { record, meaning: record.byGroup[group] };
}

export function getDoubleStarInPalaceMeaning(
  pairName: string,
  palaceKey: PalaceKey,
): { record: DoubleStarKbRecord | null; meaning: string; mitigation: string } {
  const record = DOUBLE_STARS_KB[pairName] ?? null;
  if (!record) return { record: null, meaning: '', mitigation: '' };
  const group = getPalaceDomainGroup(palaceKey);
  return {
    record,
    meaning: record.byGroup[group],
    mitigation: record.domainMitigation[group],
  };
}

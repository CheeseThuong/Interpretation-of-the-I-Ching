/**
 * Domain-Aware Star Meaning Dictionaries (Especially `STAR_HEALTH_MEANINGS` for Cung Tật Ách)
 * & Clean Sentence-Boundary Truncation Helper.
 *
 * Eliminates the classic "Mệnh personality copy-paste" defect where asking about health
 * at Tật Ách erroneously described Liêm Trinh as "aesthetic sense" or Thiên Phủ as "risk-averse".
 * Every star is explained strictly through the active question's domain lens (`health`,
 * `career`, `finance`, `love_marriage`, `family_property`, `social_travel`, `general_fortune`).
 */

import type { QaTopic } from './questionRouter.js';

export interface StarHealthMeaning {
  starName: string;
  element: string;
  organSystems: string;
  mechanismVi: string;
  brightResilienceVi: string;
  dimCautionVi: string;
  checkupFocus: string;
  role: 'major' | 'malefic' | 'rescue' | 'auxiliary';
}

export const STAR_HEALTH_MEANINGS: Record<string, StarHealthMeaning> = {
  // === 14 CHÍNH TINH TẠI CUNG TẬT ÁCH (Y LÝ NGŨ HÀNH CỔ TRUYỀN) ===
  'Liêm Trinh': {
    starName: 'Liêm Trinh',
    element: 'Âm Hỏa',
    organSystems: 'tim mạch, huyết áp, máu huyết, nóng trong, viêm nhiễm và căng thẳng thần kinh',
    mechanismVi:
      'thuộc hành Hỏa chủ huyết dịch và hỏa khí trong cơ thể; khi vượng thì sức bật tốt nhưng dễ sinh nội nhiệt, tăng nhịp tim, huyết áp dao động hoặc nổi viêm/dị ứng khi làm việc căng thẳng kéo dài',
    brightResilienceVi:
      'ở thế sáng (Miếu/Vượng/Đắc) nên nội lực khá vững, ít thành bệnh mãn tính nặng nếu biết tiết chế hỏa khí và nghỉ ngơi đúng nhịp',
    dimCautionVi:
      'ở thế hãm/bình dễ tích nhiệt lâu ngày, gây mất ngủ, viêm nhiễm lặp lại hoặc áp lực thần kinh dồn nén',
    checkupFocus: 'kiểm tra huyết áp, chỉ số mỡ máu – tim mạch định kỳ và giảm đồ cay nóng/chất kích thích',
    role: 'major',
  },
  'Thiên Phủ': {
    starName: 'Thiên Phủ',
    element: 'Dương Thổ',
    organSystems: 'dạ dày, hệ tiêu hóa, tỳ vị và nền tảng thể lực – khả năng hồi phục',
    mechanismVi:
      'thuộc hành Thổ chủ tỳ vị và là phúc tinh giải ách mạnh; trong sức khỏe báo hiệu hệ tiêu hóa – dạ dày nhạy với giờ giấc ăn uống, đồng thời mang năng lực tự phục hồi và giảm nhẹ bệnh tật rất tốt',
    brightResilienceVi:
      'đắc thế Miếu/Vượng nên đóng vai trò “tấm lá chắn giải ách”, giúp cơ thể có sức đề kháng nền tốt và dễ hồi phục sau mệt mỏi hay bệnh nhẹ',
    dimCautionVi:
      'cần chú ý nếp ăn uống điều độ để tránh đầy hơi, trào ngược dạ dày hoặc tăng cân do chuyển hóa chậm',
    checkupFocus: 'duy trì giờ ăn chuẩn, chăm sóc dạ dày – tiêu hóa và khám tổng quát tỳ vị định kỳ',
    role: 'major',
  },
  'Tử Vi': {
    starName: 'Tử Vi',
    element: 'Âm Thổ',
    organSystems: 'tỳ vị, tiêu hóa, khí huyết trung tiêu và năng lực tự điều hòa giải ách',
    mechanismVi:
      'thuộc hành Thổ, vốn có khả năng chế hóa bệnh nặng thành nhẹ; tuy nhiên dễ gặp vấn đề tiêu hóa, mệt mỏi do gánh vác áp lực tâm lý hoặc đau nhức vùng lưng – cột sống khi làm việc lâu',
    brightResilienceVi: 'ở thế sáng giúp sức đề kháng vững và có duyên gặp đúng phương pháp chăm sóc khi cần',
    dimCautionVi: 'cần tránh tự ôm áp lực kéo dài dẫn đến suy nhược tỳ vị và rối loạn giấc ngủ',
    checkupFocus: 'kiểm tra tiêu hóa, cột sống và cân bằng nhịp làm việc – nghỉ ngơi',
    role: 'major',
  },
  'Thái Dương': {
    starName: 'Thái Dương',
    element: 'Dương Hỏa',
    organSystems: 'mắt – thị lực, huyết áp, đau đầu và hệ thần kinh căng thẳng',
    mechanismVi:
      'chủ dương khí, thị lực và vùng đầu – tuần hoàn não; khi làm việc quá tải dễ gây mỏi mắt, đau đầu căng cơ, huyết áp tăng hoặc suy giảm giấc ngủ sâu',
    brightResilienceVi: 'ở thế sáng thì dương khí dồi dào, thể lực nhanh hồi phục khi được nghỉ đúng giấc',
    dimCautionVi: 'ở thế hãm dễ mỏi mắt, suy giảm thị lực sớm, đau đầu mãn tính hoặc rối loạn huyết áp do thức khuya',
    checkupFocus: 'khám mắt, theo dõi huyết áp và hạn chế màn hình/thức khuya kéo dài',
    role: 'major',
  },
  'Thái Âm': {
    starName: 'Thái Âm',
    element: 'Âm Thủy',
    organSystems: 'nội tiết, thận – tiết niệu, giấc ngủ, khí huyết âm hư và mắt',
    mechanismVi:
      'chủ âm huyết và sự điều hòa nội tiết; khi suy hao dễ biểu hiện qua khó ngủ, mệt mỏi âm thầm, tay chân lạnh, rối loạn nội tiết hoặc suy nhược do lo nghĩ nhiều về đêm',
    brightResilienceVi: 'ở thế sáng giúp cơ thể điều hòa nhịp sinh học êm, dưỡng âm hồi phục tốt',
    dimCautionVi: 'ở thế hãm dễ thiếu ngủ sâu, khô mỏi mắt, mất cân bằng nội tiết hoặc suy nhược thần kinh nhẹ',
    checkupFocus: 'kiểm tra chức năng thận – nội tiết, cải thiện chất lượng giấc ngủ sâu trước 23 giờ',
    role: 'major',
  },
  'Thiên Cơ': {
    starName: 'Thiên Cơ',
    element: 'Âm Mộc',
    organSystems: 'hệ thần kinh, gan mật, giấc ngủ và căng thẳng do suy nghĩ nhiều',
    mechanismVi:
      'chủ hệ thần kinh trung ương và can mộc (gan mật); đầu óc vận hành liên tục khiến đương số dễ mất ngủ, đau đầu căng thẳng, mỏi vai gáy hoặc nóng gan khi quá tải trí óc',
    brightResilienceVi: 'ở thế sáng thì phục hồi tinh thần nhanh khi biết tách khỏi công việc để thư giãn',
    dimCautionVi: 'ở thế hãm dễ rối loạn giấc ngủ, lo âu kéo dài hoặc suy nhược thần kinh',
    checkupFocus: 'kiểm tra men gan – mật, tập thở/đi bộ buổi tối để hạ căng thẳng thần kinh',
    role: 'major',
  },
  'Cự Môn': {
    starName: 'Cự Môn',
    element: 'Âm Thủy',
    organSystems: 'hô hấp – tai mũi họng, tiêu hóa và trạng thái lo âu kéo dài',
    mechanismVi:
      'chủ đường hô hấp trên, miệng họng, dạ dày và tâm lý hay băn khoăn âm thầm; nếu tích tụ lo lắng lâu dễ ảnh hưởng đồng thời tới giấc ngủ và đường tiêu hóa',
    brightResilienceVi: 'ở thế sáng giúp nhận diện sớm triệu chứng và chủ động phòng ngừa tốt',
    dimCautionVi: 'ở thế hãm dễ viêm họng/xoang tái phát, đau dạ dày do stress hoặc suy nghĩ nặng nề',
    checkupFocus: 'chăm sóc tai mũi họng – hô hấp, hệ tiêu hóa và duy trì kênh giải tỏa tâm lý lành mạnh',
    role: 'major',
  },
  'Vũ Khúc': {
    starName: 'Vũ Khúc',
    element: 'Âm Kim',
    organSystems: 'hô hấp – phổi, cơ xương khớp, răng miệng và chấn thương cấp tính/tiểu phẫu',
    mechanismVi:
      'thuộc hành Kim chủ phế (phổi – hô hấp) và kim khí sắc bén; dễ nhạy cảm với bệnh đường hô hấp, đau nhức khớp, vấn đề răng miệng hoặc va quẹt xây xát khi vận động mạnh',
    brightResilienceVi: 'ở thế sáng cho thể lực bền và sức chịu đựng cao khi rèn luyện khoa học',
    dimCautionVi: 'ở thế hãm/bình dễ gặp viêm mũi họng, đau khớp hoặc xây xát nhỏ nếu chủ quan an toàn',
    checkupFocus: 'khám răng miệng, hô hấp và khởi động kỹ trước khi vận động/chơi thể thao',
    role: 'major',
  },
  'Thất Sát': {
    starName: 'Thất Sát',
    element: 'Âm Kim (đới Hỏa)',
    organSystems: 'hô hấp, cơ xương khớp, chấn thương cấp tính và tiểu phẫu/dao kéo',
    mechanismVi:
      'chủ khí cương liệt thuộc Kim; bệnh lý ít khi âm ỉ mà thường phát nhanh, dứt khoát (cấp tính), dễ liên quan tới hô hấp, gân xương, tai nạn va chạm nhẹ hoặc can thiệp ngoại khoa/tiểu phẫu',
    brightResilienceVi: 'ở thế sáng thì sức chống chịu tốt, nếu gặp sự cố nhỏ cũng vượt qua nhanh gọn',
    dimCautionVi: 'ở thế hãm cần đặc biệt chú ý an toàn giao thông, lao động và tránh gắng sức đột ngột',
    checkupFocus: 'kiểm tra hô hấp, cơ xương khớp và đặt kỷ luật an toàn khi di chuyển/vận động',
    role: 'major',
  },
  'Tham Lang': {
    starName: 'Tham Lang',
    element: 'Dương Mộc (đới Thủy)',
    organSystems: 'gan thận, huyết dịch, nội tiết và chuyển hóa do sinh hoạt thất thường',
    mechanismVi:
      'chủ can thận và nhịp sinh hoạt hưởng thụ; sức khỏe chịu ảnh hưởng trực tiếp từ thói quen ăn uống, rượu bia, thức khuya và cân bằng nội tiết – chức năng gan thận',
    brightResilienceVi: 'ở thế sáng thì sức sống dẻo dai, chỉ cần tiết chế tiệc tùng và thức khuya sẽ rất khỏe',
    dimCautionVi: 'ở thế hãm dễ suy giảm chức năng gan thận, nóng trong hoặc rối loạn chuyển hóa',
    checkupFocus: 'kiểm tra định kỳ gan, thận, đường huyết và tiết chế đồ uống có cồn/thức khuya',
    role: 'major',
  },
  'Thiên Đồng': {
    starName: 'Thiên Đồng',
    element: 'Dương Thủy',
    organSystems: 'tiêu hóa, khớp, chuyển hóa/tích nước và tai – tiết niệu',
    mechanismVi:
      'vốn là phúc tinh lành tính nên ít bệnh hiểm nghèo; chủ yếu dễ gặp vấn đề chuyển hóa, đầy bụng, phù nhẹ/tích nước, đau mỏi khớp hoặc tăng cân khi ít vận động',
    brightResilienceVi: 'ở thế sáng giúp tinh thần thư thái, khả năng tự chữa lành và giải ách khá tốt',
    dimCautionVi: 'dễ uể oải, đau khớp nhẹ hoặc rối loạn chuyển hóa nếu lối sống thiếu vận động',
    checkupFocus: 'duy trì vận động thể chất đều, kiểm soát cân nặng và chỉ số đường/mỡ máu',
    role: 'major',
  },
  'Thiên Tướng': {
    starName: 'Thiên Tướng',
    element: 'Dương Thủy',
    organSystems: 'da liễu, hệ tiết niệu – thận và vùng mặt/răng miệng',
    mechanismVi:
      'chủ thủy khí điều hòa và biểu bì da; dễ nhạy cảm với dị ứng da, viêm nhiễm nhẹ vùng mặt/răng miệng hoặc đường tiết niệu khi uống ít nước hay căng thẳng',
    brightResilienceVi: 'ở thế sáng thì thể chất cân đối, bệnh nhẹ và dễ điều trị ổn định',
    dimCautionVi: 'cần giữ vệ sinh da liễu, uống đủ nước và tránh làm việc quá sức',
    checkupFocus: 'kiểm tra chức năng thận – tiết niệu, nha khoa và chăm sóc da liễu',
    role: 'major',
  },
  'Thiên Lương': {
    starName: 'Thiên Lương',
    element: 'Dương Thổ',
    organSystems: 'phúc tinh ấm giải bệnh, tiêu hóa – tỳ vị và năng lực gặp đúng thầy/hướng chăm sóc',
    mechanismVi:
      'là Ấm tinh giải ách bậc nhất tại Tật Ách; dù có thể gặp các triệu chứng vặt về tỳ vị, khí huyết hay mệt mỏi tuổi tác nhưng thường phát hiện kịp thời và gặp đúng hướng chăm sóc/điều trị',
    brightResilienceVi: 'ở thế sáng thì lực giải ách cực mạnh, biến bệnh nặng thành nhẹ và phục hồi bền bỉ',
    dimCautionVi: 'dễ hay lo nghĩ cho người khác dẫn tới mệt tỳ vị, cần giữ tâm nhẹ nhàng',
    checkupFocus: 'khám sức khỏe tổng quát định kỳ để tận dụng thế phát hiện sớm của Thiên Lương',
    role: 'rescue',
  },
  'Phá Quân': {
    starName: 'Phá Quân',
    element: 'Âm Thủy',
    organSystems: 'biến động thể lực nhanh, hao sức đột ngột, răng miệng – da liễu và tiêu hao khí huyết',
    mechanismVi:
      'chủ hao tán và biến chuyển đột ngột; thể lực dễ lên xuống nhanh theo nhịp công việc, nếu dồn sức quá mạnh dễ kiệt sức đột ngột hoặc phát sinh viêm nhiễm/tiểu phẫu ngoài dự kiến',
    brightResilienceVi: 'ở thế sáng thì khả năng tái tạo năng lượng nhanh sau mỗi giai đoạn bận rộn',
    dimCautionVi: 'ở thế hãm dễ suy nhược nhanh, đau nhức hoặc phát sinh sự cố sức khỏe bất ngờ khi quá sức',
    checkupFocus: 'chia nhỏ lịch nghỉ phục hồi, khám răng miệng/huyết học và không làm việc kiệt sức',
    role: 'major',
  },

  // === SÁT TINH & BẠI TINH TẠI CUNG TẬT ÁCH (CẢNH BÁO THẲNG MẶT NẶNG) ===
  'Kình Dương': {
    starName: 'Kình Dương',
    element: 'Dương Kim',
    organSystems: 'tai nạn giao thông va đập mạnh, chấn thương đổ máu, gãy xương và phẫu thuật cấp cứu',
    mechanismVi:
      'mang sát khí hành Kim cực sắc (Dương Nhẫn), chủ tai nạn đột ngột, thương tích đổ máu, gãy xương, dao kéo phẫu thuật khẩn hoặc viêm cấp tính tiến triển rất nhanh',
    brightResilienceVi: 'đắc địa tại Tứ Mộ có cứu giải giúp chịu đau tốt hơn, nhưng vẫn không được chủ quan an toàn',
    dimCautionVi: 'hãm địa hoặc hội Thiên Hình – Bạch Hổ – Kiếp Sát làm tăng vọt nguy cơ tai nạn nặng, phẫu thuật cấp cứu và thương tổn đe dọa thân thể',
    checkupFocus: 'tuyệt đối tuân thủ an toàn giao thông/máy móc sắc nhọn, tránh xô xát và kiểm tra y khoa sớm ngay khi có triệu chứng cấp',
    role: 'malefic',
  },
  'Đà La': {
    starName: 'Đà La',
    element: 'Âm Kim',
    organSystems: 'bệnh mạn tính kéo dài, u cục khó dứt, cột sống – xương khớp và tai nạn vấp ngã nặng',
    mechanismVi:
      'mang sát khí âm ỉ kéo dài; dễ khiến bệnh nền tiến triển âm thầm thành mạn tính, u cục/viêm tái phát hoặc chấn thương gãy xương do chủ quan lâu ngày',
    brightResilienceVi: 'đắc địa có phúc tinh giúp chịu khó theo phác đồ điều trị dài hạn',
    dimCautionVi: 'hãm địa hội Hóa Kỵ – Bệnh Phù dễ chuyển biến phức tạp, điều trị dây dưa tốn kém nếu trì hoãn đi khám',
    checkupFocus: 'không trì hoãn quá 2 tuần khi có triệu chứng bất thường, tầm soát u cục và xương khớp định kỳ',
    role: 'malefic',
  },
  'Hỏa Tinh': {
    starName: 'Hỏa Tinh',
    element: 'Dương Hỏa',
    organSystems: 'bạo bệnh cấp tính tim mạch, tăng huyết áp đột ngột, đột quỵ, cháy nổ và bỏng nặng',
    mechanismVi:
      'chủ bộc phát cực nhanh: dễ gây bạo bệnh cấp tính (tim mạch, huyết áp vọt cao, viêm cấp nặng) hoặc tai nạn cháy nổ, điện giật, bỏng nhiệt',
    brightResilienceVi: 'có cứu giải mạnh giúp nhận diện dấu hiệu sớm để cấp cứu kịp thời',
    dimCautionVi: 'hãm địa hội Linh Tinh – Hóa Kỵ – Liêm/Sát hãm cảnh báo rủi ro cao về tai biến đột ngột hoặc tai nạn lửa điện',
    checkupFocus: 'tầm soát tim mạch – huyết áp định kỳ, kiểm soát tuyệt đối an toàn điện/gas và không làm việc kiệt sức',
    role: 'malefic',
  },
  'Linh Tinh': {
    starName: 'Linh Tinh',
    element: 'Âm Hỏa',
    organSystems: 'đột phát tim mạch, suy nhược thần kinh nặng, sốc tâm lý và sự cố điện nhiệt bất ngờ',
    mechanismVi:
      'chủ hỏa khí ngấm ngầm rồi nổ bất ngờ: dễ gây rối loạn nhịp tim, mất ngủ kiệt sức, khủng hoảng thần kinh hoặc sự cố bỏng/điện bất ngờ',
    brightResilienceVi: 'khi có Thiên Giải/Thiên Phủ Miếu cứu giải thì giảm nguy cơ bùng phát nặng',
    dimCautionVi: 'hãm địa gặp Không Kiếp – Hóa Kỵ dễ phát sinh khủng hoảng thể chất/tinh thần đột ngột khó lường',
    checkupFocus: 'theo dõi tim mạch – thần kinh sát sao, kiểm tra an toàn thiết bị điện và tuyệt đối không nén stress kéo dài',
    role: 'malefic',
  },
  'Địa Không': {
    starName: 'Địa Không',
    element: 'Âm Hỏa',
    organSystems: 'suy sụp thể lực đột ngột, rối loạn tuần hoàn/thần kinh nặng và biến cố sức khỏe bất ngờ',
    mechanismVi:
      'chủ sự sụp đổ đột ngột về khí huyết và sức đề kháng; dễ phát sinh bệnh bất thường khó chẩn đoán, tụt huyết áp/ngất xỉu hoặc tai họa bất ngờ từ trên trời rơi xuống',
    brightResilienceVi: 'đắc địa Tứ Sinh có phúc tinh mới kìm bớt độ sốc đột ngột',
    dimCautionVi: 'hãm địa hội Địa Kiếp – Hóa Kỵ trên đất Tuyệt/Tử cảnh báo nguy cơ tai biến hoặc kiệt quệ đột xuất rất nặng',
    checkupFocus: 'khám tầm soát chuyên sâu định kỳ 6 tháng/lần, giữ nhịp sinh học kỷ luật và tuyệt đối tránh lao lực kiệt sức',
    role: 'malefic',
  },
  'Địa Kiếp': {
    starName: 'Địa Kiếp',
    element: 'Dương Hỏa',
    organSystems: 'tai nạn bất ngờ gây thương tích nặng, suy kiệt cấp tính và sự cố hô hấp/tim mạch đột xuất',
    mechanismVi:
      'chủ tai biến cướp đoạt sức khỏe đột ngột: rất dễ gặp tai nạn giao thông/lao động bất ngờ, đột phát hô hấp – tuần hoàn hoặc kiệt sức phải nhập viện khẩn',
    brightResilienceVi: 'chỉ dịu xuống khi đắc địa và có phúc tinh Miếu sáng chế hóa trực tiếp',
    dimCautionVi: 'hãm địa hội Địa Không – Kình Đà – Hóa Kỵ là cảnh báo đỏ về tai họa thân thể khó lường',
    checkupFocus: 'mua bảo hiểm sức khỏe/tai nạn đầy đủ, khám tổng quát 6 tháng/lần và tuân thủ kỷ luật an toàn tuyệt đối',
    role: 'malefic',
  },
  'Hóa Kỵ': {
    starName: 'Hóa Kỵ',
    element: 'Thủy',
    organSystems: 'biến chứng bệnh lý phức tạp, chẩn đoán dễ sót, u uất nặng và rủi ro tai họa khi trùng Song Kỵ',
    mechanismVi:
      'tạo bế tắc khí huyết và dễ gây biến chứng bất ngờ hoặc chẩn đoán nhầm giai đoạn đầu; khi gặp Song Kỵ/Tam Kỵ cùng sát tinh làm rủi ro bệnh nặng hoặc tai nạn tăng vọt',
    brightResilienceVi: 'khi có Hóa Khoa/Thiên Phủ Miếu cứu giải sẽ gặp đúng thầy đúng thuốc kịp lúc',
    dimCautionVi: 'hãm địa hội Sát tinh dễ khiến bệnh âm ỉ chuyển nặng đột xuất hoặc vướng biến chứng phẫu thuật',
    checkupFocus: 'khám đối chiếu tại bệnh viện tuyến chuyên khoa uy tín, không tự ý dùng thuốc hay chủ quan bỏ khám',
    role: 'malefic',
  },
  'Thiên Hình': {
    starName: 'Thiên Hình',
    element: 'Hỏa',
    organSystems: 'dao kéo phẫu thuật lớn, chấn thương cắt rách/gãy xương và tai nạn kim khí nặng',
    mechanismVi:
      'hình sát tinh chủ dao kéo phẫu thuật, tai nạn chảy máu, gãy xương hoặc can thiệp ngoại khoa khẩn cấp khi hội Kình Dương – Bạch Hổ',
    brightResilienceVi: 'đắc địa có phúc tinh có thể ứng tượng nhẹ hơn qua thủ thuật chủ động',
    dimCautionVi: 'hãm địa hội Kình Dương – Bạch Hổ – Kiếp Sát cảnh báo đỏ về tai nạn đổ máu và phẫu thuật khẩn',
    checkupFocus: 'giữ an toàn tuyệt đối khi lái xe/vận hành máy móc và xử lý sớm các bệnh ngoại khoa trước khi biến chứng',
    role: 'malefic',
  },
  'Bạch Hổ': {
    starName: 'Bạch Hổ',
    element: 'Kim',
    organSystems: 'tai nạn đổ máu (huyết quang), gãy xương, bệnh máu huyết và biến cố thân thể nặng',
    mechanismVi:
      'chủ huyết quang (chảy máu), tai nạn giao thông nặng, phẫu thuật và rối loạn máu huyết – xương khớp; đặc biệt nguy hiểm khi trùng Lưu Bạch Hổ (Song Hổ) hoặc gặp Kình Dương – Thiên Hình',
    brightResilienceVi: 'khi có Thiên Giải/Thiên Lương Miếu giúp hóa nặng thành nhẹ',
    dimCautionVi: 'hãm địa hội Tang Môn – Kình Hình – Kiếp Sát là tín hiệu cảnh báo đỏ về tai nạn nghiêm trọng ảnh hưởng an toàn tính mạng',
    checkupFocus: 'xét nghiệm huyết học định kỳ, tuyệt đối tránh lái xe ẩu/đi đêm đường xa và tránh hoạt động va chạm mạnh',
    role: 'malefic',
  },
  'Kiếp Sát': {
    starName: 'Kiếp Sát',
    element: 'Hỏa',
    organSystems: 'tai nạn bất ngờ ngoài đường, bị tấn công/va chạm đột ngột và tổn thương cấp tính',
    mechanismVi:
      'sát tinh chủ tai biến bất ngờ không báo trước: dễ gặp tai nạn giao thông đột ngột, bị cướp giật/tấn công hoặc chấn thương cấp tính khi di chuyển',
    brightResilienceVi: 'chỉ giảm nhẹ khi có phúc tinh lớn tọa thủ trực tiếp che chở',
    dimCautionVi: 'hội Lưu Hà – Kình Dương – Bạch Hổ cảnh báo rủi ro đặc biệt cao về an toàn thân thể và di chuyển xa',
    checkupFocus: 'tránh đi đêm nơi vắng vẻ, tuân thủ an toàn giao thông tuyệt đối và không đến khu vực nguy hiểm',
    role: 'malefic',
  },
  'Lưu Hà': {
    starName: 'Lưu Hà',
    element: 'Thủy',
    organSystems: 'tai nạn sông nước/đuối nước, đường trơn trượt và biến chứng xuất huyết/sản khoa',
    mechanismVi:
      'chủ thủy nạn (sông nước, lũ lụt, đường ngập trơn trượt) và nguy cơ xuất huyết cấp tính hoặc biến chứng sản khoa',
    brightResilienceVi: 'cần chủ động tránh hoàn toàn môi trường thủy đạo nguy hiểm',
    dimCautionVi: 'hội Kiếp Sát – Kình Dương – Bạch Hổ – Hóa Kỵ cảnh báo nguy cơ tai nạn sông nước hoặc xuất huyết nghiêm trọng',
    checkupFocus: 'tuyệt đối tránh bơi nơi nước sâu/biển động, lái xe cực kỳ cẩn thận khi mưa bão và theo dõi y khoa sát sao nếu có nguy cơ xuất huyết',
    role: 'malefic',
  },
  'Tang Môn': {
    starName: 'Tang Môn',
    element: 'Mộc',
    organSystems: 'suy sụp tinh thần, suy giảm miễn dịch, hô hấp và biến cố sức khỏe nặng trong gia đình',
    mechanismVi:
      'chủ hao kiệt sinh khí do sốc tâm lý, tang chế hoặc bệnh mạn tính chuyển nặng khi gặp Song Tang Hổ',
    brightResilienceVi: 'có phúc tinh giải ách giúp ổn định tâm lý nhanh hơn',
    dimCautionVi: 'hãm địa gặp Bạch Hổ – Bệnh Phù – Hóa Kỵ cảnh báo suy sụp thể chất/tinh thần nặng hoặc biến cố sức khỏe trưởng bối',
    checkupFocus: 'tầm soát sức khỏe định kỳ cho bản thân và cha mẹ lớn tuổi, không để trầm uất kéo dài',
    role: 'malefic',
  },
  'Bệnh Phù': {
    starName: 'Bệnh Phù',
    element: 'Thổ',
    organSystems: 'bệnh nền kéo dài, suy giảm miễn dịch và nguy cơ nhập viện khi hội sát tinh trên đất Bệnh/Tử/Tuyệt',
    mechanismVi:
      'chủ suy yếu đề kháng, bệnh nền dai dẳng dễ chuyển nặng đột xuất khi hội Sát tinh trên đất Bệnh/Tử/Tuyệt',
    brightResilienceVi: 'cải thiện nhanh khi duy trì thể thao nhẹ và bổ sung dinh dưỡng đủ chất',
    dimCautionVi: 'dễ xuống sức nhanh trong giai đoạn chuyển mùa hoặc quá tải công việc',
    checkupFocus: 'tăng cường sức đề kháng, tiêm phòng theo mùa và ngủ đủ giấc',
    role: 'malefic',
  },
  'Tử Phù': {
    starName: 'Tử Phù',
    element: 'Hỏa',
    organSystems: 'suy giảm sinh khí, mệt mỏi tinh thần và dễ chán nản khi thiếu vận động',
    mechanismVi:
      'phản ánh tình trạng hao hụt năng lượng tinh thần hoặc cảm giác nặng nề kéo dài nếu ở trong môi trường bí bách, ít ánh sáng và ít vận động',
    brightResilienceVi: 'hồi sinh khí nhanh nhờ sinh hoạt ngoài trời và giữ môi trường sống thoáng sáng',
    dimCautionVi: 'dễ uể oải kéo dài nếu bỏ bê nhịp nghỉ ngơi và giải trí lành mạnh',
    checkupFocus: 'tăng thời gian vận động ngoài trời, hít thở sâu và giữ tinh thần tích cực',
    role: 'malefic',
  },
  'Quan Phủ': {
    starName: 'Quan Phủ',
    element: 'Hỏa',
    organSystems: 'căng thẳng thần kinh do áp lực công việc – trách nhiệm và nóng trong',
    mechanismVi:
      'cho thấy nguồn gốc gây hao sức thường đến từ áp lực công việc, tranh luận căng thẳng hoặc ôm nhiều trách nhiệm khiến thần kinh khó thả lỏng',
    brightResilienceVi: 'khi biết tách bạch giờ làm và giờ nghỉ, thể lực ổn định rất nhanh',
    dimCautionVi: 'dễ đau đầu, tăng áp lực máu hoặc khó ngủ sau những ngày tranh luận căng thẳng',
    checkupFocus: 'giảm căng thẳng công việc trước khi ngủ và theo dõi huyết áp định kỳ',
    role: 'malefic',
  },
  'Quan Phù': {
    starName: 'Quan Phù',
    element: 'Hỏa',
    organSystems: 'stress tâm lý, áp lực tranh cãi và mệt mỏi thần kinh',
    mechanismVi:
      'dễ phát sinh mệt mỏi tinh thần khi vướng rắc rối thủ tục hoặc căng thẳng giao tiếp, ảnh hưởng gián tiếp đến giấc ngủ và huyết áp',
    brightResilienceVi: 'giữ hồ sơ công việc minh bạch giúp giảm hẳn stress nền',
    dimCautionVi: 'tránh mang lo âu công việc vào giấc ngủ',
    checkupFocus: 'ưu tiên thư giãn thần kinh và duy trì lịch sinh hoạt ổn định',
    role: 'malefic',
  },
  'Thiên Khốc': {
    starName: 'Thiên Khốc',
    element: 'Kim',
    organSystems: 'hô hấp trên, tâm lý nhạy cảm và dễ nặng lòng âm thầm',
    mechanismVi:
      'tác động nhiều lên tầng cảm xúc buồn lo thầm kín và hệ hô hấp/xoang khi gặp thời tiết thay đổi hoặc chuyện trái ý',
    brightResilienceVi: 'cởi mở chia sẻ giúp tinh thần nhẹ nhõm rõ rệt',
    dimCautionVi: 'dễ suy tư ban đêm làm giảm chất lượng giấc ngủ',
    checkupFocus: 'chăm sóc đường hô hấp và tìm kênh chia sẻ cảm xúc lành mạnh',
    role: 'malefic',
  },
  'Thiên Hư': {
    starName: 'Thiên Hư',
    element: 'Thủy',
    organSystems: 'hư nhược khí huyết, răng miệng và tâm lý lo xa gây hao sức',
    mechanismVi:
      'biểu thị trạng thái dễ thấy hụt hơi, thiếu sức bền hoặc lo lắng trước những việc chưa xảy ra làm cơ thể mệt thêm',
    brightResilienceVi: 'bổ sung dinh dưỡng đều và tập sức bền giúp cải thiện rõ',
    dimCautionVi: 'cần tránh tự hù dọa mình khi có triệu chứng nhẹ, nên đi kiểm tra thực tế',
    checkupFocus: 'kiểm tra tổng quát định kỳ để yên tâm bằng số liệu thực tế',
    role: 'malefic',
  },

  // === PHÚC THIỆN TINH & PHỤ TINH GIẢI ÁCH TẠI CUNG TẬT ÁCH ===
  'Hồng Loan': {
    starName: 'Hồng Loan',
    element: 'Âm Thủy',
    organSystems: 'huyết dịch, tuần hoàn máu, nội tiết và sắc diện cơ thể',
    mechanismVi:
      'trong cung Tật Ách chủ về máu huyết, hệ tuần hoàn – nội tiết và yếu tố tâm lý – cảm xúc; nhắc nhở chú ý dưỡng huyết, điều hòa nội tiết và giữ cảm xúc cân bằng',
    brightResilienceVi: 'giúp khí sắc tươi tắn khi ngủ đủ và ăn uống thanh đạm',
    dimCautionVi: 'khi hội sát tinh (như Kình Dương/Liêm Trinh) dễ nhạy cảm về máu huyết, nóng trong hoặc nội tiết',
    checkupFocus: 'kiểm tra công thức máu, nội tiết định kỳ và dưỡng ẩm/giải nhiệt cơ thể',
    role: 'auxiliary',
  },
  'Thiên Riêu': {
    starName: 'Thiên Riêu',
    element: 'Âm Thủy',
    organSystems: 'nội tiết, tiết niệu, dị ứng và nhịp ngủ nghỉ thất thường',
    mechanismVi:
      'nhạy cảm về nội tiết, thận – tiết niệu hoặc dị ứng/nhiễm khuẩn nhẹ khi sinh hoạt thiếu điều độ',
    brightResilienceVi: 'ổn định tốt khi giữ lối sống lành mạnh và ngủ đúng giờ',
    dimCautionVi: 'tránh dùng thuốc hoặc thực phẩm chức năng tùy tiện',
    checkupFocus: 'kiểm tra nội tiết, tiết niệu và giữ thói quen sinh hoạt sạch lành',
    role: 'auxiliary',
  },
  'Nguyệt Đức': {
    starName: 'Nguyệt Đức',
    element: 'Hỏa',
    organSystems: 'phúc tinh giải ách — giảm nhẹ độ nặng triệu chứng và tăng duyên gặp thầy/thuốc tốt',
    mechanismVi:
      'là cát tinh giải ách hiền hòa giúp làm dịu xung động của sát tinh tại Tật Ách, tăng khả năng phát hiện sớm và hồi phục êm thấm',
    brightResilienceVi: 'phát huy lực bảo hộ rõ rệt khi đương số chủ động chăm sóc sức khỏe sớm',
    dimCautionVi: 'vẫn cần duy trì thói quen khám định kỳ chứ không chủ quan',
    checkupFocus: 'duy trì lịch kiểm tra sức khỏe chủ động hằng năm',
    role: 'rescue',
  },
  'Thiên Đức': {
    starName: 'Thiên Đức',
    element: 'Hỏa',
    organSystems: 'phúc tinh giải ách — hỗ trợ hóa giải bệnh nhẹ và ổn định tinh thần',
    mechanismVi:
      'giúp làm mềm áp lực sát tinh, mang lại sự bình tĩnh và thuận lợi gặp đúng hướng chăm sóc y tế khi cần',
    brightResilienceVi: 'tạo nền tảng phục hồi êm và ít biến chứng phức tạp',
    dimCautionVi: 'không bỏ qua kỷ luật nghỉ ngơi hằng ngày',
    checkupFocus: 'duy trì nếp sống lành mạnh và khám định kỳ',
    role: 'rescue',
  },
  'Thiên Giải': {
    starName: 'Thiên Giải',
    element: 'Hỏa',
    organSystems: 'phúc tinh giải bệnh — chuyển nặng thành nhẹ và hỗ trợ phát hiện sớm',
    mechanismVi:
      'đóng vai trò cát tinh giải ách trực diện, giúp giảm cường độ biến cố sức khỏe và tăng duyên gặp đúng bác sĩ/phương pháp phù hợp',
    brightResilienceVi: 'rất cát cho phục hồi thể lực sau mệt mỏi hoặc điều trị',
    dimCautionVi: 'cần chủ động đi khám ngay khi có dấu hiệu sớm',
    checkupFocus: 'khám sức khỏe tổng quát định kỳ để phát huy lực giải ách',
    role: 'rescue',
  },
  'Địa Giải': {
    starName: 'Địa Giải',
    element: 'Thổ',
    organSystems: 'phúc tinh giải ách — giảm hao tổn thể lực và hỗ trợ hồi phục thực tế',
    mechanismVi:
      'giúp giảm nhẹ tác động thực tế của sát tinh/sự cố sức khỏe, mang lại sự hỗ trợ kịp thời từ gia đình hoặc chuyên môn',
    brightResilienceVi: 'tăng tốc độ hồi phục nền tảng thể lực',
    dimCautionVi: 'không nên chủ quan bỏ qua chế độ nghỉ dưỡng',
    checkupFocus: 'xây dựng thói quen nghỉ dưỡng và vận động bền bỉ',
    role: 'rescue',
  },
  'Giải Thần': {
    starName: 'Giải Thần',
    element: 'Mộc',
    organSystems: 'cát tinh hóa giải nút thắt sức khỏe và giải tỏa lo âu tinh thần',
    mechanismVi:
      'giúp tháo gỡ dần các triệu chứng kéo dài và làm dịu tâm lý lo lắng khi chăm sóc sức khỏe',
    brightResilienceVi: 'hỗ trợ hồi phục tốt cả thể chất lẫn tinh thần',
    dimCautionVi: 'cần kiên trì theo đủ liệu trình chăm sóc',
    checkupFocus: 'kết hợp kiểm tra thể chất với thư giãn tinh thần',
    role: 'rescue',
  },
  'Thiên Y': {
    starName: 'Thiên Y',
    element: 'Thủy',
    organSystems: 'sao chủ y dược – dưỡng sinh, rất có duyên với phòng bệnh và chăm sóc sức khỏe khoa học',
    mechanismVi:
      'tăng sự nhạy bén trong dưỡng sinh, biết lắng nghe cơ thể và dễ gặp đúng thầy thuốc, phương pháp chăm sóc phù hợp',
    brightResilienceVi: 'rất thuận lợi cho việc xây dựng chế độ dinh dưỡng và phục hồi sức khỏe',
    dimCautionVi: 'tránh tự ý chẩn đoán thay bác sĩ chuyên khoa',
    checkupFocus: 'ứng dụng thói quen dưỡng sinh khoa học và kiểm tra sức khỏe định kỳ',
    role: 'rescue',
  },
  'Tam Thai': {
    starName: 'Tam Thai',
    element: 'Thổ',
    organSystems: 'sao nâng đỡ độ bền nền tảng và sự ổn định nhịp phục hồi',
    mechanismVi:
      'bổ trợ tính ổn định cho nền thể chất, giúp cơ thể giữ nhịp cân bằng tốt khi sinh hoạt có kỷ luật',
    brightResilienceVi: 'củng cố thêm nền tảng giải ách của chính tinh hành Thổ như Thiên Phủ',
    dimCautionVi: 'duy trì nếp sinh hoạt đều đặn hằng ngày',
    checkupFocus: 'giữ nhịp sinh học ổn định ăn – ngủ – vận động đúng giờ',
    role: 'auxiliary',
  },
  'Bát Tọa': {
    starName: 'Bát Tọa',
    element: 'Thổ',
    organSystems: 'sao củng cố sự điềm tĩnh nội tâm và sức bền phục hồi',
    mechanismVi:
      'giúp ổn định tinh thần, hạn chế phản ứng căng thẳng thái quá trước biến động bên ngoài',
    brightResilienceVi: 'tạo sức bền tốt cho hệ thần kinh và tỳ vị',
    dimCautionVi: 'tránh ngồi một chỗ quá lâu, cần vận động giãn cơ đều',
    checkupFocus: 'vận động nhẹ hằng ngày để tránh trì trệ tuần hoàn',
    role: 'auxiliary',
  },
  'Hóa Khoa': {
    starName: 'Hóa Khoa',
    element: 'Mộc',
    organSystems: 'đệ nhất giải tinh — hóa giải bệnh nặng thành nhẹ, dễ gặp bác sĩ giỏi',
    mechanismVi:
      'là ngôi sao giải ách hàng đầu trong Tử Vi, giúp nhận thức đúng cách chăm sóc khoa học và dễ gặp quý nhân y tế khi cần',
    brightResilienceVi: 'bảo hộ rất mạnh cho sức khỏe và phục hồi tinh thần',
    dimCautionVi: 'vẫn cần kiểm tra định kỳ đúng hẹn',
    checkupFocus: 'chủ động phòng bệnh bằng kiến thức y khoa chuẩn xác',
    role: 'rescue',
  },
};

/* ============================================================================
   DOMAIN-SPECIFIC MEANINGS FOR THE OTHER 6 TOPICS (NON-MỆNH PERSONALITY LENS)
============================================================================ */

type NonHealthTopic = Exclude<QaTopic, 'health'>;

const MAJOR_STAR_BY_TOPIC: Record<NonHealthTopic, Record<string, string>> = {
  career: {
    'Tử Vi': 'vị thế điều phối tổng thể, quản trị quy mô và vai trò dẫn dắt tổ chức có chuẩn mực',
    'Thiên Cơ': 'năng lực hoạch định chiến lược, phân tích hệ thống, công nghệ và xoay xở bài toán phức tạp',
    'Thái Dương': 'uy tín công khai, vai trò đối ngoại, truyền thông, đào tạo hoặc đứng mũi chịu sào dẫn đội nhóm',
    'Vũ Khúc': 'kỷ luật thực thi cao, chuyên môn tài chính – kỹ thuật – vận hành ra kết quả đo lường được',
    'Thiên Đồng': 'môi trường nghề nghiệp nhân văn, dịch vụ – giáo dục – sáng tạo, phát triển bền qua hòa khí',
    'Liêm Trinh': 'năng lực quản trị quy chuẩn, pháp chế, kiểm soát nội bộ hoặc điều hành dự án áp lực cao',
    'Thiên Phủ': 'tư chất quản trị tài sản, ngân hàng, vận hành ổn định và bảo toàn nguồn lực tổ chức',
    'Thái Âm': 'chuyên môn nghiên cứu, tài chính dài hạn, bất động sản, thiết kế hoặc công việc đòi hỏi độ tinh tế cao',
    'Tham Lang': 'khả năng mở rộng thị trường, kinh doanh – thương mại, ngoại giao và kết nối đối tác đa ngành',
    'Cự Môn': 'lợi thế tranh biện, tư vấn, luật pháp, nghiên cứu chuyên sâu và truyền đạt có trọng lượng',
    'Thiên Tướng': 'vai trò điều phối trung tâm, giữ chữ tín, quản lý đối tác chiến lược và cân bằng các bên',
    'Thiên Lương': 'tư chất cố vấn, giám sát – thanh tra, giáo dục, y dược và xử lý khủng hoảng bình tĩnh',
    'Thất Sát': 'bản lĩnh tiên phong nhận dự án khó, kỹ thuật thực chiến, kinh doanh mũi nhọn và cắt quyết nhanh',
    'Phá Quân': 'khả năng tái cấu trúc, đổi mới sản phẩm, phá vỡ quy trình cũ để mở hướng phát triển mới',
  },
  finance: {
    'Tử Vi': 'dòng tiền gắn với vị thế quản lý, uy tín cá nhân và nguồn thu có đẳng cấp ổn định',
    'Thiên Cơ': 'kiếm tiền bằng chất xám, phân tích, công nghệ và xoay vòng vốn linh hoạt nhiều kênh',
    'Thái Dương': 'thu nhập minh bạch gắn với danh tiếng công việc, cần chú ý kiểm soát chi phí hào phóng vì người khác',
    'Vũ Khúc': 'chính tài tinh thực chiến: năng lực tạo dòng tiền trực tiếp mạnh từ nghề nghiệp, tài chính và kỷ luật thu chi',
    'Thiên Đồng': 'dòng tiền phát triển tuần tự từ tay trắng dựng lên, hợp tích lũy đều hơn là đầu cơ gấp gáp',
    'Liêm Trinh': 'dòng tiền gắn với hợp đồng, dự án cạnh tranh và nguyên tắc pháp lý chặt chẽ; kỵ mập mờ giấy tờ',
    'Thiên Phủ': 'tài khố thiên bẩm: giỏi giữ tiền, tích sản chắc chắn và bảo toàn vốn rất tốt trước biến động',
    'Thái Âm': 'phú tinh tích lũy dài hạn: giàu bền nhờ bất động sản, đầu tư giá trị và tích cóp âm thầm',
    'Tham Lang': 'nhạy bén cơ hội kinh doanh, thương mại và dòng tiền từ quan hệ xã hội; cần tránh dàn trải vốn',
    'Cự Môn': 'kiếm tiền từ tri thức, tư vấn, pháp lý, thương thuyết và chuyên môn phân tích sắc bén',
    'Thiên Tướng': 'thu nhập ổn định từ uy tín nghề nghiệp và hợp tác tin cậy, thiên về an toàn có bảo chứng',
    'Thiên Lương': 'tài lộc đến từ uy tín chuyên gia, cố vấn và sự bền bỉ — hợp tích lũy chắc hơn là đầu tư mạo hiểm',
    'Thất Sát': 'dòng tiền biến động biên độ lớn, dễ bứt phá mạnh qua dự án mũi nhọn nhưng cần quỹ dự phòng dày',
    'Phá Quân': 'tài chính mang tính tiên chi hậu đắc (chi đầu tư/tái cấu trúc trước rồi thu về sau), kỵ tất tay mạo hiểm',
  },
  love_marriage: {
    'Tử Vi': 'tiêu chuẩn chọn bạn đời cao, coi trọng sự chững chạc và vị thế tương xứng; cần tránh cái tôi áp đặt',
    'Thiên Cơ': 'nhân duyên thiên về đồng điệu trí tuệ và trò chuyện; cảm xúc dễ dao động nếu suy nghĩ quá nhiều',
    'Thái Dương': 'người phối ngẫu thẳng thắn, trách nhiệm và nhiệt tình; cần tránh tranh luận gay gắt vì tự ái',
    'Vũ Khúc': 'tình cảm thực tế, trọng trách nhiệm hơn lời hoa mỹ; đôi bên cần học cách biểu đạt mềm mại để tránh khô khan',
    'Thiên Đồng': 'nhân duyên ôn hòa, giàu cảm xúc và dễ đồng cảm; nên xây rõ nguyên tắc chung để tránh thiếu dứt khoát',
    'Liêm Trinh': 'tình cảm sâu sắc, yêu ghét rõ ràng và trọng sự chung thủy; khi gặp áp lực dễ nhạy cảm hoặc kiểm soát nhau',
    'Thiên Phủ': 'hôn nhân thiên về sự vững chãi, chu đáo và chăm lo kinh tế gia đình thực tế',
    'Thái Âm': 'tình cảm tinh tế, dịu dàng và giàu sự quan tâm kín đáo; dễ tổn thương thầm lặng nếu thiếu chia sẻ',
    'Tham Lang': 'sức hút tình cảm mạnh, giàu màu sắc lãng mạn và giao tế rộng; đòi hỏi ranh giới chung thủy minh bạch',
    'Cự Môn': 'dễ nảy sinh hiểu lầm qua lời nói thẳng hoặc suy diễn im lặng; càng đối thoại minh bạch càng thấu hiểu sâu',
    'Thiên Tướng': 'bạn đời đĩnh đạc, trọng lễ nghĩa và biết chăm lo hình ảnh gia đình; hôn nhân khá chuẩn mực',
    'Thiên Lương': 'mối quan hệ mang tính che chở, chín chắn (đôi khi chênh tuổi hoặc từng trải) và bền bỉ qua thử thách',
    'Thất Sát': 'nhân duyên cá tính mạnh, độc lập và dứt khoát; hợp kết hôn khi đã chín chắn và tôn trọng không gian riêng',
    'Phá Quân': 'tình cảm có nhịp biến động rõ, khó theo khuôn mẫu gò bó; cần bạn đời cởi mở và biết cùng nhau làm mới',
  },
  family_property: {
    'Tử Vi': 'nhà cửa khang trang, gia phong có trật tự và có xu hướng nâng cấp không gian sống tương xứng vị thế',
    'Thiên Cơ': 'chỗ ở dễ có nhịp thay đổi, cải tạo hoặc di chuyển theo công việc; không gian sống gọn gàng hiện đại',
    'Thái Dương': 'tổ ấm sáng sủa, thoáng đãng và coi trọng sự minh bạch trong việc chung của gia đình',
    'Vũ Khúc': 'tích lũy nhà đất bằng thực lực tài chính rõ ràng, phù hợp quản lý tài sản cố định chặt chẽ',
    'Thiên Đồng': 'nếp nhà ấm cúng, hướng tới sự bình yên, thoải mái và tích sản dần theo thời gian',
    'Liêm Trinh': 'cần đặc biệt chú ý tính pháp lý giấy tờ nhà đất và giữ hòa khí mềm mỏng khi bàn chuyện gia đạo',
    'Thiên Phủ': 'điền trạch chi chủ: rất có duyên tích lũy bất động sản, giữ gìn gia sản và tổ ấm bền vững',
    'Thái Âm': 'điền trạch phú tinh: thuận lợi mua sắm, tích trữ nhà đất lâu dài và xây dựng tổ ấm êm dịu',
    'Tham Lang': 'ưa không gian sống sinh động, tiện nghi; khi giao dịch bất động sản cần tỉnh táo tránh vội theo trào lưu',
    'Cự Môn': 'cần lưu ý kiểm tra kỹ pháp lý, tranh chấp ranh giới hoặc bất đồng lời nói trong gia đình',
    'Thiên Tướng': 'tổ ấm chỉn chu, nề nếp, môi trường cư trú văn minh và được láng giềng/người thân hỗ trợ',
    'Thiên Lương': 'có duyên kế thừa hoặc giữ gìn nhà cửa bền lâu, gia đạo coi trọng truyền thống và sự che chở',
    'Thất Sát': 'nhà cửa dễ có giai đoạn biến động, tự tay gây dựng từ đầu hoặc sửa sang/chuyển đổi mạnh',
    'Phá Quân': 'rất dễ ứng tượng sửa chữa, cải tạo lớn hoặc thay đổi nơi ở trước khi ổn định lâu dài',
  },
  social_travel: {
    'Tử Vi': 'ra ngoài có uy tín, dễ kết giao người có vị thế và nhận sự nể trọng trong cộng đồng',
    'Thiên Cơ': 'năng động di chuyển, thích nghi nhanh khi đổi môi trường và nhạy bén nắm bắt cơ hội bên ngoài',
    'Thái Dương': 'càng đi xa hoặc mở rộng đối ngoại càng dễ tỏa sáng danh tiếng và gặp quý nhân công khai',
    'Vũ Khúc': 'quan hệ bên ngoài sòng phẳng, thiên về hợp tác kinh doanh/công việc thực tế',
    'Thiên Đồng': 'ra ngoài dễ tạo thiện cảm, hòa đồng và nhận được sự giúp đỡ nhẹ nhàng từ bạn bè',
    'Liêm Trinh': 'giao tiếp bên ngoài có sức hút và cá tính rõ, cần giữ kỷ luật hợp đồng để tránh thị phi',
    'Thiên Phủ': 'đi xa vẫn giữ được nền tảng an toàn, dễ gặp đối tác đáng tin cậy và ổn định',
    'Thái Âm': 'duyên đối ngoại tinh tế, thuận lợi làm việc với môi trường quốc tế hoặc khách hàng dài hạn',
    'Tham Lang': 'giao tế cực rộng, nhiều cơ hội hợp tác xã hội nhưng cần chọn lọc bạn bè chất lượng',
    'Cự Môn': 'ra ngoài dễ nổi bật nhờ khả năng thuyết phục nhưng cần tiết chế lời nói thẳng để tránh hiểu lầm',
    'Thiên Tướng': 'hình ảnh bên ngoài đĩnh đạc, dễ được tin cậy làm cầu nối đối tác và đại diện tổ chức',
    'Thiên Lương': 'ra ngoài gặp quý nhân lớn tuổi/giàu kinh nghiệm dẫn dắt, ít vướng tai ương lớn',
    'Thất Sát': 'hợp lập nghiệp xa hoặc mở rộng thị trường mới bằng bản lĩnh tự lập mạnh mẽ',
    'Phá Quân': 'dễ bôn ba, thay đổi địa bàn hoặc môi trường làm việc nhiều lần trước khi định vị vững',
  },
  general_fortune: {
    'Tử Vi': 'trục điều phối vững vàng, càng trưởng thành càng khẳng định uy tín và năng lực dẫn dắt',
    'Thiên Cơ': 'vận trình tiến bằng trí tuệ, đổi mới và khả năng xoay chuyển linh hoạt theo thời cuộc',
    'Thái Dương': 'vận trình phát triển qua đóng góp công khai, trách nhiệm và uy tín xã hội',
    'Vũ Khúc': 'vận trình xây bằng kỷ luật thực thi và năng lực tài chính tự chủ bền bỉ',
    'Thiên Đồng': 'vận trình thiên về hậu vận êm ấm, càng về sau càng biết cân bằng giữa công việc và tâm an',
    'Liêm Trinh': 'vận trình tôi luyện bản lĩnh qua thử thách kỷ cương để đạt vị thế sắc sảo',
    'Thiên Phủ': 'vận trình tích lũy bền vững, bảo toàn thành quả tốt và vững chãi ở trung–hậu vận',
    'Thái Âm': 'vận trình tích sản âm thầm nhưng chắc chắn, càng chín chắn càng dồi dào nguồn lực',
    'Tham Lang': 'vận trình giàu trải nghiệm, đột phá mạnh sau trung vận khi biết tập trung mục tiêu lõi',
    'Cự Môn': 'vận trình mở sáng khi biến tư duy phản biện thành tri thức và giá trị chuyên môn rõ ràng',
    'Thiên Tướng': 'vận trình bền vững nhờ chữ tín, sự công tâm và mạng lưới đồng hành chất lượng',
    'Thiên Lương': 'vận trình có phúc ấm che chở, càng dày trải nghiệm càng trở thành chỗ dựa vững cho gia đình',
    'Thất Sát': 'vận trình lập thân mạnh mẽ qua chinh phục mục tiêu khó và bản lĩnh tự chủ',
    'Phá Quân': 'vận trình chuyển mình mạnh qua cải tổ, đổi mới và dám bước sang chu kỳ cao hơn',
  },
};

const AUX_STAR_TOPIC_NOTES: Record<string, string> = {
  'Kình Dương': 'tạo áp lực va chạm nhanh, đòi hỏi kiểm soát nhịp hành động và tránh nóng vội',
  'Đà La': 'gây lực cản âm ỉ hoặc trì hoãn tiến độ, cần kiên trì tháo gỡ dứt điểm từng khâu',
  'Hỏa Tinh': 'tăng tốc độ biến chuyển đột ngột, dễ phát sinh tình huống bất ngờ nếu thiếu chuẩn bị',
  'Linh Tinh': 'tạo áp lực tâm lý ẩn sâu, đòi hỏi giữ cái đầu lạnh trước khi chốt việc lớn',
  'Địa Không': 'mang tính biến động bất ngờ, nhắc nhở luôn giữ biên độ dự phòng và không đánh cược tất tay',
  'Địa Kiếp': 'tạo thử thách hao hụt hoặc thay đổi đột xuất, buộc siết chặt kỷ luật quản trị rủi ro',
  'Hóa Kỵ': 'điểm nghẽn dễ phát sinh hiểu lầm, áp lực thủ tục hoặc hao tổn nếu thiếu kiểm chứng kỹ',
  'Hóa Lộc': 'mở nguồn thuận lợi, tăng cơ hội hanh thông và dòng chảy tích cực cho lĩnh vực này',
  'Hóa Quyền': 'tăng tính chủ động, lực thúc đẩy mạnh và khả năng cầm trịch tình huống',
  'Hóa Khoa': 'tăng sự sáng suốt, uy tín và năng lực hóa giải khó khăn êm thấm bằng tri thức',
  'Lộc Tồn': 'nguồn tích lũy chắc chắn và tính bảo toàn cao, giúp giữ vững thành quả lâu dài',
  'Thiên Mã': 'nhịp dịch chuyển, thay đổi môi trường, công tác xa hoặc bước chuyển không gian rõ rệt',
  'Tả Phụ': 'sự hỗ trợ trực tiếp từ cộng sự, đồng nghiệp hoặc người đồng hành thực tế',
  'Hữu Bật': 'quý nhân trợ lực linh hoạt, mở phương án xoay xở thuận lợi đúng thời điểm',
  'Thiên Khôi': 'quý nhân nâng đỡ công khai và cơ hội bước lên nấc thang tốt hơn',
  'Thiên Việt': 'quý nhân âm thầm hỗ trợ tháo gỡ khó khăn vào thời điểm bản lề',
  'Văn Xương': 'lợi thế về học thuật, văn bản, hợp đồng rõ ràng và lập luận chuẩn xác',
  'Văn Khúc': 'lợi thế về giao tiếp khéo léo, thuyết phục và ứng biến linh hoạt',
  'Hồng Loan': 'tín hiệu hỷ sự, sức hút thanh lịch và duyên gặp gỡ thuận lợi',
  'Đào Hoa': 'tăng sức hút xã hội, mở rộng giao tế nhưng cần giữ ranh giới cảm xúc rõ ràng',
  'Thiên Hỷ': 'mang lại niềm vui tinh thần, tin lành và không khí hòa ái trong các mối quan hệ',
  'Cô Thần': 'xu hướng giữ không gian riêng và thận trọng khi mở lòng, cần chủ động giao tiếp ấm áp',
  'Quả Tú': 'tính độc lập cao, dễ tạo khoảng cách cảm xúc nếu không chia sẻ nhu cầu thẳng thắn',
  'Thiên Hình': 'tính nguyên tắc, pháp lý và tiêu chuẩn nghiêm ngặt — lợi cho kỷ luật, kỵ sơ suất thủ tục',
  'Nguyệt Đức': 'phúc thiện tinh giúp làm dịu căng thẳng và chuyển xung đột thành đối thoại êm thấm',
  'Thiên Đức': 'cát tinh bảo hộ giúp giảm nhẹ rủi ro và thu hút người thiện chí',
  'Thiên Giải': 'phúc tinh giải ách, mở lối tháo gỡ vào thời điểm căng thẳng nhất',
  'Địa Giải': 'cát tinh hỗ trợ giảm nhẹ tổn thất thực tế và phục hồi nhanh sau trở ngại',
  'Giải Thần': 'giúp tháo gỡ hiểu lầm và hóa giải dần áp lực tích tụ',
  'Thiên Quan': 'nâng đỡ sự công minh, thẳng thắn và uy tín lâu dài',
  'Thiên Phúc': 'bồi đắp phúc khí, tăng khả năng gặp may mắn hóa giải êm đẹp',
  'Thiên Khốc': 'dễ nhạy cảm, trăn trở âm thầm trước kỳ vọng chưa trọn vẹn',
  'Thiên Hư': 'tâm thế dễ lo xa, cần bám sát dữ kiện thực tế để tránh tự tạo áp lực',
  'Bạch Hổ': 'áp lực cường độ cao hoặc yêu cầu chặt chẽ về thủ tục – sức khỏe cần tuân thủ kỷ luật',
  'Tang Môn': 'tăng nỗi bận tâm về gia đạo hoặc thay đổi cần thu vén chu đáo',
  'Tuế Phá': 'tâm lý không hài lòng hiện trạng, cần chuyển thành cải tiến có phương pháp',
  'Đại Hao': 'dòng chi tiêu/dịch chuyển biên độ lớn, nên lập ngân sách chủ động thay vì để chi đột xuất',
  'Tiểu Hao': 'nhiều khoản chi nhỏ rải rác, cần quản lý định mức hằng tháng',
  'Quan Phủ': 'cần minh bạch giấy tờ, trách nhiệm và tránh tranh cãi thắng thua vụn vặt',
  'Quan Phù': 'lưu ý chặt chẽ hồ sơ, cam kết văn bản để phòng rắc rối phát sinh',
  'Tử Phù': 'nhắc giữ tinh thần tỉnh táo, chủ động đổi mới năng lượng thay vì để uể oải kéo dài',
  'Bệnh Phù': 'nhắc chú ý giữ sức bền thể lực và tránh để mệt mỏi tích tụ ảnh hưởng nhịp sinh hoạt hay cảm xúc',
  'Thái Tuế': 'tạo tâm điểm chú ý, sự thẳng thắn và tinh thần trách nhiệm cao; cần tiết chế tranh luận hơn thua',
  'Tam Thai': 'bổ trợ bước tiến tuần tự, vững vàng và có nền tảng',
  'Bát Tọa': 'củng cố sự điềm tĩnh, vững tâm và ổn định vị thế',
  'Thanh Long': 'mang lại tín hiệu hanh thông, tin vui thuận lợi và sự linh hoạt tháo gỡ khó khăn',
  'Phục Binh': 'lời nhắc quan sát kỹ chi tiết ẩn sau bề mặt, thận trọng khi ký kết hoặc tin lời hứa vội',
  'Kiếp Sát': 'tạo áp lực cạnh tranh hoặc phát sinh bất ngờ, đòi hỏi dự phòng rủi ro rõ ràng',
  'Thiên Không': 'tư duy khác biệt vượt khuôn mẫu, nhắc giữ thực tế khi mở rộng kế hoạch lớn',
  'Lưu Hà': 'nhạy cảm với biến động môi trường di chuyển hoặc cảm xúc, cần giữ nhịp cẩn trọng',
  'Đường Phù': 'củng cố sự chỉn chu, nề nếp và ổn định về vị thế hay không gian sống',
  'Quốc Ấn': 'dấu ấn uy tín, sự tin cậy và khả năng đảm nhiệm vai trò có trách nhiệm cao',
  'Long Trì': 'tạo phong thái văn minh, tinh tế và dễ gặp môi trường sống/làm việc chất lượng',
  'Phượng Các': 'tăng gu thẩm mỹ tinh tế, sự khéo léo và độ sắc nét trong chuyên môn',
  'Hoa Cái': 'khí chất tự tôn, thanh cao và chiều sâu chiêm nghiệm độc lập',
  'Ân Quang': 'duyên gặp sự nâng đỡ chân thành và thiện ý đúng lúc cần',
  'Thiên Quý': 'trọng chữ tín, dễ được quý nhân tôn trọng và trao cơ hội công bằng',
  'Long Đức': 'khí chất nhân hậu lấy hòa khí làm gốc, giúp hóa giải va chạm mềm dẻo',
  'Thai Phụ': 'sự ghi nhận về năng lực, bằng cấp hoặc thành quả tích lũy thực tế',
  'Phong Cáo': 'uy tín nghề nghiệp được khẳng định qua thành tích rõ ràng và quy chuẩn minh bạch',
  'Bác Sĩ': 'tư duy ham học hỏi, giải quyết vấn đề bằng nền tảng tri thức vững',
  'Lực Sĩ': 'sức bền hành động và tinh thần xông xáo, phát huy mạnh khi có kế hoạch rõ',
  'Tướng Quân': 'khí thế quyết đoán dẫn đầu, cần kết hợp lắng nghe để giữ đồng thuận',
  'Tấu Thư': 'khả năng diễn đạt lưu loát, hồ sơ thuyết phục và giao tiếp tinh tế',
  'Phi Liêm': 'tốc độ triển khai nhanh nhưng cần tránh nóng vội hay để tin đồn chi phối',
  'Hỷ Thần': 'tâm thế cởi mở, mang lại không khí hòa ái và tin lành trong giao tiếp',
  'Thiên Y': 'nhạy bén về dưỡng sinh, chăm sóc sức khỏe và khả năng tự phục hồi tốt',
  'Thiên Riêu': 'trực giác nhạy và sức hút riêng, cần giữ ranh giới cảm xúc chuẩn mực',
  'Thiếu Dương': 'trí tuệ sáng sủa, thái độ tích cực và sẵn sàng đổi mới',
  'Thiếu Âm': 'sự khiêm nhường, biết lùi một bước để giữ hòa khí và tính đường dài',
  'Trực Phù': 'thái độ cẩn trọng trước rủi ro, nên chủ động bước ra khỏi vùng an toàn đúng lúc',
  'Điếu Khách': 'tính hào sảng chuộng giao lưu, nên đặt giới hạn thời gian và chi tiêu hợp lý',
  'Phá Toái': 'tính kiên định đôi khi cứng rắn, nên giữ độ linh hoạt để tránh va chạm nhỏ',
  'Đẩu Quân': 'kỷ luật chi tiết và nguyên tắc quản trị chặt chẽ',
  'Thiên Tài': 'năng lực tự tạo giá trị bằng thực tài và thái độ sống chân thành',
  'Thiên Thọ': 'sự chín chắn, điềm đạm và tầm nhìn bền vững dài lâu',
  'Thiên Thương': 'nhắc giữ cân bằng giới hạn chịu đựng và tránh ôm áp lực quá sức',
  'Thiên Sứ': 'lời nhắc giữ kỷ luật sống lành mạnh và chuẩn mực trong các cam kết',
  'Thiên La': 'cảm giác vướng bận quy chuẩn, cần chủ động tháo gỡ từng nút thắt thay vì ôm lo',
  'Địa Võng': 'những ràng buộc trách nhiệm xung quanh đòi hỏi sự kiên nhẫn xử lý khéo léo',
  'Thiên Trù': 'sự chu đáo về đời sống vật chất, ẩm thực và chăm lo thực tế',
};

/**
 * Explains a star strictly through the routed `topic` lens (never pasting Mệnh personality into Tật Ách!).
 */
export function explainStarForTopic(
  starName: string,
  topic: QaTopic,
  brightnessLabel?: string,
  tuHoaTags?: string[],
): string {
  const brStr = brightnessLabel ? ` (${brightnessLabel})` : '';
  const tuHoaStr = tuHoaTags && tuHoaTags.length > 0 ? ` [${tuHoaTags.join(', ')}]` : '';

  if (topic === 'health') {
    const h = STAR_HEALTH_MEANINGS[starName];
    if (h) {
      const isBright =
        brightnessLabel && /Miếu|Vượng|Đắc/i.test(brightnessLabel);
      const isDim = brightnessLabel && /Hãm|Bình/i.test(brightnessLabel);
      const stateClause = isBright
        ? h.brightResilienceVi
        : isDim
          ? h.dimCautionVi
          : '';
      return `**${starName}**${brStr}${tuHoaStr} *(hành ${h.element})*: liên quan trực tiếp tới **${h.organSystems}** — ${h.mechanismVi}${stateClause ? `; ${stateClause}` : ''}.`;
    }
  } else {
    const majorTopic = MAJOR_STAR_BY_TOPIC[topic][starName];
    if (majorTopic) {
      return `**${starName}**${brStr}${tuHoaStr}: thể hiện ${majorTopic}.`;
    }
  }

  const auxNote = AUX_STAR_TOPIC_NOTES[starName];
  if (auxNote) {
    return `**${starName}**${brStr}${tuHoaStr}: ${auxNote}.`;
  }

  return `**${starName}**${brStr}${tuHoaStr}: bổ trợ sắc thái phụ vào cụm cung đang xét.`;
}

/**
 * Truncates text cleanly ONLY at sentence boundaries (`.`, `!`, `?`, `。`, `;`)
 * and NEVER cuts mid-word like `"quá tải t"`.
 */
export function truncateAtSentenceBoundary(text: string, maxChars = 320): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  if (cleaned.length <= maxChars) return cleaned;

  const slice = cleaned.slice(0, maxChars);
  // Prefer the last complete sentence terminator within the budget (at least 45% of budget)
  const minAccepted = Math.floor(maxChars * 0.45);
  let lastSentenceEnd = -1;
  for (let i = slice.length - 1; i >= minAccepted; i--) {
    const ch = slice[i];
    if (ch === '.' || ch === '!' || ch === '?' || ch === '。') {
      lastSentenceEnd = i + 1;
      break;
    }
  }
  if (lastSentenceEnd > 0) {
    return slice.slice(0, lastSentenceEnd).trim();
  }

  // Secondary preference: semicolon or clause dash/colon boundary
  for (let i = slice.length - 1; i >= minAccepted; i--) {
    const ch = slice[i];
    if (ch === ';' || ch === '—') {
      return `${slice.slice(0, i).trim()}.`;
    }
  }

  // Final safe fallback: cut cleanly at the last full word boundary (never mid-word!)
  const lastSpace = slice.lastIndexOf(' ');
  const safeCut = lastSpace > 20 ? slice.slice(0, lastSpace) : slice;
  return `${safeCut.replace(/[,;:\-–—]+$/, '').trim()}...`;
}

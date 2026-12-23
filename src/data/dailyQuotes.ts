/**
 * Curated Daily Cultural Quotes Corpus — Thơ cổ, Ca dao tục ngữ Việt Nam & Kinh kệ phương Đông.
 * 72 structured entries (24 Thi ca · 24 Ca dao · 24 Kinh kệ), deterministic daily selection
 * in Asia/Ho_Chi_Minh timezone with Lunar holiday/Rằm/Mùng 1 occasion matching.
 */

import { solarToLunar } from '@/lib/calendar/lunar.js';

export type QuoteCategory = 'thi_ca' | 'ca_dao' | 'kinh_ke';
export type QuoteOccasionTag = 'ram' | 'mung1' | 'tet' | 'vulan' | 'phatdan' | 'trungthu';

export interface DailyQuoteItem {
  id: string;
  category: QuoteCategory;
  content: string;
  source: string;
  reflection: string;
  occasionTag?: QuoteOccasionTag;
}

export const QUOTE_CATEGORY_META: Record<
  QuoteCategory,
  { label: string; sealChar: string; subtitle: string }
> = {
  thi_ca: { label: 'Thi Ca · Thơ Cổ', sealChar: '詩', subtitle: 'Văn chương cổ điển Việt Nam & Đông Á' },
  ca_dao: { label: 'Ca Dao · Tục Ngữ', sealChar: '謠', subtitle: 'Đạo lý dân gian, nhân sinh & gia đạo' },
  kinh_ke: { label: 'Kinh Kệ · Trí Tuệ', sealChar: '經', subtitle: 'Thiền học, Kinh Pháp Cú & minh triết phương Đông' },
};

export const DAILY_QUOTES: readonly DailyQuoteItem[] = [
  // =========================================================================
  // 1. THI CA / THƠ CỔ (24 mục)
  // =========================================================================
  {
    id: 'tc_01',
    category: 'thi_ca',
    content: 'Đừng tưởng xuân tàn hoa rụng hết,\nĐêm qua sân trước một cành mai.',
    source: 'Mãn Giác Thiền Sư — Cáo Tật Thị Chúng (Đời Lý)',
    reflection: 'Ngay giữa giai đoạn tưởng như khép lại, một mầm sinh lực mới vẫn âm thầm hé nở nếu ta giữ tâm sáng và bền bỉ.',
    occasionTag: 'tet',
  },
  {
    id: 'tc_02',
    category: 'thi_ca',
    content: 'Còn bạc, còn tiền, còn đệ tử,\nHết cơm, hết rượu, hết ông tôi.',
    source: 'Nguyễn Bỉnh Khiêm — Thói Đời',
    reflection: 'Hiểu quy luật ấm lạnh của thế thái để trân trọng những người chân tình và giữ lòng bình thản trước được mất.',
  },
  {
    id: 'tc_03',
    category: 'thi_ca',
    content: 'Ta dại, ta tìm nơi vắng vẻ,\nNgười khôn, người đến chốn lao xao.',
    source: 'Nguyễn Bỉnh Khiêm — Nhàn',
    reflection: 'Biết lùi lại một nhịp khỏi ồn ào giúp tâm trí lắng trong, nhìn thấu điều gì mới thực sự quan trọng.',
  },
  {
    id: 'tc_04',
    category: 'thi_ca',
    content: 'Thiện căn ở tại lòng ta,\nChữ tâm kia mới bằng ba chữ tài.',
    source: 'Nguyễn Du — Truyện Kiều',
    reflection: 'Năng lực đưa ta đi nhanh, nhưng nền tảng đạo đức và thiện tâm mới giữ cho thành tựu vững bền lâu dài.',
  },
  {
    id: 'tc_05',
    category: 'thi_ca',
    content: 'Cảnh nào cảnh chẳng đeo sầu,\nNgười buồn cảnh có vui đâu bao giờ.',
    source: 'Nguyễn Du — Truyện Kiều',
    reflection: 'Thế giới bên ngoài phản chiếu trạng thái nội tâm; thay đổi góc nhìn là bước đầu chuyển hóa hoàn cảnh.',
  },
  {
    id: 'tc_06',
    category: 'thi_ca',
    content: 'Trăm năm trong cõi người ta,\nChữ tài chữ mệnh khéo là ghét nhau.',
    source: 'Nguyễn Du — Truyện Kiều',
    reflection: 'Tài năng lớn thường đi cùng thử thách lớn; giữ sự khiêm nhu giúp ta hóa giải nhiều va chạm không đáng có.',
  },
  {
    id: 'tc_07',
    category: 'thi_ca',
    content: 'Đêm thanh hớp nguyệt nghiêng chén,\nNgày vắng xem hoa bợ cây.',
    source: 'Nguyễn Trãi — Quốc Âm Thi Tập',
    reflection: 'Giữa lịch trình bận rộn, hãy dành vài phút thưởng trà, hít thở sâu và cảm nhận vẻ đẹp giản dị quanh mình.',
    occasionTag: 'ram',
  },
  {
    id: 'tc_08',
    category: 'thi_ca',
    content: 'Nước biếc non xanh thuyền gối bãi,\nĐêm thanh nguyệt bạc khách lên lầu.',
    source: 'Nguyễn Trãi — Bảo Kính Cảnh Giới',
    reflection: 'Khi nội tâm thong dong, mọi không gian ta dừng chân đều trở nên thanh tĩnh và rộng mở.',
    occasionTag: 'trungthu',
  },
  {
    id: 'tc_09',
    category: 'thi_ca',
    content: 'Chí khí anh hùng không ngại khó,\nLòng son sắt vững giữa phong ba.',
    source: 'Tinh thần Quốc Âm Thi Tập — Nguyễn Trãi',
    reflection: 'Bản lĩnh thật sự không nằm ở lúc thuận buồm xuôi gió, mà ở cách ta giữ vững nguyên tắc lúc gặp thử thách.',
  },
  {
    id: 'tc_10',
    category: 'thi_ca',
    content: 'Bước tới Đèo Ngang, bóng xế tà,\nCỏ cây chen đá, lá chen hoa.',
    source: 'Bà Huyện Thanh Quan — Qua Đèo Ngang',
    reflection: 'Mỗi khúc ngoặt cuộc đời đều gợi cảm giác chông chênh, nhưng chính thiên nhiên vẫn kiên cường nảy nở giữa sỏi đá.',
  },
  {
    id: 'tc_11',
    category: 'thi_ca',
    content: 'Lối xưa xe ngựa hồn thu thảo,\nNền cũ lâu đài bóng tịch dương.',
    source: 'Bà Huyện Thanh Quan — Thăng Long Thành Hoài Cổ',
    reflection: 'Thịnh suy là lẽ vô thường của thời gian; trân trọng phút giây hiện tại là cách sống khôn ngoan nhất.',
  },
  {
    id: 'tc_12',
    category: 'thi_ca',
    content: 'Thân em vừa trắng lại vừa tròn,\nBảy nổi ba chìm với nước non.\nRắn nát mặc dầu tay kẻ nặn,\nMà em vẫn giữ tấm lòng son.',
    source: 'Hồ Xuân Hương — Bánh Trôi Nước',
    reflection: 'Hoàn cảnh có thể xoay vần, nhưng phẩm chất và giá trị cốt lõi do chính ta giữ gìn không gì thay đổi được.',
  },
  {
    id: 'tc_13',
    category: 'thi_ca',
    content: 'Ở đời vui đạo hãy tùy duyên,\nĐói đến thì ăn, mệt ngủ liền.',
    source: 'Phật Hoàng Trần Nhân Tông — Cư Trần Lạc Đạo Phú',
    reflection: 'Sống trọn vẹn từng việc giản dị trước mắt mà không bám chấp hay lo âu thừa thãi chính là nghệ thuật an lạc.',
    occasionTag: 'phatdan',
  },
  {
    id: 'tc_14',
    category: 'thi_ca',
    content: 'Trong nhà có báu thôi tìm kiếm,\nĐối cảnh vô tâm chớ hỏi thiền.',
    source: 'Phật Hoàng Trần Nhân Tông — Cư Trần Lạc Đạo Phú',
    reflection: 'Sự sáng suốt và bình an vốn nằm sẵn bên trong ta, không cần chạy đuổi tìm kiếm ở nơi quá xa xôi.',
  },
  {
    id: 'tc_15',
    category: 'thi_ca',
    content: 'Đất bằng nổi sóng không màng sợ,\nLòng phẳng như gương tự thấy đường.',
    source: 'Thiền thi thời Trần (Diễn nghĩa)',
    reflection: 'Mặt nước lặng mới soi rõ bóng trăng; giữ cái đầu nguội khi gặp biến cố sẽ thấy lối ra nhanh nhất.',
  },
  {
    id: 'tc_16',
    category: 'thi_ca',
    content: 'Ao thu lạnh lẽo nước trong veo,\nMột chiếc thuyền câu bé tẻo teo.',
    source: 'Nguyễn Khuyến — Thu Điếu',
    reflection: 'Sự tĩnh lặng giúp ta nghe rõ những tín hiệu tinh tế nhất của công việc và cuộc sống.',
  },
  {
    id: 'tc_17',
    category: 'thi_ca',
    content: 'Đã mang tiếng ở trong trời đất,\nPhải có danh gì với núi sông.',
    source: 'Nguyễn Công Trứ — Đi Thi Tự Vịnh',
    reflection: 'Đặt cho mình một lý tưởng phụng sự tử tế giúp mỗi ngày làm việc đều có ý nghĩa và nguồn hứng khởi.',
  },
  {
    id: 'tc_18',
    category: 'thi_ca',
    content: 'Có lúc vinh hoa, có lúc nhàn,\nĐời người chớ vội tính hơn thua.',
    source: 'Cảm tác từ Nguyễn Công Trứ',
    reflection: 'Mỗi giai đoạn có nhịp điệu riêng: lúc cần tiến thì dốc sức, lúc cần nghỉ thì an tâm dưỡng lực.',
  },
  {
    id: 'tc_19',
    category: 'thi_ca',
    content: 'Sáng sớm trăng tàn sương đọng lá,\nMột chén trà thơm khởi ngày lành.',
    source: 'Cổ thi Thiền trà (Diễn ý)',
    reflection: 'Khởi đầu ngày mới bằng sự khoan thai và lòng biết ơn giúp cả ngày vận hành nhẹ nhàng, rõ ràng hơn.',
    occasionTag: 'mung1',
  },
  {
    id: 'tc_20',
    category: 'thi_ca',
    content: 'Trăng tròn mười lăm soi muôn nẻo,\nGió mát hiên nhà lắng bụi trần.',
    source: 'Thơ cổ vọng nguyệt',
    reflection: 'Ngày Rằm là dịp đẹp để nhìn lại nửa tháng đã qua, gác lại phiền muộn và cân chỉnh nhịp sống.',
    occasionTag: 'ram',
  },
  {
    id: 'tc_21',
    category: 'thi_ca',
    content: 'Đi đến tận cùng nơi nước cạn,\nNgồi xem mây khởi lúc chiều buông.',
    source: 'Vương Duy — Chung Nam Biệt Nghiệp (Dịch ý)',
    reflection: 'Khi tưởng như đã hết đường, dừng lại quan sát một chút thường mở ra một hướng đi hoàn toàn bất ngờ.',
  },
  {
    id: 'tc_22',
    category: 'thi_ca',
    content: 'Nhân hữu bi hoan ly hợp,\nNguyệt hữu âm tình viên khuyết.',
    source: 'Tô Thức — Thủy Điệu Ca Đầu',
    reflection: 'Trăng còn có lúc tròn lúc khuyết, đời người cũng có thăng trầm; chấp nhận quy luật ấy giúp lòng nhẹ nhàng hơn.',
    occasionTag: 'trungthu',
  },
  {
    id: 'tc_23',
    category: 'thi_ca',
    content: 'Hái cúc dưới hàng rào phía đông,\nUng dung ngẩng mặt thấy Nam Sơn.',
    source: 'Đào Uyên Minh — Ẩm Tửu (Dịch ý)',
    reflection: 'Hạnh phúc không chờ đến khi hoàn hảo mọi thứ, mà hiện diện ngay khi ta biết hài lòng với điều giản dị.',
  },
  {
    id: 'tc_24',
    category: 'thi_ca',
    content: 'Mùa xuân hoa nở bên hiên cũ,\nChúc khắp muôn nhà đượm nghĩa nhân.',
    source: 'Cổ phong Xuân nhật',
    reflection: 'Gieo một lời chúc lành và một hành động tử tế đầu năm sẽ lan tỏa nguồn năng lượng ấm áp suốt cả năm.',
    occasionTag: 'tet',
  },

  // =========================================================================
  // 2. CA DAO / TỤC NGỮ VIỆT NAM (24 mục)
  // =========================================================================
  {
    id: 'cd_01',
    category: 'ca_dao',
    content: 'Công cha như núi Thái Sơn,\nNghĩa mẹ như nước trong nguồn chảy ra.',
    source: 'Ca dao Việt Nam',
    reflection: 'Dù bận rộn đến đâu, một cuộc gọi thăm hỏi hay bữa cơm ấm cúng bên gia đình luôn là phúc phần quý giá nhất.',
    occasionTag: 'vulan',
  },
  {
    id: 'cd_02',
    category: 'ca_dao',
    content: 'Bầu ơi thương lấy bí cùng,\nTuy rằng khác giống nhưng chung một giàn.',
    source: 'Ca dao Việt Nam',
    reflection: 'Sự bao dung và tương trợ trong tập thể tạo nên sức mạnh bền vững vượt qua mọi biến động.',
  },
  {
    id: 'cd_03',
    category: 'ca_dao',
    content: 'Lời nói chẳng mất tiền mua,\nLựa lời mà nói cho vừa lòng nhau.',
    source: 'Ca dao Việt Nam',
    reflection: 'Cùng một sự thật, nói bằng sự điềm đạm và tôn trọng sẽ mở cửa hợp tác thay vì dựng lên bức tường phòng vệ.',
  },
  {
    id: 'cd_04',
    category: 'ca_dao',
    content: 'Chớ thấy sóng cả mà ngã tay chèo.',
    source: 'Tục ngữ Việt Nam',
    reflection: 'Khi áp lực dâng cao, giữ vững tay lái và bình tĩnh xử lý từng bước nhỏ sẽ giúp bạn vượt qua vùng sóng lớn.',
  },
  {
    id: 'cd_05',
    category: 'ca_dao',
    content: 'Có công mài sắt, có ngày nên kim.',
    source: 'Tục ngữ Việt Nam',
    reflection: 'Kỷ luật đều đặn mỗi ngày luôn đánh bại cảm hứng nhất thời trên đường dài.',
  },
  {
    id: 'cd_06',
    category: 'ca_dao',
    content: 'Một cây làm chẳng nên non,\nBa cây chụm lại nên hòn núi cao.',
    source: 'Ca dao Việt Nam',
    reflection: 'Biết lắng nghe, phân công và tin tưởng cộng sự giúp nhân đôi hiệu quả so với cố gắng đơn độc.',
  },
  {
    id: 'cd_07',
    category: 'ca_dao',
    content: 'Đêm tháng năm chưa nằm đã sáng,\nNgày tháng mười chưa cười đã tối.',
    source: 'Tục ngữ Việt Nam về thời tiết',
    reflection: 'Hiểu nhịp dài ngắn của mùa và thời gian để sắp xếp lịch sinh hoạt, làm việc thuận tự nhiên.',
  },
  {
    id: 'cd_08',
    category: 'ca_dao',
    content: 'Chuồn chuồn bay thấp thì mưa,\nBay cao thì nắng, bay vừa thì râm.',
    source: 'Ca dao Việt Nam về thiên nhiên',
    reflection: 'Quan sát kỹ những dấu hiệu nhỏ trong đời sống và công việc giúp ta chủ động chuẩn bị trước khi biến động xảy ra.',
  },
  {
    id: 'cd_09',
    category: 'ca_dao',
    content: 'Thuận vợ thuận chồng,\nTát biển Đông cũng cạn.',
    source: 'Ca dao Việt Nam về gia đạo',
    reflection: 'Sự đồng lòng và thấu hiểu trong gia đình là điểm tựa vững chắc nhất cho mọi bước tiến ngoài xã hội.',
  },
  {
    id: 'cd_10',
    category: 'ca_dao',
    content: 'Nhiễu điều phủ lấy giá gương,\nNgười trong một nước phải thương nhau cùng.',
    source: 'Ca dao Việt Nam',
    reflection: 'Tình người và tinh thần cộng đồng luôn là nền móng giúp xã hội ấm áp và kiên cường.',
  },
  {
    id: 'cd_11',
    category: 'ca_dao',
    content: 'Uống nước nhớ nguồn,\nĂn quả nhớ kẻ trồng cây.',
    source: 'Tục ngữ Việt Nam',
    reflection: 'Lòng biết ơn với những người từng giúp đỡ mình mở ra phúc đức và những mối lương duyên bền lâu.',
    occasionTag: 'vulan',
  },
  {
    id: 'cd_12',
    category: 'ca_dao',
    content: 'Đi một ngày đàng, học một sàng khôn.',
    source: 'Tục ngữ Việt Nam',
    reflection: 'Mở lòng bước ra khỏi vùng quen thuộc và học hỏi từ trải nghiệm thực tế sẽ giúp tầm nhìn rộng mở nhanh chóng.',
  },
  {
    id: 'cd_13',
    category: 'ca_dao',
    content: 'Đói cho sạch, rách cho thơm.',
    source: 'Tục ngữ Việt Nam',
    reflection: 'Uy tín và lòng tự trọng là tài sản vô giá; giữ chữ tín trong lúc khó khăn sẽ tạo dựng niềm tin bền vững.',
  },
  {
    id: 'cd_14',
    category: 'ca_dao',
    content: 'Tích tiểu thành đại, góp gió thành bão.',
    source: 'Tục ngữ Việt Nam',
    reflection: 'Tài chính, sức khỏe hay tri thức đều lớn lên từ những khoản tích lũy nhỏ nhưng kiên trì không bỏ dở.',
  },
  {
    id: 'cd_15',
    category: 'ca_dao',
    content: 'Ở hiền gặp lành, ăn ở có đức mặc sức mà ăn.',
    source: 'Tục ngữ Việt Nam',
    reflection: 'Sự tử tế chân thành tạo nên mạng lưới thiện cảm tự nhiên, hỗ trợ bạn vào những lúc không ngờ tới nhất.',
  },
  {
    id: 'cd_16',
    category: 'ca_dao',
    content: 'Lửa thử vàng, gian nan thử sức.',
    source: 'Tục ngữ Việt Nam',
    reflection: 'Khó khăn là bài kiểm tra giúp ta rèn sắc năng lực và nhận ra giới hạn thật sự của mình còn xa hơn ta nghĩ.',
  },
  {
    id: 'cd_17',
    category: 'ca_dao',
    content: 'Kiến tha lâu cũng đầy tổ.',
    source: 'Tục ngữ Việt Nam',
    reflection: 'Đừng xem nhẹ 30 phút tiến bộ mỗi ngày; sau một năm, kết quả tích lũy sẽ khiến chính bạn ngạc nhiên.',
  },
  {
    id: 'cd_18',
    category: 'ca_dao',
    content: 'Dục tốc bất đạt, chậm mà chắc.',
    source: 'Tục ngữ Việt Nam',
    reflection: 'Trước quyết định tài chính hay hợp đồng quan trọng, thêm một bước kiểm chứng kỹ giúp tránh sai lầm tốn kém.',
  },
  {
    id: 'cd_19',
    category: 'ca_dao',
    content: 'Trong đầm gì đẹp bằng sen,\nLá xanh bông trắng lại chen nhị vàng.\nGần bùn mà chẳng hôi tanh mùi bùn.',
    source: 'Ca dao Việt Nam',
    reflection: 'Giữ tâm thế trong sáng và nguyên tắc vững vàng ngay cả giữa môi trường cạnh tranh nhiều áp lực.',
    occasionTag: 'phatdan',
  },
  {
    id: 'cd_20',
    category: 'ca_dao',
    content: 'Anh em như thể tay chân,\nRách lành đùm bọc, dở hay đỡ đần.',
    source: 'Ca dao Việt Nam',
    reflection: 'Hòa khí giữa anh chị em và người thân là nguồn bình an lâu dài cho cả đại gia đình.',
  },
  {
    id: 'cd_21',
    category: 'ca_dao',
    content: 'Một điều nhịn, chín điều lành.',
    source: 'Tục ngữ Việt Nam',
    reflection: 'Lùi một bước trong tranh cãi nhỏ không phải yếu đuối, mà là trí tuệ giữ gìn hòa khí và thời gian cho việc lớn.',
  },
  {
    id: 'cd_22',
    category: 'ca_dao',
    content: 'Thất bại là mẹ thành công.',
    source: 'Tục ngữ Việt Nam',
    reflection: 'Mỗi lần vấp ngã đều để lại một bài học thực tế nếu ta chịu ngồi xuống rút kinh nghiệm thay vì tự trách.',
  },
  {
    id: 'cd_23',
    category: 'ca_dao',
    content: 'Học ăn, học nói, học gói, học mở.',
    source: 'Tục ngữ Việt Nam',
    reflection: 'Sự tinh tế trong ứng xử hàng ngày tạo nên phong thái đĩnh đạc và thiện cảm bền lâu với mọi người.',
  },
  {
    id: 'cd_24',
    category: 'ca_dao',
    content: 'Đầu xuôi thì đuôi lọt.',
    source: 'Tục ngữ Việt Nam',
    reflection: 'Chuẩn bị kỹ lưỡng cho bước khởi đầu giúp toàn bộ tiến trình phía sau thông suốt và ít phát sinh sự cố.',
    occasionTag: 'mung1',
  },

  // =========================================================================
  // 3. KINH KỆ / TRÍ TUỆ PHƯƠNG ĐÔNG (24 mục)
  // =========================================================================
  {
    id: 'kk_01',
    category: 'kinh_ke',
    content: 'Tâm dẫn đầu các pháp,\nTâm làm chủ, tâm tạo tác.\nNếu nói hay làm với tâm thanh tịnh,\nAn lạc sẽ theo ta như bóng không rời hình.',
    source: 'Kinh Pháp Cú — Kệ số 2',
    reflection: 'Chất lượng của hành động bắt đầu từ động cơ bên trong; gieo ý thiện thì kết quả tự nhiên nhẹ nhàng.',
    occasionTag: 'mung1',
  },
  {
    id: 'kk_02',
    category: 'kinh_ke',
    content: 'Với hận diệt hận thù,\nĐời này không có được.\nKhông hận diệt hận thù,\nLà định luật ngàn thu.',
    source: 'Kinh Pháp Cú — Kệ số 5',
    reflection: 'Đáp lại nóng giận bằng sự điềm tĩnh và bao dung mới thực sự chấm dứt vòng xoáy căng thẳng.',
  },
  {
    id: 'kk_03',
    category: 'kinh_ke',
    content: 'Chiến thắng vạn quân ngoài chiến trường,\nKhông bằng tự chiến thắng chính mình.',
    source: 'Kinh Pháp Cú — Phẩm Ngàn (Kệ 103)',
    reflection: 'Làm chủ cảm xúc, thói quen và sự trì hoãn của bản thân là chiến thắng mang lại tự do bền vững nhất.',
  },
  {
    id: 'kk_04',
    category: 'kinh_ke',
    content: 'Sức khỏe là lợi lạc lớn nhất,\nBiết đủ là tài sản tối thượng,\nLòng tin là người bạn thân nhất.',
    source: 'Kinh Pháp Cú — Phẩm An Lạc (Kệ 204)',
    reflection: 'Chăm sóc thân tâm khỏe mạnh và biết đủ đúng lúc giúp ta giàu có từ bên trong mỗi ngày.',
  },
  {
    id: 'kk_05',
    category: 'kinh_ke',
    content: 'Không làm các điều ác,\nSiêng làm các việc lành,\nGiữ tâm ý trong sạch,\nLà lời chư Phật dạy.',
    source: 'Kinh Pháp Cú — Kệ số 183',
    reflection: 'Ba nguyên tắc giản dị mà sâu sắc làm kim chỉ nam cho mọi quyết định công việc và đời sống.',
    occasionTag: 'phatdan',
  },
  {
    id: 'kk_06',
    category: 'kinh_ke',
    content: 'Đừng truy tìm quá khứ,\nĐừng ước vọng tương lai.\nHãy quán chiếu sâu sắc,\nPháp hiện tại ngay đây.',
    source: 'Kinh Nhất Dạ Hiền Giả',
    reflection: 'Năng lượng lớn nhất nằm ở giây phút hiện tại; làm trọn việc đang ở trước mắt sẽ tự tạo nên tương lai vững vàng.',
  },
  {
    id: 'kk_07',
    category: 'kinh_ke',
    content: 'Sắc tức thị không, không tức thị sắc;\nThọ, tưởng, hành, thức diệc phục như thị.',
    source: 'Bát Nhã Ba La Mật Đa Tâm Kinh',
    reflection: 'Mọi sự vật đều nương nhau mà sinh khởi và luôn chuyển biến; hiểu lẽ duyên sinh giúp ta bớt chấp cứng và khổ đau.',
    occasionTag: 'ram',
  },
  {
    id: 'kk_08',
    category: 'kinh_ke',
    content: 'Tâm không ngăn ngại, nên không có sợ hãi,\nXa lìa mọi mộng tưởng điên đảo.',
    source: 'Bát Nhã Ba La Mật Đa Tâm Kinh',
    reflection: 'Khi gỡ bỏ những lo âu tự vẽ ra trong đầu, tâm trí trở nên vững chãi và sáng suốt trước mọi tình huống.',
  },
  {
    id: 'kk_09',
    category: 'kinh_ke',
    content: 'Ứng vô sở trụ nhi sinh kỳ tâm.',
    source: 'Kinh Kim Cang Bát Nhã',
    reflection: 'Hành động hết mình nhưng không bám chấp cố định vào một kết quả duy nhất giúp tâm luôn linh hoạt và tự tại.',
  },
  {
    id: 'kk_10',
    category: 'kinh_ke',
    content: 'Thượng thiện nhược thủy:\nBậc thiện cao nhất giống như nước,\nLợi ích cho muôn vật mà không tranh giành.',
    source: 'Đạo Đức Kinh — Lão Tử (Chương 8)',
    reflection: 'Mềm mại nhưng bền bỉ như dòng nước: linh hoạt thích nghi mà vẫn đủ sức vượt qua mọi chướng ngại.',
  },
  {
    id: 'kk_11',
    category: 'kinh_ke',
    content: 'Hành trình vạn dặm bắt đầu từ một bước chân.',
    source: 'Đạo Đức Kinh — Lão Tử (Chương 64)',
    reflection: 'Mọi mục tiêu lớn đều trở nên khả thi ngay khi bạn bắt tay thực hiện bước nhỏ đầu tiên hôm nay.',
  },
  {
    id: 'kk_12',
    category: 'kinh_ke',
    content: 'Biết người là trí, biết mình là sáng.\nThắng người là có lực, thắng mình mới thật mạnh.',
    source: 'Đạo Đức Kinh — Lão Tử (Chương 33)',
    reflection: 'Hiểu rõ điểm mạnh và điểm yếu của chính mình là nền tảng của mọi chiến lược sống thông minh.',
  },
  {
    id: 'kk_13',
    category: 'kinh_ke',
    content: 'Biết đủ thì không nhục,\nBiết dừng thì không nguy,\nNhờ đó mà bền lâu.',
    source: 'Đạo Đức Kinh — Lão Tử (Chương 44)',
    reflection: 'Biết điểm dừng hợp lý trong đầu tư, công việc và cảm xúc giúp bảo toàn thành quả lâu dài.',
  },
  {
    id: 'kk_14',
    category: 'kinh_ke',
    content: 'Quân tử cầu chư kỷ,\nTiểu nhân cầu chư nhân.',
    source: 'Luận Ngữ — Khổng Tử (Vệ Linh Công)',
    reflection: 'Quay về soi xét và nâng cấp bản thân trước khi trách hoàn cảnh là dấu hiệu của người trưởng thành và bản lĩnh.',
  },
  {
    id: 'kk_15',
    category: 'kinh_ke',
    content: 'Học nhi bất tư tắc võng,\nTư nhi bất học tắc đãi.',
    source: 'Luận Ngữ — Khổng Tử (Vi Chính)',
    reflection: 'Học phải đi đôi với suy ngẫm và thực hành; chỉ đọc mà không ngẫm dễ mơ hồ, chỉ nghĩ mà không học dễ phiến diện.',
  },
  {
    id: 'kk_16',
    category: 'kinh_ke',
    content: 'Thiên hành kiện, quân tử dĩ tự cường bất tức.',
    source: 'Kinh Dịch — Đại Tượng Quẻ Càn',
    reflection: 'Trời đất vận hành không ngừng nghỉ; người có chí cũng tự rèn luyện bền bỉ mỗi ngày mà không nản lòng.',
    occasionTag: 'tet',
  },
  {
    id: 'kk_17',
    category: 'kinh_ke',
    content: 'Địa thế Khôn, quân tử dĩ hậu đức tải vật.',
    source: 'Kinh Dịch — Đại Tượng Quẻ Khôn',
    reflection: 'Như đất dày nâng đỡ muôn loài, bồi đắp đức độ rộng lượng giúp bạn gánh vác được trách nhiệm và phúc lộc lớn.',
  },
  {
    id: 'kk_18',
    category: 'kinh_ke',
    content: 'Thở vào, tâm tĩnh lặng.\nThở ra, miệng mỉm cười.\nAn trú trong hiện tại,\nGiờ phút đẹp tuyệt vời.',
    source: 'Thiền sư Thích Nhất Hạnh',
    reflection: 'Ba hơi thở chánh niệm giữa ngày đủ để làm dịu căng thẳng và đưa ta trở về trạng thái tỉnh thức.',
  },
  {
    id: 'kk_19',
    category: 'kinh_ke',
    content: 'Hiểu sâu thì thương lớn.\nKhông có hiểu biết thì không thể có tình thương chân thật.',
    source: 'Thiền sư Thích Nhất Hạnh',
    reflection: 'Lắng nghe để thật sự hiểu hoàn cảnh của người đối diện là chìa khóa hóa giải hầu hết mâu thuẫn trong gia đình và công việc.',
  },
  {
    id: 'kk_20',
    category: 'kinh_ke',
    content: 'Gặp duyên thuận không kiêu ngạo,\nGặp duyên nghịch chẳng nao lòng.',
    source: 'Tinh thần Trúc Lâm Yên Tử',
    reflection: 'Giữ tâm cân bằng giữa lời khen và lời chê giúp bạn đi xa mà không đánh mất phương hướng.',
  },
  {
    id: 'kk_21',
    category: 'kinh_ke',
    content: 'Phúc đức không tự nhiên đến,\nMà nảy mầm từ từng lời nói lành và việc làm tử tế mỗi ngày.',
    source: 'Lời dạy Thiền môn Việt Nam',
    reflection: 'Hôm nay hãy chọn làm một điều tốt nho nhỏ không mong cầu đền đáp để nuôi dưỡng an lành nội tâm.',
    occasionTag: 'vulan',
  },
  {
    id: 'kk_22',
    category: 'kinh_ke',
    content: 'Nước đục để yên tự lắng trong,\nTâm loạn tĩnh lại tự sáng rõ.',
    source: 'Cổ ngữ Thiền học phương Đông',
    reflection: 'Đừng vội đưa ra quyết định quan trọng khi tâm còn xao động; cho mình một khoảng lặng là đầu tư khôn ngoan.',
  },
  {
    id: 'kk_23',
    category: 'kinh_ke',
    content: 'Sáng soi lỗi mình, tối tĩnh tâm,\nNgày ngày bớt một phần chấp niệm, thêm một phần thảnh thơi.',
    source: 'Cổ ngữ Tu thân',
    reflection: 'Mỗi buổi tối tự hỏi “Hôm nay mình đã học được gì và biết ơn điều gì?” giúp giấc ngủ an yên hơn.',
    occasionTag: 'ram',
  },
  {
    id: 'kk_24',
    category: 'kinh_ke',
    content: 'Tùy duyên bất biến, bất biến tùy duyên.',
    source: 'Triết lý Phật giáo Việt Nam',
    reflection: 'Linh hoạt trong phương cách ứng xử với thời cuộc, nhưng kiên định với giá trị cốt lõi và lương tâm.',
  },
];

function getVietnamDateParts(date: Date): { year: number; month: number; day: number; key: string } {
  try {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const key = fmt.format(date); // YYYY-MM-DD
    const [y, m, d] = key.split('-').map(Number);
    if (Number.isInteger(y) && Number.isInteger(m) && Number.isInteger(d)) {
      return { year: y, month: m, day: d, key };
    }
  } catch {
    // Fallback to local wall clock
  }
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  return {
    year: y,
    month: m,
    day: d,
    key: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
  };
}

function hashDateKey(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Deterministically picks 1 quote for the Vietnam calendar date (`Asia/Ho_Chi_Minh`),
 * prioritizing occasion-matched quotes on Tết, Phật Đản, Vu Lan, Trung Thu, Mùng 1 & Rằm.
 */
export function getDailyQuoteForDate(date = new Date()): {
  quote: DailyQuoteItem;
  dateKey: string;
  occasionLabel: string | null;
} {
  const { year, month, day, key } = getVietnamDateParts(date);
  const hash = hashDateKey(key);

  let occasionTag: QuoteOccasionTag | null = null;
  let occasionLabel: string | null = null;
  try {
    const lunar = solarToLunar(day, month, year);
    if (!lunar.isLeap) {
      if (lunar.month === 1 && lunar.day >= 1 && lunar.day <= 3) {
        occasionTag = 'tet';
        occasionLabel = 'Xuân Tết Nguyên Đán';
      } else if (lunar.month === 4 && lunar.day === 15) {
        occasionTag = 'phatdan';
        occasionLabel = 'Đại lễ Phật Đản';
      } else if (lunar.month === 7 && lunar.day === 15) {
        occasionTag = 'vulan';
        occasionLabel = 'Đại lễ Vu Lan Báo Hiếu';
      } else if (lunar.month === 8 && lunar.day === 15) {
        occasionTag = 'trungthu';
        occasionLabel = 'Tết Trung Thu';
      } else if (lunar.day === 1) {
        occasionTag = 'mung1';
        occasionLabel = `Mùng 1 tháng ${lunar.month} Âm lịch`;
      } else if (lunar.day === 15) {
        occasionTag = 'ram';
        occasionLabel = `Ngày Rằm tháng ${lunar.month} Âm lịch`;
      }
    }
  } catch {
    // ignore calendar bounds edge case
  }

  if (occasionTag) {
    const tagged = DAILY_QUOTES.filter((q) => q.occasionTag === occasionTag);
    if (tagged.length > 0) {
      return {
        quote: tagged[hash % tagged.length],
        dateKey: key,
        occasionLabel,
      };
    }
  }

  return {
    quote: DAILY_QUOTES[hash % DAILY_QUOTES.length],
    dateKey: key,
    occasionLabel,
  };
}

export function getRandomQuoteExcept(
  excludeId: string,
  categoryFilter?: QuoteCategory | 'all',
): DailyQuoteItem {
  const pool =
    categoryFilter && categoryFilter !== 'all'
      ? DAILY_QUOTES.filter((q) => q.category === categoryFilter && q.id !== excludeId)
      : DAILY_QUOTES.filter((q) => q.id !== excludeId);
  const effective = pool.length > 0 ? pool : DAILY_QUOTES;
  const idx = Math.floor(Math.random() * effective.length);
  return effective[idx];
}


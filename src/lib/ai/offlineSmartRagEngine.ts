/**
 * Mode 1 — Smart Offline RAG Interpretation Engine (100% Free · 0 MB · No GPU · Zero HTTP API).
 *
 * Synthesizes deep, individualized, 4-layer plain-language Vietnamese Markdown interpretations
 * directly from structured chart/hexagram/board facts + Clean Semantic RAG over all 4/4 local
 * IndexedDB knowledge packs.
 *
 * Strictly enforces:
 * - 4-layer structure:
 *   1) Tóm tắt bức tranh chính (3–4 câu trực diện)
 *   2) Dịch thuật ngữ sang ngôn ngữ đời thường ngay cạnh mỗi sao/quẻ/cục/đất Tràng Sinh
 *   3) Giải thích tận gốc Nhân – Quả ("Vì sao bạn có đặc điểm / gặp bối cảnh này?")
 *   4) Biểu hiện đời thực & Lời khuyên hành động cụ thể
 * - ZERO debug/RAG tags (`[ID:...]`, `(DIRECT_RULE_SOURCE)`, `[Dữ kiện lá số]`, etc.)
 * - ZERO echoed commands, ZERO truncation, ZERO external API dependency.
 */

import type { UnifiedAiModuleMode } from './modulePrompts.js';
import { sanitizeAiDisplayMarkdown } from './outputSanitizer.js';
import { localRagEngine } from '../rag-local/localRagEngine.js';
import {
  buildAllAnnualPillarsFallbackMarkdown,
  buildAnnualPillarFallbackMarkdown,
  buildDeepPalaceFallbackMarkdown,
  buildFullChartSynthesisFallbackMarkdown,
  buildStructuredQaFallbackMarkdown,
  cleanZiWeiDisplayText,
  explainStarForTopic,
  extractCleanRawQuestion,
  routeZiWeiQuestion,
  truncateAtSentenceBoundary,
  type AnnualDomainKey,
  type PalaceKey,
  type QaConversationTurn,
  type ZiWeiChart,
} from '../ziwei/index.js';
import type { ClassicalRagChunk, RagDomain } from '../../types/rag.js';

/* ============================================================================
   PLAIN-LANGUAGE TRANSLATION GLOSSARIES (ZERO UNEXPLAINED JARGON)
============================================================================ */

const BRIGHTNESS_PLAIN: Record<string, string> = {
  M: 'Miếu địa — năng lượng tỏa sáng mạnh mẽ, phát huy trọn vẹn ưu điểm',
  V: 'Vượng địa — khí lực dồi dào, thuận thế vươn lên bền vững',
  Đ: 'Đắc địa — đứng đúng vị trí hợp sức, phát huy ổn định khi có môi trường tốt',
  B: 'Bình hòa — năng lượng ở mức cân bằng, tốt hay thử thách phụ thuộc lớn vào sao đi cùng và cách rèn luyện',
  H: 'Hãm địa — năng lượng dễ bị cản trở hoặc biểu hiện cực đoan hơn, cần rèn bản lĩnh và chọn môi trường phù hợp để hóa giải',
};

const MAJOR_STAR_PLAIN: Record<string, { role: string; strength: string; watchout: string; advice: string }> = {
  'Tử Vi': {
    role: 'chủ tinh của khả năng điều phối, giữ chuẩn mực và tự tôn cao',
    strength: 'có tầm nhìn bao quát, trọng thể diện, dễ trở thành chỗ dựa đáng tin cậy cho tập thể',
    watchout: 'đôi khi khó nhờ vả người khác hoặc quá cầu toàn khi kiểm soát chi tiết',
    advice: 'học cách phân quyền rõ ràng và lắng nghe góp ý trái chiều từ cộng sự giỏi',
  },
  'Thiên Cơ': {
    role: 'sao của trí tuệ linh hoạt, tư duy phân tích, hoạch định chiến lược và đổi mới',
    strength: 'nhạy bén nắm bắt quy luật, xoay xở khéo, học hỏi nhanh và giỏi lập kế hoạch',
    watchout: 'suy nghĩ nhiều dễ phân tâm, đứng trước nhiều phương án đôi khi chần chừ chọn một mũi nhọn',
    advice: 'viết tiêu chí ưu tiên ngắn gọn và chốt mốc thời gian hành động dứt khoát cho từng ý tưởng',
  },
  'Thái Dương': {
    role: 'sao của ánh sáng công khai, tinh thần trách nhiệm, sự nhiệt huyết và tinh thần sẻ chia',
    strength: 'sống quang minh, sẵn lòng gánh vác việc lớn, tạo ảnh hưởng bằng uy tín và năng lượng tích cực',
    watchout: 'dễ ôm đồm việc của người khác dẫn đến quá sức hoặc buồn lòng khi ít được ghi nhận',
    advice: 'phân bổ sức bền hợp lý, đặt ranh giới rõ giữa trách nhiệm của mình và phần việc của tập thể',
  },
  'Vũ Khúc': {
    role: 'sao của kỷ luật thực thi, tư duy thực tế, sức bền tài chính và sự quyết đoán',
    strength: 'nói đi đôi với làm, giỏi quản lý nguồn lực, bền bỉ theo đuổi mục tiêu dài hạn',
    watchout: 'giao tiếp thẳng thắn đôi lúc bị hiểu là khô khan hoặc quá nghiêm khắc với bản thân và người thân',
    advice: 'kết hợp kỷ luật sắt trong công việc với sự mềm mỏng, lắng nghe cảm xúc trong quan hệ gần gũi',
  },
  'Thiên Đồng': {
    role: 'sao của tâm hồn nhân hậu, giàu cảm xúc, yêu trải nghiệm và ưa sự hòa ái',
    strength: 'dễ tạo thiện cảm, biết tận hưởng giá trị tinh thần, linh hoạt thích nghi với nhịp sống mới',
    watchout: 'cảm hứng lên xuống theo môi trường nên dễ trì hoãn nếu thiếu áp lực tích cực hoặc mục tiêu rõ ràng',
    advice: 'xây thói quen kỷ luật nhẹ nhàng hằng ngày và chọn môi trường có đồng đội thúc đẩy tiến độ',
  },
  'Liêm Trinh': {
    role: 'sao của nguyên tắc, cá tính mạnh, óc thẩm mỹ sắc sảo và ý chí tự khẳng định',
    strength: 'giỏi tổ chức, trung thành với giá trị mình tin tưởng, có sức hút cá nhân rõ rệt',
    watchout: 'nội tâm sắc bén nên khi áp lực dễ nóng nảy, tự đặt rào cản hoặc vướng tranh chấp nguyên tắc',
    advice: 'giữ quy trình minh bạch giấy tờ, kiềm nhịp phản ứng trong 24 giờ trước các quyết định căng thẳng',
  },
  'Thiên Phủ': {
    role: 'sao của kho tàng, năng lực bảo toàn nguồn lực, sự điềm tĩnh và quản trị ổn định',
    strength: 'chín chắn, biết tích lũy, giỏi giữ nhịp bền vững và tạo cảm giác an tâm cho người xung quanh',
    watchout: 'ưa an toàn quá mức đôi khi bỏ lỡ cơ hội đột phá nếu không có yếu tố kích hoạt mới',
    advice: 'giữ quỹ dự phòng vững làm gốc rồi dành một phần nhỏ có kiểm soát để thử nghiệm hướng đi mới',
  },
  'Thái Âm': {
    role: 'sao của chiều sâu nội tâm, sự tinh tế, trực giác nhạy bén và tích lũy âm thầm',
    strength: 'quan sát sâu sắc, giàu lòng trắc ẩn, giỏi tích lũy bền bỉ về tài sản và chuyên môn',
    watchout: 'dễ suy tư nội tâm nhiều vào ban đêm hoặc lo xa thái quá khi môi trường biến động',
    advice: 'biến sự tinh tế thành kế hoạch định lượng rõ ràng và giữ giấc ngủ, nhịp nghỉ ngơi điều độ',
  },
  'Tham Lang': {
    role: 'sao của khát vọng trải nghiệm, năng lực giao tiếp rộng, đa tài và nhạy bén cơ hội',
    strength: 'năng động, giỏi kết nối xã hội, dám thử thách và dễ mở ra nhiều nguồn cơ hội mới',
    watchout: 'nhiều mối quan tâm cùng lúc dễ phân tán nguồn lực hoặc hành động theo cảm hứng ngắn hạn',
    advice: 'chọn tối đa 1–2 mục tiêu trọng tâm mỗi giai đoạn và đặt nguyên tắc quản trị rủi ro rõ ràng',
  },
  'Cự Môn': {
    role: 'sao của năng lực phản biện, nghiên cứu chuyên sâu, ngôn từ sắc bén và tìm hiểu gốc rễ',
    strength: 'nhìn ra kẽ hở người khác bỏ sót, giỏi đào sâu chuyên môn, tư vấn và phân tích vấn đề khó',
    watchout: 'lời nói thẳng và tâm lý hoài nghi cao dễ phát sinh hiểu lầm hoặc thị phi không đáng có',
    advice: 'dùng ngôn từ mang tính xây dựng, đặt câu hỏi gợi mở thay vì phê phán trực diện',
  },
  'Thiên Tướng': {
    role: 'sao của chữ tín, sự công minh, phong thái chững chạc và năng lực phối hợp điều hành',
    strength: 'trọng lời hứa, biết giữ thể diện và chuẩn mực, giỏi làm cầu nối dung hòa nhiều phía',
    watchout: 'nể nang người quen hoặc quá coi trọng hình ảnh bên ngoài khiến đôi khi chịu thiệt thòi thầm lặng',
    advice: 'giữ nguyên tắc minh bạch ngay từ đầu và chọn đồng hành cùng môi trường đề cao chính trực',
  },
  'Thiên Lương': {
    role: 'sao của tinh thần che chở, chiều sâu đạo lý, kinh nghiệm sống và khả năng hóa giải khó khăn',
    strength: 'điềm đạm, có tư chất cố vấn, sống có nguyên tắc và hay gặp quý nhân nâng đỡ lúc thử thách',
    watchout: 'dễ đóng vai người lo toan quá nhiều hoặc có xu hướng bảo thủ với cách làm quen thuộc',
    advice: 'trao quyền tự chủ cho người thân/cộng sự và cập nhật góc nhìn mới song song với kinh nghiệm cũ',
  },
  'Thất Sát': {
    role: 'sao của bản lĩnh độc lập, tinh thần tiên phong, dám đột phá và chịu áp lực cao',
    strength: 'quyết đoán, không ngại khó khăn, càng vào hoàn cảnh thử thách càng bộc lộ khí phách',
    watchout: 'tốc độ quyết định nhanh dễ dẫn đến cô độc hoặc tạo áp lực lớn cho người đi cùng',
    advice: 'bổ sung bước kiểm tra rủi ro trước khi bứt tốc và xây dựng đội ngũ hậu phương tin cậy',
  },
  'Phá Quân': {
    role: 'sao của sự cải tổ, phá vỡ lối mòn cũ để kiến tạo mô hình mới hoàn toàn',
    strength: 'tư duy đột phá, dám thay đổi mạnh mẽ, hợp vai trò tái cấu trúc và mở lối tiên phong',
    watchout: 'dễ chán sự lặp lại đơn điệu, nếu đổi hướng quá gấp dễ tốn hao công sức tích lũy cũ',
    advice: 'chỉ cải tổ khi đã có phương án kế thừa an toàn, hoàn tất trọn vẹn từng chặng trước khi mở chặng mới',
  },
};

const TRANG_SINH_PLAIN: Record<string, string> = {
  'Tràng Sinh': 'giai đoạn khởi sinh sung mãn — sức bật bền, càng kiên trì càng nảy nở',
  'Mộc Dục': 'giai đoạn đổi mới và nhạy cảm — cần giữ tâm vững trước tác động bên ngoài',
  'Quan Đới': 'giai đoạn trưởng thành và khẳng định vị thế — năng lượng hướng tới thành tựu rõ rệt',
  'Lâm Quan': 'giai đoạn chín muồi năng lực — tự chủ cao, sẵn sàng gánh vác trọng trách',
  'Đế Vượng': 'đỉnh cao nội lực — khí thế mạnh mẽ, nên đi kèm sự khiêm nhường để giữ bền',
  'Suy': 'giai đoạn cần tiết chế sức lực — làm việc bằng chiến lược thông minh thay vì dốc sức dàn trải',
  'Bệnh': 'giai đoạn nhạy cảm về nhịp nghỉ ngơi và cảm xúc — rất cần lắng nghe cơ thể và giảm áp lực thừa',
  'Tử': 'giai đoạn tĩnh tại sâu sắc — hợp làm việc chiều sâu, nghiên cứu và tránh quyết định bốc đồng',
  'Mộ': 'giai đoạn tích trữ âm thầm — giữ nguồn lực kín đáo, càng bền bỉ càng có hậu thuẫn chắc',
  'Tuyệt': 'giai đoạn chuyển giao giữa chu kỳ cũ và mới — năng lượng dễ chững lại nếu đứng một mình, cần môi trường mới và chủ động kích hoạt',
  'Thai': 'giai đoạn ấp ủ hạt giống ý tưởng — giàu tiềm năng nhưng cần thời gian nuôi dưỡng trước khi bộc phát',
  'Dưỡng': 'giai đoạn bồi đắp nền tảng — chăm chút từng bước nhỏ sẽ tạo sức bật chắc chắn về sau',
};

const MINOR_STAR_PLAIN: Record<string, string> = {
  'Lộc Tồn': 'nguồn tích lũy bền bỉ, biết giữ của và cẩn trọng trong chi tiêu',
  'Thiên Mã': 'nhịp di chuyển, cơ hội đến từ sự chủ động đi xa, đổi mới môi trường hoặc giao thương',
  'Tả Phụ': 'sự nâng đỡ từ đồng đội, cộng sự trực tiếp và khả năng phối hợp nhóm',
  'Hữu Bật': 'quý nhân hỗ trợ linh hoạt, giúp xoay chuyển tình thế khéo léo',
  'Văn Xương': 'tư duy mạch lạc, năng lực học thuật, văn bản, thi cử và lập luận chặt chẽ',
  'Văn Khúc': 'sự khéo léo trong diễn đạt, cảm thụ nghệ thuật và ứng biến linh hoạt',
  'Thiên Khôi': 'quý nhân nâng đỡ công khai, dễ gặp người dẫn dắt hoặc cơ hội nổi bật',
  'Thiên Việt': 'quý nhân trợ giúp âm thầm đúng lúc gặp bước ngoặt',
  'Hóa Lộc': 'mở rộng dòng chảy thuận lợi, tăng duyên nghề và sự hanh thông về nguồn lực',
  'Hóa Quyền': 'tăng quyền chủ động, ý chí dẫn dắt và uy tín chuyên môn',
  'Hóa Khoa': 'tăng danh tiếng học thuật, tư duy sáng suốt và khả năng hóa giải rắc rối bằng tri thức',
  'Hóa Kỵ': 'điểm nhạy cảm dễ phát sinh băn khoăn, áp lực hoặc hiểu lầm — đồng thời là động lực thúc ép bạn đào sâu sửa lỗi để trưởng thành',
  'Kình Dương': 'sự sắc bén, quyết liệt nhưng dễ va chạm nếu thiếu kiểm soát cảm xúc',
  'Đà La': 'sự bền bỉ âm thầm nhưng dễ kéo dài suy tư, trì trệ nếu không chốt hành động',
  'Hỏa Tinh': 'nhịp bùng phát nhanh, nhiệt huyết cao nhưng cần tránh vội vàng nóng nảy',
  'Linh Tinh': 'cảm xúc sâu và phản ứng nhạy bên trong, cần kênh giải tỏa áp lực lành mạnh',
  'Địa Không': 'tư duy khác biệt vượt khuôn mẫu, dễ gặp biến động bất ngờ nên càng cần kế hoạch dự phòng',
  'Địa Kiếp': 'bài học về quản trị rủi ro đột ngột, giúp tôi luyện bản lĩnh thực chiến mạnh mẽ',
  'Thiên Hình': 'tính kỷ luật nghiêm minh, trọng quy tắc, cần lưu ý tránh khắt khe quá mức',
  'Tuần': 'vành đai điều tiết năng lượng — làm chậm nhịp khởi đầu ở tiền vận nhưng giúp sàng lọc bớt xung động của sát tinh',
  'Triệt': 'điểm chuyển hướng mạnh mẽ — buộc bạn tự lập và mở lối đi riêng thay vì dựa vào nền tảng sẵn có',
  'Đào Hoa': 'sức hút cá nhân, duyên giao tiếp xã hội và gu thẩm mỹ nhạy bén',
  'Hồng Loan': 'duyên lành trong tình cảm, sự thanh lịch và tin vui dễ đến qua các mối quan hệ thân ái',
  'Thiên Hỷ': 'niềm vui tinh thần, sự cởi mở giúp không khí xung quanh thêm hòa ái, dễ đón tin lành',
  'Cô Thần': 'tính độc lập nội tâm, thích không gian riêng và suy nghĩ chín chắn trước khi gắn kết',
  'Quả Tú': 'xu hướng giữ khoảng cách cảm xúc, cần chủ động chia sẻ để tránh cảm giác đơn độc',
  'Thiên Khốc': 'sự nhạy cảm sâu sắc trước những điều chưa trọn vẹn, dễ suy tư khi gặp việc trái ý',
  'Thiên Hư': 'tâm thế hay lo xa, nhắc bạn kiểm chứng thực tế để không tự tạo áp lực thừa',
  'Tang Môn': 'nỗi bận tâm và tinh thần lo toan chu đáo, hợp chuyển hóa thành sự chuẩn bị kỹ lưỡng',
  'Bạch Hổ': 'khí chất thẳng thắn, bản lĩnh chịu áp lực tốt nhưng cần tiết chế sự căng thẳng quá mức',
  'Long Trì': 'phong thái trang nhã, óc thẩm mỹ tốt và dễ tạo ấn tượng văn minh trong môi trường sống',
  'Phượng Các': 'gu tinh tế, yêu cái đẹp và khả năng cảm nhận giá trị văn hóa – nghệ thuật rõ rệt',
  'Hoa Cái': 'tính tự tôn, phong thái thanh cao, thích sự tinh tế và có duyên với chiêm nghiệm tinh thần',
  'Quốc Ấn': 'dấu ấn uy tín, sự tin cậy trong công việc và khả năng nắm giữ vị trí có trách nhiệm',
  'Đường Phù': 'sự chỉn chu về nhà cửa, không gian làm việc và phong thái đĩnh đạc',
  'Ân Quang': 'duyên gặp sự nâng đỡ chân thành, biết ơn và nhận lại thiện ý đúng lúc cần',
  'Thiên Quý': 'phẩm chất trọng chữ tín, dễ được quý nhân tôn trọng và trao cơ hội công bằng',
  'Tam Thai': 'phong thái chững chạc, bước tiến tuần tự vững chắc khi làm việc có lộ trình',
  'Bát Tọa': 'sự điềm tĩnh, vững vàng trước biến động và khả năng giữ vị thế ổn định',
  'Thai Phụ': 'sự công nhận về năng lực, bằng cấp hoặc thành quả học thuật tích lũy',
  'Phong Cáo': 'uy tín nghề nghiệp được khẳng định qua thành tích rõ ràng và quy chuẩn minh bạch',
  'Thiên Quan': 'tinh thần ngay thẳng, chuộng sự công bằng và có thiên hướng làm việc vì lợi ích chung',
  'Thiên Phúc': 'tấm lòng thiện lương, biết sẻ chia nên thường gặp may mắn hóa giải khó khăn nhẹ nhàng',
  'Thiên Đức': 'đức tính ôn hòa, giữ chữ tín giúp giảm nhẹ tranh chấp và thu hút người thiện chí',
  'Nguyệt Đức': 'sự dịu dàng, khéo léo trong đối nhân xử thế giúp dung hòa mâu thuẫn êm thấm',
  'Phúc Đức': 'nền tảng tinh thần lạc quan, biết nhìn vào mặt tích cực để giữ cân bằng cuộc sống',
  'Long Đức': 'khí chất nhân hậu, lấy hòa khí làm gốc nên dễ vượt qua trở ngại bằng sự mềm dẻo',
  'Giải Thần': 'khả năng tháo gỡ nút thắt, giảm bớt hiểu lầm và hóa giải áp lực tinh thần đúng lúc',
  'Thiên Giải': 'điểm tựa giúp chuyển nguy thành an khi bạn giữ thái độ bình tĩnh và hành xử đúng mực',
  'Địa Giải': 'sự hỗ trợ thực tế từ hoàn cảnh giúp giảm nhẹ hao tổn khi phát sinh sự cố bất ngờ',
  'Thiên Y': 'nhạy bén trong chăm sóc sức khỏe, dưỡng sinh và khả năng tự phục hồi tốt',
  'Thiên Riêu': 'trực giác tinh nhạy, giàu sức tưởng tượng nghệ thuật nhưng cần giữ ranh giới cảm xúc rõ ràng',
  'Thái Tuế': 'ý thức nguyên tắc mạnh mẽ, thẳng thắn bảo vệ quan điểm và coi trọng lẽ phải',
  'Thiếu Dương': 'trí tuệ sáng sủa, thái độ tích cực và sẵn sàng mở lòng học hỏi cái mới',
  'Thiếu Âm': 'sự khiêm nhường, biết lùi một bước để giữ hòa khí và tính toán sâu xa',
  'Trực Phù': 'thái độ cẩn trọng, đôi khi e ngại thay đổi nên cần chủ động bước ra khỏi vùng an toàn',
  'Quan Phù': 'lưu ý giữ minh bạch giấy tờ, hợp đồng và lời nói để tránh tranh luận không đáng có',
  'Quan Phủ': 'sự rõ ràng về lý lẽ, cần tránh tranh cãi thắng thua vụn vặt gây hao tổn năng lượng',
  'Tử Phù': 'nhắc nhở giữ sự tỉnh táo trước cảm xúc chán nản và chọn môi trường sống giàu sinh khí',
  'Tuế Phá': 'cá tính dám phản biện cái cũ, cần chuyển hóa thành tinh thần cải tiến mang tính xây dựng',
  'Điếu Khách': 'tính hào sảng, chuộng giao lưu nhưng nên quản lý thời gian và chi tiêu có giới hạn',
  'Bệnh Phù': 'lời nhắc giữ nhịp nghỉ ngơi điều độ, không để căng thẳng tích tụ làm giảm thể lực',
  'Bác Sĩ': 'tư duy ham học hỏi, sự thông tuệ và khả năng xử lý vấn đề bằng kiến thức nền tảng',
  'Lực Sĩ': 'sức bền hành động và tinh thần xông xáo, hiệu quả nhất khi đi cùng kế hoạch rõ ràng',
  'Thanh Long': 'khí sắc tươi sáng, cơ hội hanh thông đến từ lời nói khéo léo và thái độ cởi mở',
  'Tiểu Hao': 'nhịp chi tiêu linh hoạt cho trải nghiệm và đối ngoại, nên đặt ngân sách trần hằng tháng',
  'Đại Hao': 'dòng dịch chuyển tài chính biên độ lớn — hợp đầu tư có kỷ luật, tránh quyết định bốc đồng',
  'Tướng Quân': 'khí thế quyết đoán, tinh thần tiên phong dẫn đầu nhưng cần biết lắng nghe cộng sự',
  'Tấu Thư': 'khả năng diễn đạt lưu loát, trình bày văn bản thuyết phục và giao tiếp tinh tế',
  'Phi Liêm': 'tốc độ triển khai nhanh nhạy, cần tránh nóng vội hay để lời đồn ảnh hưởng tâm lý',
  'Hỷ Thần': 'tâm thế vui vẻ, mang lại cảm giác dễ chịu và tin lành trong giao tiếp thường ngày',
  'Phục Binh': 'lời nhắc quan sát kỹ chi tiết ẩn sau bề mặt, thận trọng khi ký kết hoặc tin lời hứa vội',
  'Thiên Không': 'tư duy sáng tạo vượt khuôn khổ, nhắc bạn giữ chân trên mặt đất khi theo đuổi lý tưởng lớn',
  'Kiếp Sát': 'áp lực cạnh tranh bất ngờ giúp rèn phản xạ nhanh, nên giữ phương án dự phòng an toàn',
  'Lưu Hà': 'nhạy cảm với môi trường di chuyển và cảm xúc, nên giữ tâm tĩnh và thận trọng đi lại',
  'Thiên La': 'cảm giác vướng bận quy chuẩn, cần chủ động tháo gỡ từng nút thắt thay vì ôm lo kéo dài',
  'Địa Võng': 'những ràng buộc trách nhiệm xung quanh, đòi hỏi sự kiên nhẫn và cách giải quyết khéo léo',
  'Phá Toái': 'tính kiên định đôi khi cứng rắn, nên giữ thái độ linh hoạt để tránh va chạm nhỏ làm hỏng việc lớn',
  'Đẩu Quân': 'sự chặt chẽ trong quản lý chi tiết và tính kỷ luật cao đối với nguyên tắc cá nhân',
  'Thiên Tài': 'năng lực tự tạo giá trị bằng thực tài và thái độ sống chân thành',
  'Thiên Thọ': 'sự chín chắn, điềm đạm và lối sống hướng tới bền vững lâu dài',
  'Thiên Thương': 'bài học về sự đồng cảm và chăm sóc giới hạn chịu đựng của bản thân',
  'Thiên Sứ': 'lời nhắc giữ kỷ luật sống lành mạnh và ứng xử chuẩn mực trong các cam kết',
  'Thiên Trù': 'gu thưởng thức tinh tế, sự chu đáo trong chăm lo đời sống vật chất và tiếp đãi',
  'Tử Phủ': 'nền tảng vững vàng và phong thái khoan hòa',
};

const PALACE_LIFE_ROLE: Record<string, { domain: string; focus: string }> = {
  'Mệnh': { domain: 'bản chất cốt lõi, khí chất, lối tư duy và cách bạn tự định vị cuộc đời', focus: 'tính cách gốc, điểm mạnh nội tại và bài học rèn luyện bản thân' },
  'Huynh Đệ': { domain: 'anh chị em, bạn đồng hành thân cận và mạng lưới cộng sự ngang hàng', focus: 'cách chia sẻ trách nhiệm, hợp tác và giữ ranh giới tài chính minh bạch' },
  'Phu Thê': { domain: 'tình duyên, hôn nhân, tiêu chuẩn chọn bạn đời và nhịp đồng hành dài hạn', focus: 'sự thấu hiểu cảm xúc, cách xử lý khác biệt và nuôi dưỡng tin cậy' },
  'Tử Tức': { domain: 'con cái, thế hệ kế cận, học trò và các dự án sáng tạo bạn ấp ủ', focus: 'phong cách nuôi dạy, dẫn dắt và cân bằng kỳ vọng' },
  'Tài Bạch': { domain: 'dòng tiền, năng lực kiếm tiền, thói quen quản lý và tư duy tài chính', focus: 'cách tạo nguồn thu bền vững, kiểm soát rủi ro và giữ kỷ luật tích lũy' },
  'Tật Ách': { domain: 'nhịp sức khỏe thể chất – tinh thần và cách cơ thể phản ứng trước áp lực', focus: 'thói quen dưỡng sinh, giải tỏa căng thẳng và phòng ngừa kiệt sức' },
  'Thiên Di': { domain: 'môi trường xã hội bên ngoài, giao tiếp rộng, di chuyển và cơ hội lập nghiệp xa', focus: 'hình ảnh cá nhân trước cộng đồng và cách thích nghi khi mở rộng không gian sống' },
  'Nô Bộc': { domain: 'bạn bè, đồng nghiệp, khách hàng, đối tác và cấp dưới', focus: 'chọn bạn mà chơi, phân định rõ tình cảm và cam kết công việc' },
  'Quan Lộc': { domain: 'sự nghiệp, chuyên môn, môi trường công việc và con đường phát triển danh tiếng', focus: 'vị trí phù hợp năng lực, cách tạo giá trị khác biệt và xây uy tín lâu dài' },
  'Điền Trạch': { domain: 'nhà cửa, không gian sống, tài sản tích lũy cố định và nền nếp gia đình', focus: 'xây dựng tổ ấm vững chãi và chiến lược tích sản dài hạn' },
  'Phúc Đức': { domain: 'đời sống tinh thần, tâm an, phúc phần gia đạo và chiều sâu giá trị sống', focus: 'nuôi dưỡng nội tâm bình tĩnh, lối sống thiện lành và khả năng hồi phục năng lượng' },
  'Phụ Mẫu': { domain: 'cha mẹ, người lớn tuổi, cấp trên trực tiếp và môi trường giáo dục nền tảng', focus: 'cách tiếp nhận kinh nghiệm thế hệ trước và đối thoại tôn trọng với cấp trên' },
};

/* ============================================================================
   STRUCTURED CONTEXT PARSER
============================================================================ */

interface ParsedPalaceRow {
  name: string;
  headerMeta: string;
  majors: Array<{ name: string; brightness?: string; tuHoa?: string }>;
  isVcd: boolean;
  borrowedText?: string;
  goodStars: string[];
  badStars: string[];
  trangSinh?: string;
  hasTuan: boolean;
  hasTriet: boolean;
  isMenh: boolean;
  isThan: boolean;
  daiHan?: string;
}

function extractLineValue(text: string, regex: RegExp): string {
  const m = text.match(regex);
  return m?.[1]?.trim() ?? '';
}

function parseStarTokens(raw: string): Array<{ name: string; brightness?: string; tuHoa?: string }> {
  if (!raw || /Vô Chính Diệu/i.test(raw)) return [];
  return raw
    .split(/,(?![^[\]]*\])/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((item) => {
      const m = item.match(/^([^([\]]+?)(?:\s*\(([^)]+)\))?(?:\s*\[([^\]]+)\])?$/);
      if (!m) return { name: item };
      return {
        name: m[1].trim(),
        brightness: m[2]?.trim(),
        tuHoa: m[3]?.trim(),
      };
    });
}

function parsePalacesFromContext(context: string): ParsedPalaceRow[] {
  const rows: ParsedPalaceRow[] = [];
  const lines = context.replace(/\r\n?/g, '\n').split('\n');
  let current: ParsedPalaceRow | null = null;

  for (const line of lines) {
    const trimmed = line.trim();
    const headerMatch = trimmed.match(/^-\s*Cung\s+([^(|]+)\(([^)]+)\)(.*)$/i);
    if (headerMatch) {
      if (current) rows.push(current);
      const name = headerMatch[1].trim();
      const meta = headerMatch[2].trim();
      const tail = headerMatch[3] || '';
      const dh = tail.match(/Đại Hạn\s+([0-9–-]+\s*tuổi)/i)?.[1];
      const ts = tail.match(/Vòng Tràng Sinh:\s*([^|\n]+)/i)?.[1]?.trim();
      current = {
        name,
        headerMeta: meta,
        majors: [],
        isVcd: /Vô Chính Diệu/i.test(meta),
        goodStars: [],
        badStars: [],
        trangSinh: ts && ts !== '—' ? ts : undefined,
        hasTuan: /Có Tuần/i.test(meta),
        hasTriet: /Có Triệt/i.test(meta),
        isMenh: /An Mệnh/i.test(meta),
        isThan: /An Thân/i.test(meta),
        daiHan: dh,
      };
      continue;
    }
    if (!current) continue;
    if (/^Chính tinh:/i.test(trimmed)) {
      const rest = trimmed.replace(/^Chính tinh:\s*/i, '');
      const [mainPart, borrowPart] = rest.split('|');
      if (/Vô Chính Diệu/i.test(mainPart)) {
        current.isVcd = true;
      } else {
        current.majors = parseStarTokens(mainPart);
      }
      if (borrowPart) current.borrowedText = borrowPart.trim();
    } else if (/^Cát\/phụ tinh:/i.test(trimmed)) {
      const rest = trimmed.replace(/^Cát\/phụ tinh:\s*/i, '').trim();
      if (rest && rest !== 'Không có') {
        current.goodStars = rest.split(',').map((s) => s.replace(/\([^)]*\)/g, '').trim()).filter(Boolean);
      }
    } else if (/^Sát\/hung tinh:/i.test(trimmed)) {
      const rest = trimmed.replace(/^Sát\/hung tinh:\s*/i, '').trim();
      if (rest && rest !== 'Không có') {
        current.badStars = rest.split(',').map((s) => s.replace(/\([^)]*\)/g, '').trim()).filter(Boolean);
      }
    }
  }
  if (current) rows.push(current);
  return rows;
}

function explainStarPlain(name: string, brightness?: string, tuHoa?: string): string {
  const info = MAJOR_STAR_PLAIN[name];
  const brPlain = brightness && BRIGHTNESS_PLAIN[brightness] ? ` (${BRIGHTNESS_PLAIN[brightness]})` : '';
  const hoaPlain = tuHoa
    ? ` — kết hợp **${tuHoa}** (${tuHoa
        .split(',')
        .map((h) => MINOR_STAR_PLAIN[h.trim()] || 'tăng cường mức độ tác động của sao')
        .join('; ')})`
    : '';

  if (info) {
    return `**${name}**${brPlain}: đại diện cho ${info.role}. Điểm sáng là ${info.strength}; mặt cần cân bằng là ${info.watchout}${hoaPlain}.`;
  }
  const minor = MINOR_STAR_PLAIN[name];
  if (minor) {
    return `**${name}**${brPlain}: mang ý nghĩa ${minor}${hoaPlain}.`;
  }
  return `**${name}**${brPlain}: bổ trợ thêm sắc thái riêng cho cung vị này${hoaPlain}.`;
}

function formatCleanRagInspiration(chunks: ClassicalRagChunk[]): string {
  if (!chunks.length) return '';
  const picked = chunks.slice(0, 2);
  const lines = picked
    .map((c) => {
      const cleanVi = truncateAtSentenceBoundary(
        sanitizeAiDisplayMarkdown(c.content_vi || ''),
        280,
      );
      const cleanZh = truncateAtSentenceBoundary(
        sanitizeAiDisplayMarkdown(c.content_zh || ''),
        140,
      );
      if (!cleanVi && !cleanZh) return '';
      const quote = cleanZh ? `> *“${cleanZh}”*\n>\n` : '';
      return `${quote}- **Góc nhìn từ ${c.source_book} (${c.chapter || c.title}):** ${cleanVi}`;
    })
    .filter(Boolean);
  if (lines.length === 0) return '';
  return `\n## Góc đối chiếu cổ thư\n\n${lines.join('\n\n')}`;
}

const INTRO_GLOSSARY_CHUNK_IDS = new Set([
  'zw-rule-12-cung-than',
  'zw-rule-lien-cung',
  'bazi-core-rules',
]);

async function retrieveCleanRag(
  query: string,
  preferredDomains?: RagDomain[],
  options?: { strictDomain?: boolean; minScore?: number; excludeIntroDefinitions?: boolean },
): Promise<ClassicalRagChunk[]> {
  try {
    await localRagEngine.ensureInitialized();
    const strictDomain = options?.strictDomain ?? false;
    const minScore = options?.minScore ?? 0;
    const excludeIntro = options?.excludeIntroDefinitions ?? false;

    const primaryDomain =
      strictDomain && preferredDomains && preferredDomains.length === 1
        ? preferredDomains[0]
        : undefined;

    const res = await localRagEngine.search({
      query,
      domain: primaryDomain,
      module: primaryDomain === 'ziwei' ? 'ziwei' : undefined,
      page: 1,
      pageSize: 12,
    });

    let items = res.items;

    if (preferredDomains && preferredDomains.length > 0) {
      const allowedSet = new Set<RagDomain>(preferredDomains);
      const domainFiltered = items.filter((it) => {
        const doms = it.domains ?? [];
        const matchesAllowed = doms.some((d) => allowedSet.has(d));
        if (!matchesAllowed) return false;
        // Strict cross-domain isolation: ZiWei queries must NEVER include I Ching / Tarot / Poetry chunks
        if (
          strictDomain &&
          allowedSet.has('ziwei') &&
          !allowedSet.has('iching') &&
          doms.some((d) =>
            ['iching', 'liuyao', 'tarot', 'meihua', 'qimen', 'poetry'].includes(d),
          )
        ) {
          return false;
        }
        return true;
      });
      items = strictDomain ? domainFiltered : domainFiltered.length > 0 ? domainFiltered : items;
    }

    if (excludeIntro) {
      items = items.filter((it) => !INTRO_GLOSSARY_CHUNK_IDS.has(it.id));
    }

    if (minScore > 0) {
      items = items.filter((it) => it.score >= minScore);
    }

    return items.slice(0, 3);
  } catch {
    return [];
  }
}

/* ============================================================================
   MODULE-SPECIFIC 4-LAYER PLAIN-LANGUAGE SYNTHESIZERS
============================================================================ */

function buildOverviewMarkdown(ctx: string, ragChunks: ClassicalRagChunk[]): string {
  const fullName = extractLineValue(ctx, /Họ tên:\s*([^|\n]+)/i) || 'Mệnh chủ';
  const yinYang = extractLineValue(ctx, /Âm Dương:\s*([^\n|]+)/i) || 'Âm Dương cân đối';
  const banMenh = extractLineValue(ctx, /Bản Mệnh Nạp Âm:\s*([^|\n]+)/i) || 'Bản mệnh đang xét';
  const cuc = extractLineValue(ctx, /Ngũ Hành Cục:\s*([^\n]+)/i) || 'Cục ngũ hành';
  const menhCuc = extractLineValue(ctx, /Tương quan Mệnh – Cục:\s*([^\n]+)/i);
  const menhLoc = extractLineValue(ctx, /Cung Mệnh đóng tại\s*([^|\n]+)/i);
  const thanCu = extractLineValue(ctx, /Thân cư cung\s*([^|\n]+)/i) || 'cung chức năng';
  const targetYear = extractLineValue(ctx, /Năm đang xem vận hạn:\s*([^|\n]+)/i);
  const activeDaiHan = extractLineValue(ctx, /Đại Hạn hiện tại:\s*([^|\n]+)/i);
  const luuThaiTue = extractLineValue(ctx, /Lưu Thái Tuế tại cung\s*([^\n]+)/i);

  const palaces = parsePalacesFromContext(ctx);
  const byName = (k: string) => palaces.find((p) => p.name.toLowerCase() === k.toLowerCase());
  const pMenh = byName('Mệnh') ?? palaces.find((p) => p.isMenh);
  const pQuan = byName('Quan Lộc');
  const pTai = byName('Tài Bạch');
  const pPhuThe = byName('Phu Thê');
  const pPhuc = byName('Phúc Đức');
  const pDi = byName('Thiên Di');
  const pTat = byName('Tật Ách');
  const pDien = byName('Điền Trạch');

  const menhStarsLabel = pMenh?.isVcd
    ? `Vô Chính Diệu (${pMenh.borrowedText || 'mượn chính tinh từ đối cung'})`
    : pMenh?.majors.map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}`).join(', ') || 'Chính tinh bản mệnh';

  const describeAxis = (label: string, a?: ParsedPalaceRow, b?: ParsedPalaceRow) => {
    const parts: string[] = [];
    for (const p of [a, b]) {
      if (!p) continue;
      const starSummary = p.isVcd
        ? `**Cung ${p.name}** thuộc thế **Vô Chính Diệu** (không có chính tinh đứng trực tiếp, nên chịu ảnh hưởng mạnh từ môi trường và chính tinh đối cung chiếu sang${p.hasTuan || p.hasTriet ? '; có Tuần/Triệt đóng vai trò sàng lọc biến động' : ''})`
        : `**Cung ${p.name}** có ${p.majors.map((m) => `**${m.name}**${m.brightness ? ` (${m.brightness})` : ''}`).join(' và ')} làm trục chính${p.goodStars.length ? `, được hỗ trợ bởi ${p.goodStars.slice(0, 3).join(', ')}` : ''}${p.badStars.length ? `; đồng thời lưu ý áp lực từ ${p.badStars.slice(0, 2).join(', ')}` : ''}`;
      const tsNote = p.trangSinh && TRANG_SINH_PLAIN[p.trangSinh]
        ? ` Năng lượng cung đang ở đất **${p.trangSinh}** (${TRANG_SINH_PLAIN[p.trangSinh]}).`
        : '';
      parts.push(`${starSummary}.${tsNote}`);
    }
    return `### ${label}\n\n${parts.join(' ')}`;
  };

  const firstMajor = pMenh?.majors[0];
  const firstMajorInfo = firstMajor ? MAJOR_STAR_PLAIN[firstMajor.name] : null;
  const menhCucExplain = menhCuc
    ? `Tương quan giữa Bản Mệnh (**${banMenh}**) và Ngũ Hành Cục (**${cuc}**) đang ở thế **${menhCuc}** — điều này giải thích trực tiếp nhịp tiêu hao hay thuận lực của bạn khi bước ra hoàn cảnh thực tế.`
    : `Bản Mệnh **${banMenh}** kết hợp **${cuc}** tạo nền tảng vận hành riêng giữa nội lực cá nhân và môi trường bên ngoài.`;

  const thanExplain =
    thanCu === 'Mệnh'
      ? 'Vì **Thân cư Mệnh**, tính cách cốt lõi và định hướng sống của bạn giữ độ nhất quán rất cao từ trẻ tới hậu vận; một khi đã tin vào giá trị nào, bạn hiếm khi đổi hướng giữa chừng.'
      : `Vì **Thân cư cung ${thanCu}**, bước sang giai đoạn sau 30 tuổi, trọng tâm đời sống và thước đo thành công của bạn sẽ dịch chuyển rõ nét về phương diện **${PALACE_LIFE_ROLE[thanCu]?.domain || thanCu}**.`;

  return [
    `## Tóm tắt cốt lõi`,
    ``,
    `Lá số của **${fullName}** (${yinYang}) mang nền tảng **${banMenh}**, vận hành theo **${cuc}** với Cung Mệnh đóng tại **${menhLoc || 'vị trí bản mệnh'}** (${menhStarsLabel}) và **Thân cư ${thanCu}**.`,
    `${menhCucExplain} Nhìn tổng thể cả cuộc đời, bạn phát huy tốt nhất khi nắm rõ cơ chế tương tác giữa nền tảng gốc tại Mệnh với 4 trục trụ cột Sự nghiệp – Tài chính – Gia đạo – Sức khỏe thay vì chạy theo lối đi ngắn hạn.`,
    ``,
    `## 1. Thế đứng tổng thể: Mệnh – Thân – Cục & Cách cục chủ đạo`,
    ``,
    `- **Tương quan Mệnh – Cục:** ${menhCucExplain} Khi hiểu quy luật này, bạn sẽ biết lúc nào nên chủ động tiến công và lúc nào cần tích lũy nền tảng trước khi mở rộng.`,
    `- **Dịch chuyển Tiền vận → Hậu vận (Mệnh – Thân):** ${thanExplain}`,
    firstMajor && firstMajorInfo
      ? `- **Khí chất dẫn đường tại Mệnh:** Chính tinh **${firstMajor.name}** là ${firstMajorInfo.role}. Điều này tạo nên điểm sáng lớn nhất là ${firstMajorInfo.strength}, song cũng nhắc bạn để ý ${firstMajorInfo.watchout}.`
      : `- **Cấu trúc Mệnh linh hoạt:** Cung Mệnh mang tính thích ứng cao theo hoàn cảnh, đòi hỏi bạn chủ động chọn môi trường văn minh và cộng sự đáng tin cậy để kích hoạt tiềm năng.`,
    ``,
    `## 2. Bốn trục trụ cột của cuộc đời`,
    ``,
    describeAxis('Sự nghiệp & Chuyên môn (Trục Quan Lộc – Mệnh)', pQuan, pMenh),
    ``,
    describeAxis('Tài chính & Tích lũy (Trục Tài Bạch – Điền Trạch)', pTai, pDien),
    ``,
    describeAxis('Tình duyên & Gia đạo (Trục Phu Thê – Phúc Đức)', pPhuThe, pPhuc),
    ``,
    describeAxis('Môi trường xã hội & Nhịp dưỡng sinh (Trục Thiên Di – Tật Ách)', pDi, pTat),
    ``,
    `## 3. Điểm mạnh cốt lõi & Điểm nghẽn cần hóa giải`,
    ``,
    `- **Điểm mạnh cốt lõi:** Bạn có lợi thế tự nhiên ở sự kết hợp giữa ${menhStarsLabel} với các cát tinh hội chiếu (${(pMenh?.goodStars ?? []).slice(0, 4).join(', ') || 'các sao trợ lực trong Tam Phương Tứ Chính'}). Khi đặt đúng môi trường cần tính chuyên sâu và chữ tín, năng lực của bạn được ghi nhận bền vững.`,
    `- **Điểm nghẽn cần lưu ý:** Các yếu tố thử thách (${(pMenh?.badStars ?? []).slice(0, 3).join(', ') || 'sát tinh hoặc Tuần/Triệt tại trục liên cung'}) thường xuất hiện dưới dạng áp lực tâm lý, nóng vội khi đổi hướng hoặc dễ hao lực vì ôm đồm nhiều việc cùng lúc.`,
    ``,
    `## 4. Nhịp vận trình giai đoạn hiện tại`,
    ``,
    `- **Bối cảnh vận hạn:** ${targetYear ? `Năm **${targetYear}**` : 'Giai đoạn hiện tại'}${activeDaiHan ? `, bạn đang đi trong **Đại Hạn ${activeDaiHan}**` : ''}${luuThaiTue ? ` với **Lưu Thái Tuế tại cung ${luuThaiTue}**` : ''}.`,
    `- **Ý nghĩa thực tế:** Đại Hạn quyết định xu hướng lớn suốt 10 năm, còn Lưu Niên chỉ ra mảng việc nổi bật nhất trong năm nay. Hãy ưu tiên củng cố đúng trọng tâm cung Đại Hạn và Lưu Thái Tuế thay vì mở quá nhiều mặt trận dàn trải.`,
    formatCleanRagInspiration(ragChunks),
    ``,
    `## Tổng kết & Chiến lược sống dài hạn`,
    ``,
    `1. **Chọn đúng môi trường kích hoạt sở trường:** ${firstMajorInfo ? firstMajorInfo.advice.charAt(0).toUpperCase() + firstMajorInfo.advice.slice(1) : 'Ưu tiên môi trường đề cao kỷ luật, minh bạch và hợp tác dài hạn'}.`,
    `2. **Quản trị năng lượng & tài chính theo chu kỳ:** Luôn duy trì quỹ dự phòng an toàn song song với kế hoạch phát triển chuyên môn rõ ràng để không bị động khi vận hạn chuyển nhịp.`,
    `3. **Nuôi dưỡng trục Phúc Đức – Gia đạo:** Dành thời gian cố định cho gia đình, giấc ngủ và tĩnh tâm mỗi tuần — đây chính là “bộ giảm xóc” bền vững nhất cho toàn bộ lá số.`,
  ].join('\n');
}

function buildMenhPalaceMarkdown(ctx: string, ragChunks: ClassicalRagChunk[]): string {
  const fullName = extractLineValue(ctx, /Họ tên:\s*([^|\n]+)/i) || 'Mệnh chủ';
  const menhLine = extractLineValue(ctx, /Cung Mệnh đóng tại\s*([^|\n]+)/i);
  const palaces = parsePalacesFromContext(ctx);
  const pMenh = palaces.find((p) => p.isMenh || p.name.toLowerCase() === 'mệnh') ?? palaces[0];

  const majors = pMenh?.majors ?? [];
  const goodStars = pMenh?.goodStars ?? [];
  const badStars = pMenh?.badStars ?? [];
  const trangSinh = pMenh?.trangSinh || extractLineValue(ctx, /Vòng Tràng Sinh:\s*([^\n|]+)/i);
  const tsPlain = trangSinh && TRANG_SINH_PLAIN[trangSinh] ? TRANG_SINH_PLAIN[trangSinh] : 'tạo nhịp điều tiết năng lượng riêng cho cung Mệnh';

  const starDissection = majors.length
    ? majors.map((s) => `- ${explainStarPlain(s.name, s.brightness, s.tuHoa)}`).join('\n')
    : `- **Cung Mệnh Vô Chính Diệu** (không có chính tinh tọa thủ trực tiếp): điều này không phải là “thiếu năng lực”, mà nghĩa là bản chất của bạn rất linh hoạt, dễ học hỏi tinh hoa từ môi trường và chịu ảnh hưởng sâu từ chính tinh ở đối cung Thiên Di chiếu về (${pMenh?.borrowedText || 'cần chú trọng chọn môi trường phát triển phù hợp'}).`;

  const minorGoodBlock = goodStars.length
    ? goodStars.slice(0, 6).map((s) => `- ${explainStarPlain(s)}`).join('\n')
    : '- Cung Mệnh thiên về tự lực cánh sinh, càng rèn kỷ luật cá nhân thì nội lực càng vững.';

  const minorBadBlock = badStars.length || pMenh?.hasTuan || pMenh?.hasTriet
    ? [
        ...badStars.slice(0, 5).map((s) => `- ${explainStarPlain(s)}`),
        ...(pMenh?.hasTuan ? [`- ${explainStarPlain('Tuần')}`] : []),
        ...(pMenh?.hasTriet ? [`- ${explainStarPlain('Triệt')}`] : []),
      ].join('\n')
    : '- Ít sát tinh xung phá trực tiếp tại Mệnh, giúp tâm tính tương đối ổn định và ít dao động cực đoan.';

  const primaryStar = majors[0];
  const primaryAdvice = primaryStar && MAJOR_STAR_PLAIN[primaryStar.name]
    ? MAJOR_STAR_PLAIN[primaryStar.name].advice
    : 'xây dựng bộ nguyên tắc cá nhân rõ ràng và chọn môi trường cộng sự chất lượng cao';

  return [
    `## Tóm tắt cốt lõi Cung Mệnh`,
    ``,
    `**Cung Mệnh** của **${fullName}** đóng tại **${pMenh?.headerMeta || menhLine || 'vị trí bản mệnh'}** — đây là trung tâm định hình khí chất, cách suy nghĩ, phản xạ cảm xúc và phong cách ra quyết định suốt cuộc đời bạn.`,
    majors.length
      ? `Sự hiện diện của **${majors.map((m) => `${m.name}${m.brightness ? ` (${m.brightness})` : ''}`).join(' và ')}** kết hợp với đất **${trangSinh || 'Tràng Sinh bản cung'}** tạo nên một cá tính vừa có điểm tựa riêng, vừa có những bài học tôi luyện đặc trưng mà chỉ khi hiểu rõ gốc rễ bạn mới làm chủ trọn vẹn.`
      : `Thế **Vô Chính Diệu** tại Mệnh kết hợp đất **${trangSinh || 'Tràng Sinh bản cung'}** tạo nên tâm thế cởi mở, khả năng thích nghi cao và năng lực hấp thụ ảnh hưởng mạnh từ môi trường sống xung quanh.`,
    ``,
    `## 1. Giải mã Chính tinh tọa thủ — Cốt cách & Nội tâm`,
    ``,
    starDissection,
    ``,
    `## 2. Cơ chế Cát tinh nâng đỡ & Sát tinh thử thách tại Cung Mệnh`,
    ``,
    `### Những yếu tố nâng đỡ (Cát tinh & Điểm sáng)`,
    minorGoodBlock,
    ``,
    `### Những yếu tố tạo áp lực (Sát tinh, Tuần/Triệt & Cách hóa giải)`,
    minorBadBlock,
    ``,
    `## 3. Tác động của Vòng Tràng Sinh & Ngũ hành cung vị`,
    ``,
    `- **Đất ${trangSinh || 'Tràng Sinh'}:** Trong Tử Vi, vòng Tràng Sinh mô tả cách năng lượng cung Mệnh vận hành theo nhịp sinh học. Ở vị trí **${trangSinh || 'hiện tại'}**, ý nghĩa đời thường là **${tsPlain}**.`,
    `- **Vì sao điều này quan trọng với bạn?** Cùng một bộ sao, người đứng ở đất vượng khí thường bộc lộ sức bật ra ngoài nhanh, còn người ở đất tĩnh hoặc chuyển giao lại cần chiến lược thông minh, bền bỉ và môi trường phù hợp để kích hoạt tối đa tài năng.`,
    ``,
    `## 4. Biểu hiện thực tế trong đời sống hằng ngày`,
    ``,
    `- **Trong cách ra quyết định:** Bạn có xu hướng cân nhắc dựa trên ${primaryStar ? `tính chất của **${primaryStar.name}** (${MAJOR_STAR_PLAIN[primaryStar.name]?.role || 'trục tư duy chủ đạo'})` : 'sự quan sát thực tế từ môi trường xung quanh'}, đồng thời chịu tác động rõ từ các cung Tam Hợp (Tài Bạch – Quan Lộc) và đối cung Thiên Di.`,
    `- **Trong giao tiếp & hợp tác:** Điểm dễ được yêu quý là sự chân thành và năng lực thực chất; điểm dễ gây mệt mỏi cho chính bạn là tự tạo áp lực quá mức hoặc phản ứng căng khi gặp người trái nguyên tắc.`,
    formatCleanRagInspiration(ragChunks),
    ``,
    `## Tổng kết & Lộ trình rèn luyện Cung Mệnh`,
    ``,
    `1. **Phát huy đúng sở trường gốc:** Hãy ${primaryAdvice}.`,
    `2. **Chuyển hóa sát tinh thành bản lĩnh:** Mỗi khi cảm thấy nóng vội, hoài nghi hoặc quá sức, hãy tạm dừng 10 phút để tách cảm xúc khỏi dữ kiện thực tế trước khi chốt việc quan trọng.`,
    `3. **Giữ nhịp năng lượng bền:** Sắp xếp lịch làm việc theo khối tập trung xen kẽ thời gian phục hồi tinh thần, tránh đốt sức ngắn hạn rồi hụt hơi.`,
  ].join('\n');
}

function buildPalaceDeepMarkdown(ctx: string, title: string, ragChunks: ClassicalRagChunk[]): string {
  const palaces = parsePalacesFromContext(ctx);
  const matchedPalaceName =
    Object.keys(PALACE_LIFE_ROLE).find((k) => title.toLowerCase().includes(k.toLowerCase())) ||
    palaces[0]?.name ||
    'Mệnh';
  const target = palaces.find((p) => p.name.toLowerCase() === matchedPalaceName.toLowerCase()) ?? palaces[0];
  const roleInfo = PALACE_LIFE_ROLE[matchedPalaceName] ?? {
    domain: 'một phương diện trọng yếu trong đời sống',
    focus: 'nắm rõ quy luật vận hành và chủ động điều chỉnh hành vi',
  };

  if (matchedPalaceName === 'Mệnh') {
    return buildMenhPalaceMarkdown(ctx, ragChunks);
  }

  const majors = target?.majors ?? [];
  const goodStars = target?.goodStars ?? [];
  const badStars = target?.badStars ?? [];
  const trangSinh = target?.trangSinh || '';
  const tsPlain = trangSinh && TRANG_SINH_PLAIN[trangSinh] ? TRANG_SINH_PLAIN[trangSinh] : '';

  return [
    `## Tóm tắt cốt lõi Cung ${matchedPalaceName}`,
    ``,
    `**Cung ${matchedPalaceName}** phản ánh trực tiếp **${roleInfo.domain}**. Trên lá số của bạn, cung này đóng tại **${target?.headerMeta || 'vị trí bản cung'}** với ${majors.length ? `chính tinh **${majors.map((m) => `${m.name}${m.brightness ? ` (${m.brightness})` : ''}`).join(' – ')}**` : 'thế **Vô Chính Diệu** (linh hoạt theo hoàn cảnh và chính tinh đối cung chiếu sang)'}.`,
    `Điều cốt lõi bạn cần nắm là **${roleInfo.focus}**, kết hợp hài hòa giữa ưu điểm cát tinh sẵn có và biện pháp quản trị những yếu tố gây biến động.`,
    ``,
    `## 1. Giải nghĩa sao tọa thủ sang ngôn ngữ đời thường`,
    ``,
    majors.length
      ? majors.map((s) => `- ${explainStarPlain(s.name, s.brightness, s.tuHoa)}`).join('\n')
      : `- **Vô Chính Diệu tại Cung ${matchedPalaceName}:** Không có chính tinh cố định đứng sẵn, nên kết quả ở lĩnh vực này phụ thuộc rất lớn vào môi trường bạn chọn, người đồng hành và chính tinh từ đối cung chiếu về (${target?.borrowedText || 'tính linh hoạt cao'}).`,
    goodStars.length ? `\n- **Các cát tinh hỗ trợ:** ${goodStars.slice(0, 5).map((s) => explainStarPlain(s)).join(' ')}` : '',
    badStars.length || target?.hasTuan || target?.hasTriet
      ? `\n- **Các yếu tố cần lưu tâm:** ${[...badStars.slice(0, 4), ...(target?.hasTuan ? ['Tuần'] : []), ...(target?.hasTriet ? ['Triệt'] : [])].map((s) => explainStarPlain(s)).join(' ')}`
      : '',
    ``,
    `## 2. Vì sao lại sinh ra kết quả thực tế như vậy?`,
    ``,
    `- **Cơ chế tương tác sao:** Khi cát tinh và sát tinh cùng tác động lên **Cung ${matchedPalaceName}**, kết quả không bao giờ “toàn tốt” hay “toàn xấu” mà vận hành theo nguyên tắc điều kiện: bạn giữ được chuẩn mực, minh bạch và kỷ luật thì cát tinh phát huy mạnh; ngược lại nếu chủ quan hoặc hành động cảm tính thì áp lực từ sát tinh sẽ bộc lộ rõ.`,
    tsPlain ? `- **Nhịp năng lượng Vòng Tràng Sinh (${trangSinh}):** Cung đang ở đất **${trangSinh}** — nghĩa là **${tsPlain}**.` : `- **Liên kết Tam Phương Tứ Chính:** Cung ${matchedPalaceName} luôn nhận khí từ hai cung Tam Hợp và đối cung Xung Chiếu, nên mọi cải thiện ở cung Mệnh và cách sống hằng ngày đều tác động tích cực ngược lại cung này.`,
    ``,
    `## 3. Biểu hiện thực tế & Lời khuyên hành động`,
    ``,
    `1. **Tận dụng điểm sáng:** Chủ động phát huy thế mạnh từ ${majors[0]?.name ? `sao **${majors[0].name}**` : `sự linh hoạt của Cung ${matchedPalaceName}`} vào các quyết định cụ thể liên quan tới ${roleInfo.domain}.`,
    `2. **Phòng tránh rủi ro lặp lại:** Luôn kiểm tra kỹ cam kết, giữ ranh giới lành mạnh và tránh đưa ra quyết định lớn khi đang mệt mỏi hoặc chịu áp lực cảm xúc.`,
    `3. **Theo dõi theo Đại Hạn & Lưu Niên:** Khi vận năm hoặc Đại Hạn đi qua trục Cung ${matchedPalaceName}, đây là thời điểm các vấn đề của lĩnh vực này nổi lên rõ nhất — hãy chuẩn bị kế hoạch chủ động từ sớm.`,
    formatCleanRagInspiration(ragChunks),
  ]
    .filter(Boolean)
    .join('\n');
}

function buildReportChapterMarkdown(
  ctx: string,
  title: string,
  userRequest: string,
  ragChunks: ClassicalRagChunk[],
): string {
  const lower = `${title} ${userRequest}`.toLowerCase();
  if (lower.includes('01.') || lower.includes('tổng quan')) {
    return buildOverviewMarkdown(ctx, ragChunks);
  }
  if (lower.includes('cung mệnh') || lower.includes('02.')) {
    return buildMenhPalaceMarkdown(ctx, ragChunks);
  }
  for (const pName of Object.keys(PALACE_LIFE_ROLE)) {
    if (lower.includes(pName.toLowerCase())) {
      return buildPalaceDeepMarkdown(ctx, title, ragChunks);
    }
  }

  const fullName = extractLineValue(ctx, /Họ tên:\s*([^|\n]+)/i) || 'Mệnh chủ';
  const banMenh = extractLineValue(ctx, /Bản Mệnh Nạp Âm:\s*([^|\n]+)/i);
  const cuc = extractLineValue(ctx, /Ngũ Hành Cục:\s*([^\n]+)/i);
  const activeDaiHan = extractLineValue(ctx, /Đại Hạn hiện tại:\s*([^|\n]+)/i);
  const priorNote = extractLineValue(ctx, /MẠCH TÓM TẮT CÁC CHƯƠNG TRƯỚC:\s*([^\n]+)/i);

  return [
    `## Tóm tắt cốt lõi — ${title}`,
    ``,
    `Chương **${title}** tiếp nối mạch phân tích cho lá số của **${fullName}** (${banMenh || 'Bản mệnh'} · ${cuc || 'Ngũ Hành Cục'}), đào sâu đúng trọng tâm chuyên đề để kết nối dữ kiện sao trên lá số thành bức tranh dễ áp dụng trong đời sống thực tế.`,
    priorNote ? `Tiếp nối mạch từ các phần trước (${priorNote.slice(0, 220)}), chương này làm rõ những điểm giao thoa quan trọng nhất để bạn nhìn thấy toàn cảnh mạch lạc.` : '',
    ``,
    `## 1. Giải nghĩa cấu trúc chuyên đề sang ngôn ngữ đời thường`,
    ``,
    `- **Nền tảng dữ kiện lá số:** Các sao và cung vị liên quan trong chuyên đề này phản ánh cách bạn chuyển hóa năng lực bẩm sinh thành kết quả thực tế qua từng chặng tuổi${activeDaiHan ? ` (đặc biệt trong **Đại Hạn ${activeDaiHan}**)` : ''}.`,
    `- **Cơ chế nguyên nhân – kết quả:** Điểm thuận lợi xuất phát từ sự cộng hưởng của các cát tinh và chính tinh sáng; còn lực cản sinh ra khi xuất hiện sự lệch pha ngũ hành hoặc áp lực từ sát tinh/Tuần–Triệt buộc bạn phải điều chỉnh chiến lược.`,
    ``,
    `## 2. Biểu hiện thực tế cần tự soi chiếu`,
    ``,
    `- Trong công việc và giao tiếp, bạn dễ thấy các tình huống lặp lại xoay quanh chủ đề **${title}** — đây không phải sự tình cờ mà là hệ quả trực tiếp từ thói quen ra quyết định gắn với cấu trúc cung vị.`,
    `- Khi chủ động điều chỉnh cách phản ứng ở đúng “nút thắt” này, các trục liên cung (Tam hợp và Xung chiếu) cũng chuyển biến thuận lợi theo.`,
    formatCleanRagInspiration(ragChunks),
    ``,
    `## Tổng kết & Hành động cụ thể cho chương này`,
    ``,
    `1. Ghi lại 2 điểm sáng rõ nhất ở chuyên đề **${title}** để biến thành lợi thế thường trực.`,
    `2. Đặt 1 nguyên tắc kiểm soát rủi ro đơn giản giúp bạn không lặp lại điểm nghẽn cũ trong giai đoạn tới.`,
    `3. Đối chiếu định kỳ mỗi quý cùng Đại Hạn và Lưu Niên để tinh chỉnh kế hoạch kịp thời.`,
  ]
    .filter(Boolean)
    .join('\n');
}

function buildTemporalMarkdown(ctx: string, ragChunks: ClassicalRagChunk[]): string {
  const fullName = extractLineValue(ctx, /Họ tên:\s*([^|\n]+)/i) || 'Mệnh chủ';
  const targetYear = extractLineValue(ctx, /Năm đang xem vận hạn:\s*([^|\n]+)/i) || 'năm đang xét';
  const daiHan = extractLineValue(ctx, /Đại Hạn hiện tại:\s*([^|\n]+)/i) || 'Đại Hạn 10 năm hiện tại';
  const luuThaiTue = extractLineValue(ctx, /Lưu Thái Tuế tại cung\s*([^\n]+)/i) || 'cung Lưu Niên';
  const luuTuHoa = extractLineValue(ctx, /Lưu Tứ Hóa[^:]*:\s*([^\n]+)/i);

  return [
    `## Tóm tắt cốt lõi Vận Hạn`,
    ``,
    `Trong **${targetYear}**, lá số của **${fullName}** chịu chi phối song song bởi hai tầng nhịp: khung nền 10 năm là **Đại Hạn ${daiHan}** và điểm kích hoạt trong năm là **Lưu Thái Tuế tại cung ${luuThaiTue}**.`,
    `Hiểu rõ hai tầng vận này giúp bạn biết chính xác đâu là việc nên đẩy mạnh để bứt phá và đâu là khu vực cần giữ nhịp an toàn, tránh tốn sức ngược dòng.`,
    ``,
    `## 1. Giải nghĩa Đại Hạn 10 năm & Lưu Niên năm nay`,
    ``,
    `- **Đại Hạn 10 năm (${daiHan}):** Đóng vai trò như “khí hậu của cả một thập kỷ”. Nó quyết định xu thế lớn về sự nghiệp, tài chính và các mối quan hệ trọng tâm trong suốt 10 năm này.`,
    `- **Lưu Thái Tuế tại Cung ${luuThaiTue}:** Đóng vai trò như “thời tiết của năm nay”, kéo sự chú ý và các sự kiện nổi bật nhất của năm xoay quanh phương diện **${PALACE_LIFE_ROLE[luuThaiTue]?.domain || luuThaiTue}**.`,
    luuTuHoa ? `- **Tác động của Lưu Tứ Hóa (${luuTuHoa}):** Hóa Lộc mở cửa cơ hội và dòng chảy thuận; Hóa Quyền đòi hỏi bạn chủ động nắm quyền kiểm soát; Hóa Khoa lợi về học hỏi, chứng chỉ, uy tín; còn Hóa Kỵ đánh dấu khu vực dễ phát sinh áp lực hoặc hiểu lầm cần kiểm tra kỹ giấy tờ và lời nói.` : '',
    ``,
    `## 2. Nhịp vận hành thực tế & Cách đối chiếu khảo giờ sinh`,
    ``,
    `- **Nhịp 4 quý trong năm:** Nửa đầu năm thích hợp rà soát nguồn lực, chuẩn bị nền tảng và củng cố chuyên môn; giai đoạn giữa đến cuối năm phù hợp thu hoạch kết quả từ những việc đã đầu tư nghiêm túc từ sớm.`,
    `- **Mẹo khảo chứng giờ sinh thực tế:** Để kiểm tra độ khớp giờ sinh, hãy đối chiếu 2–3 mốc lớn trong quá khứ (chuyển việc, đổi chỗ ở, cột mốc học vấn hoặc biến cố gia đạo) xem năm xảy ra sự kiện có rơi đúng vào cung chức năng tương ứng (Quan Lộc, Điền Trạch, Phu Thê, Thiên Di) hay không.`,
    formatCleanRagInspiration(ragChunks),
    ``,
    `## Tổng kết & Lời khuyên hành động năm nay`,
    ``,
    `1. **Tập trung nguồn lực vào đúng cung Lưu Thái Tuế (${luuThaiTue})** thay vì dàn trải quá nhiều dự định không trọng tâm.`,
    `2. **Quản trị điểm Lưu Hóa Kỵ:** Chậm lại một nhịp trước các thỏa thuận tiền bạc, hợp đồng hoặc tranh luận nhạy cảm.`,
    `3. **Ghi nhật ký chiêm nghiệm theo tháng:** Đối chiếu thực tế mỗi tháng sẽ giúp bạn ngày càng nhạy bén với nhịp vận riêng của chính mình.`,
  ]
    .filter(Boolean)
    .join('\n');
}

function buildBaZiMarkdown(ctx: string, ragChunks: ClassicalRagChunk[]): string {
  const nhatChu = extractLineValue(ctx, /Nhật Chủ[^:]*:\s*([^\n|]+)/i) || 'Nhật Chủ bản mệnh';
  const yearP = extractLineValue(ctx, /Trụ Năm:\s*([^|\n]+)/i);
  const monthP = extractLineValue(ctx, /Trụ Tháng:\s*([^|\n]+)/i);
  const dayP = extractLineValue(ctx, /Trụ Ngày[^:]*:\s*([^|\n]+)/i);
  const hourP = extractLineValue(ctx, /Trụ Giờ:\s*([^|\n]+)/i);

  return [
    `## Tóm tắt cốt lõi Bát Tự & Hội Luận Tử Vi`,
    ``,
    `Bát Tự Tứ Trụ (${[yearP && `Năm ${yearP}`, monthP && `Tháng ${monthP}`, dayP && `Ngày ${dayP}`, hourP && `Giờ ${hourP}`].filter(Boolean).join(' · ') || nhatChu}) lấy **${nhatChu}** làm trục trung tâm để đo độ vượng – nhược của bản thân trước khí tiết mùa sinh.`,
    `Khi đặt **Tử Vi Đẩu Số** (mô tả cấu trúc sự việc và 12 lĩnh vực đời sống) cạnh **Bát Tự Tứ Trụ** (mô tả khí chất ngũ hành và nhịp điều hậu nóng – lạnh – khô – ẩm), hai hệ thống bổ sung cho nhau giúp kết luận khách quan và chắc chắn hơn nhiều so với chỉ xem một môn đơn lẻ.`,
    ``,
    `## 1. Giải mã Nhật Chủ, Nguyệt Lệnh & Cân bằng Ngũ hành`,
    ``,
    `- **Nhật Chủ (${nhatChu}):** Đại diện cho “cái tôi cốt lõi”, cách bạn tiếp nhận áp lực và phản xạ trước biến động môi trường.`,
    `- **Khí tiết Nguyệt Lệnh (Tháng sinh ${monthP || 'bản mệnh'}):** Là yếu tố ảnh hưởng mạnh nhất đến độ vượng/nhược của Nhật Chủ. Nếu Nhật Chủ vượng, bạn hợp hướng **tiết xuất tài năng** (Thực Thương – Tài – Quan); nếu Nhật Chủ nhược, bạn cần ưu tiên **bồi đắp nền tảng, học hỏi và cộng sự trợ lực** (Ấn – Tỷ Kiếp).`,
    `- **Ứng dụng Dụng Thần & Hỷ Thần trong đời thực:** Không cần hiểu mê tín; trong đời sống hiện đại, Dụng Thần tương ứng với môi trường làm việc, nhịp sinh hoạt, thói quen kỷ luật và nhóm ngành nghề giúp cân bằng lại phần ngũ hành đang thiếu hụt.`,
    ``,
    `## 2. Điểm giao thoa giữa Tử Vi và Bát Tự`,
    ``,
    `- **Điểm đồng thuận:** Những đặc điểm cùng xuất hiện ở cả Cung Mệnh Tử Vi lẫn Nhật Chủ Bát Tự chính là nét tính cách và khuynh hướng nghề nghiệp rõ rệt nhất của bạn.`,
    `- **Điểm bổ sung sắc thái:** Nơi Tử Vi báo có biến động (sát tinh/Tuần–Triệt) nhưng Bát Tự lại có khí điều hậu cân bằng nghĩa là thử thách hoàn toàn có thể vượt qua bằng kỷ luật và sự kiên trì.`,
    formatCleanRagInspiration(ragChunks),
    ``,
    `## Tổng kết & Lời khuyên cân bằng`,
    ``,
    `1. Dựa vào thế vượng/nhược của Nhật Chủ để chọn nhịp tăng tốc (khi lực vững) hoặc tích lũy chuyên môn (khi cần bồi gốc).`,
    `2. Sắp xếp môi trường làm việc, nghỉ ngơi và tài chính có kỷ luật để giữ ngũ hành nội tâm luôn ổn định.`,
    `3. Đối chiếu Đại Vận Bát Tự song song với Đại Hạn Tử Vi trước mỗi bước ngoặt lớn.`,
  ].join('\n');
}

function buildHopBanMarkdown(ctx: string, ragChunks: ClassicalRagChunk[]): string {
  const personA = extractLineValue(ctx, /Người A[^:]*:\s*([^\n]+)/i) || 'Lá số A';
  const personB = extractLineValue(ctx, /Người B[^:]*:\s*([^\n]+)/i) || 'Lá số B';
  const modeLabel = extractLineValue(ctx, /CHẾ ĐỘ:\s*([^\n]+)/i) || 'Đồng hành & Tương hợp';

  return [
    `## Tóm tắt cốt lõi Hợp Bàn (${modeLabel})`,
    ``,
    `Đối chiếu hai lá số (**Người A:** ${personA.slice(0, 120)}; **Người B:** ${personB.slice(0, 120)}) cho thấy mối quan hệ có cả **điểm cộng hưởng bổ trợ** lẫn **những khác biệt tự nhiên về nhịp sống và cách biểu đạt cảm xúc**.`,
    `Trong huyền học nghiêm túc, không có cặp lá số nào “tự động hoàn hảo” hay “chắc chắn tan vỡ” — giá trị lớn nhất của Hợp Bàn là chỉ đúng chỗ hai người bổ trợ cho nhau và chỗ dễ va chạm để chủ động điều chỉnh sớm.`,
    ``,
    `## 1. Cơ chế tương tác hai chiều & Phi Hóa chéo`,
    ``,
    `- **Điểm cộng hưởng (Lộc – Quyền – Khoa giao chiếu):** Khi năng lượng thuận của người này chiếu vào cung trọng yếu của người kia, hai bên dễ truyền cảm hứng, hỗ trợ nhau mở rộng cơ hội và củng cố niềm tin.`,
    `- **Điểm cọ xát (Khác biệt Mệnh – Thân & Hóa Kỵ giao chiếu):** Thường nảy sinh khi một người thiên về tốc độ/lý trí còn người kia cần sự chắc chắn/an toàn cảm xúc. Nếu thiếu đối thoại sớm, thiện ý của bên này có thể bị bên kia hiểu thành áp lực.`,
    ``,
    `## 2. Biểu hiện thực tế trong giao tiếp, tài chính & đồng hành`,
    ``,
    `- **Giao tiếp:** Nên thống nhất nguyên tắc “nói rõ nhu cầu thay vì đoán ý nhau”, đặc biệt vào thời điểm cả hai đều bận rộn hoặc chịu áp lực công việc.`,
    `- **Tài chính & phân vai:** Phân công rõ người mạnh về mở rộng cơ hội và người mạnh về giữ nhịp ổn định/tích lũy sẽ biến sự khác biệt thành lợi thế chung.`,
    formatCleanRagInspiration(ragChunks),
    ``,
    `## Tổng kết & 3 Nguyên tắc giữ hòa khí bền vững`,
    ``,
    `1. **Tôn trọng nhịp độ riêng của mỗi người** thay vì ép đối phương phản ứng giống mình.`,
    `2. **Minh bạch mục tiêu chung** (tài chính, kế hoạch năm, thời gian dành cho nhau) định kỳ mỗi quý.`,
    `3. **Giải quyết bất đồng lúc bình tĩnh:** Tạm hoãn tranh luận khi đang nóng nảy để không làm tổn thương thiện cảm dài lâu.`,
  ].join('\n');
}

function buildTrachNhatMarkdown(ctx: string, ragChunks: ClassicalRagChunk[]): string {
  const dateHeader = extractLineValue(ctx, /PHÂN TÍCH NGÀY\s*([^\n]+)/i) || 'ngày đang xét';
  const purpose = extractLineValue(ctx, /Mục đích xem ngày:\s*([^\n]+)/i) || 'công việc dự kiến';
  const canChi = extractLineValue(ctx, /Can Chi ngày:\s*([^\n]+)/i);
  const officer = extractLineValue(ctx, /Thập Nhị Kiến Trừ:\s*([^\n]+)/i);
  const fit = extractLineValue(ctx, /Đánh giá độ phù hợp[^:]*:\s*([^\n]+)/i);
  const ownerNote = extractLineValue(ctx, /Đối chiếu tuổi mệnh chủ[^:]*:\s*([^\n]+)/i);
  const hours = extractLineValue(ctx, /Giờ Hoàng Đạo[^:]*:\s*([^\n]+)/i);

  return [
    `## Tóm tắt cốt lõi Trạch Nhật (${dateHeader})`,
    ``,
    `Với mục đích **${purpose}**, ngày **${dateHeader}** (${canChi || 'Can Chi bản nhật'}) mang **${officer || 'Trực bản nhật'}** và mức độ phù hợp truyền thống là **${fit || 'cân nhắc theo khung giờ cát'}**.`,
    ownerNote ? `Đối chiếu riêng với tuổi mệnh chủ: **${ownerNote}**.` : '',
    ``,
    `## 1. Giải nghĩa Thập Nhị Kiến Trừ & Can Chi ngày sang ngôn ngữ đời thường`,
    ``,
    `- **Trực ngày (${officer || 'Kiến Trừ'}):** Hệ thống Thập Nhị Kiến Trừ phân loại sắc thái công việc hợp với nhịp khí từng ngày (ví dụ: ngày Khai – Thành – Mãn – Định hợp khởi sự, ký kết, mở rộng; ngày Trừ – Bình hợp điều chỉnh, sắp xếp; ngày Phá – Nguy – Bế khuyên thận trọng tránh việc trọng đại).`,
    `- **Tương quan với tuổi gia chủ:** ${ownerNote || 'Cần ưu tiên tránh xung trực tiếp Địa Chi năm sinh và giữ tâm thế chuẩn bị chu đáo.'}`,
    ``,
    `## 2. Khung Giờ Hoàng Đạo & Cách ứng dụng thực tế`,
    ``,
    `- **Khung giờ thuận lợi trong ngày:** ${hours || 'Chọn khung giờ Hoàng Đạo trùng với giờ hành chính thuận tiện cho các bên tham gia'}.`,
    `- **Kết hợp thực tiễn hiện đại:** Chọn ngày tốt giúp tăng sự an tâm và khởi đầu ngăn nắp, nhưng yếu tố quyết định thành công vẫn là hồ sơ pháp lý đầy đủ, kiểm tra kỹ tiến độ và sự đồng thuận của các bên liên quan.`,
    formatCleanRagInspiration(ragChunks),
    ``,
    `## Tổng kết & Lưu ý thực hành`,
    ``,
    `1. Nếu thực hiện **${purpose}** trong ngày này, hãy ưu tiên khung giờ Hoàng Đạo phù hợp nhất với lịch thực tế.`,
    `2. Chuẩn bị xong mọi giấy tờ, nhân sự và kịch bản dự phòng trước 1 ngày để buổi tiến hành trọn vẹn, thong thả.`,
  ]
    .filter(Boolean)
    .join('\n');
}

function buildMeiHuaMarkdown(ctx: string, userRequest: string, ragChunks: ClassicalRagChunk[]): string {
  const question = extractLineValue(ctx, /Câu hỏi:\s*([^\n]+)/i) || userRequest;
  const primary = extractLineValue(ctx, /Quẻ Bản:\s*([^\n]+)/i) || 'Quẻ Chủ';
  const nuclear = extractLineValue(ctx, /Quẻ Hỗ[^:]*:\s*([^\n]+)/i) || 'Quẻ Hỗ';
  const changed = extractLineValue(ctx, /Quẻ Biến[^:]*:\s*([^\n]+)/i) || 'Quẻ Biến';
  const moving = extractLineValue(ctx, /Hào động:\s*([^\n]+)/i);
  const relation = extractLineValue(ctx, /Sinh khắc Thể – Dụng:\s*([^\n]+)/i);
  const assess = extractLineValue(ctx, /Đánh giá định tính:\s*([^\n]+)/i);
  const ngoaiUng = extractLineValue(ctx, /Ngoại ứng[^:]*:\s*([^\n]+)/i);

  return [
    `## Tóm tắt cốt lõi Mai Hoa Dịch Số`,
    ``,
    `Trước câu hỏi **“${question}”**, quẻ khởi được là **${primary}** → diễn biến trung gian qua **${nuclear}** → kết cục chuyển sang **${changed}**.`,
    assess ? `Trục **Thể – Dụng** cho thấy: **${assess}**` : 'Trục Thể (chính mình) và Dụng (sự việc/hoàn cảnh) chỉ ra rất rõ nhịp thuận – nghịch qua từng chặng.',
    ``,
    `## 1. Giải nghĩa 3 lớp Quẻ Chủ – Quẻ Hỗ – Quẻ Biến`,
    ``,
    `- **Quẻ Chủ (${primary}) — Hiện trạng ban đầu:** Cho thấy xuất phát điểm và bối cảnh ngay lúc bạn khởi ý hỏi việc.`,
    `- **Quẻ Hỗ (${nuclear}) — Quá trình diễn tiến ở giữa:** Phản ánh nội tình ẩn giấu và những bước ngoặt sẽ xảy ra trong lúc bạn thực hiện kế hoạch.`,
    `- **Quẻ Biến (${changed}) — Xu thế kết quả:** Chỉ ra trạng thái sự việc sau khi yếu tố động (**${moving || 'Hào động'}**) hoàn tất chuyển hóa.`,
    ``,
    `## 2. Phân tích ngọn ngành Thể – Dụng & Khí tiết bốn mùa`,
    ``,
    `- **Cơ chế Thể – Dụng (${relation || 'sinh khắc ngũ hành'}):** Trong Mai Hoa Dịch Số, **Thể** là bản thân bạn (chủ thể), còn **Dụng** là sự việc, đối tác hoặc hoàn cảnh bên ngoài. Khi Dụng sinh Thể hoặc Tỷ Hòa thì ít tốn sức vẫn được trợ lực; khi Thể sinh Dụng thì cần đầu tư công sức/chi phí trước mới thu quả; khi Dụng khắc Thể thì phải phòng bị kỹ và tránh nóng vội.`,
    ngoaiUng ? `- **Ngoại ứng ghi nhận:** Dấu hiệu quan sát thực tế (*${ngoaiUng}*) bổ sung thêm sắc thái trực giác ngay tại thời điểm khởi quẻ.` : '',
    formatCleanRagInspiration(ragChunks),
    ``,
    `## Tổng kết & Lời khuyên hành động`,
    ``,
    `1. **Bám sát nhịp 3 giai đoạn:** Không chỉ nhìn khởi đầu mà phải chuẩn bị sẵn phương án cho giai đoạn chuyển sang **${changed}**.`,
    `2. **Giữ thế chủ động của Quẻ Thể:** Nếu đang thuận khí thì triển khai gọn gàng đúng tiến độ; nếu có dấu hiệu hao lực hoặc khắc chế ở cuối chặng, hãy chia nhỏ mục tiêu và kiểm soát chặt chi tiết rủi ro.`,
  ]
    .filter(Boolean)
    .join('\n');
}

function buildQiMenMarkdown(ctx: string, userRequest: string, ragChunks: ClassicalRagChunk[]): string {
  const question = extractLineValue(ctx, /Câu hỏi[^:]*:\s*([^\n]+)/i) || userRequest;
  const dunInfo = extractLineValue(ctx, /Tiết khí:\s*([^\n]+)/i);
  const zhiInfo = extractLineValue(ctx, /Tuần thủ:\s*([^\n]+)/i);
  const patterns = extractLineValue(ctx, /Cách cục nổi bật:\s*([^\n]+)/i);

  return [
    `## Tóm tắt cốt lõi Thời Gia Kỳ Môn Độn Giáp`,
    ``,
    `Bàn Kỳ Môn lập cho việc **“${question}”** nằm tại **${dunInfo || 'Độn Cục hiện thời'}** (${zhiInfo || 'Trực Phù & Trực Sử bản thời'}).`,
    `Kỳ Môn Độn Giáp không phải phép đoán định mệnh cứng nhắc, mà là **bản đồ chiến lược về thời điểm, phương vị và cách phối hợp Thiên (thời cơ) – Địa (điều kiện) – Nhân (hành động) – Thần (trực giác)**.`,
    ``,
    `## 1. Giải mã Thiên – Địa – Nhân – Thần sang ngôn ngữ đời thường`,
    ``,
    `- **Trực Phù & Trực Sử (${zhiInfo || 'bản bàn'}):** **Trực Phù** là sao chủ quản thế trận tổng thể (người dẫn dắt, nguồn lực chính), còn **Trực Sử** là cửa hành động thực thi (nhịp triển khai và tốc độ phản hồi của sự việc).`,
    `- **Tam Cát Môn (Khai – Hưu – Sinh):** Trong Bát Môn, **Khai Môn** lợi về mở việc mới, đàm phán minh bạch; **Hưu Môn** lợi về gặp gỡ hòa nhã, nghỉ ngơi, tìm quý nhân; **Sinh Môn** lợi về tài chính, kinh doanh và tăng trưởng.`,
    patterns ? `- **Cách cục phát hiện trên bàn:** ${patterns}.` : '- **Cục diện Cửu Cung:** Hãy ưu tiên cung có Tam Kỳ (Ất – Bính – Đinh) hội hợp Cát Môn và tránh hành động hấp tấp tại cung gặp Không Vong hoặc cửa bế tắc.',
    ``,
    `## 2. Chiến lược hành động & Phương vị thuận lợi`,
    ``,
    `- **Cách tận dụng ưu thế bàn Kỳ Môn:** Tập trung đàm phán/triển khai theo hướng có **Khai Môn, Sinh Môn hoặc Hưu Môn** (không rơi Không Vong), giữ lập luận rõ ràng và có phương án dự phòng ở những cung xuất hiện sát khí.`,
    `- **Chủ động hay chờ thời:** Nếu Trực Sử và cung Dụng Thần gặp Cát Môn – Cửu Tinh vượng thì nên chủ động xúc tiến; nếu gặp cửa thu liễm (Đỗ, Tử, Kinh) thì nên củng cố nội bộ, rà soát kỹ thông tin trước khi ra quyết định lớn.`,
    formatCleanRagInspiration(ragChunks),
    ``,
    `## Tổng kết & Khuyến nghị thực tế`,
    ``,
    `1. Chọn đúng mũi nhọn tương ứng với **Dụng Thần** của câu hỏi thay vì triển khai dàn trải.`,
    `2. Ưu tiên minh bạch số liệu, chuẩn bị kỹ phương án B và tận dụng khung giờ cát để đạt hiệu quả tối ưu.`,
  ].join('\n');
}

function buildExpertChatMarkdown(ctx: string, userRequest: string, ragChunks: ClassicalRagChunk[]): string {
  const q = userRequest.trim();
  const isTranslate = /phiên âm|dịch nghĩa|dịch hán việt/i.test(q);
  const book = extractLineValue(ctx, /Bộ sách:\s*([^\n]+)/i);
  const title = extractLineValue(ctx, /Tiêu đề:\s*([^\n]+)/i);
  const original = extractLineValue(ctx, /Nguyên văn:\n([\s\S]+?)(?:\nBản diễn giải|$)/i);
  const viNote = extractLineValue(ctx, /Bản diễn giải sẵn có:\n([\s\S]+)/i);

  if (book || original) {
    return [
      `## Tóm tắt cốt lõi`,
      ``,
      `Trích đoạn **${title || 'cổ thư'}** trong **${book || 'Thư viện Cổ thư'}** truyền tải tư tưởng nền tảng về cách hiểu quy luật biến dịch, tu dưỡng nội tâm và ứng xử hài hòa trong đời sống.`,
      ``,
      isTranslate ? `## 1. Giải nghĩa ngôn ngữ đời thường từ nguyên văn` : `## 1. Ý nghĩa triết lý & Bối cảnh truyền thống`,
      ``,
      original ? `> ${original.trim().slice(0, 500)}\n` : '',
      viNote
        ? `- **Diễn giải cốt lõi:** ${sanitizeAiDisplayMarkdown(viNote).slice(0, 750)}`
        : `- **Tinh thần chủ đạo:** Đoạn văn nhấn mạnh mối quan hệ giữa sự rèn luyện bền bỉ bên trong (tu thân, giữ chữ tín, hiểu thời thế) và hiệu quả ứng xử bên ngoài.`,
      ``,
      `## 2. Ứng dụng thực tế vào đời sống hiện đại`,
      ``,
      `- **Trong công việc & học tập:** Luôn gắn lý thuyết với thực hành lặp lại có suy ngẫm, không nóng vội tìm đường tắt.`,
      `- **Trong giao tiếp & tâm lý:** Giữ tâm điềm tĩnh trước đánh giá bên ngoài, lấy sự trưởng thành thực chất của bản thân làm thước đo bền vững.`,
      formatCleanRagInspiration(ragChunks),
    ]
      .filter(Boolean)
      .join('\n');
  }

  // Contextual Follow-up Q&A when full ZiWeiChart object is unavailable (context-only fallback)
  const cleanQ = extractCleanRawQuestion(q);
  const route = routeZiWeiQuestion(cleanQ);
  const palaces = parsePalacesFromContext(ctx);
  const PALACE_NAME_BY_KEY: Record<PalaceKey, string> = {
    menh: 'Mệnh',
    huynh_de: 'Huynh Đệ',
    phu_the: 'Phu Thê',
    tu_tuc: 'Tử Tức',
    tai_bach: 'Tài Bạch',
    tat_ach: 'Tật Ách',
    thien_di: 'Thiên Di',
    no_boc: 'Nô Bộc',
    quan_loc: 'Quan Lộc',
    dien_trach: 'Điền Trạch',
    phuc_duc: 'Phúc Đức',
    phu_mau: 'Phụ Mẫu',
  };
  const focusPalaceName = PALACE_NAME_BY_KEY[route.primaryPalaceKey] || 'Mệnh';
  const target =
    palaces.find((p) => p.name.toLowerCase() === focusPalaceName.toLowerCase()) ?? palaces[0];
  const activeDaiHan = extractLineValue(ctx, /Đại Hạn hiện tại:\s*([^|\n]+)/i);
  const targetYearLabel = extractLineValue(ctx, /Năm đang xem vận hạn:\s*([^|\n]+)/i);

  const starLines = target
    ? [
        `- **Trục cung chính:** **Cung ${target.name}** (${target.headerMeta}).`,
        target.majors.length
          ? target.majors
              .map((s) => `- ${explainStarForTopic(s.name, route.topic, s.brightness, s.tuHoa ? [s.tuHoa] : undefined)}`)
              .join('\n')
          : `- **Vô Chính Diệu:** Cung **${target.name}** mượn lực chính tinh từ đối cung (${target.borrowedText || 'chịu ảnh hưởng mạnh từ môi trường Tam Phương'}).`,
        target.goodStars.length
          ? `- **Điểm sáng trợ lực:** ${target.goodStars.slice(0, 4).map((s) => `**${s}**`).join(', ')}.`
          : '',
        target.badStars.length
          ? `- **Yếu tố áp lực cần kiểm soát:** ${target.badStars.slice(0, 4).map((s) => `**${s}**`).join(', ')}.`
          : '',
      ]
        .filter(Boolean)
        .join('\n')
    : `- Dữ liệu ngữ cảnh cho thấy cần bám sát cụm cung **${route.topicLabelVi}** và nhịp vận hạn hiện tại.`;

  const topicAdvice =
    route.topic === 'health'
      ? [
          `1. **Khám tầm soát đúng nhóm cơ quan nhạy cảm:** Kiểm tra định kỳ các chỉ số liên quan trực tiếp tới bộ sao tọa thủ tại cung Tật Ách thay vì chờ cơ thể báo mệt mới xử lý.`,
          `2. **Điều hòa nhịp ngủ nghỉ & ăn uống:** Duy trì giờ ngủ trước 23 giờ, ăn uống đúng bữa bảo vệ tỳ vị và dành thời gian vận động nhẹ xả căng thẳng thần kinh.`,
          `3. **Chủ động phòng ngừa khi áp lực tăng:** Giữ an toàn di chuyển và chia nhỏ khối lượng công việc trong các đợt cao điểm.`,
          ``,
          `*Lưu ý: Luận giải Tử Vi về cung Tật Ách chỉ mang tính tham khảo định hướng lối sống, không thay thế việc thăm khám hay chẩn đoán y khoa.*`,
        ]
      : [
          `1. **Bám sát bản chất cụm cung ${focusPalaceName}:** Tập trung vào đúng thế mạnh thực chất của bộ sao chính và tránh hành động bốc đồng khi chịu áp lực sát tinh.`,
          `2. **Kiểm soát điểm rủi ro theo đúng lĩnh vực ${route.topicLabelVi.toLowerCase()}:** Giữ kỷ luật minh bạch, có phương án dự phòng rõ trước khi ra quyết định quan trọng.`,
          `3. **Đi đúng nhịp thời vận:** Chủ động chuẩn bị nền tảng từ sớm để đón cửa sổ thuận lợi ở Đại Hạn và Lưu Niên kế tiếp.`,
        ];

  return [
    `## 1. Giải đáp trực diện`,
    ``,
    `Trực diện vào chủ đề **${route.topicLabelVi}**: trục cần soi chiếu chính là **Cung ${target?.name || focusPalaceName}**${activeDaiHan ? ` trong bối cảnh **Đại Hạn ${activeDaiHan}**` : ''}${targetYearLabel ? ` và **Lưu Niên ${targetYearLabel}**` : ''}, đòi hỏi cân bằng giữa điểm tựa cát tinh sẵn có và kỷ luật kiểm soát các sát tinh đang tác động.`,
    ``,
    `## 2. Giải thích gốc rễ từ đúng bộ sao trên lá số`,
    ``,
    starLines,
    ``,
    `## 3. Diễn biến theo trục thời gian & Cửa sổ tương lai`,
    ``,
    `- **Nền tảng gốc → Đại Hạn → Lưu Niên:** Khí chất tại **Cung ${target?.name || focusPalaceName}** là gốc rễ lâu dài; **${activeDaiHan || 'Đại Hạn hiện hành'}** tạo phông nền 10 năm; còn **${targetYearLabel || `năm ${route.horizon.primaryTargetYear}`}** kích hoạt trực tiếp diễn biến ngắn hạn.`,
    ``,
    `## 4. Lộ trình & Lời khuyên thực tế`,
    ``,
    ...topicAdvice,
    formatCleanRagInspiration(ragChunks),
  ]
    .filter(Boolean)
    .join('\n');
}

/* ============================================================================
   MAIN ENTRY POINT (WITH SMOOTH STREAMING SIMULATION + ZERO-GARBAGE SANITIZER)
============================================================================ */

function inferPalaceKeyFromTitle(title: string): PalaceKey | undefined {
  const lower = title.toLowerCase();
  const map: Array<[string, PalaceKey]> = [
    ['huynh đệ', 'huynh_de'],
    ['phu thê', 'phu_the'],
    ['tử tức', 'tu_tuc'],
    ['tài bạch', 'tai_bach'],
    ['tật ách', 'tat_ach'],
    ['thiên di', 'thien_di'],
    ['nô bộc', 'no_boc'],
    ['quan lộc', 'quan_loc'],
    ['điền trạch', 'dien_trach'],
    ['phúc đức', 'phuc_duc'],
    ['phụ mẫu', 'phu_mau'],
    ['mệnh', 'menh'],
  ];
  for (const [label, key] of map) {
    if (lower.includes(label)) return key;
  }
  return undefined;
}

function inferAnnualDomainFromTitle(title: string, req: string): AnnualDomainKey {
  const text = `${title} ${req}`.toLowerCase();
  if (/tài chính|dòng tiền|tiền bạc/i.test(text)) return 'finance';
  if (/tình cảm|hôn nhân|tình duyên/i.test(text)) return 'love';
  if (/gia đạo|điền trạch|nhà cửa/i.test(text)) return 'family';
  return 'career';
}

function buildAnnualPillarFromContextOnly(
  ctx: string,
  title: string,
  userRequest: string,
  ragChunks: ClassicalRagChunk[],
): string {
  const domainKey = inferAnnualDomainFromTitle(title, userRequest);
  const headline = extractLineValue(ctx, /Nhãn tóm tắt định hướng:\s*([^\n]+)/i) || 'Cân bằng cơ hội và kiểm soát rủi ro trong năm';
  const targetYear = extractLineValue(ctx, /Năm đang xem vận hạn:\s*([^|\n]+)/i) || 'năm đang xem';
  const daiHan = extractLineValue(ctx, /Đại Hạn hiện tại:\s*([^\n]+)/i) || 'Đại Hạn hiện hành';
  const domainTitle =
    domainKey === 'career'
      ? 'Sự nghiệp và Công việc'
      : domainKey === 'finance'
        ? 'Tài chính'
        : domainKey === 'love'
          ? 'Tình cảm và Hôn nhân'
          : 'Gia đạo và Điền trạch';

  const loveBranches =
    domainKey === 'love'
      ? [
          `#### Nếu đương số đang độc thân`,
          `- Nhân duyên năm **${targetYear}** mở qua công việc, học tập và vòng giao tế bạn bè; nên tìm hiểu kỹ nền tảng và giữ nhịp tiến chậm mà chắc.`,
          ``,
          `#### Nếu đương số đã có người yêu hoặc đã lập gia đình`,
          `- Trọng tâm là điều hòa cái tôi, minh bạch lịch trình và duy trì đối thoại thẳng nhưng mềm để giảm lệch nhịp kỳ vọng.`,
        ]
      : [
          `- **Tác động ngoại cảnh & nội tâm:** Sự giao thoa giữa Đại Hạn (${daiHan}) và lưu niên năm **${targetYear}** thúc đẩy những điều chỉnh thực tế trong mảng **${domainTitle}**, đòi hỏi tách bạch giữa áp lực ngắn hạn bên ngoài và mục tiêu dài hạn bên trong.`,
        ];

  return [
    `## ${domainTitle} (${headline})`,
    ``,
    `### 1. Căn cứ đa tầng`,
    ``,
    `- Tổng hợp trực tiếp từ cấu trúc cung bản mệnh liên đới, Đại Hạn (**${daiHan}**), Lưu Thái Tuế, Tiểu Hạn, hệ sao lưu và mạch Phi Tinh Tứ Hóa của năm **${targetYear}**.`,
    ``,
    `### 2. Sự kiện cụ thể`,
    ``,
    ...loveBranches,
    ``,
    `### 3. Xu hướng kết quả & Lời khuyên Chế hóa / Kiêng kỵ`,
    ``,
    `- **Việc nên chủ động làm:** Tập trung củng cố năng lực lõi, minh bạch cam kết bằng văn bản và chủ động ứng tượng lành mạnh theo nhịp năm.`,
    `- **Điều cần kiêng kỵ:** Tránh quyết định bốc đồng khi căng thẳng và kiêng hùn hạp vốn thiếu cơ chế kiểm soát rõ ràng.`,
    formatCleanRagInspiration(ragChunks),
  ]
    .filter(Boolean)
    .join('\n');
}

export async function runOfflineSmartRagSynthesis(params: {
  mode: UnifiedAiModuleMode | 'iching';
  title: string;
  contextMarkdown: string;
  userRequest: string;
  rawQuestion?: string;
  conversationHistory?: QaConversationTurn[];
  chart?: ZiWeiChart;
  palaceKey?: PalaceKey;
  annualDomainKey?: AnnualDomainKey;
  detailMode?: 'unabridged' | 'summary';
  signal?: AbortSignal;
  onDelta?: (cleanFullText: string) => void;
}): Promise<{ content: string; durationMs: number }> {
  const startedAt = performance.now();
  if (params.signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  // 1. Clean Strict-Domain Semantic RAG query over local IndexedDB knowledge packs
  const domainMap: Partial<Record<UnifiedAiModuleMode | 'iching', RagDomain[]>> = {
    chart_overview: ['ziwei'],
    menh_palace: ['ziwei'],
    palace_deep: ['ziwei'],
    star_focus: ['ziwei'],
    report_chapter: ['ziwei'],
    temporal_rectification: ['ziwei'],
    annual_pillar: ['ziwei'],
    expert_chat: ['ziwei'],
    bazi_synthesis: ['bazi', 'ziwei'],
    hop_ban: ['ziwei', 'bazi'],
    trach_nhat: ['bazi', 'ziwei'],
    meihua: ['meihua', 'iching'],
    qimen: ['qimen'],
    iching: ['iching', 'liuyao', 'confucian_classics'],
  };

  const cleanRawQuestion = extractCleanRawQuestion(params.rawQuestion || params.userRequest || '');
  const isStrictZiWeiQa = params.mode === 'expert_chat' && Boolean(params.chart || /tử vi|cung\s+/i.test(params.contextMarkdown));

  let ragChunks: ClassicalRagChunk[] = [];
  if (isStrictZiWeiQa && params.chart) {
    const route = routeZiWeiQuestion(
      cleanRawQuestion,
      params.palaceKey,
      params.chart.annualLayer.targetYear,
      params.conversationHistory,
    );
    const primaryPalace =
      params.chart.palaces.find((p) => p.palaceKey === route.primaryPalaceKey) ??
      params.chart.palaces[0];
    const primaryMajors = primaryPalace.stars.filter((s) => s.category === 'chinh_tinh');
    const starNames = primaryPalace.stars
      .filter((s) => s.category === 'chinh_tinh' || s.category === 'luc_sat' || s.category === 'luc_cat')
      .map((s) => s.name);
    ragChunks = await localRagEngine.retrieveForZiWei({
      chart: params.chart,
      palaceName: primaryPalace.palaceName,
      starNames,
      brightness: primaryMajors[0]?.brightness ?? undefined,
      topic: route.topicLabelVi,
      question: cleanRawQuestion,
      topK: 2,
      minScore: 3.5,
      excludeIntroDefinitions: true,
    });
  } else {
    const ragQuery = `${params.title} ${(cleanRawQuestion || params.userRequest || '').slice(0, 120)}`;
    const isZiWeiMode = domainMap[params.mode]?.length === 1 && domainMap[params.mode]?.[0] === 'ziwei';
    ragChunks = await retrieveCleanRag(ragQuery, domainMap[params.mode], {
      strictDomain: isZiWeiMode,
      minScore: isZiWeiMode ? 3.0 : 0,
      excludeIntroDefinitions: params.mode === 'expert_chat',
    });
  }

  const detailOpts = { detailMode: params.detailMode ?? ('unabridged' as const) };

  // 2. Synthesize structured Markdown (prefer 6-layer SSOT & 3D Q&A synthesizer whenever chart is provided!)
  let rawMarkdown: string;
  switch (params.mode) {
    case 'chart_overview':
      rawMarkdown = params.chart
        ? buildFullChartSynthesisFallbackMarkdown(params.chart, detailOpts)
        : buildOverviewMarkdown(params.contextMarkdown, ragChunks);
      break;
    case 'menh_palace':
      rawMarkdown = params.chart
        ? buildDeepPalaceFallbackMarkdown(params.chart, 'menh', detailOpts)
        : buildMenhPalaceMarkdown(params.contextMarkdown, ragChunks);
      break;
    case 'palace_deep':
      rawMarkdown = params.chart
        ? buildDeepPalaceFallbackMarkdown(
            params.chart,
            params.palaceKey ?? inferPalaceKeyFromTitle(params.title) ?? 'menh',
            detailOpts,
          )
        : buildPalaceDeepMarkdown(params.contextMarkdown, params.title, ragChunks);
      break;
    case 'star_focus':
      rawMarkdown = buildPalaceDeepMarkdown(params.contextMarkdown, params.title, ragChunks);
      break;
    case 'report_chapter': {
      const chapterPalaceKey = params.palaceKey ?? inferPalaceKeyFromTitle(params.title);
      if (params.chart && chapterPalaceKey) {
        const palaceMd = buildDeepPalaceFallbackMarkdown(params.chart, chapterPalaceKey, detailOpts);
        if (/chương\s*12|tổng kết/i.test(params.title)) {
          rawMarkdown = `${palaceMd}\n\n---\n\n# Tổng Hợp Chiến Lược Toàn Lá Số\n\n${buildFullChartSynthesisFallbackMarkdown(params.chart, detailOpts)}`;
        } else {
          rawMarkdown = palaceMd;
        }
      } else if (params.chart && /tổng quan|tổng hợp/i.test(`${params.title} ${params.userRequest}`)) {
        rawMarkdown = buildFullChartSynthesisFallbackMarkdown(params.chart, detailOpts);
      } else {
        rawMarkdown = buildReportChapterMarkdown(
          params.contextMarkdown,
          params.title,
          params.userRequest,
          ragChunks,
        );
      }
      break;
    }
    case 'annual_pillar':
      rawMarkdown = params.chart
        ? buildAnnualPillarFallbackMarkdown(
            params.chart,
            params.annualDomainKey ?? inferAnnualDomainFromTitle(params.title, params.userRequest),
          )
        : buildAnnualPillarFromContextOnly(
            params.contextMarkdown,
            params.title,
            params.userRequest,
            ragChunks,
          );
      break;
    case 'temporal_rectification':
      rawMarkdown = params.chart
        ? buildAllAnnualPillarsFallbackMarkdown(params.chart)
        : buildTemporalMarkdown(params.contextMarkdown, ragChunks);
      break;
    case 'bazi_synthesis':
      rawMarkdown = buildBaZiMarkdown(params.contextMarkdown, ragChunks);
      break;
    case 'hop_ban':
      rawMarkdown = buildHopBanMarkdown(params.contextMarkdown, ragChunks);
      break;
    case 'trach_nhat':
      rawMarkdown = buildTrachNhatMarkdown(params.contextMarkdown, ragChunks);
      break;
    case 'meihua':
      rawMarkdown = buildMeiHuaMarkdown(params.contextMarkdown, params.userRequest, ragChunks);
      break;
    case 'qimen':
      rawMarkdown = buildQiMenMarkdown(params.contextMarkdown, params.userRequest, ragChunks);
      break;
    case 'expert_chat':
    default:
      rawMarkdown = params.chart
        ? buildStructuredQaFallbackMarkdown(
            params.chart,
            cleanRawQuestion,
            params.palaceKey,
            ragChunks,
            params.conversationHistory,
          )
        : buildExpertChatMarkdown(params.contextMarkdown, cleanRawQuestion, ragChunks);
      break;
  }

  const clean = cleanZiWeiDisplayText(sanitizeAiDisplayMarkdown(rawMarkdown));

  // 3. Smooth progressive streaming reveal (~350ms total in browser, instant in Node/Vitest)
  if (params.onDelta) {
    if (typeof window === 'undefined') {
      params.onDelta(clean);
    } else {
      const blocks = clean.split('\n\n');
      let soFar = '';
      for (let i = 0; i < blocks.length; i++) {
        if (params.signal?.aborted) {
          throw new DOMException('Aborted', 'AbortError');
        }
        soFar = soFar ? `${soFar}\n\n${blocks[i]}` : blocks[i];
        params.onDelta(soFar);
        if (i < blocks.length - 1) {
          await new Promise((r) => setTimeout(r, 32));
        }
      }
    }
  }

  return {
    content: clean,
    durationMs: Math.round(performance.now() - startedAt),
  };
}

/**
 * Synchronized Deterministic Deep Interpretation Synthesizer (All 12 Palaces + Full-Chart Synthesis + Annual Pillars).
 *
 * Consumes all 6 pre-computed SSOT analytical layers (`palaceElementDynamics`, `palaceContext`,
 * `doubleStarResonances`, `flyingStarsByPalace` with `multiArrowTargets`, `annualDomainPacks`,
 * and `chartSynthesisGraph`) to produce cohesive, domain-specific, natural Vietnamese readings:
 * - Mode 1: 5-block Deep Palace Interpretation (`buildDeepPalaceFallbackMarkdown`) — tailored for ALL 12 palaces
 * - Mode 2: 5-block Full-Chart Synthesis (`buildFullChartSynthesisFallbackMarkdown`)
 * - Mode 3: 4-component Annual Pillar Interpretation (`buildAnnualPillarFallbackMarkdown`)
 *
 * Guarantees:
 * - Zero empty parentheses `()`, zero `snake_case`, zero `mảng <chữ thường>`
 * - Zero hallucinated stars (strictly bounded by `ctx.allowedStars` and `ctx.rescueStars`)
 * - Prominent `An Thân` (isBodyPalace) analysis on any of the 6 Body Palaces and in Full-Chart Synthesis
 * - Domain-locked advice per `domainLens` (zero cross-domain finance/tech boilerplate on non-finance palaces)
 * - Causal Phi Tinh with `multiArrowTargets` grouping
 * - Zero hypothetical brightness hedging & zero fatalistic phrasing
 */

import {
  computeZiWeiDeepAnalytics,
  type AnnualDomainKey,
  type AnnualDomainPack,
  type DoubleStarResonance,
  type PalaceExtendedContext,
  type PalaceFlyingStars,
  type ZiWeiDeepAnalytics,
} from './deepAnalytics.js';
import { queryZiWeiDeepRag, type ZiWeiRagDomain } from './deepKnowledgeRag.js';
import {
  FIVE_ELEMENT_WELLNESS_FOCUS,
  cleanZiWeiDisplayText,
  formatMajorStarEntries,
  stripBrightnessFromStarLabel,
} from './formattingAndAllowlist.js';
import { evaluatePalaceStarInteractions } from './starInteractions.js';
import { getContextualStarMeaning } from './starKnowledge.js';
import type { PalaceKey, ZiWeiChart } from './types.js';

const MAJOR_ARCHETYPE_SHORT: Record<
  string,
  { trait: string; strength: string; caution: string; careers: string[] }
> = {
  'Tử Vi': {
    trait: 'khí chất điều phối, tự tôn cao và trọng chuẩn mực',
    strength: 'bao quát tổng thể, giữ uy tín và quy tụ lòng tin tập thể',
    caution: 'dễ tự gánh việc một mình hoặc cầu toàn quá mức khi thiếu cộng sự giỏi',
    careers: ['quản trị doanh nghiệp', 'điều hành tổ chức', 'hoạch định chiến lược', 'quản lý công'],
  },
  'Thiên Cơ': {
    trait: 'tư duy phân tích linh hoạt, nhạy bén quy luật và giàu sáng kiến',
    strength: 'lập kế hoạch sắc sảo, học nhanh và xoay xở tình huống phức tạp tốt',
    caution: 'suy nghĩ nhiều dễ phân tán mục tiêu hoặc căng thẳng thần kinh',
    careers: ['công nghệ thông tin', 'phân tích dữ liệu', 'tham mưu chiến lược', 'kỹ thuật thiết kế', 'giáo dục'],
  },
  'Thái Dương': {
    trait: 'tinh thần quang minh, thẳng thắn, nhiệt huyết và trọng trách nhiệm cộng đồng',
    strength: 'dám đứng mũi chịu sào, lan tỏa ảnh hưởng tích cực và xây uy tín công khai',
    caution: 'dễ ôm đồm việc người khác dẫn đến hao sức và mỏi mệt âm thầm',
    careers: ['đối ngoại', 'truyền thông', 'giáo dục', 'quản lý công', 'dịch vụ cộng đồng'],
  },
  'Vũ Khúc': {
    trait: 'cương nghị, thực tế, kỷ luật thực thi và sắc bén tài chính',
    strength: 'biến mục tiêu thành kết quả đo lường được và quản trị nguồn lực chặt chẽ',
    caution: 'giao tiếp thẳng có thể bị hiểu là khô khan hoặc quá nghiêm khắc với người thân',
    careers: ['tài chính – ngân hàng', 'kiểm toán', 'kỹ thuật sản xuất', 'quản trị vận hành', 'xây dựng'],
  },
  'Thiên Đồng': {
    trait: 'tâm tính ôn hòa, nhân hậu, giàu cảm thụ thẩm mỹ và ưa hòa khí',
    strength: 'dễ tạo thiện cảm, thích nghi nhẹ nhàng và khả năng tự tái tạo tinh thần tốt',
    caution: 'cảm hứng lên xuống theo môi trường nên dễ thiếu quyết liệt khi cần bứt tốc',
    careers: ['dịch vụ nhân văn', 'văn hóa – sáng tạo nội dung', 'ẩm thực – du lịch', 'chăm sóc khách hàng', 'giáo dục'],
  },
  'Liêm Trinh': {
    trait: 'nguyên tắc sắc sảo, cá tính rõ nét, tự trọng cao và nội tâm mãnh liệt',
    strength: 'giữ kỷ cương tốt, xử lý tình huống phức tạp sắc bén và có sức hút cá nhân',
    caution: 'khi chịu áp lực dễ nóng tính, khắt khe hoặc vướng căng thẳng về quy định/thủ tục',
    careers: ['pháp chế – tuân thủ', 'kiểm soát nội bộ', 'quản trị dự án áp lực cao', 'kỹ thuật chính xác', 'nghệ thuật biểu đạt'],
  },
  'Thiên Phủ': {
    trait: 'điềm tĩnh, chín chắn, thực tế và giỏi bảo toàn nguồn lực',
    strength: 'tích lũy bền vững, tạo cảm giác an tâm và giữ nhịp tổ chức ổn định',
    caution: 'thiên về an toàn nên đôi lúc chậm nhịp trước thay đổi đột phá',
    careers: ['ngân hàng', 'quản lý tài sản', 'hậu cần – chuỗi cung ứng', 'hành chính quản trị', 'bất động sản'],
  },
  'Thái Âm': {
    trait: 'tinh tế, thấu đáo, trực giác nhạy bén và giỏi tích lũy âm thầm',
    strength: 'quan sát sâu sắc, chu đáo và xây dựng tài sản bền bỉ theo thời gian',
    caution: 'dễ ưu tư kín đáo hoặc lo xa thái quá khi hoàn cảnh biến động',
    careers: ['tài chính dài hạn', 'bất động sản', 'nghiên cứu', 'nghệ thuật – thiết kế', 'y dược – chăm sóc sức khỏe'],
  },
  'Tham Lang': {
    trait: 'đa tài, giao tế rộng, khát vọng trải nghiệm và nhạy bén cơ hội mới',
    strength: 'kết nối xã hội linh hoạt, giàu sức hút và dám bước vào thị trường mới',
    caution: 'nhiều mối quan tâm cùng lúc dễ phân tán nguồn lực hoặc hành động cảm hứng',
    careers: ['kinh doanh – thương mại', 'ngoại giao – truyền thông', 'giải trí – sáng tạo', 'phát triển thị trường'],
  },
  'Cự Môn': {
    trait: 'tư duy phản biện sâu, ngôn từ có trọng lượng và hay truy tận gốc vấn đề',
    strength: 'nhìn ra kẽ hở người khác bỏ sót, giỏi nghiên cứu, tư vấn và thuyết phục',
    caution: 'lời nói thẳng hoặc tâm lý hoài nghi dễ phát sinh hiểu lầm thị phi',
    careers: ['luật – pháp lý', 'nghiên cứu chuyên sâu', 'giảng dạy', 'tư vấn chiến lược', 'truyền thông'],
  },
  'Thiên Tướng': {
    trait: 'chững chạc, công minh, trọng chữ tín và khéo dung hòa các bên',
    strength: 'giữ chuẩn mực tin cậy, làm cầu nối điều phối xuất sắc và được tập thể nể trọng',
    caution: 'dễ nể nang hoặc chịu ảnh hưởng mạnh từ hai cung giáp kề và môi trường cộng sự',
    careers: ['quản lý điều phối', 'ngoại giao', 'nhân sự – đối tác chiến lược', 'tư vấn doanh nghiệp', 'dịch vụ chuyên nghiệp'],
  },
  'Thiên Lương': {
    trait: 'điềm đạm, trọng đạo lý, thích che chở và giàu tư chất cố vấn',
    strength: 'xử lý khủng hoảng bình tĩnh, dày kinh nghiệm và hay hóa giải khó khăn êm thấm',
    caution: 'dễ lo toan thay người khác hoặc có xu hướng bảo thủ theo nguyên tắc cũ',
    careers: ['y tế – dược phẩm', 'giáo dục – cố vấn', 'giám sát – thanh tra', 'công tác xã hội', 'nghiên cứu'],
  },
  'Thất Sát': {
    trait: 'bản lĩnh độc lập, quyết đoán, dũng khí tiên phong và chịu tải áp lực lớn',
    strength: 'dám nhận nhiệm vụ khó, cắt quyết nhanh và càng vào thử thách càng sắc bén',
    caution: 'dễ tự tạo áp lực cô độc hoặc hành động gấp khiến người đồng hành khó theo kịp',
    careers: ['kỹ thuật thực chiến', 'điều hành dự án khai phá', 'an ninh – lực lượng vũ trang', 'kinh doanh mũi nhọn', 'phẫu thuật – cấp cứu'],
  },
  'Phá Quân': {
    trait: 'tinh thần cải tổ mạnh mẽ, dám phá vỡ lối mòn cũ để dựng mô hình mới',
    strength: 'tái cấu trúc sắc sảo, không ngại thay đổi và tạo đột phá khi thị trường bế tắc',
    caution: 'dễ chán sự ổn định lặp lại, nếu đổi hướng gấp dễ hao phí công sức tích lũy cũ',
    careers: ['tái cấu trúc doanh nghiệp', 'công nghệ đổi mới', 'sản xuất – xây dựng', 'phát triển sản phẩm mới', 'thương mại'],
  },
};

function ensureAnalytics(chart: ZiWeiChart): ZiWeiDeepAnalytics {
  return chart.deepAnalytics ?? computeZiWeiDeepAnalytics(chart);
}

function boldList(items: string[], max = 6): string {
  const sliced = items.slice(0, max);
  if (sliced.length === 0) return 'không đáng kể';
  return sliced.map((x) => `**${x}**`).join(', ');
}

function formatPalaceActiveMajors(ctx: PalaceExtendedContext): string {
  if (ctx.majorStars.length > 0) {
    return formatMajorStarEntries(ctx.majorStars, { bold: true, style: 'full' });
  }
  if (ctx.borrowedMajorStars.length > 0) {
    const borrowed = formatMajorStarEntries(ctx.borrowedMajorStars, { bold: true, style: 'full' });
    return `thế **Vô Chính Diệu** tiếp nhận lực chiếu từ đối cung **${ctx.relations.xungChieu.palaceName} (${ctx.relations.xungChieu.branch})** gồm ${borrowed}`;
  }
  return 'thế **Vô Chính Diệu** (linh hoạt theo môi trường Tam Phương Tứ Chính)';
}

function inferCareersFromStars(starNames: string[]): string[] {
  const set = new Set(starNames);
  const out: string[] = [];

  if (set.has('Thiên Hình') && (set.has('Quả Tú') || set.has('Cô Thần'))) {
    out.push('kỹ thuật chính xác', 'tài chính – kiểm toán', 'pháp luật – pháp chế', 'y tế chuyên khoa', 'lực lượng vũ trang – an ninh');
  }
  if (set.has('Thiên Mã') && set.has('Thiên Tướng') && (set.has('Địa Không') || set.has('Địa Kiếp'))) {
    out.push('kinh doanh phát triển thị trường', 'ngoại giao – đối ngoại', 'công nghệ thông tin', 'quản lý dự án năng động hay di chuyển');
  }
  for (const name of starNames) {
    const info = MAJOR_ARCHETYPE_SHORT[name];
    if (info) out.push(...info.careers);
  }
  if (set.has('Văn Xương') || set.has('Văn Khúc') || set.has('Hóa Khoa')) {
    out.push('nghiên cứu – học thuật', 'đào tạo – tư vấn chuyên môn');
  }
  if (set.has('Thiên Mã')) {
    out.push('thương mại liên vùng – logistics');
  }
  return [...new Set(out)].slice(0, 6);
}

function hasStarInList(list: string[], name: string): boolean {
  return list.some((s) => stripBrightnessFromStarLabel(s) === name);
}

/**
 * Translates annual stars & Song Tinh specifically for THIS palace's domainLens.
 * Eliminates the old generic `"rất đáng chủ động rà soát kế hoạch gắn với mảng ..."` boilerplate!
 */
function buildPalaceAnnualEventNarrative(
  analytics: ZiWeiDeepAnalytics,
  palaceKey: PalaceKey,
  ctx: PalaceExtendedContext,
  palaceDoubleStars: DoubleStarResonance[],
): string {
  const year = analytics.targetYear;
  const yearPillar = analytics.annualDomainPacks.career.yearPillarLabel;
  const ann = ctx.annualStarsAtPalace;
  const isLuuThaiTue = analytics.annualDomainPacks.career.luuThaiTuePalaceKey === palaceKey;
  const hasLuuLoc = ann.some((s) => /Lưu Lộc Tồn|Lưu Hóa Lộc/.test(s));
  const hasLuuMa = ann.some((s) => /Lưu Thiên Mã/.test(s));
  const hasLuuKy = ann.some((s) => /Lưu Hóa Kỵ/.test(s));
  const hasLuuSat = ann.some((s) => /Lưu Kình Dương|Lưu Đà La|Lưu Bạch Hổ|Lưu Kiếp Sát|Lưu Tang Môn/.test(s));
  const hasLuuKhoiViet = ann.some((s) => /Lưu Thiên Khôi|Lưu Thiên Việt|Lưu Văn Xương|Lưu Văn Khúc|Lưu Hóa Khoa/.test(s));
  const hasLuuHongDao = ann.some((s) => /Lưu Hồng Loan|Lưu Đào Hoa/.test(s));

  if (ann.length === 0 && palaceDoubleStars.length === 0) {
    const quietByPalace: Record<PalaceKey, string> = {
      menh: `Năm ${year} (${yearPillar}) không có sao lưu trọng yếu đóng trực tiếp tại cung Mệnh — tâm thế tương đối ổn định, chủ yếu chuyển động theo Đại Hạn và cung Lưu Thái Tuế.`,
      phu_mau: `Năm ${year} (${yearPillar}) quan hệ với cha mẹ, cấp trên và các thủ tục hồ sơ giữ nhịp ổn định, không có xung kích đột biến từ sao lưu trực tiếp.`,
      phuc_duc: `Năm ${year} (${yearPillar}) đời sống tinh thần và nếp gia phong giữ trạng thái bình ổn, thích hợp dưỡng tâm và củng cố nền tảng dài hạn.`,
      dien_trach: `Năm ${year} (${yearPillar}) chỗ ở và gia đạo không chịu xung động trực tiếp từ sao lưu — hợp giữ ổn định không gian sống hiện tại.`,
      quan_loc: `Năm ${year} (${yearPillar}) trục công việc vận hành tuần tự theo nhịp Đại Hạn, thích hợp đào sâu chuyên môn lõi thay vì thay đổi gấp.`,
      no_boc: `Năm ${year} (${yearPillar}) vòng bạn bè, đồng nghiệp và khách hàng giữ nhịp hài hòa, ít biến động nhân sự bất ngờ.`,
      thien_di: `Năm ${year} (${yearPillar}) môi trường bên ngoài và lịch trình di chuyển ở nhịp ổn định, thuận duy trì các mối đối ngoại sẵn có.`,
      tat_ach: `Năm ${year} (${yearPillar}) cung Tật Ách yên tĩnh trước sao lưu — thích hợp duy trì đều nếp sinh hoạt, ngủ nghỉ và rèn luyện thể lực thường ngày.`,
      tai_bach: `Năm ${year} (${yearPillar}) dòng tiền lưu thông theo nhịp công việc đều đặn, ít biến động đột ngột từ sao lưu trực tiếp.`,
      tu_tuc: `Năm ${year} (${yearPillar}) chuyện con cái và các hoạt động giao tế/hợp tác thứ cấp diễn tiến êm đềm, không có xáo trộn gấp.`,
      phu_the: `Năm ${year} (${yearPillar}) đời sống tình cảm – hôn nhân không bị sao lưu xung kích trực diện, thuận nuôi dưỡng sự ổn định từ bên trong.`,
      huynh_de: `Năm ${year} (${yearPillar}) tình cảm anh em và kho tiền mặt lưu động giữ nhịp đều, thuận tích lũy từ tốn.`,
    };
    return quietByPalace[palaceKey];
  }

  const parts: string[] = [];
  if (isLuuThaiTue) {
    parts.push(
      `**Lưu Thái Tuế** năm ${year} (${yearPillar}) nhập thẳng vào cung **${ctx.palaceName}**, đưa toàn bộ câu chuyện xoay quanh **${ctx.domainLens.domainTitle.toLowerCase()}** lên làm điểm nhấn rõ nhất trong năm.`,
    );
  }
  if (palaceDoubleStars.length > 0) {
    parts.push(
      `Các cặp Song Tinh kích hoạt trực tiếp gồm ${palaceDoubleStars
        .slice(0, 3)
        .map((r) => `**${r.pairName}** (${r.matchTypeLabel.toLowerCase()} tại cung ${r.activatedPalaceName})`)
        .join(', ')}.`,
    );
  }

  const triggerSignals: string[] = [];
  if (hasLuuLoc) {
    const locMap: Record<PalaceKey, string> = {
      menh: 'mở thêm tinh thần hào hứng và duyên thuận cho lựa chọn cá nhân',
      phu_mau: 'tạo sự nâng đỡ từ cha mẹ, cấp trên hoặc giúp hồ sơ giấy tờ trôi chảy hơn',
      phuc_duc: 'đem lại niềm vui tinh thần, sự thư thái nội tâm và gia đạo thuận hòa',
      dien_trach: 'tạo điều kiện tốt để cải thiện không gian sống, mua sắm tiện nghi hoặc tích sản',
      quan_loc: 'mở rộng cơ hội dự án, vị thế chuyên môn hoặc nguồn việc mới đáng giá',
      no_boc: 'tăng thiện chí từ bạn bè, khách hàng và mở ra mối hợp tác có lợi',
      thien_di: 'ra ngoài dễ gặp người giúp đỡ, thuận lợi cho công tác xa, mở rộng địa bàn và tăng uy tín công chúng',
      tat_ach: 'hỗ trợ khả năng phục hồi thể lực và tinh thần nhẹ nhõm hơn',
      tai_bach: 'kích hoạt nguồn thu nhập tăng trưởng rõ từ năng lực chuyên môn hoặc dự án mới',
      tu_tuc: 'mang tin vui gắn kết với con cái hoặc lợi thế ở các dự án sáng tạo chung',
      phu_the: 'nuôi dưỡng sự ấm áp, thiện cảm và cơ hội tích cực trong đời sống lứa đôi',
      huynh_de: 'củng cố sự tương trợ của anh em/đồng đội và giúp kho tiền mặt dễ tích đọng',
    };
    triggerSignals.push(locMap[palaceKey]);
  }
  if (hasLuuMa) {
    const maMap: Record<PalaceKey, string> = {
      thien_di: 'nhịp đi xa, công tác liên vùng hoặc thay đổi môi trường sinh hoạt/làm việc tăng rõ rệt',
      dien_trach: 'dễ có kế hoạch sửa sang, di dời chỗ ở hoặc thay đổi không gian làm việc',
      quan_loc: 'dễ luân chuyển vị trí, nhận nhiệm vụ đa địa điểm hoặc thay đổi quy trình làm việc',
      phu_the: 'lịch trình di chuyển nhiều dễ tạo khoảng cách địa lý ngắn hạn giữa hai người, cần chủ động giữ kết nối',
      tat_ach: 'cường độ di chuyển và vận động cao nên cần giữ sức bền và an toàn giao thông',
      tai_bach: 'dòng tiền xoay vòng nhanh qua hoạt động thương mại hoặc công tác xa',
      menh: 'thôi thúc bản thân dịch chuyển, đổi mới nhịp sống và mở rộng tầm trải nghiệm',
      phu_mau: 'dễ có lịch thăm hỏi xa hoặc thay đổi nhân sự cấp trên trực tiếp',
      phuc_duc: 'nên du lịch đổi gió hoặc thay đổi không gian thư giãn để tái tạo tinh thần',
      no_boc: 'mở rộng kết nối với đối tác và khách hàng ở khu vực mới',
      tu_tuc: 'con cái hoặc dự án chung có nhịp thay đổi môi trường học tập/triển khai',
      huynh_de: 'anh em hoặc cộng sự có sự dịch chuyển công việc/chỗ ở',
    };
    triggerSignals.push(maMap[palaceKey]);
  }
  if (hasLuuKhoiViet) {
    triggerSignals.push(
      `quý nhân và sự minh bạch học thuật (${ann.filter((s) => /Khôi|Việt|Xương|Khúc|Khoa/.test(s)).slice(0, 3).join(', ')}) hỗ trợ tháo gỡ vướng mắc bằng tri thức và giấy tờ rõ ràng`,
    );
  }
  if (hasLuuHongDao && (palaceKey === 'phu_the' || palaceKey === 'thien_di' || palaceKey === 'menh' || palaceKey === 'tu_tuc')) {
    triggerSignals.push('tăng sức hút xã hội, nhân duyên tươi sáng và dễ có sự kiện vui trong giao tế');
  }
  if (hasLuuKy || hasLuuSat) {
    const riskMap: Record<PalaceKey, string> = {
      menh: 'áp lực tinh thần và sự va chạm nguyên tắc tăng cao, dễ nóng vội nếu thiếu nhịp nghỉ',
      phu_mau: 'cần mềm mỏng khi bất đồng quan điểm với cha mẹ/cấp trên và rà kỹ từng điều khoản hồ sơ pháp lý',
      phuc_duc: 'dễ suy tư kéo dài hoặc nhạy cảm quá mức, cần chủ động giữ tâm tĩnh và tránh lo xa',
      dien_trach: 'dễ phát sinh chi phí sửa chữa nhà cửa, thủ tục giấy tờ cư trú hoặc căng thẳng không khí trong nhà',
      quan_loc: 'áp lực tiến độ, cạnh tranh nội bộ hoặc đòi hỏi siết chặt quy trình công việc tăng mạnh',
      no_boc: 'đề phòng hiểu lầm tín nhiệm với bạn bè/đối tác hoặc biến động nhân sự hỗ trợ',
      thien_di: 'ra ngoài dễ gặp sự cạnh tranh gay gắt, thay đổi lịch trình bất ngờ hoặc áp lực từ lời ra tiếng vào của môi trường bên ngoài',
      tat_ach: 'cơ thể dễ phản ứng mệt mỏi khi thức khuya hoặc căng thẳng kéo dài, cần đi khám kiểm tra định kỳ sớm',
      tai_bach: 'cảnh báo khoản chi đột xuất hoặc tắc nghẽn dòng tiền nếu quyết định đầu tư/cho vay thiếu đảm bảo',
      tu_tuc: 'cần kiên nhẫn lắng nghe con cái nhiều hơn và tránh hùn hạp góp vốn mù mờ',
      phu_the: 'dễ nhạy cảm, chạm tự ái hoặc lệch nhịp giao tiếp khi đôi bên đều chịu áp lực bên ngoài',
      huynh_de: 'cần rạch ròi tài chính với anh em/cộng sự và kiểm soát khoản rút tiền mặt đột xuất khỏi quỹ tích lũy',
    };
    triggerSignals.push(riskMap[palaceKey]);
  }

  if (triggerSignals.length > 0) {
    parts.push(
      `Với nhóm sao lưu ${boldList(ann, 6)} nhập cung, diễn biến thực tế trong năm ${year} nghiêng về: ${triggerSignals.join('; ')}.`,
    );
  } else {
    parts.push(
      `Nhóm sao lưu ${boldList(ann, 6)} kích hoạt nhẹ các tương tác xoay quanh ${ctx.domainLens.lifeFocusAreas.join(', ')} trong năm ${year}.`,
    );
  }

  return parts.join(' ');
}

/* ============================================================================
   12-PALACE DOMAIN-SPECIFIC MITIGATION BUILDER (ZERO OFF-DOMAIN BOILERPLATE)
============================================================================ */

function formatPresentStars(
  allowedSet: Set<string>,
  candidates: readonly string[],
  joiner = ' – ',
): string {
  return candidates.filter((c) => allowedSet.has(c)).join(joiner);
}

/**
 * Generates 3–4 concrete, domain-locked mitigation actions for ANY of the 12 palaces,
 * explicitly naming which star, combination, or Phi Tinh arrow each advice resolves.
 * Strictly NEVER mentions a star outside `ctx.allowedStars` and NEVER drops finance/tech
 * templates onto non-finance palaces (Phu Thê, Tật Ách, Phụ Mẫu, Thiên Di, etc.).
 */
function buildDomainSpecificMitigations(
  palaceKey: PalaceKey,
  ctx: PalaceExtendedContext,
  flight: PalaceFlyingStars,
  palaceDoubleStars: DoubleStarResonance[],
): string[] {
  const actions: string[] = [];
  const allowedSet = new Set(ctx.allowedStars);
  const residentAll = [
    ...ctx.majorStars.map((m) => m.name),
    ...ctx.auxiliaryGroups.auspiciousAndRescue.map(stripBrightnessFromStarLabel),
    ...ctx.auxiliaryGroups.maleficAndChallenging.map(stripBrightnessFromStarLabel),
    ...ctx.auxiliaryGroups.romanceAndMobility.map(stripBrightnessFromStarLabel),
  ];

  const hasLocTonGiapKinhDa =
    hasStarInList(residentAll, 'Lộc Tồn') &&
    allowedSet.has('Kình Dương') &&
    allowedSet.has('Đà La') &&
    ctx.relations.giapNotes.some((n) => /Kình Dương – Đà La/.test(n));
  const khongKiepStr = formatPresentStars(allowedSet, ['Địa Không', 'Địa Kiếp']);
  const kinhDaStr = formatPresentStars(allowedSet, ['Kình Dương', 'Đà La']);
  const hoaLinhStr = formatPresentStars(allowedSet, ['Hỏa Tinh', 'Linh Tinh']);
  const coQuaStr = formatPresentStars(allowedSet, ['Cô Thần', 'Quả Tú']);
  const bachHoTangStr = formatPresentStars(allowedSet, ['Bạch Hổ', 'Tang Môn']);
  const khocHuStr = formatPresentStars(allowedSet, ['Thiên Khốc', 'Thiên Hư']);
  const hasHinh = allowedSet.has('Thiên Hình');
  const hasMa = allowedSet.has('Thiên Mã');
  const hasKyInCluster = allowedSet.has('Hóa Kỵ');

  const firstMultiArrow = flight.multiArrowTargets[0];
  const kyArrow = flight.kyTo;
  const kyStarParen = allowedSet.has(kyArrow.starName) ? ` (${kyArrow.starName})` : '';

  switch (palaceKey) {
    case 'menh': {
      if (ctx.isVoChinhDieu) {
        actions.push(
          `**Chế hóa thế Vô Chính Diệu${ctx.hasTuan || ctx.hasTriet ? ` đắc ${ctx.hasTuan ? 'Tuần' : 'Triệt'}` : ''}:** Chủ động chọn môi trường làm việc minh bạch, người thầy và nhóm cộng sự chín chắn để hấp thụ tinh hoa tích cực thay vì để ngoại cảnh dẫn dắt cảm tính.`,
        );
      }
      if (khongKiepStr || hoaLinhStr) {
        const satName = [khongKiepStr, hoaLinhStr].filter(Boolean).join(', ');
        actions.push(
          `**Tiết chế xung động từ ${satName}:** Duy trì nguyên tắc tạm dừng 24 giờ trước các quyết định bước ngoặt, tách cảm xúc bộc phát khỏi đánh giá lý trí.`,
        );
      }
      if (ctx.trangSinhStage.contrastWarning) {
        actions.push(
          `**Điều hòa độ lệch vỏ ngoài – nội lực ở đất ${ctx.trangSinhStage.name}:** Chia công việc thành từng khối tập trung sâu xen kẽ nhịp nghỉ phục hồi, tránh tự gánh toàn bộ đến cạn sức.`,
        );
      }
      if (kinhDaStr || hasHinh) {
        const sharpStr = [kinhDaStr, hasHinh ? 'Thiên Hình' : ''].filter(Boolean).join(', ');
        actions.push(
          `**Làm mềm cạnh sắc của ${sharpStr}:** Dùng sự thẳng thắn và kỷ luật cho tiêu chuẩn công việc, còn trong giao tiếp gần gũi hãy ưu tiên lắng nghe trước khi kết luận.`,
        );
      }
      actions.push(
        `**Hóa giải mạch Phi Hóa Kỵ${kyStarParen} → Cung ${kyArrow.targetPalaceName}:** Giảm xu hướng tự đặt áp lực quá mức lên phương diện **${kyArrow.targetPalaceName}** bằng các mốc hành động thực tế vừa sức.`,
      );
      break;
    }

    case 'phu_mau': {
      actions.push(
        `**Ứng xử hòa ái với cha mẹ & trưởng bối (trục Phụ Mẫu – ${ctx.branch}):** Chủ động thăm hỏi, chia sẻ kế hoạch sống theo cách tôn trọng kinh nghiệm thế hệ trước nhưng vẫn giữ ranh giới tự chủ điềm tĩnh.`,
      );
      const pmPressure = [kinhDaStr, hasHinh ? 'Thiên Hình' : '', hoaLinhStr, khongKiepStr]
        .filter(Boolean)
        .slice(0, 2)
        .join(', ');
      if (pmPressure) {
        actions.push(
          `**Chế hóa áp lực từ ${pmPressure} với cấp trên & hồ sơ văn thư:** Khi trao đổi với lãnh đạo hoặc cơ quan quản lý, luôn trình bày bằng văn bản minh bạch, đọc kỹ từng điều khoản hợp đồng và tránh tranh luận thẳng gay gắt trước tập thể.`,
        );
      } else {
        actions.push(
          `**Phát huy nền tảng Văn Thư tại cung Phụ Mẫu:** Lưu trữ khoa học toàn bộ hồ sơ pháp lý, bằng cấp, thỏa thuận làm việc và chủ động xin tham vấn từ người đi trước có uy tín.`,
        );
      }
      if (firstMultiArrow) {
        actions.push(
          `**Hóa giải mũi tên kép (${firstMultiArrow.transformations.join(' + ')}) sang Cung ${firstMultiArrow.targetPalaceName}:** Tách bạch kỳ vọng từ gia đình gốc hoặc cấp trên khỏi áp lực lên phương diện **${firstMultiArrow.targetPalaceName}**.`,
        );
      } else {
        actions.push(
          `**Hóa giải Phi Hóa Kỵ${kyStarParen} → Cung ${kyArrow.targetPalaceName}:** Không để bất đồng với gia đình gốc hay lãnh đạo lan sang gây căng thẳng tại phương diện **${kyArrow.targetPalaceName}**.`,
        );
      }
      break;
    }

    case 'phuc_duc': {
      actions.push(
        `**Bồi dưỡng sức bền tinh thần (đất ${ctx.trangSinhStage.name} tại Phúc Đức):** Thiết lập thời gian tĩnh tâm cố định hằng tuần (đọc sách, đi bộ ngoài trời, thiền thở) để giữ nội tâm sáng suốt trước áp lực.`,
      );
      const pdSat = [khongKiepStr, khocHuStr, coQuaStr, hasKyInCluster ? 'Hóa Kỵ' : '']
        .filter(Boolean)
        .slice(0, 2)
        .join(', ');
      if (pdSat) {
        actions.push(
          `**Giải tỏa tâm lý lo xa do ${pdSat}:** Viết rõ nỗi bận tâm ra giấy để phân tách điều kiểm soát được và điều ngoài tầm tay, tránh tự gặm nhấm suy tư về đêm làm ảnh hưởng sức sáng suốt ở đối cung Tài Bạch và hòa khí tam hợp Phu Thê.`,
        );
      }
      actions.push(
        `**Vun bồi gia phong & phúc ấm dòng họ:** Duy trì kết nối ấm áp với họ hàng, gìn giữ lời hứa và làm việc thiện thiết thực trong khả năng — đây là nguồn nâng đỡ bền vững nhất cho cả tài vận lẫn hôn nhân.`,
      );
      actions.push(
        `**Điều tiết Phi Hóa Kỵ${kyStarParen} → Cung ${kyArrow.targetPalaceName}:** Giữ nhịp tâm lý bình tĩnh trước các quyết định liên quan tới **${kyArrow.targetPalaceName}**, không quyết định trong lúc mệt mỏi hay nặng lòng.`,
      );
      break;
    }

    case 'dien_trach': {
      actions.push(
        `**Củng cố không gian sống & hòa khí gia đạo (${ctx.stem} ${ctx.branch}):** Giữ nhà cửa gọn gàng, sáng thoáng và duy trì những bữa cơm sum họp định kỳ để giảm căng thẳng giữa các thành viên.`,
      );
      const dtSat = [khongKiepStr, kinhDaStr, hoaLinhStr, hasHinh ? 'Thiên Hình' : '']
        .filter(Boolean)
        .slice(0, 2)
        .join(', ');
      if (dtSat) {
        actions.push(
          `**Chế hóa biến động nhà cửa từ ${dtSat}:** Mọi giao dịch mua bán, thuê dài hạn hay sửa chữa nhà đất phải kiểm tra đầy đủ sổ đỏ, quy hoạch và dự toán phát sinh bằng văn bản trước khi đặt cọc.`,
        );
      }
      if (hasMa) {
        actions.push(
          `**Ứng tượng Thiên Mã tại trục Điền Trạch:** Chủ động sắp xếp lại bố cục nội thất hoặc chuẩn bị phương án chỗ ở linh hoạt gần trục giao thông thuận tiện cho công việc.`,
        );
      }
      actions.push(
        `**Hóa giải Phi Hóa Kỵ${kyStarParen} → Cung ${kyArrow.targetPalaceName}:** Minh bạch phân công trách nhiệm và chi phí sinh hoạt trong nhà để chuyện nhà cửa không dồn áp lực sang **${kyArrow.targetPalaceName}**.`,
      );
      break;
    }

    case 'quan_loc': {
      const qlSharp = [hasHinh ? 'Thiên Hình' : '', kinhDaStr].filter(Boolean).join(', ');
      if (qlSharp) {
        actions.push(
          `**Chuyển hóa khí chất sắc bén của ${qlSharp} vào nghề nghiệp:** Tập trung vào các vai trò đòi hỏi chuẩn mực, kiểm soát chất lượng, kỷ luật quy trình và báo cáo bằng số liệu đo lường rõ ràng.`,
        );
      }
      const qlFire = [khongKiepStr, hoaLinhStr].filter(Boolean).join(', ');
      if (qlFire) {
        actions.push(
          `**Ứng tượng ${qlFire} trong sự nghiệp:** Hướng năng lượng đột phá vào việc cải tiến quy trình, học chứng chỉ chuyên môn mới hoặc triển khai dự án sáng tạo theo từng mốc nhỏ có kiểm soát tiến độ.`,
        );
      }
      if (hasMa) {
        actions.push(
          `**Phát huy Thiên Mã tại trục Quan Lộc:** Chủ động đảm nhận nhiệm vụ công tác, mở rộng thị trường liên vùng hoặc dự án năng động thay vì gò mình trong công việc bàn giấy đơn điệu.`,
        );
      }
      actions.push(
        `**Hóa giải Phi Hóa Kỵ${kyStarParen} → Cung ${kyArrow.targetPalaceName}:** Giữ ranh giới lành mạnh giữa giờ làm việc và đời sống riêng, tránh để áp lực công việc làm ảnh hưởng đến phương diện **${kyArrow.targetPalaceName}**.`,
      );
      break;
    }

    case 'no_boc': {
      actions.push(
        `**Chọn lọc bạn bè & đối tác tin cậy (Cung Nô Bộc · ${ctx.branch}):** Ưu tiên hợp tác với người minh bạch sổ sách, giữ chữ tín và có năng lực bổ trợ thay vì chỉ dựa trên cảm tình quen biết.`,
      );
      const nbSat = [hasKyInCluster ? 'Hóa Kỵ' : '', khongKiepStr, kinhDaStr, hasHinh ? 'Thiên Hình' : '']
        .filter(Boolean)
        .slice(0, 2)
        .join(', ');
      if (nbSat) {
        actions.push(
          `**Phòng rủi ro tín nhiệm do ${nbSat}:** Mọi thỏa thuận cộng tác, giao việc cho cấp dưới hoặc cung ứng cho khách hàng đều phải có hợp đồng rõ phạm vi trách nhiệm, mốc nghiệm thu và giới hạn rủi ro; tránh đứng tên bảo lãnh hộ.`,
        );
      }
      actions.push(
        `**Bảo vệ đối cung Huynh Đệ (kho tiền mặt) khi giao tế:** Phân định rõ giữa quỹ giao lưu bạn bè với tài sản tích lũy cá nhân để quan hệ xã giao luôn nhẹ nhàng, bền lâu.`,
      );
      actions.push(
        `**Hóa giải Phi Hóa Kỵ${kyStarParen} → Cung ${kyArrow.targetPalaceName}:** Chủ động kiểm soát thông tin và kỳ vọng khi hợp tác để chuyện đối tác/đồng nghiệp không gây xáo trộn sang **${kyArrow.targetPalaceName}**.`,
      );
      break;
    }

    case 'thien_di': {
      if (ctx.isVoChinhDieu && (ctx.hasTuan || ctx.hasTriet)) {
        actions.push(
          `**Phát huy thế Vô Chính Diệu đắc ${ctx.hasTuan && ctx.hasTriet ? 'Tuần – Triệt' : ctx.hasTuan ? 'Tuần' : 'Triệt'} khi ra xã hội:** Sự điềm tĩnh quan sát và chậm một nhịp trước khi bộc lộ quan điểm giúp bạn sàng lọc được môi trường đối ngoại tốt và tránh va chạm không đáng có.`,
        );
      }
      if (hasLocTonGiapKinhDa) {
        actions.push(
          `**Chế hóa cách Lộc Tồn giáp Kình Dương – Đà La ở môi trường bên ngoài:** Khi ra ngoài dễ đạt uy tín và cơ hội tốt nhưng cũng hay có người cạnh tranh kèn cựa hai bên — hãy giữ phong thái khiêm nhường, minh bạch thành quả chung và dùng văn bản rõ ràng khi đối ngoại để bảo toàn vị thế.`,
        );
      } else {
        const tdSat = [kinhDaStr, khongKiepStr, hoaLinhStr].filter(Boolean).slice(0, 2).join(', ');
        if (tdSat) {
          actions.push(
            `**Ứng xử điềm tĩnh trước cạnh tranh ngoại cảnh (${tdSat}):** Chuẩn bị kỹ thông tin văn hóa, đối tác và lộ trình trước mỗi chuyến đi xa hoặc chuyển môi trường sống; giữ thái độ mềm dẻo để tránh tranh chấp công khai.`,
          );
        }
      }
      if (hasMa) {
        actions.push(
          `**Ứng tượng Thiên Mã trên trục xuất hành:** Chủ động lên kế hoạch công tác, mở rộng giao lưu liên vùng và kiểm tra kỹ giấy tờ, lịch trình đi lại trước mỗi chuyến đi xa.`,
        );
      }
      if (firstMultiArrow) {
        actions.push(
          `**Hóa giải mũi tên kép (${firstMultiArrow.transformations.join(' + ')}) từ Thiên Di → Cung ${firstMultiArrow.targetPalaceName}:** Không mang áp lực cạnh tranh, cái tôi đối ngoại hay lịch trình di chuyển dày đặc từ bên ngoài về gây căng thẳng trực tiếp cho phương diện **${firstMultiArrow.targetPalaceName}**.`,
        );
      } else {
        actions.push(
          `**Hóa giải Phi Hóa Kỵ${kyStarParen} → Cung ${kyArrow.targetPalaceName}:** Tách bạch ranh giới giữa áp lực xã hội bên ngoài với phương diện **${kyArrow.targetPalaceName}**, dành thời gian chuyển trạng thái khi trở về từ công việc đối ngoại.`,
        );
      }
      break;
    }

    case 'tat_ach': {
      actions.push(
        `**Chăm sóc dưỡng sinh theo ngũ hành cung ${ctx.element} (không thay chẩn đoán y khoa):** Lưu tâm điều hòa ${FIVE_ELEMENT_WELLNESS_FOCUS[ctx.element]}; duy trì khám sức khỏe định kỳ hằng năm thay vì đợi mỏi mệt kéo dài mới kiểm tra.`,
      );
      actions.push(
        `**Cân bằng nhịp sinh học theo đất ${ctx.trangSinhStage.name}:** Khóa khung giờ ngủ ổn định trước 23h, ăn uống điều độ và tập vận động vừa sức 3–4 buổi/tuần (đi bộ nhanh, bơi, giãn cơ) để duy trì sức bền nền.`,
      );
      const taResidentPressure = ctx.auxiliaryGroups.maleficAndChallenging
        .map(stripBrightnessFromStarLabel)
        .filter((s) =>
          [
            'Kình Dương',
            'Đà La',
            'Hỏa Tinh',
            'Linh Tinh',
            'Địa Không',
            'Địa Kiếp',
            'Thiên Hình',
            'Bạch Hổ',
            'Tang Môn',
            'Thiên Khốc',
            'Thiên Hư',
            'Cô Thần',
            'Quả Tú',
            'Tử Phù',
            'Quan Phủ',
          ].includes(s),
        )
        .slice(0, 2)
        .join(', ');
      const taPressure =
        taResidentPressure ||
        [bachHoTangStr, khocHuStr, coQuaStr, khongKiepStr, hoaLinhStr, kinhDaStr]
          .filter(Boolean)
          .slice(0, 2)
          .join(', ');
      if (taPressure) {
        actions.push(
          `**Giải tỏa áp lực nội tâm riêng tư do ${taPressure}:** Không nén giữ bức bối một mình — hãy duy trì thói quen hít thở sâu, viết nhật ký hoặc chia sẻ định kỳ cùng người thân tin cậy để tránh căng thẳng tâm lý chuyển hóa thành suy nhược thể chất.`,
        );
      }
      actions.push(
        `**Ngắt mạch Phi Hóa Kỵ${kyStarParen} → Cung ${kyArrow.targetPalaceName}:** Khi cơ thể có dấu hiệu mệt hoặc mất ngủ, hãy tạm giảm tải ngay các việc gắn với **${kyArrow.targetPalaceName}** để ưu tiên hồi phục thể lực trước.`,
      );
      break;
    }

    case 'tai_bach': {
      actions.push(
        `**Quản trị dòng tiền & bảo toàn kho tiền mặt (Tài Bạch – Huynh Đệ):** Trích tự động 20–30% thu nhập ngay khi tiền về vào tài khoản tích lũy riêng, duy trì quỹ dự phòng độc lập ít nhất 6 tháng chi phí thiết yếu trước khi mở rộng chi tiêu.`,
      );
      const tbSat = [khongKiepStr, kinhDaStr, hasKyInCluster ? 'Hóa Kỵ' : '']
        .filter(Boolean)
        .slice(0, 2)
        .join(', ');
      if (tbSat) {
        actions.push(
          `**Chế hóa biến động tài chính do ${tbSat}:** Tuyệt đối tránh đầu tư tất tay, đòn bẩy vay nợ rủi ro cao hay cho vay tín chấp cảm tính; đặt hạn mức cắt lỗ và rà soát ngân sách theo tháng.`,
        );
      }
      actions.push(
        `**Nuôi dưỡng nguồn sinh tài ở đối cung Phúc Đức:** Đầu tư đều đặn vào năng lực chuyên môn lõi và giữ tâm thế tỉnh táo khi ra quyết định tài chính, tránh mua sắm hoặc đầu tư để giải tỏa cảm xúc.`,
      );
      actions.push(
        `**Hóa giải Phi Hóa Kỵ${kyStarParen} → Cung ${kyArrow.targetPalaceName}:** Rạch ròi dòng tiền cá nhân với chi phí phát sinh ở phương diện **${kyArrow.targetPalaceName}**, luôn lập dự toán trần trước khi chi lớn.`,
      );
      break;
    }

    case 'tu_tuc': {
      actions.push(
        `**Đồng hành và lắng nghe con cái / thế hệ kế cận (Cung Tử Tức · ${ctx.branch}):** Giữ sự nhất quán trong nguyên tắc giáo dục nhưng tôn trọng cá tính riêng của trẻ, ưu tiên khích lệ và làm gương hơn là áp đặt kỳ vọng cứng nhắc.`,
      );
      const ttSat = [hasKyInCluster ? 'Hóa Kỵ' : '', khongKiepStr, kinhDaStr, hasHinh ? 'Thiên Hình' : '']
        .filter(Boolean)
        .slice(0, 2)
        .join(', ');
      if (ttSat) {
        actions.push(
          `**Phòng rủi ro hùn hạp & giao tế thứ cấp do ${ttSat}:** Khi hợp tác góp vốn dự án chung, bắt buộc ký thỏa thuận minh bạch tỷ lệ sở hữu, quyền kiểm soát và điều khoản rút vốn; giữ ranh giới cảm xúc chuẩn mực trong giao tế bên ngoài.`,
        );
      }
      actions.push(
        `**Hóa giải Phi Hóa Kỵ${kyStarParen} → Cung ${kyArrow.targetPalaceName}:** Cân đối thời gian và nguồn lực hợp lý để mối bận tâm về con cái hoặc dự án hợp tác không gây quá tải cho phương diện **${kyArrow.targetPalaceName}**.`,
      );
      break;
    }

    case 'phu_the': {
      const ptResidentMalefics = ctx.auxiliaryGroups.maleficAndChallenging
        .map(stripBrightnessFromStarLabel)
        .filter((s) =>
          [
            'Địa Không',
            'Địa Kiếp',
            'Cô Thần',
            'Quả Tú',
            'Thiên Hình',
            'Kình Dương',
            'Đà La',
            'Hỏa Tinh',
            'Linh Tinh',
            'Bạch Hổ',
            'Thiên Khốc',
            'Thiên Hư',
          ].includes(s),
        )
        .slice(0, 2)
        .join(', ');
      const ptSat =
        ptResidentMalefics ||
        [khongKiepStr, coQuaStr, hasHinh ? 'Thiên Hình' : '', kinhDaStr, hoaLinhStr]
          .filter(Boolean)
          .slice(0, 2)
          .join(', ');
      if (ptSat) {
        actions.push(
          `**Chế hóa ứng tượng ${ptSat} trong hôn nhân:** Không vội vàng cam kết theo cảm xúc nhất thời; ưu tiên tiến tới hôn nhân khi đôi bên đã chín chắn, tôn trọng khoảng không gian riêng tư và chia sẻ thẳng thắn nhưng ấm áp thay vì giữ im lặng hoặc kiểm soát nhau.`,
        );
      } else {
        actions.push(
          `**Nuôi dưỡng độ hòa hợp lứa đôi (Cung Phu Thê · ${ctx.branch}):** Duy trì thói quen trò chuyện sâu mỗi tuần không thiết bị điện tử để cập nhật cảm xúc và mục tiêu sống chung của cả hai.`,
        );
      }
      actions.push(
        `**Tách áp lực sự nghiệp (đối cung Quan Lộc) khỏi mái ấm:** Thống nhất nguyên tắc không mang giọng điệu chỉ đạo công việc về nhà và chủ động phân chia việc gia đình minh bạch, công bằng.`,
      );
      if (firstMultiArrow) {
        actions.push(
          `**Hóa giải mũi tên kép (${firstMultiArrow.transformations.join(' + ')}) sang Cung ${firstMultiArrow.targetPalaceName}:** Điều hòa cái tôi và kỳ vọng trong hôn nhân để cảm xúc vợ chồng trở thành động lực nâng đỡ thay vì tạo áp lực lên **${firstMultiArrow.targetPalaceName}**.`,
        );
      } else {
        actions.push(
          `**Hóa giải Phi Hóa Kỵ${kyStarParen} → Cung ${kyArrow.targetPalaceName}:** Khi nảy sinh bất đồng tình cảm, ưu tiên giải quyết gọn trong ngày thay vì để nặng lòng kéo dài ảnh hưởng sang **${kyArrow.targetPalaceName}**.`,
        );
      }
      break;
    }

    case 'huynh_de': {
      actions.push(
        `**Giữ hòa khí anh chị em & cộng sự ngang hàng (Cung Huynh Đệ · ${ctx.branch}):** Tôn trọng lối sống riêng của nhau, hỗ trợ trong khả năng thực tế và luôn minh bạch khi có việc chung trong gia đình.`,
      );
      actions.push(
        `**Bảo toàn Điền Tài chi khố (kho tiền mặt & thanh khoản):** Phân tách rạch ròi tài khoản tiết kiệm dự phòng với các khoản chi tiêu xã giao (đối cung Nô Bộc), tránh để tiền mặt bị rút mỏng đột ngột vì cả nể.`,
      );
      const hdSat = [khongKiepStr, kinhDaStr, hasKyInCluster ? 'Hóa Kỵ' : '']
        .filter(Boolean)
        .slice(0, 2)
        .join(', ');
      if (hdSat) {
        actions.push(
          `**Chế hóa áp lực hao hụt từ ${hdSat}:** Không vay mượn vòng tròn hay đứng tên tài chính chung với bạn bè/cộng sự ngang hàng khi chưa có văn bản rõ ràng.`,
        );
      }
      actions.push(
        `**Hóa giải Phi Hóa Kỵ${kyStarParen} → Cung ${kyArrow.targetPalaceName}:** Đặt nguyên tắc rõ ràng ngay từ đầu để chuyện anh em hoặc xoay chuyển thanh khoản không gây áp lực ngược sang **${kyArrow.targetPalaceName}**.`,
      );
      break;
    }
  }

  // Append active Song Tinh mitigation ONLY if relevant to this palace & domain-aligned
  if (palaceDoubleStars.length > 0 && actions.length < 4) {
    const topDs = palaceDoubleStars[0];
    actions.push(
      `**Ứng tượng với ${topDs.pairName} năm nay:** ${buildDomainAwareDoubleStarAdvice(topDs, palaceKey)}`,
    );
  }

  return actions.slice(0, 4);
}

function buildDomainAwareDoubleStarAdvice(
  ds: DoubleStarResonance,
  palaceKey: PalaceKey,
): string {
  if (ds.pairName === 'Song Lộc') {
    switch (palaceKey) {
      case 'phu_the':
        return 'Chủ động vun đắp hòa khí, tận dụng nhịp thuận lợi để mở lòng chia sẻ, bàn kế hoạch gắn bó nghiêm túc hoặc hóa giải hiểu lầm cũ thay vì chủ quan lơ là cảm xúc đối phương.';
      case 'tat_ach':
        return 'Tận dụng thời điểm thể trạng và tinh thần có nhiều sinh lực để xây nếp ăn ngủ điều độ, rèn luyện thể lực và khám sức khỏe định kỳ thay vì chủ quan lao lực quá sức.';
      case 'phuc_duc':
        return 'Dành thời gian nuôi dưỡng đời sống tinh thần, học hỏi chiều sâu và kết nối ấm áp với dòng họ để giữ nguồn phúc khí lan tỏa lâu dài.';
      case 'phu_mau':
        return 'Chủ động vun đắp tình cảm với cha mẹ, trưởng bối hoặc thúc đẩy sự đồng thuận với cấp trên và hoàn thiện các giấy tờ, bằng cấp quan trọng.';
      case 'tu_tuc':
        return 'Tận dụng giai đoạn thuận hòa để đồng hành gần gũi cùng con cái/thế hệ kế cận, hoặc triển khai các dự án hợp tác sáng tạo đã kiểm tra kỹ điều khoản.';
      case 'dien_trach':
        return 'Thuận lợi để cải thiện không gian sống, chăm lo tổ ấm hoặc xúc tiến kế hoạch an cư – tích sản khi hồ sơ pháp lý đã đầy đủ.';
      case 'thien_di':
        return 'Chủ động mở rộng giao tế, hợp tác liên vùng hoặc nắm bắt cơ hội công tác xa đã chuẩn bị kỹ, đồng thời giữ phong thái khiêm tốn và văn bản rõ ràng.';
      case 'no_boc':
        return 'Mở rộng kết nối với cộng sự, khách hàng chất lượng cao và củng cố cơ chế phối hợp minh bạch đôi bên cùng có lợi.';
      default:
        return ds.mitigationAdvice;
    }
  }
  return ds.mitigationAdvice;
}

/* ============================================================================
   MODE 1: 5-BLOCK DEEP PALACE INTERPRETATION (CHUẨN TẤT CẢ 12 CUNG)
============================================================================ */

export function buildDeepPalaceFallbackMarkdown(chart: ZiWeiChart, palaceKey: PalaceKey): string {
  const analytics = ensureAnalytics(chart);
  const ctx = analytics.palaceContext[palaceKey];
  const elemDyn = analytics.palaceElementDynamics[palaceKey];
  const flight = analytics.flyingStarsByPalace[palaceKey];
  const interactions = evaluatePalaceStarInteractions(chart, palaceKey);

  const allowedPatternPalaceNames = new Set(
    [
      ctx.palaceName,
      ctx.relations.tamHop[0].palaceName,
      ctx.relations.tamHop[1].palaceName,
      ctx.relations.xungChieu.palaceName,
    ].map((n) => n.toLowerCase()),
  );
  const palacePatterns = chart.patterns.filter(
    (pat) =>
      pat.relatedPalaces.length > 0 &&
      pat.relatedPalaces.every((rp) => allowedPatternPalaceNames.has(rp.toLowerCase())),
  );

  const palaceDoubleStars = analytics.doubleStarResonances.filter(
    (r) => r.activatedPalaceKey === palaceKey || r.natalPalaceKey === palaceKey,
  );

  const majorCleanNames = ctx.majorStars.map((m) => m.name);
  const borrowedCleanNames = ctx.borrowedMajorStars.map((b) => b.name);
  const activeMajorNames = majorCleanNames.length > 0 ? majorCleanNames : borrowedCleanNames;
  const tamPhuongAllStarNames = ctx.allowedStars;

  // --- BLOCK 1: Khí chất Bản cung, Ngũ hành & Nội lực ---
  const bodyPalaceBanner =
    ctx.isBodyPalace && ctx.bodyPalaceFocus
      ? [
          `> **Trọng tâm Hậu vận — ${ctx.bodyPalaceFocus.headline}:** ${ctx.bodyPalaceFocus.midLifeShift} ${ctx.bodyPalaceFocus.strategicMeaning}`,
          '',
        ]
      : [];

  const majorDescLines: string[] = [];
  if (ctx.majorStars.length > 0) {
    for (const m of ctx.majorStars) {
      const starCtx = getContextualStarMeaning(m.name, palaceKey, m.brightness);
      const tuHoaNotes = [
        m.tuHoaNatal ? `**${m.tuHoaNatal}** (bản mệnh)` : '',
        m.tuHoaDecade ? `**${m.tuHoaDecade}** (Đại Hạn)` : '',
        m.tuHoaAnnual ? `**Lưu ${m.tuHoaAnnual}** (năm ${analytics.targetYear})` : '',
      ].filter(Boolean);
      const arch = MAJOR_ARCHETYPE_SHORT[m.name];
      majorDescLines.push(
        `- **${m.name}** (**${m.brightnessLabel}**, hành **${m.element}**${tuHoaNotes.length ? `, gắn ${tuHoaNotes.join(', ')}` : ''}): ${starCtx?.palaceMeaning ?? (arch ? `biểu thị ${arch.trait}, điểm sáng là ${arch.strength} và điểm cần tiết chế là ${arch.caution}.` : 'định hình trục khí chất chủ đạo cho bản cung.')}`,
      );
    }
  } else {
    const borrowedStr =
      ctx.borrowedMajorStars.length > 0
        ? formatMajorStarEntries(ctx.borrowedMajorStars, { bold: true, style: 'full', separator: ' và ' })
        : 'bộ sao từ đối cung';
    const vcdProtectionNote =
      ctx.hasTuan && ctx.hasTriet
        ? 'Nhờ đồng thời có **Tuần Trung** và **Triệt Lộ** án ngữ, thế Vô Chính Diệu được che chở vững vàng, giảm hẳn sự chông chênh và sàng lọc bớt lực phá của sát tinh.'
        : ctx.hasTuan
          ? 'Nhờ có **Tuần Trung** tọa thủ ("Vô Chính Diệu đắc Tuần"), cung có tấm khiên điều tiết êm bền suốt đời, giúp giữ sự chín chắn thay vì bị ngoại cảnh cuốn đi.'
          : ctx.hasTriet
            ? 'Có **Triệt Lộ** trấn giữ giúp giảm mạnh xung động sát tinh ở tiền vận, buộc đương số tự lập sớm rồi dần ổn định rõ từ trung vận.'
            : 'Vì không có Tuần hay Triệt trấn trực tiếp, chất lượng thực tế của cung phụ thuộc rất rõ vào cát/sát tinh hội tụ trong Tam Phương Tứ Chính và môi trường đương số lựa chọn.';
    majorDescLines.push(
      `- Cung **${ctx.palaceName}** ở thế **Vô Chính Diệu** (không có chính tinh đứng trực tiếp), mượn lực chiếu từ đối cung **${ctx.relations.xungChieu.palaceName} (${ctx.relations.xungChieu.branch})** gồm ${borrowedStr}. ${vcdProtectionNote}`,
    );
  }

  const elementDetailLines: string[] = [];
  if (elemDyn.conflictMediations.length === 0 && elemDyn.maleficSupportFlags.length === 0) {
    elementDetailLines.push(
      `- **Tương tác Ngũ hành Địa Chi (${ctx.stem} ${ctx.branch} · hành ${ctx.element}):** ${elemDyn.summaryVi}`,
    );
  } else {
    if (elemDyn.conflictMediations.length > 0) {
      for (const med of elemDyn.conflictMediations) {
        elementDetailLines.push(
          `- **Địa Chi (${ctx.stem} ${ctx.branch} · hành ${ctx.element}) điều hòa xung khắc — ${med.mechanismLabel}:** ${med.explanationVi}`,
        );
      }
    }
    if (elemDyn.maleficSupportFlags.length > 0) {
      for (const mf of elemDyn.maleficSupportFlags.slice(0, 2)) {
        elementDetailLines.push(
          `- **Ngũ hành cung (${ctx.branch} · ${ctx.element}) tác động Sát tinh — ${mf.label}:** ${mf.explanationVi}`,
        );
      }
    }
  }

  const annualNarrative = buildPalaceAnnualEventNarrative(
    analytics,
    palaceKey,
    ctx,
    palaceDoubleStars,
  );

  const auxLines: string[] = [
    `- **Nhóm Cát tinh & Phúc thiện tinh bản cung:** ${boldList(ctx.auxiliaryGroups.auspiciousAndRescue, 10)}.`,
    `- **Nhóm Sát tinh & Bại tinh bản cung:** ${boldList(ctx.auxiliaryGroups.maleficAndChallenging, 10)}.`,
    ctx.auxiliaryGroups.romanceAndMobility.length > 0
      ? `- **Nhóm Đào hoa & Dịch chuyển:** ${boldList(ctx.auxiliaryGroups.romanceAndMobility, 6)}.`
      : '',
    `- **Vòng Tràng Sinh tại đất ${ctx.trangSinhStage.name}:** ${ctx.trangSinhStage.meaningVi}${ctx.trangSinhStage.contrastWarning ? ` **Lưu ý tương quan vỏ ngoài – nội lực:** ${ctx.trangSinhStage.contrastWarning}` : ''}`,
    ctx.tuanTrietNote
      ? `- **Ảnh hưởng Tuần / Triệt:** ${ctx.tuanTrietNote}`
      : `- **Ảnh hưởng Tuần / Triệt:** Bản cung không bị Tuần hay Triệt án ngữ trực tiếp nên năng lượng các sao bộc lộ thẳng và rõ nhịp ngay từ sớm.`,
    `- **Kích hoạt Vận năm ${analytics.targetYear}:** ${annualNarrative}`,
  ].filter(Boolean);

  // --- BLOCK 2: Tam phương tứ chính, Giáp cung & Nhị hợp ---
  const [tr1, tr2] = ctx.relations.tamHop;
  const opp = ctx.relations.xungChieu;
  const nhi = ctx.relations.nhiHop;
  const [gp1, gp2] = ctx.relations.giapCung;

  const formatRelBrief = (r: PalaceExtendedContext['relations']['xungChieu']) => {
    const maj = r.majorStars.length > 0 ? boldList(r.majorStars, 3) : '**Vô Chính Diệu**';
    const cat = r.keyAuspicious.length > 0 ? `, cát tinh ${boldList(r.keyAuspicious, 4)}` : '';
    const sat = r.keyMalefics.length > 0 ? `, sát/bại tinh ${boldList(r.keyMalefics, 4)}` : '';
    const tt = [r.hasTuan ? 'Tuần' : '', r.hasTriet ? 'Triệt' : ''].filter(Boolean).join('/');
    return `**Cung ${r.palaceName} (${r.branch} · ${r.element}${tt ? `, ${tt}` : ''})** có ${maj}${cat}${sat}`;
  };

  const patternLines: string[] = [];
  if (palacePatterns.length > 0) {
    for (const pat of palacePatterns.slice(0, 3)) {
      patternLines.push(`- **Cách cục ${pat.name} (${pat.statusLabel}):** ${pat.summary}`);
    }
  }
  if (interactions.length > 0) {
    for (const inter of interactions.slice(0, 3)) {
      patternLines.push(`- **Tổ hợp ${inter.name}:** ${inter.explanation}`);
    }
  }

  const hasGoodSupport = ctx.rescueStars.length >= 2;
  const hasPressure = ctx.pressureStars.some((s) =>
    ['Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Địa Không', 'Địa Kiếp', 'Hóa Kỵ', 'Thiên Hình'].includes(s),
  );
  const positionVerdict =
    hasGoodSupport && !hasPressure
      ? `**Nhận định tổng thể vị thế:** Cung **${ctx.palaceName}** đứng ở thế **khá vững và thuận lực**, hội tụ đủ điểm tựa cát tinh trong Tam Phương Tứ Chính để phát huy bền vững.`
      : hasGoodSupport && hasPressure
        ? `**Nhận định tổng thể vị thế:** Cung **${ctx.palaceName}** mang thế **đan xen giữa thực lực tốt và áp lực tôi luyện** — có điểm tựa cát tinh rõ rệt, càng giữ nguyên tắc phù hợp với **${ctx.domainLens.domainTitle.toLowerCase()}** càng chuyển hóa thử thách thành bứt phá.`
        : hasPressure
          ? `**Nhận định tổng thể vị thế:** Cung **${ctx.palaceName}** chịu **cường độ thử thách và cọ xát cao**, đòi hỏi phương pháp ứng xử khôn khéo và kiên nhẫn xây nền thay vì nóng vội.`
          : `**Nhận định tổng thể vị thế:** Cung **${ctx.palaceName}** vận hành ở trạng thái **bình hòa có chọn lọc**, kết quả thực tế phụ thuộc lớn vào môi trường và nhịp Đại Hạn – Lưu Niên kích hoạt.`;

  // --- BLOCK 3: Biểu hiện Đời thực (12 dedicated palace-specific handlers!) ---
  const realLifeLines = buildRealLifeManifestationBlock(
    analytics,
    palaceKey,
    ctx,
    activeMajorNames,
    tamPhuongAllStarNames,
    palaceDoubleStars,
  );

  // --- BLOCK 4: Điểm sáng Cứu giải & Phương pháp Chế hóa (STRICTLY BOUNDED BY ctx.rescueStars & domainLens) ---
  const uniqueRescue = ctx.rescueStars;
  const mitigationActions = buildDomainSpecificMitigations(
    palaceKey,
    ctx,
    flight,
    palaceDoubleStars,
  );

  const rescueBlockLines: string[] = [
    uniqueRescue.length > 0
      ? `- **Hệ thống sao cứu giải thực có trong cụm cung:** ${boldList(uniqueRescue, 8)} (nằm trong Bản cung hoặc Tam Phương Tứ Chính). Nhóm cát/phúc tinh này làm dịu cạnh sắc của sát tinh, giúp đương số giữ sự tỉnh táo và tìm được hướng tháo gỡ khi gặp nút thắt ở phương diện **${ctx.palaceName}**.`
      : `- **Điểm sáng cân bằng nội tại:** Tuy cụm cung không tập trung nhiều Phúc thiện tinh lớn, nhưng sự điều tiết từ ${ctx.hasTuan || ctx.hasTriet ? `**${ctx.hasTuan && ctx.hasTriet ? 'Tuần – Triệt' : ctx.hasTuan ? 'Tuần' : 'Triệt'}**` : `đất **${ctx.trangSinhStage.name}**`} cùng cung Nhị Hợp **${nhi.palaceName}** vẫn tạo nền tảng để đương số tự chủ điều chỉnh.`,
    ...(elemDyn.hasConflictMediation
      ? [
          `- **Điểm sáng Ngũ hành thông quan:** ${elemDyn.conflictMediations[0].mechanismLabel}, tự địa khí bản cung đã giúp hóa giải xung khắc nội tại thành sức bền thực tế.`,
        ]
      : []),
    ...mitigationActions.map((act, idx) => `${idx + 1}. ${act}`),
  ];

  // --- BLOCK 5: Phân tích Phi Tinh Tứ Hóa từ Can bản cung (WITH MULTI-ARROW GROUPING) ---
  const arrows = [flight.locTo, flight.quyenTo, flight.khoaTo, flight.kyTo];
  const groupedTargetKeys = new Set(flight.multiArrowTargets.map((m) => m.targetPalaceKey));
  const singleArrows = arrows.filter((a) => !groupedTargetKeys.has(a.targetPalaceKey));
  const selfArrows = arrows.filter((a) => a.isSelfTransformation);

  const phiTinhLines: string[] = [
    `Cung **${ctx.palaceName}** mang Thiên Can **${flight.sourceStem}** (tọa tại **${flight.sourceStem} ${flight.sourceBranch}**, chủ về *${ctx.domainLens.domainTitle.toLowerCase()}*). Mạch nhân quả Phi Tinh Tứ Hóa từ Can **${flight.sourceStem}** vận hành như sau:`,
    '',
  ];

  if (flight.multiArrowTargets.length > 0) {
    for (const multi of flight.multiArrowTargets) {
      const pairTag = multi.arrows.map((a) => `${a.transformation} (${a.starName})`).join(' + ');
      phiTinhLines.push(
        `- **Điểm dồn mũi tên kép [${pairTag}] → Cung ${multi.targetPalaceName} (${multi.targetBranch}) — *${multi.combinedPatternLabel}*:** ${multi.combinedCausalVi}`,
      );
    }
  }

  for (const a of singleArrows) {
    phiTinhLines.push(
      `- **Phi ${a.transformation} (${a.starName}) → Cung ${a.targetPalaceName} (${a.targetBranch}):** ${a.causalSummaryVi}`,
    );
  }

  const selfIn = selfArrows.filter((s) => s.selfTransformationKind === 'tu_hoa_ban_cung');
  const selfOut = selfArrows.filter((s) => s.selfTransformationKind === 'tu_hoa_xuat_doi_cung');
  const selfParts: string[] = [];
  if (selfIn.length > 0) {
    selfParts.push(
      `tự hóa ngay tại bản cung ở ${selfIn.map((s) => `**${s.transformation} (${s.starName})**`).join(', ')}`,
    );
  }
  if (selfOut.length > 0) {
    selfParts.push(
      `tự hóa xuất chiếu sang đối cung **${ctx.relations.xungChieu.palaceName}** ở ${selfOut.map((s) => `**${s.transformation} (${s.starName})**`).join(', ')}`,
    );
  }

  phiTinhLines.push(
    selfParts.length > 0
      ? `\n- **Lưu ý Tự Hóa trọng điểm:** Cung **${ctx.palaceName}** xuất hiện cơ chế ${selfParts.join(' và ')} — năng lượng khởi nhanh và cũng đổi nhịp nhanh, cần khóa cam kết bằng nguyên tắc rõ ràng.`
      : `\n- **Đúc kết mạch Phi Tinh bản cung:** Động lực thuận lợi nhất từ cung **${ctx.palaceName}** đang rót vào cung **${flight.locTo.targetPalaceName}** (*${flight.locTo.targetExtendedRole}*), trong khi điểm dễ dồn áp lực hoặc cần giữ ranh giới tỉnh táo nhất là cung **${flight.kyTo.targetPalaceName}** (*${flight.kyTo.targetExtendedRole}*).`,
  );

  const output = [
    `## 1. Khí chất Bản cung, Ngũ hành & Nội lực`,
    '',
    `Cung **${ctx.palaceName}** (${ctx.stem} ${ctx.branch}, hành **${ctx.element}**${ctx.isMenh ? ', **An Mệnh**' : ''}${ctx.isBodyPalace ? ', **An Thân**' : ''}) soi chiếu trọng tâm **${ctx.domainLens.domainTitle}**.`,
    '',
    ...bodyPalaceBanner,
    ...majorDescLines,
    ...elementDetailLines,
    ...auxLines,
    '',
    `## 2. Tam phương tứ chính, Giáp cung & Nhị hợp`,
    '',
    `- **Tam Hợp hội chiếu (2 cung):** ${formatRelBrief(tr1)}; và ${formatRelBrief(tr2)}.`,
    `- **Xung Chiếu (Đối cung):** ${formatRelBrief(opp)}.`,
    `- **Giáp Cung (2 cung liền kề):** **${gp1.palaceName} (${gp1.branch})** và **${gp2.palaceName} (${gp2.branch})**${ctx.relations.giapNotes.length > 0 ? ` — ${ctx.relations.giapNotes.join(' ')}` : ' tạo không gian kề cạnh tương đối bình hòa.'}`,
    `- **Nhị Hợp (hỗ trợ ngầm):** ${formatRelBrief(nhi)}.`,
    ...patternLines,
    '',
    positionVerdict,
    '',
    `## 3. Biểu hiện Đời thực`,
    '',
    ...realLifeLines,
    '',
    `## 4. Điểm sáng Cứu giải & Phương pháp Chế hóa`,
    '',
    ...rescueBlockLines,
    '',
    `## 5. Phân tích Phi Tinh Tứ Hóa từ Can bản cung`,
    '',
    ...phiTinhLines,
  ].join('\n');

  return cleanZiWeiDisplayText(output);
}

/**
 * Dedicated Real-Life Manifestation Block for ALL 12 Palaces (strictly respecting `allowedStars(P)` & `domainLens`).
 */
function buildRealLifeManifestationBlock(
  analytics: ZiWeiDeepAnalytics,
  palaceKey: PalaceKey,
  ctx: PalaceExtendedContext,
  activeMajorNames: string[],
  allowedStarNames: string[],
  palaceDoubleStars: DoubleStarResonance[],
): string[] {
  const careers = inferCareersFromStars(allowedStarNames);
  const careerStr =
    careers.length > 0
      ? careers.map((c) => `**${c}**`).join(', ')
      : 'các lĩnh vực đòi hỏi chuyên môn sâu và kỷ luật rõ ràng';
  const primaryArch = activeMajorNames[0] ? MAJOR_ARCHETYPE_SHORT[activeMajorNames[0]] : null;
  const activeMajorLabel = formatPalaceActiveMajors(ctx);
  const residentAll = [
    ...ctx.majorStars.map((m) => m.name),
    ...ctx.auxiliaryGroups.auspiciousAndRescue.map(stripBrightnessFromStarLabel),
    ...ctx.auxiliaryGroups.maleficAndChallenging.map(stripBrightnessFromStarLabel),
  ];
  const hasLocTonGiapKinhDa =
    hasStarInList(residentAll, 'Lộc Tồn') &&
    ctx.relations.giapNotes.some((n) => /Kình Dương – Đà La/.test(n));
  const hasSongLoc = palaceDoubleStars.some((r) => r.pairName === 'Song Lộc');
  const hasSongMa = palaceDoubleStars.some((r) => r.pairName === 'Song Mã');
  const bodyHighlight =
    ctx.isBodyPalace && ctx.bodyPalaceFocus
      ? `- **Dấu ấn Hậu vận (An Thân tại ${ctx.palaceName}):** ${ctx.bodyPalaceFocus.midLifeShift}`
      : '';

  switch (palaceKey) {
    case 'menh': {
      const outerStr =
        ctx.majorStars.length > 0
          ? `${activeMajorLabel} tạo cốt cách bên ngoài mang sắc thái ${primaryArch?.trait ?? 'rõ lập trường và tự chủ'}`
          : `${activeMajorLabel} tạo phong thái bên ngoài mềm dẻo, quan sát nhanh và thích nghi tốt theo hoàn cảnh`;
      const innerContrast = ctx.trangSinhStage.contrastWarning
        ? ctx.trangSinhStage.contrastWarning
        : `Đất **${ctx.trangSinhStage.name}** phản ánh nhịp nội lực bên dưới: ${ctx.trangSinhStage.meaningVi}`;
      return [
        bodyHighlight,
        `- **Cốt cách bên ngoài vs Nội tâm & thể lực bên dưới:** ${outerStr}. Soi sâu vào tầng nội lực, ${innerContrast}`,
        `- **Điểm mạnh nổi trội & sở trường nghề nghiệp:** ${primaryArch ? `Thế mạnh rõ nhất là ${primaryArch.strength}.` : 'Thế mạnh nằm ở tư duy linh hoạt và khả năng học hỏi nhanh.'} Phối hợp toàn bộ Tam Phương Mệnh – Tài – Quan, đương số đặc biệt có đất dụng võ ở các nhóm ngành như ${careerStr}.`,
        `- **Điểm yếu dễ hụt hơi hoặc va chạm:** ${primaryArch ? `${primaryArch.caution.charAt(0).toUpperCase() + primaryArch.caution.slice(1)}.` : 'Dễ bị ảnh hưởng bởi môi trường xung quanh nếu thiếu tiêu chuẩn cá nhân rõ ràng.'}${ctx.auxiliaryGroups.maleficAndChallenging.length > 0 ? ` Sự góp mặt của ${boldList(ctx.auxiliaryGroups.maleficAndChallenging, 4)} nhắc nhở tránh tự đẩy bản thân vào trạng thái căng thẳng kéo dài hoặc phản ứng quá gắt khi gặp bất đồng.` : ''}`,
      ].filter(Boolean);
    }

    case 'phu_mau': {
      return [
        `- **Quan hệ cha mẹ & nền tảng gia đình gốc:** ${activeMajorLabel} tạo nên nếp giáo dưỡng ${primaryArch ? `đậm chất ${primaryArch.trait}` : 'chịu ảnh hưởng mạnh từ bối cảnh đối cung Tật Ách và môi trường trưởng thành'}. ${ctx.auxiliaryGroups.auspiciousAndRescue.length > 0 ? `Các cát tinh ${boldList(ctx.auxiliaryGroups.auspiciousAndRescue, 4)} cho thấy đương số nhận được sự chỉ dẫn, nền nếp hoặc kinh nghiệm quý từ bậc trưởng bối.` : 'Đương số có xu hướng tự lập sớm trong suy nghĩ và tự định hình con đường riêng.'}`,
        `- **Tương tác với cấp trên & người dẫn dắt:** Khi làm việc dưới quyền lãnh đạo, ${ctx.auxiliaryGroups.maleficAndChallenging.length > 0 ? `sự hiện diện của ${boldList(ctx.auxiliaryGroups.maleficAndChallenging, 4)} dễ tạo khác biệt quan điểm hoặc áp lực từ tiêu chuẩn khắt khe của cấp trên — cần dùng kết quả công việc và lời nói ôn hòa để tạo niềm tin.` : 'dễ giữ được mối quan hệ tôn trọng, minh bạch và được người đi trước tin tưởng nâng đỡ.'}`,
        `- **Hồ sơ, giấy tờ & thủ tục pháp lý (Cung Văn Thư):** Đất **${ctx.trangSinhStage.name}** cùng tổ hợp sao bản cung nhắc đương số giữ thói quen đối chiếu chặt chứng từ, văn bằng, hợp đồng công việc để tránh sai sót hành chính về sau.`,
      ];
    }

    case 'phuc_duc': {
      return [
        bodyHighlight,
        `- **Đời sống tinh thần & sức bền nội tâm:** Cung Phúc Đức mang ${activeMajorLabel} trên đất **${ctx.trangSinhStage.name}** (${ctx.trangSinhStage.meaningVi}). ${primaryArch ? `Tâm thức có điểm sáng là ${primaryArch.strength}, nhưng đôi lúc cần hóa giải ${primaryArch.caution}.` : 'Nội tâm nhạy bén trước bầu không khí môi trường xung quanh.'}`,
        `- **Gia phong dòng họ & hậu thuẫn Tài lộc – Hôn nhân:** Vì Phúc Đức đối xung **Tài Bạch** và tam hợp **Phu Thê**, trạng thái bình an của cung này quyết định trực tiếp độ tỉnh táo khi kiếm – giữ tiền cũng như độ ấm áp trong đời sống gia đình. ${ctx.auxiliaryGroups.maleficAndChallenging.length > 0 ? `Các yếu tố ${boldList(ctx.auxiliaryGroups.maleficAndChallenging, 4)} dễ tạo nỗi trăn trở kín đáo — càng giữ tâm thong thả, cả tài chính lẫn hôn nhân đều tự khắc thông thoáng hơn.` : 'Nền tảng tinh thần tương đối vững vàng, là điểm tựa rất tốt mỗi khi bước vào giai đoạn nhiều áp lực.'}`,
      ].filter(Boolean);
    }

    case 'dien_trach': {
      return [
        `- **Duyên an cư, không gian sống & khả năng tích sản:** ${activeMajorLabel} trên đất **${ctx.trangSinhStage.name}** cho thấy phong cách gây dựng tổ ấm theo hướng ${primaryArch ? primaryArch.strength : 'linh hoạt thích nghi theo từng chặng sự nghiệp'}.${ctx.auxiliaryGroups.auspiciousAndRescue.length > 0 ? ` Cát tinh ${boldList(ctx.auxiliaryGroups.auspiciousAndRescue, 4)} nâng đỡ nề nếp gia đạo và giúp từng bước tích lũy được tài sản cố định.` : ''}${ctx.auxiliaryGroups.maleficAndChallenging.length > 0 ? ` Sự xuất hiện của ${boldList(ctx.auxiliaryGroups.maleficAndChallenging, 3)} báo hiệu dễ có đợt sửa sang, đổi chỗ ở hoặc cần đặc biệt chặt chẽ về pháp lý nhà đất.` : ''}`,
        `#### Nếu đang ở cùng gia đình hoặc thuê nhà ổn định`,
        `- Trọng tâm là giữ không gian sống gọn gàng, thoáng sáng và phân định rõ nề nếp sinh hoạt chung để gia đạo yên ấm, tạo hậu phương tốt cho sự nghiệp.`,
        `#### Nếu có kế hoạch mua bán, sửa sang hoặc chuyển chỗ ở`,
        `- Ưu tiên nhà đất có pháp lý hoàn chỉnh, vị trí thuận công việc và kiểm soát kỹ dự toán chi phí phát sinh trước khi ký kết (đối chiếu đồng thời khả năng thanh khoản ở cung Huynh Đệ).`,
      ];
    }

    case 'quan_loc': {
      return [
        bodyHighlight,
        `- **Con đường sự nghiệp & nhóm ngành nghề phù hợp:** Từ ${activeMajorLabel} kết hợp các sao trong Tam Phương Mệnh – Tài – Quan, đương số có thế mạnh rõ rệt ở các nhóm ngành: ${careerStr}.`,
        `- **Vị thế công việc & phong cách thăng tiến:** ${primaryArch ? `Ưu thế lớn nhất là ${primaryArch.strength}; điểm cần tiết chế để tiến xa là ${primaryArch.caution}.` : 'Phong cách làm việc linh hoạt, phát huy mạnh nhất khi chọn được môi trường văn minh và cộng sự đồng bộ.'}${ctx.auxiliaryGroups.maleficAndChallenging.length > 0 ? ` Sát/áp lực tinh ${boldList(ctx.auxiliaryGroups.maleficAndChallenging, 4)} tạo môi trường làm việc nhiều thử thách, càng rèn kỷ luật chuyên môn càng dễ vượt lên đối thủ.` : ''}`,
        `#### Nếu làm việc trong tổ chức / công sở`,
        `- Hợp đảm nhận các đầu việc có chỉ tiêu rõ ràng, chuẩn hóa quy trình hoặc vai trò điều phối dự án để khẳng định uy tín chuyên môn và mở đường thăng tiến.`,
        `#### Nếu tự kinh doanh, làm tự do hoặc điều hành dự án riêng`,
        `- Cần xây dựng mô hình dịch vụ có lợi thế lõi khó sao chép, phân quyền vận hành sớm và kiểm soát chặt cam kết chất lượng thay vì tự ôm mọi khâu.`,
      ].filter(Boolean);
    }

    case 'no_boc': {
      return [
        `- **Chất lượng bạn bè, đồng nghiệp & tệp khách hàng:** ${activeMajorLabel} cho thấy mạng lưới quan hệ xã hội mang sắc thái ${primaryArch ? primaryArch.trait : 'đa dạng, thay đổi rõ theo từng môi trường công việc'}.${ctx.auxiliaryGroups.auspiciousAndRescue.length > 0 ? ` Cát tinh ${boldList(ctx.auxiliaryGroups.auspiciousAndRescue, 4)} giúp dễ gặp những người bạn, đồng nghiệp hoặc khách hàng thiện chí, sẵn lòng hỗ trợ đúng lúc.` : ''}`,
        `- **Quản trị cộng sự, cấp dưới & rủi ro hợp tác:** ${ctx.auxiliaryGroups.maleficAndChallenging.length > 0 ? `Sự hiện diện của ${boldList(ctx.auxiliaryGroups.maleficAndChallenging, 4)} cảnh báo dễ gặp hiểu lầm về quyền lợi, đối tác thiếu đồng bộ hoặc nhân sự biến động — cần phân định rạch ròi tình cảm cá nhân với cam kết công việc.` : 'Môi trường hợp tác tương đối ôn hòa, thuận xây dựng đội ngũ gắn bó lâu dài khi giữ được sự công bằng và minh bạch.'}`,
      ];
    }

    case 'thien_di': {
      const locKinhDaLine = hasLocTonGiapKinhDa
        ? `- **Cách cục thực tế Lộc Tồn giáp Kình Dương – Đà La tại Thiên Di:** Ra ngoài xã hội có **Lộc Tồn** tọa thủ nên dễ gặp cơ hội làm ăn, uy tín vật chất và người quý trọng; tuy nhiên hai bên bị **Kình Dương – Đà La** kẹp sát tạo nên cảnh "ở ngoài có lộc nhưng dễ bị dòm ngó, kèn cựa hoặc gò bó thủ tục". Càng giữ thái độ khiêm tốn, rõ ràng giấy tờ và khéo ứng xử thì càng bảo toàn trọn vẹn thành quả.`
        : '';
      const vcdTuanLine =
        ctx.isVoChinhDieu && (ctx.hasTuan || ctx.hasTriet)
          ? `- **Sức mạnh thích nghi của Vô Chính Diệu gặp ${ctx.hasTuan && ctx.hasTriet ? 'Tuần – Triệt' : ctx.hasTuan ? 'Tuần' : 'Triệt'}:** Khi bước ra môi trường mới hay đi xa lập nghiệp, đương số không bị đóng khung trong một khuôn mẫu cứng — biết quan sát thời thế, chọn cách hòa nhập khéo léo và nhờ Tuần/Triệt che chắn nên giảm được nhiều va vấp bốc đồng ở bên ngoài.`
          : '';
      const songNote =
        hasSongLoc || hasSongMa
          ? ` Đặc biệt trong năm ${analytics.targetYear}, sự xuất hiện của ${[hasSongLoc ? '**Song Lộc**' : '', hasSongMa ? '**Song Mã**' : ''].filter(Boolean).join(' và ')} càng thúc đẩy cơ hội mở rộng giao tế, đi xa công tác hoặc đón nhận tín hiệu tích cực từ bên ngoài.`
          : '';
      return [
        bodyHighlight,
        `- **Hình ảnh công chúng & môi trường xã hội bên ngoài:** Với ${activeMajorLabel} trên đất **${ctx.trangSinhStage.name}** (${ctx.trangSinhStage.meaningVi}), đương số tạo ấn tượng bên ngoài mang nét ${primaryArch ? primaryArch.trait : 'chín chắn, dễ thích nghi'}.${ctx.auxiliaryGroups.auspiciousAndRescue.length > 0 ? ` Các sao ${boldList(ctx.auxiliaryGroups.auspiciousAndRescue, 4)} giúp khi ra xã hội dễ tạo thiện cảm, gặp đối tác tốt và xây dựng uy tín vững.` : ''}${songNote}`,
        vcdTuanLine,
        locKinhDaLine,
        `- **Xuất hành, đi xa & cơ hội lập nghiệp ngoài quê hương:** ${ctx.isBodyPalace ? 'Vì **An Thân cư Thiên Di**, càng mạnh dạn đi xa, công tác liên vùng hoặc mở rộng mạng lưới bên ngoài thì càng trưởng thành và mở ra bước ngoặt rõ nét ở trung – hậu vận.' : 'Các cơ hội phát triển thường bật lên rõ hơn khi chủ động bước ra khỏi vùng quen thuộc, mở rộng đối ngoại có chuẩn bị kỹ.'}${ctx.auxiliaryGroups.maleficAndChallenging.length > 0 ? ` Lưu ý sự tác động của ${boldList(ctx.auxiliaryGroups.maleficAndChallenging, 4)} khi di chuyển hoặc đàm phán bên ngoài: cần chuẩn bị lịch trình, giấy tờ chu đáo và tránh tranh luận nóng vội nơi công cộng.` : ''}`,
      ].filter(Boolean);
    }

    case 'tat_ach': {
      const wellnessFocus = FIVE_ELEMENT_WELLNESS_FOCUS[ctx.element];
      const majorElList = ctx.majorStars.map((m) => m.element).filter((el) => el !== ctx.element);
      const extraWellness =
        majorElList.length > 0
          ? ` Phối hợp thêm ngũ hành **${majorElList[0]}** của chính tinh, cần lưu ý thêm về ${FIVE_ELEMENT_WELLNESS_FOCUS[majorElList[0]]}.`
          : '';
      return [
        `- **Sức khỏe thể chất & hệ cơ quan cần lưu tâm (tham chiếu dưỡng sinh, không thay chẩn đoán y khoa):** Địa Chi cung thuộc hành **${ctx.element}**, kết hợp ${activeMajorLabel} và đất **${ctx.trangSinhStage.name}** (${ctx.trangSinhStage.meaningVi}). Theo quy luật ngũ hành dưỡng sinh, cơ thể nhạy cảm nhất với **${wellnessFocus}**.${extraWellness}`,
        `- **Áp lực tâm lý riêng tư & cách cơ thể phản ứng stress:** Cung Tật Ách còn là thế giới nội tâm kín đáo nhất. ${ctx.auxiliaryGroups.maleficAndChallenging.length > 0 ? `Sự góp mặt của ${boldList(ctx.auxiliaryGroups.maleficAndChallenging, 4)} cho thấy đương số có xu hướng nén giữ áp lực trong lòng đến khi cơ thể phát tín hiệu mệt mỏi, mất ngủ hoặc căng cứng vai gáy.` : 'Tâm lý bên trong giữ được độ ổn định tương đối tốt, khả năng tự hồi phục sau mệt mỏi khá nhanh khi ngủ nghỉ điều độ.'} Việc duy trì lịch nghỉ ngơi cố định và khám sức khỏe định kỳ chính là cách chăm sóc cung này hiệu quả nhất.`,
      ];
    }

    case 'tai_bach': {
      return [
        bodyHighlight,
        `- **Cách tạo dòng tiền & nguồn thu nhập chính:** ${activeMajorLabel} cho thấy dòng tiền đến rõ nhất từ ${primaryArch ? primaryArch.strength : 'khả năng xoay xở linh hoạt theo cơ hội thực tế'} và sự chuyển hóa trực tiếp từ uy tín công việc tại tam hợp **Quan Lộc**.`,
        `- **Năng lực giữ tiền & phong cách chi tiêu:** Đất **${ctx.trangSinhStage.name}** cùng tương quan đối cung **Phúc Đức** (nguồn sinh tài) phản ánh nhịp độ thu – chi của đương số. ${ctx.auxiliaryGroups.auspiciousAndRescue.length > 0 ? `Các cát tinh ${boldList(ctx.auxiliaryGroups.auspiciousAndRescue, 4)} hỗ trợ năng lực xoay vòng và tích lũy bền bỉ.` : 'Dòng tiền đòi hỏi kỷ luật ghi chép và phân bổ ngân sách rõ ràng ngay từ đầu.'}`,
        `- **Rủi ro tài chính cần kiểm soát:** ${ctx.auxiliaryGroups.maleficAndChallenging.length > 0 ? `Sự hiện diện của ${boldList(ctx.auxiliaryGroups.maleficAndChallenging, 4)} nhắc nhở phòng ngừa khoản chi đột xuất, tránh rót vốn theo cảm hứng, dùng đòn bẩy quá sức hay hùn hạp thiếu điều khoản bảo vệ (luôn đối chiếu thêm kho tiền mặt ở cung Huynh Đệ).` : 'Cấu trúc tài chính tương đối gọn gàng, phù hợp chiến lược tích lũy đều và phân bổ tài sản an toàn.'}`,
      ].filter(Boolean);
    }

    case 'tu_tuc': {
      return [
        `- **Phong cách nuôi dạy & gắn kết con cái (không dự đoán sinh sản hay số con):** ${activeMajorLabel} trên đất **${ctx.trangSinhStage.name}** phản ánh cách đương số đồng hành với con cái và thế hệ kế cận theo hướng ${primaryArch ? primaryArch.trait : 'linh hoạt, tôn trọng không gian phát triển tự nhiên'}.${ctx.auxiliaryGroups.auspiciousAndRescue.length > 0 ? ` Cát tinh ${boldList(ctx.auxiliaryGroups.auspiciousAndRescue, 4)} tạo sự ấm áp, dễ truyền đạt kiến thức và xây nền gắn kết bền chặt.` : ''}`,
        `- **Giao tế cảm xúc thứ cấp & độ an toàn khi hùn hạp đầu tư:** Vì Tử Tức còn chủ về hùn hạp làm ăn và giao tế xã hội thứ cấp, ${ctx.auxiliaryGroups.maleficAndChallenging.length > 0 ? `sự hiện diện của ${boldList(ctx.auxiliaryGroups.maleficAndChallenging, 4)} nhắc đương số đặc biệt thận trọng khi góp vốn làm ăn chung, phải rõ hợp đồng phân chia quyền lợi và giữ chừng mực trong các mối giao tế ngoài hôn nhân.` : 'các dự án hợp tác quy mô vừa và mối giao tế sáng tạo diễn ra tương đối thuận lợi khi có tiêu chí minh bạch.'}`,
      ];
    }

    case 'phu_the': {
      const hasMobilityOrKhongKiep = allowedStarNames.some((s) =>
        ['Thiên Mã', 'Địa Không', 'Địa Kiếp', 'Thất Sát', 'Phá Quân'].includes(s),
      );
      const hasDisciplineStars = allowedStarNames.some((s) =>
        ['Thiên Hình', 'Cô Thần', 'Quả Tú', 'Vũ Khúc', 'Liêm Trinh'].includes(s),
      );
      const hasHamMajor = ctx.majorStars.some((m) => m.brightness === 'H');
      return [
        bodyHighlight,
        `### (a) Hình tượng, tính cách, nghề nghiệp & nền tảng người phối ngẫu`,
        `- **Phong thái & tính cách:** Người phối ngẫu mang nét khí chất chủ đạo từ ${activeMajorLabel} (${primaryArch ? primaryArch.trait : 'chín chắn và linh hoạt'}), kết hợp các phụ tinh tại bản cung (${boldList([...ctx.auxiliaryGroups.auspiciousAndRescue.slice(0, 3), ...ctx.auxiliaryGroups.maleficAndChallenging.slice(0, 3)], 6)}).${hasDisciplineStars ? ' Đối phương thường có nguyên tắc rõ ràng, chững chạc, ít nói lời hoa mỹ nhưng trọng trách nhiệm.' : ''}${hasMobilityOrKhongKiep ? ' Có cá tính độc lập, năng động, hay di chuyển hoặc xuất thân/góc nhìn sống có điểm khác biệt thú vị.' : ''}`,
        `- **Nhóm ngành nghề & nền tảng:** Thường gắn với các lĩnh vực như ${careerStr}, có ý thức tự lập rõ ràng trong công việc.`,
        '',
        `### (b) Cơ duyên gặp gỡ & Diễn biến đời sống hôn nhân`,
        `- **Cơ duyên & bối cảnh gặp gỡ:** Dễ bén duyên qua môi trường công việc (đối cung **Quan Lộc**), những chuyến đi xa hoặc vòng giao tế bên ngoài (tam hợp **Thiên Di – Phúc Đức**)${ctx.auxiliaryGroups.romanceAndMobility.length > 0 ? `, được kích hoạt thêm bởi ${boldList(ctx.auxiliaryGroups.romanceAndMobility, 4)}` : ''}.`,
        `- **Độ hòa hợp & thử thách trong hôn nhân:** ${hasHamMajor || ctx.auxiliaryGroups.maleficAndChallenging.length > 0 ? `Vì cung Phu Thê có ${hasHamMajor ? 'chính tinh ở thế Hãm địa' : ''}${hasHamMajor && ctx.auxiliaryGroups.maleficAndChallenging.length > 0 ? ' kết hợp ' : ''}${ctx.auxiliaryGroups.maleficAndChallenging.length > 0 ? `áp lực từ ${boldList(ctx.auxiliaryGroups.maleficAndChallenging, 4)}` : ''}, vợ chồng dễ có giai đoạn thử thách về cái tôi, lệch nhịp giao tiếp hoặc khác biệt thói quen sinh hoạt — càng bình tĩnh lắng nghe và tôn trọng khoảng riêng của nhau thì hôn nhân càng bền chặt.` : 'Cấu trúc cung tương đối hài hòa, đôi bên dễ chia sẻ định hướng sống và nâng đỡ tinh thần cho nhau.'}`,
        `#### Nếu đang độc thân hoặc trong giai đoạn tìm hiểu`,
        `- Nên dành đủ thời gian tìm hiểu cách đối phương xử lý áp lực và quản lý cuộc sống thường ngày thay vì quyết định gắn bó quá vội; kết hôn khi cả hai đã chín chắn sẽ giảm đáng kể va chạm ban đầu.`,
        `#### Nếu đã có người yêu hoặc đã lập gia đình`,
        `- Chú trọng tách bạch áp lực công việc (đối cung Quan Lộc) khỏi thời gian bên nhau, ưu tiên nói rõ nhu cầu bằng thái độ ôn hòa và thống nhất nguyên tắc chia sẻ việc nhà – tài chính minh bạch.`,
      ].filter(Boolean);
    }

    case 'huynh_de': {
      return [
        `- **Quan hệ anh chị em & cộng sự ngang hàng:** ${activeMajorLabel} tạo nên sắc thái gắn kết ${primaryArch ? `nghiêng về ${primaryArch.trait}` : 'linh hoạt, tôn trọng tính độc lập của mỗi người'}.${ctx.auxiliaryGroups.auspiciousAndRescue.length > 0 ? ` Các cát tinh ${boldList(ctx.auxiliaryGroups.auspiciousAndRescue, 4)} giúp có được sự đồng hành, chia sẻ trách nhiệm tích cực từ anh em hoặc đồng đội thân cận.` : ''}${ctx.auxiliaryGroups.maleficAndChallenging.length > 0 ? ` Lưu ý ${boldList(ctx.auxiliaryGroups.maleficAndChallenging, 3)} có thể tạo khác biệt quan điểm sống — nên giữ sự tôn trọng ranh giới riêng để bền tình cảm.` : ''}`,
        `- **Vai trò Điền Tài chi khố (Kho tích lũy tiền mặt & thanh khoản):** Trong Tử Vi thực chiến, Huynh Đệ là cung đo lượng tiền mặt thực sự giữ được sau chi tiêu. Với đất **${ctx.trangSinhStage.name}** và đối cung **Nô Bộc**, đương số nên chủ động tách riêng quỹ thanh khoản dự phòng để dòng tiền mặt luôn vững vàng trước biến động hợp tác bên ngoài.`,
      ];
    }
  }
}

/* ============================================================================
   MODE 2: 5-BLOCK FULL-CHART SYNTHESIS (TỔNG HỢP TOÀN LÁ SỐ MẠCH LẠC)
============================================================================ */

export function buildFullChartSynthesisFallbackMarkdown(chart: ZiWeiChart): string {
  const analytics = ensureAnalytics(chart);
  const syn = analytics.chartSynthesisGraph;
  const f = syn.foundation;
  const menhCtx = analytics.palaceContext.menh;
  const bodyCtx = analytics.palaceContext[f.bodyPalace.palaceKey];

  const axisById = new Map(syn.sixAxes.map((ax) => [ax.axisId, ax]));
  const axMenhDi = axisById.get('menh_di')!;
  const axQuanPhu = axisById.get('quan_phu')!;
  const axTaiPhuc = axisById.get('tai_phuc')!;
  const axDienTu = axisById.get('dien_tu')!;
  const axPhuTat = axisById.get('phu_tat')!;
  const axHuynhNo = axisById.get('huynh_no')!;

  const topBest = syn.strongestPalaces[0];
  const secondBest = syn.strongestPalaces[1];
  const topWeak = syn.weakestPalaces[0];
  const secondWeak = syn.weakestPalaces[1];

  const topVitality = syn.phiTinhConvergence.vitalityHubs[0];
  const topBottleneck = syn.phiTinhConvergence.bottleneckHubs[0];

  const verifiedPatterns = chart.patterns.slice(0, 3);
  const patternLine =
    verifiedPatterns.length > 0
      ? `Cách cục nổi bật trên toàn bàn gồm ${verifiedPatterns.map((p) => `**${p.name}** (${p.statusLabel})`).join(', ')}.`
      : 'Toàn bàn vận hành theo sự phối hợp cân bằng giữa các trục cung và mạng lưới Phi Tinh Tứ Hóa thay vì lệ thuộc một cách cục đơn lẻ.';

  // Build 4–5 concrete, chart-grounded priorities & taboos for Block 5
  const priorities: string[] = [];
  if (topBest) {
    priorities.push(
      `**Tận dụng đòn bẩy tại Cung ${topBest.palaceName} (${topBest.branch}):** Đây là cung vững sáng hàng đầu trên lá số (${topBest.evidenceSummary}) — hãy đặt trọng tâm phát triển dài hạn xoay quanh lĩnh vực này.`,
    );
  }
  priorities.push(
    `**Thuận theo bước chuyển Hậu vận tại Cung ${f.bodyPalace.palaceName} (An Thân):** ${f.bodyPalace.strategicMeaning}`,
  );
  if (topVitality) {
    priorities.push(
      `**Khai thác điểm tụ sinh lực Phi Tinh tại Cung ${topVitality.palaceName}:** Do có tới **${topVitality.count} luồng Lộc/Khoa** hội về từ ${topVitality.incomingDetails.slice(0, 3).map((d) => d.sourcePalaceName).join(', ')}, đây là nơi đầu tư công sức dễ sinh quả ngọt và gặp quý nhân nhất.`,
    );
  }
  if (topBottleneck) {
    priorities.push(
      `**Chủ động tháo gỡ điểm nghẽn tại Cung ${topBottleneck.palaceName} (và Cung ${topWeak?.palaceName ?? topBottleneck.palaceName}):** Vì **${topBottleneck.count} mũi tên Hóa Kỵ** từ ${topBottleneck.incomingDetails.slice(0, 3).map((d) => d.sourcePalaceName).join(', ')} đổ về đây, hãy kiêng kỵ quyết định nóng vội, đặt nguyên tắc kiểm soát rủi ro rõ ràng đúng với phương diện **${analytics.palaceContext[topBottleneck.palaceKey].domainLens.domainTitle.toLowerCase()}**.`,
    );
  }
  const topAnnual = syn.annualResonanceHighlights[0];
  const topDouble = analytics.doubleStarResonances[0];
  if (topDouble) {
    priorities.push(
      `**Ứng tượng trọng điểm năm ${analytics.targetYear} (${topDouble.pairName} tại Cung ${topDouble.activatedPalaceName}):** ${buildDomainAwareDoubleStarAdvice(topDouble, topDouble.activatedPalaceKey)}`,
    );
  } else if (topAnnual) {
    priorities.push(
      `**Bám sát trọng tâm năm ${analytics.targetYear} (${topAnnual.headline}):** ${topAnnual.detail}`,
    );
  }

  const output = [
    `## 1. Chân dung Cốt lõi & Trục Mệnh – Thân`,
    '',
    `Lá số của **${chart.input.fullName || 'Mệnh chủ'}** (${chart.yinYangGender}, **${f.amDuongLy}**) dựng trên nền tảng **${f.cucMenhSummary}**. ${f.menhChuSummary}; ${f.thanChuSummary}.`,
    '',
    `- **Cốt cách bản cung Mệnh (${menhCtx.stem} ${menhCtx.branch}, hành ${menhCtx.element}):** ${formatPalaceActiveMajors(menhCtx)} kết hợp đất **${menhCtx.trangSinhStage.name}** (${menhCtx.trangSinhStage.meaningVi}). ${patternLine}`,
    `- **Bước chuyển Hậu vận tại Cung An Thân — ${f.bodyPalace.headline}:** Cung **${bodyCtx.palaceName} (${bodyCtx.branch})** mang ${formatPalaceActiveMajors(bodyCtx)}. ${f.bodyPalace.midLifeShift} ${f.bodyPalace.strategicMeaning}`,
    `- **Vị trí điều tiết Tuần – Triệt toàn bàn:** **Tuần Trung** án ngữ trục ${boldList(f.tuanPalaces, 2)} (điều hòa bền bỉ suốt đời); **Triệt Lộ** án ngữ trục ${boldList(f.trietPalaces, 2)} (tạo bước ngoặt rèn bản lĩnh tự lập rõ ở tiền vận trước tuổi 30).`,
    '',
    `## 2. Điểm Sáng Lớn Nhất & Điểm Cần Lưu Tâm Nhất trên Toàn Bàn`,
    '',
    `### Điểm sáng lớn nhất (Đòn bẩy cuộc đời)`,
    `- **Cung ${topBest.palaceName} (${topBest.branch}) — ${topBest.headline}:** ${topBest.evidenceSummary}`,
    secondBest
      ? `- **Cung ${secondBest.palaceName} (${secondBest.branch}) — ${secondBest.headline}:** ${secondBest.evidenceSummary}`
      : '',
    '',
    `### Điểm cần lưu tâm nhất (Mắt xích dễ hụt hơi)`,
    `- **Cung ${topWeak.palaceName} (${topWeak.branch}) — ${topWeak.headline}:** ${topWeak.evidenceSummary}`,
    secondWeak
      ? `- **Cung ${secondWeak.palaceName} (${secondWeak.branch}) — ${secondWeak.headline}:** ${secondWeak.evidenceSummary}`
      : '',
    '',
    `## 3. Liên kết các Trục Đời Sống (Cách các cung kéo đẩy nhau)`,
    '',
    `Thay vì nhìn 12 cung rời rạc, lá số vận hành như một hệ thống liên thông qua 3 cụm trục lớn và 6 cặp đối cung:`,
    '',
    `### Cụm 1 — Sự nghiệp, Tiền bạc & Tích sản (Mệnh ↔ Quan Lộc ↔ Tài Bạch ↔ Huynh Đệ ↔ Điền Trạch)`,
    `- **${axQuanPhu.title} (${axQuanPhu.dynamicLabel}):** ${axQuanPhu.axisNarrativeVi}`,
    `- **${axTaiPhuc.title} (${axTaiPhuc.dynamicLabel}):** ${axTaiPhuc.axisNarrativeVi}`,
    `- **${axHuynhNo.title} (${axHuynhNo.dynamicLabel}):** ${axHuynhNo.axisNarrativeVi}`,
    '',
    `### Cụm 2 — Tình cảm, Gia đạo & Tinh thần (Phu Thê ↔ Phúc Đức ↔ Phụ Mẫu ↔ Tử Tức)`,
    `- **${axDienTu.title} (${axDienTu.dynamicLabel}):** ${axDienTu.axisNarrativeVi}`,
    `- **${axPhuTat.title} (${axPhuTat.dynamicLabel}):** ${axPhuTat.axisNarrativeVi}`,
    '',
    `### Cụm 3 — Xã hội, Ngoại cảnh & Bản ngã (Mệnh ↔ Thiên Di ↔ Nô Bộc ↔ Tật Ách)`,
    `- **${axMenhDi.title} (${axMenhDi.dynamicLabel}):** ${axMenhDi.axisNarrativeVi}`,
    '',
    `## 4. Bản đồ Nhân quả Phi Tinh Toàn Lá Số`,
    '',
    `Tổng hợp toàn bộ 48 mũi tên Phi Tinh từ Thiên Can 12 cung chỉ ra rất rõ nơi nào hội tụ sinh lực và nơi nào dễ tích tụ áp lực lặp lại:`,
    '',
    `### Điểm tụ Sinh lực (Hội nhiều Hóa Lộc / Hóa Khoa nhất — Đòn bẩy nên ưu tiên)`,
    ...syn.phiTinhConvergence.vitalityHubs.map((h) => `- ${h.summaryVi}`),
    '',
    `### Điểm nghẽn cần chủ động gỡ (Hội nhiều Hóa Kỵ nhất — Nơi áp lực các lĩnh vực dễ dồn về)`,
    ...syn.phiTinhConvergence.bottleneckHubs.map((h) => `- ${h.summaryVi}`),
    '',
    `## 5. Tổng hợp Vận Hạn Năm ${analytics.targetYear} & Chiến lược Hành động Thực tế`,
    '',
    `Trong năm **${analytics.targetYear} (${chart.annualLayer.yearPillar.label}, ${chart.annualLayer.lunarAge} tuổi âm)**, các điểm kích hoạt lớn trên toàn bàn gồm:`,
    ...syn.annualResonanceHighlights.map((h) => `- **${h.headline}:** ${h.detail}`),
    '',
    `### Chiến lược hành động & kiêng kỵ ưu tiên`,
    ...priorities.map((p, idx) => `${idx + 1}. ${p}`),
  ]
    .filter((line) => line !== undefined)
    .join('\n');

  return cleanZiWeiDisplayText(output);
}

/* ============================================================================
   MODE 3: 4-COMPONENT ANNUAL PILLAR INTERPRETATION (4 TRỤ CỘT VẬN HẠN NĂM)
============================================================================ */

const GUARDED_DOUBLE_STAR_NAMES: readonly string[] = [
  'Song Lộc',
  'Song Kỵ',
  'Song Quyền',
  'Song Khoa',
  'Song Mã',
  'Song Khốc',
  'Song Hư',
  'Song Tuế Phá',
  'Song Bạch Hổ',
  'Song Tang Môn',
  'Song Hồng Loan',
  'Song Đào Hoa',
  'Song Kiếp Sát',
  'Song Khôi/Việt',
  'Song Xương/Khúc',
  'Song Kình',
  'Song Đà',
  'Song Quan Phù',
  'Song Phi Liêm',
];

const GUARDED_EXPLICIT_STAR_NAMES: readonly string[] = [
  'Thiên Hình',
  'Vũ Khúc',
  'Phá Quân',
  'Tham Lang',
  'Thất Sát',
  'Liêm Trinh',
  'Địa Không',
  'Địa Kiếp',
  'Kình Dương',
  'Đà La',
  'Thiên Mã',
  'Thiên Tướng',
  'Bạch Hổ',
  'Tang Môn',
  'Hồng Loan',
  'Đào Hoa',
  'Thiên Khốc',
  'Thiên Hư',
  'Tuế Phá',
  'Kiếp Sát',
  'Giải Thần',
  'Thiên Giải',
  'Địa Giải',
];

function containsWholePhrase(haystack: string, needle: string): boolean {
  let idx = haystack.indexOf(needle);
  while (idx !== -1) {
    const prevChar = idx > 0 ? haystack[idx - 1] : '';
    const nextChar = idx + needle.length < haystack.length ? haystack[idx + needle.length] : '';
    const prevIsLetter = prevChar ? /\p{L}/u.test(prevChar) : false;
    const nextIsLetter = nextChar ? /\p{L}/u.test(nextChar) : false;
    if (!prevIsLetter && !nextIsLetter) return true;
    idx = haystack.indexOf(needle, idx + 1);
  }
  return false;
}

function isMitigationActionSafeForScope(
  action: string,
  allowedStarSet: Set<string>,
  allowedDoubleSet: Set<string>,
): boolean {
  for (const ds of GUARDED_DOUBLE_STAR_NAMES) {
    if (containsWholePhrase(action, ds) && !allowedDoubleSet.has(ds)) return false;
  }
  for (const star of GUARDED_EXPLICIT_STAR_NAMES) {
    if (containsWholePhrase(action, star) && !allowedStarSet.has(star)) return false;
  }
  return true;
}

function collectAnnualMitigationAdvice(
  starNames: string[],
  palaceName: string,
  domain: ZiWeiRagDomain,
  doubleStarNames: string[] = [],
): string[] {
  const allowedStarSet = new Set(starNames);
  const allowedDoubleSet = new Set(doubleStarNames);
  const queries = [...starNames, ...doubleStarNames];
  const ragMatches = queryZiWeiDeepRag({
    stars: queries,
    palace: palaceName,
    domain,
    type: 'mitigation_ung_tuong',
    limit: 4,
  });
  const comboMatches = queryZiWeiDeepRag({
    stars: queries,
    palace: palaceName,
    domain,
    limit: 4,
  });

  const actions: string[] = [];
  for (const m of [...ragMatches, ...comboMatches]) {
    for (const act of m.mitigationActions) {
      if (
        !actions.includes(act) &&
        isMitigationActionSafeForScope(act, allowedStarSet, allowedDoubleSet)
      ) {
        actions.push(act);
      }
    }
  }
  return actions.slice(0, 4);
}

export function buildAnnualPillarFallbackMarkdown(
  chart: ZiWeiChart,
  domainKey: AnnualDomainKey,
): string {
  const analytics = ensureAnalytics(chart);
  const pack = analytics.annualDomainPacks[domainKey];
  const primarySnap = pack.palaceSnapshots[0];
  const secondarySnaps = pack.palaceSnapshots.slice(1, 5);

  const doubleStarText =
    pack.relevantDoubleStars.length > 0
      ? pack.relevantDoubleStars
          .slice(0, 5)
          .map(
            (r) =>
              `**${r.pairName}** (${r.natalStar} + ${r.annualStar}, ${r.matchTypeLabel.toLowerCase()} tại cung **${r.activatedPalaceName}**)`,
          )
          .join('; ')
      : `chưa hình thành cặp Song Tinh trực kích mạnh trên trục chính, chủ yếu vận động qua Lưu Tứ Hóa và nhịp Đại Hạn`;

  const flyingText = pack.relevantFlyingStars
    .slice(0, 4)
    .map(
      (f) =>
        `Can **${f.sourceStem}** cung **${f.sourcePalaceName}** phi **${f.arrow.transformation}** (**${f.arrow.starName}**) nhập **${f.arrow.targetPalaceName}** (*${f.arrow.targetExtendedRole}*)${f.arrow.isSelfTransformation ? ' — **Tự Hóa**' : ''}`,
    )
    .join('; ');

  const luuTuHoaText =
    pack.relevantLuuTuHoa.length > 0
      ? pack.relevantLuuTuHoa
          .map((l) => `**Lưu ${l.type} (${l.starName})** tại cung **${l.palaceName}**`)
          .join(', ')
      : `Lưu Tứ Hóa năm ${pack.targetYear} tác động gián tiếp qua các cung vệ tinh`;

  const domainRagType: ZiWeiRagDomain =
    domainKey === 'career'
      ? 'career'
      : domainKey === 'finance'
        ? 'finance'
        : domainKey === 'love'
          ? 'love'
          : 'family';

  const allDomainStars = [
    ...pack.palaceSnapshots.flatMap((s) => [
      ...s.majorStars.map(stripBrightnessFromStarLabel),
      ...s.auspiciousStars.map(stripBrightnessFromStarLabel),
      ...s.maleficStars.map(stripBrightnessFromStarLabel),
      ...s.annualStars.map(stripBrightnessFromStarLabel),
    ]),
    ...pack.relevantDoubleStars.map((d) => d.pairName),
  ];

  const mitigationList = collectAnnualMitigationAdvice(
    allDomainStars,
    primarySnap.palaceName,
    domainRagType,
    pack.relevantDoubleStars.map((d) => d.pairName),
  );

  const eventLines = buildAnnualEventScenarios(analytics, pack);
  const { brightSpot, doActions, tabooActions } = buildAnnualAdviceAndTaboos(pack, mitigationList);

  const output = [
    `## ${pack.domainTitle} (${pack.headlineTag})`,
    '',
    `### 1. Căn cứ đa tầng`,
    '',
    `- **Trục cung gốc & cung liên đới:** Trọng tâm tại **Cung ${primarySnap.palaceName} (${primarySnap.stem} ${primarySnap.branch}, hành ${primarySnap.element})** có ${boldList(primarySnap.majorStars, 2)}, đất **${primarySnap.trangSinh}**${primarySnap.hasTuan ? ', gặp **Tuần**' : ''}${primarySnap.hasTriet ? ', gặp **Triệt**' : ''}${primarySnap.auspiciousStars.length ? `; cát tinh ${boldList(primarySnap.auspiciousStars, 4)}` : ''}${primarySnap.maleficStars.length ? `; sát/bại tinh ${boldList(primarySnap.maleficStars, 4)}` : ''}. Phối chiếu chặt với các cung liên đới: ${secondarySnaps.map((s) => `**${s.palaceName}** (${s.roleInDomain.toLowerCase()}: ${boldList(s.majorStars, 2)})`).join('; ')}.`,
    `- **Tác động Đại Hạn – Lưu Thái Tuế – Tiểu Hạn năm ${pack.targetYear} (${pack.yearPillarLabel}, ${pack.lunarAge} tuổi âm):** Đại Hạn 10 năm đóng tại **${pack.activeMajorPeriod ? `Cung ${pack.activeMajorPeriod.palaceName} (${pack.activeMajorPeriod.startAge}–${pack.activeMajorPeriod.endAge} tuổi)` : 'ngoài khung Đại Hạn chuẩn'}**${pack.majorPeriodTouchesDomain ? ' (trực tiếp chạm trục lĩnh vực này)' : ''}; **Lưu Thái Tuế** đóng tại cung **${pack.luuThaiTuePalaceName}** và **Tiểu Hạn** đóng tại cung **${pack.tieuHanPalaceName}**.`,
    `- **Sao Lưu năm ${pack.targetYear} & Cộng hưởng Song Tinh:** ${luuTuHoaText}. Hệ thống Song Tinh kích hoạt gồm: ${doubleStarText}.`,
    `- **Mạch Phi Tinh Tứ Hóa & Tự Hóa liên đới:** ${flyingText}.`,
    '',
    `### 2. Sự kiện cụ thể`,
    '',
    ...eventLines,
    '',
    `### 3. Xu hướng kết quả & Lời khuyên Chế hóa / Kiêng kỵ`,
    '',
    `- **Điểm sáng & cơ hội trong thách thức:** ${brightSpot}`,
    `- **Việc nên chủ động làm (Chế hóa ứng tượng):**`,
    ...doActions.map((a, idx) => `  ${idx + 1}. ${a}`),
    `- **Điều cần tuyệt đối kiêng kỵ trong năm ${pack.targetYear}:**`,
    ...tabooActions.map((t) => `  - ${t}`),
  ].join('\n');

  return cleanZiWeiDisplayText(output);
}

function buildAnnualEventScenarios(
  analytics: ZiWeiDeepAnalytics,
  pack: AnnualDomainPack,
): string[] {
  const doubleNames = new Set(pack.relevantDoubleStars.map((d) => d.pairName));
  const primary = pack.palaceSnapshots[0];
  const hasDoubleMa = doubleNames.has('Song Mã');
  const presentKhocHu = ['Song Khốc', 'Song Hư'].filter((k) => doubleNames.has(k));
  const hasDoubleKhocHu = presentKhocHu.length > 0;
  const hasDoubleTuePha = doubleNames.has('Song Tuế Phá');
  const presentKhocHuTuePha = [...presentKhocHu, ...(hasDoubleTuePha ? ['Song Tuế Phá'] : [])];
  const presentBachHoTang = ['Song Bạch Hổ', 'Song Tang Môn'].filter((k) => doubleNames.has(k));
  const hasDoubleBachHoTang = presentBachHoTang.length > 0;
  const presentHongDao = ['Song Hồng Loan', 'Song Đào Hoa'].filter((k) => doubleNames.has(k));
  const hasDoubleHongDao = presentHongDao.length > 0;
  const hasDoubleLoc = doubleNames.has('Song Lộc');
  const hasLuuHoaKy = pack.relevantLuuTuHoa.some((l) => l.type === 'Hóa Kỵ');
  const hasDoubleKy = doubleNames.has('Song Kỵ') || hasLuuHoaKy;
  const hasDoubleKiepSat = doubleNames.has('Song Kiếp Sát');
  const hasThaiTueTrung = doubleNames.has('Lưu Thái Tuế trùng Thái Tuế gốc');

  const formatDetectedPairs = (pairs: string[]): string =>
    pairs.map((p) => `**${p}**`).join(' và ');

  if (pack.domainKey === 'love') {
    const phuTheCtx = analytics.palaceContext.phu_the;
    const menhCtx = analytics.palaceContext.menh;
    const tuTucCtx = analytics.palaceContext.tu_tuc;
    const phuTheMajors = formatPalaceActiveMajors(phuTheCtx);
    const hasKhongKiep = phuTheCtx.auxiliaryGroups.maleficAndChallenging.some((s) =>
      /Địa Không|Địa Kiếp/.test(s),
    );
    const hasCoQua = phuTheCtx.auxiliaryGroups.maleficAndChallenging.some((s) =>
      /Cô Thần|Quả Tú/.test(s),
    );

    return [
      `Bối cảnh năm **${pack.targetYear} (${pack.yearPillarLabel})** tác động đồng thời từ ngoại cảnh (trục **Phu Thê – Nô Bộc – Tử Tức** có ${pack.relevantDoubleStars.slice(0, 3).map((r) => `**${r.pairName}**`).join(', ') || 'các sao lưu luân chuyển'}) và nội tâm cá nhân tại **Cung Mệnh** (${formatPalaceActiveMajors(menhCtx)}) cùng **Phúc Đức**.`,
      '',
      `#### Nếu đương số đang độc thân`,
      `- **Nhân duyên & bối cảnh dễ gặp:** ${hasDoubleHongDao ? `Cộng hưởng ${formatDetectedPairs(presentHongDao)} mở mạnh cửa nhân duyên trong năm ${pack.targetYear}` : `Nhân duyên năm ${pack.targetYear} kích hoạt qua công việc, học tập và vòng giao tế **Nô Bộc – Tử Tức** (${tuTucCtx.auxiliaryGroups.romanceAndMobility.length ? boldList(tuTucCtx.auxiliaryGroups.romanceAndMobility, 3) : 'đào hoa thứ cấp'})`}. Cơ hội gặp gỡ đến rõ nhất khi đương số chủ động bước ra môi trường mới, sự kiện chuyên môn hoặc qua bạn bè uy tín kết nối${hasDoubleMa ? ' (đặc biệt qua các chuyến đi xa/công tác ứng với **Song Mã**)' : ''}.`,
      `- **Chân dung đối tượng & lưu ý tiến độ:** Đối tượng dễ có nét tính cách từ ${phuTheMajors}${hasKhongKiep ? ' pha nét cá tính độc lập, từng trải hoặc khác vùng miền/chuyên môn' : ''}${hasCoQua ? ', hơi kín đáo và cần thời gian để mở lòng' : ''}. ${hasDoubleKy || hasDoubleKhocHu ? 'Cần tiến độ tìm hiểu chậm rãi, tránh vội đặt kỳ vọng tuyệt đối hay suy diễn im lặng khi đôi bên mới làm quen.' : 'Nên duy trì trò chuyện chân thành, rõ quan điểm sống ngay từ đầu để xây nền bền vững.'}`,
      '',
      `#### Nếu đương số đã có người yêu hoặc đã lập gia đình`,
      `- **Thử thách thực tế từ ngoại cảnh & cái tôi:** Dưới ảnh hưởng của ${pack.relevantDoubleStars.length ? pack.relevantDoubleStars.slice(0, 3).map((r) => `**${r.pairName}**`).join(', ') : `sao lưu năm ${pack.targetYear}`}, thử thách lớn nhất không hẳn đến từ biến cố ngoài ý muốn mà từ **lệch nhịp thời gian, cái tôi nguyên tắc và cách giao tiếp lúc chịu áp lực công việc**${hasDoubleMa ? ' (nhịp **Song Mã** dễ tạo khoảng cách địa lý hoặc bận rộn đi lại ít thời gian ở cạnh nhau)' : ''}${presentKhocHuTuePha.length > 0 ? `; ${formatDetectedPairs(presentKhocHuTuePha)} khiến đôi bên dễ nhạy cảm, tủi thân thầm lặng hoặc tranh luận thẳng gây chạm tự ái` : ''}.`,
      `- **Rủi ro cụ thể & mốc cam kết (kết hôn / sinh con):** ${hasDoubleKy || hasDoubleKiepSat ? 'Cần tránh đưa quyết định nóng vội khi căng thẳng, minh bạch tuyệt đối chuyện tiền bạc và ranh giới giao tiếp bên ngoài để phòng hiểu lầm.' : 'Nếu dự định tiến tới đính hôn, kết hôn hoặc lên kế hoạch con cái trong năm, hãy bàn bạc rõ phân công tài chính và thời gian chăm sóc gia đình trước khi chốt mốc.'}${hasKhongKiep ? ' Do cung Phu Thê mang khí **Không Kiếp**, việc tôn trọng không gian riêng lành mạnh và giảm kiểm soát vụn vặt sẽ giúp hôn nhân bền chặt hơn nhiều.' : ''}`,
    ];
  }

  if (pack.domainKey === 'career') {
    return [
      `- **Tác động từ bối cảnh bên ngoài:** Cung **Quan Lộc** (${boldList(primary.majorStars, 2)}) trong năm **${pack.targetYear}** chịu lực đẩy rõ rệt từ ${pack.relevantDoubleStars.length ? pack.relevantDoubleStars.slice(0, 3).map((r) => `**${r.pairName}**`).join(', ') : `**Lưu Thái Tuế** tại cung **${pack.luuThaiTuePalaceName}**`}. ${hasDoubleMa ? '**Song Mã** thúc đẩy nhịp công tác xa, mở rộng địa bàn, luân chuyển vị trí hoặc thay đổi phương thức vận hành. ' : ''}${hasDoubleLoc ? '**Song Lộc** đem lại cơ hội dự án mới, mở rộng nguồn việc hoặc được trao ngân sách/vị thế tốt hơn. ' : ''}${hasDoubleTuePha || hasDoubleKy ? 'Đồng thời, áp lực cạnh tranh, rà soát quy trình hoặc bất đồng quan điểm với cấp trên/đối tác dễ xuất hiện đòi hỏi bản lĩnh xử lý mềm dẻo.' : 'Môi trường công việc khuyến khích đương số nâng cấp tiêu chuẩn chuyên môn và mở rộng phạm vi ảnh hưởng thực chất.'}`,
      `- **Diễn biến nội tâm & động lực hành động:** ${hasThaiTueTrung ? '**Lưu Thái Tuế trùng Thái Tuế gốc** khơi dậy nhu cầu tự khẳng định bước ngoặt 12 năm, khiến đương số đặt kỳ vọng rất cao lên bản thân. ' : ''}${hasDoubleKhocHu ? `${formatDetectedPairs(presentKhocHu)} có thể tạo vài thời điểm chững tinh thần hoặc hoài nghi hiệu quả công việc ở đầu chặng, nhưng càng đi sâu xử lý bài toán cụ thể thì uy tín thực tế càng bật rõ.` : `Với nền tảng **Cung Mệnh** và **Thiên Di**, đương số có xu hướng chủ động tìm hướng đột phá chất lượng chuyên môn thay vì đứng yên an phận, song cần chia chặng rõ để tránh quá tải.`}`,
    ];
  }

  if (pack.domainKey === 'finance') {
    const huynhDeSnap = pack.palaceSnapshots.find((s) => s.palaceKey === 'huynh_de');
    const kyKiepLabels = [
      doubleNames.has('Song Kỵ') ? '**Song Kỵ**' : hasLuuHoaKy ? '**Lưu Hóa Kỵ**' : '',
      hasDoubleKiepSat ? '**Song Kiếp Sát**' : '',
    ].filter(Boolean);

    return [
      `- **Nguồn thu & dòng tiền vận hành:** Dòng tiền năm **${pack.targetYear}** xoay quanh trục **Tài Bạch** (${boldList(primary.majorStars, 2)}) và **Điền Tài chi khố — Huynh Đệ** (${huynhDeSnap ? boldList(huynhDeSnap.majorStars, 2) : 'kho tiền mặt'}). ${hasDoubleLoc ? '**Song Lộc** cho thấy nguồn thu chính từ công việc chuyên môn hoặc dự án khai phá có tín hiệu tăng trưởng rõ nét.' : 'Thu nhập năm nay gắn chặt với tiến độ công việc thực chất ở cung Quan Lộc hơn là lợi nhuận may rủi, đòi hỏi phân bổ rõ nguồn thu cố định và dự phòng.'}`,
      `- **Áp lực chi tiêu & rủi ro thất thoát:** ${kyKiepLabels.length > 0 ? `Cảnh báo rõ rệt từ ${kyKiepLabels.join(' và ')}: dễ phát sinh khoản chi đột biến (sửa chữa, gia đạo, công việc) hoặc tắc nghẽn thu hồi công nợ nếu cho vay/hùn hạp thiếu đảm bảo.` : 'Chi tiêu có xu hướng tăng cho di chuyển, nâng cấp công cụ làm việc hoặc chăm lo gia đình; nếu không lập ngân sách trần theo tháng sẽ khó tích lũy trọn vẹn vào kho tiền mặt (Huynh Đệ).'} ${pack.riskFlags.some((r) => r.includes('Tử Tức – Nô Bộc')) ? 'Đặc biệt, trục **Tử Tức – Nô Bộc** chịu kích hoạt Kỵ nên tuyệt đối không góp vốn mù mờ theo lời rủ rê.' : ''}`,
    ];
  }

  const phuMauSnap = pack.palaceSnapshots.find((s) => s.palaceKey === 'phu_mau');
  const familyRiskLabels = [
    ...(hasDoubleBachHoTang ? [formatDetectedPairs(presentBachHoTang)] : []),
    ...(hasDoubleKhocHu ? [formatDetectedPairs(presentKhocHu)] : []),
  ];
  return [
    `- **Tình hình nhà cửa & tài sản tích lũy (Điền Trạch):** Năm **${pack.targetYear}**, trục **Điền Trạch** (${boldList(primary.majorStars, 2)}) phối hợp **Phụ Mẫu** (${phuMauSnap ? boldList(phuMauSnap.majorStars, 2) : 'giấy tờ & trưởng bối'}) cho thấy ${hasDoubleMa ? 'nhịp dịch chuyển chỗ ở, sửa sang nhà cửa hoặc sắp xếp lại không gian sống/làm việc nổi bật dưới tác động của **Song Mã**.' : hasDoubleLoc ? 'tín hiệu thuận lợi để củng cố không gian sống, mua sắm đồ dùng giá trị hoặc chuẩn bị kế hoạch tích sản dài hạn.' : 'xu hướng giữ ổn định nơi ăn chốn ở hiện tại và ưu tiên hoàn thiện tính pháp lý, công năng hơn là thay đổi quá gấp.'}`,
    `- **Hòa khí gia đạo & sức khỏe người thân:** ${familyRiskLabels.length > 0 ? `Sự góp mặt của ${familyRiskLabels.join(' cùng ')} nhắc nhở quan tâm sát sao hơn đến lịch khám sức khỏe định kỳ của người lớn tuổi trong nhà và giảm áp lực lời nói khi bàn việc chung.` : `Không khí gia đình nhìn chung giữ được nền nếp ổn định; sự gắn kết với cha mẹ, anh chị em và thế hệ trẻ (Cung **Phụ Mẫu – Huynh Đệ – Tử Tức**) sẽ thêm ấm áp khi chủ động dành thời gian sum họp và minh bạch chi phí chung.`}`,
  ];
}

function buildAnnualAdviceAndTaboos(
  pack: AnnualDomainPack,
  ragMitigations: string[],
): { brightSpot: string; doActions: string[]; tabooActions: string[] } {
  const brightSpot =
    pack.opportunityFlags.length > 0
      ? `Điểm sáng lớn nhất nằm ở ${pack.opportunityFlags.slice(0, 3).map((o) => `**${o}**`).join('; ')}. Đây chính là đòn bẩy quý nhân giúp xoay chuyển áp lực thành kết quả thực chất trong năm ${pack.targetYear}.`
      : `Nền tảng vững từ cấu trúc bản cung **${pack.palaceSnapshots[0].palaceName}** và chu kỳ Đại Hạn giúp đương số giữ quyền chủ động điều tiết nhịp độ thay vì bị cuốn theo biến động bên ngoài.`;

  const doActions: string[] = [...ragMitigations];
  for (const ds of pack.relevantDoubleStars.slice(0, 2)) {
    if (!doActions.includes(ds.mitigationAdvice)) {
      doActions.push(`Ứng tượng với **${ds.pairName}**: ${ds.mitigationAdvice}`);
    }
  }
  if (doActions.length < 3) {
    if (pack.domainKey === 'career') {
      doActions.push(
        'Chủ động nhận nhiệm vụ nâng cấp quy trình, học thêm 1 chứng chỉ chuyên môn và trình bày báo cáo tiến độ bằng số liệu minh bạch.',
      );
    } else if (pack.domainKey === 'finance') {
      doActions.push(
        'Trích tự động ít nhất 20% thu nhập ngay khi tiền về vào quỹ dự phòng riêng (củng cố Điền Tài chi khố — Huynh Đệ) trước khi chi tiêu mở rộng.',
      );
    } else if (pack.domainKey === 'love') {
      doActions.push(
        'Duy trì lịch trò chuyện chất lượng không thiết bị điện tử mỗi tuần và chủ động tạo trải nghiệm du lịch/hẹn hò mới để làm dịu áp lực tinh thần.',
      );
    } else {
      doActions.push(
        'Rà soát toàn bộ giấy tờ nhà đất/bảo hiểm gia đình, dọn thoáng không gian sống và lên lịch kiểm tra sức khỏe định kỳ cho người thân.',
      );
    }
  }

  const tailorTabooForRiskFlag = (rf: string): string => {
    if (/Song Khốc|Song Hư/i.test(rf)) {
      return `Trước tín hiệu **${rf}**: kiêng kỵ suy diễn tiêu cực hoặc giữ im lặng chịu đựng kéo dài khiến tâm lý nặng nề và hiểu lầm tích tụ.`;
    }
    if (/Song Quan Phù|Song Tuế Phá/i.test(rf)) {
      return `Trước tín hiệu **${rf}**: kiêng kỵ tranh luận thắng thua nóng nảy, tuyệt đối không ký kết hay thỏa thuận miệng thiếu văn bản rõ ràng.`;
    }
    if (/Song Kiếp Sát|Song Kình|Song Đà/i.test(rf)) {
      return `Trước tín hiệu **${rf}**: kiêng kỵ hành động vội vàng, bảo lãnh tài sản hoặc đầu tư mạo hiểm khi chưa kiểm soát trọn vẹn rủi ro.`;
    }
    if (/Song Bạch Hổ|Song Tang Môn/i.test(rf)) {
      return `Trước tín hiệu **${rf}**: kiêng kỵ chủ quan bỏ qua dấu hiệu mỏi mệt sức khỏe hoặc trì hoãn việc kiểm tra giấy tờ/thủ tục quan trọng.`;
    }
    if (/Hóa Kỵ|Song Kỵ|Tử Tức – Nô Bộc/i.test(rf)) {
      return `Trước tín hiệu **${rf}**: kiêng kỵ góp vốn mù mờ, tin lời hứa thiếu chứng cứ hoặc chốt cam kết lớn trong lúc cảm xúc đang căng thẳng.`;
    }
    return `Trước tín hiệu **${rf}**: kiêng kỵ quyết định theo cảm tính nhất thời; luôn đối chiếu hai bước và giữ biên độ dự phòng an toàn.`;
  };

  const tabooActions: string[] = [];
  for (const rf of pack.riskFlags.slice(0, 2)) {
    tabooActions.push(tailorTabooForRiskFlag(rf));
  }
  if (pack.domainKey === 'finance') {
    tabooActions.push(
      'Kiêng kỵ đầu tư mạo hiểm dùng đòn bẩy vay nợ, không đứng tên bảo lãnh hay hùn hạp vốn thiếu hợp đồng minh bạch.',
    );
  } else if (pack.domainKey === 'career') {
    tabooActions.push(
      'Tránh nghỉ việc hoặc cắt đứt quan hệ hợp tác theo cảm xúc nóng nảy khi chưa chuẩn bị sẵn phương án kế thừa chắc chắn.',
    );
  } else if (pack.domainKey === 'love') {
    tabooActions.push(
      'Tránh mang áp lực công việc trút lên người thân yêu hoặc giữ ranh giới mập mờ trong giao tiếp xã giao bên ngoài.',
    );
  } else {
    tabooActions.push(
      'Tránh ký kết giao dịch nhà đất, sửa chữa lớn khi hồ sơ pháp lý hoặc dự toán ngân sách chưa minh bạch hoàn toàn.',
    );
  }

  return {
    brightSpot,
    doActions: doActions.slice(0, 4),
    tabooActions: tabooActions.slice(0, 3),
  };
}

export function buildAllAnnualPillarsFallbackMarkdown(chart: ZiWeiChart): string {
  const keys: AnnualDomainKey[] = ['career', 'finance', 'love', 'family'];
  const header = `# Luận Giải Vận Hạn Năm ${chart.annualLayer.targetYear} (${chart.annualLayer.yearPillar.label} · ${chart.annualLayer.lunarAge} tuổi âm)\n\nBản luận tổng hợp 4 trụ cột đời sống dựa trên Đại Hạn hiện tại (**${chart.annualLayer.activeMajorPeriod ? `Cung ${chart.annualLayer.activeMajorPeriod.palaceName}` : 'Chưa vào Đại Hạn'}**), **Lưu Thái Tuế** tại cung **${chart.annualLayer.luuThaiTuePalaceName}**, hệ thống 20 sao lưu và các cặp **Song Tinh** trùng phùng.`;
  const sections = keys.map((k) => buildAnnualPillarFallbackMarkdown(chart, k));
  return cleanZiWeiDisplayText(`${header}\n\n---\n\n${sections.join('\n\n---\n\n')}`);
}

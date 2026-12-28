/**
 * Synchronized Deterministic Deep Interpretation Synthesizer.
 *
 * Consumes the 5 pre-computed Core Engine layers (`palaceElementDynamics`, `palaceContext`,
 * `doubleStarResonances`, `flyingStarsByPalace`, `annualDomainPacks`) and the filterable
 * `ZIWEI_DEEP_RAG_CORPUS` to synthesize publication-grade Vietnamese essays when the
 * upstream server proxy is offline, busy, or unconfigured:
 * - Mode 1: 5-block Deep Palace Interpretation (`buildDeepPalaceFallbackMarkdown`)
 * - Mode 2: 4-component Annual Pillar Interpretation (`buildAnnualPillarFallbackMarkdown`)
 *
 * Guarantees:
 * - Zero hallucinated stars (only stars present in the chart's SSOT layers)
 * - Zero hypothetical brightness hedging ("nếu miếu... nếu hãm...")
 * - Zero fatalistic / deterministic doom phrasing
 * - Zero technical/AI/RAG leak tokens
 */

import {
  computeZiWeiDeepAnalytics,
  type AnnualDomainKey,
  type AnnualDomainPack,
  type PalaceExtendedContext,
  type ZiWeiDeepAnalytics,
} from './deepAnalytics.js';
import { queryZiWeiDeepRag, type ZiWeiRagDomain } from './deepKnowledgeRag.js';
import { evaluatePalaceStarInteractions } from './starInteractions.js';
import { getContextualStarMeaning } from './starKnowledge.js';
import type { PalaceKey, ZiWeiChart } from './types.js';

const RESCUE_STAR_NAMES = new Set([
  'Thiên Giải',
  'Địa Giải',
  'Giải Thần',
  'Hỷ Thần',
  'Ân Quang',
  'Thiên Quý',
  'Thiên Phúc',
  'Thiên Quan',
  'Thiên Việt',
  'Thiên Khôi',
  'Thiên Lương',
  'Thiên Đức',
  'Nguyệt Đức',
  'Phúc Đức',
  'Long Đức',
  'Hóa Khoa',
  'Tả Phụ',
  'Hữu Bật',
]);

const MAJOR_ARCHETYPE_SHORT: Record<string, { trait: string; strength: string; caution: string; careers: string[] }> = {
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
    careers: ['đối ngoại', 'truyền thông', 'giáo dục', 'quản lý công', 'năng lượng – dịch vụ cộng đồng'],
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
    careers: ['quản lý điều phối', 'ngoại giao', 'nhân sự – đối tác chiến lược', 'tư vấn doanh nghiệp', 'công nghệ dịch vụ'],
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

function stripBrightnessTag(starLabel: string): string {
  return starLabel.replace(/\s*\([^)]*\)/g, '').trim();
}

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

function collectMitigationAdvice(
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

/* ============================================================================
   MODE 1: 5-BLOCK DEEP PALACE INTERPRETATION (CHUẨN 12 CUNG)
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
  const allPalaceStarNames = [
    ...majorCleanNames,
    ...ctx.auxiliaryGroups.auspiciousAndRescue.map(stripBrightnessTag),
    ...ctx.auxiliaryGroups.maleficAndChallenging.map(stripBrightnessTag),
    ...ctx.auxiliaryGroups.romanceAndMobility.map(stripBrightnessTag),
    ctx.trangSinhStage.name,
  ];
  const tamPhuongAllStarNames = [
    ...allPalaceStarNames,
    ...ctx.relations.tamHop.flatMap((t) => [...t.majorStars.map(stripBrightnessTag), ...t.keyAuspicious, ...t.keyMalefics]),
    ...ctx.relations.xungChieu.majorStars.map(stripBrightnessTag),
    ...ctx.relations.xungChieu.keyAuspicious,
    ...ctx.relations.xungChieu.keyMalefics,
  ];

  // --- BLOCK 1: Khí chất Bản cung, Ngũ hành & Nội lực ---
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
        ? ctx.borrowedMajorStars
            .map((b) => `**${b.name}** (**${b.brightnessLabel}**, hành ${b.element})`)
            .join(' và ')
        : 'bộ sao đối cung';
    majorDescLines.push(
      `- Cung **${ctx.palaceName}** ở thế **Vô Chính Diệu** (không có chính tinh tọa thủ trực tiếp), tiếp nhận lực xung chiếu từ đối cung **${ctx.relations.xungChieu.palaceName} (${ctx.relations.xungChieu.branch})** với ${borrowedStr}. Nhờ cấu trúc mở này, cung **${ctx.palaceName}** có độ linh hoạt thích nghi cao, kết quả thực tế phụ thuộc rõ vào môi trường Tam Phương Tứ Chính và chất lượng phụ tinh đi cùng.`,
    );
  }

  const elementDetailLines: string[] = [
    `- **Tương tác Ngũ hành Địa Chi (${ctx.stem} ${ctx.branch} · hành ${ctx.element}):** ${elemDyn.summaryVi}`,
  ];
  if (elemDyn.conflictMediations.length > 0) {
    for (const med of elemDyn.conflictMediations) {
      elementDetailLines.push(`- **Cơ chế Địa Chi điều hòa xung khắc:** **${med.mechanismLabel}** — ${med.explanationVi}`);
    }
  }
  if (elemDyn.maleficSupportFlags.length > 0) {
    for (const mf of elemDyn.maleficSupportFlags.slice(0, 2)) {
      elementDetailLines.push(`- **Ngũ hành cung tác động Sát tinh:** **${mf.label}** — ${mf.explanationVi}`);
    }
  }

  const auxLines: string[] = [
    `- **Nhóm Cát tinh & Phúc thiện tinh trợ lực:** ${boldList(ctx.auxiliaryGroups.auspiciousAndRescue, 10)}.`,
    `- **Nhóm Sát tinh & Bại tinh gây áp lực:** ${boldList(ctx.auxiliaryGroups.maleficAndChallenging, 10)}.`,
    ctx.auxiliaryGroups.romanceAndMobility.length > 0
      ? `- **Nhóm Đào hoa & Dịch chuyển:** ${boldList(ctx.auxiliaryGroups.romanceAndMobility, 6)}.`
      : '',
    `- **Vòng Tràng Sinh tại đất ${ctx.trangSinhStage.name}:** ${ctx.trangSinhStage.meaningVi}${ctx.trangSinhStage.contrastWarning ? ` **Lưu ý tương quan vỏ ngoài – nội lực:** ${ctx.trangSinhStage.contrastWarning}` : ''}`,
    ctx.tuanTrietNote
      ? `- **Ảnh hưởng Tuần / Triệt:** ${ctx.tuanTrietNote}`
      : `- **Ảnh hưởng Tuần / Triệt:** Bản cung không bị Tuần hay Triệt án ngữ trực tiếp nên năng lượng các sao bộc lộ thẳng và rõ nhịp ngay từ sớm.`,
    ctx.annualStarsAtPalace.length > 0
      ? `- **Sao lưu năm ${analytics.targetYear} (${chart.annualLayer.yearPillar.label}) kích hoạt bản cung:** ${boldList(ctx.annualStarsAtPalace, 8)}${palaceDoubleStars.length > 0 ? ` — tạo cộng hưởng ${palaceDoubleStars.slice(0, 3).map((r) => `**${r.pairName}** (${r.matchTypeLabel})`).join(', ')}` : ''}.`
      : `- **Sao lưu năm ${analytics.targetYear}:** Năm nay không có nhiều sao lưu trọng yếu đổ trực tiếp vào bản cung; biến chuyển chủ yếu đi qua Tam Phương Tứ Chính và Đại Hạn.`,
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
  const hasGoodSupport =
    ctx.auxiliaryGroups.auspiciousAndRescue.length >= 2 ||
    tr1.keyAuspicious.length + tr2.keyAuspicious.length >= 3;
  const hasPressure =
    ctx.auxiliaryGroups.maleficAndChallenging.some((s) =>
      /Kình Dương|Đà La|Hỏa Tinh|Linh Tinh|Địa Không|Địa Kiếp|Hóa Kỵ|Thiên Hình/.test(s),
    );
  const positionVerdict =
    hasGoodSupport && !hasPressure
      ? `**Nhận định tổng thể vị thế:** Cung **${ctx.palaceName}** đứng ở thế **khá vững và thuận lực**, hội tụ đủ chính tinh/cát tinh nâng đỡ trong Tam Phương Tứ Chính để phát huy bền vững.`
      : hasGoodSupport && hasPressure
        ? `**Nhận định tổng thể vị thế:** Cung **${ctx.palaceName}** mang thế **đan xen giữa thực lực mạnh và áp lực tôi luyện** — có điểm tựa cát tinh rõ rệt, càng giữ kỷ luật càng chuyển hóa thử thách thành bứt phá.`
        : hasPressure
          ? `**Nhận định tổng thể vị thế:** Cung **${ctx.palaceName}** chịu **cường độ thử thách và biến động cao**, đòi hỏi phương pháp quản trị rủi ro rõ ràng và kiên nhẫn xây nền thay vì nóng vội.`
          : `**Nhận định tổng thể vị thế:** Cung **${ctx.palaceName}** vận hành ở trạng thái **bình hòa có chọn lọc**, kết quả thực tế phụ thuộc lớn vào môi trường và thời điểm Đại Hạn – Lưu Niên kích hoạt.`;

  // --- BLOCK 3: Biểu hiện Đời thực (customized per palace!) ---
  const realLifeLines = buildRealLifeManifestationBlock(
    chart,
    analytics,
    palaceKey,
    ctx,
    activeMajorNames,
    tamPhuongAllStarNames,
  );

  // --- BLOCK 4: Điểm sáng Cứu giải & Phương pháp Chế hóa ---
  const residentRescue = ctx.auxiliaryGroups.auspiciousAndRescue
    .map(stripBrightnessTag)
    .filter((n) => RESCUE_STAR_NAMES.has(n));
  const tamPhuongRescue = [
    ...tr1.keyAuspicious,
    ...tr2.keyAuspicious,
    ...opp.keyAuspicious,
  ].filter((n) => RESCUE_STAR_NAMES.has(n));
  const uniqueRescue = [...new Set([...residentRescue, ...tamPhuongRescue])];
  const domainForRag: ZiWeiRagDomain =
    palaceKey === 'quan_loc'
      ? 'career'
      : palaceKey === 'tai_bach' || palaceKey === 'huynh_de'
        ? 'finance'
        : palaceKey === 'phu_the' || palaceKey === 'tu_tuc'
          ? 'love'
          : palaceKey === 'dien_trach' || palaceKey === 'phu_mau'
            ? 'family'
            : palaceKey === 'tat_ach'
              ? 'health'
              : 'general';

  const mitigationActions = collectMitigationAdvice(
    tamPhuongAllStarNames,
    ctx.palaceName,
    domainForRag,
    palaceDoubleStars.map((d) => d.pairName),
  );

  const rescueBlockLines: string[] = [
    uniqueRescue.length > 0
      ? `- **Hệ thống sao cứu giải hiện diện trên lá số:** ${boldList(uniqueRescue, 8)} đóng tại bản cung hoặc Tam Phương Tứ Chính. Nhóm Phúc thiện tinh & quý nhân này giúp làm dịu xung động của sát tinh, giữ cho đương số sự tỉnh táo đạo lý và thường mở lối tháo gỡ đúng lúc căng thẳng.`
      : `- **Điểm sáng cân bằng nội tại:** Tuy bản cung ít Phúc thiện tinh tụ trực tiếp, nhưng sự điều tiết từ ${ctx.hasTuan || ctx.hasTriet ? `**${ctx.hasTuan ? 'Tuần' : 'Triệt'}**` : `đất **${ctx.trangSinhStage.name}**`} cùng cung Nhị Hợp **${nhi.palaceName}** vẫn tạo nền tảng để tự điều chỉnh qua kỷ luật cá nhân.`,
    ...(elemDyn.hasConflictMediation
      ? [
          `- **Điểm sáng Ngũ hành thông quan:** ${elemDyn.conflictMediations[0].mechanismLabel}, tự bản thân địa khí cung đã giúp hóa giải xung khắc nội tại thành sức bền thực tế.`,
        ]
      : []),
    ...(mitigationActions.length > 0
      ? mitigationActions.map((act, idx) => `${idx + 1}. **Chế hóa ứng tượng ${idx + 1}:** ${act}`)
      : [
          `1. **Phát huy đúng tính chất sao chủ:** Đưa thế mạnh của ${activeMajorNames.length ? boldList(activeMajorNames, 2) : `cung **${ctx.palaceName}**`} vào môi trường minh bạch, có tiêu chuẩn đo lường rõ ràng.`,
          `2. **Giảm xung khắc sát tinh:** Đặt nguyên tắc kiểm chứng hai bước trước mọi cam kết lớn liên quan tới **${ctx.extendedRoles.shortRole.toLowerCase()}**.`,
          `3. **Điều hòa nhịp năng lượng:** Chủ động cân bằng giữa mục tiêu công việc và nghỉ ngơi phục hồi (đặc biệt khi đất Tràng Sinh ở **${ctx.trangSinhStage.name}**).`,
        ]),
  ];

  // --- BLOCK 5: Phân tích Phi Tinh Tứ Hóa từ Can bản cung ---
  const arrows = [flight.locTo, flight.quyenTo, flight.khoaTo, flight.kyTo];
  const selfArrows = arrows.filter((a) => a.isSelfTransformation);
  const phiTinhLines: string[] = [
    `Cung **${ctx.palaceName}** mang Thiên Can **${flight.sourceStem}** (tọa tại **${flight.sourceStem} ${flight.sourceBranch}**, vai trò mở rộng: *${ctx.extendedRoles.shortRole}*). Bốn mũi tên Phi Tinh Tứ Hóa từ Can **${flight.sourceStem}** chỉ rõ mạch nhân quả như sau:`,
    '',
    ...arrows.map(
      (a) =>
        `- **Phi ${a.transformation} (${a.starName}) → Cung ${a.targetPalaceName} (${a.targetBranch}):** ${a.causalSummaryVi}`,
    ),
    selfArrows.length > 0
      ? `\n- **Lưu ý Tự Hóa trọng điểm:** Cung **${ctx.palaceName}** xuất hiện hiện tượng tự biến chuyển ở ${selfArrows.map((s) => `**${s.transformation} (${s.starName})**`).join(', ')} — năng lượng dễ khởi nhanh và cũng nhanh đổi nhịp, nên cần khóa mục tiêu bằng quy trình và cam kết rõ ràng.`
      : `\n- **Nhận định mạch nhân quả tổng hợp:** Cung **${ctx.palaceName}** không có Tự Hóa ly tâm đột biến; dòng năng lượng chủ yếu chảy thuận theo trục **Hóa Lộc → ${flight.locTo.targetPalaceName}** (nơi đặt kỳ vọng và sinh lợi) và cần thận trọng nhất tại điểm **Hóa Kỵ → ${flight.kyTo.targetPalaceName}** (*${flight.kyTo.targetExtendedRole}*).`,
  ];

  return [
    `## 1. Khí chất Bản cung, Ngũ hành & Nội lực`,
    '',
    `Cung **${ctx.palaceName}** (${ctx.stem} ${ctx.branch}, hành **${ctx.element}**${ctx.isMenh ? ', **An Mệnh**' : ''}${ctx.isThan ? ', **An Thân**' : ''}) đảm nhiệm vai trò **${ctx.extendedRoles.primaryRole}** (mở rộng: *${ctx.extendedRoles.shortRole}*).`,
    '',
    ...majorDescLines,
    ...elementDetailLines,
    ...auxLines,
    '',
    `## 2. Tam phương tứ chính, Giáp cung & Nhị hợp`,
    '',
    `- **Tam Hợp hội chiếu (2 cung):** ${formatRelBrief(tr1)}; và ${formatRelBrief(tr2)}.`,
    `- **Xung Chiếu (Đối cung):** ${formatRelBrief(opp)}.`,
    `- **Giáp Cung (2 cung liền kề):** **${gp1.palaceName} (${gp1.branch})** và **${gp2.palaceName} (${gp2.branch})**${ctx.relations.giapNotes.length > 0 ? ` — ${ctx.relations.giapNotes.join(' ')}` : ' tạo không gian kề cạnh bình hòa.'}`,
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
}

function buildRealLifeManifestationBlock(
  _chart: ZiWeiChart,
  analytics: ZiWeiDeepAnalytics,
  palaceKey: PalaceKey,
  ctx: PalaceExtendedContext,
  activeMajorNames: string[],
  tamPhuongAllStarNames: string[],
): string[] {
  const careers = inferCareersFromStars(tamPhuongAllStarNames);
  const careerStr = careers.length > 0 ? careers.map((c) => `**${c}**`).join(', ') : 'các lĩnh vực đòi hỏi chuyên môn sâu và kỷ luật rõ ràng';
  const primaryArch = activeMajorNames[0] ? MAJOR_ARCHETYPE_SHORT[activeMajorNames[0]] : null;

  if (palaceKey === 'menh') {
    const outerStr = activeMajorNames.length
      ? `${boldList(activeMajorNames, 2)} (${ctx.majorStars.map((m) => m.brightnessLabel).join(' · ') || 'mượn lực đối cung'}) tạo cốt cách bên ngoài mang sắc thái ${primaryArch?.trait ?? 'rõ lập trường và tự chủ'}`
      : 'thế Vô Chính Diệu tạo phong thái bên ngoài mềm dẻo, quan sát nhanh và thích nghi tốt theo hoàn cảnh';
    const innerContrast = ctx.trangSinhStage.contrastWarning
      ? ctx.trangSinhStage.contrastWarning
      : `Đất **${ctx.trangSinhStage.name}** cùng cung Tật Ách (${analytics.palaceContext.tat_ach.majorStars.map((m) => m.name).join(', ') || 'Vô Chính Diệu'}) phản ánh nhịp nội lực bên dưới: ${ctx.trangSinhStage.meaningVi}`;
    return [
      `- **Cốt cách bên ngoài vs Nội tâm & thể lực bên dưới:** ${outerStr}. Tuy nhiên khi soi sâu vào nội lực, ${innerContrast}`,
      `- **Điểm mạnh nổi trội & sở trường nghề nghiệp:** ${primaryArch ? `Thế mạnh rõ nhất là ${primaryArch.strength}.` : 'Thế mạnh nằm ở tư duy linh hoạt và khả năng học hỏi nhanh.'} Phối hợp toàn bộ Tam Phương Mệnh – Tài – Quan, đương số đặc biệt có đất dụng võ ở các nhóm ngành như ${careerStr}.`,
      `- **Điểm yếu dễ hụt hơi hoặc va chạm:** ${primaryArch ? `${primaryArch.caution.charAt(0).toUpperCase() + primaryArch.caution.slice(1)}.` : 'Dễ bị ảnh hưởng bởi môi trường xung quanh nếu thiếu tiêu chuẩn cá nhân rõ ràng.'}${ctx.auxiliaryGroups.maleficAndChallenging.length > 0 ? ` Sự góp mặt của ${boldList(ctx.auxiliaryGroups.maleficAndChallenging, 4)} nhắc nhở tránh tự đẩy bản thân vào trạng thái căng thẳng kéo dài hoặc phản ứng quá gắt khi gặp bất đồng.` : ''}`,
    ];
  }

  if (palaceKey === 'phu_the') {
    const menhCtx = analytics.palaceContext.menh;
    const phucCtx = analytics.palaceContext.phuc_duc;
    const tuTucCtx = analytics.palaceContext.tu_tuc;
    const menhMajors = menhCtx.majorStars.map((m) => m.name);
    const hasMobilityOrKhongKiep = tamPhuongAllStarNames.some((s) =>
      ['Thiên Mã', 'Địa Không', 'Địa Kiếp', 'Thất Sát', 'Phá Quân'].includes(s),
    );
    const hasDisciplineStars = tamPhuongAllStarNames.some((s) =>
      ['Thiên Hình', 'Cô Thần', 'Quả Tú', 'Vũ Khúc', 'Liêm Trinh'].includes(s),
    );
    return [
      `### (a) Hình tượng, tính cách, nghề nghiệp & nền tảng người phối ngẫu`,
      `- **Phong thái & tính cách:** Người phối ngẫu mang sắc thái chủ đạo của ${activeMajorNames.length ? boldList(activeMajorNames, 2) : 'đối cung Quan Lộc chiếu sang'} (${primaryArch ? primaryArch.trait : 'chín chắn và linh hoạt'}), kết hợp phụ tinh bản cung (${boldList([...ctx.auxiliaryGroups.auspiciousAndRescue.slice(0, 3), ...ctx.auxiliaryGroups.maleficAndChallenging.slice(0, 2)], 5)}).${hasDisciplineStars ? ' Đối phương thường có nguyên tắc rõ ràng, chín chắn, ít nói lời hoa mỹ nhưng sống trách nhiệm.' : ''}${hasMobilityOrKhongKiep ? ' Có nét năng động, cá tính độc lập, hay di chuyển hoặc xuất thân/tư duy có điểm khác biệt thú vị.' : ''}`,
      `- **Nhóm ngành nghề & nền tảng phù hợp:** Thường gắn với các lĩnh vực như ${careerStr}; nền tảng năng lực thực tế tốt và tự lập trong sự nghiệp.`,
      '',
      `### (b) Cơ duyên gặp gỡ & Diễn biến đời sống hôn nhân`,
      `- **Cơ duyên & bối cảnh gặp gỡ:** Dễ bén duyên thông qua môi trường công việc (đối cung **Quan Lộc**), bạn bè/cộng sự giới thiệu (**Nô Bộc – Thiên Di**) hoặc các chuyến đi xa/hoạt động mở rộng giao tế${ctx.auxiliaryGroups.romanceAndMobility.length > 0 ? ` (kích hoạt bởi ${boldList(ctx.auxiliaryGroups.romanceAndMobility, 4)})` : ''}.`,
      `- **Tương tác Mệnh – Phu Thê & hậu thuẫn Phúc Đức:** Cung **Mệnh** của đương số (${menhMajors.length ? boldList(menhMajors, 2) : '**Vô Chính Diệu**'}) khi chung sống với khí chất cung **Phu Thê** (${activeMajorNames.length ? boldList(activeMajorNames, 2) : '**Vô Chính Diệu**'}) đòi hỏi sự tôn trọng không gian riêng và cách giao tiếp thẳng mà mềm. Cung **Phúc Đức** (${phucCtx.majorStars.map((m) => `**${m.name}**`).join(', ') || '**Vô Chính Diệu**'}) đóng vai trò hậu thuẫn tinh thần của hôn nhân, còn cung **Tử Tức** (${tuTucCtx.majorStars.map((m) => `**${m.name}**`).join(', ') || '**Vô Chính Diệu**'}) phản ánh sắc thái đào hoa giao tế thứ cấp — cần giữ đối thoại minh bạch và tránh đưa căng thẳng công việc vào gia đình.`,
    ];
  }

  if (palaceKey === 'quan_loc') {
    return [
      `- **Nhóm ngành nghề & môi trường làm việc phù hợp:** Từ sự phối hợp giữa ${activeMajorNames.length ? boldList(activeMajorNames, 2) : 'chính tinh đối cung Phu Thê'} và phụ tinh Tam Phương, đương số hợp phát triển ở các mảng: ${careerStr}.`,
      `- **Phong cách hành nghề & uy tín tổ chức:** ${primaryArch ? `Đặc trưng nổi bật là ${primaryArch.strength}, song cần chú ý ${primaryArch.caution}.` : 'Phong cách làm việc linh hoạt theo môi trường, dễ tỏa sáng khi chọn đúng tổ chức minh bạch.'}`,
      `- **Mối liên hệ Thực chiến với Mệnh – Tài Bạch:** Năng lực chuyên môn tại **Quan Lộc** chuyển hóa trực tiếp sang dòng thu nhập ở **Tài Bạch** (${analytics.palaceContext.tai_bach.majorStars.map((m) => `**${m.name}**`).join(', ') || '**Vô Chính Diệu**'}); nên ưu tiên xây giá trị lõi bền vững thay vì chạy theo thành tích ngắn hạn.`,
    ];
  }

  if (palaceKey === 'tai_bach') {
    const huynhDeCtx = analytics.palaceContext.huynh_de;
    const phucDucCtx = analytics.palaceContext.phuc_duc;
    return [
      `- **Kiểu dòng tiền & cách kiếm tiền:** ${activeMajorNames.length ? `${boldList(activeMajorNames, 2)} (${ctx.majorStars.map((m) => m.brightnessLabel).join(' · ')})` : 'Thế Vô Chính Diệu'} cho thấy dòng thu nhập gắn chặt với ${primaryArch ? primaryArch.strength : 'khả năng xoay xở linh hoạt theo cơ hội thị trường'} và uy tín công việc ở **Quan Lộc**.`,
      `- **Khả năng giữ tiền mặt qua Điền Tài chi khố (Cung Huynh Đệ):** Cần soi song hành với cung **Huynh Đệ (${huynhDeCtx.branch})** có ${huynhDeCtx.majorStars.map((m) => `**${m.name}**`).join(', ') || '**Vô Chính Diệu**'} (khố vị của tiền mặt và tài sản lưu động) và đối cung **Phúc Đức** (${phucDucCtx.majorStars.map((m) => `**${m.name}**`).join(', ') || '**Vô Chính Diệu**'} — nguồn sinh tài).`,
      `- **Thói quen chi tiêu & điểm rủi ro:** ${ctx.auxiliaryGroups.maleficAndChallenging.length > 0 ? `Sự hiện diện của ${boldList(ctx.auxiliaryGroups.maleficAndChallenging, 4)} nhắc nhở kiểm soát chặt khoản chi đột xuất, tránh rót vốn theo cảm hứng hoặc hùn hạp thiếu điều khoản bảo vệ.` : 'Nhịp tài chính tương đối gọn gàng, phù hợp tích lũy đều và phân bổ tài sản có kỷ luật.'}`,
    ];
  }

  if (palaceKey === 'dien_trach') {
    return [
      `- **Không gian sống & tích lũy tài sản cố định:** ${activeMajorNames.length ? `${boldList(activeMajorNames, 2)} (${ctx.majorStars.map((m) => m.brightnessLabel).join(' · ')})` : 'Thế Vô Chính Diệu'} phản ánh cách đương số gây dựng tổ ấm và tích sản dài hạn; cần kết hợp dòng tiền lưu động từ **Huynh Đệ** (*Điền Tài chi khố*) và **Tài Bạch**.`,
      `- **Bầu không khí gia đạo & môi trường cư trú:** ${ctx.auxiliaryGroups.auspiciousAndRescue.length > 0 ? `Các cát tinh ${boldList(ctx.auxiliaryGroups.auspiciousAndRescue, 4)} giúp tổ ấm có nền tảng nề nếp, dễ nhận hỗ trợ khi an cư.` : 'Nếp gia đạo thiên về tự lập gây dựng từng bước.'}${ctx.auxiliaryGroups.maleficAndChallenging.length > 0 ? ` Lưu ý ${boldList(ctx.auxiliaryGroups.maleficAndChallenging, 3)} có thể tạo giai đoạn sửa sang, đổi chỗ ở hoặc cần minh bạch pháp lý giấy tờ nhà đất.` : ''}`,
    ];
  }

  if (palaceKey === 'tat_ach') {
    return [
      `- **Nhịp sức khỏe thể chất (tham chiếu dưỡng sinh, không thay chẩn đoán y khoa):** Hành **${ctx.element}** của cung phối hợp ${activeMajorNames.length ? boldList(activeMajorNames, 2) : 'đối cung Phụ Mẫu'} và đất **${ctx.trangSinhStage.name}** nhắc nhở chú ý nhịp ngủ nghỉ, điều hòa áp lực công việc và khám sức khỏe định kỳ thay vì để căng thẳng tích tụ.`,
      `- **Đời sống nội tâm riêng tư:** Là cung phản ánh thế giới cảm xúc ẩn sâu nhất, cấu trúc hiện tại cho thấy đương số ${ctx.auxiliaryGroups.maleficAndChallenging.length > 0 ? `dễ giữ áp lực kín trong lòng dưới tác động của ${boldList(ctx.auxiliaryGroups.maleficAndChallenging, 3)}` : 'giữ được sự tĩnh tại tương đối ổn định'} — rất cần một kênh giải tỏa lành mạnh (vận động, viết lách, trò chuyện cùng người tin cậy).`,
    ];
  }

  if (palaceKey === 'phuc_duc') {
    return [
      `- **Nền tảng tinh thần & gia phong:** Cung **Phúc Đức** (${activeMajorNames.length ? boldList(activeMajorNames, 2) : 'Vô Chính Diệu'}) phản ánh chiều sâu đời sống nội tâm, khả năng tiêu hóa căng thẳng và nếp phúc ấm gia tộc.`,
      `- **Nguồn sinh tài & Hậu thuẫn hôn nhân:** Vì đối xung **Tài Bạch** và tam hợp **Phu Thê**, trạng thái tâm lý ở cung này quyết định trực tiếp độ sáng suốt khi ra quyết định tài chính lẫn sự ấm êm trong đời sống vợ chồng.`,
    ];
  }

  // Remaining palaces: huynh_de, tu_tuc, thien_di, no_boc, phu_mau
  return [
    `- **Biểu hiện trọng tâm (${ctx.extendedRoles.primaryRole}):** ${activeMajorNames.length ? `${boldList(activeMajorNames, 2)} (${ctx.majorStars.map((m) => m.brightnessLabel).join(' · ')})` : 'Thế Vô Chính Diệu'} tạo nên sắc thái thực tế là ${primaryArch ? `${primaryArch.strength}, đồng thời lưu ý ${primaryArch.caution}` : 'phụ thuộc rõ nét vào cách chọn môi trường và đối tượng tương tác'}.`,
    `- **Liên kết theo vai trò mở rộng:** ${ctx.extendedRoles.secondaryRoles.join('; ')}. Các tín hiệu từ ${boldList([...ctx.auxiliaryGroups.auspiciousAndRescue.slice(0, 3), ...ctx.auxiliaryGroups.maleficAndChallenging.slice(0, 3)], 6)} cho thấy nên ưu tiên minh bạch cam kết, giữ ranh giới lành mạnh và chủ động phối hợp đúng người.`,
    `- **Gợi ý ứng dụng năm ${analytics.targetYear}:** ${ctx.annualStarsAtPalace.length > 0 ? `Năm nay cung này được kích hoạt bởi ${boldList(ctx.annualStarsAtPalace, 5)}, rất đáng chủ động rà soát kế hoạch gắn với mảng ${ctx.palaceName.toLowerCase()}.` : `Năm nay mảng ${ctx.palaceName.toLowerCase()} vận hành khá ổn định, thích hợp củng cố nền tảng lâu dài.`}`,
  ];
}

/* ============================================================================
   MODE 2: 4-COMPONENT ANNUAL PILLAR INTERPRETATION (4 TRỤ CỘT VẬN HẠN NĂM)
============================================================================ */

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
      ...s.majorStars.map(stripBrightnessTag),
      ...s.auspiciousStars.map(stripBrightnessTag),
      ...s.maleficStars.map(stripBrightnessTag),
      ...s.annualStars.map(stripBrightnessTag),
    ]),
    ...pack.relevantDoubleStars.map((d) => d.pairName),
  ];

  const mitigationList = collectMitigationAdvice(
    allDomainStars,
    primarySnap.palaceName,
    domainRagType,
    pack.relevantDoubleStars.map((d) => d.pairName),
  );

  const eventLines = buildAnnualEventScenarios(chart, analytics, pack);
  const { brightSpot, doActions, tabooActions } = buildAnnualAdviceAndTaboos(
    pack,
    mitigationList,
  );

  return [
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
}

function buildAnnualEventScenarios(
  _chart: ZiWeiChart,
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
    const phuTheMajors =
      phuTheCtx.majorStars.map((m) => `**${m.name}** (${m.brightnessLabel})`).join(', ') ||
      '**Vô Chính Diệu**';
    const hasKhongKiep = phuTheCtx.auxiliaryGroups.maleficAndChallenging.some((s) =>
      /Địa Không|Địa Kiếp/.test(s),
    );
    const hasCoQua = phuTheCtx.auxiliaryGroups.maleficAndChallenging.some((s) =>
      /Cô Thần|Quả Tú/.test(s),
    );

    return [
      `Bối cảnh năm **${pack.targetYear} (${pack.yearPillarLabel})** tác động đồng thời từ ngoại cảnh (trục **Phu Thê – Nô Bộc – Tử Tức** có ${pack.relevantDoubleStars.slice(0, 3).map((r) => `**${r.pairName}**`).join(', ') || 'các sao lưu luân chuyển'}) và nội tâm cá nhân tại **Cung Mệnh** (${menhCtx.majorStars.map((m) => `**${m.name}**`).join(', ') || '**Vô Chính Diệu**'}) cùng **Phúc Đức**.`,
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

  // family (Gia đạo & Điền trạch)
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
  return `${header}\n\n---\n\n${sections.join('\n\n---\n\n')}`;
}

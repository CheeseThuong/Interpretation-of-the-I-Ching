/**
 * Synchronized Deterministic Deep Interpretation Synthesizer (All 12 Palaces + Full-Chart Synthesis + Annual Pillars).
 *
 * Upgraded to the "Đọc là hiểu ngay" 5-Part Architecture powered by the 6-layer ZiWei Nam Phái KB
 * (`src/lib/ziwei/kb/`) & Strict 4-Region Scope Isolation (`ownStars`, `tamPhuongStars`, `flankingStars`, `nhiHopStars`):
 *
 * - Mode 1 (`buildDeepPalaceFallbackMarkdown`): 5-Part Deep Palace Reading tailored for ALL 12 Palaces:
 *   1. Tóm tắt nhanh — Cung [Tên] đang nói điều gì về bạn? (3–4 câu đời thường, nổi bật An Thân, 1 điểm sáng + 1 lưu ý)
 *   2. Giải mã chi tiết từng sao trong cung [Tên] (Trục chính + 1 gạch đầu dòng riêng cho TỪNG Cát/Phúc tinh & TỪNG Sát/Bại tinh bản cung + Trọng tâm đời thực 12 cung chuyên biệt)
 *   3. Sức ảnh hưởng từ các cung chiếu về & Đại Cách Cục (Tam Hợp – Xung Chiếu rõ `(từ cung X)`, Giáp Cung, Nhị Hợp rõ `(Nhị Hợp tại cung Y)`, Cách cục strictly in scope)
 *   4. Diễn biến năm [Năm] & Mạch Phi Tinh Tứ Hóa (Sao lưu + Song Tinh đúng scope + Phi Tinh tự nhiên không lặp mẫu câu)
 *   5. Cách ứng xử & Chế hóa thực tế (Sao cứu giải từ `coreScopeStars` rõ nguồn cung + 3–4 hành động đúng lĩnh vực, gắn rõ sao/tổ hợp/mũi tên hóa giải)
 *
 * - Mode 2 (`buildFullChartSynthesisFallbackMarkdown`): 5-Block Cohesive Full-Chart Synthesis
 *   including 4 Annual Pillars (Sự nghiệp – Tài chính – Tình cảm – Gia đạo) & 3–5 concrete priorities.
 *
 * - Mode 3 (`buildAnnualPillarFallbackMarkdown`): 4-Component Annual Pillar Interpretation.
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
  formatScopedStarWithOrigin,
  stripBrightnessFromStarLabel,
  type ScopedStarRef,
} from './formattingAndAllowlist.js';
import {
  detectPalaceFormations,
  getAnnualStarInPalaceMeaning,
  getAuxiliaryStarInPalaceMeaning,
  getChangShengPalaceMatrixEntry,
  getDoubleStarInPalaceMeaning,
  getMajorStarInPalaceInterpretation,
  getSevereStarRiskRecord,
  getVcdInPalaceInterpretation,
  type DetectedPalaceFormation,
} from './kb/index.js';
import {
  computeFoundationProfile,
  computePalaceConnections,
  computeTuanTrietAnalysis,
} from './foundationEngine.js';
import {
  evaluatePalaceSevereRisk,
  evaluateSevereRisks,
  evaluateTransitDanger,
  RISK_LEVEL_LABELS_VI,
  type PalaceRiskAssessment,
} from './riskEngine.js';
import { scoreOverallChart } from './scoringEngine.js';
import {
  buildPalaceThreeEraSummary,
  buildThreeEraTimeline,
} from './threeEraTimeline.js';
import { describeZodiacChangShengSynergy } from './palaceLayers.js';
import type { PalaceData, PalaceKey, ZiWeiChart } from './types.js';

const MAJOR_CAREER_PROFILES: Record<string, string[]> = {
  'Tử Vi': ['quản trị doanh nghiệp', 'điều hành tổ chức', 'hoạch định chiến lược', 'quản lý công'],
  'Thiên Cơ': ['công nghệ thông tin', 'phân tích dữ liệu', 'tham mưu chiến lược', 'kỹ thuật thiết kế', 'giáo dục'],
  'Thái Dương': ['đối ngoại', 'truyền thông', 'giáo dục', 'quản lý công', 'dịch vụ cộng đồng'],
  'Vũ Khúc': ['tài chính – ngân hàng', 'kiểm toán', 'kỹ thuật sản xuất', 'quản trị vận hành', 'xây dựng'],
  'Thiên Đồng': ['dịch vụ nhân văn', 'văn hóa – sáng tạo nội dung', 'ẩm thực – du lịch', 'chăm sóc khách hàng', 'giáo dục'],
  'Liêm Trinh': ['pháp chế – tuân thủ', 'kiểm soát nội bộ', 'quản trị dự án áp lực cao', 'kỹ thuật chính xác', 'nghệ thuật biểu đạt'],
  'Thiên Phủ': ['ngân hàng', 'quản lý tài sản', 'hậu cần – chuỗi cung ứng', 'hành chính quản trị', 'bất động sản'],
  'Thái Âm': ['tài chính dài hạn', 'bất động sản', 'nghiên cứu', 'nghệ thuật – thiết kế', 'y dược – chăm sóc sức khỏe'],
  'Tham Lang': ['kinh doanh – thương mại', 'ngoại giao – truyền thông', 'giải trí – sáng tạo', 'phát triển thị trường'],
  'Cự Môn': ['luật – pháp lý', 'nghiên cứu chuyên sâu', 'giảng dạy', 'tư vấn chiến lược', 'truyền thông'],
  'Thiên Tướng': ['quản lý điều phối', 'ngoại giao', 'nhân sự – đối tác chiến lược', 'tư vấn doanh nghiệp', 'dịch vụ chuyên nghiệp'],
  'Thiên Lương': ['y tế – dược phẩm', 'giáo dục – cố vấn', 'giám sát – thanh tra', 'công tác xã hội', 'nghiên cứu'],
  'Thất Sát': ['kỹ thuật thực chiến', 'điều hành dự án khai phá', 'vận hành kỷ luật cao', 'kinh doanh mũi nhọn', 'kỹ nghệ chuyên sâu'],
  'Phá Quân': ['tái cấu trúc doanh nghiệp', 'công nghệ đổi mới', 'sản xuất – xây dựng', 'phát triển sản phẩm mới', 'thương mại'],
};

/**
 * Candid intrinsic shadows / blind spots for ALL 14 Major Stars & key Auspicious Stars
 * (strictly free of cross-star mentions so Strict Scope Isolation stays 100% intact).
 */
const AUSPICIOUS_STAR_CANDID_SHADOWS: Readonly<Record<string, string>> = {
  'Tử Vi': 'dễ độc đoán, sĩ diện cao, thích giữ vai bề trên và khó tiếp thu góp ý thẳng khi đắc thế',
  'Thiên Cơ': 'dễ tính toán quá nhiều, đứng núi này trông núi nọ và dễ thiếu kiên trì bám một mục tiêu dài hạn',
  'Thái Dương': 'dễ ôm đồm gánh vác vì danh tiếng/cả nể, thích thể hiện và tự vắt kiệt sức vì lo chuyện bao đồng',
  'Vũ Khúc': 'dễ cứng nhắc, thực dụng quá mức, đặt tiền bạc và nguyên tắc lên trên cảm xúc khiến quan hệ khô khan',
  'Thiên Đồng': 'dễ ham hưởng thụ, chậm quyết đoán khi gặp khủng hoảng và ngại va chạm trực diện cần thiết',
  'Liêm Trinh': 'dễ cực đoan yêu ghét, cố chấp nguyên tắc cá nhân và dễ rước thị phi khi tự tin thái quá',
  'Thiên Phủ': 'dễ bảo thủ, chậm đổi mới, nặng tâm lý thủ thành và đôi khi tính toán quá chặt chẽ',
  'Thái Âm': 'dễ đa cảm, suy nghĩ vòng vo, thụ động giấu áp lực trong lòng và chậm cắt lỗ khi cần dứt khoát',
  'Tham Lang': 'dễ tham nhiều mục tiêu cùng lúc, dễ bị cám dỗ vật chất hoặc cảm xúc chi phối nếu thiếu ranh giới',
  'Cự Môn': 'dễ đa nghi, hay tranh luận thắng thua bằng lời nói và dễ chuốc oán từ phát ngôn sắc bén',
  'Thiên Tướng': 'dễ cả nể, quá lệ thuộc uy tín hình thức bên ngoài và dễ bị liên lụy vì bao đồng đứng ra bảo lãnh',
  'Thiên Lương': 'dễ nguyên tắc cứng nhắc, thích dạy đời và hay ôm rắc rối giải quyết hộ người khác rồi tự chuốc mệt',
  'Thất Sát': 'dễ độc hành cực đoan, thiếu kiên nhẫn với người chậm hơn và ra quyết định mạo hiểm ít đường lui',
  'Phá Quân': 'dễ đập bỏ cái cũ quá vội trước khi nền mới kịp vững, chi tiêu hoặc đầu tư cảm tính theo hứng',
  'Lộc Tồn': 'dễ giữ chặt quá mức, dè dặt cô lập và luôn chịu áp lực cạnh tranh, dòm ngó xung quanh',
  'Tả Phụ': 'dễ ôm việc phụ giúp người khác quá đà hoặc bị cuốn vào thị phi phe nhóm',
  'Hữu Bật': 'dễ phân tán tập trung vì nhiều mối quan hệ song song nếu thiếu ranh giới minh bạch',
  'Văn Xương': 'dễ sa vào lý thuyết sách vở, cầu toàn hình thức và tranh cãi câu chữ nhỏ nhặt',
  'Văn Khúc': 'dễ nặng cảm tính nghệ sĩ, cả tin theo lời nói ngọt và thiếu kỷ luật con số thực tế',
  'Thiên Khôi': 'dễ tự tôn cao, quen được nâng đỡ nên dễ chới với khi rơi vào hoàn cảnh không ai chống lưng',
  'Thiên Việt': 'dễ ỷ lại vào duyên may hoặc sự trợ giúp bên ngoài mà chậm rèn nội lực độc lập',
  'Đào Hoa': 'dễ vướng rắc rối tình cảm ngoài luồng, hao tiền và sứt mẻ uy tín nếu thiếu ranh giới nghiêm ngặt',
  'Hồng Loan': 'dễ bị cảm xúc lứa đôi chi phối lý trí hoặc chi tiêu nhiều cho hình thức, giao tế cảm tính',
  'Hóa Lộc': 'dễ lạc quan chủ quan quá mức, chi tiêu phóng khoáng thiếu quỹ phòng thủ khi vận đảo chiều',
  'Hóa Quyền': 'dễ kiểm soát áp đặt, hiếu thắng và tự tạo đối thủ vì muốn nắm quyền quyết định mọi việc',
  'Hóa Khoa': 'dễ quá giữ thể diện, ngại đối mặt trực diện sự thật xấu và trì hoãn quyết định đau đớn cần thiết',
};

function normalizeClauseForDedup(raw: string): string {
  return raw
    .replace(/\*\*|\*|`|_/g, '')
    .replace(/^[-*•>\d.)\s]+/, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function tokenizeForDedup(norm: string): Set<string> {
  return new Set(norm.split(/\s+/).filter((w) => w.length >= 2));
}

function clauseTokenSimilarity(
  a: string,
  tokA: Set<string>,
  b: string,
  tokB: Set<string>,
): number {
  if (a === b) return 1;
  if (a.length >= 72 && b.length >= 72 && (a.includes(b) || b.includes(a))) return 0.96;
  if (tokA.size === 0 || tokB.size === 0) return 0;
  let inter = 0;
  const [smaller, larger] = tokA.size <= tokB.size ? [tokA, tokB] : [tokB, tokA];
  for (const w of smaller) if (larger.has(w)) inter++;
  return inter / Math.max(tokA.size, tokB.size);
}

/**
 * Deterministic Deduplication Pass (Stage 2.2):
 * Guarantees zero verbatim copy-paste warning/thesis paragraphs (>= 72 chars) repeat >= 2 times
 * across Sections 1–6 while preserving all Markdown headings, per-star breakdowns, and axis lines.
 */
export function deduplicateNarrativeMarkdown(markdown: string): string {
  const lines = markdown.split('\n');
  const seenClauses: Array<{ norm: string; tokens: Set<string> }> = [];
  const out: string[] = [];
  let inStarBreakdownSubsection = false;

  const isDuplicateClause = (norm: string, tokens: Set<string>): boolean => {
    if (norm.length < 72) return false;
    for (const prev of seenClauses) {
      if (clauseTokenSimilarity(norm, tokens, prev.norm, prev.tokens) >= 0.9) return true;
    }
    return false;
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || /^#{1,6}\s/.test(trimmed) || /^\*Lưu ý:/.test(trimmed)) {
      if (/^###\s+(?:Sát tinh|Cát tinh|Phụ tinh|Trục chính)/.test(trimmed)) {
        inStarBreakdownSubsection = true;
      } else if (/^#{2,3}\s/.test(trimmed)) {
        inStarBreakdownSubsection = false;
      }
      out.push(line);
      continue;
    }

    // Protect per-star dedicated bullets in Part 2 and 6-axis overview bullets from ever being dropped
    const isProtectedStarBullet = inStarBreakdownSubsection && /^- \*\*[^*]+:\*\*/.test(trimmed);
    const isProtectedAxisBullet = /^- \*\*Cụm [^*]+:\*\*/.test(trimmed);
    if (isProtectedStarBullet || isProtectedAxisBullet) {
      out.push(line);
      continue;
    }

    const prefixMatch = line.match(/^(\s*(?:[-*•>]\s+|\d+\.\s+)?(?:\*\*[^*]+:\*\*\s*)?)(.*)$/);
    const prefix = prefixMatch ? prefixMatch[1] : '';
    const body = prefixMatch ? prefixMatch[2].trim() : trimmed;
    const normBody = normalizeClauseForDedup(body);
    const bodyTokens = normBody.length >= 72 ? tokenizeForDedup(normBody) : new Set<string>();

    if (normBody.length >= 72 && isDuplicateClause(normBody, bodyTokens)) {
      continue;
    }

    const sentences = body.split(/(?<=[.!?])\s+(?=[A-ZĐÂÊÔƠƯ*\[])/);
    const keptSentences: string[] = [];
    for (const sent of sentences) {
      const normSent = normalizeClauseForDedup(sent);
      const sentTokens = normSent.length >= 72 ? tokenizeForDedup(normSent) : new Set<string>();
      if (normSent.length >= 72 && isDuplicateClause(normSent, sentTokens)) {
        continue;
      }
      keptSentences.push(sent);
      if (normSent.length >= 72) {
        seenClauses.push({ norm: normSent, tokens: sentTokens });
      }
    }

    if (keptSentences.length === 0) continue;
    const rebuiltBody = keptSentences.join(' ').trim();
    if (!rebuiltBody) continue;
    if (normBody.length >= 72 && sentences.length === 1) {
      seenClauses.push({ norm: normBody, tokens: bodyTokens });
    }
    out.push(`${prefix}${rebuiltBody}`);
  }

  return out
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function ensureAnalytics(chart: ZiWeiChart): ZiWeiDeepAnalytics {
  return chart.deepAnalytics ?? computeZiWeiDeepAnalytics(chart);
}

function boldList(items: string[], max = 99): string {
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
    return `thế **Vô Chính Diệu** (Mượn từ **${ctx.relations.xungChieu.palaceName} – ${ctx.relations.xungChieu.branch}**: ${borrowed})`;
  }
  return 'thế **Vô Chính Diệu** (linh hoạt theo môi trường Tam Phương Tứ Chính)';
}

/**
 * Infers suitable career clusters strictly from `coreScopeStars` (`ownStars ∪ tamPhuongStars`).
 * NEVER accepts `flankingStars` or `nhiHopStars` — guaranteeing 0 cross-palace career leakage!
 */
function inferCareersFromCoreScope(coreScopeStars: string[]): string[] {
  const set = new Set(coreScopeStars);
  const out: string[] = [];

  // Armed forces / security ONLY when Thiên Hình + (Cô Thần | Quả Tú) + martial major genuinely exist in core scope!
  if (
    set.has('Thiên Hình') &&
    (set.has('Quả Tú') || set.has('Cô Thần')) &&
    (set.has('Thất Sát') || set.has('Vũ Khúc') || set.has('Liêm Trinh'))
  ) {
    out.push(
      'kỹ thuật chính xác',
      'tài chính – kiểm toán',
      'pháp luật – pháp chế',
      'y tế chuyên khoa',
      'an ninh – kiểm soát kỷ luật',
    );
  }
  if (set.has('Thiên Mã') && set.has('Thiên Tướng') && (set.has('Địa Không') || set.has('Địa Kiếp'))) {
    out.push(
      'kinh doanh phát triển thị trường',
      'ngoại giao – đối ngoại',
      'công nghệ thông tin',
      'quản lý dự án năng động hay di chuyển',
    );
  }
  for (const name of coreScopeStars) {
    const careers = MAJOR_CAREER_PROFILES[name];
    if (careers) out.push(...careers);
  }
  if (set.has('Văn Xương') || set.has('Văn Khúc') || set.has('Hóa Khoa')) {
    out.push('nghiên cứu – học thuật', 'đào tạo – tư vấn chuyên môn');
  }
  if (set.has('Thiên Mã')) {
    out.push('thương mại liên vùng – logistics');
  }
  if (set.has('Thiên Trù')) {
    out.push('ẩm thực – dịch vụ F&B – hậu cần');
  }
  if (set.has('Thiên Y')) {
    out.push('y dược – dinh dưỡng – chăm sóc sức khỏe');
  }
  return [...new Set(out)].slice(0, 6);
}

function hasStarInList(list: string[], name: string): boolean {
  return list.some((s) => stripBrightnessFromStarLabel(s) === name);
}

function formatScopedOriginList(refs: ScopedStarRef[], max = 99): string {
  return refs
    .slice(0, max)
    .map((r) => formatScopedStarWithOrigin(r, true))
    .join(', ');
}

function findScopedStar(refs: ScopedStarRef[], name: string): ScopedStarRef | undefined {
  return refs.find((r) => r.name === name);
}

/* ============================================================================
   PART 1 HELPER: TAILORED QUICK SUMMARY (ZERO SHARED BOILERPLATE ACROSS 12 PALACES)
============================================================================ */

const SIX_MALEFIC_SET = new Set<string>([
  'Kình Dương',
  'Đà La',
  'Địa Không',
  'Địa Kiếp',
  'Hỏa Tinh',
  'Linh Tinh',
]);

function resolveVcdStateForPalace(palaceKey: PalaceKey, ctx: PalaceExtendedContext) {
  const projectedMajors = [
    ...ctx.relations.tamHop[0].majorStars,
    ...ctx.relations.tamHop[1].majorStars,
    ...ctx.relations.xungChieu.majorStars,
  ];
  const hasBrightSun = projectedMajors.some((s) => /^Thái Dương\s*\((?:M|V|Đ)\)/.test(s));
  const hasBrightMoon = projectedMajors.some((s) => /^Thái Âm\s*\((?:M|V|Đ)\)/.test(s));
  const ownSixMalefics = ctx.scope.ownStars.filter(
    (s) => s.layer === 'natal' && SIX_MALEFIC_SET.has(s.name),
  );
  const hasSoloMalefic =
    ownSixMalefics.length > 0 && ctx.auxiliaryGroups.auspiciousAndRescue.length <= 2;

  return getVcdInPalaceInterpretation({
    palaceKey,
    hasTuanOrTriet: ctx.hasTuan || ctx.hasTriet,
    hasBrightNhatNguyet: hasBrightSun && hasBrightMoon,
    hasSoloMalefic,
  });
}

function buildPalaceQuickSummary(
  palaceKey: PalaceKey,
  ctx: PalaceExtendedContext,
  formations: DetectedPalaceFormation[],
  flight: PalaceFlyingStars,
  palaceRisk: PalaceRiskAssessment,
): string[] {
  const activeMajorLabel = formatPalaceActiveMajors(ctx);
  const firstMajor = ctx.majorStars[0];
  const firstMajorKb = firstMajor
    ? getMajorStarInPalaceInterpretation(firstMajor.name, palaceKey, firstMajor.brightness)
    : null;

  const vcdKb = ctx.isVoChinhDieu ? resolveVcdStateForPalace(palaceKey, ctx) : null;
  const isSevere = palaceRisk.riskLevel === 'critical' || palaceRisk.riskLevel === 'high';

  const palaceSubjectOpening: Record<PalaceKey, string> = {
    menh: `Cung **Mệnh** (${ctx.stem} ${ctx.branch}, hành **${ctx.element}**) khắc họa cốt cách bẩm sinh, lối tư duy gốc và cách bạn đối diện thử thách cuộc đời`,
    phu_mau: `Cung **Phụ Mẫu** (${ctx.stem} ${ctx.branch}, hành **${ctx.element}**) phản ánh nếp giáo dưỡng từ cha mẹ, cách tương tác với cấp trên và sự chuẩn mực trong hồ sơ giấy tờ pháp lý`,
    phuc_duc: `Cung **Phúc Đức** (${ctx.stem} ${ctx.branch}, hành **${ctx.element}**) soi chiếu chiều sâu đời sống tinh thần, sức bền nội tâm, gia phong dòng họ và nguồn hậu thuẫn ngầm cho tiền bạc lẫn hôn nhân`,
    dien_trach: `Cung **Điền Trạch** (${ctx.stem} ${ctx.branch}, hành **${ctx.element}**) nói về duyên nhà cửa, khả năng tích lũy bất động sản và bầu không khí ấm êm trong mái ấm gia đình`,
    quan_loc: `Cung **Quan Lộc** (${ctx.stem} ${ctx.branch}, hành **${ctx.element}**) cho thấy con đường sự nghiệp, phong cách hành nghề, sở trường chuyên môn và cơ chế thăng tiến của bạn`,
    no_boc: `Cung **Nô Bộc** (${ctx.stem} ${ctx.branch}, hành **${ctx.element}**) phác họa chân dung bạn bè, đồng nghiệp, cấp dưới, tệp khách hàng và mức độ an toàn khi hợp tác`,
    thien_di: `Cung **Thiên Di** (${ctx.stem} ${ctx.branch}, hành **${ctx.element}**) thể hiện ấn tượng của bạn khi bước ra xã hội, mức độ hợp đi xa lập nghiệp và lực nâng đỡ gửi ngược về Mệnh`,
    tat_ach: `Cung **Tật Ách** (${ctx.stem} ${ctx.branch}, hành **${ctx.element}**) phản ánh nền tảng thể trạng, nhóm cơ quan cần lưu ý dưỡng sinh và những áp lực tâm lý kín đáo ít bộc lộ ra ngoài`,
    tai_bach: `Cung **Tài Bạch** (${ctx.stem} ${ctx.branch}, hành **${ctx.element}**) làm rõ cách bạn tạo ra dòng tiền, thói quen chi tiêu, năng lực giữ tiền và mức độ an toàn trước rủi ro tài chính`,
    tu_tuc: `Cung **Tử Tức** (${ctx.stem} ${ctx.branch}, hành **${ctx.element}**) vừa nói về duyên gắn kết và cách nuôi dạy con cái, vừa soi chiếu giao tế cảm xúc thứ cấp cùng các thương vụ hợp tác góp vốn`,
    phu_the: `Cung **Phu Thê** (${ctx.stem} ${ctx.branch}, hành **${ctx.element}**) khắc họa hình tượng người phối ngẫu, cơ duyên gặp gỡ, độ hòa hợp với tính cách bản mệnh và nhịp sống hôn nhân`,
    huynh_de: `Cung **Huynh Đệ** (${ctx.stem} ${ctx.branch}, hành **${ctx.element}**) phản ánh tình cảm với anh chị em – đồng đội ngang hàng, đồng thời là **Điền Tài chi khố** đo lượng tiền mặt thực giữ được`,
  };

  const coreEssenceSentence = firstMajorKb
    ? `Với ${activeMajorLabel}, bức tranh nổi bật nhất ở đây là: ${firstMajorKb.brightnessNuance}`
    : vcdKb
      ? `Ở ${activeMajorLabel}, đặc trưng cốt lõi của cung này là: ${vcdKb.text}`
      : `Với ${activeMajorLabel}, cung này mang sắc thái cân bằng tùy nhịp vận hành của các sao phụ trợ.`;

  // Pick brightest highlight / mitigation reality
  const topCatForm = formations.find((f) => f.polarity === 'cat' && !f.isBroken);
  const topRescue = ctx.scope.rescueStarsDetailed[0];
  let brightestPoint: string;
  if (isSevere && palaceRisk.unmitigatedDanger) {
    brightestPoint = `**Thực tế lực cứu giải rất yếu:** Chưa có cát tinh hay phúc tinh đủ mạnh tọa thủ để tự triệt tiêu hung cách gốc tại cung này — mức độ an toàn phụ thuộc hoàn toàn vào kỷ luật phòng thủ chủ động, không thể trông chờ may mắn hay cát hóa tự nhiên.`;
  } else if (isSevere && !palaceRisk.unmitigatedDanger) {
    brightestPoint = `**Cơ chế cứu giải thực tế ("Hung trung hữu cứu"):** Có lực phúc tinh hỗ trợ giúp giảm bớt biên độ sát thương, nhưng rủi ro nền vẫn tồn tại và sẽ bùng phát nếu chủ quan khi gặp hạn xấu.`;
  } else if (topCatForm) {
    brightestPoint = `Hội cách **${topCatForm.name}** (${topCatForm.starsWithSource.join(', ')}): ${topCatForm.adaptedExplanation}`;
  } else if (topRescue) {
    const resKb = getAuxiliaryStarInPalaceMeaning(topRescue.name, palaceKey);
    brightestPoint = `Có ${formatScopedStarWithOrigin(topRescue, true)} nâng đỡ (${resKb.record?.shortRole || 'cát tinh trợ lực'}), giúp gia tăng độ sáng suốt khi xử lý việc khó.`;
  } else if (ctx.hasTuan || ctx.hasTriet) {
    brightestPoint = `Có **${ctx.hasTuan && ctx.hasTriet ? 'Tuần – Triệt' : ctx.hasTuan ? 'Tuần' : 'Triệt'}** điều tiết giúp sàng lọc bớt xung phá sát tinh và rèn sự chín chắn theo thời gian.`;
  } else {
    brightestPoint = `Nền đất **${ctx.trangSinhStage.name}** cùng dòng **Phi Hóa Lộc** (${flight.locTo.starName}) sang cung **${flight.locTo.targetPalaceName}** mở ra điểm tựa nhất định.`;
  }

  // Candid blind-spot / watchout for NON-severe palaces (EVEN Đại Cát palaces MUST expose intrinsic blind spots!)
  const topPressure = ctx.scope.pressureStarsDetailed[0];
  const brokenForm = formations.find((f) => f.polarity === 'hung' || f.isBroken);
  const majorBlindSpot = firstMajor ? AUSPICIOUS_STAR_CANDID_SHADOWS[firstMajor.name] : undefined;
  let nonSevereWatchout: string;
  if (topPressure) {
    const prKb = getAuxiliaryStarInPalaceMeaning(topPressure.name, palaceKey);
    const extraShadow = majorBlindSpot ? ` Đồng thời mặt trái cố hữu của **${firstMajor!.name}** là ${majorBlindSpot}.` : '';
    nonSevereWatchout = `Cần nhìn thẳng sức cản từ ${formatScopedStarWithOrigin(topPressure, true)} (${prKb.record?.shortRole || 'sao gây áp lực'}), dễ tạo va chạm hoặc hao tổn nếu chủ quan.${extraShadow}`;
  } else if (brokenForm && brokenForm.breakReasons.length > 0) {
    nonSevereWatchout = `${brokenForm.breakReasons[0]}${majorBlindSpot ? ` Ngoài ra, mặt trái cố hữu của **${firstMajor!.name}** là ${majorBlindSpot}.` : ''}`;
  } else if (majorBlindSpot) {
    nonSevereWatchout = `Dù cục diện tương đối sáng, mặt trái cố hữu của **${firstMajor!.name}** vẫn là ${majorBlindSpot}; đồng thời chú ý điểm nén **Phi Hóa Kỵ (${flight.kyTo.starName})** đổ sang cung **${flight.kyTo.targetPalaceName}** (${flight.kyTo.targetBranch}).`;
  } else {
    nonSevereWatchout = `Không nên chủ quan khi thấy ít sát tinh: cần kiểm soát điểm nén **Phi Hóa Kỵ (${flight.kyTo.starName})** hướng về cung **${flight.kyTo.targetPalaceName}** (${flight.kyTo.targetBranch}) và tránh quyết định cảm tính.`;
  }

  const lines: string[] = [];

  // NO SILVER-LINING LEAD: High & Critical palaces open immediately with candid risk alert (stated ONCE cleanly; defensive protocols live in Section 6 without copy-paste!)
  if (isSevere) {
    lines.push(
      `> **CẢNH BÁO RỦI RO NGHIÊM TRỌNG — ${RISK_LEVEL_LABELS_VI[palaceRisk.riskLevel].toUpperCase()} (${palaceRisk.unmitigatedDanger ? 'CHƯA CÓ CỨU GIẢI ĐỦ MẠNH' : 'HUNG TRUNG HỮU CỨU'}):** ${palaceRisk.candidHeadlineVi}`,
      '',
    );
    for (const finding of palaceRisk.findings) {
      lines.push(`- **Nguy cơ ${finding.categoryLabelVi}:** ${finding.detailVi}`);
    }
    lines.push(`- **Đánh giá lực cứu giải:** ${palaceRisk.mitigationNoteVi}`);
    lines.push(
      `- **Nguyên tắc nhìn nhận rủi ro:** Chỉ ra tổ hợp hung hiểm trước là để chủ động né họa, chuẩn bị phương án phòng thủ thực tế (chi tiết hành động ở Mục 6) và giảm thiểu tối đa thiệt hại — tuyệt đối không xem nhẹ hay tô hồng sát tinh.`,
    );
    lines.push('');
  }

  if (ctx.isBodyPalace && ctx.bodyPalaceFocus) {
    lines.push(
      `> **Trọng tâm Hậu vận (An Thân) — ${ctx.bodyPalaceFocus.headline}:** ${ctx.bodyPalaceFocus.midLifeShift} ${ctx.bodyPalaceFocus.strategicMeaning}`,
      '',
    );
  }
  lines.push(`${palaceSubjectOpening[palaceKey]}. ${coreEssenceSentence}`);
  lines.push('');
  if (isSevere) {
    lines.push(`- **Điểm cứu giải / nâng đỡ thực tế:** ${brightestPoint}`);
  } else {
    lines.push(`- **Điểm sáng nổi bật:** ${brightestPoint}`);
    lines.push(`- **Mặt trái & cạm bẫy cố hữu (không tô hồng):** ${nonSevereWatchout}`);
  }

  return lines;
}

/* ============================================================================
   PART 2 HELPER: PER-STAR EXPLANATION FOR 100% OF RESIDENT STARS + CÁT–HUNG INTERACTION
============================================================================ */

function buildCatHungInteractionBlock(
  palace: PalaceData,
  ctx: PalaceExtendedContext,
  palaceRisk: PalaceRiskAssessment,
): string[] {
  const lines: string[] = ['', `### Tương tác Cát – Hung thực tế & Lực cứu giải tại cung ${ctx.palaceName}`];

  const ownGood = ctx.scope.rescueStarsDetailed.filter((r) => r.region === 'own');
  const projGood = ctx.scope.rescueStarsDetailed.filter((r) => r.region !== 'own');
  const ownBad = ctx.scope.pressureStarsDetailed.filter((r) => r.region === 'own');
  const projBad = ctx.scope.pressureStarsDetailed.filter((r) => r.region !== 'own');

  const brightMajors = ctx.majorStars.filter((m) => m.brightness === 'M' || m.brightness === 'V' || m.brightness === 'Đ');
  const hamMajors = ctx.majorStars.filter((m) => m.brightness === 'H');

  const liftingParts: string[] = [];
  if (brightMajors.length > 0) {
    liftingParts.push(`chính tinh sáng ${brightMajors.map((m) => `**${m.name} (${m.brightness})**`).join(', ')}`);
  }
  if (ownGood.length > 0) {
    liftingParts.push(`cát/phúc tinh bản cung ${formatScopedOriginList(ownGood)}`);
  }
  if (projGood.length > 0) {
    liftingParts.push(`cát tinh chiếu trợ ${formatScopedOriginList(projGood)}`);
  }
  lines.push(
    `- **Lực kéo lên thực tế (Cát khí):** ${liftingParts.length > 0 ? liftingParts.join('; ') : 'Rất mỏng — hầu như không có chính tinh sáng hoặc đại cát tinh chống lưng trực tiếp'}.`,
  );

  const breakingParts: string[] = [];
  if (hamMajors.length > 0) {
    breakingParts.push(`chính tinh hãm địa ${hamMajors.map((m) => `**${m.name} (H)**`).join(', ')}`);
  }
  if (ownBad.length > 0) {
    breakingParts.push(`sát/bại tinh bản cung ${formatScopedOriginList(ownBad)}`);
  }
  if (projBad.length > 0) {
    breakingParts.push(`sát/bại tinh chiếu phá ${formatScopedOriginList(projBad)}`);
  }

  // Detect concrete star-vs-star destruction strictly within core scope
  const coreNames = new Set<string>([
    ...ctx.scope.ownStars.map((s) => s.name),
    ...ctx.scope.tamPhuongStars.filter((s) => s.layer === 'natal').map((s) => s.name),
  ]);
  const clashes: string[] = [];
  if ((coreNames.has('Địa Không') || coreNames.has('Địa Kiếp')) && (coreNames.has('Lộc Tồn') || coreNames.has('Thiên Phủ') || coreNames.has('Hóa Lộc'))) {
    const victims = ['Lộc Tồn', 'Thiên Phủ', 'Hóa Lộc'].filter((n) => coreNames.has(n));
    clashes.push(`lực phá tán của không – kiếp đánh trực diện vào kho lộc (${victims.join(', ')}), làm nguồn tài sản khó tụ bền`);
  }
  if (coreNames.has('Hóa Kỵ') && (coreNames.has('Thái Dương') || coreNames.has('Thái Âm') || coreNames.has('Văn Xương') || coreNames.has('Văn Khúc') || coreNames.has('Cự Môn'))) {
    const targets = ['Thái Dương', 'Thái Âm', 'Văn Xương', 'Văn Khúc', 'Cự Môn'].filter((n) => coreNames.has(n));
    clashes.push(`**Hóa Kỵ** làm đục mờ và kéo giảm chất lượng cát hóa của ${targets.map((t) => `**${t}**`).join(', ')}`);
  }
  if ((coreNames.has('Kình Dương') || coreNames.has('Đà La') || coreNames.has('Thiên Hình') || coreNames.has('Bạch Hổ')) && liftingParts.length > 0) {
    const blades = ['Kình Dương', 'Đà La', 'Thiên Hình', 'Bạch Hổ'].filter((n) => coreNames.has(n));
    clashes.push(`khí hình sát (${blades.map((b) => `**${b}**`).join(', ')}) cắt phá trực tiếp độ êm của cát khí, buộc thành quả phải trả giá bằng va chạm hoặc căng thẳng lớn`);
  }

  lines.push(
    `- **Lực kéo xuống & phá cách thực tế (Hung khí):** ${breakingParts.length > 0 ? breakingParts.join('; ') : 'Không có sát tinh mạnh đánh phá trực diện'}${clashes.length > 0 ? `. *Cơ chế phá sao tốt:* ${clashes.join('; ')}.` : '.'}`,
  );

  // Blunt rescue verdict
  let verdict: string;
  if (palaceRisk.riskLevel === 'critical' && palaceRisk.unmitigatedDanger) {
    verdict = `**Bất lực không cứu nổi bằng sao sẵn có:** Các cát tinh lẻ tẻ (nếu có) hoàn toàn không đủ lực triệt tiêu hung cách nặng tại **${ctx.palaceName}** — chỉ có kỷ luật phòng thủ chủ động mới giảm được thiệt hại.`;
  } else if (palaceRisk.riskLevel === 'high' && !palaceRisk.unmitigatedDanger) {
    verdict = `**Có lực cứu giải ("Hung trung hữu cứu") nhưng không được phép chủ quan:** Phúc tinh giúp chặn bớt kịch bản xấu nhất, song vẫn bị tổn hao nặng khi gặp đại/tiểu hạn kích hoạt.`;
  } else if (palaceRisk.riskLevel === 'high' && palaceRisk.unmitigatedDanger) {
    verdict = `**Lực cứu giải thiếu hụt rõ rệt:** Hung khí áp đảo cát khí trong trục cung — dễ xảy ra tổn thất thật nếu hành xử nóng vội hoặc thiếu ranh giới phòng ngừa.`;
  } else if (palaceRisk.riskLevel === 'moderate') {
    verdict = `**Cát – Hung giằng co ngang sức:** Sao tốt chỉ đỡ được một phần; nếu thiếu kỷ luật, các sao xấu và mặt trái của chính tinh vẫn gây trục trặc rõ rệt.`;
  } else {
    verdict = `**Cát khí chiếm ưu thế nhưng KHÔNG miễn nhiễm cạm bẫy:** Ít sát tinh phá cách, song các điểm yếu cố hữu của bản thân cát tinh (chủ quan, bảo thủ, sĩ diện hoặc thiếu ranh giới) vẫn có thể tự tạo rắc rối nếu xem nhẹ.`;
  }
  lines.push(`- **Kết luận lực cứu giải:** ${verdict}`);

  void palace;
  return lines;
}

function buildPerStarResidentBreakdown(
  palaceKey: PalaceKey,
  palace: PalaceData,
  ctx: PalaceExtendedContext,
  analytics: ZiWeiDeepAnalytics,
  elemDyn: ZiWeiDeepAnalytics['palaceElementDynamics'][PalaceKey],
  palaceRisk: PalaceRiskAssessment,
): string[] {
  const lines: string[] = [];
  const lm = palace.layeredMeta;
  const isSevere = palaceRisk.riskLevel === 'critical' || palaceRisk.riskLevel === 'high';

  // 2.1 Trục chính, Ngũ hành, Nhóm đất 12 Con Giáp & Vòng Trường Sinh
  lines.push(`### Trục chính, Ngũ hành & Nội lực`);
  if (ctx.majorStars.length > 0) {
    for (const m of ctx.majorStars) {
      const mKb = getMajorStarInPalaceInterpretation(m.name, palaceKey, m.brightness);
      const tuHoaTags = [
        m.tuHoaNatal ? `**${m.tuHoaNatal}** (bản mệnh)` : '',
        m.tuHoaDecade ? `**${m.tuHoaDecade}** (Đại Hạn)` : '',
        m.tuHoaAnnual ? `**Lưu ${m.tuHoaAnnual}** (năm ${analytics.targetYear})` : '',
      ].filter(Boolean);
      const severeRec = m.brightness === 'H' ? getSevereStarRiskRecord(m.name) : null;
      const candidShadow = AUSPICIOUS_STAR_CANDID_SHADOWS[m.name];
      const bodyText = severeRec
        ? `**Trạng thái Hãm địa (rủi ro nặng):** ${severeRec.severeShadowAndRisk}${mKb ? ` *Biểu hiện tại cung ${ctx.palaceName}:* ${mKb.watchout}` : ''}`
        : mKb
          ? `${mKb.fullText} *Mặt trái & cạm bẫy cố hữu:* ${candidShadow ? `${candidShadow}; ` : ''}${mKb.watchout}`
          : `Định hình trục khí chất chủ đạo của cung **${ctx.palaceName}**${candidShadow ? ` (*Mặt trái cố hữu:* ${candidShadow})` : ''}.`;
      lines.push(
        `- **${m.name}** (**${m.brightnessLabel}**, hành **${m.element}**${tuHoaTags.length ? `, gắn ${tuHoaTags.join(', ')}` : ''}): ${bodyText}`,
      );
    }
  } else {
    const borrowedStr =
      ctx.borrowedMajorStars.length > 0
        ? ctx.borrowedMajorStars
            .map((b) => `**${b.name}** (${b.brightnessLabel} tại đối cung ${b.fromPalaceName} – ${b.fromBranch})`)
            .join(' và ')
        : 'bộ sao từ đối cung';
    const vcdKb = resolveVcdStateForPalace(palaceKey, ctx);
    lines.push(
      `- **Vô Chính Diệu** (Mượn từ **${ctx.relations.xungChieu.palaceName} – ${ctx.relations.xungChieu.branch}**: ${borrowedStr}): ${vcdKb.text}`,
    );
  }

  // Tuần / Triệt contextualized via STAR_IN_PALACE_KB
  if (ctx.hasTuan || ctx.hasTriet) {
    const ttNames = [ctx.hasTuan ? 'Tuần' : '', ctx.hasTriet ? 'Triệt' : ''].filter(Boolean);
    const ttMeanings = ttNames
      .map((n) => getAuxiliaryStarInPalaceMeaning(n, palaceKey).meaning)
      .filter(Boolean)
      .join(' ');
    lines.push(`- **${ttNames.join(' & ')} án ngữ bản cung:** ${ttMeanings || ctx.tuanTrietNote}`);
  }

  // Ngũ hành Địa Chi cung (covers ALL star/malefic element dynamics without silent dropping)
  if (elemDyn.conflictMediations.length > 0) {
    for (const med of elemDyn.conflictMediations) {
      lines.push(
        `- **Ngũ hành Địa Chi (${ctx.stem} ${ctx.branch} · hành ${ctx.element}) — ${med.mechanismLabel}:** ${med.explanationVi}`,
      );
    }
  } else if (elemDyn.maleficSupportFlags.length > 0) {
    for (const mf of elemDyn.maleficSupportFlags) {
      lines.push(
        `- **Ngũ hành Địa Chi (${ctx.stem} ${ctx.branch} · hành ${ctx.element}) — ${mf.label}:** ${mf.explanationVi}`,
      );
    }
  } else {
    lines.push(`- **Ngũ hành Địa Chi (${ctx.stem} ${ctx.branch} · hành ${ctx.element}):** ${elemDyn.summaryVi}`);
  }

  // Tương tác Nhóm đất 12 Con Giáp × Đất Vòng Trường Sinh (without repeating changShengCell.detailedMeaning from Section 1!)
  const zodiacCsSynergy = describeZodiacChangShengSynergy(
    palaceKey,
    palace.branch,
    lm.changShengStage.name,
  );
  lines.push(
    `- **Nhóm đất Con Giáp (${lm.zodiacLabel} · ${lm.branchGroupLabel}) × Đất ${ctx.trangSinhStage.name} (Vòng Trường Sinh — ${lm.changShengStage.energyGroup}):** ${zodiacCsSynergy}${ctx.trangSinhStage.contrastWarning ? ` *Lưu ý nội lực:* ${ctx.trangSinhStage.contrastWarning}` : ''}`,
  );

  // Track EVERY rendered resident star name so 100.0% of palace.stars are guaranteed analyzed
  const coveredResidentNames = new Set<string>(ctx.majorStars.map((m) => m.name));

  // 2.2 100% Sát tinh & Bại tinh bản cung
  const badResidentLabels = Array.from(
    new Map(
      ctx.auxiliaryGroups.maleficAndChallenging.map((raw) => [
        stripBrightnessFromStarLabel(raw),
        raw,
      ]),
    ).entries(),
  );

  const buildMaleficLines = (): string[] => {
    const out: string[] = ['', `### Sát tinh & Bại tinh bản cung (${badResidentLabels.length} sao)`];
    if (badResidentLabels.length === 0) {
      out.push(
        `- Bản cung không có Sát tinh hay Bại tinh tọa thủ trực tiếp; tuy nhiên vẫn cần đề phòng lực chiếu từ Tam Phương Tứ Chính và mặt trái cố hữu của các sao sáng bản cung.`,
      );
    } else {
      for (const [cleanName, rawLabel] of badResidentLabels) {
        coveredResidentNames.add(cleanName);
        const kb = getAuxiliaryStarInPalaceMeaning(cleanName, palaceKey);
        const severeRec = getSevereStarRiskRecord(cleanName);
        const isHamLabel = /\(H\)/.test(rawLabel);
        if (severeRec && (isSevere || isHamLabel || palaceRisk.severeResidentMalefics.some((m) => m.name === cleanName))) {
          out.push(
            `- **${rawLabel}:** *Mặt tàn phá & rủi ro thực tế:* ${severeRec.severeShadowAndRisk}${kb.meaning ? ` *Biểu hiện tại ${ctx.palaceName}:* ${kb.meaning}` : ''}`,
          );
        } else if (severeRec) {
          out.push(
            `- **${rawLabel}:** ${kb.meaning || severeRec.severeShadowAndRisk} *Nguy cơ bùng phát khi gặp hạn xấu:* ${severeRec.severeShadowAndRisk}`,
          );
        } else {
          const explain =
            kb.meaning ||
            `Tạo áp lực ma sát và rủi ro thực tế trong phương diện **${ctx.palaceName}**, không nên xem nhẹ.`;
          out.push(`- **${rawLabel}:** ${explain}`);
        }
      }
    }
    return out;
  };

  // 2.3 100% Cát tinh, Phúc tinh & Đào hoa / Dịch chuyển bản cung (with candid shadows!)
  const goodResidentLabels = Array.from(
    new Map(
      [
        ...ctx.auxiliaryGroups.auspiciousAndRescue,
        ...ctx.auxiliaryGroups.romanceAndMobility.filter(
          (s) => stripBrightnessFromStarLabel(s) !== 'Thiên Riêu',
        ),
      ].map((raw) => [stripBrightnessFromStarLabel(raw), raw]),
    ).entries(),
  );

  const buildAuspiciousLines = (): string[] => {
    const out: string[] = ['', `### Cát tinh, Phúc tinh & Sao hỗ trợ bản cung (${goodResidentLabels.length} sao)`];
    if (goodResidentLabels.length === 0) {
      out.push(
        isSevere
          ? `- Bản cung **không có Cát tinh hay Phúc thiện tinh mạnh tọa thủ trực tiếp** để giảm xóc cho cụm sát tinh đang đóng tại đây; lực cứu giải phụ thuộc hoàn toàn vào Tam Phương Tứ Chính (nếu có).`
          : `- Bản cung không có Cát tinh hay Phúc tinh đứng trực tiếp nên chủ yếu mượn lực nâng đỡ từ Tam Phương Tứ Chính (xem mục 4 bên dưới).`,
      );
    } else {
      for (const [cleanName, rawLabel] of goodResidentLabels) {
        coveredResidentNames.add(cleanName);
        const kb = getAuxiliaryStarInPalaceMeaning(cleanName, palaceKey);
        const shadow = AUSPICIOUS_STAR_CANDID_SHADOWS[cleanName];
        const explain =
          kb.meaning ||
          `Bổ trợ sắc thái tích cực và tăng thêm thuận lợi thực tế cho phương diện **${ctx.palaceName}**.`;
        out.push(
          `- **${rawLabel}:** ${explain}${shadow ? ` *Mặt trái cần tránh:* ${shadow}.` : ''}`,
        );
      }
    }
    return out;
  };

  // 2.4 Sweep 100% any remaining natal resident stars (Vòng Thái Tuế, Bác Sĩ, trung tính tinh...) lazily AFTER 2.2 & 2.3 populate coveredResidentNames
  const buildRemainingLines = (): string[] => {
    const remainingResidentStars = palace.stars.filter(
      (s) =>
        s.temporalLayer === 'natal' &&
        s.category !== 'chinh_tinh' &&
        s.category !== 'trang_sinh' &&
        !coveredResidentNames.has(s.name),
    );
    if (remainingResidentStars.length === 0) return [];
    const out: string[] = ['', `### Phụ tinh bổ trợ khác tại bản cung (${remainingResidentStars.length} sao)`];
    for (const s of remainingResidentStars) {
      if (coveredResidentNames.has(s.name)) continue;
      coveredResidentNames.add(s.name);
      const rawLabel = s.brightness ? `${s.name} (${s.brightness})` : s.name;
      const kb = getAuxiliaryStarInPalaceMeaning(s.name, palaceKey);
      const explain =
        kb.meaning ||
        `Sao **${s.name}** bổ trợ sắc thái phụ cho cung **${ctx.palaceName}** (${s.nature === 'hung' ? 'tạo thêm độ ma sát nhẹ cần lưu tâm khi gặp hạn xấu' : s.nature === 'cat' ? 'góp phần điều hòa hoàn cảnh và tăng độ thuận lợi thực tế' : 'bổ sung sắc thái trung tính theo bối cảnh vận hạn'}).`;
      out.push(`- **${rawLabel}:** ${explain}`);
    }
    return out;
  };

  if (isSevere) {
    lines.push(...buildMaleficLines(), ...buildAuspiciousLines(), ...buildRemainingLines());
  } else {
    lines.push(...buildAuspiciousLines(), ...buildMaleficLines(), ...buildRemainingLines());
  }

  return lines;
}

/* ============================================================================
   PART 3 HELPER: 4-REGION PROJECTION IMPACT & SCOPED CLASSICAL FORMATIONS
============================================================================ */

function buildProjectionAndFormationsBlock(
  palaceKey: PalaceKey,
  ctx: PalaceExtendedContext,
  formations: DetectedPalaceFormation[],
): string[] {
  const [tr1, tr2] = ctx.relations.tamHop;
  const opp = ctx.relations.xungChieu;
  const nhi = ctx.relations.nhiHop;
  const [gp1, gp2] = ctx.relations.giapCung;

  const lines: string[] = [];

  // Highlight 2–4 strongest cross-palace impacts from Tam Hợp & Xung Chiếu (EVERY star cites sourcePalace!)
  const projectedMajors = ctx.scope.tamPhuongStars.filter(
    (r) =>
      r.layer === 'natal' &&
      Object.prototype.hasOwnProperty.call(MAJOR_CAREER_PROFILES, r.name),
  );
  const projectedRescue = ctx.scope.rescueStarsDetailed.filter((r) => r.region !== 'own');
  const projectedPressure = ctx.scope.pressureStarsDetailed.filter((r) => r.region !== 'own');

  lines.push(
    `- **Tam Hợp chiếu về (2 cung):** Cung **${tr1.palaceName} (${tr1.branch} · ${tr1.element})** (${tr1.majorStars.length ? boldList(tr1.majorStars, 2) : '**Vô Chính Diệu**'}) và cung **${tr2.palaceName} (${tr2.branch} · ${tr2.element})** (${tr2.majorStars.length ? boldList(tr2.majorStars, 2) : '**Vô Chính Diệu**'}).`,
  );
  lines.push(
    `- **Xung Chiếu (Đối cung):** Cung **${opp.palaceName} (${opp.branch} · ${opp.element})** (${opp.majorStars.length ? boldList(opp.majorStars, 2) : '**Vô Chính Diệu**'}) tác động trực diện qua trục đối cung.`,
  );

  // Explicit lifting vs dragging analysis with exact sourcePalace attribution (100% projected stars — zero slicing)
  if (projectedRescue.length > 0) {
    const liftList = formatScopedOriginList(projectedRescue);
    lines.push(
      `- **Lực nâng đỡ từ ngoài chiếu vào (${projectedRescue.length} sao):** Nhóm cát tinh ${liftList} chiếu trợ trực tiếp về cung **${ctx.palaceName}** — mức độ hiệu quả thực tế phụ thuộc vào việc bản cung có bị sát tinh phá cách hay không.`,
    );
  }
  if (projectedPressure.length > 0) {
    const dragList = formatScopedOriginList(projectedPressure);
    lines.push(
      `- **Lực kéo xuống / gây áp lực chiếu vào (${projectedPressure.length} sao):** Nhóm sát – bại tinh ${dragList} tạo sức ép va chạm và rủi ro thực tế từ bối cảnh liên đới vào cung **${ctx.palaceName}**.`,
    );
  } else if (projectedMajors.length > 0) {
    lines.push(
      `- **Trục Chính tinh chiếu trợ:** Các chính tinh ${formatScopedOriginList(projectedMajors)} phối hợp trên trục Tam Phương Tứ Chính, ít gặp sát tinh nặng xung kích trực diện từ bên ngoài.`,
    );
  }

  // Region 3: Giáp cung (ONLY confirmed flanking rules — zero random flanking star leaks!)
  lines.push(
    `- **Giáp Cung (2 cung liền kề):** Nằm giữa **${gp1.palaceName} (${gp1.branch})** và **${gp2.palaceName} (${gp2.branch})**${ctx.relations.giapNotes.length > 0 ? ` — ${ctx.relations.giapNotes.join(' ')}` : ' — không hình thành thế Giáp sát hay Giáp cát cực đoan, không gian kề cận tương đối cân bằng.'}`,
  );

  // Region 4: Nhị Hợp (strictly separated and explicitly labeled)
  const nhiMajors = nhi.majorStars.length > 0 ? boldList(nhi.majorStars) : '**Vô Chính Diệu**';
  lines.push(
    `- **Nhị Hợp (hỗ trợ ngầm tách riêng):** Cung **${nhi.palaceName} (${nhi.branch})** có ${nhiMajors} *(Nhị Hợp tại cung ${nhi.palaceName})* — chỉ đóng vai trò liên đới ngầm về hoàn cảnh, không tính vào lực sát/cát trực tiếp của cung **${ctx.palaceName}**.`,
  );

  // Strictly scoped Classical Formations from `detectPalaceFormations` (100% — zero truncation)
  if (formations.length > 0) {
    lines.push('');
    lines.push(`### Đại Cách Cục & Tổ hợp Sao trong phạm vi cung ${ctx.palaceName}`);
    for (const f of formations) {
      const breakNote =
        f.isBroken && f.breakReasons.length > 0
          ? ` *(Lưu ý giảm cách: ${f.breakReasons.join(' ')})*`
          : '';
      lines.push(
        `- **${f.name}** [${f.starsWithSource.join(', ')}]: ${f.adaptedExplanation}${breakNote}`,
      );
    }
  } else {
    lines.push(
      `- **Cấu trúc tổ hợp:** Cung **${ctx.palaceName}** không rơi vào cách cục cực đoan cố định mà vận hành linh hoạt theo sự phối hợp trực tiếp giữa các sao bản cung và trục Tam Phương Tứ Chính.`,
    );
  }

  // Subtle check so unused param warning never triggers
  void palaceKey;
  return lines;
}

/* ============================================================================
   PART 4 HELPER: ANNUAL SCENARIO (STRICT SCOPE) + NATURAL PHI TINH NARRATIVES
============================================================================ */

function buildPalaceAnnualAndPhiTinhBlock(
  analytics: ZiWeiDeepAnalytics,
  palaceKey: PalaceKey,
  palace: PalaceData,
  ctx: PalaceExtendedContext,
  flight: PalaceFlyingStars,
  palaceDoubleStars: DoubleStarResonance[],
): string[] {
  const year = analytics.targetYear;
  const yearPillar = analytics.annualDomainPacks.career.yearPillarLabel;
  const isLuuThaiTue = analytics.annualDomainPacks.career.luuThaiTuePalaceKey === palaceKey;
  const ann = ctx.annualStarsAtPalace;
  const lm = palace.layeredMeta;
  const lines: string[] = [];

  // 4-Layer Temporal Stacking Summary (Bản Mệnh × Đại Vận × Lưu Niên × Tiểu Vận / Lưu Nguyệt)
  const activeConvergenceTags: string[] = [];
  if (lm.isCurrentMajorPeriod) {
    activeConvergenceTags.push(`**đang là cung Đại Vận 10 năm (${lm.majorPeriodRange} tuổi)**`);
  }
  if (lm.isAnnualNatalPalace) {
    activeConvergenceTags.push(`**đang là cung Lưu Niên ${year} (${lm.annualPalaceName})**`);
  }
  if (lm.isCurrentMinorLimit) {
    activeConvergenceTags.push(`**đồng thời là cung Tiểu Vận năm ${year} (${lm.minorLimitBranch} · ${lm.minorLimitPalaceName})**`);
  }
  if (lm.isSelectedLunarMonth) {
    activeConvergenceTags.push(`**trùng Tháng ${lm.lunarMonthNumber} Âm lịch xem hạn (${lm.lunarMonthStemBranch} · ${lm.monthlyPalaceName})**`);
  }
  const convergenceExplain =
    activeConvergenceTags.length >= 2
      ? ` Do hội tụ đồng thời ${activeConvergenceTags.join(' và ')}, các chủ đề của cung **${ctx.palaceName}** sẽ kích hoạt rất rõ nét trong giai đoạn năm/tháng này.`
      : activeConvergenceTags.length === 1
        ? ` Nhờ có điểm kích hoạt trực tiếp khi ${activeConvergenceTags[0]}, phương diện **${ctx.palaceName}** bước vào nhịp chuyển biến đáng chú ý.`
        : ` Các tầng vận hạn hiện đóng vai trò bổ trợ theo trục **${lm.majorPeriodPalaceName}** và **${lm.annualPalaceName}**, thích hợp chuẩn bị bài bản trước khi bước vào tháng ứng kỳ **Tháng ${lm.lunarMonthNumber} (${lm.lunarMonthStemBranch})**.`;

  lines.push(`### Diễn biến năm ${year} (${yearPillar}) & Chồng cung vận hạn 4 tầng`);
  lines.push(
    `- **Chồng cung 4 tầng tại cung ${ctx.palaceName} (${lm.palaceStemBranch}):** Trong **${lm.activeMajorPeriodName}**, cung này giữ vai trò **${lm.majorPeriodPalaceName}**; năm **${year} (${yearPillar})** đóng vai trò **${lm.annualPalaceName}**; theo Tiểu Vận mang chi **${lm.minorLimitBranch}** (**${lm.minorLimitPalaceName}**${lm.isCurrentMinorLimit ? ` — Cung Tiểu Vận năm ${year}` : ''}); và ứng với **Tháng ${lm.lunarMonthNumber} Âm lịch (${lm.lunarMonthStemBranch} · ${lm.monthlyPalaceName})**.${convergenceExplain}`,
  );

  if (isLuuThaiTue) {
    const lttKb = getAnnualStarInPalaceMeaning('Lưu Thái Tuế', palaceKey);
    lines.push(
      `- **Lưu Thái Tuế** năm ${year} nhập thẳng cung **${ctx.palaceName}**: ${lttKb.meaning}`,
    );
  }

  if (ann.length > 0) {
    const shown = new Set<string>();
    for (const rawAnn of ann) {
      const base = stripBrightnessFromStarLabel(rawAnn);
      if (base === 'Lưu Thái Tuế' && isLuuThaiTue) continue;
      if (shown.has(base)) continue;
      shown.add(base);
      const aKb = getAnnualStarInPalaceMeaning(base, palaceKey);
      if (aKb.meaning) {
        lines.push(`- **${rawAnn}:** ${aKb.meaning}`);
      }
    }
  } else if (!isLuuThaiTue && palaceDoubleStars.length === 0) {
    lines.push(
      `- Năm ${year} (${yearPillar}) không có sao lưu trọng yếu đóng trực tiếp tại cung **${ctx.palaceName}** — phương diện **${ctx.domainLens.lifeFocusAreas[0]}** vận hành êm ả theo nhịp nền **${lm.majorPeriodPalaceName}**, thích hợp củng cố ổn định hơn là xoay chuyển gấp.`,
    );
  }

  if (palaceDoubleStars.length > 0) {
    for (const ds of palaceDoubleStars) {
      const dsKb = getDoubleStarInPalaceMeaning(ds.pairName, palaceKey);
      lines.push(
        `- **Cộng hưởng ${ds.pairName}** (${ds.natalStar} + ${ds.annualStar}, ${ds.matchTypeLabel.toLowerCase()} tại cung **${ds.activatedPalaceName}**): ${dsKb.meaning || ds.practicalMeaning}`,
      );
    }
  }

  // Mạch Phi Tinh Tứ Hóa 2 chiều (phóng đi từ bản cung & nhận vào bản cung)
  lines.push('');
  lines.push(`### Mạch Phi Tinh Tứ Hóa từ Can ${flight.sourceStem} (Cung ${ctx.palaceName}) & Chiều Nhận Vào`);

  const arrows = [flight.locTo, flight.quyenTo, flight.khoaTo, flight.kyTo];
  const groupedTargetKeys = new Set(flight.multiArrowTargets.map((m) => m.targetPalaceKey));
  const singleArrows = arrows.filter((a) => !groupedTargetKeys.has(a.targetPalaceKey));
  const selfArrows = arrows.filter((a) => a.isSelfTransformation);

  for (const multi of flight.multiArrowTargets) {
    const pairTag = multi.arrows.map((a) => `${a.transformation} (${a.starName})`).join(' + ');
    lines.push(
      `- **Mũi tên kép [${pairTag}] → Cung ${multi.targetPalaceName} (${multi.targetBranch}) — *${multi.combinedPatternLabel}*:** ${multi.combinedCausalVi}`,
    );
  }

  for (const a of singleArrows) {
    lines.push(`- ${a.causalSummaryVi}`);
  }

  // Chiều nhận vào (`incomingFlyingStars`): 100% luồng Phi Hóa nhận vào (không cắt bớt)
  const incomingSupport = lm.incomingFlyingStars.filter((x) => x.transformation !== 'Hóa Kỵ');
  const incomingKy = lm.incomingFlyingStars.filter((x) => x.transformation === 'Hóa Kỵ');
  if (lm.incomingFlyingStars.length > 0) {
    const supportStr =
      incomingSupport.length > 0
        ? `Nhận luồng nâng đỡ từ ${incomingSupport
            .map(
              (x) =>
                `**${x.sourcePalace}** (${x.transformation} nhập **${x.star}**${x.isSelf ? ' · Tự Hóa' : x.isOppositeSelf ? ' · xung đối cung' : ''})`,
            )
            .join(', ')}.`
        : '';
    const kyStr =
      incomingKy.length > 0
        ? ` Chịu áp lực **Hóa Kỵ** bay vào từ ${incomingKy
            .map(
              (x) =>
                `**${x.sourcePalace}** (nhập **${x.star}**${x.isSelf ? ' · Tự Hóa Kỵ' : x.isOppositeSelf ? ' · Kỵ xung đối cung' : ''})`,
            )
            .join(', ')} — cần giữ ranh giới tỉnh táo ở đúng các mối liên kết này.`
        : ' Không chịu mũi tên Hóa Kỵ nào từ các cung khác bay nhập trực tiếp.';
    lines.push(`- **Chiều Phi Hóa bay vào cung ${ctx.palaceName}:** ${[supportStr, kyStr.trim()].filter(Boolean).join(' ')}`);
  } else {
    lines.push(
      `- **Chiều Phi Hóa bay vào cung ${ctx.palaceName}:** Không có mũi tên Tứ Hóa nào từ Thiên Can 12 cung bay nhập trực tiếp vào bản cung — phương diện này vận hành khá độc lập theo nội lực vốn có.`,
    );
  }

  const selfIn = selfArrows.filter((s) => s.selfTransformationKind === 'tu_hoa_ban_cung');
  const selfOut = selfArrows.filter((s) => s.selfTransformationKind === 'tu_hoa_xuat_doi_cung');
  if (selfIn.length > 0 || selfOut.length > 0) {
    const selfBits = [
      selfIn.length > 0
        ? `tự biến động tại bản cung (${selfIn.map((s) => `**${s.transformation} – ${s.starName}**`).join(', ')})`
        : '',
      selfOut.length > 0
        ? `phóng thẳng sang đối cung **${ctx.relations.xungChieu.palaceName}** (${selfOut.map((s) => `**${s.transformation} – ${s.starName}**`).join(', ')})`
        : '',
    ].filter(Boolean);
    lines.push(
      `- **Điểm lưu ý Tự Hóa:** Xuất hiện cơ chế ${selfBits.join(' và ')} — nhịp cảm xúc và quyết định dễ đổi nhanh, nên khóa tiêu chuẩn hành động rõ ràng trước khi triển khai.`,
    );
  } else {
    lines.push(
      `- **Đúc kết mạch nhân quả:** Dòng năng lượng thuận nhất từ **${ctx.palaceName}** đang nuôi dưỡng cung **${flight.locTo.targetPalaceName}** (*${flight.locTo.targetExtendedRole}*), còn nút thắt cần giữ ranh giới tỉnh táo nằm ở cung **${flight.kyTo.targetPalaceName}** (*${flight.kyTo.targetExtendedRole}*).`,
    );
  }

  return lines;
}

/* ============================================================================
   PART 5 HELPER: STRICT CORE-SCOPE MITIGATIONS (ZERO CROSS-PALACE LEAKAGE!)
============================================================================ */

function formatScopedMatches(
  coreRefs: ScopedStarRef[],
  candidates: readonly string[],
  max = 2,
): string {
  const hits: ScopedStarRef[] = [];
  for (const c of candidates) {
    const found = findScopedStar(coreRefs, c);
    if (found) hits.push(found);
  }
  return hits
    .slice(0, max)
    .map((r) => formatScopedStarWithOrigin(r, false))
    .join(', ');
}

function buildDomainSpecificMitigations(
  palaceKey: PalaceKey,
  ctx: PalaceExtendedContext,
  flight: PalaceFlyingStars,
  palaceDoubleStars: DoubleStarResonance[],
): string[] {
  const actions: string[] = [];
  // STRICT INVARIANT: ONLY read from `ownStars ∪ tamPhuongStars` (`coreScopeStars`)!
  // NEVER read `flankingStars` (except explicitly confirmed `hasLocTonGiapKinhDa`) or `nhiHopStars`!
  const coreRefs: ScopedStarRef[] = [
    ...ctx.scope.ownStars.filter((r) => r.layer === 'natal'),
    ...ctx.scope.tamPhuongStars.filter((r) => r.layer === 'natal'),
  ];
  const coreSet = new Set(ctx.scope.coreScopeStars);

  const residentAll = [
    ...ctx.majorStars.map((m) => m.name),
    ...ctx.auxiliaryGroups.auspiciousAndRescue.map(stripBrightnessFromStarLabel),
    ...ctx.auxiliaryGroups.maleficAndChallenging.map(stripBrightnessFromStarLabel),
    ...ctx.auxiliaryGroups.romanceAndMobility.map(stripBrightnessFromStarLabel),
  ];

  const hasLocTonGiapKinhDa =
    hasStarInList(residentAll, 'Lộc Tồn') &&
    ctx.relations.giapNotes.some((n) => /Kình Dương – Đà La/.test(n));

  const khongKiepStr = formatScopedMatches(coreRefs, ['Địa Không', 'Địa Kiếp']);
  const kinhDaStr = formatScopedMatches(coreRefs, ['Kình Dương', 'Đà La']);
  const hoaLinhStr = formatScopedMatches(coreRefs, ['Hỏa Tinh', 'Linh Tinh']);
  const coQuaStr = formatScopedMatches(coreRefs, ['Cô Thần', 'Quả Tú']);
  const bachHoTangStr = formatScopedMatches(coreRefs, ['Bạch Hổ', 'Tang Môn']);
  const khocHuStr = formatScopedMatches(coreRefs, ['Thiên Khốc', 'Thiên Hư']);
  const hinhRef = findScopedStar(coreRefs, 'Thiên Hình');
  const maRef = findScopedStar(coreRefs, 'Thiên Mã');
  const kyRef = findScopedStar(coreRefs, 'Hóa Kỵ');

  const firstMultiArrow = flight.multiArrowTargets[0];
  const kyArrow = flight.kyTo;
  const kyStarParen = coreSet.has(kyArrow.starName) ? ` (${kyArrow.starName})` : '';

  const pickCorePressure = (priorityList: readonly string[], max = 2): string =>
    formatScopedMatches(coreRefs, priorityList, max);

  switch (palaceKey) {
    case 'menh': {
      if (ctx.isVoChinhDieu) {
        actions.push(
          `**Chế hóa thế Vô Chính Diệu${ctx.hasTuan || ctx.hasTriet ? ` đắc ${ctx.hasTuan ? 'Tuần' : 'Triệt'}` : ''}:** Chủ động chọn môi trường sống văn minh, người dẫn dắt bản lĩnh và nhóm đồng hành đáng tin để tiếp thu năng lượng tích cực thay vì để hoàn cảnh cuốn đi.`,
        );
      }
      const mFire = [khongKiepStr, hoaLinhStr].filter(Boolean).join(', ');
      if (mFire) {
        actions.push(
          `**Tiết chế xung động từ ${mFire}:** Áp dụng nguyên tắc tạm dừng 24 giờ trước mọi quyết định bước ngoặt, tách cảm hứng bộc phát khỏi đánh giá lý trí.`,
        );
      }
      if (ctx.trangSinhStage.contrastWarning) {
        actions.push(
          `**Cân bằng vỏ ngoài – nội lực ở đất ${ctx.trangSinhStage.name}:** Chia khối làm việc tập trung xen kẽ lịch nghỉ phục hồi cố định, tránh tự ôm gánh nặng đến kiệt sức.`,
        );
      }
      const mSharp = [kinhDaStr, hinhRef ? formatScopedStarWithOrigin(hinhRef, false) : '']
        .filter(Boolean)
        .join(', ');
      if (mSharp) {
        actions.push(
          `**Làm mềm cạnh sắc của ${mSharp}:** Dành sự thẳng thắn và nguyên tắc chặt cho tiêu chuẩn chuyên môn, còn trong đối thoại hằng ngày hãy lắng nghe hết ý trước khi phản hồi.`,
        );
      }
      actions.push(
        `**Hóa giải mạch Phi Hóa Kỵ${kyStarParen} → Cung ${kyArrow.targetPalaceName}:** Giảm xu hướng tự tạo áp lực cầu toàn lên phương diện **${kyArrow.targetPalaceName}** bằng các mốc thực tế vừa sức.`,
      );
      break;
    }

    case 'phu_mau': {
      actions.push(
        `**Giữ hòa khí gia đình gốc tại cung Phụ Mẫu (${ctx.branch}):** Chủ động thăm hỏi, chia sẻ định hướng cuộc sống bằng thái độ tôn trọng kinh nghiệm cha mẹ nhưng vẫn giữ ranh giới tự chủ điềm tĩnh.`,
      );
      const pmPressure = pickCorePressure([
        'Kình Dương',
        'Đà La',
        'Thiên Hình',
        'Hỏa Tinh',
        'Linh Tinh',
        'Địa Không',
        'Địa Kiếp',
        'Bạch Hổ',
        'Quan Phù',
        'Hóa Kỵ',
      ]);
      if (pmPressure) {
        actions.push(
          `**Chế hóa áp lực từ ${pmPressure} với cấp trên & hồ sơ văn thư:** Khi làm việc với lãnh đạo hoặc cơ quan chức năng, trình bày bằng văn bản mạch lạc, đối chiếu kỹ từng điều khoản và tránh phản bác gay gắt trước đám đông.`,
        );
      } else {
        actions.push(
          `**Phát huy cung Văn Thư (Phụ Mẫu · đất ${ctx.trangSinhStage.name}):** Lưu trữ khoa học toàn bộ hồ sơ pháp lý, văn bằng, hợp đồng lao động và chủ động học hỏi từ người đi trước có uy tín.`,
        );
      }
      if (firstMultiArrow) {
        actions.push(
          `**Hóa giải mũi tên kép (${firstMultiArrow.transformations.join(' + ')}) sang Cung ${firstMultiArrow.targetPalaceName}:** Tách bạch kỳ vọng từ cha mẹ hoặc cấp trên khỏi áp lực lên phương diện **${firstMultiArrow.targetPalaceName}**.`,
        );
      } else {
        actions.push(
          `**Hóa giải Phi Hóa Kỵ${kyStarParen} → Cung ${kyArrow.targetPalaceName}:** Không để khác biệt quan điểm với gia đình gốc hay cấp trên lan sang gây căng thẳng tại **${kyArrow.targetPalaceName}**.`,
        );
      }
      break;
    }

    case 'phuc_duc': {
      actions.push(
        `**Bồi dưỡng sức bền nội tâm tại đất ${ctx.trangSinhStage.name} (Phúc Đức):** Giữ lịch tĩnh tâm cố định mỗi tuần (đi bộ ngoài trời, đọc sách chiều sâu, tập thở chậm) để nuôi dưỡng độ sáng suốt tinh thần.`,
      );
      const pdSat = pickCorePressure([
        'Địa Không',
        'Địa Kiếp',
        'Thiên Khốc',
        'Thiên Hư',
        'Cô Thần',
        'Quả Tú',
        'Hóa Kỵ',
        'Đà La',
        'Tang Môn',
        'Thiên Không',
      ]);
      if (pdSat) {
        actions.push(
          `**Giải tỏa tâm lý suy tư quá mức do ${pdSat}:** Viết nỗi lo ra giấy để tách rạch ròi việc kiểm soát được và việc ngoài tầm tay, tránh lo nghĩ về đêm làm giảm độ tỉnh táo ở đối cung Tài Bạch và độ ấm tam hợp Phu Thê.`,
        );
      }
      actions.push(
        `**Vun bồi gia phong & phúc ấm dòng họ:** Gìn giữ kết nối ấm áp với người thân, sống ngay thẳng và làm việc thiện thiết thực — đây là nguồn nuôi dưỡng bền nhất cho cả tài vận lẫn hôn nhân.`,
      );
      actions.push(
        `**Điều tiết Phi Hóa Kỵ${kyStarParen} → Cung ${kyArrow.targetPalaceName}:** Tuyệt đối không chốt quyết định quan trọng gắn với **${kyArrow.targetPalaceName}** khi tinh thần đang mệt mỏi hoặc bức bối.`,
      );
      break;
    }

    case 'dien_trach': {
      actions.push(
        `**Chăm chút không gian sống & hòa khí gia đạo (${ctx.stem} ${ctx.branch}, đất ${ctx.trangSinhStage.name}):** Giữ nhà cửa gọn gàng, sáng thoáng, kiểm tra bảo trì điện nước định kỳ và duy trì bữa cơm sum họp giữ ấm mái nhà.`,
      );
      const dtSat = pickCorePressure([
        'Địa Không',
        'Địa Kiếp',
        'Kình Dương',
        'Đà La',
        'Hỏa Tinh',
        'Linh Tinh',
        'Thiên Hình',
        'Đại Hao',
        'Tiểu Hao',
        'Hóa Kỵ',
      ]);
      if (dtSat) {
        actions.push(
          `**Chế hóa biến động chỗ ở từ ${dtSat}:** Trước khi mua bán, đặt cọc thuê dài hạn hay sửa chữa lớn đều phải xác minh đầy đủ sổ đỏ, quy hoạch và lập bảng dự toán trần có khoản dự phòng.`,
        );
      }
      if (maRef) {
        actions.push(
          `**Ứng tượng ${formatScopedStarWithOrigin(maRef, false)} tại trục Điền Trạch:** Chủ động sắp xếp lại công năng nhà ở hoặc chọn chỗ cư trú gần trục giao thông thuận tiện cho lịch làm việc năng động.`,
        );
      }
      actions.push(
        `**Hóa giải Phi Hóa Kỵ${kyStarParen} → Cung ${kyArrow.targetPalaceName}:** Minh bạch phân công việc nhà và chi phí cư trú để chuyện Điền Trạch không tạo áp lực kéo sang **${kyArrow.targetPalaceName}**.`,
      );
      break;
    }

    case 'quan_loc': {
      const qlSharp = pickCorePressure(['Thiên Hình', 'Kình Dương', 'Đà La', 'Bạch Hổ']);
      if (qlSharp) {
        actions.push(
          `**Chuyển hóa tính sắc bén của ${qlSharp} vào năng lực lõi:** Tập trung vào các đầu việc đòi hỏi kỷ luật quy trình, chuẩn hóa chất lượng và báo cáo bằng số liệu đo lường rõ ràng.`,
        );
      }
      const qlFire = pickCorePressure(['Địa Không', 'Địa Kiếp', 'Hỏa Tinh', 'Linh Tinh', 'Phá Toái', 'Hóa Kỵ']);
      if (qlFire) {
        actions.push(
          `**Phòng rủi ro gãy đổ công việc do ${qlFire}:** Tránh đốt cháy giai đoạn hay đánh cược tất tay vào một dự án chưa kiểm chứng; chia nhỏ kế hoạch có ngưỡng dừng lỗ rõ ràng và luôn giữ phương án dự phòng.`,
        );
      }
      if (maRef) {
        actions.push(
          `**Phát huy ${formatScopedStarWithOrigin(maRef, false)} trên trục Quan Lộc:** Chủ động đảm nhận nhiệm vụ công tác, mở rộng thị trường liên vùng hoặc dự án linh hoạt thay vì bó mình vào việc lặp lại đơn điệu.`,
        );
      }
      if (actions.length < 2) {
        actions.push(
          `**Củng cố uy tín chuyên môn tại đất ${ctx.trangSinhStage.name}:** Đầu tư chiều sâu vào năng lực cốt lõi, chuẩn hóa hồ sơ thành tích và phân công phối hợp rõ ràng để thăng tiến bền vững.`,
        );
      }
      actions.push(
        `**Hóa giải Phi Hóa Kỵ${kyStarParen} → Cung ${kyArrow.targetPalaceName}:** Khóa ranh giới lành mạnh giữa giờ công sở và đời sống riêng để áp lực sự nghiệp không tràn sang phương diện **${kyArrow.targetPalaceName}**.`,
      );
      break;
    }

    case 'no_boc': {
      actions.push(
        `**Sàng lọc bạn bè, đồng nghiệp & đối tác (Cung Nô Bộc · ${ctx.branch}):** Ưu tiên hợp tác dài hạn với người giữ chữ tín, minh bạch năng lực thay vì cả nể theo cảm tình quen biết.`,
      );
      const nbSat = pickCorePressure([
        'Hóa Kỵ',
        'Địa Không',
        'Địa Kiếp',
        'Kình Dương',
        'Đà La',
        'Thiên Hình',
        'Thiên Thương',
        'Phục Binh',
        'Kiếp Sát',
      ]);
      if (nbSat) {
        actions.push(
          `**Phòng rủi ro tín nhiệm do ${nbSat}:** Mọi thỏa thuận cộng tác, giao việc cho cấp dưới hoặc làm ăn với khách hàng đều lập văn bản rõ phạm vi trách nhiệm và mốc nghiệm thu; tuyệt đối không đứng tên bảo lãnh hộ.`,
        );
      }
      actions.push(
        `**Bảo vệ đối cung Huynh Đệ (kho tiền mặt) khi giao tế:** Tách bạch ngân sách xã giao bạn bè với quỹ tích lũy cá nhân để tình bạn bền lâu mà tài chính vẫn vững.`,
      );
      actions.push(
        `**Hóa giải Phi Hóa Kỵ${kyStarParen} → Cung ${kyArrow.targetPalaceName}:** Kiểm soát chặt cam kết và kỳ vọng với đối tác để chuyện Nô Bộc không gây xáo trộn sang **${kyArrow.targetPalaceName}**.`,
      );
      break;
    }

    case 'thien_di': {
      if (ctx.isVoChinhDieu && (ctx.hasTuan || ctx.hasTriet)) {
        actions.push(
          `**Phát huy thế Vô Chính Diệu đắc ${ctx.hasTuan && ctx.hasTriet ? 'Tuần – Triệt' : ctx.hasTuan ? 'Tuần' : 'Triệt'} khi ra xã hội:** Giữ thói quen quan sát kỹ thời thế trước khi phát biểu giúp bạn chọn đúng môi trường đối ngoại tốt và tránh va vấp không đáng có.`,
        );
      }
      if (hasLocTonGiapKinhDa) {
        actions.push(
          `**Chế hóa cách Lộc Tồn giáp Kình Dương – Đà La ở môi trường bên ngoài:** Ra ngoài dễ gặp cơ hội tốt nhưng cũng hay bị dòm ngó, cạnh tranh kẹp hai phía — giữ phong thái khiêm nhường, chia sẻ thành quả công minh và dùng văn bản rõ khi đàm phán sẽ bảo toàn trọn vẹn uy tín.`,
        );
      } else {
        const tdSat = pickCorePressure(['Kình Dương', 'Đà La', 'Địa Không', 'Địa Kiếp', 'Hỏa Tinh', 'Linh Tinh', 'Hóa Kỵ']);
        if (tdSat) {
          actions.push(
            `**Ứng xử điềm tĩnh trước cạnh tranh ngoại cảnh (${tdSat}):** Tìm hiểu kỹ văn hóa địa phương, uy tín đối tác và dự phòng lịch trình trước mỗi chuyến đi xa hay bước chuyển môi trường sống.`,
          );
        }
      }
      if (maRef) {
        actions.push(
          `**Ứng tượng ${formatScopedStarWithOrigin(maRef, false)} trên trục xuất hành:** Chủ động mở rộng giao lưu liên vùng, đi công tác có kế hoạch rõ và kiểm tra kỹ giấy tờ, phương tiện trước mỗi chuyến đi.`,
        );
      }
      if (firstMultiArrow) {
        actions.push(
          `**Hóa giải mũi tên kép (${firstMultiArrow.transformations.join(' + ')}) từ Thiên Di → Cung ${firstMultiArrow.targetPalaceName}:** Không mang áp lực cạnh tranh hay cái tôi đối ngoại từ bên ngoài về gây căng thẳng cho phương diện **${firstMultiArrow.targetPalaceName}**.`,
        );
      } else {
        actions.push(
          `**Hóa giải Phi Hóa Kỵ${kyStarParen} → Cung ${kyArrow.targetPalaceName}:** Tạo khoảng lặng chuyển trạng thái sau giờ giao tế xã hội để áp lực bên ngoài không ảnh hưởng sang **${kyArrow.targetPalaceName}**.`,
        );
      }
      break;
    }

    case 'tat_ach': {
      actions.push(
        `**Dưỡng sinh theo ngũ hành cung ${ctx.element} (tham khảo lối sống, không thay chẩn đoán y khoa):** Lưu tâm chăm sóc ${FIVE_ELEMENT_WELLNESS_FOCUS[ctx.element]} và duy trì khám sức khỏe tổng quát định kỳ hằng năm.`,
      );
      actions.push(
        `**Ổn định nhịp sinh học theo đất ${ctx.trangSinhStage.name}:** Khóa giờ đi ngủ trước 23h, ăn uống đúng bữa và vận động vừa sức 3–4 buổi/tuần (đi bộ nhanh, bơi, giãn cơ) để duy trì sức bền thể chất.`,
      );
      const taPressure = pickCorePressure([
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
        'Bệnh Phù',
        'Thiên Sứ',
        'Hóa Kỵ',
      ]);
      if (taPressure) {
        actions.push(
          `**Giải tỏa áp lực tâm lý kín đáo do ${taPressure}:** Không nén giữ bức bối một mình — duy trì hít thở sâu, viết nhật ký hoặc chia sẻ định kỳ với người thân tin cậy để tránh căng thẳng tích tụ thành mất ngủ, suy nhược.`,
        );
      }
      actions.push(
        `**Ngắt mạch Phi Hóa Kỵ${kyStarParen} → Cung ${kyArrow.targetPalaceName}:** Ngay khi cơ thể báo hiệu mệt mỏi hoặc khó ngủ, hãy chủ động giảm tải lịch trình gắn với **${kyArrow.targetPalaceName}** để ưu tiên hồi phục sức khỏe trước.`,
      );
      break;
    }

    case 'tai_bach': {
      actions.push(
        `**Quản trị dòng tiền & nuôi kho tiền mặt (Tài Bạch – Huynh Đệ):** Trích tự động 20–30% thu nhập ngay khi tiền về sang tài khoản tích lũy tách biệt, xây quỹ dự phòng thanh khoản vững trước khi mở rộng chi tiêu.`,
      );
      const tbSat = pickCorePressure([
        'Địa Không',
        'Địa Kiếp',
        'Kình Dương',
        'Đà La',
        'Đại Hao',
        'Tiểu Hao',
        'Hóa Kỵ',
        'Kiếp Sát',
      ]);
      if (tbSat) {
        actions.push(
          `**Chế hóa biến động dòng tiền do ${tbSat}:** Tránh đầu tư tất tay, vay đòn bẩy quá sức hoặc cho vay tín chấp cảm tính; đặt hạn mức kiểm soát rủi ro và rà soát ngân sách hằng tháng.`,
        );
      }
      actions.push(
        `**Nuôi dưỡng nguồn sinh tài ở đối cung Phúc Đức:** Đầu tư đều đặn vào năng lực chuyên môn lõi và giữ tâm lý tỉnh táo khi ra quyết định tài chính, tránh mua sắm hoặc đầu tư để xả stress.`,
      );
      actions.push(
        `**Hóa giải Phi Hóa Kỵ${kyStarParen} → Cung ${kyArrow.targetPalaceName}:** Lập dự toán trần rõ ràng cho mọi khoản chi liên quan tới **${kyArrow.targetPalaceName}** để giữ cân bằng ngân sách.`,
      );
      break;
    }

    case 'tu_tuc': {
      actions.push(
        `**Gắn kết và đồng hành cùng con cái / thế hệ kế cận (Cung Tử Tức · ${ctx.branch}):** Giữ nguyên tắc giáo dục nhất quán nhưng tôn trọng cá tính tự nhiên của trẻ, ưu tiên làm gương và lắng nghe hơn là áp đặt kỳ vọng.`,
      );
      const ttSat = pickCorePressure([
        'Hóa Kỵ',
        'Địa Không',
        'Địa Kiếp',
        'Kình Dương',
        'Đà La',
        'Thiên Hình',
        'Thiên Riêu',
        'Cô Thần',
        'Quả Tú',
      ]);
      if (ttSat) {
        actions.push(
          `**Kiểm soát rủi ro hùn hạp góp vốn & giao tế thứ cấp do ${ttSat}:** Mọi kế hoạch hợp tác góp vốn phải có hợp đồng cổ đông rõ tỷ lệ, quyền kiểm toán và lối rút vốn; đồng thời giữ ranh giới cảm xúc chuẩn mực trong giao tế bên ngoài.`,
        );
      } else {
        actions.push(
          `**Minh bạch khi hợp tác chung & giao tế xã hội:** Phân tách rõ cảm tình cá nhân với quyền lợi kinh tế trong các dự án hùn hạp để giữ trọn cả lợi ích lẫn mối quan hệ.`,
        );
      }
      actions.push(
        `**Hóa giải Phi Hóa Kỵ${kyStarParen} → Cung ${kyArrow.targetPalaceName}:** Cân bằng thời gian chăm sóc con cái/dự án hợp tác để không gây quá tải dây chuyền sang phương diện **${kyArrow.targetPalaceName}**.`,
      );
      break;
    }

    case 'phu_the': {
      const ptSat = pickCorePressure([
        'Địa Không',
        'Địa Kiếp',
        'Cô Thần',
        'Quả Tú',
        'Thiên Hình',
        'Kình Dương',
        'Đà La',
        'Hỏa Tinh',
        'Linh Tinh',
        'Hóa Kỵ',
        'Bạch Hổ',
        'Thiên Khốc',
        'Thiên Hư',
      ]);
      if (ptSat) {
        actions.push(
          `**Chế hóa ứng tượng ${ptSat} trong tình cảm – hôn nhân:** Không vội vàng cam kết theo cảm xúc bộc phát; ưu tiên tiến tới hôn nhân khi cả hai đã chín chắn, tôn trọng khoảng không gian riêng tư và nói thẳng nhu cầu trong sự ôn hòa thay vì im lặng hoặc kiểm soát nhau.`,
        );
      } else {
        actions.push(
          `**Nuôi dưỡng độ hòa hợp lứa đôi (Cung Phu Thê · ${ctx.branch}):** Giữ thói quen trò chuyện sâu mỗi tuần không điện thoại để cập nhật cảm xúc và lắng nghe kỳ vọng của nhau.`,
        );
      }
      actions.push(
        `**Cân bằng trục Phu Thê ↔ Quan Lộc:** Chủ động để áp lực công sở ở ngoài cánh cửa gia đình, thống nhất phân chia việc nhà và thời gian chất lượng chung thay vì tranh phần đúng – sai.`,
      );
      actions.push(
        `**Hóa giải Phi Hóa Kỵ${kyStarParen} → Cung ${kyArrow.targetPalaceName}:** Chú ý giữ tông giọng mềm mỏng để nhạy cảm trong tình cảm không dồn căng thẳng sang phương diện **${kyArrow.targetPalaceName}**.`,
      );
      break;
    }

    case 'huynh_de': {
      actions.push(
        `**Bảo toàn Điền Tài chi khố (kho tiền mặt & thanh khoản tại đất ${ctx.trangSinhStage.name}):** Giữ riêng một quỹ tiền mặt dự phòng không hòa chung vào chi tiêu sinh hoạt hay đầu tư dài hạn để luôn chủ động thanh khoản.`,
      );
      const hdSat = pickCorePressure([
        'Kình Dương',
        'Đà La',
        'Địa Không',
        'Địa Kiếp',
        'Hỏa Tinh',
        'Linh Tinh',
        'Đại Hao',
        'Tiểu Hao',
        'Hóa Kỵ',
      ]);
      if (hdSat) {
        actions.push(
          `**Giữ hòa khí anh em & đồng đội trước tác động ${hdSat}:** Tôn trọng ranh giới cuộc sống riêng, minh bạch mọi thỏa thuận hỗ trợ tài chính hoặc làm ăn chung để không sứt mẻ tình thân.`,
        );
      } else {
        actions.push(
          `**Phát huy tinh thần tương trợ anh em – đồng đội:** Duy trì sự hỏi thăm chân thành và chia sẻ kinh nghiệm thực tế với anh chị em hoặc cộng sự ngang hàng.`,
        );
      }
      actions.push(
        `**Hóa giải Phi Hóa Kỵ${kyStarParen} → Cung ${kyArrow.targetPalaceName}:** Kiểm soát chặt các khoản chi hỗ trợ đột xuất để áp lực ở cung Huynh Đệ không kéo tụt phương diện **${kyArrow.targetPalaceName}**.`,
      );
      break;
    }
  }

  // Add active Song Tinh mitigation ONLY if relevant to this palace
  if (palaceDoubleStars.length > 0 && actions.length < 4) {
    const topDs = palaceDoubleStars[0];
    const dsKb = getDoubleStarInPalaceMeaning(topDs.pairName, palaceKey);
    actions.push(
      `**Ứng tượng với ${topDs.pairName} năm nay:** ${dsKb.mitigation || topDs.mitigationAdvice}`,
    );
  }

  // Silence unused variable warnings cleanly
  void coQuaStr;
  void bachHoTangStr;
  void khocHuStr;
  void kyRef;

  return actions.slice(0, 4);
}

/* ============================================================================
   PART 2.4 HELPER: 12 MANDATORY SPECIALIZED REAL-LIFE DOMAIN FOCUSES
============================================================================ */

function buildRealLifeDomainFocusBlock(
  analytics: ZiWeiDeepAnalytics,
  palaceKey: PalaceKey,
  ctx: PalaceExtendedContext,
  palaceDoubleStars: DoubleStarResonance[],
  palaceRisk: PalaceRiskAssessment,
): string[] {
  // STRICT INVARIANT: career inference & real-life checks read ONLY from `coreScopeStars`!
  const coreStars = ctx.scope.coreScopeStars;
  const careers = inferCareersFromCoreScope(coreStars);
  const careerStr =
    careers.length > 0
      ? careers.map((c) => `**${c}**`).join(', ')
      : 'các công việc chuyên môn đòi hỏi sự chuẩn mực và bền bỉ';

  const firstMajor = ctx.majorStars[0] ?? ctx.borrowedMajorStars[0];
  const firstMajorKb = firstMajor
    ? getMajorStarInPalaceInterpretation(firstMajor.name, palaceKey, firstMajor.brightness)
    : null;
  const activeMajorLabel = formatPalaceActiveMajors(ctx);
  const isSevere = palaceRisk.riskLevel === 'critical' || palaceRisk.riskLevel === 'high';
  const primaryFinding = palaceRisk.findings[0];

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

  const lines: string[] = ['', `### Trọng tâm đời thực tại cung ${ctx.palaceName}`];

  switch (palaceKey) {
    case 'menh': {
      const innerContrast =
        ctx.trangSinhStage.contrastWarning ||
        `Bên dưới lớp biểu hiện hằng ngày là nhịp nội lực của đất **${ctx.trangSinhStage.name}**: ${ctx.trangSinhStage.meaningVi}`;
      const maleficRiskLine = isSevere
        ? ` Sự tụ hội của ${boldList(ctx.auxiliaryGroups.maleficAndChallenging, 5)} tạo áp lực phá cách và rủi ro thực tế nghiêm trọng${primaryFinding ? ` (${primaryFinding.categoryLabelVi}: ${primaryFinding.headlineVi})` : ''}; tuyệt đối không xem nhẹ như thử thách thông thường.`
        : ctx.auxiliaryGroups.maleficAndChallenging.length > 0
          ? ` Sự góp mặt của ${boldList(ctx.auxiliaryGroups.maleficAndChallenging, 4)} tạo lực cản và áp lực va chạm thực tế rõ rệt, nhắc bạn tránh ôm việc quá tải hoặc phản ứng nóng nảy khi bất đồng.`
          : '';
      lines.push(
        `- **Cốt cách bề ngoài vs Nội tâm bên dưới:** ${activeMajorLabel} tạo nên cốt cách gốc: ${firstMajorKb?.coreInPalace ?? 'tự chủ và nhạy bén với hoàn cảnh.'} ${innerContrast}`,
        `- **Tư duy ra quyết định & sở trường:** ${firstMajorKb ? firstMajorKb.brightnessNuance : 'Điểm mạnh nằm ở khả năng quan sát thời thế linh hoạt và học hỏi nhanh.'} Phối hợp trục Mệnh – Tài – Quan, sở trường nghề nghiệp rõ nhất nằm ở nhóm ngành ${careerStr}.`,
        `- **Điểm yếu chí mạng & rủi ro thực tế:** ${firstMajorKb ? firstMajorKb.watchout : 'Cần tránh chủ quan hoặc hành động thiếu kiểm soát.'}${maleficRiskLine}`,
      );
      break;
    }

    case 'phu_mau': {
      lines.push(
        `- **Tính cách, nếp giáo dưỡng của cha mẹ & khoảng cách thế hệ:** ${firstMajorKb ? firstMajorKb.coreInPalace : `${activeMajorLabel} tạo nên nền giáo dưỡng linh hoạt và sớm hình thành ý thức tự lập.`}`,
        `- **Nền tảng hỗ trợ & tương tác cấp trên / người dẫn dắt:** ${ctx.auxiliaryGroups.auspiciousAndRescue.length > 0 ? `Các cát tinh ${boldList(ctx.auxiliaryGroups.auspiciousAndRescue, 4)} cho thấy bạn dễ nhận được lời khuyên giá trị, uy tín nâng đỡ hoặc sự công nhận từ bậc trưởng bối và lãnh đạo.` : 'Bạn có xu hướng tự chứng minh năng lực bằng kết quả thực tế thay vì trông chờ ưu ái sẵn.'}${ctx.auxiliaryGroups.maleficAndChallenging.length > 0 ? ` Khi gặp áp lực từ ${boldList(ctx.auxiliaryGroups.maleficAndChallenging, 3)}, trao đổi điềm tĩnh với cấp trên sẽ tránh va chạm thế hệ.` : ''}`,
        `- **Lưu ý giấy tờ & văn thư pháp lý:** Vì Phụ Mẫu là cung Văn Thư, hãy luôn kiểm tra đầy đủ hợp đồng, bằng cấp và hồ sơ hành chính trên văn bản rõ ràng trước khi ký kết.`,
      );
      break;
    }

    case 'phuc_duc': {
      lines.push(
        `- **Đời sống tinh thần, tâm an vs suy tư & sức bền nội tâm:** ${firstMajorKb ? firstMajorKb.coreInPalace : `${activeMajorLabel} trên đất **${ctx.trangSinhStage.name}** tạo đời sống nội tâm nhạy bén trước bầu không khí xung quanh.`} ${ctx.trangSinhStage.meaningVi}`,
        `- **Gia phong dòng họ & cách hậu thuẫn Tài Bạch – Phu Thê:** Phúc Đức đối xung trực tiếp **Tài Bạch** (nguồn sinh tài) và tam hợp **Phu Thê** (độ ấm hôn nhân). ${ctx.auxiliaryGroups.maleficAndChallenging.length > 0 ? `Các yếu tố ${boldList(ctx.auxiliaryGroups.maleficAndChallenging, 4)} dễ khơi gợi nỗi trăn trở âm thầm — càng giữ đầu óc nhẹ nhàng, bạn càng ra quyết định tiền bạc sáng suốt và giữ hòa khí lứa đôi bền hơn.` : 'Nền tảng tinh thần vững giúp bạn giữ được độ tỉnh táo trong quản lý tài chính lẫn sự bao dung trong tình cảm.'}`,
      );
      break;
    }

    case 'dien_trach': {
      lines.push(
        `- **Đặc điểm ngôi nhà hợp duyên, khả năng tích sản BĐS & không khí gia đạo:** ${firstMajorKb ? firstMajorKb.coreInPalace : `${activeMajorLabel} cho thấy duyên an cư mang tính linh hoạt theo từng chặng sự nghiệp.`} ${ctx.trangSinhStage.meaningVi}`,
        `#### Nếu đang ở cùng gia đình hoặc thuê nhà ổn định`,
        `- Ưu tiên sắp xếp không gian sống sáng thoáng, gọn gàng, bảo trì định kỳ các hạng mục sinh hoạt và giữ nề nếp trò chuyện ấm áp trong nhà để tạo hậu phương vững cho công việc.`,
        `#### Nếu có kế hoạch mua bán, sửa sang hoặc chuyển chỗ ở`,
        `- Thẩm định kỹ sổ đỏ, quy hoạch và dự toán chi phí phát sinh trước khi đặt cọc; kết hợp rà soát lượng tiền mặt lưu động ở cung **Huynh Đệ** (Điền Tài chi khố) để không căng dòng tiền.`,
      );
      break;
    }

    case 'quan_loc': {
      lines.push(
        `- **Nhóm ngành nghề phù hợp (suy trực tiếp từ sao trục Quan – Mệnh – Tài – Phu):** Với ${activeMajorLabel} và tổ hợp sao trong đúng phạm vi Tam Phương Tứ Chính, nhóm ngành phát huy sở trường tốt nhất là ${careerStr}.`,
        `- **Phong cách làm việc & cơ chế thăng tiến:** ${firstMajorKb ? `${firstMajorKb.coreInPalace} ${firstMajorKb.watchout}` : 'Phong cách làm việc linh hoạt, giỏi thích nghi và tiến xa khi chọn được môi trường chuyên nghiệp.'}`,
        `#### Nếu làm việc trong tổ chức / công sở`,
        `- Thích hợp đảm nhận các đầu việc có thước đo kết quả rõ ràng, dẫn dắt quy trình chuyên môn hoặc vai trò điều phối dự án để ghi điểm uy tín và thăng tiến bền vững.`,
        `#### Nếu tự kinh doanh, làm tự do hoặc điều hành dự án riêng`,
        `- Nên xây dựng thế mạnh dịch vụ lõi rõ nét, chuẩn hóa quy trình bàn giao và phân quyền hợp lý thay vì tự ôm mọi khâu vận hành.`,
      );
      break;
    }

    case 'no_boc': {
      lines.push(
        `- **Chân dung bạn bè, đồng nghiệp, cấp dưới & tệp khách hàng:** ${firstMajorKb ? firstMajorKb.coreInPalace : `${activeMajorLabel} phác họa vòng giao tế đa dạng, phản ánh sát chất lượng môi trường làm việc bạn tham gia.`}`,
        `- **Mức độ hỗ trợ vs rủi ro tín nhiệm & tác động sang đối cung Huynh Đệ:** ${ctx.auxiliaryGroups.auspiciousAndRescue.length > 0 ? `Cát tinh ${boldList(ctx.auxiliaryGroups.auspiciousAndRescue, 4)} giúp bạn dễ kết nối được đồng nghiệp và khách hàng thiện chí.` : 'Mối quan hệ cần thời gian thử thách thực tế mới sàng lọc được người đồng hành bền lâu.'} ${ctx.auxiliaryGroups.maleficAndChallenging.length > 0 ? `Vì có ${boldList(ctx.auxiliaryGroups.maleficAndChallenging, 4)} trong bản cung, cần giữ ranh giới rạch ròi về công nợ và hợp tác để không ảnh hưởng ngược sang kho tiền mặt tại đối cung **Huynh Đệ**.` : 'Môi trường hợp tác nhìn chung ổn định, chỉ cần duy trì sự minh bạch quyền lợi đôi bên.'}`,
      );
      break;
    }

    case 'thien_di': {
      lines.push(
        `- **Ấn tượng khi bước ra xã hội & cách cung này bơm lực về Mệnh:** ${firstMajorKb ? firstMajorKb.coreInPalace : `${activeMajorLabel} tạo phong thái bên ngoài chín chắn, khéo quan sát thời thế trước khi hành động.`} ${hasSongLoc || hasSongMa ? `Năm ${analytics.targetYear} có ${[hasSongLoc ? '**Song Lộc**' : '', hasSongMa ? '**Song Mã**' : ''].filter(Boolean).join(' và ')} kích hoạt càng giúp hình ảnh đối ngoại mở rộng rõ rệt.` : ''}`,
      );
      if (hasLocTonGiapKinhDa) {
        lines.push(
          `- **Thế thực tế Lộc Tồn giáp Kình Dương – Đà La:** Ra ngoài xã hội có **Lộc Tồn** nên dễ gặp cơ hội làm ăn và người quý trọng, nhưng hai bên có Kình – Đà kẹp sát tạo sự cạnh tranh, dòm ngó — giữ thái độ khiêm tốn và văn bản rõ ràng sẽ giữ trọn thành quả.`,
        );
      }
      lines.push(
        `- **Mức độ hợp lập nghiệp xa quê, công tác & đối ngoại:** ${isSevere && primaryFinding ? `Mức độ rủi ro ngoại cảnh đang ở cấp **${RISK_LEVEL_LABELS_VI[palaceRisk.riskLevel]}** (${primaryFinding.categoryLabelVi}): đi xa hay mở rộng quan hệ xã hội phải đặt nguyên tắc an toàn di chuyển và thẩm định đối tác lên hàng đầu.` : ctx.isBodyPalace ? 'Vì **Thân cư Thiên Di**, càng mạnh dạn đi xa, mở rộng địa bàn công tác và va chạm môi trường văn minh thì nửa đời sau càng bứt phá mạnh mẽ.' : 'Chủ động bước ra khỏi vùng quen thuộc, mở rộng đối ngoại có chuẩn bị kỹ sẽ mang lại lực đẩy rất tốt ngược về cung **Mệnh**.'}`,
      );
      break;
    }

    case 'tat_ach': {
      const wellnessFocus = FIVE_ELEMENT_WELLNESS_FOCUS[ctx.element];
      const majorElDiff = ctx.majorStars.map((m) => m.element).filter((el) => el !== ctx.element);
      const extraElNote =
        majorElDiff.length > 0
          ? ` Kết hợp thêm ngũ hành **${majorElDiff[0]}** của chính tinh, bạn cũng nên để ý thêm ${FIVE_ELEMENT_WELLNESS_FOCUS[majorElDiff[0]]}.`
          : '';
      lines.push(
        `- **Thể trạng tổng quan & nhóm hệ cơ quan dễ nhạy cảm (tham khảo dưỡng sinh lối sống, không thay thế chẩn đoán y khoa):** Địa Chi cung thuộc hành **${ctx.element}** trên đất **${ctx.trangSinhStage.name}**, kết hợp ${activeMajorLabel}. Theo dưỡng sinh ngũ hành truyền thống, vùng cần quan tâm sớm là **${wellnessFocus}**.${extraElNote}`,
        `- **Áp lực tâm lý kín đáo & tín hiệu quá tải:** ${firstMajorKb ? firstMajorKb.coreInPalace : 'Cung Tật Ách hé lộ thế giới nội tâm kín đáo ít khi chia sẻ ra ngoài.'} ${ctx.auxiliaryGroups.maleficAndChallenging.length > 0 ? `Sự có mặt của ${boldList(ctx.auxiliaryGroups.maleficAndChallenging)} cảnh báo không được chủ quan trước các dấu hiệu quá tải thể lực, bệnh cấp tính hoặc va chạm thân thể; buộc phải tầm soát định kỳ.` : 'Khả năng hồi phục thể lực tương đối ổn nếu duy trì nhịp sinh hoạt điều độ.'}`,
      );
      break;
    }

    case 'tai_bach': {
      lines.push(
        `- **Nguồn tạo thu nhập chính & năng lực giữ tiền:** ${firstMajorKb ? firstMajorKb.coreInPalace : `${activeMajorLabel} cho thấy dòng tiền đến chủ yếu từ năng lực xoay xở thực tế và uy tín chuyên môn ở tam hợp **Quan Lộc**.`}`,
        `- **Rủi ro thất thoát, mất vốn & liên kết Huynh Đệ – Phúc Đức:** Dòng tiền tại Tài Bạch đi liền với **Huynh Đệ** (kho tiền mặt thực giữ được) và đối cung **Phúc Đức** (sự tỉnh táo khi ra quyết định tiền bạc). ${isSevere ? `Vì cung Tài Bạch đang mang cờ **${RISK_LEVEL_LABELS_VI[palaceRisk.riskLevel]}**, mọi hành vi vay đòn bẩy, đầu cơ nóng hoặc hùn hạp không hợp đồng đều có xác suất gây thủng đáy dòng tiền cực lớn.` : ctx.auxiliaryGroups.maleficAndChallenging.length > 0 ? `Các sao ${boldList(ctx.auxiliaryGroups.maleficAndChallenging)} cảnh báo nguy cơ rò rỉ hoặc hao hụt tài sản nếu đầu cơ, vay đòn bẩy hoặc góp vốn cảm tính; buộc phải khóa trước quỹ dự phòng thanh khoản.` : 'Dù ít sát tinh phá tài trực tiếp, vẫn cần tránh chủ quan chi tiêu mở rộng quá nhanh khi dòng tiền đang thuận.'}`,
      );
      break;
    }

    case 'tu_tuc': {
      lines.push(
        `- **Duyên con cái, tính cách nổi bật & phong cách nuôi dạy gắn kết:** ${firstMajorKb ? firstMajorKb.coreInPalace : `${activeMajorLabel} phản ánh phong cách đồng hành cởi mở, tôn trọng sự phát triển tự nhiên của thế hệ sau (không dự đoán số con hay sinh sản).`}`,
        `- **Hai vai trò mở rộng — Giao tế tình cảm thứ cấp & Hợp tác góp vốn:** Bên cạnh chuyện con cái, Tử Tức còn soi chiếu sức hút giao tế bên ngoài và độ an toàn khi góp vốn làm ăn chung. ${ctx.auxiliaryGroups.maleficAndChallenging.length > 0 ? `Sự hiện diện của ${boldList(ctx.auxiliaryGroups.maleficAndChallenging)} nhắc bạn tuyệt đối minh bạch hợp đồng cổ đông khi hùn hạp và giữ chuẩn mực rõ trong các mối giao tế cảm xúc.` : 'Các kế hoạch hợp tác chung quy mô vừa dễ đi vào quỹ đạo tốt khi tiêu chí minh bạch ngay từ đầu.'}`,
      );
      break;
    }

    case 'phu_the': {
      const menhCtx = analytics.palaceContext.menh;
      const menhToneDesc = menhCtx.isVoChinhDieu
        ? `nền Mệnh hành **${menhCtx.element}** linh hoạt, nhạy với bầu không khí xung quanh`
        : `nền Mệnh hành **${menhCtx.element}** (${menhCtx.isBodyPalace ? 'Thân cư Mệnh, cá tính tự chủ rõ rệt' : 'có chủ kiến và nhịp sống riêng rõ nét'})`;
      lines.push(
        `### (a) Hình tượng, tính cách, nghề nghiệp & phong thái người phối ngẫu`,
        `- **Khí chất & phong thái:** ${firstMajorKb ? firstMajorKb.coreInPalace : `Người phối ngẫu mang sắc thái chủ đạo từ ${activeMajorLabel}, chững chạc và có cá tính riêng rõ nét.`}`,
        `- **Nhóm ngành nghề dễ gặp:** Từ đúng tổ hợp sao trên trục Phu Thê – Quan Lộc – Phúc Đức – Thiên Di, người phối ngẫu thường gắn với các nhóm nghề như ${careerStr}.`,
        `### (b) Cơ duyên gặp gỡ & Diễn biến đời sống hôn nhân`,
        `- **Cơ duyên & độ hòa hợp với Cung Mệnh:** ${isSevere ? `Đặt cạnh ${menhToneDesc}, trục hôn nhân đang mang mức rủi ro **${RISK_LEVEL_LABELS_VI[palaceRisk.riskLevel]}** — rất dễ phát sinh rạn nứt sâu, lạnh nhạt kéo dài hoặc đổ vỡ nếu kết hôn vội vàng hay thiếu ranh giới minh bạch.` : `Dễ bén duyên thông qua môi trường công việc (đối cung **Quan Lộc**) hoặc vòng giao tế – dịch chuyển bên ngoài (tam hợp **Thiên Di – Phúc Đức**). Đặt cạnh ${menhToneDesc}, điểm mấu chốt để hai cá tính ăn khớp là giữ đối thoại thẳng thắn, tôn trọng khác biệt nhịp sống và tránh cái tôi áp đặt lúc mệt mỏi.`}`,
        `#### Nếu đang độc thân`,
        `- Dành đủ thời gian tìm hiểu cách đối phương ứng xử dưới áp lực và sự tương hợp về mục tiêu sống thay vì vội cam kết theo rung động nhất thời; chín chắn trong lựa chọn sẽ giúp giảm thiểu rủi ro đổ vỡ.`,
        `#### Nếu đã có người yêu hoặc đã lập gia đình`,
        `- Tách bạch áp lực công việc (đối cung Quan Lộc) khỏi thời gian dành cho nhau, thống nhất nguyên tắc tài chính – việc nhà minh bạch và tôn trọng khoảng không gian riêng lành mạnh của mỗi người.`,
      );
      break;
    }

    case 'huynh_de': {
      lines.push(
        `- **Quan hệ anh chị em ruột & đồng đội ngang hàng:** ${firstMajorKb ? firstMajorKb.coreInPalace : `${activeMajorLabel} tạo nên cách gắn kết tôn trọng tính độc lập của mỗi người.`}`,
        `- **Vai trò Điền Tài chi khố (Kho tiền mặt & thanh khoản thực tế):** Trong luận giải thực chiến, Huynh Đệ là cung Điền Trạch của Tài Bạch — đo chính xác lượng tiền mặt còn đọng lại sau chi tiêu. ${isSevere ? `Vì kho tiền mặt đang chịu cảnh báo **${RISK_LEVEL_LABELS_VI[palaceRisk.riskLevel]}**, tuyệt đối tránh bảo lãnh nợ hộ anh em/bạn bè hoặc rút cạn quỹ dự phòng cho dự án mạo hiểm.` : `Kết hợp đất **${ctx.trangSinhStage.name}** và đối cung **Nô Bộc**, bạn nên khóa cố định một quỹ thanh khoản dự phòng tách riêng khỏi chi tiêu giao tế để giữ nền tài chính luôn chủ động.`}`,
      );
      break;
    }
  }

  return lines;
}

/* ============================================================================
   MODE 1: 6-STEP DEEP PALACE INTERPRETATION (ALL 12 PALACES — STRICT SCOPE & 100% STARS)
============================================================================ */

export type ZiWeiReadingDetailMode = 'unabridged' | 'summary';

export function buildDeepPalaceFallbackMarkdown(
  chart: ZiWeiChart,
  palaceKey: PalaceKey,
  options?: { detailMode?: ZiWeiReadingDetailMode },
): string {
  const detailMode: ZiWeiReadingDetailMode = options?.detailMode ?? 'unabridged';
  const analytics = ensureAnalytics(chart);
  const palace = chart.palaces.find((p) => p.palaceKey === palaceKey) ?? chart.palaces[0];
  const ctx = analytics.palaceContext[palaceKey];
  const elemDyn = analytics.palaceElementDynamics[palaceKey];
  const flight = analytics.flyingStarsByPalace[palaceKey];
  const formations = detectPalaceFormations(chart, palaceKey);
  const foundation = computeFoundationProfile(chart);
  const tuanTriet = computeTuanTrietAnalysis(chart);
  const connections = computePalaceConnections(chart);
  const palaceThreeEras = buildPalaceThreeEraSummary(chart, palaceKey, analytics.targetYear);
  const palaceRisk = evaluatePalaceSevereRisk(chart, palaceKey);

  const palaceLand = foundation.elementOnLandAnalysis.byPalace[palaceKey];
  const palaceTT = tuanTriet.byPalace[palaceKey];
  const palaceConn = connections[palaceKey];
  const changShengCell = getChangShengPalaceMatrixEntry(
    palace.layeredMeta.changShengStage.name,
    palaceKey,
  );
  const isLaiNhan = foundation.laiNhanPalace.palaceKey === palaceKey;

  // Strictly scope Song Tinh resonances to those touching this palace or its direct core axis
  const palaceDoubleStars = analytics.doubleStarResonances.filter(
    (r) => r.activatedPalaceKey === palaceKey || r.natalPalaceKey === palaceKey,
  );

  // Step 1: Tóm tắt trực diện & Định vị Đất của Cung
  const part1Base = buildPalaceQuickSummary(palaceKey, ctx, formations, flight, palaceRisk);
  const part1Lines: string[] = [
    ...(isLaiNhan
      ? [
          `> **Lai Nhân Cung của toàn lá số (${foundation.laiNhanPalace.categoryLabelVi}):** ${foundation.laiNhanPalace.karmaDynamicsVi}`,
          '',
        ]
      : []),
    ...part1Base,
    `- **Định vị Can Chi, Con Giáp & Bản Mệnh trên Đất cung:** Cung **${ctx.palaceName}** đóng tại **${palaceLand.stemBranch}** (hành **${palaceLand.landElement}** · Con giáp **${palaceLand.zodiacAnimal}** · **${palaceLand.branchGroupLabel}** · hướng ${palaceLand.branchDirection}). So với Bản Mệnh Nạp Âm hành **${chart.banMenh.element}**: **${palaceLand.banMenhVsLandLabel}** — ${palaceLand.banMenhVsLandDetailVi}`,
    `- **Đất Vòng Trường Sinh — ${changShengCell.stage} (${palaceLand.changShengEnergyGroup}) tại cung ${ctx.palaceName}:** ${changShengCell.detailedMeaning}`,
  ];

  // Step 2: Giải mã chi tiết 100% từng sao trong bản cung + Tương tác Cát – Hung
  const part2StarLines = buildPerStarResidentBreakdown(
    palaceKey,
    palace,
    ctx,
    analytics,
    elemDyn,
    palaceRisk,
  );
  const part2DomainLines = buildRealLifeDomainFocusBlock(
    analytics,
    palaceKey,
    ctx,
    palaceDoubleStars,
    palaceRisk,
  );

  // Step 3: Phân tích Tuần – Triệt tại cung
  const part3TuanTrietLines: string[] = [
    `- **Trạng thái Tuần – Triệt:** **${palaceTT.statusLabelVi}** (*${palaceTT.netEffectLabelVi}*).`,
    `- **Nhịp tiền vận – hậu vận:** ${palaceTT.earlyVsLateLifeVi}`,
  ];
  if (palaceTT.directTuan || palaceTT.directTriet) {
    part3TuanTrietLines.push(
      `- **Tác động đặc thù tại cung ${ctx.palaceName}:** ${palaceTT.palaceSpecificNarrativeVi}`,
    );
    for (const inter of palaceTT.starInteractions) {
      part3TuanTrietLines.push(`- **Tương tác với sao bản cung:** ${inter}`);
    }
  }
  if (palaceTT.projectedFromPalaces.length > 0) {
    part3TuanTrietLines.push(
      `- **Ảnh hưởng chiếu từ cung liên đới:** Nhận lực điều tiết gián tiếp từ ${palaceTT.projectedFromPalaces
        .map(
          (src) =>
            `**${src.palaceName}** (${src.stemBranch} · ${src.relationLabel}, có **${src.hasTuan && src.hasTriet ? 'Tuần – Triệt' : src.hasTuan ? 'Tuần' : 'Triệt'}**)`,
        )
        .join(', ')}.`,
    );
  }

  // Step 4: Kết hợp Tam Phương Tứ Chính, Giáp Cung, Nhị Hợp, Lục Hại, Tương tác Cát – Hung & Đại Cách Cục
  const part4ConnectionsBase = buildProjectionAndFormationsBlock(palaceKey, ctx, formations);
  const part4CatHung = buildCatHungInteractionBlock(palace, ctx, palaceRisk);
  const part4Lines: string[] = [...part4ConnectionsBase, ...part4CatHung];
  if (palaceConn.flankingPatterns.length > 0) {
    part4Lines.push(
      `- **Bộ Giáp Cung đặc thù:** ${palaceConn.flankingPatterns
        .map((fp) => `**${fp.name}** (${fp.nature === 'cat' ? 'cát trợ' : 'áp lực'} — ${fp.detailVi})`)
        .join(' ')}`,
    );
  }
  part4Lines.push(
    `- **Liên kết Lục Hại ngầm:** Cung **${palaceConn.lucHai.palaceName}** (${palaceConn.lucHai.stemBranch}) tạo mối tương tác Lục Hại nhẹ với **${ctx.palaceName}** — lưu ý không để biến động hoặc cảm xúc từ mảng **${palaceConn.lucHai.palaceName}** kéo chậm nhịp của cung này.`,
  );

  // Step 5: Mạch Phi Hóa 2 chiều & Chồng Cung Quá Khứ – Hiện Tại – Vị Lai tại Cung này
  const part5AnnualPhiLines = buildPalaceAnnualAndPhiTinhBlock(
    analytics,
    palaceKey,
    palace,
    ctx,
    flight,
    palaceDoubleStars,
  );
  const part5Lines: string[] = [
    ...part5AnnualPhiLines,
    '',
    `### Trục Quá Khứ – Hiện Tại – Vị Lai tại cung ${ctx.palaceName}`,
    `- **Quá Khứ (Nghiệm lý):** ${palaceThreeEras.pastHighlightVi}`,
    `- **Hiện Tại (${analytics.targetYear}):** ${palaceThreeEras.presentHighlightVi}`,
    `- **Vị Lai (Mốc sắp tới):** ${palaceThreeEras.futureHighlightVi}`,
  ];

  // Step 6: Cách Chế Hóa & Hành Động Thực Tế (SINGLE authoritative home for defensive protocols — zero copy-paste!)
  const rescueDetailed = ctx.scope.rescueStarsDetailed;
  const mitigationActions = buildDomainSpecificMitigations(
    palaceKey,
    ctx,
    flight,
    palaceDoubleStars,
  );
  const isSevere = palaceRisk.riskLevel === 'critical' || palaceRisk.riskLevel === 'high';
  const seenProt = new Set<string>();
  const severeProtocols: string[] = [];
  for (const finding of palaceRisk.findings) {
    const key = normalizeClauseForDedup(finding.defensiveProtocolVi);
    if (!seenProt.has(key)) {
      seenProt.add(key);
      severeProtocols.push(
        `**Phòng thủ bắt buộc (${finding.categoryLabelVi}):** ${finding.defensiveProtocolVi}`,
      );
    }
  }
  const combinedActions = isSevere
    ? [...severeProtocols, ...mitigationActions]
    : mitigationActions;
  const finalActions = detailMode === 'summary' ? combinedActions.slice(0, 3) : combinedActions;

  const rescueHeaderLine = isSevere
    ? palaceRisk.unmitigatedDanger
      ? `- **Chiến lược sống còn (chưa có phúc tinh đủ lực hóa giải):** ${rescueDetailed.length > 0 ? `Các sao hỗ trợ hiện có (${formatScopedOriginList(rescueDetailed)}) vẫn không đủ lực triệt tiêu hung cách nặng gốc.` : 'Không có phúc tinh lớn tọa thủ để dựa vào.'} An toàn tại cung **${ctx.palaceName}** phụ thuộc 100% vào việc tuân thủ nghiêm các nguyên tắc phòng thủ dưới đây.`
      : `- **Phối hợp sao cứu giải & kỷ luật phòng thủ ("Hung trung hữu cứu"):** ${rescueDetailed.length > 0 ? `Các sao cứu giải thực có trong phạm vi cung gồm ${formatScopedOriginList(rescueDetailed)}.` : ''} Phúc tinh chỉ đóng vai trò phanh giảm xóc — rủi ro gốc vẫn sẽ bùng phát nếu chủ quan khi gặp năm hạn xấu.`
    : rescueDetailed.length > 0
      ? `- **Các sao cứu giải thực có trong phạm vi cung:** ${formatScopedOriginList(rescueDetailed)}. Nhóm sao này hỗ trợ giảm ma sát và giữ sự tỉnh táo khi xử lý áp lực, miễn là không chủ quan trước mặt trái cố hữu của bản cung.`
      : `- **Điểm tựa tự cân bằng:** Phạm vi cung ít phúc thiện tinh lớn, do đó hiệu quả dài hạn dựa vào sự điều tiết của ${ctx.hasTuan || ctx.hasTriet ? `**${ctx.hasTuan && ctx.hasTriet ? 'Tuần – Triệt' : ctx.hasTuan ? 'Tuần' : 'Triệt'}**` : `đất **${changShengCell.stage}**`} kết hợp kỷ luật tự thân.`;

  const part6Lines: string[] = [
    rescueHeaderLine,
    ...(elemDyn.hasConflictMediation
      ? [
          `- **Lực thông quan Ngũ hành bản cung:** ${elemDyn.conflictMediations[0].mechanismLabel}, giúp giảm nhẹ cọ xát ngũ hành nội tại.`,
        ]
      : []),
    '',
    ...finalActions.map((act, idx) => `${idx + 1}. ${act}`),
    ...(isSevere
      ? []
      : [
          `${finalActions.length + 1}. **Thuận theo đất Vòng Trường Sinh (${changShengCell.stage} tại ${ctx.palaceName}):** ${changShengCell.practicalAdvice}`,
        ]),
    ...(palaceKey === 'tat_ach' || palaceRisk.categories.includes('life_safety_hazard')
      ? [
          '',
          '*Lưu ý: Các cảnh báo rủi ro sức khỏe và an toàn theo Tử Vi Đẩu Số chỉ mang tính phòng ngừa sớm, giúp chủ động né họa và tầm soát y khoa kịp thời — không thay thế chẩn đoán chuyên môn của bác sĩ.*',
        ]
      : []),
  ];

  if (detailMode === 'summary') {
    const catHungBrief = buildCatHungInteractionBlock(palace, ctx, palaceRisk);
    const summaryOutput = [
      `## 1. Tóm tắt nhanh & Định vị Đất của Cung ${ctx.palaceName}`,
      '',
      ...part1Lines,
      ...catHungBrief,
      '',
      `## 6. Cách ứng xử, Chế hóa & Hành động Thực tế`,
      '',
      ...part6Lines,
    ].join('\n');
    return deduplicateNarrativeMarkdown(cleanZiWeiDisplayText(summaryOutput));
  }

  const output = [
    `## 1. Tóm tắt nhanh & Định vị Đất của Cung ${ctx.palaceName}`,
    '',
    ...part1Lines,
    '',
    `## 2. Giải mã chi tiết từng sao trong cung ${ctx.palaceName}`,
    '',
    ...part2StarLines,
    ...part2DomainLines,
    '',
    `## 3. Phân tích Tuần – Triệt tại cung ${ctx.palaceName}`,
    '',
    ...part3TuanTrietLines,
    '',
    `## 4. Kết hợp Tam Phương Tứ Chính, Giáp Cung, Nhị Hợp & Đại Cách Cục`,
    '',
    ...part4Lines,
    '',
    `## 5. Mạch Phi Tinh Tứ Hóa & Chồng Cung Quá Khứ – Hiện Tại – Vị Lai`,
    '',
    ...part5Lines,
    '',
    `## 6. Cách ứng xử, Chế hóa & Hành động Thực tế`,
    '',
    ...part6Lines,
  ].join('\n');

  return deduplicateNarrativeMarkdown(cleanZiWeiDisplayText(output));
}

/* ============================================================================
   MODE 2: 8-PART FIXED-ORDER FULL-CHART OVERVIEW (TỔNG QUAN & NỀN TẢNG TOÀN LÁ SỐ)
============================================================================ */

export function buildFullChartSynthesisFallbackMarkdown(
  chart: ZiWeiChart,
  options?: { detailMode?: ZiWeiReadingDetailMode },
): string {
  const detailMode: ZiWeiReadingDetailMode = options?.detailMode ?? 'unabridged';
  const analytics = ensureAnalytics(chart);
  const syn = analytics.chartSynthesisGraph;
  const f = syn.foundation;
  const overall = scoreOverallChart(chart);
  const foundation = computeFoundationProfile(chart, overall.overallScore);
  const tuanTriet = computeTuanTrietAnalysis(chart);
  const threeEras = buildThreeEraTimeline(chart, analytics.targetYear);
  const severeRisks = evaluateSevereRisks(chart, { targetYear: analytics.targetYear });

  const menhPalace = chart.palaces.find((p) => p.isMenh) ?? chart.palaces[0];
  const menhLm = menhPalace.layeredMeta;
  const menhCtx = analytics.palaceContext.menh;
  const bodyCtx = analytics.palaceContext[f.bodyPalace.palaceKey];

  const axisById = new Map(syn.sixAxes.map((ax) => [ax.axisId, ax]));
  const axMenhDi = axisById.get('menh_di')!;
  const axQuanPhu = axisById.get('quan_phu')!;
  const axTaiPhuc = axisById.get('tai_phuc')!;
  const axDienTu = axisById.get('dien_tu')!;
  const axPhuTat = axisById.get('phu_tat')!;
  const axHuynhNo = axisById.get('huynh_no')!;

  const bestScorePalace = overall.palaces.bestPalaces[0];
  const secondBestScorePalace = overall.palaces.bestPalaces[1];
  const worstScorePalace = overall.palaces.worstPalaces[0];
  const secondWorstScorePalace = overall.palaces.worstPalaces[1];

  const topVitality = syn.phiTinhConvergence.vitalityHubs[0];
  const topBottleneck = syn.phiTinhConvergence.bottleneckHubs[0];

  const verifiedPatterns = detailMode === 'summary' ? chart.patterns.slice(0, 3) : chart.patterns;
  const patternLine =
    verifiedPatterns.length > 0
      ? `Cách cục nổi bật trên toàn bàn gồm ${verifiedPatterns.map((p) => `**${p.name}** (${p.statusLabel})`).join(', ')}.`
      : 'Toàn bàn vận hành theo sự phối hợp cân bằng giữa các trục cung và mạng lưới Phi Tinh Tứ Hóa thay vì lệ thuộc một cách cục đơn lẻ.';

  const packs = analytics.annualDomainPacks;
  const annualFourPillarsLines = (['career', 'finance', 'love', 'family'] as const).map((k) => {
    const pk = packs[k];
    const opp = pk.opportunityFlags[0] || 'giữ nhịp ổn định từ nền tảng cốt lõi';
    const risk = pk.riskFlags[0] || 'tránh quyết định nóng vội thiếu kiểm chứng';
    return `- **${pk.domainTitle}** (*${pk.headlineTag}*): Cơ hội nổi bật ở ${opp}; điểm cần giữ kỷ luật là ${risk}.`;
  });

  const ln = foundation.laiNhanPalace;
  const cl = foundation.canLuongProfile;
  const elLand = foundation.elementOnLandAnalysis;

  const priorities: string[] = [];
  if (severeRisks.severePalaces.length > 0) {
    const topRiskPalace = severeRisks.severePalaces[0];
    const topFinding = topRiskPalace.findings[0];
    priorities.push(
      `**Ưu tiên phòng thủ sống còn tại Cung ${topRiskPalace.palaceName} (${RISK_LEVEL_LABELS_VI[topRiskPalace.riskLevel]}):** ${topFinding ? topFinding.defensiveProtocolVi : topRiskPalace.candidHeadlineVi}`,
    );
  }
  priorities.push(
    `**Kích hoạt đúng trục Lai Nhân Cung (${ln.palaceName} · ${ln.stemBranch}):** ${ln.practicalGuidanceVi}`,
    `**Tận dụng đòn bẩy tại Cung Đẹp Nhất — ${bestScorePalace.palaceName} (${bestScorePalace.score}/100 · ${bestScorePalace.tier}):** ${bestScorePalace.positiveFactors.join('; ') || bestScorePalace.shortAdvice}.`,
    `**Gia cố mắt xích yếu nhất — ${worstScorePalace.palaceName} (${worstScorePalace.score}/100 · ${worstScorePalace.tier}):** ${worstScorePalace.shortAdvice}`,
    `**Thuận theo bước chuyển Hậu vận tại Cung An Thân (${f.bodyPalace.palaceName}):** ${f.bodyPalace.strategicMeaning}`,
  );
  if (topBottleneck) {
    priorities.push(
      `**Tháo gỡ điểm tụ Hóa Kỵ toàn bàn tại Cung ${topBottleneck.palaceName}:** Có **${topBottleneck.count} mũi tên Hóa Kỵ** từ ${topBottleneck.incomingDetails.map((d) => d.sourcePalaceName).join(', ')} hội về — hãy thiết lập nguyên tắc quản trị rủi ro rõ ràng tại đây.`,
    );
  }

  const severeAlertLeadBlock: string[] =
    severeRisks.overallRiskLevel === 'critical' || severeRisks.overallRiskLevel === 'high'
      ? [
          `> **CẢNH BÁO HUNG CÁCH & RỦI RO NGHIÊM TRỌNG (${RISK_LEVEL_LABELS_VI[severeRisks.overallRiskLevel].toUpperCase()}):** ${severeRisks.executiveWarningVi}`,
          '',
        ]
      : [];

  const severePalaceOverviewLines: string[] =
    severeRisks.severePalaces.length > 0
      ? [
          '',
          `### Cảnh Báo Hung Cách Bản Mệnh (Nói Thẳng — Không Tẩy Trắng)`,
          ...severeRisks.severePalaces.map((sp) => {
            const detail = sp.findings[0]
              ? `${sp.findings[0].categoryLabelVi}: ${sp.findings[0].detailVi}`
              : sp.candidHeadlineVi;
            return `- **Cung ${sp.palaceName} (${sp.stemBranch} · ${RISK_LEVEL_LABELS_VI[sp.riskLevel]}):** ${detail} *(${sp.mitigationNoteVi})*`;
          }),
        ]
      : [];

  const redYearsOverviewLines: string[] =
    severeRisks.criticalYears.length > 0 || severeRisks.dangerousDecades.length > 0
      ? [
          ...severeRisks.criticalYears.map(
            (ry) =>
              `- **Mốc Năm Đỏ ${ry.year} (${ry.yearPillarLabel} · ${ry.lunarAge} tuổi · ${RISK_LEVEL_LABELS_VI[ry.riskLevel]}):** ${ry.warningHeadlineVi} *Phòng thủ:* ${ry.defensiveDirectiveVi}`,
          ),
          ...severeRisks.dangerousDecades.map(
            (dd) => `- **Đại Vận nguy hiểm (${dd.startAge}–${dd.endAge} tuổi · ${dd.startYear}–${dd.endYear}):** ${dd.summaryVi}`,
          ),
        ]
      : [];

  const output = [
    ...severeAlertLeadBlock,
    `## 1. Khung Nền Bản Mệnh (Âm Dương · Mệnh – Cục · Mệnh trên Đất)`,
    '',
    `Lá số của **${chart.input.fullName || 'Mệnh chủ'}** (${chart.yinYangGender}, năm sinh **${chart.pillars.year.label}**, Bản Mệnh **${chart.banMenh.name}** hành **${chart.banMenh.element}**, Cục **${chart.cuc.name}** hành **${chart.cuc.element}**) được định hình trên 3 lớp nền tảng:`,
    `- **Âm Dương (${foundation.amDuongAnalysis.label}):** ${foundation.amDuongAnalysis.explanationVi}`,
    `- **Quan hệ Mệnh – Cục (${foundation.menhCucAnalysis.label}):** ${foundation.menhCucAnalysis.explanationVi}`,
    `- **Mệnh trên Đất Địa Chi & Vòng Trường Sinh:** Cung Mệnh đóng tại **${elLand.menhStemBranch}** (hành **${elLand.menhLandElement}** · **${elLand.menhZodiacAnimal}** · **${elLand.menhBranchGroupLabel}**), tạo thế **${elLand.menhLandRelationLabel}** — ${elLand.menhLandExplanationVi} Đồng thời theo Vòng Trường Sinh của Cục, Mệnh đứng trên đất **${elLand.menhChangShengStage}** (*${elLand.menhChangShengEnergyGroup}*): ${elLand.menhChangShengMeaningVi}`,
    `- **Cốt cách bản cung Mệnh:** ${formatPalaceActiveMajors(menhCtx)}. ${patternLine}`,
    '',
    `## 2. Chủ Mệnh, Chủ Thân & Cung An Thân`,
    '',
    `- **Mệnh Chủ (${foundation.menhChuDetail.starName} · ${foundation.menhChuDetail.derivedRuleVi}):** ${foundation.menhChuDetail.evaluationVi}`,
    `- **Thân Chủ (${foundation.thanChuDetail.starName} · ${foundation.thanChuDetail.derivedRuleVi}):** ${foundation.thanChuDetail.evaluationVi}`,
    `- **Cung An Thân (Quỹ đạo nửa đời sau — ${f.bodyPalace.headline}):** An Thân tại **${bodyCtx.palaceName} (${bodyCtx.stem} ${bodyCtx.branch})** mang ${formatPalaceActiveMajors(bodyCtx)}. ${f.bodyPalace.midLifeShift} ${overall.menhThanBalance.explanationVi}`,
    '',
    `## 3. Lai Nhân Cung & Gốc Nghiệp Duyên Tứ Hóa`,
    '',
    `- **Định vị Lai Nhân Cung:** **Cung ${ln.palaceName} (${ln.stemBranch})** — xác định theo Thiên Can năm sinh **${chart.pillars.year.stem}** (áp dụng nghiêm ngặt quy tắc loại trừ 2 cung Tý và Sửu).`,
    `- **Phân loại cách cục:** **${ln.categoryLabelVi}** — ${ln.lifeOriginThemeVi} ${ln.karmaDynamicsVi}`,
    `- **Liên kết 4 sao Sinh Niên Tứ Hóa:** ${ln.transformationLinkSummaryVi}`,
    `- **Gợi ý ứng dụng trục Lai Nhân:** ${ln.practicalGuidanceVi}`,
    '',
    `## 4. Cân Lượng (Cân Xương Tính Số Viên Thiên Cang)`,
    '',
    `- **Tổng trọng lượng:** **${cl.label}** (*${cl.tierLabel}*) = Năm ${cl.breakdown.yearLabel} (${(cl.breakdown.yearChi / 10).toFixed(1)}L) + Tháng ${cl.breakdown.lunarMonth} ÂL (${(cl.breakdown.monthChi / 10).toFixed(1)}L) + Ngày ${cl.breakdown.lunarDay} ÂL (${(cl.breakdown.dayChi / 10).toFixed(1)}L) + Giờ ${cl.breakdown.hourBranch} (${(cl.breakdown.hourChi / 10).toFixed(1)}L).`,
    `- **Bài thơ cổ:** *"${cl.classicalPoemVi}"*`,
    `- **Diễn giải đời thường:** ${cl.plainMeaningVi} *(Tiền vận: ${cl.lifePhases.earlyLife} Trung vận: ${cl.lifePhases.midLife} Hậu vận: ${cl.lifePhases.lateLife})*`,
    `- **Đối chiếu với Lá Số Tử Vi:** ${cl.comparisonWithZiWeiVi} *(${cl.disclaimerVi})*`,
    '',
    `## 5. Bức Tranh Tuần – Triệt Toàn Bàn`,
    '',
    `- **Vị trí án ngữ:** ${tuanTriet.summaryVi}`,
    `- **Cung được Tuần – Triệt cứu giải / chế sát:** ${
      tuanTriet.salvagedPalaces.length > 0
        ? tuanTriet.salvagedPalaces.map((x) => `**${x.palaceName}** (${x.reasonVi})`).join('; ')
        : 'Các cung dính Tuần–Triệt chủ yếu mang sắc thái điều tiết nhịp độ thay vì cứu sát trực diện.'
    }`,
    `- **Cung bị Tuần – Triệt kìm nhịp phát sớm (tiền vận vs hậu vận):** ${
      tuanTriet.constrainedPalaces.length > 0
        ? tuanTriet.constrainedPalaces.map((x) => `**${x.palaceName}** (${x.reasonVi})`).join('; ')
        : 'Không có cung chính tinh cực sáng bị cắt ngang quá gắt; nhịp tiến triển thiên về bền bỉ.'
    }`,
    '',
    `## 6. Tổng Hợp Kết Hợp Các Cung, Tam Phương Tứ Chính & Bản Đồ Phi Tinh`,
    '',
    `- **Điểm Tổng Thể Lá Số:** **${overall.overallScore}/100 (${overall.tier})** — ${overall.pillars.map((pl) => `${pl.shortLabel}: **${pl.score}đ**`).join(' · ')}.`,
    `- **Cung Đẹp Nhất (Đòn bẩy cuộc đời):** **${bestScorePalace.palaceName} (${bestScorePalace.score}/100 · ${bestScorePalace.tier})**${secondBestScorePalace ? ` và **${secondBestScorePalace.palaceName} (${secondBestScorePalace.score}/100)**` : ''} — ${bestScorePalace.positiveFactors.slice(0, 2).join('; ') || 'nội lực vững sáng'}.`,
    `- **Cung Cần Lưu Tâm Nhất:** **${worstScorePalace.palaceName} (${worstScorePalace.score}/100 · ${worstScorePalace.tier})**${secondWorstScorePalace ? ` và **${secondWorstScorePalace.palaceName} (${secondWorstScorePalace.score}/100)**` : ''} — ${worstScorePalace.negativeFactors.slice(0, 2).join('; ') || worstScorePalace.shortAdvice}.`,
    ...severePalaceOverviewLines,
    '',
    `### Liên kết 6 Trục Đối Cung & 4 Cụm Tam Hợp Lớn`,
    `- **Cụm Mệnh – Tài – Quan (Bản lĩnh · Tiền bạc · Sự nghiệp):** ${axQuanPhu.title} (*${axQuanPhu.dynamicLabel}*) — ${axQuanPhu.axisNarrativeVi}`,
    `- **Cụm Phúc – Di – Phu (Tinh thần · Xã hội · Hôn nhân):** ${axTaiPhuc.title} (*${axTaiPhuc.dynamicLabel}*) — ${axTaiPhuc.axisNarrativeVi} | ${axMenhDi.title}: ${axMenhDi.axisNarrativeVi}`,
    `- **Cụm Điền – Tật – Huynh (Nhà cửa · Sức khỏe · Kho tiền mặt):** ${axDienTu.title} (*${axDienTu.dynamicLabel}*) — ${axDienTu.axisNarrativeVi}`,
    `- **Cụm Phụ – Tử – Nô (Trưởng bối · Con cái · Quan hệ hợp tác):** ${axPhuTat.title} (*${axPhuTat.dynamicLabel}*) — ${axPhuTat.axisNarrativeVi} | ${axHuynhNo.title}: ${axHuynhNo.axisNarrativeVi}`,
    '',
    `### Bản đồ Điểm tụ Phi Tinh Toàn Bàn`,
    ...(topVitality
      ? [
          `- **Điểm tụ Lộc / Khoa mạnh nhất:** Cung **${topVitality.palaceName} (${topVitality.branch})** hội tụ **${topVitality.count} luồng Lộc/Khoa** từ ${topVitality.incomingDetails.map((d) => `${d.sourcePalaceName} (${d.transformation} ${d.starName})`).join(', ')}.`,
        ]
      : []),
    ...(topBottleneck
      ? [
          `- **Điểm nghẽn Hóa Kỵ cần gỡ:** Cung **${topBottleneck.palaceName} (${topBottleneck.branch})** nhận **${topBottleneck.count} mũi tên Hóa Kỵ** từ ${topBottleneck.incomingDetails.map((d) => `${d.sourcePalaceName} (${d.starName})`).join(', ')}.`,
        ]
      : []),
    '',
    `## 7. Luận Giải Quá Khứ – Hiện Tại – Vị Lai`,
    '',
    `### Quá Khứ (Nghiệm lý dòng đời)`,
    `- ${threeEras.pastEras.summaryVi}`,
    ...threeEras.pastEras.pastMajorPeriods.slice(-3).map((d) => `- ${d.decadeClimateVi}`),
    ...threeEras.pastEras.standoutVerificationYears.map(
      (v) => `- **Mốc nghiệm lý ${v.year} (${v.yearPillarLabel}, ${v.lunarAge} tuổi):** ${v.verificationCueVi} *(Dấu hiệu: ${v.signals.slice(0, 3).join('; ')})*`,
    ),
    '',
    `### Hiện Tại (Năm ${threeEras.presentEra.year} · ${threeEras.presentEra.yearPillarLabel} · Tháng ${threeEras.presentEra.lunarMonth} ÂL)`,
    `- ${threeEras.presentEra.focusSummaryVi}`,
    ...annualFourPillarsLines,
    '',
    `### Vị Lai (5–10 Năm Tới, Mốc Năm Đỏ, Đại Vận Kế Tiếp & Hậu Vận)`,
    `- ${threeEras.futureEras.summaryVi}`,
    ...redYearsOverviewLines,
    ...threeEras.futureEras.topOpportunityYears.slice(0, 2).map(
      (op) => `- **Năm cơ hội ${op.year} (${op.yearPillarLabel} · ${op.overallScore}/100):** ${op.guidanceVi}`,
    ),
    ...threeEras.futureEras.topCautionYears.slice(0, 2).map(
      (ca) => `- **Năm cần phòng thủ ${ca.year} (${ca.yearPillarLabel} · ${ca.overallScore}/100):** ${ca.guidanceVi}`,
    ),
    ...(threeEras.futureEras.nextMajorPeriod
      ? [`- **Bước ngoặt Đại Vận kế tiếp:** ${threeEras.futureEras.nextMajorPeriod.outlookVi}`]
      : []),
    `- **Bức tranh Hậu Vận dài hạn:** ${threeEras.futureEras.lateLifeOutlook.summaryVi}`,
    '',
    `## 8. Định Hướng Tổng Thể & Chiến Lược Ứng Xử`,
    '',
    ...(detailMode === 'summary' ? priorities.slice(0, 4) : priorities).map((p, idx) => `${idx + 1}. ${p}`),
  ].join('\n');

  void menhLm;
  return deduplicateNarrativeMarkdown(cleanZiWeiDisplayText(output));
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
  const yearDanger = evaluateTransitDanger(chart, {
    targetYear: pack.targetYear,
    scanStartYear: pack.targetYear,
    scanEndYear: pack.targetYear,
  }).targetYearDanger;
  const isDangerYear = yearDanger.riskLevel === 'high' || yearDanger.riskLevel === 'critical';

  const output = [
    `## ${pack.domainTitle} (${pack.headlineTag})`,
    '',
    ...(isDangerYear
      ? [
          `> **CẢNH BÁO HUNG HẠN ĐA TẦNG NĂM ${pack.targetYear} (${RISK_LEVEL_LABELS_VI[yearDanger.riskLevel].toUpperCase()}):** ${yearDanger.warningHeadlineVi} *Chiến lược phòng thủ bắt buộc:* ${yearDanger.defensiveDirectiveVi}`,
          '',
        ]
      : []),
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
    isDangerYear
      ? `- **Đánh giá rủi ro & điểm giảm xóc thực tế:** Năm **${pack.targetYear}** nghiêng mạnh về thế phòng thủ sinh tồn – bảo toàn vốn (mức ${RISK_LEVEL_LABELS_VI[yearDanger.riskLevel]}). ${pack.opportunityFlags.length > 0 ? `Điểm đỡ hiếm hoi từ ${pack.opportunityFlags.slice(0, 2).map((o) => `**${o}**`).join(', ')} chỉ giúp giảm nhẹ thiệt hại nếu bạn chủ động co cụm sớm.` : 'Không có lực cát hóa đột biến để đánh cược mạo hiểm; ưu tiên giữ an toàn tuyệt đối.'}`
      : `- **Điểm sáng & cơ hội trong thách thức:** ${brightSpot}`,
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
  const header = `# Luận Giải Vận Hạn Năm ${chart.annualLayer.targetYear} (${chart.annualLayer.yearPillar.label} · ${chart.annualLayer.lunarAge} tuổi âm)\n\nBản luận tổng hợp 4 trụ cột đời sống dựa trên Đại Hạn hiện tại (**${chart.annualLayer.activeMajorPeriod ? `Cung ${chart.annualLayer.activeMajorPeriod.palaceName}` : 'Chưa vào Đại Hạn'}**), **Lưu Thái Tuế** tại cung **${chart.annualLayer.luuThaiTuePalaceName}**, hệ thống 23 sao lưu và các cặp **Song Tinh** trùng phùng.`;
  const sections = keys.map((k) => buildAnnualPillarFallbackMarkdown(chart, k));
  return cleanZiWeiDisplayText(`${header}\n\n---\n\n${sections.join('\n\n---\n\n')}`);
}

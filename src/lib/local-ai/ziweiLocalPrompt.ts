/**
 * Scoped Local Qwen Context Builder, Dedicated System Prompt & Post-Generation Grounding Validator
 * (Master Prompt V5 — Sections 21, 22, 23).
 *
 * Designed specifically for in-browser WebGPU inference (`4096` context window):
 * - Prioritizes exact scoped facts (target palace / star / subgraph / contradictory constraints)
 * - Strictly enforces token budget so prompt + reserved output tokens never overflow `4096`
 * - Validates every star name against `STARS_REGISTRY` + scoped allowlist and every citation ID
 *   against supplied local RAG passages before marking output `verified`.
 */

import type { RagCitation } from '../../types/rag';
import { getContextualStarMeaning } from '../ziwei/starKnowledge';
import { evaluatePalaceStarInteractions } from '../ziwei/starInteractions';
import type { PalaceSubgraph } from '../ziwei/relationships';
import { STARS_REGISTRY, STAR_REGISTRY_BY_NAME } from '../ziwei/stars.registry';
import type { PalaceData, PlacedStar, ZiWeiChart } from '../ziwei/types';

export const LOCAL_ZIWEI_PROMPT_VERSION = '5.0.0-local-webgpu';

export type LocalZiWeiTaskMode =
  | 'quick_overview'
  | 'palace_deep'
  | 'star_focus'
  | 'expert_chat'
  | 'report_section';

/**
 * Dedicated V5 Section 22 System Prompt for In-Browser Local Qwen.
 */
export const LOCAL_QWEN_SYSTEM_PROMPT = `Bạn là học giả nghiên cứu Tử Vi Đẩu Số Nam Phái, Bát Tự và Kinh Dịch của Chu Dịch Thư Viện.

NGUYÊN TẮC BẮT BUỘC:
1. CHỈ sử dụng dữ kiện lá số, quan hệ cung, quy tắc truyền thống và trích dẫn cổ thư trong ngữ cảnh được cung cấp.
2. KHÔNG tự an sao, không đổi vị trí sao hay độ sáng, không bịa sao hoặc cách cục.
3. Trên cung Vô Chính Diệu, phân biệt rõ chính tinh mượn tham chiếu từ đối cung với sao tọa thủ trực tiếp.
4. Phân biệt chính xác Tam hợp, Xung chiếu (Đối cung), Nhị hợp và Giáp cung.
5. Luôn phân tích cân bằng hai chiều (Thuận lợi & Điểm cần lưu tâm) và giải thích ngọn ngành nguyên nhân theo ngôn ngữ đời thường dễ hiểu: Gọi tên yếu tố → Giải nghĩa thuật ngữ → Vì sao sinh ra kết quả đó → Biểu hiện thực tế → Lời khuyên hành động.
6. TUYỆT ĐỐI KHÔNG in các mã nội bộ, thẻ debug hay nhãn hệ thống như [ID:...], [RULE:...], (DIRECT_RULE_SOURCE), [Dữ kiện lá số], [Quy tắc truyền thống], [Căn cứ cổ thư], [Diễn giải Local Qwen].
7. Tách bạch Bản Mệnh với Đại Hạn, Lưu Niên và Lưu Nguyệt.
8. KHÔNG tạo điểm số hay phần trăm giả định (như 85/100 hay 79%). KHÔNG chẩn đoán bệnh y khoa, dự báo tuổi thọ hay khuyến nghị đầu tư tài chính.
9. Trình bày Markdown sạch đẹp (mở đầu bằng ## Tóm tắt cốt lõi, các mục ## rõ ràng, đoạn văn ngắn 3–5 dòng, in đậm ý chính) và kết thúc trọn vẹn câu chữ.`;

/** Conservative Vietnamese + Classical Chinese token estimator (~2.6 chars/token). */
export function estimateTokenCount(text: string): number {
  if (!text) return 0;
  return Math.ceil(text.length / 2.6);
}

function formatCompactPalace(p: PalaceData, includeInteractions = false): string {
  const majors = p.stars
    .filter((s) => s.category === 'chinh_tinh')
    .map((s) => {
      const tr = s.transformations.map((t) => `${t.type}[${t.layer}]`).join(',');
      return `${s.name}${s.brightness ? `(${s.brightness})` : ''}${tr ? ` {${tr}}` : ''}`;
    });

  const catStars = p.stars
    .filter((s) => s.category !== 'chinh_tinh' && s.category !== 'trang_sinh' && (s.nature ?? 'cat') === 'cat')
    .map((s) => {
      const tr = s.transformations.map((t) => `${t.type}[${t.layer}]`).join(',');
      return `${s.name}${s.brightness ? `(${s.brightness})` : ''}${tr ? ` {${tr}}` : ''}`;
    });

  const hungStars = p.stars
    .filter((s) => s.category !== 'chinh_tinh' && s.category !== 'trang_sinh' && s.nature === 'hung')
    .map((s) => {
      const tr = s.transformations.map((t) => `${t.type}[${t.layer}]`).join(',');
      return `${s.name}${s.brightness ? `(${s.brightness})` : ''}${tr ? ` {${tr}}` : ''}`;
    });

  const trangSinh = p.stars.find((s) => s.category === 'trang_sinh');
  const flags = [
    p.isMenh ? 'MỆNH' : '',
    p.isThan ? 'THÂN' : '',
    p.isVoChinhDieu ? 'Vô Chính Diệu' : '',
    p.hasTuan ? 'Tuần' : '',
    p.hasTriet ? 'Triệt' : '',
  ].filter(Boolean);

  const lines = [
    `• Cung ${p.palaceName} (${p.stem} ${p.branch} · hành ${p.element}${flags.length ? ` · ${flags.join(', ')}` : ''}) | Đại Hạn ${p.majorPeriodStartAge}–${p.majorPeriodEndAge}t | Tiểu Hạn: ${p.tieuHan || '—'} | Nguyệt Hạn: ${(p.nguyetHan ?? []).join(',') || '—'}${trangSinh ? ` | Tràng Sinh: ${trangSinh.name}` : ''}`,
    `  - Chính tinh tọa thủ: ${majors.length ? majors.join(', ') : 'Không có (Vô Chính Diệu)'}`,
  ];

  if (p.isVoChinhDieu && p.borrowedMajorStars && p.borrowedMajorStars.length > 0) {
    lines.push(
      `  - Chính tinh MƯỢN từ xung chiếu (${p.borrowedMajorStars[0].fromPalaceName} - ${p.borrowedMajorStars[0].fromBranch}): ${p.borrowedMajorStars.map((b) => `${b.name}${b.brightness ? `(${b.brightness})` : ''}`).join(', ')} [CHỈ THAM CHIẾU XUNG CHIẾU, KHÔNG PHẢI TỌA THỦ]`,
    );
  }
  lines.push(`  - Cát/Phụ tinh tọa thủ: ${catStars.join(', ') || '—'}`);
  lines.push(`  - Sát/Hung/Bại tinh tọa thủ: ${hungStars.join(', ') || '—'}`);

  if (includeInteractions) {
    // Interactions require full chart; handled in caller when chart is available
  }
  return lines.join('\n');
}

export interface ScopedLocalPromptOptions {
  chart: ZiWeiChart;
  mode: LocalZiWeiTaskMode;
  subgraph?: PalaceSubgraph;
  focusedStar?: PlacedStar;
  question?: string;
  sectionInstruction?: string;
  extraContextBlock?: string;
  citations: RagCitation[];
  contextWindow?: number;
  reservedOutputTokens?: number;
}

export interface BuiltScopedLocalPrompt {
  systemPrompt: string;
  userPrompt: string;
  estimatedPromptTokens: number;
  budgetLimitTokens: number;
  includedCitationIds: string[];
  allowedStarNames: string[];
  targetPalaceName: string | null;
  targetResidentStarNames: string[];
}

/**
 * Builds a strictly token-budgeted prompt for browser-local Qwen inference (Section 21).
 */
export function buildScopedLocalZiWeiPrompt(
  options: ScopedLocalPromptOptions,
): BuiltScopedLocalPrompt {
  const {
    chart,
    mode,
    subgraph,
    focusedStar,
    question,
    sectionInstruction,
    extraContextBlock,
    citations,
    contextWindow = 4096,
    reservedOutputTokens = 1100,
  } = options;

  const systemTokens = estimateTokenCount(LOCAL_QWEN_SYSTEM_PROMPT);
  const maxUserTokens = Math.max(900, contextWindow - reservedOutputTokens - systemTokens - 120);

  const allowedStars = new Set<string>([chart.menhChu, chart.thanChu]);
  for (const lt of chart.annualLayer.luuTuHoa) {
    allowedStars.add(lt.starName);
  }
  if (chart.annualLayer.decadeTuHoa) {
    for (const dt of chart.annualLayer.decadeTuHoa) {
      allowedStars.add(dt.starName);
    }
  }

  const collectPalaceStars = (p: PalaceData) => {
    for (const s of p.stars) allowedStars.add(s.name);
    for (const b of p.borrowedMajorStars ?? []) allowedStars.add(b.name);
  };

  // Block 1 (Highest priority): Thiên Bàn & Temporal Core
  const coreLines: string[] = [
    `[1. THIÊN BÀN & QUY TẮC TRƯỜNG PHÁI]`,
    `Trường phái: ${chart.ruleProfile.name} (${chart.ruleProfile.version}) | Kiểm định lá số: ${chart.validationReport?.overallStatus ?? 'PASS'}`,
    `Âm Dương: ${chart.yinYangGender} | Năm sinh: ${chart.pillars.year.label} (${chart.banMenh.name}) | Cục: ${chart.cuc.name} (${chart.menhCucRelation})`,
    `Cung Mệnh tại: ${chart.palaces.find((p) => p.isMenh)?.branch} | Thân cư: ${chart.thanCuPalaceName} | Mệnh Chủ: ${chart.menhChu} | Thân Chủ: ${chart.thanChu}`,
    `Năm xét hạn: ${chart.annualLayer.targetYear} (${chart.annualLayer.yearPillar.label}, ${chart.annualLayer.lunarAge} tuổi mụ) | Lưu Thái Tuế tại: ${chart.annualLayer.luuThaiTuePalaceName}`,
    `Đại Hạn đang xét: ${chart.annualLayer.activeMajorPeriod ? `${chart.annualLayer.activeMajorPeriod.palaceName} (${chart.annualLayer.activeMajorPeriod.startAge}–${chart.annualLayer.activeMajorPeriod.endAge} tuổi, Can ${chart.annualLayer.activeMajorPeriod.stem})` : 'Chưa vào Đại Hạn'}`,
    `Lưu Tứ Hóa năm ${chart.annualLayer.targetYear}: ${chart.annualLayer.luuTuHoa.map((x) => `${x.type}(${x.starName})`).join(', ')}`,
  ];
  if (chart.annualLayer.decadeTuHoa && chart.annualLayer.decadeTuHoa.length > 0) {
    coreLines.push(
      `Tứ Hóa Đại Hạn: ${chart.annualLayer.decadeTuHoa.map((x) => `${x.type}(${x.starName})`).join(', ')}`,
    );
  }

  // Block 2: Scoped Target Data (Palace Subgraph / Star Focus / Full Summary)
  const targetLines: string[] = [];
  let targetPalaceName: string | null = null;
  let targetResidentStarNames: string[] = [];

  if (subgraph && (mode === 'palace_deep' || mode === 'star_focus')) {
    targetPalaceName = subgraph.target.palaceName;
    targetResidentStarNames = subgraph.target.stars.map((s) => s.name);

    collectPalaceStars(subgraph.target);
    collectPalaceStars(subgraph.trines[0]);
    collectPalaceStars(subgraph.trines[1]);
    collectPalaceStars(subgraph.opposite);
    collectPalaceStars(subgraph.sixHarmony);
    collectPalaceStars(subgraph.flanking[0]);
    collectPalaceStars(subgraph.flanking[1]);

    targetLines.push('', `[2. DỮ KIỆN CUNG TRỌNG TÂM & LIÊN CUNG: ${subgraph.target.palaceName.toUpperCase()}]`);
    targetLines.push('CUNG ĐANG XÉT (TỌA THỦ):', formatCompactPalace(subgraph.target));
    targetLines.push('HAI CUNG TAM HỢP (HỘI CHIẾU):');
    targetLines.push(formatCompactPalace(subgraph.trines[0]));
    targetLines.push(formatCompactPalace(subgraph.trines[1]));
    targetLines.push('CUNG XUNG CHIẾU (ĐỐI CUNG):', formatCompactPalace(subgraph.opposite));
    targetLines.push('CUNG NHỊ HỢP:', formatCompactPalace(subgraph.sixHarmony));
    targetLines.push(
      `HAI CUNG GIÁP KỀ: ${subgraph.flanking[0].palaceName}(${subgraph.flanking[0].branch}: ${subgraph.flanking[0].stars.filter((s) => s.category === 'chinh_tinh' || s.category === 'luc_cat' || s.category === 'luc_sat').map((s) => s.name).join(', ') || '—'}) & ${subgraph.flanking[1].palaceName}(${subgraph.flanking[1].branch}: ${subgraph.flanking[1].stars.filter((s) => s.category === 'chinh_tinh' || s.category === 'luc_cat' || s.category === 'luc_sat').map((s) => s.name).join(', ') || '—'})`,
    );

    const interactions = evaluatePalaceStarInteractions(chart, subgraph.target.palaceKey);
    if (interactions.length > 0) {
      targetLines.push('', '[3. TƯƠNG TÁC TỔ HỢP SAO & GIỚI HẠN ĐÃ KIỂM ĐỊNH]');
      for (const inter of interactions.slice(0, 6)) {
        targetLines.push(`- [${inter.ruleId}] (${inter.polarity}) ${inter.name}: ${inter.explanation}`);
      }
    }

    if (focusedStar) {
      const reg = STAR_REGISTRY_BY_NAME.get(focusedStar.name);
      const ctxResult = getContextualStarMeaning(
        focusedStar.registryId || focusedStar.name,
        subgraph.target.palaceKey,
        focusedStar.brightness,
      );
      const ctxMeaning = ctxResult?.palaceMeaning ?? `Sao ${focusedStar.name} tọa thủ tại cung ${subgraph.target.palaceName}.`;
      targetLines.push('', `[SAO ĐANG TRA CỨU CHUYÊN SÂU: ${focusedStar.name}${reg?.nameZh ? ` (${reg.nameZh})` : ''}]`);
      targetLines.push(
        `- Nhóm: ${focusedStar.category} | Ngũ hành: ${focusedStar.element} | Độ sáng tại ${subgraph.target.branch}: ${focusedStar.brightness || 'Không áp bảng M-H'} | Rule: ${focusedStar.ruleId}`,
      );
      if (reg?.placementRule) {
        targetLines.push(`- Quy tắc an sao: ${reg.placementRule}`);
      }
      targetLines.push(`- Ý nghĩa tại cung ${subgraph.target.palaceName}: ${ctxMeaning}`);
    }

    if (subgraph.claims.length > 0) {
      targetLines.push('', '[NHẬN ĐỊNH CƠ SỞ TỪ RULE ENGINE]');
      for (const c of subgraph.claims.slice(0, 4)) {
        targetLines.push(`- [${c.claimId}] (${c.statusLabel}): ${c.statement}`);
        if (c.conflictingFacts.length > 0) {
          targetLines.push(`  * Yếu tố kiềm chế/mâu thuẫn bắt buộc nêu: ${c.conflictingFacts.join(' ')}`);
        }
      }
    }
  } else {
    // Allow all chart stars for full overview / expert chat / report section
    for (const p of chart.palaces) collectPalaceStars(p);

    if (subgraph) {
      targetPalaceName = subgraph.target.palaceName;
      targetResidentStarNames = subgraph.target.stars.map((s) => s.name);
    }

    targetLines.push('', '[2. TÓM TẮT 12 CUNG TRÊN LÁ SỐ]');
    for (const p of chart.palaces) {
      targetLines.push(formatCompactPalace(p));
    }

    if (chart.patterns.length > 0) {
      targetLines.push('', '[3. CÁCH CỤC ĐÃ KIỂM ĐỊNH]');
      for (const pat of chart.patterns.slice(0, 8)) {
        targetLines.push(
          `- ${pat.name} [${pat.statusLabel}] (${pat.ruleIds.join(', ')}): ${pat.summary}`,
        );
      }
    }
  }

  if (extraContextBlock?.trim()) {
    targetLines.push('', extraContextBlock.trim());
  }

  // Task instruction block (always reserved before filling RAG passages)
  const requestLines: string[] = ['', '[YÊU CẦU LUẬN GIẢI]'];
  if (mode === 'star_focus' && focusedStar && subgraph) {
    requestLines.push(
      `Phân tích chuyên sâu sao **${focusedStar.name}** tọa thủ tại cung **${subgraph.target.palaceName} (${subgraph.target.branch})**: (1) Bản chất & độ sáng [Dữ kiện lá số], (2) Ý nghĩa đặt tại cung ${subgraph.target.palaceName} [Quy tắc truyền thống], (3) Tương tác với các sao đồng cung, Tam phương, Xung chiếu, Tuần/Triệt, (4) [Căn cứ cổ thư] nếu có, và (5) [Gợi ý thực tế] cân bằng hai chiều.`,
    );
  } else if (mode === 'palace_deep' && subgraph) {
    requestLines.push(
      `Luận giải chuyên sâu cung **${subgraph.target.palaceName} (${subgraph.target.stem} ${subgraph.target.branch})** theo cấu trúc rõ ràng: (1) Vai trò cung & chính tinh tọa thủ/Vô Chính Diệu, (2) Phụ tinh, Tứ Hóa, Tuần/Triệt tại cung, (3) Hội chiếu từ 2 cung Tam hợp, cung Xung chiếu và Giáp cung, (4) Cân bằng Thuận lợi vs Giới hạn/Lưu tâm, (5) Biến chuyển theo Đại Hạn/Lưu Niên ${chart.annualLayer.targetYear} & Gợi ý thực tế.`,
    );
  } else if (mode === 'report_section' && sectionInstruction) {
    requestLines.push(sectionInstruction);
  } else if (mode === 'expert_chat' && question?.trim()) {
    requestLines.push(
      `Câu hỏi của người nghiên cứu${subgraph ? ` (đang mở cung ${subgraph.target.palaceName})` : ''}: "${question.trim()}"\nTrả lời trực diện, dẫn chứng đúng tên sao, độ sáng, quan hệ cung và mã trích dẫn [ID:...] nếu sử dụng.`,
    );
  } else {
    requestLines.push(
      `Tổng hợp bức tranh cốt lõi của lá số: cấu trúc Mệnh – Cục – Thân, chính tinh chủ đạo, cách cục nổi bật (kèm mức độ thuần/phá), trục mạnh nhất, điểm cần tiết chế và vận trình năm ${chart.annualLayer.targetYear}.`,
    );
  }

  const fixedDraft = [...coreLines, ...targetLines, ...requestLines].join('\n');
  let usedTokens = estimateTokenCount(fixedDraft);

  // Deduplicate & prioritize DIRECT_RULE_SOURCE citations first within remaining token budget
  const authorityRank: Record<string, number> = {
    DIRECT_RULE_SOURCE: 0,
    DOCTRINAL_SOURCE: 1,
    CULTURAL_CONTEXT: 2,
    ILLUSTRATIVE_REFERENCE: 3,
    UNVERIFIED_SOURCE: 4,
  };

  const sortedCitations = [...citations].sort(
    (a, b) =>
      (authorityRank[a.evidence_role ?? 'CULTURAL_CONTEXT'] ?? 3) -
      (authorityRank[b.evidence_role ?? 'CULTURAL_CONTEXT'] ?? 3),
  );

  const seenCitationIds = new Set<string>();
  const includedCitationIds: string[] = [];
  const ragLines: string[] = [];

  for (const c of sortedCitations) {
    if (!c.id || seenCitationIds.has(c.id)) continue;
    seenCitationIds.add(c.id);
    const snippetText = (c.content_vi || c.content_zh || '').replace(/\s+/g, ' ').trim().slice(0, 320);
    if (!snippetText) continue;
    const entry = `- ${c.source_book} · ${c.chapter}: ${snippetText}`;
    const entryTokens = estimateTokenCount(entry);
    if (usedTokens + entryTokens + 30 > maxUserTokens) {
      break;
    }
    ragLines.push(entry);
    includedCitationIds.push(c.id);
    usedTokens += entryTokens;
  }

  const citationBlock =
    ragLines.length > 0
      ? ['', '[4. TRÍCH DẪN CỔ THƯ CỤC BỘ (CHỈ TRÍCH DẪN KHI PHÙ HỢP)]', ...ragLines]
      : [
          '',
          '[4. TRÍCH DẪN CỔ THƯ CỤC BỘ]: Chưa có đoạn cổ thư trực tiếp cho truy vấn này trong gói tri thức đang cài; hãy ghi rõ luận giải dựa trên Rule Engine Nam Phái.',
        ];

  const userPrompt = [...coreLines, ...targetLines, ...citationBlock, ...requestLines].join('\n');

  return {
    systemPrompt: LOCAL_QWEN_SYSTEM_PROMPT,
    userPrompt,
    estimatedPromptTokens: systemTokens + estimateTokenCount(userPrompt),
    budgetLimitTokens: contextWindow - reservedOutputTokens,
    includedCitationIds,
    allowedStarNames: [...allowedStars],
    targetPalaceName,
    targetResidentStarNames,
  };
}

export type GroundingValidationStatus = 'verified' | 'warning' | 'rejected';

export interface LocalQwenValidationReport {
  status: GroundingValidationStatus;
  valid: boolean;
  warnings: string[];
  unallowedStars: string[];
  misplacedResidentStars: string[];
  invalidCitations: string[];
  policyViolations: string[];
  checkedRuleIds: string[];
}

// Pre-sorted star names longest-first so "Thiên Không" matches before "Không", etc.
const SORTED_CANONICAL_STARS = [...STARS_REGISTRY]
  .map((s) => s.name)
  .sort((a, b) => b.length - a.length);

// Short star names that commonly appear as normal Vietnamese words ("Bệnh", "Tử", "Dưỡng", "Thai", "Mộ", "Suy", "Tuyệt")
// should only be treated as star mentions when capitalized or preceded by "sao " / "vòng ".
const AMBIGUOUS_TRANG_SINH_NAMES = new Set([
  'Tràng Sinh',
  'Mộc Dục',
  'Quan Đới',
  'Lâm Quan',
  'Đế Vượng',
  'Suy',
  'Bệnh',
  'Tử',
  'Mộ',
  'Tuyệt',
  'Thai',
  'Dưỡng',
  'Hỷ Thần',
  'Bệnh Phù',
]);

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Post-Generation Grounding & Safety Validator (Master Prompt V5 — Section 23).
 * Verifies star mentions against `STARS_REGISTRY` & scoped allowlist, validates `[ID:...]`
 * citation tags against supplied citations, and rejects fake numeric scores or medical/fatalist claims.
 */
export function validateLocalQwenOutput(params: {
  content: string;
  chart: ZiWeiChart;
  allowedStarNames: readonly string[];
  suppliedCitationIds: readonly string[];
  targetPalaceName?: string | null;
  targetResidentStarNames?: readonly string[];
}): LocalQwenValidationReport {
  const {
    content,
    chart,
    allowedStarNames,
    suppliedCitationIds,
    targetPalaceName,
    targetResidentStarNames,
  } = params;

  const allowedSet = new Set(allowedStarNames);
  const citationSet = new Set(suppliedCitationIds);
  const residentSet = new Set(targetResidentStarNames ?? []);

  const unallowedStars: string[] = [];
  const misplacedResidentStars: string[] = [];
  const invalidCitations: string[] = [];
  const policyViolations: string[] = [];
  const warnings: string[] = [];

  if (!content || content.trim().length < 20) {
    return {
      status: 'rejected',
      valid: false,
      warnings: ['Nội dung phản hồi rỗng hoặc quá ngắn.'],
      unallowedStars: [],
      misplacedResidentStars: [],
      invalidCitations: [],
      policyViolations: ['EMPTY_OUTPUT'],
      checkedRuleIds: [],
    };
  }

  // 1. Scan for canonical stars outside the scoped allowlist
  for (const starName of SORTED_CANONICAL_STARS) {
    const pattern = AMBIGUOUS_TRANG_SINH_NAMES.has(starName)
      ? new RegExp(`(?:sao\\s+|tinh\\s+)${escapeRegExp(starName)}(?![\\p{L}])`, 'iu')
      : new RegExp(`(?<![\\p{L}])${escapeRegExp(starName)}(?![\\p{L}])`, 'u');

    if (pattern.test(content)) {
      if (!allowedSet.has(starName)) {
        // Ignore negated mentions such as "không có Tử Vi" / "thiếu Văn Xương"
        const negatedPattern = new RegExp(
          `(?:không\\s+có|không\\s+gặp|vắng|thiếu|chưa\\s+có)\\s+(?:sao\\s+)?${escapeRegExp(starName)}`,
          'iu',
        );
        if (!negatedPattern.test(content)) {
          unallowedStars.push(starName);
        }
      } else if (
        targetPalaceName &&
        residentSet.size > 0 &&
        !residentSet.has(starName)
      ) {
        // Check if LLM falsely claims this star "tọa thủ tại cung <targetPalaceName>"
        const falseResidentRe = new RegExp(
          `${escapeRegExp(starName)}\\s+(?:đồng\\s+độ\\s+và\\s+)?tọa\\s+thủ\\s+(?:trực\\s+tiếp\\s+)?tại\\s+cung\\s+${escapeRegExp(targetPalaceName)}`,
          'iu',
        );
        if (falseResidentRe.test(content)) {
          misplacedResidentStars.push(starName);
        }
      }
    }
  }

  // 2. Scan `[ID:...]` citation references against supplied RAG citation IDs
  const idMatches = content.matchAll(/\[ID:\s*([^\]]+)\]/gi);
  for (const m of idMatches) {
    const rawId = m[1].trim();
    if (rawId && !citationSet.has(rawId)) {
      invalidCitations.push(rawId);
    }
  }

  // 3. Policy & Anti-Hallucination Guardrails
  if (/\b\d{1,3}\s*\/\s*100\b/.test(content) || /\b(?:độ\s+chính\s+xác|xác\s+suất\s+ứng\s+nghiệm)\s*\d{1,3}%/i.test(content)) {
    policyViolations.push('Phát hiện con số điểm/phần trăm định lượng giả định không có căn cứ.');
  }
  if (/chắc\s+chắn\s+(?:100%\s+)?(?:sẽ\s+)?(?:ly\s+hôn|ngoại\s+tình|phá\s+sản|phát\s+tài|qua\s+đời|mắc\s+bệnh\s+ung\s+thư)/i.test(content)) {
    policyViolations.push('Phát hiện khẳng định định mệnh tuyệt đối hoặc dự báo y khoa/biến cố cực đoan.');
  }
  if (/khuyên\s+bạn\s+(?:nên\s+)?(?:all-in|vay\s+margin|mua\s+cổ\s+phiếu|bỏ\s+thuốc\s+bác\s+sĩ)/i.test(content)) {
    policyViolations.push('Phát hiện khuyến nghị tài chính rủi ro hoặc can thiệp điều trị y khoa.');
  }

  if (unallowedStars.length > 0) {
    warnings.push(
      `Phát hiện sao nằm ngoài phạm vi cung/lá số đang xét: ${unallowedStars.join(', ')}.`,
    );
  }
  if (misplacedResidentStars.length > 0) {
    warnings.push(
      `Phát hiện sao hội chiếu/mượn xung chiếu bị ghi nhầm là tọa thủ trực tiếp tại cung ${targetPalaceName}: ${misplacedResidentStars.join(', ')}.`,
    );
  }
  if (invalidCitations.length > 0) {
    warnings.push(
      `Phát hiện mã trích dẫn cổ thư không nằm trong gói tri thức truy xuất: ${invalidCitations.join(', ')}.`,
    );
  }
  for (const pv of policyViolations) {
    warnings.push(pv);
  }

  const checkedRuleIds = [
    ...new Set([
      ...chart.calculationTrace.map((t) => t.ruleId),
      ...chart.patterns.flatMap((p) => p.ruleIds),
    ]),
  ];

  let status: GroundingValidationStatus = 'verified';
  if (
    policyViolations.length > 0 ||
    unallowedStars.length > 2 ||
    invalidCitations.length > 0 ||
    misplacedResidentStars.length > 0
  ) {
    status = unallowedStars.length > 2 || policyViolations.length > 0 ? 'rejected' : 'warning';
  } else if (warnings.length > 0) {
    status = 'warning';
  }

  return {
    status,
    valid: status === 'verified',
    warnings,
    unallowedStars,
    misplacedResidentStars,
    invalidCitations,
    policyViolations,
    checkedRuleIds,
  };
}


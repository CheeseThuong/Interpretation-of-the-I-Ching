/**
 * Master Prompt V4 — Sections 07, 22, 23:
 * Qwen Context Builder (separated by Evidence Role) & Backend Citation Validation.
 */
import type { EvidenceRole, RagCitation } from '../../types/rag.ts';

export interface StructuredRagContext {
  directRuleSources: RagCitation[];
  doctrinalSources: RagCitation[];
  culturalContext: RagCitation[];
  illustrativeReferences: RagCitation[];
  missingEvidenceNotes: string[];
  formattedPromptBlock: string;
}

export interface CitationValidationReport {
  valid: boolean;
  totalRetrieved: number;
  referencedIds: string[];
  verifiedIds: string[];
  unknownIds: string[];
  roleMisuseWarnings: string[];
  hasDirectRuleSupport: boolean;
  summary: string;
}

export function buildStructuredQwenRagContext(
  citations: RagCitation[],
  options: {
    moduleName: 'ziwei' | 'bazi' | 'iching' | 'meihua' | 'qimen' | 'library';
    knowledgeGapNote?: string | null;
    maxCharsPerExcerpt?: number;
  },
): StructuredRagContext {
  const maxExcerpt = options.maxCharsPerExcerpt ?? 240;

  const directRuleSources: RagCitation[] = [];
  const doctrinalSources: RagCitation[] = [];
  const culturalContext: RagCitation[] = [];
  const illustrativeReferences: RagCitation[] = [];

  for (const c of citations) {
    const role: EvidenceRole = c.evidence_role ?? (c.category === 'iching_core' ? 'DIRECT_RULE_SOURCE' : 'CULTURAL_CONTEXT');
    if (role === 'DIRECT_RULE_SOURCE') directRuleSources.push(c);
    else if (role === 'DOCTRINAL_SOURCE') doctrinalSources.push(c);
    else if (role === 'ILLUSTRATIVE_REFERENCE') illustrativeReferences.push(c);
    else culturalContext.push(c);
  }

  const missingEvidenceNotes: string[] = [];
  if (options.knowledgeGapNote) {
    missingEvidenceNotes.push(options.knowledgeGapNote);
  }
  if (
    directRuleSources.length === 0 &&
    (options.moduleName === 'ziwei' || options.moduleName === 'bazi' || options.moduleName === 'qimen')
  ) {
    missingEvidenceNotes.push(
      `Không có nguồn DIRECT_RULE_SOURCE chuyên ngành ${options.moduleName.toUpperCase()} trong kho cổ thư hiện tại; chỉ dựa trên dữ kiện tính toán tất định ở trên và dùng cổ thư bên dưới làm bối cảnh triết lý/văn hóa.`,
    );
  }

  const formatList = (items: RagCitation[]) =>
    items
      .map((c, idx) => {
        const excerpt = c.content_zh.replace(/\s+/g, ' ').slice(0, maxExcerpt);
        const provenance = c.source_path ? `${c.source_path} (${c.source_record_pointer ?? ''})` : c.source_book;
        return `  ${idx + 1}. [ID:${c.id}] 《${c.source_book}》— ${c.title} | Vai trò: ${c.evidence_role ?? 'CULTURAL_CONTEXT'} | Nguồn: ${provenance}\n     Nguyên văn: "${excerpt}${c.content_zh.length > maxExcerpt ? '…' : ''}"${c.content_vi ? `\n     Dịch/Nghĩa: ${c.content_vi.slice(0, 180)}` : ''}`;
      })
      .join('\n');

  const sections: string[] = [];
  sections.push('=== NGỮ CẢNH CỔ THƯ RAG (PHÂN TẦNG VAI TRÒ BẰNG CHỨNG) ===');
  sections.push(
    'QUY TẮC BẮT BUỘC: Khi trích dẫn nguồn bên dưới, ghi rõ [ID:<id>]. KHÔNG được dùng DOCTRINAL_SOURCE, CULTURAL_CONTEXT hay ILLUSTRATIVE_REFERENCE để chứng minh vị trí sao Tử Vi, Dụng Thần Bát Tự, hoặc tinh bàn Kỳ Môn.',
  );

  if (directRuleSources.length > 0) {
    sections.push('\n[1. DIRECT_RULE_SOURCE — Nguồn quy tắc/kinh văn trực tiếp]');
    sections.push(formatList(directRuleSources));
  }
  if (doctrinalSources.length > 0) {
    sections.push('\n[2. DOCTRINAL_SOURCE — Nguồn triết lý / đạo lý bổ trợ]');
    sections.push(formatList(doctrinalSources));
  }
  if (culturalContext.length > 0) {
    sections.push('\n[3. CULTURAL_CONTEXT — Bối cảnh văn hóa / cổ văn]');
    sections.push(formatList(culturalContext));
  }
  if (illustrativeReferences.length > 0) {
    sections.push('\n[4. ILLUSTRATIVE_REFERENCE — Thi ca / điển tích minh họa]');
    sections.push(formatList(illustrativeReferences));
  }
  if (missingEvidenceNotes.length > 0) {
    sections.push('\n[5. KHOẢNG TRỐNG DỮ LIỆU / GIỚI HẠN BẰNG CHỨNG]');
    for (const note of missingEvidenceNotes) {
      sections.push(`  - ${note}`);
    }
  }

  return {
    directRuleSources,
    doctrinalSources,
    culturalContext,
    illustrativeReferences,
    missingEvidenceNotes,
    formattedPromptBlock: sections.join('\n'),
  };
}

/**
 * Backend Citation Validation (Section 23):
 * Verifies every `[ID:...]` cited by Qwen exists in retrieved citations and checks
 * against improper use of literary/Confucian citations as direct astrology calculation proof.
 */
export function validateRagCitations(
  generatedText: string,
  retrievedCitations: RagCitation[],
  moduleName: 'ziwei' | 'bazi' | 'iching' | 'meihua' | 'qimen' | 'library',
): CitationValidationReport {
  const byId = new Map<string, RagCitation>();
  for (const c of retrievedCitations) {
    byId.set(c.id, c);
  }

  // Extract explicit [ID:xxx] references
  const matches = [...generatedText.matchAll(/\[ID:([a-zA-Z0-9_-]+)\]/g)];
  const referencedIds = Array.from(new Set(matches.map((m) => m[1])));
  const verifiedIds: string[] = [];
  const unknownIds: string[] = [];

  for (const id of referencedIds) {
    if (byId.has(id)) verifiedIds.push(id);
    else unknownIds.push(id);
  }

  const roleMisuseWarnings: string[] = [];
  if (moduleName === 'ziwei' || moduleName === 'bazi' || moduleName === 'qimen') {
    const misusePattern =
      /(luận ngữ|kinh thi|đường thi|sở từ|mạnh tử).{0,55}(quy định an sao|chứng minh vị trí sao|xác định dụng thần|an tinh bàn kỳ môn)/i;
    if (misusePattern.test(generatedText)) {
      roleMisuseWarnings.push(
        'Phát hiện cách diễn đạt dễ gây hiểu nhầm rằng cổ thư văn học/Nho gia là quy tắc an sao hoặc tính mệnh lý trực tiếp.',
      );
    }
  }

  const hasDirectRuleSupport = retrievedCitations.some((c) => c.evidence_role === 'DIRECT_RULE_SOURCE');
  const valid = unknownIds.length === 0 && roleMisuseWarnings.length === 0;

  return {
    valid,
    totalRetrieved: retrievedCitations.length,
    referencedIds,
    verifiedIds,
    unknownIds,
    roleMisuseWarnings,
    hasDirectRuleSupport,
    summary: valid
      ? `Hợp lệ: ${verifiedIds.length}/${referencedIds.length} mã trích dẫn xác minh khớp nguồn RAG (${retrievedCitations.length} nguồn cung cấp).`
      : `Cần rà soát: ${unknownIds.length} mã trích dẫn không tồn tại trong ngữ cảnh, ${roleMisuseWarnings.length} cảnh báo vai trò nguồn.`,
  };
}


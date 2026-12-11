/**
 * Master Prompt V4 — Sections 06, 07, 08, 09, 10, 12, 13:
 * Dataset-Specific JSON Parser Registry, Canonical Document Schema,
 * Full Provenance, Exact/Edition Deduplication, and Hierarchical Parent-Child Chunking.
 */
import type {
  CanonicalRagDocument,
  ClassicalRagChunk,
  EvidenceRole,
  RagDomain,
  RagSourceAlias,
} from '../../types/rag.ts';
import {
  normalizeClassicalText,
  stripBomAndNormalizeUnicode,
} from './normalize.ts';

export const PARSER_VERSION = '2.0.0';
export const CHUNKING_VERSION = '2.0.0';

export interface ParseContext {
  sourceRepository: string;
  sourceCommit: string;
  sourcePath: string; // relative path with forward slashes, e.g. '四书五经/daxue.json'
  license?: string;
  hashFn?: (input: string) => string;
}

export interface DatasetParserDefinition {
  id: string;
  version: string;
  collection: string;
  collectionVi: string;
  tier: 1 | 2 | 3 | 4;
  matches: (relativePath: string) => boolean;
  parse: (rawData: unknown, ctx: ParseContext) => CanonicalRagDocument[];
}

/**
 * Pure-TS deterministic 64-bit hex hash fallback (FNV-1a double lane) for browser/unit tests.
 * Node CLI passes `node:crypto` SHA-256 via `ctx.hashFn`.
 */
export function defaultHash(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x811c9dc5 ^ 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + i;
    h2 = Math.imul(h2, 0x01000193);
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

function makeGitHubBlobUrl(repoUrl: string, commit: string, relPath: string): string {
  const cleanRepo = repoUrl.replace(/\.git$/, '').replace(/\/$/, '');
  const encodedPath = relPath
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  return `${cleanRepo}/blob/${commit}/${encodedPath}`;
}

function asStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => (typeof item === 'string' ? stripBomAndNormalizeUnicode(item) : ''))
    .filter(Boolean);
}

function asOptionalString(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const s = stripBomAndNormalizeUnicode(val);
  return s.length > 0 ? s : null;
}

function buildDoc(params: {
  idPrefix: string;
  index: number;
  collection: string;
  collectionVi: string;
  tier: 1 | 2 | 3 | 4;
  workTitleOriginal: string;
  workTitleVi: string | null;
  authorOriginal: string | null;
  authorVi?: string | null;
  dynasty: string | null;
  chapter: string | null;
  section: string | null;
  paragraphs: string[];
  genre: string;
  domains: RagDomain[];
  topics: string[];
  evidenceRole: EvidenceRole;
  pointer: string;
  sourceEdition?: string | null;
  editionGroup?: string | null;
  ctx: ParseContext;
}): CanonicalRagDocument {
  const hashFn = params.ctx.hashFn ?? defaultHash;
  const originalText = params.paragraphs.join('\n');
  const normalizedText = normalizeClassicalText(originalText);
  const contentHash = hashFn(normalizedText || originalText);
  const shortHash = contentHash.slice(0, 8);
  const documentId = `doc_${params.idPrefix}_${String(params.index).padStart(4, '0')}_${shortHash}`;

  return {
    document_id: documentId,
    dataset_id: 'chinese-poetry',
    collection: params.collection,
    collection_vi: params.collectionVi,
    tier: params.tier,
    work_title_original: params.workTitleOriginal,
    work_title_vi: params.workTitleVi,
    author_original: params.authorOriginal,
    author_vi: params.authorVi ?? null,
    dynasty: params.dynasty,
    chapter: params.chapter,
    section: params.section,
    paragraph_count: params.paragraphs.length,
    original_text: originalText,
    normalized_text: normalizedText,
    sino_vietnamese: null,
    translation_vi: null,
    translation_status: 'untranslated',
    language: 'zh',
    genre: params.genre,
    domains: params.domains,
    topics: params.topics,
    evidence_role: params.evidenceRole,
    source_repository: params.ctx.sourceRepository,
    source_commit: params.ctx.sourceCommit,
    source_path: params.ctx.sourcePath,
    source_record_pointer: params.pointer,
    source_url: makeGitHubBlobUrl(
      params.ctx.sourceRepository,
      params.ctx.sourceCommit,
      params.ctx.sourcePath,
    ),
    source_edition: params.sourceEdition ?? null,
    edition_group: params.editionGroup ?? null,
    source_aliases: [],
    license: params.ctx.license ?? 'MIT (repository) / Classical Public Domain Texts',
    verification_status: 'verified_local_snapshot',
    content_hash: contentHash,
    parser_version: PARSER_VERSION,
    chunk_ids: [],
  };
}

// ============================================================================
// DATASET-SPECIFIC PARSERS (ALL 20 LOCAL FILES + TIER 3 EXTENSIBILITY)
// ============================================================================

const daxueParser: DatasetParserDefinition = {
  id: 'sishuwujing_daxue',
  version: PARSER_VERSION,
  collection: '四书五经',
  collectionVi: 'Tứ Thư Ngũ Kinh (bản cục bộ)',
  tier: 1,
  matches: (p) => p.endsWith('四书五经/daxue.json'),
  parse: (raw, ctx) => {
    const obj = raw as { chapter?: string; paragraphs?: unknown[] };
    const paragraphs = asStringArray(obj?.paragraphs);
    if (paragraphs.length === 0) return [];
    const chapter = asOptionalString(obj.chapter) ?? '大学';
    return [
      buildDoc({
        idPrefix: 'daxue',
        index: 1,
        collection: '四书五经',
        collectionVi: 'Tứ Thư Ngũ Kinh (bản cục bộ)',
        tier: 1,
        workTitleOriginal: '大学',
        workTitleVi: 'Đại Học',
        authorOriginal: '曾子 (truyền thống quy thuộc)',
        dynasty: 'Tiên Tần',
        chapter,
        section: null,
        paragraphs,
        genre: 'confucian_classic',
        domains: ['confucian_classics', 'classical_philosophy', 'self_cultivation', 'ethics'],
        topics: ['tu thân', 'tề gia', 'trị quốc', 'cách vật trí tri', 'đại học'],
        evidenceRole: 'DOCTRINAL_SOURCE',
        pointer: '$',
        ctx,
      }),
    ];
  },
};

const zhongyongParser: DatasetParserDefinition = {
  id: 'sishuwujing_zhongyong',
  version: PARSER_VERSION,
  collection: '四书五经',
  collectionVi: 'Tứ Thư Ngũ Kinh (bản cục bộ)',
  tier: 1,
  matches: (p) => p.endsWith('四书五经/zhongyong.json'),
  parse: (raw, ctx) => {
    const obj = raw as { chapter?: string; paragraphs?: unknown[] };
    const paragraphs = asStringArray(obj?.paragraphs);
    if (paragraphs.length === 0) return [];
    const chapter = asOptionalString(obj.chapter) ?? '中庸';
    return [
      buildDoc({
        idPrefix: 'zhongyong',
        index: 1,
        collection: '四书五经',
        collectionVi: 'Tứ Thư Ngũ Kinh (bản cục bộ)',
        tier: 1,
        workTitleOriginal: '中庸',
        workTitleVi: 'Trung Dung',
        authorOriginal: '子思 (truyền thống quy thuộc)',
        dynasty: 'Tiên Tần',
        chapter,
        section: null,
        paragraphs,
        genre: 'confucian_classic',
        domains: ['confucian_classics', 'classical_philosophy', 'self_cultivation', 'ethics'],
        topics: ['trung dung', 'thiên mệnh', 'thận độc', 'chí thành', 'trung hòa'],
        evidenceRole: 'DOCTRINAL_SOURCE',
        pointer: '$',
        ctx,
      }),
    ];
  },
};

const mengziParser: DatasetParserDefinition = {
  id: 'sishuwujing_mengzi',
  version: PARSER_VERSION,
  collection: '四书五经',
  collectionVi: 'Tứ Thư Ngũ Kinh (bản cục bộ)',
  tier: 1,
  matches: (p) => p.endsWith('四书五经/mengzi.json'),
  parse: (raw, ctx) => {
    if (!Array.isArray(raw)) return [];
    const docs: CanonicalRagDocument[] = [];
    raw.forEach((item, idx) => {
      const rec = item as { chapter?: string; paragraphs?: unknown[] };
      const paragraphs = asStringArray(rec?.paragraphs);
      if (paragraphs.length === 0) return;
      const chapter = asOptionalString(rec.chapter) ?? `Chương ${idx + 1}`;
      docs.push(
        buildDoc({
          idPrefix: 'mengzi',
          index: idx + 1,
          collection: '四书五经',
          collectionVi: 'Tứ Thư Ngũ Kinh (bản cục bộ)',
          tier: 1,
          workTitleOriginal: `孟子·${chapter}`,
          workTitleVi: `Mạnh Tử — ${chapter}`,
          authorOriginal: '孟子',
          authorVi: 'Mạnh Tử',
          dynasty: 'Chiến Quốc',
          chapter,
          section: null,
          paragraphs,
          genre: 'confucian_classic',
          domains: ['confucian_classics', 'classical_philosophy', 'ethics', 'self_cultivation'],
          topics: ['mạnh tử', 'nhân nghĩa', 'nhân chính', 'tính thiện', 'hạo nhiên chi khí'],
          evidenceRole: 'DOCTRINAL_SOURCE',
          pointer: `$[${idx}]`,
          ctx,
        }),
      );
    });
    return docs;
  },
};

const lunyuParser: DatasetParserDefinition = {
  id: 'lunyu_chapters',
  version: PARSER_VERSION,
  collection: '论语',
  collectionVi: 'Luận Ngữ',
  tier: 1,
  matches: (p) => p.endsWith('论语/lunyu.json'),
  parse: (raw, ctx) => {
    if (!Array.isArray(raw)) return [];
    const docs: CanonicalRagDocument[] = [];
    raw.forEach((item, idx) => {
      const rec = item as { chapter?: string; paragraphs?: unknown[] };
      const paragraphs = asStringArray(rec?.paragraphs);
      if (paragraphs.length === 0) return;
      const chapter = asOptionalString(rec.chapter) ?? `Thiên ${idx + 1}`;
      docs.push(
        buildDoc({
          idPrefix: 'lunyu',
          index: idx + 1,
          collection: '论语',
          collectionVi: 'Luận Ngữ',
          tier: 1,
          workTitleOriginal: `论语·${chapter}`,
          workTitleVi: `Luận Ngữ — ${chapter}`,
          authorOriginal: '孔子及弟子',
          authorVi: 'Khổng Tử & môn đệ',
          dynasty: 'Xuân Thu',
          chapter,
          section: null,
          paragraphs,
          genre: 'confucian_classic',
          domains: ['confucian_classics', 'classical_philosophy', 'ethics', 'self_cultivation'],
          topics: ['luận ngữ', 'khổng tử', 'quân tử', 'nhân nghĩa', 'tu thân', 'học tập'],
          evidenceRole: 'DOCTRINAL_SOURCE',
          pointer: `$[${idx}]`,
          ctx,
        }),
      );
    });
    return docs;
  },
};

const shijingParser: DatasetParserDefinition = {
  id: 'shijing_poems',
  version: PARSER_VERSION,
  collection: '诗经',
  collectionVi: 'Kinh Thi',
  tier: 1,
  matches: (p) => p.endsWith('诗经/shijing.json'),
  parse: (raw, ctx) => {
    if (!Array.isArray(raw)) return [];
    const docs: CanonicalRagDocument[] = [];
    raw.forEach((item, idx) => {
      const rec = item as { title?: string; chapter?: string; section?: string; content?: unknown[] };
      const paragraphs = asStringArray(rec?.content);
      if (paragraphs.length === 0) return;
      const title = asOptionalString(rec.title) ?? `Bài ${idx + 1}`;
      const chapter = asOptionalString(rec.chapter);
      const section = asOptionalString(rec.section);
      docs.push(
        buildDoc({
          idPrefix: 'shijing',
          index: idx + 1,
          collection: '诗经',
          collectionVi: 'Kinh Thi',
          tier: 1,
          workTitleOriginal: title,
          workTitleVi: `Kinh Thi — ${title}`,
          authorOriginal: null,
          dynasty: 'Tây Chu — Xuân Thu',
          chapter,
          section,
          paragraphs,
          genre: 'classical_poetry',
          domains: ['shijing', 'confucian_classics', 'cultural_reference'],
          topics: ['kinh thi', 'thi kinh', chapter ?? '', section ?? ''].filter(Boolean),
          evidenceRole: 'ILLUSTRATIVE_REFERENCE',
          pointer: `$[${idx}]`,
          ctx,
        }),
      );
    });
    return docs;
  },
};

const chuciParser: DatasetParserDefinition = {
  id: 'chuci_poems',
  version: PARSER_VERSION,
  collection: '楚辞',
  collectionVi: 'Sở Từ',
  tier: 1,
  matches: (p) => p.endsWith('楚辞/chuci.json'),
  parse: (raw, ctx) => {
    if (!Array.isArray(raw)) return [];
    const docs: CanonicalRagDocument[] = [];
    raw.forEach((item, idx) => {
      const rec = item as { title?: string; section?: string; author?: string; content?: unknown[] };
      const paragraphs = asStringArray(rec?.content);
      if (paragraphs.length === 0) return;
      const title = asOptionalString(rec.title) ?? `Thiên ${idx + 1}`;
      const section = asOptionalString(rec.section);
      const author = asOptionalString(rec.author);
      docs.push(
        buildDoc({
          idPrefix: 'chuci',
          index: idx + 1,
          collection: '楚辞',
          collectionVi: 'Sở Từ',
          tier: 1,
          workTitleOriginal: title,
          workTitleVi: `Sở Từ — ${title}`,
          authorOriginal: author,
          dynasty: 'Chiến Quốc — Hán',
          chapter: section,
          section,
          paragraphs,
          genre: 'chuci_verse',
          domains: ['chuci', 'cultural_reference'],
          topics: ['sở từ', 'khuất nguyên', section ?? ''].filter(Boolean),
          evidenceRole: 'ILLUSTRATIVE_REFERENCE',
          pointer: `$[${idx}]`,
          ctx,
        }),
      );
    });
    return docs;
  },
};

const youmengyingParser: DatasetParserDefinition = {
  id: 'youmengying_aphorisms',
  version: PARSER_VERSION,
  collection: '幽梦影',
  collectionVi: 'U Mộng Ảnh',
  tier: 2,
  matches: (p) => p.endsWith('幽梦影/youmengying.json'),
  parse: (raw, ctx) => {
    if (!Array.isArray(raw)) return [];
    const docs: CanonicalRagDocument[] = [];
    raw.forEach((item, idx) => {
      const rec = item as { content?: string; comment?: unknown[] };
      const main = asOptionalString(rec?.content);
      if (!main) return;
      const comments = asStringArray(rec?.comment);
      const paragraphs = comments.length > 0 ? [main, ...comments.map((c) => `【评】${c}`)] : [main];
      docs.push(
        buildDoc({
          idPrefix: 'youmengying',
          index: idx + 1,
          collection: '幽梦影',
          collectionVi: 'U Mộng Ảnh',
          tier: 2,
          workTitleOriginal: `幽梦影·第${idx + 1}则`,
          workTitleVi: `U Mộng Ảnh — Tắc ${idx + 1}`,
          authorOriginal: '张潮',
          authorVi: 'Trương Triều',
          dynasty: 'Thanh',
          chapter: `Tắc ${idx + 1}`,
          section: null,
          paragraphs,
          genre: 'aphorism_commentary',
          domains: ['classical_prose', 'self_cultivation', 'literary_commentary', 'cultural_reference'],
          topics: ['u mộng ảnh', 'trương triều', 'tu dưỡng', 'nhân sinh'],
          evidenceRole: 'CULTURAL_CONTEXT',
          pointer: `$[${idx}]`,
          ctx,
        }),
      );
    });
    return docs;
  },
};

const guwenguanzhiParser: DatasetParserDefinition = {
  id: 'mengxue_guwenguanzhi',
  version: PARSER_VERSION,
  collection: '蒙学',
  collectionVi: 'Mông Học & Cổ Văn',
  tier: 2,
  matches: (p) => p.endsWith('蒙学/guwenguanzhi.json'),
  parse: (raw, ctx) => {
    const root = raw as {
      title?: string;
      content?: Array<{
        title?: string;
        content?: Array<{ chapter?: string; source?: string; author?: string; paragraphs?: unknown[] }>;
      }>;
    };
    if (!Array.isArray(root?.content)) return [];
    const docs: CanonicalRagDocument[] = [];
    let seq = 0;
    root.content.forEach((vol, vIdx) => {
      const volTitle = asOptionalString(vol?.title) ?? `Quyển ${vIdx + 1}`;
      const entries = Array.isArray(vol?.content) ? vol.content : [];
      entries.forEach((entry, eIdx) => {
        const paragraphs = asStringArray(entry?.paragraphs);
        if (paragraphs.length === 0) return;
        seq += 1;
        const chapter = asOptionalString(entry.chapter) ?? `Bài ${seq}`;
        const author = asOptionalString(entry.author);
        const source = asOptionalString(entry.source);
        docs.push(
          buildDoc({
            idPrefix: 'guwenguanzhi',
            index: seq,
            collection: '蒙学',
            collectionVi: 'Cổ Văn Quan Chỉ',
            tier: 2,
            workTitleOriginal: chapter,
            workTitleVi: `Cổ Văn Quan Chỉ — ${chapter}`,
            authorOriginal: author,
            dynasty: source,
            chapter: volTitle,
            section: source,
            paragraphs,
            genre: 'classical_prose',
            domains: ['classical_prose', 'classical_philosophy', 'cultural_reference'],
            topics: ['cổ văn quan chỉ', volTitle, source ?? ''].filter(Boolean),
            evidenceRole: 'CULTURAL_CONTEXT',
            pointer: `$.content[${vIdx}].content[${eIdx}]`,
            ctx,
          }),
        );
      });
    });
    return docs;
  },
};

const tangshi300Parser: DatasetParserDefinition = {
  id: 'mengxue_tangshisanbaishou',
  version: PARSER_VERSION,
  collection: '蒙学',
  collectionVi: 'Đường Thi Tam Bách Thủ',
  tier: 2,
  matches: (p) => p.endsWith('蒙学/tangshisanbaishou.json'),
  parse: (raw, ctx) => {
    const root = raw as {
      title?: string;
      content?: Array<{
        type?: string;
        content?: Array<{ chapter?: string; subchapter?: string; author?: string; paragraphs?: unknown[] }>;
      }>;
    };
    if (!Array.isArray(root?.content)) return [];
    const docs: CanonicalRagDocument[] = [];
    let seq = 0;
    root.content.forEach((group, gIdx) => {
      const poeticForm = asOptionalString(group?.type) ?? `Thể ${gIdx + 1}`;
      const entries = Array.isArray(group?.content) ? group.content : [];
      entries.forEach((entry, eIdx) => {
        const paragraphs = asStringArray(entry?.paragraphs);
        if (paragraphs.length === 0) return;
        seq += 1;
        const baseTitle = asOptionalString(entry.chapter) ?? `Bài ${seq}`;
        const sub = asOptionalString(entry.subchapter);
        const fullTitle = sub ? `${baseTitle}·${sub}` : baseTitle;
        const author = asOptionalString(entry.author);
        docs.push(
          buildDoc({
            idPrefix: 'tangshi300',
            index: seq,
            collection: '蒙学',
            collectionVi: 'Đường Thi Tam Bách Thủ',
            tier: 2,
            workTitleOriginal: fullTitle,
            workTitleVi: `Đường Thi Tam Bách Thủ — ${fullTitle}`,
            authorOriginal: author,
            dynasty: 'Đường',
            chapter: poeticForm,
            section: sub,
            paragraphs,
            genre: 'tang_poetry',
            domains: ['tang_poetry', 'cultural_reference'],
            topics: ['đường thi', 'đường thi tam bách thủ', poeticForm, author ?? ''].filter(Boolean),
            evidenceRole: 'ILLUSTRATIVE_REFERENCE',
            pointer: `$.content[${gIdx}].content[${eIdx}]`,
            sourceEdition: 'tangshisanbaishou',
            ctx,
          }),
        );
      });
    });
    return docs;
  },
};

const qianjiashiParser: DatasetParserDefinition = {
  id: 'mengxue_qianjiashi',
  version: PARSER_VERSION,
  collection: '蒙学',
  collectionVi: 'Thiên Gia Thi',
  tier: 2,
  matches: (p) => p.endsWith('蒙学/qianjiashi.json'),
  parse: (raw, ctx) => {
    const root = raw as {
      title?: string;
      content?: Array<{
        type?: string;
        content?: Array<{
          chapter?: string;
          author?: string;
          paragraphs?: Array<string | { subchapter?: string; paragraphs?: unknown[] }>;
        }>;
      }>;
    };
    if (!Array.isArray(root?.content)) return [];
    const docs: CanonicalRagDocument[] = [];
    let seq = 0;
    root.content.forEach((group, gIdx) => {
      const poeticForm = asOptionalString(group?.type) ?? `Thể ${gIdx + 1}`;
      const entries = Array.isArray(group?.content) ? group.content : [];
      entries.forEach((entry, eIdx) => {
        const title = asOptionalString(entry.chapter) ?? `Bài ${seq + 1}`;
        const author = asOptionalString(entry.author);
        const rawParas = Array.isArray(entry?.paragraphs) ? entry.paragraphs : [];

        // Handle nested multi-poem series: paragraphs: [{ subchapter, paragraphs: string[] }]
        const isNestedSubpoems =
          rawParas.length > 0 &&
          typeof rawParas[0] === 'object' &&
          rawParas[0] !== null &&
          'paragraphs' in rawParas[0];

        if (isNestedSubpoems) {
          rawParas.forEach((sub, sIdx) => {
            if (!sub || typeof sub !== 'object') return;
            const subObj = sub as { subchapter?: string; paragraphs?: unknown[] };
            const subParas = asStringArray(subObj.paragraphs);
            if (subParas.length === 0) return;
            seq += 1;
            const subTitle = asOptionalString(subObj.subchapter);
            const fullTitle = subTitle ? `${title}·${subTitle}` : title;
            docs.push(
              buildDoc({
                idPrefix: 'qianjiashi',
                index: seq,
                collection: '蒙学',
                collectionVi: 'Thiên Gia Thi',
                tier: 2,
                workTitleOriginal: fullTitle,
                workTitleVi: `Thiên Gia Thi — ${fullTitle}`,
                authorOriginal: author,
                dynasty: author?.includes('唐') ? 'Đường' : author?.includes('宋') ? 'Tống' : 'Đường — Tống',
                chapter: poeticForm,
                section: subTitle,
                paragraphs: subParas,
                genre: 'classical_poetry',
                domains: ['tang_poetry', 'song_poetry', 'cultural_reference'],
                topics: ['thiên gia thi', poeticForm, author ?? ''].filter(Boolean),
                evidenceRole: 'ILLUSTRATIVE_REFERENCE',
                pointer: `$.content[${gIdx}].content[${eIdx}].paragraphs[${sIdx}]`,
                sourceEdition: 'qianjiashi',
                ctx,
              }),
            );
          });
          return;
        }

        const paragraphs = asStringArray(rawParas);
        if (paragraphs.length === 0) return;
        seq += 1;
        docs.push(
          buildDoc({
            idPrefix: 'qianjiashi',
            index: seq,
            collection: '蒙学',
            collectionVi: 'Thiên Gia Thi',
            tier: 2,
            workTitleOriginal: title,
            workTitleVi: `Thiên Gia Thi — ${title}`,
            authorOriginal: author,
            dynasty: author?.includes('唐') ? 'Đường' : author?.includes('宋') ? 'Tống' : 'Đường — Tống',
            chapter: poeticForm,
            section: null,
            paragraphs,
            genre: 'classical_poetry',
            domains: ['tang_poetry', 'song_poetry', 'cultural_reference'],
            topics: ['thiên gia thi', poeticForm, author ?? ''].filter(Boolean),
            evidenceRole: 'ILLUSTRATIVE_REFERENCE',
            pointer: `$.content[${gIdx}].content[${eIdx}]`,
            sourceEdition: 'qianjiashi',
            ctx,
          }),
        );
      });
    });
    return docs;
  },
};

const youxueqionglinParser: DatasetParserDefinition = {
  id: 'mengxue_youxueqionglin',
  version: PARSER_VERSION,
  collection: '蒙学',
  collectionVi: 'Ấu Học Quỳnh Lâm',
  tier: 2,
  matches: (p) => p.endsWith('蒙学/youxueqionglin.json'),
  parse: (raw, ctx) => {
    const root = raw as {
      author?: string;
      content?: Array<{
        title?: string;
        content?: Array<{ chapter?: string; paragraphs?: unknown[] }>;
      }>;
    };
    if (!Array.isArray(root?.content)) return [];
    const author = asOptionalString(root.author) ?? '程登吉';
    const docs: CanonicalRagDocument[] = [];
    let seq = 0;
    root.content.forEach((vol, vIdx) => {
      const volTitle = asOptionalString(vol?.title) ?? `Quyển ${vIdx + 1}`;
      const entries = Array.isArray(vol?.content) ? vol.content : [];
      entries.forEach((entry, eIdx) => {
        const paragraphs = asStringArray(entry?.paragraphs);
        if (paragraphs.length === 0) return;
        seq += 1;
        const chapter = asOptionalString(entry.chapter) ?? `Mục ${seq}`;
        docs.push(
          buildDoc({
            idPrefix: 'youxue',
            index: seq,
            collection: '蒙学',
            collectionVi: 'Ấu Học Quỳnh Lâm',
            tier: 2,
            workTitleOriginal: `幼学琼林·${chapter}`,
            workTitleVi: `Ấu Học Quỳnh Lâm — ${chapter}`,
            authorOriginal: author,
            dynasty: 'Minh',
            chapter,
            section: volTitle,
            paragraphs,
            genre: 'encyclopedic_primer',
            domains: ['cultural_reference', 'classical_prose', 'ethics'],
            topics: ['ấu học quỳnh lâm', chapter, volTitle],
            evidenceRole: 'CULTURAL_CONTEXT',
            pointer: `$.content[${vIdx}].content[${eIdx}]`,
            ctx,
          }),
        );
      });
    });
    return docs;
  },
};

const shenglvqimengParser: DatasetParserDefinition = {
  id: 'mengxue_shenglvqimeng',
  version: PARSER_VERSION,
  collection: '蒙学',
  collectionVi: 'Thanh Luật Khải Mông',
  tier: 2,
  matches: (p) => p.endsWith('蒙学/shenglvqimeng.json'),
  parse: (raw, ctx) => {
    const root = raw as {
      author?: string;
      content?: Array<{
        title?: string;
        content?: Array<{ chapter?: string; paragraphs?: unknown[] }>;
      }>;
    };
    if (!Array.isArray(root?.content)) return [];
    const author = asOptionalString(root.author) ?? '车万育';
    const docs: CanonicalRagDocument[] = [];
    let seq = 0;
    root.content.forEach((vol, vIdx) => {
      const volTitle = asOptionalString(vol?.title) ?? `Quyển ${vIdx + 1}`;
      const entries = Array.isArray(vol?.content) ? vol.content : [];
      entries.forEach((entry, eIdx) => {
        const paragraphs = asStringArray(entry?.paragraphs);
        if (paragraphs.length === 0) return;
        seq += 1;
        const chapter = asOptionalString(entry.chapter) ?? `Vận ${seq}`;
        docs.push(
          buildDoc({
            idPrefix: 'shenglv',
            index: seq,
            collection: '蒙学',
            collectionVi: 'Thanh Luật Khải Mông',
            tier: 2,
            workTitleOriginal: `声律启蒙·${volTitle}·${chapter}`,
            workTitleVi: `Thanh Luật Khải Mông — ${volTitle} (${chapter})`,
            authorOriginal: author,
            dynasty: 'Thanh',
            chapter,
            section: volTitle,
            paragraphs,
            genre: 'rhyme_primer',
            domains: ['cultural_reference', 'literary_commentary'],
            topics: ['thanh luật khải mông', 'đối ngẫu', chapter],
            evidenceRole: 'ILLUSTRATIVE_REFERENCE',
            pointer: `$.content[${vIdx}].content[${eIdx}]`,
            ctx,
          }),
        );
      });
    });
    return docs;
  },
};

const diziguiParser: DatasetParserDefinition = {
  id: 'mengxue_dizigui',
  version: PARSER_VERSION,
  collection: '蒙学',
  collectionVi: 'Đệ Tử Quy',
  tier: 2,
  matches: (p) => p.endsWith('蒙学/dizigui.json'),
  parse: (raw, ctx) => {
    const root = raw as {
      author?: string;
      content?: Array<{ chapter?: string; paragraphs?: unknown[] }>;
    };
    if (!Array.isArray(root?.content)) return [];
    const author = asOptionalString(root.author) ?? '李毓秀';
    const docs: CanonicalRagDocument[] = [];
    root.content.forEach((entry, idx) => {
      const paragraphs = asStringArray(entry?.paragraphs);
      if (paragraphs.length === 0) return;
      const chapter = asOptionalString(entry.chapter) ?? `Chương ${idx + 1}`;
      docs.push(
        buildDoc({
          idPrefix: 'dizigui',
          index: idx + 1,
          collection: '蒙学',
          collectionVi: 'Đệ Tử Quy',
          tier: 2,
          workTitleOriginal: `弟子规·${chapter}`,
          workTitleVi: `Đệ Tử Quy — ${chapter}`,
          authorOriginal: author,
          dynasty: 'Thanh',
          chapter,
          section: null,
          paragraphs,
          genre: 'ethical_primer',
          domains: ['ethics', 'self_cultivation', 'confucian_classics'],
          topics: ['đệ tử quy', 'hiếu đễ', 'tu thân', chapter],
          evidenceRole: 'DOCTRINAL_SOURCE',
          pointer: `$.content[${idx}]`,
          ctx,
        }),
      );
    });
    return docs;
  },
};

const zengguangParser: DatasetParserDefinition = {
  id: 'mengxue_zengguangxianwen',
  version: PARSER_VERSION,
  collection: '蒙学',
  collectionVi: 'Tăng Quảng Hiền Văn',
  tier: 2,
  matches: (p) => p.endsWith('蒙学/zengguangxianwen.json'),
  parse: (raw, ctx) => {
    const root = raw as {
      author?: string;
      content?: Array<{ chapter?: string; paragraphs?: unknown[] }>;
    };
    if (!Array.isArray(root?.content)) return [];
    const author = asOptionalString(root.author);
    const docs: CanonicalRagDocument[] = [];
    root.content.forEach((entry, idx) => {
      const paragraphs = asStringArray(entry?.paragraphs);
      if (paragraphs.length === 0) return;
      const chapter = asOptionalString(entry.chapter) ?? `Phần ${idx + 1}`;
      docs.push(
        buildDoc({
          idPrefix: 'zengguang',
          index: idx + 1,
          collection: '蒙学',
          collectionVi: 'Tăng Quảng Hiền Văn',
          tier: 2,
          workTitleOriginal: `增广贤文·${chapter}`,
          workTitleVi: `Tăng Quảng Hiền Văn — ${chapter}`,
          authorOriginal: author,
          dynasty: 'Minh — Thanh',
          chapter,
          section: null,
          paragraphs,
          genre: 'proverb_collection',
          domains: ['ethics', 'self_cultivation', 'cultural_reference'],
          topics: ['tăng quảng hiền văn', 'cách ngôn', 'xử thế'],
          evidenceRole: 'DOCTRINAL_SOURCE',
          pointer: `$.content[${idx}]`,
          ctx,
        }),
      );
    });
    return docs;
  },
};

const wenzimengqiuParser: DatasetParserDefinition = {
  id: 'mengxue_wenzimengqiu',
  version: PARSER_VERSION,
  collection: '蒙学',
  collectionVi: 'Văn Tự Mông Cầu',
  tier: 2,
  matches: (p) => p.endsWith('蒙学/wenzimengqiu.json'),
  parse: (raw, ctx) => {
    const root = raw as {
      author?: string;
      preface?: string;
      content?: Array<{ title?: string; paragraphs?: unknown[] }>;
    };
    if (!Array.isArray(root?.content)) return [];
    const author = asOptionalString(root.author) ?? '王筠';
    const docs: CanonicalRagDocument[] = [];
    let seq = 0;

    const preface = asOptionalString(root.preface);
    if (preface) {
      seq += 1;
      docs.push(
        buildDoc({
          idPrefix: 'wenzimengqiu',
          index: seq,
          collection: '蒙学',
          collectionVi: 'Văn Tự Mông Cầu',
          tier: 2,
          workTitleOriginal: '文字蒙求·序',
          workTitleVi: 'Văn Tự Mông Cầu — Tự',
          authorOriginal: author,
          dynasty: 'Thanh',
          chapter: '序',
          section: null,
          paragraphs: [preface],
          genre: 'philology_primer',
          domains: ['cultural_reference', 'literary_commentary'],
          topics: ['văn tự mông cầu', 'văn tự học', 'lục thư'],
          evidenceRole: 'CULTURAL_CONTEXT',
          pointer: '$.preface',
          ctx,
        }),
      );
    }

    root.content.forEach((entry, idx) => {
      const paragraphs = asStringArray(entry?.paragraphs);
      if (paragraphs.length === 0) return;
      seq += 1;
      const chapter = asOptionalString(entry.title) ?? `Quyển ${idx + 1}`;
      docs.push(
        buildDoc({
          idPrefix: 'wenzimengqiu',
          index: seq,
          collection: '蒙学',
          collectionVi: 'Văn Tự Mông Cầu',
          tier: 2,
          workTitleOriginal: `文字蒙求·${chapter}`,
          workTitleVi: `Văn Tự Mông Cầu — ${chapter}`,
          authorOriginal: author,
          dynasty: 'Thanh',
          chapter,
          section: null,
          paragraphs,
          genre: 'philology_primer',
          domains: ['cultural_reference', 'literary_commentary'],
          topics: ['văn tự mông cầu', 'chữ hán', chapter],
          evidenceRole: 'CULTURAL_CONTEXT',
          pointer: `$.content[${idx}]`,
          ctx,
        }),
      );
    });
    return docs;
  },
};

function makeSingleWorkParagraphsParser(config: {
  id: string;
  fileSuffix: string;
  idPrefix: string;
  collectionVi: string;
  workTitleOriginal: string;
  workTitleVi: string;
  defaultAuthor: string | null;
  dynasty: string | null;
  genre: string;
  domains: RagDomain[];
  topics: string[];
  evidenceRole: EvidenceRole;
  sourceEdition?: string | null;
  editionGroup?: string | null;
}): DatasetParserDefinition {
  return {
    id: config.id,
    version: PARSER_VERSION,
    collection: '蒙学',
    collectionVi: config.collectionVi,
    tier: 2,
    matches: (p) => p.endsWith(config.fileSuffix),
    parse: (raw, ctx) => {
      const obj = raw as {
        title?: string;
        author?: string;
        paragraphs?: unknown[];
      };
      const paragraphs = asStringArray(obj?.paragraphs);
      if (paragraphs.length === 0) return [];
      const title = asOptionalString(obj.title) ?? config.workTitleOriginal;
      const author = asOptionalString(obj.author) ?? config.defaultAuthor;
      return [
        buildDoc({
          idPrefix: config.idPrefix,
          index: 1,
          collection: '蒙学',
          collectionVi: config.collectionVi,
          tier: 2,
          workTitleOriginal: title,
          workTitleVi: config.workTitleVi,
          authorOriginal: author,
          dynasty: config.dynasty,
          chapter: title,
          section: null,
          paragraphs,
          genre: config.genre,
          domains: config.domains,
          topics: config.topics,
          evidenceRole: config.evidenceRole,
          pointer: '$',
          sourceEdition: config.sourceEdition ?? null,
          editionGroup: config.editionGroup ?? null,
          ctx,
        }),
      ];
    },
  };
}

const zhuzijiaxunParser = makeSingleWorkParagraphsParser({
  id: 'mengxue_zhuzijiaxun',
  fileSuffix: '蒙学/zhuzijiaxun.json',
  idPrefix: 'zhuzijiaxun',
  collectionVi: 'Chu Tử Gia Huấn',
  workTitleOriginal: '朱子家训',
  workTitleVi: 'Chu Tử Gia Huấn (Chu Bách Lư)',
  defaultAuthor: '朱用纯',
  dynasty: 'Minh — Thanh',
  genre: 'family_precepts',
  domains: ['ethics', 'self_cultivation', 'cultural_reference'],
  topics: ['chu tử gia huấn', 'tề gia', 'tu thân', 'cần kiệm'],
  evidenceRole: 'DOCTRINAL_SOURCE',
});

const sanzijingTraditionalParser = makeSingleWorkParagraphsParser({
  id: 'mengxue_sanzijing_traditional',
  fileSuffix: '蒙学/sanzijing-traditional.json',
  idPrefix: 'sanzijing_trad',
  collectionVi: 'Tam Tự Kinh (Bản Truyền Thống)',
  workTitleOriginal: '三字经',
  workTitleVi: 'Tam Tự Kinh (Bản Truyền Thống)',
  defaultAuthor: '王应麟',
  dynasty: 'Tống',
  genre: 'ethical_primer',
  domains: ['ethics', 'confucian_classics', 'cultural_reference'],
  topics: ['tam tự kinh', 'nhân chi sơ', 'tính bản thiện'],
  evidenceRole: 'DOCTRINAL_SOURCE',
  sourceEdition: 'traditional',
  editionGroup: 'sanzijing',
});

const sanzijingNewParser = makeSingleWorkParagraphsParser({
  id: 'mengxue_sanzijing_new',
  fileSuffix: '蒙学/sanzijing-new.json',
  idPrefix: 'sanzijing_new',
  collectionVi: 'Tam Tự Kinh (Bản Tân Biên)',
  workTitleOriginal: '三字经（新版）',
  workTitleVi: 'Tam Tự Kinh (Bản Tân Biên)',
  defaultAuthor: '王应麟 (hiệu đính)',
  dynasty: 'Tống (hiện đại hiệu đính)',
  genre: 'ethical_primer',
  domains: ['ethics', 'confucian_classics', 'cultural_reference'],
  topics: ['tam tự kinh', 'nhân chi sơ', 'bản tân biên'],
  evidenceRole: 'DOCTRINAL_SOURCE',
  sourceEdition: 'new',
  editionGroup: 'sanzijing',
});

const qianziwenParser = makeSingleWorkParagraphsParser({
  id: 'mengxue_qianziwen',
  fileSuffix: '蒙学/qianziwen.json',
  idPrefix: 'qianziwen',
  collectionVi: 'Thiên Tự Văn',
  workTitleOriginal: '千字文',
  workTitleVi: 'Thiên Tự Văn',
  defaultAuthor: '周兴嗣',
  dynasty: 'Nam Bắc Triều',
  genre: 'classical_primer',
  domains: ['cultural_reference', 'ethics', 'classical_prose'],
  topics: ['thiên tự văn', 'thiên địa huyền hoàng', 'lịch sử'],
  evidenceRole: 'CULTURAL_CONTEXT',
});

const baijiaxingParser = makeSingleWorkParagraphsParser({
  id: 'mengxue_baijiaxing',
  fileSuffix: '蒙学/baijiaxing.json',
  idPrefix: 'baijiaxing',
  collectionVi: 'Bách Gia Tính',
  workTitleOriginal: '百家姓',
  workTitleVi: 'Bách Gia Tính',
  defaultAuthor: null,
  dynasty: 'Tống',
  genre: 'surname_primer',
  domains: ['cultural_reference'],
  topics: ['bách gia tính', 'họ tộc', 'văn hóa'],
  evidenceRole: 'CULTURAL_CONTEXT',
});

/**
 * Dedicated Tier-3 Parsers (Master Prompt V4.1 Section 12 — verified against actual JSON schemas)
 */

const yuanquParser: DatasetParserDefinition = {
  id: 'tier3_yuanqu',
  version: PARSER_VERSION,
  collection: '元曲',
  collectionVi: 'Nguyên Khúc',
  tier: 3,
  matches: (p) => p.endsWith('元曲/yuanqu.json'),
  parse: (raw, ctx) => {
    if (!Array.isArray(raw)) return [];
    const docs: CanonicalRagDocument[] = [];
    raw.forEach((item, idx) => {
      const rec = item as { title?: string; author?: string; dynasty?: string; paragraphs?: unknown[] };
      const paragraphs = asStringArray(rec?.paragraphs);
      if (paragraphs.length === 0) return;
      const title = asOptionalString(rec.title) ?? `Khúc ${idx + 1}`;
      const author = asOptionalString(rec.author);
      docs.push(
        buildDoc({
          idPrefix: 'yuanqu',
          index: idx + 1,
          collection: '元曲',
          collectionVi: 'Nguyên Khúc',
          tier: 3,
          workTitleOriginal: title,
          workTitleVi: `Nguyên Khúc — ${title}`,
          authorOriginal: author,
          dynasty: asOptionalString(rec.dynasty) ?? 'Nguyên',
          chapter: null,
          section: null,
          paragraphs,
          genre: 'yuanqu',
          domains: ['yuanqu', 'cultural_reference'],
          topics: ['nguyên khúc', author ?? ''].filter(Boolean),
          evidenceRole: 'ILLUSTRATIVE_REFERENCE',
          pointer: `$[${idx}]`,
          ctx,
        }),
      );
    });
    return docs;
  },
};

const caocaoParser: DatasetParserDefinition = {
  id: 'tier3_caocao',
  version: PARSER_VERSION,
  collection: '曹操诗集',
  collectionVi: 'Tào Tháo Thi Tập',
  tier: 3,
  matches: (p) => p.endsWith('曹操诗集/caocao.json'),
  parse: (raw, ctx) => {
    if (!Array.isArray(raw)) return [];
    const docs: CanonicalRagDocument[] = [];
    raw.forEach((item, idx) => {
      const rec = item as { title?: string; paragraphs?: unknown[] };
      const paragraphs = asStringArray(rec?.paragraphs);
      if (paragraphs.length === 0) return;
      const title = asOptionalString(rec.title) ?? `Bài ${idx + 1}`;
      docs.push(
        buildDoc({
          idPrefix: 'caocao',
          index: idx + 1,
          collection: '曹操诗集',
          collectionVi: 'Tào Tháo Thi Tập',
          tier: 3,
          workTitleOriginal: title,
          workTitleVi: `Tào Tháo Thi Tập — ${title}`,
          authorOriginal: '曹操',
          authorVi: 'Tào Tháo',
          dynasty: 'Đông Hán — Tam Quốc',
          chapter: null,
          section: null,
          paragraphs,
          genre: 'classical_poetry',
          domains: ['classical_prose', 'cultural_reference'],
          topics: ['tào tháo', 'kiến an', 'thơ cổ'],
          evidenceRole: 'ILLUSTRATIVE_REFERENCE',
          pointer: `$[${idx}]`,
          ctx,
        }),
      );
    });
    return docs;
  },
};

const nalanParser: DatasetParserDefinition = {
  id: 'tier3_nalanxingde',
  version: PARSER_VERSION,
  collection: '纳兰性德',
  collectionVi: 'Nạp Lan Tính Đức Thi Tập',
  tier: 3,
  matches: (p) => p.startsWith('纳兰性德/') && p.endsWith('.json'),
  parse: (raw, ctx) => {
    if (!Array.isArray(raw)) return [];
    const docs: CanonicalRagDocument[] = [];
    raw.forEach((item, idx) => {
      // Verified schema: uses `para: string[]` (NOT `paragraphs`)!
      const rec = item as { title?: string; author?: string; para?: unknown[]; paragraphs?: unknown[] };
      const paragraphs = asStringArray(rec?.para ?? rec?.paragraphs);
      if (paragraphs.length === 0) return;
      const title = asOptionalString(rec.title) ?? `Từ ${idx + 1}`;
      const author = asOptionalString(rec.author) ?? '纳兰性德';
      docs.push(
        buildDoc({
          idPrefix: 'nalan',
          index: idx + 1,
          collection: '纳兰性德',
          collectionVi: 'Nạp Lan Tính Đức Thi Tập',
          tier: 3,
          workTitleOriginal: title,
          workTitleVi: `Nạp Lan Tính Đức — ${title}`,
          authorOriginal: author,
          authorVi: 'Nạp Lan Tính Đức',
          dynasty: 'Thanh',
          chapter: null,
          section: null,
          paragraphs,
          genre: 'classical_poetry',
          domains: ['cultural_reference'],
          topics: ['nạp lan tính đức', 'từ đời thanh'],
          evidenceRole: 'ILLUSTRATIVE_REFERENCE',
          pointer: `$[${idx}]`,
          ctx,
        }),
      );
    });
    return docs;
  },
};

const wudaiParser: DatasetParserDefinition = {
  id: 'tier3_wudaishici',
  version: PARSER_VERSION,
  collection: '五代诗词',
  collectionVi: 'Ngũ Đại Thi Từ',
  tier: 3,
  matches: (p) => p.startsWith('五代诗词/') && p.endsWith('.json') && !p.endsWith('authors.json'),
  parse: (raw, ctx) => {
    // Handle `五代诗词/nantang/intro.json`: { title, desc: string[] }
    if (!Array.isArray(raw) && raw && typeof raw === 'object') {
      const obj = raw as { title?: string; desc?: unknown[] };
      const desc = asStringArray(obj.desc);
      if (desc.length === 0) return [];
      const title = asOptionalString(obj.title) ?? '南唐二主词序';
      return [
        buildDoc({
          idPrefix: 'wudai_intro',
          index: 1,
          collection: '五代诗词',
          collectionVi: 'Ngũ Đại Thi Từ',
          tier: 3,
          workTitleOriginal: title,
          workTitleVi: `Ngũ Đại Thi Từ — ${title}`,
          authorOriginal: null,
          dynasty: 'Ngũ Đại (Nam Đường)',
          chapter: 'Nam Đường Nhị Chủ Từ',
          section: null,
          paragraphs: desc,
          genre: 'five_dynasties',
          domains: ['five_dynasties', 'literary_commentary', 'cultural_reference'],
          topics: ['ngũ đại thi từ', 'nam đường'],
          evidenceRole: 'CULTURAL_CONTEXT',
          pointer: '$',
          ctx,
        }),
      ];
    }

    if (!Array.isArray(raw)) return [];
    const subCol = ctx.sourcePath.includes('huajianji') ? 'Hoa Gian Tập' : 'Nam Đường Nhị Chủ Từ';
    const fileSlug = ctx.sourcePath.split('/').pop()?.replace('.json', '').replace(/[^a-z0-9]/gi, '_') ?? 'wd';
    const docs: CanonicalRagDocument[] = [];
    raw.forEach((item, idx) => {
      const rec = item as {
        title?: string;
        rhythmic?: string;
        author?: string;
        paragraphs?: unknown[];
        notes?: unknown[];
      };
      const baseParas = asStringArray(rec?.paragraphs);
      if (baseParas.length === 0) return;
      const notes = asStringArray(rec?.notes);
      const paragraphs = notes.length > 0 ? [...baseParas, ...notes.map((n) => `【注】${n}`)] : baseParas;
      const title = asOptionalString(rec.title) ?? asOptionalString(rec.rhythmic) ?? `Bài ${idx + 1}`;
      const author = asOptionalString(rec.author);
      docs.push(
        buildDoc({
          idPrefix: `wudai_${fileSlug.slice(0, 12)}`,
          index: idx + 1,
          collection: '五代诗词',
          collectionVi: 'Ngũ Đại Thi Từ',
          tier: 3,
          workTitleOriginal: title,
          workTitleVi: `${subCol} — ${title}`,
          authorOriginal: author,
          dynasty: 'Ngũ Đại',
          chapter: asOptionalString(rec.rhythmic) ?? subCol,
          section: subCol,
          paragraphs,
          genre: 'five_dynasties',
          domains: ['five_dynasties', 'cultural_reference'],
          topics: ['ngũ đại thi từ', subCol, author ?? ''].filter(Boolean),
          evidenceRole: 'ILLUSTRATIVE_REFERENCE',
          pointer: `$[${idx}]`,
          ctx,
        }),
      );
    });
    return docs;
  },
};

const shuimotangshiParser: DatasetParserDefinition = {
  id: 'tier3_shuimotangshi',
  version: PARSER_VERSION,
  collection: '水墨唐诗',
  collectionVi: 'Thủy Mặc Đường Thi',
  tier: 3,
  matches: (p) => p.endsWith('水墨唐诗/shuimotangshi.json'),
  parse: (raw, ctx) => {
    if (!Array.isArray(raw)) return [];
    const docs: CanonicalRagDocument[] = [];
    raw.forEach((item, idx) => {
      const rec = item as { title?: string; author?: string; prologue?: string; paragraphs?: unknown[] };
      const baseParas = asStringArray(rec?.paragraphs);
      if (baseParas.length === 0) return;
      const prologue = asOptionalString(rec.prologue);
      const paragraphs = prologue ? [`【序】${prologue}`, ...baseParas] : baseParas;
      const title = asOptionalString(rec.title) ?? `Bài ${idx + 1}`;
      const author = asOptionalString(rec.author);
      docs.push(
        buildDoc({
          idPrefix: 'shuimo',
          index: idx + 1,
          collection: '水墨唐诗',
          collectionVi: 'Thủy Mặc Đường Thi',
          tier: 3,
          workTitleOriginal: title,
          workTitleVi: `Thủy Mặc Đường Thi — ${title}`,
          authorOriginal: author,
          dynasty: 'Đường',
          chapter: null,
          section: null,
          paragraphs,
          genre: 'tang_poetry',
          domains: ['tang_poetry', 'cultural_reference'],
          topics: ['thủy mặc đường thi', 'đường thi', author ?? ''].filter(Boolean),
          evidenceRole: 'ILLUSTRATIVE_REFERENCE',
          pointer: `$[${idx}]`,
          sourceEdition: 'shuimotangshi',
          ctx,
        }),
      );
    });
    return docs;
  },
};

const songciParser: DatasetParserDefinition = {
  id: 'tier3_songci',
  version: PARSER_VERSION,
  collection: '宋词',
  collectionVi: 'Tống Từ',
  tier: 3,
  matches: (p) => p.startsWith('宋词/') && p.endsWith('.json') && !p.includes('author.'),
  parse: (raw, ctx) => {
    if (!Array.isArray(raw)) return [];
    const fileSlug = ctx.sourcePath.split('/').pop()?.replace('.json', '').replace(/[^a-z0-9]/gi, '_') ?? 'sc';
    const is300 = ctx.sourcePath.includes('宋词三百首');
    const docs: CanonicalRagDocument[] = [];
    raw.forEach((item, idx) => {
      const rec = item as { rhythmic?: string; author?: string; paragraphs?: unknown[]; tags?: unknown[] };
      const paragraphs = asStringArray(rec?.paragraphs);
      if (paragraphs.length === 0) return;
      const rhythmic = asOptionalString(rec.rhythmic) ?? `Từ ${idx + 1}`;
      const author = asOptionalString(rec.author);
      const tags = asStringArray(rec?.tags);
      docs.push(
        buildDoc({
          idPrefix: is300 ? 'songci300' : `songci_${fileSlug.slice(0, 10)}`,
          index: idx + 1,
          collection: '宋词',
          collectionVi: is300 ? 'Tống Từ Tam Bách Thủ' : 'Tống Từ',
          tier: 3,
          workTitleOriginal: rhythmic,
          workTitleVi: `Tống Từ — ${rhythmic}`,
          authorOriginal: author,
          dynasty: 'Tống',
          chapter: rhythmic,
          section: is300 ? 'Tống Từ Tam Bách Thủ' : null,
          paragraphs,
          genre: 'song_ci',
          domains: ['song_ci', 'cultural_reference'],
          topics: ['tống từ', rhythmic, author ?? '', ...tags].filter(Boolean),
          evidenceRole: 'ILLUSTRATIVE_REFERENCE',
          pointer: `$[${idx}]`,
          sourceEdition: is300 ? 'songci_300' : fileSlug,
          ctx,
        }),
      );
    });
    return docs;
  },
};

/**
 * Extensible generic Tier-3 poetry array parser for Batch C (全唐诗, 御定全唐詩).
 */
const tier3PoetryArrayParser: DatasetParserDefinition = {
  id: 'tier3_generic_poetry_array',
  version: PARSER_VERSION,
  collection: 'tier3_poetry',
  collectionVi: 'Thơ Từ Cổ Điển (Tier 3)',
  tier: 3,
  matches: (p) =>
    /^(全唐诗|御定全唐詩)\/.*\.json$/.test(p) &&
    !p.includes('/authors.') &&
    !p.includes('/author.') &&
    !p.includes('/rank/'),
  parse: (raw, ctx) => {
    if (!Array.isArray(raw)) return [];
    const folder = ctx.sourcePath.split('/')[0];
    const fileSlug = ctx.sourcePath.split('/').pop()?.replace('.json', '').replace(/[^a-z0-9]/gi, '_') ?? 'p';
    const isSong = ctx.sourcePath.includes('poet.song.');
    const domain: RagDomain = isSong ? 'song_poetry' : 'tang_poetry';
    const docs: CanonicalRagDocument[] = [];
    raw.forEach((item, idx) => {
      const rec = item as {
        title?: string;
        rhythmic?: string;
        author?: string;
        dynasty?: string;
        paragraphs?: unknown[];
        content?: unknown[];
      };
      const paragraphs = asStringArray(rec?.paragraphs ?? rec?.content);
      if (paragraphs.length === 0) return;
      const title = asOptionalString(rec.title) ?? asOptionalString(rec.rhythmic) ?? `Bài ${idx + 1}`;
      const author = asOptionalString(rec.author);
      docs.push(
        buildDoc({
          idPrefix: `t3_${fileSlug.slice(0, 12)}`,
          index: idx + 1,
          collection: folder,
          collectionVi: isSong ? 'Toàn Tống Thi' : folder,
          tier: 3,
          workTitleOriginal: title,
          workTitleVi: null,
          authorOriginal: author,
          dynasty: asOptionalString(rec.dynasty) ?? (isSong ? 'Tống' : 'Đường'),
          chapter: asOptionalString(rec.rhythmic),
          section: null,
          paragraphs,
          genre: domain,
          domains: [domain, 'cultural_reference'],
          topics: [folder, author ?? ''].filter(Boolean),
          evidenceRole: 'ILLUSTRATIVE_REFERENCE',
          pointer: `$[${idx}]`,
          ctx,
        }),
      );
    });
    return docs;
  },
};

export const PARSER_REGISTRY: ReadonlyArray<DatasetParserDefinition> = [
  daxueParser,
  zhongyongParser,
  mengziParser,
  lunyuParser,
  shijingParser,
  chuciParser,
  youmengyingParser,
  guwenguanzhiParser,
  tangshi300Parser,
  qianjiashiParser,
  youxueqionglinParser,
  shenglvqimengParser,
  diziguiParser,
  zengguangParser,
  wenzimengqiuParser,
  zhuzijiaxunParser,
  sanzijingTraditionalParser,
  sanzijingNewParser,
  qianziwenParser,
  baijiaxingParser,
  yuanquParser,
  caocaoParser,
  nalanParser,
  wudaiParser,
  shuimotangshiParser,
  songciParser,
  tier3PoetryArrayParser,
];

export function resolveParser(relativePath: string): DatasetParserDefinition | null {
  const norm = relativePath.replace(/\\/g, '/');
  return PARSER_REGISTRY.find((p) => p.matches(norm)) ?? null;
}

// ============================================================================
// DEDUPLICATION & EDITION MANAGEMENT (Section 12)
// ============================================================================

export interface DeduplicationResult {
  canonicalDocuments: CanonicalRagDocument[];
  exactDuplicatesMerged: number;
  editionVariantsLinked: number;
}

/**
 * Exact deduplication by normalized content hash while preserving source aliases
 * and keeping distinct editions (e.g. `sanzijing-traditional` vs `sanzijing-new`) intact.
 */
export function deduplicateDocuments(docs: CanonicalRagDocument[]): DeduplicationResult {
  const byHash = new Map<string, CanonicalRagDocument>();
  const canonical: CanonicalRagDocument[] = [];
  let exactDuplicatesMerged = 0;

  for (const doc of docs) {
    // Edition-grouped works with differing text naturally have distinct content hashes,
    // while identical poems across anthologies (e.g. Đường Thi 300 & Thiên Gia Thi) share hash.
    const existing = byHash.get(doc.content_hash);
    if (existing) {
      const alias: RagSourceAlias = {
        source_path: doc.source_path,
        source_record_pointer: doc.source_record_pointer,
        work_title_original: doc.work_title_original,
        collection: doc.collection_vi,
        content_hash: doc.content_hash,
      };
      existing.source_aliases = [...(existing.source_aliases ?? []), alias];
      // Merge unique domains/topics so searching either anthology finds the canonical work
      existing.domains = Array.from(new Set([...existing.domains, ...doc.domains]));
      existing.topics = Array.from(new Set([...existing.topics, ...doc.topics]));
      exactDuplicatesMerged += 1;
      continue;
    }

    byHash.set(doc.content_hash, doc);
    canonical.push(doc);
  }

  // Count edition variants linked via edition_group
  const groupCounts = new Map<string, number>();
  for (const doc of canonical) {
    if (doc.edition_group) {
      groupCounts.set(doc.edition_group, (groupCounts.get(doc.edition_group) ?? 0) + 1);
    }
  }
  let editionVariantsLinked = 0;
  for (const count of groupCounts.values()) {
    if (count > 1) editionVariantsLinked += count;
  }

  return {
    canonicalDocuments: canonical,
    exactDuplicatesMerged,
    editionVariantsLinked,
  };
}

// ============================================================================
// HIERARCHICAL PARENT-CHILD CHUNKING (Section 13)
// ============================================================================

const SHORT_POETRY_GENRES = new Set([
  'classical_poetry',
  'tang_poetry',
  'song_poetry',
  'song_ci',
  'yuanqu',
  'five_dynasties',
  'aphorism_commentary',
]);

function splitLongParagraphOnSentences(text: string, maxChars: number): string[] {
  if (text.length <= maxChars) return [text];
  // Split preserving Chinese sentence-ending punctuation
  const sentences = text.match(/[^。！？；\n]+[。！？；]?/g) ?? [text];
  const parts: string[] = [];
  let buf = '';
  for (const s of sentences) {
    const trimmed = s.trim();
    if (!trimmed) continue;
    if (buf.length > 0 && buf.length + trimmed.length > maxChars) {
      parts.push(buf);
      buf = trimmed;
    } else {
      buf = buf ? `${buf}${trimmed}` : trimmed;
    }
  }
  if (buf) parts.push(buf);
  return parts.length > 0 ? parts : [text];
}

/**
 * Hierarchically chunk a CanonicalRagDocument:
 * - Short poetry & aphorisms (<= 380 chars): kept whole as 1 chunk (never split quatrains!)
 * - Long poetry, Confucian classics & classical prose: grouped by paragraph/sentence boundaries
 *   around ~260–380 CJK characters with `parent_doc_id`, `prev_chunk_id`, `next_chunk_id`.
 */
export function chunkCanonicalDocument(
  doc: CanonicalRagDocument,
  options: { targetChars?: number; maxChars?: number } = {},
): ClassicalRagChunk[] {
  const targetChars = options.targetChars ?? 280;
  const maxChars = options.maxChars ?? 380;
  const rawParagraphs = doc.original_text.split('\n').filter((p) => p.trim().length > 0);

  const buildKeywords = (): string[] => {
    const kw = new Set<string>([
      doc.collection,
      doc.collection_vi,
      doc.work_title_original,
      ...(doc.work_title_vi ? [doc.work_title_vi] : []),
      ...(doc.author_original ? [doc.author_original] : []),
      ...(doc.author_vi ? [doc.author_vi] : []),
      ...(doc.chapter ? [doc.chapter] : []),
      ...(doc.section ? [doc.section] : []),
      ...(doc.dynasty ? [doc.dynasty] : []),
      ...doc.topics,
      ...doc.domains,
    ]);
    return [...kw].filter(Boolean);
  };

  const keywords = buildKeywords();
  const isShortIntact =
    (SHORT_POETRY_GENRES.has(doc.genre) && doc.original_text.length <= maxChars) ||
    doc.original_text.length <= maxChars;

  const segments: Array<{ text: string; paraStart: number; paraEnd: number }> = [];

  if (isShortIntact) {
    segments.push({
      text: doc.original_text,
      paraStart: 0,
      paraEnd: Math.max(0, rawParagraphs.length - 1),
    });
  } else {
    let curTexts: string[] = [];
    let curLen = 0;
    let startIdx = 0;

    for (let i = 0; i < rawParagraphs.length; i++) {
      const para = rawParagraphs[i];
      if (para.length > maxChars) {
        if (curTexts.length > 0) {
          segments.push({ text: curTexts.join('\n'), paraStart: startIdx, paraEnd: i - 1 });
          curTexts = [];
          curLen = 0;
        }
        const splitParts = splitLongParagraphOnSentences(para, targetChars);
        for (const sp of splitParts) {
          segments.push({ text: sp, paraStart: i, paraEnd: i });
        }
        startIdx = i + 1;
        continue;
      }

      if (curTexts.length > 0 && curLen + para.length + 1 > targetChars) {
        segments.push({ text: curTexts.join('\n'), paraStart: startIdx, paraEnd: i - 1 });
        curTexts = [para];
        curLen = para.length;
        startIdx = i;
      } else {
        if (curTexts.length === 0) startIdx = i;
        curTexts.push(para);
        curLen += para.length + 1;
      }
    }

    if (curTexts.length > 0) {
      segments.push({
        text: curTexts.join('\n'),
        paraStart: startIdx,
        paraEnd: rawParagraphs.length - 1,
      });
    }
  }

  const totalChunks = segments.length;
  const chunkIds = segments.map((_, idx) => `${doc.document_id}_c${String(idx + 1).padStart(3, '0')}`);
  doc.chunk_ids = chunkIds;

  return segments.map((seg, idx) => ({
    id: chunkIds[idx],
    parent_doc_id: doc.document_id,
    source_book: doc.collection_vi,
    chapter: doc.chapter ?? doc.work_title_original,
    title:
      totalChunks > 1
        ? `${doc.work_title_vi ?? doc.work_title_original} (Đoạn ${idx + 1}/${totalChunks})`
        : (doc.work_title_vi ?? doc.work_title_original),
    content_zh: seg.text,
    content_vi: doc.translation_vi ?? undefined,
    keywords,
    category: 'classical_reference',
    dataset_id: doc.dataset_id,
    collection: doc.collection,
    collection_vi: doc.collection_vi,
    tier: doc.tier,
    author: doc.author_original,
    dynasty: doc.dynasty,
    section: doc.section,
    genre: doc.genre,
    domains: doc.domains,
    evidence_role: doc.evidence_role,
    normalized_text: normalizeClassicalText(seg.text),
    chunk_index: idx,
    total_chunks: totalChunks,
    prev_chunk_id: idx > 0 ? chunkIds[idx - 1] : null,
    next_chunk_id: idx + 1 < totalChunks ? chunkIds[idx + 1] : null,
    paragraph_range: [seg.paraStart, seg.paraEnd],
    source_repository: doc.source_repository,
    source_commit: doc.source_commit,
    source_path: doc.source_path,
    source_record_pointer: doc.source_record_pointer,
    source_url: doc.source_url,
    source_edition: doc.source_edition,
    edition_group: doc.edition_group ?? null,
    source_aliases: doc.source_aliases,
    content_hash: doc.content_hash,
    parser_version: doc.parser_version,
    chunking_version: CHUNKING_VERSION,
    license: doc.license,
    verification_status: doc.verification_status,
    translation_status: doc.translation_status,
  }));
}

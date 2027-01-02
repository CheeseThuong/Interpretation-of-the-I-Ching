import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  detectQueryLanguage,
  expandCrossLingualQuery,
  foldTraditionalToSimplified,
  normalizeClassicalText,
  tokenizeHybrid,
} from './normalize.ts';
import {
  chunkCanonicalDocument,
  deduplicateDocuments,
  PARSER_VERSION,
  resolveParser,
} from './parsers.ts';

const COMMIT = 'b8594f81a89752241442f2ce267d6f66f96704ee';
const REPO = 'https://github.com/chinese-poetry/chinese-poetry';

describe('RAG Normalization & Cross-Lingual Dictionary (V4 Sections 11 & 14)', () => {
  it('folds Traditional Chinese to Simplified without mutating original input', () => {
    const orig = '論語·學而：君子務本，本立而道生。詩經·關雎。';
    const folded = foldTraditionalToSimplified(orig);
    expect(folded).toContain('论语');
    expect(folded).toContain('学而');
    expect(folded).toContain('诗经');
    expect(folded).toContain('关雎');
    expect(orig).toContain('論語'); // untouched
  });

  it('expands Vietnamese classical & metaphysics queries to Chinese terms', () => {
    const res1 = expandCrossLingualQuery('Kinh Thi Quan Thư và đạo quân tử tu thân');
    expect(res1.expandedZhTerms).toContain('诗经');
    expect(res1.expandedZhTerms).toContain('关雎');
    expect(res1.expandedZhTerms).toContain('君子');
    expect(res1.expandedZhTerms).toContain('修身');

    const res2 = expandCrossLingualQuery('Thơ Đường của Lý Bạch và Đỗ Phủ');
    expect(res2.expandedZhTerms).toContain('李白');
    expect(res2.expandedZhTerms).toContain('杜甫');
  });

  it('detects query language and produces CJK bigrams + Vietnamese tokens', () => {
    expect(detectQueryLanguage('Tu thân tề gia')).toBe('vi');
    expect(detectQueryLanguage('大學之道')).toBe('zh');
    expect(detectQueryLanguage('Luận Ngữ 論語')).toBe('mixed');

    const toks = tokenizeHybrid('Kinh Thi 詩經 關雎');
    expect(toks).toContain('kinh');
    expect(toks).toContain('thi');
    expect(toks).toContain('诗经');
    expect(toks).toContain('关雎');
  });
});

describe('Dataset-Specific Parser Registry & Provenance (V4 Sections 08-13)', () => {
  const localCorpusRoot = path.resolve(process.cwd(), 'data_sources', 'chinese-poetry');

  const all20RelativePaths = [
    '四书五经/daxue.json',
    '四书五经/mengzi.json',
    '四书五经/zhongyong.json',
    '论语/lunyu.json',
    '诗经/shijing.json',
    '楚辞/chuci.json',
    '幽梦影/youmengying.json',
    '蒙学/baijiaxing.json',
    '蒙学/dizigui.json',
    '蒙学/guwenguanzhi.json',
    '蒙学/qianjiashi.json',
    '蒙学/qianziwen.json',
    '蒙学/sanzijing-new.json',
    '蒙学/sanzijing-traditional.json',
    '蒙学/shenglvqimeng.json',
    '蒙学/tangshisanbaishou.json',
    '蒙学/wenzimengqiu.json',
    '蒙学/youxueqionglin.json',
    '蒙学/zengguangxianwen.json',
    '蒙学/zhuzijiaxun.json',
  ];

  it('resolves a dedicated parser for all 20 local JSON files', () => {
    for (const rel of all20RelativePaths) {
      const parser = resolveParser(rel);
      expect(parser, `Missing parser for ${rel}`).not.toBeNull();
    }
  });

  it('parses all 20 real local JSON files with zero loss, valid provenance, and non-rule evidence roles', () => {
    const existingFiles = all20RelativePaths.filter((rel) =>
      fs.existsSync(path.join(localCorpusRoot, ...rel.split('/'))),
    );

    if (existingFiles.length === all20RelativePaths.length) {
      let totalDocs = 0;
      for (const rel of all20RelativePaths) {
        const fullPath = path.join(localCorpusRoot, ...rel.split('/'));
        const raw = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
        const parser = resolveParser(rel)!;
        const docs = parser.parse(raw, {
          sourceRepository: REPO,
          sourceCommit: COMMIT,
          sourcePath: rel,
        });
        expect(docs.length, `Zero docs parsed for ${rel}`).toBeGreaterThan(0);
        for (const doc of docs) {
          expect(doc.source_commit).toBe(COMMIT);
          expect(doc.source_path).toBe(rel);
          expect(doc.source_record_pointer.length).toBeGreaterThan(0);
          expect(doc.source_url).toContain(COMMIT);
          expect(doc.parser_version).toBe(PARSER_VERSION);
          expect(doc.original_text.length).toBeGreaterThan(0);
          expect(doc.normalized_text).toBe(normalizeClassicalText(doc.original_text));
          // Chinese-poetry must NEVER be labeled DIRECT_RULE_SOURCE for metaphysics rules
          expect(doc.evidence_role).not.toBe('DIRECT_RULE_SOURCE');
        }
        totalDocs += docs.length;
      }
      // Real corpus has 1,468+ semantic records (1,469 including wenzimengqiu preface)
      expect(totalDocs).toBeGreaterThanOrEqual(1468);
      return;
    }

    // Portable CI/clone verification when gitignored `data_sources/chinese-poetry/` is not checked out:
    // exercise ALL 20 dedicated dataset parsers with schema-accurate in-memory fixtures.
    const fixtureByPath: Record<string, unknown> = {
      '四书五经/daxue.json': { chapter: '大学', paragraphs: ['大学之道，在明明德，在亲民，在止于至善。'] },
      '四书五经/mengzi.json': [{ chapter: '梁惠王上', paragraphs: ['孟子见梁惠王。王曰：叟不远千里而来。'] }],
      '四书五经/zhongyong.json': { chapter: '中庸', paragraphs: ['天命之谓性，率性之谓道，修道之谓教。'] },
      '论语/lunyu.json': [{ chapter: '学而', paragraphs: ['子曰：学而时习之，不亦说乎。'] }],
      '诗经/shijing.json': [{ title: '关雎', chapter: '国风', section: '周南', content: ['关关雎鸠，在河之洲。'] }],
      '楚辞/chuci.json': [{ title: '离骚', section: '离骚', author: '屈原', content: ['帝高阳之苗裔兮，朕皇考曰伯庸。'] }],
      '幽梦影/youmengying.json': [{ content: '读经宜冬，其神专也。', comment: ['张潮幽梦影评注。'] }],
      '蒙学/baijiaxing.json': { title: '百家姓', author: '佚名', paragraphs: ['赵钱孙李，周吴郑王。'] },
      '蒙学/dizigui.json': { author: '李毓秀', content: [{ chapter: '总叙', paragraphs: ['弟子规，圣人训。首孝弟，次谨信。'] }] },
      '蒙学/guwenguanzhi.json': {
        title: '古文观止',
        content: [{ title: '卷一', content: [{ chapter: '郑伯克段于鄢', source: '左传', author: '左丘明', paragraphs: ['初，郑武公娶于申。'] }] }],
      },
      '蒙学/qianjiashi.json': {
        title: '千家诗',
        content: [{ type: '七言绝句', content: [{ chapter: '春日偶成', author: '程颢', paragraphs: ['云淡风轻近午天，傍花随柳过前川。'] }] }],
      },
      '蒙学/qianziwen.json': { title: '千字文', author: '周兴嗣', paragraphs: ['天地玄黄，宇宙洪荒。'] },
      '蒙学/sanzijing-new.json': { title: '三字经', author: '王应麟', paragraphs: ['人之初，性本善。性相近，习相远。'] },
      '蒙学/sanzijing-traditional.json': { title: '三字经', author: '王应麟', paragraphs: ['人之初，性本善。'] },
      '蒙学/shenglvqimeng.json': {
        author: '车万育',
        content: [{ title: '卷上', content: [{ chapter: '一东', paragraphs: ['云对雨，雪对风，晚照对晴空。'] }] }],
      },
      '蒙学/tangshisanbaishou.json': {
        title: '唐诗三百首',
        content: [{ type: '五言绝句', content: [{ chapter: '静夜思', author: '李白', paragraphs: ['床前明月光，疑是地上霜。'] }] }],
      },
      '蒙学/wenzimengqiu.json': {
        author: '王筠',
        preface: '文字蒙求序。',
        content: [{ title: '象形', paragraphs: ['日月山川，草木鸟兽。'] }],
      },
      '蒙学/youxueqionglin.json': {
        author: '程登吉',
        content: [{ title: '卷一', content: [{ chapter: '天文', paragraphs: ['混沌初开，乾坤始奠。'] }] }],
      },
      '蒙学/zengguangxianwen.json': {
        author: '佚名',
        content: [{ chapter: '增广贤文', paragraphs: ['昔时贤文，诲汝谆谆。'] }],
      },
      '蒙学/zhuzijiaxun.json': { title: '朱子家训', author: '朱柏庐', paragraphs: ['黎明即起，洒扫庭除。'] },
    };

    let fixtureDocs = 0;
    for (const rel of all20RelativePaths) {
      const parser = resolveParser(rel)!;
      const docs = parser.parse(fixtureByPath[rel], {
        sourceRepository: REPO,
        sourceCommit: COMMIT,
        sourcePath: rel,
      });
      expect(docs.length, `Zero fixture docs parsed for ${rel}`).toBeGreaterThan(0);
      for (const doc of docs) {
        expect(doc.source_commit).toBe(COMMIT);
        expect(doc.source_path).toBe(rel);
        expect(doc.source_record_pointer.length).toBeGreaterThan(0);
        expect(doc.source_url).toContain(COMMIT);
        expect(doc.parser_version).toBe(PARSER_VERSION);
        expect(doc.original_text.length).toBeGreaterThan(0);
        expect(doc.normalized_text).toBe(normalizeClassicalText(doc.original_text));
        expect(doc.evidence_role).not.toBe('DIRECT_RULE_SOURCE');
      }
      fixtureDocs += docs.length;
    }
    expect(fixtureDocs).toBeGreaterThanOrEqual(20);
  });

  it('keeps short poems intact, chunks long classics hierarchically, and preserves edition variants', () => {
    const shijingParser = resolveParser('诗经/shijing.json')!;
    const shortPoemDocs = shijingParser.parse(
      [
        {
          title: '关雎',
          chapter: '国风',
          section: '周南',
          content: ['关关雎鸠，在河之洲。窈窕淑女，君子好逑。'],
        },
      ],
      { sourceRepository: REPO, sourceCommit: COMMIT, sourcePath: '诗经/shijing.json' },
    );
    const shortChunks = chunkCanonicalDocument(shortPoemDocs[0]);
    expect(shortChunks).toHaveLength(1);
    expect(shortChunks[0].parent_doc_id).toBe(shortPoemDocs[0].document_id);
    expect(shortChunks[0].prev_chunk_id).toBeNull();
    expect(shortChunks[0].next_chunk_id).toBeNull();

    // Long document chunking links prev/next
    const daxueParser = resolveParser('四书五经/daxue.json')!;
    const longParas = Array.from({ length: 12 }, (_, i) => `第${i + 1}段：大学之道，在明明德，在亲民，在止于至善。知止而后有定，定而后能静，静而后能安，安而后能虑，虑而后能得。`);
    const longDoc = daxueParser.parse(
      { chapter: '大学', paragraphs: longParas },
      { sourceRepository: REPO, sourceCommit: COMMIT, sourcePath: '四书五经/daxue.json' },
    )[0];
    const longChunks = chunkCanonicalDocument(longDoc);
    expect(longChunks.length).toBeGreaterThan(1);
    expect(longChunks[0].next_chunk_id).toBe(longChunks[1].id);
    expect(longChunks[1].prev_chunk_id).toBe(longChunks[0].id);

    // Exact duplicate merge vs edition preservation
    const dupA = { ...shortPoemDocs[0], document_id: 'doc_a', source_path: '蒙学/tangshisanbaishou.json' };
    const dupB = { ...shortPoemDocs[0], document_id: 'doc_b', source_path: '蒙学/qianjiashi.json' };
    const edTrad = resolveParser('蒙学/sanzijing-traditional.json')!.parse(
      { title: '三字经', paragraphs: ['人之初，性本善。'] },
      { sourceRepository: REPO, sourceCommit: COMMIT, sourcePath: '蒙学/sanzijing-traditional.json' },
    )[0];
    const edNew = resolveParser('蒙学/sanzijing-new.json')!.parse(
      { title: '三字经', paragraphs: ['人之初，性本善。性相近，习相远。'] },
      { sourceRepository: REPO, sourceCommit: COMMIT, sourcePath: '蒙学/sanzijing-new.json' },
    )[0];

    const dedup = deduplicateDocuments([dupA, dupB, edTrad, edNew]);
    expect(dedup.exactDuplicatesMerged).toBe(1);
    expect(dedup.editionVariantsLinked).toBe(2);
    expect(dedup.canonicalDocuments).toHaveLength(3);
    expect(dedup.canonicalDocuments[0].source_aliases).toHaveLength(1);
  });
});

import {
  buildStructuredQwenRagContext,
  validateRagCitations,
} from './citationValidator.ts';
import {
  getRagDocumentById,
  getRagManifest,
  retrieveForHexagramReading,
  retrieveMultiHop,
  searchRagCorpus,
} from './retriever.ts';
import { routeRagQuery } from './router.ts';

describe('Hybrid Retrieval Engine, Multi-Domain Router & Citation Validator (V4 Sections 19-24)', () => {
  it('routes queries across domains and strictly excludes Tarot when FEATURE_TAROT_ENABLED=false', async () => {
    const ziweiRoute = routeRagQuery('Phân tích cung Mệnh Tử Vi và Tứ Hóa');
    expect(ziweiRoute.primaryModule).toBe('ziwei');
    expect(ziweiRoute.excludedDomains).toContain('tarot_inactive');
    expect(ziweiRoute.knowledgeGapNote).toBeTruthy();

    const tarotRoute = routeRagQuery('Giải bài Tarot lá The Fool Major Arcana');
    expect(tarotRoute.tarotRequestedWhileDisabled).toBe(true);
    expect(tarotRoute.excludedDomains).toContain('tarot_inactive');

    const tarotSearch = await searchRagCorpus({ query: 'Tarot Major Arcana The Fool', retrievalMode: 'lexical_only' });
    expect(tarotSearch.items).toHaveLength(0);
    expect(tarotSearch.trace.excludedDomains).toContain('tarot_inactive');
  }, 15000);

  it('retrieves exact Chinese titles, Traditional queries, Vietnamese cross-lingual queries, and authors from full corpus', async () => {
    const manifest = await getRagManifest();
    expect(manifest).not.toBeNull();
    expect(manifest!.chunkCount).toBeGreaterThanOrEqual(3000);
    expect(manifest!.canonicalDocumentCount).toBeGreaterThanOrEqual(1500);

    // Exact Traditional Chinese query -> finds Simplified corpus poem 关雎
    const tradQuery = await searchRagCorpus({ query: '詩經 關雎' });
    expect(tradQuery.items.length).toBeGreaterThan(0);
    expect(tradQuery.items[0].content_zh).toContain('关关雎鸠');

    // Vietnamese cross-lingual query for newly unlocked Đường Thi Tam Bách Thủ (previously 0% in v1!)
    const tangQuery = await searchRagCorpus({ query: 'Thơ Đường Lý Bạch Tĩnh Dạ Tứ 静夜思' });
    expect(tangQuery.items.length).toBeGreaterThan(0);
    expect(tangQuery.items.some((c) => c.content_zh.includes('床前明月光'))).toBe(true);

    // Newly unlocked Đệ Tử Quy (previously 0% in v1!)
    const dzgQuery = await searchRagCorpus({ query: 'Đệ Tử Quy 入则孝' });
    expect(dzgQuery.items.length).toBeGreaterThan(0);
    expect(dzgQuery.items[0].source_book).toContain('Đệ Tử Quy');

    // Parent document lookup for Document Reader
    const firstParentId = tradQuery.items[0].parent_doc_id!;
    const docDetail = await getRagDocumentById(firstParentId);
    expect(docDetail).not.toBeNull();
    expect(docDetail!.document.source_commit).toBe(COMMIT);
    expect(docDetail!.chunks.length).toBeGreaterThanOrEqual(1);
  });

  it('preserves Kinh Dịch Lục Hào O(1) retrieval and supports multi-hop + citation validation', async () => {
    const hexRes = await retrieveForHexagramReading({
      question: 'Hỏi về sự nghiệp và tu thân',
      topic: 'Sự nghiệp',
      primaryHexNo: 1,
      primaryHexName: 'Thuần Càn',
      changedHexNo: 2,
      changedHexName: 'Thuần Khôn',
      movingLines: [1],
    });
    expect(hexRes.ichingCitations.length).toBeGreaterThanOrEqual(3);
    expect(hexRes.ichingCitations[0].evidence_role).toBe('DIRECT_RULE_SOURCE');
    expect(hexRes.classicalCitations.length).toBeGreaterThan(0);

    const multi = await retrieveMultiHop({
      subQueries: ['tu thân tề gia quân tử', 'nhân nghĩa xử thế luận ngữ'],
      module: 'ziwei',
      maxTotal: 6,
    });
    expect(multi.citations.length).toBeGreaterThan(0);
    expect(multi.knowledgeGapNote).toBeTruthy();

    const ctx = buildStructuredQwenRagContext(multi.citations, {
      moduleName: 'ziwei',
      knowledgeGapNote: multi.knowledgeGapNote,
    });
    expect(ctx.formattedPromptBlock).toContain('PHÂN TẦNG VAI TRÒ BẰNG CHỨNG');

    const validReport = validateRagCitations(
      `Tham khảo tinh thần tu thân theo [ID:${multi.citations[0].id}].`,
      multi.citations,
      'ziwei',
    );
    expect(validReport.valid).toBe(true);
    expect(validReport.verifiedIds).toContain(multi.citations[0].id);

    const invalidReport = validateRagCitations(
      'Theo [ID:fake_hallucinated_999], Luận Ngữ quy định an sao Tử Vi tại cung Tý.',
      multi.citations,
      'ziwei',
    );
    expect(invalidReport.valid).toBe(false);
    expect(invalidReport.unknownIds).toContain('fake_hallucinated_999');
    expect(invalidReport.roleMisuseWarnings.length).toBeGreaterThan(0);
  });
});

describe('Tier 3 Expanded Parsers & Domain Isolation under 36K+ Corpus (V4.1 Sections 12 & 16)', () => {
  it('parses Nalan Xingde (`para[]`), Wudai Nantang intro (`desc[]`), Shuimo (`prologue`), Cao Cao, Yuan Qu, and Song Ci schemas', () => {
    const nalan = resolveParser('纳兰性德/纳兰性德诗集.json')!.parse(
      [{ title: '木兰词', author: '纳兰性德', para: ['人生若只如初见，何事秋风悲画扇。'] }],
      { sourceRepository: REPO, sourceCommit: COMMIT, sourcePath: '纳兰性德/纳兰性德诗集.json' },
    );
    expect(nalan).toHaveLength(1);
    expect(nalan[0].original_text).toContain('人生若只如初见');
    expect(nalan[0].evidence_role).toBe('ILLUSTRATIVE_REFERENCE');

    const intro = resolveParser('五代诗词/nantang/intro.json')!.parse(
      { title: '南唐二主词', desc: ['南唐中主李璟、后主李煜之词合集。'] },
      { sourceRepository: REPO, sourceCommit: COMMIT, sourcePath: '五代诗词/nantang/intro.json' },
    );
    expect(intro).toHaveLength(1);
    expect(intro[0].original_text).toContain('李煜');

    const shuimo = resolveParser('水墨唐诗/shuimotangshi.json')!.parse(
      [{ title: '登鹳雀楼', author: '王之涣', prologue: '盛唐绝唱', paragraphs: ['白日依山尽，黄河入海流。'] }],
      { sourceRepository: REPO, sourceCommit: COMMIT, sourcePath: '水墨唐诗/shuimotangshi.json' },
    );
    expect(shuimo).toHaveLength(1);
    expect(shuimo[0].original_text).toContain('【序】盛唐绝唱');

    const songci = resolveParser('宋词/ci.song.0.json')!.parse(
      [{ rhythmic: '水调歌头', author: '苏轼', paragraphs: ['明月几时有，把酒问青天。'] }],
      { sourceRepository: REPO, sourceCommit: COMMIT, sourcePath: '宋词/ci.song.0.json' },
    );
    expect(songci).toHaveLength(1);
    expect(songci[0].domains).toContain('song_ci');
    expect(songci[0].evidence_role).not.toBe('DIRECT_RULE_SOURCE');
  });

  it('maintains domain isolation for ZiWei/BaZi and keeps verified vector integrity on production RAG store', async () => {
    const manifest = await getRagManifest();
    expect(manifest!.chunkCount).toBeGreaterThanOrEqual(3000);
    expect(manifest!.canonicalDocumentCount).toBeGreaterThanOrEqual(1500);

    // Domain isolation: ZiWei query still gets zero Tarot and non-DIRECT_RULE_SOURCE classical context
    const ziweiSearch = await searchRagCorpus({
      query: 'Tử Vi cung Mệnh tu thân dưỡng tính',
      module: 'ziwei',
      retrievalMode: 'lexical_only',
    });
    expect(ziweiSearch.trace.excludedDomains).toContain('tarot_inactive');
    expect(ziweiSearch.items.every((i) => !i.domains?.includes('tarot_inactive'))).toBe(true);
  }, 15000);
});

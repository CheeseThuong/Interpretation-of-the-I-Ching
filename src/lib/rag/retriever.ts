/**
 * Server-only Hybrid RAG Retrieval Engine (V4 Sections 19, 20, 21, 24)
 * - Async Singleton Cache (corpus.json + documents.json + manifest.json + optional vectors.bin)
 * - O(1) Hexagram Structural Index (preserves Kinh Dịch Lục Hào 100%)
 * - In-memory CJK/Vietnamese Okapi BM25 Inverted Index
 * - Exact Title / Author / Phrase Matching Channel
 * - Optional Dense Vector Cosine Channel (when vectors.bin exists)
 * - Reciprocal Rank Fusion (RRF, k=60) + Multi-Domain Router + Tarot-OFF Isolation
 * - Parent-Child Context Expansion + Multi-Hop Retrieval + Observability Trace
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  CanonicalRagDocument,
  ClassicalRagChunk,
  EvidenceRole,
  RagCitation,
  RagDomain,
  RagIndexManifest,
  RagRetrievalTrace,
  RagSearchResponse,
} from '../../types/rag.js';
import { buildCrossLingualQuery } from './concepts.js';
import {
  detectQueryLanguage,
  expandCrossLingualQuery,
  foldTraditionalToSimplified,
  normalizeClassicalText,
  normalizeVietnamese,
  stripBomAndNormalizeUnicode,
  tokenizeHybrid,
} from './normalize.js';
import { routeRagQuery } from './router.js';

interface IndexedChunkEntry {
  chunk: ClassicalRagChunk;
  index: number;
  titleNormZh: string;
  titleNormVi: string;
  authorNormZh: string;
  authorNormVi: string;
  bookNormZh: string;
  bookNormVi: string;
  textNormZh: string;
  textNormVi: string;
}

interface Bm25Index {
  postings: Map<string, Array<{ idx: number; tf: number }>>;
  docLengths: Uint32Array;
  avgDocLen: number;
  idf: Map<string, number>;
}

interface LoadedRagStore {
  manifest: RagIndexManifest;
  corpus: ClassicalRagChunk[];
  documents: CanonicalRagDocument[];
  docById: Map<string, CanonicalRagDocument>;
  chunkById: Map<string, ClassicalRagChunk>;
  ichingByHexNo: Map<number, ClassicalRagChunk[]>;
  indexed: IndexedChunkEntry[];
  bm25: Bm25Index;
  vectors: Float32Array | null;
  vectorRowToCorpusIndex: Int32Array | null;
}

interface CachedRetrievalResult {
  ichingCitations: RagCitation[];
  classicalCitations: RagCitation[];
  cachedAt: number;
}

let cachedStore: LoadedRagStore | null = null;
let loadPromise: Promise<LoadedRagStore | null> | null = null;

const RAG_QUERY_CACHE = new Map<string, CachedRetrievalResult>();
const RAG_CACHE_MAX = 120;
const RAG_CACHE_TTL_MS = 15 * 60 * 1000;

function getRagPaths() {
  const root = process.cwd();
  const dir = path.join(root, 'data', 'rag');
  return {
    corpusPath: path.join(dir, 'corpus.json'),
    documentsPath: path.join(dir, 'documents.json'),
    vectorsPath: path.join(dir, 'vectors.bin'),
    vectorIdsPath: path.join(dir, 'vector_ids.json'),
    manifestPath: path.join(dir, 'manifest.json'),
  };
}

function getOllamaCandidateUrls(rawUrl: string): string[] {
  const cleaned = rawUrl.replace(/\/+$/, '');
  if (cleaned.includes('localhost')) {
    return [cleaned.replace('localhost', '127.0.0.1'), cleaned];
  }
  return [cleaned];
}

function buildBm25Index(indexed: IndexedChunkEntry[]): Bm25Index {
  const N = indexed.length;
  const postings = new Map<string, Array<{ idx: number; tf: number }>>();
  const docLengths = new Uint32Array(N);
  let totalLen = 0;

  for (let i = 0; i < N; i++) {
    const entry = indexed[i];
    const ch = entry.chunk;
    // Boost title, author, book, and keywords by repeating them lightly in token stream
    const combined = [
      ch.title,
      ch.title,
      ch.source_book,
      ch.author ?? '',
      ch.author ?? '',
      ch.chapter,
      (ch.keywords ?? []).join(' '),
      ch.content_zh,
      ch.content_vi ?? '',
    ].join(' ');

    const tokens = tokenizeHybrid(combined);
    docLengths[i] = tokens.length || 1;
    totalLen += docLengths[i];

    const tfMap = new Map<string, number>();
    for (const tok of tokens) {
      tfMap.set(tok, (tfMap.get(tok) ?? 0) + 1);
    }
    for (const [tok, tf] of tfMap.entries()) {
      let arr = postings.get(tok);
      if (!arr) {
        arr = [];
        postings.set(tok, arr);
      }
      arr.push({ idx: i, tf });
    }
  }

  const idf = new Map<string, number>();
  for (const [tok, list] of postings.entries()) {
    const df = list.length;
    idf.set(tok, Math.log(1 + (N - df + 0.5) / (df + 0.5)));
  }

  return {
    postings,
    docLengths,
    avgDocLen: N > 0 ? totalLen / N : 1,
    idf,
  };
}

export function resetRagStoreCache(): void {
  cachedStore = null;
  loadPromise = null;
  RAG_QUERY_CACHE.clear();
}

async function loadRagStoreOnce(): Promise<LoadedRagStore | null> {
  if (cachedStore) return cachedStore;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    const { corpusPath, documentsPath, vectorsPath, vectorIdsPath, manifestPath } = getRagPaths();
    try {
      const [manifestRaw, corpusRaw, docsRaw] = await Promise.all([
        fs.readFile(manifestPath, 'utf8'),
        fs.readFile(corpusPath, 'utf8'),
        fs.readFile(documentsPath, 'utf8').catch(() => '[]'),
      ]);

      const manifest = JSON.parse(manifestRaw) as RagIndexManifest;
      const corpus = JSON.parse(corpusRaw) as ClassicalRagChunk[];
      const documents = JSON.parse(docsRaw) as CanonicalRagDocument[];

      const docById = new Map<string, CanonicalRagDocument>();
      for (const d of documents) docById.set(d.document_id, d);

      const chunkById = new Map<string, ClassicalRagChunk>();
      const ichingByHexNo = new Map<number, ClassicalRagChunk[]>();
      const indexed: IndexedChunkEntry[] = new Array(corpus.length);

      const chunkIndexById = new Map<string, number>();
      corpus.forEach((chunk, index) => {
        chunkById.set(chunk.id, chunk);
        chunkIndexById.set(chunk.id, index);
        if (chunk.category === 'iching_core' && typeof chunk.hexagram_no === 'number') {
          const arr = ichingByHexNo.get(chunk.hexagram_no) ?? [];
          arr.push(chunk);
          ichingByHexNo.set(chunk.hexagram_no, arr);
        }

        const textNormZh = chunk.normalized_text || normalizeClassicalText(chunk.content_zh);
        indexed[index] = {
          chunk,
          index,
          titleNormZh: normalizeClassicalText(`${chunk.title} ${chunk.chapter}`),
          titleNormVi: normalizeVietnamese(`${chunk.title} ${chunk.chapter}`),
          authorNormZh: normalizeClassicalText(chunk.author ?? ''),
          authorNormVi: normalizeVietnamese(chunk.author ?? ''),
          bookNormZh: normalizeClassicalText(`${chunk.source_book} ${chunk.collection ?? ''} ${chunk.collection_vi ?? ''}`),
          bookNormVi: normalizeVietnamese(`${chunk.source_book} ${chunk.collection_vi ?? ''}`),
          textNormZh,
          textNormVi: normalizeVietnamese(`${chunk.content_vi ?? ''} ${(chunk.keywords ?? []).join(' ')}`),
        };
      });

      const bm25 = buildBm25Index(indexed);

      let vectors: Float32Array | null = null;
      let vectorRowToCorpusIndex: Int32Array | null = null;
      if (manifest.hasVectors && manifest.dimensions > 0) {
        try {
          const [buf, vecIdsRaw] = await Promise.all([
            fs.readFile(vectorsPath),
            fs.readFile(vectorIdsPath, 'utf8').catch(() => ''),
          ]);
          const aligned = new Uint8Array(buf.byteLength);
          aligned.set(buf);
          vectors = new Float32Array(aligned.buffer);
          const rowCount = Math.floor(vectors.length / manifest.dimensions);
          if (vecIdsRaw) {
            const parsedIds = (JSON.parse(vecIdsRaw) as { ids?: string[] }).ids ?? [];
            const mapping = new Int32Array(Math.min(rowCount, parsedIds.length));
            for (let r = 0; r < mapping.length; r++) {
              mapping[r] = chunkIndexById.get(parsedIds[r]) ?? -1;
            }
            vectorRowToCorpusIndex = mapping;
          } else {
            const mapping = new Int32Array(Math.min(rowCount, corpus.length));
            for (let r = 0; r < mapping.length; r++) mapping[r] = r;
            vectorRowToCorpusIndex = mapping;
          }
        } catch {
          vectors = null;
          vectorRowToCorpusIndex = null;
        }
      }

      cachedStore = {
        manifest,
        corpus,
        documents,
        docById,
        chunkById,
        ichingByHexNo,
        indexed,
        bm25,
        vectors,
        vectorRowToCorpusIndex,
      };
      return cachedStore;
    } catch {
      return null;
    } finally {
      loadPromise = null;
    }
  })();

  return loadPromise;
}

export async function prewarmRagStore(): Promise<void> {
  await loadRagStoreOnce();
}

export async function getRagManifest(): Promise<RagIndexManifest | null> {
  if (cachedStore) return cachedStore.manifest;
  try {
    const raw = await fs.readFile(getRagPaths().manifestPath, 'utf8');
    return JSON.parse(raw) as RagIndexManifest;
  } catch {
    return null;
  }
}

export async function getRagIndexStatus(): Promise<{
  ready: boolean;
  chunkCount: number;
  hasVectors: boolean;
  embedModel?: string;
  documentCount?: number;
  lexicalIndexedChunks?: number;
  pendingEmbeddingChunks?: number;
}> {
  const manifest = await getRagManifest();
  if (!manifest) {
    return { ready: false, chunkCount: 0, hasVectors: false };
  }
  let vectorsPresentOnDisk = false;
  if (manifest.hasVectors) {
    try {
      await fs.access(getRagPaths().vectorsPath);
      vectorsPresentOnDisk = true;
    } catch {
      vectorsPresentOnDisk = false;
    }
  }
  return {
    ready: manifest.chunkCount > 0,
    chunkCount: manifest.chunkCount,
    hasVectors: vectorsPresentOnDisk,
    embedModel: manifest.embedModel,
    documentCount: manifest.canonicalDocumentCount ?? 0,
    lexicalIndexedChunks: manifest.lexicalIndexedChunks ?? manifest.chunkCount,
    pendingEmbeddingChunks: vectorsPresentOnDisk
      ? (manifest.pendingEmbeddingChunks ?? 0)
      : manifest.chunkCount,
  };
}

export async function getRagDocumentById(documentId: string): Promise<{
  document: CanonicalRagDocument;
  chunks: ClassicalRagChunk[];
} | null> {
  const store = await loadRagStoreOnce();
  if (!store) return null;
  const doc = store.docById.get(documentId);
  if (!doc) return null;
  const chunks = doc.chunk_ids
    .map((cid) => store.chunkById.get(cid))
    .filter((c): c is ClassicalRagChunk => Boolean(c));
  return { document: doc, chunks };
}

function l2Normalize(vec: number[]): Float32Array {
  let sum = 0;
  for (let i = 0; i < vec.length; i++) sum += vec[i] * vec[i];
  const norm = Math.sqrt(sum) || 1;
  const out = new Float32Array(vec.length);
  for (let i = 0; i < vec.length; i++) out[i] = vec[i] / norm;
  return out;
}

async function embedQueryWithOllama(
  text: string,
  baseUrl: string,
  embedModel: string,
): Promise<Float32Array | null> {
  for (const candidateUrl of getOllamaCandidateUrls(baseUrl)) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const resp = await fetch(`${candidateUrl}/api/embed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: embedModel, input: text }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!resp.ok) continue;
      const data = (await resp.json()) as { embeddings?: number[][] };
      const first = data.embeddings?.[0];
      if (!first || first.length === 0) continue;
      return l2Normalize(first);
    } catch {
      // try next candidate
    }
  }
  return null;
}

export interface RagSearchOptions {
  query: string;
  module?: 'iching' | 'ziwei' | 'bazi' | 'meihua' | 'qimen' | 'philosophy' | 'poetry' | 'general';
  profile?: 'quick' | 'deep' | 'natal_chart';
  retrievalMode?: 'hybrid' | 'lexical_only' | 'dense_only';
  collection?: string;
  domain?: RagDomain;
  evidenceRole?: EvidenceRole;
  dynasty?: string;
  author?: string;
  tier?: number;
  category?: 'iching_core' | 'classical_reference';
  palace?: string;
  star?: string;
  brightness?: string;
  ziweiCategory?: string;
  formation?: string;
  flyingStar?: string;
  annualStar?: string;
  domainGroup?: string;
  page?: number;
  pageSize?: number;
  topK?: number;
  dedupeByDocument?: boolean;
  includeParentContext?: boolean;
  ollamaBaseUrl?: string;
  ollamaEmbedModel?: string;
}

/**
 * Full Hybrid Search Engine (Exact Title/Author/Phrase + CJK/Vi BM25 + Optional Dense Cosine + RRF)
 */
export async function searchRagCorpus(options: RagSearchOptions): Promise<RagSearchResponse> {
  const t0 = performance.now();
  const store = await loadRagStoreOnce();
  const profile = options.profile ?? 'quick';
  const page = Math.max(1, options.page ?? 1);
  const defaultLimit = profile === 'natal_chart' ? 16 : profile === 'deep' ? 12 : 8;
  const pageSize = Math.min(50, Math.max(1, options.pageSize ?? options.topK ?? defaultLimit));

  const queryRaw = stripBomAndNormalizeUnicode(options.query ?? '');
  const queryNormZh = normalizeClassicalText(queryRaw);
  const queryNormVi = normalizeVietnamese(queryRaw);
  const detectedLanguage = detectQueryLanguage(queryRaw);
  const route = routeRagQuery(queryRaw, options.module);
  const { expandedZhTerms } = expandCrossLingualQuery(queryRaw);

  const emptyResp = (): RagSearchResponse => ({
    query: queryRaw,
    totalMatches: 0,
    page,
    pageSize,
    totalPages: 0,
    items: [],
    trace: {
      queryOriginal: queryRaw,
      queryNormalized: queryNormZh || queryNormVi,
      detectedLanguage,
      routedDomains: route.routedDomains,
      excludedDomains: route.excludedDomains,
      expandedTerms: expandedZhTerms,
      channelsUsed: [],
      profile,
      candidateCounts: { exact: 0, lexical: 0, dense: 0, fused: 0, deduped: 0, returned: 0 },
      vectorSearchActive: false,
      latencyMs: Number((performance.now() - t0).toFixed(2)),
    },
    facets: { collections: [], domains: [], evidenceRoles: [], dynasties: [] },
  });

  if (!store || store.corpus.length === 0) return emptyResp();

  // Strict Tarot-OFF domain isolation: if user queries purely for Tarot while disabled, return 0 matches
  if (route.tarotRequestedWhileDisabled && !options.collection && !options.domain) {
    return emptyResp();
  }

  const excludedSet = new Set(route.excludedDomains);
  const routedSet = new Set(route.routedDomains);

  // Filter predicate
  const matchesFilter = (entry: IndexedChunkEntry): boolean => {
    const ch = entry.chunk;
    const chDomains = ch.domains ?? [];
    if (chDomains.some((d) => excludedSet.has(d))) return false;
    if (options.category && ch.category !== options.category) return false;
    if (options.collection && ch.collection !== options.collection && ch.source_book !== options.collection) return false;
    if (options.domain && !chDomains.includes(options.domain)) return false;
    if (options.evidenceRole && ch.evidence_role !== options.evidenceRole) return false;
    if (options.dynasty && !(ch.dynasty ?? '').toLowerCase().includes(options.dynasty.toLowerCase())) return false;
    if (options.author) {
      const aNorm = foldTraditionalToSimplified(options.author).toLowerCase();
      if (!entry.authorNormZh.includes(aNorm) && !entry.authorNormVi.includes(normalizeVietnamese(options.author))) {
        return false;
      }
    }
    if (options.tier && ch.tier !== options.tier) return false;
    if (options.palace && ch.palace && ch.palace !== 'all') {
      if (normalizeVietnamese(ch.palace) !== normalizeVietnamese(options.palace)) return false;
    }
    if (options.star) {
      const targetStar = normalizeVietnamese(options.star);
      const starsList = [...(ch.star ? [ch.star] : []), ...(ch.stars ?? [])].map((s) =>
        normalizeVietnamese(s),
      );
      if (starsList.length > 0 && !starsList.includes(targetStar)) return false;
    }
    if (options.brightness && ch.brightness && ch.brightness !== 'all' && ch.brightness !== options.brightness) {
      return false;
    }
    if (options.ziweiCategory && ch.ziwei_category && ch.ziwei_category !== options.ziweiCategory) {
      return false;
    }
    if (options.formation && ch.formation) {
      if (!normalizeVietnamese(ch.formation).includes(normalizeVietnamese(options.formation))) return false;
    }
    if (options.flyingStar && ch.flying_star) {
      if (!normalizeVietnamese(ch.flying_star).includes(normalizeVietnamese(options.flyingStar))) return false;
    }
    if (options.annualStar && ch.annual_star) {
      if (!normalizeVietnamese(ch.annual_star).includes(normalizeVietnamese(options.annualStar))) return false;
    }
    if (options.domainGroup && ch.domain_group && ch.domain_group !== 'all' && ch.domain_group !== options.domainGroup) {
      return false;
    }
    return true;
  };

  // Browse mode (empty query with filters)
  if (!queryRaw) {
    const filtered = store.indexed.filter(matchesFilter);
    const seenDoc = new Set<string>();
    const dedupedEntries =
      options.dedupeByDocument === false
        ? filtered
        : filtered.filter((e) => {
            const key = e.chunk.parent_doc_id ?? e.chunk.id;
            if (seenDoc.has(key)) return false;
            seenDoc.add(key);
            return true;
          });

    const totalMatches = dedupedEntries.length;
    const totalPages = Math.ceil(totalMatches / pageSize);
    const start = (page - 1) * pageSize;
    const slice = dedupedEntries.slice(start, start + pageSize);

    return {
      query: '',
      totalMatches,
      page,
      pageSize,
      totalPages,
      items: slice.map((e) => ({ ...e.chunk, score: 1, retrievalChannels: ['browse'] })),
      trace: {
        queryOriginal: '',
        queryNormalized: '',
        detectedLanguage: 'vi',
        routedDomains: route.routedDomains,
        excludedDomains: route.excludedDomains,
        expandedTerms: [],
        channelsUsed: ['browse'],
        profile,
        candidateCounts: {
          exact: 0,
          lexical: 0,
          dense: 0,
          fused: filtered.length,
          deduped: totalMatches,
          returned: slice.length,
        },
        vectorSearchActive: false,
        latencyMs: Number((performance.now() - t0).toFixed(2)),
      },
      facets: buildFacets(dedupedEntries.map((e) => e.chunk)),
    };
  }

  const retrievalMode = options.retrievalMode ?? 'hybrid';
  const runLexical = retrievalMode !== 'dense_only';
  const runDense = retrievalMode !== 'lexical_only';

  // Extract optional quoted exact phrases ("...")
  const quotedPhrases = [...queryRaw.matchAll(/[“"「『]([^”"」』]+)[”"」』]/g)].map((m) =>
    normalizeClassicalText(m[1]),
  );
  const cjkQuerySegments = (foldTraditionalToSimplified(queryRaw).match(/[\u4e00-\u9fff]{2,}/g) ?? []);

  // Channel 1: Exact Title / Author / Book / Phrase Match
  const exactScores = new Map<number, { score: number; reason: string }>();
  if (runLexical) {
  for (let i = 0; i < store.indexed.length; i++) {
    const entry = store.indexed[i];
    if (!matchesFilter(entry)) continue;

    let score = 0;
    let reason = '';

    // Exact CJK phrase match
    for (const phrase of [...quotedPhrases, ...cjkQuerySegments]) {
      if (phrase.length < 2) continue;
      if (entry.titleNormZh === phrase) {
        score += 14;
        reason = `Khớp chính xác tiêu đề: ${phrase}`;
      } else if (entry.titleNormZh.includes(phrase)) {
        score += 8;
        reason = reason || `Khớp tiêu đề: ${phrase}`;
      }
      if (entry.authorNormZh && entry.authorNormZh.includes(phrase)) {
        score += 9;
        reason = reason || `Khớp tác giả: ${phrase}`;
      }
      if (entry.bookNormZh.includes(phrase)) {
        score += 4.5;
        reason = reason || `Khớp bộ sách: ${phrase}`;
      }
      if (entry.textNormZh.includes(phrase)) {
        score += phrase.length >= 4 ? 10 : 5.5;
        reason = reason || `Khớp nguyên văn: ${phrase}`;
      }
    }

    // Expanded Vietnamese -> Chinese exact title/author/book boost
    for (const expZh of expandedZhTerms) {
      if (expZh.length < 2) continue;
      if (entry.titleNormZh.includes(expZh)) {
        score += 5.5;
        reason = reason || `Mở rộng Việt–Hán (tiêu đề): ${expZh}`;
      }
      if (entry.authorNormZh && entry.authorNormZh.includes(expZh)) {
        score += 6.0;
        reason = reason || `Mở rộng Việt–Hán (tác giả): ${expZh}`;
      }
      if (entry.bookNormZh.includes(expZh)) {
        score += 3.0;
        reason = reason || `Mở rộng Việt–Hán (tác phẩm): ${expZh}`;
      }
    }

    // Vietnamese exact title/book substring match
    if (queryNormVi.length >= 4) {
      if (entry.titleNormVi.includes(queryNormVi)) {
        score += 9;
        reason = reason || `Khớp tiêu đề Việt: ${queryRaw}`;
      } else if (entry.bookNormVi.includes(queryNormVi)) {
        score += 4.5;
        reason = reason || `Khớp bộ cổ thư: ${entry.chunk.source_book}`;
      }
    }

    if (score > 0) {
      // Slight opening-passage preference when a multi-chunk document matches by title/work
      if (entry.chunk.chunk_index === 0) {
        score += 1.25;
      }
      exactScores.set(i, { score, reason });
    }
  }
  }

  // Channel 2: Okapi BM25 Cross-Lingual Lexical Search
  const bm25Scores = new Map<number, number>();
  if (runLexical) {
  const primaryTokens = tokenizeHybrid(queryRaw);
  const expandedTokens = expandedZhTerms.flatMap((t) => tokenizeHybrid(t));

  const queryTermWeights = new Map<string, number>();
  for (const tok of primaryTokens) {
    queryTermWeights.set(tok, Math.max(queryTermWeights.get(tok) ?? 0, 1.0));
  }
  for (const tok of expandedTokens) {
    // Slightly lower weight for expanded terms so explicit query tokens dominate
    queryTermWeights.set(tok, Math.max(queryTermWeights.get(tok) ?? 0, 0.58));
  }

  const k1 = 1.5;
  const b = 0.75;
  const { postings, docLengths, avgDocLen, idf } = store.bm25;

  for (const [term, qWeight] of queryTermWeights.entries()) {
    const list = postings.get(term);
    if (!list) continue;
    const termIdf = idf.get(term) ?? 0;
    // Slight bonus for multi-char CJK bigrams over single characters
    const cjkBigramBoost = /[\u4e00-\u9fff]{2,}/.test(term) ? 1.45 : 1.0;

    for (let p = 0; p < list.length; p++) {
      const { idx, tf } = list[p];
      if (!matchesFilter(store.indexed[idx])) continue;
      const dl = docLengths[idx];
      const numer = tf * (k1 + 1);
      const denom = tf + k1 * (1 - b + (b * dl) / avgDocLen);
      const contrib = qWeight * cjkBigramBoost * termIdf * (numer / denom);
      bm25Scores.set(idx, (bm25Scores.get(idx) ?? 0) + contrib);
    }
  }

  // Soft domain alignment boost for BM25
  for (const [idx, rawScore] of bm25Scores.entries()) {
    const chDomains = store.indexed[idx].chunk.domains ?? [];
    if (chDomains.some((d) => routedSet.has(d))) {
      bm25Scores.set(idx, rawScore * 1.18);
    }
  }
  }

  // Channel 3: Dense Vector Cosine Search (only when real vectors exist & mode permits)
  const denseScores = new Map<number, number>();
  let vectorSearchActive = false;
  if (runDense && store.vectors && store.manifest.dimensions > 0) {
    const baseUrl = options.ollamaBaseUrl || process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
    const embedModel = store.manifest.embedModel || options.ollamaEmbedModel || 'qwen3-embedding:0.6b';
    const formattedQuery = `Instruct: Retrieve classical Chinese & Vietnamese philosophical or literary passages matching the query.\nQuery: ${queryRaw}${expandedZhTerms.length > 0 ? ` (${expandedZhTerms.slice(0, 8).join(' ')})` : ''}`;
    const qVec = await embedQueryWithOllama(formattedQuery, baseUrl, embedModel);
    if (qVec && qVec.length === store.manifest.dimensions && store.vectorRowToCorpusIndex) {
      vectorSearchActive = true;
      const dim = store.manifest.dimensions;
      const denseThreshold = retrievalMode === 'dense_only' ? 0.36 : 0.42;
      const rowMap = store.vectorRowToCorpusIndex;
      for (let r = 0; r < rowMap.length; r++) {
        const corpusIdx = rowMap[r];
        if (corpusIdx < 0 || corpusIdx >= store.indexed.length) continue;
        if (!matchesFilter(store.indexed[corpusIdx])) continue;
        const offset = r * dim;
        if (offset + dim > store.vectors.length) break;
        let dot = 0;
        for (let d = 0; d < dim; d++) dot += qVec[d] * store.vectors[offset + d];
        if (dot >= denseThreshold) denseScores.set(corpusIdx, dot);
      }
    }
  }

  // Rank each active channel for Reciprocal Rank Fusion (RRF, k = 60)
  const RRF_K = 60;
  const exactRanked = [...exactScores.entries()].sort((a, b) => b[1].score - a[1].score);
  const bm25Ranked = [...bm25Scores.entries()].sort((a, b) => b[1] - a[1]);
  const denseRanked = [...denseScores.entries()].sort((a, b) => b[1] - a[1]);

  const fusedMap = new Map<
    number,
    { rrfScore: number; channels: string[]; reason?: string }
  >();

  exactRanked.slice(0, 250).forEach(([idx, info], rank) => {
    const cur = fusedMap.get(idx) ?? { rrfScore: 0, channels: [] };
    // Exact title/phrase matches carry strong authority weight (1.6x)
    cur.rrfScore += 1.6 / (RRF_K + rank + 1);
    cur.channels.push('exact');
    cur.reason = info.reason;
    fusedMap.set(idx, cur);
  });

  bm25Ranked.slice(0, 400).forEach(([idx], rank) => {
    const cur = fusedMap.get(idx) ?? { rrfScore: 0, channels: [] };
    cur.rrfScore += 1.15 / (RRF_K + rank + 1);
    cur.channels.push('bm25');
    fusedMap.set(idx, cur);
  });

  denseRanked.slice(0, 300).forEach(([idx], rank) => {
    const cur = fusedMap.get(idx) ?? { rrfScore: 0, channels: [] };
    cur.rrfScore += 1.25 / (RRF_K + rank + 1);
    cur.channels.push('dense');
    fusedMap.set(idx, cur);
  });

  // Guardrail against noise on nonsense/out-of-corpus queries: require meaningful lexical/exact/dense signal
  const topBm25 = bm25Ranked[0]?.[1] ?? 0;
  const fusedSorted = [...fusedMap.entries()]
    .filter(([idx]) => {
      if (exactScores.has(idx) || denseScores.has(idx)) return true;
      const bScore = bm25Scores.get(idx) ?? 0;
      return bScore >= Math.max(1.2, topBm25 * 0.12);
    })
    .sort((a, b) => b[1].rrfScore - a[1].rrfScore);

  // Deduplicate by canonical parent_doc_id (default true) so results span distinct works
  const seenParent = new Set<string>();
  const deduped: Array<{ idx: number; rrfScore: number; channels: string[]; reason?: string }> = [];
  for (const [idx, meta] of fusedSorted) {
    const chunk = store.indexed[idx].chunk;
    const dedupKey = chunk.parent_doc_id ?? chunk.content_hash ?? chunk.id;
    if (options.dedupeByDocument !== false) {
      if (seenParent.has(dedupKey)) continue;
      seenParent.add(dedupKey);
    }
    deduped.push({ idx, ...meta });
  }

  const totalMatches = deduped.length;
  const totalPages = Math.ceil(totalMatches / pageSize);
  const start = (page - 1) * pageSize;
  const pageSlice = deduped.slice(start, start + pageSize);

  const items: RagCitation[] = pageSlice.map((hit) => {
    const ch = store.indexed[hit.idx].chunk;
    let parentContext: string | undefined;
    if (options.includeParentContext && ch.parent_doc_id) {
      const neighbors: string[] = [];
      if (ch.prev_chunk_id) {
        const prev = store.chunkById.get(ch.prev_chunk_id);
        if (prev) neighbors.push(`[Đoạn trước] ${prev.content_zh.slice(-140)}`);
      }
      if (ch.next_chunk_id) {
        const next = store.chunkById.get(ch.next_chunk_id);
        if (next) neighbors.push(`[Đoạn sau] ${next.content_zh.slice(0, 140)}`);
      }
      if (neighbors.length > 0) parentContext = neighbors.join('\n');
    }
    return {
      ...ch,
      score: Number(hit.rrfScore.toFixed(5)),
      matchReason: hit.reason ?? (hit.channels.includes('bm25') ? 'Hybrid RRF (BM25 + Việt–Hán)' : 'Hybrid RRF'),
      retrievalChannels: hit.channels,
      parentContext,
    };
  });

  const channelsUsed = [
    ...(exactRanked.length > 0 ? ['exact'] : []),
    ...(bm25Ranked.length > 0 ? ['bm25'] : []),
    ...(vectorSearchActive ? ['dense'] : []),
  ];

  return {
    query: queryRaw,
    totalMatches,
    page,
    pageSize,
    totalPages,
    items,
    trace: {
      queryOriginal: queryRaw,
      queryNormalized: queryNormZh || queryNormVi,
      detectedLanguage,
      routedDomains: route.routedDomains,
      excludedDomains: route.excludedDomains,
      expandedTerms: expandedZhTerms,
      channelsUsed,
      profile,
      candidateCounts: {
        exact: exactRanked.length,
        lexical: bm25Ranked.length,
        dense: denseRanked.length,
        fused: fusedSorted.length,
        deduped: totalMatches,
        returned: items.length,
      },
      vectorSearchActive,
      latencyMs: Number((performance.now() - t0).toFixed(2)),
    },
    facets: buildFacets(deduped.slice(0, 300).map((d) => store.indexed[d.idx].chunk)),
  };
}

function buildFacets(chunks: ClassicalRagChunk[]): RagSearchResponse['facets'] {
  const colMap = new Map<string, { label: string; count: number }>();
  const domMap = new Map<string, number>();
  const roleMap = new Map<EvidenceRole, number>();
  const dynMap = new Map<string, number>();

  for (const ch of chunks) {
    const colKey = ch.collection ?? ch.source_book;
    const colLabel = ch.collection_vi ?? ch.source_book;
    const prevCol = colMap.get(colKey);
    colMap.set(colKey, { label: colLabel, count: (prevCol?.count ?? 0) + 1 });

    for (const d of ch.domains ?? []) {
      domMap.set(d, (domMap.get(d) ?? 0) + 1);
    }
    const role: EvidenceRole = ch.evidence_role ?? 'CULTURAL_CONTEXT';
    roleMap.set(role, (roleMap.get(role) ?? 0) + 1);

    if (ch.dynasty) {
      dynMap.set(ch.dynasty, (dynMap.get(ch.dynasty) ?? 0) + 1);
    }
  }

  return {
    collections: [...colMap.entries()]
      .map(([key, v]) => ({ key, label: v.label, count: v.count }))
      .sort((a, b) => b.count - a.count),
    domains: [...domMap.entries()]
      .map(([key, count]) => ({ key, count }))
      .sort((a, b) => b.count - a.count),
    evidenceRoles: [...roleMap.entries()]
      .map(([key, count]) => ({ key, count }))
      .sort((a, b) => b.count - a.count),
    dynasties: [...dynMap.entries()]
      .map(([key, count]) => ({ key, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 15),
  };
}

/**
 * Multi-Hop Retrieval for Complex Charts (Tử Vi, Bát Tự, Hội luận — Section 21)
 * Decomposes a reading into multiple focused sub-queries, fuses results, and ensures source diversity.
 */
export async function retrieveMultiHop(params: {
  subQueries: string[];
  module: 'ziwei' | 'bazi' | 'iching' | 'meihua' | 'qimen' | 'philosophy';
  maxTotal?: number;
  maxPerBook?: number;
  includeParentContext?: boolean;
}): Promise<{
  citations: RagCitation[];
  traces: RagRetrievalTrace[];
  knowledgeGapNote: string | null;
}> {
  const maxTotal = params.maxTotal ?? 10;
  const maxPerBook = params.maxPerBook ?? 2;
  const route = routeRagQuery(params.subQueries.join(' '), params.module);

  const responses = await Promise.all(
    params.subQueries
      .filter((q) => q.trim().length > 0)
      .slice(0, 5)
      .map((q) =>
        searchRagCorpus({
          query: q,
          module: params.module,
          profile: 'natal_chart',
          pageSize: 6,
          dedupeByDocument: true,
          includeParentContext: params.includeParentContext ?? true,
        }),
      ),
  );

  const byDoc = new Map<string, RagCitation>();
  for (const resp of responses) {
    for (const item of resp.items) {
      const key = item.parent_doc_id ?? item.id;
      const prev = byDoc.get(key);
      if (!prev || item.score > prev.score) {
        byDoc.set(key, item);
      }
    }
  }

  const ranked = [...byDoc.values()].sort((a, b) => b.score - a.score);
  const diversified: RagCitation[] = [];
  const bookCounts = new Map<string, number>();

  for (const item of ranked) {
    const bk = item.source_book;
    const cnt = bookCounts.get(bk) ?? 0;
    if (cnt >= maxPerBook) continue;
    bookCounts.set(bk, cnt + 1);
    diversified.push(item);
    if (diversified.length >= maxTotal) break;
  }

  return {
    citations: diversified,
    traces: responses.map((r) => r.trace),
    knowledgeGapNote: route.knowledgeGapNote,
  };
}

/**
 * Backward-compatible Lục Hào Hexagram Retriever (100% preserves existing `api/ai/interpret.ts` contract
 * while upgrading classical retrieval to the new V4 Hybrid RRF engine over all 2,600 classical chunks!)
 */
export async function retrieveForHexagramReading(params: {
  question: string;
  topic?: string;
  primaryHexNo: number;
  primaryHexName: string;
  primaryChineseName?: string;
  changedHexNo?: number;
  changedHexName?: string;
  movingLines?: number[];
  topKClassical?: number;
  ollamaBaseUrl?: string;
  ollamaEmbedModel?: string;
}): Promise<{
  ichingCitations: RagCitation[];
  classicalCitations: RagCitation[];
}> {
  const store = await loadRagStoreOnce();
  if (!store || store.corpus.length === 0) {
    return { ichingCitations: [], classicalCitations: [] };
  }

  const movingSorted = [...(params.movingLines ?? [])].sort((a, b) => a - b);
  const cacheKey = JSON.stringify({
    q: params.question.trim().toLowerCase(),
    t: params.topic ?? '',
    p: params.primaryHexNo,
    c: params.changedHexNo ?? 0,
    m: movingSorted,
    k: params.topKClassical ?? 6,
  });

  const cached = RAG_QUERY_CACHE.get(cacheKey);
  if (cached && Date.now() - cached.cachedAt < RAG_CACHE_TTL_MS) {
    return {
      ichingCitations: cached.ichingCitations,
      classicalCitations: cached.classicalCitations,
    };
  }

  const topKClassical = params.topKClassical ?? 6;

  // 1. O(1) Structural Lookup from ichingByHexNo Map (100% preserved)
  const ichingCitations: RagCitation[] = [];
  const movingSet = new Set(movingSorted);

  for (const chunk of store.ichingByHexNo.get(params.primaryHexNo) ?? []) {
    if (!chunk.line_no) {
      ichingCitations.push({ ...chunk, score: 1.0, matchReason: 'Quẻ Chủ (DIRECT_RULE_SOURCE)' });
    } else if (movingSet.has(chunk.line_no)) {
      ichingCitations.push({
        ...chunk,
        score: 0.98,
        matchReason: `Hào Động ${chunk.line_no} (DIRECT_RULE_SOURCE)`,
      });
    }
  }

  if (params.changedHexNo && params.changedHexNo !== params.primaryHexNo) {
    for (const chunk of store.ichingByHexNo.get(params.changedHexNo) ?? []) {
      if (!chunk.line_no) {
        ichingCitations.push({ ...chunk, score: 0.94, matchReason: 'Quẻ Biến (DIRECT_RULE_SOURCE)' });
      }
    }
  }

  // 2. Hybrid RRF retrieval across all 2,600 classical_reference chunks
  const primaryCore = ichingCitations[0];
  const { expandedQuery } = buildCrossLingualQuery({
    question: params.question,
    topic: params.topic,
    primaryHexagramName: params.primaryHexName,
    primaryChineseName: params.primaryChineseName,
    changedHexagramName: params.changedHexName,
    hexagramKeywords: primaryCore?.keywords,
  });

  const classicalSearch = await searchRagCorpus({
    query: `${params.question} ${params.topic ?? ''} ${expandedQuery}`,
    module: 'iching',
    category: 'classical_reference',
    profile: 'deep',
    pageSize: Math.max(12, topKClassical * 2),
    dedupeByDocument: true,
    ollamaBaseUrl: params.ollamaBaseUrl,
    ollamaEmbedModel: params.ollamaEmbedModel,
  });

  const diversified: RagCitation[] = [];
  const perBookCount = new Map<string, number>();
  for (const item of classicalSearch.items) {
    const count = perBookCount.get(item.source_book) ?? 0;
    if (count >= 2) continue;
    perBookCount.set(item.source_book, count + 1);
    diversified.push(item);
    if (diversified.length >= topKClassical) break;
  }

  RAG_QUERY_CACHE.set(cacheKey, {
    ichingCitations,
    classicalCitations: diversified,
    cachedAt: Date.now(),
  });
  if (RAG_QUERY_CACHE.size > RAG_CACHE_MAX) {
    const oldestKey = RAG_QUERY_CACHE.keys().next().value;
    if (oldestKey) RAG_QUERY_CACHE.delete(oldestKey);
  }

  return {
    ichingCitations,
    classicalCitations: diversified,
  };
}

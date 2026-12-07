/**
 * Server-only Hybrid RAG Retriever (Async Singleton Cache + O(1) Hexagram Index + Query LRU Cache)
 * Reads `data/rag/corpus.json`, `data/rag/vectors.bin`, and `data/rag/manifest.json` ONCE into memory.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import type { ClassicalRagChunk, RagCitation, RagIndexManifest } from '../../types/rag.js';
import {
  buildCrossLingualQuery,
  scoreCrossLingualLexical,
  stripVietnameseAccents,
} from './concepts.js';

interface LoadedRagStore {
  manifest: RagIndexManifest;
  corpus: ClassicalRagChunk[];
  ichingByHexNo: Map<number, ClassicalRagChunk[]>;
  classicalItems: Array<{ chunk: ClassicalRagChunk; index: number }>;
  vectors: Float32Array | null;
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
    vectorsPath: path.join(dir, 'vectors.bin'),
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

async function loadRagStoreOnce(): Promise<LoadedRagStore | null> {
  if (cachedStore) return cachedStore;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    const { corpusPath, vectorsPath, manifestPath } = getRagPaths();
    try {
      const [manifestRaw, corpusRaw] = await Promise.all([
        fs.readFile(manifestPath, 'utf8'),
        fs.readFile(corpusPath, 'utf8'),
      ]);

      const manifest = JSON.parse(manifestRaw) as RagIndexManifest;
      const corpus = JSON.parse(corpusRaw) as ClassicalRagChunk[];

      const ichingByHexNo = new Map<number, ClassicalRagChunk[]>();
      const classicalItems: Array<{ chunk: ClassicalRagChunk; index: number }> = [];

      corpus.forEach((chunk, index) => {
        if (chunk.category === 'iching_core' && typeof chunk.hexagram_no === 'number') {
          const arr = ichingByHexNo.get(chunk.hexagram_no) ?? [];
          arr.push(chunk);
          ichingByHexNo.set(chunk.hexagram_no, arr);
        } else if (chunk.category === 'classical_reference') {
          classicalItems.push({ chunk, index });
        }
      });

      let vectors: Float32Array | null = null;
      if (manifest.hasVectors && manifest.dimensions > 0) {
        try {
          const buf = await fs.readFile(vectorsPath);
          const aligned = new Uint8Array(buf.byteLength);
          aligned.set(buf);
          vectors = new Float32Array(aligned.buffer);
        } catch {
          vectors = null;
        }
      }

      cachedStore = {
        manifest,
        corpus,
        ichingByHexNo,
        classicalItems,
        vectors,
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

/**
 * Pre-warms the RAG corpus & vector index asynchronously on server startup.
 */
export async function prewarmRagStore(): Promise<void> {
  await loadRagStoreOnce();
}

export async function getRagIndexStatus(): Promise<{
  ready: boolean;
  chunkCount: number;
  hasVectors: boolean;
  embedModel?: string;
}> {
  const store = await loadRagStoreOnce();
  if (!store) {
    return { ready: false, chunkCount: 0, hasVectors: false };
  }
  return {
    ready: store.manifest.chunkCount > 0,
    chunkCount: store.manifest.chunkCount,
    hasVectors: Boolean(store.manifest.hasVectors && store.vectors),
    embedModel: store.manifest.embedModel,
  };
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
    k: params.topKClassical ?? 4,
  });

  const cached = RAG_QUERY_CACHE.get(cacheKey);
  if (cached && Date.now() - cached.cachedAt < RAG_CACHE_TTL_MS) {
    return {
      ichingCitations: cached.ichingCitations,
      classicalCitations: cached.classicalCitations,
    };
  }

  const topKClassical = params.topKClassical ?? 4;
  const baseUrl = params.ollamaBaseUrl || process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
  const embedModel =
    store.manifest.embedModel ||
    params.ollamaEmbedModel ||
    process.env.OLLAMA_EMBED_MODEL ||
    'qwen3-embedding:0.6b';

  // 1. O(1) Structural Lookup from ichingByHexNo Map
  const ichingCitations: RagCitation[] = [];
  const movingSet = new Set(movingSorted);

  for (const chunk of store.ichingByHexNo.get(params.primaryHexNo) ?? []) {
    if (!chunk.line_no) {
      ichingCitations.push({ ...chunk, score: 1.0, matchReason: 'Quẻ Chủ' });
    } else if (movingSet.has(chunk.line_no)) {
      ichingCitations.push({
        ...chunk,
        score: 0.98,
        matchReason: `Hào Động ${chunk.line_no}`,
      });
    }
  }

  if (params.changedHexNo && params.changedHexNo !== params.primaryHexNo) {
    for (const chunk of store.ichingByHexNo.get(params.changedHexNo) ?? []) {
      if (!chunk.line_no) {
        ichingCitations.push({ ...chunk, score: 0.94, matchReason: 'Quẻ Biến' });
      }
    }
  }

  // 2. Semantic + Cross-lingual Okapi BM25 Hybrid retrieval on classical_reference
  const primaryCore = ichingCitations[0];
  const { expandedQuery, matchedConcepts, zhSearchTerms } = buildCrossLingualQuery({
    question: params.question,
    topic: params.topic,
    primaryHexagramName: params.primaryHexName,
    primaryChineseName: params.primaryChineseName,
    changedHexagramName: params.changedHexName,
    hexagramKeywords: primaryCore?.keywords,
  });

  const queryTokensVi = stripVietnameseAccents(`${params.topic ?? ''} ${params.question}`)
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3);

  let queryVec: Float32Array | null = null;
  if (store.vectors && store.manifest.dimensions > 0) {
    queryVec = await embedQueryWithOllama(expandedQuery, baseUrl, embedModel);
  }

  const dim = store.manifest.dimensions;
  const classicalScored: RagCitation[] = new Array(store.classicalItems.length);

  for (let i = 0; i < store.classicalItems.length; i++) {
    const { chunk, index } = store.classicalItems[i];
    const lexScore = scoreCrossLingualLexical({
      contentZh: chunk.content_zh,
      searchableVi: `${chunk.title} ${chunk.chapter} ${chunk.content_vi ?? ''}`,
      chunkKeywords: chunk.keywords,
      matchedConcepts,
      zhSearchTerms,
      viTokens: queryTokensVi,
    });
    let denseScore = 0;

    if (queryVec && store.vectors && queryVec.length === dim) {
      const offset = index * dim;
      if (offset + dim <= store.vectors.length) {
        let dot = 0;
        for (let d = 0; d < dim; d++) {
          dot += queryVec[d] * store.vectors[offset + d];
        }
        denseScore = dot;
      }
    }

    const finalScore = queryVec ? denseScore * 0.82 + lexScore * 0.18 : lexScore;
    classicalScored[i] = {
      ...chunk,
      score: Number(finalScore.toFixed(4)),
      matchReason: matchedConcepts.find((c) => chunk.keywords.includes(c)) || chunk.keywords[0],
    };
  }

  classicalScored.sort((a, b) => b.score - a.score);

  const diversified: RagCitation[] = [];
  const perBookCount = new Map<string, number>();
  for (const item of classicalScored) {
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

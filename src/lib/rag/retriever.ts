/**
 * Server-only Hybrid RAG Retriever (Cross-lingual Dense Cosine + Lexical/Concept RRF)
 * Reads `data/rag/corpus.json`, `data/rag/vectors.bin`, and `data/rag/manifest.json`.
 */

import fs from 'node:fs';
import path from 'node:path';
import type { ClassicalRagChunk, RagCitation, RagIndexManifest } from '../../types/rag.js';
import { buildCrossLingualQuery, stripVietnameseAccents } from './concepts.js';

interface LoadedRagStore {
  mtimeMs: number;
  manifest: RagIndexManifest;
  corpus: ClassicalRagChunk[];
  vectors: Float32Array | null;
}

let cachedStore: LoadedRagStore | null = null;

function getRagPaths() {
  const root = process.cwd();
  const dir = path.join(root, 'data', 'rag');
  return {
    corpusPath: path.join(dir, 'corpus.json'),
    vectorsPath: path.join(dir, 'vectors.bin'),
    manifestPath: path.join(dir, 'manifest.json'),
  };
}

export function getRagIndexStatus(): {
  ready: boolean;
  chunkCount: number;
  hasVectors: boolean;
  embedModel?: string;
} {
  const { manifestPath, corpusPath } = getRagPaths();
  if (!fs.existsSync(manifestPath) || !fs.existsSync(corpusPath)) {
    return { ready: false, chunkCount: 0, hasVectors: false };
  }
  try {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as RagIndexManifest;
    return {
      ready: manifest.chunkCount > 0,
      chunkCount: manifest.chunkCount,
      hasVectors: Boolean(manifest.hasVectors),
      embedModel: manifest.embedModel,
    };
  } catch {
    return { ready: false, chunkCount: 0, hasVectors: false };
  }
}

function loadRagStore(): LoadedRagStore | null {
  const { corpusPath, vectorsPath, manifestPath } = getRagPaths();
  if (!fs.existsSync(corpusPath) || !fs.existsSync(manifestPath)) {
    return null;
  }

  const stat = fs.statSync(manifestPath);
  if (cachedStore && cachedStore.mtimeMs === stat.mtimeMs) {
    return cachedStore;
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as RagIndexManifest;
  const corpus = JSON.parse(fs.readFileSync(corpusPath, 'utf8')) as ClassicalRagChunk[];

  let vectors: Float32Array | null = null;
  if (manifest.hasVectors && manifest.dimensions > 0 && fs.existsSync(vectorsPath)) {
    const buf = fs.readFileSync(vectorsPath);
    const aligned = new Uint8Array(buf.byteLength);
    aligned.set(buf);
    vectors = new Float32Array(aligned.buffer);
  }

  cachedStore = {
    mtimeMs: stat.mtimeMs,
    manifest,
    corpus,
    vectors,
  };
  return cachedStore;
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
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const resp = await fetch(`${baseUrl.replace(/\/+$/, '')}/api/embed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: embedModel, input: text }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!resp.ok) return null;
    const data = (await resp.json()) as { embeddings?: number[][] };
    const first = data.embeddings?.[0];
    if (!first || first.length === 0) return null;
    return l2Normalize(first);
  } catch {
    return null;
  }
}

function computeLexicalScore(
  chunk: ClassicalRagChunk,
  queryTokensVi: string[],
  matchedConcepts: string[],
): number {
  let score = 0;
  for (const kw of chunk.keywords) {
    if (matchedConcepts.includes(kw)) {
      score += 0.22;
    }
  }
  const searchableVi = stripVietnameseAccents(
    `${chunk.title} ${chunk.chapter} ${chunk.content_vi ?? ''} ${chunk.keywords.join(' ')}`,
  );
  for (const tok of queryTokensVi) {
    if (tok.length >= 3 && searchableVi.includes(tok)) {
      score += 0.08;
    }
  }
  return Math.min(0.85, score);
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
  const store = loadRagStore();
  if (!store || store.corpus.length === 0) {
    return { ichingCitations: [], classicalCitations: [] };
  }

  const topKClassical = params.topKClassical ?? 4;
  const baseUrl = params.ollamaBaseUrl || process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
  const embedModel =
    params.ollamaEmbedModel ||
    store.manifest.embedModel ||
    process.env.OLLAMA_EMBED_MODEL ||
    'qwen3-embedding:0.6b';

  // 1. Exact structural matches from iching_core (Primary Hexagram + Moving Lines + Changed Hexagram)
  const ichingCitations: RagCitation[] = [];
  const movingSet = new Set(params.movingLines ?? []);

  for (const chunk of store.corpus) {
    if (chunk.category !== 'iching_core') continue;
    if (chunk.hexagram_no === params.primaryHexNo && !chunk.line_no) {
      ichingCitations.push({ ...chunk, score: 1.0, matchReason: 'Quẻ Chủ' });
    } else if (
      chunk.hexagram_no === params.primaryHexNo &&
      chunk.line_no &&
      movingSet.has(chunk.line_no)
    ) {
      ichingCitations.push({
        ...chunk,
        score: 0.98,
        matchReason: `Hào Động ${chunk.line_no}`,
      });
    } else if (
      params.changedHexNo &&
      params.changedHexNo !== params.primaryHexNo &&
      chunk.hexagram_no === params.changedHexNo &&
      !chunk.line_no
    ) {
      ichingCitations.push({ ...chunk, score: 0.94, matchReason: 'Quẻ Biến' });
    }
  }

  // 2. Semantic + Concept Hybrid retrieval on classical_reference (from chinese-poetry)
  const primaryCore = ichingCitations[0];
  const { expandedQuery, matchedConcepts } = buildCrossLingualQuery({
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
  const classicalScored: RagCitation[] = [];

  store.corpus.forEach((chunk, index) => {
    if (chunk.category !== 'classical_reference') return;

    const lexScore = computeLexicalScore(chunk, queryTokensVi, matchedConcepts);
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
    classicalScored.push({
      ...chunk,
      score: Number(finalScore.toFixed(4)),
      matchReason: matchedConcepts.find((c) => chunk.keywords.includes(c)) || chunk.keywords[0],
    });
  });

  classicalScored.sort((a, b) => b.score - a.score);

  // Diversify across books so AI gets rich multi-classic perspective (max 2 from the same book)
  const diversified: RagCitation[] = [];
  const perBookCount = new Map<string, number>();
  for (const item of classicalScored) {
    const count = perBookCount.get(item.source_book) ?? 0;
    if (count >= 2) continue;
    perBookCount.set(item.source_book, count + 1);
    diversified.push(item);
    if (diversified.length >= topKClassical) break;
  }

  return {
    ichingCitations,
    classicalCitations: diversified,
  };
}


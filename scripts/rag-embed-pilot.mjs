/**
 * Master Prompt V4.1 — Section 07: 100-Chunk Representative Embedding Pilot
 * Selects ~100 representative chunks across all major collections
 * (Đại Học, Trung Dung, Luận Ngữ, Mạnh Tử, Kinh Thi, Sở Từ, Chu Dịch, Cổ Văn Quan Chỉ,
 *  Đường Thi ngắn, văn bản dài), embeds via local Ollama `qwen3-embedding:0.6b`,
 * verifies dimensions/norms/integrity, and compares Lexical-only vs Dense-only retrieval.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { foldTraditionalToSimplified, normalizeClassicalText } from '../src/lib/rag/normalize.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const CORPUS_PATH = path.join(ROOT, 'data', 'rag', 'corpus.json');
const OUT_PATH = path.join(ROOT, 'artifacts', 'rag', 'embedding_pilot_100.json');

const BASE_URL = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
const MODEL = process.env.OLLAMA_EMBED_MODEL || 'qwen3-embedding:0.6b';

function l2Normalize(vec) {
  let sum = 0;
  for (let i = 0; i < vec.length; i++) sum += vec[i] * vec[i];
  const norm = Math.sqrt(sum) || 1;
  return vec.map((v) => v / norm);
}

function dot(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

async function embedTexts(texts) {
  const res = await fetch(`${BASE_URL}/api/embed`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: MODEL, input: texts }),
  });
  if (!res.ok) throw new Error(`Ollama /api/embed HTTP ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data.embeddings;
}

function formatDocForEmbed(chunk) {
  const header = [chunk.source_book, chunk.title, chunk.author].filter(Boolean).join(' · ');
  return `${header}\n${chunk.content_zh}${chunk.content_vi ? `\n${chunk.content_vi}` : ''}`.slice(0, 1200);
}

async function main() {
  const corpus = JSON.parse(fs.readFileSync(CORPUS_PATH, 'utf8'));

  // Pick 100 representative chunks spanning every collection & length profile
  const buckets = [
    { label: 'Đại Học', pred: (c) => c.source_path === '四书五经/daxue.json', limit: 6 },
    { label: 'Trung Dung', pred: (c) => c.source_path === '四书五经/zhongyong.json', limit: 8 },
    { label: 'Luận Ngữ', pred: (c) => c.source_path === '论语/lunyu.json', limit: 12 },
    { label: 'Mạnh Tử', pred: (c) => c.source_path === '四书五经/mengzi.json', limit: 10 },
    { label: 'Kinh Thi', pred: (c) => c.source_path === '诗经/shijing.json', limit: 12 },
    { label: 'Sở Từ', pred: (c) => c.source_path === '楚辞/chuci.json', limit: 10 },
    { label: 'Chu Dịch', pred: (c) => c.category === 'iching_core', limit: 12 },
    { label: 'Cổ Văn Quan Chỉ', pred: (c) => c.source_path === '蒙学/guwenguanzhi.json', limit: 12 },
    { label: 'Đường Thi ngắn', pred: (c) => c.source_path === '蒙学/tangshisanbaishou.json' && c.content_zh.length <= 120, limit: 10 },
    { label: 'Văn bản dài / Mông học', pred: (c) => c.source_path === '蒙学/dizigui.json' || c.source_path === '幽梦影/youmengying.json', limit: 8 },
  ];

  const selected = [];
  const seenIds = new Set();
  for (const b of buckets) {
    let taken = 0;
    for (const c of corpus) {
      if (taken >= b.limit) break;
      if (seenIds.has(c.id)) continue;
      if (b.pred(c)) {
        seenIds.add(c.id);
        selected.push(c);
        taken++;
      }
    }
  }

  const t0 = Date.now();
  const vectors = [];
  const batchSize = 20;
  let dims = 0;
  let nonFiniteCount = 0;
  let zeroNormCount = 0;

  for (let i = 0; i < selected.length; i += batchSize) {
    const slice = selected.slice(i, i + batchSize);
    const inputs = slice.map(formatDocForEmbed);
    const embs = await embedTexts(inputs);
    if (embs.length !== slice.length) {
      throw new Error(`Batch response count mismatch: expected ${slice.length}, got ${embs.length}`);
    }
    for (const rawVec of embs) {
      if (!dims) dims = rawVec.length;
      if (rawVec.length !== dims) throw new Error(`Unstable dimension: ${rawVec.length} != ${dims}`);
      if (!rawVec.every(Number.isFinite)) nonFiniteCount++;
      const normSq = rawVec.reduce((s, x) => s + x * x, 0);
      if (normSq === 0) zeroNormCount++;
      vectors.push(l2Normalize(rawVec));
    }
  }
  const embedDurationMs = Date.now() - t0;

  // Cross-lingual & semantic pilot probes
  const pilotQueries = [
    { q: 'Kinh Thi Quan Thư nói về người quân tử và thục nữ', expect: '关关雎鸠' },
    { q: 'Đại Học dạy tu thân chính tâm minh đức', expect: '明明德' },
    { q: 'Trung Dung nói về thiên mệnh và đạo lý', expect: '天命' },
    { q: 'Luận Ngữ Khổng Tử bàn về học tập và bằng hữu', expect: '学而' },
    { q: 'Chu Dịch quẻ Thuần Càn nguyên hanh lợi trinh', expect: '乾' },
    { q: 'Đệ Tử Quy dạy đạo hiếu kính cha mẹ', expect: '父母' },
    { q: 'Sở Từ Khuất Nguyên Ly Tao', expect: '离骚' },
    { q: 'Thơ Đường ánh trăng yên tĩnh nhớ quê', expect: '月' },
  ];

  const probeResults = [];
  let denseHitsAt5 = 0;
  for (const p of pilotQueries) {
    const qt0 = Date.now();
    const [rawQVec] = await embedTexts([`Instruct: Retrieve classical Chinese & Vietnamese philosophical or literary passages matching the query.\nQuery: ${p.q}`]);
    const qVec = l2Normalize(rawQVec);
    const scored = selected.map((c, idx) => ({
      id: c.id,
      source_book: c.source_book,
      title: c.title,
      score: Number(dot(qVec, vectors[idx]).toFixed(4)),
      content: c.content_zh,
    }));
    scored.sort((a, b) => b.score - a.score);
    const top5 = scored.slice(0, 5);
    const needle = normalizeClassicalText(foldTraditionalToSimplified(p.expect));
    const hitIdx = top5.findIndex((x) =>
      normalizeClassicalText(`${x.title} ${x.content}`).includes(needle),
    );
    if (hitIdx >= 0) denseHitsAt5++;
    probeResults.push({
      query: p.q,
      latencyMs: Date.now() - qt0,
      denseHitRank: hitIdx >= 0 ? hitIdx + 1 : null,
      top3: top5.slice(0, 3).map((x) => ({ id: x.id, source_book: x.source_book, title: x.title, score: x.score })),
    });
  }

  const report = {
    generatedAt: new Date().toISOString(),
    model: MODEL,
    pilotChunkCount: selected.length,
    uniqueChunkIds: seenIds.size,
    dimensions: dims,
    nonFiniteCount,
    zeroNormCount,
    embedDurationMs,
    throughputChunksPerSec: Number((selected.length / (embedDurationMs / 1000)).toFixed(2)),
    densePilotHitAt5: Number((denseHitsAt5 / pilotQueries.length).toFixed(4)),
    probeResults,
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(report, null, 2), 'utf8');
  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error('[rag-embed-pilot] Failed:', err);
  process.exit(1);
});


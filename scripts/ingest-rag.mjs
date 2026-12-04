#!/usr/bin/env node
/**
 * scripts/ingest-rag.mjs
 * Selective Classical Chinese + I Ching ETL & Local Vector Indexer (Ollama /api/embed).
 *
 * Usage:
 *   npm run ingest -- --limit 100
 *   npm run ingest -- --limit 200
 *   npm run ingest
 *   npm run ingest -- --query "Tôi có nên chuyển việc lúc này không?"
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_SOURCES_DIR = path.join(ROOT, 'data_sources', 'chinese-poetry');
const OUTPUT_DIR = path.join(ROOT, 'data', 'rag');
const CORPUS_FILE = path.join(OUTPUT_DIR, 'corpus.json');
const VECTORS_FILE = path.join(OUTPUT_DIR, 'vectors.bin');
const MANIFEST_FILE = path.join(OUTPUT_DIR, 'manifest.json');

function loadDotEnv() {
  for (const envName of ['.env.local', '.env']) {
    const p = path.join(ROOT, envName);
    if (!fs.existsSync(p)) continue;
    const raw = fs.readFileSync(p, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

loadDotEnv();

const OLLAMA_BASE_URL = (process.env.OLLAMA_BASE_URL || 'http://localhost:11434').replace(/\/+$/, '');
const OLLAMA_EMBED_MODEL = process.env.OLLAMA_EMBED_MODEL || 'qwen3-embedding:0.6b';

function parseArgs(argv) {
  const opts = { limit: 0, skipEmbed: false, query: '' };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--limit' && argv[i + 1]) {
      opts.limit = Math.max(1, Number.parseInt(argv[++i], 10) || 0);
    } else if (arg.startsWith('--limit=')) {
      opts.limit = Math.max(1, Number.parseInt(arg.split('=')[1], 10) || 0);
    } else if (arg === '--skip-embed') {
      opts.skipEmbed = true;
    } else if (arg === '--query' && argv[i + 1]) {
      opts.query = argv[++i];
    }
  }
  return opts;
}

/**
 * Group short classical lines into meaningful 140..380 character passages
 */
function chunkParagraphs(paragraphs, minLen = 110, maxLen = 360) {
  const chunks = [];
  let buffer = '';
  for (const raw of paragraphs) {
    const clean = String(raw || '').trim();
    if (!clean) continue;
    if (clean.length > maxLen) {
      if (buffer) {
        chunks.push(buffer);
        buffer = '';
      }
      // Split overly long prose on sentence punctuation
      const sentences = clean.split(/(?<=[。！？；])/).filter(Boolean);
      let sub = '';
      for (const s of sentences) {
        if (sub.length + s.length > maxLen && sub.length >= minLen) {
          chunks.push(sub);
          sub = s;
        } else {
          sub += s;
        }
      }
      if (sub) chunks.push(sub);
      continue;
    }

    if (buffer.length + clean.length > maxLen && buffer.length >= minLen) {
      chunks.push(buffer);
      buffer = clean;
    } else {
      buffer = buffer ? `${buffer}\n${clean}` : clean;
    }
  }
  if (buffer) chunks.push(buffer);
  return chunks;
}

function readJsonSafe(relPath) {
  const fullPath = path.join(DATA_SOURCES_DIR, relPath);
  if (!fs.existsSync(fullPath)) {
    console.warn(`[ingest] ⚠ Không tìm thấy ${relPath}, bỏ qua.`);
    return null;
  }
  return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
}

async function loadProjectModules() {
  const vite = await createServer({
    root: ROOT,
    logLevel: 'error',
    server: { middlewareMode: true },
    appType: 'custom',
  });
  try {
    const hexMod = await vite.ssrLoadModule('/src/data/hexagramsFull.ts');
    const conceptMod = await vite.ssrLoadModule('/src/lib/rag/concepts.ts');
    return {
      HEXAGRAMS_FULL: hexMod.HEXAGRAMS_FULL,
      extractConceptKeywords: conceptMod.extractConceptKeywords,
      buildCrossLingualQuery: conceptMod.buildCrossLingualQuery,
      scoreCrossLingualLexical: conceptMod.scoreCrossLingualLexical,
      stripVietnameseAccents: conceptMod.stripVietnameseAccents,
    };
  } finally {
    await vite.close();
  }
}

function buildIChingCoreChunks(hexagramsFull, extractConceptKeywords) {
  const chunks = [];
  for (const hex of hexagramsFull) {
    const zhHeader = [hex.judgmentZh, hex.imageZh ? `《象》曰：${hex.imageZh}` : '']
      .filter(Boolean)
      .join('\n');
    const viBody = [
      `Thoán từ: ${hex.judgment || ''}`,
      hex.image ? `Đại Tượng: ${hex.image}` : '',
      hex.overallMeaning ? `Tổng quan: ${hex.overallMeaning}` : '',
      hex.workMeaning ? `Công danh: ${hex.workMeaning}` : '',
      hex.loveMeaning ? `Gia đạo/Tình cảm: ${hex.loveMeaning}` : '',
      hex.financeMeaning ? `Tài chính: ${hex.financeMeaning}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    const keywords = Array.from(
      new Set([
        ...(hex.keywords || []),
        ...extractConceptKeywords(zhHeader, viBody, 'âm dương'),
      ]),
    );

    chunks.push({
      id: `iching-${String(hex.no).padStart(2, '0')}-core`,
      source_book: 'Chu Dịch (周易)',
      chapter: `Quẻ ${hex.no} · ${hex.name} (${hex.chineseName || ''})`,
      title: `${hex.symbol || ''} ${hex.name} — Thoán từ & Đại Tượng`.trim(),
      content_zh: zhHeader || `${hex.chineseName || hex.name}`,
      content_vi: viBody,
      keywords,
      category: 'iching_core',
      hexagram_no: hex.no,
    });

    if (Array.isArray(hex.lines)) {
      for (const line of hex.lines) {
        const lineVi = [
          line.translationVi,
          line.modernAdvice ? `Lời khuyên: ${line.modernAdvice}` : '',
          line.warning ? `Lưu ý: ${line.warning}` : '',
        ]
          .filter(Boolean)
          .join(' — ');

        chunks.push({
          id: `iching-${String(hex.no).padStart(2, '0')}-line-${line.lineNo}`,
          source_book: 'Chu Dịch (周易)',
          chapter: `Quẻ ${hex.no} · ${hex.name} (${hex.chineseName || ''})`,
          title: `Hào ${line.lineNo} · ${hex.name}`,
          content_zh: line.originalText || `爻${line.lineNo}`,
          content_vi: lineVi,
          keywords: Array.from(
            new Set([
              ...(hex.keywords || []).slice(0, 3),
              ...extractConceptKeywords(line.originalText || '', lineVi, 'thời vận'),
            ]),
          ),
          category: 'iching_core',
          hexagram_no: hex.no,
          line_no: line.lineNo,
        });
      }
    }
  }
  return chunks;
}

function buildClassicalReferenceChunks(extractConceptKeywords) {
  const buckets = [];

  // 1. Đại Học (大學)
  const daxue = readJsonSafe('四书五经/daxue.json');
  if (daxue?.paragraphs) {
    const items = [];
    daxue.paragraphs.forEach((p, idx) => {
      items.push({
        id: `daxue-${String(idx + 1).padStart(2, '0')}`,
        source_book: 'Tứ Thư · Đại Học (大學)',
        chapter: daxue.chapter || 'Đại Học',
        title: `Đại Học · Tiết ${idx + 1}`,
        content_zh: p,
        content_vi: 'Đạo tu thân, chính tâm, thành ý, tề gia, trị quốc và biết điểm dừng (tri chỉ) trong Đại Học.',
        keywords: extractConceptKeywords(p, '', 'đạo đức'),
        category: 'classical_reference',
      });
    });
    buckets.push(items);
  }

  // 2. Trung Dung (中庸)
  const zhongyong = readJsonSafe('四书五经/zhongyong.json');
  if (zhongyong?.paragraphs) {
    const items = [];
    zhongyong.paragraphs.forEach((p, idx) => {
      items.push({
        id: `zhongyong-${String(idx + 1).padStart(2, '0')}`,
        source_book: 'Tứ Thư · Trung Dung (中庸)',
        chapter: zhongyong.chapter || 'Trung Dung',
        title: `Trung Dung · Chương ${idx + 1}`,
        content_zh: p,
        content_vi: 'Triết lý giữ đạo Trung Hòa, chí thành cảm thông trời đất và "quân tử cư dị dĩ sĩ mệnh" trong Trung Dung.',
        keywords: extractConceptKeywords(p, '', 'đạo đức'),
        category: 'classical_reference',
      });
    });
    buckets.push(items);
  }

  // 3. Luận Ngữ (論語)
  const lunyu = readJsonSafe('论语/lunyu.json');
  if (Array.isArray(lunyu)) {
    const items = [];
    lunyu.forEach((sec, cIdx) => {
      const grouped = chunkParagraphs(sec.paragraphs || [], 120, 320);
      grouped.forEach((text, gIdx) => {
        items.push({
          id: `lunyu-${String(cIdx + 1).padStart(2, '0')}-${String(gIdx + 1).padStart(2, '0')}`,
          source_book: 'Tứ Thư · Luận Ngữ (論語)',
          chapter: sec.chapter || `Thiên ${cIdx + 1}`,
          title: `Luận Ngữ · ${sec.chapter} (${gIdx + 1})`,
          content_zh: text,
          content_vi: `Lời dạy của Khổng Tử và học trò trong thiên ${sec.chapter} về đạo xử thế, nhân nghĩa, tri nhân và hành tàng.`,
          keywords: extractConceptKeywords(text, '', 'đạo đức'),
          category: 'classical_reference',
        });
      });
    });
    buckets.push(items);
  }

  // 4. Mạnh Tử (孟子) — chọn lọc các đoạn súc tích giàu triết lý nghĩa-lợi, thiên thời-địa lợi-nhân hòa, tu dưỡng
  const mengzi = readJsonSafe('四书五经/mengzi.json');
  if (Array.isArray(mengzi)) {
    const items = [];
    mengzi.forEach((sec, cIdx) => {
      const grouped = chunkParagraphs(sec.paragraphs || [], 140, 360);
      grouped.slice(0, 22).forEach((text, gIdx) => {
        items.push({
          id: `mengzi-${String(cIdx + 1).padStart(2, '0')}-${String(gIdx + 1).padStart(2, '0')}`,
          source_book: 'Tứ Thư · Mạnh Tử (孟子)',
          chapter: sec.chapter || `Thiên ${cIdx + 1}`,
          title: `Mạnh Tử · ${sec.chapter} (${gIdx + 1})`,
          content_zh: text,
          content_vi: `Tư tưởng Mạnh Tử (${sec.chapter}) về nhân nghĩa, thiên thời địa lợi nhân hòa và rèn luyện bản lĩnh trước nghịch cảnh.`,
          keywords: extractConceptKeywords(text, '', 'đạo đức'),
          category: 'classical_reference',
        });
      });
    });
    buckets.push(items);
  }

  // 5. Kinh Thi (詩經) — chọn lọc Quốc Phong, Tiểu Nhã, Đại Nhã giàu điển tích đạo lý & tình cảm
  const shijing = readJsonSafe('诗经/shijing.json');
  if (Array.isArray(shijing)) {
    const items = [];
    const philosophicalPattern = /[君子德心憂敬明哲夙夜婚姻兄弟父母朋友風雨日月天命]/;
    for (let i = 0; i < shijing.length; i++) {
      const poem = shijing[i];
      if (!Array.isArray(poem.content) || poem.content.length === 0) continue;
      const text = poem.content.join('\n');
      if (!philosophicalPattern.test(text) && items.length > 80) continue;
      items.push({
        id: `shijing-${String(i + 1).padStart(3, '0')}`,
        source_book: 'Ngũ Kinh · Kinh Thi (詩經)',
        chapter: `${poem.chapter || ''} · ${poem.section || ''}`.replace(/^ · | · $/g, ''),
        title: `Kinh Thi · ${poem.title}`,
        content_zh: text.slice(0, 420),
        content_vi: `Thiên "${poem.title}" (${poem.chapter} · ${poem.section}) trong Kinh Thi — phản ánh tình cảm chân thành, đạo vợ chồng, tình thân và chí người quân tử.`,
        keywords: extractConceptKeywords(text, '', 'gia đạo'),
        category: 'classical_reference',
      });
      if (items.length >= 120) break;
    }
    buckets.push(items);
  }

  // 6. Sở Từ (楚辭) — Ly Tao, Bốc Cư, Ngư Phụ, Cửu Chương...
  const chuci = readJsonSafe('楚辞/chuci.json');
  if (Array.isArray(chuci)) {
    const items = [];
    const prioritySections = new Set(['离骚', '卜居', '渔父', '九章', '九歌', '远游', '九辩']);
    chuci.forEach((piece, pIdx) => {
      if (!prioritySections.has(piece.section) && items.length >= 60) return;
      const grouped = chunkParagraphs(piece.content || [], 120, 320);
      grouped.slice(0, 8).forEach((text, gIdx) => {
        items.push({
          id: `chuci-${String(pIdx + 1).padStart(2, '0')}-${String(gIdx + 1).padStart(2, '0')}`,
          source_book: 'Sở Từ (楚辭)',
          chapter: piece.section || piece.title,
          title: `${piece.title} · ${piece.author || 'Khuất Nguyên'} (${gIdx + 1})`,
          content_zh: text,
          content_vi: `Sở Từ (${piece.title}): Khí phách thanh cao, lòng trung chính trước thời cuộc đục trong và sự lựa chọn tiến thoái của bậc hiền sĩ.`,
          keywords: extractConceptKeywords(text, '', 'thời vận'),
          category: 'classical_reference',
        });
      });
    });
    buckets.push(items);
  }

  // 7. Mông Học: Tăng Quảng Hiền Văn (增廣賢文) & Chu Tử Gia Huấn (朱子家訓) & Ấu Học Quỳnh Lâm (幼學瓊林) & Đệ Tử Quy
  const zengguang = readJsonSafe('蒙学/zengguangxianwen.json');
  if (zengguang?.content) {
    const items = [];
    zengguang.content.forEach((sec, sIdx) => {
      const grouped = chunkParagraphs(sec.paragraphs || [], 110, 260);
      grouped.forEach((text, gIdx) => {
        items.push({
          id: `zengguang-${sIdx + 1}-${String(gIdx + 1).padStart(2, '0')}`,
          source_book: 'Mông Học · Tăng Quảng Hiền Văn (增廣賢文)',
          chapter: sec.chapter || 'Cổ Kim Hiền Văn',
          title: `Tăng Quảng Hiền Văn · ${sec.chapter} (${gIdx + 1})`,
          content_zh: text,
          content_vi: 'Cách ngôn đúc kết kinh nghiệm nhân tình thế thái, thời vận thịnh suy, tri nhân và giữ mình tỉnh táo.',
          keywords: extractConceptKeywords(text, '', 'nhân sự'),
          category: 'classical_reference',
        });
      });
    });
    buckets.push(items);
  }

  const zhuzi = readJsonSafe('蒙学/zhuzijiaxun.json');
  if (zhuzi?.paragraphs) {
    const items = chunkParagraphs(zhuzi.paragraphs, 110, 260).map((text, idx) => ({
      id: `zhuzijiaxun-${String(idx + 1).padStart(2, '0')}`,
      source_book: 'Mông Học · Chu Tử Gia Huấn (朱子家訓)',
      chapter: 'Trị Gia Cách Ngôn',
      title: `Chu Tử Gia Huấn · Đoạn ${idx + 1}`,
      content_zh: text,
      content_vi: 'Lời răn của Chu Bá Lư về đạo trị gia, cần kiệm, phòng xa ("nghi vị vũ nhi trù mậu") và giữ hòa khí gia đình.',
      keywords: extractConceptKeywords(text, '', 'gia đạo'),
      category: 'classical_reference',
    }));
    buckets.push(items);
  }

  const youxue = readJsonSafe('蒙学/youxueqionglin.json');
  if (youxue?.content) {
    const items = [];
    const allowedChapters = new Set([
      '天文', '歲時', '朝廷', '文臣', '祖孫父子', '兄弟', '夫婦', '朋友賓主', '婚姻', '人事', '貧富', '疾病死喪',
    ]);
    for (const vol of youxue.content) {
      for (const ch of vol.content || []) {
        if (!allowedChapters.has(ch.chapter)) continue;
        const grouped = chunkParagraphs(ch.paragraphs || [], 120, 320);
        grouped.slice(0, 5).forEach((text, gIdx) => {
          items.push({
            id: `youxue-${ch.chapter}-${gIdx + 1}`,
            source_book: 'Mông Học · Ấu Học Quỳnh Lâm (幼學瓊林)',
            chapter: `${vol.title} · ${ch.chapter}`,
            title: `Ấu Học Quỳnh Lâm · ${ch.chapter} (${gIdx + 1})`,
            content_zh: text,
            content_vi: `Điển tích cổ điển Trung Hoa thuộc chủ đề "${ch.chapter}" (Ấu Học Quỳnh Lâm).`,
            keywords: extractConceptKeywords(text, '', 'nhân sự'),
            category: 'classical_reference',
          });
        });
      }
    }
    buckets.push(items);
  }

  // 8. U Mộng Ảnh (幽夢影) — châm ngôn triết lý tĩnh tại, nhân sinh Á Đông
  const youmeng = readJsonSafe('幽梦影/youmengying.json');
  if (Array.isArray(youmeng)) {
    const rawAphorisms = youmeng.slice(0, 90).map((entry) => entry.content).filter(Boolean);
    const items = chunkParagraphs(rawAphorisms, 120, 280).map((text, idx) => ({
      id: `youmengying-${String(idx + 1).padStart(2, '0')}`,
      source_book: 'U Mộng Ảnh (幽夢影)',
      chapter: 'Trương Triều Tùy Bút',
      title: `U Mộng Ảnh · Triết Ngôn ${idx + 1}`,
      content_zh: text,
      content_vi: 'Tùy bút triết lý nhân sinh thanh nhã của Trương Triều về tri kỷ, bốn mùa, tâm cảnh và đạo thưởng thức cuộc sống.',
      keywords: extractConceptKeywords(text, '', 'đạo đức'),
      category: 'classical_reference',
    }));
    buckets.push(items);
  }

  // 9. Cổ Văn Quan Chỉ (古文觀止) — chọn lọc các thiên triết lý ngắn kinh điển
  const guwen = readJsonSafe('蒙学/guwenguanzhi.json');
  if (guwen?.content) {
    const items = [];
    for (const vol of guwen.content) {
      for (const essay of vol.content || []) {
        const grouped = chunkParagraphs(essay.paragraphs || [], 140, 340);
        if (grouped.length > 0 && items.length < 80) {
          items.push({
            id: `guwen-${items.length + 1}`,
            source_book: 'Cổ Văn Quan Chỉ (古文觀止)',
            chapter: `${vol.title} · ${essay.source || ''}`.trim(),
            title: `${essay.chapter} (${(essay.author || '').trim()})`,
            content_zh: grouped[0],
            content_vi: `Trích thiên cổ văn kinh điển "${essay.chapter}" (${essay.source || vol.title}) bàn về đạo trị sự, nhân nghĩa và nhìn xa trông rộng.`,
            keywords: extractConceptKeywords(grouped[0], '', 'công danh'),
            category: 'classical_reference',
          });
        }
      }
    }
    buckets.push(items);
  }

  // Interleave buckets round-robin so even small --limit samples cover all classical books!
  const interleaved = [];
  const maxLen = Math.max(0, ...buckets.map((b) => b.length));
  for (let i = 0; i < maxLen; i++) {
    for (const bucket of buckets) {
      if (i < bucket.length) interleaved.push(bucket[i]);
    }
  }
  return interleaved;
}

function formatTextForEmbedding(chunk) {
  return [
    `[${chunk.source_book} · ${chunk.chapter}] ${chunk.title}`,
    chunk.content_zh,
    chunk.content_vi ? `Ý nghĩa: ${chunk.content_vi}` : '',
    chunk.keywords?.length ? `Chủ đề: ${chunk.keywords.join(', ')}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function l2Normalize(vec) {
  let sumSq = 0;
  for (let i = 0; i < vec.length; i++) sumSq += vec[i] * vec[i];
  const norm = Math.sqrt(sumSq) || 1;
  const out = new Float32Array(vec.length);
  for (let i = 0; i < vec.length; i++) out[i] = vec[i] / norm;
  return out;
}

async function resolveActiveEmbedModel() {
  try {
    const resp = await fetch(`${OLLAMA_BASE_URL}/api/tags`);
    if (!resp.ok) return OLLAMA_EMBED_MODEL;
    const data = await resp.json();
    const names = (data.models || []).map((m) => m.name);
    if (names.includes(OLLAMA_EMBED_MODEL)) return OLLAMA_EMBED_MODEL;
    const dedicatedEmbed = names.find((n) => /embed|bge|minilm/i.test(n));
    if (dedicatedEmbed) {
      console.log(`[ingest] ℹ Model "${OLLAMA_EMBED_MODEL}" chưa tải, chuyển sang model embed sẵn có: "${dedicatedEmbed}".`);
      return dedicatedEmbed;
    }
    const qwenFallback = names.find((n) => n.toLowerCase().startsWith('qwen3:8b')) || names[0];
    if (qwenFallback) {
      console.log(`[ingest] ℹ Model "${OLLAMA_EMBED_MODEL}" chưa tải, dùng "${qwenFallback}" qua Ollama /api/embed.`);
      return qwenFallback;
    }
  } catch {
    // ignore and try default
  }
  return OLLAMA_EMBED_MODEL;
}

async function embedTextsViaOllama(texts, modelName) {
  const BATCH_SIZE = 16;
  const allVectors = [];
  let dimensions = 0;

  for (let start = 0; start < texts.length; start += BATCH_SIZE) {
    const batch = texts.slice(start, start + BATCH_SIZE);
    const resp = await fetch(`${OLLAMA_BASE_URL}/api/embed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: modelName,
        input: batch,
      }),
    });

    if (!resp.ok) {
      const errBody = await resp.text();
      throw new Error(`Ollama /api/embed HTTP ${resp.status}: ${errBody}`);
    }

    const json = await resp.json();
    if (!Array.isArray(json.embeddings) || json.embeddings.length !== batch.length) {
      throw new Error('Phản hồi từ Ollama /api/embed không hợp lệ.');
    }

    for (const rawVec of json.embeddings) {
      if (!dimensions) dimensions = rawVec.length;
      allVectors.push(l2Normalize(rawVec));
    }

    const done = Math.min(texts.length, start + BATCH_SIZE);
    process.stdout.write(`\r[ingest] Đang tạo vector (${modelName}): ${done}/${texts.length} chunks...`);
  }
  process.stdout.write('\n');
  return { vectors: allVectors, dimensions };
}

async function runCliQueryTest(
  query,
  corpus,
  vectorsBuffer,
  dimensions,
  embedModelUsed,
  buildCrossLingualQuery,
  scoreCrossLingualLexical,
  stripVietnameseAccents,
) {
  console.log(`\n[ingest] 🔎 Kiểm thử truy vấn RAG: "${query}"`);
  const { expandedQuery, matchedConcepts, zhSearchTerms } = buildCrossLingualQuery({ question: query });
  console.log(`[ingest]    Khái niệm ánh xạ: ${matchedConcepts.join(', ') || '(mặc định)'}`);
  const viTokens = stripVietnameseAccents(query)
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3);

  let scored = [];
  if (vectorsBuffer && dimensions > 0) {
    const { vectors } = await embedTextsViaOllama([expandedQuery], embedModelUsed);
    const qVec = vectors[0];
    const floatView = new Float32Array(
      vectorsBuffer.buffer,
      vectorsBuffer.byteOffset,
      vectorsBuffer.byteLength / 4,
    );

    scored = corpus.map((chunk, idx) => {
      const offset = idx * dimensions;
      let dot = 0;
      for (let d = 0; d < dimensions; d++) {
        dot += qVec[d] * floatView[offset + d];
      }
      const lex = scoreCrossLingualLexical({
        contentZh: chunk.content_zh,
        searchableVi: `${chunk.title} ${chunk.chapter} ${chunk.content_vi || ''}`,
        chunkKeywords: chunk.keywords,
        matchedConcepts,
        zhSearchTerms,
        viTokens,
      });
      return { chunk, score: dot * 0.8 + lex * 0.2 };
    });
  } else {
    scored = corpus.map((chunk) => ({
      chunk,
      score: scoreCrossLingualLexical({
        contentZh: chunk.content_zh,
        searchableVi: `${chunk.title} ${chunk.chapter} ${chunk.content_vi || ''}`,
        chunkKeywords: chunk.keywords,
        matchedConcepts,
        zhSearchTerms,
        viTokens,
      }),
    }));
  }

  const topClassical = scored
    .filter((x) => x.chunk.category === 'classical_reference')
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const topIChing = scored
    .filter((x) => x.chunk.category === 'iching_core')
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  console.log('  ── Top Chu Dịch (iching_core):');
  for (const item of topIChing) {
    console.log(`     [${item.score.toFixed(3)}] ${item.chunk.chapter} · ${item.chunk.title} — ${item.chunk.content_zh.slice(0, 65)}`);
  }
  console.log('  ── Top Cổ Thư (classical_reference):');
  for (const item of topClassical) {
    console.log(`     [${item.score.toFixed(3)}] ${item.chunk.source_book} · ${item.chunk.title} — ${item.chunk.content_zh.replace(/\n/g, ' ').slice(0, 75)}...`);
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const {
    HEXAGRAMS_FULL,
    extractConceptKeywords,
    buildCrossLingualQuery,
    scoreCrossLingualLexical,
    stripVietnameseAccents,
  } = await loadProjectModules();

  if (opts.query && fs.existsSync(CORPUS_FILE) && fs.existsSync(MANIFEST_FILE) && !opts.limit) {
    const corpus = JSON.parse(fs.readFileSync(CORPUS_FILE, 'utf8'));
    const manifest = JSON.parse(fs.readFileSync(MANIFEST_FILE, 'utf8'));
    const vecBuf = manifest.hasVectors && fs.existsSync(VECTORS_FILE)
      ? fs.readFileSync(VECTORS_FILE)
      : null;
    await runCliQueryTest(
      opts.query,
      corpus,
      vecBuf,
      manifest.dimensions || 0,
      manifest.embedModel || OLLAMA_EMBED_MODEL,
      buildCrossLingualQuery,
      scoreCrossLingualLexical,
      stripVietnameseAccents,
    );
    return;
  }

  console.log('[ingest] Bắt đầu chuẩn hóa kho tri thức Kinh Dịch & Cổ Thư...');
  const ichingChunks = buildIChingCoreChunks(HEXAGRAMS_FULL, extractConceptKeywords);
  const classicalChunks = buildClassicalReferenceChunks(extractConceptKeywords);

  let selected = [];
  if (opts.limit > 0) {
    // Stratified slice: 40% iching_core (full hexagram cores first) + 60% classical_reference
    const ichingCoreHeaders = ichingChunks.filter((c) => !c.line_no);
    const ichingLines = ichingChunks.filter((c) => Boolean(c.line_no));
    const orderedIChing = [...ichingCoreHeaders, ...ichingLines];

    const ichingQuota = Math.min(orderedIChing.length, Math.max(10, Math.round(opts.limit * 0.4)));
    const classicalQuota = Math.max(0, opts.limit - ichingQuota);
    selected = [
      ...orderedIChing.slice(0, ichingQuota),
      ...classicalChunks.slice(0, classicalQuota),
    ];
    console.log(`[ingest] Chế độ --limit ${opts.limit}: Chọn ${selected.length} chunks (${ichingQuota} iching_core + ${selected.length - ichingQuota} classical_reference).`);
  } else {
    selected = [...ichingChunks, ...classicalChunks];
    console.log(`[ingest] Tổng cộng ${selected.length} chunks (${ichingChunks.length} iching_core + ${classicalChunks.length} classical_reference).`);
  }

  fs.writeFileSync(CORPUS_FILE, JSON.stringify(selected, null, 2), 'utf8');

  let hasVectors = false;
  let dimensions = 0;
  let usedEmbedModel = OLLAMA_EMBED_MODEL;

  if (!opts.skipEmbed) {
    try {
      usedEmbedModel = await resolveActiveEmbedModel();
      const textsToEmbed = selected.map(formatTextForEmbedding);
      const result = await embedTextsViaOllama(textsToEmbed, usedEmbedModel);
      dimensions = result.dimensions;
      const flat = new Float32Array(result.vectors.length * dimensions);
      result.vectors.forEach((v, i) => flat.set(v, i * dimensions));
      fs.writeFileSync(VECTORS_FILE, Buffer.from(flat.buffer));
      hasVectors = true;
      console.log(`[ingest] ✓ Đã lưu vector index (${result.vectors.length} × ${dimensions} chiều) tại data/rag/vectors.bin`);
    } catch (err) {
      console.warn(`[ingest] ⚠ Không thể tạo vector qua Ollama (${err.message}). Đã lưu corpus JSON cho chế độ Lexical Fallback.`);
    }
  }

  const manifest = {
    version: '1.0.0',
    createdAt: new Date().toISOString(),
    embedModel: usedEmbedModel,
    dimensions,
    chunkCount: selected.length,
    ichingCoreCount: selected.filter((c) => c.category === 'iching_core').length,
    classicalRefCount: selected.filter((c) => c.category === 'classical_reference').length,
    hasVectors,
  };
  fs.writeFileSync(MANIFEST_FILE, JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`[ingest] ✓ Hoàn tất! Manifest lưu tại data/rag/manifest.json`);

  if (opts.query) {
    const vecBuf = hasVectors ? fs.readFileSync(VECTORS_FILE) : null;
    await runCliQueryTest(
      opts.query,
      selected,
      vecBuf,
      dimensions,
      usedEmbedModel,
      buildCrossLingualQuery,
      scoreCrossLingualLexical,
      stripVietnameseAccents,
    );
  }
}

main().catch((err) => {
  console.error('[ingest] ✗ Lỗi nghiêm trọng:', err);
  process.exit(1);
});


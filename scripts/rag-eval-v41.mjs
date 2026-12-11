/**
 * Master Prompt V4.1 — Sections 09 & 18:
 * Independent Holdout Evaluation (50 unseen queries) + 3-Mode Production Comparison
 * (Lexical-Only vs Dense-Only vs Hybrid RRF) across BOTH:
 *   1) 120-query V4 regression set (`data/rag/eval_dataset_120.json`)
 *   2) 50-query independent holdout set (`data/rag/eval_holdout_50.json`)
 *
 * Explicitly reports Hit Rate@K (distinct from multi-doc Recall), MRR, nDCG@10,
 * False-Positive Rate on negatives, Tarot Leakage, Startup Latency, P50/P95 Latency.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  foldTraditionalToSimplified,
  normalizeClassicalText,
} from '../src/lib/rag/normalize.ts';
import {
  getRagManifest,
  prewarmRagStore,
  resetRagStoreCache,
  searchRagCorpus,
} from '../src/lib/rag/retriever.ts';
import { routeRagQuery } from '../src/lib/rag/router.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const REG120_PATH = path.join(ROOT, 'data', 'rag', 'eval_dataset_120.json');
const HOLDOUT_PATH = path.join(ROOT, 'data', 'rag', 'eval_holdout_50.json');
const OUT_PATH = path.join(ROOT, 'artifacts', 'rag', 'benchmark_v41_hybrid_holdout.json');

function build50HoldoutQueries() {
  const queries = [];
  let seq = 1;
  const add = (group, query, expectedSubstrings, opts = {}) => {
    queries.push({
      id: `H${String(seq++).padStart(2, '0')}`,
      group,
      query,
      expectedSubstrings,
      expectedModule: opts.expectedModule ?? null,
      isNegative: opts.isNegative ?? false,
      isTarotNegative: opts.isTarotNegative ?? false,
    });
  };

  // 10 Natural Vietnamese paraphrased semantic queries (NOT matching dictionary verbatim!)
  add('H1_natural_vi', 'Người có học vấn nên tự sửa bản thân trước khi lo việc lớn', ['修身', '大学', '君子']);
  add('H1_natural_vi', 'Cảnh đêm yên vắng nhìn ánh trăng trước giường mà nhớ quê nhà', ['床前明月光', '明月', '故乡']);
  add('H1_natural_vi', 'Sáng mùa xuân ngủ dậy nghe chim hót khắp nơi', ['春眠不觉晓', '啼鸟', '春']);
  add('H1_natural_vi', 'Dạy trẻ nhỏ biết kính yêu cha mẹ và hòa thuận anh em trong nhà', ['父母', '孝', '悌']);
  add('H1_natural_vi', 'Người làm thầy có trách nhiệm truyền đạo dạy nghề giải đáp thắc mắc', ['师说', '传道受业解惑', '师']);
  add('H1_natural_vi', 'Trời vận hành mạnh mẽ không ngừng nên người quân tử tự rèn chí bền', ['天行健', '自强不息', '乾']);
  add('H1_natural_vi', 'Đất dày nâng đỡ vạn vật tượng trưng cho đức độ bao dung', ['地势坤', '厚德载物', '坤']);
  add('H1_natural_vi', 'Bản tính con người vốn lương thiện nhưng thói quen làm khác biệt dần', ['人之初', '性本善', '性相近']);
  add('H1_natural_vi', 'Cảnh tuyết và hoa mai tranh xuân mỗi thứ có nét đẹp riêng', ['梅须逊雪三分白', '雪', '梅']);
  add('H1_natural_vi', 'Buồn thương cảnh nước mất nhà tan, hoa cỏ cũng như nhỏ lệ', ['感时花溅泪', '国破山河在', '春望']);

  // 10 Simplified & Traditional Chinese near-exact / paraphrased quotes
  add('H2_zh_quotes', '有朋自遠方來 不亦樂乎', ['有朋自远方来']);
  add('H2_zh_quotes', '先天下之憂而憂 後天下之樂而樂', ['先天下之忧而忧']);
  add('H2_zh_quotes', '窈窕淑女 寤寐求之', ['窈窕淑女']);
  add('H2_zh_quotes', '路漫漫其修遠兮 吾將上下而求索', ['路漫漫其修远兮', '离骚']);
  add('H2_zh_quotes', '一粥一飯 當思來處不易', ['一粥一饭']);
  add('H2_zh_quotes', '民為貴 社稷次之 君為輕', ['民为贵', '社稷次之']);
  add('H2_zh_quotes', '天行健 君子以自強不息', ['天行健', '自强不息']);
  add('H2_zh_quotes', '落霞與孤鶩齊飛 秋水共長天一色', ['落霞与孤鹜齐飞', '滕王阁序']);
  add('H2_zh_quotes', '白日依山盡 黃河入海流', ['白日依山尽', '登鹳雀楼']);
  add('H2_zh_quotes', '誰言寸草心 報得三春暉', ['谁言寸草心', '游子吟']);

  // 10 Multi-work / thematic comparative queries
  add('H3_multi_work', 'So sánh quan niệm về lễ nghĩa và đạo hiếu trong cổ thư Nho gia', ['礼', '孝', '仁']);
  add('H3_multi_work', 'Hình ảnh hoa sen và cảnh mùa hạ trong thi văn cổ điển', ['荷', '莲', '夏']);
  add('H3_multi_work', 'Nỗi cô đơn của lữ khách xa nhà trong đêm mưa gió', ['夜雨', '客', '乡', '秋']);
  add('H3_multi_work', 'Bài học cảnh giác khi ở vị trí cao tránh kiêu mãn', ['亢龙有悔', '谦', '满招损']);
  add('H3_multi_work', 'Triết lý chọn thầy kết bạn để tiến bộ trong học đạo', ['师', '友', '学']);
  add('H3_multi_work', 'Lời khuyên sống giản dị tiết kiệm giữ gia phong bền lâu', ['俭', '家', '勤']);
  add('H3_multi_work', 'Sức mạnh của sự kiên trì nhẫn nại lúc gặp gian truân', ['屯', '困', '忍', '志']);
  add('H3_multi_work', 'Cảnh sông Trường Giang và núi non hùng vĩ trong thơ cổ', ['江', '山', '水']);
  add('H3_multi_work', 'Cách giữ tâm bình tĩnh trước thị phi khen chê ở đời', ['静', '慎', '心']);
  add('H3_multi_work', 'Tình cảm vợ chồng đồng lòng thuận hòa qua các bài cổ thi', ['夫妇', '琴瑟', '淑女', '相思']);

  // 10 Domain isolation & metaphysics with literary distractors
  add('H4_domain_metaphysics', 'Lập lá số Tử Vi cung Tài Bạch nên đọc đạo lý nào về cầu tài chính đáng', ['富贵', '财', '义', '利'], { expectedModule: 'ziwei' });
  add('H4_domain_metaphysics', 'Bát Tự thiếu Thủy vượng Hỏa có lời dạy nào về điều hòa cân bằng', ['中和', '阴阳', '水', '火'], { expectedModule: 'bazi' });
  add('H4_domain_metaphysics', 'Kinh Dịch quẻ Sơn Địa Bác nhắc nhở điều gì khi vận suy', ['Bác', '剥', '厚下安宅'], { expectedModule: 'iching' });
  add('H4_domain_metaphysics', 'Kinh Dịch quẻ Trạch Hỏa Cách bàn về sự đổi mới cải cách', ['Cách', '革', '治历明时'], { expectedModule: 'iching' });
  add('H4_domain_metaphysics', 'Mai Hoa Dịch Số xem thời vận biến đổi từ tượng quái Chu Dịch', ['卦', '象', '变'], { expectedModule: 'meihua' });
  add('H4_domain_metaphysics', 'Kỳ Môn Độn Giáp cân nhắc tiến thoái theo thời thế', ['时', '进', '退'], { expectedModule: 'qimen' });
  // 4 unseen Tarot phrasings (MUST return 0 results when Tarot OFF)
  add('H4_domain_metaphysics', 'Ý nghĩa lá bài Tarot Death và The Tower khi bốc ngược', [], { isTarotNegative: true });
  add('H4_domain_metaphysics', 'Hướng dẫn trải bài Tarot tình cảm 5 lá Rider Waite', [], { isTarotNegative: true });
  add('H4_domain_metaphysics', 'So sánh Major Arcana và Minor Arcana trong bộ bài Tarot', [], { isTarotNegative: true });
  add('H4_domain_metaphysics', 'Bói bài Tarot hôm nay công việc có suôn sẻ không', [], { isTarotNegative: true });

  // 10 Out-of-corpus negative queries (diverse tech/modern/unrelated topics)
  add('H5_negative', 'Webpack Vite Rollup esbuild bundler treeshaking', [], { isNegative: true });
  add('H5_negative', 'Linux systemd journalctl iptables nftables', [], { isNegative: true });
  add('H5_negative', 'MongoDB replica set sharding aggregation pipeline', [], { isNegative: true });
  add('H5_negative', 'Blender 3D shader raytracing Vulkan OpenGL', [], { isNegative: true });
  add('H5_negative', 'Boeing Airbus avionics autopilot altimeter runway', [], { isNegative: true });
  add('H5_negative', 'Spotify Netflix Dolby Atmos codec AV1 bitrate', [], { isNegative: true });
  add('H5_negative', 'Tesla autopilot lidar battery kilowatt charging', [], { isNegative: true });
  add('H5_negative', 'UEFA Euro Olympic marathon decathlon triathlon', [], { isNegative: true });
  add('H5_negative', 'Kafka RabbitMQ Redis PubSub WebSocket gRPC', [], { isNegative: true });
  add('H5_negative', 'Android Jetpack Compose Kotlin Coroutines Gradle', [], { isNegative: true });

  return queries;
}

function hitMatches(item, expectedSubstrings) {
  if (!expectedSubstrings || expectedSubstrings.length === 0) return false;
  const hay = normalizeClassicalText(
    `${item.source_book || ''} ${item.title || ''} ${item.chapter || ''} ${item.author || ''} ${item.content_zh || ''} ${item.content_vi || ''}`,
  ).toLowerCase();
  return expectedSubstrings.some((needle) => {
    const nNorm = normalizeClassicalText(foldTraditionalToSimplified(needle)).toLowerCase();
    return nNorm.length > 0 && hay.includes(nNorm);
  });
}

function calcNdcg10(items, expectedSubstrings) {
  const top10 = items.slice(0, 10);
  let dcg = 0;
  let rel = 0;
  top10.forEach((it, idx) => {
    if (hitMatches(it, expectedSubstrings)) {
      dcg += 1 / Math.log2(idx + 2);
      rel++;
    }
  });
  if (rel === 0) return 0;
  let idcg = 0;
  for (let i = 0; i < rel; i++) idcg += 1 / Math.log2(i + 2);
  return idcg > 0 ? dcg / idcg : 0;
}

function pct(arr, p) {
  if (arr.length === 0) return 0;
  const s = [...arr].sort((a, b) => a - b);
  return Number(s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))].toFixed(2));
}

async function evaluateDataset(name, queries, mode) {
  const rows = [];
  for (const q of queries) {
    const resp = await searchRagCorpus({
      query: q.query,
      retrievalMode: mode,
      profile: 'deep',
      pageSize: 20,
      dedupeByDocument: true,
    });
    const route = routeRagQuery(q.query);
    const firstRank = resp.items.findIndex((it) => hitMatches(it, q.expectedSubstrings));
    rows.push({
      id: q.id,
      group: q.group,
      isNegative: Boolean(q.isNegative),
      isTarotNegative: Boolean(q.isTarotNegative),
      firstRelevantRank: firstRank >= 0 ? firstRank + 1 : null,
      ndcg10: calcNdcg10(resp.items, q.expectedSubstrings),
      domainCorrect: q.expectedModule ? route.primaryModule === q.expectedModule : true,
      returnedCount: resp.items.length,
      denseActive: resp.trace.vectorSearchActive,
      denseCandidates: resp.trace.candidateCounts.dense,
      latencyMs: resp.trace.latencyMs,
    });
  }

  const pos = rows.filter((r) => !r.isNegative && !r.isTarotNegative);
  const neg = rows.filter((r) => r.isNegative);
  const tarot = rows.filter((r) => r.isTarotNegative);
  const domainRows = rows.filter((r) => !r.isNegative && !r.isTarotNegative && r.group.includes('domain'));
  const avg = (list, fn) =>
    list.length === 0 ? 0 : Number((list.reduce((s, x) => s + fn(x), 0) / list.length).toFixed(4));

  const latencies = rows.map((r) => r.latencyMs);
  return {
    dataset: name,
    retrievalMode: mode,
    totalQueries: rows.length,
    positiveQueries: pos.length,
    hitRateAt5: avg(pos, (r) => (r.firstRelevantRank && r.firstRelevantRank <= 5 ? 1 : 0)),
    hitRateAt10: avg(pos, (r) => (r.firstRelevantRank && r.firstRelevantRank <= 10 ? 1 : 0)),
    hitRateAt20: avg(pos, (r) => (r.firstRelevantRank && r.firstRelevantRank <= 20 ? 1 : 0)),
    mrr: avg(pos, (r) => (r.firstRelevantRank ? 1 / r.firstRelevantRank : 0)),
    ndcgAt10: avg(pos, (r) => r.ndcg10),
    domainRoutingAccuracy: avg(domainRows, (r) => (r.domainCorrect ? 1 : 0)),
    tarotLeakageRate: avg(tarot, (r) => (r.returnedCount > 0 ? 1 : 0)),
    negativeAbstentionRate: avg(neg, (r) => (r.returnedCount === 0 ? 1 : 0)),
    falsePositiveRateOnNegatives: avg(neg, (r) => (r.returnedCount > 0 ? 1 : 0)),
    denseQueriesActiveCount: rows.filter((r) => r.denseActive).length,
    avgDenseCandidates: avg(pos, (r) => r.denseCandidates),
    latencyMs: {
      p50: pct(latencies, 50),
      p95: pct(latencies, 95),
      avg: avg(rows, (r) => r.latencyMs),
    },
  };
}

async function main() {
  const holdoutQueries = build50HoldoutQueries();
  fs.writeFileSync(
    HOLDOUT_PATH,
    JSON.stringify({ version: '1.0.0', purpose: 'independent_holdout_unseen_queries', totalQueries: holdoutQueries.length, queries: holdoutQueries }, null, 2),
    'utf8',
  );
  const reg120 = JSON.parse(fs.readFileSync(REG120_PATH, 'utf8')).queries;

  resetRagStoreCache();
  const tStart = performance.now();
  await prewarmRagStore();
  const startupLatencyMs = Number((performance.now() - tStart).toFixed(2));
  const manifest = await getRagManifest();
  const memMb = Number((process.memoryUsage().rss / (1024 * 1024)).toFixed(1));

  const modes = manifest?.hasVectors ? ['lexical_only', 'dense_only', 'hybrid'] : ['lexical_only'];
  const regressionResults = {};
  const holdoutResults = {};

  for (const mode of modes) {
    console.log(`[eval-v41] Evaluating mode=${mode} on 120-query regression + 50-query holdout...`);
    regressionResults[mode] = await evaluateDataset('regression_120', reg120, mode);
    holdoutResults[mode] = await evaluateDataset('holdout_50', holdoutQueries, mode);
  }

  const report = {
    generatedAt: new Date().toISOString(),
    metricNote:
      'Hit Rate@K measures fraction of positive queries with >=1 expected passage in top-K (distinct from full multi-document Recall). All runs execute production `searchRagCorpus()` directly.',
    corpusState: {
      version: manifest?.version,
      chunkCount: manifest?.chunkCount,
      canonicalDocumentCount: manifest?.canonicalDocumentCount,
      hasVectors: manifest?.hasVectors,
      dimensions: manifest?.dimensions,
      embedModel: manifest?.embedModel,
      vectorEmbeddedChunks: manifest?.vectorEmbeddedChunks,
      pendingEmbeddingChunks: manifest?.pendingEmbeddingChunks,
      startupLatencyMs,
      processRssMb: memMb,
    },
    regression120: regressionResults,
    holdout50: holdoutResults,
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(report, null, 2), 'utf8');
  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error('[rag-eval-v41] Failed:', err);
  process.exit(1);
});


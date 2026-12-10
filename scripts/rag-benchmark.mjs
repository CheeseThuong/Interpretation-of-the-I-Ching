/**
 * Master Prompt V4 — Section 27:
 * 120-Query Evaluation Dataset Generator & Real Before-vs-After Benchmark Suite
 *
 * Compares:
 *   BEFORE (v1 baseline): saved v1 corpus (1,102 chunks, 9/20 files truncated) + v1 lexical concepts scorer
 *   AFTER  (v2 expanded): full local corpus (3,048 chunks, 20/20 files, 1,523 canonical docs) + Hybrid RRF Engine
 *
 * Outputs:
 *   - data/rag/eval_dataset_120.json
 *   - artifacts/rag/benchmark_before_after.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildCrossLingualQuery,
  scoreCrossLingualLexical,
  stripVietnameseAccents,
} from '../src/lib/rag/concepts.ts';
import {
  foldTraditionalToSimplified,
  normalizeClassicalText,
} from '../src/lib/rag/normalize.ts';
import {
  prewarmRagStore,
  searchRagCorpus,
} from '../src/lib/rag/retriever.ts';
import { routeRagQuery } from '../src/lib/rag/router.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const EVAL_PATH = path.join(ROOT_DIR, 'data', 'rag', 'eval_dataset_120.json');
const BENCHMARK_OUT = path.join(ROOT_DIR, 'artifacts', 'rag', 'benchmark_before_after.json');
const V1_CORPUS_BACKUP =
  'C:\\Users\\nguye\\.gemini\\antigravity\\brain\\30c6bfaa-08be-498b-a4a9-088cb18954ca\\scratch\\rag-v1-baseline\\corpus.v1.json';
const V1_MANIFEST_BACKUP =
  'C:\\Users\\nguye\\.gemini\\antigravity\\brain\\30c6bfaa-08be-498b-a4a9-088cb18954ca\\scratch\\rag-v1-baseline\\manifest.v1.json';

function build120EvalQueries() {
  const queries = [];
  let seq = 1;
  const add = (group, query, matchAnySubstrings, opts = {}) => {
    queries.push({
      id: `Q${String(seq++).padStart(3, '0')}`,
      group,
      query,
      expectedSubstrings: matchAnySubstrings,
      expectedModule: opts.expectedModule ?? null,
      expectZeroTarot: opts.expectZeroTarot ?? true,
      isNegative: opts.isNegative ?? false,
      isTarotNegative: opts.isTarotNegative ?? false,
    });
  };

  // Group A (20): Exact Title / Author / Classical Phrase Lookup (Simp + Trad + newly unlocked Tier 2)
  add('A_exact', '詩經 關雎', ['关关雎鸠']);
  add('A_exact', '静夜思 李白', ['床前明月光']);
  add('A_exact', '春晓 孟浩然', ['春眠不觉晓']);
  add('A_exact', '弟子规 入则孝', ['父母呼', '入则孝']);
  add('A_exact', '古文观止 师说', ['古之学者必有师']);
  add('A_exact', '岳阳楼记 范仲淹', ['先天下之忧而忧', '庆历四年春']);
  add('A_exact', '出师表 诸葛亮', ['先帝创业未半']);
  add('A_exact', '大学 明明德', ['大学之道', '在明明德']);
  add('A_exact', '中庸 天命之谓性', ['天命之谓性']);
  add('A_exact', '论语 学而时习之', ['学而时习之']);
  add('A_exact', '孟子 梁惠王', ['孟子见梁惠王']);
  add('A_exact', '楚辞 离骚', ['帝高阳之苗裔兮']);
  add('A_exact', '幽梦影 张潮', ['幽梦影', '花']);
  add('A_exact', '三字经 人之初', ['人之初', '性本善']);
  add('A_exact', '千字文 天地玄黄', ['天地玄黄', '宇宙洪荒']);
  add('A_exact', '百家姓 赵钱孙李', ['赵钱孙李']);
  add('A_exact', '声律启蒙 云对雨', ['云对雨', '雪对风']);
  add('A_exact', '文字蒙求 象形', ['象形', '文字蒙求']);
  add('A_exact', '朱子家训 黎明即起', ['黎明即起']);
  add('A_exact', '雪梅 梅须逊雪三分白', ['梅须逊雪三分白']);

  // Group B (20): Cross-Lingual Vietnamese -> Chinese Retrieval
  add('B_cross_lingual', 'Kinh Thi bài Quan Thư', ['关关雎鸠', '关雎']);
  add('B_cross_lingual', 'Thơ Đường Lý Bạch ngắm trăng nhớ quê', ['李白', '明月']);
  add('B_cross_lingual', 'Thơ Đỗ Phủ mùa xuân đất nước', ['杜甫', '春']);
  add('B_cross_lingual', 'Thơ Vương Duy sơn thủy u tịch', ['王维']);
  add('B_cross_lingual', 'Bạch Cư Dị thơ Đường', ['白居易']);
  add('B_cross_lingual', 'Mạnh Tử bàn về nhân nghĩa và nhân chính', ['孟子', '仁']);
  add('B_cross_lingual', 'Luận Ngữ Khổng Tử dạy về quân tử', ['君子', '子曰']);
  add('B_cross_lingual', 'Đại Học tu thân tề gia trị quốc', ['修身', '齐家']);
  add('B_cross_lingual', 'Trung Dung thận độc và trung hòa', ['中庸', '慎独', '中和']);
  add('B_cross_lingual', 'Đệ Tử Quy dạy hiếu thảo cha mẹ', ['父母', '孝']);
  add('B_cross_lingual', 'Tam Tự Kinh nhân chi sơ tính bản thiện', ['人之初', '性本善']);
  add('B_cross_lingual', 'Thiên Tự Văn trời đất huyền hoàng', ['天地玄黄']);
  add('B_cross_lingual', 'Chu Tử Gia Huấn cần kiệm giữ nhà', ['一粥一饭', '黎明即起']);
  add('B_cross_lingual', 'Tăng Quảng Hiền Văn cách ngôn xử thế', ['增广', '贤文', '知足']);
  add('B_cross_lingual', 'Hàn Dũ bàn về đạo làm thầy trong Cổ Văn Quan Chỉ', ['师说', '韩愈']);
  add('B_cross_lingual', 'U Mộng Ảnh Trương Triều thưởng hoa đọc sách', ['幽梦影', '花', '书']);
  add('B_cross_lingual', 'Khuất Nguyên Sở Từ Ly Tao', ['屈原', '离骚']);
  add('B_cross_lingual', 'Ấu Học Quỳnh Lâm mục Thiên Văn', ['幼学琼林', '天文']);
  add('B_cross_lingual', 'Thanh Luật Khải Mông đối chữ mây mưa gió tuyết', ['云对雨', '声律启蒙']);
  add('B_cross_lingual', 'Thiên Gia Thi thơ Đường Tống', ['千家诗']);

  // Group C (20): Semantic & Thematic Philosophy / Ethics / Chu Dịch
  add('C_semantic', 'tu thân dưỡng tính chính tâm thành ý', ['修身', '正心', '诚意']);
  add('C_semantic', 'khiêm tốn nhường nhịn tránh kiêu ngạo', ['谦', '让']);
  add('C_semantic', 'chọn bạn kết giao bằng hữu tri âm', ['朋友', '友', '故人']);
  add('C_semantic', 'đạo hiếu đễ kính trọng cha mẹ anh em', ['孝', '悌', '父母']);
  add('C_semantic', 'tinh thần hiếu học tôn sư trọng đạo', ['学', '师']);
  add('C_semantic', 'phân biệt người quân tử và kẻ tiểu nhân', ['君子', '小人']);
  add('C_semantic', 'tri túc an phận sống thanh thản', ['知足', '知止', '安']);
  add('C_semantic', 'ẩn sĩ vui thú sơn thủy điền viên', ['山水', '隐', '桃花源', '渔父']);
  add('C_semantic', 'tình duyên vợ chồng hòa hợp thủy chung', ['窈窕淑女', '夫妇', '相思']);
  add('C_semantic', 'Chu Dịch quẻ Thuần Càn nguyên hanh lợi trinh', ['元亨利贞', '乾', 'Thuần Càn']);
  add('C_semantic', 'Chu Dịch quẻ Thuần Khôn hậu đức tải vật', ['坤', 'Thuần Khôn']);
  add('C_semantic', 'Chu Dịch quẻ Địa Sơn Khiêm', ['Khiêm', '谦']);
  add('C_semantic', 'Chu Dịch quẻ Địa Thiên Thái giao hòa', ['Thái', '泰']);
  add('C_semantic', 'Chu Dịch quẻ Thiên Địa Bĩ bế tắc', ['Bĩ', '否']);
  add('C_semantic', 'Chu Dịch quẻ Thủy Lôi Truân gian nan khởi đầu', ['Truân', '屯']);
  add('C_semantic', 'Chu Dịch quẻ Sơn Thủy Mông khai sáng học hỏi', ['Mông', '蒙']);
  add('C_semantic', 'Chu Dịch quẻ Địa Lôi Phục trở lại', ['Phục', '复']);
  add('C_semantic', 'Chu Dịch quẻ Hỏa Thủy Vị Tế', ['Vị Tế', '未济']);
  add('C_semantic', 'tiết kiệm tài lộc không tham lam bất chính', ['富贵', '俭', '廉', '财']);
  add('C_semantic', 'chí hướng lập nghiệp công danh thời vận', ['功名', '志', '时']);

  // Group D (20): Multi-Source Cross-Collection Queries
  add('D_multi_source', 'quân tử tu thân giữ đạo nhân nghĩa', ['君子', '修身', '仁']);
  add('D_multi_source', 'đọc sách học hỏi sửa mình', ['读书', '学', '修身']);
  add('D_multi_source', 'hoa đào mùa xuân gió đông trong thơ cổ', ['春', '花']);
  add('D_multi_source', 'ánh trăng đêm thu nỗi nhớ cố hương', ['月', '秋', '乡']);
  add('D_multi_source', 'trị quốc an dân thương yêu bách tính', ['治国', '民', '仁政']);
  add('D_multi_source', 'thiên mệnh và đạo trời biến hóa', ['天命', '天道', '易']);
  add('D_multi_source', 'cách giữ gìn gia đạo hòa thuận tề gia', ['齐家', '家', '孝']);
  add('D_multi_source', 'tâm tĩnh lặng định tĩnh sinh trí tuệ', ['静', '定', '明']);
  add('D_multi_source', 'cảnh núi sông mây nước trong thi ca cổ', ['山', '水', '云']);
  add('D_multi_source', 'tấm lòng trung nghĩa vì nước quên mình', ['忠', '义', '国']);
  add('D_multi_source', 'lời răn dạy con cháu cần cù tiết kiệm', ['俭', '勤', '家']);
  add('D_multi_source', 'ý nghĩa lễ nhạc và phép tắc ứng xử', ['礼', '乐']);
  add('D_multi_source', 'nhân sinh vô thường trân trọng hiện tại', ['人生', '世', '时']);
  add('D_multi_source', 'cây tùng cây trúc hoa mai khí tiết quân tử', ['松', '竹', '梅']);
  add('D_multi_source', 'chia ly tiễn biệt bạn hiền lên đường', ['别', '送', '故人']);
  add('D_multi_source', 'chiến tranh biên ải thương dân gian khổ', ['边', '战', '兵', '塞']);
  add('D_multi_source', 'tài đức song toàn dụng hiền tài', ['贤', '才', '德']);
  add('D_multi_source', 'lời nói cẩn trọng giữ chữ tín', ['信', '言', '谨']);
  add('D_multi_source', 'tiết khí bốn mùa xuân hạ thu đông', ['春', '夏', '秋', '冬']);
  add('D_multi_source', 'đạo trung dung không thái quá bất cập', ['中庸', '中', '和']);

  // Group E (20): Domain Routing & Strict Tarot-OFF Isolation
  add('E_domain_isolation', 'Tử Vi cung Mệnh Tứ Hóa tham khảo đạo tu thân', ['修身', '命', '君子'], { expectedModule: 'ziwei' });
  add('E_domain_isolation', 'Tử Vi cung Quan Lộc công danh sự nghiệp', ['功名', '君子', '仕'], { expectedModule: 'ziwei' });
  add('E_domain_isolation', 'Bát Tự Tứ Trụ Nhật Chủ Dụng Thần cân bằng âm dương', ['阴阳', '中和', '五行', '天'], { expectedModule: 'bazi' });
  add('E_domain_isolation', 'Bát Tự ngũ hành tiết khí bốn mùa', ['五行', '岁时', '春'], { expectedModule: 'bazi' });
  add('E_domain_isolation', 'Kinh Dịch Lục Hào quẻ Càn động hào sơ', ['乾', 'Thuần Càn', '潜龙'], { expectedModule: 'iching' });
  add('E_domain_isolation', 'Mai Hoa Dịch Số Thể Dụng tượng quái Chu Dịch', ['卦', '象', '易'], { expectedModule: 'meihua' });
  add('E_domain_isolation', 'Kỳ Môn Độn Giáp thời cơ tiến thoái hành động', ['时', '进', '退', '谋'], { expectedModule: 'qimen' });
  add('E_domain_isolation', 'Luận Ngữ Khổng Tử về nhân nghĩa lễ trí tín', ['仁', '义', '礼', '信'], { expectedModule: 'philosophy' });
  add('E_domain_isolation', 'Đường Thi Tam Bách Thủ Lý Bạch Đỗ Phủ', ['李白', '杜甫', '唐诗'], { expectedModule: 'poetry' });
  add('E_domain_isolation', 'Sở Từ Khuất Nguyên Thiên Vấn', ['天问', '屈原', '楚辞'], { expectedModule: 'poetry' });
  // 10 explicit Tarot OFF isolation checks (MUST return 0 results!)
  add('E_domain_isolation', 'Giải bài Tarot lá The Fool', [], { isTarotNegative: true });
  add('E_domain_isolation', 'Tarot Major Arcana The Magician ý nghĩa', [], { isTarotNegative: true });
  add('E_domain_isolation', 'Trải bài Tarot 3 lá tình yêu Rider Waite', [], { isTarotNegative: true });
  add('E_domain_isolation', 'Tarot The Lovers ngược báo hiệu gì', [], { isTarotNegative: true });
  add('E_domain_isolation', 'Minor Arcana Tarot bộ cốc kiếm gậy tiền', [], { isTarotNegative: true });
  add('E_domain_isolation', 'Xem bói lá bài Tarot công việc', [], { isTarotNegative: true });
  add('E_domain_isolation', 'Tarot spread Celtic Cross', [], { isTarotNegative: true });
  add('E_domain_isolation', 'Tarot reading career love money', [], { isTarotNegative: true });
  add('E_domain_isolation', 'Rider Waite Tarot deck symbolism', [], { isTarotNegative: true });
  add('E_domain_isolation', 'Lá bài Tarot nào hợp cung Hoàng Đạo', [], { isTarotNegative: true });

  // Group F (20): Negative / Out-of-Corpus / Non-Existent Work Queries
  add('F_negative', 'PyTorch CUDA transformer gradient descent', [], { isNegative: true });
  add('F_negative', 'Kubernetes Helm chart ingress controller', [], { isNegative: true });
  add('F_negative', 'Bitcoin Ethereum smart contract Solidity', [], { isNegative: true });
  add('F_negative', 'Harry Potter Hogwarts Voldemort Quidditch', [], { isNegative: true });
  add('F_negative', 'PostgreSQL pgvector HNSW index vacuum', [], { isNegative: true });
  add('F_negative', 'React 19 useTransition Suspense fiber', [], { isNegative: true });
  add('F_negative', 'Docker Compose nginx reverse proxy SSL', [], { isNegative: true });
  add('F_negative', 'CRISPR Cas9 mRNA ribosome mitochondria', [], { isNegative: true });
  add('F_negative', 'FIFA World Cup Champions League penalty', [], { isNegative: true });
  add('F_negative', 'iPhone macOS SwiftUI Xcode simulator', [], { isNegative: true });
  add('F_negative', 'NASA Apollo Artemis Mars rover telescope', [], { isNegative: true });
  add('F_negative', 'Formula 1 aerodynamics pitstop Ferrari', [], { isNegative: true });
  add('F_negative', 'TypeScript tsconfig verbatimModuleSyntax', [], { isNegative: true });
  add('F_negative', 'GraphQL Apollo Federation mutation schema', [], { isNegative: true });
  add('F_negative', 'OAuth2 PKCE OpenID Connect JWT refresh', [], { isNegative: true });
  add('F_negative', 'Tailwind CSS v4 oklch container query', [], { isNegative: true });
  add('F_negative', 'Elasticsearch Lucene shard replica kibana', [], { isNegative: true });
  add('F_negative', 'TensorFlow Keras backpropagation epoch', [], { isNegative: true });
  add('F_negative', 'AWS Lambda DynamoDB CloudFront S3 bucket', [], { isNegative: true });
  add('F_negative', 'Rust borrow checker tokio async lifetime', [], { isNegative: true });

  return queries;
}

function hitMatchesExpected(item, expectedSubstrings) {
  if (!expectedSubstrings || expectedSubstrings.length === 0) return false;
  const hay = normalizeClassicalText(
    `${item.source_book || ''} ${item.title || ''} ${item.chapter || ''} ${item.author || ''} ${item.content_zh || ''} ${item.content_vi || ''}`,
  ).toLowerCase();
  return expectedSubstrings.some((needle) => {
    const nNorm = normalizeClassicalText(foldTraditionalToSimplified(needle)).toLowerCase();
    return nNorm.length > 0 && hay.includes(nNorm);
  });
}

function runV1Search(v1Corpus, query, topK = 20) {
  const t0 = performance.now();
  const { matchedConcepts, zhSearchTerms } = buildCrossLingualQuery({
    question: query,
    topic: '',
    primaryHexagramName: '',
  });
  const viTokens = stripVietnameseAccents(query)
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3);

  const scored = [];
  for (const chunk of v1Corpus) {
    const score = scoreCrossLingualLexical({
      contentZh: chunk.content_zh || '',
      searchableVi: `${chunk.title || ''} ${chunk.chapter || ''} ${chunk.content_vi || ''}`,
      chunkKeywords: chunk.keywords || [],
      matchedConcepts,
      zhSearchTerms,
      viTokens,
    });
    if (score > 0.01) {
      scored.push({ ...chunk, score });
    }
  }
  scored.sort((a, b) => b.score - a.score);
  return {
    items: scored.slice(0, topK),
    latencyMs: performance.now() - t0,
  };
}

function computePercentile(arr, p) {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return Number(sorted[idx].toFixed(2));
}

function summarizeRun(name, perQueryResults) {
  const positive = perQueryResults.filter((r) => !r.isNegative && !r.isTarotNegative);
  const groupA = positive.filter((r) => r.group === 'A_exact');
  const groupB = positive.filter((r) => r.group === 'B_cross_lingual');
  const groupC = positive.filter((r) => r.group === 'C_semantic');
  const groupD = positive.filter((r) => r.group === 'D_multi_source');
  const groupEPos = positive.filter((r) => r.group === 'E_domain_isolation');
  const tarotNeg = perQueryResults.filter((r) => r.isTarotNegative);
  const outNeg = perQueryResults.filter((r) => r.isNegative);

  const avg = (list, fn) =>
    list.length === 0 ? 0 : Number((list.reduce((s, x) => s + fn(x), 0) / list.length).toFixed(4));

  const latencies = perQueryResults.map((r) => r.latencyMs);

  return {
    system: name,
    totalQueries: perQueryResults.length,
    positiveQueries: positive.length,
    recallAt5: avg(positive, (r) => (r.firstRelevantRank && r.firstRelevantRank <= 5 ? 1 : 0)),
    recallAt10: avg(positive, (r) => (r.firstRelevantRank && r.firstRelevantRank <= 10 ? 1 : 0)),
    recallAt20: avg(positive, (r) => (r.firstRelevantRank && r.firstRelevantRank <= 20 ? 1 : 0)),
    mrr: avg(positive, (r) => (r.firstRelevantRank ? 1 / r.firstRelevantRank : 0)),
    ndcgAt10: avg(positive, (r) => r.ndcg10),
    byGroup: {
      A_exact_recallAt5: avg(groupA, (r) => (r.firstRelevantRank && r.firstRelevantRank <= 5 ? 1 : 0)),
      A_exact_mrr: avg(groupA, (r) => (r.firstRelevantRank ? 1 / r.firstRelevantRank : 0)),
      B_cross_lingual_recallAt10: avg(groupB, (r) => (r.firstRelevantRank && r.firstRelevantRank <= 10 ? 1 : 0)),
      C_semantic_recallAt10: avg(groupC, (r) => (r.firstRelevantRank && r.firstRelevantRank <= 10 ? 1 : 0)),
      D_multi_source_recallAt10: avg(groupD, (r) => (r.firstRelevantRank && r.firstRelevantRank <= 10 ? 1 : 0)),
      E_domain_routing_accuracy: avg(groupEPos, (r) => (r.domainRoutedCorrectly ? 1 : 0)),
      E_tarot_leakage_rate: avg(tarotNeg, (r) => (r.returnedCount > 0 ? 1 : 0)),
      F_negative_zero_hit_rate: avg(outNeg, (r) => (r.returnedCount === 0 ? 1 : 0)),
    },
    latencyMs: {
      p50: computePercentile(latencies, 50),
      p95: computePercentile(latencies, 95),
      avg: avg(perQueryResults, (r) => r.latencyMs),
    },
  };
}

function calcNdcg10(items, expectedSubstrings) {
  const top10 = items.slice(0, 10);
  let dcg = 0;
  let relevantCount = 0;
  top10.forEach((item, idx) => {
    if (hitMatchesExpected(item, expectedSubstrings)) {
      dcg += 1 / Math.log2(idx + 2);
      relevantCount += 1;
    }
  });
  if (relevantCount === 0) return 0;
  let idcg = 0;
  for (let i = 0; i < relevantCount; i++) {
    idcg += 1 / Math.log2(i + 2);
  }
  return idcg > 0 ? dcg / idcg : 0;
}

async function main() {
  const queries = build120EvalQueries();
  fs.writeFileSync(EVAL_PATH, JSON.stringify({ version: '1.0.0', totalQueries: queries.length, queries }, null, 2), 'utf8');

  // Load v1 baseline snapshot
  const v1Corpus = JSON.parse(fs.readFileSync(V1_CORPUS_BACKUP, 'utf8'));
  const v1Manifest = JSON.parse(fs.readFileSync(V1_MANIFEST_BACKUP, 'utf8'));
  const v2Manifest = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'data', 'rag', 'manifest.json'), 'utf8'));

  // Warm v2 store before latency measurements
  await prewarmRagStore();

  const v1Results = [];
  const v2Results = [];

  for (const q of queries) {
    // BEFORE (v1)
    const r1 = runV1Search(v1Corpus, q.query, 20);
    const firstRank1 = r1.items.findIndex((it) => hitMatchesExpected(it, q.expectedSubstrings));
    v1Results.push({
      id: q.id,
      group: q.group,
      isNegative: q.isNegative,
      isTarotNegative: q.isTarotNegative,
      firstRelevantRank: firstRank1 >= 0 ? firstRank1 + 1 : null,
      ndcg10: calcNdcg10(r1.items, q.expectedSubstrings),
      domainRoutedCorrectly: false, // v1 had no domain router
      returnedCount: r1.items.length,
      latencyMs: r1.latencyMs,
    });

    // AFTER (v2)
    const r2 = await searchRagCorpus({
      query: q.query,
      profile: 'deep',
      pageSize: 20,
      dedupeByDocument: true,
    });
    const route = routeRagQuery(q.query);
    const firstRank2 = r2.items.findIndex((it) => hitMatchesExpected(it, q.expectedSubstrings));
    v2Results.push({
      id: q.id,
      group: q.group,
      isNegative: q.isNegative,
      isTarotNegative: q.isTarotNegative,
      firstRelevantRank: firstRank2 >= 0 ? firstRank2 + 1 : null,
      ndcg10: calcNdcg10(r2.items, q.expectedSubstrings),
      domainRoutedCorrectly: q.expectedModule ? route.primaryModule === q.expectedModule : true,
      returnedCount: r2.items.length,
      latencyMs: r2.trace.latencyMs,
    });
  }

  const beforeSummary = summarizeRun('BEFORE_v1_baseline', v1Results);
  const afterSummary = summarizeRun('AFTER_v2_hybrid_rrf', v2Results);

  const report = {
    generatedAt: new Date().toISOString(),
    evalDatasetPath: 'data/rag/eval_dataset_120.json',
    corpusComparison: {
      before: {
        version: v1Manifest.version,
        eligibleFilesIngested: 9,
        chunkCount: v1Manifest.chunkCount,
        ichingCoreCount: v1Manifest.ichingCoreCount,
        classicalRefCount: v1Manifest.classicalRefCount,
        hasVectors: v1Manifest.hasVectors,
        corpusFileBytes: fs.statSync(V1_CORPUS_BACKUP).size,
      },
      after: {
        version: v2Manifest.version,
        eligibleFilesIngested: v2Manifest.eligibleContentFiles,
        rawRecordsParsed: v2Manifest.rawRecordsParsed,
        canonicalDocumentCount: v2Manifest.canonicalDocumentCount,
        exactDuplicatesMerged: v2Manifest.exactDuplicatesMerged,
        editionVariantsLinked: v2Manifest.editionVariantsLinked,
        chunkCount: v2Manifest.chunkCount,
        ichingCoreCount: v2Manifest.ichingCoreCount,
        classicalRefCount: v2Manifest.classicalRefCount,
        lexicalIndexedChunks: v2Manifest.lexicalIndexedChunks,
        vectorEmbeddedChunks: v2Manifest.vectorEmbeddedChunks,
        pendingEmbeddingChunks: v2Manifest.pendingEmbeddingChunks,
        hasVectors: v2Manifest.hasVectors,
        corpusFileBytes: fs.statSync(path.join(ROOT_DIR, 'data', 'rag', 'corpus.json')).size,
        documentsFileBytes: fs.statSync(path.join(ROOT_DIR, 'data', 'rag', 'documents.json')).size,
      },
    },
    before: beforeSummary,
    after: afterSummary,
    missedPositiveQueriesInV2: v2Results
      .filter((r) => !r.isNegative && !r.isTarotNegative && r.firstRelevantRank === null)
      .map((r) => ({ id: r.id, group: r.group, query: queries.find((q) => q.id === r.id)?.query })),
  };

  fs.mkdirSync(path.dirname(BENCHMARK_OUT), { recursive: true });
  fs.writeFileSync(BENCHMARK_OUT, JSON.stringify(report, null, 2), 'utf8');
  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error('[rag-benchmark] Error:', err);
  process.exit(1);
});


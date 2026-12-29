import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  calculateZiWeiChart,
  extractCleanRawQuestion,
  parseTimeHorizon,
  routeZiWeiQuestion,
  scanFutureWindows,
  truncateAtSentenceBoundary,
  buildTargetedZiWeiQaContext,
  buildStructuredQaFallbackMarkdown,
} from '../ziwei/index.js';
import { runOfflineSmartRagSynthesis } from './offlineSmartRagEngine.js';
import { validateZiWeiOutput } from './ziweiPrompt.js';
import { resolveServerSystemPrompt } from '../../../api/_lib/ziweiPromptTemplates.js';
import type { ClassicalRagChunk } from '../../types/rag.js';

const FORBIDDEN_WRAPPER_ECHO = /Câu hỏi của mệnh chủ:|Hãy trả lời trực diện, giải thích tận gốc/i;
const FORBIDDEN_CROSS_DOMAIN = /Thủy Phong Tỉnh|Quẻ\s+48|Chu Dịch|Kinh Dịch|Tarot/i;
const FORBIDDEN_BOILERPLATE =
  /phát huy lợi thế tại trục Cung|mục tiêu đo lường được trong 30[–-]90 ngày|rà soát kỹ nguồn lực dự phòng, thời điểm thực hiện và các cam kết/i;
const FORBIDDEN_AI_TRACES = /DIRECT_RULE_SOURCE|\[ID:|\[RULE:|Qwen|Groq|Ollama|WebGPU|\bLLM\b|\bRAG\b/i;

describe('Comprehensive Q&A Refactor — Intent/Horizon Router, Future Scanner, Strict ZiWei RAG & 8 Regression Cases', () => {
  // Exact real Ca 1 chart (2001 Tân Tỵ, Âm Nam, Mậu Tuất Tật Ách: Liêm Trinh V, Thiên Phủ M,
  // Kình Dương Đ, Hồng Loan, Tử Phù, Quan Phủ, Nguyệt Đức, Tam Thai; Đại Hạn 23–32; targetYear 2026)
  const ca1Chart2026 = calculateZiWeiChart({
    fullName: 'Đương Số Tân Tỵ',
    gender: 'male',
    calendarType: 'lunar',
    year: 2001,
    month: 1,
    day: 7,
    hour: 21,
    minute: 0,
    timeStandard: 'local_clock',
    targetYear: 2026,
  });

  // Synthetic I Ching contamination chunk (Quẻ 48 Thủy Phong Tỉnh) to verify strict domain rejection
  const contaminatedChunks: ClassicalRagChunk[] = [
    {
      id: 'iching-hex-48',
      title: 'Quẻ 48: Thủy Phong Tỉnh (水風井)',
      source_book: 'Chu Dịch — Kinh Dịch 64 Quẻ',
      chapter: 'Quẻ 48 Thủy Phong Tỉnh',
      category: 'iching_core',
      keywords: ['Thủy Phong Tỉnh', 'Quẻ 48'],
      domains: ['iching', 'liuyao'],
      evidence_role: 'DOCTRINAL_SOURCE',
      content_zh: '井，改邑不改井，無喪無得。',
      content_vi: 'Quẻ Thủy Phong Tỉnh nói về giếng nước nuôi dưỡng muôn dân, không thay đổi nền tảng dù thành ấp dời đi.',
    },
    {
      id: 'zw-rule-12-cung-than',
      title: 'Ý Nghĩa 12 Cung Chức Năng',
      source_book: 'Tử Vi Đẩu Số Toàn Thư',
      chapter: 'Nhập môn 12 cung',
      category: 'classical_reference',
      keywords: ['12 cung', 'Tật Ách'],
      domains: ['ziwei'],
      evidence_role: 'DIRECT_RULE_SOURCE',
      content_zh: '',
      content_vi: '12 cung gồm Mệnh, Phụ Mẫu, Phúc Đức, Điền Trạch, Quan Lộc, Nô Bộc, Thiên Di, Tật Ách, Tài Bạch, Tử Tức, Phu Thê, Huynh Đệ.',
    },
  ];

  it('strips accidental prompt wrappers cleanly & truncates strictly at sentence boundaries (zero mid-word cuts)', () => {
    const wrapped =
      'Câu hỏi của mệnh chủ: "Bệnh tật diễn biến như thế nào"\nHãy trả lời trực diện, giải thích tận gốc rễ nguyên nhân từ lá số bằng ngôn ngữ đời thường dễ hiểu và đưa ra lời khuyên thực tế.';
    expect(extractCleanRawQuestion(wrapped)).toBe('Bệnh tật diễn biến như thế nào');

    const longSentence =
      'Cung Tật Ách phản ánh nền tảng thể lực lâu dài và sức đề kháng. Khi Liêm Trinh gặp Thiên Phủ ở đất Tuất, cơ thể có điểm dễ quá tải tim mạch nếu thức khuya kéo dài. Giữ giấc ngủ đều trước 23 giờ sẽ ổn định nhanh.';
    const cut = truncateAtSentenceBoundary(longSentence, 120);
    expect(cut.endsWith('.')).toBe(true);
    expect(cut).not.toMatch(/\bt$/);
    expect(cut.length).toBeLessThanOrEqual(120);
  });

  it('Ca 1 — Tật Ách "Bệnh tật diễn biến như thế nào" (Mậu Tuất, ĐH 23–32, năm 2026): domain-accurate, zero echo, zero I Ching, zero boilerplate', async () => {
    const tatPalace = ca1Chart2026.palaces.find((p) => p.palaceKey === 'tat_ach')!;
    expect(tatPalace.stem).toBe('Mậu');
    expect(tatPalace.branch).toBe('Tuất');
    const starNames = new Set(tatPalace.stars.map((s) => s.name));
    expect(starNames.has('Liêm Trinh')).toBe(true);
    expect(starNames.has('Thiên Phủ')).toBe(true);
    expect(starNames.has('Kình Dương')).toBe(true);
    expect(starNames.has('Hồng Loan')).toBe(true);
    expect(starNames.has('Tử Phù')).toBe(true);
    expect(starNames.has('Quan Phủ')).toBe(true);
    expect(starNames.has('Nguyệt Đức')).toBe(true);
    expect(starNames.has('Tam Thai')).toBe(true);
    expect(ca1Chart2026.annualLayer.activeMajorPeriod?.startAge).toBe(23);

    // Even if passed contaminated I Ching + intro glossary chunks, strict filter MUST reject both
    const answer = buildStructuredQaFallbackMarkdown(
      ca1Chart2026,
      'Bệnh tật diễn biến như thế nào',
      'tat_ach',
      contaminatedChunks,
    );

    // Zero echo, zero cross-domain Chu Dịch leak, zero 30–90 day boilerplate, zero Mệnh personality tropes
    expect(answer).not.toMatch(FORBIDDEN_WRAPPER_ECHO);
    expect(answer).not.toMatch(FORBIDDEN_CROSS_DOMAIN);
    expect(answer).not.toMatch(FORBIDDEN_BOILERPLATE);
    expect(answer).not.toMatch(FORBIDDEN_AI_TRACES);
    expect(answer).not.toMatch(/óc thẩm mỹ sắc sảo|ưa an toàn quá mức/i);
    expect(answer).not.toContain('Góc đối chiếu cổ thư');

    // Must contain all 4 Answer-First sections
    expect(answer).toContain('## 1. Giải đáp trực diện');
    expect(answer).toContain('## 2. Giải thích gốc rễ từ đúng bộ sao trên lá số');
    expect(answer).toContain('## 3. Diễn biến theo trục thời gian & Cửa sổ tương lai');
    expect(answer).toContain('## 4. Lộ trình & Lời khuyên thực tế');

    // Must explain organs via Ngũ hành health lens
    expect(answer).toMatch(/tim mạch|huyết áp|nóng trong/i);
    expect(answer).toMatch(/dạ dày|tiêu hóa|tỳ vị/i);
    expect(answer).toMatch(/va chạm|cấp tính|tiểu phẫu|dao kéo/i);
    // Must explain Đại Hạn 23–32 & năm 2026
    expect(answer).toContain('23–32');
    expect(answer).toContain('2026');
    // Must contain civil medical reference disclaimer
    expect(answer).toMatch(/không thay thế.*(?:thăm khám|chẩn đoán|bác sĩ)/i);

    // Verify full offline runner also passes cleanly even when user is standing on a different tab ('menh')
    const offlineRes = await runOfflineSmartRagSynthesis({
      mode: 'expert_chat',
      title: 'Hỏi Đáp Chuyên Sâu',
      contextMarkdown: buildTargetedZiWeiQaContext(ca1Chart2026, 'Bệnh tật diễn biến như thế nào', 'menh').contextMarkdown,
      userRequest: 'Bệnh tật diễn biến như thế nào',
      rawQuestion: 'Bệnh tật diễn biến như thế nào',
      chart: ca1Chart2026,
      palaceKey: 'menh',
    });
    expect(offlineRes.content).not.toMatch(FORBIDDEN_CROSS_DOMAIN);
    expect(offlineRes.content).not.toMatch(FORBIDDEN_BOILERPLATE);
    expect(offlineRes.content).toMatch(/tim mạch|dạ dày/i);

    const guard = validateZiWeiOutput(answer, ca1Chart2026, {
      mode: 'expert_chat',
      palaceKey: 'tat_ach',
      qaTopic: 'health',
    });
    expect(guard.valid, guard.warnings.join('; ')).toBe(true);
  });

  it('Ca 2 — Career Decision: "Năm nay tôi có nên chuyển việc không?"', () => {
    const q = 'Năm nay tôi có nên chuyển việc không?';
    const route = routeZiWeiQuestion(q, 'tat_ach', 2026);
    expect(route.topic).toBe('career');
    expect(route.questionType).toBe('decision');
    expect(route.primaryPalaceKey).toBe('quan_loc');
    expect(route.relatedPalaceKeys).toEqual(
      expect.arrayContaining(['quan_loc', 'menh', 'thien_di', 'tai_bach', 'phu_mau']),
    );

    const answer = buildStructuredQaFallbackMarkdown(ca1Chart2026, q, 'tat_ach');
    expect(answer).toContain('## 1. Giải đáp trực diện');
    expect(answer).toMatch(/Nên|Cân nhắc|Chưa nên/);
    expect(answer).toContain('Quan Lộc');
    expect(answer).not.toMatch(FORBIDDEN_BOILERPLATE);
    expect(answer).not.toMatch(FORBIDDEN_CROSS_DOMAIN);
  });

  it('Ca 3 — Finance Decision: "Tài chính năm nay có rủi ro mất tiền không?"', () => {
    const q = 'Tài chính năm nay có rủi ro mất tiền không?';
    const route = routeZiWeiQuestion(q, 'menh', 2026);
    expect(route.topic).toBe('finance');
    expect(route.questionType).toBe('decision');
    expect(route.primaryPalaceKey).toBe('tai_bach');
    expect(route.relatedPalaceKeys).toEqual(
      expect.arrayContaining(['tai_bach', 'huynh_de', 'dien_trach', 'phuc_duc', 'quan_loc']),
    );

    const answer = buildStructuredQaFallbackMarkdown(ca1Chart2026, q, 'menh');
    expect(answer).toContain('Tài Bạch');
    expect(answer).toContain('Huynh Đệ');
    expect(answer).toMatch(/rủi ro|hao hụt|quỹ dự phòng/i);
    expect(answer).not.toMatch(FORBIDDEN_BOILERPLATE);
  });

  it('Ca 4 — Family & Property Progression: "Nhà cửa năm nay có biến động sửa chữa hay chuyển chỗ ở không?"', () => {
    const q = 'Nhà cửa năm nay có biến động sửa chữa hay chuyển chỗ ở không?';
    const route = routeZiWeiQuestion(q, 'menh', 2026);
    expect(route.topic).toBe('family_property');
    expect(route.primaryPalaceKey).toBe('dien_trach');
    expect(route.relatedPalaceKeys).toEqual(
      expect.arrayContaining(['dien_trach', 'phu_mau', 'tu_tuc', 'huynh_de']),
    );

    const answer = buildStructuredQaFallbackMarkdown(ca1Chart2026, q, 'menh');
    expect(answer).toContain('Điền Trạch');
    expect(answer).toContain('2026');
    expect(answer).not.toMatch(FORBIDDEN_BOILERPLATE);
    expect(answer).not.toMatch(FORBIDDEN_CROSS_DOMAIN);
  });

  it('Ca 5 — Love Root Cause: "Tại sao chuyện tình cảm của tôi hay trắc trở?"', () => {
    const q = 'Tại sao chuyện tình cảm của tôi hay trắc trở?';
    const route = routeZiWeiQuestion(q, 'quan_loc', 2026);
    expect(route.topic).toBe('love_marriage');
    expect(route.questionType).toBe('root_cause');
    expect(route.primaryPalaceKey).toBe('phu_the');
    expect(route.relatedPalaceKeys).toEqual(
      expect.arrayContaining(['phu_the', 'menh', 'phuc_duc', 'tu_tuc', 'no_boc']),
    );

    const answer = buildStructuredQaFallbackMarkdown(ca1Chart2026, q, 'quan_loc');
    expect(answer).toContain('Nguyên nhân gốc rễ');
    expect(answer).toContain('Phu Thê');
    expect(answer).toContain('Phi Hóa Kỵ');
    expect(answer).not.toMatch(FORBIDDEN_BOILERPLATE);
  });

  it('Ca 6 — Explicit Year Forecast: "Năm 2028 sự nghiệp và tài chính của tôi có khởi sắc không?" locks onto 2028 Mậu Thân (NOT 2026)', () => {
    const q = 'Năm 2028 sự nghiệp và tài chính của tôi có khởi sắc không?';
    const horizon = parseTimeHorizon(q, 2026);
    expect(horizon.kind).toBe('explicit_year');
    expect(horizon.explicitYears).toEqual([2028]);
    expect(horizon.primaryTargetYear).toBe(2028);
    expect(horizon.scanYears).toEqual([2028]);

    const route = routeZiWeiQuestion(q, 'menh', 2026);
    expect(route.topic).toBe('career');
    expect(route.secondaryTopics).toContain('finance');
    expect(route.horizon.primaryTargetYear).toBe(2028);

    const scan = scanFutureWindows(ca1Chart2026, route.topic, route.horizon, route.relatedPalaceKeys);
    expect(scan.primaryYearChart.annualLayer.targetYear).toBe(2028);
    expect(scan.primaryYearChart.annualLayer.yearPillar.label).toBe('Mậu Thân');

    const answer = buildStructuredQaFallbackMarkdown(ca1Chart2026, q, 'menh');
    expect(answer).toContain('2028');
    expect(answer).toContain('Mậu Thân');
    // Must NOT mistakenly cite Bính Ngọ (2026) as the active annual layer for 2028!
    expect(answer).not.toContain('Bính Ngọ');
    expect(answer).toContain('Quan Lộc');
    expect(answer).toContain('Tài Bạch');
    expect(answer).not.toMatch(FORBIDDEN_BOILERPLATE);
  });

  it('Ca 7 — Timing Window Love: "Khi nào tôi dễ gặp người phù hợp hoặc lập gia đình?" scans 5 years with >= 2 convergence layers and anti-fatalism', () => {
    const q = 'Khi nào tôi dễ gặp người phù hợp hoặc lập gia đình?';
    const route = routeZiWeiQuestion(q, 'menh', 2026);
    expect(route.topic).toBe('love_marriage');
    expect(route.questionType).toBe('timing_window');
    expect(route.horizon.kind).toBe('mid_term');
    expect(route.horizon.scanYears).toEqual([2026, 2027, 2028, 2029, 2030]);

    const scan = scanFutureWindows(ca1Chart2026, route.topic, route.horizon, route.relatedPalaceKeys);
    expect(scan.yearSnapshots).toHaveLength(5);
    // Every highlighted convergence window MUST have >= 2 converging layers
    for (const w of [...scan.opportunityYears, ...scan.cautionYears]) {
      expect(w.convergenceLayerCount).toBeGreaterThanOrEqual(2);
      expect(w.convergedLayerLabels.length).toBeGreaterThanOrEqual(2);
    }

    const answer = buildStructuredQaFallbackMarkdown(ca1Chart2026, q, 'menh');
    expect(answer).toContain('2026–2030');
    expect(answer).toMatch(/hội tụ|Đại Hạn/);
    expect(answer).not.toMatch(/chắc chắn.*kết hôn|100%.*cưới/i);
    expect(answer).not.toMatch(FORBIDDEN_BOILERPLATE);
    expect(answer).not.toMatch(FORBIDDEN_CROSS_DOMAIN);
  });

  it('Ca 8 — Long-Term / Hậu Vận: "Hậu vận và tương lai lâu dài của tôi có giàu và ổn định không?" analyzes An Thân, Tài–Điền–Phúc & next Đại Hạn', () => {
    const q = 'Hậu vận và tương lai lâu dài của tôi có giàu và ổn định không?';
    const route = routeZiWeiQuestion(q, 'menh', 2026);
    expect(route.horizon.kind).toBe('long_term');
    expect(route.questionType).toBe('future_forecast');

    const answer = buildStructuredQaFallbackMarkdown(ca1Chart2026, q, 'menh');
    expect(answer).toContain('Cung An Thân');
    expect(answer).toContain('Phúc Đức');
    expect(answer).toContain('Đại Hạn kế tiếp');
    expect(answer).toContain('Tài Bạch');
    expect(answer).toContain('Điền Trạch');
    expect(answer).not.toMatch(FORBIDDEN_BOILERPLATE);
    expect(answer).not.toMatch(FORBIDDEN_CROSS_DOMAIN);
  });

  it('protects Vercel Hobby 1-Serverless-Function limit and enforces 4-part Answer-First server prompt', () => {
    const apiDir = resolve(process.cwd(), 'api');
    const entrypoints = readdirSync(apiDir, { withFileTypes: true })
      .filter((d) => d.isFile() && /\.(ts|js|mjs|cjs)$/.test(d.name) && !d.name.startsWith('_'))
      .map((d) => d.name);
    expect(entrypoints).toEqual(['index.ts']);

    const healthServerPrompt = resolveServerSystemPrompt('', 'expert_chat', undefined, {
      topic: 'health',
      questionType: 'progression',
      horizon: 'short_term',
    });
    expect(healthServerPrompt).toContain('## 1. Giải đáp trực diện');
    expect(healthServerPrompt).toContain('## 4. Lộ trình & Lời khuyên thực tế');
    expect(healthServerPrompt).toContain('không thay thế thăm khám hay chẩn đoán y khoa');
  });
});

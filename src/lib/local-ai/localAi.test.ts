import { describe, expect, it } from 'vitest';
import { calculateZiWeiChart, extractPalaceSubgraph } from '../ziwei';
import type { RagCitation } from '../../types/rag';
import {
  V5_REPORT_SECTION_SPECS,
  buildRuleBaselineSectionMarkdown,
  buildScopedLocalZiWeiPrompt,
  resolveHardwareCompatibleModelId,
  validateLocalQwenOutput,
} from './index';

const SAMPLE_CHART = calculateZiWeiChart({
  fullName: 'Kiểm Thử V5',
  gender: 'male',
  calendarType: 'solar',
  year: 1990,
  month: 8,
  day: 15,
  hour: 9,
  minute: 30,
  timeStandard: 'local_clock',
  targetYear: 2026,
});

const SAMPLE_CITATIONS: RagCitation[] = [
  {
    id: 'zw-rule-lien-cung',
    source_book: 'Tử Vi Đẩu Số Tân Biên (Hệ Quy Tắc Nam Phái)',
    chapter: 'Cấu Trúc Liên Cung',
    title: 'Nguyên tắc Tam Phương Tứ Chính',
    content_zh: '三方四正',
    content_vi: 'Luận cung phải xét Bản cung, hai cung Tam hợp và cung Xung chiếu.',
    keywords: ['Tam phương tứ chính'],
    category: 'classical_reference',
    evidence_role: 'DIRECT_RULE_SOURCE',
    score: 9.5,
  },
  {
    id: 'poetic-01',
    source_book: 'Đường Thi Tam Bách Thủ',
    chapter: 'Tĩnh Dạ Tứ',
    title: 'Tĩnh Dạ Tứ',
    content_zh: '床前明月光',
    content_vi: 'Ánh trăng sáng đầu giường.',
    keywords: ['trăng'],
    category: 'classical_reference',
    evidence_role: 'ILLUSTRATIVE_REFERENCE',
    score: 3.1,
  },
];

describe('V5 Local AI Prompt Builder, Grounding Validator & 13-Section Baseline', () => {
  it('resolves f16 vs f32 MLC model IDs cleanly based on shader-f16 hardware support', () => {
    expect(resolveHardwareCompatibleModelId('Qwen3-4B-q4f16_1-MLC', true)).toBe(
      'Qwen3-4B-q4f16_1-MLC',
    );
    expect(resolveHardwareCompatibleModelId('Qwen3-4B-q4f16_1-MLC', false)).toBe(
      'Qwen3-4B-q4f32_1-MLC',
    );
  });

  it('builds a scoped local prompt within 4096 token budget and prioritizes DIRECT_RULE_SOURCE', () => {
    const sub = extractPalaceSubgraph(SAMPLE_CHART, 'menh');
    const built = buildScopedLocalZiWeiPrompt({
      chart: SAMPLE_CHART,
      mode: 'palace_deep',
      subgraph: sub,
      citations: [SAMPLE_CITATIONS[1], SAMPLE_CITATIONS[0]],
      contextWindow: 4096,
      reservedOutputTokens: 1050,
    });

    expect(built.estimatedPromptTokens).toBeLessThanOrEqual(built.budgetLimitTokens);
    expect(built.includedCitationIds[0]).toBe('zw-rule-lien-cung');
    expect(built.targetPalaceName).toBe('Mệnh');
    expect(built.allowedStarNames.length).toBeGreaterThan(5);
  });

  it('passes validation for grounded Vietnamese palace output with valid citations', () => {
    const sub = extractPalaceSubgraph(SAMPLE_CHART, 'menh');
    const built = buildScopedLocalZiWeiPrompt({
      chart: SAMPLE_CHART,
      mode: 'palace_deep',
      subgraph: sub,
      citations: SAMPLE_CITATIONS,
    });
    const firstResident = sub.target.stars[0]?.name ?? 'Mệnh';
    const goodOutput = `### Cung Mệnh
- **[Dữ kiện lá số]:** Cung Mệnh tại ${sub.target.branch} có ${firstResident} tọa thủ.
- **[Căn cứ cổ thư]:** Theo nguyên tắc Tam Phương Tứ Chính [ID:zw-rule-lien-cung], cần xét đồng thời hai cung Tam hợp và Xung chiếu.
- **[Gợi ý thực tế]:** Giữ nhịp rèn luyện ổn định và quản trị mục tiêu cân bằng.`;

    const res = validateLocalQwenOutput({
      content: goodOutput,
      chart: SAMPLE_CHART,
      allowedStarNames: built.allowedStarNames,
      suppliedCitationIds: built.includedCitationIds,
      targetPalaceName: built.targetPalaceName,
      targetResidentStarNames: built.targetResidentStarNames,
    });

    expect(res.status).toBe('verified');
    expect(res.valid).toBe(true);
    expect(res.unallowedStars).toHaveLength(0);
    expect(res.invalidCitations).toHaveLength(0);
    expect(res.policyViolations).toHaveLength(0);
  });

  it('catches hallucinated stars, invented citation IDs, and fake numeric scores', () => {
    const sub = extractPalaceSubgraph(SAMPLE_CHART, 'menh');
    const built = buildScopedLocalZiWeiPrompt({
      chart: SAMPLE_CHART,
      mode: 'palace_deep',
      subgraph: sub,
      citations: [SAMPLE_CITATIONS[0]],
    });

    // Pick 3 canonical stars guaranteed NOT in the menh subgraph allowlist
    const allowed = new Set(built.allowedStarNames);
    const forbiddenCandidates = [
      'Tử Vi',
      'Thiên Cơ',
      'Thái Dương',
      'Vũ Khúc',
      'Thiên Đồng',
      'Liêm Trinh',
      'Thiên Phủ',
      'Thái Âm',
      'Tham Lang',
      'Cự Môn',
      'Thiên Tướng',
      'Thiên Lương',
      'Thất Sát',
      'Phá Quân',
    ].filter((s) => !allowed.has(s));

    const badOutput = `Cung Mệnh có ${forbiddenCandidates.slice(0, 3).join(', ')} hội tụ với điểm số 87/100 và chắc chắn sẽ phát tài lớn [ID:fake-book-999].`;
    const res = validateLocalQwenOutput({
      content: badOutput,
      chart: SAMPLE_CHART,
      allowedStarNames: built.allowedStarNames,
      suppliedCitationIds: built.includedCitationIds,
      targetPalaceName: built.targetPalaceName,
      targetResidentStarNames: built.targetResidentStarNames,
    });

    expect(res.valid).toBe(false);
    expect(res.status).toBe('rejected');
    expect(res.unallowedStars.length).toBeGreaterThanOrEqual(1);
    expect(res.invalidCitations).toContain('fake-book-999');
    expect(res.policyViolations.length).toBeGreaterThanOrEqual(2);
  });

  it('generates deterministic Rule-Engine Synthesis for all 13 V5 report sections cleanly', () => {
    expect(V5_REPORT_SECTION_SPECS).toHaveLength(13);
    for (const spec of V5_REPORT_SECTION_SPECS) {
      const md = buildRuleBaselineSectionMarkdown(SAMPLE_CHART, spec, [SAMPLE_CITATIONS[0]]);
      expect(md.length).toBeGreaterThan(80);
      expect(md).toContain('[Rule-Engine Synthesis]');
      expect(md).not.toMatch(/\b\d{1,3}\s*\/\s*100\b/);
    }
  });
});


import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  calculateZiWeiChart,
  buildDeepPalaceFallbackMarkdown,
  buildAnnualPillarFallbackMarkdown,
  buildAllAnnualPillarsFallbackMarkdown,
  type AnnualDomainKey,
} from '../ziwei/index.js';
import { validateZiWeiOutput } from './ziweiPrompt.js';
import {
  buildPalaceDeepContext,
  buildAnnualPillarContext,
} from './ziweiContextBuilder.js';
import { runOfflineSmartRagSynthesis } from './offlineSmartRagEngine.js';
import { resolveServerSystemPrompt } from '../../../api/_lib/ziweiPromptTemplates.js';

function countWords(md: string): number {
  return md
    .replace(/[#*_`>|[\]()]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
}

describe('Stage 3 — Deep Palace (5-block) & Annual Pillar (4-component) Interpretation + Guardrails', () => {
  const sampleChart2027 = calculateZiWeiChart({
    fullName: 'Đương Số Tân Mùi',
    year: 1991,
    month: 9,
    day: 15,
    hour: 14,
    minute: 30,
    gender: 'male',
    calendarType: 'solar',
    timeStandard: 'local_clock',
    targetYear: 2027,
  });

  const sampleFemaleChart2027 = calculateZiWeiChart({
    fullName: 'Đương Số Quý Dậu',
    year: 1993,
    month: 4,
    day: 22,
    hour: 8,
    minute: 15,
    gender: 'female',
    calendarType: 'solar',
    timeStandard: 'local_clock',
    targetYear: 2027,
  });

  it('produces valid 5-block Deep Palace essays across ALL 12 palaces with zero guardrail violations', () => {
    for (const chart of [sampleChart2027, sampleFemaleChart2027]) {
      for (const palace of chart.palaces) {
        const palaceKey = palace.palaceKey;
        const md = buildDeepPalaceFallbackMarkdown(chart, palaceKey);
        const validation = validateZiWeiOutput(md, chart, {
          mode: 'palace_deep',
          palaceKey,
        });

        expect(validation.hallucinatedStars, `${chart.input.fullName} - ${palaceKey}`).toEqual([]);
        expect(validation.hallucinatedDoubleStars, `${chart.input.fullName} - ${palaceKey}`).toEqual([]);
        expect(validation.missingSections, `${chart.input.fullName} - ${palaceKey}`).toEqual([]);
        expect(validation.hypotheticalHedgingMatches).toEqual([]);
        expect(validation.fatalisticMatches).toEqual([]);
        expect(validation.valid, `${palaceKey} warnings: ${validation.warnings.join('; ')}`).toBe(true);

        // Ensure zero AI/LLM/RAG technical traces in generated prose
        expect(md).not.toMatch(/DIRECT_RULE_SOURCE|\[ID:|\[RULE:|Qwen|Groq|Ollama|WebGPU|RAG|LLM/i);
      }
    }
  });

  it('enforces Phu Thê 2-subpart breakdown (a: spousal portrait & b: marriage dynamics)', () => {
    const md = buildDeepPalaceFallbackMarkdown(sampleChart2027, 'phu_the');
    expect(md).toContain('### (a) Hình tượng, tính cách, nghề nghiệp & phong thái người phối ngẫu');
    expect(md).toContain('### (b) Cơ duyên gặp gỡ & Diễn biến đời sống hôn nhân');
    expect(md).toContain('### Mạch Phi Tinh Tứ Hóa từ Can');
  });

  it('produces 4-component Annual Pillar essays (>= 300 words each) for all 4 domains with zero guardrail violations', () => {
    const domains: AnnualDomainKey[] = ['career', 'finance', 'love', 'family'];
    for (const chart of [sampleChart2027, sampleFemaleChart2027]) {
      for (const domainKey of domains) {
        const md = buildAnnualPillarFallbackMarkdown(chart, domainKey);
        const words = countWords(md);
        const validation = validateZiWeiOutput(md, chart, {
          mode: 'annual_pillar',
          domainKey,
        });

        expect(words, `${chart.input.fullName} - ${domainKey} word count`).toBeGreaterThanOrEqual(300);
        expect(validation.hallucinatedStars, `${domainKey}`).toEqual([]);
        expect(validation.hallucinatedDoubleStars, `${domainKey}`).toEqual([]);
        expect(validation.missingSections, `${domainKey}`).toEqual([]);
        expect(validation.valid, `${domainKey} warnings: ${validation.warnings.join('; ')}`).toBe(true);
        expect(md).not.toMatch(/DIRECT_RULE_SOURCE|\[ID:|\[RULE:|Qwen|Groq|Ollama|WebGPU|RAG|LLM/i);
      }
    }
  });

  it('enforces Love pillar dual-branch structure (single vs partnered/married)', () => {
    const loveMd = buildAnnualPillarFallbackMarkdown(sampleChart2027, 'love');
    expect(loveMd).toContain('#### Nếu đương số đang độc thân');
    expect(loveMd).toContain('#### Nếu đương số đã có người yêu hoặc đã lập gia đình');

    const fullAnnual = buildAllAnnualPillarsFallbackMarkdown(sampleChart2027);
    expect(fullAnnual).toContain('## Sự nghiệp và Công việc (');
    expect(fullAnnual).toContain('## Tài chính (');
    expect(fullAnnual).toContain('## Tình cảm và Hôn nhân (');
    expect(fullAnnual).toContain('## Gia đạo và Điền trạch (');
  });

  it('validator guardrails catch hallucinated stars, un-triggered Song Tinh, hypothetical hedging, missing sections & fatalism', () => {
    // Pick a major star NOT in menh's scoped palaces to test hallucinated star detection
    const menh = sampleChart2027.palaces.find((p) => p.palaceKey === 'menh')!;
    const flight = sampleChart2027.flyingStarsByPalace!.menh;
    const allowedBranches = new Set<number>([
      menh.branchIdx,
      ...menh.trineBranchIndices,
      menh.oppositeBranchIndex,
      menh.sixHarmonyBranchIndex,
      ...menh.flankingBranchIndices,
    ]);
    const allowedKeys = new Set([
      'menh',
      'tat_ach',
      flight.locTo.targetPalaceKey,
      flight.quyenTo.targetPalaceKey,
      flight.khoaTo.targetPalaceKey,
      flight.kyTo.targetPalaceKey,
    ]);
    const annualStarNames = new Set(
      sampleChart2027.annualStars!.flatMap((a) => [a.name, a.baseStarName, a.targetStarName ?? '']),
    );
    const outOfScopeStar = sampleChart2027.palaces
      .filter((p) => !allowedBranches.has(p.branchIdx) && !allowedKeys.has(p.palaceKey))
      .flatMap((p) => p.stars)
      .find(
        (s) =>
          s.category === 'chinh_tinh' &&
          !annualStarNames.has(s.name) &&
          s.name !== sampleChart2027.menhChu &&
          s.name !== sampleChart2027.thanChu,
      );

    // Find a Song Tinh pair NOT triggered in 2027 for this chart
    const activePairs = new Set(sampleChart2027.doubleStarResonances!.map((r) => r.pairName));
    const inactivePair = ['Song Kình', 'Song Đà', 'Song Kiếp Sát', 'Song Tuế Phá', 'Song Hư'].find(
      (p) => !activePairs.has(p),
    )!;

    const badOutput = [
      '## 1. Khí chất Bản cung',
      outOfScopeStar
        ? `Cung Mệnh có sao ${outOfScopeStar.name} tọa thủ, nếu miếu thì rất giàu còn nếu hãm thì cực xấu.`
        : 'Nếu miếu thì rất giàu còn nếu hãm thì cực xấu.',
      `Năm nay gặp ${inactivePair} nên chắc chắn ly hôn và độ chính xác 95%.`,
    ].join('\n');

    const report = validateZiWeiOutput(badOutput, sampleChart2027, {
      mode: 'palace_deep',
      palaceKey: 'menh',
    });

    expect(report.valid).toBe(false);
    if (outOfScopeStar) {
      expect(report.hallucinatedStars).toContain(outOfScopeStar.name);
    }
    expect(report.hallucinatedDoubleStars).toContain(inactivePair);
    expect(report.hypotheticalHedgingMatches.length).toBeGreaterThan(0);
    expect(report.missingSections.length).toBeGreaterThan(0);
    expect(report.fatalisticMatches.length).toBeGreaterThan(0);
    expect(report.sanitizedText).not.toMatch(/chắc\s+chắn\s+ly\s+hôn/i);
  });

  it('injects all 5 Core Engine layers into Palace & Annual Pillar contexts and wires offline fallback cleanly', async () => {
    const palaceCtx = buildPalaceDeepContext(sampleChart2027, 'menh');
    expect(palaceCtx).toContain('Ngũ hành Địa Chi');
    expect(palaceCtx).toContain('HAI CUNG TAM HỢP HỘI CHIẾU');
    expect(palaceCtx).toContain('MA TRẬN PHI TINH TỨ HÓA TỪ CAN BẢN CUNG');

    const financeCtx = buildAnnualPillarContext(sampleChart2027, 'finance');
    expect(financeCtx).toContain('2027');
    expect(financeCtx).toContain('TÀI CHÍNH');
    expect(financeCtx).toContain('SONG TINH');
    expect(financeCtx).toContain('PHI TINH TỨ HÓA');

    const fallbackPalace = await runOfflineSmartRagSynthesis({
      mode: 'palace_deep',
      title: 'Cung Mệnh',
      userRequest: 'Luận giải chuyên sâu cung Mệnh đủ 5 khối chuẩn.',
      contextMarkdown: palaceCtx,
      chart: sampleChart2027,
      palaceKey: 'menh',
    });
    expect(fallbackPalace.content).toContain('## 1. Tóm tắt nhanh & Định vị Đất của Cung Mệnh');
    expect(fallbackPalace.content).toContain('## 3. Phân tích Tuần – Triệt tại cung Mệnh');
    expect(fallbackPalace.content).toContain('## 6. Cách ứng xử, Chế hóa & Hành động Thực tế');

    const fallbackLove = await runOfflineSmartRagSynthesis({
      mode: 'annual_pillar',
      title: 'Tình cảm và Hôn nhân năm 2027',
      userRequest: 'Luận giải trụ cột Tình cảm và Hôn nhân năm 2027.',
      contextMarkdown: buildAnnualPillarContext(sampleChart2027, 'love'),
      chart: sampleChart2027,
      annualDomainKey: 'love',
    });
    expect(fallbackLove.content).toContain('#### Nếu đương số đang độc thân');
    expect(fallbackLove.content).toContain('#### Nếu đương số đã có người yêu hoặc đã lập gia đình');
  });

  it('enforces server-side templates in api/_lib/ziweiPromptTemplates.ts while keeping exactly 1 serverless entrypoint in api/', () => {
    const palacePrompt = resolveServerSystemPrompt('', 'palace_deep');
    expect(palacePrompt).toContain('CHẾ ĐỘ 1 — LUẬN GIẢI CHUYÊN SÂU TỪNG CUNG');
    expect(palacePrompt).toContain('## 6. Cách ứng xử, Chế hóa & Hành động Thực tế');

    const lovePrompt = resolveServerSystemPrompt('', 'annual_pillar', 'love');
    expect(lovePrompt).toContain('CHẾ ĐỘ 2 — LUẬN GIẢI VẬN HẠN LƯU NIÊN');
    expect(lovePrompt).toContain('#### Nếu đương số đang độc thân');
    expect(lovePrompt).toContain('#### Nếu đương số đã có người yêu hoặc đã lập gia đình');

    // Verify strictly 1 top-level serverless entrypoint in api/
    const apiDir = resolve(process.cwd(), 'api');
    const entrypoints = readdirSync(apiDir, { withFileTypes: true })
      .filter((d) => d.isFile() && /\.(ts|js|mjs|cjs)$/.test(d.name) && !d.name.startsWith('_'))
      .map((d) => d.name);
    expect(entrypoints).toEqual(['index.ts']);
  });
});

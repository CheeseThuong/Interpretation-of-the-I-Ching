import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildStructuredQaFallbackMarkdown,
  buildTargetedZiWeiQaContext,
  calculateZiWeiChart,
  routeZiWeiQuestion,
  scoreAllPalaces,
  scoreOverallChart,
  type QaConversationTurn,
} from './index.js';
import { validateZiWeiOutput } from '../ai/ziweiPrompt.js';

describe('Phase 5 & 6 — Grounded Multi-Turn Chatbot, Score Alignment, 2-Layer Verification Gate & Vercel Hobby Guard', () => {
  const sampleChart = calculateZiWeiChart({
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
    targetMonth: 6,
  });

  it('resolves multi-turn relative year follow-ups (Turn 1: 2027 -> Turn 2: "còn năm sau thì sao?" => 2028 Mậu Thân)', () => {
    const turn1Question = 'Năm 2027 sự nghiệp của tôi diễn biến như thế nào?';
    const turn1Bundle = buildTargetedZiWeiQaContext(sampleChart, turn1Question, 'menh');
    expect(turn1Bundle.route.topic).toBe('career');
    expect(turn1Bundle.route.horizon.primaryTargetYear).toBe(2027);
    expect(turn1Bundle.futureScan.primaryYearChart.annualLayer.yearPillar.label).toBe('Đinh Mùi');

    const turn1Answer = buildStructuredQaFallbackMarkdown(sampleChart, turn1Question, 'menh');
    expect(turn1Answer).toContain('2027');
    expect(turn1Answer).toContain('Đinh Mùi');

    const history: QaConversationTurn[] = [
      {
        role: 'user',
        text: turn1Question,
        resolvedYear: 2027,
        resolvedTopic: 'career',
        resolvedPalaceKey: 'quan_loc',
      },
      {
        role: 'assistant',
        text: turn1Answer.slice(0, 220),
        resolvedYear: 2027,
        resolvedTopic: 'career',
        resolvedPalaceKey: 'quan_loc',
      },
    ];

    const turn2Question = 'Còn năm sau thì sao?';
    const turn2Route = routeZiWeiQuestion(turn2Question, 'menh', 2026, history);
    expect(turn2Route.horizon.kind).toBe('explicit_year');
    expect(turn2Route.horizon.primaryTargetYear).toBe(2028);
    expect(turn2Route.topic).toBe('career');
    expect(turn2Route.inheritedFromHistory).toBe(true);

    const turn2Answer = buildStructuredQaFallbackMarkdown(
      sampleChart,
      turn2Question,
      'menh',
      undefined,
      history,
    );
    expect(turn2Answer).toContain('2028');
    expect(turn2Answer).toContain('Mậu Thân');
    expect(turn2Answer).not.toMatch(/Thủy Phong Tỉnh|Chu Dịch|Kinh Dịch|Tarot/i);
  });

  it('answers "Cung nào xấu nhất trong lá số của tôi và cách hóa giải?" matching scoreAllPalaces 100%', () => {
    const scoreReport = scoreOverallChart(sampleChart);
    const worstPalace = scoreAllPalaces(sampleChart).worstPalaces[0];

    const question = 'Cung nào xấu nhất trong lá số của tôi và cách hóa giải?';
    const bundle = buildTargetedZiWeiQaContext(sampleChart, question, 'menh');

    expect(bundle.route.asksWorstPalace).toBe(true);
    expect(bundle.route.primaryPalaceKey).toBe(worstPalace.palaceKey);
    expect(bundle.liveSnapshot.overallScore).toBe(scoreReport.overallScore);
    expect(bundle.followUpQuestions).toHaveLength(3);
    expect(new Set(bundle.followUpQuestions).size).toBe(3);

    const answer = buildStructuredQaFallbackMarkdown(sampleChart, question, 'menh');
    expect(answer).toContain(worstPalace.palaceName);
    expect(answer).toContain(`${worstPalace.score}/100`);
    expect(answer).not.toMatch(/Thủy Phong Tỉnh|Quẻ\s+\d+|Chu Dịch|Kinh Dịch|Tarot/i);

    const allowedVerifiedScores = [
      scoreReport.overallScore,
      ...scoreReport.pillars.map((p) => p.score),
      ...scoreReport.palaces.ranked.map((p) => p.score),
    ];

    const check = validateZiWeiOutput(answer, bundle.futureScan.primaryYearChart, {
      mode: 'expert_chat',
      palaceKey: bundle.route.primaryPalaceKey,
      qaTopic: bundle.route.topic,
      allowedStarsOverride: bundle.allowedStars,
      expectedWorstPalaceName: worstPalace.palaceName,
      expectedOverallScore: scoreReport.overallScore,
      allowedVerifiedScores,
    });
    expect(check.hallucinatedStars).toEqual([]);
    expect(check.valid, check.warnings.join('; ')).toBe(true);
  });

  it('Layer 2 Verification Gate rejects wrong year, wrong worst palace, unverified scores, and Chu Dịch leaks', () => {
    const worstPalace = scoreAllPalaces(sampleChart).worstPalaces[0];
    const fabricatedReply =
      '## 1. Giải đáp trực diện\nNăm 2026 điểm số của bạn là 99/100 theo Quẻ 48 Thủy Phong Tỉnh. Cung cần chú ý nhất là một cung không nêu tên.';

    const check = validateZiWeiOutput(fabricatedReply, sampleChart, {
      mode: 'expert_chat',
      expectedYear: 2028,
      expectedYearPillar: 'Mậu Thân',
      expectedWorstPalaceName: worstPalace.palaceName,
      allowedVerifiedScores: [scoreOverallChart(sampleChart).overallScore],
    });

    expect(check.valid).toBe(false);
    expect(check.warnings.some((w) => w.includes('2028'))).toBe(true);
    expect(check.warnings.some((w) => w.includes(worstPalace.palaceName))).toBe(true);
    expect(check.warnings.some((w) => /Chu Dịch|Quẻ|Tarot/i.test(w))).toBe(true);
    expect(check.warnings.some((w) => /điểm|xác suất/i.test(w))).toBe(true);
  });

  it('enforces Vercel Hobby 1-Function architectural constraint (strictly 1 top-level file api/index.ts)', () => {
    const apiDir = resolve(process.cwd(), 'api');
    const topLevelFiles = readdirSync(apiDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && /\.(ts|js|mjs|cjs)$/.test(entry.name))
      .map((entry) => entry.name);
    expect(topLevelFiles).toEqual(['index.ts']);
  });
});

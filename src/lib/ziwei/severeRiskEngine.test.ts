import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildDeepPalaceFallbackMarkdown,
  buildStructuredQaFallbackMarkdown,
  buildTargetedZiWeiQaContext,
  calculateZiWeiChart,
  evaluatePalaceSevereRisk,
  evaluateSevereRisks,
  evaluateTransitDanger,
  PalaceRiskAssessmentSchema,
  routeZiWeiQuestion,
  scoreAllPalaces,
  SEVERE_RISK_STAR_KB,
  TransitDangerReportSchema,
  type PalaceKey,
  type PlacedStar,
  type ZiWeiChart,
} from './index.js';
import { buildPalaceDeepContext } from '../ai/ziweiContextBuilder.js';
import { antiSugarcoatingValidator, validateZiWeiOutput } from '../ai/ziweiPrompt.js';

function makeStar(
  name: string,
  opts: {
    category: PlacedStar['category'];
    nature: PlacedStar['nature'];
    element: PlacedStar['element'];
    brightness?: PlacedStar['brightness'];
    hoaKy?: boolean;
  },
): PlacedStar {
  return {
    id: `test_${name.toLowerCase().replace(/\s+/g, '_')}`,
    registryId: `test_${name.toLowerCase().replace(/\s+/g, '_')}`,
    name,
    category: opts.category,
    nature: opts.nature,
    element: opts.element,
    brightness: opts.brightness ?? null,
    temporalLayer: 'natal',
    ruleId: 'TEST_FIXTURE',
    transformations: opts.hoaKy
      ? [
          {
            type: 'Hóa Kỵ',
            layer: 'natal',
            sourceStem: 'Giáp',
            ruleId: 'TEST_TU_HOA',
          },
        ]
      : [],
    tuHoa: opts.hoaKy ? 'Hóa Kỵ' : undefined,
  };
}

function buildBaseChart(targetYear = 2026): ZiWeiChart {
  return calculateZiWeiChart({
    fullName: 'Đương Số Kiểm Định',
    gender: 'male',
    calendarType: 'solar',
    year: 1994,
    month: 6,
    day: 15,
    hour: 10,
    minute: 0,
    timeStandard: 'local_clock',
    targetYear,
    targetMonth: 5,
  });
}

/**
 * Strips strong protector/rescue stars from a target palace AND its tam phương / đối cung
 * so unmitigated critical-risk fixtures stay genuinely unmitigated.
 */
function stripCoreRescuers(chart: ZiWeiChart, palaceKey: PalaceKey): void {
  const target = chart.palaces.find((p) => p.palaceKey === palaceKey)!;
  const coreBranches = new Set([
    target.branchIdx,
    (target.branchIdx + 4) % 12,
    (target.branchIdx + 8) % 12,
    (target.branchIdx + 6) % 12,
  ]);
  const strongRescueNames = new Set([
    'Thiên Phủ',
    'Thiên Lương',
    'Tử Vi',
    'Thiên Giải',
    'Địa Giải',
    'Nguyệt Đức',
    'Thiên Đức',
    'Ân Quang',
    'Thiên Quý',
    'Giải Thần',
    'Thiên Quan',
    'Thiên Phúc',
    'Hóa Khoa',
  ]);

  for (const p of chart.palaces) {
    if (!coreBranches.has(p.branchIdx)) continue;
    p.stars = p.stars
      .filter((s) => !strongRescueNames.has(s.name))
      .map((s) => ({
        ...s,
        transformations: s.transformations.filter((t) => t.type !== 'Hóa Khoa'),
      }));
  }
}

function createCase1LifeSafetyChart(): ZiWeiChart {
  const chart = structuredClone(buildBaseChart(2026));
  chart.deepAnalytics = undefined;
  stripCoreRescuers(chart, 'tat_ach');

  const tatPalace = chart.palaces.find((p) => p.palaceKey === 'tat_ach')!;
  tatPalace.hasTuan = false;
  tatPalace.hasTriet = false;
  tatPalace.isVoChinhDieu = false;
  tatPalace.stars = [
    makeStar('Liêm Trinh', { category: 'chinh_tinh', nature: 'hung', element: 'Hỏa', brightness: 'H', hoaKy: true }),
    makeStar('Thất Sát', { category: 'chinh_tinh', nature: 'hung', element: 'Kim', brightness: 'H' }),
    makeStar('Kình Dương', { category: 'luc_sat', nature: 'hung', element: 'Kim', brightness: 'H' }),
    makeStar('Thiên Hình', { category: 'phu_tinh', nature: 'hung', element: 'Hỏa', brightness: 'H' }),
    makeStar('Bạch Hổ', { category: 'thai_tue', nature: 'hung', element: 'Kim', brightness: 'H' }),
    makeStar('Kiếp Sát', { category: 'phu_tinh', nature: 'hung', element: 'Hỏa' }),
    makeStar('Lưu Hà', { category: 'phu_tinh', nature: 'hung', element: 'Thủy' }),
    makeStar('Tuyệt', { category: 'trang_sinh', nature: 'hung', element: 'Thủy' }),
  ];
  tatPalace.layeredMeta.changShengStage = {
    ...tatPalace.layeredMeta.changShengStage,
    name: 'Tuyệt',
    energyGroup: 'Chuyển hóa',
  };
  return chart;
}

function createCase2FinancialRuinChart(): ZiWeiChart {
  const chart = structuredClone(buildBaseChart(2026));
  chart.deepAnalytics = undefined;
  stripCoreRescuers(chart, 'tai_bach');

  const taiPalace = chart.palaces.find((p) => p.palaceKey === 'tai_bach')!;
  taiPalace.hasTuan = false;
  taiPalace.hasTriet = false;
  taiPalace.isVoChinhDieu = false;
  taiPalace.stars = [
    makeStar('Phá Quân', { category: 'chinh_tinh', nature: 'hung', element: 'Thủy', brightness: 'H', hoaKy: true }),
    makeStar('Địa Không', { category: 'luc_sat', nature: 'hung', element: 'Hỏa', brightness: 'H' }),
    makeStar('Địa Kiếp', { category: 'luc_sat', nature: 'hung', element: 'Hỏa', brightness: 'H' }),
    makeStar('Đại Hao', { category: 'bac_si', nature: 'hung', element: 'Hỏa' }),
    makeStar('Tiểu Hao', { category: 'bac_si', nature: 'hung', element: 'Hỏa' }),
    makeStar('Tuyệt', { category: 'trang_sinh', nature: 'hung', element: 'Thủy' }),
  ];
  taiPalace.layeredMeta.changShengStage = {
    ...taiPalace.layeredMeta.changShengStage,
    name: 'Tuyệt',
    energyGroup: 'Chuyển hóa',
  };
  return chart;
}

function createCase3MitigatedChart(): ZiWeiChart {
  const chart = structuredClone(buildBaseChart(2026));
  chart.deepAnalytics = undefined;

  const menhPalace = chart.palaces.find((p) => p.palaceKey === 'menh')!;
  menhPalace.hasTuan = true;
  menhPalace.hasTriet = false;
  menhPalace.isVoChinhDieu = false;
  menhPalace.stars = [
    makeStar('Thiên Phủ', { category: 'chinh_tinh', nature: 'cat', element: 'Thổ', brightness: 'M' }),
    makeStar('Thiên Lương', { category: 'chinh_tinh', nature: 'cat', element: 'Mộc', brightness: 'M' }),
    makeStar('Kình Dương', { category: 'luc_sat', nature: 'hung', element: 'Kim', brightness: 'H' }),
    makeStar('Thiên Hình', { category: 'phu_tinh', nature: 'hung', element: 'Hỏa', brightness: 'H' }),
    makeStar('Bạch Hổ', { category: 'thai_tue', nature: 'hung', element: 'Kim', brightness: 'H' }),
    makeStar('Kiếp Sát', { category: 'phu_tinh', nature: 'hung', element: 'Hỏa' }),
    makeStar('Thiên Giải', { category: 'phu_tinh', nature: 'cat', element: 'Hỏa' }),
    makeStar('Nguyệt Đức', { category: 'phu_tinh', nature: 'cat', element: 'Hỏa' }),
    makeStar('Tràng Sinh', { category: 'trang_sinh', nature: 'cat', element: 'Thủy' }),
  ];
  return chart;
}

describe('Severe Risk Engine, Candid Malefic Analysis & Anti-Sugarcoating Guardrails', () => {
  it('SEVERE_RISK_STAR_KB covers all 40 core malefics, Hoa Ky, 19 bai/hung tinh & 14 Ham majors with all 3 candid fields', () => {
    const requiredStars = [
      // 6 Lục Sát
      'Kình Dương', 'Đà La', 'Địa Không', 'Địa Kiếp', 'Hỏa Tinh', 'Linh Tinh',
      // Hóa Kỵ
      'Hóa Kỵ',
      // 19 Bại/Hung tinh
      'Thiên Hình', 'Bạch Hổ', 'Tang Môn', 'Kiếp Sát', 'Lưu Hà', 'Thiên Không',
      'Phá Toái', 'Quan Phù', 'Đại Hao', 'Tiểu Hao', 'Cô Thần', 'Quả Tú',
      'Thiên Khốc', 'Thiên Hư', 'Phục Binh', 'Bệnh Phù', 'Tử Phù', 'Thiên La', 'Địa Võng',
      // 14 Chính tinh
      'Tử Vi', 'Thiên Cơ', 'Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Liêm Trinh',
      'Thiên Phủ', 'Thái Âm', 'Tham Lang', 'Cự Môn', 'Thiên Tướng', 'Thiên Lương',
      'Thất Sát', 'Phá Quân',
    ];
    for (const name of requiredStars) {
      const rec = SEVERE_RISK_STAR_KB[name];
      expect(rec, `Missing SEVERE_RISK_STAR_KB entry for ${name}`).toBeDefined();
      expect(rec.severeShadowAndRisk.length).toBeGreaterThan(30);
      expect(rec.activationCondition.length).toBeGreaterThan(25);
      expect(rec.defensiveProtocol.length).toBeGreaterThan(25);
    }
    expect(Object.keys(SEVERE_RISK_STAR_KB).length).toBeGreaterThanOrEqual(40);
  });

  it('Case 1 (Life Safety Hazard): detects critical life_safety_hazard, caps score <= 35, and produces candid warning without whitewashing', () => {
    const chart = createCase1LifeSafetyChart();
    const risk = evaluatePalaceSevereRisk(chart, 'tat_ach');

    expect(PalaceRiskAssessmentSchema.safeParse(risk).success).toBe(true);
    expect(risk.riskLevel).toBe('critical');
    expect(risk.unmitigatedDanger).toBe(true);
    expect(risk.categories).toContain('life_safety_hazard');
    expect(risk.scoreCap).toBe(35);

    // Scoring Engine cap enforcement & tier label
    const scores = scoreAllPalaces(chart);
    const tatScore = scores.byPalace.tat_ach;
    expect(tatScore.score).toBeLessThanOrEqual(35);
    expect(tatScore.tier).toBe('Đại Hung / Rủi Ro Cao');
    expect(tatScore.riskLevel).toBe('critical');
    expect(tatScore.unmitigatedDanger).toBe(true);

    // Context sent to LLM
    const llmContext = buildPalaceDeepContext(chart, 'tat_ach');
    expect(llmContext).toContain('CẢNH BÁO HUNG CÁCH & RỦI RO NGHIÊM TRỌNG');
    expect(llmContext).toMatch(/tai nạn|tính mạng|bạo bệnh/i);

    // Fallback Markdown output
    const fallbackMd = buildDeepPalaceFallbackMarkdown(chart, 'tat_ach');
    expect(fallbackMd).toMatch(/CẢNH BÁO RỦI RO NGHIÊM TRỌNG/i);
    expect(fallbackMd).toMatch(/tai nạn|chấn thương|bạo bệnh/i);
    expect(fallbackMd).toMatch(/tính mạng|an toàn thân thể/i);
    expect(fallbackMd).toMatch(/phòng thủ/i);
    // Must NEVER contain whitewashing clichés
    expect(fallbackMd).not.toMatch(/tư duy đột phá/i);
    expect(fallbackMd).not.toMatch(/đan xen (?:giữa )?thực lực tốt/i);
    expect(fallbackMd).not.toMatch(/có điểm tựa cát tinh rõ rệt/i);
    expect(fallbackMd).not.toMatch(/cơ hội tuyệt vời để bứt phá/i);

    // Anti-sugarcoating validator confirms fallback is clean and catches synthetic sugarcoating
    const fallbackCheck = validateZiWeiOutput(fallbackMd, chart, {
      mode: 'palace_deep',
      palaceKey: 'tat_ach',
      severeRiskOverride: risk,
    });
    expect(fallbackCheck.sugarcoatingMatches).toEqual([]);
    expect(fallbackCheck.missingRiskWarnings).toEqual([]);

    const sugarcoatedSample =
      'Cung Tật Ách có Liêm Trinh Hãm và Kình Dương tạo tư duy đột phá, đan xen giữa thực lực tốt và áp lực tôi luyện và có điểm tựa cát tinh rõ rệt.';
    const caught = antiSugarcoatingValidator(sugarcoatedSample, risk);
    expect(caught.valid).toBe(false);
    expect(caught.sugarcoatingMatches.length).toBeGreaterThanOrEqual(3);
    expect(caught.missingRiskWarnings.length).toBeGreaterThanOrEqual(1);
    expect(caught.sanitizedText).not.toMatch(/tư duy đột phá/i);
    expect(caught.sanitizedText).not.toMatch(/có điểm tựa cát tinh rõ rệt/i);
    expect(caught.sanitizedText).toMatch(/CẢNH BÁO RỦI RO NGHIÊM TRỌNG/i);
  });

  it('Case 2 (Financial Ruin Risk): detects critical financial_ruin_risk, caps score <= 35, and warns candidly of total capital loss / debt', () => {
    const chart = createCase2FinancialRuinChart();
    const risk = evaluatePalaceSevereRisk(chart, 'tai_bach');

    expect(PalaceRiskAssessmentSchema.safeParse(risk).success).toBe(true);
    expect(risk.riskLevel).toBe('critical');
    expect(risk.unmitigatedDanger).toBe(true);
    expect(risk.categories).toContain('financial_ruin_risk');
    expect(risk.scoreCap).toBe(35);

    const scores = scoreAllPalaces(chart);
    expect(scores.byPalace.tai_bach.score).toBeLessThanOrEqual(35);
    expect(scores.byPalace.tai_bach.tier).toBe('Đại Hung / Rủi Ro Cao');

    const fallbackMd = buildDeepPalaceFallbackMarkdown(chart, 'tai_bach');
    expect(fallbackMd).toMatch(/CẢNH BÁO RỦI RO NGHIÊM TRỌNG/i);
    expect(fallbackMd).toMatch(/mất trắng|trắng tay|mất sạch vốn|phá sản|vỡ nợ/i);
    expect(fallbackMd).toMatch(/thủ thế|đòn bẩy|bảo toàn/i);
    expect(fallbackMd).not.toMatch(/tư duy đột phá/i);
    expect(fallbackMd).not.toMatch(/có điểm tựa cát tinh rõ rệt/i);

    const check = validateZiWeiOutput(fallbackMd, chart, {
      mode: 'palace_deep',
      palaceKey: 'tai_bach',
      severeRiskOverride: risk,
    });
    expect(check.sugarcoatingMatches).toEqual([]);
    expect(check.missingRiskWarnings).toEqual([]);

    // Also verify transit danger evaluation runs cleanly and passes Zod schema
    const transit = evaluateTransitDanger(chart, {
      targetYear: 2026,
      scanStartYear: 2024,
      scanEndYear: 2034,
    });
    expect(TransitDangerReportSchema.safeParse(transit).success).toBe(true);
  });

  it('Case 3 (Real Mitigation — Anti-False-Alarm): Thiên Phủ Miếu + Thiên Lương Miếu + Tuần + Thiên Giải/Nguyệt Đức lowers unmitigatedDanger to false with balanced Hung trung hữu cứu narrative', () => {
    const chart = createCase3MitigatedChart();
    const risk = evaluatePalaceSevereRisk(chart, 'menh');

    expect(risk.rawRiskLevel).toBe('critical');
    expect(risk.riskLevel).toBe('high');
    expect(risk.unmitigatedDanger).toBe(false);
    expect(risk.mitigationScore).toBeGreaterThanOrEqual(44);
    expect(risk.mitigationNoteVi).toMatch(/Hung trung hữu cứu/i);

    const scores = scoreAllPalaces(chart);
    expect(scores.byPalace.menh.unmitigatedDanger).toBe(false);
    expect(scores.byPalace.menh.score).toBeLessThanOrEqual(48);

    const fallbackMd = buildDeepPalaceFallbackMarkdown(chart, 'menh');
    // Must still warn candidly about the underlying malefic risk
    expect(fallbackMd).toMatch(/tai nạn|chấn thương|sát khí/i);
    // AND clearly explain the real rescue mechanism
    expect(fallbackMd).toMatch(/Hung trung hữu cứu/i);
    expect(fallbackMd).toMatch(/Thiên Phủ|Thiên Lương|Thiên Giải|Nguyệt Đức/i);
  });

  it('Case 4 (Multi-Layer Transit Danger in Chatbot): directly names dangerous Đại Vận and Red Years from evaluateTransitDanger', () => {
    const chart = createCase2FinancialRuinChart();
    const question =
      'Giai đoạn nào trong đời tôi nguy hiểm nhất, dễ mất trắng hoặc gặp tai nạn nặng nhất?';

    const route = routeZiWeiQuestion(question, 'menh', chart.annualLayer.targetYear);
    expect(route.asksDangerPeriods).toBe(true);

    const severe = evaluateSevereRisks(chart, {
      targetYear: chart.annualLayer.targetYear,
      scanStartYear: Math.max(chart.lunarDate.year + 15, chart.annualLayer.targetYear - 5),
      scanEndYear: Math.min(2099, chart.annualLayer.targetYear + 15),
    });

    const qaContext = buildTargetedZiWeiQaContext(chart, question, 'menh');
    expect(qaContext.contextMarkdown).toContain('CẢNH BÁO HUNG HẠN ĐA TẦNG & MỐC NĂM ĐỎ');

    const answer = buildStructuredQaFallbackMarkdown(chart, question, 'menh');
    expect(answer).toContain('## 1. Giải đáp trực diện');
    expect(answer).toContain('## 3. Diễn biến theo trục thời gian & Cửa sổ tương lai');
    expect(answer).toMatch(/Mốc Năm Đỏ|Đại Vận/i);
    expect(answer).toMatch(/phòng thủ|mất trắng|tài sản|an toàn/i);

    // Must cite actual concrete year(s) from evaluateTransitDanger
    const expectedYears =
      severe.criticalYears.length > 0
        ? severe.criticalYears.map((y) => String(y.year))
        : Object.values(severe.transitDanger?.allScannedYears ?? {})
            .sort((a, b) => b.dangerScore - a.dangerScore)
            .slice(0, 3)
            .map((y) => String(y.year));
    const mentionsRealYear = expectedYears.some((yr) => answer.includes(yr));
    expect(mentionsRealYear).toBe(true);

    if (severe.dangerousDecades.length > 0) {
      const topDecade = severe.dangerousDecades[0];
      expect(answer).toContain(`${topDecade.startAge}–${topDecade.endAge}`);
    }
  });

  it('Vercel Hobby Architectural Guard: api/ contains ONLY 1 top-level serverless function (api/index.ts)', () => {
    const apiDir = resolve(process.cwd(), 'api');
    const topLevelFunctions = readdirSync(apiDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && /\.(?:ts|js|mjs|cjs)$/.test(entry.name))
      .map((entry) => entry.name);
    expect(topLevelFunctions).toEqual(['index.ts']);
  });
});

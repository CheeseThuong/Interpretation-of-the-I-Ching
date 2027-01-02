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
  validateChartIntegrity,
  type ZiWeiChart,
} from './index.js';
import { buildPalaceDeepContext } from '../ai/ziweiContextBuilder.js';
import { antiSugarcoatingValidator, validateZiWeiOutput } from '../ai/ziweiPrompt.js';

/**
 * 100% authentic charts produced directly by `calculateZiWeiChart` (zero synthetic star mutation,
 * zero astronomically illegal branch placements — every fixture passes `validateChartIntegrity`).
 */
function createCase1LifeSafetyChart(): ZiWeiChart {
  // Real chart: 1984-01-01 01:00 male -> Cung Mệnh (Quý Hợi) has Hãm major + clustered malefics on đất Tuyệt (critical life_safety_hazard)
  return calculateZiWeiChart({
    fullName: 'Đương Số Kiểm Định Ca 1',
    gender: 'male',
    calendarType: 'solar',
    year: 1984,
    month: 1,
    day: 1,
    hour: 1,
    minute: 0,
    timeStandard: 'local_clock',
    targetYear: 2026,
    targetMonth: 5,
  });
}

function createCase2FinancialRuinChart(): ZiWeiChart {
  // Real chart: 1984-01-01 05:00 male -> Cung Điền Trạch (Giáp Tý) has Lộc phùng xung phá (critical financial_ruin_risk)
  return calculateZiWeiChart({
    fullName: 'Đương Số Kiểm Định Ca 2',
    gender: 'male',
    calendarType: 'solar',
    year: 1984,
    month: 1,
    day: 1,
    hour: 5,
    minute: 0,
    timeStandard: 'local_clock',
    targetYear: 2026,
    targetMonth: 5,
  });
}

function createCase3MitigatedChart(): ZiWeiChart {
  // Real chart: 1984-01-01 21:00 male -> Cung Phụ Mẫu (Dần) has raw critical malefic cluster mitigated by Thiên Phủ (M) + Tử Vi (M) -> high, unmitigatedDanger=false
  return calculateZiWeiChart({
    fullName: 'Đương Số Kiểm Định Ca 3',
    gender: 'male',
    calendarType: 'solar',
    year: 1984,
    month: 1,
    day: 1,
    hour: 21,
    minute: 0,
    timeStandard: 'local_clock',
    targetYear: 2026,
    targetMonth: 5,
  });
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

  it('Case 1 (Life Safety Hazard — 100% Real Chart): detects critical life_safety_hazard, caps score <= 35, and produces candid warning without whitewashing', () => {
    const chart = createCase1LifeSafetyChart();
    expect(validateChartIntegrity(chart).valid).toBe(true);
    const risk = evaluatePalaceSevereRisk(chart, 'menh');

    expect(PalaceRiskAssessmentSchema.safeParse(risk).success).toBe(true);
    expect(risk.riskLevel).toBe('critical');
    expect(risk.unmitigatedDanger).toBe(true);
    expect(risk.categories).toContain('life_safety_hazard');
    expect(risk.scoreCap).toBe(35);

    // Scoring Engine cap enforcement & tier label
    const scores = scoreAllPalaces(chart);
    const menhScore = scores.byPalace.menh;
    expect(menhScore.score).toBeLessThanOrEqual(35);
    expect(menhScore.tier).toBe('Đại Hung / Rủi Ro Cao');
    expect(menhScore.riskLevel).toBe('critical');
    expect(menhScore.unmitigatedDanger).toBe(true);

    // Context sent to LLM
    const llmContext = buildPalaceDeepContext(chart, 'menh');
    expect(llmContext).toContain('CẢNH BÁO HUNG CÁCH & RỦI RO NGHIÊM TRỌNG');
    expect(llmContext).toMatch(/tai nạn|tính mạng|bạo bệnh|tai họa/i);

    // Fallback Markdown output
    const fallbackMd = buildDeepPalaceFallbackMarkdown(chart, 'menh');
    expect(fallbackMd).toMatch(/CẢNH BÁO RỦI RO NGHIÊM TRỌNG/i);
    expect(fallbackMd).toMatch(/tai nạn|chấn thương|bạo bệnh|tai họa/i);
    expect(fallbackMd).toMatch(/phòng thủ/i);
    // Must NEVER contain whitewashing clichés
    expect(fallbackMd).not.toMatch(/tư duy đột phá/i);
    expect(fallbackMd).not.toMatch(/đan xen (?:giữa )?thực lực tốt/i);
    expect(fallbackMd).not.toMatch(/có điểm tựa cát tinh rõ rệt/i);
    expect(fallbackMd).not.toMatch(/cơ hội tuyệt vời để bứt phá/i);

    // Anti-sugarcoating validator confirms fallback is clean and catches synthetic sugarcoating
    const fallbackCheck = validateZiWeiOutput(fallbackMd, chart, {
      mode: 'palace_deep',
      palaceKey: 'menh',
      severeRiskOverride: risk,
    });
    expect(fallbackCheck.sugarcoatingMatches).toEqual([]);
    expect(fallbackCheck.missingRiskWarnings).toEqual([]);
    expect(fallbackCheck.hallucinatedStars).toEqual([]);

    const sugarcoatedSample =
      'Cung Mệnh có chính tinh Hãm và sát tinh tạo tư duy đột phá, đan xen giữa thực lực tốt và áp lực tôi luyện và có điểm tựa cát tinh rõ rệt.';
    const caught = antiSugarcoatingValidator(sugarcoatedSample, risk);
    expect(caught.valid).toBe(false);
    expect(caught.sugarcoatingMatches.length).toBeGreaterThanOrEqual(3);
    expect(caught.missingRiskWarnings.length).toBeGreaterThanOrEqual(1);
    expect(caught.sanitizedText).not.toMatch(/tư duy đột phá/i);
    expect(caught.sanitizedText).not.toMatch(/có điểm tựa cát tinh rõ rệt/i);
    expect(caught.sanitizedText).toMatch(/CẢNH BÁO RỦI RO NGHIÊM TRỌNG/i);
  });

  it('Case 2 (Financial Ruin Risk — 100% Real Chart): detects critical financial_ruin_risk, caps score <= 35, and warns candidly of total capital loss / debt', () => {
    const chart = createCase2FinancialRuinChart();
    expect(validateChartIntegrity(chart).valid).toBe(true);
    const risk = evaluatePalaceSevereRisk(chart, 'dien_trach');

    expect(PalaceRiskAssessmentSchema.safeParse(risk).success).toBe(true);
    expect(risk.riskLevel).toBe('critical');
    expect(risk.unmitigatedDanger).toBe(true);
    expect(risk.categories).toContain('financial_ruin_risk');
    expect(risk.scoreCap).toBe(35);

    const scores = scoreAllPalaces(chart);
    expect(scores.byPalace.dien_trach.score).toBeLessThanOrEqual(35);
    expect(scores.byPalace.dien_trach.tier).toBe('Đại Hung / Rủi Ro Cao');

    const fallbackMd = buildDeepPalaceFallbackMarkdown(chart, 'dien_trach');
    expect(fallbackMd).toMatch(/CẢNH BÁO RỦI RO NGHIÊM TRỌNG/i);
    expect(fallbackMd).toMatch(/mất trắng|trắng tay|mất sạch|phá sản|vỡ nợ|rút sạch|gánh nợ hộ/i);
    expect(fallbackMd).toMatch(/thủ thế|đòn bẩy|bảo toàn|bảo lãnh/i);
    expect(fallbackMd).not.toMatch(/tư duy đột phá/i);
    expect(fallbackMd).not.toMatch(/có điểm tựa cát tinh rõ rệt/i);

    const check = validateZiWeiOutput(fallbackMd, chart, {
      mode: 'palace_deep',
      palaceKey: 'dien_trach',
      severeRiskOverride: risk,
    });
    expect(check.sugarcoatingMatches).toEqual([]);
    expect(check.missingRiskWarnings).toEqual([]);
    expect(check.hallucinatedStars).toEqual([]);

    // Also verify transit danger evaluation runs cleanly and passes Zod schema
    const transit = evaluateTransitDanger(chart, {
      targetYear: 2026,
      scanStartYear: 2024,
      scanEndYear: 2034,
    });
    expect(TransitDangerReportSchema.safeParse(transit).success).toBe(true);
  });

  it('Case 3 (Real Mitigation — 100% Real Chart): strong rescuers lower unmitigatedDanger to false with balanced Hung trung hữu cứu narrative', () => {
    const chart = createCase3MitigatedChart();
    expect(validateChartIntegrity(chart).valid).toBe(true);
    const risk = evaluatePalaceSevereRisk(chart, 'phu_mau');

    expect(risk.rawRiskLevel).toBe('critical');
    expect(risk.riskLevel).toBe('high');
    expect(risk.unmitigatedDanger).toBe(false);
    expect(risk.mitigationScore).toBeGreaterThanOrEqual(44);
    expect(risk.mitigationNoteVi).toMatch(/Hung trung hữu cứu/i);

    const scores = scoreAllPalaces(chart);
    expect(scores.byPalace.phu_mau.unmitigatedDanger).toBe(false);
    expect(scores.byPalace.phu_mau.score).toBeLessThanOrEqual(48);

    const fallbackMd = buildDeepPalaceFallbackMarkdown(chart, 'phu_mau');
    // Must still warn candidly about the underlying malefic risk
    expect(fallbackMd).toMatch(/tai nạn|chấn thương|sát khí/i);
    // AND clearly explain the real rescue mechanism
    expect(fallbackMd).toMatch(/Hung trung hữu cứu/i);
    expect(fallbackMd).toMatch(/Thiên Phủ|Tử Vi|Thiên Lương|Thiên Giải|Nguyệt Đức/i);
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

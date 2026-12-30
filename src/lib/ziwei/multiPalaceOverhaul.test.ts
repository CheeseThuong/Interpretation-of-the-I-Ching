import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildDeepPalaceFallbackMarkdown,
  buildFullChartSynthesisFallbackMarkdown,
  calculateZiWeiChart,
  computeZiWeiDeepAnalytics,
  type PalaceKey,
  type ZiWeiChartInput,
} from './index.js';
import { ZiWeiDeepAnalyticsSchemaV1 } from './schema.js';
import { validateZiWeiOutput } from '../ai/ziweiPrompt.js';
import { runOfflineSmartRagSynthesis } from '../ai/offlineSmartRagEngine.js';
import {
  buildChartOverviewContext,
  buildPalaceDeepContext,
} from '../ai/ziweiContextBuilder.js';
import { detectForbiddenDebugTokens } from '../ai/outputSanitizer.js';

const ALL_TWELVE_PALACES: readonly PalaceKey[] = [
  'menh',
  'phu_mau',
  'phuc_duc',
  'dien_trach',
  'quan_loc',
  'no_boc',
  'thien_di',
  'tat_ach',
  'tai_bach',
  'tu_tuc',
  'phu_the',
  'huynh_de',
];

/**
 * Real canonical chart (05/07/2001 05:30 DL = 15/05/2001 ÂL, Tân Tỵ, Nam):
 * - Cung Mệnh tại Tân Mão: Thái Dương (Miếu) + Thiên Lương (Miếu)
 * - Cung Thiên Di tại Đinh Dậu: Vô Chính Diệu + An Thân + Tuần + Lộc Tồn giáp Kình Dương – Đà La
 *   + Can Đinh phóng mũi tên kép (Hóa Quyền Thiên Đồng + Hóa Kỵ Cự Môn) vào Cung Phu Thê (Sửu)!
 * - Cung Phu Thê tại Kỷ Sửu: Thiên Đồng (Hãm) + Cự Môn (Hãm) + sát tinh
 * - Cung Tật Ách & Phụ Mẫu: lĩnh vực sức khỏe & gia đình/cấp trên hoàn toàn tách biệt tài chính
 */
const CONTRAST_CHART_INPUT: ZiWeiChartInput = {
  fullName: 'Hồ Sơ Kiểm Chứng 12 Cung',
  gender: 'male',
  calendarType: 'solar',
  year: 2001,
  month: 7,
  day: 5,
  hour: 5,
  minute: 30,
  timeStandard: 'local_clock',
  targetYear: 2026,
};

const FORBIDDEN_FINANCE_TECH_BOILERPLATE: readonly RegExp[] = [
  /quỹ\s+dự\s+phòng\s+(?:độc\s+lập\s+)?(?:ít\s+nhất\s+)?6\s+tháng/i,
  /kiểm\s+tra\s+rủi\s+ro\s+kỹ\s+thuật/i,
  /đổi\s+mới\s+công\s+nghệ/i,
  /rất\s+đáng\s+chủ\s+động\s+rà\s+soát\s+kế\s+hoạch\s+gắn\s+với\s+mảng/i,
];

const GLOBAL_ANTI_TEMPLATE_PATTERNS: readonly RegExp[] = [
  /\(\s*\)/,
  /\bvong_(?:tu_vi|thien_phu|thai_tue|bac_si|trang_sinh|loc_ton)\b/,
  /\b(?:chinh_tinh|luc_cat|luc_sat|phu_tinh|tu_hoa)\b/,
  /\bmảng\s+(?:mệnh|phụ\s+mẫu|phúc\s+đức|điền\s+trạch|quan\s+lộc|nô\s+bộc|thiên\s+di|tật\s+ách|tài\s+bạch|tử\s+tức|phu\s+thê|huynh\s+đệ)\b/,
  /gửi\s+gắm\s+duyên\s+thuận.*vào\s+lĩnh\s+vực/i,
  /đặt\s+sự\s+chủ\s+động.*lên\s+lĩnh\s+vực/i,
];

describe('Overhaul Verification — All 12 Palaces, Strict Allowlist & 5-Block Full-Chart Synthesis', () => {
  const chart = calculateZiWeiChart(CONTRAST_CHART_INPUT);
  const analytics = chart.deepAnalytics ?? computeZiWeiDeepAnalytics(chart);

  it('validates updated Zod schema including isBodyPalace, 12 domainLens, allowedStars, multiArrowTargets & chartSynthesisGraph', () => {
    const parsed = ZiWeiDeepAnalyticsSchemaV1.parse(analytics);
    expect(parsed.palaceContext.thien_di.isBodyPalace).toBe(true);
    expect(parsed.palaceContext.thien_di.bodyPalaceFocus?.headline).toContain('Thân cư Thiên Di');
    expect(parsed.palaceContext.menh.isBodyPalace).toBe(false);

    // Every palace has a distinct domainLens and rescueStars strictly inside allowedStars
    const domainTitles = new Set<string>();
    for (const pk of ALL_TWELVE_PALACES) {
      const ctx = parsed.palaceContext[pk];
      domainTitles.add(ctx.domainLens.domainTitle);
      const allowSet = new Set(ctx.allowedStars);
      for (const rs of ctx.rescueStars) {
        expect(allowSet.has(rs)).toBe(true);
      }
      for (const ps of ctx.pressureStars) {
        expect(allowSet.has(ps)).toBe(true);
      }
    }
    expect(domainTitles.size).toBe(12);

    // Chart synthesis graph has all 6 opposite axes, strongest/weakest palaces & Phi Tinh convergence hubs
    expect(parsed.chartSynthesisGraph.sixAxes).toHaveLength(6);
    expect(parsed.chartSynthesisGraph.strongestPalaces.length).toBeGreaterThanOrEqual(2);
    expect(parsed.chartSynthesisGraph.weakestPalaces.length).toBeGreaterThanOrEqual(2);
    expect(parsed.chartSynthesisGraph.phiTinhConvergence.vitalityHubs.length).toBeGreaterThanOrEqual(1);
    expect(parsed.chartSynthesisGraph.phiTinhConvergence.bottleneckHubs.length).toBeGreaterThanOrEqual(1);
  });

  it('Case 1 — Cung Mệnh (có Chính tinh Thái Dương + Thiên Lương Miếu địa): dịch sao sắc nét, 0 lỗi kỹ thuật', () => {
    const md = buildDeepPalaceFallbackMarkdown(chart, 'menh');
    const val = validateZiWeiOutput(md, chart, { mode: 'palace_deep', palaceKey: 'menh' });

    expect(md).toContain('Thái Dương');
    expect(md).toContain('Thiên Lương');
    expect(md).toContain('Miếu địa');
    expect(val.hallucinatedStars).toEqual([]);
    expect(val.missingSections).toEqual([]);
    expect(val.hypotheticalHedgingMatches).toEqual([]);
    expect(detectForbiddenDebugTokens(md)).toEqual([]);
    for (const re of GLOBAL_ANTI_TEMPLATE_PATTERNS) {
      expect(md).not.toMatch(re);
    }
  });

  it('Case 2 — Cung Thiên Di (Vô Chính Diệu + An Thân + Tuần + Lộc Tồn giáp Kình Đà + Mũi tên kép vào Phu Thê)', () => {
    const tdCtx = analytics.palaceContext.thien_di;
    const tdFlight = analytics.flyingStarsByPalace.thien_di;

    expect(tdCtx.isVoChinhDieu).toBe(true);
    expect(tdCtx.isBodyPalace).toBe(true);
    expect(tdCtx.hasTuan).toBe(true);
    expect(tdCtx.allowedStars).toContain('Lộc Tồn');
    expect(tdCtx.relations.giapNotes.some((n) => n.includes('Kình Dương – Đà La'))).toBe(true);
    expect(tdFlight.multiArrowTargets.some((m) => m.targetPalaceKey === 'phu_the')).toBe(true);

    const md = buildDeepPalaceFallbackMarkdown(chart, 'thien_di');
    const val = validateZiWeiOutput(md, chart, { mode: 'palace_deep', palaceKey: 'thien_di' });

    // Must prominently cover An Thân, VCD + Tuần, Lộc Tồn giáp Kình Đà, and double-arrow Phi Tinh to Phu Thê
    expect(md).toContain('An Thân');
    expect(md).toContain('Thân cư Thiên Di');
    expect(md).toContain('Vô Chính Diệu');
    expect(md).toContain('Lộc Tồn giáp Kình Dương – Đà La');
    expect(md).toContain('mũi tên kép');
    expect(md).toContain('Phu Thê');

    // Must NOT emit empty parens `()` after Thái Dương, Thiên Lương or finance/tech boilerplate
    expect(md).not.toContain('()');
    for (const re of FORBIDDEN_FINANCE_TECH_BOILERPLATE) {
      expect(md).not.toMatch(re);
    }
    for (const re of GLOBAL_ANTI_TEMPLATE_PATTERNS) {
      expect(md).not.toMatch(re);
    }

    // Must NOT leak Giải Thần if Giải Thần is outside allowedStars('thien_di')
    if (!tdCtx.allowedStars.includes('Giải Thần')) {
      expect(md).not.toContain('Giải Thần');
    }
    expect(val.hallucinatedStars).toEqual([]);
    expect(val.missingSections).toEqual([]);
  });

  it('Case 3 — Cung Phu Thê (Chính tinh Hãm địa + Sát tinh + phân nhánh độc thân vs đã có đôi)', () => {
    const ptCtx = analytics.palaceContext.phu_the;
    expect(ptCtx.majorStars.some((m) => m.brightness === 'H')).toBe(true);

    const md = buildDeepPalaceFallbackMarkdown(chart, 'phu_the');
    const val = validateZiWeiOutput(md, chart, { mode: 'palace_deep', palaceKey: 'phu_the' });

    expect(md).toContain('Hình tượng, tính cách, nghề nghiệp');
    expect(md).toContain('Cơ duyên gặp gỡ & Diễn biến đời sống hôn nhân');
    expect(md).toContain('Nếu đang độc thân');
    expect(md).toContain('Nếu đã có người yêu hoặc đã lập gia đình');
    expect(val.hallucinatedStars).toEqual([]);
    expect(val.missingSections).toEqual([]);
    for (const re of FORBIDDEN_FINANCE_TECH_BOILERPLATE) {
      expect(md).not.toMatch(re);
    }
    for (const re of GLOBAL_ANTI_TEMPLATE_PATTERNS) {
      expect(md).not.toMatch(re);
    }
  });

  it('Case 4 — Cung Tật Ách & Cung Phụ Mẫu: đúng lĩnh vực sức khỏe / gia đình-văn thư, 0% văn mẫu tài chính-kỹ thuật', () => {
    const tatAchMd = buildDeepPalaceFallbackMarkdown(chart, 'tat_ach');
    const phuMauMd = buildDeepPalaceFallbackMarkdown(chart, 'phu_mau');

    const valTat = validateZiWeiOutput(tatAchMd, chart, { mode: 'palace_deep', palaceKey: 'tat_ach' });
    const valPhu = validateZiWeiOutput(phuMauMd, chart, { mode: 'palace_deep', palaceKey: 'phu_mau' });

    expect(tatAchMd).toContain('dưỡng sinh');
    expect(tatAchMd).toContain('không thay chẩn đoán y khoa');
    expect(phuMauMd).toContain('cha mẹ');
    expect(phuMauMd).toContain('cấp trên');

    for (const md of [tatAchMd, phuMauMd]) {
      for (const re of FORBIDDEN_FINANCE_TECH_BOILERPLATE) {
        expect(md).not.toMatch(re);
      }
      for (const re of GLOBAL_ANTI_TEMPLATE_PATTERNS) {
        expect(md).not.toMatch(re);
      }
      expect(detectForbiddenDebugTokens(md)).toEqual([]);
    }

    expect(valTat.hallucinatedStars).toEqual([]);
    expect(valPhu.hallucinatedStars).toEqual([]);
  });

  it('Case 5 — Bài Tổng hợp Toàn Lá Số: đủ 5 khối liên kết, 6 trục đối cung, Cung đẹp/yếu, Điểm tụ Phi Tinh & An Thân', async () => {
    const overviewRes = await runOfflineSmartRagSynthesis({
      mode: 'chart_overview',
      title: 'Tổng Hợp Toàn Lá Số',
      contextMarkdown: buildChartOverviewContext(chart),
      userRequest: 'Tổng hợp toàn lá số 5 khối.',
      chart,
    });
    const md = overviewRes.content;
    const directMd = buildFullChartSynthesisFallbackMarkdown(chart);

    expect(md).toBe(directMd);
    expect(md).toContain('## 1. Khung Nền Bản Mệnh (Âm Dương · Mệnh – Cục · Mệnh trên Đất)');
    expect(md).toContain('## 2. Chủ Mệnh, Chủ Thân & Cung An Thân');
    expect(md).toContain('## 3. Lai Nhân Cung & Gốc Nghiệp Duyên Tứ Hóa');
    expect(md).toContain('## 4. Cân Lượng (Cân Xương Tính Số Viên Thiên Cang)');
    expect(md).toContain('## 5. Bức Tranh Tuần – Triệt Toàn Bàn');
    expect(md).toContain('## 6. Tổng Hợp Kết Hợp Các Cung, Tam Phương Tứ Chính & Bản Đồ Phi Tinh');
    expect(md).toContain('## 7. Luận Giải Quá Khứ – Hiện Tại – Vị Lai');
    expect(md).toContain('## 8. Định Hướng Tổng Thể & Chiến Lược Ứng Xử');

    // Covers An Thân + all 6 opposite axes + Vitality/Bottleneck hubs
    expect(md).toContain('Thân cư Thiên Di');
    expect(md).toContain('Mệnh – Thiên Di');
    expect(md).toContain('Quan Lộc – Phu Thê');
    expect(md).toContain('Tài Bạch – Phúc Đức');
    expect(md).toContain('Điền Trạch – Tử Tức');
    expect(md).toContain('Phụ Mẫu – Tật Ách');
    expect(md).toContain('Huynh Đệ – Nô Bộc');
    expect(md).toContain('Điểm tụ Lộc / Khoa');
    expect(md).toContain('Điểm nghẽn Hóa Kỵ');

    for (const re of GLOBAL_ANTI_TEMPLATE_PATTERNS) {
      expect(md).not.toMatch(re);
    }
    expect(detectForbiddenDebugTokens(md)).toEqual([]);
  });

  it('Global Sweep — ALL 12 Palaces pass strict allowlist, zero (), zero snake_case, distinct Step 6 advice & single Vercel serverless function', () => {
    const block4Signatures = new Set<string>();

    for (const pk of ALL_TWELVE_PALACES) {
      const md = buildDeepPalaceFallbackMarkdown(chart, pk);
      const val = validateZiWeiOutput(md, chart, { mode: 'palace_deep', palaceKey: pk });

      expect(val.hallucinatedStars, `Hallucinated star on ${pk}`).toEqual([]);
      expect(val.hallucinatedDoubleStars, `Hallucinated double star on ${pk}`).toEqual([]);
      expect(val.missingSections, `Missing section on ${pk}`).toEqual([]);
      expect(val.hypotheticalHedgingMatches, `Hypothetical hedging on ${pk}`).toEqual([]);
      expect(detectForbiddenDebugTokens(md), `Debug leak on ${pk}`).toEqual([]);

      for (const re of GLOBAL_ANTI_TEMPLATE_PATTERNS) {
        expect(md, `Anti-template violation on ${pk}`).not.toMatch(re);
      }
      if (pk !== 'tai_bach') {
        for (const re of FORBIDDEN_FINANCE_TECH_BOILERPLATE) {
          expect(md, `Off-domain finance/tech boilerplate on ${pk}`).not.toMatch(re);
        }
      }

      // Context builder also injects domainLens & 4-region scope cleanly
      const ctxStr = buildPalaceDeepContext(chart, pk);
      expect(ctxStr).toContain('PHÂN VÙNG PHẠM VI SAO BẤT BIẾN');
      expect(ctxStr).toContain('Lăng kính đời thực');

      // Ensure Step 6 mitigation advice is genuinely unique per palace (zero shared boilerplate)
      const p6Match = md.match(/## 6\. Cách ứng xử, Chế hóa & Hành động Thực tế[\s\S]*$/);
      expect(p6Match, `Step 6 missing on ${pk}`).not.toBeNull();
      block4Signatures.add(p6Match![0].trim());
    }

    // All 12 palaces must produce 12 distinct Step 6 mitigation sections!
    expect(block4Signatures.size).toBe(12);

    // Confirm strictly 1 top-level serverless entrypoint in api/
    const apiDir = resolve(process.cwd(), 'api');
    const entrypoints = readdirSync(apiDir, { withFileTypes: true })
      .filter((d) => d.isFile() && /\.(ts|js|mjs|cjs)$/.test(d.name) && !d.name.startsWith('_'))
      .map((d) => d.name);
    expect(entrypoints).toEqual(['index.ts']);
  });
});


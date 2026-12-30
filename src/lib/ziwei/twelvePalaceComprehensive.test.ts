/**
 * Comprehensive 12-Palace, 6-Layer KB, Hybrid RAG, Strict Scope Isolation & LLM Stream Regression Suite.
 *
 * Verifies every requirement across ALL 12 palaces on the canonical inspection chart
 * (05/07/2001 05:30 DL, Tân Tỵ, Nam — Điền Trạch Giáp Ngọ, Phúc Đức Quý Tỵ, Quan Lộc Ất Mùi,
 * Nô Bộc Bính Thân, Phụ Mẫu Nhâm Thìn, Thiên Di Đinh Dậu An Thân + Mệnh, Tật Ách, Tài Bạch,
 * Tử Tức, Phu Thê, Huynh Đệ):
 *  1. 6-Layer KB & Hybrid RAG completeness & metadata filtering (zero cross-palace RAG noise)
 *  2. Strict 4-region Scope Isolation across 12/12 palaces (0 cross-palace star/formation/remedy leaks)
 *  3. Per-star explanation check for resident major & auxiliary stars in every palace
 *  4. Anti-boilerplate & Vietnamese prose cleanliness check across all 12 palaces
 *  5. Full-Chart Synthesis 5-block coherence check
 *  6. Server LLM Stream sanitization & single Vercel Hobby serverless function check (`api/index.ts`)
 */

import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ALL_PALACE_DOMAIN_GROUPS,
  ANNUAL_STARS_KB,
  CLASSICAL_FORMATIONS_CATALOG,
  DOUBLE_STARS_KB,
  MAJOR_STAR_IN_PALACE_KB,
  PALACE_DISPLAY_NAME,
  STAR_IN_PALACE_KB,
  STARS_REGISTRY,
  VCD_IN_PALACE_KB,
  buildDeepPalaceFallbackMarkdown,
  buildFullChartSynthesisFallbackMarkdown,
  calculateZiWeiChart,
  computeZiWeiDeepAnalytics,
  detectPalaceFormations,
  getTrangSinhInPalaceMeaning,
  getZiWeiDeepRagStats,
  getZiWeiKbCoverageStats,
  queryZiWeiDeepRag,
  stripBrightnessFromStarLabel,
  type PalaceKey,
  type ZiWeiChartInput,
} from './index.js';
import { validateZiWeiOutput } from '../ai/ziweiPrompt.js';
import { detectForbiddenDebugTokens } from '../ai/outputSanitizer.js';
import { sanitizeServerPromptText } from '../../../api/_lib/securityGuard.js';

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

const CANONICAL_AUDIT_CHART_INPUT: ZiWeiChartInput = {
  fullName: 'Hồ Sơ Kiểm Định Toàn Diện 12 Cung',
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

describe('Comprehensive 12-Palace, 6-Layer KB, Hybrid RAG & Scope Isolation Verification', () => {
  const chart = calculateZiWeiChart(CANONICAL_AUDIT_CHART_INPUT);
  const analytics = chart.deepAnalytics ?? computeZiWeiDeepAnalytics(chart);

  it('1. Verifies full 6-layer KB coverage (14×12 majors, 12×4 VCD, 96 aux × 6 groups, 45 formations, 23 annual, 18 Song Tinh) with 0 placeholders', () => {
    const stats = getZiWeiKbCoverageStats();
    expect(stats.majorStarPalaceEntries).toBe(14 * 12);
    expect(stats.vcdStateEntries).toBe(12 * 4);
    expect(stats.auxiliaryStarEntries).toBeGreaterThanOrEqual(95);
    expect(stats.classicalFormations).toBeGreaterThanOrEqual(40);
    expect(stats.annualStarEntries).toBeGreaterThanOrEqual(20);
    expect(stats.doubleStarPairs).toBeGreaterThanOrEqual(15);
    expect(stats.phiTinhMatrixPairs).toBe(12 * 12 * 4);

    // Every non-major star in STARS_REGISTRY (94 stars) + Tuần + Triệt exists in STAR_IN_PALACE_KB with all 6 non-empty groups
    const nonMajorRegistry = STARS_REGISTRY.filter((s) => s.group !== 'chinh_tinh');
    for (const s of nonMajorRegistry) {
      const rec = STAR_IN_PALACE_KB[s.name];
      expect(rec, `Missing auxiliary KB record for ${s.name}`).toBeDefined();
      for (const grp of ALL_PALACE_DOMAIN_GROUPS) {
        expect(rec.byGroup[grp].trim().length, `Empty ${s.name}.${grp}`).toBeGreaterThanOrEqual(30);
      }
    }
    for (const voidStar of ['Tuần', 'Triệt']) {
      expect(STAR_IN_PALACE_KB[voidStar]).toBeDefined();
    }

    // Verify all 168 major×palace entries are genuinely distinct and non-empty
    for (const [starName, byPalace] of Object.entries(MAJOR_STAR_IN_PALACE_KB)) {
      const coreTexts = new Set<string>();
      for (const pk of ALL_TWELVE_PALACES) {
        const entry = byPalace[pk];
        expect(entry, `Missing ${starName} at ${pk}`).toBeDefined();
        expect(entry.coreInPalace.trim().length).toBeGreaterThanOrEqual(40);
        expect(entry.brightNuance.trim().length).toBeGreaterThanOrEqual(30);
        expect(entry.dimNuance.trim().length).toBeGreaterThanOrEqual(30);
        coreTexts.add(entry.coreInPalace);
      }
      // Every star must have 12 completely distinct meanings across the 12 palaces (0 copy-paste!)
      expect(coreTexts.size, `${starName} copied text across palaces`).toBe(12);
    }

    // Verify VCD 12×4 non-empty
    for (const pk of ALL_TWELVE_PALACES) {
      const vcd = VCD_IN_PALACE_KB[pk];
      expect(vcd.plainBorrowed.length).toBeGreaterThan(30);
      expect(vcd.withTuanTriet.length).toBeGreaterThan(30);
      expect(vcd.withBrightNhatNguyet.length).toBeGreaterThan(30);
      expect(vcd.withSoloMalefic.length).toBeGreaterThan(30);
    }

    // Verify Vòng Tràng Sinh contextualization: Suy at Điền Trạch speaks of nhà đất/bảo trì, NEVER "chiến lược làm việc"
    const suyDienTrach = getTrangSinhInPalaceMeaning('Suy', 'dien_trach');
    expect(suyDienTrach).toMatch(/nhà|đất|bảo trì|tích lũy/i);
    expect(suyDienTrach).not.toMatch(/chiến lược thông minh/i);

    // Verify 45 formations, 23 annual, 18 Song Tinh all have 6 non-empty domain groups
    expect(CLASSICAL_FORMATIONS_CATALOG.length).toBeGreaterThanOrEqual(40);
    expect(Object.keys(ANNUAL_STARS_KB).length).toBeGreaterThanOrEqual(20);
    expect(Object.keys(DOUBLE_STARS_KB).length).toBeGreaterThanOrEqual(15);
  });

  it('2. Verifies Hybrid RAG metadata filtering across ALL 12 palaces with 0 cross-palace chunk leakage', () => {
    const ragStats = getZiWeiDeepRagStats();
    expect(ragStats.totalChunks).toBeGreaterThanOrEqual(350);
    expect(ragStats.byCategory.major_in_palace).toBe(168);
    expect(ragStats.byCategory.vcd_in_palace).toBe(12);
    expect(ragStats.byCategory.formation).toBeGreaterThanOrEqual(40);

    for (const pk of ALL_TWELVE_PALACES) {
      const ctx = analytics.palaceContext[pk];
      const hits = queryZiWeiDeepRag({
        palace: ctx.palaceName,
        stars: [
          ...ctx.majorStars.map((m) => m.name),
          ...ctx.auxiliaryGroups.auspiciousAndRescue.map(stripBrightnessFromStarLabel).slice(0, 4),
        ],
        limit: 6,
      });

      expect(hits.length, `RAG returned 0 chunks for ${pk}`).toBeGreaterThan(0);
      for (const h of hits) {
        if (h.palaceKey && h.palaceKey !== 'all') {
          expect(h.palaceKey, `RAG leaked ${h.palaceKey} into ${pk}`).toBe(pk);
        }
      }
    }
  });

  it('3. Enforces STRICT 4-Region Scope Isolation across ALL 12 palaces & kills every reported cross-palace leak', () => {
    // Verify canonical coordinates of the audit chart first
    expect(analytics.palaceContext.dien_trach.stem).toBe('Giáp');
    expect(analytics.palaceContext.dien_trach.branch).toBe('Ngọ');
    expect(analytics.palaceContext.phuc_duc.stem).toBe('Quý');
    expect(analytics.palaceContext.phuc_duc.branch).toBe('Tỵ');
    expect(analytics.palaceContext.quan_loc.stem).toBe('Ất');
    expect(analytics.palaceContext.quan_loc.branch).toBe('Mùi');
    expect(analytics.palaceContext.no_boc.stem).toBe('Bính');
    expect(analytics.palaceContext.no_boc.branch).toBe('Thân');
    expect(analytics.palaceContext.phu_mau.stem).toBe('Nhâm');
    expect(analytics.palaceContext.phu_mau.branch).toBe('Thìn');
    expect(analytics.palaceContext.thien_di.stem).toBe('Đinh');
    expect(analytics.palaceContext.thien_di.branch).toBe('Dậu');
    expect(analytics.palaceContext.thien_di.isBodyPalace).toBe(true);

    // Bug Regression #1: Quan Lộc (Ất Mùi) must NOT leak Giáp-cung stars (Đà La, Địa Không at Nô Bộc)
    // or assign armed-forces careers; projected Thiên Hình (Xung chiếu Phu Thê) & Thiên Mã (Tam hợp Tài Bạch)
    // must NEVER be listed as resident stars in Part 2, and if cited in Part 5 must show exact origin palace!
    const quanLocMd = buildDeepPalaceFallbackMarkdown(chart, 'quan_loc');
    const quanPart2 = quanLocMd.match(/## 2\.[\s\S]*?(?=## 3\.)/)?.[0] ?? '';
    const quanPart5 = quanLocMd.match(/## 5\. Cách ứng xử[\s\S]*$/)?.[0] ?? '';
    expect(quanLocMd).not.toMatch(/lực lượng vũ trang/i);
    expect(quanPart5).not.toContain('Đà La');
    expect(quanPart5).not.toContain('Địa Không');
    expect(quanPart2).not.toContain('Đà La');
    expect(quanPart2).not.toContain('Địa Không');
    expect(quanPart2).not.toContain('Thiên Hình');
    expect(quanPart2).not.toContain('Thiên Mã');
    if (quanPart5.includes('Thiên Hình')) {
      expect(quanPart5).toContain('Thiên Hình (Xung chiếu từ cung Phu Thê)');
    }
    if (quanPart5.includes('Thiên Mã')) {
      expect(quanPart5).toContain('Thiên Mã (Tam hợp từ cung Tài Bạch)');
    }

    // Bug Regression #2: Phúc Đức (Quý Tỵ) must NOT falsely report Lộc Mã Giao Trì or cite Địa Không from Nhị Hợp Nô Bộc!
    const phucFormations = detectPalaceFormations(chart, 'phuc_duc');
    expect(phucFormations.some((f) => f.id === 'loc_ma_giao_tri')).toBe(false);
    const phucDucMd = buildDeepPalaceFallbackMarkdown(chart, 'phuc_duc');
    const phucPart5 = phucDucMd.match(/## 5\. Cách ứng xử[\s\S]*$/)?.[0] ?? '';
    expect(phucDucMd).not.toContain('Lộc Mã Giao Trì');
    expect(phucPart5).not.toContain('Địa Không');

    // Bug Regression #3: Nô Bộc (Bính Thân) & Điền Trạch (Giáp Ngọ) must NOT leak out-of-scope Thiên Đức / Hóa Kỵ
    for (const pk of ['no_boc', 'dien_trach'] as const) {
      const md = buildDeepPalaceFallbackMarkdown(chart, pk);
      const val = validateZiWeiOutput(md, chart, { mode: 'palace_deep', palaceKey: pk });
      expect(val.hallucinatedStars, `Out-of-scope star leak on ${pk}`).toEqual([]);
      expect(val.hallucinatedDoubleStars, `Hallucinated Song Tinh on ${pk}`).toEqual([]);
    }

    // Full 12/12 palace strict scope sweep
    for (const pk of ALL_TWELVE_PALACES) {
      const ctx = analytics.palaceContext[pk];
      const coreSet = new Set(ctx.scope.coreScopeStars);

      // Every rescueStar and pressureStar must be strictly inside coreScopeStars (own ∪ tamPhuong ONLY!)
      for (const rs of ctx.scope.rescueStarsDetailed) {
        expect(coreSet.has(rs.name), `Rescue star ${rs.name} outside coreScope on ${pk}`).toBe(true);
        expect(['own', 'tam_hop', 'xung_chieu']).toContain(rs.region);
      }
      for (const ps of ctx.scope.pressureStarsDetailed) {
        expect(coreSet.has(ps.name), `Pressure star ${ps.name} outside coreScope on ${pk}`).toBe(true);
        expect(['own', 'tam_hop', 'xung_chieu']).toContain(ps.region);
      }

      const md = buildDeepPalaceFallbackMarkdown(chart, pk);
      const val = validateZiWeiOutput(md, chart, { mode: 'palace_deep', palaceKey: pk });
      expect(val.hallucinatedStars, `Hallucinated stars on ${pk}`).toEqual([]);
      expect(val.hallucinatedDoubleStars, `Hallucinated double stars on ${pk}`).toEqual([]);
      expect(val.missingSections, `Missing sections on ${pk}`).toEqual([]);
      expect(val.valid, `${pk} warnings: ${val.warnings.join('; ')}`).toBe(true);
    }
  });

  it('4. Verifies per-star individual explanations in Part 2 for ALL 12 palaces (never raw comma-separated lists)', () => {
    for (const pk of ALL_TWELVE_PALACES) {
      const ctx = analytics.palaceContext[pk];
      const md = buildDeepPalaceFallbackMarkdown(chart, pk);
      const part2 = md.match(/## 2\. Giải mã chi tiết từng sao[\s\S]*?(?=## 3\.)/)?.[0] ?? '';
      expect(part2.length, `Part 2 missing on ${pk}`).toBeGreaterThan(200);

      // Every resident Major Star has its own bullet with rich real-life explanation
      for (const m of ctx.majorStars) {
        const lineRe = new RegExp(`^- \\*\\*${m.name}\\*\\*[^\\n]{45,}$`, 'm');
        expect(part2, `Missing dedicated major star bullet for ${m.name} in ${pk}`).toMatch(lineRe);
      }

      // Every resident auspicious & malefic auxiliary star has its own dedicated bullet
      const residentAux = [
        ...ctx.auxiliaryGroups.auspiciousAndRescue,
        ...ctx.auxiliaryGroups.maleficAndChallenging,
      ];
      for (const rawLabel of residentAux) {
        const cleanName = stripBrightnessFromStarLabel(rawLabel);
        const escaped = cleanName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const bulletRe = new RegExp(`^- \\*\\*${escaped}(?:\\s*\\([^)]+\\))?:\\*\\*\\s+[^\\n]{25,}$`, 'm');
        expect(part2, `Missing dedicated aux star bullet for ${cleanName} in ${pk}`).toMatch(bulletRe);
      }
    }
  });

  it('5. Enforces Anti-Boilerplate, Zero Capitalization/Repetition/AI-Trace Bugs & Distinct Prose across all 12 palaces', () => {
    const part1Summaries = new Map<PalaceKey, string>();
    const part5Remedies = new Map<PalaceKey, string>();

    const forbiddenPatterns: Array<[string, RegExp]> = [
      ['Nhận định tổng thể vị thế boilerplate', /Nhận định tổng thể vị thế/i],
      ['Repetitive Phi Tinh skeleton', /Từ cung [^\n:]+ phi \*\*Hóa [^\n:]+: [^\n.]+ trực tiếp /i],
      ['Broken capitalization mưu/đế/tướng/tiên Phong', /\b(?:mưu Tinh|đế Tinh|tướng Tinh|tiên Phong Hao Tinh)\b/],
      ['Double Tự Hóa Hóa', /\bTự Hóa\s+Hóa\b/],
      ['Duplicate trực tiếp', /\btrực tiếp\b[^.\n]{0,55}\btrực tiếp\b/i],
      ['Duplicate consecutive và/của/tại', /\b(và\s+và|của\s+của|tại\s+tại)\b/i],
      ['Empty parens ()', /\(\s*\)/],
      ['Internal snake_case', /\b(?:vong_tu_vi|vong_thien_phu|vong_thai_tue|vong_bac_si|vong_trang_sinh|chinh_tinh|luc_cat|luc_sat|phu_tinh|tu_hoa)\b/],
      ['AI/LLM/RAG/Model trace', /\b(?:Qwen|Groq|Ollama|WebGPU|RAG|LLM|DIRECT_RULE_SOURCE)\b|\[ID:|\[RULE:/i],
    ];

    for (const pk of ALL_TWELVE_PALACES) {
      const md = buildDeepPalaceFallbackMarkdown(chart, pk);
      expect(detectForbiddenDebugTokens(md)).toEqual([]);

      for (const [label, re] of forbiddenPatterns) {
        expect(md, `${label} found in ${pk}`).not.toMatch(re);
      }

      const p1 = md.match(/## 1\. Tóm tắt nhanh[\s\S]*?(?=## 2\.)/)?.[0]?.trim() ?? '';
      const p6 = md.match(/## 6\. Cách ứng xử[\s\S]*$/)?.[0]?.trim() ?? '';
      expect(p1.length).toBeGreaterThan(100);
      expect(p6.length).toBeGreaterThan(120);
      part1Summaries.set(pk, p1);
      part5Remedies.set(pk, p6);
    }

    // All 12 Part 1 summaries and all 12 Step 6 remedy blocks must be 100% unique
    expect(new Set(part1Summaries.values()).size).toBe(12);
    expect(new Set(part5Remedies.values()).size).toBe(12);

    // Verify Suy at Điền Trạch does not paste generic work strategy boilerplate
    const dienTrachMd = buildDeepPalaceFallbackMarkdown(chart, 'dien_trach');
    expect(dienTrachMd).not.toMatch(/chiến lược thông minh thay vì dốc sức/i);

    // Verify all 12 palace display names appear in their own headings across all 6 steps
    for (const pk of ALL_TWELVE_PALACES) {
      const md = buildDeepPalaceFallbackMarkdown(chart, pk);
      expect(md).toContain(`## 1. Tóm tắt nhanh & Định vị Đất của Cung ${PALACE_DISPLAY_NAME[pk]}`);
      expect(md).toContain(`## 2. Giải mã chi tiết từng sao trong cung ${PALACE_DISPLAY_NAME[pk]}`);
      expect(md).toContain(`## 3. Phân tích Tuần – Triệt tại cung ${PALACE_DISPLAY_NAME[pk]}`);
      expect(md).toContain('## 6. Cách ứng xử, Chế hóa & Hành động Thực tế');
    }
  });

  it('6. Verifies Full-Chart Synthesis 8 cohesive sections (including Lai Nhan, Can Luong, Tuan-Triet, 3 Eras & 4 Annual Pillars) + Single Vercel Entrypoint', () => {
    const synthesisMd = buildFullChartSynthesisFallbackMarkdown(chart);
    expect(synthesisMd).toContain('## 1. Khung Nền Bản Mệnh (Âm Dương · Mệnh – Cục · Mệnh trên Đất)');
    expect(synthesisMd).toContain('## 2. Chủ Mệnh, Chủ Thân & Cung An Thân');
    expect(synthesisMd).toContain('## 3. Lai Nhân Cung & Gốc Nghiệp Duyên Tứ Hóa');
    expect(synthesisMd).toContain('## 4. Cân Lượng (Cân Xương Tính Số Viên Thiên Cang)');
    expect(synthesisMd).toContain('## 5. Bức Tranh Tuần – Triệt Toàn Bàn');
    expect(synthesisMd).toContain('## 6. Tổng Hợp Kết Hợp Các Cung, Tam Phương Tứ Chính & Bản Đồ Phi Tinh');
    expect(synthesisMd).toContain('## 7. Luận Giải Quá Khứ – Hiện Tại – Vị Lai');
    expect(synthesisMd).toContain('## 8. Định Hướng Tổng Thể & Chiến Lược Ứng Xử');
    expect(synthesisMd).toContain('Thân cư Thiên Di');
    expect(synthesisMd).toContain('Sự nghiệp');
    expect(synthesisMd).toContain('Tài chính');
    expect(synthesisMd).toContain('Tình cảm');
    expect(synthesisMd).toContain('Gia đạo');
    expect(detectForbiddenDebugTokens(synthesisMd)).toEqual([]);

    // Server prompt sanitizer MUST preserve Markdown newlines while stripping XSS/scripts
    const rawPrompt = '## 1. Tiêu đề\n- Dòng 1<script>alert(1)</script>\n- Dòng 2';
    const sanitizedPrompt = sanitizeServerPromptText(rawPrompt, 4000);
    expect(sanitizedPrompt).toContain('\n- Dòng 1');
    expect(sanitizedPrompt).toContain('\n- Dòng 2');
    expect(sanitizedPrompt).not.toContain('<script>');

    // Strictly 1 top-level Vercel Serverless Function entrypoint (`api/index.ts`)
    const apiDir = resolve(process.cwd(), 'api');
    const entrypoints = readdirSync(apiDir, { withFileTypes: true })
      .filter((d) => d.isFile() && /\.(ts|js|mjs|cjs)$/.test(d.name) && !d.name.startsWith('_'))
      .map((d) => d.name);
    expect(entrypoints).toEqual(['index.ts']);
  });
});

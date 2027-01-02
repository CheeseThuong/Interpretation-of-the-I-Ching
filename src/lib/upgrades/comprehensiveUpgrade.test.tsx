import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import interpretationHandler from '../../../api/_lib/handlers/interpretationStream';
import {
  DAILY_QUOTES,
  getDailyQuoteForDate,
  getRandomQuoteExcept,
} from '@/data/dailyQuotes';
import { getUpcomingCalendarEvents } from '@/lib/electional/upcomingEventsEngine';
import {
  evaluateHaircutDay,
  getTopHaircutDaysInNext30Days,
} from '@/lib/electional/haircutCalendarEngine';
import { ZEN_AMBIENCE_LIST, zenAudioManager } from '@/lib/audio/zenAudioManager';
import { BRANCHES } from '@/lib/calendar';
import {
  VERIFICATION_CHECKLIST,
  ZIWEI_EIGHT_STEP_RAG_CHUNKS,
  ZIWEI_PLAIN_LANGUAGE_GLOSSARY,
  ZiWeiEightStepBundleSchemaV1,
  buildAdjacentHourCharts,
  calculateZiWeiChart,
  scoreChartAgainstVerification,
  validateEightStepOutput,
  type ZiWeiChartInput,
} from '@/lib/ziwei';
import { AudioProvider } from '@/contexts/AudioContext';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { DailyQuoteCard } from '@/components/tools/DailyQuoteCard';
import { UpcomingEventsCard } from '@/components/tools/UpcomingEventsCard';
import { HaircutCalendarView } from '@/components/tools/HaircutCalendarView';
import { EightStepInterpretationView } from '@/components/ziwei/EightStepInterpretationView';
import {
  RoyalCornerFiligree,
  RoyalPageBackdropWatermark,
  ThienBanMandalaWatermark,
} from '@/components/ui/RoyalWatermarks';
import { buildZiWeiChartSvg } from '@/utils/export/exportZiWeiPng';

function createMockReq(options: {
  method: string;
  ip: string;
  body?: unknown;
  headers?: Record<string, string>;
}) {
  const payload = options.body !== undefined ? JSON.stringify(options.body) : '';
  const stream = Readable.from(payload ? [Buffer.from(payload, 'utf8')] : []);
  return Object.assign(stream, {
    method: options.method,
    url: '/api/interpretation/stream',
    headers: {
      'content-type': 'application/json',
      'x-forwarded-for': options.ip,
      ...(options.headers ?? {}),
    },
    socket: { remoteAddress: options.ip },
  });
}

function createMockRes() {
  const headers: Record<string, string | string[]> = {};
  let rawBody = '';
  const res = {
    statusCode: 200,
    headersSent: false,
    writableEnded: false,
    setHeader(name: string, value: string | string[]) {
      headers[name.toLowerCase()] = value;
      return res;
    },
    getHeader(name: string) {
      return headers[name.toLowerCase()];
    },
    writeHead(code: number, hdrs?: Record<string, string | string[]>) {
      res.statusCode = code;
      if (hdrs) {
        for (const [k, v] of Object.entries(hdrs)) headers[k.toLowerCase()] = v;
      }
      res.headersSent = true;
      return res;
    },
    write(chunk: unknown) {
      rawBody += String(chunk);
      return true;
    },
    end(chunk?: unknown) {
      if (chunk !== undefined) rawBody += String(chunk);
      res.writableEnded = true;
      return res;
    },
    get _headers() {
      return headers;
    },
    get _rawBody() {
      return rawBody;
    },
    get _json() {
      try {
        return JSON.parse(rawBody) as Record<string, unknown>;
      } catch {
        return {};
      }
    },
  };
  return res;
}

const SAMPLE_INPUT: ZiWeiChartInput = {
  fullName: 'Kiểm Thử Học Thuật',
  gender: 'male',
  calendarType: 'solar',
  year: 1995,
  month: 8,
  day: 15,
  hour: 10,
  minute: 0,
  timeStandard: 'local_clock',
  targetYear: 2026,
};

describe('1. Multi-Device Server Interpretation Proxy (/api/interpretation/stream)', () => {
  it('rejects GET with 405 and strict no-store cache headers', async () => {
    const req = createMockReq({ method: 'GET', ip: '198.51.100.11' });
    const res = createMockRes();
    await interpretationHandler(req as never, res as never);
    expect(res.statusCode).toBe(405);
    expect(String(res._headers['cache-control'])).toContain('no-store');
    expect(String(res._headers['cdn-cache-control'])).toContain('no-store');
  });

  it('rejects empty userPrompt with 400', async () => {
    const req = createMockReq({
      method: 'POST',
      ip: '198.51.100.12',
      body: { userPrompt: '   ' },
    });
    const res = createMockRes();
    await interpretationHandler(req as never, res as never);
    expect(res.statusCode).toBe(400);
  });

  it('rejects oversized payload (>128KB) with 413', async () => {
    const req = createMockReq({
      method: 'POST',
      ip: '198.51.100.13',
      headers: { 'content-length': String(140 * 1024) },
      body: { userPrompt: 'a'.repeat(140 * 1024) },
    });
    const res = createMockRes();
    await interpretationHandler(req as never, res as never);
    expect(res.statusCode).toBe(413);
  });

  it('gracefully returns HTTP 200 deterministic_fallback (never 500) when no upstream key configured', async () => {
    const prevEnv = {
      GROQ: process.env.GROQ_API_KEY,
      QWEN: process.env.QWEN_API_KEY,
      DASHSCOPE: process.env.DASHSCOPE_API_KEY,
      OPENROUTER: process.env.OPENROUTER_API_KEY,
      CUSTOM_URL: process.env.AI_API_BASE_URL,
      CUSTOM_KEY: process.env.AI_API_KEY,
      LOCAL: process.env.ENABLE_LOCAL_OLLAMA,
    };
    delete process.env.GROQ_API_KEY;
    delete process.env.QWEN_API_KEY;
    delete process.env.DASHSCOPE_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.AI_API_BASE_URL;
    delete process.env.AI_API_KEY;
    delete process.env.ENABLE_LOCAL_OLLAMA;

    try {
      const req = createMockReq({
        method: 'POST',
        ip: '198.51.100.14',
        body: {
          mode: 'chart_overview',
          userPrompt: 'Hãy luận tổng quan lá số.',
          systemPrompt: 'Vai trò học giả Tử Vi.',
        },
      });
      const res = createMockRes();
      await interpretationHandler(req as never, res as never);
      expect(res.statusCode).toBe(200);
      expect(res._json.ok).toBe(true);
      expect(res._json.mode).toBe('deterministic_fallback');
    } finally {
      if (prevEnv.GROQ !== undefined) process.env.GROQ_API_KEY = prevEnv.GROQ;
      if (prevEnv.QWEN !== undefined) process.env.QWEN_API_KEY = prevEnv.QWEN;
      if (prevEnv.DASHSCOPE !== undefined) process.env.DASHSCOPE_API_KEY = prevEnv.DASHSCOPE;
      if (prevEnv.OPENROUTER !== undefined) process.env.OPENROUTER_API_KEY = prevEnv.OPENROUTER;
      if (prevEnv.CUSTOM_URL !== undefined) process.env.AI_API_BASE_URL = prevEnv.CUSTOM_URL;
      if (prevEnv.CUSTOM_KEY !== undefined) process.env.AI_API_KEY = prevEnv.CUSTOM_KEY;
      if (prevEnv.LOCAL !== undefined) process.env.ENABLE_LOCAL_OLLAMA = prevEnv.LOCAL;
    }
  });
});

describe('2. Daily Quotes (Thơ, Ca dao, Kinh kệ)', () => {
  it('contains >= 72 structured entries covering all 3 categories', () => {
    expect(DAILY_QUOTES.length).toBeGreaterThanOrEqual(72);
    const categories = new Set(DAILY_QUOTES.map((q) => q.category));
    expect(categories.has('thi_ca')).toBe(true);
    expect(categories.has('ca_dao')).toBe(true);
    expect(categories.has('kinh_ke')).toBe(true);
    for (const q of DAILY_QUOTES) {
      expect(q.id.length).toBeGreaterThan(2);
      expect(q.content.trim().length).toBeGreaterThan(8);
      expect(q.source.trim().length).toBeGreaterThan(2);
      expect(q.reflection.trim().length).toBeGreaterThan(10);
    }
  });

  it('selects deterministically for the same Vietnam date and detects Lunar occasions', () => {
    const fixedDate = new Date('2026-08-27T05:00:00Z'); // 15/7/2026 ÂL (Vu Lan)
    const a = getDailyQuoteForDate(fixedDate);
    const b = getDailyQuoteForDate(fixedDate);
    expect(a.quote.id).toBe(b.quote.id);
    expect(a.dateKey).toBe('2026-08-27');
    expect(a.occasionLabel).toContain('Vu Lan');
    const alt = getRandomQuoteExcept(a.quote.id);
    expect(alt.id).not.toBe(a.quote.id);
  });
});

describe('3. Background Audio Singleton & Autoplay Safety', () => {
  it('exposes 4 curated Buddhist Zen meditation tracks and starts safely inactive without Autoplay error', () => {
    expect(ZEN_AMBIENCE_LIST).toHaveLength(4);
    expect(ZEN_AMBIENCE_LIST.map((t) => t.id)).toEqual([
      'chuong_chua',
      'chuong_xoay',
      'hoi_tho_hoa_sen',
      'co_cam_thien',
    ]);
    const state = zenAudioManager.getState();
    expect(state.isPlaying).toBe(false);
    expect(state.pendingResume).toBe(false);
  });
});

describe('4. Upcoming Calendar Events (Vietnam Holidays + Buddhist Calendar)', () => {
  it('bridges Dec -> Jan year rollover and captures Tết Dương Lịch & Tết Nguyên Đán', () => {
    const events = getUpcomingCalendarEvents({
      fromDate: new Date('2026-12-20T03:00:00Z'),
      windowDays: 60,
      filter: 'all',
    });
    expect(events.length).toBeGreaterThan(5);
    const titles = events.map((e) => e.title);
    expect(titles.some((t) => t.includes('Tết Dương Lịch'))).toBe(true);
    expect(titles.some((t) => t.includes('Tết Nguyên Đán'))).toBe(true);
    expect(events.some((e) => e.group === 'buddhist')).toBe(true);
    expect(events.some((e) => e.group === 'holiday')).toBe(true);
  });

  it('covers all major Buddhist Vía days (Phật Đản, Vu Lan, Quán Thế Âm, A Di Đà, Thành Đạo) and Thập Trai across a year', () => {
    const allYear = [
      ...getUpcomingCalendarEvents({
        fromDate: new Date('2026-02-01T03:00:00Z'),
        windowDays: 180,
        filter: 'buddhist',
      }),
      ...getUpcomingCalendarEvents({
        fromDate: new Date('2026-08-01T03:00:00Z'),
        windowDays: 180,
        filter: 'buddhist',
      }),
    ];
    const titles = allYear.map((e) => e.title);
    expect(titles.some((t) => t.includes('Phật Đản'))).toBe(true);
    expect(titles.some((t) => t.includes('Vu Lan'))).toBe(true);
    expect(titles.some((t) => t.includes('Quán Thế Âm Đản Sanh'))).toBe(true);
    expect(titles.some((t) => t.includes('Quán Thế Âm Thành Đạo'))).toBe(true);
    expect(titles.some((t) => t.includes('Quán Thế Âm Xuất Gia'))).toBe(true);
    expect(titles.some((t) => t.includes('A Di Đà'))).toBe(true);
    expect(titles.some((t) => t.includes('Thành Đạo (8/12'))).toBe(true);

    const thapTrai = getUpcomingCalendarEvents({
      fromDate: new Date('2026-06-01T03:00:00Z'),
      windowDays: 30,
      filter: 'fasting',
      fastingMode: 'thap_trai',
    });
    expect(thapTrai.length).toBeGreaterThanOrEqual(8);
  });

  it('toggles optional Lục Trai & Thập Trai fasting days cleanly', () => {
    const base = getUpcomingCalendarEvents({
      fromDate: new Date('2026-06-01T03:00:00Z'),
      windowDays: 30,
      filter: 'all',
      fastingMode: 'none',
    });
    const withLucTrai = getUpcomingCalendarEvents({
      fromDate: new Date('2026-06-01T03:00:00Z'),
      windowDays: 30,
      filter: 'all',
      fastingMode: 'luc_trai',
    });
    expect(withLucTrai.length).toBeGreaterThan(base.length);
    expect(withLucTrai.some((e) => e.group === 'fasting')).toBe(true);
  });
});

describe('5. Haircut Auspicious Day Calendar (0–100% Deterministic)', () => {
  it('produces deterministic 0-100% scores with 3 transparent weighted criteria', () => {
    const evalA = evaluateHaircutDay({ year: 2026, month: 6, day: 15 });
    const evalB = evaluateHaircutDay({ year: 2026, month: 6, day: 15 });
    expect(evalA.totalScore).toBe(evalB.totalScore);
    expect(evalA.totalScore).toBeGreaterThanOrEqual(0);
    expect(evalA.totalScore).toBeLessThanOrEqual(100);
    expect(evalA.breakdown).toHaveLength(3);
    const totalMax = evalA.breakdown.reduce((acc, b) => acc + b.maxScore, 0);
    expect(totalMax).toBe(100);
    expect(evalA.bestHours.length).toBeGreaterThan(0);
  });

  it('applies birth-year Lục Xung penalty when owner year clashes with day branch', () => {
    const base = evaluateHaircutDay({ year: 2026, month: 6, day: 15 });
    const dayBranch = base.dayCanChi.split(' ')[1];
    const dayBranchIdx = BRANCHES.indexOf(dayBranch as (typeof BRANCHES)[number]);
    expect(dayBranchIdx).toBeGreaterThanOrEqual(0);
    const clashingBranchIdx = (dayBranchIdx + 6) % 12;
    const clashingYear = 1996 + ((clashingBranchIdx - ((1996 - 4) % 12) + 12) % 12);
    const withClash = evaluateHaircutDay({
      year: 2026,
      month: 6,
      day: 15,
      birthYear: clashingYear,
    });
    expect(withClash.totalScore).toBeLessThan(base.totalScore);
    expect(withClash.ageNote).toContain('Lục Xung');
  });

  it('enforces 45/25/30 weight caps, Nguyệt Kỵ/Tam Nương penalties, and breakdown sum invariant across 30 days', () => {
    const startUtc = Date.UTC(2026, 5, 1);
    let sawNguyetKy = false;
    let sawTamNuong = false;
    let sawMung1 = false;
    let sawRam = false;

    for (let offset = 0; offset < 30; offset++) {
      const dt = new Date(startUtc + offset * 86_400_000);
      const ev = evaluateHaircutDay({
        year: dt.getUTCFullYear(),
        month: dt.getUTCMonth() + 1,
        day: dt.getUTCDate(),
      });
      const sum = ev.breakdown.reduce((acc, b) => acc + b.score, 0);
      expect(sum).toBe(ev.totalScore);
      expect(ev.breakdown.map((b) => b.maxScore)).toEqual([45, 25, 30]);
      if ([5, 14, 23].includes(ev.lunarDate.day)) {
        sawNguyetKy = true;
        expect(ev.tabooWarnings.some((w) => w.includes('Nguyệt Kỵ'))).toBe(true);
      }
      if ([3, 7, 13, 18, 22, 27].includes(ev.lunarDate.day)) {
        sawTamNuong = true;
        expect(ev.tabooWarnings.some((w) => w.includes('Tam Nương'))).toBe(true);
      }
      if (ev.lunarDate.day === 1) {
        sawMung1 = true;
        expect(ev.breakdown[0].score).toBeLessThanOrEqual(10);
      }
      if (ev.lunarDate.day === 15) {
        sawRam = true;
        expect(ev.breakdown[0].score).toBeGreaterThanOrEqual(44);
      }
    }
    expect(sawNguyetKy && sawTamNuong && sawMung1 && sawRam).toBe(true);
  });

  it('returns Top 5 highest-scoring haircut days in the next 30 days sorted descending', () => {
    const top5 = getTopHaircutDaysInNext30Days({
      fromDate: new Date('2026-06-01T03:00:00Z'),
      limit: 5,
    });
    expect(top5).toHaveLength(5);
    for (let i = 1; i < top5.length; i++) {
      expect(top5[i - 1].totalScore).toBeGreaterThanOrEqual(top5[i].totalScore);
    }
  });
});

describe('6. 8-Step ZiWei Engine Pre-Computation, RAG & Verification', () => {
  it('pre-computes Steps 0..5 cleanly inside calculateZiWeiChart', () => {
    const chart = calculateZiWeiChart(SAMPLE_INPUT);
    const es = chart.eightStepData;
    expect(es).toBeDefined();
    expect(es!.step0Borderline.isBorderlineHour).toBe(false);
    expect(es!.step1Foundation.menhChuDetail.starName).toBe(chart.menhChu);
    expect(es!.step1Foundation.thanChuDetail.starName).toBe(chart.thanChu);
    expect(es!.step2PalaceStructures).toHaveLength(12);
    expect(es!.step3LifeDomains).toHaveLength(9);
    for (const dom of es!.step3LifeDomains) {
      expect(dom.fourPart.signals.length).toBeGreaterThanOrEqual(2);
      expect(dom.fourPart.practicalTendency.length).toBeGreaterThan(15);
      expect(dom.fourPart.actionAdvice.length).toBeGreaterThan(15);
    }
    expect(es!.step4TuHoaNetwork.birthYearTuHoa).toHaveLength(4);
    expect(es!.step4TuHoaNetwork.palacePhiHoaMatrix).toHaveLength(12);
    expect(es!.step5TemporalStack.monthlyHighlights).toHaveLength(12);
    for (const trig of es!.step5TemporalStack.resonanceTriggers) {
      expect(trig.layerCount).toBeGreaterThanOrEqual(2);
    }
  });

  it('flags borderline hours (23:05 and 08:50) in Step 0 and builds adjacent hour charts across midnight', () => {
    const lateZi = calculateZiWeiChart({ ...SAMPLE_INPUT, hour: 23, minute: 5 });
    expect(lateZi.eightStepData?.step0Borderline.isBorderlineHour).toBe(true);

    const edgeMorning = calculateZiWeiChart({ ...SAMPLE_INPUT, hour: 8, minute: 50 });
    expect(edgeMorning.eightStepData?.step0Borderline.isBorderlineHour).toBe(true);

    const options = buildAdjacentHourCharts({ ...SAMPLE_INPUT, hour: 23, minute: 30 });
    expect(options).toHaveLength(3);
    expect(options[0].slot).toBe('prev');
    expect(options[1].slot).toBe('current');
    expect(options[2].slot).toBe('next');
    expect(options[2].input.day).toBe(16);
    expect(options[2].input.hour).toBe(1);

    const score = scoreChartAgainstVerification(
      options[1].chart,
      VERIFICATION_CHECKLIST.slice(0, 3).map((x) => x.id),
    );
    expect(score.totalChecked).toBe(3);
    expect(score.scorePct).toBeGreaterThanOrEqual(0);
    expect(score.scorePct).toBeLessThanOrEqual(100);
  });

  it('places 105-112 canonical stars, validates 8-step JSON via Zod, and shifts early Tý (23:00-23:59) to next day', () => {
    const dayChart = calculateZiWeiChart({ ...SAMPLE_INPUT, hour: 22, minute: 30 });
    const earlyTyChart = calculateZiWeiChart({ ...SAMPLE_INPUT, hour: 23, minute: 30 });

    expect(dayChart.canonicalJson.audit.starCount).toBeGreaterThanOrEqual(105);
    expect(dayChart.canonicalJson.audit.starCount).toBeLessThanOrEqual(112);
    expect(earlyTyChart.canonicalJson.audit.starCount).toBeGreaterThanOrEqual(105);
    expect(earlyTyChart.canonicalJson.audit.starCount).toBeLessThanOrEqual(112);

    // 23:00-23:59 (giờ Tý sớm) shifts to the next calendar day under Nam Phái rules
    expect(earlyTyChart.pillars.hour.branch).toBe('Tý');
    expect(earlyTyChart.lunarDate.day).toBe(dayChart.lunarDate.day + 1);

    // Zod Single Source of Truth validation on 8-step bundle
    expect(ZiWeiEightStepBundleSchemaV1.safeParse(dayChart.eightStepData).success).toBe(true);
    expect(ZiWeiEightStepBundleSchemaV1.safeParse(earlyTyChart.eightStepData).success).toBe(true);
    expect(dayChart.validationReport.overallStatus).toBe('PASS');

    // Expanded 8-layer RAG corpus covers Steps 0..7 and >=18 glossary entries
    const coveredSteps = new Set(ZIWEI_EIGHT_STEP_RAG_CHUNKS.map((c) => c.step));
    for (let step = 0; step <= 7; step++) {
      expect(coveredSteps.has(step), `missing RAG layer for step ${step}`).toBe(true);
    }
    expect(ZIWEI_EIGHT_STEP_RAG_CHUNKS.length).toBeGreaterThanOrEqual(16);
    expect(ZIWEI_PLAIN_LANGUAGE_GLOSSARY.length).toBeGreaterThanOrEqual(18);
  });

  it('enforces scoped star allowlist & sanitizes fatalistic wording in validateEightStepOutput', () => {
    const chart = calculateZiWeiChart(SAMPLE_INPUT);
    const menh = chart.palaces.find((p) => p.isMenh)!;
    const allowedBranches = new Set([
      menh.branchIdx,
      ...menh.trineBranchIndices,
      menh.oppositeBranchIndex,
      menh.sixHarmonyBranchIndex,
      ...menh.flankingBranchIndices,
    ]);
    const allowedPalaces = chart.palaces.filter((p) => allowedBranches.has(p.branchIdx));
    const allowedNameSet = new Set<string>([chart.menhChu, chart.thanChu]);
    for (const p of allowedPalaces) {
      for (const st of p.stars) allowedNameSet.add(st.name);
      for (const b of p.borrowedMajorStars ?? []) allowedNameSet.add(b.name);
    }
    const outsideStar = chart.palaces
      .filter((p) => !allowedBranches.has(p.branchIdx))
      .flatMap((p) => p.stars)
      .find((s) => s.name.length >= 4 && !allowedNameSet.has(s.name));

    expect(outsideStar).toBeDefined();
    const check = validateEightStepOutput(
      chart,
      `Cung Mệnh có sao ${outsideStar!.name}, chắc chắn sẽ chết và chắc chắn ly hôn, khắc chết chồng.`,
      'menh',
    );
    expect(check.valid).toBe(false);
    expect(check.hallucinatedStars).toContain(outsideStar!.name);
    expect(check.fatalisticMatches.length).toBeGreaterThanOrEqual(3);
    expect(check.sanitizedText).not.toContain('chắc chắn sẽ chết');
    expect(check.sanitizedText).not.toContain('chắc chắn ly hôn');
    expect(check.sanitizedText).not.toContain('khắc chết chồng');
    expect(ZIWEI_PLAIN_LANGUAGE_GLOSSARY.length).toBeGreaterThanOrEqual(10);
    expect(ZIWEI_EIGHT_STEP_RAG_CHUNKS.length).toBeGreaterThanOrEqual(7);
  });
});

describe('7. SSR Clean-Start & Zero AI Trace Rendering', () => {
  it('renders Header, Footer, DailyQuoteCard, UpcomingEventsCard, HaircutCalendarView & 8-Step View with zero AI leaks', () => {
    const chart = calculateZiWeiChart(SAMPLE_INPUT);
    const html = renderToStaticMarkup(
      <AudioProvider>
        <Header
          activeTab="home"
          setActiveTab={() => {}}
          theme="light"
          onToggleTheme={() => {}}
          fontScale="md"
          onCycleFontScale={() => {}}
          effectsEnabled={true}
          onToggleEffects={() => {}}
        />
        <DailyQuoteCard />
        <UpcomingEventsCard />
        <HaircutCalendarView />
        <EightStepInterpretationView chart={chart} />
        <Footer />
      </AudioProvider>,
    );

    expect(html).not.toContain('Trung tâm AI');
    expect(html).not.toContain('Local Qwen');
    expect(html).not.toContain('WebGPU');
    expect(html).not.toContain('Ollama');
    expect(html).not.toContain('Không thể tải mô hình AI');
    expect(html).not.toContain('Không thể nạp AI');
    expect(html).not.toContain('Admin');
    expect(html).toContain('Chu Dịch Thư Viện');
    expect(html).toContain('Thiết kế bởi Cheese Thuong');
    expect(html).toContain('https://www.nguyentrithuong.cv/');
    expect(html).toContain('Trích Dẫn Mỗi Ngày');
    expect(html).toContain('Sự Kiện Sắp Tới');
    expect(html).toContain('Lịch Ngày Đẹp Cắt Tóc');
    expect(html).toContain('Quy trình Luận giải Nam Phái Chuẩn 8 Bước');
  });

  it('embeds South Asian Royal SVG watermarks safely and produces clean PNG-export SVG with zero unresolved CSS vars', () => {
    const chart = calculateZiWeiChart(SAMPLE_INPUT);
    const svg = buildZiWeiChartSvg(chart);
    expect(svg.startsWith('<?xml')).toBe(true);
    expect(svg).toContain('<svg ');
    expect(svg).toContain('</svg>');
    expect(svg).toContain('opacity="0.055"');
    expect(svg).not.toContain('var(--');

    const watermarkMarkup = renderToStaticMarkup(
      <>
        <RoyalPageBackdropWatermark />
        <ThienBanMandalaWatermark />
        <RoyalCornerFiligree position="top-right" />
      </>,
    );
    expect(watermarkMarkup).toContain('pointer-events-none');
    expect(watermarkMarkup).toContain('aria-hidden="true"');
    expect(watermarkMarkup).toContain('royal-jali-lattice');
    expect(watermarkMarkup).toContain('contain:layout paint');
    expect(watermarkMarkup).toContain('<use href="#');

    const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
    expect(indexHtml).not.toMatch(/\b(LLM|RAG|Ollama|WebGPU|Qwen|Groq)\b/i);
  });
});

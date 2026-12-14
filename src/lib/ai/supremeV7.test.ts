import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { resolveRecommendedMode } from '../local-ai/modelCatalog';
import { isInvalidOrEchoOutput } from './unifiedAiClient';
import { runOfflineSmartRagSynthesis } from './offlineSmartRagEngine';
import { detectForbiddenDebugTokens, looksTruncated } from './outputSanitizer';
import { calculateZiWeiChart, computeTemporalSnapshot } from '../ziwei';
import {
  buildChartOverviewContext,
  buildMeiHuaContext,
  buildMenhPalaceContext,
  buildPalaceDeepContext,
  buildQiMenContext,
  buildReportChapterContext,
  buildTemporalContext,
} from './ziweiContextBuilder';
import { castMeiHua } from '../meihua/meihuaEngine';
import { castQiMenBoard } from '../qimen/qimenEngine';

const SAMPLE_CHART = calculateZiWeiChart({
  fullName: 'Nguyễn Văn Kiểm Thử',
  gender: 'male',
  calendarType: 'solar',
  year: 1995,
  month: 8,
  day: 15,
  hour: 9,
  minute: 30,
  timeStandard: 'local_clock',
  targetYear: 2026,
});

describe('Supreme V7 — 100% Free Client AI, 4/4 Packs, 12 Chapters, Mai Hoa/Qi Men & Footer', () => {
  it('recommends the exact right Free AI mode for every hardware profile', () => {
    // Mobile -> always Mode 1 Offline RAG
    expect(
      resolveRecommendedMode({
        deviceType: 'mobile',
        webgpuAvailable: true,
        wasmSimdSupported: true,
        deviceMemoryGB: 8,
        isOnline: true,
        shaderF16Supported: true,
        maxBufferSizeMB: 1024,
        storageFreeMB: 5000,
      }).recommendedMode,
    ).toBe('offline_rag');

    // Offline desktop -> Mode 1 Offline RAG
    expect(
      resolveRecommendedMode({
        deviceType: 'desktop',
        webgpuAvailable: true,
        wasmSimdSupported: true,
        deviceMemoryGB: 16,
        isOnline: false,
        shaderF16Supported: true,
        maxBufferSizeMB: 4096,
        storageFreeMB: 10000,
      }).recommendedMode,
    ).toBe('offline_rag');

    // Desktop NO GPU + low RAM (<8GB) -> Mode 1 Offline RAG
    expect(
      resolveRecommendedMode({
        deviceType: 'desktop',
        webgpuAvailable: false,
        wasmSimdSupported: true,
        deviceMemoryGB: 4,
        isOnline: true,
        shaderF16Supported: false,
        maxBufferSizeMB: 0,
        storageFreeMB: 5000,
      }).recommendedMode,
    ).toBe('offline_rag');

    // Desktop NO GPU + RAM >= 8GB + WASM SIMD -> Mode 2 CPU/WASM
    expect(
      resolveRecommendedMode({
        deviceType: 'desktop',
        webgpuAvailable: false,
        wasmSimdSupported: true,
        deviceMemoryGB: 8,
        isOnline: true,
        shaderF16Supported: false,
        maxBufferSizeMB: 0,
        storageFreeMB: 5000,
      }).recommendedMode,
    ).toBe('wasm_cpu');

    // Desktop WITH WebGPU + RAM >= 8GB -> Mode 3 WebGPU Local
    expect(
      resolveRecommendedMode({
        deviceType: 'desktop',
        webgpuAvailable: true,
        wasmSimdSupported: true,
        deviceMemoryGB: 8,
        isOnline: true,
        shaderF16Supported: true,
        maxBufferSizeMB: 2048,
        storageFreeMB: 6000,
      }).recommendedMode,
    ).toBe('webgpu_local');
  });

  it('rejects echoed user commands like "tiếp tục luận giải" and ultra-short outputs', () => {
    expect(isInvalidOrEchoOutput('tiếp tục luận giải', 'tiếp tục luận giải')).toBe(true);
    expect(isInvalidOrEchoOutput('Tiếp tục luận giải.', 'Hãy tiếp tục luận giải chương 2')).toBe(true);
    expect(isInvalidOrEchoOutput('Quá ngắn.', 'Tổng quan lá số')).toBe(true);

    const validText =
      '## Tóm tắt bức tranh chính\n\nLá số này mang nền tảng hành động bền vững, coi trọng uy tín và sự rõ ràng trong công việc lẫn gia đạo. Khi đặt mục tiêu từng giai đoạn và giữ nhịp tích lũy kỷ luật, đương số có nhiều điều kiện để mở rộng vị thế nghề nghiệp một cách vững chắc.';
    expect(isInvalidOrEchoOutput(validText, 'Tổng quan lá số')).toBe(false);
  });

  it('produces distinct, clean, non-truncated 4-layer output for Tổng quan vs Cung Mệnh and 12 Chapters', async () => {
    const overviewRes = await runOfflineSmartRagSynthesis({
      mode: 'chart_overview',
      title: 'Tổng quan lá số',
      contextMarkdown: buildChartOverviewContext(SAMPLE_CHART),
      userRequest: 'Phân tích tổng quan toàn lá số.',
    });

    const menhRes = await runOfflineSmartRagSynthesis({
      mode: 'menh_palace',
      title: 'Luận cung Mệnh',
      contextMarkdown: buildMenhPalaceContext(SAMPLE_CHART),
      userRequest: 'Luận chuyên sâu riêng Cung Mệnh.',
    });

    const overview = overviewRes.content;
    const menh = menhRes.content;
    expect(overview.length).toBeGreaterThan(500);
    expect(menh.length).toBeGreaterThan(500);
    expect(overview).not.toEqual(menh);
    expect(detectForbiddenDebugTokens(overview)).toEqual([]);
    expect(detectForbiddenDebugTokens(menh)).toEqual([]);
    expect(looksTruncated(overview)).toBe(false);
    expect(looksTruncated(menh)).toBe(false);

    // 12-Chapter State Machine distinct synthesis
    const ch1Res = await runOfflineSmartRagSynthesis({
      mode: 'report_chapter',
      title: 'Chương 1 · Cung Mệnh & Cốt Cách Bản Thân',
      contextMarkdown: buildReportChapterContext(
        SAMPLE_CHART,
        'Chương 1 · Cung Mệnh & Cốt Cách Bản Thân',
        'Khí chất, nội tâm và hướng rèn luyện',
        ['menh'],
      ),
      userRequest: 'Luận chương 1',
    });
    const ch2Res = await runOfflineSmartRagSynthesis({
      mode: 'report_chapter',
      title: 'Chương 2 · Cung Phụ Mẫu & Nền Tảng Thế Hệ Trước',
      contextMarkdown: buildReportChapterContext(
        SAMPLE_CHART,
        'Chương 2 · Cung Phụ Mẫu & Nền Tảng Thế Hệ Trước',
        'Tương quan cha mẹ và cấp trên',
        ['phu_mau', 'tat_ach'],
      ),
      userRequest: 'Tiếp tục luận giải chương 2',
    });

    const ch1 = ch1Res.content;
    const ch2 = ch2Res.content;
    expect(ch1.length).toBeGreaterThan(400);
    expect(ch2.length).toBeGreaterThan(400);
    expect(ch1).not.toEqual(ch2);
    expect(isInvalidOrEchoOutput(ch2, 'Tiếp tục luận giải')).toBe(false);
    expect(detectForbiddenDebugTokens(ch1)).toEqual([]);
    expect(detectForbiddenDebugTokens(ch2)).toEqual([]);
  });

  it('produces clean offline syntheses for Palace Deep, Temporal, Mai Hoa, Qi Men, BaZi, Hợp Bàn, Trạch Nhật, Follow-up', async () => {
    const meihua = castMeiHua({
      method: 'manual',
      question: 'Mở rộng dự án kinh doanh trong quý tới có thuận không?',
      manualUpperTrigram: 1,
      manualLowerTrigram: 5,
      manualMovingLine: 3,
      year: 2026,
      month: 12,
      day: 14,
      hour: 10,
      minute: 30,
    });
    expect(meihua.method).toBe('manual');
    expect(meihua.primary.upper.number).toBe(1);
    expect(meihua.primary.lower.number).toBe(5);
    expect(meihua.movingLine).toBe(3);

    const meihuaBySeed = castMeiHua({
      method: 'manual',
      question: 'Hỏi về học tập',
      textSeed: 'Chu Dịch Thư Viện 2026',
      year: 2026,
      month: 12,
      day: 14,
      hour: 10,
      minute: 30,
    });
    expect(meihuaBySeed.movingLine).toBeGreaterThanOrEqual(1);
    expect(meihuaBySeed.movingLine).toBeLessThanOrEqual(6);

    const qimen = castQiMenBoard({
      year: 2026,
      month: 12,
      day: 14,
      hour: 10,
      minute: 30,
    });

    const snapshot2026 = computeTemporalSnapshot(SAMPLE_CHART, 2026);
    const cases = [
      {
        mode: 'palace_deep' as const,
        title: 'Luận cung Tài Bạch',
        contextMarkdown: buildPalaceDeepContext(SAMPLE_CHART, 'tai_bach'),
        userRequest: 'Luận cung Tài Bạch',
      },
      {
        mode: 'temporal_rectification' as const,
        title: 'Vận hạn năm 2026',
        contextMarkdown: buildTemporalContext({
          chart: SAMPLE_CHART,
          snapshot: snapshot2026,
          historicalYears: [snapshot2026],
        }),
        userRequest: 'Phân tích vận hạn 2026',
      },
      {
        mode: 'meihua' as const,
        title: 'Mai Hoa Dịch Số',
        contextMarkdown: buildMeiHuaContext(meihua, meihua.question ?? 'Hỏi về dự án'),
        userRequest: 'Luận quẻ Mai Hoa',
      },
      {
        mode: 'qimen' as const,
        title: 'Kỳ Môn Độn Giáp',
        contextMarkdown: buildQiMenContext(qimen, 'Hợp tác dự án công nghệ có thuận lợi không?'),
        userRequest: 'Luận bàn Kỳ Môn',
      },
      {
        mode: 'bazi_synthesis' as const,
        title: 'Hội luận Tử Vi × Bát Tự',
        contextMarkdown: 'Tứ Trụ: Ất Hợi - Giáp Thân - Canh Thìn - Tân Tỵ. Nhật chủ Canh Kim.',
        userRequest: 'Phân tích hội luận Tử Vi và Bát Tự',
      },
      {
        mode: 'hop_ban' as const,
        title: 'Hợp bàn 2 lá số',
        contextMarkdown: 'Lá số A (Mệnh Thổ) × Lá số B (Mệnh Kim). Đánh giá độ hòa hợp.',
        userRequest: 'Phân tích hợp bàn',
      },
      {
        mode: 'trach_nhat' as const,
        title: 'Trạch Nhật',
        contextMarkdown: 'Ngày 14/12/2026 · Việc dự định: Khai trương · Trực Thành · Hoàng Đạo.',
        userRequest: 'Luận cát hung ngày chọn',
      },
      {
        mode: 'expert_chat' as const,
        title: 'Hỏi đáp tiếp nối',
        contextMarkdown: buildChartOverviewContext(SAMPLE_CHART),
        userRequest: 'Năm 2026 tôi nên ưu tiên đổi việc hay ở lại tích lũy?',
      },
    ];

    for (const c of cases) {
      const res = await runOfflineSmartRagSynthesis(c);
      const out = res.content;
      expect(out.length, `mode=${c.mode}`).toBeGreaterThan(280);
      expect(detectForbiddenDebugTokens(out), `forbidden in mode=${c.mode}`).toEqual([]);
      expect(looksTruncated(out), `truncated in mode=${c.mode}`).toBe(false);
    }
  });

  it('verifies all 4/4 local knowledge packs exist, are autoInstall=true, and match SHA-256 checksums', () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    const manifestPath = path.join(publicDir, 'knowledge-packs', 'manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as {
      schemaVersion: string;
      totalChunks: number;
      packs: Array<{
        packId: string;
        url: string;
        autoInstall: boolean;
        chunkCount: number;
        sha256: string;
      }>;
    };

    expect(manifest.packs).toHaveLength(4);
    expect(manifest.totalChunks).toBeGreaterThanOrEqual(3100);

    for (const pack of manifest.packs) {
      expect(pack.autoInstall, `autoInstall must be true on ${pack.packId}`).toBe(true);
      const filePath = path.join(publicDir, pack.url.replace(/^\/+/, ''));
      expect(fs.existsSync(filePath), `missing pack file ${pack.url}`).toBe(true);
      const raw = fs.readFileSync(filePath);
      const hash = crypto.createHash('sha256').update(raw).digest('hex');
      expect(hash, `sha256 mismatch on ${pack.url}`).toBe(pack.sha256);
      const parsed = JSON.parse(raw.toString('utf-8')) as { chunks: unknown[] };
      expect(parsed.chunks.length).toBe(pack.chunkCount);
    }
  });

  it('guarantees zero frontend /api/ai/* fetch calls and exact Footer copyright/tagline', () => {
    const unifiedClientSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src', 'lib', 'ai', 'unifiedAiClient.ts'),
      'utf-8',
    );
    const kinhDichSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src', 'components', 'KinhDichPage.tsx'),
      'utf-8',
    );
    expect(unifiedClientSrc).not.toMatch(/fetch\s*\(\s*['"`]\/api\/ai/i);
    expect(kinhDichSrc).not.toMatch(/fetch\s*\(\s*['"`]\/api\/ai/i);

    const footerSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src', 'components', 'Footer.tsx'),
      'utf-8',
    );
    expect(footerSrc).toContain('Thiết kế bởi Cheese Thuong');
    expect(footerSrc).toContain('https://www.nguyentrithuong.cv/');
    expect(footerSrc).toContain('Tử Vi Đẩu Số · Bát Tự · Kinh Dịch · Lục Hào · Cổ Thư RAG · AI Miễn Phí Cục Bộ');
    expect(footerSrc).not.toContain('Qwen Cloud AI');
  });
});

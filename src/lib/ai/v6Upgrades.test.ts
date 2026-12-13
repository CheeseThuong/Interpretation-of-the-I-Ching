import { describe, expect, it } from 'vitest';
import {
  detectForbiddenDebugTokens,
  looksTruncated,
  sanitizeAiDisplayMarkdown,
} from './outputSanitizer';
import { getSystemPromptForMode } from './modulePrompts';
import {
  buildChartOverviewContext,
  buildMenhPalaceContext,
} from './ziweiContextBuilder';
import { calculateZiWeiChart } from '../ziwei';
import {
  buildAiCacheKey,
  getCachedAiReading,
  listProfiles,
  removeProfile,
  saveCachedAiReading,
  upsertProfile,
} from '../storage/deviceCache';

describe('V6 Output Sanitizer, Module Separation & Device Cache CRUD', () => {
  it('strips all forbidden debug/RAG/thinking tags cleanly without damaging markdown', () => {
    const dirty = [
      '<think>internal reasoning that must never leak</think>',
      '[Dữ kiện lá số] Cung Mệnh có Thiên Tướng (Đ) [ID:zw-rule-01] (DIRECT_RULE_SOURCE).',
      '[Quy tắc truyền thống] Theo Tử Vi Nam Phái [RULE:nam-phai-04].',
      '[Diễn giải Local Qwen] Người mang khí chất chính trực, biết giữ chữ tín.',
    ].join('\n\n');

    const clean = sanitizeAiDisplayMarkdown(dirty);
    expect(detectForbiddenDebugTokens(clean)).toEqual([]);
    expect(clean).not.toContain('<think>');
    expect(clean).not.toContain('[ID:');
    expect(clean).not.toContain('DIRECT_RULE_SOURCE');
    expect(clean).not.toContain('[Dữ kiện lá số]');
    expect(clean).toContain('Thiên Tướng');
    expect(clean).toContain('khí chất chính trực');
  });

  it('accurately detects truncated sentences vs complete Vietnamese markdown', () => {
    expect(looksTruncated('Đây là một câu đang viết dở dang nên bị cắt ở giữa chữ Phong C')).toBe(true);
    expect(looksTruncated('Nội dung kết thúc bằng dấu ngoặc mở (nhé')).toBe(true);
    expect(
      looksTruncated('## Tổng kết\n\nHãy giữ nhịp làm việc ổn định và ưu tiên tích lũy bền vững trong năm nay.'),
    ).toBe(false);
  });

  it('strictly separates Tổng quan lá số (chart_overview) vs Luận cung Mệnh (menh_palace)', () => {
    const chart = calculateZiWeiChart({
      fullName: 'Nguyễn Minh Quân',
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

    const overviewPrompt = getSystemPromptForMode('chart_overview');
    const menhPrompt = getSystemPromptForMode('menh_palace');
    expect(overviewPrompt).toContain('TỔNG QUAN TOÀN LÁ SỐ');
    expect(menhPrompt).toContain('CUNG MỆNH');
    expect(overviewPrompt).not.toEqual(menhPrompt);

    const overviewCtx = buildChartOverviewContext(chart);
    const menhCtx = buildMenhPalaceContext(chart);
    expect(overviewCtx).toContain('TOÀN CẢNH 12 CUNG TRÊN LÁ SỐ');
    expect(menhCtx).toContain('CUNG MỆNH');
    expect(overviewCtx).not.toEqual(menhCtx);

    const keyOverview = buildAiCacheKey({ scopeId: chart.chartId, module: 'chart_overview' });
    const keyMenh = buildAiCacheKey({ scopeId: chart.chartId, module: 'menh_palace' });
    expect(keyOverview).not.toEqual(keyMenh);
  });

  it('supports Full CRUD on profiles (create, update in-place without duplicates, delete) and caches readings', async () => {
    const created = await upsertProfile({
      input: {
        fullName: 'Nguyễn Minh Quân',
        gender: 'male',
        calendarType: 'solar',
        year: 1995,
        month: 8,
        day: 15,
        hour: 9,
        minute: 30,
        timeStandard: 'local_clock',
        targetYear: 2026,
        personalContext: {
          occupation: 'Kỹ sư phần mềm',
          currentGoal: 'Phát triển sự nghiệp',
          notes: 'Ghi chú ban đầu',
        },
      },
    });

    const updated = await upsertProfile({
      existingId: created.id,
      input: {
        ...created.input,
        fullName: 'Nguyễn Minh Quân (Cập nhật)',
        hour: 11,
        minute: 15,
        personalContext: {
          occupation: 'Kiến trúc sư hệ thống',
          currentGoal: 'Cân bằng tài chính và gia đạo',
          notes: 'Đã cập nhật giờ sinh và ghi chú',
        },
      },
    });

    expect(updated.id).toBe(created.id);
    const all = await listProfiles();
    const matches = all.filter((p) => p.id === created.id);
    expect(matches).toHaveLength(1);
    expect(matches[0].input.fullName).toBe('Nguyễn Minh Quân (Cập nhật)');
    expect(matches[0].input.hour).toBe(11);
    expect(matches[0].input.personalContext?.notes).toBe('Đã cập nhật giờ sinh và ghi chú');

    const cacheKey = buildAiCacheKey({
      scopeId: created.id,
      module: 'chart_overview',
      targetYear: 2026,
    });
    await saveCachedAiReading({
      cacheKey,
      profileId: created.id,
      module: 'chart_overview',
      subKey: 'default',
      title: 'Tổng quan lá số',
      targetYear: 2026,
      content: '## Tóm tắt cốt lõi\n\nLá số có nền tảng ổn định và tư duy thực tế.',
    });

    const cached = await getCachedAiReading(cacheKey);
    expect(cached?.content).toContain('Tóm tắt cốt lõi');

    await removeProfile(created.id);
    const afterDelete = await listProfiles();
    expect(afterDelete.some((p) => p.id === created.id)).toBe(false);
  });
});

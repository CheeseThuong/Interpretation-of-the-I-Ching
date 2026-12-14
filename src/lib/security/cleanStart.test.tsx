import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import DivinationExpansionPage from '@/components/divination/DivinationExpansionPage';
import { FengShuiNumbersView } from '@/components/tools/FengShuiNumbersView';
import { NumerologyView } from '@/components/tools/NumerologyView';
import { BatTrachCompassView } from '@/components/tools/BatTrachCompassView';
import { NatalChartForm } from '@/components/ziwei/NatalChartForm';
import JournalSection from '@/components/sections/JournalSection';
import {
  clearAllDeviceData,
  listProfilesSync,
  upsertProfile,
  _resetMemoryCacheForTests,
} from '@/lib/storage/deviceCache';

describe('Zero-Leak & Clean First-Visit UI Verification (SSR DOM Render)', () => {
  it('renders Mai Hoa & Kỳ Môn in clean empty waiting state with zero pre-cast hexagram or board', () => {
    const html = renderToStaticMarkup(React.createElement(DivinationExpansionPage));
    expect(html).toContain('Sẵn Sàng Khởi Quẻ Mai Hoa Dịch Số');
    expect(html).not.toContain('Quẻ Chủ (Bản Quái)');
    expect(html).not.toContain('Phân Tích Thể – Dụng');
    expect(html).not.toContain('Cung 5 · Trung Cung');
  });

  it('renders FengShuiNumbersView (Phone & Plate) completely empty with zero hardcoded samples', () => {
    const phoneHtml = renderToStaticMarkup(
      React.createElement(FengShuiNumbersView, { chart: null, initialSubTab: 'phone' }),
    );
    expect(phoneHtml).toContain('Chưa có số điện thoại được kiểm tra');
    expect(phoneHtml).not.toContain('0912.345.688');
    expect(phoneHtml).not.toContain('Nguyễn Văn An');
    expect(phoneHtml).not.toContain('value="1995"');

    const plateHtml = renderToStaticMarkup(
      React.createElement(FengShuiNumbersView, { chart: null, initialSubTab: 'plate' }),
    );
    expect(plateHtml).toContain('Chưa có biển số xe được kiểm tra');
    expect(plateHtml).not.toContain('79-AA 573.03');
    expect(plateHtml).not.toContain('51K-888.68');
  });

  it('renders NumerologyView completely empty with zero hardcoded person name or birth date', () => {
    const html = renderToStaticMarkup(React.createElement(NumerologyView, { chart: null }));
    expect(html).toContain('Chưa có dữ liệu Thần Số Học');
    expect(html).not.toContain('Nguyễn Minh Quân');
    expect(html).not.toContain('15/08/1995');
    expect(html).not.toContain('Số Chủ Đạo (Life Path)');
  });

  it('renders BatTrachCompassView completely empty without pre-computed compass', () => {
    const html = renderToStaticMarkup(React.createElement(BatTrachCompassView, { chart: null }));
    expect(html).toContain('Chưa có thông tin Cung Phi Bát Trạch');
    expect(html).not.toContain('La bàn Bát Trạch 8 hướng');
    expect(html).not.toContain('value="1995"');
  });

  it('renders NatalChartForm completely empty on new chart without pre-filled birth date or sample name', () => {
    const html = renderToStaticMarkup(
      React.createElement(NatalChartForm, { onSubmit: () => {} }),
    );
    expect(html).toContain('Nhập <strong>Ngày, Tháng, Năm</strong>');
    expect(html).not.toContain('Nguyễn Minh An');
    expect(html).toMatch(/id="zw-name"[^>]*value=""/);
    expect(html).toMatch(/id="zw-day"[^>]*value=""/);
    expect(html).toMatch(/id="zw-month"[^>]*value=""/);
    expect(html).toMatch(/id="zw-year"[^>]*value=""/);
    expect(html).toMatch(/id="zw-hour"[^>]*value=""/);
    expect(html).toMatch(/id="zw-minute"[^>]*value=""/);
  });

  it('renders JournalSection with empty state and Full Device Privacy Wipe button', () => {
    const html = renderToStaticMarkup(React.createElement(JournalSection));
    expect(html).toContain('Chưa có bản ghi chiêm nghiệm nào');
    expect(html).toContain('Xóa sạch toàn bộ dữ liệu trên thiết bị này');
  });

  it('clearAllDeviceData wipes 100% of stored profiles cleanly', async () => {
    _resetMemoryCacheForTests();
    await upsertProfile({
      input: {
        fullName: 'Hồ Sơ Kiểm Thử',
        gender: 'male',
        calendarType: 'solar',
        day: 12,
        month: 5,
        year: 1998,
        hour: 10,
        minute: 0,
        timeStandard: 'local_clock',
        targetYear: 2026,
      },
    });
    expect(listProfilesSync().length).toBe(1);

    await clearAllDeviceData();
    expect(listProfilesSync().length).toBe(0);
  });
});

import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { calculateZiWeiChart, type ZiWeiChartInput } from './index';
import {
  DEFAULT_CHART_VIEW_MODE,
  NatalChartGrid,
  type ChartDisplayOptions,
} from '@/components/ziwei/NatalChartGrid';
import Header from '@/components/Header';
import { AudioProvider } from '@/contexts/AudioContext';
import { buildZiWeiChartSvg } from '@/utils/export/exportZiWeiPng';

const SAMPLE_INPUT: ZiWeiChartInput = {
  fullName: 'Nguyễn Minh Quân',
  calendarType: 'solar',
  year: 1995,
  month: 7,
  day: 14,
  hour: 9,
  minute: 30,
  gender: 'male',
  timeStandard: 'local_clock',
  targetYear: 2027,
  targetMonth: 11,
};

const WORKSPACE_DEFAULT_OPTIONS: ChartDisplayOptions = {
  showLinks: false,
  showMinorStars: true,
  showSixHarmony: false,
  showFlanking: false,
  showAnnualLayer: true,
  showTuHoaBadges: true,
  showMajorPeriodLayer: true,
  showAnnualPalaceLayer: false,
  showMinorLimitLayer: false,
  showLunarMonthLayer: false,
  showFlyingStarsLayer: false,
  zoomScale: 1,
};

const FOURTEEN_MAIN_STARS = [
  'Tử Vi',
  'Thiên Cơ',
  'Thái Dương',
  'Vũ Khúc',
  'Thiên Đồng',
  'Liêm Trinh',
  'Thiên Phủ',
  'Thái Âm',
  'Tham Lang',
  'Cự Môn',
  'Thiên Tướng',
  'Thiên Lương',
  'Thất Sát',
  'Phá Quân',
] as const;

describe('Full 4×4 Natal Chart Default (Mobile & Desktop) + Mobile Layout Guards', () => {
  const origWindow = globalThis.window;

  afterEach(() => {
    if (origWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      Object.defineProperty(globalThis, 'window', {
        value: origWindow,
        configurable: true,
        writable: true,
      });
    }
  });

  it('1. Defaults strictly to full-chart (4×4 grid) even on narrow Mobile viewports (< 640px), never auto-hiding into 3×4 mini buttons', () => {
    expect(DEFAULT_CHART_VIEW_MODE).toBe('full-chart');

    const chart = calculateZiWeiChart(SAMPLE_INPUT);

    // Simulate iPhone 390px viewport
    Object.defineProperty(globalThis, 'window', {
      value: {
        innerWidth: 390,
        innerHeight: 844,
        addEventListener: () => {},
        removeEventListener: () => {},
      },
      configurable: true,
      writable: true,
    });

    const mobileHtml = renderToStaticMarkup(
      React.createElement(NatalChartGrid, {
        chart,
        selectedPalaceKey: 'menh',
        onSelectPalace: () => {},
        options: WORKSPACE_DEFAULT_OPTIONS,
        hideEmbeddedTemporalBar: true,
      }),
    );

    // Must render full 4×4 grid inside mobile fit viewport by default
    expect(mobileHtml).toContain('data-testid="natal-chart-4x4-grid"');
    expect(mobileHtml).toContain('data-testid="mobile-full-chart-viewport"');
    expect(mobileHtml).toContain('data-zoom-mode="fit"');

    // Must NOT default to single-palace / 3×4 mini button selector view
    expect(mobileHtml).not.toContain('data-testid="single-palace-view"');
    expect(mobileHtml).not.toContain('data-testid="mobile-smart-palace-grid"');

    // Clear switcher & 1-tap Mobile Zoom controls (Vừa màn hình | 100% | Toàn màn hình)
    expect(mobileHtml).toContain('Lá Số Đầy Đủ');
    expect(mobileHtml).toContain('Xem Từng Cung');
    expect(mobileHtml).toContain('Vừa màn hình');
    expect(mobileHtml).toContain('100%');
    expect(mobileHtml).toContain('Toàn màn hình');
  });

  it('2. Displays 100% of 12 palaces, 14 Chính tinh, auxiliary stars, Tuần/Triệt, Trường Sinh & full Thiên Bàn on both Mobile and Desktop', () => {
    const chart = calculateZiWeiChart(SAMPLE_INPUT);

    for (const viewportWidth of [360, 1440]) {
      Object.defineProperty(globalThis, 'window', {
        value: {
          innerWidth: viewportWidth,
          innerHeight: 900,
          addEventListener: () => {},
          removeEventListener: () => {},
        },
        configurable: true,
        writable: true,
      });

      const html = renderToStaticMarkup(
        React.createElement(NatalChartGrid, {
          chart,
          selectedPalaceKey: 'menh',
          onSelectPalace: () => {},
          options: WORKSPACE_DEFAULT_OPTIONS,
          hideEmbeddedTemporalBar: true,
        }),
      );

      // All 12 palaces present
      for (const p of chart.palaces) {
        expect(html).toContain(p.palaceName);
        expect(html).toContain(p.layeredMeta.palaceStemBranch);
        expect(html).toContain(p.layeredMeta.changShengStage.name);
      }

      // All 14 Chính tinh present
      for (const starName of FOURTEEN_MAIN_STARS) {
        expect(html).toContain(starName);
      }

      // Core auxiliary rings (Lục Cát, Lục Sát, Thái Tuế, Bác Sĩ) present
      for (const aux of ['Lộc Tồn', 'Thái Tuế', 'Kình Dương', 'Đà La', 'Bác Sĩ']) {
        expect(html).toContain(aux);
      }

      // Tuần, Triệt, THÂN, LAI NHÂN, L.Thái Tuế
      expect(html).toMatch(/TUẦN/);
      expect(html).toMatch(/TRIỆT/);
      expect(html).toContain('THÂN');
      expect(html).toContain('LAI NHÂN');
      expect(html).toContain('L.Thái Tuế');

      // Full Center Thiên Bàn fields
      expect(html).toContain('Nguyễn Minh Quân');
      expect(html).toContain(chart.banMenh.name);
      expect(html).toContain(chart.cuc.name);
      expect(html).toContain(chart.menhChu);
      expect(html).toContain(chart.thanChu);
      expect(html).toContain('Cân Lượng:');
      expect(html).toContain('Lưu Thái Tuế:');
    }

    // PNG SVG exporter still produces complete 4×4 chart with all 14 main stars
    const svg = buildZiWeiChartSvg(chart);
    expect(svg).toContain('<svg');
    expect(svg).toContain('Nguyễn Minh Quân');
    for (const starName of FOURTEEN_MAIN_STARS) {
      expect(svg).toContain(starName);
    }
  });

  it('3. Replaces AI-like Sparkles icon on Mobile Phong Thủy tab and enforces strictly 1 Vercel Serverless Function', () => {
    const headerSrc = fs.readFileSync(
      path.join(process.cwd(), 'src/components/Header.tsx'),
      'utf-8',
    );
    expect(headerSrc).not.toContain('Sparkles');
    expect(headerSrc).toContain("{ id: 'tienich', label: 'Phong Thủy', Icon: Compass }");

    const headerHtml = renderToStaticMarkup(
      React.createElement(
        AudioProvider,
        null,
        React.createElement(Header, {
          activeTab: 'tuvi',
          setActiveTab: () => {},
          theme: 'light',
          onToggleTheme: () => {},
          fontScale: 'md',
          onCycleFontScale: () => {},
          effectsEnabled: true,
          onToggleEffects: () => {},
        }),
      ),
    );
    expect(headerHtml).toContain('Phong Thủy');
    expect(headerHtml).toContain('Kinh Dịch');

    // Vercel Hobby guard: strictly 1 Serverless Function (api/index.ts)
    const apiEntries = fs
      .readdirSync(path.join(process.cwd(), 'api'), { withFileTypes: true })
      .filter((e) => !e.name.startsWith('_') && e.name.endsWith('.ts'));
    expect(apiEntries.map((e) => e.name)).toEqual(['index.ts']);
  });
});

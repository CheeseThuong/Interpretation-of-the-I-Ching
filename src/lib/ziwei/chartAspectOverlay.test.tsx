import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { calculateZiWeiChart, describeElementRelation, type PalaceKey, type ZiWeiChartInput } from './index';
import {
  buildAspectGeometry,
  buildAspectSvgMarkup,
  findLinkedAspectStars,
  getPalaceInnerAnchor,
  type BoxRect,
} from '@/components/ziwei/ChartAspectOverlay';
import {
  DEFAULT_CHART_DISPLAY_OPTIONS,
  NatalChartGrid,
  formatMenhCucDisplayText,
} from '@/components/ziwei/NatalChartGrid';
import { buildZiWeiChartSvg } from '@/utils/export/exportZiWeiPng';

const SAMPLE_INPUT: ZiWeiChartInput = {
  fullName: 'Trần Hoàng Nam',
  calendarType: 'solar',
  year: 1998,
  month: 10,
  day: 21,
  hour: 15,
  minute: 15,
  gender: 'male',
  timeStandard: 'local_clock',
  targetYear: 2027,
  targetMonth: 11,
};

describe('Inner-Edge SVG Aspect Overlay, 4×4 Chart Standardization & Layout Guards', () => {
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

  it('1. Places all 12 palace inner-edge anchors strictly on the 2×2 Thiên Bàn boundary (never crossing outer palace text)', () => {
    const box: BoxRect = { left: 100, top: 200, width: 400, height: 320 };
    const right = box.left + box.width; // 500
    const bottom = box.top + box.height; // 520

    // 4 Corner palaces (Tỵ=5, Thân=8, Hợi=11, Dần=2)
    expect(getPalaceInnerAnchor(5, box)).toEqual({ branchIdx: 5, x: 100, y: 200, edge: 'corner' });
    expect(getPalaceInnerAnchor(8, box)).toEqual({ branchIdx: 8, x: 500, y: 200, edge: 'corner' });
    expect(getPalaceInnerAnchor(11, box)).toEqual({ branchIdx: 11, x: 500, y: 520, edge: 'corner' });
    expect(getPalaceInnerAnchor(2, box)).toEqual({ branchIdx: 2, x: 100, y: 520, edge: 'corner' });

    // 8 Side palaces (Ngọ=6, Mùi=7, Dậu=9, Tuất=10, Tý=0, Sửu=1, Mão=3, Thìn=4)
    expect(getPalaceInnerAnchor(6, box)).toEqual({ branchIdx: 6, x: 200, y: 200, edge: 'top' });
    expect(getPalaceInnerAnchor(7, box)).toEqual({ branchIdx: 7, x: 400, y: 200, edge: 'top' });
    expect(getPalaceInnerAnchor(9, box)).toEqual({ branchIdx: 9, x: 500, y: 280, edge: 'right' });
    expect(getPalaceInnerAnchor(10, box)).toEqual({ branchIdx: 10, x: 500, y: 440, edge: 'right' });
    expect(getPalaceInnerAnchor(0, box)).toEqual({ branchIdx: 0, x: 400, y: 520, edge: 'bottom' });
    expect(getPalaceInnerAnchor(1, box)).toEqual({ branchIdx: 1, x: 200, y: 520, edge: 'bottom' });
    expect(getPalaceInnerAnchor(3, box)).toEqual({ branchIdx: 3, x: 100, y: 440, edge: 'left' });
    expect(getPalaceInnerAnchor(4, box)).toEqual({ branchIdx: 4, x: 100, y: 280, edge: 'left' });

    // Boundary invariant for all 12 branches: every anchor lies EXACTLY on the Thiên Bàn perimeter
    for (let b = 0; b < 12; b++) {
      const pt = getPalaceInnerAnchor(b, box);
      expect(pt.x).toBeGreaterThanOrEqual(box.left);
      expect(pt.x).toBeLessThanOrEqual(right);
      expect(pt.y).toBeGreaterThanOrEqual(box.top);
      expect(pt.y).toBeLessThanOrEqual(bottom);
      const onPerimeter =
        pt.x === box.left || pt.x === right || pt.y === box.top || pt.y === bottom;
      expect(onPerimeter).toBe(true);
    }
  });

  it('2. Builds exact closed 3-edge Tam Hợp triangle + Xung Chiếu axis + all 6 canonical Nhị Hợp pairs', () => {
    const chart = calculateZiWeiChart(SAMPLE_INPUT);
    const box: BoxRect = { left: 0, top: 0, width: 400, height: 400 };

    const EXPECTED_SIX_HARMONY: Record<number, number> = {
      0: 1, // Tý ↔ Sửu
      1: 0,
      2: 11, // Dần ↔ Hợi
      11: 2,
      3: 10, // Mão ↔ Tuất
      10: 3,
      4: 9, // Thìn ↔ Dậu
      9: 4,
      5: 8, // Tỵ ↔ Thân
      8: 5,
      6: 7, // Ngọ ↔ Mùi
      7: 6,
    };

    for (const palace of chart.palaces) {
      const geom = buildAspectGeometry(palace, box);
      expect(geom.triangleEdges).toHaveLength(3);
      // Closed triangle: e0.from -> e0.to == e1.from -> e1.to == e2.from -> e2.to == e0.from
      expect(geom.triangleEdges[0].fromBranchIdx).toBe(palace.branchIdx);
      expect(geom.triangleEdges[0].toBranchIdx).toBe(geom.triangleEdges[1].fromBranchIdx);
      expect(geom.triangleEdges[1].toBranchIdx).toBe(geom.triangleEdges[2].fromBranchIdx);
      expect(geom.triangleEdges[2].toBranchIdx).toBe(palace.branchIdx);

      // Xung Chiếu is always (branchIdx + 6) % 12
      expect(geom.oppositeEdge.fromBranchIdx).toBe(palace.branchIdx);
      expect(geom.oppositeEdge.toBranchIdx).toBe((palace.branchIdx + 6) % 12);

      // Nhị Hợp matches canonical table
      expect(geom.sixHarmonyEdge.fromBranchIdx).toBe(palace.branchIdx);
      expect(geom.sixHarmonyEdge.toBranchIdx).toBe(EXPECTED_SIX_HARMONY[palace.branchIdx]);
    }
  });

  it('3. Defaults Tam giác (Tam Phương Tứ Chính) ON for Mệnh, rotates cleanly on palace change, and auto-dims triangle when Phi Hóa is ON', () => {
    expect(DEFAULT_CHART_DISPLAY_OPTIONS.showLinks).toBe(true);
    expect(DEFAULT_CHART_DISPLAY_OPTIONS.showSixHarmony).toBe(false);
    expect(DEFAULT_CHART_DISPLAY_OPTIONS.showFlyingStarsLayer).toBe(false);

    const chart = calculateZiWeiChart(SAMPLE_INPUT);

    Object.defineProperty(globalThis, 'window', {
      value: {
        innerWidth: 1440,
        innerHeight: 900,
        addEventListener: () => {},
        removeEventListener: () => {},
      },
      configurable: true,
      writable: true,
    });

    const menhHtml = renderToStaticMarkup(
      React.createElement(NatalChartGrid, {
        chart,
        selectedPalaceKey: 'menh',
        onSelectPalace: () => {},
        options: DEFAULT_CHART_DISPLAY_OPTIONS,
        hideEmbeddedTemporalBar: true,
      }),
    );

    expect(menhHtml).toContain('data-testid="chart-aspect-svg-overlay"');
    expect(menhHtml).toContain('data-focal-palace="menh"');
    expect(menhHtml).toContain('data-triangle-active="true"');
    expect(menhHtml).toContain('data-testid="aspect-tam-hop-triangle"');
    expect(menhHtml).toContain('data-testid="aspect-xung-chieu-axis"');
    expect(menhHtml).toContain('data-testid="chart-aspect-legend"');
    expect(menhHtml).not.toContain('data-testid="aspect-nhi-hop-group"');
    expect(menhHtml).not.toContain('data-testid="aspect-flying-stars-group"');

    // Rotate to another palace (Tài Bạch) with Nhị Hợp + Phi Hóa both ON
    const rotatedKey: PalaceKey = 'tai_bach';
    const rotatedHtml = renderToStaticMarkup(
      React.createElement(NatalChartGrid, {
        chart,
        selectedPalaceKey: rotatedKey,
        onSelectPalace: () => {},
        options: {
          ...DEFAULT_CHART_DISPLAY_OPTIONS,
          showSixHarmony: true,
          showFlyingStarsLayer: true,
        },
        hideEmbeddedTemporalBar: true,
      }),
    );

    expect(rotatedHtml).toContain(`data-focal-palace="${rotatedKey}"`);
    expect(rotatedHtml).toContain('data-six-harmony-active="true"');
    expect(rotatedHtml).toContain('data-flying-stars-active="true"');
    expect(rotatedHtml).toContain('data-testid="aspect-nhi-hop-group"');
    expect(rotatedHtml).toContain('data-testid="aspect-flying-stars-group"');
    // Triangle auto-dims to stroke-opacity="0.25" when Phi Hóa is ON simultaneously
    expect(rotatedHtml).toContain('stroke-opacity="0.25"');
  });

  it('4. Renders zoom toolbar (Vừa khung / 100% / Toàn màn hình), aspect toggles, and non-clipped module tabs on Mobile & PC', () => {
    const chart = calculateZiWeiChart(SAMPLE_INPUT);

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
        options: DEFAULT_CHART_DISPLAY_OPTIONS,
        hideEmbeddedTemporalBar: true,
      }),
    );

    expect(mobileHtml).toContain('data-testid="chart-zoom-controls"');
    expect(mobileHtml).toContain('data-testid="chart-aspect-toggles"');
    expect(mobileHtml).toContain('Vừa khung');
    expect(mobileHtml).toContain('100%');
    expect(mobileHtml).toContain('Toàn màn hình');
    expect(mobileHtml).toContain('Tam giác');
    expect(mobileHtml).toContain('Nhị hợp');
    expect(mobileHtml).toContain('Phi Hóa');
    expect(mobileHtml).toContain('data-testid="chart-aspect-legend"');

    // Verify ZiWeiWorkspacePage Dải 3 module tabs removed `.scroll-fade-x` and uses min-h-[44px] + 3-row mobile bar
    const workspaceSrc = fs.readFileSync(
      path.join(process.cwd(), 'src/components/ziwei/ZiWeiWorkspacePage.tsx'),
      'utf-8',
    );
    expect(workspaceSrc).toContain('data-testid="ziwei-module-tabs"');
    expect(workspaceSrc).toContain('min-h-[44px]');
    expect(workspaceSrc).not.toContain('scroll-fade-x');
    expect(workspaceSrc).toContain('grid-cols-[40px_1fr_40px]');
    expect(workspaceSrc).toContain('grid-cols-[1fr_auto]');
    expect(workspaceSrc).toContain('lg:sticky lg:top-0');
  });

  it('5. Eliminates Mệnh – Cục duplicate wording across all 5 Five-Element states and in rendered Thiên Bàn', () => {
    const fiveCases: Array<{ label: string; menh: 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ'; cuc: 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ' }> = [
      { label: 'Tỷ hòa (Mệnh Cục đồng hành)', menh: 'Mộc', cuc: 'Mộc' },
      { label: 'Cục sinh Mệnh', menh: 'Mộc', cuc: 'Thủy' },
      { label: 'Mệnh sinh Cục', menh: 'Mộc', cuc: 'Hỏa' },
      { label: 'Mệnh khắc Cục', menh: 'Kim', cuc: 'Mộc' },
      { label: 'Cục khắc Mệnh', menh: 'Mộc', cuc: 'Kim' },
    ];

    for (const c of fiveCases) {
      const relation = describeElementRelation(c.menh, c.cuc);
      const formatted = formatMenhCucDisplayText(c.label, relation);
      // Must never repeat the same phrase twice
      expect(formatted).not.toMatch(/Mệnh khắc Cục:\s*Mệnh khắc Cục/i);
      expect(formatted).not.toMatch(/Cục khắc Mệnh:\s*Cục khắc Mệnh/i);
      expect(formatted).not.toMatch(/Cục sinh Mệnh:\s*Cục sinh Mệnh/i);
      expect(formatted).not.toMatch(/Mệnh sinh Cục:\s*Mệnh sinh Cục/i);
      expect(formatted).not.toMatch(/đồng hành.*Mệnh Cục đồng hành/i);
      expect(formatted).toBe(relation);
    }

    const chart = calculateZiWeiChart(SAMPLE_INPUT);
    const html = renderToStaticMarkup(
      React.createElement(NatalChartGrid, {
        chart,
        selectedPalaceKey: 'menh',
        onSelectPalace: () => {},
        options: DEFAULT_CHART_DISPLAY_OPTIONS,
        hideEmbeddedTemporalBar: true,
      }),
    );

    expect(html).toContain('Mệnh – Cục:');
    expect(html).not.toMatch(/(Mệnh khắc Cục|Cục khắc Mệnh|Mệnh sinh Cục|Cục sinh Mệnh):\s*\1/);
  });

  it('6. Highlights linked partner stars across Tam Phương Tứ Chính and syncs aspect SVG into PNG/PDF exporter', () => {
    const chart = calculateZiWeiChart(SAMPLE_INPUT);

    // Find any palace containing a star with a canonical Tam Phương Tứ Chính partner
    let foundPair = false;
    for (const p of chart.palaces) {
      for (const s of p.stars) {
        const res = findLinkedAspectStars(chart, p.palaceKey, s);
        if (res.matchedStarNames.length > 0 && res.comboLabelVi) {
          expect(res.highlightedStarIds.has(s.id)).toBe(true);
          expect(res.highlightedStarIds.size).toBeGreaterThanOrEqual(2);
          foundPair = true;
          break;
        }
      }
      if (foundPair) break;
    }
    expect(foundPair).toBe(true);

    // PNG / PDF SVG export includes inner-edge aspect overlay by default + supports Nhị hợp & Phi Hóa
    const defaultSvg = buildZiWeiChartSvg(chart);
    expect(defaultSvg).toContain('data-aspect-overlay="true"');
    expect(defaultSvg).toContain('<polygon');
    expect(defaultSvg).toContain('stroke-dasharray="7 5"');
    expect(defaultSvg).toContain('Mệnh – Cục:');

    const fullAspectSvg = buildAspectSvgMarkup(
      chart,
      { left: 382, top: 332, width: 716, height: 616 },
      { focalPalaceKey: 'menh', showTriangle: true, showSixHarmony: true, showFlyingStars: true },
    );
    expect(fullAspectSvg).toContain('stroke-dasharray="3 4"');
    expect(fullAspectSvg).toContain('export-phi-loc');
    expect(fullAspectSvg).toContain('stroke-opacity="0.25"');

    // Vercel Hobby guard: strictly 1 Serverless Function (api/index.ts)
    const apiEntries = fs
      .readdirSync(path.join(process.cwd(), 'api'), { withFileTypes: true })
      .filter((e) => !e.name.startsWith('_') && e.name.endsWith('.ts'));
    expect(apiEntries.map((e) => e.name)).toEqual(['index.ts']);
  });
});

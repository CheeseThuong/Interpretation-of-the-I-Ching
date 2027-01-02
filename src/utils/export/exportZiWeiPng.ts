/**
 * Publication-Grade SVG & PNG Exporter for the 4×4 ZiWei Natal Chart.
 *
 * Renders all 108 canonical stars from `chart.canonicalJson` in the exact 4-tier
 * traditional layout (Chính Tinh top, Cát Tinh left, Sát/Bại Tinh right, Tràng Sinh + Hạn footer).
 * Uses resolved literal colors inside the standalone SVG blob so Canvas 2D never loses CSS variables.
 */

import type { PalaceKey, ZiWeiChart } from '@/lib/ziwei';
import { buildAspectSvgMarkup } from '@/components/ziwei/ChartAspectOverlay';

export interface ZiWeiChartAspectExportOptions {
  focalPalaceKey?: PalaceKey;
  showTriangle?: boolean;
  showSixHarmony?: boolean;
  showFlyingStars?: boolean;
}

const BRANCH_COORDS: Record<number, { row: number; col: number }> = {
  5: { row: 0, col: 0 },
  6: { row: 0, col: 1 },
  7: { row: 0, col: 2 },
  8: { row: 0, col: 3 },
  4: { row: 1, col: 0 },
  9: { row: 1, col: 3 },
  3: { row: 2, col: 0 },
  10: { row: 2, col: 3 },
  2: { row: 3, col: 0 },
  1: { row: 3, col: 1 },
  0: { row: 3, col: 2 },
  11: { row: 3, col: 3 },
};

const EXPORT_PALETTE = {
  paper: '#FBF7F0',
  card: '#FFFDF8',
  cardMenh: '#F6EFE2',
  ink: '#2B1814',
  muted: '#6C4D43',
  subtle: '#8C6D62',
  goldAccent: '#8A6114',
  gold: '#C2912E',
  goldText: '#8A6114',
  cinnabar: '#9E1B1B',
} as const;

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildZiWeiChartSvg(
  chart: ZiWeiChart,
  aspectOptions?: ZiWeiChartAspectExportOptions,
): string {
  const W = 1480;
  const H = 1280;
  const PAD = 24;
  const cellW = (W - PAD * 2) / 4;
  const cellH = (H - PAD * 2) / 4;

  const cells: string[] = [];

  for (const pj of chart.canonicalJson.palaces) {
    const pos = BRANCH_COORDS[pj.index];
    const x = PAD + pos.col * cellW;
    const y = PAD + pos.row * cellH;
    const meta = pj.layeredMeta;

    const majors = pj.stars.filter((s) => s.group === 'chinh_tinh');
    const trangSinh = pj.stars.find((s) => s.ring === 'vong_trang_sinh');

    // Deduplicate standalone Tứ Hóa rows whenever already attached inline to a host star in the same palace
    const coveredNatalTuHoa = new Set<string>(
      pj.stars
        .filter((s) => s.group !== 'tu_hoa' && s.tuHoa !== null)
        .map((s) => s.tuHoa as string),
    );
    const minorPool = pj.stars.filter(
      (s) =>
        s.group !== 'chinh_tinh' &&
        s.ring !== 'vong_trang_sinh' &&
        !(s.group === 'tu_hoa' && coveredNatalTuHoa.has(s.name)),
    );
    const leftGood = minorPool.filter((s) => s.nature === 'cat');
    const rightBad = minorPool.filter((s) => s.nature === 'hung');

    const layerOverlayLine = [
      meta.majorPeriodPalaceName,
      meta.annualPalaceName,
      meta.isCurrentMinorLimit ? `TV.${meta.viewYear}` : '',
      meta.isSelectedLunarMonth ? `LNg.Th${meta.lunarMonthNumber}` : '',
    ]
      .filter(Boolean)
      .join(' · ');

    const majorText = majors.length
      ? majors
          .map((s, i) => {
            const label = `${s.name}${s.status ? ` (${s.status})` : ''}${s.tuHoa ? ` · ${s.tuHoa}` : ''}`;
            return `<text x="${x + 12}" y="${y + 68 + i * 18}" font-size="13.5" font-weight="700" fill="${EXPORT_PALETTE.ink}">${escapeXml(label)}</text>`;
          })
          .join('')
      : `<text x="${x + 12}" y="${y + 68}" font-size="12" font-style="italic" fill="${EXPORT_PALETTE.subtle}">Vô Chính Diệu</text>`;

    const minorStartY = y + (majors.length > 1 ? 106 : 90);
    const catText = leftGood
      .map((s, i) => {
        const bold = s.group === 'luc_cat' || s.group === 'loc_ma' || s.group === 'tu_hoa' || Boolean(s.tuHoa);
        const label = `${s.name}${s.status ? ` (${s.status})` : ''}${s.tuHoa ? ` · ${s.tuHoa}` : ''}`;
        return `<text x="${x + 12}" y="${minorStartY + i * 14}" font-size="10.5" font-weight="${bold ? '600' : '400'}" fill="${EXPORT_PALETTE.goldAccent}">${escapeXml(label)}</text>`;
      })
      .join('');

    const satText = rightBad
      .map((s, i) => {
        const bold = s.group === 'luc_sat' || s.group === 'tu_hoa' || Boolean(s.tuHoa);
        const label = `${s.name}${s.status ? ` (${s.status})` : ''}${s.tuHoa ? ` · ${s.tuHoa}` : ''}`;
        return `<text x="${x + cellW / 2 + 4}" y="${minorStartY + i * 14}" font-size="10.5" font-weight="${bold ? '600' : '400'}" fill="${bold ? EXPORT_PALETTE.cinnabar : EXPORT_PALETTE.muted}">${escapeXml(label)}</text>`;
      })
      .join('');

    const footerLeft = [
      pj.tuan ? 'TUẦN' : '',
      pj.triet ? 'TRIỆT' : '',
      pj.isThan ? 'THÂN' : '',
      `TV: ${meta.minorLimitBranch}`,
      `Th${meta.lunarMonthNumber} · ${meta.lunarMonthStemBranch}`,
      meta.isAnnualNatalPalace ? 'L.Thái Tuế' : '',
    ]
      .filter(Boolean)
      .join(' · ');

    const isHighlightCell = pj.isMenh || meta.isCurrentMajorPeriod;
    cells.push(`
      <rect x="${x}" y="${y}" width="${cellW}" height="${cellH}" fill="${isHighlightCell ? EXPORT_PALETTE.cardMenh : EXPORT_PALETTE.card}" stroke="${EXPORT_PALETTE.gold}" stroke-width="${pj.isMenh ? '2' : meta.isCurrentMajorPeriod ? '1.6' : '1'}" />
      <text x="${x + 12}" y="${y + 21}" font-size="13" font-weight="700" fill="${EXPORT_PALETTE.ink}">${escapeXml(pj.name.toUpperCase())}</text>
      <text x="${x + cellW - 12}" y="${y + 21}" text-anchor="end" font-size="11.5" font-weight="700" fill="${meta.isCurrentMajorPeriod ? EXPORT_PALETTE.goldAccent : EXPORT_PALETTE.cinnabar}">${escapeXml(meta.majorPeriodRange)}</text>
      <text x="${x + 12}" y="${y + 35}" font-size="10" fill="${EXPORT_PALETTE.muted}">${escapeXml(`${meta.palaceStemBranch} · ${meta.palaceElement} · ${meta.zodiacAnimal}`)}</text>
      <text x="${x + 12}" y="${y + 49}" font-size="9.5" font-weight="600" fill="${EXPORT_PALETTE.cinnabar}">${escapeXml(layerOverlayLine)}</text>
      ${majorText}
      ${catText}
      ${satText}
      <text x="${x + 12}" y="${y + cellH - 10}" font-size="9.8" font-weight="600" fill="${EXPORT_PALETTE.cinnabar}">${escapeXml(footerLeft)}</text>
      ${trangSinh ? `<text x="${x + cellW - 12}" y="${y + cellH - 10}" text-anchor="end" font-size="10" font-weight="600" fill="${EXPORT_PALETTE.ink}">${escapeXml(trangSinh.name)}</text>` : ''}
    `);
  }

  // Center 2×2 Thiên Bàn Panel — 3 strict layers: Watermark (bottom) -> Aspect SVG (middle) -> Text Content (top)
  const cx = PAD + cellW;
  const cy = PAD + cellH;
  const cw = cellW * 2;
  const ch = cellH * 2;
  const midX = cx + cw / 2;
  const midY = cy + ch / 2;
  const mandalaPetals = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330]
    .map(
      (deg) =>
        `<path d="M${midX} ${midY - 210} C${midX + 20} ${midY - 160} ${midX + 20} ${midY - 115} ${midX} ${midY - 76} C${midX - 20} ${midY - 115} ${midX - 20} ${midY - 160} ${midX} ${midY - 210} Z" fill="none" stroke="${EXPORT_PALETTE.gold}" stroke-width="1.3" transform="rotate(${deg} ${midX} ${midY})" />`,
    )
    .join('');

  const resolvedAspectOptions: ZiWeiChartAspectExportOptions = {
    focalPalaceKey: aspectOptions?.focalPalaceKey ?? 'menh',
    showTriangle: aspectOptions?.showTriangle ?? true,
    showSixHarmony: aspectOptions?.showSixHarmony ?? false,
    showFlyingStars: aspectOptions?.showFlyingStars ?? false,
  };
  const aspectSvgMarkup = buildAspectSvgMarkup(
    chart,
    { left: cx, top: cy, width: cw, height: ch },
    resolvedAspectOptions,
  );

  const minorLimitPalace = chart.palaces.find((p) => p.layeredMeta.isCurrentMinorLimit);

  const centerPanel = `
    <rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" fill="${EXPORT_PALETTE.paper}" stroke="${EXPORT_PALETTE.gold}" stroke-width="2" />
    <g opacity="0.055">
      <circle cx="${midX}" cy="${midY}" r="222" fill="none" stroke="${EXPORT_PALETTE.gold}" stroke-width="1.6" />
      <circle cx="${midX}" cy="${midY}" r="160" fill="none" stroke="${EXPORT_PALETTE.gold}" stroke-width="1.2" />
      <circle cx="${midX}" cy="${midY}" r="96" fill="none" stroke="${EXPORT_PALETTE.gold}" stroke-width="1.1" />
      ${mandalaPetals}
    </g>
    ${aspectSvgMarkup}
    <g>
      <rect x="${cx + 28}" y="${cy + 26}" width="${cw - 56}" height="118" rx="10" fill="${EXPORT_PALETTE.card}" fill-opacity="0.78" />
      <text x="${cx + cw / 2}" y="${cy + 52}" text-anchor="middle" font-size="14" font-weight="700" fill="${EXPORT_PALETTE.goldText}" letter-spacing="3">CHU DỊCH THƯ VIỆN · THIÊN BÀN</text>
      <text x="${cx + cw / 2}" y="${cy + 94}" text-anchor="middle" font-size="27" font-weight="700" fill="${EXPORT_PALETTE.ink}">${escapeXml(chart.input.fullName || 'Lá Số Tử Vi Đẩu Số')}</text>
      <text x="${cx + cw / 2}" y="${cy + 126}" text-anchor="middle" font-size="14" fill="${EXPORT_PALETTE.cinnabar}" font-weight="600">${escapeXml(`${chart.yinYangGender} (${chart.canonicalJson.thienBan.thuanNghich}) · ${chart.pillars.year.label} · ${chart.banMenh.name} · ${chart.cuc.name}`)}</text>

      <rect x="${cx + 28}" y="${cy + 160}" width="${cw - 56}" height="246" rx="10" fill="${EXPORT_PALETTE.card}" fill-opacity="0.76" />
      <text x="${cx + 42}" y="${cy + 186}" font-size="14" fill="${EXPORT_PALETTE.ink}">Dương lịch: ${chart.solarDate.day}/${chart.solarDate.month}/${chart.solarDate.year} (${String(chart.input.hour).padStart(2, '0')}:${String(chart.input.minute).padStart(2, '0')})</text>
      <text x="${cx + 42}" y="${cy + 216}" font-size="14" fill="${EXPORT_PALETTE.ink}">Âm lịch: ${chart.lunarDate.day}/${chart.lunarDate.month}${chart.lunarDate.isLeap ? ` (nhuận → tính tháng ${chart.canonicalJson.calendar.lunar.effectiveMonth})` : ''}/${chart.lunarDate.year} · Giờ ${escapeXml(chart.pillars.hour.label)}</text>
      <text x="${cx + 42}" y="${cy + 246}" font-size="14" fill="${EXPORT_PALETTE.ink}">Mệnh tại ${escapeXml(chart.canonicalJson.thienBan.cungMenh)} · Thân cư: ${escapeXml(chart.thanCuPalaceName)} · Mệnh Chủ: ${escapeXml(chart.menhChu)} · Thân Chủ: ${escapeXml(chart.thanChu)}</text>
      <text x="${cx + 42}" y="${cy + 278}" font-size="13.5" fill="${EXPORT_PALETTE.muted}">Mệnh – Cục: ${escapeXml(chart.menhCucRelation)}</text>
      <text x="${cx + 42}" y="${cy + 324}" font-size="14" font-weight="600" fill="${EXPORT_PALETTE.ink}">Xem hạn: ${chart.annualLayer.targetYear} (${escapeXml(chart.annualLayer.yearPillar.label)}, ${chart.annualLayer.lunarAge} tuổi âm) · Tháng ${chart.annualLayer.targetLunarMonth} ÂL (${escapeXml(chart.annualLayer.viewLunarMonthPillar.label)})</text>
      <text x="${cx + 42}" y="${cy + 354}" font-size="13.5" fill="${EXPORT_PALETTE.muted}">Đại Vận: ${escapeXml(chart.annualLayer.activeMajorPeriod ? `${chart.annualLayer.activeMajorPeriod.stem} ${chart.annualLayer.activeMajorPeriod.branch} · ${chart.annualLayer.activeMajorPeriod.palaceName} (${chart.annualLayer.activeMajorPeriod.startAge}–${chart.annualLayer.activeMajorPeriod.endAge})` : '—')}</text>
      <text x="${cx + 42}" y="${cy + 384}" font-size="13.5" fill="${EXPORT_PALETTE.muted}">Lưu Thái Tuế: ${escapeXml(chart.annualLayer.luuThaiTuePalaceName)} · Tiểu Vận: ${escapeXml(minorLimitPalace ? `${minorLimitPalace.palaceName} (${minorLimitPalace.branch})` : '—')}</text>

      <text x="${cx + 42}" y="${cy + ch - 26}" font-size="11.5" fill="${EXPORT_PALETTE.subtle}">${escapeXml(`${chart.ruleProfile.name} · ${chart.canonicalJson.audit.starCount} sao chuẩn · Rules ${chart.canonicalJson.audit.rulesVersion}`)}</text>
    </g>
  `;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="font-family: 'Be Vietnam Pro', system-ui, sans-serif;">
  <rect width="${W}" height="${H}" fill="${EXPORT_PALETTE.paper}" />
  ${cells.join('')}
  ${centerPanel}
</svg>`;
}

export async function exportZiWeiChartPng(
  chart: ZiWeiChart,
  aspectOptions?: ZiWeiChartAspectExportOptions,
): Promise<void> {
  const svgString = buildZiWeiChartSvg(chart, aspectOptions);
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Không thể render ảnh lá số.'));
      img.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = 1480;
    canvas.height = 1280;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D không khả dụng.');
    ctx.drawImage(img, 0, 0);

    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = `chudich-laso-${chart.chartId}-${chart.annualLayer.targetYear}.png`;
    a.click();
  } finally {
    URL.revokeObjectURL(url);
  }
}

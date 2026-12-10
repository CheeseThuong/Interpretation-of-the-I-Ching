/**
 * Publication-Grade SVG & PNG Exporter for the 4×4 ZiWei Natal Chart (Phase R10 / P11-01).
 *
 * Pure browser SVG -> Canvas -> PNG pipeline (zero third-party heavy html2canvas dependencies).
 */

import type { ZiWeiChart } from '@/lib/ziwei';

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

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildZiWeiChartSvg(chart: ZiWeiChart): string {
  const W = 1280;
  const H = 960;
  const PAD = 24;
  const cellW = (W - PAD * 2) / 4;
  const cellH = (H - PAD * 2) / 4;

  const cells: string[] = [];

  for (const p of chart.palaces) {
    const pos = BRANCH_COORDS[p.branchIdx];
    const x = PAD + pos.col * cellW;
    const y = PAD + pos.row * cellH;
    const majors = p.stars.filter((s) => s.category === 'chinh_tinh');
    const cats = p.stars.filter((s) => s.category === 'luc_cat' || s.category === 'loc_ma').slice(0, 5);
    const sats = p.stars.filter((s) => s.category === 'luc_sat').slice(0, 5);

    const majorText = majors.length
      ? majors
          .map(
            (s, i) =>
              `<text x="${x + 12}" y="${y + 56 + i * 20}" font-size="15" font-weight="700" fill="#202E29">${escapeXml(s.name)}${s.brightness ? ` (${s.brightness})` : ''}</text>`,
          )
          .join('')
      : `<text x="${x + 12}" y="${y + 56}" font-size="13" font-style="italic" fill="#6E7B75">Vô Chính Diệu</text>`;

    const catText = cats
      .map(
        (s, i) =>
          `<text x="${x + 12}" y="${y + 106 + i * 16}" font-size="11.5" fill="#345B50">+ ${escapeXml(s.name)}</text>`,
      )
      .join('');
    const satText = sats
      .map(
        (s, i) =>
          `<text x="${x + cellW / 2}" y="${y + 106 + i * 16}" font-size="11.5" fill="#9C382E">▲ ${escapeXml(s.name)}</text>`,
      )
      .join('');

    const footerFlags = [
      p.hasTuan ? 'TUẦN' : '',
      p.hasTriet ? 'TRIỆT' : '',
      p.isThan ? 'THÂN' : '',
    ]
      .filter(Boolean)
      .join(' · ');

    cells.push(`
      <rect x="${x}" y="${y}" width="${cellW}" height="${cellH}" fill="${p.isMenh ? '#EFECE2' : '#FCFBF7'}" stroke="#A1854D" stroke-width="${p.isMenh ? '2' : '1'}" />
      <text x="${x + 12}" y="${y + 24}" font-size="14" font-weight="700" fill="#202E29">${escapeXml(p.palaceName.toUpperCase())}</text>
      <text x="${x + cellW - 12}" y="${y + 24}" text-anchor="end" font-size="12" font-weight="600" fill="#345B50">${p.majorPeriodStartAge}–${p.majorPeriodEndAge}</text>
      <text x="${x + 12}" y="${y + 39}" font-size="11" fill="#52615B">${escapeXml(`${p.stem} ${p.branch} · ${p.element}`)}</text>
      ${majorText}
      ${catText}
      ${satText}
      <text x="${x + 12}" y="${y + cellH - 12}" font-size="11" font-weight="700" fill="#9C382E">${escapeXml(footerFlags)}</text>
    `);
  }

  // Center 2×2 Thiên Bàn Panel
  const cx = PAD + cellW;
  const cy = PAD + cellH;
  const cw = cellW * 2;
  const ch = cellH * 2;

  const centerPanel = `
    <rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" fill="#F4F1E8" stroke="#A1854D" stroke-width="2" />
    <text x="${cx + cw / 2}" y="${cy + 46}" text-anchor="middle" font-size="14" font-weight="700" fill="#7E6533" letter-spacing="3">CHU DỊCH THƯ VIỆN · THIÊN BÀN</text>
    <text x="${cx + cw / 2}" y="${cy + 84}" text-anchor="middle" font-size="26" font-weight="700" fill="#202E29">${escapeXml(chart.input.fullName || 'Lá Số Tử Vi Đẩu Số')}</text>
    <text x="${cx + cw / 2}" y="${cy + 114}" text-anchor="middle" font-size="14" fill="#345B50" font-weight="600">${escapeXml(`${chart.yinYangGender} · ${chart.pillars.year.label} · ${chart.banMenh.name} · ${chart.cuc.name}`)}</text>
    <text x="${cx + 36}" y="${cy + 162}" font-size="14" fill="#202E29">Dương lịch: ${chart.solarDate.day}/${chart.solarDate.month}/${chart.solarDate.year} (${String(chart.input.hour).padStart(2, '0')}:${String(chart.input.minute).padStart(2, '0')})</text>
    <text x="${cx + 36}" y="${cy + 188}" font-size="14" fill="#202E29">Âm lịch: ${chart.lunarDate.day}/${chart.lunarDate.month}${chart.lunarDate.isLeap ? ' (nhuận)' : ''}/${chart.lunarDate.year} · Giờ ${escapeXml(chart.pillars.hour.branch)}</text>
    <text x="${cx + 36}" y="${cy + 214}" font-size="14" fill="#202E29">Thân cư: ${escapeXml(chart.thanCuPalaceName)} · Mệnh Chủ: ${escapeXml(chart.menhChu)} · Thân Chủ: ${escapeXml(chart.thanChu)}</text>
    <text x="${cx + 36}" y="${cy + 242}" font-size="13" fill="#52615B">${escapeXml(chart.menhCucRelation)}</text>
    <text x="${cx + 36}" y="${cy + 282}" font-size="13.5" font-weight="600" fill="#202E29">Năm luận giải: ${chart.annualLayer.targetYear} (${escapeXml(chart.annualLayer.yearPillar.label)}, ${chart.annualLayer.lunarAge} tuổi âm)</text>
    <text x="${cx + 36}" y="${cy + 308}" font-size="13" fill="#52615B">Đại Hạn hiện tại: ${escapeXml(chart.annualLayer.activeMajorPeriod ? `${chart.annualLayer.activeMajorPeriod.palaceName} (${chart.annualLayer.activeMajorPeriod.startAge}–${chart.annualLayer.activeMajorPeriod.endAge})` : '—')} · Lưu Thái Tuế: ${escapeXml(chart.annualLayer.luuThaiTuePalaceName)}</text>
    <text x="${cx + 36}" y="${cy + ch - 26}" font-size="11" fill="#6E7B75">${escapeXml(`${chart.ruleProfile.name} (${chart.ruleProfile.schoolId}) · Engine ${chart.engineVersion}`)}</text>
  `;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="font-family: 'Be Vietnam Pro', system-ui, sans-serif;">
  <rect width="${W}" height="${H}" fill="#F4F1E8" />
  ${cells.join('')}
  ${centerPanel}
</svg>`;
}

export async function exportZiWeiChartPng(chart: ZiWeiChart): Promise<void> {
  const svgString = buildZiWeiChartSvg(chart);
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
    canvas.width = 1280;
    canvas.height = 960;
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


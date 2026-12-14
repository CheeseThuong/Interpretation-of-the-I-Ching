/**
 * Shareable Imperial Red–Gold Summary Card PNG Exporter (PHẦN 5.5).
 *
 * Pure browser HTML5 Canvas 2D renderer — 100% offline, zero external fonts/images required,
 * crisp 1080×1350 (4:5 social-friendly portrait) PNG cards for:
 *   (a) Tóm tắt Lá Số Tử Vi
 *   (b) Chỉ số Ngày Giờ Đẹp (0–100%)
 *   (c) Kết quả Chấm điểm Số Điện Thoại / Biển Số Xe (0–100%)
 */

export interface SummaryCardPngSpec {
  fileName: string;
  categoryLabel: string;
  title: string;
  subtitle: string;
  /** Optional 0–100 score badge rendered in a gold/crimson gauge */
  score?: number;
  scoreTier?: string;
  highlights: Array<{ label: string; value: string }>;
  bullets: string[];
  footerNote?: string;
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w;
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = w;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function exportSummaryCardPng(spec: SummaryCardPngSpec): void {
  if (typeof document === 'undefined') return;
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // 1. Imperial Parchment Background with subtle radial gold warmth
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#FCF8F0');
  bgGrad.addColorStop(0.55, '#F8F0E0');
  bgGrad.addColorStop(1, '#F3E5CA');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Double Imperial Gold Frame
  ctx.strokeStyle = '#C2912E';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 36, 36, W - 72, H - 72, 28);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(158, 27, 27, 0.35)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 50, 50, W - 100, H - 100, 22);
  ctx.stroke();

  // 2. Top Brand Header + Crimson Seal
  drawRoundedRect(ctx, 84, 84, 68, 68, 16);
  ctx.fillStyle = '#9E1B1B';
  ctx.fill();
  ctx.fillStyle = '#FDF8EF';
  ctx.font = 'bold 36px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('易', 118, 120);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#9E1B1B';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('CHU DỊCH THƯ VIỆN', 172, 114);
  ctx.fillStyle = '#7A6248';
  ctx.font = '600 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(spec.categoryLabel.toUpperCase(), 172, 144);

  // Horizontal Gold Divider
  ctx.strokeStyle = 'rgba(194, 145, 46, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(84, 178);
  ctx.lineTo(W - 84, 178);
  ctx.stroke();

  // 3. Title & Optional Circular Score Gauge
  let yCursor = 238;
  const hasScore = typeof spec.score === 'number';
  const titleMaxWidth = hasScore ? 640 : W - 168;

  ctx.fillStyle = '#241811';
  ctx.font = 'bold 42px Georgia, serif';
  const titleLines = wrapCanvasLines(ctx, spec.title, titleMaxWidth, 2);
  for (const ln of titleLines) {
    ctx.fillText(ln, 84, yCursor);
    yCursor += 52;
  }

  ctx.fillStyle = '#6A533E';
  ctx.font = '500 22px "Segoe UI", system-ui, sans-serif';
  const subLines = wrapCanvasLines(ctx, spec.subtitle, titleMaxWidth, 2);
  for (const ln of subLines) {
    ctx.fillText(ln, 84, yCursor);
    yCursor += 34;
  }

  if (hasScore) {
    const cx = W - 188;
    const cy = 286;
    const r = 86;
    // Track ring
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(194, 145, 46, 0.28)';
    ctx.lineWidth = 14;
    ctx.stroke();

    // Progress arc
    const pct = Math.max(0, Math.min(100, spec.score ?? 0)) / 100;
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
    ctx.strokeStyle = (spec.score ?? 0) >= 65 ? '#9E1B1B' : '#C2912E';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#9E1B1B';
    ctx.font = 'bold 46px Georgia, serif';
    ctx.fillText(`${spec.score}%`, cx, cy + 12);

    if (spec.scoreTier) {
      ctx.fillStyle = '#7A5416';
      ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(spec.scoreTier, cx, cy + 44);
    }
    ctx.textAlign = 'left';
  }

  // 4. Highlights Grid (2 columns)
  yCursor = Math.max(yCursor + 36, 412);
  const colW = (W - 168 - 24) / 2;
  const cardH = 104;
  const visibleHighlights = spec.highlights.slice(0, 6);
  visibleHighlights.forEach((hl, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 84 + col * (colW + 24);
    const y = yCursor + row * (cardH + 18);

    drawRoundedRect(ctx, x, y, colW, cardH, 16);
    ctx.fillStyle = '#FFFDF8';
    ctx.fill();
    ctx.strokeStyle = 'rgba(194, 145, 46, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#8C6B32';
    ctx.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(hl.label.toUpperCase(), x + 20, y + 36);

    ctx.fillStyle = '#241811';
    ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
    const vLines = wrapCanvasLines(ctx, hl.value, colW - 40, 2);
    ctx.fillText(vLines[0] || '', x + 20, y + 72);
  });

  const rowsUsed = Math.ceil(visibleHighlights.length / 2);
  yCursor += rowsUsed * (cardH + 18) + 28;

  // 5. Key Insights Box
  const bulletsBoxH = Math.max(240, H - yCursor - 140);
  drawRoundedRect(ctx, 84, yCursor, W - 168, bulletsBoxH, 20);
  ctx.fillStyle = 'rgba(255, 252, 245, 0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(158, 27, 27, 0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();

  let by = yCursor + 48;
  ctx.fillStyle = '#9E1B1B';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('ĐIỂM NỔI BẬT & GỢI Ý HÀNH ĐỘNG', 112, by);
  by += 40;

  ctx.fillStyle = '#2E2118';
  ctx.font = '500 22px "Segoe UI", system-ui, sans-serif';
  for (const b of spec.bullets.slice(0, 5)) {
    const bLines = wrapCanvasLines(ctx, `• ${b}`, W - 230, 2);
    for (const ln of bLines) {
      if (by > yCursor + bulletsBoxH - 24) break;
      ctx.fillText(ln, 112, by);
      by += 32;
    }
    by += 10;
  }

  // 6. Footer Credit
  ctx.fillStyle = '#7A6248';
  ctx.font = '600 18px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    spec.footerNote || 'Chu Dịch Thư Viện · Tử Vi Đẩu Số · Bát Tự · Kinh Dịch · Cổ Thư RAG',
    W / 2,
    H - 72,
  );

  // Trigger download
  const link = document.createElement('a');
  link.download = spec.fileName.endsWith('.png') ? spec.fileName : `${spec.fileName}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}


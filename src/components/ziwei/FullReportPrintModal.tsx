import React, { useEffect, useMemo } from 'react';
import { Award, Compass, Printer, Scale, ShieldAlert, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  buildFullNatalReport,
  buildThreeEraTimeline,
  computeFoundationProfile,
  scoreOverallChart,
  type ZiWeiChart,
} from '@/lib/ziwei';
import {
  buildZiWeiChartSvg,
  type ZiWeiChartAspectExportOptions,
} from '@/utils/export/exportZiWeiPng';
import { formatMenhCucDisplayText } from './NatalChartGrid';

interface FullReportPrintModalProps {
  chart: ZiWeiChart;
  aspectOptions?: ZiWeiChartAspectExportOptions;
  onClose: () => void;
}

const PRINT_COLORS = {
  paper: '#FBF7F0',
  card: '#FFFDF8',
  ink: '#2B1814',
  muted: '#5B4036',
  crimson: '#9E1B1B',
  gold: '#C2912E',
  goldDark: '#8A6114',
  border: '#DFC9A4',
} as const;

function buildRadarSvgDataUrl(pillars: Array<{ label: string; score: number }>): string {
  const size = 300;
  const cx = 150;
  const cy = 150;
  const radius = 92;
  const count = pillars.length;

  const polar = (idx: number, ratio: number) => {
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / count;
    return {
      x: cx + Math.cos(angle) * radius * ratio,
      y: cy + Math.sin(angle) * radius * ratio,
    };
  };

  const rings = [0.25, 0.5, 0.75, 1]
    .map((r) => {
      const pts = pillars.map((_, i) => {
        const pt = polar(i, r);
        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      });
      return `<polygon points="${pts.join(' ')}" fill="none" stroke="${PRINT_COLORS.border}" stroke-width="1" />`;
    })
    .join('');

  const axes = pillars
    .map((_, i) => {
      const pt = polar(i, 1);
      return `<line x1="${cx}" y1="${cy}" x2="${pt.x.toFixed(1)}" y2="${pt.y.toFixed(1)}" stroke="${PRINT_COLORS.border}" stroke-width="1" stroke-dasharray="3 2" />`;
    })
    .join('');

  const dataPts = pillars
    .map((p, i) => {
      const pt = polar(i, Math.max(0.08, p.score / 100));
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');

  const dotsAndLabels = pillars
    .map((p, i) => {
      const pt = polar(i, Math.max(0.08, p.score / 100));
      const lp = polar(i, 1.24);
      const anchor = lp.x < cx - 12 ? 'end' : lp.x > cx + 12 ? 'start' : 'middle';
      const safeLabel = p.label.replace(/&/g, '&amp;').replace(/</g, '&lt;');
      return `
        <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="4" fill="${PRINT_COLORS.crimson}" stroke="${PRINT_COLORS.card}" stroke-width="1.5" />
        <text x="${lp.x.toFixed(1)}" y="${(lp.y - 3).toFixed(1)}" text-anchor="${anchor}" font-size="11" font-weight="700" fill="${PRINT_COLORS.ink}">${safeLabel}</text>
        <text x="${lp.x.toFixed(1)}" y="${(lp.y + 11).toFixed(1)}" text-anchor="${anchor}" font-size="10.5" font-weight="700" fill="${PRINT_COLORS.crimson}">${p.score}/100</text>
      `;
    })
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
    <rect width="100%" height="100%" fill="transparent" />
    ${rings}
    ${axes}
    <polygon points="${dataPts}" fill="rgba(158, 27, 27, 0.16)" stroke="${PRINT_COLORS.crimson}" stroke-width="2.2" />
    ${dotsAndLabels}
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const FullReportPrintModal: React.FC<FullReportPrintModalProps> = ({
  chart,
  aspectOptions,
  onClose,
}) => {
  const reportData = useMemo(() => {
    const foundation = computeFoundationProfile(chart);
    const overallScore = scoreOverallChart(chart);
    const natalReport = buildFullNatalReport(chart);
    const threeEras = buildThreeEraTimeline(chart);
    const chartSvg = buildZiWeiChartSvg(chart, aspectOptions);
    const chartSvgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(chartSvg)}`;
    const radarSvgUrl = buildRadarSvgDataUrl(
      overallScore.pillars.map((p) => ({ label: p.label, score: p.score })),
    );
    return { foundation, overallScore, natalReport, threeEras, chartSvgUrl, radarSvgUrl };
  }, [chart, aspectOptions]);

  useEffect(() => {
    const onAfterPrint = () => {
      document.body.classList.remove('printing-full-report');
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('afterprint', onAfterPrint);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.classList.remove('printing-full-report');
      window.removeEventListener('afterprint', onAfterPrint);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const handlePrintPdf = () => {
    document.body.classList.add('printing-full-report');
    // Allow CSS class to flush before opening print dialog
    window.setTimeout(() => {
      window.print();
    }, 60);
  };

  const { foundation, overallScore, natalReport, threeEras, chartSvgUrl, radarSvgUrl } = reportData;
  const schoolLabel =
    chart.ruleConfig.brightnessTable === 'toan_thu'
      ? 'Tử Vi Đẩu Số Toàn Thư'
      : 'Nam Phái — Vân Đằng Thái Thứ Lang';

  return (
    <div
      id="chudich-full-report-print-root"
      role="dialog"
      aria-modal="true"
      aria-label="Xem trước và xuất Hồ Sơ Luận Giải PDF A4"
      className="fixed inset-0 z-[80] flex flex-col bg-black/70 backdrop-blur-xs print:static print:inset-auto print:block print:bg-white"
    >
      {/* Non-printing Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-border-gold bg-card px-4 py-3 shadow-md">
        <div>
          <p className="m-0 text-[10px] font-bold tracking-[0.18em] text-gold-soft uppercase">
            Xuất Hồ Sơ Thư Tịch Chuẩn Trang A4
          </p>
          <h2 className="m-0 font-heading text-base font-bold text-foreground">
            Hồ Sơ Luận Giải Toàn Diện — {chart.input.fullName || 'Mệnh Chủ'}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            onClick={handlePrintPdf}
            className="min-h-[40px] bg-primary text-xs font-semibold text-primary-foreground"
          >
            <Printer className="mr-1.5 size-4" />
            In / Lưu Báo Cáo PDF (A4)
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onClose}
            className="min-h-[40px] text-xs"
          >
            <X className="mr-1 size-4" />
            Đóng
          </Button>
        </div>
      </div>

      {/* Scrollable A4 Preview Canvas (becomes native A4 pages in @media print) */}
      <div className="flex-1 overflow-y-auto px-3 py-6 sm:px-6 print:overflow-visible print:p-0">
        <article
          className="mx-auto max-w-[820px] space-y-6 rounded-2xl border border-[#DFC9A4] bg-[#FBF7F0] p-6 text-[#2B1814] shadow-2xl sm:p-10 print:max-w-none print:space-y-4 print:rounded-none print:border-0 print:bg-white print:p-0 print:shadow-none"
        >
          {/* PAGE 1: ROYAL HERITAGE COVER PAGE */}
          <section className="rounded-xl border-2 border-[#C2912E] bg-[#FFFDF8] p-6 sm:p-8 print:border-[#C2912E] print:p-6">
            <div className="flex items-center justify-between border-b border-[#DFC9A4] pb-4">
              <div>
                <p className="m-0 text-[11px] font-bold tracking-[0.22em] text-[#8A6114] uppercase">
                  Thư Tịch Cổ Học Đông Phương · {schoolLabel}
                </p>
                <h1 className="mt-1.5 mb-0 font-heading text-2xl font-bold tracking-tight text-[#9E1B1B] sm:text-3xl">
                  HỒ SƠ LUẬN GIẢI TỬ VI ĐẨU SỐ
                </h1>
              </div>
              <div
                aria-hidden="true"
                className="flex size-14 shrink-0 items-center justify-center rounded-md border-2 border-[#9E1B1B] bg-[#9E1B1B]/10 font-cjk text-2xl font-bold text-[#9E1B1B]"
              >
                紫
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2 rounded-lg border border-[#DFC9A4] bg-[#FBF7F0] p-4 text-xs">
                <p className="m-0 text-[10px] font-bold tracking-wider text-[#8A6114] uppercase">
                  Thông Tin Đương Số
                </p>
                <p className="m-0 text-base font-bold text-[#2B1814]">
                  {chart.input.fullName || 'Lá Số Tử Vi Đẩu Số'}
                </p>
                <p className="m-0">
                  <strong>Giới tính &amp; Âm Dương:</strong> {chart.yinYangGender} (
                  {chart.canonicalJson.thienBan.thuanNghich})
                </p>
                <p className="m-0">
                  <strong>Dương lịch:</strong> {chart.solarDate.day}/{chart.solarDate.month}/
                  {chart.solarDate.year} · {String(chart.input.hour).padStart(2, '0')}:
                  {String(chart.input.minute).padStart(2, '0')}
                </p>
                <p className="m-0">
                  <strong>Âm lịch:</strong> {chart.lunarDate.day}/{chart.lunarDate.month}
                  {chart.lunarDate.isLeap ? ' (Nhuận)' : ''}/{chart.lunarDate.year} ({chart.pillars.year.label})
                </p>
                <p className="m-0">
                  <strong>Tứ Trụ:</strong> Năm {chart.pillars.year.label} · Tháng {chart.pillars.month.label} · Ngày{' '}
                  {chart.pillars.day.label} · Giờ {chart.pillars.hour.label}
                </p>
              </div>

              <div className="space-y-2 rounded-lg border border-[#DFC9A4] bg-[#FBF7F0] p-4 text-xs">
                <p className="m-0 text-[10px] font-bold tracking-wider text-[#8A6114] uppercase">
                  Nền Tảng Bản Mệnh &amp; Cục
                </p>
                <p className="m-0">
                  <strong>Bản Mệnh Nạp Âm:</strong> {chart.banMenh.name} ({chart.banMenh.element})
                </p>
                <p className="m-0">
                  <strong>Ngũ Hành Cục:</strong> <span className="font-bold text-[#9E1B1B]">{chart.cuc.name}</span>
                </p>
                <p className="m-0">
                  <strong>Mệnh – Cục:</strong>{' '}
                  {formatMenhCucDisplayText(
                    foundation.menhCucAnalysis.label,
                    chart.menhCucRelation,
                  )}
                </p>
                <p className="m-0">
                  <strong>Thân Cư:</strong> Cung {chart.thanCuPalaceName} · <strong>Mệnh/Thân Chủ:</strong>{' '}
                  {chart.menhChu} / {chart.thanChu}
                </p>
                <p className="m-0">
                  <strong>Năm Xem Hạn:</strong> {chart.annualLayer.targetYear} ({chart.annualLayer.yearPillar.label} ·{' '}
                  {chart.annualLayer.lunarAge} tuổi âm)
                </p>
              </div>
            </div>

            {/* Cân Lượng + Lai Nhân Cung + Tổng Điểm */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-[#DFC9A4] bg-[#FBF7F0] p-3.5 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-[#8A6114]">
                  <Scale className="size-3.5" />
                  Cân Lượng Viên Thiên Cang
                </div>
                <p className="mt-1 mb-0 font-heading text-base font-bold text-[#9E1B1B]">
                  {foundation.canLuongProfile.label}
                </p>
                <p className="mt-1 mb-0 text-[11px] leading-relaxed text-[#5B4036]">
                  {foundation.canLuongProfile.tierLabel} — {foundation.canLuongProfile.plainMeaningVi}
                </p>
              </div>

              <div className="rounded-lg border border-[#DFC9A4] bg-[#FBF7F0] p-3.5 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-[#8A6114]">
                  <Compass className="size-3.5" />
                  Lai Nhân Cung (Gốc Nghiệp)
                </div>
                <p className="mt-1 mb-0 font-heading text-base font-bold text-[#2B1814]">
                  Cung {foundation.laiNhanPalace.palaceName} ({foundation.laiNhanPalace.stemBranch})
                </p>
                <p className="mt-1 mb-0 text-[11px] leading-relaxed text-[#5B4036]">
                  {foundation.laiNhanPalace.categoryLabelVi}. {foundation.laiNhanPalace.lifeOriginThemeVi}
                </p>
              </div>

              <div className="rounded-lg border border-[#C2912E] bg-[#F6EFE2] p-3.5 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-[#8A6114]">
                  <Award className="size-3.5" />
                  Chỉ Số Tổng Quan Lá Số
                </div>
                <p className="mt-1 mb-0 font-heading text-2xl font-bold text-[#9E1B1B]">
                  {overallScore.overallScore}
                  <span className="text-sm font-normal text-[#5B4036]">/100</span>
                </p>
                <p className="mt-1 mb-0 text-[11px] font-semibold text-[#2B1814]">
                  Xếp hạng: {overallScore.tier}
                </p>
              </div>
            </div>

            <p className="mt-4 mb-0 border-t border-[#DFC9A4] pt-3 text-[11px] leading-relaxed text-[#5B4036]">
              <strong>Tóm lược cốt lõi:</strong> {natalReport.part1Overview.coreIdentity}
            </p>
          </section>

          {/* PAGE 2: CRISP 12-PALACE CHART SVG */}
          <section className="print-page-break print-avoid-break rounded-xl border border-[#DFC9A4] bg-[#FFFDF8] p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between border-b border-[#DFC9A4] pb-2">
              <h2 className="m-0 font-heading text-lg font-bold text-[#9E1B1B]">
                I. Đồ Hình Lá Số 12 Cung ({schoolLabel})
              </h2>
              <span className="text-[11px] text-[#5B4036]">
                {chart.canonicalJson.audit.starCount} sao chuẩn hóa · {chart.annualLayer.targetYear}
              </span>
            </div>
            <img
              src={chartSvgUrl}
              alt={`Lá số Tử Vi 12 cung của ${chart.input.fullName || 'Đương số'}`}
              className="mx-auto w-full rounded-lg border border-[#DFC9A4]"
            />
          </section>

          {/* PAGE 3: OVERALL SCORE TABLE + 5-PILLAR RADAR + BEST/WORST PALACES */}
          <section className="print-page-break space-y-4 rounded-xl border border-[#DFC9A4] bg-[#FFFDF8] p-5">
            <div className="border-b border-[#DFC9A4] pb-2">
              <h2 className="m-0 font-heading text-lg font-bold text-[#9E1B1B]">
                II. Bảng Tổng Điểm 12 Cung &amp; Biểu Đồ Radar 5 Trụ Cột
              </h2>
              <p className="mt-1 mb-0 text-xs text-[#5B4036]">
                {overallScore.menhThanBalance.explanationVi}
              </p>
            </div>

            <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-[270px_1fr]">
              <div className="flex flex-col items-center rounded-lg border border-[#DFC9A4] bg-[#FBF7F0] p-3">
                <img
                  src={radarSvgUrl}
                  alt="Biểu đồ Radar 5 trụ cột lá số"
                  className="h-[245px] w-[245px]"
                />
                <span className="text-[11px] font-semibold text-[#8A6114]">
                  Radar 5 Trụ Cột Cân Bằng Mệnh Bàn
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {overallScore.pillars.map((pil) => (
                  <div
                    key={pil.id}
                    className="rounded-lg border border-[#DFC9A4] bg-[#FBF7F0] px-3 py-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-[#2B1814]">{pil.label}</strong>
                      <span className="font-bold text-[#9E1B1B]">{pil.score}/100</span>
                    </div>
                    <p className="mt-0.5 mb-0 text-[11px] text-[#5B4036]">{pil.summary}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Best & Caution Palaces Summary */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-[#C2912E] bg-[#F6EFE2] p-3.5 text-xs">
                <p className="m-0 flex items-center gap-1.5 font-bold text-[#8A6114]">
                  <Award className="size-3.5" />
                  Cung Đẹp Nhất &amp; Trợ Lực Sáng
                </p>
                <ul className="mt-2 mb-0 list-disc space-y-1.5 pl-4 text-[11px] text-[#2B1814]">
                  {overallScore.palaces.bestPalaces.map((p) => (
                    <li key={p.palaceKey}>
                      <strong>
                        Cung {p.palaceName} ({p.stemBranch}) — {p.score}/100 ({p.tier}):
                      </strong>{' '}
                      {p.positiveFactors.slice(0, 2).join('; ') || p.shortAdvice}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-[#9E1B1B]/45 bg-[#9E1B1B]/5 p-3.5 text-xs">
                <p className="m-0 flex items-center gap-1.5 font-bold text-[#9E1B1B]">
                  <ShieldAlert className="size-3.5" />
                  Cung Cần Lưu Tâm &amp; Hướng Hóa Giải
                </p>
                <ul className="mt-2 mb-0 list-disc space-y-1.5 pl-4 text-[11px] text-[#2B1814]">
                  {overallScore.palaces.worstPalaces.map((p) => (
                    <li key={p.palaceKey}>
                      <strong>
                        Cung {p.palaceName} ({p.stemBranch}) — {p.score}/100 ({p.tier}):
                      </strong>{' '}
                      {p.negativeFactors.slice(0, 2).join('; ') || p.shortAdvice}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* 12-Palace Ranked Score Table */}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[11px]">
                <thead>
                  <tr className="border-b-2 border-[#C2912E] bg-[#F6EFE2] text-[#2B1814]">
                    <th className="px-2 py-1.5">Hạng</th>
                    <th className="px-2 py-1.5">Cung</th>
                    <th className="px-2 py-1.5">Can Chi</th>
                    <th className="px-2 py-1.5">Chính Tinh</th>
                    <th className="px-2 py-1.5 text-right">Điểm</th>
                    <th className="px-2 py-1.5">Xếp Loại</th>
                    <th className="px-2 py-1.5">Ghi Chú Cốt Lõi</th>
                  </tr>
                </thead>
                <tbody>
                  {overallScore.palaces.ranked.map((row) => {
                    const palace = chart.palaces.find((p) => p.palaceKey === row.palaceKey);
                    const majors =
                      palace?.stars
                        .filter((s) => s.category === 'chinh_tinh')
                        .map((s) => `${s.name}${s.brightness ? `(${s.brightness})` : ''}`)
                        .join(', ') || 'Vô Chính Diệu';
                    const keyNote =
                      row.positiveFactors.find((f) => f.includes('Hãm địa đắc cứu giải')) ||
                      row.negativeFactors.find((f) => f.includes('Phá cách')) ||
                      row.positiveFactors[0] ||
                      row.negativeFactors[0] ||
                      row.shortAdvice;
                    return (
                      <tr key={row.palaceKey} className="border-b border-[#DFC9A4]/70">
                        <td className="px-2 py-1.5 font-mono font-bold">#{row.rank}</td>
                        <td className="px-2 py-1.5 font-bold text-[#2B1814]">{row.palaceName}</td>
                        <td className="px-2 py-1.5 text-[#5B4036]">{row.stemBranch}</td>
                        <td className="px-2 py-1.5">{majors}</td>
                        <td className="px-2 py-1.5 text-right font-bold text-[#9E1B1B]">{row.score}</td>
                        <td className="px-2 py-1.5 font-semibold">{row.tier}</td>
                        <td className="px-2 py-1.5 text-[#5B4036]">{keyNote}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* PAGE 4: DETAILED INTERPRETATION CHAPTERS */}
          <section className="print-page-break space-y-3.5 rounded-xl border border-[#DFC9A4] bg-[#FFFDF8] p-5">
            <div className="border-b border-[#DFC9A4] pb-2">
              <h2 className="m-0 font-heading text-lg font-bold text-[#9E1B1B]">
                III. Luận Giải Chi Tiết Các Trục Trọng Yếu
              </h2>
            </div>

            {natalReport.part4Chapters.slice(0, 6).map((chap) => (
              <div
                key={chap.chapterId}
                className="print-avoid-break rounded-lg border border-[#DFC9A4] bg-[#FBF7F0] p-3.5 text-xs"
              >
                <h3 className="m-0 font-heading text-sm font-bold text-[#2B1814]">
                  {chap.chapterNumber}. {chap.title}
                </h3>
                <p className="mt-1.5 mb-0 leading-relaxed text-[#2B1814]">{chap.tier1Practical.overview}</p>
                <p className="mt-1 mb-0 text-[11px] leading-relaxed text-[#5B4036]">
                  <strong>Biểu hiện thực tiễn:</strong> {chap.tier1Practical.realLifeMeaning}
                </p>
                {chap.tier1Practical.actionSuggestions.length > 0 && (
                  <p className="mt-1 mb-0 text-[11px] font-medium text-[#8A6114]">
                    <strong>Khuyến nghị hành động:</strong> {chap.tier1Practical.actionSuggestions[0]}
                  </p>
                )}
              </div>
            ))}
          </section>

          {/* PAGE 5: QUÁ KHỨ – HIỆN TẠI – VỊ LAI TIMELINE */}
          <section className="print-page-break space-y-3.5 rounded-xl border border-[#DFC9A4] bg-[#FFFDF8] p-5">
            <div className="border-b border-[#DFC9A4] pb-2">
              <h2 className="m-0 font-heading text-lg font-bold text-[#9E1B1B]">
                IV. Trục Vận Trình: Quá Khứ – Hiện Tại – Vị Lai
              </h2>
              <p className="mt-1 mb-0 text-xs text-[#5B4036]">
                Tổng hợp diễn tiến Đại Hạn 10 năm và Lưu Niên quanh mốc {threeEras.currentYear}.
              </p>
            </div>

            <div className="print-avoid-break rounded-lg border border-[#DFC9A4] bg-[#FBF7F0] p-3.5 text-xs">
              <h3 className="m-0 font-heading text-sm font-bold text-[#8A6114]">
                1. Quá Khứ — Nền Tảng Đã Qua &amp; Mốc Nghiệm Lý
              </h3>
              <p className="mt-1.5 mb-0 leading-relaxed">{threeEras.pastEras.summaryVi}</p>
              {threeEras.pastEras.standoutVerificationYears.length > 0 && (
                <ul className="mt-2 mb-0 list-disc space-y-1 pl-4 text-[11px] text-[#5B4036]">
                  {threeEras.pastEras.standoutVerificationYears.slice(0, 3).map((y) => (
                    <li key={y.year}>
                      <strong>
                        Năm {y.year} ({y.yearPillarLabel} · {y.lunarAge} tuổi âm):
                      </strong>{' '}
                      {y.verificationCueVi}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="print-avoid-break rounded-lg border-2 border-[#C2912E] bg-[#F6EFE2] p-3.5 text-xs">
              <h3 className="m-0 font-heading text-sm font-bold text-[#9E1B1B]">
                2. Hiện Tại — Trọng Tâm Năm {threeEras.presentEra.year} ({threeEras.presentEra.yearPillarLabel})
              </h3>
              <p className="mt-1.5 mb-0 leading-relaxed">{threeEras.presentEra.focusSummaryVi}</p>
              {threeEras.presentEra.activeMajorPeriod && (
                <p className="mt-1.5 mb-0 text-[11px] text-[#5B4036]">
                  <strong>Đại Hạn hiện hành:</strong> Cung {threeEras.presentEra.activeMajorPeriod.palaceName} (
                  {threeEras.presentEra.activeMajorPeriod.startAge}–{threeEras.presentEra.activeMajorPeriod.endAge}{' '}
                  tuổi) · <strong>Tháng {threeEras.presentEra.lunarMonth} ÂL:</strong> Cung{' '}
                  {threeEras.presentEra.lunarMonthPalaceName} ({threeEras.presentEra.lunarMonthPillarLabel}).
                </p>
              )}
            </div>

            <div className="print-avoid-break rounded-lg border border-[#DFC9A4] bg-[#FBF7F0] p-3.5 text-xs">
              <h3 className="m-0 font-heading text-sm font-bold text-[#8A6114]">
                3. Vị Lai &amp; Hậu Vận — Cửa Sổ Cơ Hội &amp; Phòng Bị
              </h3>
              <p className="mt-1.5 mb-0 leading-relaxed">{threeEras.futureEras.summaryVi}</p>
              {threeEras.futureEras.topOpportunityYears.length > 0 && (
                <p className="mt-1.5 mb-0 text-[11px] text-[#2B1814]">
                  <strong>Mốc thuận lợi nổi bật:</strong>{' '}
                  {threeEras.futureEras.topOpportunityYears
                    .slice(0, 3)
                    .map((m) => `${m.year} (${m.milestoneTag} · ${m.guidanceVi})`)
                    .join(' · ')}
                </p>
              )}
              {threeEras.futureEras.topCautionYears.length > 0 && (
                <p className="mt-1 mb-0 text-[11px] text-[#9E1B1B]">
                  <strong>Mốc cần thận trọng:</strong>{' '}
                  {threeEras.futureEras.topCautionYears
                    .slice(0, 2)
                    .map((m) => `${m.year} (${m.milestoneTag} · ${m.guidanceVi})`)
                    .join(' · ')}
                </p>
              )}
              <p className="mt-1.5 mb-0 text-[11px] text-[#5B4036]">
                <strong>Hậu vận ({threeEras.futureEras.lateLifeOutlook.thanPalaceName}):</strong>{' '}
                {threeEras.futureEras.lateLifeOutlook.summaryVi}
              </p>
            </div>

            <footer className="border-t border-[#DFC9A4] pt-3 text-center text-[10.5px] text-[#5B4036]">
              Hồ sơ lập theo phép cổ học {schoolLabel} · Giá trị tham chiếu định hướng tu dưỡng và quản trị nhịp vận,
              không mang tính định mệnh tuyệt đối.
            </footer>
          </section>
        </article>
      </div>
    </div>
  );
};

export default FullReportPrintModal;

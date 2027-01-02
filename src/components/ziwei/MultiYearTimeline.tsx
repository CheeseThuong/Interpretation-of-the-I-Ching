import React, { memo, useMemo, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Compass,
  Layers,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  computeDailyTemporalLayer,
  computeDecadeLifecycleForecast,
  computeFourLayerTransformations,
  computeMultiYearForecast,
  evaluateTransitDanger,
  getLifespanYearBounds,
  getVietnamCurrentYearMonth,
  type MultiYearForecastPoint,
  type ZiWeiChart,
} from '@/lib/ziwei';
import { cn } from '@/lib/utils';
import { SevereRiskAlertCard } from './SevereRiskAlertCard';

interface MultiYearTimelineProps {
  chart: ZiWeiChart;
  selectedYear: number;
  selectedLunarMonth: number;
  onSelectYear: (year: number) => void;
  onSelectLunarMonth?: (month: number) => void;
}

const MILESTONE_COLOR: Record<
  MultiYearForecastPoint['milestoneTag'],
  { barFill: string; pillCls: string }
> = {
  'Năm Vượng / Đột Phá': {
    barFill: 'var(--color-gold, #c69a3f)',
    pillCls: 'border-gold bg-accent text-gold-soft',
  },
  'Năm Chuyển Giao Đại Vận': {
    barFill: 'var(--color-primary, #8e2420)',
    pillCls: 'border-primary/60 bg-primary/15 text-primary',
  },
  'Năm Cần Phòng Thủ': {
    barFill: 'var(--color-cinnabar, #b8332a)',
    pillCls: 'border-cinnabar/50 bg-cinnabar-soft text-cinnabar-text',
  },
  'Ổn Định / Tích Lũy': {
    barFill: 'var(--color-muted-foreground, #8b7b66)',
    pillCls: 'border-border bg-card text-muted-foreground',
  },
};

const MultiYearTimelineInner: React.FC<MultiYearTimelineProps> = ({
  chart,
  selectedYear,
  selectedLunarMonth,
  onSelectYear,
  onSelectLunarMonth,
}) => {
  const { minYear, maxYear } = useMemo(() => getLifespanYearBounds(chart), [chart]);
  const currentVn = useMemo(() => getVietnamCurrentYearMonth(), []);

  const [viewMode, setViewMode] = useState<'ten_years' | 'decades'>('ten_years');
  const [windowStart, setWindowStart] = useState<number>(() =>
    Math.max(minYear, Math.min(maxYear - 9, selectedYear - 2)),
  );
  const [selectedLunarDay, setSelectedLunarDay] = useState<number>(1);

  const forecast = useMemo(
    () => computeMultiYearForecast(chart, windowStart, 10),
    [chart, windowStart],
  );

  const transitDanger = useMemo(
    () =>
      evaluateTransitDanger(chart, {
        targetYear: selectedYear,
        scanStartYear: forecast.startYear,
        scanEndYear: forecast.endYear,
      }),
    [chart, selectedYear, forecast.startYear, forecast.endYear],
  );

  const dangerByYear = useMemo(
    () => new Map(Object.values(transitDanger.allScannedYears).map((y) => [y.year, y])),
    [transitDanger.allScannedYears],
  );

  const dangerousDecadeByAge = useMemo(
    () => new Map(transitDanger.dangerousDecades.map((d) => [d.startAge, d])),
    [transitDanger.dangerousDecades],
  );

  const decades = useMemo(() => computeDecadeLifecycleForecast(chart), [chart]);

  const activeYearPoint = useMemo(
    () =>
      forecast.years.find((y) => y.year === selectedYear) ??
      computeMultiYearForecast(chart, selectedYear, 1).years[0],
    [chart, forecast.years, selectedYear],
  );

  const fourLayer = useMemo(
    () => computeFourLayerTransformations(chart, selectedYear, selectedLunarMonth),
    [chart, selectedYear, selectedLunarMonth],
  );

  const dailyInfo = useMemo(
    () => computeDailyTemporalLayer(chart, selectedYear, selectedLunarMonth, selectedLunarDay),
    [chart, selectedYear, selectedLunarMonth, selectedLunarDay],
  );

  // SVG Chart Geometry (pure lightweight SVG, 0 external chart libraries)
  const svgW = 760;
  const svgH = 235;
  const padL = 36;
  const padR = 20;
  const padT = 26;
  const padB = 42;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const pointsCount = viewMode === 'ten_years' ? forecast.years.length : decades.length;
  const slotW = pointsCount > 0 ? plotW / pointsCount : plotW;

  const yOf = (score: number) => padT + plotH - (Math.max(0, Math.min(100, score)) / 100) * plotH;

  const linePath = useMemo(() => {
    const scores =
      viewMode === 'ten_years'
        ? forecast.years.map((y) => y.overallScore)
        : decades.map((d) => d.score);
    return scores
      .map((sc, i) => {
        const cx = padL + i * slotW + slotW / 2;
        const cy = yOf(sc);
        return `${i === 0 ? 'M' : 'L'} ${cx.toFixed(1)} ${cy.toFixed(1)}`;
      })
      .join(' ');
  }, [viewMode, forecast.years, decades, slotW]);

  const shiftWindow = (delta: number) => {
    setWindowStart((prev) => Math.max(minYear, Math.min(maxYear - 9, prev + delta)));
  };

  return (
    <section
      aria-label="Biểu đồ vận trình đa niên và 10 đại vận cả đời"
      className="oriental-card space-y-4 p-4 sm:p-5 text-xs"
    >
      {/* Header & Mode Switch */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-gold-soft uppercase">
            <TrendingUp className="size-3.5 text-primary" aria-hidden="true" />
            Biểu Đồ Vận Trình Đa Niên &amp; Vòng Đời (Mọi Năm {minYear}–{maxYear})
          </div>
          <h3 className="m-0 font-heading text-lg font-bold text-foreground">
            {viewMode === 'ten_years'
              ? `Quét Nhanh 10 Năm (${forecast.startYear}–${forecast.endYear})`
              : 'Tổng Quan 10 Đại Vận Cả Đời'}
          </h3>
          <p className="m-0 text-[11px] text-muted-foreground">
            Bấm trực tiếp vào bất kỳ cột năm hoặc Đại Vận nào trên biểu đồ để xoay toàn bộ lá số &amp; luận giải sang đúng mốc đó ngay lập tức.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex rounded-xl border border-border bg-card-soft p-1">
            <button
              type="button"
              onClick={() => setViewMode('ten_years')}
              className={cn(
                'min-h-[34px] rounded-lg px-3 text-xs font-semibold transition-colors',
                viewMode === 'ten_years'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Chuỗi 10 Năm
            </button>
            <button
              type="button"
              onClick={() => setViewMode('decades')}
              className={cn(
                'min-h-[34px] rounded-lg px-3 text-xs font-semibold transition-colors',
                viewMode === 'decades'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              10 Đại Vận Cả Đời
            </button>
          </div>

          {viewMode === 'ten_years' && (
            <div className="inline-flex items-center gap-1">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => shiftWindow(-5)}
                disabled={windowStart <= minYear}
                aria-label="Xem 5 năm trước"
                className="h-9 px-2"
              >
                <ChevronLeft className="size-3.5" />
                5 năm
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setWindowStart(
                    Math.max(minYear, Math.min(maxYear - 9, currentVn.viewYear - 2)),
                  );
                  onSelectYear(currentVn.viewYear);
                }}
                className="h-9 px-2.5 text-xs"
              >
                Hiện tại ({currentVn.viewYear})
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => shiftWindow(5)}
                disabled={windowStart + 9 >= maxYear}
                aria-label="Xem 5 năm tiếp theo"
                className="h-9 px-2"
              >
                5 năm
                <ChevronRight className="size-3.5" />
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* SVG Interactive Bar + Curve Chart */}
      <div className="overflow-x-auto rounded-xl border border-border-gold/70 bg-card-soft/45 p-2.5">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="h-auto w-full min-w-[540px]"
          role="img"
          aria-label={
            viewMode === 'ten_years'
              ? `Biểu đồ điểm vận trình từ năm ${forecast.startYear} đến ${forecast.endYear}`
              : 'Biểu đồ điểm 10 Đại Vận cả đời'
          }
        >
          {/* Horizontal guide lines */}
          {[25, 50, 75, 100].map((val) => {
            const gy = yOf(val);
            return (
              <g key={val}>
                <line
                  x1={padL}
                  y1={gy}
                  x2={svgW - padR}
                  y2={gy}
                  stroke="currentColor"
                  strokeOpacity={val === 50 ? 0.22 : 0.1}
                  strokeDasharray={val === 50 ? '4 3' : '2 3'}
                />
                <text
                  x={padL - 6}
                  y={gy + 3}
                  textAnchor="end"
                  fontSize="10"
                  fill="currentColor"
                  opacity="0.55"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* Bars */}
          {viewMode === 'ten_years'
            ? forecast.years.map((pt, idx) => {
                const cx = padL + idx * slotW + slotW / 2;
                const barW = Math.max(22, slotW * 0.5);
                const topY = yOf(pt.overallScore);
                const barH = Math.max(4, padT + plotH - topY);
                const isSelected = pt.year === selectedYear;
                const meta = MILESTONE_COLOR[pt.milestoneTag];
                const yearDanger = dangerByYear.get(pt.year);
                const isCriticalYear = yearDanger?.riskLevel === 'critical';
                const isHighYear = yearDanger?.riskLevel === 'high';
                const barFill = isCriticalYear
                  ? '#7F1D1D'
                  : isHighYear
                    ? '#991B1B'
                    : meta.barFill;
                const dangerReasonList = yearDanger
                  ? [...yearDanger.triggeredFormations, ...yearDanger.convergedDoubleMalefics]
                      .slice(0, 3)
                      .join(' + ')
                  : '';
                const tooltipText = isCriticalYear && yearDanger
                  ? `Năm ${pt.year} (${pt.yearPillarLabel} · ${pt.lunarAge} tuổi) — Cảnh báo đỏ: ${dangerReasonList || yearDanger.warningHeadlineVi}. ${yearDanger.defensiveDirectiveVi}`
                  : isHighYear && yearDanger
                    ? `Năm ${pt.year} (${pt.yearPillarLabel} · ${pt.lunarAge} tuổi) — Cảnh báo cao (${pt.overallScore}đ): ${dangerReasonList || yearDanger.warningHeadlineVi}. ${yearDanger.defensiveDirectiveVi}`
                    : `${pt.year} (${pt.yearPillarLabel} · ${pt.lunarAge} tuổi): ${pt.overallScore}đ — ${pt.milestoneTag}`;

                return (
                  <g
                    key={pt.year}
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelectYear(pt.year)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectYear(pt.year);
                      }
                    }}
                    className="cursor-pointer"
                  >
                    <title>{tooltipText}</title>
                    <rect
                      x={cx - barW / 2}
                      y={topY}
                      width={barW}
                      height={barH}
                      rx={6}
                      fill={barFill}
                      fillOpacity={isSelected ? 0.94 : isCriticalYear ? 0.8 : isHighYear ? 0.68 : 0.42}
                      stroke={
                        isSelected
                          ? 'var(--color-primary, #8e2420)'
                          : isCriticalYear
                            ? '#7F1D1D'
                            : 'transparent'
                      }
                      strokeWidth={isSelected ? 2 : isCriticalYear ? 1.5 : 0}
                    />
                    <text
                      x={cx}
                      y={topY - 6}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight={isSelected || isCriticalYear ? '700' : '600'}
                      fill={isCriticalYear ? '#7F1D1D' : 'currentColor'}
                    >
                      {pt.overallScore}
                    </text>
                    {isCriticalYear ? (
                      <text
                        x={cx}
                        y={padT - 10}
                        textAnchor="middle"
                        fontSize="9"
                        fontWeight="700"
                        fill="#7F1D1D"
                      >
                        ⚠ ĐỎ
                      </text>
                    ) : pt.isMajorPeriodTransition ? (
                      <text
                        x={cx}
                        y={padT - 10}
                        textAnchor="middle"
                        fontSize="9"
                        fontWeight="700"
                        fill="var(--color-primary, #8e2420)"
                      >
                        ★ ĐV
                      </text>
                    ) : null}
                    <text
                      x={cx}
                      y={svgH - 22}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight={isSelected || isCriticalYear ? '700' : '600'}
                      fill={
                        isCriticalYear
                          ? '#7F1D1D'
                          : isSelected
                            ? 'var(--color-primary, #8e2420)'
                            : 'currentColor'
                      }
                    >
                      {pt.year}
                    </text>
                    <text
                      x={cx}
                      y={svgH - 8}
                      textAnchor="middle"
                      fontSize="9"
                      fill="currentColor"
                      opacity="0.65"
                    >
                      {pt.yearPillarLabel}
                    </text>
                  </g>
                );
              })
            : decades.map((d, idx) => {
                const cx = padL + idx * slotW + slotW / 2;
                const barW = Math.max(24, slotW * 0.52);
                const topY = yOf(d.score);
                const barH = Math.max(4, padT + plotH - topY);
                const isSelected = selectedYear >= d.startYear && selectedYear <= d.endYear;
                const dangerDecade = dangerousDecadeByAge.get(d.startAge);
                const isCritDecade = dangerDecade?.riskLevel === 'critical';
                const isHighDecade = dangerDecade?.riskLevel === 'high';

                return (
                  <g
                    key={d.index}
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelectYear(d.startYear)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectYear(d.startYear);
                      }
                    }}
                    className="cursor-pointer"
                  >
                    <title>
                      {dangerDecade
                        ? `Đại Vận ${d.startAge}–${d.endAge} tuổi (${d.startYear}–${d.endYear}) · Cung ${d.palaceName} — ${isCritDecade ? 'Cảnh báo đỏ' : 'Cảnh báo cao'}: ${dangerDecade.summaryVi}`
                        : `Đại Vận ${d.startAge}–${d.endAge} tuổi (${d.startYear}–${d.endYear}) · Cung ${d.palaceName}: ${d.score}đ (${d.tierLabel})`}
                    </title>
                    <rect
                      x={cx - barW / 2}
                      y={topY}
                      width={barW}
                      height={barH}
                      rx={6}
                      fill={
                        isCritDecade
                          ? '#7F1D1D'
                          : isHighDecade
                            ? '#991B1B'
                            : d.score >= 72
                              ? 'var(--color-gold, #c69a3f)'
                              : d.score <= 52
                                ? 'var(--color-cinnabar, #b8332a)'
                                : 'var(--color-primary, #8e2420)'
                      }
                      fillOpacity={isSelected ? 0.94 : isCritDecade ? 0.8 : 0.45}
                      stroke={
                        isSelected
                          ? 'var(--color-primary, #8e2420)'
                          : isCritDecade
                            ? '#7F1D1D'
                            : 'transparent'
                      }
                      strokeWidth={isSelected ? 2 : isCritDecade ? 1.5 : 0}
                    />
                    <text
                      x={cx}
                      y={topY - 6}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight={isSelected || isCritDecade ? '700' : '600'}
                      fill={isCritDecade ? '#7F1D1D' : 'currentColor'}
                    >
                      {d.score}
                    </text>
                    {isCritDecade && (
                      <text
                        x={cx}
                        y={padT - 10}
                        textAnchor="middle"
                        fontSize="9"
                        fontWeight="700"
                        fill="#7F1D1D"
                      >
                        ⚠ ĐỎ
                      </text>
                    )}
                    <text
                      x={cx}
                      y={svgH - 22}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight={isSelected ? '700' : '600'}
                      fill={isSelected ? 'var(--color-primary, #8e2420)' : 'currentColor'}
                    >
                      {d.startAge}–{d.endAge}
                    </text>
                    <text
                      x={cx}
                      y={svgH - 8}
                      textAnchor="middle"
                      fontSize="9"
                      fill="currentColor"
                      opacity="0.65"
                    >
                      {d.palaceName}
                    </text>
                  </g>
                );
              })}

          {/* Trend curve */}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="var(--color-primary, #8e2420)"
              strokeWidth="2"
              strokeOpacity="0.8"
            />
          )}
        </svg>
        <div className="mt-1.5 flex flex-wrap items-center gap-3 px-1 text-[10.5px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <span className="inline-block size-2.5 rounded-xs bg-[#7F1D1D]" />
            <strong className="text-foreground">⚠ Đỏ trầm:</strong> Cảnh báo đỏ (Hung hạn đa tầng — rê chuột xem lý do)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block size-2.5 rounded-xs bg-cinnabar" />
            Phòng thủ / Cảnh báo cao
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block size-2.5 rounded-xs bg-gold" />
            Năm vượng / Mở nhịp
          </span>
        </div>
      </div>

      {/* Severe Transit & Natal Risk Summary Card */}
      <SevereRiskAlertCard chart={chart} onSelectYear={onSelectYear} compact />

      {/* Selected Year 4-Axis Detail + Milestone Highlights */}
      {activeYearPoint && (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-2.5 rounded-xl border border-border-gold bg-card p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-heading text-sm font-bold text-foreground">
                Chi Tiết Năm {activeYearPoint.year} ({activeYearPoint.yearPillarLabel} · {activeYearPoint.lunarAge} tuổi âm)
              </div>
              <span
                className={cn(
                  'rounded-full border px-2.5 py-0.5 text-[10px] font-bold',
                  MILESTONE_COLOR[activeYearPoint.milestoneTag].pillCls,
                )}
              >
                {activeYearPoint.milestoneTag} · {activeYearPoint.overallScore}/100
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(
                [
                  { label: 'Sự nghiệp', value: activeYearPoint.axisScores.career },
                  { label: 'Tài chính', value: activeYearPoint.axisScores.finance },
                  { label: 'Tình cảm', value: activeYearPoint.axisScores.love },
                  { label: 'Sức khỏe', value: activeYearPoint.axisScores.health },
                ] as const
              ).map((ax) => (
                <div
                  key={ax.label}
                  className="rounded-lg border border-border/80 bg-card-soft/60 px-2.5 py-2"
                >
                  <div className="text-[10px] text-muted-foreground">{ax.label}</div>
                  <div className="mt-0.5 font-heading text-base font-bold text-foreground">
                    {ax.value}
                    <span className="text-[10px] font-normal text-muted-foreground">/100</span>
                  </div>
                </div>
              ))}
            </div>

            <p className="m-0 text-[11px] leading-relaxed text-muted-foreground">
              {activeYearPoint.highlightSummary}
            </p>

            {/* 4-Layer Triple/Stacked Convergence Badges */}
            {fourLayer.tripleConvergences.length > 0 && (
              <div className="space-y-1 border-t border-border/60 pt-2">
                <div className="inline-flex items-center gap-1 text-[10px] font-bold tracking-wider text-gold-soft uppercase">
                  <Layers className="size-3" />
                  Tứ Hóa 4 Tầng Hội Tụ (Tháng {selectedLunarMonth} ÂL/{selectedYear})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {fourLayer.tripleConvergences.slice(0, 4).map((tc) => (
                    <span
                      key={tc.id}
                      title={tc.summaryVi}
                      className={cn(
                        'rounded-md border px-2 py-0.5 text-[10px] font-semibold',
                        tc.polarity === 'cat'
                          ? 'border-gold bg-accent text-gold-soft'
                          : 'border-cinnabar/45 bg-cinnabar-soft text-cinnabar-text',
                      )}
                    >
                      {tc.label}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: 10-Year Milestones + Lưu Nhật Picker */}
          <div className="space-y-2.5 rounded-xl border border-border bg-card p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                <Sparkles className="size-3.5 text-gold" />
                Mốc Nổi Bật ({forecast.startYear}–{forecast.endYear})
              </span>
            </div>

            <div className="space-y-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => onSelectYear(forecast.peakYear.year)}
                className="flex w-full items-center justify-between rounded-lg border border-border-gold bg-accent/45 px-2.5 py-1.5 text-left hover:border-gold"
              >
                <span className="font-semibold text-gold-soft">
                  Đỉnh vượng: {forecast.peakYear.year} ({forecast.peakYear.yearPillarLabel})
                </span>
                <Badge variant="outline">{forecast.peakYear.overallScore}đ</Badge>
              </button>
              <button
                type="button"
                onClick={() => onSelectYear(forecast.cautionYear.year)}
                className="flex w-full items-center justify-between rounded-lg border border-cinnabar/35 bg-cinnabar-soft/45 px-2.5 py-1.5 text-left hover:border-cinnabar"
              >
                <span className="inline-flex items-center gap-1 font-semibold text-cinnabar-text">
                  <ShieldAlert className="size-3" />
                  Cần phòng thủ: {forecast.cautionYear.year} ({forecast.cautionYear.yearPillarLabel})
                </span>
                <Badge variant="outline">{forecast.cautionYear.overallScore}đ</Badge>
              </button>
              {forecast.transitionYears.length > 0 && (
                <div className="flex flex-wrap items-center gap-1 pt-0.5 text-[10px] text-muted-foreground">
                  <Compass className="size-3 text-primary" />
                  <span>Chuyển Đại Vận:</span>
                  {forecast.transitionYears.map((t) => (
                    <button
                      key={t.year}
                      type="button"
                      onClick={() => onSelectYear(t.year)}
                      className="rounded border border-primary/40 bg-primary/10 px-1.5 py-0.5 font-semibold text-primary hover:bg-primary/20"
                    >
                      {t.year} ({t.activeMajorPeriod?.palaceName})
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Lưu Nhật (Daily Layer) Selector */}
            <div className="space-y-1.5 border-t border-border/70 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="ziwei-luu-nhat-day"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-foreground"
                >
                  <Calendar className="size-3 text-primary" />
                  Lưu Nhật (Tháng {selectedLunarMonth} ÂL/{selectedYear}):
                </label>
                <div className="flex items-center gap-1.5">
                  {onSelectLunarMonth && (
                    <select
                      aria-label="Chọn tháng âm lịch xem Lưu Nhật"
                      value={selectedLunarMonth}
                      onChange={(e) => onSelectLunarMonth(Number(e.target.value))}
                      className="h-7 rounded-md border border-border bg-card-soft px-1.5 text-[11px] font-semibold text-foreground"
                    >
                      {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                        <option key={m} value={m}>
                          Th{m} ÂL
                        </option>
                      ))}
                    </select>
                  )}
                  <select
                    id="ziwei-luu-nhat-day"
                    value={selectedLunarDay}
                    onChange={(e) => setSelectedLunarDay(Number(e.target.value))}
                    className="h-7 rounded-md border border-border-gold bg-card px-2 text-[11px] font-semibold text-foreground"
                  >
                    {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={d}>
                        Mùng {d} ÂL
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <p className="m-0 text-[11px] leading-snug text-muted-foreground">
                <strong className="text-foreground">{dailyInfo.solarDateLabel}</strong> (Ngày{' '}
                <strong className="text-gold-soft">{dailyInfo.dayPillar.label}</strong>) → Lưu Nhật nhập cung{' '}
                <strong className="text-primary">{dailyInfo.palaceName}</strong> ({dailyInfo.branch}).
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export const MultiYearTimeline = memo(MultiYearTimelineInner);
MultiYearTimeline.displayName = 'MultiYearTimeline';

export default MultiYearTimeline;


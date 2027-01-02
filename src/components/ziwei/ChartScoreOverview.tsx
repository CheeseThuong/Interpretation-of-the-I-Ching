import React, { memo, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  ShieldAlert,
  Sparkles,
  Star,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  scoreOverallChart,
  type PalaceKey,
  type PalaceScoreResult,
  type PalaceScoreTier,
  type ZiWeiChart,
} from '@/lib/ziwei';
import { cn } from '@/lib/utils';
import { SevereRiskAlertCard } from './SevereRiskAlertCard';

interface ChartScoreOverviewProps {
  chart: ZiWeiChart;
  selectedPalaceKey?: PalaceKey;
  onSelectPalace: (key: PalaceKey) => void;
}

const TIER_BADGE_STYLE: Record<PalaceScoreTier, string> = {
  'Đại Cát': 'border-gold bg-accent text-gold-soft',
  'Khá Vững': 'border-border-gold bg-accent/55 text-foreground',
  'Trung Bình': 'border-border bg-card-soft text-foreground',
  'Áp Lực / Hung Tượng': 'border-cinnabar/45 bg-cinnabar-soft/60 text-cinnabar-text',
  'Đại Hung / Rủi Ro Cao': 'border-red-800/75 bg-red-950/15 text-red-800 dark:border-red-400/60 dark:bg-red-950/50 dark:text-red-300',
};

const TIER_BAR_COLOR: Record<PalaceScoreTier, string> = {
  'Đại Cát': 'bg-gold',
  'Khá Vững': 'bg-primary',
  'Trung Bình': 'bg-gold/70',
  'Áp Lực / Hung Tượng': 'bg-cinnabar/80',
  'Đại Hung / Rủi Ro Cao': 'bg-red-800 dark:bg-red-500',
};

const ChartScoreOverviewInner: React.FC<ChartScoreOverviewProps> = ({
  chart,
  selectedPalaceKey,
  onSelectPalace,
}) => {
  const report = useMemo(() => scoreOverallChart(chart), [chart]);
  const [expandedKey, setExpandedKey] = useState<PalaceKey | null>(
    report.palaces.worstPalaces[0]?.palaceKey ?? null,
  );

  // Pure SVG 5-Pillar Radar Chart Geometry
  const size = 260;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 84;
  const count = report.pillars.length;

  const polar = (idx: number, ratio: number) => {
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / count;
    return {
      x: cx + Math.cos(angle) * radius * ratio,
      y: cy + Math.sin(angle) * radius * ratio,
    };
  };

  const dataPoints = report.pillars
    .map((pil, i) => {
      const pt = polar(i, pil.score / 100);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');

  const renderPalaceRow = (item: PalaceScoreResult) => {
    const isExpanded = expandedKey === item.palaceKey;
    const isFocused = selectedPalaceKey === item.palaceKey;

    return (
      <div
        key={item.palaceKey}
        className={cn(
          'rounded-xl border transition-colors',
          isFocused
            ? 'border-primary bg-primary/5'
            : item.isTopBest
              ? 'border-border-gold bg-accent/25'
              : item.isBottomCaution
                ? 'border-cinnabar/35 bg-cinnabar-soft/20'
                : 'border-border bg-card',
        )}
      >
        <div className="flex flex-wrap items-center gap-2 px-3 py-2.5">
          <button
            type="button"
            onClick={() => onSelectPalace(item.palaceKey)}
            className="flex min-w-[155px] flex-1 items-center gap-2 text-left"
          >
            <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-card-soft font-mono text-[11px] font-bold text-foreground">
              #{item.rank}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-heading text-sm font-bold text-foreground hover:text-primary">
                  Cung {item.palaceName}
                </span>
                <span className="text-[10px] text-muted-foreground">({item.stemBranch})</span>
                {item.isTopBest && (
                  <span className="inline-flex items-center gap-0.5 rounded bg-gold/25 px-1.5 py-0.5 text-[9px] font-bold text-gold-soft">
                    <Star className="size-2.5" />
                    {item.rank === 1 ? 'Đẹp nhất' : 'Top 2 sáng'}
                  </span>
                )}
                {item.isBottomCaution && (
                  <span className="inline-flex items-center gap-0.5 rounded bg-cinnabar/15 px-1.5 py-0.5 text-[9px] font-bold text-cinnabar-text">
                    <AlertTriangle className="size-2.5" />
                    {item.rank === 12 ? 'Cần lưu tâm nhất' : 'Cần gia cố'}
                  </span>
                )}
              </div>
              <div className="mt-1 h-2 w-full max-w-[260px] overflow-hidden rounded-full bg-card-soft">
                <div
                  className={cn('h-full rounded-full transition-all', TIER_BAR_COLOR[item.tier])}
                  style={{ width: `${item.score}%` }}
                />
              </div>
            </div>
          </button>

          <div className="flex items-center gap-2">
            <span
              className={cn(
                'rounded-full border px-2 py-0.5 text-[10px] font-bold',
                TIER_BADGE_STYLE[item.tier],
              )}
            >
              {item.tier}
            </span>
            <strong className="w-10 text-right font-heading text-base font-bold text-foreground">
              {item.score}
            </strong>
            <button
              type="button"
              onClick={() => setExpandedKey(isExpanded ? null : item.palaceKey)}
              aria-label={`Xem giải trình điểm cung ${item.palaceName}`}
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-border bg-card-soft text-muted-foreground hover:border-gold hover:text-foreground"
            >
              {isExpanded ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
            </button>
          </div>
        </div>

        {isExpanded && (
          <div className="space-y-2.5 border-t border-border/70 bg-card-soft/45 px-3.5 py-3 text-[11px]">
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-5">
              {item.layers.map((layer) => (
                <div key={layer.id} className="rounded-lg border border-border/70 bg-card p-2">
                  <div className="flex items-center justify-between gap-1 text-[10px] font-semibold text-muted-foreground">
                    <span>{layer.label}</span>
                    <span>{layer.weightPercent}%</span>
                  </div>
                  <div className="mt-0.5 font-heading text-sm font-bold text-foreground">
                    {layer.rawScore}đ{' '}
                    <span className="text-[10px] font-normal text-gold-soft">
                      (+{layer.weightedContribution})
                    </span>
                  </div>
                  <p className="mt-0.5 mb-0 text-[10px] leading-snug text-muted-foreground">
                    {layer.detail}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="rounded-lg border border-border-gold/70 bg-accent/30 p-2.5">
                <div className="font-semibold text-gold-soft">Yếu tố cộng điểm</div>
                <ul className="mt-1 mb-0 list-disc space-y-0.5 pl-4 text-foreground/90">
                  {item.positiveFactors.slice(0, 4).map((f, idx) => (
                    <li key={idx}>{f}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-cinnabar/35 bg-cinnabar-soft/30 p-2.5">
                <div className="font-semibold text-cinnabar-text">Yếu tố trừ điểm / lưu tâm</div>
                <ul className="mt-1 mb-0 list-disc space-y-0.5 pl-4 text-foreground/90">
                  {item.negativeFactors.slice(0, 4).map((f, idx) => (
                    <li key={idx}>{f}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-2.5 py-2">
              <span className="text-foreground">
                <strong className="text-primary">Lời khuyên:</strong> {item.shortAdvice}
              </span>
              <button
                type="button"
                onClick={() => onSelectPalace(item.palaceKey)}
                className="font-semibold text-primary underline underline-offset-2"
              >
                Mở chi tiết cung {item.palaceName} →
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <section
      id="ziwei-score-panel"
      aria-label="Hệ thống chấm điểm lá số tổng thể và xếp hạng 12 cung"
      className="space-y-5 text-xs"
    >
      {/* Severe Risk & Dangerous Transit Alert Card (Candid — Never Whitewashed) */}
      <SevereRiskAlertCard chart={chart} onSelectPalace={onSelectPalace} />

      {/* Top Card: Overall Chart Score + 5-Pillar SVG Radar Chart */}
      <div className="oriental-card-gold grid grid-cols-1 gap-5 p-4 sm:p-5 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-gold-soft uppercase">
                <Award className="size-3.5 text-primary" aria-hidden="true" />
                Chấm Điểm Tổng Thể Lá Số &amp; 5 Trụ Cột Đời Sống
              </div>
              <h2 className="m-0 font-heading text-xl font-bold text-foreground sm:text-2xl">
                {report.overallScore}
                <span className="text-sm font-normal text-muted-foreground">/100 điểm</span> ·{' '}
                <span className="text-primary">{report.tier}</span>
              </h2>
              <p className="m-0 text-[11px] text-muted-foreground">
                Điểm 5 trụ cột nền: <strong className="text-foreground">{report.basePillarScore}đ</strong> · Điều chỉnh Cách Cục toàn bàn:{' '}
                <strong className="text-foreground">
                  {report.patternAdjustment >= 0 ? `+${report.patternAdjustment}` : report.patternAdjustment}đ
                </strong>
              </p>
            </div>

            <Badge variant="outline" className="border-gold bg-accent px-3 py-1 text-xs font-bold text-gold-soft">
              <Compass className="mr-1.5 size-3.5" />
              {report.menhThanBalance.trajectoryLabel}
            </Badge>
          </div>

          {/* Mệnh – Thân Balance Bar */}
          <div className="rounded-xl border border-border-gold bg-card p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-foreground">
                Cân bằng trục Mệnh ({report.menhThanBalance.menhScore}đ) ↔ An Thân tại{' '}
                {report.menhThanBalance.thanPalaceName} ({report.menhThanBalance.thanScore}đ)
              </span>
              <span className="text-[11px] font-bold text-primary">
                {report.menhThanBalance.delta >= 0
                  ? `+${report.menhThanBalance.delta}đ hậu vận`
                  : `${report.menhThanBalance.delta}đ tiền vận trội`}
              </span>
            </div>
            <p className="mt-1 mb-0 text-[11px] leading-relaxed text-muted-foreground">
              {report.menhThanBalance.explanationVi}
            </p>
          </div>

          {/* Top 3 Strengths & Top 3 Watchouts */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="rounded-xl border border-border-gold/75 bg-accent/35 p-3">
              <div className="inline-flex items-center gap-1.5 font-semibold text-gold-soft">
                <CheckCircle2 className="size-3.5" />
                3 Điểm Mạnh Nổi Bật Nhất
              </div>
              <ul className="mt-1.5 mb-0 list-disc space-y-1 pl-4 text-[11px] leading-snug text-foreground/95">
                {report.top3Strengths.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-cinnabar/40 bg-cinnabar-soft/35 p-3">
              <div className="inline-flex items-center gap-1.5 font-semibold text-cinnabar-text">
                <ShieldAlert className="size-3.5" />
                3 Điểm Cần Lưu Tâm Nhất
              </div>
              <ul className="mt-1.5 mb-0 list-disc space-y-1 pl-4 text-[11px] leading-snug text-foreground/95">
                {report.top3Watchouts.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Right: 5-Pillar SVG Radar Chart + Breakdown */}
        <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-border-gold/70 bg-card p-3.5">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="h-56 w-56 max-w-full"
            role="img"
            aria-label="Biểu đồ mạng nhện 5 trụ cột tổng thể lá số"
          >
            {[0.25, 0.5, 0.75, 1].map((r) => {
              const ringPts = Array.from({ length: count }, (_, i) => {
                const pt = polar(i, r);
                return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
              }).join(' ');
              return (
                <polygon
                  key={r}
                  points={ringPts}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity={r === 1 ? 0.28 : 0.14}
                  strokeWidth="1"
                />
              );
            })}

            {report.pillars.map((pil, i) => {
              const edge = polar(i, 1);
              const labelPt = polar(i, 1.24);
              return (
                <g key={pil.id}>
                  <line
                    x1={cx}
                    y1={cy}
                    x2={edge.x}
                    y2={edge.y}
                    stroke="currentColor"
                    strokeOpacity="0.16"
                    strokeWidth="1"
                  />
                  <text
                    x={labelPt.x}
                    y={labelPt.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize="10"
                    fontWeight="700"
                    fill="currentColor"
                  >
                    {pil.shortLabel} ({pil.score})
                  </text>
                </g>
              );
            })}

            <polygon
              points={dataPoints}
              fill="var(--color-gold, #c69a3f)"
              fillOpacity="0.28"
              stroke="var(--color-primary, #8e2420)"
              strokeWidth="2"
            />
            {report.pillars.map((pil, i) => {
              const pt = polar(i, pil.score / 100);
              return (
                <circle
                  key={pil.id}
                  cx={pt.x}
                  cy={pt.y}
                  r="4"
                  fill="var(--color-primary, #8e2420)"
                />
              );
            })}
          </svg>

          <div className="grid w-full grid-cols-1 gap-1.5 text-[11px]">
            {report.pillars.map((pil) => (
              <div
                key={pil.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-card-soft/55 px-2.5 py-1.5"
              >
                <span className="font-medium text-foreground">
                  {pil.label} <span className="text-[10px] text-muted-foreground">({pil.weightPercent}%)</span>
                </span>
                <strong className="font-heading text-sm text-primary">{pil.score}đ</strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Ranked 12 Palaces Table with Expandable Transparent 5-Layer Breakdown */}
      <div className="oriental-card space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="m-0 inline-flex items-center gap-1.5 font-heading text-lg font-bold text-foreground">
              <Sparkles className="size-4 text-gold" aria-hidden="true" />
              Bảng Xếp Hạng 12 Cung (Đẹp Nhất → Cần Lưu Tâm Nhất)
            </h3>
            <p className="mt-0.5 mb-0 text-[11px] text-muted-foreground">
              Bấm vào tên cung để tập trung thẳng lên lá số, hoặc bấm mũi tên để xem giải trình minh bạch từng lớp điểm cộng/trừ.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="outline" className="border-gold bg-accent text-gold-soft">
              Đẹp nhất: {report.palaces.bestPalaces[0].palaceName} ({report.palaces.bestPalaces[0].score}đ)
            </Badge>
            <Badge variant="outline" className="border-cinnabar/45 bg-cinnabar-soft text-cinnabar-text">
              Cần lưu tâm nhất: {report.palaces.worstPalaces[0].palaceName} ({report.palaces.worstPalaces[0].score}đ)
            </Badge>
          </div>
        </div>

        <div className="space-y-2">{report.palaces.ranked.map(renderPalaceRow)}</div>
      </div>
    </section>
  );
};

export const ChartScoreOverview = memo(ChartScoreOverviewInner);
ChartScoreOverview.displayName = 'ChartScoreOverview';

export default ChartScoreOverview;


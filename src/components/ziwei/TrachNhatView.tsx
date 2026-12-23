import React, { useMemo, useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Image as ImageIcon,
  Info,
  ShieldAlert,
  Star,
  SunMedium,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  ELECTIONAL_PURPOSES,
  evaluateTrachNhatDay,
  evaluateTrachNhatMonth,
  type ElectionalPurpose,
  type ScoreTier,
} from '@/lib/electional/trachNhatEngine';
import type { ZiWeiChart } from '@/lib/ziwei';
import { cn } from '@/lib/utils';
import { ModuleAiAdvisor } from '@/components/ai/ModuleAiAdvisor';
import { buildTrachNhatContext } from '@/lib/ai/ziweiContextBuilder';
import { exportSummaryCardPng } from '@/utils/export/exportSummaryCardPng';

interface TrachNhatViewProps {
  chart?: ZiWeiChart | null;
  profileId?: string;
}

const WEEKDAY_HEADERS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'] as const;

function tierBadgeStyle(tier: ScoreTier): string {
  switch (tier) {
    case 'Đại Cát':
      return 'border-primary bg-primary text-primary-foreground';
    case 'Cát Lợi':
      return 'border-gold bg-accent text-foreground font-bold';
    case 'Bình Hòa':
      return 'border-border-gold bg-card-soft text-foreground';
    case 'Nên Thận Trọng':
      return 'border-cinnabar/50 bg-cinnabar-soft text-cinnabar-text';
  }
}

function heatmapCellStyle(score: number, isSelected: boolean): string {
  if (isSelected) {
    return 'border-2 border-primary bg-primary text-primary-foreground shadow-sm';
  }
  if (score >= 85) {
    return 'border-primary/65 bg-primary/14 text-foreground hover:border-primary';
  }
  if (score >= 65) {
    return 'border-gold/70 bg-accent/70 text-foreground hover:border-gold';
  }
  if (score >= 40) {
    return 'border-border bg-card text-foreground hover:border-gold/70';
  }
  return 'border-cinnabar/35 bg-cinnabar-soft/55 text-muted-foreground hover:border-cinnabar';
}

export const TrachNhatView: React.FC<TrachNhatViewProps> = ({ chart, profileId }) => {
  const now = useMemo(() => new Date(), []);
  const [day, setDay] = useState(now.getDate());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [purpose, setPurpose] = useState<ElectionalPurpose>('khai_truong');

  const ownerYearBranchIdx = chart?.pillars.year.branchIdx;
  const ownerElement = chart?.banMenh.element;

  const result = useMemo(() => {
    try {
      const clampedDay = Math.min(day, new Date(year, month, 0).getDate());
      return {
        data: evaluateTrachNhatDay({
          year,
          month,
          day: clampedDay,
          purpose,
          ownerYearBranchIdx,
          ownerElement,
        }),
        error: null,
      };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : 'Ngày không hợp lệ.' };
    }
  }, [day, month, year, purpose, ownerYearBranchIdx, ownerElement]);

  const monthHeatmap = useMemo(
    () =>
      evaluateTrachNhatMonth({
        year,
        month,
        purpose,
        ownerYearBranchIdx,
        ownerElement,
      }),
    [year, month, purpose, ownerYearBranchIdx, ownerElement],
  );

  const firstWeekday = monthHeatmap.days[0]?.weekday ?? 0;

  const shiftMonth = (delta: number) => {
    const dt = new Date(year, month - 1 + delta, 1);
    setYear(dt.getFullYear());
    setMonth(dt.getMonth() + 1);
    setDay(1);
  };

  const handleExportCard = () => {
    if (!result.data) return;
    const d = result.data;
    exportSummaryCardPng({
      fileName: `chudich-ngay-dep-${d.solarDate.day}-${d.solarDate.month}-${d.solarDate.year}.png`,
      categoryLabel: 'Ngày Giờ Đẹp · Trạch Nhật Cá Nhân Hóa',
      title: `Ngày ${d.dayPillar.label} (${d.solarDate.day}/${d.solarDate.month}/${d.solarDate.year})`,
      subtitle: `Âm lịch ${d.lunarDate.day}/${d.lunarDate.month}/${d.lunarDate.year} · ${d.purposeLabel}`,
      score: d.score,
      scoreTier: d.scoreTier,
      highlights: [
        { label: 'Thập Nhị Trực', value: `Trực ${d.officer.name} (${d.officer.meaning})` },
        { label: 'Hoàng / Hắc Đạo', value: d.dayStar.name },
        { label: 'Nhị Thập Bát Tú', value: d.mansion28.name },
        { label: 'Hướng Xuất Hành', value: `Hỷ: ${d.hyThanDirection} · Tài: ${d.taiThanDirection}` },
        {
          label: 'Giờ Vàng',
          value:
            d.allHours
              .filter((h) => h.isHoangDao)
              .slice(0, 3)
              .map((h) => `${h.branch} (${h.score}%)`)
              .join(', ') || 'Xem chi tiết',
        },
        {
          label: 'Hồ Sơ Đối Chiếu',
          value: chart
            ? `${chart.input.fullName || 'Mệnh chủ'} (${chart.pillars.year.label})`
            : 'Tra cứu chung',
        },
      ],
      bullets: [
        `Nên làm: ${d.suitableTasks.slice(0, 3).join(' · ')}`,
        `Nên tránh: ${d.avoidTasks.slice(0, 2).join(' · ')}`,
        d.ownerClashNote,
      ],
    });
  };

  const d = result.data;
  const gaugeRadius = 46;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeDashOffset = d
    ? gaugeCircumference * (1 - Math.max(0, Math.min(100, d.score)) / 100)
    : gaugeCircumference;

  return (
    <div className="space-y-5">
      {/* Header + Purpose Filter + Month Navigation */}
      <div className="oriental-card-gold space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-gold-soft uppercase">
              <CalendarCheck className="size-4 text-primary" />
              Ngày Giờ Đẹp (0–100%) · Trạch Nhật Cá Nhân Hóa
            </div>
            <p className="m-0 text-xs text-muted-foreground">
              {chart ? (
                <>
                  Đang tự động đồng bộ hồ sơ{' '}
                  <strong className="text-foreground">{chart.input.fullName || 'Mệnh chủ'}</strong> (Tuổi{' '}
                  <strong>{chart.pillars.year.label}</strong> · Mệnh <strong>{chart.banMenh.name}</strong>).
                </>
              ) : (
                'Chấm điểm minh bạch 0–100% từ Hoàng Đạo, Thập Nhị Trực, Nhị Thập Bát Tú và Cát/Hung Tinh.'
              )}
            </p>
          </div>
          {d && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleExportCard}
              className="h-9 text-xs font-semibold"
            >
              <ImageIcon className="mr-1.5 size-3.5 text-primary" />
              Tải thẻ Ngày Đẹp (PNG)
            </Button>
          )}
        </div>

        {/* Bộ lọc "Tìm Ngày Đẹp Theo Việc" + Chọn Tháng/Năm */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1.5fr_auto_auto]">
          <div>
            <label htmlFor="tn-purpose" className="mb-1 block text-xs font-medium text-muted-foreground">
              Chọn mục đích công việc (Lọc Top ngày đẹp cả tháng)
            </label>
            <select
              id="tn-purpose"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value as ElectionalPurpose)}
              className="h-10 w-full rounded-xl border border-input bg-card px-3 text-xs font-semibold text-foreground"
            >
              {(Object.keys(ELECTIONAL_PURPOSES) as ElectionalPurpose[]).map((k) => (
                <option key={k} value={k}>
                  {ELECTIONAL_PURPOSES[k].label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end gap-1.5">
            <button
              type="button"
              aria-label="Tháng trước"
              onClick={() => shiftMonth(-1)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-input bg-card hover:border-gold"
            >
              <ChevronLeft className="size-4" />
            </button>
            <div className="flex h-10 min-w-[132px] items-center justify-center rounded-xl border border-border-gold bg-background px-3 text-xs font-bold text-foreground">
              Tháng {String(month).padStart(2, '0')} / {year}
            </div>
            <button
              type="button"
              aria-label="Tháng sau"
              onClick={() => shiftMonth(1)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-input bg-card hover:border-gold"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          <div className="flex items-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setDay(now.getDate());
                setMonth(now.getMonth() + 1);
                setYear(now.getFullYear());
              }}
              className="h-10 w-full text-xs sm:w-auto"
            >
              Về hôm nay
            </Button>
          </div>
        </div>

        {/* Top Best Days in Month for Chosen Purpose */}
        <div className="space-y-1.5 border-t border-border/70 pt-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <Star className="size-3.5 text-gold" />
            <span>
              Top ngày đẹp nhất Tháng {month}/{year} cho “{ELECTIONAL_PURPOSES[purpose].shortLabel}”:
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {monthHeatmap.topBestDays.map((td) => {
              const active = td.day === day;
              return (
                <button
                  key={td.day}
                  type="button"
                  onClick={() => setDay(td.day)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors',
                    active
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border-gold bg-card text-foreground hover:border-primary',
                  )}
                >
                  <span>
                    {String(td.day).padStart(2, '0')}/{String(td.month).padStart(2, '0')}
                  </span>
                  <span className="opacity-75">({td.dayCanChi})</span>
                  <span
                    className={cn(
                      'rounded px-1.5 py-0.5 text-[10px] font-bold',
                      active ? 'bg-background/20 text-primary-foreground' : 'bg-primary/12 text-primary',
                    )}
                  >
                    {td.score}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Monthly Heatmap Calendar + Selected Day Detail (0-100% Gauge) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.08fr_1fr]">
        {/* Left: Monthly % Heatmap Calendar */}
        <div className="oriental-card space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="m-0 font-heading text-base font-bold text-foreground">
              Lịch Tháng Cát Hung (Heatmap % Tháng {month}/{year})
            </h3>
            <div className="flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <span className="inline-block size-2.5 rounded-sm bg-primary/30 border border-primary" />
                ≥85% Đại Cát
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block size-2.5 rounded-sm bg-accent border border-gold" />
                65–84% Cát Lợi
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block size-2.5 rounded-sm bg-cinnabar-soft border border-cinnabar/40" />
                &lt;40% Thận Trọng
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-muted-foreground">
            {WEEKDAY_HEADERS.map((w) => (
              <div key={w} className="py-1">
                {w}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: firstWeekday }).map((_, i) => (
              <div key={`blank-${i}`} aria-hidden="true" />
            ))}
            {monthHeatmap.days.map((cell) => {
              const isSelected = cell.day === (d?.solarDate.day ?? day);
              return (
                <button
                  key={cell.day}
                  type="button"
                  onClick={() => setDay(cell.day)}
                  aria-label={`Ngày ${cell.day}/${cell.month} — Điểm ${cell.score}% (${cell.scoreTier})`}
                  className={cn(
                    'flex min-h-[58px] flex-col items-center justify-between rounded-xl border p-1.5 text-center transition-all',
                    heatmapCellStyle(cell.score, isSelected),
                  )}
                >
                  <div className="flex w-full items-center justify-between text-[11px] leading-none">
                    <strong className="font-mono text-xs">{cell.day}</strong>
                    <span className="text-[9px] opacity-75">
                      {cell.lunarDay}/{cell.lunarMonth}
                    </span>
                  </div>
                  <span
                    className={cn(
                      'rounded px-1 py-0.5 font-mono text-[10px] font-bold leading-none',
                      isSelected
                        ? 'bg-background/20 text-primary-foreground'
                        : cell.score >= 85
                          ? 'bg-primary text-primary-foreground'
                          : cell.score >= 65
                            ? 'bg-gold/25 text-foreground'
                            : 'bg-background/70 text-muted-foreground',
                    )}
                  >
                    {cell.score}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Selected Day Circular 0-100% Score & Breakdown */}
        {d && (
          <div className="oriental-card space-y-4 p-4 sm:p-5 text-xs">
            <div className="flex flex-wrap items-center gap-4 border-b border-border pb-4">
              {/* SVG Circular Gauge */}
              <div className="relative flex size-28 shrink-0 items-center justify-center">
                <svg viewBox="0 0 112 112" className="size-28 -rotate-90" aria-hidden="true">
                  <circle
                    cx="56"
                    cy="56"
                    r={gaugeRadius}
                    fill="none"
                    stroke="var(--border)"
                    strokeWidth="9"
                  />
                  <circle
                    cx="56"
                    cy="56"
                    r={gaugeRadius}
                    fill="none"
                    stroke={d.score >= 65 ? 'var(--primary)' : 'var(--gold)'}
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={gaugeCircumference}
                    strokeDashoffset={gaugeDashOffset}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-heading text-2xl font-bold leading-none text-primary">
                    {d.score}%
                  </span>
                  <span className="mt-1 text-[10px] font-bold text-gold-soft">{d.scoreTier}</span>
                </div>
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h3 className="m-0 font-heading text-lg font-bold text-foreground">
                    Ngày {d.dayPillar.label}
                  </h3>
                  <span className={cn('rounded-full border px-2.5 py-0.5 text-[11px] font-bold', tierBadgeStyle(d.scoreTier))}>
                    {d.scoreTier}
                  </span>
                </div>
                <p className="m-0 text-muted-foreground">
                  Dương lịch: <strong>{d.solarDate.day}/{d.solarDate.month}/{d.solarDate.year}</strong> · Âm lịch:{' '}
                  <strong>
                    {d.lunarDate.day}/{d.lunarDate.month}
                    {d.lunarDate.isLeap ? ' nhuận' : ''}/{d.lunarDate.year}
                  </strong>
                </p>
                <p className="m-0 text-muted-foreground">
                  Tiết khí: <strong>{d.solarTerm}</strong> · Trực <strong>{d.officer.name}</strong> · Tú{' '}
                  <strong>{d.mansion28.name}</strong>
                </p>
                <p className="m-0 font-medium text-foreground">{d.scoreSummary}</p>
              </div>
            </div>

            {/* Transparent Score Breakdown */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold tracking-wider text-gold-soft uppercase">
                Bảng phân rã điểm số (Minh bạch 100% quy tắc)
              </div>
              <div className="space-y-1">
                {d.scoreBreakdown.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-2 rounded-lg border border-border/80 bg-card-soft/50 px-2.5 py-1.5"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-foreground">{item.label}</div>
                      <div className="text-[11px] text-muted-foreground">{item.reason}</div>
                    </div>
                    <span
                      className={cn(
                        'shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px] font-bold',
                        item.delta >= 0
                          ? 'bg-gold/20 text-gold-soft'
                          : 'bg-cinnabar-soft text-cinnabar-text',
                      )}
                    >
                      {item.delta > 0 ? `+${item.delta}` : item.delta}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Directions & Quick Personal Indicators */}
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-border-gold bg-accent/35 p-3">
              <div>
                <div className="inline-flex items-center gap-1 text-[10px] font-bold text-gold-soft uppercase">
                  <Compass className="size-3" /> Hướng Xuất Hành
                </div>
                <div className="mt-0.5 font-semibold text-foreground">
                  Hỷ Thần: {d.hyThanDirection} · Tài Thần: {d.taiThanDirection}
                </div>
              </div>
              <div>
                <div className="inline-flex items-center gap-1 text-[10px] font-bold text-gold-soft uppercase">
                  <SunMedium className="size-3" aria-hidden="true" /> Màu &amp; Số Hài Hòa
                </div>
                <div className="mt-0.5 font-semibold text-foreground">
                  {d.luckyColors.slice(0, 2).join(', ')} · Số {d.luckyNumbers.join(', ')}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Should-Do vs Avoid Tasks */}
      {d && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="oriental-card space-y-2.5 p-4 text-xs">
            <div className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground">
              <CheckCircle2 className="size-4 text-gold" />
              Phù hợp làm điều gì trong ngày này?
            </div>
            <ul className="m-0 space-y-1.5 pl-4 text-foreground">
              {d.suitableTasks.map((t, idx) => (
                <li key={idx}>{t}</li>
              ))}
            </ul>
            {d.auspiciousStars.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-1">
                {d.auspiciousStars.map((st, idx) => (
                  <Badge key={idx} variant="secondary" className="text-[10px]">
                    {st}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="oriental-card space-y-2.5 p-4 text-xs">
            <div className="inline-flex items-center gap-1.5 text-sm font-bold text-cinnabar-text">
              <ShieldAlert className="size-4 text-cinnabar" />
              Nên kiêng kỵ hoặc thận trọng điều gì?
            </div>
            <ul className="m-0 space-y-1.5 pl-4 text-foreground">
              {d.avoidTasks.map((t, idx) => (
                <li key={idx}>{t}</li>
              ))}
            </ul>
            {d.inauspiciousStars.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-1">
                {d.inauspiciousStars.map((st, idx) => (
                  <span
                    key={idx}
                    className="rounded-full border border-cinnabar/40 bg-cinnabar-soft px-2 py-0.5 text-[10px] font-semibold text-cinnabar-text"
                  >
                    {st}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Full 12 Can Chi Hours with Individual % Scores */}
      {d && (
        <div className="oriental-card space-y-3 p-4 sm:p-5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 font-heading text-base font-bold text-foreground">
              <Clock className="size-4 text-primary" />
              Chi Tiết 12 Khung Giờ Can Chi Trong Ngày (Tý → Hợi)
            </div>
            <span className="text-[11px] text-muted-foreground">
              6 Giờ Hoàng Đạo có chỉ số % nổi bật — ưu tiên chọn Khung Giờ Vàng
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {d.allHours.map((h) => (
              <div
                key={h.branchIdx}
                className={cn(
                  'flex flex-col justify-between gap-1.5 rounded-xl border p-3',
                  h.isGoldenHour
                    ? 'border-primary/70 bg-primary/8'
                    : h.isHoangDao
                      ? 'border-border-gold bg-accent/40'
                      : 'border-border bg-card-soft/45',
                )}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div>
                    <strong className="text-foreground">Giờ {h.branch}</strong>{' '}
                    <span className="text-[11px] text-muted-foreground">({h.rangeLabel})</span>
                  </div>
                  <span
                    className={cn(
                      'rounded px-1.5 py-0.5 font-mono text-[11px] font-bold',
                      h.isGoldenHour
                        ? 'bg-primary text-primary-foreground'
                        : h.isHoangDao
                          ? 'bg-gold/25 text-foreground'
                          : 'bg-background text-muted-foreground',
                    )}
                  >
                    {h.score}%
                  </span>
                </div>

                <div className="h-1.5 w-full overflow-hidden rounded-full bg-background">
                  <div
                    className={cn(
                      'h-full rounded-full',
                      h.isHoangDao ? 'bg-primary' : 'bg-muted-foreground/45',
                    )}
                    style={{ width: `${h.score}%` }}
                  />
                </div>

                <div className="flex items-center justify-between gap-1 text-[10px]">
                  <span className={cn('font-bold', h.isHoangDao ? 'text-gold-soft' : 'text-muted-foreground')}>
                    {h.isGoldenHour ? '★ Giờ Vàng Hoàng Đạo' : h.isHoangDao ? `Hoàng Đạo · ${h.starLabel}` : 'Giờ Hắc Đạo'}
                  </span>
                </div>
                <p className="m-0 text-[11px] leading-snug text-muted-foreground">{h.suggestedUse}</p>
              </div>
            ))}
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-border bg-card-soft/50 p-2.5 text-[11px] text-muted-foreground">
            <Info className="mt-0.5 size-3.5 shrink-0 text-gold-soft" />
            <span>{d.practicalReminder}</span>
          </div>
        </div>
      )}

      {/* AI Interpretation Advisor (when active chart is present) */}
      {d && chart && (
        <ModuleAiAdvisor
          mode="trach_nhat"
          scopeId={chart.chartId}
          subKey={`${d.solarDate.year}_${d.solarDate.month}_${d.solarDate.day}_${purpose}`}
          profileId={profileId}
          chartId={chart.chartId}
          targetYear={d.solarDate.year}
          title={`Luận Giải Ngày ${d.dayPillar.label} (${d.score}% · ${d.scoreTier})`}
          subtitle={`Giải thích sâu lý do ngày đạt ${d.score}% cho việc “${ELECTIONAL_PURPOSES[purpose].shortLabel}” và cách chọn giờ vàng thực tế.`}
          buttonLabel="Xem Luận Giải Ngày Giờ Đẹp"
          buildContext={() =>
            `${buildTrachNhatContext(d, chart)}\n- Chỉ số Ngày Tốt: ${d.score}% (${d.scoreTier})\n- Nhị Thập Bát Tú: ${d.mansion28.name}\n- Nên làm: ${d.suitableTasks.join(', ')}\n- Nên tránh: ${d.avoidTasks.join(', ')}`
          }
          userRequest={`Hãy giải thích ngọn ngành ý nghĩa ngày ${d.solarDate.day}/${d.solarDate.month}/${d.solarDate.year} (${d.dayPillar.label}, đạt ${d.score}% — ${d.scoreTier}) cho việc "${ELECTIONAL_PURPOSES[purpose].shortLabel}", phân tích Trực ${d.officer.name}, Sao ${d.mansion28.name}, độ hợp tuổi mệnh chủ và gợi ý khung giờ vàng cụ thể.`}
        />
      )}
    </div>
  );
};

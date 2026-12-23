import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Calendar,
  Clock,
  RotateCcw,
  Scissors,
  Star,
  UserCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  evaluateHaircutDay,
  getTopHaircutDaysInNext30Days,
  type HaircutTier,
} from '@/lib/electional/haircutCalendarEngine';
import type { ZiWeiChart } from '@/lib/ziwei';
import { RoyalCornerFiligree } from '@/components/ui/RoyalWatermarks';
import { cn } from '@/lib/utils';

interface HaircutCalendarViewProps {
  chart?: ZiWeiChart | null;
}

function tierBadgeClass(tier: HaircutTier): string {
  switch (tier) {
    case 'Rất tốt':
      return 'border-primary bg-primary text-primary-foreground';
    case 'Khá tốt':
      return 'border-gold bg-accent text-foreground';
    case 'Trung bình':
      return 'border-border-gold bg-card-soft text-foreground';
    case 'Nên cân nhắc':
      return 'border-cinnabar/50 bg-cinnabar-soft text-cinnabar-text';
  }
}

export const HaircutCalendarView: React.FC<HaircutCalendarViewProps> = ({ chart }) => {
  const today = useMemo(() => new Date(), []);
  const [selectedIso, setSelectedIso] = useState(
    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`,
  );
  const [manualBirthYear, setManualBirthYear] = useState('');
  const [useManualYear, setUseManualYear] = useState(!chart);

  const effectiveBirthYear = useMemo(() => {
    if (chart && !useManualYear) return chart.lunarDate.year;
    const parsed = Number(manualBirthYear);
    return Number.isInteger(parsed) && parsed >= 1900 && parsed <= 2100 ? parsed : undefined;
  }, [chart, useManualYear, manualBirthYear]);

  const selectedParts = useMemo(() => {
    const [y, m, d] = selectedIso.split('-').map(Number);
    if (Number.isInteger(y) && Number.isInteger(m) && Number.isInteger(d)) {
      return { year: y, month: m, day: d };
    }
    return { year: today.getFullYear(), month: today.getMonth() + 1, day: today.getDate() };
  }, [selectedIso, today]);

  const evaluation = useMemo(
    () =>
      evaluateHaircutDay({
        year: selectedParts.year,
        month: selectedParts.month,
        day: selectedParts.day,
        birthYear: effectiveBirthYear,
      }),
    [selectedParts, effectiveBirthYear],
  );

  const top5Days = useMemo(
    () =>
      getTopHaircutDaysInNext30Days({
        fromDate: today,
        birthYear: effectiveBirthYear,
        limit: 5,
      }),
    [today, effectiveBirthYear],
  );

  const r = 46;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - Math.max(0, Math.min(100, evaluation.totalScore)) / 100);

  return (
    <div className="space-y-5">
      {/* Header + Date Selector + Optional Birth Year Personalization */}
      <div className="oriental-card-gold relative overflow-hidden space-y-4 p-4 sm:p-5 text-xs">
        <RoyalCornerFiligree position="top-right" />
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 font-bold tracking-wider text-gold-soft uppercase">
              <Scissors className="size-4 text-primary" aria-hidden="true" />
              Lịch Ngày Đẹp Cắt Tóc · Chấm Điểm Minh Bạch 0% – 100%
            </div>
            <h2 className="m-0 font-heading text-xl font-bold text-foreground sm:text-2xl">
              Tra Cứu Ngày Cắt Tóc Hợp Tuổi &amp; Top 5 Ngày Đẹp Nhất 30 Ngày Tới
            </h2>
          </div>

          {chart && (
            <button
              type="button"
              onClick={() => setUseManualYear((v) => !v)}
              className="text-[11px] font-semibold text-primary underline underline-offset-2"
            >
              {useManualYear ? 'Dùng lại tuổi từ Lá Số đang mở' : 'Nhập năm sinh khác'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-border/70 pt-3 sm:grid-cols-[1fr_1fr_auto]">
          <div>
            <label htmlFor="hc-date" className="mb-1 block text-[11px] font-medium text-muted-foreground">
              Chọn ngày Dương lịch cần xem
            </label>
            <input
              id="hc-date"
              type="date"
              value={selectedIso}
              onChange={(e) => {
                if (e.target.value) setSelectedIso(e.target.value);
              }}
              className="h-11 w-full rounded-xl border border-input bg-background px-3 font-mono text-xs font-semibold text-foreground"
            />
          </div>

          <div>
            <label htmlFor="hc-year" className="mb-1 block text-[11px] font-medium text-muted-foreground">
              {chart && !useManualYear
                ? 'Đã tự động đồng bộ từ Lá Số'
                : 'Năm sinh người xem (tùy chọn, 1900–2100)'}
            </label>
            {chart && !useManualYear ? (
              <div className="flex h-11 items-center gap-1.5 rounded-xl border border-border-gold bg-card px-3 font-semibold text-foreground">
                <UserCheck className="size-3.5 text-primary" />
                <span>
                  {chart.input.fullName || 'Mệnh chủ'} · {chart.pillars.year.label} ({chart.banMenh.name})
                </span>
              </div>
            ) : (
              <input
                id="hc-year"
                type="text"
                inputMode="numeric"
                maxLength={4}
                placeholder="Để trống hoặc nhập YYYY"
                value={manualBirthYear}
                onChange={(e) => setManualBirthYear(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="h-11 w-full rounded-xl border border-input bg-background px-3 font-mono text-xs font-semibold text-foreground"
              />
            )}
          </div>

          <div className="flex items-end gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                setSelectedIso(
                  `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`,
                )
              }
              className="h-11 text-xs"
            >
              <Calendar className="mr-1.5 size-3.5" />
              Hôm nay
            </Button>
            {manualBirthYear && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setManualBirthYear('')}
                aria-label="Xóa năm sinh"
                className="h-11 min-w-[44px] px-2.5 text-xs"
              >
                <RotateCcw className="size-3.5" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Main Evaluation Card + Top 5 Next 30 Days */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        {/* Left: 0-100% Score Gauge + 3-Weight Transparent Breakdown + Best Hours */}
        <div className="oriental-card space-y-4 p-4 sm:p-5 text-xs">
          <div className="flex flex-wrap items-center gap-4 border-b border-border pb-4">
            <div className="relative flex size-28 shrink-0 items-center justify-center">
              <svg viewBox="0 0 112 112" className="size-28 -rotate-90" aria-hidden="true">
                <circle cx="56" cy="56" r={r} fill="none" stroke="var(--border)" strokeWidth="9" />
                <circle
                  cx="56"
                  cy="56"
                  r={r}
                  fill="none"
                  stroke={evaluation.totalScore >= 65 ? 'var(--primary)' : 'var(--gold)'}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={c}
                  strokeDashoffset={offset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-heading text-2xl font-bold leading-none text-primary">
                  {evaluation.totalScore}%
                </span>
                <span className="mt-1 text-[10px] font-bold text-gold-soft">{evaluation.tier}</span>
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="m-0 font-heading text-lg font-bold text-foreground">
                  {evaluation.solarLabel} · Ngày {evaluation.dayCanChi}
                </h3>
                <span
                  className={cn(
                    'rounded-full border px-2.5 py-0.5 text-[11px] font-bold',
                    tierBadgeClass(evaluation.tier),
                  )}
                >
                  {evaluation.tier}
                </span>
              </div>
              <p className="m-0 text-muted-foreground">
                Âm lịch: <strong className="text-foreground">{evaluation.lunarLabel}</strong> · Trực{' '}
                <strong>{evaluation.officerName}</strong> ·{' '}
                <strong>{evaluation.isHoangDao ? 'Ngày Hoàng Đạo' : 'Ngày Hắc Đạo'}</strong>
              </p>
              <p className="m-0 font-medium text-foreground">{evaluation.traditionalDayTitle}</p>
            </div>
          </div>

          {evaluation.tabooWarnings.length > 0 && (
            <div className="flex items-start gap-2 rounded-xl border border-cinnabar/45 bg-cinnabar-soft p-3 text-cinnabar-text">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <div>
                <strong>Lưu ý ngày kỵ:</strong> {evaluation.tabooWarnings.join(' · ')}.
              </div>
            </div>
          )}

          {/* 3-Group Transparent Scoring Breakdown */}
          <div className="space-y-2.5">
            <div className="text-[11px] font-bold tracking-wider text-gold-soft uppercase">
              Bảng phân rã điểm số (Tổng chuẩn hóa 0–100%)
            </div>
            {evaluation.breakdown.map((b) => {
              const pct = Math.round((b.score / b.maxScore) * 100);
              return (
                <div key={b.group} className="space-y-1.5 rounded-xl border border-border bg-card-soft/45 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-foreground">{b.label}</strong>
                    <span className="font-mono font-bold text-primary">
                      {b.score}/{b.maxScore} điểm
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-background">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="m-0 text-[11px] leading-relaxed text-muted-foreground">{b.reason}</p>
                </div>
              );
            })}
          </div>

          {/* Best Hoàng Đạo Hours */}
          <div className="space-y-2 border-t border-border pt-3">
            <div className="inline-flex items-center gap-1.5 font-bold text-foreground">
              <Clock className="size-3.5 text-primary" />
              Khung giờ Hoàng Đạo đẹp nhất trong ngày để cắt tóc
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {evaluation.bestHours.map((h) => (
                <div
                  key={h.branchIdx}
                  className="rounded-xl border border-border-gold bg-accent/40 p-2.5 text-center"
                >
                  <div className="font-bold text-foreground">Giờ {h.branch}</div>
                  <div className="text-[10px] text-muted-foreground">{h.rangeLabel}</div>
                  <div className="mt-1 font-mono text-xs font-bold text-primary">{h.score}%</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Top 5 Highest-Scoring Haircut Days in Next 30 Days */}
        <div className="oriental-card-gold space-y-3.5 p-4 sm:p-5 text-xs">
          <div className="space-y-1 border-b border-border pb-3">
            <div className="inline-flex items-center gap-1.5 font-bold text-gold-soft uppercase">
              <Star className="size-3.5 text-primary" />
              Gợi Ý Tối Ưu
            </div>
            <h3 className="m-0 font-heading text-base font-bold text-foreground">
              Top 5 Ngày Cắt Tóc Đẹp Nhất (30 Ngày Tới)
            </h3>
            <p className="m-0 text-[11px] text-muted-foreground">
              Chạm vào bất kỳ ngày nào để xem chi tiết phân rã điểm số &amp; giờ đẹp.
            </p>
          </div>

          <div className="space-y-2">
            {top5Days.map((item, idx) => {
              const iso = `${item.solarDate.year}-${String(item.solarDate.month).padStart(2, '0')}-${String(item.solarDate.day).padStart(2, '0')}`;
              const active = iso === selectedIso;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedIso(iso)}
                  className={cn(
                    'flex min-h-[58px] w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all',
                    active
                      ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                      : 'border-border-gold bg-card hover:border-primary',
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 font-bold">
                      <span>#{idx + 1}</span>
                      <span>{item.solarLabel}</span>
                      <span className="opacity-80">({item.dayCanChi})</span>
                    </div>
                    <div className={cn('mt-0.5 text-[11px]', active ? 'opacity-90' : 'text-muted-foreground')}>
                      {item.lunarLabel} · Trực {item.officerName}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-base font-bold">{item.totalScore}%</div>
                    <Badge
                      variant={active ? 'secondary' : 'outline'}
                      className="text-[10px]"
                    >
                      {item.tier}
                    </Badge>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-border bg-card/80 p-3 text-[11px] leading-relaxed text-muted-foreground">
            <Award className="mr-1 inline size-3.5 text-gold" aria-hidden="true" />
            Thang điểm: <strong>≥ 80% Rất tốt</strong> · <strong>65–79% Khá tốt</strong> ·{' '}
            <strong>45–64% Trung bình</strong> · <strong>&lt; 45% Nên cân nhắc</strong>.
          </div>
        </div>
      </div>
    </div>
  );
};

export default HaircutCalendarView;


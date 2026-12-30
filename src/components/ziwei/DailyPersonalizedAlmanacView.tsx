import React, { useMemo, useState } from 'react';
import {
  Ban,
  CalendarDays,
  CheckCircle2,
  Clock,
  Compass,
  Palette,
  Sparkles,
  Sun,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  computeDailyPersonalizedAlmanac,
  getTodayInVietnam,
  type PalaceKey,
  type ZiWeiChart,
} from '@/lib/ziwei';
import { cn } from '@/lib/utils';

interface DailyPersonalizedAlmanacViewProps {
  chart: ZiWeiChart;
  onSelectPalace?: (key: PalaceKey) => void;
}

function toIsoDateString(d: { year: number; month: number; day: number }): string {
  return `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
}

function shiftSolarDate(d: { year: number; month: number; day: number }, deltaDays: number) {
  const dt = new Date(Date.UTC(d.year, d.month - 1, d.day + deltaDays));
  return {
    year: dt.getUTCFullYear(),
    month: dt.getUTCMonth() + 1,
    day: dt.getUTCDate(),
  };
}

export const DailyPersonalizedAlmanacView: React.FC<DailyPersonalizedAlmanacViewProps> = ({
  chart,
  onSelectPalace,
}) => {
  const todayVn = useMemo(() => getTodayInVietnam(), []);
  const [selectedDate, setSelectedDate] = useState(todayVn);

  const report = useMemo(
    () => computeDailyPersonalizedAlmanac(chart, selectedDate),
    [chart, selectedDate],
  );

  const handleDateInput = (val: string) => {
    const parts = val.split('-').map(Number);
    if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
      setSelectedDate({ year: parts[0], month: parts[1], day: parts[2] });
    }
  };

  return (
    <div className="space-y-5" data-testid="daily-almanac-view">
      {/* Header & Date Selector */}
      <div className="oriental-card-gold p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="m-0 inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-gold-soft uppercase">
              <Sun className="size-4" aria-hidden="true" />
              Lịch Vận Khí Cá Nhân Hóa Hàng Ngày (Asia/Ho_Chi_Minh)
            </p>
            <h2 className="mt-1 mb-0 font-heading text-xl font-bold text-foreground">
              Lưu Nhật &amp; Nhịp Khí Cho {chart.input.fullName || 'Đương Số'}
            </h2>
            <p className="mt-1 mb-0 text-xs text-muted-foreground">
              Dương lịch <strong>{report.solarDateLabel}</strong> · {report.lunarDateLabel} · Ngày{' '}
              <strong>{report.dayPillarLabel}</strong> (hành {report.dayElement})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant={
                toIsoDateString(selectedDate) === toIsoDateString(todayVn) ? 'default' : 'outline'
              }
              onClick={() => setSelectedDate(todayVn)}
              className="min-h-[38px] text-xs"
            >
              Hôm nay
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setSelectedDate(shiftSolarDate(todayVn, 1))}
              className="min-h-[38px] text-xs"
            >
              Ngày mai
            </Button>
            <label className="m-0 inline-flex items-center gap-1.5 rounded-xl border border-border-gold bg-card px-2.5 py-1 text-xs">
              <CalendarDays className="size-3.5 text-gold-soft" />
              <input
                type="date"
                aria-label="Chọn ngày xem vận khí"
                value={toIsoDateString(selectedDate)}
                onChange={(e) => handleDateInput(e.target.value)}
                className="w-auto border-0 bg-transparent p-0 font-mono text-xs font-semibold text-foreground focus:outline-none"
              />
            </label>
          </div>
        </div>

        {/* Hero Row: Energy Gauge + Activated Lưu Nhật Palace */}
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[240px_1fr]">
          <div className="flex flex-col items-center justify-center rounded-xl border border-border-gold bg-card p-4 text-center">
            <span className="text-[11px] font-bold tracking-wider text-gold-soft uppercase">
              Điểm Năng Lượng Hôm Nay
            </span>
            <div className="mt-2 font-heading text-4xl font-bold text-primary">
              {report.energyScore}%
            </div>
            <Badge
              variant="outline"
              className={cn(
                'mt-2 px-2.5 py-0.5 text-xs font-bold',
                report.energyScore >= 75
                  ? 'border-teal-700/45 bg-teal-700/12 text-teal-800 dark:text-teal-300'
                  : report.energyScore >= 55
                    ? 'border-border-gold bg-accent text-gold-soft'
                    : 'border-cinnabar/45 bg-cinnabar-soft text-cinnabar-text',
              )}
            >
              {report.energyTier}
            </Badge>
            <p className="mt-2 mb-0 text-[11px] leading-relaxed text-muted-foreground">
              {report.trachNhat.dayStar.name} · Trực {report.trachNhat.officer.name}
            </p>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-border bg-card p-4">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gold-soft uppercase">
                  <Sparkles className="size-3.5" />
                  Cung Kích Hoạt Hôm Nay (Lưu Nhật)
                </span>
                {onSelectPalace && (
                  <button
                    type="button"
                    onClick={() => onSelectPalace(report.activatedPalace.palaceKey)}
                    className="rounded-lg border border-border-gold bg-accent/60 px-2.5 py-1 text-[11px] font-semibold text-foreground hover:border-primary"
                  >
                    Mở trên lá số →
                  </button>
                )}
              </div>
              <h3 className="mt-1.5 mb-0 font-heading text-lg font-bold text-foreground">
                Cung {report.activatedPalace.palaceName} ({report.activatedPalace.stemBranch})
              </h3>
              <p className="mt-1 mb-0 text-xs text-muted-foreground">
                Chính tinh: <strong className="text-foreground">{report.activatedPalace.majorStars.join(' – ')}</strong> · Điểm nền bản mệnh:{' '}
                <strong className="text-primary">{report.activatedPalace.natalScore}/100</strong>
              </p>
              <p className="mt-2 mb-0 text-xs leading-relaxed text-foreground">
                {report.activatedPalace.meaningTodayVi}
              </p>
              {report.activatedPalace.dailyTuHoaHere.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {report.activatedPalace.dailyTuHoaHere.map((th, idx) => (
                    <Badge key={idx} variant="secondary" className="text-[11px]">
                      Lưu Nhật {th.type}: {th.starName}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <p className="mt-3 mb-0 border-t border-border/70 pt-2.5 text-xs text-muted-foreground">
              {report.energySummaryVi}
            </p>
          </div>
        </div>
      </div>

      {/* Top 3 Hoàng Đạo Hours */}
      <div className="oriental-card space-y-3 p-5">
        <div className="flex items-center gap-2">
          <Clock className="size-4 text-gold-soft" aria-hidden="true" />
          <h3 className="m-0 font-heading text-base font-bold text-foreground">
            3 Khung Giờ Hoàng Đạo Đẹp Nhất Hợp Tuổi {chart.pillars.year.branch}
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {report.top3HoangDaoHours.map((slot, idx) => (
            <div
              key={slot.branchIdx}
              className="rounded-xl border border-border-gold/80 bg-card-soft/50 p-3.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-heading text-sm font-bold text-foreground">
                  #{idx + 1} · Giờ {slot.branch}
                </span>
                <Badge variant="outline" className="border-gold bg-accent text-[10.5px] font-bold text-gold-soft">
                  {slot.score}%
                </Badge>
              </div>
              <p className="mt-1 mb-0 font-mono text-xs font-semibold text-primary">
                {slot.rangeLabel} · {slot.compatibilityTag}
              </p>
              <p className="mt-1.5 mb-0 text-[11px] leading-relaxed text-muted-foreground">
                {slot.reasonVi}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Lucky Colors & Travel Directions + Should Do / Should Avoid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="oriental-card space-y-3 p-5 text-xs">
          <div className="flex items-center gap-2">
            <Palette className="size-4 text-gold-soft" aria-hidden="true" />
            <h3 className="m-0 font-heading text-base font-bold text-foreground">
              Màu Sắc &amp; Hướng Xuất Hành Hợp Bản Mệnh ({chart.banMenh.element})
            </h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {report.luckyColors.map((col) => (
              <span
                key={col}
                className="rounded-full border border-border-gold bg-accent px-3 py-1 text-xs font-semibold text-foreground"
              >
                {col}
              </span>
            ))}
          </div>
          <p className="m-0 leading-relaxed text-muted-foreground">{report.colorRationaleVi}</p>

          <div className="rounded-xl border border-border bg-card-soft/60 p-3 space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-foreground">
              <Compass className="size-3.5 text-primary" />
              Hướng xuất hành cát lợi hôm nay
            </div>
            <p className="m-0">
              <strong>Hỷ Thần (tình cảm, quý nhân):</strong> {report.travelDirections.hyThan}
            </p>
            <p className="m-0">
              <strong>Tài Thần (công việc, giao dịch):</strong> {report.travelDirections.taiThan}
            </p>
          </div>
        </div>

        <div className="oriental-card space-y-3 p-5 text-xs">
          <h3 className="m-0 font-heading text-base font-bold text-foreground">
            Khuyến Nghị Hành Động Trong Ngày
          </h3>

          <div className="rounded-xl border border-teal-700/35 bg-teal-700/8 p-3.5">
            <div className="flex items-center gap-1.5 font-bold text-teal-800 dark:text-teal-300">
              <CheckCircle2 className="size-4" />
              2 Việc Nên Ưu Tiên Làm
            </div>
            <ul className="mt-2 mb-0 list-disc space-y-1.5 pl-4 leading-relaxed text-foreground">
              {report.shouldDo.map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-cinnabar/40 bg-cinnabar-soft/50 p-3.5">
            <div className="flex items-center gap-1.5 font-bold text-cinnabar-text">
              <Ban className="size-4" />
              2 Việc Nên Tránh / Tiết Chế
            </div>
            <ul className="mt-2 mb-0 list-disc space-y-1.5 pl-4 leading-relaxed text-foreground">
              {report.shouldAvoid.map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DailyPersonalizedAlmanacView;

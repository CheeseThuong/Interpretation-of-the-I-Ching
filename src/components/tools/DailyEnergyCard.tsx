import React, { useMemo } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  Compass,
  Image as ImageIcon,
  ShieldAlert,
  SunMedium,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { evaluateTrachNhatDay } from '@/lib/electional/trachNhatEngine';
import type { ZiWeiChart } from '@/lib/ziwei';
import { exportSummaryCardPng } from '@/utils/export/exportSummaryCardPng';

interface DailyEnergyCardProps {
  chart?: ZiWeiChart | null;
  onOpenFullCalendar?: () => void;
}

export const DailyEnergyCard: React.FC<DailyEnergyCardProps> = ({
  chart,
  onOpenFullCalendar,
}) => {
  const now = useMemo(() => new Date(), []);
  const currentHour = now.getHours();

  const todayEval = useMemo(
    () =>
      evaluateTrachNhatDay({
        year: now.getFullYear(),
        month: now.getMonth() + 1,
        day: now.getDate(),
        purpose: 'phong_van',
        ownerYearBranchIdx: chart?.pillars.year.branchIdx,
        ownerElement: chart?.banMenh.element,
      }),
    [now, chart],
  );

  // Determine next upcoming Hoàng Đạo hour relative to current local hour
  const nextHoangDao = useMemo(() => {
    const startHourByBranch = [23, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21];
    const hdList = todayEval.allHours.filter((h) => h.isHoangDao);
    const upcoming = hdList.find((h) => startHourByBranch[h.branchIdx] > currentHour);
    return upcoming ?? hdList[0];
  }, [todayEval.allHours, currentHour]);

  return (
    <section className="oriental-card-gold space-y-4 p-4 sm:p-6 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3.5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-gold-soft uppercase">
            <SunMedium className="size-3.5 text-primary" aria-hidden="true" />
            Vận Trình Hôm Nay · {chart ? `Cá Nhân Hóa Cho ${chart.input.fullName || 'Mệnh Chủ'}` : 'Lịch Năng Lượng Hôm Nay'}
          </div>
          <h2 className="m-0 font-heading text-lg font-bold text-foreground sm:text-xl">
            Ngày {todayEval.dayPillar.label} · {todayEval.solarDate.day}/{todayEval.solarDate.month}/{todayEval.solarDate.year} DL
          </h2>
          <p className="m-0 text-muted-foreground">
            Âm lịch: <strong>{todayEval.lunarDate.day}/{todayEval.lunarDate.month}/{todayEval.lunarDate.year}</strong> · Tiết khí:{' '}
            <strong>{todayEval.solarTerm}</strong> · Trực <strong>{todayEval.officer.name}</strong>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex flex-col items-center rounded-xl border-2 border-primary/70 bg-primary/8 px-3.5 py-2 text-center">
            <span className="font-heading text-2xl font-bold leading-none text-primary">
              {todayEval.score}%
            </span>
            <span className="mt-0.5 text-[10px] font-bold text-gold-soft">{todayEval.scoreTier}</span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              exportSummaryCardPng({
                fileName: `chudich-vantrinh-${todayEval.solarDate.day}-${todayEval.solarDate.month}-${todayEval.solarDate.year}.png`,
                categoryLabel: 'Vận Trình Hôm Nay · Chu Dịch Thư Viện',
                title: `Ngày ${todayEval.dayPillar.label} (${todayEval.solarDate.day}/${todayEval.solarDate.month}/${todayEval.solarDate.year})`,
                subtitle: chart
                  ? `Cá nhân hóa cho ${chart.input.fullName || 'Mệnh chủ'} · ${chart.banMenh.name}`
                  : `Âm lịch ${todayEval.lunarDate.day}/${todayEval.lunarDate.month}/${todayEval.lunarDate.year} · Tiết ${todayEval.solarTerm}`,
                score: todayEval.score,
                scoreTier: todayEval.scoreTier,
                highlights: [
                  { label: 'Giờ Hoàng Đạo Kế Tiếp', value: nextHoangDao ? `Giờ ${nextHoangDao.branch} (${nextHoangDao.rangeLabel})` : '—' },
                  { label: 'Hướng Xuất Hành', value: `Hỷ: ${todayEval.hyThanDirection} · Tài: ${todayEval.taiThanDirection}` },
                  { label: 'Màu Sắc Cát Lợi', value: todayEval.luckyColors.slice(0, 2).join(', ') },
                  { label: 'Con Số May Mắn', value: todayEval.luckyNumbers.join(', ') },
                ],
                bullets: [
                  `Nên làm: ${todayEval.suitableTasks.slice(0, 3).join(' · ')}`,
                  `Nên tránh: ${todayEval.avoidTasks.slice(0, 2).join(' · ')}`,
                ],
              })
            }
            className="h-9 text-xs"
          >
            <ImageIcon className="mr-1.5 size-3.5 text-primary" />
            Lưu thẻ PNG
          </Button>
        </div>
      </div>

      {/* 4 Key Energy Tiles */}
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-3">
          <div className="inline-flex items-center gap-1 text-[10px] font-bold text-gold-soft uppercase">
            <Clock className="size-3" /> Giờ Hoàng Đạo Kế Tiếp
          </div>
          <div className="mt-1 font-bold text-foreground">
            {nextHoangDao ? `Giờ ${nextHoangDao.branch} (${nextHoangDao.rangeLabel})` : '—'}
          </div>
          {nextHoangDao && (
            <div className="text-[11px] text-primary font-semibold">Chỉ số giờ: {nextHoangDao.score}%</div>
          )}
        </div>

        <div className="rounded-xl border border-border bg-card p-3">
          <div className="inline-flex items-center gap-1 text-[10px] font-bold text-gold-soft uppercase">
            <Compass className="size-3" /> Hướng Xuất Hành Tốt
          </div>
          <div className="mt-1 font-bold text-foreground">Hỷ Thần: {todayEval.hyThanDirection}</div>
          <div className="text-[11px] text-muted-foreground">Tài Thần: {todayEval.taiThanDirection}</div>
        </div>

        <div className="rounded-xl border border-border bg-card p-3">
          <div className="text-[10px] font-bold text-gold-soft uppercase">Màu Sắc Cát Lợi</div>
          <div className="mt-1 font-bold text-foreground">{todayEval.luckyColors.slice(0, 2).join(' · ')}</div>
          <div className="text-[11px] text-muted-foreground">Hài hòa năng lượng ngày</div>
        </div>

        <div className="rounded-xl border border-border bg-card p-3">
          <div className="text-[10px] font-bold text-gold-soft uppercase">Con Số May Mắn</div>
          <div className="mt-1 flex gap-1.5">
            {todayEval.luckyNumbers.map((n) => (
              <Badge key={n} variant="secondary" className="font-mono text-xs font-bold">
                {n}
              </Badge>
            ))}
          </div>
        </div>
      </div>

      {/* 3 Should-Do vs 2 Avoid */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-3.5">
          <div className="mb-1.5 inline-flex items-center gap-1.5 font-bold text-foreground">
            <CheckCircle2 className="size-3.5 text-gold" />
            3 Việc Nên Làm Hôm Nay
          </div>
          <ul className="m-0 space-y-1 pl-4 text-foreground">
            {todayEval.suitableTasks.slice(0, 3).map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border border-border bg-card p-3.5">
          <div className="mb-1.5 inline-flex items-center gap-1.5 font-bold text-cinnabar-text">
            <ShieldAlert className="size-3.5 text-cinnabar" />
            2 Điều Nên Tránh / Thận Trọng
          </div>
          <ul className="m-0 space-y-1 pl-4 text-muted-foreground">
            {todayEval.avoidTasks.slice(0, 2).map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </div>
      </div>

      {onOpenFullCalendar && (
        <div className="flex justify-end">
          <Button type="button" size="sm" variant="outline" onClick={onOpenFullCalendar} className="text-xs">
            <CalendarCheck className="mr-1.5 size-3.5 text-primary" />
            Xem Lịch Tháng % &amp; 12 Khung Giờ Chi Tiết
          </Button>
        </div>
      )}
    </section>
  );
};

export default DailyEnergyCard;

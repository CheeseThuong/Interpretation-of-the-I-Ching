import React, { useMemo, useState } from 'react';
import { ArrowRight, CalendarDays, ChevronDown, ChevronUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  getUpcomingCalendarEvents,
  type CalendarEventGroup,
  type FastingCalendarMode,
} from '@/lib/electional/upcomingEventsEngine';
import { useZenAudio } from '@/contexts/AudioContext';
import { RoyalCornerFiligree } from '@/components/ui/RoyalWatermarks';
import { cn } from '@/lib/utils';

interface UpcomingEventsCardProps {
  compact?: boolean;
  defaultWindowDays?: 30 | 60 | 90;
  onOpenFull?: () => void;
}

function groupBadgeStyle(group: CalendarEventGroup): string {
  if (group === 'holiday') return 'border-primary/50 bg-primary/10 text-primary';
  if (group === 'buddhist') return 'border-gold/70 bg-accent text-foreground';
  return 'border-border-gold bg-card-soft text-gold-soft';
}

export const UpcomingEventsCard: React.FC<UpcomingEventsCardProps> = ({
  compact = false,
  defaultWindowDays = 60,
  onOpenFull,
}) => {
  const { playSfx } = useZenAudio();
  const [filter, setFilter] = useState<'all' | CalendarEventGroup>('all');
  const [windowDays, setWindowDays] = useState<30 | 60 | 90>(defaultWindowDays);
  const [fastingMode, setFastingMode] = useState<FastingCalendarMode>('none');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const events = useMemo(
    () =>
      getUpcomingCalendarEvents({
        windowDays,
        filter,
        fastingMode: filter === 'fasting' && fastingMode === 'none' ? 'luc_trai' : fastingMode,
      }),
    [windowDays, filter, fastingMode],
  );

  const displayedEvents = compact ? events.slice(0, 6) : events;

  return (
    <section className="oriental-card relative overflow-hidden space-y-4 p-4 sm:p-6 text-xs">
      <RoyalCornerFiligree position="top-right" />
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3.5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] text-gold-soft uppercase">
            <CalendarDays className="size-3.5 text-primary" aria-hidden="true" />
            Lịch Văn Hóa &amp; Phật Giáo · Tự Động Quy Đổi Âm – Dương
          </div>
          <h3 className="m-0 font-heading text-lg font-bold text-foreground sm:text-xl">
            Sự Kiện Sắp Tới ({windowDays} Ngày Tới)
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {([30, 60, 90] as const).map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => {
                setWindowDays(days);
                playSfx('click');
              }}
              className={cn(
                'min-h-[44px] rounded-lg border px-3 text-xs font-semibold transition-colors sm:min-h-[36px] sm:px-2.5 sm:text-[11px]',
                windowDays === days
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card text-muted-foreground hover:border-gold',
              )}
            >
              {days} ngày
            </button>
          ))}
        </div>
      </div>

      {/* Group Filter Pills & Fasting Mode Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'Tất cả' },
              { id: 'holiday', label: 'Lễ & Tết VN' },
              { id: 'buddhist', label: 'Ngày Phật Giáo' },
              { id: 'fasting', label: 'Lịch Ăn Chay' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setFilter(tab.id);
                if (tab.id === 'fasting' && fastingMode === 'none') {
                  setFastingMode('luc_trai');
                }
                playSfx('click');
              }}
              className={cn(
                'min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition-colors sm:min-h-[38px]',
                filter === tab.id
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card-soft/60 text-muted-foreground hover:border-gold hover:text-foreground',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 text-[11px]">
          <span className="text-muted-foreground">Đánh dấu ngày chay:</span>
          <select
            aria-label="Chọn lịch ăn chay Lục Trai hoặc Thập Trai"
            value={fastingMode}
            onChange={(e) => setFastingMode(e.target.value as FastingCalendarMode)}
            className="h-11 rounded-lg border border-input bg-background px-2.5 text-xs font-semibold text-foreground sm:h-9"
          >
            <option value="none">Ẩn ngày chay định kỳ</option>
            <option value="luc_trai">Lục Trai (6 ngày/tháng)</option>
            <option value="thap_trai">Thập Trai (10 ngày/tháng)</option>
          </select>
        </div>
      </div>

      {/* Events List */}
      {displayedEvents.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-6 text-center text-muted-foreground">
          Không có sự kiện nào thuộc nhóm đã chọn trong {windowDays} ngày tới. Hãy thử mở rộng lên 90 ngày.
        </div>
      ) : (
        <div className="divide-y divide-border/70 rounded-xl border border-border bg-card-soft/35">
          {displayedEvents.map((ev) => {
            const isOpen = expandedId === ev.id;
            return (
              <div key={ev.id} className="transition-colors hover:bg-card-soft/65">
                <button
                  type="button"
                  onClick={() => {
                    setExpandedId(isOpen ? null : ev.id);
                    playSfx('click');
                  }}
                  aria-expanded={isOpen}
                  className="flex min-h-[54px] w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={cn(
                          'rounded-md border px-2 py-0.5 text-[10px] font-bold',
                          groupBadgeStyle(ev.group),
                        )}
                      >
                        {ev.subLabel}
                      </span>
                      <strong className="truncate text-xs font-bold text-foreground sm:text-sm">
                        {ev.title}
                      </strong>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                      <span>DL: {ev.solarLabel}</span>
                      <span>·</span>
                      <span className="font-medium text-foreground">{ev.lunarLabel}</span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Badge
                      variant={ev.daysRemaining <= 1 ? 'default' : 'outline'}
                      className="font-mono text-[11px]"
                    >
                      {ev.countdownLabel}
                    </Badge>
                    {isOpen ? (
                      <ChevronUp className="size-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="size-4 text-muted-foreground" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="space-y-1.5 border-t border-border/60 bg-background/70 px-4 py-3 text-xs leading-relaxed">
                    <p className="m-0 text-foreground">
                      <strong>Ý nghĩa:</strong> {ev.meaning}
                    </p>
                    <p className="m-0 text-muted-foreground">
                      <strong className="text-gold-soft">Việc nên làm:</strong> {ev.suggestedPractice}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {compact && events.length > displayedEvents.length && onOpenFull && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onOpenFull}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border-gold bg-accent/45 px-3.5 text-xs font-semibold text-foreground transition-colors hover:border-primary"
          >
            <span>Xem đủ {events.length} sự kiện &amp; Lịch ăn chay</span>
            <ArrowRight className="size-3.5 text-primary" aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
};

export default UpcomingEventsCard;


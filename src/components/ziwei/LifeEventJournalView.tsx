import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  CheckCircle2,
  Clock,
  Plus,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  LIFE_EVENT_DOMAINS,
  compareThreeHoursWithLifeEvents,
  type LifeEventDomain,
  type LifeEventPolarity,
  type LifeEventRecord,
  type ZiWeiChart,
  type ZiWeiChartInput,
} from '@/lib/ziwei';
import { cn } from '@/lib/utils';

interface LifeEventJournalViewProps {
  chart: ZiWeiChart;
  profileId?: string;
  onApplyBirthHour?: (nextInput: ZiWeiChartInput, notice: string) => void;
}

const STORAGE_PREFIX = 'chudich_life_events_v1_';

function getStorageKey(chart: ZiWeiChart, profileId?: string): string {
  return `${STORAGE_PREFIX}${profileId || chart.chartId}`;
}

function loadStoredEvents(key: string): LifeEventRecord[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is LifeEventRecord =>
        item &&
        typeof item.id === 'string' &&
        typeof item.year === 'number' &&
        typeof item.domain === 'string' &&
        typeof item.polarity === 'string' &&
        typeof item.title === 'string',
    );
  } catch {
    return [];
  }
}

function saveStoredEvents(key: string, events: LifeEventRecord[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(events));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export const LifeEventJournalView: React.FC<LifeEventJournalViewProps> = ({
  chart,
  profileId,
  onApplyBirthHour,
}) => {
  const storageKey = useMemo(() => getStorageKey(chart, profileId), [chart, profileId]);
  const [events, setEvents] = useState<LifeEventRecord[]>(() => loadStoredEvents(storageKey));

  // Reload whenever active profile changes
  useEffect(() => {
    setEvents(loadStoredEvents(storageKey));
  }, [storageKey]);

  const defaultEventYear = Math.max(
    chart.lunarDate.year + 18,
    Math.min(chart.annualLayer.targetYear - 1, 2025),
  );

  const [yearInput, setYearInput] = useState(String(defaultEventYear));
  const [domain, setDomain] = useState<LifeEventDomain>('career');
  const [polarity, setPolarity] = useState<LifeEventPolarity>('favorable');
  const [title, setTitle] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [expandedSlot, setExpandedSlot] = useState<'prev' | 'current' | 'next'>('current');

  const calibration = useMemo(
    () => compareThreeHoursWithLifeEvents(chart.input, events),
    [chart.input, events],
  );

  const persist = (next: LifeEventRecord[]) => {
    const sorted = [...next].sort((a, b) => b.year - a.year);
    setEvents(sorted);
    saveStoredEvents(storageKey, sorted);
  };

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const yr = Number(yearInput);
    const minYear = chart.lunarDate.year;
    const maxYear = Math.max(chart.annualLayer.targetYear, new Date().getFullYear());
    if (!Number.isInteger(yr) || yr < minYear || yr > maxYear) {
      setFormError(`Vui lòng nhập năm thực tế từ ${minYear} đến ${maxYear}.`);
      return;
    }
    const cleanTitle = title.trim();
    if (cleanTitle.length < 3) {
      setFormError('Vui lòng mô tả ngắn gọn sự kiện (tối thiểu 3 ký tự).');
      return;
    }
    if (events.length >= 10) {
      setFormError('Đã đạt tối đa 10 mốc sự kiện nghiệm lý cho hồ sơ này. Hãy xóa bớt nếu cần thêm.');
      return;
    }
    setFormError(null);
    const newItem: LifeEventRecord = {
      id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      year: yr,
      domain,
      polarity,
      title: cleanTitle,
    };
    persist([...events, newItem]);
    setTitle('');
  };

  const handleDeleteEvent = (id: string) => {
    persist(events.filter((ev) => ev.id !== id));
  };

  const activeDetailResult =
    expandedSlot === 'prev'
      ? calibration.prev
      : expandedSlot === 'next'
        ? calibration.next
        : calibration.current;

  const domainMetaMap = useMemo(
    () => new Map(LIFE_EVENT_DOMAINS.map((d) => [d.key, d])),
    [],
  );

  return (
    <div className="space-y-5" data-testid="life-event-journal-view">
      {/* Header Banner */}
      <div className="oriental-card-gold p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="m-0 inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-gold-soft uppercase">
              <BookMarked className="size-4" aria-hidden="true" />
              Sổ Nhật Ký Nghiệm Lý &amp; Hiệu Chỉnh Giờ Sinh
            </p>
            <h2 className="mt-1 mb-0 font-heading text-xl font-bold text-foreground">
              Đối Chiếu Sự Kiện Quá Khứ Trên 3 Canh Giờ Lân Cận
            </h2>
            <p className="mt-1 mb-0 max-w-2xl text-xs leading-relaxed text-muted-foreground">
              Ghi nhận 3–10 mốc thực tế đã xảy ra trong đời (thăng tiến, biến động tài chính, kết hôn, mua nhà, sức khỏe...).
              Hệ thống tự động đối chiếu với Đại Hạn + Lưu Niên của lá số hiện tại và so sánh với giờ liền trước (-2h)
              và giờ liền sau (+2h) để kiểm chứng độ chuẩn của giờ sinh.
            </p>
          </div>
          <Badge variant="outline" className="border-border-gold bg-accent px-3 py-1.5 text-xs font-bold text-gold-soft">
            Đã lưu: {events.length} / 10 mốc
          </Badge>
        </div>

        {/* Add Milestone Form */}
        <form onSubmit={handleAddEvent} className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-border bg-card/90 p-4 sm:grid-cols-12">
          <div className="sm:col-span-2">
            <label htmlFor="lej-year" className="mb-1 block text-xs font-semibold text-muted-foreground">
              Năm xảy ra
            </label>
            <Input
              id="lej-year"
              type="number"
              min={chart.lunarDate.year}
              max={Math.max(chart.annualLayer.targetYear, 2030)}
              value={yearInput}
              onChange={(e) => setYearInput(e.target.value)}
              className="h-10 font-mono text-xs font-semibold"
            />
          </div>
          <div className="sm:col-span-3">
            <label htmlFor="lej-domain" className="mb-1 block text-xs font-semibold text-muted-foreground">
              Lĩnh vực
            </label>
            <select
              id="lej-domain"
              value={domain}
              onChange={(e) => setDomain(e.target.value as LifeEventDomain)}
              className="h-10 w-full rounded-xl border border-input bg-card px-2.5 text-xs font-medium"
            >
              {LIFE_EVENT_DOMAINS.map((d) => (
                <option key={d.key} value={d.key}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-3">
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">Tính chất</label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setPolarity('favorable')}
                aria-pressed={polarity === 'favorable'}
                className={cn(
                  'inline-flex h-10 items-center justify-center gap-1 rounded-xl border px-2 text-xs font-semibold transition-colors',
                  polarity === 'favorable'
                    ? 'border-teal-700/50 bg-teal-700/15 text-teal-800 dark:text-teal-300'
                    : 'border-border bg-card text-muted-foreground',
                )}
              >
                <TrendingUp className="size-3.5" />
                Thuận lợi
              </button>
              <button
                type="button"
                onClick={() => setPolarity('turbulent')}
                aria-pressed={polarity === 'turbulent'}
                className={cn(
                  'inline-flex h-10 items-center justify-center gap-1 rounded-xl border px-2 text-xs font-semibold transition-colors',
                  polarity === 'turbulent'
                    ? 'border-cinnabar/55 bg-cinnabar-soft text-cinnabar-text'
                    : 'border-border bg-card text-muted-foreground',
                )}
              >
                <TrendingDown className="size-3.5" />
                Biến động
              </button>
            </div>
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="lej-title" className="mb-1 block text-xs font-semibold text-muted-foreground">
              Mô tả sự kiện thực tế
            </label>
            <div className="flex gap-2">
              <Input
                id="lej-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={domainMetaMap.get(domain)?.examples[polarity] ?? 'Mô tả mốc sự kiện...'}
                className="h-10 flex-1 text-xs"
              />
              <Button type="submit" size="sm" className="h-10 shrink-0 px-3.5 text-xs font-semibold">
                <Plus className="mr-1 size-3.5" />
                Lưu mốc
              </Button>
            </div>
          </div>
          {formError && (
            <p className="m-0 text-xs font-medium text-destructive sm:col-span-12">{formError}</p>
          )}
        </form>
      </div>

      {/* Verdict & 3-Hour Comparison Cards */}
      <div className="oriental-card space-y-4 p-5">
        <div
          className={cn(
            'flex flex-wrap items-start gap-3 rounded-xl border p-3.5 text-xs',
            calibration.verdict === 'confirmed'
              ? 'border-teal-700/40 bg-teal-700/10 text-foreground'
              : calibration.verdict === 'suggest_prev' || calibration.verdict === 'suggest_next'
                ? 'border-cinnabar/45 bg-cinnabar-soft/60 text-foreground'
                : 'border-border-gold bg-accent/50 text-foreground',
          )}
        >
          {calibration.verdict === 'confirmed' ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-teal-700 dark:text-teal-400" />
          ) : calibration.verdict === 'suggest_prev' || calibration.verdict === 'suggest_next' ? (
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-cinnabar-text" />
          ) : (
            <Sparkles className="mt-0.5 size-4 shrink-0 text-gold-soft" />
          )}
          <div className="space-y-1">
            <strong className="font-heading text-sm text-foreground">
              {calibration.verdict === 'confirmed'
                ? 'Kết luận: Giờ sinh hiện tại tương khớp vững chắc'
                : calibration.verdict === 'suggest_prev'
                  ? 'Gợi ý hiệu chỉnh: Giờ liền trước (-2h) khớp cao hơn'
                  : calibration.verdict === 'suggest_next'
                    ? 'Gợi ý hiệu chỉnh: Giờ liền sau (+2h) khớp cao hơn'
                    : calibration.verdict === 'need_more_events'
                      ? 'Cần tối thiểu 3 mốc sự kiện để hiệu chỉnh giờ sinh'
                      : 'Độ khớp 3 canh giờ đang gần nhau — cần thêm mốc đối chiếu'}
            </strong>
            <p className="m-0 leading-relaxed text-muted-foreground">{calibration.summaryVi}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {([calibration.prev, calibration.current, calibration.next] as const).map((item) => {
            const isBest = events.length >= 3 && calibration.bestSlot === item.slot;
            const isViewing = expandedSlot === item.slot;
            return (
              <div
                key={item.slot}
                className={cn(
                  'flex flex-col justify-between rounded-xl border p-4 transition-all',
                  isViewing ? 'border-primary bg-primary/5 shadow-xs' : 'border-border bg-card',
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold tracking-wider text-gold-soft uppercase">
                      <Clock className="size-3.5" />
                      {item.slotLabel}
                    </span>
                    {isBest && (
                      <Badge className="bg-primary text-[10px] text-primary-foreground">
                        Khớp cao nhất
                      </Badge>
                    )}
                  </div>
                  <h3 className="mt-1.5 mb-0 font-heading text-base font-bold text-foreground">
                    {item.hourLabel}
                  </h3>
                  <p className="mt-1 mb-0 text-[11px] text-muted-foreground">
                    Cung Mệnh tại <strong>{item.menhBranch}</strong> · {item.menhMajors}
                  </p>

                  <div className="mt-3">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="text-muted-foreground">Độ khớp nghiệm lý</span>
                      <strong className="font-heading text-xl font-bold text-primary">
                        {events.length > 0 ? `${item.matchPercent}%` : '—'}
                      </strong>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-card-soft">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${events.length > 0 ? item.matchPercent : 0}%` }}
                      />
                    </div>
                    <p className="mt-1 mb-0 text-[11px] text-muted-foreground">
                      {events.length > 0
                        ? `Ứng nghiệm rõ ${item.alignedCount}/${item.totalEvents} sự kiện đã nhập`
                        : 'Chưa có mốc sự kiện để chấm điểm'}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border/70 pt-3">
                  <Button
                    type="button"
                    size="sm"
                    variant={isViewing ? 'default' : 'outline'}
                    onClick={() => setExpandedSlot(item.slot)}
                    className="h-8 flex-1 text-[11px]"
                  >
                    {isViewing ? 'Đang xem chi tiết' : 'Xem giải trình'}
                  </Button>
                  {item.slot !== 'current' && onApplyBirthHour && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        onApplyBirthHour(
                          item.chartInput,
                          `Đã chuyển lá số sang ${item.hourLabel} theo kết quả hiệu chỉnh Sổ Nghiệm Lý.`,
                        )
                      }
                      className="h-8 border-border-gold text-[11px] text-gold-soft hover:bg-accent"
                    >
                      Chọn giờ này
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recorded Events List & Selected Slot Signal Breakdown */}
      <div className="oriental-card space-y-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="m-0 font-heading text-base font-bold text-foreground">
            Chi Tiết Nghiệm Lý ({activeDetailResult.slotLabel} · {activeDetailResult.hourLabel})
          </h3>
          <span className="text-xs text-muted-foreground">
            Lưu tự động trên thiết bị theo hồ sơ hiện tại
          </span>
        </div>

        {events.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border-gold bg-card-soft/40 p-6 text-center text-xs text-muted-foreground">
            Chưa có mốc sự kiện nào. Hãy nhập tối thiểu <strong>3 cột mốc đáng nhớ</strong> ở biểu mẫu trên
            (ví dụ: năm đổi việc lớn, năm mua nhà, năm kết hôn hoặc năm gặp biến cố sức khỏe/tài chính).
          </div>
        ) : (
          <div className="space-y-2.5">
            {activeDetailResult.eventDetails.map((detail) => {
              const dMeta = domainMetaMap.get(detail.event.domain);
              return (
                <div
                  key={detail.event.id}
                  className="rounded-xl border border-border bg-card p-3.5 text-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline" className="font-mono text-[11px]">
                          {detail.event.year} ({detail.yearPillarLabel} · {detail.lunarAge}t)
                        </Badge>
                        <Badge variant="secondary" className="text-[10.5px]">
                          {dMeta?.shortLabel ?? detail.event.domain}
                        </Badge>
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-[10.5px] font-bold',
                            detail.event.polarity === 'favorable'
                              ? 'bg-teal-700/12 text-teal-800 dark:text-teal-300'
                              : 'bg-cinnabar-soft text-cinnabar-text',
                          )}
                        >
                          {detail.event.polarity === 'favorable' ? 'Thuận lợi' : 'Biến động mạnh'}
                        </span>
                      </div>
                      <p className="m-0 font-semibold text-foreground">{detail.event.title}</p>
                      <p className="m-0 text-[11px] text-muted-foreground">
                        Đại Hạn: <strong>{detail.activeMajorPeriodLabel}</strong> · Lưu Thái Tuế:{' '}
                        <strong>{detail.luuThaiTuePalaceName}</strong> · Điểm trục năm: <strong>{detail.domainScore}/100</strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'rounded-lg border px-2.5 py-1 font-heading text-sm font-bold',
                          detail.isAligned
                            ? 'border-teal-700/40 bg-teal-700/10 text-teal-800 dark:text-teal-300'
                            : 'border-border bg-card-soft text-muted-foreground',
                        )}
                      >
                        {detail.matchScore}%
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(detail.event.id)}
                        aria-label={`Xóa mốc năm ${detail.event.year}`}
                        className="inline-flex size-8 items-center justify-center rounded-lg border border-border text-muted-foreground hover:border-destructive hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>

                  {detail.matchedSignals.length > 0 && (
                    <ul className="mt-2 mb-0 list-disc space-y-0.5 pl-4 text-[11px] text-foreground">
                      {detail.matchedSignals.map((sig, i) => (
                        <li key={i}>{sig}</li>
                      ))}
                    </ul>
                  )}
                  {detail.mismatchSignals.length > 0 && (
                    <ul className="mt-1 mb-0 list-disc space-y-0.5 pl-4 text-[11px] text-muted-foreground">
                      {detail.mismatchSignals.map((sig, i) => (
                        <li key={i}>{sig}</li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default LifeEventJournalView;

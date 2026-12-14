import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Calendar, ChevronDown, Clock } from 'lucide-react';
import {
  CANH_GIO_LIST,
  SUPPORTED_YEAR_MAX,
  SUPPORTED_YEAR_MIN,
  getLeapMonthOfLunarYear,
  hourToBranchIndex,
  resolveZiWeiCalendar,
} from '@/lib/calendar';
import {
  getDaysInSolarMonth,
  validateBirthDateFields,
} from '@/lib/calendar/birthDateValidation';
import { DEFAULT_TUVI_RULE_CONFIG } from '@/lib/ziwei/config';
import { cn } from '@/lib/utils';

interface HybridBirthDateInputProps {
  calendarType: 'solar' | 'lunar';
  onCalendarTypeChange: (next: 'solar' | 'lunar') => void;
  day: number | null;
  month: number | null;
  year: number | null;
  isLeapMonth: boolean;
  onDateChange: (next: {
    day: number | null;
    month: number | null;
    year: number | null;
    isLeapMonth: boolean;
  }) => void;
  /** Optional time section synced with date auto-advance */
  showTime?: boolean;
  hour?: number | null;
  minute?: number | null;
  onTimeChange?: (next: { hour: number | null; minute: number | null }) => void;
  onValidityChange?: (valid: boolean, error: string | null) => void;
  compact?: boolean;
  idPrefix?: string;
}

const YEARS_LIST: number[] = (() => {
  const arr: number[] = [];
  for (let y = SUPPORTED_YEAR_MAX; y >= SUPPORTED_YEAR_MIN; y--) arr.push(y);
  return arr;
})();

const MONTHS_LIST = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export const HybridBirthDateInput: React.FC<HybridBirthDateInputProps> = ({
  calendarType,
  onCalendarTypeChange,
  day,
  month,
  year,
  isLeapMonth,
  onDateChange,
  showTime = false,
  hour = null,
  minute = null,
  onTimeChange,
  onValidityChange,
  compact = false,
  idPrefix = 'zw',
}) => {
  const [dayText, setDayText] = useState(day !== null ? String(day).padStart(2, '0') : '');
  const [monthText, setMonthText] = useState(month !== null ? String(month).padStart(2, '0') : '');
  const [yearText, setYearText] = useState(year !== null ? String(year) : '');
  const [hourText, setHourText] = useState(hour !== null ? String(hour).padStart(2, '0') : '');
  const [minuteText, setMinuteText] = useState(minute !== null ? String(minute).padStart(2, '0') : '');

  const dayRef = useRef<HTMLInputElement>(null);
  const monthRef = useRef<HTMLInputElement>(null);
  const yearRef = useRef<HTMLInputElement>(null);
  const hourRef = useRef<HTMLInputElement>(null);
  const minuteRef = useRef<HTMLInputElement>(null);

  const [prevProps, setPrevProps] = useState({ day, month, year, hour, minute });
  if (
    prevProps.day !== day ||
    prevProps.month !== month ||
    prevProps.year !== year ||
    prevProps.hour !== hour ||
    prevProps.minute !== minute
  ) {
    setPrevProps({ day, month, year, hour, minute });
    if (prevProps.day !== day && (day === null || Number(dayText) !== day)) {
      setDayText(day !== null ? String(day).padStart(2, '0') : '');
    }
    if (prevProps.month !== month && (month === null || Number(monthText) !== month)) {
      setMonthText(month !== null ? String(month).padStart(2, '0') : '');
    }
    if (prevProps.year !== year && (year === null || Number(yearText) !== year)) {
      setYearText(year !== null ? String(year) : '');
    }
    if (prevProps.hour !== hour && (hour === null || Number(hourText) !== hour)) {
      setHourText(hour !== null ? String(hour).padStart(2, '0') : '');
    }
    if (prevProps.minute !== minute && (minute === null || Number(minuteText) !== minute)) {
      setMinuteText(minute !== null ? String(minute).padStart(2, '0') : '');
    }
  }

  const parsedYear = Number(yearText);
  const parsedMonth = Number(monthText);
  const effectiveYear =
    yearText.length === 4 &&
    Number.isInteger(parsedYear) &&
    parsedYear >= SUPPORTED_YEAR_MIN &&
    parsedYear <= SUPPORTED_YEAR_MAX
      ? parsedYear
      : (year ?? 2000);
  const effectiveMonth =
    monthText !== '' && Number.isInteger(parsedMonth) && parsedMonth >= 1 && parsedMonth <= 12
      ? parsedMonth
      : (month ?? 1);

  const isBlankStart = !dayText && !monthText && !yearText && (!showTime || (!hourText && !minuteText));

  const maxDaysInMonth =
    calendarType === 'lunar' ? 30 : getDaysInSolarMonth(effectiveYear, effectiveMonth);

  const daysOptions = useMemo(() => {
    const list: number[] = [];
    for (let d = 1; d <= maxDaysInMonth; d++) list.push(d);
    return list;
  }, [maxDaysInMonth]);

  const leapMonthForYear = useMemo(
    () => (calendarType === 'lunar' ? getLeapMonthOfLunarYear(effectiveYear) : null),
    [calendarType, effectiveYear],
  );

  const validation = useMemo(
    () =>
      validateBirthDateFields({
        dayStr: dayText,
        monthStr: monthText,
        yearStr: yearText,
        calendarType,
        hourStr: hourText,
        minuteStr: minuteText,
        includeTime: showTime,
      }),
    [dayText, monthText, yearText, calendarType, hourText, minuteText, showTime],
  );

  useEffect(() => {
    onValidityChange?.(validation.valid, validation.error);
  }, [validation.valid, validation.error, onValidityChange]);

  // Direct Solar <-> Lunar instant preview right below the input
  const conversionPreview = useMemo(() => {
    if (!validation.valid) return null;
    try {
      const cal = resolveZiWeiCalendar({
        calendarType,
        year: Number(yearText),
        month: Number(monthText),
        day: Number(dayText),
        isLeapMonth: calendarType === 'lunar' ? isLeapMonth : false,
        hour: showTime ? Number(hourText) : (hour ?? 12),
        minute: showTime ? Number(minuteText || '0') : (minute ?? 0),
        timeStandard: 'local_clock',
        tyHourMode: DEFAULT_TUVI_RULE_CONFIG.tyHourMode,
        leapMonthRule: DEFAULT_TUVI_RULE_CONFIG.leapMonthRule,
        yearBoundary: DEFAULT_TUVI_RULE_CONFIG.yearBoundary,
      });
      return {
        solarLabel: `${String(cal.effectiveSolarDate.day).padStart(2, '0')}/${String(cal.effectiveSolarDate.month).padStart(2, '0')}/${cal.effectiveSolarDate.year}`,
        lunarLabel: `${String(cal.lunarDate.day).padStart(2, '0')}/${String(cal.lunarDate.month).padStart(2, '0')}${cal.lunarDate.isLeap ? ' (Nhuận)' : ''}/${cal.lunarDate.year}`,
        yearCanChi: cal.pillars.year.label,
        dayCanChi: cal.pillars.day.label,
        hourCanChi: cal.pillars.hour.label,
      };
    } catch {
      return null;
    }
  }, [validation.valid, calendarType, yearText, monthText, dayText, isLeapMonth, showTime, hourText, minuteText, hour, minute]);

  const commitDateIfValid = (dStr: string, mStr: string, yStr: string, leap = isLeapMonth) => {
    const d = Number(dStr);
    const m = Number(mStr);
    const y = Number(yStr);
    if (
      dStr.trim() &&
      mStr.trim() &&
      yStr.length === 4 &&
      Number.isInteger(y) &&
      y >= SUPPORTED_YEAR_MIN &&
      y <= SUPPORTED_YEAR_MAX &&
      Number.isInteger(m) &&
      m >= 1 &&
      m <= 12
    ) {
      const cap = calendarType === 'lunar' ? 30 : getDaysInSolarMonth(y, m);
      if (Number.isInteger(d) && d >= 1 && d <= cap) {
        onDateChange({ day: d, month: m, year: y, isLeapMonth: calendarType === 'lunar' ? leap : false });
      }
    }
  };

  const handleDayType = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 2);
    setDayText(digits);
    commitDateIfValid(digits, monthText, yearText);
    if (digits.length === 2) {
      monthRef.current?.focus();
      monthRef.current?.select();
    }
  };

  const handleMonthType = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 2);
    setMonthText(digits);
    commitDateIfValid(dayText, digits, yearText);
    if (digits.length === 2) {
      yearRef.current?.focus();
      yearRef.current?.select();
    }
  };

  const handleYearType = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    setYearText(digits);
    commitDateIfValid(dayText, monthText, digits);
    if (digits.length === 4 && showTime) {
      hourRef.current?.focus();
      hourRef.current?.select();
    }
  };

  const handleHourType = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 2);
    setHourText(digits);
    const h = Number(digits);
    const mi = minuteText === '' ? 0 : Number(minuteText);
    if (digits !== '' && Number.isInteger(h) && h >= 0 && h <= 23) {
      if (minuteText === '') setMinuteText('00');
      onTimeChange?.({ hour: h, minute: Number.isInteger(mi) && mi >= 0 && mi <= 59 ? mi : 0 });
    } else if (digits === '') {
      onTimeChange?.({ hour: null, minute: minute });
    }
    if (digits.length === 2) {
      minuteRef.current?.focus();
      minuteRef.current?.select();
    }
  };

  const handleMinuteType = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 2);
    setMinuteText(digits);
    const h = Number(hourText);
    const mi = Number(digits);
    if (digits !== '' && Number.isInteger(mi) && mi >= 0 && mi <= 59) {
      onTimeChange?.({ hour: hourText !== '' && Number.isInteger(h) && h >= 0 && h <= 23 ? h : hour, minute: mi });
    }
  };

  const selectedBranchIdx =
    hourText !== '' && Number.isInteger(Number(hourText)) && Number(hourText) >= 0 && Number(hourText) <= 23
      ? hourToBranchIndex(Number(hourText))
      : hour !== null
        ? hourToBranchIndex(hour)
        : -1;

  const inputBaseClass =
    'h-11 w-full rounded-xl border border-input bg-background px-3 text-center font-mono text-base font-semibold tracking-wider text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20';

  const comboBoxClass =
    'flex h-11 w-full items-stretch overflow-hidden rounded-xl border border-input bg-background transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20';

  const comboInputClass =
    'h-full min-w-0 flex-1 border-0 bg-transparent px-2 text-center font-mono text-base font-semibold tracking-wider text-foreground outline-none';

  const comboTriggerClass =
    'relative flex w-8 shrink-0 items-center justify-center border-l border-border/70 bg-card-soft/60 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground sm:w-9';

  const hiddenSelectClass =
    'absolute inset-0 h-full w-full cursor-pointer opacity-0';

  return (
    <div className={cn('space-y-3 rounded-xl border border-border bg-card-soft/50', compact ? 'p-3.5' : 'p-4')}>
      {/* Header + Solar/Lunar Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
          <Calendar className="size-4 text-primary" aria-hidden="true" />
          Ngày tháng năm sinh
          <span className="hidden text-[11px] font-normal text-muted-foreground sm:inline">
            (Gõ trực tiếp hoặc chọn nhanh)
          </span>
        </span>
        <div className="inline-flex rounded-lg border border-border bg-card p-0.5">
          {(
            [
              { id: 'solar', label: 'Dương lịch' },
              { id: 'lunar', label: 'Âm lịch' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                onCalendarTypeChange(t.id);
                onDateChange({ day, month, year, isLeapMonth: false });
              }}
              className={cn(
                'min-h-[32px] rounded-md px-3 py-1 text-xs font-semibold transition-colors',
                calendarType === t.id
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Unified Single-Row Combo Input: Direct Numeric Typing + Integrated Dropdown Chevron */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        {/* DAY */}
        <div className="space-y-1">
          <label htmlFor={`${idPrefix}-day`} className="block text-xs font-medium text-muted-foreground">
            Ngày (DD)
          </label>
          <div className={comboBoxClass}>
            <input
              ref={dayRef}
              id={`${idPrefix}-day`}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="bday-day"
              maxLength={2}
              placeholder="DD"
              value={dayText}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => handleDayType(e.target.value)}
              onBlur={() => {
                if (dayText.length === 1 && Number(dayText) >= 1) {
                  setDayText(dayText.padStart(2, '0'));
                }
              }}
              className={comboInputClass}
            />
            <div className={comboTriggerClass} title="Chọn nhanh ngày sinh">
              <ChevronDown className="pointer-events-none size-4" aria-hidden="true" />
              <select
                aria-label="Chọn nhanh ngày sinh"
                value={day !== null ? Math.min(day, maxDaysInMonth) : ''}
                onChange={(e) => {
                  const d = Number(e.target.value);
                  if (!d) return;
                  setDayText(String(d).padStart(2, '0'));
                  onDateChange({ day: d, month, year, isLeapMonth });
                }}
                className={hiddenSelectClass}
              >
                <option value="" disabled>Chọn ngày</option>
                {daysOptions.map((d) => (
                  <option key={d} value={d}>
                    Ngày {String(d).padStart(2, '0')}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* MONTH */}
        <div className="space-y-1">
          <label htmlFor={`${idPrefix}-month`} className="block text-xs font-medium text-muted-foreground">
            Tháng (MM)
          </label>
          <div className={comboBoxClass}>
            <input
              ref={monthRef}
              id={`${idPrefix}-month`}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="bday-month"
              maxLength={2}
              placeholder="MM"
              value={monthText}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => handleMonthType(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Backspace' && monthText === '') {
                  dayRef.current?.focus();
                }
              }}
              onBlur={() => {
                if (monthText.length === 1 && Number(monthText) >= 1) {
                  setMonthText(monthText.padStart(2, '0'));
                }
              }}
              className={comboInputClass}
            />
            <div className={comboTriggerClass} title="Chọn nhanh tháng sinh">
              <ChevronDown className="pointer-events-none size-4" aria-hidden="true" />
              <select
                aria-label="Chọn nhanh tháng sinh"
                value={month ?? ''}
                onChange={(e) => {
                  const m = Number(e.target.value);
                  if (!m) return;
                  const nextMax = calendarType === 'lunar' ? 30 : getDaysInSolarMonth(effectiveYear, m);
                  const clampedDay = day !== null ? Math.min(day, nextMax) : null;
                  setMonthText(String(m).padStart(2, '0'));
                  if (clampedDay !== null && clampedDay !== day) setDayText(String(clampedDay).padStart(2, '0'));
                  onDateChange({ day: clampedDay, month: m, year, isLeapMonth });
                }}
                className={hiddenSelectClass}
              >
                <option value="" disabled>Chọn tháng</option>
                {MONTHS_LIST.map((m) => (
                  <option key={m} value={m}>
                    Tháng {String(m).padStart(2, '0')}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* YEAR */}
        <div className="space-y-1">
          <label htmlFor={`${idPrefix}-year`} className="block text-xs font-medium text-muted-foreground">
            Năm (YYYY)
          </label>
          <div className={comboBoxClass}>
            <input
              ref={yearRef}
              id={`${idPrefix}-year`}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="bday-year"
              maxLength={4}
              placeholder="YYYY"
              value={yearText}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => handleYearType(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Backspace' && yearText === '') {
                  monthRef.current?.focus();
                }
              }}
              className={comboInputClass}
            />
            <div className={comboTriggerClass} title="Chọn nhanh năm sinh">
              <ChevronDown className="pointer-events-none size-4" aria-hidden="true" />
              <select
                aria-label="Chọn nhanh năm sinh"
                value={year ?? ''}
                onChange={(e) => {
                  const y = Number(e.target.value);
                  if (!y) return;
                  const nextMax = calendarType === 'lunar' ? 30 : getDaysInSolarMonth(y, effectiveMonth);
                  const clampedDay = day !== null ? Math.min(day, nextMax) : null;
                  setYearText(String(y));
                  if (clampedDay !== null && clampedDay !== day) setDayText(String(clampedDay).padStart(2, '0'));
                  onDateChange({ day: clampedDay, month, year: y, isLeapMonth: false });
                }}
                className={hiddenSelectClass}
              >
                <option value="" disabled>Chọn năm</option>
                {YEARS_LIST.map((y) => (
                  <option key={y} value={y}>
                    Năm {y}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Lunar Leap Month Checkbox */}
      {calendarType === 'lunar' && year !== null && leapMonthForYear !== null && (
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gold/40 bg-accent/40 px-3 py-2 text-xs font-medium text-foreground">
          <input
            type="checkbox"
            checked={isLeapMonth}
            onChange={(e) =>
              onDateChange({
                day: day !== null ? Math.min(day, 30) : null,
                month,
                year,
                isLeapMonth: e.target.checked,
              })
            }
            className="size-4 w-auto accent-[var(--primary)]"
          />
          <span>
            Tháng nhuận âm lịch (Năm {effectiveYear} có tháng <strong>{leapMonthForYear} nhuận</strong>)
          </span>
        </label>
      )}

      {/* Optional Synchronized Time Block (HH : mm + 12 Canh Giờ 2-way Sync) */}
      {showTime && (
        <div className="space-y-2 border-t border-border/70 pt-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <Clock className="size-3.5 text-primary" aria-hidden="true" />
            <span>Giờ sinh chính xác (gõ số hoặc chọn 12 Giờ Can Chi)</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-[1fr_1fr_1.6fr]">
            <div>
              <label htmlFor={`${idPrefix}-hour`} className="mb-1 block text-[11px] text-muted-foreground">
                Giờ (00–23)
              </label>
              <input
                ref={hourRef}
                id={`${idPrefix}-hour`}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={2}
                placeholder="HH"
                value={hourText}
                onFocus={(e) => e.currentTarget.select()}
                onChange={(e) => handleHourType(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Backspace' && hourText === '') {
                    yearRef.current?.focus();
                  }
                }}
                onBlur={() => {
                  if (hourText.length === 1) setHourText(hourText.padStart(2, '0'));
                }}
                className={inputBaseClass}
              />
            </div>
            <div>
              <label htmlFor={`${idPrefix}-minute`} className="mb-1 block text-[11px] text-muted-foreground">
                Phút (00–59)
              </label>
              <input
                ref={minuteRef}
                id={`${idPrefix}-minute`}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={2}
                placeholder="mm"
                value={minuteText}
                onFocus={(e) => e.currentTarget.select()}
                onChange={(e) => handleMinuteType(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Backspace' && minuteText === '') {
                    hourRef.current?.focus();
                  }
                }}
                onBlur={() => {
                  if (minuteText.length === 1) setMinuteText(minuteText.padStart(2, '0'));
                }}
                className={inputBaseClass}
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label htmlFor={`${idPrefix}-canh`} className="mb-1 block text-[11px] text-muted-foreground">
                12 Giờ Can Chi (đồng bộ 2 chiều)
              </label>
              <select
                id={`${idPrefix}-canh`}
                value={selectedBranchIdx >= 0 ? selectedBranchIdx : ''}
                onChange={(e) => {
                  const info = CANH_GIO_LIST[Number(e.target.value)];
                  if (info) {
                    setHourText(String(info.representativeHour).padStart(2, '0'));
                    setMinuteText('00');
                    onTimeChange?.({ hour: info.representativeHour, minute: 0 });
                  }
                }}
                className="h-11 w-full rounded-xl border border-input bg-background px-3 text-xs font-semibold text-foreground outline-none focus:border-primary"
              >
                <option value="" disabled>— Chọn 12 Giờ Can Chi —</option>
                {CANH_GIO_LIST.map((c) => (
                  <option key={c.branchIdx} value={c.branchIdx}>
                    Giờ {c.branch} ({c.rangeLabel})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Inline Instant Validation OR Direct Solar <-> Lunar Preview */}
      {validation.error && !isBlankStart ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
        >
          <AlertTriangle className="size-3.5 shrink-0" />
          <span>{validation.error}</span>
        </div>
      ) : (
        conversionPreview && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-gold/70 bg-background/85 px-3 py-2 text-xs">
            <span>
              <strong className="text-primary">
                {calendarType === 'solar' ? 'Quy đổi Âm lịch:' : 'Quy đổi Dương lịch:'}
              </strong>{' '}
              <strong>
                {calendarType === 'solar' ? conversionPreview.lunarLabel : conversionPreview.solarLabel}
              </strong>
            </span>
            <span className="text-muted-foreground">
              Năm <strong>{conversionPreview.yearCanChi}</strong> · Ngày{' '}
              <strong>{conversionPreview.dayCanChi}</strong>
              {showTime ? (
                <>
                  {' '}
                  · Giờ <strong>{conversionPreview.hourCanChi}</strong>
                </>
              ) : null}
            </span>
          </div>
        )
      )}
    </div>
  );
};

export default HybridBirthDateInput;

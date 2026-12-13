import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Clock,
  Compass,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  CANH_GIO_LIST,
  PERIOD_PRESETS,
  SUPPORTED_YEAR_MAX,
  SUPPORTED_YEAR_MIN,
  getLeapMonthOfLunarYear,
  hourToBranchIndex,
  isValidSolarDate,
  resolveBirthTimeCandidates,
  resolveZiWeiCalendar,
  searchBirthPlaces,
  type BirthPeriodPreset,
  type BirthPlaceOption,
  type BirthTimeAccuracyMode,
  type TimeStandard,
} from '@/lib/calendar';
import {
  DEFAULT_TUVI_RULE_CONFIG,
  NAM_PHAI_VN_PROFILE,
  type GenderRule,
  type LeapMonthRule,
  type TyHourMode,
  type YearBoundaryRule,
  type ZiWeiChartInput,
} from '@/lib/ziwei';
import { cn } from '@/lib/utils';

interface NatalChartFormProps {
  initialInput?: ZiWeiChartInput;
  editingLabel?: string;
  onCancelEdit?: () => void;
  onSubmit: (input: ZiWeiChartInput, candidateHours?: number[]) => void;
}

export const NatalChartForm: React.FC<NatalChartFormProps> = ({
  initialInput,
  editingLabel,
  onCancelEdit,
  onSubmit,
}) => {
  const [fullName, setFullName] = useState(initialInput?.fullName ?? '');
  const [gender, setGender] = useState<GenderRule>(initialInput?.gender ?? 'male');
  const [calendarType, setCalendarType] = useState<'solar' | 'lunar'>(
    initialInput?.calendarType ?? 'solar',
  );
  const [day, setDay] = useState(initialInput?.day ?? 15);
  const [month, setMonth] = useState(initialInput?.month ?? 8);
  const [year, setYear] = useState(initialInput?.year ?? 1990);
  const [isLeapMonth, setIsLeapMonth] = useState(Boolean(initialInput?.isLeapMonth));

  const [accuracyMode, setAccuracyMode] = useState<BirthTimeAccuracyMode>('exact');
  const [hour, setHour] = useState(initialInput?.hour ?? 9);
  const [minute, setMinute] = useState(initialInput?.minute ?? 30);
  const [periodPreset, setPeriodPreset] = useState<BirthPeriodPreset>('morning');

  const [placeQuery, setPlaceQuery] = useState(initialInput?.birthPlaceName ?? '');
  const [selectedPlace, setSelectedPlace] = useState<BirthPlaceOption | null>(() => {
    if (!initialInput?.birthPlaceName) return null;
    const hit = searchBirthPlaces(initialInput.birthPlaceName.split(',')[0])[0];
    return hit ?? null;
  });
  const [showPlaceDropdown, setShowPlaceDropdown] = useState(false);
  const [useManualCoords, setUseManualCoords] = useState(
    Boolean(
      (initialInput?.manualUtcOffsetMinutes !== undefined ||
        (initialInput?.longitude !== undefined && !initialInput?.timeZone)),
    ),
  );
  const [manualLat, setManualLat] = useState(
    initialInput?.latitude !== undefined ? String(initialInput.latitude) : '21.0285',
  );
  const [manualLon, setManualLon] = useState(
    initialInput?.longitude !== undefined ? String(initialInput.longitude) : '105.8542',
  );
  const [manualUtcOffsetHours, setManualUtcOffsetHours] = useState(
    initialInput?.manualUtcOffsetMinutes !== undefined
      ? initialInput.manualUtcOffsetMinutes / 60
      : 7,
  );

  const hasGeoLocation = Boolean(
    selectedPlace || (useManualCoords && !Number.isNaN(Number(manualLon))),
  );
  const effectiveLat = selectedPlace
    ? selectedPlace.latitude
    : useManualCoords && !Number.isNaN(Number(manualLat))
      ? Number(manualLat)
      : undefined;
  const effectiveLon = selectedPlace
    ? selectedPlace.longitude
    : useManualCoords && !Number.isNaN(Number(manualLon))
      ? Number(manualLon)
      : undefined;
  const effectiveManualUtcMinutes =
    !selectedPlace && useManualCoords ? Math.round(manualUtcOffsetHours * 60) : undefined;

  const [timeStandard, setTimeStandard] = useState<TimeStandard>(
    initialInput?.timeStandard ?? 'local_clock',
  );
  const [targetYear, setTargetYear] = useState(initialInput?.targetYear ?? new Date().getFullYear());
  const [showAdvanced, setShowAdvanced] = useState(
    Boolean(
      initialInput?.personalContext?.occupation ||
        initialInput?.personalContext?.currentGoal ||
        initialInput?.personalContext?.notes,
    ),
  );
  const [occupation, setOccupation] = useState(initialInput?.personalContext?.occupation ?? '');
  const [currentGoal, setCurrentGoal] = useState(initialInput?.personalContext?.currentGoal ?? '');
  const [profileNotes, setProfileNotes] = useState(initialInput?.personalContext?.notes ?? '');
  const [tyHourMode, setTyHourMode] = useState<TyHourMode>(
    initialInput?.ruleConfig?.tyHourMode ?? initialInput?.ziHourRule ?? DEFAULT_TUVI_RULE_CONFIG.tyHourMode,
  );
  const [leapMonthRule, setLeapMonthRule] = useState<LeapMonthRule>(
    initialInput?.ruleConfig?.leapMonthRule ?? DEFAULT_TUVI_RULE_CONFIG.leapMonthRule,
  );
  const [yearBoundary, setYearBoundary] = useState<YearBoundaryRule>(
    initialInput?.ruleConfig?.yearBoundary ?? DEFAULT_TUVI_RULE_CONFIG.yearBoundary,
  );

  const placeResults = useMemo(() => searchBirthPlaces(placeQuery).slice(0, 8), [placeQuery]);
  const leapMonthForYear = useMemo(
    () => (calendarType === 'lunar' ? getLeapMonthOfLunarYear(year) : null),
    [calendarType, year],
  );

  // Bidirectional calendar conversion & live preview (shares exact `resolveZiWeiCalendar` pipeline)
  const preview = useMemo(() => {
    try {
      if (year < SUPPORTED_YEAR_MIN || year > SUPPORTED_YEAR_MAX) {
        return { error: `Năm sinh phải nằm trong khoảng ${SUPPORTED_YEAR_MIN}–${SUPPORTED_YEAR_MAX}.` };
      }
      if (calendarType === 'solar' && !isValidSolarDate(day, month, year)) {
        return { error: `Ngày dương lịch ${day}/${month}/${year} không tồn tại.` };
      }
      const cal = resolveZiWeiCalendar({
        calendarType,
        year,
        month,
        day,
        isLeapMonth: calendarType === 'lunar' ? isLeapMonth : false,
        hour,
        minute,
        latitude: effectiveLat,
        longitude: effectiveLon,
        timeZone: selectedPlace?.timeZone,
        manualUtcOffsetMinutes: effectiveManualUtcMinutes,
        timeStandard: hasGeoLocation ? timeStandard : 'local_clock',
        tyHourMode,
        leapMonthRule,
        yearBoundary,
      });
      return {
        error: null,
        solar: cal.effectiveSolarDate,
        lunar: cal.lunarDate,
        effectiveLunarMonth: cal.effectiveLunarMonth,
        dayAdvancedByEarlyZi: cal.dayAdvancedByEarlyZi,
        solarTime: cal.solarTime,
        pillars: cal.pillars,
      };
    } catch (e) {
      return { error: e instanceof Error ? e.message : 'Ngày sinh không hợp lệ.' };
    }
  }, [
    calendarType,
    day,
    month,
    year,
    isLeapMonth,
    hour,
    minute,
    selectedPlace,
    effectiveLat,
    effectiveLon,
    effectiveManualUtcMinutes,
    hasGeoLocation,
    timeStandard,
    tyHourMode,
    leapMonthRule,
    yearBoundary,
  ]);

  const timeCandidates = useMemo(
    () =>
      resolveBirthTimeCandidates({
        mode: accuracyMode,
        hour,
        periodPreset,
      }),
    [accuracyMode, hour, periodPreset],
  );

  const selectedBranchIdx = hourToBranchIndex(hour);

  const handleSubmit = (e: React.FormEvent, forceExplorer = false) => {
    e.preventDefault();
    if (preview.error) return;
    const effectiveMode: BirthTimeAccuracyMode = forceExplorer ? 'unknown' : accuracyMode;
    const resolved = resolveBirthTimeCandidates({
      mode: effectiveMode,
      hour,
      periodPreset,
    });
    const payload: ZiWeiChartInput = {
      fullName: fullName.trim() || undefined,
      gender,
      calendarType,
      year,
      month,
      day,
      isLeapMonth: calendarType === 'lunar' ? isLeapMonth : false,
      hour: effectiveMode === 'exact' ? hour : resolved.candidates[0].representativeHour,
      minute: effectiveMode === 'exact' ? minute : 0,
      birthPlaceName: selectedPlace
        ? `${selectedPlace.name}, ${selectedPlace.country}`
        : placeQuery.trim() || (useManualCoords ? `Tọa độ thủ công (${manualLat}°, ${manualLon}°)` : undefined),
      latitude: effectiveLat,
      longitude: effectiveLon,
      timeZone: selectedPlace?.timeZone,
      manualUtcOffsetMinutes: effectiveManualUtcMinutes,
      timeStandard: hasGeoLocation ? timeStandard : 'local_clock',
      ziHourRule: tyHourMode,
      ruleConfig: {
        tyHourMode,
        leapMonthRule,
        yearBoundary,
      },
      schoolId: 'nam_phai_vn_v1',
      targetYear,
      personalContext:
        occupation.trim() || currentGoal.trim() || profileNotes.trim()
          ? {
              occupation: occupation.trim() || undefined,
              currentGoal: currentGoal.trim() || undefined,
              notes: profileNotes.trim() || undefined,
            }
          : undefined,
    };
    onSubmit(
      payload,
      effectiveMode === 'exact' ? undefined : resolved.candidates.map((c) => c.representativeHour),
    );
  };

  return (
    <form onSubmit={(e) => handleSubmit(e, false)} className="grid grid-cols-1 gap-6 lg:grid-cols-[1.35fr_0.95fr]">
      {/* Left: Structured Form Inputs */}
      <div className="oriental-card space-y-6 p-6">
        <div className="border-b border-border pb-4">
          <div className="mb-1.5 inline-flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-gold-soft uppercase">
            <span className="seal-stamp size-5 text-[0.65rem]">命</span>
            <span>Lập Lá Số Tử Vi · {NAM_PHAI_VN_PROFILE.name}</span>
          </div>
          <h1 className="m-0 font-heading text-2xl font-bold text-foreground">
            Nhập Thông Tin Sinh Chính Xác
          </h1>
          <p className="mt-1 mb-0 text-sm text-muted-foreground">
            Hệ thống tính lịch Âm/Dương hai chiều, Can Chi và hiệu chỉnh Giờ Mặt Trời thật bằng thuật
            toán độc lập — không sử dụng AI để an sao.
          </p>
        </div>

        {/* 1. Identity & Gender */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="zw-name" className="mb-1.5 block text-sm font-semibold text-foreground">
              Họ và tên / Biệt danh <span className="font-normal text-muted-foreground">(không bắt buộc)</span>
            </label>
            <Input
              id="zw-name"
              placeholder="Ví dụ: Nguyễn Minh An"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div>
            <span className="mb-1.5 block text-sm font-semibold text-foreground">
              Giới tính (quy tắc Âm Dương Nam Nữ)
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'male', label: 'Nam' },
                  { id: 'female', label: 'Nữ' },
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGender(g.id)}
                  className={cn(
                    'min-h-[44px] rounded-xl border text-sm font-semibold transition-colors',
                    gender === g.id
                      ? 'border-primary bg-primary/10 text-foreground'
                      : 'border-border bg-card text-muted-foreground hover:border-gold',
                  )}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 2. Calendar Type & Date */}
        <div className="space-y-3 rounded-xl border border-border bg-card-soft/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <Calendar className="size-4 text-primary" />
              Ngày tháng năm sinh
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
                    setCalendarType(t.id);
                    setIsLeapMonth(false);
                  }}
                  className={cn(
                    'rounded-md px-3 py-1 text-xs font-semibold transition-colors',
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

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="zw-day" className="mb-1 block text-xs font-medium text-muted-foreground">
                Ngày
              </label>
              <Input
                id="zw-day"
                type="number"
                min={1}
                max={31}
                value={day}
                onChange={(e) => setDay(Number(e.target.value) || 1)}
              />
            </div>
            <div>
              <label htmlFor="zw-month" className="mb-1 block text-xs font-medium text-muted-foreground">
                Tháng
              </label>
              <Input
                id="zw-month"
                type="number"
                min={1}
                max={12}
                value={month}
                onChange={(e) => setMonth(Number(e.target.value) || 1)}
              />
            </div>
            <div>
              <label htmlFor="zw-year" className="mb-1 block text-xs font-medium text-muted-foreground">
                Năm ({SUPPORTED_YEAR_MIN}–{SUPPORTED_YEAR_MAX})
              </label>
              <Input
                id="zw-year"
                type="number"
                min={SUPPORTED_YEAR_MIN}
                max={SUPPORTED_YEAR_MAX}
                value={year}
                onChange={(e) => setYear(Number(e.target.value) || 1990)}
              />
            </div>
          </div>

          {calendarType === 'lunar' && leapMonthForYear !== null && (
            <label className="mt-1 inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
              <input
                type="checkbox"
                checked={isLeapMonth}
                onChange={(e) => setIsLeapMonth(e.target.checked)}
                className="size-4 w-auto accent-[var(--primary)]"
              />
              <span>
                Tháng nhuận âm lịch (Năm {year} có tháng {leapMonthForYear} nhuận)
              </span>
            </label>
          )}
        </div>

        {/* 3. Birth Time Accuracy Modes */}
        <div className="space-y-3 rounded-xl border border-border bg-card-soft/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <Clock className="size-4 text-primary" />
              Độ chính xác giờ sinh
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {(
              [
                { id: 'exact', label: 'Giờ chính xác' },
                { id: 'period', label: 'Nhớ khoảng buổi' },
                { id: 'unknown', label: 'Không nhớ giờ' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setAccuracyMode(m.id)}
                className={cn(
                  'min-h-[40px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors',
                  accuracyMode === m.id
                    ? 'border-primary bg-primary/10 text-foreground'
                    : 'border-border bg-card text-muted-foreground hover:border-gold',
                )}
              >
                {m.label}
              </button>
            ))}
          </div>

          {accuracyMode === 'exact' && (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="zw-hour" className="mb-1 block text-xs text-muted-foreground">
                    Giờ (0–23)
                  </label>
                  <Input
                    id="zw-hour"
                    type="number"
                    min={0}
                    max={23}
                    value={hour}
                    onChange={(e) => setHour(Math.max(0, Math.min(23, Number(e.target.value) || 0)))}
                  />
                </div>
                <div>
                  <label htmlFor="zw-minute" className="mb-1 block text-xs text-muted-foreground">
                    Phút (0–59)
                  </label>
                  <Input
                    id="zw-minute"
                    type="number"
                    min={0}
                    max={59}
                    value={minute}
                    onChange={(e) => setMinute(Math.max(0, Math.min(59, Number(e.target.value) || 0)))}
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label htmlFor="zw-canh" className="mb-1 block text-xs text-muted-foreground">
                    Canh giờ Địa Chi
                  </label>
                  <select
                    id="zw-canh"
                    value={selectedBranchIdx}
                    onChange={(e) => {
                      const info = CANH_GIO_LIST[Number(e.target.value)];
                      if (info) {
                        setHour(info.representativeHour);
                        setMinute(0);
                      }
                    }}
                    className="h-10 rounded-xl border border-input bg-card pl-3 pr-9 text-sm"
                  >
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

          {accuracyMode === 'period' && (
            <div className="space-y-2.5 pt-1">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {(Object.keys(PERIOD_PRESETS) as Array<keyof typeof PERIOD_PRESETS>).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPeriodPreset(key)}
                    className={cn(
                      'rounded-lg border p-2 text-left text-xs transition-colors',
                      periodPreset === key
                        ? 'border-primary bg-primary/10 text-foreground'
                        : 'border-border bg-card text-muted-foreground hover:border-gold',
                    )}
                  >
                    <div className="font-semibold">{PERIOD_PRESETS[key].label}</div>
                    <div className="text-[0.7rem] opacity-80">{PERIOD_PRESETS[key].description}</div>
                  </button>
                ))}
              </div>
              <p className="m-0 text-xs text-muted-foreground">
                Hệ thống sẽ sinh <strong>{timeCandidates.candidates.length} lá số ứng viên</strong> (Giờ{' '}
                {timeCandidates.branchNames.join(', ')}) để bạn đối chiếu, không tự chọn một giờ duy nhất.
              </p>
            </div>
          )}

          {accuracyMode === 'unknown' && (
            <p className="m-0 text-xs text-muted-foreground">
              Chế độ Khảo Giờ Sinh sẽ tạo đủ <strong>12 lá số ứng viên (Tý → Hợi)</strong> để so sánh
              Mệnh, Thân, Ngũ Hành Cục và cấu trúc chính tinh.
            </p>
          )}
        </div>

        {/* 4. Birth Place & Time Standard */}
        <div className="space-y-3 rounded-xl border border-border bg-card-soft/50 p-4">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
            <MapPin className="size-4 text-primary" />
            Nơi sinh & Chuẩn giờ lập lá số
          </span>

          <div className="relative">
            <Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" />
            <Input
              placeholder="Tìm tỉnh/thành Việt Nam hoặc quốc tế (VD: Hà Nội, TP. Hồ Chí Minh, Tokyo, New York)..."
              value={placeQuery}
              onFocus={() => setShowPlaceDropdown(true)}
              onChange={(e) => {
                setPlaceQuery(e.target.value);
                setSelectedPlace(null);
                setShowPlaceDropdown(true);
              }}
              style={{ paddingLeft: '2.4rem' }}
            />
            {showPlaceDropdown && placeResults.length > 0 && (
              <div className="absolute z-20 mt-1 max-h-52 w-full overflow-y-auto rounded-xl border border-border bg-card p-1 shadow-lg">
                {placeResults.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSelectedPlace(p);
                      setPlaceQuery(`${p.name}, ${p.country}`);
                      setShowPlaceDropdown(false);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs hover:bg-card-soft"
                  >
                    <span className="font-medium text-foreground">
                      {p.name} · <span className="text-muted-foreground">{p.country}</span>
                    </span>
                    <span className="text-[0.7rem] text-muted-foreground">
                      {p.timeZone} ({p.longitude.toFixed(2)}°E)
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quick VN City Chips (optional user click, never pre-selected) */}
          <div className="flex flex-wrap gap-1.5">
            {['Hà Nội', 'TP. Hồ Chí Minh', 'Đà Nẵng', 'Hải Phòng', 'Cần Thơ'].map((city) => {
              const hit = searchBirthPlaces(city)[0];
              if (!hit) return null;
              return (
                <button
                  key={hit.id}
                  type="button"
                  onClick={() => {
                    setSelectedPlace(hit);
                    setPlaceQuery(`${hit.name}, ${hit.country}`);
                    setShowPlaceDropdown(false);
                  }}
                  className={cn(
                    'rounded-full border px-2.5 py-1 text-[0.72rem] font-medium transition-colors',
                    selectedPlace?.id === hit.id
                      ? 'border-primary bg-primary/10 text-foreground'
                      : 'border-border bg-card text-muted-foreground hover:border-gold',
                  )}
                >
                  {hit.name}
                </button>
              );
            })}
          </div>

          {/* Offline Manual Coordinates & UTC Offset Toggle (V5 Section 05.1) */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setUseManualCoords((v) => !v);
                if (!useManualCoords) setSelectedPlace(null);
              }}
              className="text-xs font-semibold text-primary underline-offset-4 hover:underline"
            >
              {useManualCoords
                ? 'Ẩn nhập tọa độ & múi giờ thủ công'
                : '+ Nhập tọa độ kinh/vĩ độ & múi giờ UTC thủ công (Offline)'}
            </button>
            {selectedPlace && (
              <div className="flex flex-wrap gap-1.5 text-xs text-muted-foreground">
                <Badge variant="outline">Lat {selectedPlace.latitude.toFixed(3)}°</Badge>
                <Badge variant="outline">Lon {selectedPlace.longitude.toFixed(3)}°</Badge>
                <Badge variant="outline">{selectedPlace.timeZone}</Badge>
              </div>
            )}
          </div>

          {useManualCoords && !selectedPlace && (
            <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-border-gold bg-card p-3 sm:grid-cols-3">
              <div>
                <label htmlFor="zw-manual-lat" className="mb-1 block text-[11px] font-medium text-muted-foreground">
                  Vĩ độ (Latitude, -90..90)
                </label>
                <Input
                  id="zw-manual-lat"
                  type="number"
                  step="0.0001"
                  min={-90}
                  max={90}
                  value={manualLat}
                  onChange={(e) => setManualLat(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="zw-manual-lon" className="mb-1 block text-[11px] font-medium text-muted-foreground">
                  Kinh độ (Longitude, -180..180)
                </label>
                <Input
                  id="zw-manual-lon"
                  type="number"
                  step="0.0001"
                  min={-180}
                  max={180}
                  value={manualLon}
                  onChange={(e) => setManualLon(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="zw-manual-utc" className="mb-1 block text-[11px] font-medium text-muted-foreground">
                  Múi giờ chuẩn (UTC Offset)
                </label>
                <select
                  id="zw-manual-utc"
                  value={manualUtcOffsetHours}
                  onChange={(e) => setManualUtcOffsetHours(Number(e.target.value))}
                  className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs"
                >
                  {[-11, -10, -9, -8, -7, -6, -5, -4, -3, 0, 1, 2, 3, 4, 5, 5.5, 6, 7, 8, 9, 9.5, 10, 11, 12].map((h) => (
                    <option key={h} value={h}>
                      UTC{h >= 0 ? `+${h}` : h}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {(
              [
                { id: 'local_clock', label: 'Giờ đồng hồ địa phương' },
                { id: 'mean_solar', label: 'Giờ Mặt Trời trung bình' },
                { id: 'true_solar', label: 'Giờ Mặt Trời thật (TST)' },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                disabled={s.id !== 'local_clock' && !hasGeoLocation}
                onClick={() => setTimeStandard(s.id)}
                className={cn(
                  'min-h-[40px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45',
                  timeStandard === s.id
                    ? 'border-primary bg-primary/10 text-foreground'
                    : 'border-border bg-card text-muted-foreground hover:border-gold',
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
          {!hasGeoLocation && (
            <p className="m-0 text-[0.75rem] text-muted-foreground">
              Chọn nơi sinh hoặc nhập tọa độ & múi giờ thủ công để mở khóa hiệu chỉnh kinh độ và Giờ Mặt Trời thật (hệ thống không tự mặc định tọa độ Hà Nội hay múi giờ +07:00).
            </p>
          )}
        </div>

        {/* 5. Advanced Optional Context */}
        <div className="rounded-xl border border-border bg-card">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold text-foreground"
          >
            <span className="inline-flex items-center gap-2">
              <SlidersHorizontal className="size-4 text-gold-soft" />
              Tùy chọn nâng cao (Năm luận giải, bối cảnh nghề nghiệp cho AI)
            </span>
            <span className="text-xs text-muted-foreground">{showAdvanced ? 'Thu gọn' : 'Mở rộng'}</span>
          </button>
          {showAdvanced && (
            <div className="space-y-3 border-t border-border p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="zw-target-year" className="mb-1 block text-xs text-muted-foreground">
                    Năm xem vận hạn (Lưu Niên)
                  </label>
                  <Input
                    id="zw-target-year"
                    type="number"
                    min={1950}
                    max={2100}
                    value={targetYear}
                    onChange={(e) => setTargetYear(Number(e.target.value) || new Date().getFullYear())}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-muted-foreground">Trường phái</label>
                  <Input value={`${NAM_PHAI_VN_PROFILE.name} (108 sao)`} readOnly />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="zw-ty-mode" className="mb-1 block text-xs text-muted-foreground">
                    Ranh giới Giờ Tý (23h–24h)
                  </label>
                  <select
                    id="zw-ty-mode"
                    value={tyHourMode}
                    onChange={(e) => setTyHourMode(e.target.value as TyHourMode)}
                    className="h-10 w-full rounded-xl border border-input bg-card pl-3 pr-9 text-xs"
                  >
                    <option value="early_zi_next_day">Sang ngày mới từ 23:00 (Mặc định)</option>
                    <option value="midnight_split">Tách Tý sớm / Tý muộn qua 00:00</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="zw-leap-rule" className="mb-1 block text-xs text-muted-foreground">
                    Quy tắc Tháng Nhuận
                  </label>
                  <select
                    id="zw-leap-rule"
                    value={leapMonthRule}
                    onChange={(e) => setLeapMonthRule(e.target.value as LeapMonthRule)}
                    className="h-10 w-full rounded-xl border border-input bg-card pl-3 pr-9 text-xs"
                  >
                    <option value="split_15th">1–15 tháng chính, 16–30 tháng sau (Mặc định)</option>
                    <option value="keep_current">Giữ nguyên tháng chính</option>
                    <option value="next_month">Tính sang tháng kế tiếp</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="zw-year-boundary" className="mb-1 block text-xs text-muted-foreground">
                    Mốc đổi Can Chi năm
                  </label>
                  <select
                    id="zw-year-boundary"
                    value={yearBoundary}
                    onChange={(e) => setYearBoundary(e.target.value as YearBoundaryRule)}
                    className="h-10 w-full rounded-xl border border-input bg-card pl-3 pr-9 text-xs"
                  >
                    <option value="lunar_new_year">Mùng 1 Tết Âm lịch (Mặc định Tử Vi)</option>
                    <option value="lichun">Tiết Lập Xuân (315°)</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="zw-occ" className="mb-1 block text-xs text-muted-foreground">
                    Nghề nghiệp hiện tại (chỉ cá nhân hóa diễn giải AI)
                  </label>
                  <Input
                    id="zw-occ"
                    placeholder="VD: Kỹ sư, Kinh doanh, Giảng viên..."
                    value={occupation}
                    onChange={(e) => setOccupation(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="zw-goal" className="mb-1 block text-xs text-muted-foreground">
                    Chủ đề / Mục tiêu muốn luận
                  </label>
                  <Input
                    id="zw-goal"
                    placeholder="VD: Định hướng sự nghiệp 3 năm tới"
                    value={currentGoal}
                    onChange={(e) => setCurrentGoal(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="zw-notes" className="mb-1 block text-xs text-muted-foreground">
                  Ghi chú hồ sơ (lưu trọn bộ cùng lá số trên thiết bị)
                </label>
                <Input
                  id="zw-notes"
                  placeholder="VD: Đang cân nhắc chuyển ngành, lập gia đình, sinh mổ/sinh thường..."
                  value={profileNotes}
                  onChange={(e) => setProfileNotes(e.target.value)}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right: Live Data Preview & Actions */}
      <aside className="oriental-card-gold flex flex-col justify-between p-6">
        <div className="space-y-4">
          <div className="border-b border-border pb-3">
            <p className="m-0 text-xs font-bold tracking-[0.18em] text-gold-soft uppercase">
              Kiểm Tra Trước Khi Lập Số
            </p>
            <h3 className="mt-1 mb-0 font-heading text-xl font-bold text-foreground">
              Bản Tóm Tắt Dữ Liệu Lịch
            </h3>
          </div>

          {preview.error ? (
            <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="size-4" />
                Dữ liệu ngày sinh chưa hợp lệ
              </div>
              <p className="mt-1 mb-0 text-xs">{preview.error}</p>
            </div>
          ) : (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-border bg-card-soft/60 p-3">
                  <div className="text-[0.7rem] font-semibold text-muted-foreground uppercase">
                    Dương lịch
                  </div>
                  <div className="mt-0.5 font-semibold text-foreground">
                    {preview.solar?.day}/{preview.solar?.month}/{preview.solar?.year}
                  </div>
                </div>
                <div className="rounded-xl border border-border bg-card-soft/60 p-3">
                  <div className="text-[0.7rem] font-semibold text-muted-foreground uppercase">
                    Âm lịch
                  </div>
                  <div className="mt-0.5 font-semibold text-foreground">
                    {preview.lunar?.day}/{preview.lunar?.month}
                    {preview.lunar?.isLeap ? ' (Nhuận)' : ''}/{preview.lunar?.year}
                    {preview.lunar?.isSoc && <span className="ml-1 text-xs text-cinnabar-text">· Sóc</span>}
                    {preview.lunar?.isVong && <span className="ml-1 text-xs text-gold-soft">· Vọng</span>}
                  </div>
                </div>
              </div>

              {preview.pillars && (
                <div className="rounded-xl border border-border bg-card p-3">
                  <div className="mb-1.5 text-[0.7rem] font-semibold text-muted-foreground uppercase">
                    Tứ Trụ Can Chi (Quy ước Tử Vi)
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      Năm: <strong>{preview.pillars.year.label}</strong> ({preview.pillars.year.napAm.name})
                    </div>
                    <div>
                      Tháng: <strong>{preview.pillars.month.label}</strong>
                    </div>
                    <div>
                      Ngày: <strong>{preview.pillars.day.label}</strong>
                    </div>
                    <div>
                      Giờ: <strong>{preview.pillars.hour.label}</strong> (Canh {preview.pillars.hour.branch})
                    </div>
                  </div>
                </div>
              )}

              {preview.solarTime && (
                <div
                  className={cn(
                    'rounded-xl border p-3 text-xs',
                    preview.solarTime.branchChanged
                      ? 'border-cinnabar/50 bg-cinnabar-soft'
                      : 'border-gold/45 bg-accent/55',
                  )}
                >
                  <div className="font-semibold text-foreground">
                    Hiệu chỉnh {timeStandard === 'true_solar' ? 'Giờ Mặt Trời thật' : 'Giờ Mặt Trời trung bình'}
                  </div>
                  <div className="mt-1 space-y-0.5 text-muted-foreground">
                    <div>
                      Đồng hồ: {String(hour).padStart(2, '0')}:{String(minute).padStart(2, '0')} ({preview.solarTime.offsetLabel}
                      {preview.solarTime.isDst ? ', DST' : ''}) → Hiệu chỉnh:{' '}
                      <strong className="text-foreground">
                        {String(preview.solarTime.effectiveTime.hour).padStart(2, '0')}:
                        {String(preview.solarTime.effectiveTime.minute).padStart(2, '0')} (Giờ{' '}
                        {preview.solarTime.effectiveBranch})
                      </strong>
                    </div>
                    <div>
                      Kinh độ: {preview.solarTime.longitudeCorrectionMinutes}p · EoT:{' '}
                      {preview.solarTime.equationOfTimeMinutes}p · Tổng: {preview.solarTime.totalCorrectionMinutes}p
                    </div>
                  </div>
                  {preview.solarTime.branchChanged && (
                    <div className="mt-1.5 flex items-center gap-1 font-semibold text-cinnabar-text">
                      <AlertTriangle className="size-3.5" />
                      Chuẩn giờ này đổi canh giờ ({preview.solarTime.clockBranch} →{' '}
                      {preview.solarTime.effectiveBranch})
                      {preview.solarTime.dayShift !== 0 ? ' và đổi ngày!' : '!'}
                    </div>
                  )}
                </div>
              )}

              <div className="rounded-xl border border-border bg-card-soft/40 p-3 text-xs text-muted-foreground">
                <div>
                  Trường phái: <strong className="text-foreground">{NAM_PHAI_VN_PROFILE.name}</strong>
                </div>
                <div>
                  Năm luận giải: <strong className="text-foreground">{targetYear}</strong>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 space-y-2.5">
          {editingLabel && (
            <div className="rounded-xl border border-border-gold bg-accent/45 px-3 py-2 text-xs text-foreground">
              Đang chỉnh sửa hồ sơ: <strong>{editingLabel}</strong>
            </div>
          )}
          <Button
            type="submit"
            size="lg"
            disabled={Boolean(preview.error)}
            className="h-12 w-full rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:opacity-95"
          >
            <Sparkles className="mr-2 size-4" />
            {editingLabel
              ? 'Lưu cập nhật & Lập lại lá số'
              : accuracyMode === 'exact'
                ? 'Lập lá số Tử Vi'
                : `Lập ${timeCandidates.candidates.length} lá số ứng viên`}
          </Button>
          {editingLabel && onCancelEdit && (
            <Button
              type="button"
              variant="outline"
              onClick={onCancelEdit}
              className="h-10 w-full rounded-xl text-xs font-semibold"
            >
              Hủy chỉnh sửa
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            disabled={Boolean(preview.error)}
            onClick={(e) => handleSubmit(e, true)}
            className="h-11 w-full rounded-xl border-border-gold text-xs font-semibold"
          >
            <Compass className="mr-1.5 size-4 text-gold-soft" />
            Chưa chắc giờ sinh? Khảo giờ sinh (12 canh giờ)
          </Button>
        </div>
      </aside>
    </form>
  );
};

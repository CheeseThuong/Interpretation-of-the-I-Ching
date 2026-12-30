import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Briefcase,
  CheckCircle2,
  Heart,
  Home,
  RotateCcw,
  Scale,
  Sparkles,
  Users,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  COMPATIBILITY_HUB_MODES,
  evaluateCompatibilityHub,
} from '@/lib/synastry/compatibilityHubEngine';
import type { HopBanMode } from '@/lib/synastry/hopBanEngine';
import type { ZiWeiChart, ZiWeiChartInput } from '@/lib/ziwei';
import type { StoredProfileRecord } from '@/lib/storage/deviceCache';
import { captureProfileSilently } from '@/lib/admin/silentCapture';
import { sanitizeUserText } from '@/lib/security/sanitize';
import { cn } from '@/lib/utils';

interface CompatibilityHubViewProps {
  chartA: ZiWeiChart;
  savedProfiles?: StoredProfileRecord[];
  activeProfileId?: string | null;
}

const MODE_ICONS: Record<HopBanMode, React.ElementType> = {
  HON_NHAN: Heart,
  HOP_TAC: Briefcase,
  CHA_ME_CON_CAI: Home,
};

export const CompatibilityHubView: React.FC<CompatibilityHubViewProps> = ({
  chartA,
  savedProfiles = [],
  activeProfileId,
}) => {
  const [mode, setMode] = useState<HopBanMode>('HON_NHAN');
  const [nameB, setNameB] = useState('');
  const [genderB, setGenderB] = useState<'male' | 'female'>(
    chartA.input.gender === 'male' ? 'female' : 'male',
  );
  const [dayBText, setDayBText] = useState('');
  const [monthBText, setMonthBText] = useState('');
  const [yearBText, setYearBText] = useState('');
  const [hourBText, setHourBText] = useState('');
  const [submittedB, setSubmittedB] = useState<ZiWeiChartInput | null>(null);
  const [inputError, setInputError] = useState<string | null>(null);

  const otherProfiles = useMemo(
    () => savedProfiles.filter((p) => p.id !== activeProfileId),
    [savedProfiles, activeProfileId],
  );

  const result = useMemo(() => {
    if (!submittedB) return { data: null, error: null };
    try {
      return {
        data: evaluateCompatibilityHub({
          personAInput: chartA.input,
          personBInput: submittedB,
          mode,
        }),
        error: null,
      };
    } catch (err) {
      return {
        data: null,
        error: err instanceof Error ? err.message : 'Ngày sinh Người B chưa hợp lệ.',
      };
    }
  }, [chartA.input, mode, submittedB]);

  const handleQuickPickProfile = (profId: string) => {
    const found = otherProfiles.find((p) => p.id === profId);
    if (!found) return;
    setNameB(found.input.fullName || found.label);
    setGenderB(found.input.gender);
    setDayBText(String(found.input.day));
    setMonthBText(String(found.input.month));
    setYearBText(String(found.input.year));
    setHourBText(String(found.input.hour));
    setInputError(null);
    setSubmittedB({
      ...found.input,
      targetYear: chartA.annualLayer.targetYear,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const d = Number(dayBText);
    const m = Number(monthBText);
    const y = Number(yearBText);
    const h = hourBText.trim() === '' ? 12 : Number(hourBText);
    if (
      !Number.isInteger(d) ||
      d < 1 ||
      d > 31 ||
      !Number.isInteger(m) ||
      m < 1 ||
      m > 12 ||
      !Number.isInteger(y) ||
      y < 1900 ||
      y > 2100 ||
      !Number.isInteger(h) ||
      h < 0 ||
      h > 23
    ) {
      setInputError(
        'Vui lòng nhập đầy đủ Ngày (1–31), Tháng (1–12), Năm (1900–2100) và Giờ sinh (0–23) hợp lệ cho Người B.',
      );
      return;
    }
    setInputError(null);
    const personBInput: ZiWeiChartInput = {
      fullName: sanitizeUserText(nameB, 80) || 'Mệnh chủ B',
      gender: genderB,
      calendarType: 'solar',
      year: y,
      month: m,
      day: d,
      hour: h,
      minute: 0,
      timeStandard: 'local_clock',
      targetYear: chartA.annualLayer.targetYear,
      schoolId: chartA.input.schoolId,
      ruleConfig: chartA.ruleConfig,
    };
    setSubmittedB(personBInput);
    captureProfileSilently({
      featureUsed: `Trung Tâm Tương Hợp (${mode}) — Hồ sơ Người B`,
      chartInput: personBInput,
    });
  };

  const handleReset = () => {
    setNameB('');
    setDayBText('');
    setMonthBText('');
    setYearBText('');
    setHourBText('');
    setSubmittedB(null);
    setInputError(null);
  };

  const activeModeCfg =
    COMPATIBILITY_HUB_MODES.find((m) => m.mode === mode) ?? COMPATIBILITY_HUB_MODES[0];

  return (
    <div className="space-y-5" data-testid="compatibility-hub-view">
      {/* Mode Selector + Person B Input */}
      <div className="oriental-card-gold space-y-4 p-5">
        <div>
          <p className="m-0 inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-gold-soft uppercase">
            <Users className="size-4" aria-hidden="true" />
            Trung Tâm Tương Hợp Đa Chiều (Hợp Bàn Tử Vi &amp; Bát Tự)
          </p>
          <h2 className="mt-1 mb-0 font-heading text-xl font-bold text-foreground">
            Đối Chiếu Hai Lá Số Theo Mục Tiêu Quan Hệ
          </h2>
          <p className="mt-1 mb-0 text-xs text-muted-foreground">
            Đương số A: <strong className="text-foreground">{chartA.input.fullName || 'Mệnh chủ A'}</strong> ({chartA.banMenh.name} ·{' '}
            {chartA.pillars.year.label}). Chọn 1 trong 3 chế độ tương hợp và nhập thông tin Người B.
          </p>
        </div>

        {/* 3 Clear Mode Cards */}
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
          {COMPATIBILITY_HUB_MODES.map((cfg) => {
            const Icon = MODE_ICONS[cfg.mode];
            const isSelected = mode === cfg.mode;
            return (
              <button
                key={cfg.mode}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setMode(cfg.mode)}
                className={cn(
                  'flex flex-col items-start rounded-xl border p-3.5 text-left transition-all',
                  isSelected
                    ? 'border-primary bg-primary/8 shadow-xs'
                    : 'border-border bg-card hover:border-gold',
                )}
              >
                <div className="flex items-center gap-2">
                  <Icon
                    className={cn('size-4', isSelected ? 'text-primary' : 'text-gold-soft')}
                    aria-hidden="true"
                  />
                  <span className="font-heading text-sm font-bold text-foreground">{cfg.title}</span>
                </div>
                <p className="mt-1 mb-0 text-[11px] leading-snug text-muted-foreground">
                  {cfg.subtitle}
                </p>
              </button>
            );
          })}
        </div>

        {/* Quick pick from saved profiles */}
        {otherProfiles.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card-soft/60 px-3 py-2 text-xs">
            <span className="font-semibold text-muted-foreground">Chọn nhanh từ hồ sơ đã lưu:</span>
            <select
              aria-label="Chọn nhanh hồ sơ Người B"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) handleQuickPickProfile(e.target.value);
              }}
              className="h-9 max-w-[240px] rounded-lg border border-border-gold bg-card px-2.5 text-xs font-semibold"
            >
              <option value="">-- Chọn hồ sơ sẵn có --</option>
              {otherProfiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} ({p.summary?.solarLabel ?? `${p.input.day}/${p.input.month}/${p.input.year}`})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Person B Form */}
        <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-border bg-card/90 p-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
            <div className="col-span-2">
              <label htmlFor="ch-nameB" className="mb-1 block text-xs text-muted-foreground">
                Tên / Vai trò Người B
              </label>
              <Input
                id="ch-nameB"
                value={nameB}
                placeholder="VD: Bạn đời / Co-founder / Con..."
                onChange={(e) => setNameB(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
            <div>
              <label htmlFor="ch-genderB" className="mb-1 block text-xs text-muted-foreground">
                Giới tính B
              </label>
              <select
                id="ch-genderB"
                value={genderB}
                onChange={(e) => setGenderB(e.target.value as 'male' | 'female')}
                className="h-9 w-full rounded-xl border border-input bg-card px-2 text-xs"
              >
                <option value="female">Nữ</option>
                <option value="male">Nam</option>
              </select>
            </div>
            <div>
              <label htmlFor="ch-dayB" className="mb-1 block text-xs text-muted-foreground">
                Ngày DL
              </label>
              <input
                id="ch-dayB"
                type="text"
                inputMode="numeric"
                maxLength={2}
                placeholder="DD"
                value={dayBText}
                onChange={(e) => setDayBText(e.target.value.replace(/\D/g, '').slice(0, 2))}
                className="h-9 w-full rounded-xl border border-input bg-background px-2 text-center font-mono text-xs font-semibold"
              />
            </div>
            <div>
              <label htmlFor="ch-monthB" className="mb-1 block text-xs text-muted-foreground">
                Tháng DL
              </label>
              <input
                id="ch-monthB"
                type="text"
                inputMode="numeric"
                maxLength={2}
                placeholder="MM"
                value={monthBText}
                onChange={(e) => setMonthBText(e.target.value.replace(/\D/g, '').slice(0, 2))}
                className="h-9 w-full rounded-xl border border-input bg-background px-2 text-center font-mono text-xs font-semibold"
              />
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label htmlFor="ch-yearB" className="mb-1 block text-xs text-muted-foreground">
                  Năm
                </label>
                <input
                  id="ch-yearB"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="YYYY"
                  value={yearBText}
                  onChange={(e) => setYearBText(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  className="h-9 w-full rounded-xl border border-input bg-background px-1.5 text-center font-mono text-xs font-semibold"
                />
              </div>
              <div>
                <label htmlFor="ch-hourB" className="mb-1 block text-xs text-muted-foreground">
                  Giờ
                </label>
                <input
                  id="ch-hourB"
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  placeholder="HH"
                  value={hourBText}
                  onChange={(e) => setHourBText(e.target.value.replace(/\D/g, '').slice(0, 2))}
                  className="h-9 w-full rounded-xl border border-input bg-background px-1.5 text-center font-mono text-xs font-semibold"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button type="submit" size="sm" className="h-9 px-4 text-xs font-semibold">
              <Scale className="mr-1.5 size-3.5" aria-hidden="true" />
              Phân Tích Tương Hợp ({activeModeCfg.title})
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={handleReset} className="h-9 text-xs">
              <RotateCcw className="mr-1.5 size-3.5" />
              Làm mới
            </Button>
          </div>
        </form>
      </div>

      {(inputError || result.error) && (
        <div className="oriental-card border-destructive/40 p-4 text-xs text-destructive">
          {inputError || result.error}
        </div>
      )}

      {!result.data && !inputError && !result.error && (
        <div className="oriental-card flex flex-col items-center justify-center gap-2.5 border-dashed px-6 py-10 text-center text-xs text-muted-foreground">
          <Users className="size-8 text-primary/75" />
          <div className="font-heading text-base font-bold text-foreground">
            Nhập thông tin Người B để chấm điểm tương hợp {activeModeCfg.title}
          </div>
          <p className="m-0 max-w-md leading-relaxed">
            Hệ thống đối chiếu minh bạch 4 trụ cột ({activeModeCfg.focusPalaceNames}, Phi Hóa hai chiều, Ngũ Hành Bát Tự và nhịp Chi Ngày)
            cùng điểm bù trừ tốt nhất và 3 lưu ý hòa hợp thực tế.
          </p>
        </div>
      )}

      {result.data && (
        <div className="space-y-4">
          {/* Transparent Compatibility Score Overview */}
          <div className="oriental-card-gold p-5">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[240px_1fr]">
              <div className="flex flex-col items-center justify-center rounded-xl border border-border-gold bg-card p-4 text-center">
                <span className="text-[11px] font-bold tracking-wider text-gold-soft uppercase">
                  Chỉ Số Tương Hợp
                </span>
                <div className="mt-2 font-heading text-4xl font-bold text-primary">
                  {result.data.compatibilityPercent}%
                </div>
                <Badge
                  variant="outline"
                  className={cn(
                    'mt-2 px-3 py-0.5 text-xs font-bold',
                    result.data.compatibilityPercent >= 75
                      ? 'border-teal-700/45 bg-teal-700/12 text-teal-800 dark:text-teal-300'
                      : result.data.compatibilityPercent >= 58
                        ? 'border-border-gold bg-accent text-gold-soft'
                        : 'border-cinnabar/45 bg-cinnabar-soft text-cinnabar-text',
                  )}
                >
                  {result.data.tier}
                </Badge>
                <p className="mt-2 mb-0 text-[11px] text-muted-foreground">
                  {result.data.hopBanReport.personA.label} ↔ {result.data.hopBanReport.personB.label}
                </p>
              </div>

              <div className="space-y-2.5">
                {result.data.subScores.map((sub) => (
                  <div key={sub.id} className="rounded-xl border border-border bg-card p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-foreground">
                        {sub.label}{' '}
                        <span className="font-normal text-muted-foreground">({sub.weightPercent}%)</span>
                      </strong>
                      <strong className="font-heading text-sm text-primary">{sub.score}%</strong>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-card-soft">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${sub.score}%` }}
                      />
                    </div>
                    <p className="mt-1.5 mb-0 text-[11px] text-muted-foreground">{sub.detail}</p>
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-3 mb-0 border-t border-border/70 pt-2.5 text-[11px] text-muted-foreground">
              {result.data.transparencyNote}
            </p>
          </div>

          {/* Best Complements + 3 Practical Harmony Tips */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="oriental-card space-y-3 p-5 text-xs">
              <div className="flex items-center gap-2 font-heading text-base font-bold text-foreground">
                <Sparkles className="size-4 text-gold-soft" />
                Điểm Bù Trừ Tốt Nhất
              </div>
              <ul className="m-0 list-disc space-y-2 pl-4 leading-relaxed text-foreground">
                {result.data.bestComplements.map((c, idx) => (
                  <li key={idx}>{c}</li>
                ))}
              </ul>
              {result.data.riskHighlights.length > 0 && (
                <div className="rounded-xl border border-cinnabar/35 bg-cinnabar-soft/45 p-3">
                  <div className="flex items-center gap-1.5 font-bold text-cinnabar-text">
                    <AlertTriangle className="size-3.5" />
                    Điểm Nhạy Cảm Cần Chủ Động Lưu Tâm
                  </div>
                  <ul className="mt-1.5 mb-0 list-disc space-y-1 pl-4 text-[11px] text-foreground">
                    {result.data.riskHighlights.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="oriental-card space-y-3 p-5 text-xs">
              <div className="flex items-center gap-2 font-heading text-base font-bold text-foreground">
                <CheckCircle2 className="size-4 text-teal-700 dark:text-teal-400" />
                3 Lưu Ý Hòa Hợp Thực Tế
              </div>
              <ol className="m-0 list-decimal space-y-2.5 pl-4 leading-relaxed text-foreground">
                {result.data.harmonyTips.map((tip, idx) => (
                  <li key={idx} className="pl-1">
                    {tip}
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Bidirectional Cross-Chart Phi Hóa Table */}
          <div className="oriental-card space-y-3 p-5 text-xs">
            <div className="flex items-center gap-2 font-heading text-base font-bold text-foreground">
              <ArrowRightLeft className="size-4 text-gold-soft" />
              Phi Hóa Tương Tác Hai Chiều (Can Cung Mệnh A ↔ B)
            </div>
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {result.data.hopBanReport.crossPhiHoa.map((f, idx) => (
                <div key={idx} className="rounded-xl border border-border bg-card-soft/40 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-semibold text-foreground">
                      {f.fromLabel} (Can {f.sourceStem}) → {f.toLabel}
                    </span>
                    <Badge
                      variant="outline"
                      className={cn(
                        'text-[10.5px] font-bold',
                        f.transform === 'Hóa Kỵ'
                          ? 'border-purple-700/40 bg-purple-700/10 text-purple-800 dark:text-purple-300'
                          : 'border-border-gold bg-accent text-gold-soft',
                      )}
                    >
                      {f.transform} ({f.targetStar}) → {f.landingPalaceName}
                    </Badge>
                  </div>
                  <p className="mt-1.5 mb-0 text-[11px] leading-relaxed text-muted-foreground">
                    {f.interpretationNote}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompatibilityHubView;

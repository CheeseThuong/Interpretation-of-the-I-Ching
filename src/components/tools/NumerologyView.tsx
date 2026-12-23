import React, { useMemo, useState } from 'react';
import { AlertTriangle, Award, Compass, Hash, RotateCcw, UserCheck } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { computeNumerologyProfile } from '@/lib/engines/numerologyEngine';
import { sanitizeUserText } from '@/lib/security/sanitize';
import type { ZiWeiChart } from '@/lib/ziwei';

interface NumerologyViewProps {
  chart?: ZiWeiChart | null;
}

export const NumerologyView: React.FC<NumerologyViewProps> = ({ chart }) => {
  const [useManual, setUseManual] = useState(!chart);
  const [manualName, setManualName] = useState(chart?.input.fullName || '');
  const [dayText, setDayText] = useState(
    chart ? String(chart.solarDate.day).padStart(2, '0') : '',
  );
  const [monthText, setMonthText] = useState(
    chart ? String(chart.solarDate.month).padStart(2, '0') : '',
  );
  const [yearText, setYearText] = useState(chart ? String(chart.solarDate.year) : '');
  const [manualSubmitted, setManualSubmitted] = useState<{
    fullName: string;
    day: number;
    month: number;
    year: number;
  } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const profile = useMemo(() => {
    if (chart && !useManual) {
      return computeNumerologyProfile({
        fullName: chart.input.fullName || 'Mệnh Chủ',
        day: chart.solarDate.day,
        month: chart.solarDate.month,
        year: chart.solarDate.year,
        targetYear: chart.annualLayer.targetYear,
      });
    }
    if (!manualSubmitted) return null;
    return computeNumerologyProfile({
      fullName: manualSubmitted.fullName,
      day: manualSubmitted.day,
      month: manualSubmitted.month,
      year: manualSubmitted.year,
    });
  }, [chart, useManual, manualSubmitted]);

  const handleSubmitManual = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeUserText(manualName, 100);
    const d = Number(dayText);
    const m = Number(monthText);
    const y = Number(yearText);
    if (!cleanName) {
      setFormError('Vui lòng nhập họ và tên đầy đủ để tính Số Sứ Mệnh & Linh Hồn.');
      return;
    }
    if (
      !Number.isInteger(d) ||
      d < 1 ||
      d > 31 ||
      !Number.isInteger(m) ||
      m < 1 ||
      m > 12 ||
      !Number.isInteger(y) ||
      y < 1900 ||
      y > 2100
    ) {
      setFormError('Vui lòng nhập ngày / tháng / năm sinh Dương lịch hợp lệ (1900–2100).');
      return;
    }
    setFormError(null);
    setManualSubmitted({ fullName: cleanName, day: d, month: m, year: y });
  };

  const handleReset = () => {
    setManualName('');
    setDayText('');
    setMonthText('');
    setYearText('');
    setManualSubmitted(null);
    setFormError(null);
  };

  const coreCards = profile
    ? [
        { label: 'Số Chủ Đạo (Life Path)', data: profile.lifePath, highlight: true },
        { label: 'Số Sứ Mệnh (Expression)', data: profile.destiny, highlight: false },
        { label: 'Số Linh Hồn (Soul Urge)', data: profile.soulUrge, highlight: false },
        { label: 'Số Nhân Cách (Personality)', data: profile.personality, highlight: false },
      ]
    : [];

  return (
    <div className="space-y-5">
      <div className="oriental-card-gold space-y-3 p-4 sm:p-5 text-xs">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 font-bold tracking-wider text-gold-soft uppercase">
              <Hash className="size-4 text-primary" />
              Thần Số Học Đồng Bộ (Pythagorean Numerology)
            </div>
            <h2 className="mt-0.5 mb-0 font-heading text-xl font-bold text-foreground">
              {profile
                ? `${profile.fullName} · Ngày sinh ${profile.solarBirthDate}`
                : 'Tra Cứu Thần Số Học Cá Nhân Hóa'}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {chart && !useManual && (
              <Badge variant="secondary" className="inline-flex items-center gap-1">
                <UserCheck className="size-3" /> Tự động lấy từ Lá Số
              </Badge>
            )}
            {chart && (
              <button
                type="button"
                onClick={() => {
                  setUseManual((v) => !v);
                  setFormError(null);
                }}
                className="text-[11px] font-semibold text-primary underline underline-offset-2"
              >
                {useManual ? 'Dùng lại hồ sơ lá số' : 'Nhập tay người khác'}
              </button>
            )}
          </div>
        </div>

        {(!chart || useManual) && (
          <form onSubmit={handleSubmitManual} className="space-y-3 border-t border-border/70 pt-3">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1.5fr_0.55fr_0.55fr_0.75fr_auto]">
              <div>
                <label htmlFor="num-name" className="mb-1 block text-[11px] text-muted-foreground">
                  Họ và tên đầy đủ
                </label>
                <Input
                  id="num-name"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="Nhập họ tên đầy đủ..."
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label htmlFor="num-day" className="mb-1 block text-[11px] text-muted-foreground">
                  Ngày
                </label>
                <input
                  id="num-day"
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  placeholder="DD"
                  value={dayText}
                  onChange={(e) => setDayText(e.target.value.replace(/\D/g, '').slice(0, 2))}
                  className="h-9 w-full rounded-xl border border-input bg-background px-2 text-center font-mono text-xs font-semibold"
                />
              </div>
              <div>
                <label htmlFor="num-month" className="mb-1 block text-[11px] text-muted-foreground">
                  Tháng
                </label>
                <input
                  id="num-month"
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  placeholder="MM"
                  value={monthText}
                  onChange={(e) => setMonthText(e.target.value.replace(/\D/g, '').slice(0, 2))}
                  className="h-9 w-full rounded-xl border border-input bg-background px-2 text-center font-mono text-xs font-semibold"
                />
              </div>
              <div>
                <label htmlFor="num-year" className="mb-1 block text-[11px] text-muted-foreground">
                  Năm
                </label>
                <input
                  id="num-year"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="YYYY"
                  value={yearText}
                  onChange={(e) => setYearText(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  className="h-9 w-full rounded-xl border border-input bg-background px-2 text-center font-mono text-xs font-semibold"
                />
              </div>
              <div className="flex items-end gap-1.5">
                <Button type="submit" size="sm" className="h-9 px-4 text-xs font-semibold">
                  <Compass className="mr-1.5 size-3.5" aria-hidden="true" />
                  Xem Thần Số Học
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={handleReset} className="h-9 px-2.5 text-xs">
                  <RotateCcw className="size-3.5" />
                </Button>
              </div>
            </div>
            {formError && (
              <div role="alert" className="flex items-center gap-1.5 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                <AlertTriangle className="size-3.5 shrink-0" />
                <span>{formError}</span>
              </div>
            )}
          </form>
        )}
      </div>

      {!profile ? (
        <div className="oriental-card flex flex-col items-center justify-center gap-2.5 border-dashed px-6 py-12 text-center text-xs text-muted-foreground">
          <Hash className="size-8 text-primary/80" />
          <div className="font-heading text-base font-bold text-foreground">
            Chưa có dữ liệu Thần Số Học
          </div>
          <p className="m-0 max-w-md leading-relaxed">
            Nhập họ tên cùng ngày, tháng, năm sinh Dương lịch của bạn ở khung trên và nhấn{' '}
            <strong>“Xem Thần Số Học”</strong> (hoặc lập Lá Số Tử Vi để tự động đồng bộ).
          </p>
        </div>
      ) : (
        <>
          {/* 4 Core Numbers */}
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {coreCards.map((c) => (
              <div
                key={c.label}
                className={c.highlight ? 'oriental-card-gold p-4 space-y-2 text-xs' : 'oriental-card p-4 space-y-2 text-xs'}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-bold tracking-wider text-gold-soft uppercase">{c.label}</div>
                    <div className="font-heading text-base font-bold text-foreground">{c.data.title}</div>
                  </div>
                  <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-xl border-2 border-primary bg-primary/10 font-heading text-2xl font-bold text-primary">
                    {c.data.number}
                  </span>
                </div>
                <div className="text-[11px] font-semibold text-gold-soft">{c.data.keywords}</div>
                <p className="m-0 leading-relaxed text-foreground">{c.data.summary}</p>
                <p className="m-0 rounded-lg border border-border bg-card-soft/60 px-2.5 py-1.5 text-[11px] text-muted-foreground">
                  <strong>Lời khuyên:</strong> {c.data.advice}
                </p>
              </div>
            ))}
          </div>

          {/* Current Personal Year */}
          <div className="oriental-card-gold flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5 text-xs">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 font-bold text-gold-soft uppercase">
                <Award className="size-4 text-primary" aria-hidden="true" />
                Năm Cá Nhân {profile.targetYear}
              </div>
              <h3 className="m-0 font-heading text-lg font-bold text-foreground">
                Năm Cá Nhân Số {profile.personalYear.number} — {profile.personalYear.title}
              </h3>
              <p className="m-0 max-w-2xl leading-relaxed text-foreground">{profile.personalYear.focus}</p>
            </div>
            <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary font-heading text-3xl font-bold text-primary-foreground shadow-sm">
              {profile.personalYear.number}
            </span>
          </div>

          {/* 4 Life Pinnacles */}
          <div className="oriental-card space-y-3 p-4 sm:p-5 text-xs">
            <h3 className="m-0 font-heading text-base font-bold text-foreground">
              4 Đỉnh Cao Cuộc Đời (Đối Chiếu Song Song Với Đại Hạn Tử Vi)
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {profile.pinnacles.map((pin) => (
                <div key={pin.index} className="rounded-xl border border-border-gold bg-card-soft/55 p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-gold-soft uppercase">Đỉnh Cao {pin.index}</span>
                    <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
                      {pin.number}
                    </span>
                  </div>
                  <div className="font-semibold text-foreground">{pin.ageRange}</div>
                  <div className="text-[11px] text-muted-foreground">{pin.yearRange}</div>
                  <div className="font-medium text-primary">{pin.meaning.title}</div>
                  <p className="m-0 text-[11px] leading-snug text-muted-foreground">{pin.meaning.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default NumerologyView;

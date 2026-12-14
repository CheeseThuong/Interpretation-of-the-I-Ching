import React, { useMemo, useState } from 'react';
import { Hash, Sparkles, UserCheck } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { computeNumerologyProfile } from '@/lib/engines/numerologyEngine';
import type { ZiWeiChart } from '@/lib/ziwei';

interface NumerologyViewProps {
  chart?: ZiWeiChart | null;
}

export const NumerologyView: React.FC<NumerologyViewProps> = ({ chart }) => {
  const [useManual, setUseManual] = useState(!chart);
  const [manualName, setManualName] = useState(chart?.input.fullName || 'Nguyễn Minh Quân');
  const [dayText, setDayText] = useState(String(chart?.solarDate.day ?? 15).padStart(2, '0'));
  const [monthText, setMonthText] = useState(String(chart?.solarDate.month ?? 8).padStart(2, '0'));
  const [yearText, setYearText] = useState(String(chart?.solarDate.year ?? 1995));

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
    const d = Math.max(1, Math.min(31, Number(dayText) || 15));
    const m = Math.max(1, Math.min(12, Number(monthText) || 8));
    const y = Number(yearText) >= 1900 && Number(yearText) <= 2100 ? Number(yearText) : 1995;
    return computeNumerologyProfile({
      fullName: manualName || 'Người Tra Cứu',
      day: d,
      month: m,
      year: y,
    });
  }, [chart, useManual, manualName, dayText, monthText, yearText]);

  const coreCards = [
    { label: 'Số Chủ Đạo (Life Path)', data: profile.lifePath, highlight: true },
    { label: 'Số Sứ Mệnh (Expression)', data: profile.destiny, highlight: false },
    { label: 'Số Linh Hồn (Soul Urge)', data: profile.soulUrge, highlight: false },
    { label: 'Số Nhân Cách (Personality)', data: profile.personality, highlight: false },
  ];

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
              {profile.fullName} · Ngày sinh {profile.solarBirthDate}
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
                onClick={() => setUseManual((v) => !v)}
                className="text-[11px] font-semibold text-primary underline underline-offset-2"
              >
                {useManual ? 'Dùng lại hồ sơ lá số' : 'Nhập tay người khác'}
              </button>
            )}
          </div>
        </div>

        {(!chart || useManual) && (
          <div className="grid grid-cols-1 gap-2.5 border-t border-border/70 pt-3 sm:grid-cols-[1.5fr_0.6fr_0.6fr_0.8fr]">
            <div>
              <label htmlFor="num-name" className="mb-1 block text-[11px] text-muted-foreground">
                Họ và tên đầy đủ
              </label>
              <Input
                id="num-name"
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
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
                value={yearText}
                onChange={(e) => setYearText(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="h-9 w-full rounded-xl border border-input bg-background px-2 text-center font-mono text-xs font-semibold"
              />
            </div>
          </div>
        )}
      </div>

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
            <Sparkles className="size-4 text-primary" />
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
    </div>
  );
};

export default NumerologyView;


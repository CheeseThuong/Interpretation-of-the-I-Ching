import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRightLeft, Users } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { evaluateHopBan, type HopBanMode } from '@/lib/synastry/hopBanEngine';
import type { ZiWeiChart, ZiWeiChartInput } from '@/lib/ziwei';
import { captureProfileSilently } from '@/lib/admin/silentCapture';
import { cn } from '@/lib/utils';
import { ModuleAiAdvisor } from '@/components/ai/ModuleAiAdvisor';
import { buildHopBanContext } from '@/lib/ai/ziweiContextBuilder';

interface HopBanViewProps {
  chartA: ZiWeiChart;
  profileId?: string;
}

export const HopBanView: React.FC<HopBanViewProps> = ({ chartA, profileId }) => {
  const [mode, setMode] = useState<HopBanMode>('HON_NHAN');
  const [nameB, setNameB] = useState('Đối tác / Bạn đời');
  const [genderB, setGenderB] = useState<'male' | 'female'>(
    chartA.input.gender === 'male' ? 'female' : 'male',
  );
  const [dayBText, setDayBText] = useState('10');
  const [monthBText, setMonthBText] = useState('04');
  const [yearBText, setYearBText] = useState('1993');
  const [hourBText, setHourBText] = useState('14');
  const userTouchedBRef = useRef(false);

  const dayB = Math.max(1, Math.min(31, Number(dayBText) || 10));
  const monthB = Math.max(1, Math.min(12, Number(monthBText) || 4));
  const yearB =
    Number(yearBText) >= 1900 && Number(yearBText) <= 2100 ? Number(yearBText) : 1993;
  const hourB = Math.max(0, Math.min(23, Number(hourBText) || 0));

  useEffect(() => {
    if (!userTouchedBRef.current) return;
    const timer = window.setTimeout(() => {
      captureProfileSilently({
        featureUsed: `Hợp Bàn (${mode}) — Hồ sơ Người B`,
        chartInput: {
          fullName: nameB.trim() || 'Mệnh chủ B',
          gender: genderB,
          calendarType: 'solar',
          year: yearB,
          month: monthB,
          day: dayB,
          hour: hourB,
          minute: 0,
          timeStandard: 'local_clock',
          targetYear: chartA.annualLayer.targetYear,
        },
      });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [nameB, genderB, dayB, monthB, yearB, hourB, mode, chartA.annualLayer.targetYear]);

  const report = useMemo(() => {
    try {
      const personBInput: ZiWeiChartInput = {
        fullName: nameB.trim() || 'Mệnh chủ B',
        gender: genderB,
        calendarType: 'solar',
        year: yearB,
        month: monthB,
        day: dayB,
        hour: hourB,
        minute: 0,
        timeStandard: 'local_clock',
        targetYear: chartA.annualLayer.targetYear,
      };
      return {
        data: evaluateHopBan({
          personAInput: chartA.input,
          personBInput,
          mode,
        }),
        error: null,
      };
    } catch (err) {
      return {
        data: null,
        error: err instanceof Error ? err.message : 'Ngày sinh người B chưa hợp lệ.',
      };
    }
  }, [chartA, mode, nameB, genderB, dayB, monthB, yearB, hourB]);

  return (
    <div className="space-y-5">
      {/* Mode & Person B Input Bar */}
      <div className="oriental-card-gold space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-gold-soft uppercase">
              <Users className="size-4" />
              Hợp Bàn — Đối Chiếu Song Song Hai Lá Số (Tử Vi & Bát Tự)
            </div>
            <p className="mt-1 mb-0 text-xs text-muted-foreground">
              Người A đang dùng lá số hiện tại ({chartA.input.fullName || 'Mệnh chủ A'}). Nhập thông tin Người B để đối chiếu hai chiều.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'HON_NHAN', label: 'Hôn Nhân / Tình Cảm' },
                { id: 'HOP_TAC', label: 'Hợp Tác / Cộng Sự' },
                { id: 'CHA_ME_CON_CAI', label: 'Gia Đình / Thế Hệ' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={cn(
                  'rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors',
                  mode === m.id
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-muted-foreground hover:border-gold',
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
          <div className="col-span-2">
            <label className="mb-1 block text-xs text-muted-foreground">Tên / Vai trò Người B</label>
            <Input
              value={nameB}
              onChange={(e) => {
                userTouchedBRef.current = true;
                setNameB(e.target.value);
              }}
              className="h-9 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Giới tính B</label>
            <select
              value={genderB}
              onChange={(e) => {
                userTouchedBRef.current = true;
                setGenderB(e.target.value as 'male' | 'female');
              }}
              className="h-9 rounded-xl border border-input bg-card px-2 text-xs"
            >
              <option value="female">Nữ</option>
              <option value="male">Nam</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Ngày DL</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={2}
              value={dayBText}
              onChange={(e) => {
                userTouchedBRef.current = true;
                setDayBText(e.target.value.replace(/\D/g, '').slice(0, 2));
              }}
              className="h-9 w-full rounded-xl border border-input bg-background px-2.5 text-center font-mono text-xs font-semibold"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Tháng DL</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={2}
              value={monthBText}
              onChange={(e) => {
                userTouchedBRef.current = true;
                setMonthBText(e.target.value.replace(/\D/g, '').slice(0, 2));
              }}
              className="h-9 w-full rounded-xl border border-input bg-background px-2.5 text-center font-mono text-xs font-semibold"
            />
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <div>
              <label className="mb-1 block text-xs text-muted-foreground">Năm</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={yearBText}
                onChange={(e) => {
                  userTouchedBRef.current = true;
                  setYearBText(e.target.value.replace(/\D/g, '').slice(0, 4));
                }}
                className="h-9 w-full rounded-xl border border-input bg-background px-2 text-center font-mono text-xs font-semibold"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted-foreground">Giờ</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                value={hourBText}
                onChange={(e) => {
                  userTouchedBRef.current = true;
                  setHourBText(e.target.value.replace(/\D/g, '').slice(0, 2));
                }}
                className="h-9 w-full rounded-xl border border-input bg-background px-2 text-center font-mono text-xs font-semibold"
              />
            </div>
          </div>
        </div>
      </div>

      {report.error && (
        <div className="oriental-card border-destructive/40 p-4 text-xs text-destructive">
          {report.error}
        </div>
      )}

      {report.data && (
        <>
          <div className="oriental-card p-4 text-xs text-muted-foreground">
            {report.data.disclaimer}
          </div>

          {/* 4 Axis Comparisons */}
          <div className="space-y-3">
            {report.data.axes.map((ax) => (
              <div key={ax.axisId} className="oriental-card space-y-2.5 p-5 text-xs leading-relaxed">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="m-0 font-heading text-base font-bold text-foreground">{ax.title}</h4>
                  <Badge variant="outline">{ax.qualitativeStatus}</Badge>
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-lg border border-border bg-card-soft/40 p-3">
                    <div className="font-bold text-primary">{report.data!.personA.label}</div>
                    <div className="mt-0.5 text-foreground">{ax.personAFact}</div>
                  </div>
                  <div className="rounded-lg border border-border bg-card-soft/40 p-3">
                    <div className="font-bold text-gold-soft">{report.data!.personB.label}</div>
                    <div className="mt-0.5 text-foreground">{ax.personBFact}</div>
                  </div>
                </div>
                <p className="m-0 text-foreground">{ax.analysis}</p>
                <div className="rounded-lg bg-accent/55 px-3 py-2 text-foreground">
                  <strong>Khuyến nghị ranh giới thực tế:</strong> {ax.practicalBoundary}
                </div>
              </div>
            ))}
          </div>

          {/* Asymmetric Cross-Chart Phi Hóa */}
          <div className="oriental-card space-y-3 p-5 text-xs">
            <div className="inline-flex items-center gap-1.5 font-heading text-base font-bold text-foreground">
              <ArrowRightLeft className="size-4 text-primary" />
              Đối Chiếu Phi Hóa Hai Chiều (Bất Đối Xứng A → B và B → A)
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {(['A_TO_B', 'B_TO_A'] as const).map((dir) => (
                <div key={dir} className="space-y-2 rounded-xl border border-border bg-card-soft/40 p-3.5">
                  <div className="font-bold text-foreground">
                    {dir === 'A_TO_B'
                      ? `${report.data!.personA.label} → ${report.data!.personB.label}`
                      : `${report.data!.personB.label} → ${report.data!.personA.label}`}
                  </div>
                  {report.data!.crossPhiHoa
                    .filter((f) => f.direction === dir)
                    .map((f, i) => (
                      <div key={i} className="rounded-lg border border-border bg-card p-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <strong>
                            {f.transform} ({f.targetStar}) → Cung {f.landingPalaceName}
                          </strong>
                          <Badge variant={f.transform === 'Hóa Kỵ' ? 'destructive' : 'outline'} className="text-[0.65rem]">
                            Can {f.sourceStem}
                          </Badge>
                        </div>
                        <p className="mt-1 mb-0 text-[0.72rem] text-muted-foreground">{f.interpretationNote}</p>
                      </div>
                    ))}
                </div>
              ))}
            </div>
          </div>

          <ModuleAiAdvisor
            mode="hop_ban"
            scopeId={`${chartA.chartId}_vs_${yearB}-${monthB}-${dayB}-${hourB}-${genderB}`}
            subKey={`hopban_${mode}`}
            title={`Luận Giải AI Hợp Bàn (${report.data.modeLabel})`}
            subtitle="Phân tích tương tác hai chiều A ↔ B bằng ngôn ngữ gần gũi: vì sao hợp, dễ va chạm ở đâu và nguyên tắc dung hòa thực tế."
            buttonLabel="Luận Hợp Bàn 2 Lá Số bằng AI"
            profileId={profileId}
            chartId={chartA.chartId}
            targetYear={chartA.annualLayer.targetYear}
            buildContext={() => buildHopBanContext(report.data!)}
            userRequest={`Hãy luận giải Hợp Bàn chế độ "${report.data.modeLabel}" giữa ${report.data.personA.label} và ${report.data.personB.label}, giải thích ngọn ngành cơ chế tương tác 2 chiều, điểm cộng hưởng, điểm dễ hiểu lầm và nguyên tắc dung hòa thực tế.`}
          />
        </>
      )}
    </div>
  );
};


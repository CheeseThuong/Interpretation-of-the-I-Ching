import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Compass, RotateCcw, RotateCw, Smartphone, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  computeBatTrachProfile,
  evaluateHouseOrientation,
  type CompassDirectionKey,
} from '@/lib/engines/batTrachEngine';
import type { ZiWeiChart } from '@/lib/ziwei';
import { cn } from '@/lib/utils';

interface BatTrachCompassViewProps {
  chart?: ZiWeiChart | null;
}

const COMPASS_DIRS: readonly CompassDirectionKey[] = [
  'Bắc',
  'Đông Bắc',
  'Đông',
  'Đông Nam',
  'Nam',
  'Tây Nam',
  'Tây',
  'Tây Bắc',
];

export const BatTrachCompassView: React.FC<BatTrachCompassViewProps> = ({ chart }) => {
  const [useManual, setUseManual] = useState(!chart);
  const [yearText, setYearText] = useState(chart ? String(chart.lunarDate.year) : '');
  const [gender, setGender] = useState<'male' | 'female'>(chart?.input.gender ?? 'male');
  const [manualSubmitted, setManualSubmitted] = useState<{
    year: number;
    gender: 'male' | 'female';
  } | null>(null);
  const [yearError, setYearError] = useState<string | null>(null);
  const [headingDeg, setHeadingDeg] = useState(0);
  const [selectedHouseDir, setSelectedHouseDir] = useState<CompassDirectionKey>('Nam');
  const [sensorActive, setSensorActive] = useState(false);
  const [sensorNote, setSensorNote] = useState('');

  const profile = useMemo(() => {
    if (chart && !useManual) {
      return computeBatTrachProfile(chart.lunarDate.year, chart.input.gender);
    }
    if (!manualSubmitted) return null;
    return computeBatTrachProfile(manualSubmitted.year, manualSubmitted.gender);
  }, [chart, useManual, manualSubmitted]);

  const houseEval = useMemo(
    () => (profile ? evaluateHouseOrientation(profile, selectedHouseDir) : null),
    [profile, selectedHouseDir],
  );

  const handleSubmitManual = (e: React.FormEvent) => {
    e.preventDefault();
    const y = Number(yearText);
    if (!yearText.trim() || !Number.isInteger(y) || y < 1900 || y > 2100) {
      setYearError('Vui lòng nhập năm sinh hợp lệ từ 1900 đến 2100.');
      return;
    }
    setYearError(null);
    setManualSubmitted({ year: y, gender });
  };

  const handleReset = () => {
    setYearText('');
    setManualSubmitted(null);
    setYearError(null);
    setHeadingDeg(0);
  };

  useEffect(() => {
    if (!sensorActive || typeof window === 'undefined') return;
    const onOrientation = (ev: DeviceOrientationEvent) => {
      const webkitHeading = (ev as unknown as { webkitCompassHeading?: number }).webkitCompassHeading;
      if (typeof webkitHeading === 'number' && !Number.isNaN(webkitHeading)) {
        setHeadingDeg(Math.round(webkitHeading));
      } else if (typeof ev.alpha === 'number' && !Number.isNaN(ev.alpha)) {
        setHeadingDeg(Math.round((360 - ev.alpha) % 360));
      }
    };
    window.addEventListener('deviceorientation', onOrientation);
    return () => window.removeEventListener('deviceorientation', onOrientation);
  }, [sensorActive]);

  const handleToggleSensor = async () => {
    if (sensorActive) {
      setSensorActive(false);
      setSensorNote('');
      return;
    }
    try {
      const DevOrient = window.DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (typeof DevOrient?.requestPermission === 'function') {
        const perm = await DevOrient.requestPermission();
        if (perm !== 'granted') {
          setSensorNote('Thiết bị chưa cấp quyền cảm biến la bàn — bạn có thể xoay thanh trượt bên dưới.');
          return;
        }
      }
      setSensorActive(true);
      setSensorNote('Đang đồng bộ cảm biến hướng thiết bị (giữ điện thoại nằm ngang).');
    } catch {
      setSensorNote('Trình duyệt không hỗ trợ cảm biến hướng — hãy kéo thanh xoay la bàn thủ công.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Owner Sync */}
      <div className="oriental-card-gold space-y-3 p-4 sm:p-5 text-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 font-bold tracking-wider text-gold-soft uppercase">
              <Compass className="size-4 text-primary" />
              La Bàn Bát Trạch Cá Nhân Hóa
            </div>
            <h2 className="m-0 font-heading text-xl font-bold text-foreground">
              {profile ? `${profile.cungPhiName} · Nhóm ${profile.group}` : 'Tra Cứu Cung Phi & 8 Hướng Bát Trạch'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {chart && !useManual && (
              <Badge variant="secondary" className="inline-flex items-center gap-1">
                <UserCheck className="size-3" /> Đồng bộ từ {chart.input.fullName || 'Lá Số'}
              </Badge>
            )}
            {chart && (
              <button
                type="button"
                onClick={() => {
                  setUseManual((v) => !v);
                  setYearError(null);
                }}
                className="text-[11px] font-semibold text-primary underline underline-offset-2"
              >
                {useManual ? 'Dùng lại lá số đang mở' : 'Tra cho tuổi khác'}
              </button>
            )}
          </div>
        </div>

        {(!chart || useManual) && (
          <form onSubmit={handleSubmitManual} className="space-y-2.5 border-t border-border/70 pt-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[0.8fr_0.9fr_auto] sm:max-w-xl">
              <div>
                <label htmlFor="bt-year" className="mb-1 block text-[11px] text-muted-foreground">
                  Năm sinh (1900–2100)
                </label>
                <input
                  id="bt-year"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="YYYY"
                  value={yearText}
                  onChange={(e) => {
                    setYearText(e.target.value.replace(/\D/g, '').slice(0, 4));
                    setYearError(null);
                  }}
                  className="h-9 w-full rounded-xl border border-input bg-background px-3 font-mono text-xs font-semibold"
                />
              </div>
              <div>
                <span className="mb-1 block text-[11px] text-muted-foreground">Giới tính</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['male', 'female'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGender(g)}
                      className={cn(
                        'h-9 rounded-lg border text-xs font-semibold',
                        gender === g
                          ? 'border-primary bg-primary/10 text-foreground'
                          : 'border-border bg-background text-muted-foreground',
                      )}
                    >
                      {g === 'male' ? 'Nam' : 'Nữ'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-end gap-1.5">
                <Button type="submit" size="sm" className="h-9 px-4 text-xs font-semibold">
                  <Compass className="mr-1.5 size-3.5" />
                  Xem La Bàn
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={handleReset} className="h-9 px-2.5 text-xs">
                  <RotateCcw className="size-3.5" />
                </Button>
              </div>
            </div>
            {yearError && (
              <div role="alert" className="flex items-center gap-1.5 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                <AlertTriangle className="size-3.5 shrink-0" />
                <span>{yearError}</span>
              </div>
            )}
          </form>
        )}
      </div>

      {!profile ? (
        <div className="oriental-card flex flex-col items-center justify-center gap-2.5 border-dashed px-6 py-12 text-center text-xs text-muted-foreground">
          <Compass className="size-8 text-primary/80" />
          <div className="font-heading text-base font-bold text-foreground">
            Chưa có thông tin Cung Phi Bát Trạch
          </div>
          <p className="m-0 max-w-md leading-relaxed">
            Nhập năm sinh và giới tính của bạn ở khung trên rồi nhấn <strong>“Xem La Bàn”</strong> (hoặc lập Lá Số Tử Vi để đồng bộ tự động).
          </p>
        </div>
      ) : (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[0.95fr_1.05fr]">
        {/* Left: Rotatable SVG Bát Trạch Compass */}
        <div className="oriental-card flex flex-col items-center gap-4 p-5">
          <div className="relative flex w-full max-w-[320px] items-center justify-center">
            <svg
              viewBox="0 0 320 320"
              className="w-full max-w-[320px] transition-transform duration-150"
              style={{ transform: `rotate(${-headingDeg}deg)` }}
              aria-label="La bàn Bát Trạch 8 hướng"
            >
              {/* Outer Rings */}
              <circle cx="160" cy="160" r="150" className="fill-card stroke-gold" strokeWidth="2.5" />
              <circle cx="160" cy="160" r="110" className="fill-accent stroke-border-gold" strokeWidth="1.2" />
              <circle cx="160" cy="160" r="54" className="fill-background stroke-primary" strokeWidth="2" />

              {/* 8 Sectors */}
              {profile.directions.map((d) => {
                const rad = ((d.angleDeg - 90) * Math.PI) / 180;
                const xLine = 160 + Math.cos(rad) * 150;
                const yLine = 160 + Math.sin(rad) * 150;
                const xDir = 160 + Math.cos(rad) * 130;
                const yDir = 160 + Math.sin(rad) * 130;
                const xStar = 160 + Math.cos(rad) * 82;
                const yStar = 160 + Math.sin(rad) * 82;

                return (
                  <g key={d.direction}>
                    <line
                      x1="160"
                      y1="160"
                      x2={xLine}
                      y2={yLine}
                      stroke="var(--border)"
                      strokeWidth="0.8"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={xDir}
                      y={yDir}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize="10.5"
                      fontWeight="700"
                      fill={d.isAuspicious ? 'var(--primary)' : 'var(--muted-foreground)'}
                    >
                      {d.direction}
                    </text>
                    <text
                      x={xStar}
                      y={yStar}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize="9.5"
                      fontWeight="700"
                      fill={d.isAuspicious ? 'var(--gold-soft)' : 'var(--cinnabar-text)'}
                    >
                      {d.starName}
                    </text>
                  </g>
                );
              })}

              {/* Center Kua Seal */}
              <text x="160" y="154" textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--primary)">
                {profile.cungPhiName.split(' ')[1]}
              </text>
              <text x="160" y="172" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="var(--muted-foreground)">
                {profile.group}
              </text>
            </svg>
            {/* Fixed Top Pointer Needle */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-1.5 left-1/2 -translate-x-1/2 text-primary font-bold text-sm"
            >
              ▼
            </div>
          </div>

          <div className="w-full max-w-[320px] space-y-2 text-xs">
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <RotateCw className="size-3" /> Xoay góc la bàn: <strong className="text-foreground">{headingDeg}°</strong>
              </span>
              <button
                type="button"
                onClick={() => setHeadingDeg(0)}
                className="font-semibold text-primary"
              >
                Về Bắc (0°)
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={359}
              value={headingDeg}
              onChange={(e) => setHeadingDeg(Number(e.target.value))}
              aria-label="Xoay góc la bàn thủ công"
              className="w-full accent-[var(--primary)]"
            />
            <Button
              type="button"
              size="sm"
              variant={sensorActive ? 'default' : 'outline'}
              onClick={() => void handleToggleSensor()}
              className="h-9 w-full text-xs"
            >
              <Smartphone className="mr-1.5 size-3.5" />
              {sensorActive ? 'Đang bật cảm biến la bàn (Chạm để tắt)' : 'Đồng bộ cảm biến hướng điện thoại'}
            </Button>
            {sensorNote && <p className="m-0 text-center text-[11px] text-muted-foreground">{sensorNote}</p>}
          </div>
        </div>

        {/* Right: 4 Cát vs 4 Hung + 4 Practical Applications */}
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="oriental-card space-y-2 p-4">
              <div className="font-bold text-primary uppercase">4 Hướng Cát (Nên đón khí)</div>
              {profile.goodDirections.map((d) => (
                <div key={d.direction} className="rounded-lg border border-border-gold bg-accent/35 p-2.5">
                  <div className="flex items-center justify-between font-bold text-foreground">
                    <span>{d.direction}</span>
                    <span className="text-primary">{d.starName}</span>
                  </div>
                  <div className="text-[11px] text-muted-foreground">{d.meaning}</div>
                </div>
              ))}
            </div>

            <div className="oriental-card space-y-2 p-4">
              <div className="font-bold text-cinnabar-text uppercase">4 Hướng Hung (Tránh cửa chính)</div>
              {profile.badDirections.map((d) => (
                <div key={d.direction} className="rounded-lg border border-cinnabar/30 bg-cinnabar-soft/45 p-2.5">
                  <div className="flex items-center justify-between font-bold text-foreground">
                    <span>{d.direction}</span>
                    <span className="text-cinnabar-text">{d.starName}</span>
                  </div>
                  <div className="text-[11px] text-muted-foreground">{d.meaning}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="oriental-card-gold space-y-2 p-4">
            <div className="font-heading text-sm font-bold text-foreground">
              Ứng Dụng Bố Trí Thực Tế Cho {profile.cungPhiName}
            </div>
            <ul className="m-0 space-y-1.5 pl-4 text-foreground leading-relaxed">
              <li><strong>Hướng nhà / Cửa chính:</strong> {profile.applications.houseDirection}</li>
              <li><strong>Hướng bàn làm việc:</strong> {profile.applications.deskDirection}</li>
              <li><strong>Hướng giường ngủ:</strong> {profile.applications.bedDirection}</li>
              <li><strong>Hướng bếp:</strong> {profile.applications.stoveDirection}</li>
            </ul>
          </div>

          {houseEval && (
            <div className="oriental-card space-y-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-heading text-sm font-bold text-foreground">
                  Chấm Điểm % Hướng Nhà Hiện Tại &amp; Hóa Giải
                </div>
                <Badge
                  variant="outline"
                  className={cn(
                    'text-[11px] font-bold',
                    houseEval.starInfo.isAuspicious
                      ? 'border-emerald-600/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                      : 'border-cinnabar/40 bg-cinnabar-soft/50 text-cinnabar-text',
                  )}
                >
                  {houseEval.compatibilityPercent}% · {houseEval.verdictLabel}
                </Badge>
              </div>

              <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
                {COMPASS_DIRS.map((dir) => (
                  <button
                    key={dir}
                    type="button"
                    onClick={() => setSelectedHouseDir(dir)}
                    className={cn(
                      'min-h-[34px] rounded-lg border px-1.5 py-1 text-[11px] font-semibold transition-colors',
                      selectedHouseDir === dir
                        ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                        : 'border-border bg-card-soft/60 text-foreground hover:border-gold',
                    )}
                  >
                    {dir}
                  </button>
                ))}
              </div>

              <div className="rounded-xl border border-border/80 bg-card-soft/55 p-3 space-y-1.5 leading-relaxed">
                <div className="flex flex-wrap items-center justify-between gap-1 font-semibold text-foreground">
                  <span>
                    Hướng nhà {houseEval.direction} gặp cung <strong>{houseEval.starInfo.starName}</strong>
                  </span>
                  <span className="text-[11px] text-muted-foreground">{houseEval.starInfo.meaning}</span>
                </div>
                <ul className="m-0 space-y-1 pl-4 text-foreground">
                  <li><strong>Bếp tọa hung hướng cát:</strong> {houseEval.remediationPlan.stoveAdvice}</li>
                  <li><strong>Màu sắc thông quan Ngũ Hành:</strong> {houseEval.remediationPlan.mediatorColors}</li>
                  <li><strong>Vị trí bàn thờ:</strong> {houseEval.remediationPlan.altarPlacement}</li>
                  <li><strong>Giường ngủ &amp; bàn làm việc:</strong> {houseEval.remediationPlan.bedAndDeskAdvice}</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
};

export default BatTrachCompassView;

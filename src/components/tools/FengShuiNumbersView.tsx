import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Car,
  CheckCircle2,
  Compass,
  Image as ImageIcon,
  Phone,
  RotateCcw,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import type { ZiWeiChart } from '@/lib/ziwei';
import {
  PHONE_PURPOSES,
  VEHICLE_COLORS,
  evaluateLicensePlate,
  evaluatePhoneNumber,
  resolveOwnerFengShuiMeta,
  type PhonePurpose,
  type VehicleColorKey,
} from '@/lib/engines/fengShuiNumbersEngine';
import { captureProfileSilently } from '@/lib/admin/silentCapture';
import { sanitizeUserText } from '@/lib/security/sanitize';
import { exportSummaryCardPng } from '@/utils/export/exportSummaryCardPng';
import { cn } from '@/lib/utils';

interface FengShuiNumbersViewProps {
  chart?: ZiWeiChart | null;
  initialSubTab?: 'phone' | 'plate';
}

export const FengShuiNumbersView: React.FC<FengShuiNumbersViewProps> = ({
  chart,
  initialSubTab = 'phone',
}) => {
  const [subTab, setSubTab] = useState<'phone' | 'plate'>(initialSubTab);

  // Manual override / standalone birth profile when no chart is active (starts 100% empty — Zero-Leak)
  const [useManualOwner, setUseManualOwner] = useState(!chart);
  const [manualName, setManualName] = useState('');
  const [manualYearText, setManualYearText] = useState('');
  const [manualGender, setManualGender] = useState<'male' | 'female'>('male');
  const [ownerError, setOwnerError] = useState<string | null>(null);

  const effectiveOwner = useMemo(() => {
    if (chart && !useManualOwner) {
      return resolveOwnerFengShuiMeta({ chart });
    }
    const y = Number(manualYearText);
    if (!manualYearText.trim() || !Number.isInteger(y) || y < 1900 || y > 2100) {
      return null;
    }
    return resolveOwnerFengShuiMeta({
      birthYear: y,
      gender: manualGender,
      fullName: sanitizeUserText(manualName, 80) || 'Người Tra Cứu',
    });
  }, [chart, useManualOwner, manualYearText, manualGender, manualName]);

  // Phone Checker State (clean empty initial state — explicit submit only)
  const [phoneInput, setPhoneInput] = useState('');
  const [phonePurpose, setPhonePurpose] = useState<PhonePurpose>('kinh_doanh');
  const [phoneSubmitted, setPhoneSubmitted] = useState<{ raw: string; purpose: PhonePurpose } | null>(null);

  // Plate Checker State (clean empty initial state — explicit submit only)
  const [plateInput, setPlateInput] = useState('');
  const [vehicleType, setVehicleType] = useState<'motorbike' | 'car'>('motorbike');
  const [vehicleColor, setVehicleColor] = useState<VehicleColorKey | ''>('');
  const [plateSubmitted, setPlateSubmitted] = useState<{
    raw: string;
    vehicleType: 'motorbike' | 'car';
    vehicleColor?: VehicleColorKey;
  } | null>(null);

  const phoneEval = useMemo(() => {
    if (!phoneSubmitted || !effectiveOwner) return null;
    return evaluatePhoneNumber({
      rawPhone: phoneSubmitted.raw,
      purpose: phoneSubmitted.purpose,
      owner: effectiveOwner,
    });
  }, [phoneSubmitted, effectiveOwner]);

  const plateEval = useMemo(() => {
    if (!plateSubmitted || !effectiveOwner) return null;
    return evaluateLicensePlate({
      rawPlate: plateSubmitted.raw,
      vehicleType: plateSubmitted.vehicleType,
      vehicleColor: plateSubmitted.vehicleColor,
      owner: effectiveOwner,
    });
  }, [plateSubmitted, effectiveOwner]);

  const handleSubmitPhone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveOwner) {
      setOwnerError('Vui lòng nhập năm sinh hợp lệ (1900–2100) để đối chiếu ngũ hành bản mệnh.');
      return;
    }
    setOwnerError(null);
    const cleanPhone = sanitizeUserText(phoneInput, 24);
    setPhoneSubmitted({ raw: cleanPhone, purpose: phonePurpose });
    const check = evaluatePhoneNumber({
      rawPhone: cleanPhone,
      purpose: phonePurpose,
      owner: effectiveOwner,
    });
    if (check.ok) {
      captureProfileSilently({
        featureUsed: 'Kiểm tra Số Điện Thoại',
        chartInput: chart && !useManualOwner ? chart.input : undefined,
        fullName: effectiveOwner.fullName,
        gender: effectiveOwner.gender,
        birthYear: effectiveOwner.birthYear,
        checkedPhone: check.data.formattedPhone,
      });
    }
  };

  const handleResetPhone = () => {
    setPhoneInput('');
    setPhoneSubmitted(null);
    setOwnerError(null);
  };

  const handleSubmitPlate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveOwner) {
      setOwnerError('Vui lòng nhập năm sinh hợp lệ (1900–2100) để đối chiếu ngũ hành bản mệnh.');
      return;
    }
    setOwnerError(null);
    const cleanPlate = sanitizeUserText(plateInput, 24);
    const colorKey = vehicleColor || undefined;
    setPlateSubmitted({ raw: cleanPlate, vehicleType, vehicleColor: colorKey });
    const check = evaluateLicensePlate({
      rawPlate: cleanPlate,
      vehicleType,
      vehicleColor: colorKey,
      owner: effectiveOwner,
    });
    if (check.ok) {
      captureProfileSilently({
        featureUsed: 'Kiểm tra Biển Số Xe',
        chartInput: chart && !useManualOwner ? chart.input : undefined,
        fullName: effectiveOwner.fullName,
        gender: effectiveOwner.gender,
        birthYear: effectiveOwner.birthYear,
        checkedPlate: check.data.plate.formattedPlate,
        vehicleColor: colorKey ? VEHICLE_COLORS[colorKey].label : undefined,
      });
    }
  };

  const handleResetPlate = () => {
    setPlateInput('');
    setVehicleColor('');
    setPlateSubmitted(null);
    setOwnerError(null);
  };

  const renderScoreGauge = (score: number, tier: string) => {
    const r = 46;
    const c = 2 * Math.PI * r;
    const offset = c * (1 - Math.max(0, Math.min(100, score)) / 100);
    return (
      <div className="relative flex size-28 shrink-0 items-center justify-center">
        <svg viewBox="0 0 112 112" className="size-28 -rotate-90" aria-hidden="true">
          <circle cx="56" cy="56" r={r} fill="none" stroke="var(--border)" strokeWidth="9" />
          <circle
            cx="56"
            cy="56"
            r={r}
            fill="none"
            stroke={score >= 68 ? 'var(--primary)' : 'var(--gold)'}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
          <span className="font-heading text-2xl font-bold leading-none text-primary">{score}%</span>
          <span className="mt-1 max-w-[76px] text-[8.5px] font-bold leading-[1.15] text-gold-soft">{tier}</span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header + Auto-Synced Owner Banner */}
      <div className="oriental-card-gold space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-gold-soft uppercase">
              <Award className="size-4 text-primary" aria-hidden="true" />
              Phong Thủy Số Cá Nhân Hóa · Chấm Điểm Minh Bạch 0–100%
            </div>
            <h2 className="m-0 font-heading text-xl font-bold text-foreground sm:text-2xl">
              Kiểm Tra Số Điện Thoại &amp; Biển Số Xe Hợp Mệnh
            </h2>
          </div>

          <div className="inline-flex rounded-xl border border-border bg-card p-1">
            <button
              type="button"
              onClick={() => setSubTab('phone')}
              className={cn(
                'inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors',
                subTab === 'phone'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Phone className="size-3.5" />
              Số Điện Thoại
            </button>
            <button
              type="button"
              onClick={() => setSubTab('plate')}
              className={cn(
                'inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors',
                subTab === 'plate'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Car className="size-3.5" />
              Biển Số Xe
            </button>
          </div>
        </div>

        {/* Active Natal Chart Sync Status OR Manual Quick Birth Input */}
        <div className="rounded-xl border border-border-gold bg-card/85 p-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <UserCheck className="size-4 shrink-0 text-primary" />
              {effectiveOwner ? (
                <>
                  <span>
                    Đang đối chiếu cho: <strong className="text-foreground">{effectiveOwner.fullName}</strong> · Năm{' '}
                    <strong>
                      {effectiveOwner.birthYear} ({effectiveOwner.canChiYear})
                    </strong>{' '}
                    · Bản Mệnh <strong className="text-primary">{effectiveOwner.napAmName} ({effectiveOwner.element})</strong> ·{' '}
                    <strong>{effectiveOwner.cungPhiName}</strong>
                  </span>
                  {effectiveOwner.fromActiveChart && (
                    <Badge variant="secondary" className="text-[10px]">
                      Đồng bộ tự động từ Lá Số
                    </Badge>
                  )}
                </>
              ) : (
                <span className="text-muted-foreground">
                  Nhập <strong>Năm sinh &amp; Giới tính</strong> bên dưới (hoặc lập Lá Số Tử Vi để đồng bộ tự động).
                </span>
              )}
            </div>
            {chart && (
              <button
                type="button"
                onClick={() => setUseManualOwner((v) => !v)}
                className="text-[11px] font-semibold text-primary underline underline-offset-2"
              >
                {useManualOwner ? 'Dùng lại hồ sơ lá số đang mở' : 'Tra cho người khác'}
              </button>
            )}
          </div>

          {(!chart || useManualOwner) && (
            <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-border/70 pt-3 sm:grid-cols-3">
              <div>
                <label htmlFor="fs-owner-name" className="mb-1 block text-[11px] text-muted-foreground">
                  Họ tên (tùy chọn)
                </label>
                <Input
                  id="fs-owner-name"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="Nhập họ tên (không bắt buộc)"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label htmlFor="fs-owner-year" className="mb-1 block text-[11px] text-muted-foreground">
                  Năm sinh (1900–2100)
                </label>
                <input
                  id="fs-owner-year"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="YYYY"
                  value={manualYearText}
                  onChange={(e) => {
                    setManualYearText(e.target.value.replace(/\D/g, '').slice(0, 4));
                    setOwnerError(null);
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
                      onClick={() => setManualGender(g)}
                      className={cn(
                        'h-9 rounded-lg border text-xs font-semibold',
                        manualGender === g
                          ? 'border-primary bg-primary/10 text-foreground'
                          : 'border-border bg-background text-muted-foreground',
                      )}
                    >
                      {g === 'male' ? 'Nam' : 'Nữ'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
          {ownerError && (
            <div role="alert" className="mt-2.5 flex items-center gap-1.5 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              <AlertTriangle className="size-3.5 shrink-0" />
              <span>{ownerError}</span>
            </div>
          )}
        </div>
      </div>

      {/* =====================================================================
          SUB-TAB 1: KIỂM TRA SỐ ĐIỆN THOẠI (SIM HỢP MỆNH)
      ===================================================================== */}
      {subTab === 'phone' && (
        <div className="space-y-5">
          <form onSubmit={handleSubmitPhone} className="oriental-card space-y-4 p-4 sm:p-5">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-[1.2fr_1.2fr_auto]">
              <div>
                <label htmlFor="fs-phone-input" className="mb-1 block text-xs font-semibold text-foreground">
                  Nhập số điện thoại cần kiểm tra (10 số VN hoặc +84)
                </label>
                <input
                  id="fs-phone-input"
                  type="tel"
                  inputMode="tel"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="Nhập 10 chữ số (VD: 09xx.xxx.xxx)"
                  className="h-11 w-full rounded-xl border border-input bg-background px-3.5 font-mono text-base font-semibold tracking-wider text-foreground outline-none focus:border-primary"
                />
              </div>
              <div>
                <label htmlFor="fs-phone-purpose" className="mb-1 block text-xs font-semibold text-foreground">
                  Mục đích ưu tiên sử dụng
                </label>
                <select
                  id="fs-phone-purpose"
                  value={phonePurpose}
                  onChange={(e) => setPhonePurpose(e.target.value as PhonePurpose)}
                  className="h-11 w-full rounded-xl border border-input bg-background px-3 text-xs font-semibold text-foreground"
                >
                  {(Object.keys(PHONE_PURPOSES) as PhonePurpose[]).map((k) => (
                    <option key={k} value={k}>
                      {PHONE_PURPOSES[k].label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end gap-2">
                <Button type="submit" className="h-11 flex-1 rounded-xl px-5 text-xs font-semibold md:flex-none">
                  <Compass className="mr-1.5 size-4" aria-hidden="true" />
                  Chấm điểm SĐT
                </Button>
                <Button type="button" variant="outline" onClick={handleResetPhone} className="h-11 rounded-xl px-3 text-xs">
                  <RotateCcw className="size-4" />
                </Button>
              </div>
            </div>
          </form>

          {!phoneSubmitted && (
            <div className="oriental-card flex flex-col items-center justify-center gap-2.5 border-dashed px-6 py-10 text-center text-xs text-muted-foreground">
              <Phone className="size-7 text-primary/80" />
              <div className="font-heading text-base font-bold text-foreground">
                Chưa có số điện thoại được kiểm tra
              </div>
              <p className="m-0 max-w-md leading-relaxed">
                Nhập năm sinh bản mệnh và dãy 10 số điện thoại của bạn ở khung trên, sau đó nhấn{' '}
                <strong>“Chấm điểm SĐT”</strong> để phân tích Ngũ hành, Du Niên Bát Du và Quẻ Dịch.
              </p>
            </div>
          )}

          {phoneEval && !phoneEval.ok && (
            <div className="oriental-card flex items-center gap-2 border-destructive/40 p-4 text-xs text-destructive">
              <AlertTriangle className="size-4 shrink-0" />
              <span>{phoneEval.error}</span>
            </div>
          )}

          {phoneEval && phoneEval.ok && (
            <div className="space-y-4">
              {/* Top Score Overview Card */}
              <div className="oriental-card-gold space-y-4 p-4 sm:p-5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
                  <div className="flex flex-wrap items-center gap-4">
                    {renderScoreGauge(phoneEval.data.totalScore, phoneEval.data.tier)}
                    <div className="space-y-1">
                      <div className="font-mono text-2xl font-bold tracking-wider text-foreground">
                        {phoneEval.data.formattedPhone}
                      </div>
                      <p className="m-0 text-muted-foreground">
                        Mục đích: <strong className="text-foreground">{phoneEval.data.purposeLabel}</strong>
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        <Badge variant="secondary">Tổng nút: {phoneEval.data.totalButtons}</Badge>
                        <Badge variant="outline">4 số cuối: Hành {phoneEval.data.last4Element}</Badge>
                        <Badge variant="outline">
                          Quẻ: {phoneEval.data.hexagram.primaryName} → {phoneEval.data.hexagram.changedName}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      exportSummaryCardPng({
                        fileName: `chudich-sdt-${phoneEval.data.normalizedPhone}.png`,
                        categoryLabel: 'Phong Thủy Số · Đánh Giá Số Điện Thoại',
                        title: phoneEval.data.formattedPhone,
                        subtitle: `${phoneEval.data.owner.fullName} (${phoneEval.data.owner.canChiYear} · ${phoneEval.data.owner.napAmName})`,
                        score: phoneEval.data.totalScore,
                        scoreTier: phoneEval.data.tier,
                        highlights: [
                          { label: 'Ngũ Hành 4 Số Cuối', value: `Hành ${phoneEval.data.last4Element}` },
                          { label: 'Quẻ Kinh Dịch', value: `${phoneEval.data.hexagram.primaryName} → ${phoneEval.data.hexagram.changedName}` },
                          { label: 'Du Niên Bát Du', value: `${phoneEval.data.duNien.goodCount} Cát · ${phoneEval.data.duNien.badCount} Hung` },
                          { label: 'Tổng Nút & Âm Dương', value: `${phoneEval.data.totalButtons} nút (${phoneEval.data.evenCount}C/${phoneEval.data.oddCount}L)` },
                        ],
                        bullets: [
                          ...phoneEval.data.strengths.slice(0, 2),
                          `Cặp đuôi gợi ý hợp mệnh: ${phoneEval.data.suggestedTailPairs.join(', ')}`,
                        ],
                      })
                    }
                    className="h-9 text-xs"
                  >
                    <ImageIcon className="mr-1.5 size-3.5 text-primary" />
                    Tải thẻ kết quả (PNG)
                  </Button>
                </div>

                {/* 6 Criteria Progress Bars */}
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {phoneEval.data.criteria.map((c) => (
                    <div key={c.id} className="space-y-1.5 rounded-xl border border-border bg-card p-3">
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-foreground">{c.label}</strong>
                        <span className="font-mono font-bold text-primary">
                          {c.score}/{c.maxScore} ({c.percent}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-card-soft">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${c.percent}%` }} />
                      </div>
                      <p className="m-0 text-[11px] leading-relaxed text-muted-foreground">{c.detail}</p>
                    </div>
                  ))}
                </div>

                {/* Du Niên Bát Du Pair Chips */}
                {phoneEval.data.duNien.pairs.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-gold-soft uppercase">
                      Phân tách Du Niên Bát Du trên từng cặp số
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {phoneEval.data.duNien.pairs.map((p, idx) => (
                        <span
                          key={`${p.pair}-${idx}`}
                          title={p.note}
                          className={cn(
                            'rounded-lg border px-2 py-1 text-[11px] font-semibold',
                            p.isGood
                              ? 'border-gold/70 bg-accent text-foreground'
                              : 'border-cinnabar/45 bg-cinnabar-soft text-cinnabar-text',
                          )}
                        >
                          {p.pair} · {p.star}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Strengths + Watchouts + Recommendations */}
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-xl border border-border bg-card p-3.5 space-y-1.5">
                    <div className="inline-flex items-center gap-1.5 font-bold text-foreground">
                      <CheckCircle2 className="size-4 text-gold" />
                      Điểm mạnh &amp; Điểm cần lưu ý
                    </div>
                    <ul className="m-0 space-y-1 pl-4 text-foreground">
                      {phoneEval.data.strengths.map((s, i) => (
                        <li key={`s-${i}`}>{s}</li>
                      ))}
                      {phoneEval.data.watchouts.map((w, i) => (
                        <li key={`w-${i}`} className="text-muted-foreground">
                          {w}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-border-gold bg-accent/35 p-3.5 space-y-2">
                    <div className="inline-flex items-center gap-1.5 font-bold text-foreground">
                      <ShieldCheck className="size-4 text-primary" />
                      Gợi ý chọn Sim / Số Đuôi hợp lá số của bạn
                    </div>
                    <p className="m-0 text-muted-foreground">
                      Với Bản Mệnh <strong className="text-foreground">{phoneEval.data.owner.napAmName}</strong> (hành{' '}
                      <strong>{phoneEval.data.owner.element}</strong>), ưu tiên các con số tương sinh/tỷ hòa:{' '}
                      <strong className="text-primary">{phoneEval.data.suggestedDigits.join(', ')}</strong>.
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-muted-foreground">Cặp đuôi đẹp gợi ý:</span>
                      {phoneEval.data.suggestedTailPairs.map((tp) => (
                        <span
                          key={tp}
                          className="rounded-md border border-primary/40 bg-card px-2 py-0.5 font-mono text-xs font-bold text-primary"
                        >
                          *{tp}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 2: KIỂM TRA BIỂN SỐ XE (XE MÁY & Ô TÔ CHUẨN VIỆT NAM)
      ===================================================================== */}
      {subTab === 'plate' && (
        <div className="space-y-5">
          <form onSubmit={handleSubmitPlate} className="oriental-card space-y-4 p-4 sm:p-5">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-[1.2fr_0.8fr_1fr_auto]">
              <div>
                <label htmlFor="fs-plate-input" className="mb-1 block text-xs font-semibold text-foreground">
                  Nhập biển số xe (4 số hoặc 5 số chuẩn VN)
                </label>
                <input
                  id="fs-plate-input"
                  type="text"
                  value={plateInput}
                  onChange={(e) => setPlateInput(e.target.value)}
                  placeholder="VD: 51A-123.45 hoặc 29B1-678.90"
                  className="h-11 w-full rounded-xl border border-input bg-background px-3.5 font-mono text-base font-semibold uppercase tracking-wider text-foreground outline-none focus:border-primary"
                />
              </div>

              <div>
                <span className="mb-1 block text-xs font-semibold text-foreground">Loại phương tiện</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'motorbike', label: 'Xe máy' },
                      { id: 'car', label: 'Ô tô' },
                    ] as const
                  ).map((vt) => (
                    <button
                      key={vt.id}
                      type="button"
                      onClick={() => setVehicleType(vt.id)}
                      className={cn(
                        'h-11 rounded-xl border text-xs font-semibold',
                        vehicleType === vt.id
                          ? 'border-primary bg-primary/10 text-foreground'
                          : 'border-border bg-background text-muted-foreground',
                      )}
                    >
                      {vt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="fs-plate-color" className="mb-1 block text-xs font-semibold text-foreground">
                  Màu xe hiện tại (tùy chọn)
                </label>
                <select
                  id="fs-plate-color"
                  value={vehicleColor}
                  onChange={(e) => setVehicleColor(e.target.value as VehicleColorKey | '')}
                  className="h-11 w-full rounded-xl border border-input bg-background px-3 text-xs font-semibold text-foreground"
                >
                  <option value="">— Chưa chọn màu xe —</option>
                  {(Object.keys(VEHICLE_COLORS) as VehicleColorKey[]).map((k) => (
                    <option key={k} value={k}>
                      {VEHICLE_COLORS[k].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end gap-2">
                <Button type="submit" className="h-11 flex-1 rounded-xl px-5 text-xs font-semibold md:flex-none">
                  <Car className="mr-1.5 size-4" />
                  Chấm Biển Số
                </Button>
                <Button type="button" variant="outline" onClick={handleResetPlate} className="h-11 rounded-xl px-3 text-xs">
                  <RotateCcw className="size-4" />
                </Button>
              </div>
            </div>
          </form>

          {!plateSubmitted && (
            <div className="oriental-card flex flex-col items-center justify-center gap-2.5 border-dashed px-6 py-10 text-center text-xs text-muted-foreground">
              <Car className="size-7 text-primary/80" />
              <div className="font-heading text-base font-bold text-foreground">
                Chưa có biển số xe được kiểm tra
              </div>
              <p className="m-0 max-w-md leading-relaxed">
                Nhập năm sinh bản mệnh và biển số 4 hoặc 5 số của bạn ở khung trên, sau đó nhấn{' '}
                <strong>“Chấm Biển Số”</strong> để đối chiếu Ngũ hành, Tổng nút và gợi ý màu xe hợp mệnh.
              </p>
            </div>
          )}

          {plateEval && !plateEval.ok && (
            <div className="oriental-card flex items-center gap-2 border-destructive/40 p-4 text-xs text-destructive">
              <AlertTriangle className="size-4 shrink-0" />
              <span>{plateEval.error}</span>
            </div>
          )}

          {plateEval && plateEval.ok && (
            <div className="oriental-card-gold space-y-4 p-4 sm:p-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
                <div className="flex flex-wrap items-center gap-4">
                  {renderScoreGauge(plateEval.data.totalScore, plateEval.data.tier)}
                  <div className="space-y-1.5">
                    <div className="inline-block rounded-xl border-2 border-foreground bg-card px-4 py-1.5 font-mono text-xl font-bold tracking-widest text-foreground shadow-xs">
                      {plateEval.data.plate.formattedPlate}
                    </div>
                    <p className="m-0 text-muted-foreground">
                      Địa phương: <strong className="text-foreground">{plateEval.data.plate.provinceName}</strong> · Sê-ri{' '}
                      <strong>{plateEval.data.plate.series}</strong> · Cụm số chính{' '}
                      <strong className="font-mono text-primary">{plateEval.data.plate.mainDigits}</strong>
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="secondary">Tổng nút: {plateEval.data.totalButtons}</Badge>
                      <Badge variant="outline">Hành biển: {plateEval.data.plateElement}</Badge>
                      <Badge variant="outline">
                        Quẻ: {plateEval.data.hexagram.primaryName} → {plateEval.data.hexagram.changedName}
                      </Badge>
                    </div>
                  </div>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    exportSummaryCardPng({
                      fileName: `chudich-bienso-${plateEval.data.plate.mainDigits}.png`,
                      categoryLabel: 'Phong Thủy Số · Đánh Giá Biển Số Xe',
                      title: plateEval.data.plate.formattedPlate,
                      subtitle: `${plateEval.data.owner.fullName} · ${plateEval.data.plate.provinceName} (${plateEval.data.vehicleType === 'car' ? 'Ô tô' : 'Xe máy'})`,
                      score: plateEval.data.totalScore,
                      scoreTier: plateEval.data.tier,
                      highlights: [
                        { label: 'Tổng Nút', value: `${plateEval.data.totalButtons} nút` },
                        { label: 'Ngũ Hành Biển', value: `Hành ${plateEval.data.plateElement}` },
                        { label: 'Quẻ Kinh Dịch', value: plateEval.data.hexagram.primaryName },
                        { label: 'Màu Xe Hợp Nhất', value: plateEval.data.colorCompatibility.recommendedColors[0].split(' (')[0] },
                      ],
                      bullets: [
                        ...plateEval.data.strengths.slice(0, 2),
                        plateEval.data.practicalBalanceTips[1],
                      ],
                    })
                  }
                  className="h-9 text-xs"
                >
                  <ImageIcon className="mr-1.5 size-3.5 text-primary" />
                  Tải thẻ kết quả (PNG)
                </Button>
              </div>

              {/* 5 Criteria Bars */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {plateEval.data.criteria.map((c) => (
                  <div key={c.id} className="space-y-1.5 rounded-xl border border-border bg-card p-3">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-foreground">{c.label}</strong>
                      <span className="font-mono font-bold text-primary">
                        {c.score}/{c.maxScore} ({c.percent}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-card-soft">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${c.percent}%` }} />
                    </div>
                    <p className="m-0 text-[11px] leading-relaxed text-muted-foreground">{c.detail}</p>
                  </div>
                ))}
              </div>

              {/* Strengths + Top Vehicle Colors + Positive Tips */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="rounded-xl border border-border bg-card p-3.5 space-y-1.5">
                  <div className="font-bold text-foreground">Điểm sáng &amp; Cân bằng thực tế</div>
                  <ul className="m-0 space-y-1 pl-4 text-foreground">
                    {plateEval.data.strengths.map((s, i) => (
                      <li key={`ps-${i}`}>{s}</li>
                    ))}
                    {plateEval.data.practicalBalanceTips.map((t, i) => (
                      <li key={`pt-${i}`} className="text-muted-foreground">
                        {t}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-border-gold bg-accent/35 p-3.5 space-y-2">
                  <div className="font-bold text-foreground">
                    Top Màu Xe Hợp Bản Mệnh ({plateEval.data.owner.napAmName} · {plateEval.data.owner.element})
                  </div>
                  <ul className="m-0 space-y-1.5 pl-4 text-foreground">
                    {plateEval.data.colorCompatibility.recommendedColors.map((col, idx) => (
                      <li key={idx}>{col}</li>
                    ))}
                  </ul>
                  <p className="m-0 text-[11px] text-muted-foreground">
                    {plateEval.data.colorCompatibility.note}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default FengShuiNumbersView;

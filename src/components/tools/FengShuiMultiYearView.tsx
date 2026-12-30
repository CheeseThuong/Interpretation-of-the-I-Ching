import React, { Suspense, lazy, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CalendarCheck,
  Compass,
  HeartHandshake,
  Home,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  computeAnnualFlyingStars,
  evaluateAgeCompatibility,
  evaluateApartmentFloorAndHouseNumber,
  evaluateConstructionYear,
  getLifestyleFengShuiRecommendations,
  scanBestConstructionYears,
  suggestAgeBorrowCandidates,
  type NinePalaceSector,
} from '@/lib/engines/fengShuiExtendedEngine';
import { getVietnamCurrentYearMonth, type ZiWeiChart } from '@/lib/ziwei';
import type { FiveElement } from '@/types';
import { cn } from '@/lib/utils';

const HopBanView = lazy(() =>
  import('@/components/ziwei/HopBanView').then((m) => ({ default: m.HopBanView })),
);

interface FengShuiMultiYearViewProps {
  chart?: ZiWeiChart | null;
  profileId?: string;
}

type SubTabId = 'flying_stars' | 'living_space' | 'construction' | 'compatibility';

const NINE_GRID_ORDER: readonly NinePalaceSector[] = [
  'Đông Nam',
  'Nam',
  'Tây Nam',
  'Đông',
  'Trung Cung',
  'Tây',
  'Đông Bắc',
  'Bắc',
  'Tây Bắc',
];

const ALL_FIVE_ELEMENTS: readonly FiveElement[] = ['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ'];

export const FengShuiMultiYearView: React.FC<FengShuiMultiYearViewProps> = ({
  chart,
  profileId,
}) => {
  const vnNow = useMemo(() => getVietnamCurrentYearMonth(), []);
  const [subTab, setSubTab] = useState<SubTabId>('flying_stars');

  // 1. Flying Stars Multi-Year & Month State
  const [viewYear, setViewYear] = useState<number>(
    chart?.annualLayer.targetYear ?? vnNow.viewYear,
  );
  const [viewLunarMonth, setViewLunarMonth] = useState<number>(
    chart?.annualLayer.targetLunarMonth ?? vnNow.viewLunarMonth,
  );

  // 2. Living Space (Hà Đồ Floor/House Number + Desk/Plants)
  const [ownerElement, setOwnerElement] = useState<FiveElement>(
    chart?.banMenh.element ?? 'Thổ',
  );
  const [floorOrHouseInput, setFloorOrHouseInput] = useState<string>('18');

  // 3. Construction / Wedding Multi-Year Scanner
  const [birthYearInput, setBirthYearInput] = useState<number>(
    chart?.lunarDate.year ?? 1995,
  );
  const [constructionCheckYear, setConstructionCheckYear] = useState<number>(
    chart?.annualLayer.targetYear ?? vnNow.viewYear,
  );

  // 4. Age Compatibility & 2-Chart Synastry
  const [compatYearA, setCompatYearA] = useState<number>(chart?.lunarDate.year ?? 1995);
  const [compatGenderA, setCompatGenderA] = useState<'male' | 'female'>(
    chart?.input.gender ?? 'male',
  );
  const [compatYearB, setCompatYearB] = useState<number>(1997);
  const [compatGenderB, setCompatGenderB] = useState<'male' | 'female'>('female');
  const [compatSubMode, setCompatSubMode] = useState<'age' | 'two_charts'>('age');

  const effectiveElement = chart?.banMenh.element ?? ownerElement;

  const flyingReport = useMemo(
    () => computeAnnualFlyingStars(viewYear, viewLunarMonth),
    [viewYear, viewLunarMonth],
  );
  const cellBySector = useMemo(
    () => new Map(flyingReport.cells.map((c) => [c.sector, c])),
    [flyingReport.cells],
  );

  const floorEval = useMemo(
    () => evaluateApartmentFloorAndHouseNumber(effectiveElement, floorOrHouseInput),
    [effectiveElement, floorOrHouseInput],
  );
  const lifestyleAdvice = useMemo(
    () => getLifestyleFengShuiRecommendations(effectiveElement),
    [effectiveElement],
  );

  const constructionEval = useMemo(
    () => evaluateConstructionYear(birthYearInput, constructionCheckYear),
    [birthYearInput, constructionCheckYear],
  );
  const constructionScan = useMemo(
    () => scanBestConstructionYears(birthYearInput, vnNow.viewYear, 15),
    [birthYearInput, vnNow.viewYear],
  );
  const borrowCandidates = useMemo(
    () => suggestAgeBorrowCandidates(constructionCheckYear),
    [constructionCheckYear],
  );

  const ageCompatReport = useMemo(
    () =>
      evaluateAgeCompatibility({
        yearA: compatYearA,
        genderA: compatGenderA,
        nameA: chart?.input.fullName || 'Người A',
        yearB: compatYearB,
        genderB: compatGenderB,
        nameB: 'Đối tượng B',
      }),
    [compatYearA, compatGenderA, compatYearB, compatGenderB, chart?.input.fullName],
  );

  return (
    <div className="space-y-5 text-xs">
      {/* Sub-tabs */}
      <div className="oriental-card-gold space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-gold-soft uppercase">
              <Compass className="size-3.5 text-primary" />
              Phong Thủy Đa Niên Toàn Diện (Đồng Bộ Mọi Năm)
            </div>
            <h2 className="m-0 font-heading text-xl font-bold text-foreground">
              Huyền Không Phi Tinh · Tầng Chung Cư Hà Đồ · Xây Dựng 15 Năm · Hợp Tuổi &amp; 2 Lá Số
            </h2>
          </div>
          {chart && (
            <Badge variant="outline" className="border-gold bg-accent text-gold-soft">
              Bản mệnh đồng bộ: {chart.banMenh.name} ({chart.banMenh.element})
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5 border-t border-border/70 pt-3">
          {(
            [
              { id: 'flying_stars', label: 'Huyền Không Phi Tinh Mọi Năm', icon: Sparkles },
              { id: 'living_space', label: 'Tầng Chung Cư · Số Nhà · Bàn Làm Việc', icon: Building2 },
              { id: 'construction', label: 'Xây Nhà · Cưới Hỏi · Mượn Tuổi (15 Năm)', icon: CalendarCheck },
              { id: 'compatibility', label: 'Hợp Tuổi & So Sánh 2 Lá Số', icon: HeartHandshake },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={cn(
                'inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors',
                subTab === t.id
                  ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                  : 'border-border bg-card text-muted-foreground hover:border-gold hover:text-foreground',
              )}
            >
              <t.icon className="size-3.5" />
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: HUYỀN KHÔNG PHI TINH & ĐẠI KỴ MỌI NĂM */}
      {subTab === 'flying_stars' && (
        <div className="space-y-4">
          <div className="oriental-card flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <div className="font-heading text-base font-bold text-foreground">
                Cửu Cung Phi Tinh Năm {flyingReport.year} ({flyingReport.yearPillarLabel}) · Tháng {viewLunarMonth} ÂL
              </div>
              <div className="text-[11px] text-muted-foreground">
                Sao nhập Trung Cung năm: <strong className="text-primary">Sao số {flyingReport.annualCenterStar}</strong> · Sao nhập Trung Cung tháng:{' '}
                <strong className="text-gold-soft">Sao số {flyingReport.monthlyCenterStar}</strong>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 rounded-lg border border-border-gold bg-card-soft px-2 py-1">
                <button
                  type="button"
                  onClick={() => setViewYear((y) => Math.max(1900, y - 1))}
                  className="min-h-[30px] min-w-[28px] rounded px-1.5 font-bold hover:bg-card"
                >
                  −
                </button>
                <input
                  type="number"
                  min={1900}
                  max={2100}
                  aria-label="Chọn năm xem Phi Tinh"
                  value={viewYear}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    if (v >= 1900 && v <= 2100) setViewYear(v);
                  }}
                  className="w-16 bg-transparent text-center font-mono text-xs font-bold text-foreground focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setViewYear((y) => Math.min(2100, y + 1))}
                  className="min-h-[30px] min-w-[28px] rounded px-1.5 font-bold hover:bg-card"
                >
                  +
                </button>
              </div>

              <select
                aria-label="Chọn tháng âm lịch xem Phi Tinh"
                value={viewLunarMonth}
                onChange={(e) => setViewLunarMonth(Number(e.target.value))}
                className="h-9 rounded-lg border border-border-gold bg-card px-2.5 text-xs font-semibold text-foreground"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>
                    Tháng {m} Âm lịch
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 3x3 Lo Shu Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {NINE_GRID_ORDER.map((sector) => {
              const cell = cellBySector.get(sector)!;
              const isHung = cell.afflictions.length > 0 || cell.annualStar.nature === 'hung';
              const isCat = cell.activations.length > 0 && !isHung;

              return (
                <div
                  key={sector}
                  className={cn(
                    'flex flex-col justify-between rounded-xl border p-3.5',
                    isHung
                      ? 'border-cinnabar/45 bg-cinnabar-soft/30'
                      : isCat
                        ? 'border-border-gold bg-accent/35'
                        : 'border-border bg-card',
                  )}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-heading text-sm font-bold text-foreground">
                        {sector}
                      </span>
                      <div className="flex items-center gap-1">
                        <span
                          className={cn(
                            'rounded-md px-2 py-0.5 font-heading text-sm font-bold',
                            cell.annualStar.nature === 'hung'
                              ? 'bg-cinnabar text-primary-foreground'
                              : 'bg-primary text-primary-foreground',
                          )}
                        >
                          Năm: {cell.annualStar.number}
                        </span>
                        {cell.monthlyStar && (
                          <span className="rounded-md border border-border-gold bg-card px-1.5 py-0.5 text-[10px] font-bold text-gold-soft">
                            Th{viewLunarMonth}: {cell.monthlyStar.number}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="font-semibold text-foreground">
                      {cell.annualStar.name} · hành {cell.annualStar.element}
                    </div>
                    <p className="m-0 text-[11px] text-muted-foreground">{cell.annualStar.role}</p>

                    {cell.afflictions.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {cell.afflictions.map((a) => (
                          <span
                            key={a}
                            className="rounded bg-cinnabar/15 px-1.5 py-0.5 text-[10px] font-bold text-cinnabar-text"
                          >
                            ⚠ {a}
                          </span>
                        ))}
                      </div>
                    )}
                    {cell.activations.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {cell.activations.map((a) => (
                          <span
                            key={a}
                            className="rounded bg-gold/25 px-1.5 py-0.5 text-[10px] font-bold text-gold-soft"
                          >
                            ★ {a}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <p className="mt-2.5 mb-0 border-t border-border/60 pt-2 text-[11px] leading-snug text-foreground/90">
                    {cell.adviceVi}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Summary Afflictions vs Activations */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="oriental-card space-y-2 p-4">
              <div className="inline-flex items-center gap-1.5 font-heading text-sm font-bold text-cinnabar-text">
                <ShieldAlert className="size-4" />
                5 Phương Vị Đại Kỵ Năm {flyingReport.year} &amp; Cách Hóa Giải
              </div>
              <ul className="m-0 space-y-1.5 pl-4 text-[11px] leading-relaxed text-foreground">
                <li><strong>Thái Tuế ({flyingReport.afflictions.thaiTue.sector}):</strong> {flyingReport.afflictions.thaiTue.remedy}</li>
                <li><strong>Tuế Phá ({flyingReport.afflictions.tuePha.sector}):</strong> {flyingReport.afflictions.tuePha.remedy}</li>
                <li><strong>Tam Sát ({flyingReport.afflictions.tamSat.sector}):</strong> {flyingReport.afflictions.tamSat.remedy}</li>
                <li><strong>Ngũ Hoàng Đại Sát ({flyingReport.afflictions.nguHoang.sector}):</strong> {flyingReport.afflictions.nguHoang.remedy}</li>
                <li><strong>Nhị Hắc Bệnh Phù ({flyingReport.afflictions.nhiHac.sector}):</strong> {flyingReport.afflictions.nhiHac.remedy}</li>
              </ul>
            </div>

            <div className="oriental-card-gold space-y-2 p-4">
              <div className="inline-flex items-center gap-1.5 font-heading text-sm font-bold text-gold-soft">
                <Sparkles className="size-4 text-gold" />
                Phương Vị Kích Hoạt Cát Khí Năm {flyingReport.year}
              </div>
              <ul className="m-0 space-y-1.5 pl-4 text-[11px] leading-relaxed text-foreground">
                <li>
                  <strong>Tài Lộc (Sao 9 &amp; 8):</strong>{' '}
                  {flyingReport.activations.taiLoc.map((x) => `${x.sector} (${x.starName})`).join(' · ')}
                </li>
                <li>
                  <strong>Văn Xương — Học Hành / Sự Nghiệp (Sao 4 &amp; 1):</strong>{' '}
                  {flyingReport.activations.vanXuong.map((x) => `${x.sector} (${x.starName})`).join(' · ')}
                </li>
                <li>
                  <strong>Đào Hoa — Nhân Duyên / Hỷ Khánh (Sao 1 &amp; 9):</strong>{' '}
                  {flyingReport.activations.daoHoa.map((x) => `${x.sector} (${x.starName})`).join(' · ')}
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TẦNG CHUNG CƯ, SỐ NHÀ HÀ ĐỒ & BÀN LÀM VIỆC / CÂY XANH */}
      {subTab === 'living_space' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="oriental-card space-y-3 p-4 sm:p-5">
            <div className="font-heading text-base font-bold text-foreground">
              Chọn Tầng Chung Cư &amp; Số Nhà Hợp Mệnh (Chuẩn Hà Đồ)
            </div>
            <p className="m-0 text-[11px] text-muted-foreground">
              Quy ước Hà Đồ theo chữ số cuối: <strong>1–6 Thủy</strong> · <strong>2–7 Hỏa</strong> · <strong>3–8 Mộc</strong> · <strong>4–9 Kim</strong> · <strong>5–0 Thổ</strong>.
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
                  Hành Bản Mệnh
                </label>
                <div className="flex flex-wrap gap-1">
                  {ALL_FIVE_ELEMENTS.map((el) => (
                    <button
                      key={el}
                      type="button"
                      onClick={() => setOwnerElement(el)}
                      className={cn(
                        'min-h-[34px] rounded-lg border px-2.5 text-xs font-semibold',
                        effectiveElement === el
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-card-soft text-foreground',
                      )}
                    >
                      {el}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="fs-floor-input" className="mb-1 block text-[11px] font-medium text-muted-foreground">
                  Nhập số tầng hoặc số nhà
                </label>
                <input
                  id="fs-floor-input"
                  type="text"
                  inputMode="numeric"
                  value={floorOrHouseInput}
                  onChange={(e) => setFloorOrHouseInput(e.target.value.replace(/\D/g, '').slice(0, 5))}
                  placeholder="VD: 18 hoặc 126"
                  className="h-9 w-full rounded-xl border border-border-gold bg-card px-3 font-mono text-xs font-bold text-foreground"
                />
              </div>
            </div>

            <div className="rounded-xl border border-border-gold bg-accent/35 p-3.5 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-heading text-sm font-bold text-foreground">
                  Số {floorEval.inputLabel} (đuôi {floorEval.lastDigit} · hành {floorEval.digitElement}) → {floorEval.relationLabel}
                </span>
                <Badge variant="outline" className="border-gold bg-card font-bold text-primary">
                  {floorEval.scorePercent}% hợp mệnh
                </Badge>
              </div>
              <p className="m-0 text-[11px] leading-relaxed text-foreground/90">
                {floorEval.explanationVi}
              </p>
              <p className="m-0 text-[11px] text-muted-foreground">
                <strong>Gợi ý tối ưu / hóa giải:</strong> {floorEval.remedyVi}
              </p>
              <div className="pt-1 text-[11px] text-gold-soft">
                <strong>Các tầng / đuôi số đẹp nhất cho mệnh {effectiveElement}:</strong> đuôi{' '}
                {floorEval.recommendedLastDigits.join(', ')} (VD: tầng {floorEval.recommendedFloorsExample.join(', ')})
              </div>
            </div>
          </div>

          <div className="oriental-card-gold space-y-3 p-4 sm:p-5">
            <div className="font-heading text-base font-bold text-foreground">
              Gợi Ý Bàn Làm Việc, Cây Xanh &amp; Chất Liệu — Mệnh {lifestyleAdvice.ownerElement}
            </div>
            <div className="space-y-2 text-[11px] leading-relaxed">
              <div className="rounded-lg border border-border bg-card p-2.5">
                <strong className="text-gold-soft">Màu sắc vượng khí (Tương sinh {lifestyleAdvice.generatingElement} + Tỷ hòa {lifestyleAdvice.ownerElement}):</strong>{' '}
                {lifestyleAdvice.favorableColors.join(', ')}
                <div className="mt-0.5 text-cinnabar-text">
                  Nên tiết chế diện rộng: {lifestyleAdvice.avoidColors.join(', ')}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-card p-2.5">
                <strong className="text-foreground">Bố trí bàn làm việc:</strong> {lifestyleAdvice.deskSetup}
              </div>
              <div className="rounded-lg border border-border bg-card p-2.5">
                <strong className="text-foreground">Cây xanh phong thủy hợp mệnh:</strong> {lifestyleAdvice.luckyPlants.join(', ')}
              </div>
              <div className="rounded-lg border border-border bg-card p-2.5">
                <strong className="text-foreground">Chất liệu &amp; Con số may mắn:</strong> {lifestyleAdvice.materials.join(', ')} · Số hợp mệnh:{' '}
                <strong className="text-primary">{lifestyleAdvice.luckyDigits.join(', ')}</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: HẠN XÂY DỰNG / MUA NHÀ / CƯỚI HỎI 15 NĂM & MƯỢN TUỔI */}
      {subTab === 'construction' && (
        <div className="space-y-4">
          <div className="oriental-card space-y-3 p-4 sm:p-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="font-heading text-base font-bold text-foreground">
                  Kiểm Tra Tam Tai – Kim Lâu – Hoang Ốc – Thái Tuế (Mọi Năm)
                </div>
                <p className="m-0 text-[11px] text-muted-foreground">
                  Tự động quét Top 5 năm đẹp nhất trong 15 năm tới và gợi ý các năm sinh đẹp có thể mượn tuổi làm nhà.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                  Năm sinh ÂL:
                  <input
                    type="number"
                    min={1930}
                    max={2030}
                    value={birthYearInput}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (v >= 1930 && v <= 2030) setBirthYearInput(v);
                    }}
                    className="h-9 w-20 rounded-lg border border-border-gold bg-card px-2 text-center font-mono text-xs font-bold text-foreground"
                  />
                </label>
                <label className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                  Năm dự kiến:
                  <input
                    type="number"
                    min={1950}
                    max={2100}
                    value={constructionCheckYear}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (v >= 1950 && v <= 2100) setConstructionCheckYear(v);
                    }}
                    className="h-9 w-20 rounded-lg border border-border-gold bg-card px-2 text-center font-mono text-xs font-bold text-foreground"
                  />
                </label>
              </div>
            </div>

            <div className="rounded-xl border border-border-gold bg-card-soft/55 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-heading text-sm font-bold text-foreground">
                  Năm {constructionEval.targetYear} ({constructionEval.targetYearPillar} · {constructionEval.lunarAge} tuổi âm) → {constructionEval.verdict}
                </span>
                <Badge variant="outline" className="border-gold bg-accent font-bold text-primary">
                  {constructionEval.score}/100 điểm
                </Badge>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {(
                  [
                    { label: 'Tam Tai', hit: constructionEval.tamTai.isHit, detail: constructionEval.tamTai.detail },
                    { label: 'Kim Lâu', hit: constructionEval.kimLau.isHit, detail: constructionEval.kimLau.detail },
                    { label: 'Hoang Ốc', hit: constructionEval.hoangOc.isHit, detail: constructionEval.hoangOc.detail },
                    { label: 'Thái Tuế', hit: constructionEval.thaiTue.isHit, detail: constructionEval.thaiTue.detail },
                  ] as const
                ).map((item) => (
                  <div
                    key={item.label}
                    className={cn(
                      'rounded-lg border p-2.5 text-[11px]',
                      item.hit
                        ? 'border-cinnabar/45 bg-cinnabar-soft/40'
                        : 'border-border-gold bg-accent/35',
                    )}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span>{item.label}</span>
                      <span className={item.hit ? 'text-cinnabar-text' : 'text-gold-soft'}>
                        {item.hit ? 'Phạm' : 'Sạch hạn'}
                      </span>
                    </div>
                    <p className="mt-1 mb-0 leading-snug text-muted-foreground">{item.detail}</p>
                  </div>
                ))}
              </div>
              <p className="m-0 text-[11px] font-medium text-foreground">{constructionEval.summaryVi}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="oriental-card-gold space-y-2.5 p-4">
              <div className="inline-flex items-center gap-1.5 font-heading text-sm font-bold text-foreground">
                <Home className="size-4 text-primary" />
                Top 5 Năm Đẹp Nhất Trong 15 Năm Tới ({vnNow.viewYear}–{vnNow.viewYear + 14})
              </div>
              <div className="space-y-1.5">
                {constructionScan.top5BestYears.map((yr) => (
                  <button
                    key={yr.targetYear}
                    type="button"
                    onClick={() => setConstructionCheckYear(yr.targetYear)}
                    className="flex w-full items-center justify-between rounded-lg border border-border-gold bg-card px-3 py-2 text-left hover:border-primary"
                  >
                    <div>
                      <strong className="text-foreground">
                        Năm {yr.targetYear} ({yr.targetYearPillar} · {yr.lunarAge} tuổi âm)
                      </strong>
                      <div className="text-[10px] text-muted-foreground">{yr.verdict} · {yr.hoangOc.palaceName}</div>
                    </div>
                    <Badge variant="outline">{yr.score}đ</Badge>
                  </button>
                ))}
              </div>
            </div>

            <div className="oriental-card space-y-2.5 p-4">
              <div className="inline-flex items-center gap-1.5 font-heading text-sm font-bold text-foreground">
                <Users className="size-4 text-gold-soft" />
                Gợi Ý Năm Sinh Đẹp Có Thể Mượn Tuổi Làm Nhà Năm {constructionCheckYear}
              </div>
              <p className="m-0 text-[11px] text-muted-foreground">
                Các tuổi trưởng thành sạch trọn cả 4 hạn Tam Tai, Kim Lâu, Hoang Ốc và Thái Tuế trong năm {constructionCheckYear}:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {borrowCandidates.map((c) => (
                  <span
                    key={c.birthYear}
                    title={c.note}
                    className="rounded-lg border border-border-gold bg-accent/45 px-2.5 py-1 text-[11px] font-semibold text-foreground"
                  >
                    {c.birthYear} ({c.canChi} · {c.lunarAge}t · {c.hoangOcPalace})
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: ĐỘ HỢP TUỔI & SO SÁNH 2 LÁ SỐ TỬ VI */}
      {subTab === 'compatibility' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setCompatSubMode('age')}
              className={cn(
                'min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold',
                compatSubMode === 'age'
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card text-muted-foreground',
              )}
            >
              Xem Độ Hợp Tuổi (Nạp Âm · Can Chi · Cung Phi)
            </button>
            <button
              type="button"
              onClick={() => setCompatSubMode('two_charts')}
              className={cn(
                'min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold',
                compatSubMode === 'two_charts'
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card text-muted-foreground',
              )}
            >
              So Sánh 2 Lá Số Tử Vi (Tình Duyên / Cộng Sự)
            </button>
          </div>

          {compatSubMode === 'age' ? (
            <div className="oriental-card space-y-4 p-4 sm:p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-border bg-card-soft/55 p-3 space-y-2">
                  <div className="font-semibold text-foreground">Thông tin Người A</div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1920}
                      max={2035}
                      aria-label="Năm sinh người A"
                      value={compatYearA}
                      onChange={(e) => setCompatYearA(Number(e.target.value) || 1995)}
                      className="h-9 w-24 rounded-lg border border-border-gold bg-card px-2 font-mono text-xs font-bold"
                    />
                    <select
                      aria-label="Giới tính người A"
                      value={compatGenderA}
                      onChange={(e) => setCompatGenderA(e.target.value as 'male' | 'female')}
                      className="h-9 rounded-lg border border-border bg-card px-2 text-xs font-semibold"
                    >
                      <option value="male">Nam</option>
                      <option value="female">Nữ</option>
                    </select>
                  </div>
                </div>
                <div className="rounded-xl border border-border bg-card-soft/55 p-3 space-y-2">
                  <div className="font-semibold text-foreground">Thông tin Người B</div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1920}
                      max={2035}
                      aria-label="Năm sinh người B"
                      value={compatYearB}
                      onChange={(e) => setCompatYearB(Number(e.target.value) || 1997)}
                      className="h-9 w-24 rounded-lg border border-border-gold bg-card px-2 font-mono text-xs font-bold"
                    />
                    <select
                      aria-label="Giới tính người B"
                      value={compatGenderB}
                      onChange={(e) => setCompatGenderB(e.target.value as 'male' | 'female')}
                      className="h-9 rounded-lg border border-border bg-card px-2 text-xs font-semibold"
                    >
                      <option value="male">Nam</option>
                      <option value="female">Nữ</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border-gold bg-accent/35 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-heading text-base font-bold text-foreground">
                      {ageCompatReport.personALabel} ↔ {ageCompatReport.personBLabel}
                    </div>
                    <div className="text-[11px] font-semibold text-primary">
                      Đánh giá tổng quan: {ageCompatReport.verdict}
                    </div>
                  </div>
                  <div className="font-heading text-2xl font-bold text-primary">
                    {ageCompatReport.overallScore}
                    <span className="text-xs font-normal text-muted-foreground">/100</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {ageCompatReport.criteria.map((c) => (
                    <div key={c.id} className="rounded-lg border border-border bg-card p-2.5">
                      <div className="flex items-center justify-between font-semibold">
                        <span>{c.label}</span>
                        <span className={c.status === 'Cát' ? 'text-gold-soft' : c.status === 'Lưu tâm' ? 'text-cinnabar-text' : 'text-foreground'}>
                          {c.score}/{c.maxScore} · {c.status}
                        </span>
                      </div>
                      <p className="mt-1 mb-0 text-[11px] leading-snug text-muted-foreground">{c.detail}</p>
                    </div>
                  ))}
                </div>
                <p className="m-0 text-[11px] text-foreground">{ageCompatReport.adviceVi}</p>
              </div>
            </div>
          ) : chart ? (
            <Suspense fallback={<Skeleton className="h-72 w-full rounded-2xl" />}>
              <HopBanView chartA={chart} profileId={profileId} />
            </Suspense>
          ) : (
            <div className="oriental-card flex items-center gap-2.5 p-5 text-xs text-muted-foreground">
              <AlertTriangle className="size-4 text-primary shrink-0" />
              Hãy lập và lưu ít nhất 1 Lá Số Tử Vi (ở mục Tử Vi) để kích hoạt chế độ đối chiếu chéo 2 Lá Số Tử Vi (Mệnh – Phu Thê / Nô Bộc &amp; Phi Hóa chéo cung).
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default FengShuiMultiYearView;

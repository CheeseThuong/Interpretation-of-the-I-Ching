import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Compass,
  History,
  Scale,
  ShieldAlert,
  Sparkles,
  Sun,
  TrendingUp,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  buildThreeEraTimeline,
  computeFoundationProfile,
  computeTuanTrietAnalysis,
  scoreOverallChart,
  type PalaceKey,
  type ZiWeiChart,
} from '@/lib/ziwei';
import { cn } from '@/lib/utils';
import { SevereRiskAlertCard } from './SevereRiskAlertCard';

export interface ThreeEraTimelineViewProps {
  chart: ZiWeiChart;
  onSelectYear: (year: number) => void;
  onJumpToPalace?: (palaceKey: PalaceKey) => void;
}

type EraFocusFilter = 'all' | 'past' | 'present' | 'future';

export const ThreeEraTimelineView: React.FC<ThreeEraTimelineViewProps> = ({
  chart,
  onSelectYear,
  onJumpToPalace,
}) => {
  const [eraFilter, setEraFilter] = useState<EraFocusFilter>('all');
  const [showCanLuongPoem, setShowCanLuongPoem] = useState(false);

  const overall = useMemo(() => scoreOverallChart(chart), [chart]);
  const foundation = useMemo(
    () => computeFoundationProfile(chart, overall.overallScore),
    [chart, overall.overallScore],
  );
  const tuanTriet = useMemo(() => computeTuanTrietAnalysis(chart), [chart]);
  const timeline = useMemo(
    () => buildThreeEraTimeline(chart, chart.annualLayer.targetYear),
    [chart],
  );

  const ln = foundation.laiNhanPalace;
  const cl = foundation.canLuongProfile;
  const elLand = foundation.elementOnLandAnalysis;
  const present = timeline.presentEra;

  return (
    <div className="space-y-5">
      {/* CẢNH BÁO HUNG CÁCH & CÁC MỐC NĂM ĐỎ */}
      <SevereRiskAlertCard
        chart={chart}
        onSelectPalace={onJumpToPalace}
        onSelectYear={onSelectYear}
        compact
      />

      {/* NỀN TẢNG BẢN MỆNH & CÂN LƯỢNG BANNER */}
      <section
        aria-label="Khung nền tảng bản mệnh và Tuần Triệt"
        className="oriental-card-gold space-y-4 p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border/70 pb-3">
          <div>
            <p className="m-0 text-[11px] font-bold tracking-[0.16em] text-gold-soft uppercase">
              Khung Nền Bản Mệnh · Trục Thời Gian Tam Thì
            </p>
            <h2 className="mt-0.5 mb-0 font-heading text-xl font-bold text-foreground">
              Quá Khứ · Hiện Tại · Vị Lai — {chart.input.fullName || 'Mệnh chủ'}
            </h2>
          </div>
          <Badge variant="outline" className="border-gold/70 bg-accent/60 text-xs font-semibold">
            Mốc đang xem: {timeline.currentYear} ({present.yearPillarLabel} · {present.lunarAge} tuổi âm)
          </Badge>
        </div>

        {/* 6 Foundation Cards */}
        <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-border bg-card p-3">
            <div className="text-[10px] font-bold tracking-wider text-gold-soft uppercase">
              Âm Dương &amp; Mệnh – Cục
            </div>
            <div className="mt-1 font-semibold text-foreground">
              {foundation.amDuongAnalysis.label} · {foundation.menhCucAnalysis.label}
            </div>
            <p className="mt-1 mb-0 text-[11px] leading-relaxed text-muted-foreground">
              {foundation.menhCucAnalysis.explanationVi}
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-3">
            <div className="text-[10px] font-bold tracking-wider text-gold-soft uppercase">
              Mệnh trên Đất &amp; Trường Sinh
            </div>
            <div className="mt-1 font-semibold text-foreground">
              {elLand.menhStemBranch} ({elLand.menhLandElement}) · Đất {elLand.menhChangShengStage}
            </div>
            <p className="mt-1 mb-0 text-[11px] leading-relaxed text-muted-foreground">
              {elLand.menhLandRelationLabel} · {elLand.menhZodiacAnimal} ({elLand.menhBranchGroupLabel}).
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-3">
            <div className="text-[10px] font-bold tracking-wider text-gold-soft uppercase">
              Chủ Mệnh &amp; Chủ Thân
            </div>
            <div className="mt-1 font-semibold text-foreground">
              Mệnh Chủ: {foundation.menhChuDetail.starName} ({foundation.menhChuDetail.hostPalaceName})
            </div>
            <div className="mt-0.5 font-semibold text-foreground">
              Thân Chủ: {foundation.thanChuDetail.starName} ({foundation.thanChuDetail.hostPalaceName})
            </div>
            <p className="mt-1 mb-0 text-[11px] text-muted-foreground">
              An Thân tại <strong className="text-foreground">{chart.thanCuPalaceName}</strong> ({overall.menhThanBalance.trajectoryLabel}).
            </p>
          </div>

          <div className="rounded-xl border border-border-gold bg-accent/30 p-3">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] font-bold tracking-wider text-gold-soft uppercase">
                Lai Nhân Cung (Gốc Tứ Hóa)
              </span>
              {onJumpToPalace && (
                <button
                  type="button"
                  onClick={() => onJumpToPalace(ln.palaceKey)}
                  className="rounded border border-gold/60 bg-card px-1.5 py-0.5 text-[10px] font-semibold text-primary hover:bg-accent"
                >
                  Mở cung →
                </button>
              )}
            </div>
            <div className="mt-1 font-semibold text-foreground">
              Cung {ln.palaceName} ({ln.stemBranch})
            </div>
            <p className="mt-1 mb-0 text-[11px] leading-relaxed text-muted-foreground">
              {ln.categoryLabelVi}. {ln.lifeOriginThemeVi}
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-3">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] font-bold tracking-wider text-gold-soft uppercase">
                Cân Lượng Viên Thiên Cang
              </span>
              <button
                type="button"
                onClick={() => setShowCanLuongPoem((v) => !v)}
                className="inline-flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-[10px] font-semibold text-gold-soft hover:border-gold"
              >
                <Scale className="size-3" />
                {showCanLuongPoem ? 'Ẩn thơ' : 'Xem thơ'}
              </button>
            </div>
            <div className="mt-1 font-semibold text-foreground">
              {cl.label} · <span className="text-primary">{cl.tierLabel}</span>
            </div>
            <p className="mt-1 mb-0 text-[11px] leading-relaxed text-muted-foreground">
              {showCanLuongPoem ? `"${cl.classicalPoemVi}"` : cl.plainMeaningVi}
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-3">
            <div className="text-[10px] font-bold tracking-wider text-cinnabar-text uppercase">
              Tuần – Triệt Toàn Bàn
            </div>
            <div className="mt-1 font-semibold text-foreground">
              Tuần: {tuanTriet.tuanPalaces.map((x) => x.palaceName).join(', ')} · Triệt:{' '}
              {tuanTriet.trietPalaces.map((x) => x.palaceName).join(', ')}
            </div>
            <p className="mt-1 mb-0 text-[11px] leading-relaxed text-muted-foreground">
              {tuanTriet.salvagedPalaces.length > 0
                ? `Cứu giải: ${tuanTriet.salvagedPalaces.map((x) => x.palaceName).join(', ')}. `
                : ''}
              {tuanTriet.constrainedPalaces.length > 0
                ? `Kìm nhịp đầu: ${tuanTriet.constrainedPalaces.map((x) => x.palaceName).join(', ')}.`
                : 'Điều tiết cân bằng giữa tiền vận và hậu vận.'}
            </p>
          </div>
        </div>
      </section>

      {/* FILTER BAR */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-border bg-card-soft/70 p-1">
          {(
            [
              { id: 'all', label: 'Toàn Cảnh 3 Thì', icon: Compass },
              { id: 'past', label: 'Quá Khứ · Nghiệm Lý', icon: History },
              { id: 'present', label: `Hiện Tại (${present.year})`, icon: Sun },
              { id: 'future', label: 'Vị Lai · 10 Năm & Hậu Vận', icon: TrendingUp },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setEraFilter(tab.id)}
              className={cn(
                'inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                eraFilter === tab.id
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:bg-card hover:text-foreground',
              )}
            >
              <tab.icon className="size-3.5" />
              {tab.label}
            </button>
          ))}
        </div>
        <span className="text-xs text-muted-foreground">
          Bấm vào bất kỳ năm nào bên dưới để xoay toàn bộ lá số sang đúng năm đó.
        </span>
      </div>

      {/* 3-ERA GRID */}
      <div
        className={cn(
          'grid grid-cols-1 gap-4',
          eraFilter === 'all' && 'xl:grid-cols-3',
        )}
      >
        {/* ERA 1: QUÁ KHỨ (NGHIỆM LÝ) */}
        {(eraFilter === 'all' || eraFilter === 'past') && (
          <article className="oriental-card flex flex-col gap-3.5 p-4">
            <div className="flex items-center justify-between border-b border-border/70 pb-2.5">
              <div className="flex items-center gap-2">
                <History className="size-4 text-gold-soft" />
                <h3 className="m-0 font-heading text-base font-bold text-foreground">
                  Quá Khứ (Nghiệm Lý)
                </h3>
              </div>
              <Badge variant="secondary" className="text-[11px]">
                {timeline.pastEras.recentYears.length} năm gần nhất
              </Badge>
            </div>

            <p className="m-0 text-xs leading-relaxed text-muted-foreground">
              {timeline.pastEras.summaryVi}
            </p>

            {/* Completed Đại Vận */}
            <div className="space-y-2">
              <div className="text-[11px] font-bold tracking-wider text-gold-soft uppercase">
                Các Đại Vận Đã Đi Qua
              </div>
              <div className="space-y-1.5">
                {timeline.pastEras.pastMajorPeriods.map((d) => (
                  <div
                    key={`${d.index}-${d.palaceKey}`}
                    className="rounded-lg border border-border bg-card-soft/60 p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-1 font-semibold text-foreground">
                      <span>
                        Cung {d.palaceName} ({d.stemBranch}) · {d.startAge}–{d.endAge} tuổi
                      </span>
                      <span className="rounded bg-accent px-1.5 py-0.5 text-[10px] text-gold-soft">
                        {d.score}đ
                      </span>
                    </div>
                    <p className="mt-1 mb-0 text-[11px] leading-snug text-muted-foreground">
                      {d.decadeClimateVi}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Standout Past Years to Verify */}
            {timeline.pastEras.standoutVerificationYears.length > 0 && (
              <div className="space-y-2">
                <div className="text-[11px] font-bold tracking-wider text-cinnabar-text uppercase">
                  Mốc Năm Hội Tụ Mạnh Để Đối Chiếu Thực Tế
                </div>
                <div className="space-y-2">
                  {timeline.pastEras.standoutVerificationYears.map((v) => (
                    <button
                      key={v.year}
                      type="button"
                      onClick={() => onSelectYear(v.year)}
                      className="w-full rounded-xl border border-border-gold/70 bg-card p-3 text-left text-xs transition-colors hover:border-primary hover:bg-accent/35"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <strong className="text-foreground">
                          Năm {v.year} ({v.yearPillarLabel} · {v.lunarAge} tuổi)
                        </strong>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
                          Xem lá số <ArrowRight className="size-3" />
                        </span>
                      </div>
                      <p className="mt-1 mb-1 text-[11px] leading-snug text-muted-foreground">
                        {v.verificationCueVi}
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {v.signals.map((sig) => (
                          <span
                            key={sig}
                            className="rounded bg-card-soft px-1.5 py-0.5 text-[10px] text-foreground/85"
                          >
                            {sig}
                          </span>
                        ))}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </article>
        )}

        {/* ERA 2: HIỆN TẠI */}
        {(eraFilter === 'all' || eraFilter === 'present') && (
          <article className="oriental-card-gold flex flex-col gap-3.5 p-4">
            <div className="flex items-center justify-between border-b border-border/70 pb-2.5">
              <div className="flex items-center gap-2">
                <Sun className="size-4 text-primary" />
                <h3 className="m-0 font-heading text-base font-bold text-foreground">
                  Hiện Tại · Năm {present.year}
                </h3>
              </div>
              <Badge className="bg-primary text-primary-foreground text-[11px]">
                {present.yearPoint.overallScore}/100 · {present.yearPoint.milestoneTag}
              </Badge>
            </div>

            <p className="m-0 text-xs leading-relaxed text-foreground">
              {present.focusSummaryVi}
            </p>

            {/* 4-Axis Progress Bars */}
            <div className="space-y-2 rounded-xl border border-border bg-card p-3">
              <div className="text-[11px] font-bold tracking-wider text-gold-soft uppercase">
                4 Trục Vận Trình Năm {present.year}
              </div>
              {(
                [
                  { label: 'Sự nghiệp', score: present.yearPoint.axisScores.career },
                  { label: 'Tài chính', score: present.yearPoint.axisScores.finance },
                  { label: 'Tình cảm', score: present.yearPoint.axisScores.love },
                  { label: 'Sức khỏe', score: present.yearPoint.axisScores.health },
                ] as const
              ).map((axis) => (
                <div key={axis.label} className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="font-medium text-foreground">{axis.label}</span>
                    <strong className="text-gold-soft">{axis.score}/100</strong>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-card-soft">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${axis.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Active Đại Vận & Month */}
            <div className="space-y-2 text-xs">
              {present.activeMajorPeriod && (
                <div className="rounded-xl border border-border-gold bg-accent/45 p-3">
                  <div className="text-[10px] font-bold tracking-wider text-gold-soft uppercase">
                    Đại Vận Đang Vận Hành
                  </div>
                  <div className="mt-1 font-semibold text-foreground">
                    Cung {present.activeMajorPeriod.palaceName} ({present.activeMajorPeriod.stemBranch}) ·{' '}
                    {present.activeMajorPeriod.startAge}–{present.activeMajorPeriod.endAge} tuổi
                  </div>
                  <p className="mt-1 mb-0 text-[11px] text-muted-foreground">
                    {present.activeMajorPeriod.summaryVi}
                  </p>
                </div>
              )}

              <div className="rounded-xl border border-border bg-card p-3">
                <div className="text-[10px] font-bold tracking-wider text-gold-soft uppercase">
                  Điểm Kích Hoạt Tháng {present.lunarMonth} Âm Lịch
                </div>
                <div className="mt-1 font-semibold text-foreground">
                  {present.lunarMonthPillarLabel} → Cung {present.lunarMonthPalaceName}
                </div>
                {present.yearPoint.topDoubleStars.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {present.yearPoint.topDoubleStars.map((ds) => (
                      <Badge key={ds} variant="secondary" className="text-[10px]">
                        {ds}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </article>
        )}

        {/* ERA 3: VỊ LAI (5–10 NĂM & HẬU VẬN) */}
        {(eraFilter === 'all' || eraFilter === 'future') && (
          <article className="oriental-card flex flex-col gap-3.5 p-4">
            <div className="flex items-center justify-between border-b border-border/70 pb-2.5">
              <div className="flex items-center gap-2">
                <TrendingUp className="size-4 text-primary" />
                <h3 className="m-0 font-heading text-base font-bold text-foreground">
                  Vị Lai (10 Năm &amp; Hậu Vận)
                </h3>
              </div>
              <Badge variant="outline" className="text-[11px]">
                {timeline.futureEras.upcomingYears[0]?.year}–
                {timeline.futureEras.upcomingYears[timeline.futureEras.upcomingYears.length - 1]?.year}
              </Badge>
            </div>

            <p className="m-0 text-xs leading-relaxed text-muted-foreground">
              {timeline.futureEras.summaryVi}
            </p>

            {/* Quick Clickable 10-Year Chips */}
            <div className="flex flex-wrap gap-1.5">
              {timeline.futureEras.upcomingYears.map((yr) => (
                <button
                  key={yr.year}
                  type="button"
                  onClick={() => onSelectYear(yr.year)}
                  title={`${yr.year} (${yr.yearPillarLabel}) — ${yr.overallScore}/100 · ${yr.milestoneTag}`}
                  className={cn(
                    'min-h-[34px] rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors',
                    yr.overallScore >= 70
                      ? 'border-gold bg-accent/60 text-foreground hover:border-primary'
                      : yr.overallScore <= 54
                        ? 'border-cinnabar/45 bg-cinnabar-soft/50 text-cinnabar-text hover:border-cinnabar'
                        : 'border-border bg-card text-foreground hover:border-gold',
                  )}
                >
                  {yr.year} · {yr.overallScore}đ
                </button>
              ))}
            </div>

            {/* Top Opportunity & Caution Years */}
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-gold-soft uppercase">
                <Sparkles className="size-3.5" />
                Năm Cơ Hội / Đột Phá Nổi Bật
              </div>
              {timeline.futureEras.topOpportunityYears.slice(0, 2).map((op) => (
                <div
                  key={op.year}
                  className="rounded-xl border border-gold/60 bg-accent/35 p-2.5"
                >
                  <div className="flex items-center justify-between gap-1">
                    <strong className="text-foreground">
                      {op.year} ({op.yearPillarLabel} · {op.overallScore}/100)
                    </strong>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 px-2 text-[11px] text-primary"
                      onClick={() => onSelectYear(op.year)}
                    >
                      Mở năm →
                    </Button>
                  </div>
                  <p className="mt-1 mb-0 text-[11px] leading-snug text-muted-foreground">
                    {op.guidanceVi}
                  </p>
                </div>
              ))}

              <div className="flex items-center gap-1.5 pt-1 text-[11px] font-bold tracking-wider text-cinnabar-text uppercase">
                <ShieldAlert className="size-3.5" />
                Năm Cần Giữ Nhịp Phòng Thủ
              </div>
              {timeline.futureEras.topCautionYears.slice(0, 2).map((ca) => (
                <div
                  key={ca.year}
                  className="rounded-xl border border-cinnabar/40 bg-cinnabar-soft/35 p-2.5"
                >
                  <div className="flex items-center justify-between gap-1">
                    <strong className="text-foreground">
                      {ca.year} ({ca.yearPillarLabel} · {ca.overallScore}/100)
                    </strong>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 px-2 text-[11px] text-cinnabar-text"
                      onClick={() => onSelectYear(ca.year)}
                    >
                      Kiểm tra →
                    </Button>
                  </div>
                  <p className="mt-1 mb-0 text-[11px] leading-snug text-muted-foreground">
                    {ca.guidanceVi}
                  </p>
                </div>
              ))}
            </div>

            {/* Next Major Period & Late-Life Outlook */}
            <div className="space-y-2 border-t border-border/70 pt-2.5 text-xs">
              {timeline.futureEras.nextMajorPeriod && (
                <div className="rounded-xl border border-border bg-card-soft/70 p-2.5">
                  <div className="text-[10px] font-bold tracking-wider text-gold-soft uppercase">
                    Đại Vận Kế Tiếp ({timeline.futureEras.nextMajorPeriod.transitionYear})
                  </div>
                  <p className="mt-1 mb-0 text-[11px] leading-snug text-muted-foreground">
                    {timeline.futureEras.nextMajorPeriod.outlookVi}
                  </p>
                </div>
              )}

              <div className="rounded-xl border border-border-gold bg-card p-2.5">
                <div className="text-[10px] font-bold tracking-wider text-primary uppercase">
                  Hậu Vận Dài Hạn ({timeline.futureEras.lateLifeOutlook.trajectoryLabel})
                </div>
                <p className="mt-1 mb-0 text-[11px] leading-snug text-muted-foreground">
                  {timeline.futureEras.lateLifeOutlook.summaryVi}
                </p>
              </div>
            </div>
          </article>
        )}
      </div>
    </div>
  );
};

export default ThreeEraTimelineView;

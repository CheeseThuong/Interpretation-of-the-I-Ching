import React, { memo, useMemo } from 'react';
import {
  AlertTriangle,
  Calendar,
  HeartCrack,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { RoyalCornerFiligree } from '@/components/ui/RoyalWatermarks';
import {
  evaluateSevereRisks,
  RISK_CATEGORY_LABELS_VI,
  RISK_LEVEL_LABELS_VI,
  type PalaceKey,
  type SevereRiskCategory,
  type ZiWeiChart,
} from '@/lib/ziwei';
import { cn } from '@/lib/utils';

interface SevereRiskAlertCardProps {
  chart: ZiWeiChart;
  onSelectPalace?: (palaceKey: PalaceKey) => void;
  onSelectYear?: (year: number) => void;
  compact?: boolean;
}

const CATEGORY_META: Record<
  SevereRiskCategory,
  { shortLabel: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  life_safety_hazard: {
    shortLabel: 'An toàn – Sức khỏe',
    Icon: ShieldAlert,
  },
  financial_ruin_risk: {
    shortLabel: 'Tài chính – Mất trắng',
    Icon: Wallet,
  },
  legal_scandal_risk: {
    shortLabel: 'Pháp lý – Kiện tụng',
    Icon: Scale,
  },
  relationship_breakdown_risk: {
    shortLabel: 'Gia đạo – Hôn nhân',
    Icon: HeartCrack,
  },
};

const SevereRiskAlertCardInner: React.FC<SevereRiskAlertCardProps> = ({
  chart,
  onSelectPalace,
  onSelectYear,
  compact = false,
}) => {
  const report = useMemo(
    () =>
      evaluateSevereRisks(chart, {
        targetYear: chart.annualLayer.targetYear,
        scanStartYear: Math.max(chart.lunarDate.year, chart.annualLayer.targetYear - 3),
        scanEndYear: Math.min(2099, chart.annualLayer.targetYear + 10),
      }),
    [chart],
  );

  const isCritical = report.overallRiskLevel === 'critical';
  const isHigh = report.overallRiskLevel === 'high';
  const hasAnyAlert =
    report.severePalaces.length > 0 ||
    report.criticalYears.length > 0 ||
    report.dangerousDecades.length > 0;

  if (!hasAnyAlert) {
    return (
      <section
        aria-label="Kiểm định hung cách và vận hạn nguy hiểm"
        className="relative overflow-hidden rounded-xl border border-border-gold/70 bg-card p-3.5 text-xs"
      >
        <RoyalCornerFiligree position="top-right" className="size-16" />
        <div className="relative z-[1] flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-gold-soft" aria-hidden="true" />
          <div className="space-y-1">
            <div className="font-semibold text-foreground">
              Kiểm định Hung Cách &amp; Vận Hạn Nguy Hiểm: Chưa phát hiện cảnh báo đỏ
            </div>
            <p className="m-0 text-[11px] leading-relaxed text-muted-foreground">
              {report.executiveWarningVi}
            </p>
          </div>
        </div>
      </section>
    );
  }

  // Group natal findings across the 4 clear risk categories
  const groupedFindings = (
    [
      'life_safety_hazard',
      'financial_ruin_risk',
      'legal_scandal_risk',
      'relationship_breakdown_risk',
    ] as SevereRiskCategory[]
  )
    .map((cat) => {
      const items = report.severePalaces.flatMap((sp) =>
        sp.findings
          .filter((f) => f.category === cat)
          .map((finding) => ({ palace: sp, finding })),
      );
      return { category: cat, items };
    })
    .filter((g) => g.items.length > 0);

  return (
    <section
      aria-label="Cảnh báo hung cách và vận hạn nguy hiểm"
      className={cn(
        'relative overflow-hidden rounded-2xl border-2 p-4 text-xs shadow-xs sm:p-5',
        isCritical
          ? 'border-red-800/75 bg-red-950/[0.04] dark:border-red-500/60 dark:bg-red-950/25'
          : isHigh
            ? 'border-cinnabar/60 bg-cinnabar-soft/35 dark:border-cinnabar/55 dark:bg-cinnabar-soft/20'
            : 'border-border-gold bg-card',
      )}
    >
      <RoyalCornerFiligree position="top-right" />
      <RoyalCornerFiligree position="bottom-left" />
      {/* Header */}
      <div className="relative z-[1] flex flex-wrap items-start justify-between gap-2.5 border-b border-cinnabar/25 pb-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-cinnabar-text uppercase">
            <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
            Cảnh Báo Hung Cách &amp; Vận Hạn Nguy Hiểm
          </div>
          <h3 className="m-0 font-heading text-base font-bold text-foreground sm:text-lg">
            {isCritical
              ? 'Phát hiện Đại Hung Cách / Hung Hạn Nặng Cần Phòng Thủ Nghiêm Ngặt'
              : 'Ghi nhận Trục Rủi Ro Cao & Các Mốc Hạn Cần Co Cụm Bảo Toàn'}
          </h3>
        </div>
        <Badge
          variant="outline"
          className={cn(
            'px-2.5 py-0.5 text-[11px] font-bold',
            isCritical
              ? 'border-red-800/80 bg-red-950/15 text-red-900 dark:border-red-400/60 dark:bg-red-950/60 dark:text-red-200'
              : 'border-cinnabar/60 bg-cinnabar-soft text-cinnabar-text',
          )}
        >
          {RISK_LEVEL_LABELS_VI[report.overallRiskLevel]}
        </Badge>
      </div>

      {/* Candid Executive Warning */}
      <p className="mt-3 mb-0 rounded-lg border border-cinnabar/30 bg-card/85 px-3 py-2.5 leading-relaxed text-foreground">
        {report.executiveWarningVi}
      </p>

      {/* Part 1: Natal Severe Formations grouped by Category */}
      {groupedFindings.length > 0 && (
        <div className="mt-4 space-y-2.5">
          <div className="text-[11px] font-bold tracking-wider text-cinnabar-text uppercase">
            Hung Cách Bản Mệnh Theo Nhóm Rủi Ro ({report.severePalaces.length} cung chịu sát khí nặng)
          </div>
          <div className={cn('grid grid-cols-1 gap-2.5', !compact && 'lg:grid-cols-2')}>
            {groupedFindings.map(({ category, items }) => {
              const meta = CATEGORY_META[category];
              const Icon = meta.Icon;
              return (
                <div
                  key={category}
                  className="rounded-xl border border-cinnabar/35 bg-card p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-bold text-cinnabar-text">
                      <Icon className="size-3.5 shrink-0" />
                      {meta.shortLabel}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {RISK_CATEGORY_LABELS_VI[category]}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {items.slice(0, compact ? 2 : 3).map(({ palace, finding }, idx) => (
                      <div
                        key={`${palace.palaceKey}-${idx}`}
                        className="rounded-lg border border-border/80 bg-card-soft/50 p-2.5 space-y-1"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          {onSelectPalace ? (
                            <button
                              type="button"
                              onClick={() => onSelectPalace(palace.palaceKey)}
                              className="font-bold text-foreground underline decoration-cinnabar/60 underline-offset-2 hover:text-cinnabar-text"
                            >
                              Cung {palace.palaceName} ({palace.stemBranch})
                            </button>
                          ) : (
                            <span className="font-bold text-foreground">
                              Cung {palace.palaceName} ({palace.stemBranch})
                            </span>
                          )}
                          <span
                            className={cn(
                              'rounded px-1.5 py-0.5 text-[10px] font-bold',
                              palace.unmitigatedDanger
                                ? 'bg-red-900/15 text-red-900 dark:bg-red-500/20 dark:text-red-200'
                                : 'bg-accent text-gold-soft',
                            )}
                          >
                            {palace.unmitigatedDanger
                              ? 'Thiếu cứu giải mạnh'
                              : `Hung trung hữu cứu (${palace.mitigationScore}đ)`}
                          </span>
                        </div>
                        <p className="m-0 text-[11px] leading-relaxed text-foreground/95">
                          {finding.detailVi}
                        </p>
                        <p className="m-0 text-[11px] leading-relaxed text-muted-foreground">
                          <strong className="text-foreground">Phòng thủ bắt buộc:</strong>{' '}
                          {finding.defensiveProtocolVi}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Part 2: Red Critical Years & Dangerous Decades */}
      {(report.criticalYears.length > 0 || report.dangerousDecades.length > 0) && (
        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
          {report.criticalYears.length > 0 && (
            <div className="rounded-xl border border-red-800/40 bg-card p-3 space-y-2">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-red-900 dark:text-red-300 uppercase">
                <Calendar className="size-3.5" aria-hidden="true" />
                Mốc Năm Đỏ Cần Co Cụm Phòng Thủ (Quá khứ · Hiện tại · 10 năm tới)
              </div>
              <div className="space-y-1.5">
                {report.criticalYears.slice(0, compact ? 4 : 6).map((ry) => (
                  <div
                    key={ry.year}
                    className="rounded-lg border border-cinnabar/30 bg-cinnabar-soft/20 p-2 space-y-0.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      {onSelectYear ? (
                        <button
                          type="button"
                          onClick={() => onSelectYear(ry.year)}
                          className="font-bold text-foreground underline decoration-cinnabar/60 underline-offset-2 hover:text-cinnabar-text"
                        >
                          Năm {ry.year} ({ry.yearPillarLabel} · {ry.lunarAge} tuổi âm)
                        </button>
                      ) : (
                        <span className="font-bold text-foreground">
                          Năm {ry.year} ({ry.yearPillarLabel} · {ry.lunarAge} tuổi âm)
                        </span>
                      )}
                      <span
                        className={cn(
                          'rounded px-1.5 py-0.5 text-[10px] font-bold',
                          ry.riskLevel === 'critical'
                            ? 'bg-red-900/20 text-red-900 dark:bg-red-500/25 dark:text-red-200'
                            : 'bg-cinnabar-soft text-cinnabar-text',
                        )}
                      >
                        {ry.riskLevel === 'critical' ? 'Cảnh báo đỏ' : 'Cảnh báo cao'} ({ry.dangerScore}đ)
                      </span>
                    </div>
                    <p className="m-0 text-[11px] leading-snug text-foreground/90">
                      {[...ry.triggeredFormations, ...ry.convergedDoubleMalefics]
                        .slice(0, 3)
                        .join(' · ') || ry.warningHeadlineVi}
                    </p>
                    <p className="m-0 text-[10.5px] leading-snug text-muted-foreground">
                      <strong className="text-foreground">Ứng phó:</strong> {ry.defensiveDirectiveVi}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {report.dangerousDecades.length > 0 && (
            <div className="rounded-xl border border-cinnabar/40 bg-card p-3 space-y-2">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-cinnabar-text uppercase">
                <ShieldAlert className="size-3.5" aria-hidden="true" />
                Đại Vận 10 Năm Chịu Sát Khí Nặng
              </div>
              <div className="space-y-1.5">
                {report.dangerousDecades.slice(0, 4).map((dd) => (
                  <div
                    key={`${dd.palaceKey}-${dd.startAge}`}
                    className="rounded-lg border border-border bg-card-soft/50 p-2 space-y-0.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      {onSelectPalace ? (
                        <button
                          type="button"
                          onClick={() => onSelectPalace(dd.palaceKey)}
                          className="font-bold text-foreground underline decoration-cinnabar/60 underline-offset-2 hover:text-cinnabar-text"
                        >
                          Đại Vận {dd.startAge}–{dd.endAge} tuổi ({dd.startYear}–{dd.endYear}) · Cung {dd.palaceName}
                        </button>
                      ) : (
                        <span className="font-bold text-foreground">
                          Đại Vận {dd.startAge}–{dd.endAge} tuổi ({dd.startYear}–{dd.endYear}) · Cung {dd.palaceName}
                        </span>
                      )}
                      <span className="rounded bg-cinnabar-soft px-1.5 py-0.5 text-[10px] font-bold text-cinnabar-text">
                        {RISK_LEVEL_LABELS_VI[dd.riskLevel]}
                      </span>
                    </div>
                    <p className="m-0 text-[11px] leading-snug text-muted-foreground">{dd.summaryVi}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <p className="mt-3 mb-0 text-[10.5px] italic text-muted-foreground">
        Nhận diện sớm các tổ hợp hung cách và mốc hạn nặng giúp chủ động phòng ngừa, bảo toàn vốn và đặt an toàn sức khỏe – tính mạng lên hàng đầu; các nhận định theo Tử Vi không mang tính định mệnh tuyệt đối và không thay thế tư vấn y khoa hay pháp lý chuyên môn.
      </p>
    </section>
  );
};

export const SevereRiskAlertCard = memo(SevereRiskAlertCardInner);
SevereRiskAlertCard.displayName = 'SevereRiskAlertCard';


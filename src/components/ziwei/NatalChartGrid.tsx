import React, { useMemo } from 'react';
import { Badge } from '@/components/ui/badge';
import type { PalaceData, PalaceKey, ZiWeiChart } from '@/lib/ziwei';
import { cn } from '@/lib/utils';

/**
 * Traditional 4×4 ZiWei Grid Coordinates (row 0..3, col 0..3) for each Earthly Branch (0=Tý .. 11=Hợi):
 * Row 0: Tỵ(5)  Ngọ(6)  Mùi(7)  Thân(8)
 * Row 1: Thìn(4) [Center 2×2]   Dậu(9)
 * Row 2: Mão(3)  [Center 2×2]   Tuất(10)
 * Row 3: Dần(2)  Sửu(1)  Tý(0)  Hợi(11)
 */
const BRANCH_GRID_POS: Record<number, { row: number; col: number }> = {
  5: { row: 0, col: 0 },
  6: { row: 0, col: 1 },
  7: { row: 0, col: 2 },
  8: { row: 0, col: 3 },
  4: { row: 1, col: 0 },
  9: { row: 1, col: 3 },
  3: { row: 2, col: 0 },
  10: { row: 2, col: 3 },
  2: { row: 3, col: 0 },
  1: { row: 3, col: 1 },
  0: { row: 3, col: 2 },
  11: { row: 3, col: 3 },
};

/** Center point in SVG viewBox (0..400 × 0..400) for relationship link drawing. */
function getBranchSvgCenter(branchIdx: number): { x: number; y: number } {
  const pos = BRANCH_GRID_POS[branchIdx];
  return { x: pos.col * 100 + 50, y: pos.row * 100 + 50 };
}

export interface ChartDisplayOptions {
  showLinks: boolean;
  showMinorStars: boolean;
  showSixHarmony: boolean;
  showFlanking: boolean;
  showAnnualLayer: boolean;
}

interface NatalChartGridProps {
  chart: ZiWeiChart;
  selectedPalaceKey: PalaceKey;
  onSelectPalace: (key: PalaceKey) => void;
  options: ChartDisplayOptions;
}

export const NatalChartGrid: React.FC<NatalChartGridProps> = ({
  chart,
  selectedPalaceKey,
  onSelectPalace,
  options,
}) => {
  const byBranch = useMemo(
    () => new Map<number, PalaceData>(chart.palaces.map((p) => [p.branchIdx, p])),
    [chart.palaces],
  );
  const selected = useMemo(
    () => chart.palaces.find((p) => p.palaceKey === selectedPalaceKey) ?? chart.palaces[0],
    [chart.palaces, selectedPalaceKey],
  );

  const trineSet = new Set(selected.trineBranchIndices);
  const oppBranch = selected.oppositeBranchIndex;
  const sixBranch = selected.sixHarmonyBranchIndex;
  const flankSet = new Set(selected.flankingBranchIndices);

  const renderPalaceCell = (branchIdx: number) => {
    const p = byBranch.get(branchIdx);
    if (!p) return null;

    const isSelected = p.palaceKey === selected.palaceKey;
    const isTrine = trineSet.has(branchIdx);
    const isOpp = branchIdx === oppBranch;
    const isSix = options.showSixHarmony && branchIdx === sixBranch;
    const isFlank = options.showFlanking && flankSet.has(branchIdx);
    const isLuuThaiTue =
      options.showAnnualLayer && chart.annualLayer.luuThaiTueBranchIdx === branchIdx;

    const majors = p.stars.filter((s) => s.category === 'chinh_tinh');
    const cats = p.stars.filter((s) => s.category === 'luc_cat' || s.category === 'loc_ma');
    const sats = p.stars.filter((s) => s.category === 'luc_sat');
    const trangSinh = p.stars.find((s) => s.category === 'trang_sinh');

    return (
      <button
        key={branchIdx}
        type="button"
        onClick={() => onSelectPalace(p.palaceKey)}
        aria-pressed={isSelected}
        aria-label={`Cung ${p.palaceName} tại ${p.branch}`}
        className={cn(
          'relative flex min-h-[164px] flex-col justify-between rounded-xl border p-2.5 text-left transition-all',
          'bg-card hover:border-gold focus-visible:ring-2 focus-visible:ring-jade',
          isSelected && 'z-10 border-2 border-jade bg-jade-soft/45 shadow-md',
          !isSelected && isTrine && 'border-gold bg-accent/45',
          !isSelected && isOpp && 'border-cinnabar/60 bg-cinnabar-soft/45',
          !isSelected && isSix && 'border-dashed border-jade/60',
          !isSelected && isFlank && 'border-dotted border-gold/70',
        )}
      >
        {/* Top Row: Palace Name + Stem/Branch + Major Period Age */}
        <div className="flex items-start justify-between gap-1 border-b border-border/70 pb-1">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1">
              <span className="font-heading text-xs font-bold text-foreground uppercase">
                {p.palaceName}
              </span>
              {p.isThan && (
                <span className="rounded bg-cinnabar px-1 py-0.5 text-[0.6rem] font-bold text-white">
                  THÂN
                </span>
              )}
              {isTrine && !isSelected && (
                <span className="rounded bg-gold/25 px-1 text-[0.58rem] font-bold text-gold-soft">
                  Tam hợp
                </span>
              )}
              {isOpp && !isSelected && (
                <span className="rounded bg-cinnabar-soft px-1 text-[0.58rem] font-bold text-cinnabar-text">
                  Xung chiếu
                </span>
              )}
            </div>
            <div className="text-[0.65rem] text-muted-foreground">
              {p.stem} {p.branch} · {p.element}
            </div>
          </div>
          <span className="shrink-0 rounded bg-card-soft px-1.5 py-0.5 text-[0.65rem] font-semibold text-foreground">
            {p.majorPeriodStartAge}–{p.majorPeriodEndAge}
          </span>
        </div>

        {/* Middle: 14 Major Stars + Minor Stars (Accessible grouping, not color-only) */}
        <div className="my-1.5 flex-1 space-y-1">
          {majors.length > 0 ? (
            <div className="space-y-0.5">
              {majors.map((s) => (
                <div key={s.id} className="flex flex-wrap items-center gap-1 leading-tight">
                  <span className="text-[0.78rem] font-bold text-foreground">{s.name}</span>
                  {s.brightness && (
                    <span className="rounded border border-border px-1 text-[0.58rem] font-bold text-gold-soft">
                      {s.brightness}
                    </span>
                  )}
                  {s.transformations
                    .filter((t) => t.layer === 'natal' || options.showAnnualLayer)
                    .map((t) => (
                      <span
                        key={`${t.layer}-${t.type}`}
                        className={cn(
                          'rounded px-1 text-[0.58rem] font-bold',
                          t.type === 'Hóa Kỵ'
                            ? 'bg-cinnabar text-white'
                            : t.layer === 'annual'
                              ? 'border border-jade bg-jade-soft text-foreground'
                              : 'bg-primary text-primary-foreground',
                        )}
                      >
                        {t.layer === 'annual' ? `L.${t.type.replace('Hóa ', '')}` : t.type.replace('Hóa ', '')}
                      </span>
                    ))}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-[0.7rem] italic text-muted-foreground">Vô Chính Diệu</div>
          )}

          {options.showMinorStars && (
            <div className="grid grid-cols-2 gap-x-1.5 gap-y-0.5 pt-0.5 text-[0.66rem] leading-snug">
              <div className="space-y-0.5">
                {cats.map((s) => (
                  <div key={s.id} className="truncate font-medium text-jade">
                    +{s.name}
                    {s.transformations
                      .filter((t) => t.layer === 'natal' || options.showAnnualLayer)
                      .map((t) => ` [${t.type.replace('Hóa ', '')}]`)
                      .join('')}
                  </div>
                ))}
              </div>
              <div className="space-y-0.5">
                {sats.map((s) => (
                  <div key={s.id} className="truncate font-medium text-cinnabar-text">
                    ▲{s.name}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bottom: Tuần / Triệt / Tràng Sinh / Lưu Thái Tuế */}
        <div className="flex flex-wrap items-center justify-between gap-1 border-t border-border/60 pt-1 text-[0.62rem]">
          <div className="flex flex-wrap gap-1">
            {p.hasTuan && (
              <span className="rounded bg-foreground px-1 py-0.5 font-bold text-background">TUẦN</span>
            )}
            {p.hasTriet && (
              <span className="rounded bg-cinnabar px-1 py-0.5 font-bold text-white">TRIỆT</span>
            )}
            {isLuuThaiTue && (
              <span className="rounded border border-gold bg-accent px-1 py-0.5 font-bold text-gold-soft">
                L.Thái Tuế
              </span>
            )}
          </div>
          {trangSinh && <span className="text-muted-foreground">{trangSinh.name}</span>}
        </div>
      </button>
    );
  };

  // SVG lines coordinates
  const selPt = getBranchSvgCenter(selected.branchIdx);
  const trinePts = selected.trineBranchIndices.map(getBranchSvgCenter);
  const oppPt = getBranchSvgCenter(selected.oppositeBranchIndex);
  const sixPt = getBranchSvgCenter(selected.sixHarmonyBranchIndex);

  return (
    <div className="relative">
      {/* Desktop 4×4 Traditional Ring Grid */}
      <div className="relative grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {/* Row 0: Tỵ(5), Ngọ(6), Mùi(7), Thân(8) */}
        {renderPalaceCell(5)}
        {renderPalaceCell(6)}
        {renderPalaceCell(7)}
        {renderPalaceCell(8)}

        {/* Row 1 Left: Thìn(4) */}
        {renderPalaceCell(4)}

        {/* Center 2×2: Thiên Bàn / Thông tin Mệnh Chủ */}
        <div className="oriental-card-gold col-span-1 flex flex-col justify-between p-4 sm:col-span-2 lg:col-span-2 lg:row-span-2">
          <div>
            <div className="flex items-start justify-between gap-2 border-b border-border pb-2.5">
              <div>
                <p className="m-0 text-[0.68rem] font-bold tracking-[0.18em] text-gold-soft uppercase">
                  Thiên Bàn · {chart.ruleProfile.name}
                </p>
                <h2 className="mt-0.5 mb-0 font-heading text-xl font-bold text-foreground">
                  {chart.input.fullName || 'Lá Số Tử Vi'}
                </h2>
              </div>
              <span className="seal-stamp size-9 text-base">紫</span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
              <div>
                <span className="text-muted-foreground">Âm Dương:</span>{' '}
                <strong className="text-foreground">{chart.yinYangGender}</strong>
              </div>
              <div>
                <span className="text-muted-foreground">Bản Mệnh:</span>{' '}
                <strong className="text-foreground">{chart.banMenh.name}</strong>
              </div>
              <div>
                <span className="text-muted-foreground">Dương lịch:</span>{' '}
                <strong>
                  {chart.solarDate.day}/{chart.solarDate.month}/{chart.solarDate.year}
                </strong>
              </div>
              <div>
                <span className="text-muted-foreground">Ngũ Hành Cục:</span>{' '}
                <strong className="text-jade">{chart.cuc.name}</strong>
              </div>
              <div>
                <span className="text-muted-foreground">Âm lịch:</span>{' '}
                <strong>
                  {chart.lunarDate.day}/{chart.lunarDate.month}
                  {chart.lunarDate.isLeap ? ' (N)' : ''}/{chart.lunarDate.year}
                </strong>
              </div>
              <div>
                <span className="text-muted-foreground">Thân cư:</span>{' '}
                <strong>{chart.thanCuPalaceName}</strong>
              </div>
              <div>
                <span className="text-muted-foreground">Giờ sinh:</span>{' '}
                <strong>
                  {String(chart.input.hour).padStart(2, '0')}:{String(chart.input.minute).padStart(2, '0')} (
                  {chart.pillars.hour.branch})
                </strong>
              </div>
              <div>
                <span className="text-muted-foreground">Mệnh / Thân Chủ:</span>{' '}
                <strong>
                  {chart.menhChu} / {chart.thanChu}
                </strong>
              </div>
            </div>

            <p className="mt-2.5 mb-0 rounded-lg border border-border bg-card-soft/60 px-2.5 py-1.5 text-[0.72rem] text-muted-foreground">
              {chart.menhCucRelation}
            </p>
          </div>

          <div className="mt-3 space-y-2 border-t border-border pt-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span>
                Năm luận giải: <strong>{chart.annualLayer.targetYear}</strong> ({chart.annualLayer.yearPillar.label} ·{' '}
                {chart.annualLayer.lunarAge} tuổi âm)
              </span>
              {chart.annualLayer.activeMajorPeriod && (
                <Badge variant="outline" className="text-[0.68rem]">
                  ĐH: {chart.annualLayer.activeMajorPeriod.palaceName} (
                  {chart.annualLayer.activeMajorPeriod.startAge}–{chart.annualLayer.activeMajorPeriod.endAge})
                </Badge>
              )}
            </div>
            <div className="flex flex-wrap gap-1">
              {chart.patterns.slice(0, 3).map((pat) => (
                <Badge key={pat.patternId} variant="secondary" className="text-[0.66rem]">
                  {pat.name}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        {/* Row 1 Right: Dậu(9) */}
        {renderPalaceCell(9)}

        {/* Row 2 Left: Mão(3), Row 2 Right: Tuất(10) */}
        {renderPalaceCell(3)}
        {renderPalaceCell(10)}

        {/* Row 3: Dần(2), Sửu(1), Tý(0), Hợi(11) */}
        {renderPalaceCell(2)}
        {renderPalaceCell(1)}
        {renderPalaceCell(0)}
        {renderPalaceCell(11)}

        {/* SVG Relationship Overlay (Desktop 4×4 only) */}
        {options.showLinks && (
          <svg
            viewBox="0 0 400 400"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
          >
            {/* Tam hợp triangle */}
            <polygon
              points={`${selPt.x},${selPt.y} ${trinePts[0].x},${trinePts[0].y} ${trinePts[1].x},${trinePts[1].y}`}
              fill="rgba(161, 133, 77, 0.06)"
              stroke="var(--gold)"
              strokeWidth="1.2"
              strokeDasharray="4 3"
            />
            {/* Xung chiếu line */}
            <line
              x1={selPt.x}
              y1={selPt.y}
              x2={oppPt.x}
              y2={oppPt.y}
              stroke="var(--cinnabar)"
              strokeWidth="1.35"
              strokeOpacity="0.65"
            />
            {/* Optional Nhị hợp line */}
            {options.showSixHarmony && (
              <line
                x1={selPt.x}
                y1={selPt.y}
                x2={sixPt.x}
                y2={sixPt.y}
                stroke="var(--jade)"
                strokeWidth="1.15"
                strokeDasharray="2 3"
              />
            )}
          </svg>
        )}
      </div>
    </div>
  );
};


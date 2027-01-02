import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  List,
  Maximize2,
  Minimize2,
  RotateCcw,
  Scale,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  computeFoundationProfile,
  computeLunarMonthPillar,
  computeTuanTrietAnalysis,
  scoreAllPalaces,
  scoreOverallChart,
  type PalaceData,
  type PalaceKey,
  type PalaceScoreResult,
  type PalaceTuanTrietDetail,
  type PlacedStar,
  type StarTransformationTag,
  type ZiWeiChart,
} from '@/lib/ziwei';
import { exportZiWeiChartPng } from '@/utils/export/exportZiWeiPng';
import {
  RoyalCornerFiligree,
  ThienBanMandalaWatermark,
  TuongVanCornerWatermark,
} from '@/components/ui/RoyalWatermarks';
import { FlyingStarLegendBar } from './FlyingStarOverlay';
import {
  ChartAspectLegendBar,
  ChartAspectOverlay,
  findLinkedAspectStars,
} from './ChartAspectOverlay';
import { cn } from '@/lib/utils';

const ELEMENT_TOKEN_COLOR: Record<string, string> = {
  Kim: 'var(--el-kim)',
  Mộc: 'var(--el-moc)',
  Thủy: 'var(--el-thuy)',
  Hỏa: 'var(--el-hoa)',
  Thổ: 'var(--el-tho)',
};

const PALACE_SHORT_NAME: Record<PalaceKey, string> = {
  menh: 'Mệnh',
  phu_mau: 'Phụ',
  phuc_duc: 'Phúc',
  dien_trach: 'Điền',
  quan_loc: 'Quan',
  no_boc: 'Nô',
  thien_di: 'Di',
  tat_ach: 'Tật',
  tai_bach: 'Tài',
  tu_tuc: 'Tử',
  phu_the: 'Phu',
  huynh_de: 'Huynh',
};

export function abbreviatePalaceKey(key: PalaceKey): string {
  return PALACE_SHORT_NAME[key] ?? key;
}

/**
 * Formats the Mệnh – Cục relation string without repeating the leading status label
 * (fixes `"Mệnh khắc Cục: Mệnh khắc Cục (Kim khắc Mộc): ..."` across all 5 states).
 */
export function formatMenhCucDisplayText(label: string, relation: string): string {
  const cleanRel = relation.trim();
  const cleanLabel = label.trim();
  if (!cleanRel) return cleanLabel;
  if (!cleanLabel) return cleanRel;
  const normRel = cleanRel.toLowerCase();
  const normLabel = cleanLabel.toLowerCase();
  if (normRel.startsWith(normLabel)) {
    return cleanRel;
  }
  if (normLabel.includes('đồng hành') && normRel.startsWith('mệnh cục đồng hành')) {
    return cleanRel;
  }
  return `${cleanLabel}: ${cleanRel}`;
}

function starRank(s: PlacedStar): number {
  if (s.category === 'luc_cat' || s.category === 'luc_sat') return 0;
  if (s.category === 'loc_ma' || s.category === 'tu_hoa') return 1;
  if (s.category === 'thai_tue') return 3;
  if (s.category === 'bac_si') return 4;
  return 2;
}

/**
 * Pure palace star partitioner used by `PalaceCell` & Mobile Sheet.
 * Eliminates duplicate standalone Tứ Hóa rows (`Hóa Lộc / Hóa Quyền / Hóa Khoa / Hóa Kỵ`)
 * whenever that exact natal transformation is already rendered as a unified pill badge
 * directly alongside its host Chính tinh or Phụ tinh in the same palace.
 */
export function partitionPalaceStarsForDisplay(palace: PalaceData): {
  majors: PlacedStar[];
  trangSinh: PlacedStar | undefined;
  leftGoodStars: PlacedStar[];
  rightBadStars: PlacedStar[];
} {
  const majors = palace.stars.filter((s) => s.category === 'chinh_tinh');
  const trangSinh = palace.stars.find((s) => s.category === 'trang_sinh');

  const coveredNatalTuHoa = new Set<string>();
  for (const s of palace.stars) {
    if (s.category === 'tu_hoa') continue;
    for (const tr of s.transformations) {
      if (tr.layer === 'natal') {
        coveredNatalTuHoa.add(tr.type);
      }
    }
    if (s.tuHoa) {
      coveredNatalTuHoa.add(s.tuHoa);
    }
  }

  const minorPool = palace.stars.filter(
    (s) =>
      s.category !== 'chinh_tinh' &&
      s.category !== 'trang_sinh' &&
      !(s.category === 'tu_hoa' && coveredNatalTuHoa.has(s.name)),
  );

  const leftGoodStars = minorPool
    .filter((s) => (s.nature ?? 'cat') === 'cat')
    .sort((a, b) => starRank(a) - starRank(b));
  const rightBadStars = minorPool
    .filter((s) => s.nature === 'hung')
    .sort((a, b) => starRank(a) - starRank(b));

  return { majors, trangSinh, leftGoodStars, rightBadStars };
}

function formatTransformationPillLabel(t: StarTransformationTag): string {
  const short = t.type.replace('Hóa ', '');
  if (t.layer === 'major_period') return `ĐH.${short}`;
  if (t.layer === 'annual') return `L.${short}`;
  return `H.${short}`;
}

function renderUnifiedTransformationPills(
  transformations: StarTransformationTag[],
  opts: { showTuHoaBadges: boolean; showMajorPeriodLayer: boolean; showAnnualLayer: boolean },
) {
  if (!opts.showTuHoaBadges || transformations.length === 0) return null;

  const visible = transformations.filter((t) => {
    if (t.layer === 'natal') return true;
    if (t.layer === 'major_period') return opts.showMajorPeriodLayer || opts.showAnnualLayer;
    if (t.layer === 'annual') return opts.showAnnualLayer;
    return false;
  });

  if (visible.length === 0) return null;

  return visible.map((t) => {
    const label = formatTransformationPillLabel(t);
    const layerTitle =
      t.layer === 'natal'
        ? `${t.type} bản mệnh (Can ${t.sourceStem})`
        : t.layer === 'major_period'
          ? `Đại Hạn ${t.type} (Can ${t.sourceStem})`
          : `Lưu Niên ${t.type} (Can ${t.sourceStem})`;

    const semanticTone =
      t.type === 'Hóa Lộc'
        ? t.layer === 'natal'
          ? 'bg-emerald-700/15 text-emerald-800 dark:bg-emerald-400/20 dark:text-emerald-300 border border-emerald-700/35'
          : t.layer === 'major_period'
            ? 'border border-dashed border-emerald-700/55 bg-emerald-700/10 text-emerald-800 dark:text-emerald-300'
            : 'border border-emerald-600/70 bg-emerald-600/15 text-emerald-800 dark:text-emerald-200'
        : t.type === 'Hóa Quyền'
          ? t.layer === 'natal'
            ? 'bg-cinnabar/15 text-cinnabar-text border border-cinnabar/40'
            : t.layer === 'major_period'
              ? 'border border-dashed border-cinnabar/55 bg-cinnabar-soft/50 text-cinnabar-text'
              : 'border border-cinnabar/70 bg-cinnabar/20 text-cinnabar-text'
          : t.type === 'Hóa Khoa'
            ? t.layer === 'natal'
              ? 'bg-sky-800/12 text-sky-900 dark:bg-sky-400/20 dark:text-sky-200 border border-sky-800/35'
              : t.layer === 'major_period'
                ? 'border border-dashed border-gold/65 bg-accent/70 text-gold-soft'
                : 'border border-sky-700/65 bg-sky-700/15 text-sky-900 dark:text-sky-200'
            : t.layer === 'natal'
              ? 'bg-purple-900/15 text-purple-900 dark:bg-purple-400/20 dark:text-purple-200 border border-purple-800/40'
              : t.layer === 'major_period'
                ? 'border border-dashed border-purple-800/55 bg-purple-900/10 text-purple-900 dark:text-purple-200'
                : 'border border-purple-700/70 bg-purple-800/18 text-purple-900 dark:text-purple-200';

    return (
      <span
        key={`${t.layer}-${t.type}`}
        title={layerTitle}
        className={cn(
          'inline-flex shrink-0 items-center rounded px-1 py-[1px] text-[0.54rem] leading-none font-bold',
          semanticTone,
        )}
      >
        {label}
      </span>
    );
  });
}

export interface ChartDisplayOptions {
  showLinks: boolean;
  showMinorStars: boolean;
  showSixHarmony: boolean;
  showFlanking: boolean;
  showAnnualLayer: boolean;
  showTuHoaBadges?: boolean;
  showMajorPeriodLayer?: boolean;
  showAnnualPalaceLayer?: boolean;
  showMinorLimitLayer?: boolean;
  showLunarMonthLayer?: boolean;
  showFlyingStarsLayer?: boolean;
  zoomScale?: number;
}

interface NatalChartGridProps {
  chart: ZiWeiChart;
  selectedPalaceKey: PalaceKey;
  selectedStarId?: string | null;
  onSelectPalace: (key: PalaceKey) => void;
  onSelectStar?: (star: PlacedStar, palaceKey: PalaceKey) => void;
  onOpenMobileInspector?: (key: PalaceKey) => void;
  options: ChartDisplayOptions;
  onChangeTargetYear?: (year: number) => void;
  onChangeTargetLunarMonth?: (month: number) => void;
  onUpdateDisplayOptions?: (updater: (prev: ChartDisplayOptions) => ChartDisplayOptions) => void;
  /** When hosted inside ZiWeiWorkspacePage's unified Tier-2 sticky control bar, omit the embedded temporal/layer bar to avoid duplication. */
  hideEmbeddedTemporalBar?: boolean;
}

export type ChartViewMode = 'full-chart' | 'single-palace';
export const DEFAULT_CHART_VIEW_MODE: ChartViewMode = 'full-chart';

/**
 * Default display options for the traditional 4×4 chart:
 * - Tam Phương Tứ Chính triangle (`showLinks`) is ENABLED by default from Cung Mệnh.
 * - Nhị Hợp & Phi Hóa are 1-tap opt-in toggles.
 * - Core stars, Tứ Hóa badges, Tuần/Triệt, Trường Sinh and Đại Vận are always visible.
 */
export const DEFAULT_CHART_DISPLAY_OPTIONS: ChartDisplayOptions = {
  showLinks: true,
  showMinorStars: true,
  showSixHarmony: false,
  showFlanking: false,
  showAnnualLayer: true,
  showTuHoaBadges: true,
  showMajorPeriodLayer: true,
  showAnnualPalaceLayer: false,
  showMinorLimitLayer: false,
  showLunarMonthLayer: false,
  showFlyingStarsLayer: false,
  zoomScale: 1,
};

const BASE_CANVAS_WIDTH = 940;

interface PalaceCellProps {
  palace: PalaceData;
  scoreInfo?: PalaceScoreResult;
  isLaiNhan?: boolean;
  laiNhanTooltip?: string;
  tuanTrietInfo?: PalaceTuanTrietDetail;
  isSelected: boolean;
  isHovered: boolean;
  isTrine: boolean;
  isOpp: boolean;
  isSix: boolean;
  isFlank: boolean;
  isLuuThaiTue: boolean;
  selectedStarId: string | null;
  /** Pre-filtered string key of linked partner stars inside THIS cell so React.memo only re-renders affected cells. */
  linkedStarIdsKey: string;
  linkedStarIds: Set<string>;
  showMinorStars: boolean;
  showAnnualLayer: boolean;
  showTuHoaBadges: boolean;
  showMajorPeriodLayer: boolean;
  showAnnualPalaceLayer: boolean;
  showMinorLimitLayer: boolean;
  showLunarMonthLayer: boolean;
  showFlyingStarsLayer: boolean;
  onPalaceClick: (palaceKey: PalaceKey) => void;
  onStarPick: (star: PlacedStar, palaceKey: PalaceKey) => void;
  onHoverBranch?: (branchIdx: number) => void;
  onHoverStar?: (star: PlacedStar | null, palaceKey: PalaceKey) => void;
}

function arePalaceCellPropsEqual(prev: PalaceCellProps, next: PalaceCellProps): boolean {
  return (
    prev.palace === next.palace &&
    prev.isSelected === next.isSelected &&
    prev.isHovered === next.isHovered &&
    prev.isTrine === next.isTrine &&
    prev.isOpp === next.isOpp &&
    prev.isSix === next.isSix &&
    prev.isFlank === next.isFlank &&
    prev.isLuuThaiTue === next.isLuuThaiTue &&
    prev.isLaiNhan === next.isLaiNhan &&
    prev.selectedStarId === next.selectedStarId &&
    prev.linkedStarIdsKey === next.linkedStarIdsKey &&
    prev.showMinorStars === next.showMinorStars &&
    prev.showAnnualLayer === next.showAnnualLayer &&
    prev.showTuHoaBadges === next.showTuHoaBadges &&
    prev.showMajorPeriodLayer === next.showMajorPeriodLayer &&
    prev.showAnnualPalaceLayer === next.showAnnualPalaceLayer &&
    prev.showMinorLimitLayer === next.showMinorLimitLayer &&
    prev.showLunarMonthLayer === next.showLunarMonthLayer &&
    prev.showFlyingStarsLayer === next.showFlyingStarsLayer &&
    prev.scoreInfo?.score === next.scoreInfo?.score &&
    prev.scoreInfo?.riskLevel === next.scoreInfo?.riskLevel &&
    prev.tuanTrietInfo?.statusLabelVi === next.tuanTrietInfo?.statusLabelVi &&
    prev.onPalaceClick === next.onPalaceClick &&
    prev.onStarPick === next.onStarPick &&
    prev.onHoverBranch === next.onHoverBranch &&
    prev.onHoverStar === next.onHoverStar
  );
}

/**
 * Memoized single palace cell inside the 4×4 ZiWei chart grid.
 * Star partitioning is memoized per `palace.stars`, and `arePalaceCellPropsEqual` ensures
 * hovering or selecting another palace ONLY re-renders cells whose focus/highlight state changed.
 */
const PalaceCell = memo<PalaceCellProps>(
  ({
    palace: p,
    scoreInfo,
    isLaiNhan,
    laiNhanTooltip,
    tuanTrietInfo,
    isSelected,
    isHovered,
    isTrine,
    isOpp,
    isSix,
    isFlank,
    isLuuThaiTue,
    selectedStarId,
    linkedStarIds,
    showMinorStars,
    showAnnualLayer,
    showTuHoaBadges,
    showMajorPeriodLayer,
    showAnnualPalaceLayer,
    showMinorLimitLayer,
    showLunarMonthLayer,
    showFlyingStarsLayer,
    onPalaceClick,
    onStarPick,
    onHoverBranch,
    onHoverStar,
  }) => {
    const { majors, trangSinh, leftGoodStars, rightBadStars } = useMemo(
      () => partitionPalaceStarsForDisplay(p),
      [p],
    );

    const meta = p.layeredMeta;
    const showFlyingMini = showFlyingStarsLayer || isSelected || isHovered;
    const hasLayerOverlayBadges =
      showMajorPeriodLayer ||
      showAnnualPalaceLayer ||
      (showMinorLimitLayer && meta.isCurrentMinorLimit) ||
      (showLunarMonthLayer && meta.isSelectedLunarMonth);

    return (
      <div
        role="button"
        tabIndex={0}
        data-branch-idx={p.branchIdx}
        data-palace-key={p.palaceKey}
        onClick={() => onPalaceClick(p.palaceKey)}
        onMouseEnter={onHoverBranch ? () => onHoverBranch(p.branchIdx) : undefined}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onPalaceClick(p.palaceKey);
          }
        }}
        aria-pressed={isSelected}
        aria-label={`Cung ${p.palaceName} tại ${p.branch} (${meta.zodiacAnimal})`}
        style={{ contain: 'layout style' }}
        className={cn(
          'relative flex min-h-[214px] cursor-pointer flex-col justify-between rounded-xl border p-2 text-left transition-[transform,opacity] duration-200 ease-out hover:-translate-y-0.5 motion-reduce:transform-none motion-reduce:transition-none',
          'bg-card hover:border-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
          meta.isCurrentMajorPeriod && !isSelected && 'border-gold/80 bg-accent/20',
          isSelected && 'z-10 border-2 border-primary bg-primary/10 shadow-md',
          !isSelected && isHovered && 'z-10 border-gold bg-accent/55 shadow-sm',
          !isSelected && !isHovered && isTrine && 'border-gold bg-accent/45',
          !isSelected && !isHovered && isOpp && 'border-cinnabar/60 bg-cinnabar-soft/45',
          !isSelected && !isHovered && isSix && 'border-dashed border-[#1F6F68]/75 dark:border-[#4FD1C5]/75',
          !isSelected && !isHovered && isFlank && 'border-dotted border-gold/70',
        )}
      >
        {/* Top Row: Palace Name + Stem/Branch/Zodiac + Major Period Age + Layered Badges */}
        <div className="space-y-1 border-b border-border/70 pb-1.5">
          <div className="flex items-start justify-between gap-1">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1">
                <span className="font-heading text-xs font-bold text-foreground uppercase">
                  {p.palaceName}
                </span>
                {p.isThan && (
                  <span className="rounded bg-cinnabar px-1 py-0.5 text-[0.56rem] font-bold text-primary-foreground">
                    THÂN
                  </span>
                )}
                {isLaiNhan && (
                  <span
                    title={laiNhanTooltip || 'Lai Nhân Cung — Gốc phát khởi Sinh Niên Tứ Hóa'}
                    className="rounded border border-gold bg-gold/25 px-1 py-[1px] text-[0.52rem] leading-tight font-bold text-foreground"
                  >
                    LAI NHÂN
                  </span>
                )}
                {scoreInfo?.isTopBest && (
                  <span
                    title={`Top ${scoreInfo.rank} Cung đẹp nhất lá số (${scoreInfo.score}/100 · ${scoreInfo.tier})`}
                    className="rounded border border-gold bg-accent px-1 py-[1px] text-[0.52rem] leading-tight font-bold text-gold-soft"
                  >
                    ★ {scoreInfo.rank === 1 ? 'Đẹp nhất' : 'Top sáng'} · {scoreInfo.score}đ
                  </span>
                )}
                {scoreInfo?.riskLevel === 'critical' ? (
                  <span
                    title={`Nguy cơ đặc biệt (${scoreInfo.score}/100 · ${scoreInfo.tier}): ${scoreInfo.riskHeadlineVi || 'Đại hung cách cần phòng thủ nghiêm ngặt'}`}
                    className="rounded border border-red-800/80 bg-red-900/15 px-1 py-[1px] text-[0.52rem] leading-tight font-bold text-red-900 dark:border-red-400/70 dark:bg-red-950/60 dark:text-red-200"
                  >
                    ⚠ Nguy cơ đỏ · {scoreInfo.score}đ
                  </span>
                ) : scoreInfo?.riskLevel === 'high' ? (
                  <span
                    title={`Cảnh báo cao (${scoreInfo.score}/100 · ${scoreInfo.tier}): ${scoreInfo.riskHeadlineVi || 'Rủi ro nặng cần phòng thủ'}`}
                    className="rounded border border-cinnabar/70 bg-cinnabar-soft px-1 py-[1px] text-[0.52rem] leading-tight font-bold text-cinnabar-text"
                  >
                    ⚠ Cảnh báo cao · {scoreInfo.score}đ
                  </span>
                ) : scoreInfo?.isBottomCaution ? (
                  <span
                    title={`Cung cần lưu tâm (${scoreInfo.score}/100 · ${scoreInfo.tier})`}
                    className="rounded border border-cinnabar/45 bg-cinnabar-soft px-1 py-[1px] text-[0.52rem] leading-tight font-bold text-cinnabar-text"
                  >
                    ▲ Lưu tâm · {scoreInfo.score}đ
                  </span>
                ) : null}
                {isTrine && !isSelected && !isHovered && (
                  <span className="rounded bg-gold/25 px-1 text-[0.55rem] font-bold text-gold-soft">
                    Tam hợp
                  </span>
                )}
                {isOpp && !isSelected && !isHovered && (
                  <span className="rounded bg-cinnabar-soft px-1 text-[0.55rem] font-bold text-cinnabar-text">
                    Xung chiếu
                  </span>
                )}
              </div>
              <div
                className="truncate text-[0.62rem] text-muted-foreground"
                title={`${meta.palaceStemBranch} · Hành ${meta.palaceElement} · ${meta.zodiacLabel} · ${meta.zodiacDirection} · ${meta.branchGroupLabel}`}
              >
                {meta.palaceStemBranch} ·{' '}
                <span className="font-semibold" style={{ color: ELEMENT_TOKEN_COLOR[p.element] }}>
                  {p.element}
                </span>{' '}
                · <span className="text-foreground/85">{meta.zodiacAnimal}</span>
              </div>
            </div>
            <span
              title={
                meta.isCurrentMajorPeriod
                  ? `Đang trong ${meta.activeMajorPeriodName}`
                  : `Khoảng tuổi Đại Vận của cung: ${meta.majorPeriodRange} tuổi`
              }
              className={cn(
                'shrink-0 rounded px-1.5 py-0.5 text-[0.62rem] font-semibold',
                meta.isCurrentMajorPeriod
                  ? 'border border-gold bg-gold/25 font-bold text-foreground shadow-2xs'
                  : 'bg-card-soft text-foreground',
              )}
            >
              {meta.majorPeriodRange}
            </span>
          </div>

          {/* Layered Temporal Overlay Badges (ĐV / LN / TV / LNg) */}
          {hasLayerOverlayBadges && (
            <div className="flex flex-wrap items-center gap-1">
              {showMajorPeriodLayer && (
                <span
                  title={`${meta.activeMajorPeriodName} → cung này là ${meta.majorPeriodPalaceName}`}
                  className={cn(
                    'rounded border px-1 py-[1px] text-[0.54rem] leading-tight font-semibold',
                    meta.isCurrentMajorPeriod
                      ? 'border-gold bg-gold/25 text-foreground font-bold'
                      : 'border-border-gold/70 bg-accent/55 text-gold-soft',
                  )}
                >
                  {meta.majorPeriodPalaceName}
                </span>
              )}
              {showAnnualPalaceLayer && (
                <span
                  title={`Lưu Niên ${meta.viewYear} (${meta.viewYearStemBranch}) → cung này là ${meta.annualPalaceName}`}
                  className={cn(
                    'rounded border px-1 py-[1px] text-[0.54rem] leading-tight font-semibold',
                    meta.isAnnualNatalPalace
                      ? 'border-cinnabar/60 bg-cinnabar/15 text-cinnabar-text font-bold'
                      : 'border-cinnabar/30 bg-cinnabar-soft/60 text-cinnabar-text',
                  )}
                >
                  {meta.annualPalaceName}
                </span>
              )}
              {showMinorLimitLayer && meta.isCurrentMinorLimit && (
                <span
                  title={`Cung Tiểu Vận năm ${meta.viewYear} (Chi ${meta.minorLimitBranch} · ${meta.minorLimitAge} tuổi · ${meta.minorLimitPalaceName})`}
                  className="rounded border border-primary/60 bg-primary/15 px-1 py-[1px] text-[0.54rem] leading-tight font-bold text-primary"
                >
                  TV. {meta.viewYear}
                </span>
              )}
              {showLunarMonthLayer && meta.isSelectedLunarMonth && (
                <span
                  title={`Tháng xem hạn: Tháng ${meta.lunarMonthNumber} ÂL (${meta.lunarMonthStemBranch}) · ${meta.monthlyPalaceName}`}
                  className="rounded border border-gold bg-primary px-1 py-[1px] text-[0.54rem] leading-tight font-bold text-primary-foreground"
                >
                  LNg. Th{meta.lunarMonthNumber}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Middle: Tier 1 Chính Tinh + Tier 2/3 Two-Column Auxiliary Stars + Optional Phi Hóa Strip */}
        <div className="my-1.5 flex-1 space-y-1.5">
          {majors.length > 0 ? (
            <div className="space-y-0.5">
              {majors.map((s) => {
                const isStarPicked = selectedStarId === s.id;
                const isAspectLinked = linkedStarIds.has(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    data-star-linked={isAspectLinked ? 'true' : undefined}
                    onClick={(e) => {
                      e.stopPropagation();
                      onStarPick(s, p.palaceKey);
                    }}
                    onMouseEnter={onHoverStar ? () => onHoverStar(s, p.palaceKey) : undefined}
                    onMouseLeave={onHoverStar ? () => onHoverStar(null, p.palaceKey) : undefined}
                    title={`Bấm để xem phân tích chuyên sâu sao ${s.name} tại cung ${p.palaceName}`}
                    className={cn(
                      'flex w-full flex-wrap items-center gap-1 rounded px-1 py-0.5 text-left leading-tight transition-colors hover:bg-gold/15',
                      isStarPicked && 'bg-gold/25 ring-1 ring-gold',
                      !isStarPicked && isAspectLinked && 'bg-gold/20 ring-1 ring-gold/80 shadow-2xs',
                    )}
                  >
                    <span className="font-heading text-[0.8rem] font-bold text-foreground">
                      {s.name}
                    </span>
                    {s.brightness && (
                      <span className="rounded border border-border px-1 text-[0.57rem] font-bold text-gold-soft">
                        {s.brightness}
                      </span>
                    )}
                    {renderUnifiedTransformationPills(s.transformations, {
                      showTuHoaBadges,
                      showMajorPeriodLayer,
                      showAnnualLayer,
                    })}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-0.5">
              <div className="text-[0.7rem] italic text-muted-foreground">Vô Chính Diệu</div>
              {p.borrowedMajorStars && p.borrowedMajorStars.length > 0 && (
                <div
                  className="rounded border border-dashed border-border px-1 py-0.5 text-[0.58rem] text-muted-foreground"
                  title={p.borrowedMajorStars[0].note}
                >
                  Mượn từ {p.borrowedMajorStars[0].fromPalaceName} ({p.borrowedMajorStars[0].fromBranch}):{' '}
                  {p.borrowedMajorStars.map((b) => `${b.name}${b.brightness ? ` (${b.brightness})` : ''}`).join(', ')}
                </div>
              )}
            </div>
          )}

          {showMinorStars && (
            <div className="mt-1.5 grid grid-cols-2 gap-x-1.5 text-[0.62rem] leading-[1.28]">
              {/* Left Column: Cát Tinh */}
              <div className="space-y-0.5">
                {leftGoodStars.map((s) => {
                  const isKeyGood =
                    s.category === 'luc_cat' ||
                    s.category === 'loc_ma' ||
                    s.category === 'tu_hoa';
                  const isStarPicked = selectedStarId === s.id;
                  const isAspectLinked = linkedStarIds.has(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      data-star-linked={isAspectLinked ? 'true' : undefined}
                      onClick={(e) => {
                        e.stopPropagation();
                        onStarPick(s, p.palaceKey);
                      }}
                      onMouseEnter={onHoverStar ? () => onHoverStar(s, p.palaceKey) : undefined}
                      onMouseLeave={onHoverStar ? () => onHoverStar(null, p.palaceKey) : undefined}
                      title={`Xem chi tiết sao ${s.name}`}
                      className={cn(
                        'flex w-full flex-wrap items-center gap-0.5 break-words rounded px-0.5 text-left text-gold-soft transition-colors hover:bg-accent/70',
                        isKeyGood ? 'font-semibold' : 'font-normal opacity-92',
                        isStarPicked && 'bg-gold/25 ring-1 ring-gold',
                        !isStarPicked && isAspectLinked && 'bg-gold/20 ring-1 ring-gold/80 font-semibold',
                      )}
                    >
                      <span>
                        {s.name}
                        {s.brightness ? ` (${s.brightness})` : ''}
                      </span>
                      {renderUnifiedTransformationPills(s.transformations, {
                        showTuHoaBadges,
                        showMajorPeriodLayer,
                        showAnnualLayer,
                      })}
                    </button>
                  );
                })}
              </div>

              {/* Right Column: Sát / Hung / Bại Tinh */}
              <div className="space-y-0.5">
                {rightBadStars.map((s) => {
                  const isKeyBad = s.category === 'luc_sat' || s.category === 'tu_hoa';
                  const isStarPicked = selectedStarId === s.id;
                  const isAspectLinked = linkedStarIds.has(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      data-star-linked={isAspectLinked ? 'true' : undefined}
                      onClick={(e) => {
                        e.stopPropagation();
                        onStarPick(s, p.palaceKey);
                      }}
                      onMouseEnter={onHoverStar ? () => onHoverStar(s, p.palaceKey) : undefined}
                      onMouseLeave={onHoverStar ? () => onHoverStar(null, p.palaceKey) : undefined}
                      title={`Xem chi tiết sao ${s.name}`}
                      className={cn(
                        'flex w-full flex-wrap items-center gap-0.5 break-words rounded px-0.5 text-left text-cinnabar-text transition-colors hover:bg-cinnabar-soft/70',
                        isKeyBad ? 'font-semibold' : 'font-normal text-muted-foreground',
                        isStarPicked && 'bg-gold/25 ring-1 ring-gold',
                        !isStarPicked && isAspectLinked && 'bg-cinnabar/15 ring-1 ring-cinnabar/70 font-semibold',
                      )}
                    >
                      <span>
                        {s.name}
                        {s.brightness ? ` (${s.brightness})` : ''}
                      </span>
                      {renderUnifiedTransformationPills(s.transformations, {
                        showTuHoaBadges,
                        showMajorPeriodLayer,
                        showAnnualLayer,
                      })}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Compact 4-Arrow Phi Hóa Mini Strip */}
          {showFlyingMini && (
            <div
              className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 rounded-md border border-border-gold/60 bg-card-soft/75 px-1.5 py-1 text-[0.54rem] leading-tight"
              title={`Phi Hóa từ Can ${meta.palaceFlyingStars.sourceStem} (Cung ${p.palaceName})`}
            >
              {(
                [
                  { label: 'Lộc', arrow: meta.palaceFlyingStars.loc, cls: 'text-gold-soft font-semibold' },
                  { label: 'Quyền', arrow: meta.palaceFlyingStars.quyen, cls: 'text-foreground font-medium' },
                  { label: 'Khoa', arrow: meta.palaceFlyingStars.khoa, cls: 'text-gold-soft font-medium' },
                  { label: 'Kỵ', arrow: meta.palaceFlyingStars.ky, cls: 'text-cinnabar-text font-semibold' },
                ] as const
              ).map((item, idx) => (
                <span
                  key={item.label}
                  className={item.cls}
                  title={`${item.arrow.transformation} (${item.arrow.star}) → Cung ${item.arrow.targetPalace} (${item.arrow.targetStemBranch})${item.arrow.isSelf ? ' · Tự Hóa bản cung' : item.arrow.isOppositeSelf ? ' · Xung đối cung' : ''}`}
                >
                  {idx > 0 ? '· ' : ''}
                  {item.label}→{abbreviatePalaceKey(item.arrow.targetPalaceKey)}
                  {item.arrow.isSelf ? '*' : ''}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Bottom Footer: Tuần / Triệt / TV / Lưu Nguyệt / L.Thái Tuế (Left) + Vòng Trường Sinh (Right) */}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-1 border-t border-border/60 pt-1.5 text-[0.58rem]">
          <div className="flex flex-wrap items-center gap-1">
            {p.hasTuan && p.hasTriet ? (
              <span
                title={tuanTrietInfo?.compactTooltipVi || 'Tuần – Triệt đồng cung'}
                className="rounded border border-gold bg-cinnabar px-1 py-0.5 font-bold text-primary-foreground shadow-2xs"
              >
                TUẦN·TRIỆT
              </span>
            ) : (
              <>
                {p.hasTuan && (
                  <span
                    title={tuanTrietInfo?.compactTooltipVi || 'Tuần Trung Không Vong'}
                    className="rounded bg-foreground px-1 py-0.5 font-bold text-background"
                  >
                    TUẦN
                  </span>
                )}
                {p.hasTriet && (
                  <span
                    title={tuanTrietInfo?.compactTooltipVi || 'Triệt Lộ Không Vong'}
                    className="rounded bg-cinnabar px-1 py-0.5 font-bold text-primary-foreground"
                  >
                    TRIỆT
                  </span>
                )}
              </>
            )}
            <span
              title={`Tiểu Vận: Chi ${meta.minorLimitBranch} (${meta.minorLimitAge} tuổi · ${meta.minorLimitPalaceName})${meta.isCurrentMinorLimit ? ` — Cung Tiểu Vận năm ${meta.viewYear}` : ''}`}
              className={cn(
                'rounded px-1 py-[1px]',
                meta.isCurrentMinorLimit
                  ? 'border border-primary/50 bg-primary/15 font-bold text-primary'
                  : 'text-muted-foreground',
              )}
            >
              TV: {meta.minorLimitBranch}
            </span>
            <span
              title={`Lưu Nguyệt năm ${meta.viewYear}: Tháng ${meta.lunarMonthNumber} ÂL (${meta.lunarMonthStemBranch}) · ${meta.monthlyPalaceName}`}
              className={cn(
                'rounded px-1 py-[1px] font-medium',
                meta.isSelectedLunarMonth
                  ? 'border border-gold bg-accent font-bold text-foreground'
                  : 'text-gold-soft',
              )}
            >
              Th{meta.lunarMonthNumber}
              <span className="hidden xl:inline"> · {meta.lunarMonthStemBranch}</span>
            </span>
            {isLuuThaiTue && (
              <span className="rounded border border-gold bg-accent px-1 py-0.5 font-bold text-gold-soft">
                L.Thái Tuế
              </span>
            )}
          </div>
          {trangSinh && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onStarPick(trangSinh, p.palaceKey);
              }}
              title={`${meta.changShengStage.name} tại ${p.palaceName} (${meta.changShengStage.energyGroup}): ${meta.changShengStage.shortTooltip}`}
              className="rounded px-1 py-[1px] font-semibold text-foreground/85 hover:bg-gold/20"
            >
              {meta.changShengStage.name}
            </button>
          )}
        </div>
      </div>
    );
  },
  arePalaceCellPropsEqual,
);
PalaceCell.displayName = 'PalaceCell';

export const NatalChartGrid: React.FC<NatalChartGridProps> = ({
  chart,
  selectedPalaceKey,
  selectedStarId,
  onSelectPalace,
  onSelectStar,
  onOpenMobileInspector,
  options,
  onChangeTargetYear,
  onChangeTargetLunarMonth,
  onUpdateDisplayOptions,
  hideEmbeddedTemporalBar = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const desktopGridRef = useRef<HTMLDivElement>(null);
  const [hoveredStarInfo, setHoveredStarInfo] = useState<{
    star: PlacedStar;
    palaceKey: PalaceKey;
  } | null>(null);

  const [localLayers, setLocalLayers] = useState({
    showLinks: options.showLinks ?? true,
    showSixHarmony: options.showSixHarmony ?? false,
    showMajorPeriodLayer: options.showMajorPeriodLayer ?? true,
    showAnnualPalaceLayer: options.showAnnualPalaceLayer ?? true,
    showMinorLimitLayer: options.showMinorLimitLayer ?? true,
    showLunarMonthLayer: options.showLunarMonthLayer ?? true,
    showFlyingStarsLayer: options.showFlyingStarsLayer ?? false,
  });

  const showTriangle = onUpdateDisplayOptions
    ? (options.showLinks ?? true)
    : localLayers.showLinks;
  const showSixHarmony = onUpdateDisplayOptions
    ? (options.showSixHarmony ?? false)
    : localLayers.showSixHarmony;
  const showMajorPeriodLayer = onUpdateDisplayOptions
    ? (options.showMajorPeriodLayer ?? true)
    : localLayers.showMajorPeriodLayer;
  const showAnnualPalaceLayer = onUpdateDisplayOptions
    ? (options.showAnnualPalaceLayer ?? true)
    : localLayers.showAnnualPalaceLayer;
  const showMinorLimitLayer = onUpdateDisplayOptions
    ? (options.showMinorLimitLayer ?? true)
    : localLayers.showMinorLimitLayer;
  const showLunarMonthLayer = onUpdateDisplayOptions
    ? (options.showLunarMonthLayer ?? true)
    : localLayers.showLunarMonthLayer;
  const showFlyingStarsLayer = onUpdateDisplayOptions
    ? (options.showFlyingStarsLayer ?? false)
    : localLayers.showFlyingStarsLayer;

  const toggleLayerOption = (
    key:
      | 'showLinks'
      | 'showSixHarmony'
      | 'showMajorPeriodLayer'
      | 'showAnnualPalaceLayer'
      | 'showMinorLimitLayer'
      | 'showLunarMonthLayer'
      | 'showFlyingStarsLayer',
  ) => {
    const defaultActive =
      key !== 'showFlyingStarsLayer' && key !== 'showSixHarmony';
    if (onUpdateDisplayOptions) {
      onUpdateDisplayOptions((prev) => ({
        ...prev,
        [key]: !(prev[key] ?? defaultActive),
      }));
    } else {
      setLocalLayers((prev) => ({ ...prev, [key]: !prev[key] }));
    }
  };

  const lunarMonthOptions = useMemo(() => {
    const stemIdx = chart.annualLayer.yearPillar.stemIdx;
    return Array.from({ length: 12 }, (_, idx) => {
      const m = idx + 1;
      const pillar = computeLunarMonthPillar(stemIdx, m);
      return { month: m, label: `Tháng ${m} · ${pillar.label}` };
    });
  }, [chart.annualLayer.yearPillar.stemIdx]);

  const [containerWidth, setContainerWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? Math.min(window.innerWidth - 20, 1200) : 1024,
  );
  const [canvasNaturalHeight, setCanvasNaturalHeight] = useState<number>(960);
  const [isCompactViewport, setIsCompactViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false,
  );
  // ALWAYS default to full traditional 4×4 chart on PC, Tablet AND Mobile (never auto-hide into 3×4 mini buttons)
  const [viewMode, setViewMode] = useState<ChartViewMode>(DEFAULT_CHART_VIEW_MODE);
  const [mobileZoomMode, setMobileZoomMode] = useState<'fit' | 'actual' | 'custom'>('fit');
  const [userZoomMultiplier, setUserZoomMultiplier] = useState<number>(1);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isFullscreenModal, setIsFullscreenModal] = useState<boolean>(false);
  const [mobileSheetPalaceKey, setMobileSheetPalaceKey] = useState<PalaceKey | null>(null);
  const [hoveredBranchIdx, setHoveredBranchIdx] = useState<number | null>(null);

  // Touch gesture tracking for smooth Pinch-to-Zoom & 1-finger Pan
  const gestureRef = useRef<{
    mode: 'none' | 'pan' | 'pinch';
    startX: number;
    startY: number;
    originPanX: number;
    originPanY: number;
    startDist: number;
    startZoom: number;
    moved: boolean;
  }>({
    mode: 'none',
    startX: 0,
    startY: 0,
    originPanX: 0,
    originPanY: 0,
    startDist: 0,
    startZoom: 1,
    moved: false,
  });

  useEffect(() => {
    const updateViewport = () => {
      setIsCompactViewport(window.innerWidth < 1024);
    };
    updateViewport();
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w && w > 0) setContainerWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const h = entries[0]?.contentRect.height;
      if (h && h > 100) setCanvasNaturalHeight(h);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [viewMode, isCompactViewport, isFullscreenModal, mobileZoomMode]);

  const byBranch = useMemo(
    () => new Map<number, PalaceData>(chart.palaces.map((p) => [p.branchIdx, p])),
    [chart.palaces],
  );
  const selected = useMemo(
    () => chart.palaces.find((p) => p.palaceKey === selectedPalaceKey) ?? chart.palaces[0],
    [chart.palaces, selectedPalaceKey],
  );
  const mobileSheetPalace = useMemo(
    () => (mobileSheetPalaceKey ? chart.palaces.find((p) => p.palaceKey === mobileSheetPalaceKey) ?? null : null),
    [chart.palaces, mobileSheetPalaceKey],
  );

  const fitScale = useMemo(() => {
    const targetW = isFullscreenModal
      ? Math.max(300, (typeof window !== 'undefined' ? window.innerWidth : 375) - 16)
      : Math.max(280, containerWidth);
    return Math.min(1, targetW / BASE_CANVAS_WIDTH);
  }, [containerWidth, isFullscreenModal]);

  const effectiveMobileScale =
    mobileZoomMode === 'actual'
      ? 1
      : mobileZoomMode === 'fit'
        ? fitScale
        : Math.max(fitScale, Math.min(2.4, fitScale * userZoomMultiplier));

  const setFitMode = () => {
    setMobileZoomMode('fit');
    setUserZoomMultiplier(1);
    setPanOffset({ x: 0, y: 0 });
  };

  const setActual100Mode = () => {
    setMobileZoomMode('actual');
    setUserZoomMultiplier(Math.max(1, Number((1 / Math.max(0.25, fitScale)).toFixed(2))));
    setPanOffset({ x: 0, y: 0 });
  };

  const stepZoom = (delta: number) => {
    setMobileZoomMode('custom');
    setUserZoomMultiplier((prev) => {
      const base = mobileZoomMode === 'actual' ? Math.max(1, 1 / Math.max(0.25, fitScale)) : prev;
      const next = Math.max(1, Math.min(3.2, Number((base + delta).toFixed(2))));
      if (next <= 1.02) {
        setMobileZoomMode('fit');
        setPanOffset({ x: 0, y: 0 });
        return 1;
      }
      return next;
    });
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const startZoom =
        mobileZoomMode === 'actual'
          ? Math.max(1, 1 / Math.max(0.25, fitScale))
          : userZoomMultiplier;
      gestureRef.current = {
        mode: 'pinch',
        startX: 0,
        startY: 0,
        originPanX: panOffset.x,
        originPanY: panOffset.y,
        startDist: Math.hypot(dx, dy) || 1,
        startZoom,
        moved: true,
      };
    } else if (e.touches.length === 1 && mobileZoomMode === 'custom' && userZoomMultiplier > 1.04) {
      gestureRef.current = {
        mode: 'pan',
        startX: e.touches[0].clientX,
        startY: e.touches[0].clientY,
        originPanX: panOffset.x,
        originPanY: panOffset.y,
        startDist: 0,
        startZoom: userZoomMultiplier,
        moved: false,
      };
    } else {
      gestureRef.current.mode = 'none';
      gestureRef.current.moved = false;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (g.mode === 'pinch' && e.touches.length === 2) {
      e.preventDefault();
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy) || 1;
      const nextZoom = Math.max(1, Math.min(3.2, g.startZoom * (dist / g.startDist)));
      if (nextZoom <= 1.03) {
        setMobileZoomMode('fit');
        setUserZoomMultiplier(1);
        setPanOffset({ x: 0, y: 0 });
      } else {
        setMobileZoomMode('custom');
        setUserZoomMultiplier(nextZoom);
      }
    } else if (g.mode === 'pan' && e.touches.length === 1) {
      const dx = e.touches[0].clientX - g.startX;
      const dy = e.touches[0].clientY - g.startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        g.moved = true;
      }
      const maxPanX = Math.max(0, (BASE_CANVAS_WIDTH * effectiveMobileScale - containerWidth) + 24);
      const maxPanY = Math.max(0, (canvasNaturalHeight * effectiveMobileScale - canvasNaturalHeight * fitScale) + 24);
      setPanOffset({
        x: Math.max(-maxPanX, Math.min(24, g.originPanX + dx)),
        y: Math.max(-maxPanY, Math.min(24, g.originPanY + dy)),
      });
    }
  };

  const handleTouchEnd = () => {
    gestureRef.current.mode = 'none';
  };

  const handlePalaceClick = useCallback(
    (palaceKey: PalaceKey) => {
      if (gestureRef.current.moved) {
        gestureRef.current.moved = false;
        return;
      }
      onSelectPalace(palaceKey);
      if (isCompactViewport && viewMode === 'full-chart') {
        if (onOpenMobileInspector) {
          onOpenMobileInspector(palaceKey);
        } else {
          setMobileSheetPalaceKey(palaceKey);
        }
      }
    },
    [isCompactViewport, viewMode, onSelectPalace, onOpenMobileInspector],
  );

  const handleStarPick = useCallback(
    (star: PlacedStar, palaceKey: PalaceKey) => {
      onSelectPalace(palaceKey);
      onSelectStar?.(star, palaceKey);
    },
    [onSelectPalace, onSelectStar],
  );

  const handleHoverBranch = useCallback((branchIdx: number) => {
    setHoveredBranchIdx((prev) => (prev === branchIdx ? prev : branchIdx));
  }, []);

  const handleHoverStar = useCallback((star: PlacedStar | null, palaceKey: PalaceKey) => {
    setHoveredStarInfo((prev) => {
      if (!star) return prev === null ? prev : null;
      if (prev && prev.star.id === star.id && prev.palaceKey === palaceKey) return prev;
      return { star, palaceKey };
    });
  }, []);

  const handleGridMouseLeave = useCallback(() => {
    setHoveredBranchIdx(null);
    setHoveredStarInfo(null);
  }, []);

  const focalPalace = useMemo(() => {
    if (!isCompactViewport && hoveredBranchIdx !== null) {
      return byBranch.get(hoveredBranchIdx) ?? selected;
    }
    return selected;
  }, [byBranch, hoveredBranchIdx, isCompactViewport, selected]);

  const { trineSet, oppBranch, sixBranch, flankSet } = useMemo(() => {
    return {
      trineSet: new Set(focalPalace.trineBranchIndices),
      oppBranch: focalPalace.oppositeBranchIndex,
      sixBranch: focalPalace.sixHarmonyBranchIndex,
      flankSet: new Set(focalPalace.flankingBranchIndices),
    };
  }, [focalPalace]);

  const selectedStarObj = useMemo(() => {
    if (!selectedStarId) return null;
    for (const pal of chart.palaces) {
      const hit = pal.stars.find((s) => s.id === selectedStarId);
      if (hit) return { star: hit, palaceKey: pal.palaceKey };
    }
    return null;
  }, [chart.palaces, selectedStarId]);

  const starAspectHighlight = useMemo(() => {
    const activeTarget = hoveredStarInfo ?? selectedStarObj;
    if (!activeTarget) {
      return {
        highlightedStarIds: new Set<string>(),
        comboLabelVi: null as string | null,
        matchedStarNames: [] as string[],
      };
    }
    return findLinkedAspectStars(chart, activeTarget.palaceKey, activeTarget.star);
  }, [chart, hoveredStarInfo, selectedStarObj]);

  const showTuHoaBadges = options.showTuHoaBadges !== false;
  const [canLuongModalOpen, setCanLuongModalOpen] = useState(false);
  const overallScoreReport = useMemo(() => scoreOverallChart(chart), [chart]);
  const palaceScoreReport = useMemo(() => scoreAllPalaces(chart), [chart]);
  const foundationProfile = useMemo(
    () => computeFoundationProfile(chart, overallScoreReport.overallScore),
    [chart, overallScoreReport.overallScore],
  );
  const tuanTrietAnalysis = useMemo(() => computeTuanTrietAnalysis(chart), [chart]);

  const renderCanLuongModal = () => {
    if (!canLuongModalOpen) return null;
    const cl = foundationProfile.canLuongProfile;
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Chi tiết Cân Lượng Viên Thiên Cang"
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
        onClick={() => setCanLuongModalOpen(false)}
      >
        <div
          className="oriental-card-gold relative max-h-[88dvh] w-full max-w-lg overflow-y-auto p-5 text-xs shadow-xl safe-pb"
          onClick={(e) => e.stopPropagation()}
        >
          <RoyalCornerFiligree position="top-right" />
          <RoyalCornerFiligree position="bottom-left" />
          <div className="relative z-[1] flex items-start justify-between gap-2 border-b border-border pb-3">
            <div>
              <p className="m-0 text-[10px] font-bold tracking-[0.18em] text-gold-soft uppercase">
                Cân Xương Tính Số · Viên Thiên Cang
              </p>
              <h3 className="mt-0.5 mb-0 font-heading text-lg font-bold text-foreground">
                {cl.label} — <span className="text-primary">{cl.tierLabel}</span>
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setCanLuongModalOpen(false)}
              aria-label="Đóng bảng Cân Lượng"
              className="inline-flex size-11 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:border-gold hover:text-foreground sm:size-9"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="relative z-[1] mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-lg border border-border bg-card p-2 text-center">
              <div className="text-[10px] text-muted-foreground">Năm {cl.breakdown.yearLabel}</div>
              <strong className="text-foreground">{(cl.breakdown.yearChi / 10).toFixed(1)} lượng</strong>
            </div>
            <div className="rounded-lg border border-border bg-card p-2 text-center">
              <div className="text-[10px] text-muted-foreground">Tháng {cl.breakdown.lunarMonth} ÂL</div>
              <strong className="text-foreground">{(cl.breakdown.monthChi / 10).toFixed(1)} lượng</strong>
            </div>
            <div className="rounded-lg border border-border bg-card p-2 text-center">
              <div className="text-[10px] text-muted-foreground">Ngày {cl.breakdown.lunarDay} ÂL</div>
              <strong className="text-foreground">{(cl.breakdown.dayChi / 10).toFixed(1)} lượng</strong>
            </div>
            <div className="rounded-lg border border-border bg-card p-2 text-center">
              <div className="text-[10px] text-muted-foreground">Giờ {cl.breakdown.hourBranch}</div>
              <strong className="text-foreground">{(cl.breakdown.hourChi / 10).toFixed(1)} lượng</strong>
            </div>
          </div>

          <blockquote className="relative z-[1] mt-3 rounded-xl border border-border-gold bg-accent/45 p-3 font-heading text-sm italic text-foreground">
            “{cl.classicalPoemVi}”
          </blockquote>

          <div className="relative z-[1] mt-3 space-y-2 leading-relaxed">
            <p className="m-0 text-foreground">{cl.plainMeaningVi}</p>
            <div className="grid grid-cols-1 gap-1.5 rounded-lg border border-border bg-card p-2.5 text-[11px] text-muted-foreground">
              <div>
                <strong className="text-foreground">Tiền vận:</strong> {cl.lifePhases.earlyLife}
              </div>
              <div>
                <strong className="text-foreground">Trung vận:</strong> {cl.lifePhases.midLife}
              </div>
              <div>
                <strong className="text-foreground">Hậu vận:</strong> {cl.lifePhases.lateLife}
              </div>
            </div>
            <p className="m-0 rounded-lg border border-border bg-card-soft/70 p-2.5 text-[11px] text-foreground">
              <strong>Đối chiếu Tử Vi:</strong> {cl.comparisonWithZiWeiVi}
            </p>
            <p className="m-0 text-[10px] italic text-muted-foreground">{cl.disclaimerVi}</p>
          </div>
        </div>
      </div>
    );
  };

  const renderPalaceCell = (branchIdx: number) => {
    const p = byBranch.get(branchIdx);
    if (!p) return null;

    const isSelected = p.palaceKey === selected.palaceKey;
    const isHovered = !isCompactViewport && hoveredBranchIdx === branchIdx;
    const isTrine = trineSet.has(branchIdx);
    const isOpp = branchIdx === oppBranch;
    const isSix = showSixHarmony && branchIdx === sixBranch;
    const isFlank = options.showFlanking && flankSet.has(branchIdx);
    const isLuuThaiTue =
      (options.showAnnualLayer || showAnnualPalaceLayer) &&
      chart.annualLayer.luuThaiTueBranchIdx === branchIdx;
    const isLaiNhan = foundationProfile.laiNhanPalace.palaceKey === p.palaceKey;
    const cellLinkedIdsKey =
      starAspectHighlight.highlightedStarIds.size > 0
        ? p.stars
            .filter((s) => starAspectHighlight.highlightedStarIds.has(s.id))
            .map((s) => s.id)
            .join(',')
        : '';

    return (
      <PalaceCell
        key={branchIdx}
        palace={p}
        scoreInfo={palaceScoreReport.byPalace[p.palaceKey]}
        isLaiNhan={isLaiNhan}
        laiNhanTooltip={
          isLaiNhan
            ? `${foundationProfile.laiNhanPalace.categoryLabelVi} — ${foundationProfile.laiNhanPalace.lifeOriginThemeVi}`
            : undefined
        }
        tuanTrietInfo={tuanTrietAnalysis.byPalace[p.palaceKey]}
        isSelected={isSelected}
        isHovered={isHovered}
        isTrine={isTrine}
        isOpp={isOpp}
        isSix={isSix}
        isFlank={isFlank}
        isLuuThaiTue={isLuuThaiTue}
        selectedStarId={p.palaceKey === selectedPalaceKey ? (selectedStarId ?? null) : null}
        linkedStarIdsKey={cellLinkedIdsKey}
        linkedStarIds={starAspectHighlight.highlightedStarIds}
        showMinorStars={options.showMinorStars}
        showAnnualLayer={options.showAnnualLayer}
        showTuHoaBadges={showTuHoaBadges}
        showMajorPeriodLayer={showMajorPeriodLayer}
        showAnnualPalaceLayer={showAnnualPalaceLayer}
        showMinorLimitLayer={showMinorLimitLayer}
        showLunarMonthLayer={showLunarMonthLayer}
        showFlyingStarsLayer={showFlyingStarsLayer}
        onPalaceClick={handlePalaceClick}
        onStarPick={handleStarPick}
        onHoverBranch={!isCompactViewport ? handleHoverBranch : undefined}
        onHoverStar={!isCompactViewport ? handleHoverStar : undefined}
      />
    );
  };

  const renderTemporalAndLayerControlsBar = () => {
    const viewYear = chart.annualLayer.targetYear;
    const viewYearLabel = chart.annualLayer.yearPillar.label;
    const viewMonth = chart.annualLayer.targetLunarMonth;
    const viewMonthLabel = chart.annualLayer.viewLunarMonthPillar.label;

    return (
      <div
        data-testid="ziwei-temporal-layer-bar"
        className="flex flex-col gap-2 rounded-xl border border-border-gold/80 bg-card-soft/80 px-3 py-2 text-xs lg:flex-row lg:flex-wrap lg:items-center lg:justify-between"
      >
        {/* Year & Lunar Month Selectors (horizontally scrollable on narrow screens) */}
        <div className="toolbar-scroll-x items-center gap-2 lg:flex-wrap">
          <div className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border bg-card px-2 py-1">
            <span className="text-[11px] text-muted-foreground">Năm hạn:</span>
            {onChangeTargetYear && (
              <button
                type="button"
                aria-label="Giảm năm xem hạn"
                onClick={() => onChangeTargetYear(viewYear - 1)}
                className="inline-flex size-8 items-center justify-center rounded font-bold text-foreground hover:bg-card-soft sm:size-7"
              >
                −
              </button>
            )}
            <strong className="whitespace-nowrap px-0.5 text-[11px] text-foreground">
              {viewYear} · {viewYearLabel}
            </strong>
            {onChangeTargetYear && (
              <button
                type="button"
                aria-label="Tăng năm xem hạn"
                onClick={() => onChangeTargetYear(viewYear + 1)}
                className="inline-flex size-8 items-center justify-center rounded font-bold text-foreground hover:bg-card-soft sm:size-7"
              >
                +
              </button>
            )}
          </div>

          <div className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-2 py-1">
            <label htmlFor="ziwei-lunar-month-select" className="m-0 whitespace-nowrap text-[11px] text-muted-foreground">
              Tháng ÂL:
            </label>
            {onChangeTargetLunarMonth ? (
              <select
                id="ziwei-lunar-month-select"
                aria-label="Chọn tháng Âm lịch xem hạn"
                value={viewMonth}
                onChange={(e) => onChangeTargetLunarMonth(Number(e.target.value))}
                className="w-auto cursor-pointer border-0 bg-transparent p-0 text-[11px] font-semibold text-foreground focus:outline-none"
              >
                {lunarMonthOptions.map((opt) => (
                  <option key={opt.month} value={opt.month} className="bg-card text-foreground">
                    {opt.label}
                  </option>
                ))}
              </select>
            ) : (
              <strong className="whitespace-nowrap text-[11px] text-foreground">
                Tháng {viewMonth} · {viewMonthLabel}
              </strong>
            )}
          </div>
        </div>

        {/* 5 Quick Layer Toggle Pills (smooth horizontal scroll on Tablet/Mobile) */}
        <div className="toolbar-scroll-x items-center gap-1.5 lg:flex-wrap">
          <span className="mr-0.5 inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-muted-foreground">
            <Layers className="size-3 text-gold-soft" aria-hidden="true" />
            Lớp:
          </span>
          {(
            [
              { key: 'showMajorPeriodLayer', label: 'Đại Vận', active: showMajorPeriodLayer },
              { key: 'showAnnualPalaceLayer', label: 'Lưu Niên', active: showAnnualPalaceLayer },
              { key: 'showMinorLimitLayer', label: 'Tiểu Vận', active: showMinorLimitLayer },
              { key: 'showLunarMonthLayer', label: 'Lưu Nguyệt', active: showLunarMonthLayer },
              { key: 'showFlyingStarsLayer', label: 'Phi Hóa', active: showFlyingStarsLayer },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={item.active}
              onClick={() => toggleLayerOption(item.key)}
              className={cn(
                'min-h-[36px] shrink-0 whitespace-nowrap rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors sm:min-h-[32px]',
                item.active
                  ? 'border-gold bg-accent font-semibold text-foreground shadow-2xs'
                  : 'border-border bg-card text-muted-foreground hover:border-gold/60 hover:text-foreground',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    );
  };

  const zoomScale = options.zoomScale ?? 1;
  const activeMinorLimitPalace = useMemo(
    () => chart.palaces.find((p) => p.layeredMeta.isCurrentMinorLimit) ?? null,
    [chart.palaces],
  );

  const renderTraditional4x4Grid = (force4Col: boolean) => (
    <div
      ref={force4Col ? canvasRef : desktopGridRef}
      data-testid="natal-chart-4x4-grid"
      onMouseLeave={!force4Col && !isCompactViewport ? handleGridMouseLeave : undefined}
      className={cn(
        'relative grid gap-2',
        force4Col ? 'grid-cols-4' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
      )}
      style={force4Col ? { width: `${BASE_CANVAS_WIDTH}px` } : undefined}
    >
      {/* Row 0: Tỵ(5), Ngọ(6), Mùi(7), Thân(8) */}
      {renderPalaceCell(5)}
      {renderPalaceCell(6)}
      {renderPalaceCell(7)}
      {renderPalaceCell(8)}

      {/* Row 1 Left: Thìn(4) */}
      {renderPalaceCell(4)}

      {/* Center 2×2: Thiên Bàn with strict 3-layer Z-Index (z-0 Watermark -> z-10 SVG Aspect Lines -> z-20 Content) */}
      <div
        data-testid="thien-ban-center"
        className={cn(
          'oriental-card-gold relative flex flex-col justify-between overflow-hidden p-4',
          force4Col ? 'col-span-2 row-span-2' : 'col-span-1 sm:col-span-2 lg:col-span-2 lg:row-span-2',
        )}
      >
        {/* z-0: Royal Paper Watermarks (Lotus Mandala + Tường Vân) */}
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
          <TuongVanCornerWatermark position="top-left" className="w-36 opacity-[0.045] dark:opacity-[0.06]" />
          <TuongVanCornerWatermark position="bottom-right" className="w-36 opacity-[0.045] dark:opacity-[0.06]" />
          <ThienBanMandalaWatermark />
        </div>

        {/* z-10: Inner-Edge Anchored SVG Aspect Overlay (Tam Phương Tứ Chính Triangle, Nhị Hợp, Phi Hóa) */}
        <ChartAspectOverlay
          chart={chart}
          focalPalace={focalPalace}
          showTriangle={showTriangle}
          showSixHarmony={showSixHarmony}
          showFlyingStars={showFlyingStarsLayer}
          gridRef={force4Col ? canvasRef : desktopGridRef}
          className={force4Col ? 'block' : 'hidden lg:block'}
        />

        {/* z-20: Block 1-3 — Title, 2-Column Identity Grid & Mệnh–Cục + Cân Lượng */}
        <div className="relative z-20 space-y-2.5">
          {/* Block 1: Header & Seal */}
          <div className="flex items-start justify-between gap-2 rounded-lg border border-border/75 bg-card/80 px-2.5 py-2 backdrop-blur-[1px] dark:bg-card/75">
            <div>
              <p className="m-0 text-[0.66rem] font-bold tracking-[0.16em] text-gold-soft uppercase">
                Thiên Bàn · {chart.ruleProfile.name} ({chart.canonicalJson.audit.starCount} sao)
              </p>
              <h2 className="mt-0.5 mb-0 font-heading text-xl font-bold text-foreground">
                {chart.input.fullName || 'Lá Số Tử Vi'}
              </h2>
            </div>
            <span className="seal-stamp size-9 shrink-0 text-base">紫</span>
          </div>

          {/* Block 2: 2-Column Core Metadata */}
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 rounded-lg bg-card/76 px-2.5 py-2 text-xs backdrop-blur-[1px] dark:bg-card/70">
            <div>
              <span className="text-muted-foreground">Âm Dương:</span>{' '}
              <strong className="text-foreground">
                {chart.yinYangGender} ({chart.canonicalJson.thienBan.thuanNghich.replace('Âm Dương ', '')})
              </strong>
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
              <strong className="text-primary">{chart.cuc.name}</strong>
            </div>
            <div>
              <span className="text-muted-foreground">Âm lịch:</span>{' '}
              <strong>
                {chart.lunarDate.day}/{chart.lunarDate.month}
                {chart.lunarDate.isLeap
                  ? ` (N→Th${chart.canonicalJson.calendar.lunar.effectiveMonth})`
                  : ''}
                /{chart.lunarDate.year} ({chart.pillars.year.label})
              </strong>
            </div>
            <div>
              <span className="text-muted-foreground">Thân cư:</span>{' '}
              <strong>{chart.thanCuPalaceName}</strong>
            </div>
            <div>
              <span className="text-muted-foreground">Giờ sinh:</span>{' '}
              <strong>
                {String(chart.input.hour).padStart(2, '0')}:
                {String(chart.input.minute).padStart(2, '0')} ({chart.pillars.hour.label})
              </strong>
            </div>
            <div
              title={`Mệnh Chủ ${foundationProfile.menhChuDetail.starName} đóng tại ${foundationProfile.menhChuDetail.hostPalaceName} (${foundationProfile.menhChuDetail.brightnessLabel}) · Thân Chủ ${foundationProfile.thanChuDetail.starName} đóng tại ${foundationProfile.thanChuDetail.hostPalaceName} (${foundationProfile.thanChuDetail.brightnessLabel})`}
            >
              <span className="text-muted-foreground">Mệnh / Thân Chủ:</span>{' '}
              <strong>
                {chart.menhChu} ({foundationProfile.menhChuDetail.hostPalaceName}) / {chart.thanChu} (
                {foundationProfile.thanChuDetail.hostPalaceName})
              </strong>
            </div>
            <div title={foundationProfile.elementOnLandAnalysis.menhLandExplanationVi}>
              <span className="text-muted-foreground">Mệnh trên Đất:</span>{' '}
              <strong className="text-foreground">
                {foundationProfile.elementOnLandAnalysis.menhStemBranch} ({foundationProfile.elementOnLandAnalysis.menhLandElement}) · Đất{' '}
                {foundationProfile.elementOnLandAnalysis.menhChangShengStage}
              </strong>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-muted-foreground">Lai Nhân:</span>
              <button
                type="button"
                onClick={() => handlePalaceClick(foundationProfile.laiNhanPalace.palaceKey)}
                title={`${foundationProfile.laiNhanPalace.categoryLabelVi} — Bấm để mở cung ${foundationProfile.laiNhanPalace.palaceName}`}
                className="rounded border border-gold bg-accent/80 px-1.5 py-0.5 text-[11px] font-bold text-foreground transition-colors hover:border-primary hover:bg-gold/25"
              >
                {foundationProfile.laiNhanPalace.palaceName} ({foundationProfile.laiNhanPalace.stemBranch})
              </button>
            </div>
          </div>

          {/* Block 3: Mệnh – Cục (deduplicated) + Cân Lượng Button */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/80 bg-card/82 px-2.5 py-1.5 text-[0.72rem] backdrop-blur-[1px] dark:bg-card/76">
            <span className="text-muted-foreground" data-testid="thien-ban-menh-cuc">
              <strong className="text-foreground">Mệnh – Cục:</strong>{' '}
              {formatMenhCucDisplayText(
                foundationProfile.menhCucAnalysis.label,
                chart.menhCucRelation,
              )}
            </span>
            <button
              type="button"
              onClick={() => setCanLuongModalOpen(true)}
              title="Bấm để xem bài thơ cổ và giải nghĩa Cân Lượng Viên Thiên Cang"
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border-gold bg-card px-2 py-0.5 text-[11px] font-semibold text-gold-soft transition-colors hover:border-gold hover:text-foreground"
            >
              <Scale className="size-3" />
              Cân Lượng: {foundationProfile.canLuongProfile.label}
            </button>
          </div>
        </div>

        {/* z-20: Block 4 — Active Temporal Limits & Notable Patterns */}
        <div className="relative z-20 mt-3 space-y-2 rounded-lg border border-border/75 bg-card/80 px-2.5 py-2 text-xs backdrop-blur-[1px] dark:bg-card/74">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span>
              Xem hạn: <strong>{chart.annualLayer.targetYear}</strong> (
              {chart.annualLayer.yearPillar.label} · {chart.annualLayer.lunarAge} tuổi âm) ·{' '}
              <strong>Tháng {chart.annualLayer.targetLunarMonth} ÂL</strong> (
              {chart.annualLayer.viewLunarMonthPillar.label})
            </span>
            {chart.annualLayer.activeMajorPeriod && (
              <Badge variant="outline" className="text-[0.68rem]">
                ĐV: {chart.annualLayer.activeMajorPeriod.stem} {chart.annualLayer.activeMajorPeriod.branch} (
                {chart.annualLayer.activeMajorPeriod.startAge}–
                {chart.annualLayer.activeMajorPeriod.endAge})
              </Badge>
            )}
          </div>
          <div className="text-[11px] text-muted-foreground">
            Lưu Thái Tuế: <strong className="text-foreground">{chart.annualLayer.luuThaiTuePalaceName}</strong>
            {activeMinorLimitPalace && (
              <>
                {' '}· Tiểu Vận {chart.annualLayer.targetYear}:{' '}
                <strong className="text-foreground">
                  {activeMinorLimitPalace.palaceName} ({activeMinorLimitPalace.branch})
                </strong>
              </>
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
    </div>
  );

  const renderMobilePalaceSheet = () => {
    if (!mobileSheetPalace) return null;
    const p = mobileSheetPalace;
    const meta = p.layeredMeta;
    const { majors, leftGoodStars: goodStars, rightBadStars: badStars } =
      partitionPalaceStarsForDisplay(p);
    const trinePalaces = p.trineBranchIndices.map((idx) => byBranch.get(idx)).filter(Boolean) as PalaceData[];
    const oppPalace = byBranch.get(p.oppositeBranchIndex);

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Chi tiết Cung ${p.palaceName}`}
        className="fixed inset-0 z-[70] flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-4"
        onClick={() => setMobileSheetPalaceKey(null)}
      >
        <div
          className="max-h-[84dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-border-gold bg-card p-4 shadow-2xl sm:rounded-2xl sm:p-5"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="m-0 font-heading text-lg font-bold text-foreground">
                  Cung {p.palaceName} ({meta.palaceStemBranch})
                </h3>
                {p.isThan && (
                  <span className="rounded bg-cinnabar px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                    THÂN
                  </span>
                )}
                {p.hasTuan && (
                  <span className="rounded bg-foreground px-1.5 py-0.5 text-[10px] font-bold text-background">
                    TUẦN
                  </span>
                )}
                {p.hasTriet && (
                  <span className="rounded bg-cinnabar px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                    TRIỆT
                  </span>
                )}
              </div>
              <p className="mt-1 mb-0 text-xs text-muted-foreground">
                Hành {meta.palaceElement} · {meta.zodiacLabel} ({meta.branchGroupLabel}) · Đất{' '}
                <strong className="text-foreground">{meta.changShengStage.name}</strong> ({meta.changShengStage.energyGroup})
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1">
                <span className="rounded border border-border-gold bg-accent/60 px-1.5 py-0.5 text-[10px] font-semibold text-gold-soft">
                  {meta.majorPeriodPalaceName} ({meta.majorPeriodRange})
                </span>
                <span className="rounded border border-cinnabar/35 bg-cinnabar-soft/60 px-1.5 py-0.5 text-[10px] font-semibold text-cinnabar-text">
                  {meta.annualPalaceName}
                </span>
                <span className="rounded border border-border bg-card-soft px-1.5 py-0.5 text-[10px] font-medium text-foreground">
                  TV: {meta.minorLimitBranch} ({meta.minorLimitPalaceName})
                </span>
                <span className="rounded border border-border-gold bg-card px-1.5 py-0.5 text-[10px] font-medium text-gold-soft">
                  Th{meta.lunarMonthNumber} ({meta.lunarMonthStemBranch})
                </span>
              </div>
            </div>
            <button
              type="button"
              aria-label="Đóng chi tiết cung"
              onClick={() => setMobileSheetPalaceKey(null)}
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card-soft text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="mt-3 space-y-3 text-xs">
            {/* Chính tinh */}
            <div className="rounded-xl border border-border-gold/70 bg-accent/35 p-3">
              <div className="mb-1.5 text-[11px] font-bold tracking-wider text-gold-soft uppercase">
                Chính Tinh Tọa Thủ
              </div>
              {majors.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {majors.map((s) => (
                    <span
                      key={s.id}
                      className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-border-gold bg-card px-2.5 py-1 font-heading text-sm font-bold text-foreground"
                    >
                      {s.name}
                      {s.brightness && <span className="text-xs text-gold-soft">({s.brightness})</span>}
                      {renderUnifiedTransformationPills(s.transformations, {
                        showTuHoaBadges: true,
                        showMajorPeriodLayer: true,
                        showAnnualLayer: true,
                      })}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="m-0 italic text-muted-foreground">
                  Vô Chính Diệu
                  {p.borrowedMajorStars && p.borrowedMajorStars.length > 0
                    ? ` — tham chiếu đối cung (${p.borrowedMajorStars[0].fromBranch}): ${p.borrowedMajorStars.map((b) => `${b.name}(${b.brightness || '—'})`).join(', ')}`
                    : ''}
                </p>
              )}
            </div>

            {/* Cát tinh & Sát tinh */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-border bg-card-soft/50 p-3">
                <div className="mb-1.5 text-[11px] font-bold text-gold-soft uppercase">
                  Cát &amp; Phụ Tinh ({goodStars.length})
                </div>
                <div className="flex flex-wrap gap-1">
                  {goodStars.map((s) => (
                    <span key={s.id} className="inline-flex items-center gap-1 rounded bg-card px-1.5 py-0.5 text-[11px] text-foreground">
                      {s.name}
                      {s.brightness ? ` (${s.brightness})` : ''}
                      {renderUnifiedTransformationPills(s.transformations, {
                        showTuHoaBadges: true,
                        showMajorPeriodLayer: true,
                        showAnnualLayer: true,
                      })}
                    </span>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-border bg-card-soft/50 p-3">
                <div className="mb-1.5 text-[11px] font-bold text-cinnabar-text uppercase">
                  Sát &amp; Lưu Tâm ({badStars.length})
                </div>
                <div className="flex flex-wrap gap-1">
                  {badStars.map((s) => (
                    <span
                      key={s.id}
                      className="inline-flex items-center gap-1 rounded bg-cinnabar-soft/55 px-1.5 py-0.5 text-[11px] text-cinnabar-text"
                    >
                      {s.name}
                      {s.brightness ? ` (${s.brightness})` : ''}
                      {renderUnifiedTransformationPills(s.transformations, {
                        showTuHoaBadges: true,
                        showMajorPeriodLayer: true,
                        showAnnualLayer: true,
                      })}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Phi Hóa 4 chiều gọn */}
            <div className="rounded-xl border border-border bg-card-soft/45 p-2.5 text-[11px]">
              <div className="mb-1 font-semibold text-foreground">
                Phi Hóa từ Can {meta.palaceFlyingStars.sourceStem}:
              </div>
              <div className="grid grid-cols-2 gap-1 text-muted-foreground">
                <span>Lộc ({meta.palaceFlyingStars.loc.star}) → <strong className="text-foreground">{meta.palaceFlyingStars.loc.targetPalace}</strong></span>
                <span>Quyền ({meta.palaceFlyingStars.quyen.star}) → <strong className="text-foreground">{meta.palaceFlyingStars.quyen.targetPalace}</strong></span>
                <span>Khoa ({meta.palaceFlyingStars.khoa.star}) → <strong className="text-foreground">{meta.palaceFlyingStars.khoa.targetPalace}</strong></span>
                <span>Kỵ ({meta.palaceFlyingStars.ky.star}) → <strong className="text-cinnabar-text">{meta.palaceFlyingStars.ky.targetPalace}</strong></span>
              </div>
            </div>

            {/* Liên kết Tam Phương Tứ Chính */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-muted-foreground">Liên cung:</span>
              {trinePalaces.map((tp) => (
                <button
                  key={tp.palaceKey}
                  type="button"
                  onClick={() => {
                    onSelectPalace(tp.palaceKey);
                    setMobileSheetPalaceKey(tp.palaceKey);
                  }}
                  className="rounded-md border border-gold/60 bg-accent px-2 py-1 text-[11px] font-semibold text-foreground"
                >
                  Tam hợp: {tp.palaceName}
                </button>
              ))}
              {oppPalace && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectPalace(oppPalace.palaceKey);
                    setMobileSheetPalaceKey(oppPalace.palaceKey);
                  }}
                  className="rounded-md border border-cinnabar/50 bg-cinnabar-soft px-2 py-1 text-[11px] font-semibold text-cinnabar-text"
                >
                  Xung chiếu: {oppPalace.palaceName}
                </button>
              )}
            </div>

            <Button
              type="button"
              onClick={() => {
                setMobileSheetPalaceKey(null);
                onOpenMobileInspector?.(p.palaceKey);
              }}
              className="h-11 w-full rounded-xl text-xs font-semibold"
            >
              Xem phân tích &amp; Luận giải chuyên sâu Cung {p.palaceName}
            </Button>
          </div>
        </div>
      </div>
    );
  };

  const activeAspectExportOptions = useMemo(
    () => ({
      focalPalaceKey: focalPalace.palaceKey,
      showTriangle,
      showSixHarmony,
      showFlyingStars: showFlyingStarsLayer,
    }),
    [focalPalace.palaceKey, showTriangle, showSixHarmony, showFlyingStarsLayer],
  );

  const renderAspectToggleGroup = () => (
    <div
      role="group"
      aria-label="Đường chiếu sao trên lá số"
      data-testid="chart-aspect-toggles"
      className="flex flex-wrap items-center gap-1"
    >
      <button
        type="button"
        aria-pressed={showTriangle}
        onClick={() => toggleLayerOption('showLinks')}
        title="Bật/tắt Tam giác Tam Hợp & trục Xung Chiếu (Tam Phương Tứ Chính)"
        className={cn(
          'inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors sm:min-h-[34px]',
          showTriangle
            ? 'border-[#9A6B2F] bg-accent text-foreground shadow-2xs dark:border-[#E3B86A]'
            : 'border-border bg-card text-muted-foreground hover:border-gold hover:text-foreground',
        )}
      >
        <span
          aria-hidden="true"
          className="inline-block size-2 rounded-full bg-[#A82424] dark:bg-[#F07167]"
        />
        <span>Tam giác</span>
      </button>
      <button
        type="button"
        aria-pressed={showSixHarmony}
        onClick={() => toggleLayerOption('showSixHarmony')}
        title="Bật/tắt đường chiếu Nhị Hợp"
        className={cn(
          'inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors sm:min-h-[34px]',
          showSixHarmony
            ? 'border-[#1F6F68] bg-[#1F6F68]/12 text-foreground shadow-2xs dark:border-[#4FD1C5] dark:bg-[#4FD1C5]/15'
            : 'border-border bg-card text-muted-foreground hover:border-gold hover:text-foreground',
        )}
      >
        <span
          aria-hidden="true"
          className="inline-block size-2 rounded-full bg-[#1F6F68] dark:bg-[#4FD1C5]"
        />
        <span>Nhị hợp</span>
      </button>
      <button
        type="button"
        aria-pressed={showFlyingStarsLayer}
        onClick={() => toggleLayerOption('showFlyingStarsLayer')}
        title="Bật/tắt 4 mũi tên Phi Hóa (Lộc – Quyền – Khoa – Kỵ)"
        className={cn(
          'inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors sm:min-h-[34px]',
          showFlyingStarsLayer
            ? 'border-primary bg-primary/12 text-primary shadow-2xs'
            : 'border-border bg-card text-muted-foreground hover:border-gold hover:text-foreground',
        )}
      >
        <span aria-hidden="true" className="inline-block size-2 rounded-full bg-[#0F766E]" />
        <span>Phi Hóa</span>
      </button>
    </div>
  );

  const renderViewModeBar = (showMobileZoomControls: boolean) => (
    <div
      data-testid="chart-view-mode-bar"
      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-gold bg-card-soft/85 p-2 text-xs"
    >
      {/* Group 1: Mode Switcher [Lá Số Đầy Đủ | Xem Từng Cung] + Zoom Controls */}
      <div className="flex flex-wrap items-center gap-1.5">
        <div
          role="group"
          aria-label="Chế độ xem lá số"
          className="inline-flex rounded-lg border border-border bg-card p-0.5"
        >
          <button
            type="button"
            aria-pressed={viewMode === 'full-chart'}
            onClick={() => {
              setViewMode('full-chart');
              setFitMode();
            }}
            className={cn(
              'inline-flex min-h-[38px] items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition-colors sm:min-h-[34px]',
              viewMode === 'full-chart'
                ? 'bg-primary text-primary-foreground shadow-2xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <LayoutGrid className="size-3.5" aria-hidden="true" />
            <span>Lá Số Đầy Đủ</span>
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'single-palace'}
            onClick={() => setViewMode('single-palace')}
            className={cn(
              'inline-flex min-h-[38px] items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition-colors sm:min-h-[34px]',
              viewMode === 'single-palace'
                ? 'bg-primary text-primary-foreground shadow-2xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <List className="size-3.5" aria-hidden="true" />
            <span>Xem Từng Cung</span>
          </button>
        </div>

        {/* Mobile / Tablet 1-Tap Zoom Controls: Vừa khung | 100% | -/+ | Toàn màn hình | PNG */}
        {showMobileZoomControls && viewMode === 'full-chart' && (
          <div
            role="group"
            aria-label="Thu phóng khung lá số"
            data-testid="chart-zoom-controls"
            className="flex flex-wrap items-center gap-1"
          >
            <button
              type="button"
              aria-pressed={mobileZoomMode === 'fit'}
              onClick={setFitMode}
              className={cn(
                'inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors',
                mobileZoomMode === 'fit'
                  ? 'border-gold bg-accent text-foreground shadow-2xs'
                  : 'border-border bg-card text-muted-foreground hover:border-gold hover:text-foreground',
              )}
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              <span>Vừa khung</span>
            </button>
            <button
              type="button"
              aria-pressed={mobileZoomMode === 'actual'}
              onClick={setActual100Mode}
              className={cn(
                'inline-flex min-h-[38px] shrink-0 items-center justify-center rounded-lg border px-2.5 text-[11px] font-semibold transition-colors',
                mobileZoomMode === 'actual'
                  ? 'border-gold bg-accent text-foreground shadow-2xs'
                  : 'border-border bg-card text-muted-foreground hover:border-gold hover:text-foreground',
              )}
            >
              100%
            </button>
            <button
              type="button"
              aria-label="Thu nhỏ lá số"
              onClick={() => stepZoom(-0.25)}
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground hover:border-gold"
            >
              <ZoomOut className="size-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Phóng to lá số"
              onClick={() => stepZoom(0.25)}
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground hover:border-gold"
            >
              <ZoomIn className="size-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Xem toàn màn hình"
              onClick={() => setIsFullscreenModal(true)}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-lg border border-border-gold bg-accent/80 px-2.5 text-[11px] font-semibold text-foreground hover:bg-accent"
            >
              <Maximize2 className="size-3.5" aria-hidden="true" />
              <span>Toàn màn hình</span>
            </button>
            <button
              type="button"
              aria-label="Tải ảnh lá số PNG"
              onClick={() => void exportZiWeiChartPng(chart, activeAspectExportOptions)}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-lg bg-primary px-2.5 text-[11px] font-semibold text-primary-foreground"
            >
              <ImageIcon className="size-3.5" aria-hidden="true" />
              <span>PNG</span>
            </button>
          </div>
        )}

        {/* Desktop Compact Zoom Controls (- / 100% / +) */}
        {!showMobileZoomControls && viewMode === 'full-chart' && onUpdateDisplayOptions && (
          <div
            role="group"
            aria-label="Thu phóng khung lá số"
            data-testid="chart-zoom-controls"
            className="inline-flex items-center rounded-lg border border-border bg-card"
          >
            <button
              type="button"
              aria-label="Thu nhỏ lá số"
              onClick={() =>
                onUpdateDisplayOptions((prev) => ({
                  ...prev,
                  zoomScale: Math.max(0.85, Number(((prev.zoomScale ?? 1) - 0.05).toFixed(2))),
                }))
              }
              className="inline-flex size-8 items-center justify-center text-muted-foreground hover:text-foreground"
            >
              <ZoomOut className="size-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              title="Đặt lại cỡ 100%"
              onClick={() => onUpdateDisplayOptions((prev) => ({ ...prev, zoomScale: 1 }))}
              className="px-1.5 font-mono text-[11px] font-semibold text-foreground hover:text-primary"
            >
              {Math.round(zoomScale * 100)}%
            </button>
            <button
              type="button"
              aria-label="Phóng to lá số"
              onClick={() =>
                onUpdateDisplayOptions((prev) => ({
                  ...prev,
                  zoomScale: Math.min(1.15, Number(((prev.zoomScale ?? 1) + 0.05).toFixed(2))),
                }))
              }
              className="inline-flex size-8 items-center justify-center text-muted-foreground hover:text-foreground"
            >
              <ZoomIn className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* Group 2: 1-Tap Aspect Line Toggles: Tam giác (default ON) | Nhị hợp | Phi Hóa */}
      {viewMode === 'full-chart' && renderAspectToggleGroup()}
    </div>
  );

  const renderSinglePalaceView = () => {
    const activeScoreInfo = palaceScoreReport.byPalace[selected.palaceKey];
    const activeMeta = selected.layeredMeta;
    const {
      majors: activeMajors,
      leftGoodStars: activeGoodStars,
      rightBadStars: activeBadStars,
    } = partitionPalaceStarsForDisplay(selected);
    const activeTrines = selected.trineBranchIndices
      .map((idx) => byBranch.get(idx))
      .filter(Boolean) as PalaceData[];
    const activeOpp = byBranch.get(selected.oppositeBranchIndex);

    return (
      <div data-testid="single-palace-view" className="space-y-3">
        {/* Compact Thiên Bàn Summary Card */}
        <div className="oriental-card-gold relative overflow-hidden p-3.5 text-xs">
          <div className="flex items-start justify-between gap-2 border-b border-border/70 pb-2">
            <div className="min-w-0">
              <p className="m-0 text-[10px] font-bold tracking-[0.16em] text-gold-soft uppercase">
                Thiên Bàn · {chart.ruleProfile.name}
              </p>
              <h2 className="mt-0.5 mb-0 truncate font-heading text-base font-bold text-foreground">
                {chart.input.fullName || 'Lá Số Tử Vi'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setCanLuongModalOpen(true)}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-border-gold bg-card px-2 py-1 text-[11px] font-semibold text-gold-soft"
            >
              <Scale className="size-3" />
              {foundationProfile.canLuongProfile.label}
            </button>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-x-2.5 gap-y-1 text-[11px]">
            <div className="truncate">
              <span className="text-muted-foreground">Mệnh:</span>{' '}
              <strong className="text-foreground">{chart.banMenh.name}</strong>
            </div>
            <div className="truncate">
              <span className="text-muted-foreground">Cục:</span>{' '}
              <strong className="text-primary">{chart.cuc.name}</strong>
            </div>
            <div className="truncate">
              <span className="text-muted-foreground">Âm lịch:</span>{' '}
              <strong>
                {chart.lunarDate.day}/{chart.lunarDate.month}/{chart.lunarDate.year} ({chart.pillars.year.label})
              </strong>
            </div>
            <div className="truncate">
              <span className="text-muted-foreground">Thân cư:</span>{' '}
              <strong>{chart.thanCuPalaceName}</strong>
            </div>
            <div className="col-span-2 flex flex-wrap items-center justify-between gap-1 pt-0.5">
              <span className="text-muted-foreground">
                Hạn <strong className="text-foreground">{chart.annualLayer.targetYear}</strong> ·{' '}
                {chart.annualLayer.lunarAge}t · Th{chart.annualLayer.targetLunarMonth} ÂL
              </span>
              <button
                type="button"
                onClick={() => onSelectPalace(foundationProfile.laiNhanPalace.palaceKey)}
                className="rounded border border-gold/70 bg-accent/65 px-1.5 py-0.5 text-[10px] font-bold text-foreground"
              >
                Lai Nhân: {foundationProfile.laiNhanPalace.palaceName}
              </button>
            </div>
          </div>
        </div>

        {/* 12-Palace Quick Selector Grid */}
        <div
          data-testid="mobile-smart-palace-grid"
          className="grid grid-cols-3 gap-1.5 sm:grid-cols-4"
        >
          {chart.palaces.map((p) => {
            const isSel = p.palaceKey === selected.palaceKey;
            const sc = palaceScoreReport.byPalace[p.palaceKey];
            const isRisk = sc?.riskLevel === 'critical' || sc?.riskLevel === 'high';
            return (
              <button
                key={p.palaceKey}
                type="button"
                aria-pressed={isSel}
                onClick={() => onSelectPalace(p.palaceKey)}
                className={cn(
                  'flex min-h-[50px] flex-col items-start justify-between rounded-xl border px-2 py-1.5 text-left transition-colors',
                  isSel
                    ? 'border-2 border-primary bg-primary/12 text-foreground shadow-xs'
                    : 'border-border bg-card text-foreground hover:border-gold',
                )}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span className="truncate font-heading text-[11px] font-bold">
                    {p.palaceName}
                  </span>
                  {p.isThan && (
                    <span className="shrink-0 rounded bg-cinnabar px-1 py-[1px] text-[8.5px] font-bold text-primary-foreground">
                      THÂN
                    </span>
                  )}
                </div>
                <div className="flex w-full items-center justify-between gap-1 text-[10px] text-muted-foreground">
                  <span>{p.branch}</span>
                  {sc && (
                    <span
                      className={cn(
                        'font-bold',
                        isRisk
                          ? 'text-cinnabar-text'
                          : sc.isTopBest
                            ? 'text-gold-soft'
                            : 'text-muted-foreground',
                      )}
                    >
                      {isRisk ? '⚠ ' : ''}
                      {sc.score}đ
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Palace Crisp Detail Card (100% of stars) */}
        <article className="rounded-2xl border-2 border-primary/80 bg-card p-3.5 shadow-sm">
          <div className="flex items-start justify-between gap-2 border-b border-border pb-2.5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="m-0 font-heading text-base font-bold text-foreground">
                  Cung {selected.palaceName}
                </h3>
                <span className="text-xs font-medium text-muted-foreground">
                  ({activeMeta.palaceStemBranch} · {selected.element})
                </span>
                {selected.isThan && (
                  <span className="rounded bg-cinnabar px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                    THÂN
                  </span>
                )}
                {selected.hasTuan && (
                  <span className="rounded bg-foreground px-1.5 py-0.5 text-[10px] font-bold text-background">
                    TUẦN
                  </span>
                )}
                {selected.hasTriet && (
                  <span className="rounded bg-cinnabar px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                    TRIỆT
                  </span>
                )}
              </div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">
                ĐV {activeMeta.majorPeriodRange} tuổi · Đất {activeMeta.changShengStage.name} ·{' '}
                {activeMeta.majorPeriodPalaceName}
              </div>
            </div>
            {activeScoreInfo && (
              <span
                className={cn(
                  'shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-bold',
                  activeScoreInfo.riskLevel === 'critical' || activeScoreInfo.riskLevel === 'high'
                    ? 'border-cinnabar/60 bg-cinnabar-soft text-cinnabar-text'
                    : 'border-border-gold bg-accent/60 text-foreground',
                )}
              >
                {activeScoreInfo.score}đ
              </span>
            )}
          </div>

          <div className="mt-2.5 space-y-2.5 text-xs">
            {/* Chính tinh */}
            <div className="flex flex-wrap gap-1.5">
              {activeMajors.length > 0 ? (
                activeMajors.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleStarPick(s, selected.palaceKey)}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-border-gold bg-accent/45 px-2.5 py-1 font-heading text-xs font-bold text-foreground"
                  >
                    <span>{s.name}</span>
                    {s.brightness && <span className="text-[11px] text-gold-soft">({s.brightness})</span>}
                    {renderUnifiedTransformationPills(s.transformations, {
                      showTuHoaBadges,
                      showMajorPeriodLayer,
                      showAnnualLayer: options.showAnnualLayer,
                    })}
                  </button>
                ))
              ) : (
                <span className="italic text-muted-foreground">
                  Vô Chính Diệu
                  {selected.borrowedMajorStars && selected.borrowedMajorStars.length > 0
                    ? ` — Mượn từ ${selected.borrowedMajorStars[0].fromPalaceName} (${selected.borrowedMajorStars[0].fromBranch}): ${selected.borrowedMajorStars.map((b) => `${b.name}(${b.brightness || '—'})`).join(', ')}`
                    : ''}
                </span>
              )}
            </div>

            {/* 100% Cát tinh & Sát/Bại tinh */}
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-card-soft/65 p-2">
                <div className="mb-1 text-[10px] font-bold text-gold-soft uppercase">
                  Cát &amp; Phụ Tinh ({activeGoodStars.length})
                </div>
                <div className="space-y-1 text-[11px] leading-snug text-foreground">
                  {activeGoodStars.length > 0
                    ? activeGoodStars.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => handleStarPick(s, selected.palaceKey)}
                          className="flex w-full flex-wrap items-center gap-1 text-left hover:text-gold-soft"
                        >
                          <span>
                            {s.name}
                            {s.brightness ? ` (${s.brightness})` : ''}
                          </span>
                          {renderUnifiedTransformationPills(s.transformations, {
                            showTuHoaBadges,
                            showMajorPeriodLayer,
                            showAnnualLayer: options.showAnnualLayer,
                          })}
                        </button>
                      ))
                    : '—'}
                </div>
              </div>
              <div className="rounded-lg bg-cinnabar-soft/25 p-2">
                <div className="mb-1 text-[10px] font-bold text-cinnabar-text uppercase">
                  Sát &amp; Bại Tinh ({activeBadStars.length})
                </div>
                <div className="space-y-1 text-[11px] leading-snug text-cinnabar-text">
                  {activeBadStars.length > 0
                    ? activeBadStars.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => handleStarPick(s, selected.palaceKey)}
                          className="flex w-full flex-wrap items-center gap-1 text-left"
                        >
                          <span>
                            {s.name}
                            {s.brightness ? ` (${s.brightness})` : ''}
                          </span>
                          {renderUnifiedTransformationPills(s.transformations, {
                            showTuHoaBadges,
                            showMajorPeriodLayer,
                            showAnnualLayer: options.showAnnualLayer,
                          })}
                        </button>
                      ))
                    : '—'}
                </div>
              </div>
            </div>

            {/* Tam Phương Tứ Chính Quick Jump */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-semibold text-muted-foreground">Liên cung:</span>
              {activeTrines.map((tp) => (
                <button
                  key={tp.palaceKey}
                  type="button"
                  onClick={() => onSelectPalace(tp.palaceKey)}
                  className="min-h-[32px] rounded-md border border-gold/60 bg-accent/60 px-2 py-0.5 text-[11px] font-semibold text-foreground"
                >
                  Tam hợp: {tp.palaceName}
                </button>
              ))}
              {activeOpp && (
                <button
                  type="button"
                  onClick={() => onSelectPalace(activeOpp.palaceKey)}
                  className="min-h-[32px] rounded-md border border-cinnabar/45 bg-cinnabar-soft/70 px-2 py-0.5 text-[11px] font-semibold text-cinnabar-text"
                >
                  Xung: {activeOpp.palaceName}
                </button>
              )}
            </div>

            {onOpenMobileInspector && (
              <Button
                type="button"
                size="sm"
                onClick={() => onOpenMobileInspector(selected.palaceKey)}
                className="min-h-[44px] w-full bg-primary text-xs font-semibold text-primary-foreground"
              >
                Mở Luận Giải &amp; Hỏi Đáp Cung {selected.palaceName}
              </Button>
            )}
          </div>
        </article>
      </div>
    );
  };

  // MOBILE / TABLET (< 1024px): ALWAYS default to full traditional 4×4 ring (Fit-to-Width / 100% 2D-scroll / Fullscreen)
  if (isCompactViewport) {
    const fitHeight = Math.ceil(canvasNaturalHeight * fitScale) + 8;
    const customHeight = Math.ceil(canvasNaturalHeight * effectiveMobileScale) + 8;

    return (
      <div ref={containerRef} className="w-full max-w-full space-y-2.5 overflow-x-clip">
        {!hideEmbeddedTemporalBar && renderTemporalAndLayerControlsBar()}
        {renderViewModeBar(true)}

        {viewMode === 'full-chart' ? (
          <div className="space-y-1.5">
            <p className="m-0 text-center text-[11px] text-muted-foreground">
              {mobileZoomMode === 'actual'
                ? 'Đang ở cỡ 100% — Vuốt ngang/dọc trong khung để đọc rõ từng sao · Chạm vào cung để mở Luận giải'
                : 'Chạm trực tiếp vào bất kỳ cung nào để mở Luận giải · Chạm "100%" hoặc chụm 2 ngón để phóng to'}
            </p>

            {mobileZoomMode === 'actual' ? (
              /* 100% Crisp Native 2D-Scroll Viewport (Zero horizontal page overflow) */
              <div
                data-testid="mobile-full-chart-viewport"
                data-zoom-mode="actual"
                className="relative max-h-[76dvh] w-full overflow-auto rounded-xl border border-border-gold bg-card-soft/30 p-1.5"
                style={{
                  WebkitOverflowScrolling: 'touch',
                  overscrollBehavior: 'contain',
                  touchAction: 'pan-x pan-y',
                }}
              >
                {renderTraditional4x4Grid(true)}
              </div>
            ) : (
              /* Vừa màn hình (Default) & Custom Pinch-Zoom Viewport */
              <div
                data-testid="mobile-full-chart-viewport"
                data-zoom-mode={mobileZoomMode}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                className="relative w-full overflow-hidden rounded-xl border border-border-gold bg-card-soft/30"
                style={{
                  height: `${Math.max(320, mobileZoomMode === 'fit' ? fitHeight : Math.min(customHeight, Math.round(fitHeight * 1.65)))}px`,
                  touchAction: mobileZoomMode === 'custom' && userZoomMultiplier > 1.04 ? 'none' : 'pan-y',
                }}
              >
                <div
                  className="origin-top-left will-change-transform"
                  style={{
                    transform: `translate3d(${panOffset.x}px, ${panOffset.y}px, 0) scale(${effectiveMobileScale})`,
                    width: `${BASE_CANVAS_WIDTH}px`,
                  }}
                >
                  {renderTraditional4x4Grid(true)}
                </div>
              </div>
            )}
            <ChartAspectLegendBar
              focalPalace={focalPalace}
              showTriangle={showTriangle}
              showSixHarmony={showSixHarmony}
              showFlyingStars={showFlyingStarsLayer}
              starComboLabel={starAspectHighlight.comboLabelVi}
            />
          </div>
        ) : (
          renderSinglePalaceView()
        )}

        {showFlyingStarsLayer && (
          <FlyingStarLegendBar
            chart={chart}
            sourcePalaceKey={selectedPalaceKey}
            onSelectPalace={handlePalaceClick}
          />
        )}

        {/* Fullscreen Interactive Modal on Mobile */}
        {isFullscreenModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Toàn cảnh Lá số 12 cung toàn màn hình"
            className="fixed inset-0 z-[65] flex h-[100dvh] flex-col bg-background safe-pt safe-pb"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-3 py-2.5">
              <strong className="truncate font-heading text-sm text-foreground">
                Lá Số 4×4 — {chart.input.fullName || 'Mệnh Chủ'}
              </strong>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={setFitMode}
                  className={cn(
                    'rounded-lg border px-2 py-1 text-xs font-semibold',
                    mobileZoomMode === 'fit'
                      ? 'border-gold bg-accent text-foreground'
                      : 'border-border bg-card-soft text-muted-foreground',
                  )}
                >
                  Vừa khung
                </button>
                <button
                  type="button"
                  onClick={setActual100Mode}
                  className={cn(
                    'rounded-lg border px-2 py-1 text-xs font-semibold',
                    mobileZoomMode === 'actual'
                      ? 'border-gold bg-accent text-foreground'
                      : 'border-border bg-card-soft text-muted-foreground',
                  )}
                >
                  100%
                </button>
                <button
                  type="button"
                  onClick={() => stepZoom(-0.3)}
                  className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card-soft"
                  aria-label="Thu nhỏ"
                >
                  <ZoomOut className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => stepZoom(0.3)}
                  className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card-soft"
                  aria-label="Phóng to"
                >
                  <ZoomIn className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void exportZiWeiChartPng(chart, activeAspectExportOptions)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-primary px-2.5 text-xs font-semibold text-primary-foreground"
                >
                  <ImageIcon className="size-3.5" />
                  PNG
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsFullscreenModal(false);
                    setFitMode();
                  }}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-card-soft px-2.5 text-xs font-semibold"
                >
                  <Minimize2 className="size-3.5" />
                  Đóng
                </button>
              </div>
              <div className="w-full pt-1">{renderAspectToggleGroup()}</div>
            </div>
            <div
              onTouchStart={mobileZoomMode === 'actual' ? undefined : handleTouchStart}
              onTouchMove={mobileZoomMode === 'actual' ? undefined : handleTouchMove}
              onTouchEnd={mobileZoomMode === 'actual' ? undefined : handleTouchEnd}
              className="relative flex-1 overflow-auto p-2"
              style={{
                WebkitOverflowScrolling: 'touch',
                touchAction:
                  mobileZoomMode === 'actual'
                    ? 'pan-x pan-y'
                    : userZoomMultiplier > 1.04
                      ? 'none'
                      : 'pan-y',
              }}
            >
              {mobileZoomMode === 'actual' ? (
                renderTraditional4x4Grid(true)
              ) : (
                <div
                  className="origin-top-left will-change-transform"
                  style={{
                    transform: `translate3d(${panOffset.x}px, ${panOffset.y}px, 0) scale(${effectiveMobileScale})`,
                    width: `${BASE_CANVAS_WIDTH}px`,
                  }}
                >
                  {renderTraditional4x4Grid(true)}
                </div>
              )}
            </div>
            <div className="border-t border-border bg-card px-3 py-1.5">
              <ChartAspectLegendBar
                focalPalace={focalPalace}
                showTriangle={showTriangle}
                showSixHarmony={showSixHarmony}
                showFlyingStars={showFlyingStarsLayer}
                starComboLabel={starAspectHighlight.comboLabelVi}
              />
            </div>
          </div>
        )}

        {renderMobilePalaceSheet()}
        {renderCanLuongModal()}
      </div>
    );
  }

  // DESKTOP (>= 1024px): Native 4×4 Traditional Ring Grid (Default) + Optional Single-Palace Reader
  return (
    <div ref={containerRef} className="space-y-2.5">
      {!hideEmbeddedTemporalBar && renderTemporalAndLayerControlsBar()}
      {renderViewModeBar(false)}
      {viewMode === 'full-chart' ? (
        <>
          <div
            className="relative origin-top-left transition-transform"
            style={
              zoomScale !== 1
                ? { transform: `scale(${zoomScale})`, width: `${100 / zoomScale}%` }
                : undefined
            }
          >
            {renderTraditional4x4Grid(false)}
          </div>
          <ChartAspectLegendBar
            focalPalace={focalPalace}
            showTriangle={showTriangle}
            showSixHarmony={showSixHarmony}
            showFlyingStars={showFlyingStarsLayer}
            starComboLabel={starAspectHighlight.comboLabelVi}
          />
        </>
      ) : (
        renderSinglePalaceView()
      )}
      {showFlyingStarsLayer && (
        <FlyingStarLegendBar
          chart={chart}
          sourcePalaceKey={selectedPalaceKey}
          onSelectPalace={handlePalaceClick}
        />
      )}
      {renderCanLuongModal()}
    </div>
  );
};

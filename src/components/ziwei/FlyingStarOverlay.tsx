import React, { useMemo } from 'react';
import { ArrowRight, Compass, Sparkles } from 'lucide-react';
import type { PalaceKey, TransformationType, ZiWeiChart } from '@/lib/ziwei';
import { cn } from '@/lib/utils';

/**
 * 4×4 Traditional ZiWei Grid Coordinates (row 0..3, col 0..3) matching `NatalChartGrid`.
 * Branch index: 0=Tý .. 11=Hợi.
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

export interface FlyingStarVisualArrow {
  key: 'loc' | 'quyen' | 'khoa' | 'ky';
  transformation: TransformationType;
  shortLabel: string;
  starName: string;
  sourcePalaceKey: PalaceKey;
  sourcePalaceName: string;
  sourceBranchIdx: number;
  sourceStem: string;
  targetPalaceKey: PalaceKey;
  targetPalaceName: string;
  targetBranch: string;
  targetBranchIdx: number;
  isSelf: boolean;
  isOppositeSelf: boolean;
  color: string;
  badgeClass: string;
  dotClass: string;
  causalSummaryVi: string;
}

/**
 * Semantic color coding for the 4 Flying Star (Phi Hóa) vectors:
 * - Hóa Lộc: Xanh ngọc (Jade/Emerald Teal)
 * - Hóa Quyền: Đỏ son (Cinnabar Crimson)
 * - Hóa Khoa: Lam bảo / Vàng đồng (Sapphire Blue)
 * - Hóa Kỵ: Tím trầm (Deep Plum Purple)
 */
export const FLYING_STAR_THEME: Record<
  'loc' | 'quyen' | 'khoa' | 'ky',
  {
    shortLabel: string;
    color: string;
    badgeClass: string;
    dotClass: string;
    meaningShort: string;
  }
> = {
  loc: {
    shortLabel: 'H.Lộc',
    color: '#0F766E',
    badgeClass:
      'border-teal-700/40 bg-teal-700/12 text-teal-800 dark:border-teal-400/40 dark:bg-teal-500/15 dark:text-teal-300',
    dotClass: 'bg-teal-700 dark:bg-teal-400',
    meaningShort: 'Duyên khởi, tài khí & thuận lợi chảy về',
  },
  quyen: {
    shortLabel: 'H.Quyền',
    color: '#B91C1C',
    badgeClass:
      'border-red-700/40 bg-red-700/12 text-red-800 dark:border-red-400/40 dark:bg-red-500/15 dark:text-red-300',
    dotClass: 'bg-red-700 dark:bg-red-400',
    meaningShort: 'Chủ động, quyền lực & sức đẩy thực thi',
  },
  khoa: {
    shortLabel: 'H.Khoa',
    color: '#1D4ED8',
    badgeClass:
      'border-blue-700/40 bg-blue-700/12 text-blue-800 dark:border-blue-400/40 dark:bg-blue-500/15 dark:text-blue-300',
    dotClass: 'bg-blue-700 dark:bg-blue-400',
    meaningShort: 'Quý nhân, uy tín, minh bạch & hóa giải',
  },
  ky: {
    shortLabel: 'H.Kỵ',
    color: '#6D28D9',
    badgeClass:
      'border-purple-700/45 bg-purple-700/12 text-purple-800 dark:border-purple-400/45 dark:bg-purple-500/15 dark:text-purple-300',
    dotClass: 'bg-purple-700 dark:bg-purple-400',
    meaningShort: 'Điểm cố chấp, bận tâm, hao tổn cần hóa giải',
  },
};

function getAnchorPoint(branchIdx: number): { x: number; y: number } {
  const pos = BRANCH_GRID_POS[branchIdx];
  const cx = pos.col * 100 + 50;
  const cy = pos.row * 100 + 50;
  // Pull anchor gently toward the inner border facing the 2×2 center so arrows glide cleanly
  const dx = 200 - cx;
  const dy = 200 - cy;
  const dist = Math.hypot(dx, dy) || 1;
  return {
    x: cx + (dx / dist) * 18,
    y: cy + (dy / dist) * 18,
  };
}

export function buildFlyingStarArrowsForPalace(
  chart: ZiWeiChart,
  sourcePalaceKey: PalaceKey,
): FlyingStarVisualArrow[] {
  const source = chart.palaces.find((p) => p.palaceKey === sourcePalaceKey);
  if (!source?.layeredMeta?.palaceFlyingStars) return [];

  const meta = source.layeredMeta.palaceFlyingStars;
  const deep = chart.flyingStarsByPalace?.[sourcePalaceKey];
  const byKey = new Map(chart.palaces.map((p) => [p.palaceKey, p]));

  const entries: Array<{
    key: 'loc' | 'quyen' | 'khoa' | 'ky';
    arrow: typeof meta.loc;
    causal: string;
  }> = [
    { key: 'loc', arrow: meta.loc, causal: deep?.locTo.causalSummaryVi ?? FLYING_STAR_THEME.loc.meaningShort },
    { key: 'quyen', arrow: meta.quyen, causal: deep?.quyenTo.causalSummaryVi ?? FLYING_STAR_THEME.quyen.meaningShort },
    { key: 'khoa', arrow: meta.khoa, causal: deep?.khoaTo.causalSummaryVi ?? FLYING_STAR_THEME.khoa.meaningShort },
    { key: 'ky', arrow: meta.ky, causal: deep?.kyTo.causalSummaryVi ?? FLYING_STAR_THEME.ky.meaningShort },
  ];

  return entries.map(({ key, arrow, causal }) => {
    const target = byKey.get(arrow.targetPalaceKey);
    const theme = FLYING_STAR_THEME[key];
    return {
      key,
      transformation: arrow.transformation,
      shortLabel: theme.shortLabel,
      starName: arrow.star,
      sourcePalaceKey: source.palaceKey,
      sourcePalaceName: source.palaceName,
      sourceBranchIdx: source.branchIdx,
      sourceStem: meta.sourceStem,
      targetPalaceKey: arrow.targetPalaceKey,
      targetPalaceName: arrow.targetPalace,
      targetBranch: arrow.targetBranch,
      targetBranchIdx: target?.branchIdx ?? source.branchIdx,
      isSelf: arrow.isSelf,
      isOppositeSelf: arrow.isOppositeSelf,
      color: theme.color,
      badgeClass: theme.badgeClass,
      dotClass: theme.dotClass,
      causalSummaryVi: causal,
    };
  });
}

function buildCurveGeometry(
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  fanIndex: number,
  fanTotal: number,
): { pathD: string; labelX: number; labelY: number } {
  const dx = tx - sx;
  const dy = ty - sy;
  const dist = Math.hypot(dx, dy) || 1;
  // Trim start/end slightly so marker tip sits cleanly near destination point
  const startTrim = 8;
  const endTrim = 11;
  const x1 = sx + (dx / dist) * startTrim;
  const y1 = sy + (dy / dist) * startTrim;
  const x2 = tx - (dx / dist) * endTrim;
  const y2 = ty - (dy / dist) * endTrim;

  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;

  // Unit perpendicular vector pointing slightly inward toward (200, 200)
  let nx = -dy / dist;
  let ny = dx / dist;
  const dotCenter = (200 - mx) * nx + (200 - my) * ny;
  if (dotCenter < 0) {
    nx = -nx;
    ny = -ny;
  }

  // Spread curves cleanly when multiple arrows share the same destination palace
  const centeredFan = fanIndex - (fanTotal - 1) / 2;
  const baseBend = Math.min(48, Math.max(18, dist * 0.19));
  const bend = baseBend + centeredFan * 22;

  const cx = mx + nx * bend;
  const cy = my + ny * bend;

  // Quadratic Bézier midpoint at t = 0.52 (slightly past midpoint toward arrow head)
  const t = 0.52;
  const inv = 1 - t;
  const labelX = inv * inv * x1 + 2 * inv * t * cx + t * t * x2;
  const labelY = inv * inv * y1 + 2 * inv * t * cy + t * t * y2;

  return {
    pathD: `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
    labelX,
    labelY,
  };
}

interface FlyingStarSvgOverlayProps {
  chart: ZiWeiChart;
  sourcePalaceKey: PalaceKey;
  className?: string;
}

export const FlyingStarSvgOverlay: React.FC<FlyingStarSvgOverlayProps> = React.memo(({
  chart,
  sourcePalaceKey,
  className,
}) => {
  const arrows = useMemo(
    () => buildFlyingStarArrowsForPalace(chart, sourcePalaceKey),
    [chart, sourcePalaceKey],
  );

  if (arrows.length === 0) return null;

  const sourceAnchor = getAnchorPoint(arrows[0].sourceBranchIdx);

  // Group arrows by targetPalaceKey to fan overlapping trajectories smoothly
  const targetGroups = new Map<PalaceKey, FlyingStarVisualArrow[]>();
  for (const a of arrows) {
    const list = targetGroups.get(a.targetPalaceKey) ?? [];
    list.push(a);
    targetGroups.set(a.targetPalaceKey, list);
  }

  return (
    <svg
      viewBox="0 0 400 400"
      preserveAspectRatio="none"
      aria-label={`Mũi tên Phi Hóa từ cung ${arrows[0].sourcePalaceName}`}
      data-testid="flying-star-svg-overlay"
      style={{ contain: 'layout paint' }}
      className={cn('pointer-events-none absolute inset-0 z-20 h-full w-full', className)}
    >
      <defs>
        {(['loc', 'quyen', 'khoa', 'ky'] as const).map((k) => (
          <marker
            key={k}
            id={`phi-hoa-arrow-${k}`}
            viewBox="0 0 10 10"
            refX="7.5"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.2 L 8.8 5 L 0 8.8 z" fill={FLYING_STAR_THEME[k].color} />
          </marker>
        ))}
      </defs>

      {/* Source Palace Origin Ring */}
      <circle
        cx={sourceAnchor.x}
        cy={sourceAnchor.y}
        r="5.2"
        fill="var(--bg-card)"
        stroke="var(--gold)"
        strokeWidth="2"
      />
      <circle cx={sourceAnchor.x} cy={sourceAnchor.y} r="2.2" fill="var(--cinnabar)" />

      {arrows.map((arrow) => {
        const group = targetGroups.get(arrow.targetPalaceKey) ?? [arrow];
        const fanIndex = group.findIndex((g) => g.key === arrow.key);
        const fanTotal = group.length;

        if (arrow.isSelf) {
          // Graceful self-transformation loop around source anchor
          const loopRadius = 15 + fanIndex * 7;
          const dirX = sourceAnchor.x < 200 ? 1 : -1;
          const dirY = sourceAnchor.y < 200 ? 1 : -1;
          const sx = sourceAnchor.x + dirX * 4;
          const sy = sourceAnchor.y - dirY * 2;
          const ex = sourceAnchor.x - dirX * 2;
          const ey = sourceAnchor.y + dirY * 4;
          const cx1 = sourceAnchor.x + dirX * (loopRadius * 2.1);
          const cy1 = sourceAnchor.y - dirY * loopRadius;
          const cx2 = sourceAnchor.x + dirX * loopRadius;
          const cy2 = sourceAnchor.y + dirY * (loopRadius * 2.1);
          const pathD = `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${cx1.toFixed(1)} ${cy1.toFixed(1)}, ${cx2.toFixed(1)} ${cy2.toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}`;
          const lx = sourceAnchor.x + dirX * (loopRadius + 10);
          const ly = sourceAnchor.y + dirY * (loopRadius + 4);

          return (
            <g key={arrow.key} data-flying-arrow={arrow.key} data-self="true">
              <path
                d={pathD}
                fill="none"
                stroke={arrow.color}
                strokeWidth="2"
                strokeDasharray="3.5 2"
                strokeOpacity="0.92"
                markerEnd={`url(#phi-hoa-arrow-${arrow.key})`}
              />
              <rect
                x={lx - 18}
                y={ly - 6.5}
                width="36"
                height="13"
                rx="4"
                fill="var(--bg-card)"
                fillOpacity="0.94"
                stroke={arrow.color}
                strokeWidth="0.9"
              />
              <text
                x={lx}
                y={ly + 2.8}
                textAnchor="middle"
                fontSize="7.4"
                fontWeight="700"
                fill={arrow.color}
              >
                Tự {arrow.shortLabel.replace('H.', '')}
              </text>
            </g>
          );
        }

        const targetAnchor = getAnchorPoint(arrow.targetBranchIdx);
        const { pathD, labelX, labelY } = buildCurveGeometry(
          sourceAnchor.x,
          sourceAnchor.y,
          targetAnchor.x,
          targetAnchor.y,
          fanIndex,
          fanTotal,
        );

        return (
          <g key={arrow.key} data-flying-arrow={arrow.key} data-target={arrow.targetPalaceKey}>
            {/* Subtle halo underneath for readability across dark/light card borders */}
            <path
              d={pathD}
              fill="none"
              stroke="var(--bg-card)"
              strokeWidth="4.2"
              strokeOpacity="0.65"
              strokeLinecap="round"
            />
            <path
              d={pathD}
              fill="none"
              stroke={arrow.color}
              strokeWidth="2.1"
              strokeOpacity="0.92"
              strokeLinecap="round"
              strokeDasharray={arrow.key === 'ky' ? '6 2.5' : undefined}
              markerEnd={`url(#phi-hoa-arrow-${arrow.key})`}
            />
            <circle
              cx={targetAnchor.x}
              cy={targetAnchor.y}
              r="3"
              fill={arrow.color}
              stroke="var(--bg-card)"
              strokeWidth="1.1"
            />
            <rect
              x={labelX - 15}
              y={labelY - 6.5}
              width="30"
              height="13"
              rx="4"
              fill="var(--bg-card)"
              fillOpacity="0.95"
              stroke={arrow.color}
              strokeWidth="0.9"
            />
            <text
              x={labelX}
              y={labelY + 2.8}
              textAnchor="middle"
              fontSize="7.4"
              fontWeight="700"
              fill={arrow.color}
            >
              {arrow.shortLabel}
            </text>
          </g>
        );
      })}
    </svg>
  );
});
FlyingStarSvgOverlay.displayName = 'FlyingStarSvgOverlay';

interface FlyingStarLegendBarProps {
  chart: ZiWeiChart;
  sourcePalaceKey: PalaceKey;
  onSelectPalace?: (key: PalaceKey) => void;
}

export const FlyingStarLegendBar: React.FC<FlyingStarLegendBarProps> = React.memo(({
  chart,
  sourcePalaceKey,
  onSelectPalace,
}) => {
  const arrows = useMemo(
    () => buildFlyingStarArrowsForPalace(chart, sourcePalaceKey),
    [chart, sourcePalaceKey],
  );
  const sourcePalace = chart.palaces.find((p) => p.palaceKey === sourcePalaceKey);

  if (!sourcePalace || arrows.length === 0) return null;

  return (
    <div
      data-testid="flying-star-legend"
      className="rounded-xl border border-border-gold bg-card px-3.5 py-3 shadow-xs"
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-2">
        <div className="flex items-center gap-2">
          <Compass className="size-4 text-gold-soft" aria-hidden="true" />
          <span className="font-heading text-xs font-bold text-foreground sm:text-sm">
            Dòng Chảy Phi Hóa từ Cung {sourcePalace.palaceName} ({sourcePalace.stem} {sourcePalace.branch})
          </span>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
          <Sparkles className="size-3 text-gold-soft" aria-hidden="true" />
          Bấm vào cung bất kỳ để đổi tâm phát động Phi Hóa
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {arrows.map((arrow) => (
          <button
            key={arrow.key}
            type="button"
            onClick={() => onSelectPalace?.(arrow.targetPalaceKey)}
            className={cn(
              'group flex min-h-[44px] flex-col items-start rounded-lg border px-2.5 py-2 text-left transition-[transform,opacity] duration-150 hover:-translate-y-0.5 motion-reduce:transform-none',
              arrow.badgeClass,
            )}
          >
            <div className="flex w-full items-center justify-between gap-1.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold">
                <span className={cn('size-2 rounded-full', arrow.dotClass)} aria-hidden="true" />
                {arrow.transformation} ({arrow.starName})
              </span>
              {arrow.isSelf && (
                <span className="rounded bg-background/70 px-1 py-0.5 text-[9px] font-bold">
                  Tự Hóa
                </span>
              )}
              {!arrow.isSelf && arrow.isOppositeSelf && (
                <span className="rounded bg-background/70 px-1 py-0.5 text-[9px] font-bold">
                  Xung Đối
                </span>
              )}
            </div>
            <div className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-foreground">
              <ArrowRight className="size-3 shrink-0 opacity-75" aria-hidden="true" />
              <span>
                Cung {arrow.targetPalaceName} ({arrow.targetBranch})
              </span>
            </div>
            <p className="mt-1 mb-0 line-clamp-2 text-[10.5px] leading-snug text-muted-foreground">
              {arrow.causalSummaryVi}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
});
FlyingStarLegendBar.displayName = 'FlyingStarLegendBar';

export default FlyingStarSvgOverlay;


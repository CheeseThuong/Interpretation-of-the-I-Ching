import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { PalaceData, PalaceKey, PlacedStar, ZiWeiChart } from '@/lib/ziwei';
import { buildFlyingStarArrowsForPalace, FLYING_STAR_THEME } from './FlyingStarOverlay';
import { cn } from '@/lib/utils';

export interface BoxRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface AnchorPoint {
  branchIdx: number;
  x: number;
  y: number;
  edge: 'corner' | 'top' | 'right' | 'bottom' | 'left';
}

export interface AspectEdgeSegment {
  fromBranchIdx: number;
  toBranchIdx: number;
  from: AnchorPoint;
  to: AnchorPoint;
}

export interface PalaceAspectGeometry {
  focalBranchIdx: number;
  focal: AnchorPoint;
  trineBranches: [number, number];
  trinePoints: [AnchorPoint, AnchorPoint];
  /** 3 closed triangle edges: Focal→Trine1, Trine1→Trine2, Trine2→Focal */
  triangleEdges: [AspectEdgeSegment, AspectEdgeSegment, AspectEdgeSegment];
  oppositeBranchIdx: number;
  opposite: AnchorPoint;
  oppositeEdge: AspectEdgeSegment;
  sixHarmonyBranchIdx: number;
  sixHarmony: AnchorPoint;
  sixHarmonyEdge: AspectEdgeSegment;
}

/**
 * Exact 12-Palace Inner-Edge Anchoring on the perimeter of the Center 2×2 Thiên Bàn box.
 *
 * 4×4 Traditional Clockwise Earthly Branch layout (0=Tý .. 11=Hợi):
 *   Row 0: Tỵ(5)  Ngọ(6)  Mùi(7)  Thân(8)
 *   Row 1: Thìn(4) [ Thiên Bàn ]  Dậu(9)
 *   Row 2: Mão(3)  [ Thiên Bàn ]  Tuất(10)
 *   Row 3: Dần(2) Sửu(1)  Tý(0)   Hợi(11)
 *
 * - 4 Corner palaces (Tỵ, Thân, Hợi, Dần): anchored at the exact inner corner touching Thiên Bàn.
 * - 8 Side palaces (Ngọ, Mùi, Dậu, Tuất, Tý, Sửu, Mão, Thìn): anchored at the exact midpoint of
 *   the inner edge bordering Thiên Bàn (25% / 75% along that edge, or exact DOM-measured offsets).
 *
 * Because the Thiên Bàn rectangle is convex, 100% of connecting lines & inward Bézier curves
 * stay strictly inside Thiên Bàn and NEVER cut across star text in any of the 12 outer palaces.
 */
export function getPalaceInnerAnchor(
  branchIdx: number,
  box: BoxRect,
  inset = 0,
  customSideRatios?: Partial<Record<number, number>>,
): AnchorPoint {
  const left = box.left + inset;
  const right = box.left + box.width - inset;
  const top = box.top + inset;
  const bottom = box.top + box.height - inset;
  const innerW = Math.max(1, right - left);
  const innerH = Math.max(1, bottom - top);

  const ratio = (idx: number, fallback: number) => {
    const r = customSideRatios?.[idx];
    return typeof r === 'number' && Number.isFinite(r) ? Math.max(0.08, Math.min(0.92, r)) : fallback;
  };

  switch (((branchIdx % 12) + 12) % 12) {
    // 4 Inner Corners
    case 5: // Tỵ (top-left)
      return { branchIdx: 5, x: left, y: top, edge: 'corner' };
    case 8: // Thân (top-right)
      return { branchIdx: 8, x: right, y: top, edge: 'corner' };
    case 11: // Hợi (bottom-right)
      return { branchIdx: 11, x: right, y: bottom, edge: 'corner' };
    case 2: // Dần (bottom-left)
      return { branchIdx: 2, x: left, y: bottom, edge: 'corner' };

    // 2 Top-Edge Midpoints
    case 6: // Ngọ (col 1)
      return { branchIdx: 6, x: left + innerW * ratio(6, 0.25), y: top, edge: 'top' };
    case 7: // Mùi (col 2)
      return { branchIdx: 7, x: left + innerW * ratio(7, 0.75), y: top, edge: 'top' };

    // 2 Right-Edge Midpoints
    case 9: // Dậu (row 1)
      return { branchIdx: 9, x: right, y: top + innerH * ratio(9, 0.25), edge: 'right' };
    case 10: // Tuất (row 2)
      return { branchIdx: 10, x: right, y: top + innerH * ratio(10, 0.75), edge: 'right' };

    // 2 Bottom-Edge Midpoints
    case 0: // Tý (col 2)
      return { branchIdx: 0, x: left + innerW * ratio(0, 0.75), y: bottom, edge: 'bottom' };
    case 1: // Sửu (col 1)
      return { branchIdx: 1, x: left + innerW * ratio(1, 0.25), y: bottom, edge: 'bottom' };

    // 2 Left-Edge Midpoints
    case 3: // Mão (row 2)
      return { branchIdx: 3, x: left, y: top + innerH * ratio(3, 0.75), edge: 'left' };
    case 4: // Thìn (row 1)
    default:
      return { branchIdx: 4, x: left, y: top + innerH * ratio(4, 0.25), edge: 'left' };
  }
}

/**
 * Pure geometry builder for Tam Phương Tứ Chính (3-edge closed Tam Hợp triangle + Xung Chiếu axis)
 * and Nhị Hợp chord, all strictly anchored on the inner edges of the 2×2 Thiên Bàn box.
 */
export function buildAspectGeometry(
  focalPalace: Pick<
    PalaceData,
    'branchIdx' | 'trineBranchIndices' | 'oppositeBranchIndex' | 'sixHarmonyBranchIndex'
  >,
  box: BoxRect,
  inset = 0,
  customSideRatios?: Partial<Record<number, number>>,
): PalaceAspectGeometry {
  const focal = getPalaceInnerAnchor(focalPalace.branchIdx, box, inset, customSideRatios);
  const trineA = focalPalace.trineBranchIndices[0];
  const trineB = focalPalace.trineBranchIndices[1];
  const t1 = getPalaceInnerAnchor(trineA, box, inset, customSideRatios);
  const t2 = getPalaceInnerAnchor(trineB, box, inset, customSideRatios);
  const opp = getPalaceInnerAnchor(focalPalace.oppositeBranchIndex, box, inset, customSideRatios);
  const six = getPalaceInnerAnchor(focalPalace.sixHarmonyBranchIndex, box, inset, customSideRatios);

  return {
    focalBranchIdx: focalPalace.branchIdx,
    focal,
    trineBranches: [trineA, trineB],
    trinePoints: [t1, t2],
    triangleEdges: [
      { fromBranchIdx: focal.branchIdx, toBranchIdx: t1.branchIdx, from: focal, to: t1 },
      { fromBranchIdx: t1.branchIdx, toBranchIdx: t2.branchIdx, from: t1, to: t2 },
      { fromBranchIdx: t2.branchIdx, toBranchIdx: focal.branchIdx, from: t2, to: focal },
    ],
    oppositeBranchIdx: focalPalace.oppositeBranchIndex,
    opposite: opp,
    oppositeEdge: {
      fromBranchIdx: focal.branchIdx,
      toBranchIdx: opp.branchIdx,
      from: focal,
      to: opp,
    },
    sixHarmonyBranchIdx: focalPalace.sixHarmonyBranchIndex,
    sixHarmony: six,
    sixHarmonyEdge: {
      fromBranchIdx: focal.branchIdx,
      toBranchIdx: six.branchIdx,
      from: focal,
      to: six,
    },
  };
}

function buildInwardFlyingCurve(
  from: AnchorPoint,
  to: AnchorPoint,
  box: BoxRect,
  fanIndex: number,
  fanTotal: number,
): { pathD: string; badgeX: number; badgeY: number } {
  const cxBox = box.left + box.width / 2;
  const cyBox = box.top + box.height / 2;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy) || 1;

  // Gently trim ends so arrowhead lands cleanly right at the anchor dot on Thiên Bàn border
  const startTrim = Math.min(7, dist * 0.08);
  const endTrim = Math.min(11, dist * 0.12);
  const x1 = from.x + (dx / dist) * startTrim;
  const y1 = from.y + (dy / dist) * startTrim;
  const x2 = to.x - (dx / dist) * endTrim;
  const y2 = to.y - (dy / dist) * endTrim;

  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;

  // Pull Bézier control point strictly INWARD toward center of Thiên Bàn so curve never leaves the 2×2 box
  const toCenterX = cxBox - mx;
  const toCenterY = cyBox - my;
  const toCenterDist = Math.hypot(toCenterX, toCenterY);

  let pullX = 0;
  let pullY = 0;
  if (toCenterDist > 6) {
    pullX = toCenterX / toCenterDist;
    pullY = toCenterY / toCenterDist;
  } else {
    // Edge passes right through center (opposite palace): bend perpendicular cleanly
    pullX = -dy / dist;
    pullY = dx / dist;
  }

  const centeredFan = fanIndex - (fanTotal - 1) / 2;
  const baseBend = Math.min(Math.min(box.width, box.height) * 0.28, Math.max(24, dist * 0.22));
  const bend = baseBend + centeredFan * 22;

  // Clamp control point strictly inside Thiên Bàn box
  const ctrlX = Math.max(box.left + 12, Math.min(box.left + box.width - 12, mx + pullX * bend));
  const ctrlY = Math.max(box.top + 12, Math.min(box.top + box.height - 12, my + pullY * bend));

  // Place compact badge along the curve near t = 0.56
  const t = 0.56;
  const inv = 1 - t;
  const badgeX = inv * inv * x1 + 2 * inv * t * ctrlX + t * t * x2;
  const badgeY = inv * inv * y1 + 2 * inv * t * ctrlY + t * t * y2;

  return {
    pathD: `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
    badgeX,
    badgeY,
  };
}

/**
 * Canonical star-to-star pairing table for Star-to-Star Aspect Highlight across Tam Phương Tứ Chính.
 */
interface StarAspectPairRule {
  stars: ReadonlyArray<string>;
  comboLabelVi: string;
}

const STAR_ASPECT_PAIR_RULES: ReadonlyArray<StarAspectPairRule> = [
  { stars: ['Thái Dương', 'Thái Âm'], comboLabelVi: 'Nhật Nguyệt đồng chiếu' },
  { stars: ['Văn Xương', 'Văn Khúc'], comboLabelVi: 'Xương Khúc củng chiếu' },
  { stars: ['Tả Phụ', 'Hữu Bật'], comboLabelVi: 'Tả Hữu trợ lực' },
  { stars: ['Thiên Khôi', 'Thiên Việt'], comboLabelVi: 'Khôi Việt giáp chiếu (Quý nhân)' },
  { stars: ['Lộc Tồn', 'Thiên Mã', 'Hóa Lộc'], comboLabelVi: 'Lộc Mã giao trì / Song Lộc' },
  { stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Tướng'], comboLabelVi: 'Tử Phủ Vũ Tướng triều viên' },
  { stars: ['Vũ Khúc', 'Thiên Phủ', 'Thiên Tướng'], comboLabelVi: 'Tài Khố củng chiếu' },
  { stars: ['Thất Sát', 'Phá Quân', 'Tham Lang'], comboLabelVi: 'Sát Phá Tham tam hợp' },
  { stars: ['Thiên Cơ', 'Thái Âm', 'Thiên Đồng', 'Thiên Lương'], comboLabelVi: 'Cơ Nguyệt Đồng Lương hội chiếu' },
  { stars: ['Kình Dương', 'Đà La'], comboLabelVi: 'Kình Đà hội sát' },
  { stars: ['Địa Không', 'Địa Kiếp'], comboLabelVi: 'Không Kiếp hội chiếu' },
  { stars: ['Hỏa Tinh', 'Linh Tinh'], comboLabelVi: 'Hỏa Linh tương ứng' },
  { stars: ['Đào Hoa', 'Hồng Loan', 'Thiên Hỷ'], comboLabelVi: 'Đào Hồng Hỷ hội chiếu' },
  { stars: ['Long Trì', 'Phượng Các'], comboLabelVi: 'Long Phượng củng chiếu' },
  { stars: ['Ân Quang', 'Thiên Quý'], comboLabelVi: 'Quang Quý phò trợ' },
  { stars: ['Thai Phụ', 'Phong Cáo'], comboLabelVi: 'Thai Cáo vinh hiển' },
  { stars: ['Tam Thai', 'Bát Tọa'], comboLabelVi: 'Thai Tọa triều củng' },
  { stars: ['Tang Môn', 'Bạch Hổ'], comboLabelVi: 'Tang Hổ hội chiếu' },
  { stars: ['Thiên Khốc', 'Thiên Hư'], comboLabelVi: 'Khốc Hư đối chiếu' },
  { stars: ['Cô Thần', 'Quả Tú'], comboLabelVi: 'Cô Quả hội chiếu' },
];

export interface StarAspectHighlightResult {
  highlightedStarIds: Set<string>;
  comboLabelVi: string | null;
  matchedStarNames: string[];
}

/**
 * Given a selected/hovered star inside `focalPalaceKey`, finds canonical paired/resonant stars
 * across the 3 Tam Phương Tứ Chính palaces (+ same palace) and returns their IDs & combination name.
 */
export function findLinkedAspectStars(
  chart: ZiWeiChart,
  focalPalaceKey: PalaceKey,
  selectedStar: Pick<PlacedStar, 'id' | 'name' | 'transformations'> | null | undefined,
): StarAspectHighlightResult {
  const empty: StarAspectHighlightResult = {
    highlightedStarIds: new Set<string>(),
    comboLabelVi: null,
    matchedStarNames: [],
  };
  if (!selectedStar) return empty;

  const focal = chart.palaces.find((p) => p.palaceKey === focalPalaceKey);
  if (!focal) return empty;

  const aspectBranchSet = new Set<number>([
    focal.branchIdx,
    ...focal.trineBranchIndices,
    focal.oppositeBranchIndex,
  ]);
  const aspectPalaces = chart.palaces.filter((p) => aspectBranchSet.has(p.branchIdx));

  const highlightedStarIds = new Set<string>([selectedStar.id]);
  const matchedNames = new Set<string>();
  const comboLabels: string[] = [];

  for (const rule of STAR_ASPECT_PAIR_RULES) {
    if (!rule.stars.includes(selectedStar.name)) continue;
    const partnersFound: PlacedStar[] = [];
    for (const pal of aspectPalaces) {
      for (const st of pal.stars) {
        if (st.id !== selectedStar.id && rule.stars.includes(st.name)) {
          partnersFound.push(st);
        }
      }
    }
    if (partnersFound.length > 0) {
      comboLabels.push(rule.comboLabelVi);
      for (const pStar of partnersFound) {
        highlightedStarIds.add(pStar.id);
        matchedNames.add(pStar.name);
      }
    }
  }

  // Also resonate stars carrying natal Tứ Hóa (Tam Kỳ / Tứ Hóa đồng chiếu) if selectedStar carries Tứ Hóa
  const selectedHasGoodTuHoa = selectedStar.transformations.some(
    (t) => t.layer === 'natal' && (t.type === 'Hóa Lộc' || t.type === 'Hóa Quyền' || t.type === 'Hóa Khoa'),
  );
  if (selectedHasGoodTuHoa) {
    const tuHoaPartners: PlacedStar[] = [];
    for (const pal of aspectPalaces) {
      for (const st of pal.stars) {
        if (st.id === selectedStar.id) continue;
        if (
          st.transformations.some(
            (t) => t.layer === 'natal' && (t.type === 'Hóa Lộc' || t.type === 'Hóa Quyền' || t.type === 'Hóa Khoa'),
          )
        ) {
          tuHoaPartners.push(st);
        }
      }
    }
    if (tuHoaPartners.length > 0) {
      for (const st of tuHoaPartners) {
        highlightedStarIds.add(st.id);
        matchedNames.add(st.name);
      }
      if (tuHoaPartners.length >= 2) {
        comboLabels.push('Tam Kỳ gia hội');
      } else if (comboLabels.length === 0) {
        comboLabels.push('Cát Hóa tương chiếu');
      }
    }
  }

  return {
    highlightedStarIds,
    comboLabelVi: comboLabels.length > 0 ? comboLabels.slice(0, 2).join(' · ') : null,
    matchedStarNames: Array.from(matchedNames),
  };
}

/**
 * Generates standalone self-contained SVG markup (literal colors) for PNG Export & A4 PDF Print,
 * using the exact same inner-edge anchor math so exported images match the live UI 1:1.
 */
export function buildAspectSvgMarkup(
  chart: ZiWeiChart,
  centerBox: BoxRect,
  options?: {
    focalPalaceKey?: PalaceKey;
    showTriangle?: boolean;
    showSixHarmony?: boolean;
    showFlyingStars?: boolean;
  },
): string {
  const showTriangle = options?.showTriangle !== false;
  const showSixHarmony = Boolean(options?.showSixHarmony);
  const showFlyingStars = Boolean(options?.showFlyingStars);
  if (!showTriangle && !showSixHarmony && !showFlyingStars) return '';

  const focalPalace =
    (options?.focalPalaceKey
      ? chart.palaces.find((p) => p.palaceKey === options.focalPalaceKey)
      : undefined) ??
    chart.palaces.find((p) => p.isMenh) ??
    chart.palaces[0];
  if (!focalPalace) return '';

  const geom = buildAspectGeometry(focalPalace, centerBox, 5);
  const triOpacity = showFlyingStars ? 0.25 : 0.62;
  const oppOpacity = showFlyingStars ? 0.35 : 0.78;
  const parts: string[] = [];

  if (showTriangle) {
    const pts = `${geom.focal.x.toFixed(1)},${geom.focal.y.toFixed(1)} ${geom.trinePoints[0].x.toFixed(1)},${geom.trinePoints[0].y.toFixed(1)} ${geom.trinePoints[1].x.toFixed(1)},${geom.trinePoints[1].y.toFixed(1)}`;
    parts.push(
      `<polygon points="${pts}" fill="#9A6B2F" fill-opacity="${showFlyingStars ? '0.025' : '0.055'}" stroke="#9A6B2F" stroke-width="1.6" stroke-opacity="${triOpacity}" stroke-linejoin="round" />`,
    );
    parts.push(
      `<line x1="${geom.focal.x.toFixed(1)}" y1="${geom.focal.y.toFixed(1)}" x2="${geom.opposite.x.toFixed(1)}" y2="${geom.opposite.y.toFixed(1)}" stroke="#A82424" stroke-width="1.9" stroke-dasharray="7 5" stroke-opacity="${oppOpacity}" stroke-linecap="round" />`,
    );
    // 4 inner-edge anchor dots
    const dotPoints = [
      { pt: geom.focal, fill: '#A82424', r: 4.5 },
      { pt: geom.trinePoints[0], fill: '#9A6B2F', r: 3.8 },
      { pt: geom.trinePoints[1], fill: '#9A6B2F', r: 3.8 },
      { pt: geom.opposite, fill: '#C84B31', r: 3.8 },
    ];
    for (const d of dotPoints) {
      parts.push(
        `<circle cx="${d.pt.x.toFixed(1)}" cy="${d.pt.y.toFixed(1)}" r="${d.r}" fill="${d.fill}" stroke="#FBF7F0" stroke-width="1.5" />`,
      );
    }
  }

  if (showSixHarmony) {
    parts.push(
      `<line x1="${geom.focal.x.toFixed(1)}" y1="${geom.focal.y.toFixed(1)}" x2="${geom.sixHarmony.x.toFixed(1)}" y2="${geom.sixHarmony.y.toFixed(1)}" stroke="#1F6F68" stroke-width="1.6" stroke-dasharray="3 4" stroke-opacity="0.85" stroke-linecap="round" />`,
    );
    parts.push(
      `<circle cx="${geom.sixHarmony.x.toFixed(1)}" cy="${geom.sixHarmony.y.toFixed(1)}" r="3.4" fill="#1F6F68" stroke="#FBF7F0" stroke-width="1.3" />`,
    );
  }

  if (showFlyingStars) {
    const arrows = buildFlyingStarArrowsForPalace(chart, focalPalace.palaceKey);
    const byTarget = new Map<PalaceKey, typeof arrows>();
    for (const a of arrows) {
      const list = byTarget.get(a.targetPalaceKey) ?? [];
      list.push(a);
      byTarget.set(a.targetPalaceKey, list);
    }
    const defs = (['loc', 'quyen', 'khoa', 'ky'] as const)
      .map(
        (k) =>
          `<marker id="export-phi-${k}" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1.2 L 8.8 5 L 0 8.8 z" fill="${FLYING_STAR_THEME[k].color}" /></marker>`,
      )
      .join('');
    parts.push(`<defs>${defs}</defs>`);

    const badgeText: Record<'loc' | 'quyen' | 'khoa' | 'ky', string> = {
      loc: 'Lộc',
      quyen: 'Quyền',
      khoa: 'Khoa',
      ky: 'Kỵ',
    };

    for (const a of arrows) {
      if (a.isSelf) continue;
      const group = byTarget.get(a.targetPalaceKey) ?? [a];
      const fanIdx = group.findIndex((g) => g.key === a.key);
      const targetPt = getPalaceInnerAnchor(a.targetBranchIdx, centerBox, 5);
      const { pathD, badgeX, badgeY } = buildInwardFlyingCurve(
        geom.focal,
        targetPt,
        centerBox,
        fanIdx,
        group.length,
      );
      parts.push(
        `<path d="${pathD}" fill="none" stroke="${a.color}" stroke-width="1.8" stroke-opacity="0.9" marker-end="url(#export-phi-${a.key})" />`,
      );
      parts.push(
        `<rect x="${(badgeX - 18).toFixed(1)}" y="${(badgeY - 8.5).toFixed(1)}" width="36" height="17" rx="8.5" fill="#FFFDF8" stroke="${a.color}" stroke-width="1.2" />`,
      );
      parts.push(
        `<text x="${badgeX.toFixed(1)}" y="${(badgeY + 3.5).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${a.color}">${badgeText[a.key]}</text>`,
      );
    }
  }

  return `<g data-aspect-overlay="true">${parts.join('')}</g>`;
}

interface ChartAspectOverlayProps {
  chart: ZiWeiChart;
  focalPalace: PalaceData;
  showTriangle: boolean;
  showSixHarmony: boolean;
  showFlyingStars: boolean;
  /** Optional ref to parent 4×4 grid to measure exact side-palace row/col midpoints dynamically. */
  gridRef?: React.RefObject<HTMLDivElement | null>;
  className?: string;
}

const FLYING_BADGE_SHORT: Record<'loc' | 'quyen' | 'khoa' | 'ky', string> = {
  loc: 'Lộc',
  quyen: 'Quyền',
  khoa: 'Khoa',
  ky: 'Kỵ',
};

/**
 * Inner-Edge Anchored SVG Aspect Overlay placed strictly at `z-10` inside the 2×2 Thiên Bàn box.
 * - Uses ResizeObserver to stay 100% crisp across PC, Tablet, Mobile Fit/100%/Fullscreen.
 * - Draws Tam Phương Tứ Chính (closed Tam Hợp triangle + Xung Chiếu dashed axis + 4 anchor dots),
 *   optional Nhị Hợp jade dotted chord, and optional 4-way curved Phi Hóa arrows.
 * - NEVER crosses into the 12 outer palace cells or obscures star text.
 */
export const ChartAspectOverlay: React.FC<ChartAspectOverlayProps> = React.memo(
  ({ chart, focalPalace, showTriangle, showSixHarmony, showFlyingStars, gridRef, className }) => {
    const svgRef = useRef<SVGSVGElement | null>(null);
    const [measuredSize, setMeasuredSize] = useState<{
      width: number;
      height: number;
      sideRatios: Partial<Record<number, number>>;
    }>({
      width: 400,
      height: 400,
      sideRatios: {},
    });

    useEffect(() => {
      const el = svgRef.current;
      if (!el) return;

      const syncMeasurements = () => {
        const rect = el.getBoundingClientRect();
        if (rect.width < 20 || rect.height < 20) return;

        // Measure exact midpoints of side palaces bordering Thiên Bàn when gridRef is available
        const nextRatios: Partial<Record<number, number>> = {};
        const gridEl = gridRef?.current;
        if (gridEl) {
          const sideBranches = [6, 7, 9, 10, 0, 1, 3, 4];
          for (const bIdx of sideBranches) {
            const cell = gridEl.querySelector(`[data-branch-idx="${bIdx}"]`);
            if (!cell) continue;
            const cr = cell.getBoundingClientRect();
            if (bIdx === 6 || bIdx === 7 || bIdx === 0 || bIdx === 1) {
              nextRatios[bIdx] = (cr.left + cr.width / 2 - rect.left) / rect.width;
            } else {
              nextRatios[bIdx] = (cr.top + cr.height / 2 - rect.top) / rect.height;
            }
          }
        }

        setMeasuredSize((prev) => {
          const w = Math.round(rect.width);
          const h = Math.round(rect.height);
          const ratiosChanged =
            Object.keys(nextRatios).length !== Object.keys(prev.sideRatios).length ||
            Object.entries(nextRatios).some(
              ([k, v]) => Math.abs((prev.sideRatios[Number(k)] ?? -1) - (v ?? -1)) > 0.015,
            );
          if (prev.width === w && prev.height === h && !ratiosChanged) return prev;
          return { width: w, height: h, sideRatios: nextRatios };
        });
      };

      syncMeasurements();
      if (typeof ResizeObserver === 'undefined') return;
      const ro = new ResizeObserver(syncMeasurements);
      ro.observe(el);
      if (gridRef?.current) ro.observe(gridRef.current);
      return () => ro.disconnect();
    }, [gridRef]);

    const box = useMemo<BoxRect>(
      () => ({ left: 0, top: 0, width: measuredSize.width, height: measuredSize.height }),
      [measuredSize.width, measuredSize.height],
    );

    const geom = useMemo(
      () => buildAspectGeometry(focalPalace, box, 4, measuredSize.sideRatios),
      [focalPalace, box, measuredSize.sideRatios],
    );

    const flyingArrows = useMemo(
      () => (showFlyingStars ? buildFlyingStarArrowsForPalace(chart, focalPalace.palaceKey) : []),
      [chart, focalPalace.palaceKey, showFlyingStars],
    );

    if (!showTriangle && !showSixHarmony && !showFlyingStars) {
      return null;
    }

    const triOpacity = showFlyingStars ? 0.25 : 0.65;
    const oppOpacity = showFlyingStars ? 0.35 : 0.8;
    const triFillOpacity = showFlyingStars ? 0.025 : 0.055;

    const flyingTargetGroups = new Map<PalaceKey, typeof flyingArrows>();
    for (const a of flyingArrows) {
      const list = flyingTargetGroups.get(a.targetPalaceKey) ?? [];
      list.push(a);
      flyingTargetGroups.set(a.targetPalaceKey, list);
    }

    return (
      <svg
        ref={svgRef}
        viewBox={`0 0 ${box.width} ${box.height}`}
        preserveAspectRatio="none"
        aria-hidden="true"
        data-testid="chart-aspect-svg-overlay"
        data-focal-palace={focalPalace.palaceKey}
        data-triangle-active={showTriangle ? 'true' : 'false'}
        data-six-harmony-active={showSixHarmony ? 'true' : 'false'}
        data-flying-stars-active={showFlyingStars ? 'true' : 'false'}
        style={{ contain: 'layout paint' }}
        className={cn('pointer-events-none absolute inset-0 z-10 h-full w-full', className)}
      >
        {showFlyingStars && (
          <defs>
            {(['loc', 'quyen', 'khoa', 'ky'] as const).map((k) => (
              <marker
                key={k}
                id={`aspect-phi-arrow-${k}`}
                viewBox="0 0 10 10"
                refX="7.5"
                refY="5"
                markerWidth="5.8"
                markerHeight="5.8"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.2 L 8.8 5 L 0 8.8 z" fill={FLYING_STAR_THEME[k].color} />
              </marker>
            ))}
          </defs>
        )}

        {/* Layer 1: Tam Phương Tứ Chính (3-edge Tam Hợp Triangle + Xung Chiếu Axis + 4 Anchor Dots) */}
        {showTriangle && (
          <g data-testid="aspect-triangle-group">
            <polygon
              data-testid="aspect-tam-hop-triangle"
              points={`${geom.focal.x.toFixed(1)},${geom.focal.y.toFixed(1)} ${geom.trinePoints[0].x.toFixed(1)},${geom.trinePoints[0].y.toFixed(1)} ${geom.trinePoints[1].x.toFixed(1)},${geom.trinePoints[1].y.toFixed(1)}`}
              className="fill-[#9A6B2F] stroke-[#9A6B2F] dark:fill-[#E3B86A] dark:stroke-[#E3B86A]"
              fillOpacity={triFillOpacity}
              strokeWidth={1.5}
              strokeOpacity={triOpacity}
              strokeLinejoin="round"
            />
            <line
              data-testid="aspect-xung-chieu-axis"
              x1={geom.focal.x.toFixed(1)}
              y1={geom.focal.y.toFixed(1)}
              x2={geom.opposite.x.toFixed(1)}
              y2={geom.opposite.y.toFixed(1)}
              className="stroke-[#A82424] dark:stroke-[#F07167]"
              strokeWidth={1.8}
              strokeDasharray="6 4"
              strokeOpacity={oppOpacity}
              strokeLinecap="round"
            />
            {/* 4 Inner-Edge Anchor Dots */}
            <circle
              cx={geom.focal.x.toFixed(1)}
              cy={geom.focal.y.toFixed(1)}
              r={3.8}
              className="fill-[#A82424] stroke-card dark:fill-[#F07167]"
              strokeWidth={1.4}
            />
            <circle
              cx={geom.trinePoints[0].x.toFixed(1)}
              cy={geom.trinePoints[0].y.toFixed(1)}
              r={3.5}
              className="fill-[#9A6B2F] stroke-card dark:fill-[#E3B86A]"
              strokeWidth={1.2}
            />
            <circle
              cx={geom.trinePoints[1].x.toFixed(1)}
              cy={geom.trinePoints[1].y.toFixed(1)}
              r={3.5}
              className="fill-[#9A6B2F] stroke-card dark:fill-[#E3B86A]"
              strokeWidth={1.2}
            />
            <circle
              cx={geom.opposite.x.toFixed(1)}
              cy={geom.opposite.y.toFixed(1)}
              r={3.5}
              className="fill-[#C84B31] stroke-card dark:fill-[#F4A261]"
              strokeWidth={1.2}
            />
          </g>
        )}

        {/* Layer 2: Nhị Hợp (Jade Dotted Chord) */}
        {showSixHarmony && (
          <g data-testid="aspect-nhi-hop-group">
            <line
              x1={geom.focal.x.toFixed(1)}
              y1={geom.focal.y.toFixed(1)}
              x2={geom.sixHarmony.x.toFixed(1)}
              y2={geom.sixHarmony.y.toFixed(1)}
              className="stroke-[#1F6F68] dark:stroke-[#4FD1C5]"
              strokeWidth={1.6}
              strokeDasharray="3 4"
              strokeOpacity={0.85}
              strokeLinecap="round"
            />
            <circle
              cx={geom.sixHarmony.x.toFixed(1)}
              cy={geom.sixHarmony.y.toFixed(1)}
              r={3.3}
              className="fill-[#1F6F68] stroke-card dark:fill-[#4FD1C5]"
              strokeWidth={1.2}
            />
          </g>
        )}

        {/* Layer 3: 4-Way Curved Phi Hóa Arrows strictly inside Thiên Bàn */}
        {showFlyingStars && flyingArrows.length > 0 && (
          <g data-testid="aspect-flying-stars-group">
            {flyingArrows.map((arrow) => {
              const group = flyingTargetGroups.get(arrow.targetPalaceKey) ?? [arrow];
              const fanIndex = group.findIndex((g) => g.key === arrow.key);
              const fanTotal = group.length;

              if (arrow.isSelf) {
                const dirX = geom.focal.x < box.width / 2 ? 1 : -1;
                const dirY = geom.focal.y < box.height / 2 ? 1 : -1;
                const loopR = 16 + fanIndex * 8;
                const sx = geom.focal.x + dirX * 5;
                const sy = geom.focal.y + dirY * 2;
                const ex = geom.focal.x + dirX * 2;
                const ey = geom.focal.y + dirY * 5;
                const cx1 = Math.max(8, Math.min(box.width - 8, geom.focal.x + dirX * (loopR * 2.1)));
                const cy1 = Math.max(8, Math.min(box.height - 8, geom.focal.y + dirY * 4));
                const cx2 = Math.max(8, Math.min(box.width - 8, geom.focal.x + dirX * 4));
                const cy2 = Math.max(8, Math.min(box.height - 8, geom.focal.y + dirY * (loopR * 2.1)));
                const pathD = `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${cx1.toFixed(1)} ${cy1.toFixed(1)}, ${cx2.toFixed(1)} ${cy2.toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}`;
                const lx = Math.max(22, Math.min(box.width - 22, geom.focal.x + dirX * (loopR + 12)));
                const ly = Math.max(12, Math.min(box.height - 12, geom.focal.y + dirY * (loopR + 6)));

                return (
                  <g key={arrow.key} data-flying-arrow={arrow.key} data-self="true">
                    <path
                      d={pathD}
                      fill="none"
                      stroke={arrow.color}
                      strokeWidth={1.65}
                      strokeDasharray="3 2"
                      strokeOpacity={0.92}
                      markerEnd={`url(#aspect-phi-arrow-${arrow.key})`}
                    />
                    <rect
                      x={lx - 17}
                      y={ly - 7.5}
                      width={34}
                      height={15}
                      rx={7.5}
                      fill="var(--bg-card)"
                      stroke={arrow.color}
                      strokeWidth={1.1}
                    />
                    <text
                      x={lx}
                      y={ly + 3}
                      textAnchor="middle"
                      fontSize="8.5"
                      fontWeight="700"
                      fill={arrow.color}
                    >
                      {FLYING_BADGE_SHORT[arrow.key]}*
                    </text>
                  </g>
                );
              }

              const targetAnchor = getPalaceInnerAnchor(
                arrow.targetBranchIdx,
                box,
                4,
                measuredSize.sideRatios,
              );
              const { pathD, badgeX, badgeY } = buildInwardFlyingCurve(
                geom.focal,
                targetAnchor,
                box,
                fanIndex,
                fanTotal,
              );

              return (
                <g key={arrow.key} data-flying-arrow={arrow.key}>
                  <path
                    d={pathD}
                    fill="none"
                    stroke={arrow.color}
                    strokeWidth={1.7}
                    strokeOpacity={0.92}
                    markerEnd={`url(#aspect-phi-arrow-${arrow.key})`}
                  />
                  <rect
                    x={badgeX - 17}
                    y={badgeY - 7.5}
                    width={34}
                    height={15}
                    rx={7.5}
                    fill="var(--bg-card)"
                    stroke={arrow.color}
                    strokeWidth={1.1}
                  />
                  <text
                    x={badgeX}
                    y={badgeY + 3}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="700"
                    fill={arrow.color}
                  >
                    {FLYING_BADGE_SHORT[arrow.key]}
                  </text>
                </g>
              );
            })}
          </g>
        )}
      </svg>
    );
  },
);
ChartAspectOverlay.displayName = 'ChartAspectOverlay';

interface ChartAspectLegendBarProps {
  focalPalace: PalaceData;
  showTriangle: boolean;
  showSixHarmony: boolean;
  showFlyingStars: boolean;
  starComboLabel?: string | null;
}

/**
 * Compact 1-line Legend Bar seated cleanly right beneath the 4×4 chart frame.
 */
export const ChartAspectLegendBar: React.FC<ChartAspectLegendBarProps> = ({
  focalPalace,
  showTriangle,
  showSixHarmony,
  showFlyingStars,
  starComboLabel,
}) => (
  <div
    data-testid="chart-aspect-legend"
    className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border border-border/80 bg-card-soft/70 px-3 py-1.5 text-[11px] text-muted-foreground"
  >
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="font-semibold text-foreground">
        Đường chiếu ({focalPalace.palaceName}):
      </span>
      <span
        className={cn(
          'inline-flex items-center gap-1.5',
          showTriangle ? 'font-medium text-foreground' : 'opacity-50',
        )}
      >
        <svg width="18" height="6" aria-hidden="true">
          <line
            x1="0"
            y1="3"
            x2="18"
            y2="3"
            className="stroke-[#9A6B2F] dark:stroke-[#E3B86A]"
            strokeWidth="1.8"
          />
        </svg>
        Tam hợp
      </span>
      <span
        className={cn(
          'inline-flex items-center gap-1.5',
          showTriangle ? 'font-medium text-foreground' : 'opacity-50',
        )}
      >
        <svg width="18" height="6" aria-hidden="true">
          <line
            x1="0"
            y1="3"
            x2="18"
            y2="3"
            className="stroke-[#A82424] dark:stroke-[#F07167]"
            strokeWidth="1.8"
            strokeDasharray="5 3"
          />
        </svg>
        Xung chiếu
      </span>
      <span
        className={cn(
          'inline-flex items-center gap-1.5',
          showSixHarmony ? 'font-medium text-foreground' : 'opacity-55',
        )}
      >
        <svg width="18" height="6" aria-hidden="true">
          <line
            x1="0"
            y1="3"
            x2="18"
            y2="3"
            className="stroke-[#1F6F68] dark:stroke-[#4FD1C5]"
            strokeWidth="1.8"
            strokeDasharray="2.5 3"
          />
        </svg>
        Nhị hợp
      </span>
      <span
        className={cn(
          'inline-flex items-center gap-1.5',
          showFlyingStars ? 'font-medium text-foreground' : 'opacity-55',
        )}
      >
        <svg width="18" height="8" aria-hidden="true">
          <line x1="0" y1="4" x2="14" y2="4" stroke="#0F766E" strokeWidth="1.6" />
          <path d="M 12 1.5 L 17 4 L 12 6.5 Z" fill="#0F766E" />
        </svg>
        Phi Hóa
      </span>
    </div>

    {starComboLabel && (
      <span
        data-testid="star-aspect-combo-pill"
        className="inline-flex items-center gap-1 rounded-md border border-gold/80 bg-accent/80 px-2 py-0.5 text-[10.5px] font-semibold text-foreground"
      >
        ★ {starComboLabel}
      </span>
    )}
  </div>
);

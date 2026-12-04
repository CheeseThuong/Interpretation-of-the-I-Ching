import React from 'react';
import type { LineType } from '../../types';
import { cn } from '@/lib/utils';

interface HexagramSvgProps {
  /** 6 lines ordered bottom-to-top: index 0 = Hào 1, index 5 = Hào 6 */
  lines: LineType[];
  /** 1-based moving line numbers (e.g. [1, 4]) */
  movingLines?: number[];
  /** Optional raw coin values (6 | 7 | 8 | 9) bottom-to-top for ○ / × traditional marks */
  coinValues?: number[];
  /** Optional Thế / Ứng line numbers (1..6) */
  selfLine?: number;
  responseLine?: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  ariaLabel?: string;
}

export const HexagramSvg: React.FC<HexagramSvgProps> = ({
  lines,
  movingLines = [],
  coinValues,
  selfLine,
  responseLine,
  size = 'md',
  className,
  ariaLabel = 'Sơ đồ sáu hào Kinh Dịch',
}) => {
  const dims =
    size === 'sm'
      ? { width: 180, rowH: 18, barH: 7, barX: 28, barW: 118, gap: 18 }
      : size === 'lg'
        ? { width: 296, rowH: 28, barH: 10.5, barX: 42, barW: 196, gap: 26 }
        : { width: 256, rowH: 24, barH: 9, barX: 38, barW: 168, gap: 22 };

  const padY = 10;
  const totalHeight = padY * 2 + dims.rowH * 6;
  const halfW = (dims.barW - dims.gap) / 2;

  return (
    <svg
      viewBox={`0 0 ${dims.width} ${totalHeight}`}
      role="img"
      aria-label={ariaLabel}
      className={cn('w-full select-none overflow-visible', className)}
    >
      {/* Subtle divider between Upper & Lower Trigrams */}
      <line
        x1={dims.barX - 6}
        x2={dims.barX + dims.barW + 6}
        y1={padY + dims.rowH * 3}
        y2={padY + dims.rowH * 3}
        stroke="var(--border-gold)"
        strokeWidth="0.75"
        strokeDasharray="3 3"
        opacity="0.55"
      />

      {[5, 4, 3, 2, 1, 0].map((idx, renderOrder) => {
        const lineNo = idx + 1;
        const type = lines[idx] ?? 'yang';
        const isMoving = movingLines.includes(lineNo);
        const coinVal = coinValues?.[idx];
        const cy = padY + renderOrder * dims.rowH + dims.rowH / 2;
        const barY = cy - dims.barH / 2;

        const fill = isMoving ? 'var(--cinnabar)' : 'var(--text-primary)';
        const markX = dims.barX + dims.barW + 16;

        return (
          <g key={lineNo} className="transition-all duration-300">
            {/* Line Number (Hào 1..6) */}
            <text
              x={dims.barX - 12}
              y={cy + 3.5}
              textAnchor="end"
              fontSize={size === 'sm' ? '9.5' : '10.5'}
              fontWeight={isMoving ? '700' : '500'}
              fill={isMoving ? 'var(--cinnabar-text)' : 'var(--text-subtle)'}
            >
              {lineNo}
            </text>

            {/* Thế / Ứng tiny seal indicator on far left */}
            {(selfLine === lineNo || responseLine === lineNo) && size !== 'sm' && (
              <text
                x={8}
                y={cy + 3.5}
                textAnchor="start"
                fontSize="9.5"
                fontWeight="700"
                fill={selfLine === lineNo ? 'var(--gold-soft)' : 'var(--text-muted)'}
              >
                {selfLine === lineNo ? '世' : '應'}
              </text>
            )}

            {/* Subtle glow behind moving line */}
            {isMoving && (
              <rect
                x={dims.barX - 3}
                y={barY - 2.5}
                width={dims.barW + 6}
                height={dims.barH + 5}
                rx={4}
                fill="var(--cinnabar)"
                opacity="0.11"
              />
            )}

            {/* Yang (Continuous) vs Yin (Broken) stroke */}
            {type === 'yang' ? (
              <rect
                x={dims.barX}
                y={barY}
                width={dims.barW}
                height={dims.barH}
                rx={2}
                fill={fill}
                className="transition-all duration-300"
              />
            ) : (
              <>
                <rect
                  x={dims.barX}
                  y={barY}
                  width={halfW}
                  height={dims.barH}
                  rx={2}
                  fill={fill}
                  className="transition-all duration-300"
                />
                <rect
                  x={dims.barX + halfW + dims.gap}
                  y={barY}
                  width={halfW}
                  height={dims.barH}
                  rx={2}
                  fill={fill}
                  className="transition-all duration-300"
                />
              </>
            )}

            {/* Traditional Moving Line Symbol: ○ for Old Yang (9), × for Old Yin (6) */}
            {isMoving && (
              <g>
                {coinVal === 6 || (coinVal === undefined && type === 'yin') ? (
                  <g stroke="var(--cinnabar-text)" strokeWidth="1.8" strokeLinecap="round">
                    <line x1={markX - 4} y1={cy - 4} x2={markX + 4} y2={cy + 4} />
                    <line x1={markX + 4} y1={cy - 4} x2={markX - 4} y2={cy + 4} />
                  </g>
                ) : (
                  <circle
                    cx={markX}
                    cy={cy}
                    r={4.2}
                    fill="none"
                    stroke="var(--cinnabar-text)"
                    strokeWidth="1.8"
                  />
                )}
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
};

export default HexagramSvg;


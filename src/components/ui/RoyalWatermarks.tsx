import React, { memo, useId } from 'react';
import { cn } from '@/lib/utils';

/**
 * Subtle Hidden Royal Heritage & Buddhist Zen SVG Vector Watermarks
 * (Jali / Hồi Văn + Lotus Filigree Backdrop, 12-Petal Lotus Mandala, Tường Vân Auspicious Clouds, Card Corner Filigree).
 *
 * Design & Performance rules:
 * - Strict opacity 3.5%–6.5% so WCAG AA+ text contrast is never compromised in Light or Dark mode.
 * - Page-level repeating pattern uses pure CSS data-URI SVG (`.royal-jali-lattice`) -> 0 extra SVG DOM nodes, 60fps scroll.
 * - Focal watermarks reuse `<defs>` / `<use>` and isolate repaints via `contain: layout paint` + `React.memo`.
 * - Print & PNG-export safe (`print:hidden`, `watermark-layer`, `data-export-ignore="true"`), honors `prefers-reduced-motion`.
 */

const OUTER_PETAL_ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330] as const;
const INNER_PETAL_ANGLES = [15, 45, 75, 105, 135, 165, 195, 225, 255, 285, 315, 345] as const;

/**
 * Page-level geometric Jali / Hồi Văn + Stylized Lotus filigree backdrop mounted once at App Root.
 * Rendered as a pure CSS data-URI SVG pattern (`.royal-jali-lattice`) for zero DOM overhead and 60fps scrolling.
 */
export const RoyalPageBackdropWatermark: React.FC = memo(() => (
  <div
    aria-hidden="true"
    data-export-ignore="true"
    style={{ contain: 'layout paint' }}
    className="watermark-layer royal-jali-lattice pointer-events-none fixed inset-0 z-0 overflow-hidden select-none print:hidden"
  />
));
RoyalPageBackdropWatermark.displayName = 'RoyalPageBackdropWatermark';

/** Symmetric 12-petal Lotus Mandala centered behind the ZiWei Thiên Bàn panel or Hero focal zones. */
export const ThienBanMandalaWatermark: React.FC<{
  className?: string;
  animate?: boolean;
}> = memo(({ className, animate = true }) => {
  const uid = useId();
  const outerPetalId = `${uid}-outer-petal`;
  const innerPetalId = `${uid}-inner-petal`;

  return (
    <svg
      aria-hidden="true"
      data-export-ignore="true"
      viewBox="0 0 320 320"
      style={{ contain: 'layout paint' }}
      className={cn(
        'watermark-layer pointer-events-none absolute top-1/2 left-1/2 h-[88%] w-[88%] max-w-[340px] -translate-x-1/2 -translate-y-1/2 select-none text-gold opacity-[0.055] dark:opacity-[0.065] print:hidden',
        animate && 'mandala-zen-motion',
        className,
      )}
    >
      <defs>
        <path
          id={outerPetalId}
          d="M160 18 C173 46 173 74 160 98 C147 74 147 46 160 18 Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
        />
        <path
          id={innerPetalId}
          d="M160 58 C170 76 170 94 160 112 C150 94 150 76 160 58 Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.85"
        />
      </defs>

      <circle cx="160" cy="160" r="146" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="160" cy="160" r="138" fill="none" stroke="currentColor" strokeWidth="0.7" strokeDasharray="4 4" />
      <circle cx="160" cy="160" r="102" fill="none" stroke="currentColor" strokeWidth="1" />
      <circle cx="160" cy="160" r="64" fill="none" stroke="currentColor" strokeWidth="0.9" />
      <circle cx="160" cy="160" r="24" fill="none" stroke="currentColor" strokeWidth="1" />

      {/* Outer stylized lotus petals via reusable <defs>/<use> */}
      {OUTER_PETAL_ANGLES.map((deg) => (
        <use key={`outer-${deg}`} href={`#${outerPetalId}`} transform={`rotate(${deg} 160 160)`} />
      ))}

      {/* Inner interlaced royal filigree petals via reusable <defs>/<use> */}
      {INNER_PETAL_ANGLES.map((deg) => (
        <use key={`inner-${deg}`} href={`#${innerPetalId}`} transform={`rotate(${deg} 160 160)`} />
      ))}

      {/* Eight-pointed royal star center */}
      <polygon
        points="160,116 172,148 204,160 172,172 160,204 148,172 116,160 148,148"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
      />
      <polygon
        points="160,126 169,151 194,160 169,169 160,194 151,169 126,160 151,151"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.75"
        transform="rotate(45 160 160)"
      />
    </svg>
  );
});
ThienBanMandalaWatermark.displayName = 'ThienBanMandalaWatermark';

/**
 * Tường Vân (Auspicious Clouds) & Zen Lotus corner watermark for Hero, Thiên Bàn and Reading Sections.
 * Opacity 4.5%–6.5%, pointer-events-none, zero contrast interference.
 */
export const TuongVanCornerWatermark: React.FC<{
  position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  className?: string;
}> = memo(({ position = 'bottom-right', className }) => {
  const posClass =
    position === 'top-left'
      ? 'top-0 left-0'
      : position === 'top-right'
        ? 'top-0 right-0 -scale-x-100'
        : position === 'bottom-left'
          ? 'bottom-0 left-0 -scale-y-100'
          : 'bottom-0 right-0 -scale-x-100 -scale-y-100';

  return (
    <svg
      aria-hidden="true"
      data-export-ignore="true"
      viewBox="0 0 220 140"
      style={{ contain: 'layout paint' }}
      className={cn(
        'watermark-layer pointer-events-none absolute w-48 sm:w-56 select-none text-gold opacity-[0.05] dark:opacity-[0.065] print:hidden',
        posClass,
        className,
      )}
    >
      {/* Flowing Tường Vân (Traditional Auspicious Cloud) ribbons */}
      <path
        d="M8 22 C36 22 44 6 68 12 C86 16 90 36 74 44 C60 51 44 41 48 29 C51 20 62 19 66 26"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M16 48 C48 48 64 26 98 30 C124 33 136 56 116 68 C100 78 78 68 82 54 C85 43 99 42 104 51"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <path
        d="M126 42 C148 34 176 42 188 60 C197 74 188 94 170 96 C155 98 146 86 152 76 C157 68 168 69 170 77"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.05"
        strokeLinecap="round"
      />
      {/* Accompanying subtle lotus blossom */}
      <path
        d="M42 74 C49 88 49 102 42 114 C35 102 35 88 42 74 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
      />
      <path
        d="M42 82 C54 90 60 100 62 112 C51 110 45 104 42 96 M42 82 C30 90 24 100 22 112 C33 110 39 104 42 96"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.9"
      />
      <path
        d="M14 118 Q64 112 126 122 T208 112"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeDasharray="4 4"
      />
    </svg>
  );
});
TuongVanCornerWatermark.displayName = 'TuongVanCornerWatermark';

/** Delicate corner Filigree + Lotus flourish for editorial cards (opacity 5%–6%, pointer-events-none). */
export const RoyalCornerFiligree: React.FC<{
  position?: 'top-right' | 'bottom-right' | 'top-left' | 'bottom-left';
  className?: string;
}> = memo(({ position = 'top-right', className }) => {
  const posClass =
    position === 'top-right'
      ? 'top-0 right-0'
      : position === 'bottom-right'
        ? 'bottom-0 right-0 rotate-90'
        : position === 'bottom-left'
          ? 'bottom-0 left-0 rotate-180'
          : 'top-0 left-0 -rotate-90';

  return (
    <svg
      aria-hidden="true"
      data-export-ignore="true"
      viewBox="0 0 120 120"
      style={{ contain: 'layout paint' }}
      className={cn(
        'watermark-layer pointer-events-none absolute size-24 select-none text-gold opacity-[0.055] dark:opacity-[0.065] print:hidden',
        posClass,
        className,
      )}
    >
      <path
        d="M120 0 L120 92 C110 68 96 52 76 42 C96 34 108 20 112 0 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path
        d="M120 0 L28 0 C52 10 68 24 78 44 C86 24 100 12 120 8 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      {/* Stylized corner lotus bud */}
      <path
        d="M104 16 C92 16 80 26 74 44 C92 38 104 28 104 16 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
      />
      <circle cx="98" cy="22" r="4" fill="none" stroke="currentColor" strokeWidth="1" />
      <path
        d="M112 52 C100 54 90 62 84 74 M68 8 C66 20 58 30 46 36"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
    </svg>
  );
});
RoyalCornerFiligree.displayName = 'RoyalCornerFiligree';

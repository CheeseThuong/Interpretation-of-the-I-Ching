import React, { memo, useId } from 'react';
import { cn } from '@/lib/utils';

/**
 * South Asian Ancient Royal SVG Vector Watermarks (Mandala, Stylized Lotus, Filigree, Jali Lattice).
 *
 * Design & Performance rules:
 * - Strict opacity 4%–6% so text legibility is never compromised in Light or Dark mode.
 * - Pure inline SVG using semantic `currentColor`, `pointer-events-none`, `aria-hidden="true"`, zero external assets.
 * - Reuses `<defs>` / `<use>` and isolates repaints with CSS `contain: layout paint` + `React.memo`.
 */

const OUTER_PETAL_ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330] as const;
const INNER_PETAL_ANGLES = [15, 45, 75, 105, 135, 165, 195, 225, 255, 285, 315, 345] as const;

/** Page-level geometric Jali lattice backdrop mounted once at App Root. */
export const RoyalPageBackdropWatermark: React.FC = memo(() => (
  <div
    aria-hidden="true"
    style={{ contain: 'layout paint' }}
    className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none text-gold opacity-[0.045] dark:opacity-[0.055]"
  >
    <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern
          id="royal-jali-lattice"
          width="96"
          height="96"
          patternUnits="userSpaceOnUse"
        >
          {/* Traditional octagonal Jali arch lattice */}
          <path
            d="M48 4 L64 20 L88 20 L88 44 L92 48 L88 52 L88 76 L64 76 L48 92 L32 76 L8 76 L8 52 L4 48 L8 44 L8 20 L32 20 Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.75"
          />
          <circle cx="48" cy="48" r="14" fill="none" stroke="currentColor" strokeWidth="0.65" />
          <path
            d="M48 34 C52 40 56 44 62 48 C56 52 52 56 48 62 C44 56 40 52 34 48 C40 44 44 40 48 34 Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.65"
          />
          <circle cx="0" cy="0" r="8" fill="none" stroke="currentColor" strokeWidth="0.55" />
          <circle cx="96" cy="0" r="8" fill="none" stroke="currentColor" strokeWidth="0.55" />
          <circle cx="0" cy="96" r="8" fill="none" stroke="currentColor" strokeWidth="0.55" />
          <circle cx="96" cy="96" r="8" fill="none" stroke="currentColor" strokeWidth="0.55" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#royal-jali-lattice)" />
    </svg>
  </div>
));
RoyalPageBackdropWatermark.displayName = 'RoyalPageBackdropWatermark';

/** Symmetric 12-petal Royal Mandala + Stylized Lotus centered behind the ZiWei Thiên Bàn panel. */
export const ThienBanMandalaWatermark: React.FC<{ className?: string }> = memo(({ className }) => {
  const uid = useId();
  const outerPetalId = `${uid}-outer-petal`;
  const innerPetalId = `${uid}-inner-petal`;

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 320"
      style={{ contain: 'layout paint' }}
      className={cn(
        'pointer-events-none absolute top-1/2 left-1/2 h-[88%] w-[88%] max-w-[340px] -translate-x-1/2 -translate-y-1/2 select-none text-gold opacity-[0.055] dark:opacity-[0.06]',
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

/** Delicate corner Filigree + Lotus flourish for editorial cards (opacity 5%, pointer-events-none). */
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
      viewBox="0 0 120 120"
      style={{ contain: 'layout paint' }}
      className={cn(
        'pointer-events-none absolute size-24 select-none text-gold opacity-[0.055] dark:opacity-[0.06]',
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

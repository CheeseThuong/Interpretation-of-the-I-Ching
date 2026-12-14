import React, { useMemo } from 'react';

interface GoldenAmbientEffectProps {
  enabled: boolean;
}

/**
 * Subtle 60fps GPU-only Imperial Gold ambient dust particles (PHẦN 6).
 * - Animates strictly `transform` and `opacity` (zero layout thrash).
 * - Automatically halves density on mobile viewports.
 * - Completely unmounted when user disables effects or prefers reduced motion.
 */
export const GoldenAmbientEffect: React.FC<GoldenAmbientEffectProps> = ({ enabled }) => {
  const particles = useMemo(() => {
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    const count = isMobile ? 8 : 16;
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      left: `${((i * 37 + 11) % 94) + 3}%`,
      top: `${((i * 53 + 7) % 88) + 6}%`,
      size: 2.5 + (i % 3) * 1.4,
      delay: `${(i * 0.7) % 6}s`,
      duration: `${9 + (i % 5) * 2.2}s`,
    }));
  }, []);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {particles.map((p) => (
        <span
          key={p.id}
          className="gold-dust-particle"
          style={{
            left: p.left,
            top: p.top,
            width: `${p.size}px`,
            height: `${p.size}px`,
            animationDelay: p.delay,
            animationDuration: p.duration,
          }}
        />
      ))}
    </div>
  );
};

export default GoldenAmbientEffect;


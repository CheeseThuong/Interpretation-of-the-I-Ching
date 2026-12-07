import { cn } from '@/lib/utils';

interface BorderBeamProps {
  active?: boolean;
  className?: string;
}

/**
 * Subtle antique-gold conic sweep border adapted from Magic UI BorderBeam.
 * Uses pure CSS GPU keyframes and disables automatically under `prefers-reduced-motion`.
 */
export function BorderBeam({ active = true, className }: BorderBeamProps) {
  if (!active) return null;

  return (
    <div
      aria-hidden="true"
      className={cn(
        'kd-border-beam pointer-events-none absolute inset-0 rounded-[inherit]',
        className,
      )}
    />
  );
}


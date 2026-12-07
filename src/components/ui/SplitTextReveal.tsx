import { cn } from '@/lib/utils';

interface SplitTextRevealProps {
  text: string;
  className?: string;
  staggerMs?: number;
}

/**
 * Lightweight word-by-word entrance adapted from React Bits SplitText.
 * Renders pure CSS keyframe spans with zero heavy JS animation runtime.
 */
export function SplitTextReveal({
  text,
  className,
  staggerMs = 36,
}: SplitTextRevealProps) {
  const words = text.split(' ');

  return (
    <span className={cn('inline-block', className)}>
      {words.map((word, index) => (
        <span
          key={`${word}-${index}`}
          className="kd-split-word inline-block will-change-[opacity,transform]"
          style={{
            animationDelay: `${index * staggerMs}ms`,
          }}
        >
          {word}
          {index < words.length - 1 ? '\u00A0' : ''}
        </span>
      ))}
    </span>
  );
}


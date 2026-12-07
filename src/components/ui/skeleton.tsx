import * as React from 'react';
import { cn } from '@/lib/utils';

function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-lg bg-foreground/8 dark:bg-foreground/10 motion-reduce:animate-none',
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };


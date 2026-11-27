import React from 'react';
import { cn } from '@/lib/utils';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  rounded?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
}

const roundedClasses = {
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  xl: 'rounded-xl',
  '2xl': 'rounded-2xl',
  full: 'rounded-full',
};

export function Skeleton({ className, rounded = 'xl', ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse-soft bg-border/60',
        roundedClasses[rounded],
        className,
      )}
      {...props}
    />
  );
}

export function CardSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-border bg-surface p-5 space-y-3',
        className,
      )}
    >
      <Skeleton className="h-36 w-full" rounded="xl" />
      <Skeleton className="h-5 w-3/4" rounded="lg" />
      <Skeleton className="h-4 w-full" rounded="lg" />
      <Skeleton className="h-4 w-2/3" rounded="lg" />
    </div>
  );
}

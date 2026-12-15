'use client';

import React, { useId } from 'react';
import { ReactionType } from '@/types';
import { cn } from '@/lib/utils';

export type ReactionIconVariant = ReactionType | 'idle';

export interface ReactionMetaItem {
  id: ReactionType;
  label: string;
  colorVar: string;
  bgVar: string;
  borderVar: string;
  animClass: string;
}

export const REACTION_LIST: ReactionMetaItem[] = [
  {
    id: 'love',
    label: 'Love',
    colorVar: 'var(--reaction-love)',
    bgVar: 'var(--reaction-love-bg)',
    borderVar: 'var(--reaction-love-border)',
    animClass: 'animate-reaction-love',
  },
  {
    id: 'broken',
    label: 'Broken',
    colorVar: 'var(--reaction-broken)',
    bgVar: 'var(--reaction-broken-bg)',
    borderVar: 'var(--reaction-broken-border)',
    animClass: 'animate-reaction-broken',
  },
  {
    id: 'giggles',
    label: 'Giggles',
    colorVar: 'var(--reaction-giggles)',
    bgVar: 'var(--reaction-giggles-bg)',
    borderVar: 'var(--reaction-giggles-border)',
    animClass: 'animate-reaction-giggles',
  },
];

export const REACTION_META: Record<ReactionType, ReactionMetaItem> = {
  love: REACTION_LIST[0],
  broken: REACTION_LIST[1],
  giggles: REACTION_LIST[2],
};

// Baseline symmetrical heart silhouette on 24x24 grid
const BASE_HEART_PATH =
  'M 12 20.6 C 12 20.6 3.2 14.8 3.2 8.7 C 3.2 5.6 5.6 3.5 8.4 3.5 C 10.2 3.5 11.4 4.5 12 5.7 C 12.6 4.5 13.8 3.5 15.6 3.5 C 18.4 3.5 20.8 5.6 20.8 8.7 C 20.8 14.8 12 20.6 12 20.6 Z';

// Two separate closed halves split by a sharp ~1.9px negative-space 4-segment zigzag fracture
const BROKEN_LEFT_HALF =
  'M 11.05 4.95 C 10.2 4.0 9.3 3.5 8.1 3.5 C 5.3 3.5 3.0 5.6 3.0 8.7 C 3.0 14.3 10.4 19.5 11.15 20.0 L 10.15 16.2 L 12.35 12.6 L 9.85 9.1 Z';

const BROKEN_RIGHT_HALF =
  'M 12.95 4.95 C 13.8 4.0 14.7 3.5 15.9 3.5 C 18.7 3.5 21.0 5.6 21.0 8.7 C 21.0 14.3 13.6 19.5 12.85 20.0 L 12.05 16.2 L 14.25 12.6 L 11.75 9.1 Z';

export interface ReactionIconProps {
  variant: ReactionIconVariant;
  className?: string;
  animate?: boolean;
  style?: React.CSSProperties;
}

export function ReactionIcon({
  variant,
  className,
  animate = false,
  style,
}: ReactionIconProps) {
  const rawMaskId = useId();
  const maskId = `giggles-cutout-${rawMaskId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const animClass =
    animate && variant !== 'idle' ? REACTION_META[variant].animClass : undefined;

  if (variant === 'idle') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        style={style}
        className={cn('h-4 w-4 shrink-0', className)}
      >
        <path
          d={BASE_HEART_PATH}
          stroke="currentColor"
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (variant === 'love') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        style={{ color: 'var(--reaction-love)', ...style }}
        className={cn('h-4 w-4 shrink-0', animClass, className)}
      >
        <path d={BASE_HEART_PATH} />
      </svg>
    );
  }

  if (variant === 'broken') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        style={{ color: 'var(--reaction-broken)', ...style }}
        className={cn('h-4 w-4 shrink-0', animClass, className)}
      >
        <path d={BROKEN_LEFT_HALF} />
        <path d={BROKEN_RIGHT_HALF} />
      </svg>
    );
  }

  // 'giggles': base heart tilted counter-clockwise ~13°, masked ^ ^ eyes + open smile, external vibration arcs
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      style={{ color: 'var(--reaction-giggles)', ...style }}
      className={cn('h-4 w-4 shrink-0', animClass, className)}
    >
      <defs>
        <mask id={maskId}>
          <rect x="0" y="0" width="24" height="24" fill="white" />
          {/* Two symmetrical upward-curved laughing eyes (^ ^) */}
          <path
            d="M 6.7 10.6 Q 8.3 8.5 9.9 10.6"
            fill="none"
            stroke="black"
            strokeWidth={1.85}
            strokeLinecap="round"
          />
          <path
            d="M 14.1 10.6 Q 15.7 8.5 17.3 10.6"
            fill="none"
            stroke="black"
            strokeWidth={1.85}
            strokeLinecap="round"
          />
          {/* Clean open-smile cutout (no pupils or teeth) */}
          <path
            d="M 8.2 12.6 Q 12 13.3 15.8 12.6 C 15.5 15.9 14.0 17.4 12 17.4 C 10.0 17.4 8.5 15.9 8.2 12.6 Z"
            fill="black"
          />
        </mask>
      </defs>

      <g transform="translate(12 12.5) rotate(-13) scale(0.88) translate(-12 -12.5)">
        <path d={BASE_HEART_PATH} fill="currentColor" mask={`url(#${maskId})`} />
      </g>

      {/* Crisp curved vibration arcs outside upper-left and lower-right edges */}
      <path
        d="M 1.8 6.4 Q 2.5 3.6 5.0 2.2"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
      />
      <path
        d="M 22.2 13.8 Q 20.9 16.9 18.2 18.8"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
      />
    </svg>
  );
}

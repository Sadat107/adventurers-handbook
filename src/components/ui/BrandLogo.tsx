import React from 'react';
import { cn } from '@/lib/utils';

export interface BrandLogoProps {
  className?: string;
  size?: number;
}

/**
 * Symmetrical Architectural "AH" Monogram SVG mark.
 * Uses currentColor for primary struts and the active theme accent for the north compass diamond.
 */
export function BrandLogo({ className, size }: BrandLogoProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      {/* Cardinal North Diamond at Apex */}
      <polygon
        points="32,3 36.5,8.5 32,14 27.5,8.5"
        style={{ fill: 'var(--color-accent, #F59E0B)' }}
      />

      {/* Outer Angled Compass-Peak Struts ("A") */}
      <path
        d="M32 14.5L9.5 56H15.2L32 23.8L48.8 56H54.5L32 14.5Z"
        fill="currentColor"
      />

      {/* Interlocked Structural Pillars ("H") mitered cleanly to the A-frame */}
      <path d="M21.5 34L25.9 25.8V56H21.5V34Z" fill="currentColor" opacity="0.9" />
      <path d="M42.5 34L38.1 25.8V56H42.5V34Z" fill="currentColor" opacity="0.9" />

      {/* Crisp Architectural Crossbar ("H" & "A" bridge) */}
      <rect x="18" y="39.5" width="28" height="4.2" rx="1" fill="currentColor" />
    </svg>
  );
}

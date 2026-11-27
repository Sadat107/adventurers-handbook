'use client';

import React from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { BottomNav } from '@/components/layout/BottomNav';
import { cn } from '@/lib/utils';

export interface PageShellProps {
  children: React.ReactNode;
  className?: string;
  fullWidth?: boolean;
}

export function PageShell({ children, className, fullWidth = false }: PageShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-text">
      <Navbar />
      <main
        className={cn(
          'flex-1 w-full pb-24 pt-6 md:pb-12',
          !fullWidth && 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8',
          className,
        )}
      >
        {children}
      </main>
      <BottomNav />
    </div>
  );
}

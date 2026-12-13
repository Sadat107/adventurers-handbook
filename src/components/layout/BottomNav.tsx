'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Compass, Home, LayoutGrid, Plus, User } from 'lucide-react';
import { useAuth } from '@/lib/hooks/useAuth';
import { useLanguage } from '@/context/LanguageContext';
import { cn } from '@/lib/utils';

export function BottomNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { t } = useLanguage();

  const profileHref = user ? '/profile' : '/auth';

  // Strictly balanced 5-slot layout with Create dead-center
  const items = [
    { id: 'home', href: '/', label: t('nav.home'), icon: Home, isCreate: false },
    { id: 'skills', href: '/skills', label: t('nav.skills'), icon: Compass, isCreate: false },
    { id: 'create', href: '/board?create=1', label: t('nav.createPlus'), icon: Plus, isCreate: true },
    { id: 'board', href: '/board', label: t('nav.board'), icon: LayoutGrid, isCreate: false },
    { id: 'profile', href: profileHref, label: t('nav.profile'), icon: User, isCreate: false },
  ];

  const isActive = (href: string, id: string) => {
    if (href === '/') return pathname === '/';
    if (href.includes('?')) return false;
    if (id === 'profile') {
      return pathname.startsWith('/profile') || pathname.startsWith('/auth') || pathname.startsWith('/u/');
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 inset-x-0 z-40 border-t border-border bg-surface/95 backdrop-blur-md safe-bottom md:hidden"
    >
      <div className="mx-auto grid h-16 max-w-lg grid-cols-5 items-center px-2">
        {items.map(item => {
          const Icon = item.icon;
          const active = isActive(item.href, item.id);

          if (item.isCreate) {
            return (
              <div key={item.id} className="flex items-center justify-center">
                <Link
                  href={item.href}
                  onClick={() => {
                    if (pathname === '/board') {
                      window.dispatchEvent(new CustomEvent('handbook-open-creator'));
                    }
                  }}
                  aria-label={item.label}
                  className={cn(
                    'flex min-w-[48px] min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-2xl px-3.5 py-1.5 text-xs font-semibold transition-transform active:scale-95',
                    active
                      ? 'bg-primary-hover text-white shadow-md'
                      : 'bg-primary text-white shadow-sm hover:bg-primary-hover',
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span className="text-[10px] leading-none truncate max-w-[56px]">
                    {item.label}
                  </span>
                </Link>
              </div>
            );
          }

          return (
            <Link
              key={item.id}
              href={item.href}
              className={cn(
                'flex min-w-[44px] min-h-[44px] flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-1 text-[10px] font-medium transition-colors',
                active ? 'text-primary' : 'text-text-muted hover:text-text',
              )}
            >
              <Icon className={cn('h-4 w-4', active && 'stroke-[2.3]')} />
              <span className="leading-none truncate max-w-[58px]">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Check,
  Compass,
  Home,
  LayoutGrid,
  LogIn,
  LogOut,
  Palette,
  PlusCircle,
  Settings,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '@/lib/hooks/useAuth';
import { useNetworkStatus } from '@/lib/network';
import { useLanguage } from '@/context/LanguageContext';
import { useThemeContext } from '@/components/ui/ThemeProvider';
import { useToastContext } from '@/components/ui/Toast';
import { Badge } from '@/components/ui/Badge';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button } from '@/components/ui/Button';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { cn } from '@/lib/utils';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout, isMockMode } = useAuth();
  const { isOffline } = useNetworkStatus();
  const { t } = useLanguage();
  const { themeId, setTheme, themes } = useThemeContext();
  const { addToast } = useToastContext();

  const navLinks = [
    { href: '/', label: t('nav.home'), icon: Home },
    { href: '/skills', label: t('nav.skills'), icon: Compass },
    { href: '/board', label: t('nav.board'), icon: LayoutGrid },
    { href: '/board?create=1', label: t('nav.addPin'), icon: PlusCircle },
  ];

  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!themeMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setThemeMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setThemeMenuOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [themeMenuOpen]);

  const handleLogout = async () => {
    await logout();
    addToast('info', 'Signed out', 'See you on your next adventure.');
    router.push('/auth');
  };

  const isRouteActive = (href: string) => {
    if (href === '/') return pathname === '/';
    if (href === '/profile') return pathname === '/profile';
    if (href.includes('?')) return false;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/90 backdrop-blur-md safe-top">
      <div className="mx-auto flex min-h-16 w-full max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:gap-6 lg:px-10">
        {/* Left: Brand + Demo Mode */}
        <div className="flex shrink-0 items-center gap-3.5 min-w-0">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-3 rounded-xl py-0.5 pr-2 text-text transition-opacity hover:opacity-85"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-bg text-text shadow-sm">
              <BrandLogo className="h-7 w-7" />
            </div>
            <span className="inline-flex flex-col justify-center gap-0.5 whitespace-nowrap">
              <span className="text-xs font-medium tracking-wider opacity-85 leading-snug">
                Adventurer&apos;s
              </span>
              <span className="text-base sm:text-lg font-bold tracking-tight leading-snug">
                HandBook
              </span>
            </span>
          </Link>

          {isMockMode && (
            <Badge variant="accent" size="sm" className="hidden sm:inline-flex shrink-0 whitespace-nowrap">
              <Sparkles className="h-3 w-3" />
              Demo Mode
            </Badge>
          )}
          {isOffline && (
            <Badge
              variant="warning"
              size="sm"
              className="hidden sm:inline-flex shrink-0 whitespace-nowrap"
              title="You are currently offline"
            >
              <WifiOff className="h-3 w-3" />
              Offline
            </Badge>
          )}
        </div>

        {/* Center: Desktop Nav */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-4 lg:gap-6">
          {navLinks.map(link => {
            const Icon = link.icon;
            const active = isRouteActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => {
                  if (link.href.includes('create=1') && pathname === '/board') {
                    window.dispatchEvent(new CustomEvent('handbook-open-creator'));
                  }
                }}
                className={cn(
                  'inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-primary/15 text-primary'
                    : 'text-text-muted hover:bg-border/30 hover:text-text',
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right: Theme Switcher & Auth/Profile */}
        <div className="flex shrink-0 items-center gap-3 lg:gap-4">
          {isOffline && (
            <Badge
              variant="warning"
              size="sm"
              className="sm:hidden shrink-0 whitespace-nowrap"
              title="You are currently offline"
            >
              <WifiOff className="h-3 w-3" />
              Offline
            </Badge>
          )}
          {isMockMode && (
            <Badge variant="accent" size="sm" className="sm:hidden shrink-0 whitespace-nowrap">
              Demo
            </Badge>
          )}

          {/* Theme Switcher Popover */}
          <div className="relative" ref={popoverRef}>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setThemeMenuOpen(prev => !prev)}
              aria-label="Switch theme"
              aria-expanded={themeMenuOpen}
              aria-haspopup="menu"
              title="Switch theme"
            >
              <Palette className="h-5 w-5" />
            </Button>

            {themeMenuOpen && (
              <div
                role="menu"
                aria-label="Theme selection"
                className="animate-fade-in absolute right-0 mt-2 w-60 rounded-2xl border border-border bg-surface p-2 shadow-xl z-50"
              >
                <div className="px-2.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Choose Theme
                </div>
                <div className="mt-1 space-y-1">
                  {themes.map(t => {
                    const selected = t.id === themeId;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={selected}
                        onClick={() => {
                          setTheme(t.id);
                          setThemeMenuOpen(false);
                        }}
                        className={cn(
                          'flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-sm font-medium transition-colors',
                          selected
                            ? 'bg-primary/15 text-primary'
                            : 'text-text hover:bg-border/30',
                        )}
                      >
                        <span className="flex items-center gap-2.5">
                          <span className="flex items-center -space-x-1">
                            <span
                              className="h-4 w-4 rounded-full border border-black/15"
                              style={{ backgroundColor: t.vars['--color-bg'] }}
                            />
                            <span
                              className="h-4 w-4 rounded-full border border-black/15"
                              style={{ backgroundColor: t.vars['--color-primary'] }}
                            />
                            <span
                              className="h-4 w-4 rounded-full border border-black/15"
                              style={{ backgroundColor: t.vars['--color-accent'] }}
                            />
                          </span>
                          <span>{t.name}</span>
                        </span>
                        {selected && <Check className="h-4 w-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Auth / Profile Actions */}
          {!loading && user ? (
            <div className="flex items-center gap-2.5 lg:gap-3">
              <Link
                href="/profile"
                className={cn(
                  'flex items-center gap-2 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-sm font-medium transition-colors',
                  isRouteActive('/profile')
                    ? 'bg-primary/15 text-primary'
                    : 'text-text hover:bg-border/30',
                )}
                title="Profile & Settings"
              >
                <UserAvatar
                  src={user.avatar_url}
                  name={user.full_name}
                  username={user.username}
                  size="sm"
                />
                <span className="hidden lg:inline max-w-[140px] truncate">
                  {user.full_name || user.username}
                </span>
              </Link>

              <Link
                href="/profile/settings"
                className={cn(
                  'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors',
                  isRouteActive('/profile/settings')
                    ? 'bg-primary/15 text-primary'
                    : 'text-text-muted hover:bg-border/30 hover:text-text',
                )}
                title="Profile Settings"
                aria-label="Profile Settings"
              >
                <Settings className="h-4 w-4" />
              </Link>

              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                leftIcon={<LogOut className="h-4 w-4" />}
                className="hidden sm:inline-flex whitespace-nowrap"
                aria-label={t('nav.logOut')}
              >
                {t('nav.logOut')}
              </Button>
            </div>
          ) : (
            !loading && (
              <Link href="/auth" className="shrink-0">
                <Button
                  variant="primary"
                  size="sm"
                  className="whitespace-nowrap"
                  leftIcon={<LogIn className="h-4 w-4" />}
                >
                  {t('nav.signIn')}
                </Button>
              </Link>
            )
          )}
        </div>
      </div>
    </header>
  );
}

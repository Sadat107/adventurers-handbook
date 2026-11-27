'use client';

import React from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePwaInstall } from '@/context/PwaInstallContext';
import { Button } from '@/components/ui/Button';

export function InstallPrompt() {
  const {
    canInstall,
    isInstalled,
    isIosSafari,
    bannerDismissed,
    installing,
    promptInstall,
    dismissBanner,
  } = usePwaInstall();

  if (isInstalled || bannerDismissed || (!canInstall && !isIosSafari)) {
    return null;
  }

  return (
    <aside
      aria-label="Install Adventurer's HandBook app"
      className="fixed bottom-20 left-4 right-4 z-30 mx-auto max-w-xl animate-slide-up rounded-2xl border border-primary/30 bg-surface p-4 shadow-xl md:bottom-6"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <Smartphone className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-text">Install Adventurer&apos;s HandBook</p>

          {canInstall ? (
            <p className="mt-0.5 text-xs text-text-muted">
              Add HandBook to your home screen for full-screen access, offline fallback, and quick launch.
            </p>
          ) : (
            <p className="mt-1 flex flex-wrap items-center gap-1 text-xs text-text-muted">
              On iOS Safari: tap
              <span className="inline-flex items-center gap-1 rounded-md border border-border bg-bg px-1.5 py-0.5 font-medium text-text">
                <Share className="h-3 w-3 text-primary" />
                Share
              </span>
              then <strong className="font-semibold text-text">Add to Home Screen</strong>.
            </p>
          )}

          {canInstall && (
            <div className="mt-3 flex items-center gap-2">
              <Button
                type="button"
                variant="primary"
                size="sm"
                isLoading={installing}
                onClick={promptInstall}
                leftIcon={<Download className="h-3.5 w-3.5" />}
              >
                Install App
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={dismissBanner}>
                Not now
              </Button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={dismissBanner}
          aria-label="Dismiss install banner"
          className="rounded-lg p-1 text-text-muted transition-colors hover:bg-border/40 hover:text-text"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </aside>
  );
}

export default InstallPrompt;

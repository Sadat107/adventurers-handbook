'use client';

import { useEffect } from 'react';

/**
 * Registers the Adventurer's HandBook service worker in production and
 * quietly pre-warms core offline routes once activated while online.
 * In development on localhost, unregisters stale workers so HMR stays clean.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    const host = window.location.hostname;
    const isLocalhost = host === 'localhost' || host === '127.0.0.1';

    if (process.env.NODE_ENV !== 'production') {
      if (isLocalhost) {
        navigator.serviceWorker.getRegistrations().then((regs) => {
          regs.forEach((reg) => {
            reg.unregister().catch(() => {});
          });
        });
      }
      return;
    }

    let cancelled = false;

    const triggerPrewarm = (worker: ServiceWorker | null | undefined) => {
      if (cancelled || !worker || !navigator.onLine) return;
      const send = () => {
        if (!cancelled && navigator.onLine) {
          worker.postMessage({ type: 'PREWARM_SHELL' });
        }
      };

      const win = window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      };
      if (typeof win.requestIdleCallback === 'function') {
        win.requestIdleCallback(send, { timeout: 2500 });
      } else {
        window.setTimeout(send, 1200);
      }
    };

    navigator.serviceWorker
      .register('/sw.js')
      .then((registration) => {
        if (cancelled) return;

        if (registration.active) {
          triggerPrewarm(registration.active);
        }

        const watchInstalling = (worker: ServiceWorker | null) => {
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'activated') {
              triggerPrewarm(worker);
            }
          });
        };

        watchInstalling(registration.installing);
        registration.addEventListener('updatefound', () => {
          watchInstalling(registration.installing);
        });
      })
      .catch((err) => {
        console.warn('Service worker registration failed:', err);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}

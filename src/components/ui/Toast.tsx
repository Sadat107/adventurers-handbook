'use client';

import React, { createContext, useContext } from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { useToast } from '@/lib/hooks/useToast';
import { ToastMessage } from '@/types';
import { cn } from '@/lib/utils';

interface ToastContextValue {
  toasts: ToastMessage[];
  addToast: (type: ToastMessage['type'], title: string, description?: string) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToastContext(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToastContext must be used within a ToastProvider');
  }
  return ctx;
}

const iconMap: Record<ToastMessage['type'], React.ReactNode> = {
  success: <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />,
  error: <AlertCircle className="h-5 w-5 text-rose-500 shrink-0" />,
  warning: <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" />,
  info: <Info className="h-5 w-5 text-primary shrink-0" />,
};

const accentBorderMap: Record<ToastMessage['type'], string> = {
  success: 'border-l-4 border-l-emerald-500',
  error: 'border-l-4 border-l-rose-500',
  warning: 'border-l-4 border-l-amber-500',
  info: 'border-l-4 border-l-primary',
};

export function ToastContainer() {
  const ctx = useContext(ToastContext);
  if (!ctx || ctx.toasts.length === 0) return null;

  const { toasts, removeToast } = ctx;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="fixed bottom-20 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0 md:bottom-6"
    >
      {toasts.map(toast => (
        <div
          key={toast.id}
          role="status"
          className={cn(
            'animate-slide-up flex items-start gap-3 rounded-xl border border-border bg-surface p-3.5 text-text shadow-lg',
            accentBorderMap[toast.type],
          )}
        >
          <div className="mt-0.5">{iconMap[toast.type]}</div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold leading-snug text-text">{toast.title}</p>
            {toast.description && (
              <p className="mt-0.5 text-xs leading-relaxed text-text-muted">
                {toast.description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => removeToast(toast.id)}
            aria-label="Dismiss notification"
            className="rounded-lg p-1 text-text-muted transition-colors hover:bg-border/40 hover:text-text"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const toastState = useToast();

  return (
    <ToastContext.Provider value={toastState}>
      {children}
      <ToastContainer />
    </ToastContext.Provider>
  );
}

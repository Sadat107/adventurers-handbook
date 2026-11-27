'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, LogIn, Mail, Lock, Sparkles } from 'lucide-react';
import { useAuth } from '@/lib/hooks/useAuth';
import { useToastContext } from '@/components/ui/Toast';
import { Button } from '@/components/ui/Button';

export interface LoginFormProps {
  onSuccess?: () => void;
  onSwitchToRegister?: () => void;
}

export function LoginForm({ onSuccess, onSwitchToRegister }: LoginFormProps) {
  const router = useRouter();
  const { login, isMockMode } = useAuth();
  const { addToast } = useToastContext();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const performLogin = async (loginEmail: string, loginPassword: string) => {
    setErrorMsg(null);
    if (!loginEmail.trim() || !loginPassword) {
      setErrorMsg('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await login(loginEmail.trim(), loginPassword);
      if (error) {
        setErrorMsg(error.message || 'Unable to sign in. Check your credentials.');
        addToast('error', 'Sign in failed', error.message);
        return;
      }

      // Sync theme in mock mode if stored on the mock session
      if (isMockMode && typeof window !== 'undefined') {
        try {
          const raw = window.localStorage.getItem('mock-session');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.theme) {
              window.dispatchEvent(new CustomEvent('handbook-theme-sync', { detail: parsed.theme }));
            }
          }
        } catch {
          // Ignore malformed session
        }
      }

      addToast('success', 'Welcome back!', 'You are now signed in.');
      if (onSuccess) {
        onSuccess();
      } else {
        router.push('/');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  const handleQuickDemo = async () => {
    setEmail('demo@handbook.app');
    setPassword('demo1234');
    await performLogin('demo@handbook.app', 'demo1234');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-600 dark:text-rose-400"
        >
          {errorMsg}
        </div>
      )}

      <div>
        <label htmlFor="login-email" className="mb-1.5 block text-sm font-medium text-text">
          Email
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="adventurer@handbook.app"
            className="w-full rounded-xl border border-border bg-bg py-2.5 pl-10 pr-3.5 text-sm text-text placeholder:text-text-muted/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
      </div>

      <div>
        <label htmlFor="login-password" className="mb-1.5 block text-sm font-medium text-text">
          Password
        </label>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <input
            id="login-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            required
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-xl border border-border bg-bg py-2.5 pl-10 pr-10 text-sm text-text placeholder:text-text-muted/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          <button
            type="button"
            onClick={() => setShowPassword(prev => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <div className="pt-1 space-y-2.5">
        <Button
          type="submit"
          variant="primary"
          fullWidth
          isLoading={submitting}
          leftIcon={<LogIn className="h-4 w-4" />}
        >
          Sign In
        </Button>

        {isMockMode && (
          <Button
            type="button"
            variant="outline"
            fullWidth
            disabled={submitting}
            onClick={handleQuickDemo}
            leftIcon={<Sparkles className="h-4 w-4 text-accent" />}
          >
            Instant Demo Login (demo@handbook.app)
          </Button>
        )}
      </div>

      {onSwitchToRegister && (
        <p className="pt-1 text-center text-sm text-text-muted">
          New to Adventurer&apos;s HandBook?{' '}
          <button
            type="button"
            onClick={onSwitchToRegister}
            className="font-semibold text-primary hover:underline"
          >
            Create an account
          </button>
        </p>
      )}
    </form>
  );
}

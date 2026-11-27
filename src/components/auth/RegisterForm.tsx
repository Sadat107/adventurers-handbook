'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AtSign, Check, Eye, EyeOff, Lock, Mail, User, UserPlus } from 'lucide-react';
import { Gender, ThemeId } from '@/types';
import { themes } from '@/config/themes';
import { signUp } from '@/lib/db/auth';
import { isMockMode } from '@/lib/db/client';
import { useThemeContext } from '@/components/ui/ThemeProvider';
import { useToastContext } from '@/components/ui/Toast';
import { Button } from '@/components/ui/Button';
import { GENDER_OPTIONS, cn } from '@/lib/utils';

export interface RegisterFormProps {
  onSuccess?: () => void;
  onSwitchToLogin?: () => void;
}

export function RegisterForm({ onSuccess, onSwitchToLogin }: RegisterFormProps) {
  const router = useRouter();
  const { themeId, setTheme } = useThemeContext();
  const { addToast } = useToastContext();

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [gender, setGender] = useState<Gender>('prefer_not_to_say');
  const [selectedTheme, setSelectedTheme] = useState<ThemeId>(themeId);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!fullName.trim() || !username.trim() || !email.trim() || !password) {
      setErrorMsg('Please fill out all required fields.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      const { user, error } = await signUp(
        email.trim(),
        password,
        fullName.trim(),
        username.trim().toLowerCase().replace(/\s+/g, '_'),
        gender,
        selectedTheme,
      );

      if (error) {
        setErrorMsg(error.message || 'Could not create your account.');
        addToast('error', 'Registration failed', error.message);
        return;
      }

      if (isMockMode && typeof window !== 'undefined') {
        window.dispatchEvent(new Event('handbook-auth-sync'));
        window.dispatchEvent(new CustomEvent('handbook-theme-sync', { detail: selectedTheme }));
      } else {
        await setTheme(selectedTheme);
      }

      if (user) {
        addToast(
          'success',
          'Account created!',
          isMockMode
            ? 'Your demo profile is ready.'
            : 'Welcome to Adventurer\'s HandBook.',
        );
        if (onSuccess) {
          onSuccess();
        } else {
          router.push('/');
        }
      } else {
        addToast('info', 'Check your inbox', 'Confirm your email to finish signing in.');
        onSwitchToLogin?.();
      }
    } finally {
      setSubmitting(false);
    }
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="reg-fullname" className="mb-1.5 block text-sm font-medium text-text">
            Full Name
          </label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <input
              id="reg-fullname"
              type="text"
              autoComplete="name"
              required
              value={fullName}
              onChange={e => setFullName(e.target.value)}
              placeholder="Amina Al-Mansoor"
              className="w-full rounded-xl border border-border bg-bg py-2.5 pl-10 pr-3.5 text-sm text-text placeholder:text-text-muted/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>

        <div>
          <label htmlFor="reg-username" className="mb-1.5 block text-sm font-medium text-text">
            Username
          </label>
          <div className="relative">
            <AtSign className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <input
              id="reg-username"
              type="text"
              autoComplete="username"
              required
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="amina_craft"
              className="w-full rounded-xl border border-border bg-bg py-2.5 pl-10 pr-3.5 text-sm text-text placeholder:text-text-muted/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>
      </div>

      <div>
        <label htmlFor="reg-email" className="mb-1.5 block text-sm font-medium text-text">
          Email
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-border bg-bg py-2.5 pl-10 pr-3.5 text-sm text-text placeholder:text-text-muted/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
      </div>

      <div>
        <label htmlFor="reg-password" className="mb-1.5 block text-sm font-medium text-text">
          Password
        </label>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <input
            id="reg-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            required
            minLength={6}
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="At least 6 characters"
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

      <div>
        <span className="mb-1.5 block text-sm font-medium text-text">Gender</span>
        <div className="grid grid-cols-3 gap-2">
          {GENDER_OPTIONS.map(option => (
            <button
              key={option.value}
              type="button"
              onClick={() => setGender(option.value)}
              className={cn(
                'rounded-xl border px-2.5 py-2 text-xs font-medium transition-colors sm:text-sm',
                gender === option.value
                  ? 'border-primary bg-primary/15 text-primary'
                  : 'border-border bg-bg text-text-muted hover:border-primary/40 hover:text-text',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="mb-1.5 block text-sm font-medium text-text">Default Theme</span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {themes.map(t => {
            const active = selectedTheme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTheme(t.id)}
                className={cn(
                  'flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium transition-all',
                  active
                    ? 'border-primary bg-primary/15 text-primary ring-1 ring-primary/30'
                    : 'border-border bg-bg text-text hover:border-primary/40',
                )}
              >
                <span className="flex items-center gap-2 truncate">
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/15"
                    style={{ backgroundColor: t.vars['--color-primary'] }}
                  />
                  <span className="truncate">{t.name}</span>
                </span>
                {active && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      <Button
        type="submit"
        variant="primary"
        fullWidth
        isLoading={submitting}
        leftIcon={<UserPlus className="h-4 w-4" />}
      >
        Create Account
      </Button>

      {onSwitchToLogin && (
        <p className="pt-1 text-center text-sm text-text-muted">
          Already have an account?{' '}
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="font-semibold text-primary hover:underline"
          >
            Sign in
          </button>
        </p>
      )}
    </form>
  );
}

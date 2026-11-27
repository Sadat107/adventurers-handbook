'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, LogOut, Sparkles, UserCheck } from 'lucide-react';
import { useAuth } from '@/lib/hooks/useAuth';
import { useToastContext } from '@/components/ui/Toast';
import { PageShell } from '@/components/layout/PageShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { LoginForm } from '@/components/auth/LoginForm';
import { RegisterForm } from '@/components/auth/RegisterForm';
import { cn, getInitials } from '@/lib/utils';

type AuthTab = 'login' | 'register';

export default function AuthPage() {
  const { user, loading, logout, isMockMode } = useAuth();
  const { addToast } = useToastContext();
  const [activeTab, setActiveTab] = useState<AuthTab>('login');

  const handleSignOut = async () => {
    await logout();
    addToast('info', 'Signed out', 'You can now sign in with another account.');
  };

  return (
    <PageShell className="flex items-center justify-center">
      <div className="w-full max-w-md space-y-5 py-4 sm:py-8">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-white shadow-md">
            <BookOpen className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
            Adventurer&apos;s HandBook
          </h1>
          <p className="text-sm text-text-muted">
            Your personal skill-building companion, study journal, and inspiration board.
          </p>
        </div>

        {/* Demo Mode Banner */}
        {isMockMode && (
          <div className="flex items-start gap-3 rounded-2xl border border-accent/30 bg-accent/10 p-4 text-sm">
            <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-text">Demo Mode Active</span>
                <Badge variant="accent" size="sm">
                  Local Storage
                </Badge>
              </div>
              <p className="text-xs leading-relaxed text-text-muted">
                No Supabase keys configured. Accounts, themes, notes, and skill progress are
                saved locally in your browser so you can explore and switch accounts freely.
              </p>
            </div>
          </div>
        )}

        {/* Currently Signed-In Account Card (account-switching friendly) */}
        {!loading && user && (
          <Card className="border-primary/30 bg-primary/5" padding="sm">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                  {getInitials(user.full_name || user.username)}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-primary">
                    <UserCheck className="h-3.5 w-3.5" />
                    <span>Currently signed in</span>
                  </div>
                  <p className="truncate text-sm font-semibold text-text">
                    {user.full_name || user.username}
                  </p>
                  {user.email && (
                    <p className="truncate text-xs text-text-muted">{user.email}</p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <Link href="/profile">
                  <Button variant="secondary" size="sm">
                    Profile
                  </Button>
                </Link>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSignOut}
                  aria-label="Sign out"
                  title="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-border/70 pt-2.5 text-xs text-text-muted">
              <span>Want to switch accounts? Use the form below.</span>
              <Link
                href="/"
                className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
              >
                Go Home
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </Card>
        )}

        {/* Main Auth Card */}
        <Card padding="lg">
          <CardHeader>
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="grid grid-cols-2 rounded-xl bg-bg p-1 border border-border"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'login'}
                onClick={() => setActiveTab('login')}
                className={cn(
                  'rounded-lg py-2 text-sm font-semibold transition-all',
                  activeTab === 'login'
                    ? 'bg-surface text-text shadow-sm'
                    : 'text-text-muted hover:text-text',
                )}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'register'}
                onClick={() => setActiveTab('register')}
                className={cn(
                  'rounded-lg py-2 text-sm font-semibold transition-all',
                  activeTab === 'register'
                    ? 'bg-surface text-text shadow-sm'
                    : 'text-text-muted hover:text-text',
                )}
              >
                Create Account
              </button>
            </div>

            <div className="pt-2">
              <CardTitle>
                {activeTab === 'login' ? 'Welcome back, Adventurer' : 'Begin your HandBook'}
              </CardTitle>
              <CardDescription>
                {activeTab === 'login'
                  ? user
                    ? 'Sign in to switch to a different account.'
                    : 'Sign in to sync your skills, notes, and theme.'
                  : 'Set up your profile and pick your favorite theme.'}
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent>
            {activeTab === 'login' ? (
              <LoginForm onSwitchToRegister={() => setActiveTab('register')} />
            ) : (
              <RegisterForm onSwitchToLogin={() => setActiveTab('login')} />
            )}
          </CardContent>
        </Card>
      </div>
    </PageShell>
  );
}

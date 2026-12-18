'use client';

import { useEffect, useState } from 'react';
import { normalizeThemeId } from '@/config/themes';
import { normalizeGender } from '@/lib/utils';
import { UserProfile } from '@/types';

export const CACHED_PROFILE_STORAGE_KEY = 'ah_cached_profile_v1';
const SUPABASE_AUTH_STORAGE_KEY = 'adventurers-handbook-auth';

export function isBrowserOnline(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

export function useNetworkStatus(): { isOnline: boolean; isOffline: boolean } {
  const [isOnline, setIsOnline] = useState<boolean>(() => isBrowserOnline());

  useEffect(() => {
    setIsOnline(isBrowserOnline());

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return { isOnline, isOffline: !isOnline };
}

export function readCachedProfile(): UserProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CACHED_PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserProfile & { display_name?: string };
    if (!parsed?.id || !parsed?.username) return null;
    return {
      ...parsed,
      full_name: parsed.full_name || parsed.display_name || parsed.username,
      gender: normalizeGender(parsed.gender),
      theme: normalizeThemeId(parsed.theme),
    };
  } catch {
    return null;
  }
}

export function writeCachedProfile(profile: UserProfile): void {
  if (typeof window === 'undefined' || !profile?.id) return;
  try {
    const snapshot = {
      id: profile.id,
      username: profile.username,
      full_name: profile.full_name,
      display_name: profile.full_name,
      email: profile.email,
      bio: profile.bio,
      avatar_url: profile.avatar_url,
      avatar_path: profile.avatar_path,
      avatar_visibility: profile.avatar_visibility ?? 'public',
      show_display_name: profile.show_display_name ?? true,
      show_bio: profile.show_bio ?? true,
      show_skills: profile.show_skills ?? true,
      show_pins: profile.show_pins ?? true,
      timezone: profile.timezone || 'Asia/Dhaka',
      prayer_school: profile.prayer_school || 'Hanafi',
      gender: normalizeGender(profile.gender),
      theme: normalizeThemeId(profile.theme),
      created_at: profile.created_at,
      updated_at: profile.updated_at,
    };
    window.localStorage.setItem(CACHED_PROFILE_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearCachedProfile(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(CACHED_PROFILE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function hasStoredSupabaseSession(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(SUPABASE_AUTH_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as {
      access_token?: string;
      refresh_token?: string;
      user?: { id?: string };
      currentSession?: { access_token?: string; user?: { id?: string } };
    };
    return Boolean(
      parsed?.access_token ||
        parsed?.refresh_token ||
        parsed?.user?.id ||
        parsed?.currentSession?.access_token ||
        parsed?.currentSession?.user?.id,
    );
  } catch {
    return false;
  }
}

export function isLikelyNetworkError(err: unknown): boolean {
  if (!isBrowserOnline()) return true;
  if (!err) return false;
  const msg =
    err instanceof Error
      ? err.message
      : typeof err === 'object' && err !== null && 'message' in err
        ? String((err as { message?: unknown }).message ?? '')
        : String(err);
  const lower = msg.toLowerCase();
  return (
    lower.includes('network') ||
    lower.includes('fetch') ||
    lower.includes('timeout') ||
    lower.includes('timed out') ||
    lower.includes('offline') ||
    lower.includes('aborted') ||
    lower.includes('connection')
  );
}

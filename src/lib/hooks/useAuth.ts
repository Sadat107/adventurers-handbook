'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { getSupabaseClient, isMockMode } from '@/lib/db/client';
import { getProfile, signIn, signOut as dbSignOut } from '@/lib/db/auth';
import {
  clearCachedProfile,
  hasStoredSupabaseSession,
  isBrowserOnline,
  isLikelyNetworkError,
  readCachedProfile,
  writeCachedProfile,
} from '@/lib/network';
import {
  clearPendingThemeSync,
  readPendingThemeSync,
  resolveEffectiveThemeForUser,
  syncPendingThemeToSupabase,
  writeStoredTheme,
} from '@/lib/themeStorage';
import { normalizeGender } from '@/lib/utils';
import { UserProfile } from '@/types';

const AUTH_BOOTSTRAP_TIMEOUT_MS = 3000;

function normalizeUserProfile(profile: UserProfile): UserProfile {
  return {
    ...profile,
    gender: normalizeGender(profile.gender),
    theme: resolveEffectiveThemeForUser(profile.theme, profile.id),
  };
}

function syncThemeToStorage(theme: string | undefined, userId?: string) {
  if (typeof window === 'undefined' || (!theme && !userId)) return;
  try {
    const effective = resolveEffectiveThemeForUser(theme, userId);
    writeStoredTheme(effective);
    window.dispatchEvent(new CustomEvent('handbook-theme-sync', { detail: effective }));
  } catch {
    // Ignore storage errors
  }
}

function isConfirmedAuthRejection(error: unknown): boolean {
  if (!isBrowserOnline() || isLikelyNetworkError(error)) return false;
  const status =
    typeof error === 'object' && error !== null && 'status' in error
      ? Number((error as { status?: unknown }).status)
      : NaN;
  const msg =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message?: unknown }).message ?? '').toLowerCase()
      : '';
  return (
    status === 400 ||
    status === 401 ||
    status === 403 ||
    msg.includes('invalid refresh token') ||
    msg.includes('refresh token not found') ||
    msg.includes('jwt expired') ||
    msg.includes('user not found')
  );
}

export function useAuth() {
  const [user, setUser] = useState<UserProfile | null>(() => {
    if (typeof window === 'undefined') return null;
    if (isMockMode) {
      try {
        const raw = window.localStorage.getItem('mock-session');
        return raw ? normalizeUserProfile(JSON.parse(raw) as UserProfile) : null;
      } catch {
        return null;
      }
    }
    return readCachedProfile();
  });
  const [loading, setLoading] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    if (isMockMode) return false;
    if (!isBrowserOnline()) return false;
    // If cached profile already exists, render app shell immediately while verifying online
    return !readCachedProfile();
  });
  const [initialized, setInitialized] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (isMockMode) return true;
    return !isBrowserOnline();
  });

  const explicitSignOutRef = useRef(false);

  const loadProfile = useCallback(async (userId: string): Promise<UserProfile | null> => {
    try {
      const profile = await getProfile(userId);
      if (profile) {
        const clean = normalizeUserProfile(profile);
        setUser(clean);
        writeCachedProfile(clean);
        syncThemeToStorage(clean.theme, clean.id);
        return clean;
      }
      return null;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    if (isMockMode) {
      const mockSession =
        typeof window !== 'undefined' ? window.localStorage.getItem('mock-session') : null;
      if (mockSession) {
        try {
          setUser(normalizeUserProfile(JSON.parse(mockSession) as UserProfile));
        } catch {
          window.localStorage.removeItem('mock-session');
        }
      }
      setLoading(false);
      setInitialized(true);

      const handleProfileUpdate = () => {
        const raw = window.localStorage.getItem('mock-session');
        setUser(raw ? normalizeUserProfile(JSON.parse(raw) as UserProfile) : null);
      };
      window.addEventListener('handbook-auth-sync', handleProfileUpdate);
      return () => window.removeEventListener('handbook-auth-sync', handleProfileUpdate);
    }

    const client = getSupabaseClient()!;
    let mounted = true;
    const cached = readCachedProfile();
    const hasLocalSession = hasStoredSupabaseSession();

    // Fast path when launching offline: skip blocking network verification completely
    if (!isBrowserOnline()) {
      if (cached) {
        const normalized = normalizeUserProfile(cached);
        setUser(normalized);
        syncThemeToStorage(normalized.theme, normalized.id);
      } else {
        setUser(null);
      }
      setLoading(false);
      setInitialized(true);
    } else {
      // Online bootstrap raced against a 3-second timeout so captive/flaky Wi-Fi never freezes
      let timedOut = false;

      const bootstrapPromise = (async () => {
        try {
          const { data, error } = await client.auth.getSession();
          if (!mounted || timedOut) return;

          if (data.session?.user) {
            const loaded = await loadProfile(data.session.user.id);
            if (!mounted) return;
            if (!loaded && cached && cached.id === data.session.user.id) {
              setUser(normalizeUserProfile(cached));
            }
          } else if (error) {
            if (isConfirmedAuthRejection(error)) {
              clearCachedProfile();
              clearPendingThemeSync();
              setUser(null);
            } else if (cached) {
              setUser(normalizeUserProfile(cached));
            }
          } else if (!hasLocalSession) {
            // Confirmed signed out while online
            clearCachedProfile();
            clearPendingThemeSync();
            setUser(null);
          } else if (cached) {
            // Session token exists locally; keep cached profile rather than logging out on transient errors
            setUser(normalizeUserProfile(cached));
          }
        } catch (err) {
          if (!mounted) return;
          if (isConfirmedAuthRejection(err)) {
            clearCachedProfile();
            clearPendingThemeSync();
            setUser(null);
          } else if (cached) {
            setUser(normalizeUserProfile(cached));
          }
        } finally {
          if (mounted) {
            setLoading(false);
            setInitialized(true);
          }
        }
      })();

      const timeoutId = window.setTimeout(() => {
        timedOut = true;
        if (!mounted) return;
        if (cached) {
          setUser(normalizeUserProfile(cached));
        }
        setLoading(false);
        setInitialized(true);
      }, AUTH_BOOTSTRAP_TIMEOUT_MS);

      void bootstrapPromise.finally(() => {
        window.clearTimeout(timeoutId);
      });
    }

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;
      if (session?.user) {
        if (!isBrowserOnline()) {
          const currentCached = readCachedProfile();
          if (currentCached && currentCached.id === session.user.id) {
            setUser(normalizeUserProfile(currentCached));
            return;
          }
        }
        await loadProfile(session.user.id);
      } else if (event === 'SIGNED_OUT') {
        if (explicitSignOutRef.current || isBrowserOnline()) {
          explicitSignOutRef.current = false;
          clearCachedProfile();
          clearPendingThemeSync();
          setUser(null);
        }
      }
    });

    // Silent token refresh on app resume / reconnect without kicking user out offline
    const handleResume = async () => {
      if (!isBrowserOnline()) return;
      if (document.visibilityState && document.visibilityState !== 'visible') return;
      try {
        const cachedUser = readCachedProfile();
        if (cachedUser?.id && readPendingThemeSync(cachedUser.id)) {
          await syncPendingThemeToSupabase(cachedUser.id);
        }
        const { data, error } = await client.auth.getSession();
        if (data.session?.user) {
          await loadProfile(data.session.user.id);
        } else if (error && isConfirmedAuthRejection(error)) {
          clearCachedProfile();
          clearPendingThemeSync();
          setUser(null);
        }
      } catch {
        // Stay authenticated locally during transient offline/network errors
      }
    };

    window.addEventListener('online', handleResume);
    document.addEventListener('visibilitychange', handleResume);

    return () => {
      mounted = false;
      subscription.unsubscribe();
      window.removeEventListener('online', handleResume);
      document.removeEventListener('visibilitychange', handleResume);
    };
  }, [loadProfile]);

  const login = async (email: string, password: string) => {
    const { session, error } = await signIn(email, password);
    if (!error && isMockMode && session?.user) {
      setUser(session.user as UserProfile);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('handbook-auth-sync'));
      }
    }
    return { error };
  };

  const logout = async () => {
    explicitSignOutRef.current = true;
    clearCachedProfile();
    clearPendingThemeSync();
    await dbSignOut();
    setUser(null);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('handbook-auth-sync'));
    }
  };

  const refreshProfile = useCallback(async () => {
    if (!user?.id || !isBrowserOnline()) return;
    await loadProfile(user.id);
  }, [user?.id, loadProfile]);

  return { user, loading, initialized, login, logout, refreshProfile, isMockMode };
}

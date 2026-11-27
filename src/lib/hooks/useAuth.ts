'use client';
import { useState, useEffect, useCallback } from 'react';
import { getSupabaseClient, isMockMode } from '@/lib/db/client';
import { getProfile, signIn, signOut as dbSignOut } from '@/lib/db/auth';
import { normalizeThemeId } from '@/config/themes';
import { normalizeGender } from '@/lib/utils';
import { UserProfile } from '@/types';

const THEME_STORAGE_KEY = 'adventurers-handbook-theme';

function normalizeUserProfile(profile: UserProfile): UserProfile {
  return {
    ...profile,
    gender: normalizeGender(profile.gender),
    theme: normalizeThemeId(profile.theme),
  };
}

export function useAuth() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [initialized, setInitialized] = useState(false);

  const loadProfile = useCallback(async (userId: string) => {
    const profile = await getProfile(userId);
    if (profile) {
      setUser(profile);
      if (typeof window !== 'undefined' && profile.theme) {
        window.localStorage.setItem(THEME_STORAGE_KEY, profile.theme);
        window.dispatchEvent(new CustomEvent('handbook-theme-sync', { detail: profile.theme }));
      }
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

    client.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        loadProfile(session.user.id).finally(() => {
          setLoading(false);
          setInitialized(true);
        });
      } else {
        setLoading(false);
        setInitialized(true);
      }
    });

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        await loadProfile(session.user.id);
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
      }
    });

    // Silent token refresh on app resume / reconnect without kicking user out offline
    const handleResume = async () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      if (document.visibilityState && document.visibilityState !== 'visible') return;
      try {
        await client.auth.getSession();
      } catch {
        // Stay authenticated locally during transient offline/network errors
      }
    };

    window.addEventListener('online', handleResume);
    document.addEventListener('visibilitychange', handleResume);

    return () => {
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
    await dbSignOut();
    setUser(null);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('handbook-auth-sync'));
    }
  };

  const refreshProfile = useCallback(async () => {
    if (!user?.id) return;
    await loadProfile(user.id);
  }, [user?.id, loadProfile]);

  return { user, loading, initialized, login, logout, refreshProfile, isMockMode };
}

import { normalizeThemeId, themes } from '@/config/themes';
import { getSupabaseClient, isMockMode } from '@/lib/db/client';
import { isBrowserOnline, readCachedProfile, writeCachedProfile } from '@/lib/network';
import { ThemeId, UserProfile } from '@/types';

export const THEME_STORAGE_KEY = 'ah_theme_v1';
export const LEGACY_THEME_STORAGE_KEY = 'adventurers-handbook-theme';
export const PENDING_THEME_SYNC_KEY = 'ah_pending_theme_sync_v1';

export interface PendingThemeSync {
  userId: string;
  theme: ThemeId;
  updatedAt: string;
}

export function isValidThemeValue(value: unknown): value is ThemeId | 'carbon-gray' {
  return (
    value === 'carbon-gray' ||
    (typeof value === 'string' && themes.some(t => t.id === value))
  );
}

/**
 * Reads the canonical local theme (`ah_theme_v1`), falling back to the legacy key
 * and migrating it automatically if found.
 */
export function readStoredTheme(): ThemeId | null {
  if (typeof window === 'undefined') return null;
  try {
    const primary = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isValidThemeValue(primary)) {
      const normalized = normalizeThemeId(primary);
      if (primary !== normalized) {
        window.localStorage.setItem(THEME_STORAGE_KEY, normalized);
      }
      return normalized;
    }

    const legacy = window.localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
    if (isValidThemeValue(legacy)) {
      const normalized = normalizeThemeId(legacy);
      window.localStorage.setItem(THEME_STORAGE_KEY, normalized);
      window.localStorage.setItem(LEGACY_THEME_STORAGE_KEY, normalized);
      return normalized;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

/**
 * Synchronously writes the canonical theme key (`ah_theme_v1`) and keeps
 * the legacy key aligned for older scripts/tabs.
 */
export function writeStoredTheme(rawTheme: ThemeId | string): ThemeId {
  const normalized = normalizeThemeId(rawTheme);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, normalized);
      window.localStorage.setItem(LEGACY_THEME_STORAGE_KEY, normalized);
    } catch {
      // Ignore storage errors
    }
  }
  return normalized;
}

/**
 * Synchronously updates the cached profile (`ah_cached_profile_v1` and mock-session)
 * so offline hydration on route navigation or reload never reverts the theme.
 */
export function patchCachedProfileTheme(rawTheme: ThemeId | string, targetUserId?: string): void {
  if (typeof window === 'undefined') return;
  const normalized = normalizeThemeId(rawTheme);

  try {
    const cached = readCachedProfile();
    if (cached && (!targetUserId || cached.id === targetUserId)) {
      writeCachedProfile({
        ...cached,
        theme: normalized,
        updated_at: new Date().toISOString(),
      });
    }
  } catch {
    // Ignore cache patch errors
  }

  if (isMockMode) {
    try {
      const rawMock = window.localStorage.getItem('mock-session');
      if (rawMock) {
        const parsed = JSON.parse(rawMock) as UserProfile;
        if (parsed && (!targetUserId || parsed.id === targetUserId)) {
          window.localStorage.setItem(
            'mock-session',
            JSON.stringify({
              ...parsed,
              theme: normalized,
              updated_at: new Date().toISOString(),
            }),
          );
        }
      }
    } catch {
      // Ignore mock-session patch errors
    }
  }
}

export function readPendingThemeSync(userId?: string): PendingThemeSync | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PENDING_THEME_SYNC_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingThemeSync>;
    if (!parsed?.userId || !isValidThemeValue(parsed.theme)) return null;
    if (userId && parsed.userId !== userId) return null;
    return {
      userId: parsed.userId,
      theme: normalizeThemeId(parsed.theme),
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function writePendingThemeSync(
  userId: string,
  rawTheme: ThemeId | string,
): PendingThemeSync {
  const payload: PendingThemeSync = {
    userId,
    theme: normalizeThemeId(rawTheme),
    updatedAt: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PENDING_THEME_SYNC_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }
  return payload;
}

export function clearPendingThemeSync(userId?: string): void {
  if (typeof window === 'undefined') return;
  try {
    if (userId) {
      const existing = readPendingThemeSync();
      if (existing && existing.userId !== userId) return;
    }
    window.localStorage.removeItem(PENDING_THEME_SYNC_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Returns the pending offline theme if one exists for the user, otherwise
 * returns the normalized remote/cached theme.
 */
export function resolveEffectiveThemeForUser(
  profileTheme: string | undefined,
  userId?: string,
): ThemeId {
  const pending = userId ? readPendingThemeSync(userId) : null;
  if (pending) {
    return pending.theme;
  }
  return normalizeThemeId(profileTheme);
}

const inFlightThemeSync = new Map<string, Promise<{ synced: boolean; theme?: ThemeId }>>();

/**
 * Single-flight sync helper that pushes any pending offline theme choice
 * to Supabase `profiles` before remote profile reads can override local UI state.
 */
export async function syncPendingThemeToSupabase(
  userId: string,
): Promise<{ synced: boolean; theme?: ThemeId }> {
  if (!userId || isMockMode || !isBrowserOnline()) {
    return { synced: false };
  }

  const pending = readPendingThemeSync(userId);
  if (!pending) {
    return { synced: false };
  }

  const existing = inFlightThemeSync.get(userId);
  if (existing) {
    return existing;
  }

  const run = async (): Promise<{ synced: boolean; theme?: ThemeId }> => {
    const client = getSupabaseClient();
    if (!client) return { synced: false };

    const latestPending = readPendingThemeSync(userId);
    if (!latestPending) return { synced: false };

    try {
      const nowIso = new Date().toISOString();
      const { error } = await client
        .from('profiles')
        .update({ theme: latestPending.theme, updated_at: nowIso })
        .eq('id', userId);

      if (error) {
        return { synced: false };
      }

      // Only clear if the user didn't pick another theme while the request was in flight
      const afterPending = readPendingThemeSync(userId);
      if (!afterPending || afterPending.updatedAt === latestPending.updatedAt) {
        clearPendingThemeSync(userId);
        patchCachedProfileTheme(latestPending.theme, userId);
        writeStoredTheme(latestPending.theme);
      }

      return { synced: true, theme: latestPending.theme };
    } catch {
      return { synced: false };
    }
  };

  const promise = run().finally(() => {
    inFlightThemeSync.delete(userId);
  });
  inFlightThemeSync.set(userId, promise);
  return promise;
}

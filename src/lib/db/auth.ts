import { getSupabaseClient, isMockMode } from './client';
import { getSignedAvatarUrl, removeProfileAvatar } from './storage';
import { mockProfile } from './mock/mockData';
import { normalizeThemeId } from '@/config/themes';
import { normalizeGender } from '@/lib/utils';
import { AvatarVisibility, Gender, ThemeId, UserProfile } from '@/types';

const MOCK_ACCOUNTS_KEY = 'handbook-mock-accounts';
const MOCK_SESSION_KEY = 'mock-session';

function normalizeAvatarVisibility(value: unknown): AvatarVisibility {
  if (value === 'public' || value === 'private' || value === 'preferable') {
    return value;
  }
  return 'public';
}

function sanitizeProfile(profile: UserProfile): UserProfile {
  return {
    ...profile,
    gender: normalizeGender(profile.gender),
    theme: normalizeThemeId(profile.theme),
    avatar_visibility: normalizeAvatarVisibility(profile.avatar_visibility),
    show_display_name: profile.show_display_name ?? true,
    show_bio: profile.show_bio ?? true,
    show_skills: profile.show_skills ?? true,
    show_pins: profile.show_pins ?? true,
    timezone: profile.timezone || 'Asia/Dhaka',
    prayer_school: profile.prayer_school || 'Hanafi',
  };
}

interface MockAccountRecord {
  email: string;
  password: string;
  profile: UserProfile;
}

function getMockAccounts(): MockAccountRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(MOCK_ACCOUNTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveMockAccounts(accounts: MockAccountRecord[]) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(MOCK_ACCOUNTS_KEY, JSON.stringify(accounts));
}

async function attachOwnSignedAvatar(profile: UserProfile): Promise<UserProfile> {
  const clean = sanitizeProfile(profile);
  if (clean.avatar_path) {
    const signed = await getSignedAvatarUrl(clean.avatar_path);
    return { ...clean, avatar_url: signed ?? clean.avatar_url };
  }
  return clean;
}

export async function signUp(
  email: string,
  password: string,
  fullName: string,
  username: string,
  gender: Gender,
  theme: ThemeId,
) {
  if (isMockMode) {
    const accounts = getMockAccounts();
    const normalizedEmail = email.trim().toLowerCase();
    const existing = accounts.find(a => a.email === normalizedEmail);
    if (existing) {
      return { user: null, error: new Error('An account with this email already exists.') };
    }
    const now = new Date().toISOString();
    const newProfile: UserProfile = sanitizeProfile({
      id: `mock-${Date.now()}`,
      username: username || normalizedEmail.split('@')[0],
      full_name: fullName || 'Adventurer',
      email: normalizedEmail,
      gender,
      theme,
      created_at: now,
      updated_at: now,
    });
    saveMockAccounts([...accounts, { email: normalizedEmail, password, profile: newProfile }]);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(MOCK_SESSION_KEY, JSON.stringify(newProfile));
      window.localStorage.setItem('adventurers-handbook-theme', theme);
    }
    return { user: newProfile, error: null };
  }

  const client = getSupabaseClient()!;
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName, username, gender, theme } },
  });
  return { user: data.user, error };
}

export async function signIn(email: string, password: string) {
  if (isMockMode) {
    const accounts = getMockAccounts();
    const normalizedEmail = email.trim().toLowerCase();
    const matched = accounts.find(a => a.email === normalizedEmail);
    if (matched) {
      if (matched.password !== password) {
        return { session: null, error: new Error('Incorrect password for this demo account.') };
      }
      const hydrated = await attachOwnSignedAvatar(matched.profile);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(MOCK_SESSION_KEY, JSON.stringify(hydrated));
        window.localStorage.setItem('adventurers-handbook-theme', hydrated.theme);
      }
      return { session: { user: hydrated }, error: null };
    }
    const fallbackProfile = await attachOwnSignedAvatar({
      ...mockProfile,
      id:
        normalizedEmail === 'demo@handbook.app'
          ? mockProfile.id
          : `mock-${normalizedEmail.replace(/[^a-z0-9]/g, '')}`,
      email: normalizedEmail,
      username: normalizedEmail.split('@')[0] || mockProfile.username,
      full_name:
        normalizedEmail === 'demo@handbook.app'
          ? mockProfile.full_name
          : normalizedEmail.split('@')[0],
    });
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(MOCK_SESSION_KEY, JSON.stringify(fallbackProfile));
    }
    return { session: { user: fallbackProfile }, error: null };
  }

  const client = getSupabaseClient()!;
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  return { session: data.session, error };
}

export async function signOut() {
  if (isMockMode) {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(MOCK_SESSION_KEY);
    }
    return { error: null };
  }
  const client = getSupabaseClient()!;
  const { error } = await client.auth.signOut();
  return { error };
}

export async function getSession() {
  if (isMockMode) return { session: null, error: null };
  const client = getSupabaseClient()!;
  const { data, error } = await client.auth.getSession();
  return { session: data.session, error };
}

export async function getProfile(userId: string): Promise<UserProfile | null> {
  if (isMockMode) {
    if (typeof window !== 'undefined') {
      const raw = window.localStorage.getItem(MOCK_SESSION_KEY);
      if (raw) return attachOwnSignedAvatar(JSON.parse(raw) as UserProfile);
    }
    return attachOwnSignedAvatar(mockProfile);
  }
  const client = getSupabaseClient()!;
  const { data } = await client.from('profiles').select('*').eq('id', userId).single();
  return data ? attachOwnSignedAvatar(data as UserProfile) : null;
}

export async function updateProfile(
  userId: string,
  updates: Partial<UserProfile>,
): Promise<{ error: Error | null }> {
  if (isMockMode) {
    if (typeof window !== 'undefined') {
      const raw = window.localStorage.getItem(MOCK_SESSION_KEY);
      const current = raw ? (JSON.parse(raw) as UserProfile) : sanitizeProfile(mockProfile);
      const updated = sanitizeProfile({
        ...current,
        ...updates,
        updated_at: new Date().toISOString(),
      });
      window.localStorage.setItem(MOCK_SESSION_KEY, JSON.stringify(updated));
      const accounts = getMockAccounts();
      const idx = accounts.findIndex(a => a.profile.id === userId);
      if (idx >= 0) {
        accounts[idx].profile = updated;
        saveMockAccounts(accounts);
      }
    }
    return { error: null };
  }
  const client = getSupabaseClient()!;
  if (updates.email) {
    await client.auth.updateUser({ email: updates.email }).catch(() => {});
  }
  const { ...dbUpdates } = updates;
  // Keep avatar_url null when avatar_path is used so signed URLs are never persisted statically
  if ('avatar_path' in dbUpdates && dbUpdates.avatar_path !== undefined) {
    dbUpdates.avatar_url = undefined;
  }
  const { error } = await client
    .from('profiles')
    .update({ ...dbUpdates, updated_at: new Date().toISOString() })
    .eq('id', userId);
  return { error: error ? new Error(error.message) : null };
}

function clearUserLocalStorage(userId: string) {
  if (typeof window === 'undefined') return;
  const perUserKeys = [
    `handbook-profile-checklist-${userId}`,
    `handbook-cycle-data-${userId}`,
    `handbook-workout-checklist-${userId}`,
    `handbook-culinary-favorites-${userId}`,
    `handbook-culinary-ingredients-${userId}`,
    `handbook-calligraphy-checklists-${userId}`,
    `handbook-calligraphy-sessions-${userId}`,
    `handbook-arabic-known-${userId}`,
    `handbook-painting-done-${userId}`,
  ];
  perUserKeys.forEach(k => {
    try {
      window.localStorage.removeItem(k);
    } catch {
      // ignore
    }
  });
}

export async function deleteAccount(userId: string): Promise<{ error: Error | null }> {
  clearUserLocalStorage(userId);
  await removeProfileAvatar(userId).catch(() => {});

  if (isMockMode) {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(MOCK_SESSION_KEY);
      const accounts = getMockAccounts().filter(a => a.profile.id !== userId);
      saveMockAccounts(accounts);

      try {
        const rawPosts = window.localStorage.getItem('handbook-mock-posts');
        if (rawPosts) {
          const filtered = (JSON.parse(rawPosts) as { user_id: string }[]).filter(
            p => p.user_id !== userId,
          );
          window.localStorage.setItem('handbook-mock-posts', JSON.stringify(filtered));
        }
      } catch {
        // ignore
      }

      [
        'handbook-mock-bookmarks',
        'handbook-mock-likes',
        'handbook-mock-reactions',
        'handbook-mock-progress',
        'handbook-mock-avatar-shares',
      ].forEach(key => {
        try {
          const raw = window.localStorage.getItem(key);
          if (raw) {
            const parsed = JSON.parse(raw) as Record<string, unknown>;
            delete parsed[userId];
            window.localStorage.setItem(key, JSON.stringify(parsed));
          }
        } catch {
          // ignore
        }
      });

      window.dispatchEvent(new Event('handbook-auth-sync'));
    }
    return { error: null };
  }

  const client = getSupabaseClient()!;
  try {
    await client.from('avatar_shares').delete().eq('owner_id', userId);
    await client.from('post_shares').delete().eq('owner_id', userId);
    await client.from('post_bookmarks').delete().eq('user_id', userId);
    await client.from('post_likes').delete().eq('user_id', userId);
    await client.from('skill_progress').delete().eq('user_id', userId);
    await client.from('posts').delete().eq('user_id', userId);
    const { error: profileErr } = await client.from('profiles').delete().eq('id', userId);
    await client.rpc('delete_own_account').then(() => {}, () => {});
    await client.auth.signOut();
    return { error: profileErr ? new Error(profileErr.message) : null };
  } catch (err) {
    return { error: err instanceof Error ? err : new Error('Failed to delete account.') };
  }
}

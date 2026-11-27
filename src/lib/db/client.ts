import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const isMockMode =
  !supabaseUrl ||
  !supabaseAnonKey ||
  supabaseUrl === 'your_supabase_project_url' ||
  supabaseAnonKey === 'your_supabase_anon_key';

/**
 * Storage adapter supporting Web/PWA localStorage and ready for @capacitor/preferences.
 * To enable native Capacitor Preferences in a native build, swap the body of
 * getItem / setItem / removeItem to call Preferences.get / set / remove.
 */
export const persistentStorageAdapter = {
  getItem: (key: string): string | null => {
    if (typeof window === 'undefined') return null;
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem: (key: string, value: string): void => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage quota errors
    }
  },
  removeItem: (key: string): void => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore storage errors
    }
  },
};

let _client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (isMockMode) return null;
  if (!_client) {
    _client = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'adventurers-handbook-auth',
        storage: persistentStorageAdapter,
      },
    });
  }
  return _client;
}

export const supabase = typeof window !== 'undefined' ? getSupabaseClient() : null;

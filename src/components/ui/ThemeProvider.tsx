'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Theme, ThemeId } from '@/types';
import { DARK_THEMES, defaultTheme, getTheme, normalizeThemeId, themes } from '@/config/themes';
import {
  BUILT_IN_FONTS,
  DEFAULT_FONT_SIZE_PERCENT,
  FONT_STORAGE_KEYS,
  USER_FONT_STYLE_ID,
  injectWebFontStylesheet,
  normalizeFontSizePercent,
  resolveLanguageFontStack,
} from '@/config/fonts';
import { useLanguage } from '@/context/LanguageContext';
import { updateProfile } from '@/lib/db/auth';
import { getSupabaseClient, isMockMode } from '@/lib/db/client';
import { useAuth } from '@/lib/hooks/useAuth';
import { useToastContext } from '@/components/ui/Toast';

const THEME_STORAGE_KEY = 'adventurers-handbook-theme';

function isValidThemeId(value: unknown): value is ThemeId {
  return value === 'carbon-gray' || (typeof value === 'string' && themes.some(t => t.id === value));
}

interface ThemeContextValue {
  themeId: ThemeId;
  setTheme: (id: ThemeId) => Promise<void>;
  currentTheme: Theme;
  themes: Theme[];
  fontFamily: string;
  setFontFamily: (family: string) => void;
  fontSize: number;
  setFontSize: (size: number) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useThemeContext(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useThemeContext must be used within a ThemeProvider');
  }
  return ctx;
}

export const useTheme = useThemeContext;

const OPTIONAL_SEMANTIC_VARS = [
  '--bg-primary',
  '--bg-card',
  '--bg-secondary',
  '--bg-secondary-hover',
  '--surface-accent',
  '--border-color',
  '--accent-primary',
  '--accent-secondary',
  '--accent-secondary-text',
  '--primary',
] as const;

function applyThemeToDOM(rawId: ThemeId | string) {
  if (typeof document === 'undefined') return;
  const id = normalizeThemeId(rawId);
  const theme = getTheme(id);
  const root = document.documentElement;
  root.setAttribute('data-theme', id);

  OPTIONAL_SEMANTIC_VARS.forEach(prop => {
    root.style.removeProperty(prop);
  });

  Object.entries(theme.vars).forEach(([key, val]) => {
    if (key !== '--theme-color' && typeof val === 'string') {
      root.style.setProperty(key, val);
    }
  });

  let metaThemeColor = document.querySelector('meta[name="theme-color"]');
  if (!metaThemeColor) {
    metaThemeColor = document.createElement('meta');
    metaThemeColor.setAttribute('name', 'theme-color');
    document.head.appendChild(metaThemeColor);
  }
  metaThemeColor.setAttribute('content', theme.vars['--theme-color']);

  if (DARK_THEMES.includes(id)) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, id);
  } catch {
    // Ignore storage errors
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { language } = useLanguage();
  const { addToast } = useToastContext();
  const lastSyncedUserIdRef = useRef<string | null>(null);

  const [themeId, setThemeId] = useState<ThemeId>(() => {
    if (typeof window !== 'undefined') {
      const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (isValidThemeId(stored)) return normalizeThemeId(stored);
    }
    return defaultTheme;
  });

  const [fontFamily, setFontFamilyState] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      try {
        return (
          window.localStorage.getItem(FONT_STORAGE_KEYS.family) ||
          window.localStorage.getItem(FONT_STORAGE_KEYS.legacyFamily) ||
          BUILT_IN_FONTS[0].fontFamily
        );
      } catch {
        // Ignore storage errors
      }
    }
    return BUILT_IN_FONTS[0].fontFamily;
  });

  const [fontSize, setFontSizeState] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored =
          window.localStorage.getItem(FONT_STORAGE_KEYS.size) ??
          window.localStorage.getItem(FONT_STORAGE_KEYS.legacySize);
        return normalizeFontSizePercent(stored);
      } catch {
        // Ignore storage errors
      }
    }
    return DEFAULT_FONT_SIZE_PERCENT;
  });

  const setFontFamily = useCallback((nextFamily: string) => {
    const cleanFamily = nextFamily?.trim() || BUILT_IN_FONTS[0].fontFamily;
    setFontFamilyState(cleanFamily);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(FONT_STORAGE_KEYS.family, cleanFamily);
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  const setFontSize = useCallback((nextSize: number) => {
    const normalized = normalizeFontSizePercent(nextSize);
    setFontSizeState(normalized);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(FONT_STORAGE_KEYS.size, String(normalized));
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  // Apply active theme whenever themeId changes
  useEffect(() => {
    applyThemeToDOM(themeId);
  }, [themeId]);

  // Restore saved custom web font stylesheet if present on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const savedUrl =
        window.localStorage.getItem(FONT_STORAGE_KEYS.url) ||
        window.localStorage.getItem(FONT_STORAGE_KEYS.legacyUrl);
      if (savedUrl) {
        injectWebFontStylesheet(savedUrl);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Inject and update <style id="ah-user-font"> whenever fontFamily, fontSize, or language changes
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const activeFontStack = resolveLanguageFontStack(fontFamily, language);

    document.getElementById('ah-global-typography')?.remove();
    document.getElementById('ah-ui-font')?.remove();

    let styleEl = document.getElementById(USER_FONT_STYLE_ID) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = USER_FONT_STYLE_ID;
      document.head.appendChild(styleEl);
    }

    styleEl.textContent = `
      html { font-size: ${fontSize}%; }
      body, button, input, select, textarea { font-family: ${activeFontStack} !important; }
    `;
  }, [fontFamily, fontSize, language]);

  // Listen to custom login/profile theme sync events
  useEffect(() => {
    const handleThemeSync = (event: Event) => {
      const customEvent = event as CustomEvent<ThemeId | string>;
      if (isValidThemeId(customEvent.detail)) {
        const normalized = normalizeThemeId(customEvent.detail);
        setThemeId(normalized);
        applyThemeToDOM(normalized);
      }
    };

    window.addEventListener('handbook-theme-sync', handleThemeSync);
    return () => window.removeEventListener('handbook-theme-sync', handleThemeSync);
  }, []);

  // Sync theme when a user signs in or switches accounts
  useEffect(() => {
    const currentUserId = user?.id ?? null;
    if (currentUserId && currentUserId !== lastSyncedUserIdRef.current) {
      lastSyncedUserIdRef.current = currentUserId;
      if (isValidThemeId(user?.theme)) {
        const normalized = normalizeThemeId(user?.theme);
        setThemeId(normalized);
        applyThemeToDOM(normalized);
      }
    } else if (!currentUserId) {
      lastSyncedUserIdRef.current = null;
    }
  }, [user?.id, user?.theme]);

  const setTheme = useCallback(
    async (rawId: ThemeId) => {
      const id = normalizeThemeId(rawId);
      setThemeId(id);
      applyThemeToDOM(id);

      let activeUserId = user?.id;

      if (!activeUserId && typeof window !== 'undefined') {
        if (isMockMode) {
          try {
            const rawSession = window.localStorage.getItem('mock-session');
            if (rawSession) {
              const parsed = JSON.parse(rawSession);
              activeUserId = parsed?.id;
            }
          } catch {
            // Ignore malformed mock-session
          }
        } else {
          const client = getSupabaseClient();
          if (client) {
            const { data } = await client.auth.getSession();
            activeUserId = data.session?.user?.id;
          }
        }
      }

      if (activeUserId) {
        await updateProfile(activeUserId, { theme: id });
        if (isMockMode && typeof window !== 'undefined') {
          window.dispatchEvent(new Event('handbook-auth-sync'));
        }
      }

      addToast('success', 'Theme saved', `Switched to ${getTheme(id).name}`);
    },
    [user?.id, addToast],
  );

  return (
    <ThemeContext.Provider
      value={{
        themeId,
        setTheme,
        currentTheme: getTheme(themeId),
        themes,
        fontFamily,
        setFontFamily,
        fontSize,
        setFontSize,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

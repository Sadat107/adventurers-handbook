'use client';
import { useState, useEffect, useCallback } from 'react';
import { ThemeId } from '@/types';
import { DARK_THEMES, defaultTheme, getTheme, normalizeThemeId } from '@/config/themes';
import { updateProfile } from '@/lib/db/auth';
import { isMockMode } from '@/lib/db/client';

const THEME_STORAGE_KEY = 'adventurers-handbook-theme';

export function useTheme(userId?: string, initialTheme?: ThemeId) {
  const [themeId, setThemeId] = useState<ThemeId>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(THEME_STORAGE_KEY);
      return stored ? normalizeThemeId(stored) : normalizeThemeId(initialTheme ?? defaultTheme);
    }
    return normalizeThemeId(initialTheme ?? defaultTheme);
  });

  const applyTheme = useCallback((rawId: ThemeId) => {
    const id = normalizeThemeId(rawId);
    const theme = getTheme(id);
    const root = document.documentElement;
    root.setAttribute('data-theme', id);
    Object.entries(theme.vars).forEach(([key, val]) => {
      if (key !== '--theme-color') root.style.setProperty(key, val);
    });
    // Update meta theme-color
    let metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (!metaThemeColor) {
      metaThemeColor = document.createElement('meta');
      metaThemeColor.setAttribute('name', 'theme-color');
      document.head.appendChild(metaThemeColor);
    }
    metaThemeColor.setAttribute('content', theme.vars['--theme-color']);
    // Dark class for Tailwind dark mode
    if (DARK_THEMES.includes(id)) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(THEME_STORAGE_KEY, id);
  }, []);

  useEffect(() => {
    applyTheme(themeId);
  }, [themeId, applyTheme]);

  const setTheme = useCallback(
    async (id: ThemeId, showToast?: (msg: string) => void) => {
      setThemeId(id);
      applyTheme(id);
      if (userId && !isMockMode) {
        await updateProfile(userId, { theme: id });
      }
      if (isMockMode && typeof window !== 'undefined') {
        const session = localStorage.getItem('mock-session');
        if (session) {
          const parsed = JSON.parse(session);
          localStorage.setItem('mock-session', JSON.stringify({ ...parsed, theme: id }));
        }
      }
      showToast?.('Theme saved ✨');
    },
    [userId, applyTheme],
  );

  return { themeId, setTheme, currentTheme: getTheme(themeId) };
}

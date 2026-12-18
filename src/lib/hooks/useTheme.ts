'use client';
import { useState, useEffect, useCallback } from 'react';
import { ThemeId } from '@/types';
import { DARK_THEMES, defaultTheme, getTheme, normalizeThemeId } from '@/config/themes';
import { updateProfile } from '@/lib/db/auth';
import { isMockMode } from '@/lib/db/client';
import { isBrowserOnline } from '@/lib/network';
import {
  clearPendingThemeSync,
  patchCachedProfileTheme,
  readStoredTheme,
  writePendingThemeSync,
  writeStoredTheme,
} from '@/lib/themeStorage';

export function useTheme(userId?: string, initialTheme?: ThemeId) {
  const [themeId, setThemeId] = useState<ThemeId>(() => {
    const stored = readStoredTheme();
    return stored ?? normalizeThemeId(initialTheme ?? defaultTheme);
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
    writeStoredTheme(id);
  }, []);

  useEffect(() => {
    applyTheme(themeId);
  }, [themeId, applyTheme]);

  const setTheme = useCallback(
    async (rawId: ThemeId, showToast?: (msg: string) => void) => {
      const id = normalizeThemeId(rawId);
      setThemeId(id);
      applyTheme(id);
      patchCachedProfileTheme(id, userId);

      if (userId && !isMockMode) {
        writePendingThemeSync(userId, id);
        if (isBrowserOnline()) {
          const { error } = await updateProfile(userId, { theme: id });
          if (!error) {
            clearPendingThemeSync(userId);
          }
        }
      }
      showToast?.('Theme saved ✨');
    },
    [userId, applyTheme],
  );

  return { themeId, setTheme, currentTheme: getTheme(themeId) };
}

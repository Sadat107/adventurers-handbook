'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  APP_LANGUAGES,
  AppLanguage,
  DEFAULT_LANGUAGE,
  LANGUAGE_STORAGE_KEY,
  LanguageCode,
  TranslationKey,
  getTranslations,
  normalizeLanguageCode,
} from '@/config/i18n';

interface LanguageContextValue {
  language: LanguageCode;
  languageInfo: AppLanguage;
  setLanguage: (code: LanguageCode) => void;
  t: (key: TranslationKey) => string;
  languages: AppLanguage[];
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

const LOCALE_FONT_URLS: Partial<Record<LanguageCode, { href: string; family: string }>> = {
  bn: {
    href: 'https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;500;600;700&display=swap',
    family: "'Noto Sans Bengali'",
  },
  ar: {
    href: 'https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@400;500;600;700&display=swap',
    family: "'Noto Sans Arabic'",
  },
  ur: {
    href: 'https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@400;500;600;700&display=swap',
    family: "'Noto Sans Arabic'",
  },
};

function applyLocaleScriptAndFont(lang: LanguageCode) {
  if (typeof document === 'undefined') return;
  const info = APP_LANGUAGES.find(l => l.code === lang) ?? APP_LANGUAGES[0];

  document.documentElement.lang = info.code;
  document.documentElement.setAttribute('data-lang', info.code);

  const localeFont = LOCALE_FONT_URLS[lang];
  const existingLink = document.querySelector<HTMLLinkElement>('link[data-handbook-locale-font="true"]');

  if (localeFont) {
    if (existingLink) {
      if (existingLink.href !== localeFont.href) existingLink.href = localeFont.href;
    } else {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = localeFont.href;
      link.setAttribute('data-handbook-locale-font', 'true');
      document.head.appendChild(link);
    }

    document.documentElement.style.setProperty('--font-script-fallback', localeFont.family);
  } else {
    if (existingLink) existingLink.remove();
    document.documentElement.style.removeProperty('--font-script-fallback');
  }
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    if (typeof window !== 'undefined') {
      return normalizeLanguageCode(window.localStorage.getItem(LANGUAGE_STORAGE_KEY));
    }
    return DEFAULT_LANGUAGE;
  });

  useEffect(() => {
    applyLocaleScriptAndFont(language);
  }, [language]);

  const setLanguage = useCallback((code: LanguageCode) => {
    const clean = normalizeLanguageCode(code);
    setLanguageState(clean);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(LANGUAGE_STORAGE_KEY, clean);
      } catch {
        // Ignore storage errors
      }
    }
    applyLocaleScriptAndFont(clean);
  }, []);

  const dictionary = useMemo(() => getTranslations(language), [language]);
  const languageInfo = useMemo(
    () => APP_LANGUAGES.find(l => l.code === language) ?? APP_LANGUAGES[0],
    [language],
  );

  const t = useCallback(
    (key: TranslationKey): string => dictionary[key] ?? key,
    [dictionary],
  );

  return (
    <LanguageContext.Provider
      value={{
        language,
        languageInfo,
        setLanguage,
        t,
        languages: APP_LANGUAGES,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}

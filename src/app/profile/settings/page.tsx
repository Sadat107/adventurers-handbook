'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  AtSign,
  Check,
  CheckCircle2,
  Compass,
  Download,
  ExternalLink,
  Globe,
  Languages,
  LogIn,
  Mail,
  Palette,
  RotateCcw,
  Save,
  Share,
  Smartphone,
  Sparkles,
  Trash2,
  Type,
  Upload,
  User as UserIcon,
} from 'lucide-react';
import { Gender, ThemeId } from '@/types';
import { DARK_THEMES } from '@/config/themes';
import {
  BUILT_IN_FONTS,
  DEFAULT_FONT_SIZE_PERCENT,
  DownloadedWebFont,
  FONT_SIZE_OPTIONS,
  FONT_STORAGE_KEYS,
  loadWebFontStylesheet,
  parseFontInput,
  removeWebFontStylesheet,
} from '@/config/fonts';
import { LanguageCode } from '@/config/i18n';
import {
  DEFAULT_FIQH_SCHOOL,
  DEFAULT_PRESENCE_COUNTRY,
  FIQH_SCHOOLS,
  FiqhSchool,
  PRESENCE_COUNTRIES,
  PRESENCE_COUNTRY_STORAGE_KEY,
  PRESENCE_FIQH_STORAGE_KEY,
  PresenceCountryId,
  normalizeFiqhSchool,
  normalizePresenceCountry,
} from '@/lib/presenceUtils';
import { deleteAccount, updateProfile } from '@/lib/db/auth';
import { mockProfile } from '@/lib/db/mock/mockData';
import { useAuth } from '@/lib/hooks/useAuth';
import { useLanguage } from '@/context/LanguageContext';
import { usePwaInstall } from '@/context/PwaInstallContext';
import { useTheme } from '@/components/ui/ThemeProvider';
import { useToastContext } from '@/components/ui/Toast';
import { PageShell } from '@/components/layout/PageShell';
import { Modal } from '@/components/ui/Modal';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { GENDER_OPTIONS, cn, normalizeGender } from '@/lib/utils';

export default function ProfileSettingsPage() {
  const router = useRouter();
  const { user, loading, refreshProfile, isMockMode } = useAuth();
  const activeProfile = user ?? (isMockMode ? mockProfile : null);
  const { language, setLanguage, languages, t } = useLanguage();
  const {
    canInstall,
    isInstalled,
    isIosSafari,
    installing,
    promptInstall,
  } = usePwaInstall();
  const { themeId, setTheme, themes, fontFamily, setFontFamily, fontSize, setFontSize } =
    useTheme();
  const { addToast } = useToastContext();
  const fontFileInputRef = useRef<HTMLInputElement | null>(null);

  // Account & Identification form
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState<Gender>('prefer_not_to_say');
  const [saving, setSaving] = useState(false);

  // Presence optional preferences
  const [presenceCountry, setPresenceCountry] =
    useState<PresenceCountryId>(DEFAULT_PRESENCE_COUNTRY);
  const [presenceFiqh, setPresenceFiqh] = useState<FiqhSchool>(DEFAULT_FIQH_SCHOOL);

  // Font preferences
  const [activeFontLabel, setActiveFontLabel] = useState<string>(BUILT_IN_FONTS[0].name);
  const [fontInput, setFontInput] = useState('');
  const [downloadedFonts, setDownloadedFonts] = useState<DownloadedWebFont[]>([]);
  const [downloadingFont, setDownloadingFont] = useState(false);
  const [uploadingFont, setUploadingFont] = useState(false);

  // Delete account modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    if (activeProfile) {
      setDisplayName(activeProfile.full_name || '');
      setUsername(activeProfile.username || '');
      setEmail(activeProfile.email || '');
      setGender(normalizeGender(activeProfile.gender));
    }
  }, [activeProfile]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const savedLabel =
        window.localStorage.getItem(FONT_STORAGE_KEYS.label) ??
        window.localStorage.getItem(FONT_STORAGE_KEYS.legacyLabel) ??
        BUILT_IN_FONTS.find(f => f.fontFamily === fontFamily)?.name ??
        BUILT_IN_FONTS[0].name;
      const savedDownloaded = window.localStorage.getItem(FONT_STORAGE_KEYS.downloadedList);

      setActiveFontLabel(savedLabel);
      if (savedDownloaded) {
        setDownloadedFonts(JSON.parse(savedDownloaded) as DownloadedWebFont[]);
      }

      setPresenceCountry(
        normalizePresenceCountry(window.localStorage.getItem(PRESENCE_COUNTRY_STORAGE_KEY)),
      );
      setPresenceFiqh(
        normalizeFiqhSchool(window.localStorage.getItem(PRESENCE_FIQH_STORAGE_KEY)),
      );
    } catch {
      // Ignore storage errors
    }
  }, [fontFamily]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProfile) return;

    const trimmedName = displayName.trim();
    const trimmedUsername = username.trim().toLowerCase().replace(/\s+/g, '_');
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedEmail) {
      addToast('warning', 'Missing fields', 'Display Name and Email are required.');
      return;
    }

    setSaving(true);
    try {
      const { error } = await updateProfile(activeProfile.id, {
        full_name: trimmedName,
        username: trimmedUsername || activeProfile.username,
        email: trimmedEmail,
        gender,
      });

      if (error) {
        addToast('error', 'Save failed', error.message);
        return;
      }

      await refreshProfile();
      if (isMockMode && typeof window !== 'undefined') {
        window.dispatchEvent(new Event('handbook-auth-sync'));
      }
      addToast('success', 'Settings saved', 'Your account, email, and identification are updated.');
    } finally {
      setSaving(false);
    }
  };

  const handleSelectLanguage = (code: LanguageCode) => {
    setLanguage(code);
    const chosen = languages.find(l => l.code === code);
    addToast('success', 'Language updated', chosen?.nativeName ?? code);
  };

  const handlePresenceCountryChange = (nextCountry: PresenceCountryId) => {
    setPresenceCountry(nextCountry);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(PRESENCE_COUNTRY_STORAGE_KEY, nextCountry);
        window.dispatchEvent(new Event('handbook-presence-sync'));
      } catch {
        // Ignore storage errors
      }
    }
    const label = PRESENCE_COUNTRIES.find(c => c.id === nextCountry)?.name ?? nextCountry;
    addToast('success', 'Region updated', label);
  };

  const handlePresenceFiqhChange = (nextFiqh: FiqhSchool) => {
    setPresenceFiqh(nextFiqh);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(PRESENCE_FIQH_STORAGE_KEY, nextFiqh);
        window.dispatchEvent(new Event('handbook-presence-sync'));
      } catch {
        // Ignore storage errors
      }
    }
    const label = FIQH_SCHOOLS.find(f => f.id === nextFiqh)?.name ?? nextFiqh;
    addToast('success', 'Fiqh school updated', label);
  };

  const handleSelectTheme = async (id: ThemeId) => {
    await setTheme(id);
  };

  const handleSelectFontSize = (nextSizePercent: number) => {
    setFontSize(nextSizePercent);
    const label = FONT_SIZE_OPTIONS.find(o => o.percentNumber === nextSizePercent)?.label ?? `${nextSizePercent}%`;
    addToast('success', 'Font size updated', `Global text scale set to ${label} (${nextSizePercent}%).`);
  };

  const handleSelectBuiltInFont = (font: (typeof BUILT_IN_FONTS)[number]) => {
    removeWebFontStylesheet();
    setActiveFontLabel(font.name);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(FONT_STORAGE_KEYS.label, font.name);
        window.localStorage.removeItem(FONT_STORAGE_KEYS.url);
        window.localStorage.removeItem(FONT_STORAGE_KEYS.legacyUrl);
      } catch {
        // Ignore storage errors
      }
    }
    setFontFamily(font.fontFamily);
    addToast('success', 'Font applied', `Switched typography to ${font.name}.`);
  };

  const loadAndApplyWebFont = async (
    webFont: DownloadedWebFont,
    saveToList: boolean,
    clearInput = false,
  ) => {
    setDownloadingFont(true);
    try {
      await loadWebFontStylesheet(webFont);

      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(FONT_STORAGE_KEYS.label, webFont.name);
          window.localStorage.setItem(FONT_STORAGE_KEYS.url, webFont.url);

          if (saveToList) {
            setDownloadedFonts(prev => {
              const nextList = [
                webFont,
                ...prev.filter(f => f.url !== webFont.url),
              ].slice(0, 8);
              window.localStorage.setItem(
                FONT_STORAGE_KEYS.downloadedList,
                JSON.stringify(nextList),
              );
              return nextList;
            });
          }
        } catch {
          // Ignore storage errors
        }
      }

      setActiveFontLabel(webFont.name);
      setFontFamily(webFont.fontFamily);
      if (clearInput) {
        setFontInput('');
      }
      addToast('success', 'Web font loaded', `Downloaded and applied "${webFont.name}".`);
    } catch {
      addToast(
        'error',
        'Font download failed',
        `Could not load "${webFont.name}" from the internet. Check your connection or upload a local .ttf/.woff2 file.`,
      );
    } finally {
      setDownloadingFont(false);
    }
  };

  const handleDownloadFont = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFontInput(fontInput);
    if (!parsed) {
      addToast(
        'warning',
        'Invalid font input',
        'Enter a Google Font name (e.g. Poppins, Lora, JetBrains Mono) or a valid https:// stylesheet URL.',
      );
      return;
    }

    void loadAndApplyWebFont(parsed, true, true);
  };

  const handleUploadFontFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const rawBase = file.name.replace(/\.(ttf|otf|woff2?)$/i, '').replace(/[_-]+/g, ' ').trim();
    const fontName = rawBase || `Uploaded Font ${Date.now()}`;
    setUploadingFont(true);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const face = new FontFace(fontName, arrayBuffer);
      await face.load();
      document.fonts.add(face);

      removeWebFontStylesheet();
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(FONT_STORAGE_KEYS.label, fontName);
          window.localStorage.removeItem(FONT_STORAGE_KEYS.url);
          window.localStorage.removeItem(FONT_STORAGE_KEYS.legacyUrl);
        } catch {
          // Ignore storage errors
        }
      }

      setActiveFontLabel(fontName);
      setFontFamily(`'${fontName}', sans-serif`);
      addToast('success', 'Font uploaded', `Loaded local font "${fontName}".`);
    } catch {
      addToast(
        'error',
        'Font upload failed',
        `Could not load "${file.name}". Please choose a valid .ttf, .otf, or .woff2 file.`,
      );
    } finally {
      setUploadingFont(false);
    }
  };

  const handleResetFonts = () => {
    const def = BUILT_IN_FONTS[0];
    removeWebFontStylesheet();
    setActiveFontLabel(def.name);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(FONT_STORAGE_KEYS.size);
        window.localStorage.removeItem(FONT_STORAGE_KEYS.family);
        window.localStorage.removeItem(FONT_STORAGE_KEYS.label);
        window.localStorage.removeItem(FONT_STORAGE_KEYS.url);
        window.localStorage.removeItem(FONT_STORAGE_KEYS.legacySize);
        window.localStorage.removeItem(FONT_STORAGE_KEYS.legacyFamily);
        window.localStorage.removeItem(FONT_STORAGE_KEYS.legacyLabel);
        window.localStorage.removeItem(FONT_STORAGE_KEYS.legacyUrl);
      } catch {
        // Ignore storage errors
      }
    }
    setFontSize(DEFAULT_FONT_SIZE_PERCENT);
    setFontFamily(def.fontFamily);
    addToast('info', 'Typography reset', 'Restored default font size (100%) and System Sans.');
  };

  const handleInstallClick = async () => {
    const outcome = await promptInstall();
    if (outcome === 'accepted') {
      addToast('success', 'App installed', "Adventurer's HandBook was added to your device.");
    }
  };

  const handleConfirmDeleteAccount = async () => {
    if (!activeProfile) return;
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') {
      addToast('warning', 'Confirmation required', 'Please type DELETE to confirm.');
      return;
    }

    setDeletingAccount(true);
    try {
      const { error } = await deleteAccount(activeProfile.id);
      if (error) {
        addToast('error', 'Could not delete account', error.message);
        return;
      }
      setDeleteModalOpen(false);
      addToast('info', 'Account deleted', 'Your account and local data have been removed.');
      router.push('/auth');
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <PageShell>
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <Link
              href="/profile"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-muted hover:text-primary"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t('settings.backToProfile')}
            </Link>
            <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
              {t('settings.title')}
            </h1>
            <p className="text-sm text-text-muted">{t('settings.subtitle')}</p>
          </div>
          {isMockMode && (
            <Badge variant="accent">
              <Sparkles className="h-3.5 w-3.5" />
              Demo Mode
            </Badge>
          )}
        </div>

        {loading ? (
          <Card className="space-y-4">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </Card>
        ) : !activeProfile ? (
          <Card className="text-center" padding="lg">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/15 text-primary">
              <UserIcon className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-xl font-semibold text-text">Sign in to edit settings</h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-text-muted">
              Sign in or create a demo account to configure your profile, theme, and fonts.
            </p>
            <div className="mt-6 flex justify-center">
              <Link href="/auth">
                <Button variant="primary" leftIcon={<LogIn className="h-4 w-4" />}>
                  {t('nav.signIn')}
                </Button>
              </Link>
            </div>
          </Card>
        ) : (
          <>
            {/* Account & Identification Form */}
            <Card>
              <CardHeader>
                <CardTitle>{t('settings.accountTitle')}</CardTitle>
                <CardDescription>{t('settings.accountDesc')}</CardDescription>
              </CardHeader>

              <CardContent>
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="settings-display-name"
                        className="mb-1.5 block text-sm font-medium text-text"
                      >
                        {t('settings.displayName')}
                      </label>
                      <div className="relative">
                        <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                        <input
                          id="settings-display-name"
                          type="text"
                          required
                          value={displayName}
                          onChange={e => setDisplayName(e.target.value)}
                          className="w-full rounded-xl border border-border bg-bg py-2.5 pl-10 pr-3.5 text-sm text-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="settings-username"
                        className="mb-1.5 block text-sm font-medium text-text"
                      >
                        {t('settings.username')}
                      </label>
                      <div className="relative">
                        <AtSign className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                        <input
                          id="settings-username"
                          type="text"
                          value={username}
                          onChange={e => setUsername(e.target.value)}
                          className="w-full rounded-xl border border-border bg-bg py-2.5 pl-10 pr-3.5 text-sm text-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="settings-email"
                      className="mb-1.5 block text-sm font-medium text-text"
                    >
                      {t('settings.email')}
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                      <input
                        id="settings-email"
                        type="email"
                        required
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        className="w-full rounded-xl border border-border bg-bg py-2.5 pl-10 pr-3.5 text-sm text-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                  </div>

                  <div>
                    <span className="mb-1.5 block text-sm font-medium text-text">
                      {t('settings.identification')}
                    </span>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {GENDER_OPTIONS.map(option => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => setGender(option.value)}
                          className={cn(
                            'rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors',
                            gender === option.value
                              ? 'border-primary bg-primary/15 text-primary'
                              : 'border-border bg-bg text-text-muted hover:border-primary/40 hover:text-text',
                          )}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <Button
                      type="submit"
                      variant="primary"
                      isLoading={saving}
                      leftIcon={<Save className="h-4 w-4" />}
                    >
                      {t('settings.saveSettings')}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Strict Single-Language Selector */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Languages className="h-5 w-5 text-primary" />
                  <CardTitle>{t('settings.languageTitle')}</CardTitle>
                </div>
                <CardDescription>{t('settings.languageDesc')}</CardDescription>
              </CardHeader>

              <CardContent>
                <label htmlFor="settings-language-select" className="mb-2 block text-sm font-medium text-text">
                  {t('settings.languageLabel')}
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {languages.map(lang => {
                    const active = language === lang.code;
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => handleSelectLanguage(lang.code)}
                        className={cn(
                          'flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-sm transition-all',
                          active
                            ? 'border-primary bg-primary/15 text-primary font-semibold'
                            : 'border-border bg-bg text-text hover:border-primary/40',
                        )}
                      >
                        <span className="truncate">{lang.nativeName}</span>
                        {active && <Check className="h-4 w-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Presence Preferences (Optional, Never Forced) */}
            <section id="presence-preferences">
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Compass className="h-5 w-5 text-primary" />
                      <CardTitle>{t('settings.presenceTitle')}</CardTitle>
                    </div>
                    <Link href="/presence">
                      <Button variant="ghost" size="sm">
                        {t('profile.presenceBtn')} →
                      </Button>
                    </Link>
                  </div>
                  <CardDescription>{t('settings.presenceDesc')}</CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="presence-country"
                        className="mb-1.5 block text-sm font-medium text-text"
                      >
                        {t('settings.countryLabel')}
                      </label>
                      <select
                        id="presence-country"
                        value={presenceCountry}
                        onChange={e =>
                          handlePresenceCountryChange(normalizePresenceCountry(e.target.value))
                        }
                        className="w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                      >
                        {PRESENCE_COUNTRIES.map(c => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <span className="mb-1.5 block text-sm font-medium text-text">
                        {t('settings.fiqhLabel')}
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {FIQH_SCHOOLS.map(school => {
                          const active = presenceFiqh === school.id;
                          return (
                            <button
                              key={school.id}
                              type="button"
                              onClick={() => handlePresenceFiqhChange(school.id)}
                              className={cn(
                                'rounded-xl border px-3 py-2 text-xs font-semibold transition-colors',
                                active
                                  ? 'border-primary bg-primary/15 text-primary'
                                  : 'border-border bg-bg text-text-muted hover:border-primary/40 hover:text-text',
                              )}
                            >
                              {school.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </section>

            {/* Theme Picker (6 Themes) */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Palette className="h-5 w-5 text-primary" />
                  <CardTitle>
                    {t('settings.themeTitle')} ({themes.length})
                  </CardTitle>
                </div>
                <CardDescription>{t('settings.themeDesc')}</CardDescription>
              </CardHeader>

              <CardContent>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {themes.map(tItem => {
                    const active = themeId === tItem.id;
                    const isDark = DARK_THEMES.includes(tItem.id);
                    return (
                      <button
                        key={tItem.id}
                        type="button"
                        onClick={() => handleSelectTheme(tItem.id)}
                        className={cn(
                          'flex items-center justify-between rounded-2xl border p-3.5 text-left transition-all',
                          active
                            ? 'border-primary bg-primary/10 ring-2 ring-primary/25'
                            : 'border-border bg-bg hover:border-primary/40',
                        )}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="flex h-10 shrink-0 items-center justify-center rounded-xl border border-border px-2 shadow-inner"
                            style={{ backgroundColor: tItem.vars['--color-surface'] }}
                          >
                            <div className="flex items-center gap-1">
                              <span
                                className="h-3 w-3 rounded-full border border-black/20 dark:border-white/20"
                                style={{ backgroundColor: tItem.vars['--color-bg'] }}
                              />
                              <span
                                className="h-3 w-3 rounded-full border border-black/20 dark:border-white/20"
                                style={{ backgroundColor: tItem.vars['--color-accent'] }}
                              />
                              <span
                                className="h-3 w-3 rounded-full border border-black/20 dark:border-white/20"
                                style={{ backgroundColor: tItem.vars['--color-primary'] }}
                              />
                            </div>
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-text">{tItem.name}</p>
                            <p className="text-xs text-text-muted">
                              {isDark ? 'Dark palette' : 'Light palette'}
                            </p>
                          </div>
                        </div>

                        {active && (
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-white">
                            <Check className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Font Settings */}
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Type className="h-5 w-5 text-primary" />
                    <CardTitle>{t('settings.fontTitle')}</CardTitle>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleResetFonts}
                    leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                  >
                    Reset Typography
                  </Button>
                </div>
                <CardDescription>
                  {t('settings.fontDesc')} Active:{' '}
                  <span className="font-semibold text-text">
                    {activeFontLabel} ({fontSize}%)
                  </span>
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-6">
                {/* Font Size Selector */}
                <div className="space-y-2">
                  <span className="block text-sm font-medium text-text">Font Size</span>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {FONT_SIZE_OPTIONS.map(opt => {
                      const active = fontSize === opt.percentNumber;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectFontSize(opt.percentNumber)}
                          className={cn(
                            'rounded-xl border px-3 py-2.5 text-center transition-colors',
                            active
                              ? 'border-primary bg-primary/15 text-primary'
                              : 'border-border bg-bg text-text-muted hover:border-primary/40 hover:text-text',
                          )}
                        >
                          <span className="block text-sm font-semibold">{opt.label}</span>
                          <span className="text-xs opacity-80">{opt.percent}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Built-in Saved Fonts Selector */}
                <div className="space-y-2">
                  <span className="block text-sm font-medium text-text">Built-in Saved Fonts</span>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {BUILT_IN_FONTS.map(font => {
                      const active = fontFamily === font.fontFamily;
                      return (
                        <button
                          key={font.id}
                          type="button"
                          onClick={() => handleSelectBuiltInFont(font)}
                          className={cn(
                            'flex items-center justify-between rounded-xl border p-3 text-left transition-all',
                            active
                              ? 'border-primary bg-primary/10 ring-1 ring-primary/30'
                              : 'border-border bg-bg hover:border-primary/40',
                          )}
                        >
                          <div className="min-w-0">
                            <p
                              style={{ fontFamily: font.fontFamily }}
                              className="truncate text-sm font-semibold text-text"
                            >
                              {font.name}
                            </p>
                            <p
                              style={{ fontFamily: font.fontFamily }}
                              className="truncate text-xs text-text-muted"
                            >
                              {font.description}
                            </p>
                          </div>
                          {active && <Check className="h-4 w-4 shrink-0 text-primary" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Download Fonts from Internet + Upload Font File */}
                <div className="space-y-3 rounded-2xl border border-border bg-bg/60 p-4">
                  <div>
                    <h3 className="flex items-center gap-1.5 text-sm font-semibold text-text">
                      <Globe className="h-4 w-4 text-primary" />
                      Select &amp; Download Font from Internet
                    </h3>
                    <p className="mt-0.5 text-xs text-text-muted">
                      Enter any Google Font name (e.g. <code>Poppins</code>, <code>Lora</code>,{' '}
                      <code>Merriweather</code>, <code>Cinzel</code>, <code>JetBrains Mono</code>),
                      paste a <code>https://fonts.googleapis.com/css2?family=...</code> CSS URL, or
                      upload a local font file.
                    </p>
                  </div>

                  <form onSubmit={handleDownloadFont} className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={fontInput}
                      onChange={e => setFontInput(e.target.value)}
                      placeholder="Poppins or https://fonts.googleapis.com/css2?family=..."
                      aria-label="Google Font name or CSS URL"
                      className="flex-1 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-text placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="submit"
                        variant="primary"
                        disabled={downloadingFont || uploadingFont}
                        leftIcon={<Download className="h-4 w-4" />}
                      >
                        {downloadingFont ? 'Loading...' : 'Download & Apply'}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={downloadingFont || uploadingFont}
                        onClick={() => fontFileInputRef.current?.click()}
                        leftIcon={<Upload className="h-4 w-4" />}
                      >
                        {uploadingFont ? 'Loading...' : 'Upload Font (.ttf / .woff2)'}
                      </Button>
                    </div>
                    <input
                      ref={fontFileInputRef}
                      type="file"
                      accept=".ttf,.otf,.woff2"
                      onChange={handleUploadFontFile}
                      className="hidden"
                      aria-label="Upload local font file"
                    />
                  </form>

                  {downloadedFonts.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <span className="text-xs font-medium text-text-muted">
                        Saved Downloaded Fonts:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {downloadedFonts.map(df => {
                          const active = fontFamily === df.fontFamily;
                          return (
                            <button
                              key={df.url}
                              type="button"
                              disabled={downloadingFont}
                              onClick={() => void loadAndApplyWebFont(df, false)}
                              className={cn(
                                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                                active
                                  ? 'border-primary bg-primary/15 text-primary'
                                  : 'border-border bg-surface text-text hover:border-primary/40',
                              )}
                            >
                              {active && <Check className="h-3 w-3" />}
                              {df.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Permanent PWA Install App Card */}
            <Card className="border-primary/20">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                    <Smartphone className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-text">
                      {t('settings.installTitle')}
                    </h2>
                    <p className="mt-0.5 text-sm text-text-muted">{t('settings.installDesc')}</p>

                    {isIosSafari && !isInstalled && (
                      <p className="mt-2 flex flex-wrap items-center gap-1 text-xs text-text-muted">
                        On iOS Safari: tap
                        <span className="inline-flex items-center gap-1 rounded-md border border-border bg-bg px-1.5 py-0.5 font-medium text-text">
                          <Share className="h-3 w-3 text-primary" />
                          Share
                        </span>
                        then <strong className="font-semibold text-text">Add to Home Screen</strong>.
                      </p>
                    )}

                    {!isInstalled && !canInstall && !isIosSafari && (
                      <p className="mt-2 text-xs text-text-muted">
                        Use your browser&apos;s address bar install icon or browser menu (
                        <strong className="text-text">Install App / Add to Home Screen</strong>) if
                        the direct prompt is not currently queued.
                      </p>
                    )}
                  </div>
                </div>

                {isInstalled ? (
                  <Badge variant="success" size="md">
                    <CheckCircle2 className="h-4 w-4" />
                    Installed
                  </Badge>
                ) : canInstall ? (
                  <Button
                    variant="primary"
                    isLoading={installing}
                    onClick={handleInstallClick}
                    leftIcon={<Download className="h-4 w-4" />}
                  >
                    {t('settings.installBtn')}
                  </Button>
                ) : null}
              </div>
            </Card>

            {/* About / Creator Portfolio Link */}
            <Card>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-base font-semibold text-text">{t('settings.aboutTitle')}</h2>
                  <p className="mt-0.5 text-sm text-text-muted">
                    Explore the creator&apos;s projects, design craft, and portfolio online.
                  </p>
                </div>
                <a
                  href="https://sadat107.github.io/my-portfolio/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="outline" rightIcon={<ExternalLink className="h-4 w-4" />}>
                    {t('settings.portfolioBtn')}
                  </Button>
                </a>
              </div>
            </Card>

            {/* Danger Zone: Delete Account */}
            <Card className="border-rose-500/35 bg-rose-500/5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-semibold text-rose-600 dark:text-rose-400">
                    <AlertTriangle className="h-4 w-4" />
                    {t('settings.dangerTitle')}
                  </h2>
                  <p className="mt-0.5 text-sm text-text-muted">
                    Permanently erase your profile, pins, skill progress, and local device data.
                  </p>
                </div>
                <Button
                  variant="danger"
                  onClick={() => {
                    setDeleteConfirmText('');
                    setDeleteModalOpen(true);
                  }}
                  leftIcon={<Trash2 className="h-4 w-4" />}
                >
                  {t('settings.deleteBtn')}
                </Button>
              </div>
            </Card>
          </>
        )}
      </div>

      {/* Delete Account Confirmation Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete Your Account?"
        description="This action cannot be undone. All your pins, skill progress, checklist items, and cycle history on this account will be deleted."
        size="md"
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs leading-relaxed text-text">
            Type <span className="font-mono font-bold text-rose-600 dark:text-rose-400">DELETE</span>{' '}
            below to confirm permanent deletion of your account{' '}
            <span className="font-semibold">@{activeProfile?.username}</span>.
          </div>

          <input
            type="text"
            value={deleteConfirmText}
            onChange={e => setDeleteConfirmText(e.target.value)}
            placeholder="Type DELETE to confirm"
            aria-label="Confirmation text"
            className="w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-text placeholder:text-text-muted focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
          />

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              isLoading={deletingAccount}
              disabled={deleteConfirmText.trim().toUpperCase() !== 'DELETE'}
              onClick={handleConfirmDeleteAccount}
              leftIcon={<Trash2 className="h-4 w-4" />}
            >
              {t('settings.deleteBtn')}
            </Button>
          </div>
        </div>
      </Modal>
    </PageShell>
  );
}

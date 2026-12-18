'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Calendar, Clock, Compass, MapPin, Settings, Sparkles, Sunrise } from 'lucide-react';
import {
  BANGLADESH_COORDS,
  DEFAULT_FIQH_SCHOOL,
  DEFAULT_PRESENCE_COUNTRY,
  DEFAULT_TIMEZONE,
  FiqhSchool,
  HIJRI_OFFSET_OPTIONS,
  PRESENCE_COUNTRY_STORAGE_KEY,
  PRESENCE_FIQH_STORAGE_KEY,
  PRESENCE_HIJRI_OFFSET_STORAGE_KEY,
  PRESENCE_TIMEZONE_STORAGE_KEY,
  PRESENCE_TIMEZONES,
  PresenceCountryId,
  WaqtId,
  calculatePrayerTimes,
  getCountryConfig,
  getFiqhConfig,
  getHijriDate,
  getTimezoneOffsetHours,
  normalizeFiqhSchool,
  normalizeHijriOffset,
  normalizePresenceCountry,
  normalizeTimezone,
} from '@/lib/presenceUtils';
import { useAuth } from '@/lib/hooks/useAuth';
import { useLanguage } from '@/context/LanguageContext';
import { useToastContext } from '@/components/ui/Toast';
import { PageShell } from '@/components/layout/PageShell';
import { PresenceCompass } from '@/components/presence/PresenceCompass';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

const PRESENCE_COORDS_STORAGE_KEY = 'handbook-presence-coords';

const WAQT_LABEL_KEYS: Record<WaqtId, 'presence.fajr' | 'presence.dhuhr' | 'presence.asr' | 'presence.maghrib' | 'presence.isha'> = {
  fajr: 'presence.fajr',
  dhuhr: 'presence.dhuhr',
  asr: 'presence.asr',
  maghrib: 'presence.maghrib',
  isha: 'presence.isha',
};

function formatCountdownMinutes(totalMinutes: number): string {
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m`;
}

export default function PresencePage() {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const { addToast } = useToastContext();

  const [countryId, setCountryId] = useState<PresenceCountryId>(DEFAULT_PRESENCE_COUNTRY);
  const [timezone, setTimezone] = useState<string>(DEFAULT_TIMEZONE);
  const [fiqh, setFiqh] = useState<FiqhSchool>(DEFAULT_FIQH_SCHOOL);
  const [hijriOffsetOverride, setHijriOffsetOverride] = useState<number | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());

  const [geoCoords, setGeoCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [usingBangladeshFallback, setUsingBangladeshFallback] = useState<boolean>(false);
  const [locating, setLocating] = useState<boolean>(false);

  // Hydrate last known coordinates from localStorage so Presence works accurately offline
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const rawCoords = window.localStorage.getItem(PRESENCE_COORDS_STORAGE_KEY);
      if (rawCoords) {
        const parsed = JSON.parse(rawCoords) as {
          lat?: number;
          lng?: number;
          isFallback?: boolean;
        };
        if (
          typeof parsed.lat === 'number' &&
          Number.isFinite(parsed.lat) &&
          typeof parsed.lng === 'number' &&
          Number.isFinite(parsed.lng)
        ) {
          setGeoCoords({ lat: parsed.lat, lng: parsed.lng });
          setUsingBangladeshFallback(Boolean(parsed.isFallback));
        }
      }
    } catch {
      // Ignore invalid cached coords
    }
  }, []);

  // Sync preferences from user profile first, falling back to localStorage, and defaulting silently to Asia/Dhaka + Hanafi
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncPresencePrefs = () => {
      const savedCountry = window.localStorage.getItem(PRESENCE_COUNTRY_STORAGE_KEY);
      const savedTz = window.localStorage.getItem(PRESENCE_TIMEZONE_STORAGE_KEY);
      const savedFiqh = window.localStorage.getItem(PRESENCE_FIQH_STORAGE_KEY);
      const savedHijriOffset = window.localStorage.getItem(PRESENCE_HIJRI_OFFSET_STORAGE_KEY);

      const resolvedCountry = normalizePresenceCountry(savedCountry);
      setCountryId(resolvedCountry);
      setTimezone(normalizeTimezone(user?.timezone || savedTz || DEFAULT_TIMEZONE));
      setFiqh(normalizeFiqhSchool(user?.prayer_school || savedFiqh || DEFAULT_FIQH_SCHOOL));
      if (savedHijriOffset !== null && savedHijriOffset !== '') {
        setHijriOffsetOverride(
          normalizeHijriOffset(savedHijriOffset, getCountryConfig(resolvedCountry).hijriOffsetDays),
        );
      } else {
        setHijriOffsetOverride(null);
      }
    };

    syncPresencePrefs();
    window.addEventListener('handbook-presence-sync', syncPresencePrefs);
    return () => window.removeEventListener('handbook-presence-sync', syncPresencePrefs);
  }, [user?.timezone, user?.prayer_school]);

  // Update clock every 30s so active/next waqt stays accurate
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const countryConfig = useMemo(() => getCountryConfig(countryId), [countryId]);
  const fiqhConfig = useMemo(() => getFiqhConfig(fiqh), [fiqh]);

  const prayerLat = geoCoords?.lat ?? countryConfig.lat;
  const prayerLng = geoCoords?.lng ?? countryConfig.lng;
  const compassLat =
    geoCoords?.lat ?? (usingBangladeshFallback ? BANGLADESH_COORDS.lat : countryConfig.lat);
  const compassLng =
    geoCoords?.lng ?? (usingBangladeshFallback ? BANGLADESH_COORDS.lng : countryConfig.lng);

  const tzOffsetHours = useMemo(() => {
    if (geoCoords) {
      return -(now.getTimezoneOffset() / 60);
    }
    const tzPreset = PRESENCE_TIMEZONES.find(tz => tz.id === timezone);
    return getTimezoneOffsetHours(
      timezone,
      tzPreset?.fallbackOffset ?? countryConfig.fallbackTzOffset,
      now,
    );
  }, [geoCoords, timezone, countryConfig.fallbackTzOffset, now]);

  const gregorianFormatted = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(language, {
        timeZone: geoCoords ? undefined : timezone,
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }).format(now);
    } catch {
      return now.toDateString();
    }
  }, [now, language, geoCoords, timezone]);

  const appliedHijriOffset = hijriOffsetOverride ?? countryConfig.hijriOffsetDays;

  const hijriInfo = useMemo(
    () => getHijriDate(now, appliedHijriOffset, geoCoords ? undefined : timezone),
    [now, appliedHijriOffset, geoCoords, timezone],
  );

  const handleHijriOffsetChange = useCallback((nextOffset: number) => {
    const clean = normalizeHijriOffset(nextOffset, countryConfig.hijriOffsetDays);
    setHijriOffsetOverride(clean);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(PRESENCE_HIJRI_OFFSET_STORAGE_KEY, String(clean));
        window.dispatchEvent(new Event('handbook-presence-sync'));
      } catch {
        // Ignore storage errors
      }
    }
  }, [countryConfig.hijriOffsetDays]);

  // Single selected Fiqh school schedule (default: Hanafi)
  const schedule = useMemo(
    () =>
      calculatePrayerTimes({
        date: now,
        lat: prayerLat,
        lng: prayerLng,
        tzOffsetHours,
        fajrAngle: countryConfig.fajrAngle,
        ishaAngle: countryConfig.ishaAngle,
        ishaMinutesAfterMaghrib: countryConfig.ishaMinutesAfterMaghrib,
        fiqh,
        timeZone: geoCoords ? undefined : timezone,
      }),
    [now, prayerLat, prayerLng, tzOffsetHours, countryConfig, fiqh, geoCoords, timezone],
  );

  const handleRequestLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setUsingBangladeshFallback(true);
      addToast(
        'info',
        'Using Bangladesh fallback',
        'Geolocation unavailable — using Bangladesh (23.8103° N, 90.4125° E).',
      );
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        const nextCoords = {
          lat: Number(pos.coords.latitude.toFixed(4)),
          lng: Number(pos.coords.longitude.toFixed(4)),
        };
        setGeoCoords(nextCoords);
        setUsingBangladeshFallback(false);
        try {
          window.localStorage.setItem(
            PRESENCE_COORDS_STORAGE_KEY,
            JSON.stringify({ ...nextCoords, isFallback: false }),
          );
        } catch {
          // Ignore storage quota errors
        }
        setLocating(false);
        addToast('success', 'Location updated', 'Prayer times and Qibla bearing calibrated to GPS.');
      },
      () => {
        setLocating(false);
        if (!geoCoords) {
          setUsingBangladeshFallback(true);
          try {
            window.localStorage.setItem(
              PRESENCE_COORDS_STORAGE_KEY,
              JSON.stringify({ ...BANGLADESH_COORDS, isFallback: true }),
            );
          } catch {
            // Ignore storage quota errors
          }
          addToast(
            'info',
            'Using Bangladesh fallback',
            'Location permission denied or timed out — calibrated to Bangladesh (23.8103° N, 90.4125° E).',
          );
        } else {
          addToast(
            'info',
            'Using last known coordinates',
            `Kept saved coordinates (${geoCoords.lat}°, ${geoCoords.lng}°).`,
          );
        }
      },
      { enableHighAccuracy: true, timeout: 7000 },
    );
  }, [addToast, geoCoords]);

  return (
    <PageShell>
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <Badge variant="primary" size="sm">
                <Compass className="h-3 w-3" />
                {t('presence.title')}
              </Badge>
              <Badge variant="outline" size="sm">
                <MapPin className="h-3 w-3" />
                {geoCoords ? `GPS (${geoCoords.lat}°, ${geoCoords.lng}°)` : countryConfig.name}
              </Badge>
              <Badge variant="accent" size="sm">
                {t('presence.fiqhLabel')}: {fiqhConfig.name}
              </Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
              {t('presence.title')}
            </h1>
            <p className="mt-1 text-sm text-text-muted">{t('presence.subtitle')}</p>
          </div>

          <Link href="/profile/settings#presence-preferences">
            <Button variant="outline" size="sm" leftIcon={<Settings className="h-4 w-4" />}>
              {t('nav.settings')}
            </Button>
          </Link>
        </div>

        {/* Gregorian & Hijri Date Banner */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Card className="border-primary/20 bg-gradient-to-br from-surface to-primary/5">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-primary">
                <Calendar className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  {t('presence.gregorianDate')}
                </p>
                <p className="mt-1 text-base font-bold text-text sm:text-lg">
                  {gregorianFormatted}
                </p>
                <p className="mt-0.5 text-xs text-text-muted">
                  {t('presence.countryLabel')}: {countryConfig.name} · {timezone}
                </p>
              </div>
            </div>
          </Card>

          <Card className="border-emerald-500/25 bg-gradient-to-br from-surface to-emerald-500/5">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  {t('presence.hijriDate')}
                </p>
                <p className="mt-1 text-base font-bold text-text sm:text-lg">
                  {hijriInfo.formatted}
                </p>
                <p className="mt-0.5 text-xs text-text-muted">
                  {appliedHijriOffset === 0
                    ? 'Umm al-Qura calendar base (0d offset)'
                    : `Calibrated for regional crescent sighting (${appliedHijriOffset > 0 ? `+${appliedHijriOffset}` : appliedHijriOffset}d)`}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium text-text-muted">Hijri Offset:</span>
                  {HIJRI_OFFSET_OPTIONS.map(offsetVal => {
                    const label = offsetVal > 0 ? `+${offsetVal}d` : `${offsetVal}d`;
                    const isSelected = appliedHijriOffset === offsetVal;
                    return (
                      <button
                        key={offsetVal}
                        type="button"
                        onClick={() => handleHijriOffsetChange(offsetVal)}
                        className={cn(
                          'rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition-colors',
                          isSelected
                            ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'border-border bg-bg/70 text-text-muted hover:text-text',
                        )}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* 5 Daily Prayer Waqts + Sunrise Card + Next Waqt Banner */}
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-primary" />
                  {t('presence.prayerTimesTitle')}
                </CardTitle>
                <CardDescription className="mt-1">
                  {fiqhConfig.name} ({fiqhConfig.note}) · {countryConfig.methodLabel}
                </CardDescription>
              </div>

              <div className="rounded-xl border border-primary/30 bg-primary/10 px-3.5 py-2 text-xs">
                {schedule.nextMilestone.isSunriseEndOfFajr ? (
                  <>
                    <span className="font-medium text-text-muted">Next: </span>
                    <span className="font-bold text-primary">
                      Sunrise (Fajr ends) in {formatCountdownMinutes(schedule.nextMilestone.minutesUntil)}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="font-medium text-text-muted">{t('presence.nextWaqt')}: </span>
                    <span className="font-bold text-primary">
                      {t(WAQT_LABEL_KEYS[schedule.nextWaqtId])} in{' '}
                      {formatCountdownMinutes(schedule.minutesUntilNext)}
                    </span>
                  </>
                )}
              </div>
            </div>
          </CardHeader>

          <CardContent>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {schedule.waqts.map(waqt => {
                const isCurrent = waqt.id === schedule.currentWaqtId;
                const isNext =
                  !schedule.nextMilestone.isSunriseEndOfFajr && waqt.id === schedule.nextWaqtId;
                const waqtCard = (
                  <div
                    key={waqt.id}
                    className={cn(
                      'flex flex-col justify-between rounded-2xl border p-4 transition-all',
                      isNext
                        ? 'border-primary bg-primary/10 ring-1 ring-primary/30'
                        : isCurrent
                          ? 'border-emerald-500/40 bg-emerald-500/10'
                          : 'border-border bg-bg/70',
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-sm font-semibold text-text">
                        {t(WAQT_LABEL_KEYS[waqt.id])}
                      </span>
                      {isNext ? (
                        <Badge variant="primary" size="sm">
                          {t('presence.nextWaqt')}
                        </Badge>
                      ) : isCurrent ? (
                        <Badge variant="success" size="sm">
                          {t('presence.currentWaqt')}
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-3 text-xl font-bold tabular-nums text-text">
                      {waqt.formattedTime}
                    </p>
                  </div>
                );

                if (waqt.id !== 'fajr') {
                  return waqtCard;
                }

                const sunriseCard = (
                  <div
                    key="sunrise"
                    className={cn(
                      'flex flex-col justify-between rounded-2xl border p-4 transition-all',
                      schedule.nextMilestone.isSunriseEndOfFajr
                        ? 'border-amber-500/45 bg-amber-500/10 ring-1 ring-amber-500/20'
                        : 'border-border/80 bg-bg/50',
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-text-muted">
                        <Sunrise className="h-4 w-4 text-amber-500/80 shrink-0" />
                        Sunrise
                      </span>
                      <Badge variant="outline" size="sm" className="border-amber-500/30 text-amber-600 dark:text-amber-400">
                        Fajr ends
                      </Badge>
                    </div>
                    <p className="mt-3 text-xl font-bold tabular-nums text-text/85">
                      {schedule.sunriseFormatted}
                    </p>
                  </div>
                );

                return (
                  <React.Fragment key="fajr-sunrise-group">
                    {waqtCard}
                    {sunriseCard}
                  </React.Fragment>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Switchable Hybrid Compass */}
        <PresenceCompass
          lat={compassLat}
          lng={compassLng}
          locationLabel={countryConfig.name}
          usingLiveLocation={Boolean(geoCoords)}
          usingBangladeshFallback={usingBangladeshFallback}
          locating={locating}
          onStartGeolocation={handleRequestLocation}
        />
      </div>
    </PageShell>
  );
}

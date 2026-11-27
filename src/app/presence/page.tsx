'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Calendar, Clock, Compass, MapPin, Settings, Sparkles } from 'lucide-react';
import {
  DEFAULT_FIQH_SCHOOL,
  DEFAULT_PRESENCE_COUNTRY,
  FiqhSchool,
  PRESENCE_COUNTRY_STORAGE_KEY,
  PRESENCE_FIQH_STORAGE_KEY,
  PresenceCountryId,
  WaqtId,
  calculatePrayerTimes,
  getCountryConfig,
  getFiqhConfig,
  getHijriDate,
  getTimezoneOffsetHours,
  normalizeFiqhSchool,
  normalizePresenceCountry,
} from '@/lib/presenceUtils';
import { useLanguage } from '@/context/LanguageContext';
import { useToastContext } from '@/components/ui/Toast';
import { PageShell } from '@/components/layout/PageShell';
import { PresenceCompass } from '@/components/presence/PresenceCompass';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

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
  const { t, language } = useLanguage();
  const { addToast } = useToastContext();

  const [countryId, setCountryId] = useState<PresenceCountryId>(DEFAULT_PRESENCE_COUNTRY);
  const [fiqh, setFiqh] = useState<FiqhSchool>(DEFAULT_FIQH_SCHOOL);
  const [now, setNow] = useState<Date>(() => new Date());

  const [geoCoords, setGeoCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState<boolean>(false);

  // Read optional Country & Fiqh preferences (never forced; defaults silently to Southeast Asia + Hanafi)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncPresencePrefs = () => {
      const savedCountry = window.localStorage.getItem(PRESENCE_COUNTRY_STORAGE_KEY);
      const savedFiqh = window.localStorage.getItem(PRESENCE_FIQH_STORAGE_KEY);
      setCountryId(normalizePresenceCountry(savedCountry));
      setFiqh(normalizeFiqhSchool(savedFiqh));
    };

    syncPresencePrefs();
    window.addEventListener('handbook-presence-sync', syncPresencePrefs);
    return () => window.removeEventListener('handbook-presence-sync', syncPresencePrefs);
  }, []);

  // Update clock every 30s so active/next waqt stays accurate
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const countryConfig = useMemo(() => getCountryConfig(countryId), [countryId]);
  const fiqhConfig = useMemo(() => getFiqhConfig(fiqh), [fiqh]);

  const activeLat = geoCoords?.lat ?? countryConfig.lat;
  const activeLng = geoCoords?.lng ?? countryConfig.lng;
  const tzOffsetHours = useMemo(() => {
    if (geoCoords) {
      return -(now.getTimezoneOffset() / 60);
    }
    return getTimezoneOffsetHours(countryConfig.ianaTz, countryConfig.fallbackTzOffset, now);
  }, [geoCoords, countryConfig, now]);

  const gregorianFormatted = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(language, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }).format(now);
    } catch {
      return now.toDateString();
    }
  }, [now, language]);

  const hijriInfo = useMemo(
    () => getHijriDate(now, countryConfig.hijriOffsetDays),
    [now, countryConfig.hijriOffsetDays],
  );

  // Single selected Fiqh school schedule (default: Hanafi)
  const schedule = useMemo(
    () =>
      calculatePrayerTimes({
        date: now,
        lat: activeLat,
        lng: activeLng,
        tzOffsetHours,
        fajrAngle: countryConfig.fajrAngle,
        ishaAngle: countryConfig.ishaAngle,
        ishaMinutesAfterMaghrib: countryConfig.ishaMinutesAfterMaghrib,
        fiqh,
      }),
    [now, activeLat, activeLng, tzOffsetHours, countryConfig, fiqh],
  );

  const handleRequestLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      addToast('warning', 'Geolocation unavailable', 'Using regional coordinates instead.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        setGeoCoords({
          lat: Number(pos.coords.latitude.toFixed(4)),
          lng: Number(pos.coords.longitude.toFixed(4)),
        });
        setLocating(false);
        addToast('success', 'Location updated', 'Prayer times and Qibla bearing calibrated to GPS.');
      },
      () => {
        setLocating(false);
        addToast(
          'info',
          'Using regional defaults',
          `Location permission unavailable — calibrated to ${countryConfig.name}.`,
        );
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }, [addToast, countryConfig.name]);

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
                  {t('presence.countryLabel')}: {countryConfig.name}
                </p>
              </div>
            </div>
          </Card>

          <Card className="border-emerald-500/25 bg-gradient-to-br from-surface to-emerald-500/5">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  {t('presence.hijriDate')}
                </p>
                <p className="mt-1 text-base font-bold text-text sm:text-lg">
                  {hijriInfo.formatted}
                </p>
                <p className="mt-0.5 text-xs text-text-muted">
                  {countryConfig.hijriOffsetDays === -1
                    ? 'Calibrated for regional crescent sighting (-1d)'
                    : 'Standard Hijri lunar calibration'}
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* 5 Daily Prayer Waqts + Next Waqt Banner */}
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-primary" />
                  {t('presence.prayerTimesTitle')}
                </CardTitle>
                <CardDescription className="mt-1">
                  {fiqhConfig.name} ({fiqhConfig.note}) · {countryConfig.methodLabel} · Sunrise:{' '}
                  {schedule.sunriseFormatted}
                </CardDescription>
              </div>

              <div className="rounded-xl border border-primary/30 bg-primary/10 px-3.5 py-2 text-xs">
                <span className="font-medium text-text-muted">{t('presence.nextWaqt')}: </span>
                <span className="font-bold text-primary">
                  {t(WAQT_LABEL_KEYS[schedule.nextWaqtId])} in{' '}
                  {formatCountdownMinutes(schedule.minutesUntilNext)}
                </span>
              </div>
            </div>
          </CardHeader>

          <CardContent>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {schedule.waqts.map(waqt => {
                const isCurrent = waqt.id === schedule.currentWaqtId;
                const isNext = waqt.id === schedule.nextWaqtId;
                return (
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
              })}
            </div>
          </CardContent>
        </Card>

        {/* Switchable Hybrid Compass */}
        <PresenceCompass
          lat={activeLat}
          lng={activeLng}
          locationLabel={countryConfig.name}
          usingLiveLocation={Boolean(geoCoords)}
          locating={locating}
          onRequestLocation={handleRequestLocation}
        />
      </div>
    </PageShell>
  );
}

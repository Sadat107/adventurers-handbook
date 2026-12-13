'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Compass, Info, LocateFixed, Navigation, Power, RotateCw, Sparkles } from 'lucide-react';
import {
  calculateDistanceToMeccaKm,
  calculateQiblaBearing,
  shortestAngleDelta,
} from '@/lib/presenceUtils';
import { useLanguage } from '@/context/LanguageContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

export type CompassMode = 'hybrid' | 'cardinal' | 'qibla';
export type CompassPowerState = 'idle' | 'calibrating' | 'active';

export interface PresenceCompassProps {
  lat: number;
  lng: number;
  locationLabel: string;
  usingLiveLocation: boolean;
  usingBangladeshFallback: boolean;
  locating: boolean;
  onStartGeolocation: () => void;
}

interface DeviceOrientationEventWithWebkit extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
}

interface DeviceOrientationConstructorWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

export function PresenceCompass({
  lat,
  lng,
  locationLabel,
  usingLiveLocation,
  usingBangladeshFallback,
  locating,
  onStartGeolocation,
}: PresenceCompassProps) {
  const { t } = useLanguage();
  const [mode, setMode] = useState<CompassMode>('hybrid');
  const [powerState, setPowerState] = useState<CompassPowerState>('idle');

  // Heading in degrees (0 = North, 90 = East, 180 = South, 270 = West)
  const [heading, setHeading] = useState<number>(0);
  const [continuousDialAngle, setContinuousDialAngle] = useState<number>(0);
  const [sensorActive, setSensorActive] = useState<boolean>(false);
  const [permissionDenied, setPermissionDenied] = useState<boolean>(false);

  const prevDialRef = useRef<number>(0);
  const cleanupSensorRef = useRef<(() => void) | null>(null);
  const calibrationTimerRef = useRef<number | null>(null);

  const qiblaBearing = useMemo(() => calculateQiblaBearing(lat, lng), [lat, lng]);
  const distanceKm = useMemo(() => calculateDistanceToMeccaKm(lat, lng), [lat, lng]);

  const updateSmoothHeading = useCallback((nextHeading: number) => {
    const clean = ((nextHeading % 360) + 360) % 360;
    setHeading(clean);
    setSensorActive(true);

    const targetDial = -clean;
    const delta = shortestAngleDelta(
      ((prevDialRef.current % 360) + 360) % 360,
      ((targetDial % 360) + 360) % 360,
    );
    const nextContinuous = prevDialRef.current + delta;
    prevDialRef.current = nextContinuous;
    setContinuousDialAngle(nextContinuous);
  }, []);

  const detachSensors = useCallback(() => {
    cleanupSensorRef.current?.();
    cleanupSensorRef.current = null;
    if (calibrationTimerRef.current !== null) {
      window.clearTimeout(calibrationTimerRef.current);
      calibrationTimerRef.current = null;
    }
  }, []);

  const attachOrientationListeners = useCallback(() => {
    if (typeof window === 'undefined') return;
    cleanupSensorRef.current?.();

    const handleOrientation = (event: Event) => {
      const e = event as DeviceOrientationEventWithWebkit;
      if (typeof e.webkitCompassHeading === 'number' && !Number.isNaN(e.webkitCompassHeading)) {
        updateSmoothHeading(e.webkitCompassHeading);
        return;
      }
      if (typeof e.alpha === 'number' && !Number.isNaN(e.alpha)) {
        const compassHeading = (360 - e.alpha) % 360;
        updateSmoothHeading(compassHeading);
      }
    };

    window.addEventListener('deviceorientationabsolute', handleOrientation, true);
    window.addEventListener('deviceorientation', handleOrientation, true);

    cleanupSensorRef.current = () => {
      window.removeEventListener('deviceorientationabsolute', handleOrientation, true);
      window.removeEventListener('deviceorientation', handleOrientation, true);
    };
  }, [updateSmoothHeading]);

  useEffect(() => {
    return () => {
      detachSensors();
    };
  }, [detachSensors]);

  const handleStartCompass = async () => {
    if (typeof window === 'undefined') return;

    // Request device geolocation with Bangladesh fallback handled by parent
    onStartGeolocation();

    const ctor = window.DeviceOrientationEvent as unknown as
      | DeviceOrientationConstructorWithPermission
      | undefined;

    if (ctor && typeof ctor.requestPermission === 'function') {
      try {
        const result = await ctor.requestPermission();
        if (result !== 'granted') {
          setPermissionDenied(true);
        } else {
          setPermissionDenied(false);
        }
      } catch {
        setPermissionDenied(true);
      }
    }

    setPowerState('calibrating');
    attachOrientationListeners();

    if (calibrationTimerRef.current !== null) {
      window.clearTimeout(calibrationTimerRef.current);
    }
    calibrationTimerRef.current = window.setTimeout(() => {
      setPowerState('active');
      calibrationTimerRef.current = null;
    }, 2200);
  };

  const handleRecalibrate = () => {
    setPowerState('calibrating');
    if (calibrationTimerRef.current !== null) {
      window.clearTimeout(calibrationTimerRef.current);
    }
    calibrationTimerRef.current = window.setTimeout(() => {
      setPowerState('active');
      calibrationTimerRef.current = null;
    }, 2200);
  };

  const handleTurnOffCompass = () => {
    detachSensors();
    setSensorActive(false);
    setPowerState('idle');
  };

  const deltaToQibla = Math.abs(shortestAngleDelta(heading, qiblaBearing));
  const isAlignedWithQibla =
    powerState === 'active' && (mode === 'hybrid' || mode === 'qibla') && deltaToQibla <= 5;

  const showCardinal = mode === 'hybrid' || mode === 'cardinal';
  const showQibla = mode === 'hybrid' || mode === 'qibla';

  return (
    <Card
      className={cn(
        'transition-all duration-300',
        isAlignedWithQibla
          ? 'border-emerald-500/60 bg-emerald-500/5 shadow-lg shadow-emerald-500/10'
          : 'border-primary/20',
      )}
    >
      <CardHeader>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant={
                  powerState === 'idle' ? 'outline' : isAlignedWithQibla ? 'success' : 'primary'
                }
                size="sm"
              >
                <Compass className="h-3 w-3" />
                {powerState === 'idle'
                  ? 'Compass Standby'
                  : powerState === 'calibrating'
                    ? 'Calibrating...'
                    : isAlignedWithQibla
                      ? t('presence.alignedQibla')
                      : t('presence.compassTitle')}
              </Badge>
              {powerState !== 'idle' && (
                <Badge variant="outline" size="sm">
                  {usingLiveLocation
                    ? 'GPS'
                    : usingBangladeshFallback
                      ? 'Bangladesh Fallback'
                      : locationLabel}
                </Badge>
              )}
            </div>
            <CardTitle className="mt-2">{t('presence.compassTitle')}</CardTitle>
            <CardDescription>
              {powerState === 'idle'
                ? 'Opt-in Qiblah & Cardinal compass — inactive until you turn it on.'
                : `${t('presence.qiblaBearing')}: ${Math.round(qiblaBearing)}° from True North · ${distanceKm.toLocaleString()} km to Makkah`}
            </CardDescription>
          </div>

          {/* 3-Mode Toggle: Hybrid | Cardinal | Qibla */}
          {powerState !== 'idle' && (
            <div
              role="tablist"
              aria-label="Compass display mode"
              className="inline-flex rounded-xl border border-border bg-bg p-1 self-start"
            >
              {(
                [
                  { id: 'hybrid', label: t('presence.modeHybrid') },
                  { id: 'cardinal', label: t('presence.modeCardinal') },
                  { id: 'qibla', label: t('presence.modeQibla') },
                ] as { id: CompassMode; label: string }[]
              ).map(item => {
                const active = mode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMode(item.id)}
                    className={cn(
                      'rounded-lg px-3 py-1.5 text-xs font-medium transition-all',
                      active
                        ? 'bg-primary text-white shadow-sm'
                        : 'text-text-muted hover:text-text hover:bg-surface',
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {powerState === 'idle' ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-bg/50 px-6 py-12 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-primary/25 bg-primary/10 text-primary">
              <Compass className="h-8 w-8" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-text">Qiblah Compass is Off</h3>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-text-muted">
              Sensors and GPS stay off until you start the compass. If device location is denied or
              unavailable, Bangladesh (23.8103° N, 90.4125° E) is used automatically as the fallback.
            </p>
            <Button
              type="button"
              variant="primary"
              className="mt-5"
              onClick={() => void handleStartCompass()}
              leftIcon={<Power className="h-4 w-4" />}
            >
              Turn On Compass
            </Button>
          </div>
        ) : powerState === 'calibrating' ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-primary/25 bg-primary/5 px-6 py-12 text-center">
            <div className="relative flex h-20 w-20 items-center justify-center rounded-full border-2 border-primary/40 bg-surface shadow-inner">
              <RotateCw className="h-9 w-9 animate-spin text-primary" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-text">
              Calibrating Compass Sensors…
            </h3>
            <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-text-muted">
              Move your phone gently in a smooth <strong className="text-text">figure-8</strong>{' '}
              motion while magnetometer and location signals stabilize.
            </p>
          </div>
        ) : (
          <>
            {/* SVG Compass Dial */}
            <div className="flex flex-col items-center justify-center">
              <div
                className={cn(
                  'relative flex h-64 w-64 items-center justify-center rounded-full border-2 transition-all duration-300 sm:h-72 sm:w-72',
                  isAlignedWithQibla
                    ? 'border-emerald-500 bg-emerald-500/10 shadow-[0_0_32px_rgba(16,185,129,0.28)]'
                    : 'border-border bg-bg/70',
                )}
              >
                <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20">
                  <div
                    className={cn(
                      'h-4 w-1.5 rounded-full',
                      isAlignedWithQibla ? 'bg-emerald-500' : 'bg-primary',
                    )}
                  />
                </div>

                <svg
                  viewBox="0 0 240 240"
                  className="h-full w-full p-2 transition-transform duration-200 ease-out"
                  style={{ transform: `rotate(${continuousDialAngle}deg)` }}
                >
                  <circle
                    cx="120"
                    cy="120"
                    r="108"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    className="text-border"
                  />
                  <circle
                    cx="120"
                    cy="120"
                    r="82"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeDasharray="3 5"
                    className="text-border"
                  />

                  {Array.from({ length: 24 }).map((_, i) => {
                    const angle = i * 15;
                    const isMajor = angle % 90 === 0;
                    return (
                      <line
                        key={angle}
                        x1="120"
                        y1={isMajor ? 14 : 18}
                        x2="120"
                        y2="24"
                        stroke="currentColor"
                        strokeWidth={isMajor ? 2 : 1}
                        className={isMajor ? 'text-text-muted' : 'text-border'}
                        transform={`rotate(${angle} 120 120)`}
                      />
                    );
                  })}

                  {showCardinal && (
                    <g className="font-bold">
                      <text
                        x="120"
                        y="42"
                        textAnchor="middle"
                        fill="currentColor"
                        fontSize="16"
                        className="text-rose-500"
                      >
                        N
                      </text>
                      <text
                        x="200"
                        y="125"
                        textAnchor="middle"
                        fill="currentColor"
                        fontSize="14"
                        className="text-text"
                      >
                        E
                      </text>
                      <text
                        x="120"
                        y="206"
                        textAnchor="middle"
                        fill="currentColor"
                        fontSize="14"
                        className="text-text"
                      >
                        S
                      </text>
                      <text
                        x="40"
                        y="125"
                        textAnchor="middle"
                        fill="currentColor"
                        fontSize="14"
                        className="text-text"
                      >
                        W
                      </text>
                    </g>
                  )}

                  {showCardinal && (
                    <g opacity={mode === 'cardinal' ? 0.95 : 0.35}>
                      <polygon points="120,54 114,120 126,120" fill="#EF4444" />
                      <polygon
                        points="120,186 114,120 126,120"
                        fill="currentColor"
                        className="text-border"
                      />
                    </g>
                  )}

                  {showQibla && (
                    <g transform={`rotate(${qiblaBearing} 120 120)`}>
                      <line
                        x1="120"
                        y1="120"
                        x2="120"
                        y2="46"
                        stroke="#10B981"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                      />
                      <polygon points="120,34 111,54 129,54" fill="#10B981" />
                      <rect
                        x="113"
                        y="60"
                        width="14"
                        height="14"
                        rx="2"
                        fill="#09090B"
                        stroke="#F59E0B"
                        strokeWidth="1.5"
                      />
                    </g>
                  )}

                  <circle cx="120" cy="120" r="6" fill="currentColor" className="text-primary" />
                  <circle cx="120" cy="120" r="2.5" fill="white" />
                </svg>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs">
                <span className="rounded-xl border border-border bg-bg px-3 py-1.5 font-medium text-text">
                  Heading: <strong className="tabular-nums">{Math.round(heading)}°</strong>
                </span>
                {showQibla && (
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 font-medium',
                      isAlignedWithQibla
                        ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : 'border-border bg-bg text-text',
                    )}
                  >
                    {isAlignedWithQibla && <Sparkles className="h-3.5 w-3.5" />}
                    {t('presence.qiblaBearing')}:{' '}
                    <strong className="tabular-nums">{Math.round(qiblaBearing)}°</strong>
                  </span>
                )}
              </div>
            </div>

            {usingBangladeshFallback && !usingLiveLocation && (
              <div className="flex items-start gap-2 rounded-xl border border-border bg-bg/70 px-3.5 py-2.5 text-xs text-text-muted">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                <span>
                  Device location was denied or unavailable — using{' '}
                  <strong className="text-text">Bangladesh (23.8103° N, 90.4125° E)</strong> as the
                  fallback location to compute your Qiblah bearing.
                </span>
              </div>
            )}

            {/* Sensor & Controls Footer */}
            <div className="flex flex-col gap-3 rounded-2xl border border-border bg-bg/60 p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-text-muted">
                {sensorActive
                  ? 'Live device orientation active. Hold phone flat away from magnetic cases.'
                  : permissionDenied
                    ? 'Compass sensor permission was denied. Showing static True North reference.'
                    : t('presence.desktopFallback')}
              </p>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRecalibrate}
                  leftIcon={<Navigation className="h-3.5 w-3.5" />}
                >
                  Recalibrate
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  isLoading={locating}
                  onClick={onStartGeolocation}
                  leftIcon={<LocateFixed className="h-3.5 w-3.5" />}
                >
                  Refresh GPS
                </Button>
                <Button variant="ghost" size="sm" onClick={handleTurnOffCompass}>
                  Turn Off
                </Button>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

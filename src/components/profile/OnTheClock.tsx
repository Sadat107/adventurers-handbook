'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  Clock,
  Flag,
  Pause,
  Play,
  RotateCcw,
  Timer as TimerIcon,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  playTripleChime,
  startMechanicalStopwatchTick,
  stopChimes,
  stopMechanicalStopwatchTick,
  unlockTimerAudio,
} from '@/lib/timerAudio';
import { cn } from '@/lib/utils';

type ClockTab = 'stopwatch' | 'timer';

interface LapEntry {
  id: number;
  splitMs: number;
  totalMs: number;
}

const TIMER_PRESETS = [
  { label: '5m', minutes: 5, seconds: 0 },
  { label: '15m', minutes: 15, seconds: 0 },
  { label: '25m', minutes: 25, seconds: 0 },
  { label: '45m', minutes: 45, seconds: 0 },
];

function formatStopwatch(ms: number): string {
  const safe = Math.max(0, Math.floor(ms));
  const totalSeconds = Math.floor(safe / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  const centis = Math.floor((safe % 1000) / 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function OnTheClock() {
  const [activeTab, setActiveTab] = useState<ClockTab>('stopwatch');

  // ================= STOPWATCH STATE =================
  const [swRunning, setSwRunning] = useState(false);
  const [swElapsedMs, setSwElapsedMs] = useState(0);
  const [swTickEnabled, setSwTickEnabled] = useState(true);
  const [laps, setLaps] = useState<LapEntry[]>([]);
  const swStartEpochRef = useRef<number | null>(null);
  const swAccumulatedRef = useRef<number>(0);

  useEffect(() => {
    stopChimes();
    if (activeTab !== 'stopwatch') {
      stopMechanicalStopwatchTick();
    }
  }, [activeTab]);

  useEffect(() => {
    return () => {
      stopChimes();
      stopMechanicalStopwatchTick();
    };
  }, []);

  useEffect(() => {
    if (swRunning && swTickEnabled && activeTab === 'stopwatch') {
      startMechanicalStopwatchTick();
      return () => {
        stopMechanicalStopwatchTick();
      };
    }
    stopMechanicalStopwatchTick();
    return undefined;
  }, [swRunning, swTickEnabled, activeTab]);

  useEffect(() => {
    if (!swRunning) return;
    swStartEpochRef.current = performance.now();
    const id = window.setInterval(() => {
      if (swStartEpochRef.current !== null) {
        const nextElapsed =
          swAccumulatedRef.current + (performance.now() - swStartEpochRef.current);
        setSwElapsedMs(nextElapsed);
      }
    }, 31);
    return () => {
      window.clearInterval(id);
    };
  }, [swRunning]);

  const handleSwToggle = () => {
    unlockTimerAudio();
    if (swRunning) {
      stopMechanicalStopwatchTick();
      if (swStartEpochRef.current !== null) {
        swAccumulatedRef.current += performance.now() - swStartEpochRef.current;
        setSwElapsedMs(swAccumulatedRef.current);
      }
      swStartEpochRef.current = null;
      setSwRunning(false);
    } else {
      if (swTickEnabled && activeTab === 'stopwatch') {
        startMechanicalStopwatchTick();
      }
      setSwRunning(true);
    }
  };

  const handleSwLap = () => {
    if (!swRunning && swElapsedMs === 0) return;
    const currentTotal =
      swRunning && swStartEpochRef.current !== null
        ? swAccumulatedRef.current + (performance.now() - swStartEpochRef.current)
        : swElapsedMs;
    const previousTotal = laps.length > 0 ? laps[0].totalMs : 0;
    const splitMs = Math.max(0, currentTotal - previousTotal);
    setLaps(prev => [{ id: prev.length + 1, splitMs, totalMs: currentTotal }, ...prev]);
  };

  const handleSwReset = () => {
    stopMechanicalStopwatchTick();
    setSwRunning(false);
    swStartEpochRef.current = null;
    swAccumulatedRef.current = 0;
    setSwElapsedMs(0);
    setLaps([]);
  };

  // ================= TIMER STATE =================
  const [customMinutes, setCustomMinutes] = useState<number>(25);
  const [customSeconds, setCustomSeconds] = useState<number>(0);
  const [timerDurationSeconds, setTimerDurationSeconds] = useState<number>(25 * 60);
  const [timerSecondsLeft, setTimerSecondsLeft] = useState<number>(25 * 60);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [timerFinished, setTimerFinished] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  const chimePlayedRef = useRef<boolean>(false);
  const timerSecondsLeftRef = useRef<number>(timerSecondsLeft);
  const soundEnabledRef = useRef<boolean>(soundEnabled);

  useEffect(() => {
    timerSecondsLeftRef.current = timerSecondsLeft;
  }, [timerSecondsLeft]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
    if (!soundEnabled) {
      stopChimes();
    }
  }, [soundEnabled]);

  const triggerChime = useCallback(() => {
    if (soundEnabledRef.current && !chimePlayedRef.current) {
      chimePlayedRef.current = true;
      playTripleChime();
    }
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      const current = timerSecondsLeftRef.current;
      if (current > 1) {
        const next = current - 1;
        timerSecondsLeftRef.current = next;
        setTimerSecondsLeft(next);
      } else {
        timerSecondsLeftRef.current = 0;
        setTimerSecondsLeft(0);
        setTimerRunning(false);
        setTimerFinished(true);
        triggerChime();
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, triggerChime]);

  const applyTimerConfig = (mins: number, secs: number, autoStart = false) => {
    unlockTimerAudio();
    stopChimes();
    const cleanMins = Math.max(0, Math.min(180, Math.floor(mins)));
    const cleanSecs = Math.max(0, Math.min(59, Math.floor(secs)));
    const total = Math.max(1, cleanMins * 60 + cleanSecs);
    setCustomMinutes(cleanMins);
    setCustomSeconds(cleanSecs);
    setTimerDurationSeconds(total);
    timerSecondsLeftRef.current = total;
    setTimerSecondsLeft(total);
    setTimerFinished(false);
    chimePlayedRef.current = false;
    setTimerRunning(autoStart);
  };

  const handleTimerToggle = () => {
    unlockTimerAudio();
    stopChimes();
    if (timerSecondsLeft === 0) {
      timerSecondsLeftRef.current = timerDurationSeconds;
      setTimerSecondsLeft(timerDurationSeconds);
      setTimerFinished(false);
      chimePlayedRef.current = false;
      setTimerRunning(true);
      return;
    }
    setTimerFinished(false);
    chimePlayedRef.current = false;
    setTimerRunning(r => !r);
  };

  const handleTimerReset = () => {
    stopChimes();
    setTimerRunning(false);
    setTimerFinished(false);
    chimePlayedRef.current = false;
    timerSecondsLeftRef.current = timerDurationSeconds;
    setTimerSecondsLeft(timerDurationSeconds);
  };

  const timerProgressPct =
    timerDurationSeconds > 0
      ? Math.max(
          0,
          Math.min(100, ((timerDurationSeconds - timerSecondsLeft) / timerDurationSeconds) * 100),
        )
      : 0;

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            <CardTitle>On the Clock</CardTitle>
          </div>
          <div
            role="tablist"
            aria-label="On the Clock mode"
            className="inline-flex rounded-xl border border-border bg-bg p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'stopwatch'}
              onClick={() => setActiveTab('stopwatch')}
              className={cn(
                'rounded-lg px-3 py-1 text-xs font-medium transition-colors',
                activeTab === 'stopwatch'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-text-muted hover:text-text',
              )}
            >
              Stopwatch
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'timer'}
              onClick={() => setActiveTab('timer')}
              className={cn(
                'rounded-lg px-3 py-1 text-xs font-medium transition-colors',
                activeTab === 'timer'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-text-muted hover:text-text',
              )}
            >
              Timer
            </button>
          </div>
        </div>
        <CardDescription>
          Track focused practice splits or set a countdown timer with Web Audio chime alerts.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex-1 space-y-4">
        {activeTab === 'stopwatch' ? (
          <div className="space-y-4">
            {/* Digital Readout */}
            <div className="rounded-2xl border border-border bg-bg p-6 text-center">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                <span>Elapsed Time (MM:SS.ms)</span>
                <button
                  type="button"
                  onClick={() => {
                    unlockTimerAudio();
                    setSwTickEnabled(prev => {
                      const next = !prev;
                      if (!next) stopMechanicalStopwatchTick();
                      return next;
                    });
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-medium text-text-muted hover:bg-surface hover:text-text"
                  title={swTickEnabled ? 'Mute mechanical stopwatch tick' : 'Enable mechanical stopwatch tick'}
                >
                  {swTickEnabled ? (
                    <>
                      <Volume2 className="h-3.5 w-3.5 text-primary" />
                      Tick On
                    </>
                  ) : (
                    <>
                      <VolumeX className="h-3.5 w-3.5" />
                      Tick Off
                    </>
                  )}
                </button>
              </div>
              <div className="mt-2 font-mono text-4xl font-bold tabular-nums tracking-tight text-text sm:text-5xl">
                {formatStopwatch(swElapsedMs)}
              </div>
            </div>

            {/* Stopwatch Controls */}
            <div className="grid grid-cols-3 gap-2">
              <Button
                variant={swRunning ? 'secondary' : 'primary'}
                size="sm"
                onClick={handleSwToggle}
                leftIcon={swRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              >
                {swRunning ? 'Pause' : swElapsedMs > 0 ? 'Resume' : 'Start'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!swRunning && swElapsedMs === 0}
                onClick={handleSwLap}
                leftIcon={<Flag className="h-4 w-4" />}
              >
                Lap
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={!swRunning && swElapsedMs === 0 && laps.length === 0}
                onClick={handleSwReset}
                leftIcon={<RotateCcw className="h-4 w-4" />}
              >
                Reset
              </Button>
            </div>

            {/* Laps List */}
            {laps.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-text-muted">
                  <span className="font-semibold uppercase tracking-wider">Lap Splits</span>
                  <span>{laps.length} recorded</span>
                </div>
                <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                  {laps.map(lap => (
                    <div
                      key={lap.id}
                      className="flex items-center justify-between rounded-xl border border-border bg-bg/70 px-3 py-2 text-xs"
                    >
                      <Badge variant="outline" size="sm">
                        Lap {lap.id}
                      </Badge>
                      <span className="font-mono font-semibold text-primary">
                        +{formatStopwatch(lap.splitMs)}
                      </span>
                      <span className="font-mono text-text-muted">{formatStopwatch(lap.totalMs)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Timer Readout & Progress */}
            <div
              className={cn(
                'rounded-2xl border p-6 text-center transition-all',
                timerFinished
                  ? 'border-emerald-500 bg-emerald-500/15 animate-pulse-soft'
                  : 'border-border bg-bg',
              )}
            >
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                <span className="inline-flex items-center gap-1">
                  <TimerIcon className="h-3.5 w-3.5 text-primary" />
                  Countdown
                </span>
                <button
                  type="button"
                  onClick={() => {
                    unlockTimerAudio();
                    setSoundEnabled(s => {
                      const next = !s;
                      if (!next) stopChimes();
                      return next;
                    });
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-medium text-text-muted hover:bg-surface hover:text-text"
                  title={soundEnabled ? 'Mute chime' : 'Enable chime'}
                >
                  {soundEnabled ? (
                    <>
                      <Volume2 className="h-3.5 w-3.5 text-primary" />
                      Chime On
                    </>
                  ) : (
                    <>
                      <VolumeX className="h-3.5 w-3.5" />
                      Chime Off
                    </>
                  )}
                </button>
              </div>

              <div className="mt-2 font-mono text-4xl font-bold tabular-nums tracking-tight text-text sm:text-5xl">
                {formatCountdown(timerSecondsLeft)}
              </div>

              <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-border/60">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-500',
                    timerFinished ? 'bg-emerald-500' : 'bg-primary',
                  )}
                  style={{ width: `${timerFinished ? 100 : timerProgressPct}%` }}
                />
              </div>

              {timerFinished && (
                <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <Bell className="h-3.5 w-3.5" />
                  Time&apos;s up! Session complete.
                </p>
              )}
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-text-muted">Presets:</span>
              {TIMER_PRESETS.map(preset => {
                const active = timerDurationSeconds === preset.minutes * 60 + preset.seconds;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyTimerConfig(preset.minutes, preset.seconds, false)}
                    className={cn(
                      'rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors',
                      active
                        ? 'border-primary bg-primary/15 text-primary'
                        : 'border-border bg-bg text-text-muted hover:border-primary/40 hover:text-text',
                    )}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Custom Minutes / Seconds */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-medium text-text-muted">Minutes</span>
                <input
                  type="number"
                  min={0}
                  max={180}
                  value={customMinutes}
                  onChange={e =>
                    applyTimerConfig(Number(e.target.value) || 0, customSeconds, false)
                  }
                  className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-text-muted">Seconds</span>
                <input
                  type="number"
                  min={0}
                  max={59}
                  value={customSeconds}
                  onChange={e =>
                    applyTimerConfig(customMinutes, Number(e.target.value) || 0, false)
                  }
                  className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </label>
            </div>

            {/* Timer Action Controls */}
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant={timerRunning ? 'secondary' : 'primary'}
                size="sm"
                onClick={handleTimerToggle}
                leftIcon={
                  timerRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />
                }
              >
                {timerRunning ? 'Pause' : timerSecondsLeft === 0 ? 'Restart' : 'Start'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleTimerReset}
                leftIcon={<RotateCcw className="h-4 w-4" />}
              >
                Reset
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

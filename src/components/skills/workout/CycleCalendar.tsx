'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Edit3,
  Info,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { CycleData, CyclePhase } from '@/types';
import {
  CycleSummary,
  DEFAULT_CYCLE_LENGTH,
  DEFAULT_PERIOD_DURATION,
  MAX_CYCLE_LENGTH,
  MAX_PERIOD_DURATION,
  MIN_CYCLE_LENGTH,
  MIN_PERIOD_DURATION,
  clampCycleLength,
  clampPeriodDuration,
  computeCycleSummary,
  formatCycleDisplayDate,
  getCalendarMonthGrid,
  getTodayYmd,
  normalizePastStarts,
  parseLocalDate,
  readStoredCycleData,
  writeStoredCycleData,
} from '@/lib/cycleUtils';
import { useToastContext } from '@/components/ui/Toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

export interface CycleCalendarProps {
  userId?: string;
  onPhaseChange?: (info: { phase: CyclePhase | null; summary: CycleSummary | null }) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const PHASE_LABELS: Record<CyclePhase, { label: string; variant: 'danger' | 'warning' | 'success' | 'primary' }> = {
  period: { label: 'Period Phase', variant: 'danger' },
  'cramp-prep': { label: '2-Day Cramp-Prep Window', variant: 'warning' },
  ovulation: { label: 'Estimated Ovulation Window', variant: 'success' },
  follicular: { label: 'Follicular Phase', variant: 'primary' },
  luteal: { label: 'Luteal Phase', variant: 'primary' },
};

export function CycleCalendar({ userId, onPhaseChange }: CycleCalendarProps) {
  const { addToast } = useToastContext();
  const todayYmd = getTodayYmd();

  const [cycleData, setCycleData] = useState<CycleData | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState(false);

  // Onboarding / Edit form fields
  const [formStart, setFormStart] = useState<string>(todayYmd);
  const [formCycleLength, setFormCycleLength] = useState<number>(DEFAULT_CYCLE_LENGTH);
  const [formPeriodDuration, setFormPeriodDuration] = useState<number>(DEFAULT_PERIOD_DURATION);

  // Month view navigation (year & 0-indexed month)
  const initialDate = parseLocalDate(todayYmd);
  const [viewYear, setViewYear] = useState<number>(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(initialDate.getMonth());

  // Clicked date confirmation state
  const [pendingClickedYmd, setPendingClickedYmd] = useState<string | null>(null);

  // Load persisted cycle data scoped to userId (or 'guest' in Demo Mode)
  useEffect(() => {
    const stored = readStoredCycleData(userId);
    setCycleData(stored);
    if (stored) {
      setFormStart(stored.lastPeriodStart);
      setFormCycleLength(clampCycleLength(stored.cycleLength));
      setFormPeriodDuration(clampPeriodDuration(stored.periodDuration));
      setEditing(false);
    } else {
      setFormStart(todayYmd);
      setFormCycleLength(DEFAULT_CYCLE_LENGTH);
      setFormPeriodDuration(DEFAULT_PERIOD_DURATION);
    }
    setLoaded(true);
  }, [userId, todayYmd]);

  const summary = useMemo<CycleSummary | null>(() => {
    if (!cycleData) return null;
    return computeCycleSummary(cycleData, todayYmd);
  }, [cycleData, todayYmd]);

  useEffect(() => {
    onPhaseChange?.({
      phase: summary?.currentPhase ?? null,
      summary,
    });
  }, [summary, onPhaseChange]);

  const saveAndPersist = (next: CycleData | null) => {
    setCycleData(next);
    writeStoredCycleData(userId, next);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formStart) return;
    const cleanCycleLength = clampCycleLength(formCycleLength);
    const cleanPeriodDuration = clampPeriodDuration(formPeriodDuration);

    const existingPast = cycleData?.pastStarts ?? [];
    const mergedStarts = Array.from(new Set([...existingPast, formStart])).sort();
    const latestStart = mergedStarts[mergedStarts.length - 1] ?? formStart;

    const nextData: CycleData = {
      lastPeriodStart: latestStart,
      cycleLength: cleanCycleLength,
      periodDuration: cleanPeriodDuration,
      pastStarts: mergedStarts,
    };

    saveAndPersist(nextData);
    setEditing(false);
    setPendingClickedYmd(null);

    const d = parseLocalDate(latestStart);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    addToast('success', 'Cycle calendar updated', 'Predictions and cramp-prep windows updated locally.');
  };

  const handleLogDateAsDay1 = (ymd: string) => {
    const existingStarts = cycleData ? normalizePastStarts(cycleData) : [];
    const merged = Array.from(new Set([...existingStarts, ymd])).sort();
    const latest = merged[merged.length - 1] ?? ymd;

    const nextData: CycleData = {
      lastPeriodStart: latest,
      cycleLength: cycleData ? clampCycleLength(cycleData.cycleLength) : DEFAULT_CYCLE_LENGTH,
      periodDuration: cycleData ? clampPeriodDuration(cycleData.periodDuration) : DEFAULT_PERIOD_DURATION,
      pastStarts: merged,
    };

    saveAndPersist(nextData);
    setFormStart(latest);
    setPendingClickedYmd(null);
    addToast('success', 'Logged Day 1', `Recorded ${formatCycleDisplayDate(ymd)} as a cycle start.`);
  };

  const handleRemoveLoggedStart = (ymd: string) => {
    if (!cycleData) return;
    const remaining = normalizePastStarts(cycleData).filter(d => d !== ymd);
    if (remaining.length === 0) {
      saveAndPersist(null);
      setPendingClickedYmd(null);
      addToast('info', 'Cycle data cleared');
      return;
    }
    const latest = remaining[remaining.length - 1];
    const nextData: CycleData = {
      ...cycleData,
      lastPeriodStart: latest,
      pastStarts: remaining,
    };
    saveAndPersist(nextData);
    setFormStart(latest);
    setPendingClickedYmd(null);
    addToast('info', 'Removed start date', `Removed ${formatCycleDisplayDate(ymd)} from logged starts.`);
  };

  const handleClearData = () => {
    saveAndPersist(null);
    setEditing(false);
    setPendingClickedYmd(null);
    setFormStart(todayYmd);
    setFormCycleLength(DEFAULT_CYCLE_LENGTH);
    setFormPeriodDuration(DEFAULT_PERIOD_DURATION);
    addToast('info', 'Cycle data cleared', 'Your local cycle calendar history has been removed.');
  };

  const navigateMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const jumpToToday = () => {
    const now = parseLocalDate(todayYmd);
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
  };

  const monthLabel = useMemo(
    () =>
      new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(
        new Date(viewYear, viewMonth, 1),
      ),
    [viewYear, viewMonth],
  );

  const monthCells = useMemo(
    () => getCalendarMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth],
  );

  const loggedStartsSet = useMemo(
    () => new Set(cycleData ? normalizePastStarts(cycleData) : []),
    [cycleData],
  );

  if (!loaded) {
    return null;
  }

  // Onboarding or Edit Questionnaire View
  if (!cycleData || editing) {
    return (
      <Card className="border-rose-500/25 bg-gradient-to-br from-surface via-surface to-rose-500/5">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="danger" size="sm">
              <CalendarIcon className="h-3 w-3" />
              Cycle Detecting Calendar
            </Badge>
            {cycleData && (
              <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            )}
          </div>
          <CardTitle className="mt-1 text-lg sm:text-xl">
            {cycleData ? 'Update Your Cycle Details' : 'Set Up Your Cycle & Cramp-Prep Calendar'}
          </CardTitle>
          <CardDescription>
            Track your cycle locally in your browser to preview upcoming periods, ovulation, and
            your 2-day pre-menstrual cramp-relief window.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSaveForm} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label className="space-y-1.5 text-xs">
                <span className="font-semibold text-text">Last Period Start Date</span>
                <input
                  type="date"
                  required
                  value={formStart}
                  onChange={e => setFormStart(e.target.value)}
                  className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </label>

              <label className="space-y-1.5 text-xs">
                <span className="font-semibold text-text">
                  Average Cycle Length ({MIN_CYCLE_LENGTH}–{MAX_CYCLE_LENGTH} days)
                </span>
                <input
                  type="number"
                  min={MIN_CYCLE_LENGTH}
                  max={MAX_CYCLE_LENGTH}
                  required
                  value={formCycleLength}
                  onChange={e => setFormCycleLength(Number(e.target.value) || DEFAULT_CYCLE_LENGTH)}
                  className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </label>

              <label className="space-y-1.5 text-xs">
                <span className="font-semibold text-text">
                  Period Duration ({MIN_PERIOD_DURATION}–{MAX_PERIOD_DURATION} days)
                </span>
                <input
                  type="number"
                  min={MIN_PERIOD_DURATION}
                  max={MAX_PERIOD_DURATION}
                  required
                  value={formPeriodDuration}
                  onChange={e =>
                    setFormPeriodDuration(Number(e.target.value) || DEFAULT_PERIOD_DURATION)
                  }
                  className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="flex items-center gap-1.5 text-[11px] text-text-muted">
                <Info className="h-3.5 w-3.5 shrink-0" />
                Saved privately on this device. Predictions are estimates only.
              </p>
              <Button type="submit" variant="primary" size="sm" leftIcon={<Check className="h-4 w-4" />}>
                {cycleData ? 'Save Changes' : 'Generate Cycle Calendar'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    );
  }

  const phaseMeta = summary ? PHASE_LABELS[summary.currentPhase] : null;

  return (
    <Card className="border-rose-500/25 bg-gradient-to-br from-surface via-surface to-rose-500/5">
      <CardHeader>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="danger" size="sm">
                <CalendarIcon className="h-3 w-3" />
                Cycle Detecting Calendar
              </Badge>
              {summary && phaseMeta && (
                <Badge variant={phaseMeta.variant} size="sm">
                  {phaseMeta.label} · Day {summary.currentCycleDay}
                </Badge>
              )}
              {summary && (
                <Badge variant="outline" size="sm">
                  {summary.averageCycleLength}-day cycle
                  {summary.isAutoAveraged ? ' (auto-averaged)' : ''}
                </Badge>
              )}
            </div>

            {summary && (
              <CardTitle className="text-base sm:text-lg">
                {summary.currentPhase === 'period' ? (
                  <>
                    Currently in Period Window · Next cycle expected on{' '}
                    <span className="text-rose-600 dark:text-rose-400">
                      {formatCycleDisplayDate(summary.nextPeriodStart)}
                    </span>{' '}
                    (in {summary.daysUntilNextPeriod} day{summary.daysUntilNextPeriod === 1 ? '' : 's'})
                  </>
                ) : summary.daysUntilNextPeriod === 0 ? (
                  <>
                    Next cycle expected{' '}
                    <span className="text-rose-600 dark:text-rose-400">today</span> (
                    {formatCycleDisplayDate(summary.nextPeriodStart)})
                  </>
                ) : (
                  <>
                    Next cycle expected on{' '}
                    <span className="text-rose-600 dark:text-rose-400">
                      {formatCycleDisplayDate(summary.nextPeriodStart)}
                    </span>{' '}
                    (in {summary.daysUntilNextPeriod} day{summary.daysUntilNextPeriod === 1 ? '' : 's'})
                  </>
                )}
              </CardTitle>
            )}
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={() => handleLogDateAsDay1(todayYmd)}
              leftIcon={<Droplets className="h-3.5 w-3.5" />}
            >
              Log Today as Day 1
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditing(true)}
              leftIcon={<Edit3 className="h-3.5 w-3.5" />}
            >
              Update Cycle Info
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearData}
              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
            >
              Clear Cycle Data
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Calendar + Cycle Insights Grid */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Monthly Grid */}
          <div className="rounded-2xl border border-border bg-surface p-4 lg:col-span-8">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-text sm:text-base">{monthLabel}</h3>
              <div className="flex items-center gap-1.5">
                <Button variant="ghost" size="sm" onClick={jumpToToday}>
                  Today
                </Button>
                <button
                  type="button"
                  onClick={() => navigateMonth(-1)}
                  aria-label="Previous month"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-bg text-text hover:border-primary/50"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigateMonth(1)}
                  aria-label="Next month"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-bg text-text hover:border-primary/50"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Weekday Header */}
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wider text-text-muted">
              {WEEKDAYS.map(day => (
                <div key={day} className="py-1">
                  {day}
                </div>
              ))}
            </div>

            {/* 42-Day Month Grid */}
            <div className="mt-1 grid grid-cols-7 gap-1">
              {monthCells.map(cell => {
                const status = summary?.dayStatusMap[cell.ymd];
                const isToday = cell.ymd === todayYmd;
                const isLoggedStart = loggedStartsSet.has(cell.ymd);
                const isSelectedForAction = pendingClickedYmd === cell.ymd;

                return (
                  <button
                    key={cell.ymd}
                    type="button"
                    onClick={() =>
                      setPendingClickedYmd(prev => (prev === cell.ymd ? null : cell.ymd))
                    }
                    title={`Click to log ${formatCycleDisplayDate(cell.ymd)} as Day 1`}
                    className={cn(
                      'relative flex h-10 flex-col items-center justify-center rounded-xl border text-xs font-medium transition-all sm:h-11',
                      !cell.inCurrentMonth && 'opacity-40',
                      status === 'period' &&
                        'border-rose-500/45 bg-rose-500/15 text-rose-700 dark:text-rose-300 font-semibold',
                      status === 'cramp-prep' &&
                        'border-amber-500/45 bg-amber-500/15 text-amber-800 dark:text-amber-300 font-semibold',
                      status === 'ovulation' &&
                        'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold',
                      !status &&
                        'border-transparent bg-bg/60 text-text hover:border-primary/40 hover:bg-bg',
                      isToday && 'ring-2 ring-primary ring-offset-1 ring-offset-surface',
                      isSelectedForAction && 'ring-2 ring-rose-500',
                    )}
                  >
                    <span>{cell.dayNumber}</span>
                    {isLoggedStart && (
                      <span
                        aria-label="Logged start date"
                        className="mt-0.5 h-1.5 w-1.5 rounded-full bg-rose-600 dark:bg-rose-400"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Click-a-Date Inline Prompt */}
            {pendingClickedYmd && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/5 px-3 py-2.5 text-xs">
                <span className="font-medium text-text">
                  {loggedStartsSet.has(pendingClickedYmd)
                    ? `${formatCycleDisplayDate(pendingClickedYmd)} is logged as a cycle start.`
                    : `Log ${formatCycleDisplayDate(pendingClickedYmd)} as Day 1 of a period?`}
                </span>
                <div className="flex items-center gap-2">
                  {loggedStartsSet.has(pendingClickedYmd) ? (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleRemoveLoggedStart(pendingClickedYmd)}
                    >
                      Remove Start Date
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleLogDateAsDay1(pendingClickedYmd)}
                    >
                      Log as Day 1
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setPendingClickedYmd(null)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Legend & 3-Cycle Projections */}
          <div className="space-y-3 lg:col-span-4">
            <div className="rounded-2xl border border-border bg-surface p-4 space-y-2.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                Calendar Legend
              </h4>
              <div className="space-y-2 text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="h-3.5 w-3.5 rounded-md border border-rose-500/50 bg-rose-500/20" />
                  <span className="text-text font-medium">Period Days</span>
                  <span className="ml-auto text-text-muted">{summary?.periodDuration ?? 5}d</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="h-3.5 w-3.5 rounded-md border border-amber-500/50 bg-amber-500/20" />
                  <span className="text-text font-medium">Cramp-Prep Window</span>
                  <span className="ml-auto text-text-muted">2d prior</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="h-3.5 w-3.5 rounded-md border border-emerald-500/50 bg-emerald-500/20" />
                  <span className="text-text font-medium">Estimated Ovulation</span>
                  <span className="ml-auto text-text-muted">Days -16..-12</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="flex h-3.5 w-3.5 items-center justify-center rounded-md border border-border bg-bg">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />
                  </span>
                  <span className="text-text font-medium">Logged Day 1</span>
                  <span className="ml-auto text-text-muted">Click date</span>
                </div>
              </div>
            </div>

            {summary && (
              <div className="rounded-2xl border border-border bg-surface p-4 space-y-2.5">
                <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-muted">
                  <Sparkles className="h-3.5 w-3.5 text-rose-500" />
                  Next 3 Cycle Projections
                </h4>
                <div className="space-y-2">
                  {summary.projectedCycles.map(win => (
                    <div
                      key={win.cycleIndex}
                      className="rounded-xl border border-border/80 bg-bg px-3 py-2 text-xs"
                    >
                      <div className="flex items-center justify-between font-semibold text-text">
                        <span>Cycle {win.cycleIndex}</span>
                        <span className="text-rose-600 dark:text-rose-400">
                          {formatCycleDisplayDate(win.periodStart)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-text-muted">
                        Prep: {formatCycleDisplayDate(win.crampPrepStart)} –{' '}
                        {formatCycleDisplayDate(win.crampPrepEnd)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <p className="px-1 text-[11px] leading-relaxed text-text-muted">
              Note: Cycle projections are personal estimates based on your logged dates and are not
              intended as medical or contraceptive advice.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

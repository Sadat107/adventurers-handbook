import { CycleData, CyclePhase } from '@/types';

export const DEFAULT_CYCLE_LENGTH = 28;
export const DEFAULT_PERIOD_DURATION = 5;
export const MIN_CYCLE_LENGTH = 21;
export const MAX_CYCLE_LENGTH = 40;
export const MIN_PERIOD_DURATION = 3;
export const MAX_PERIOD_DURATION = 7;

export interface CycleWindow {
  cycleIndex: number; // 0 = logged/most recent, 1..3 = next 3 projected cycles
  periodStart: string;
  periodEnd: string;
  crampPrepStart: string;
  crampPrepEnd: string;
  ovulationStart: string;
  ovulationEnd: string;
}

export interface CycleSummary {
  effectiveLastStart: string;
  averageCycleLength: number;
  isAutoAveraged: boolean;
  periodDuration: number;
  nextPeriodStart: string;
  nextPeriodEnd: string;
  crampPrepStart: string;
  crampPrepEnd: string;
  ovulationStart: string;
  ovulationEnd: string;
  currentCycleDay: number;
  daysUntilNextPeriod: number;
  currentPhase: CyclePhase;
  projectedCycles: CycleWindow[];
  dayStatusMap: Record<string, 'period' | 'cramp-prep' | 'ovulation'>;
}

/**
 * Parse YYYY-MM-DD into a local Date at midnight (avoids UTC off-by-one shifts).
 */
export function parseLocalDate(ymd: string): Date {
  const parts = ymd.split('-').map(Number);
  if (parts.length !== 3 || parts.some(n => Number.isNaN(n))) {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }
  const [year, month, day] = parts;
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

/**
 * Format a local Date into YYYY-MM-DD.
 */
export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayYmd(): string {
  return formatLocalDate(new Date());
}

export function addDays(ymd: string, days: number): string {
  const d = parseLocalDate(ymd);
  d.setDate(d.getDate() + days);
  return formatLocalDate(d);
}

/**
 * Difference in whole calendar days (toYmd - fromYmd), DST-safe via noon UTC normalization.
 */
export function diffDays(fromYmd: string, toYmd: string): number {
  const a = parseLocalDate(fromYmd);
  const b = parseLocalDate(toYmd);
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / 86_400_000);
}

export function formatCycleDisplayDate(ymd: string): string {
  const d = parseLocalDate(ymd);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(d);
}

export function clampCycleLength(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_CYCLE_LENGTH;
  return Math.max(MIN_CYCLE_LENGTH, Math.min(MAX_CYCLE_LENGTH, Math.round(value)));
}

export function clampPeriodDuration(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_PERIOD_DURATION;
  return Math.max(MIN_PERIOD_DURATION, Math.min(MAX_PERIOD_DURATION, Math.round(value)));
}

/**
 * Compute normalized, sorted unique past start dates.
 */
export function normalizePastStarts(data: CycleData): string[] {
  const raw = [...(data.pastStarts ?? []), data.lastPeriodStart].filter(
    s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s),
  );
  return Array.from(new Set(raw)).sort();
}

/**
 * Compute average cycle length from pastStarts when 2+ valid starts exist;
 * otherwise fall back to data.cycleLength (default 28).
 */
export function computeAverageCycleLength(data: CycleData): {
  averageCycleLength: number;
  isAutoAveraged: boolean;
} {
  const sorted = normalizePastStarts(data);
  if (sorted.length < 2) {
    return {
      averageCycleLength: clampCycleLength(data.cycleLength || DEFAULT_CYCLE_LENGTH),
      isAutoAveraged: false,
    };
  }

  const intervals: number[] = [];
  for (let i = 1; i < sorted.length; i++) {
    const gap = diffDays(sorted[i - 1], sorted[i]);
    if (gap >= 15 && gap <= 60) {
      intervals.push(gap);
    }
  }

  if (intervals.length === 0) {
    return {
      averageCycleLength: clampCycleLength(data.cycleLength || DEFAULT_CYCLE_LENGTH),
      isAutoAveraged: false,
    };
  }

  const avg = intervals.reduce((sum, v) => sum + v, 0) / intervals.length;
  return {
    averageCycleLength: clampCycleLength(avg),
    isAutoAveraged: true,
  };
}

function markDateRange(
  map: Record<string, 'period' | 'cramp-prep' | 'ovulation'>,
  startYmd: string,
  endYmd: string,
  kind: 'period' | 'cramp-prep' | 'ovulation',
  overwritePeriod = false,
) {
  const span = diffDays(startYmd, endYmd);
  for (let i = 0; i <= span; i++) {
    const key = addDays(startYmd, i);
    if (!map[key] || overwritePeriod || kind === 'period') {
      map[key] = kind;
    }
  }
}

export function computeCycleSummary(
  data: CycleData,
  referenceYmd: string = getTodayYmd(),
): CycleSummary {
  const sortedStarts = normalizePastStarts(data);
  const effectiveLastStart =
    sortedStarts[sortedStarts.length - 1] ?? data.lastPeriodStart ?? referenceYmd;

  const { averageCycleLength, isAutoAveraged } = computeAverageCycleLength(data);
  const periodDuration = clampPeriodDuration(data.periodDuration || DEFAULT_PERIOD_DURATION);

  // Determine the upcoming predicted start relative to referenceYmd
  let nextPeriodStart = addDays(effectiveLastStart, averageCycleLength);
  let safety = 0;
  while (diffDays(referenceYmd, nextPeriodStart) < 0 && safety < 24) {
    nextPeriodStart = addDays(nextPeriodStart, averageCycleLength);
    safety++;
  }

  const nextPeriodEnd = addDays(nextPeriodStart, periodDuration - 1);
  const crampPrepStart = addDays(nextPeriodStart, -2);
  const crampPrepEnd = addDays(nextPeriodStart, -1);
  const ovulationStart = addDays(nextPeriodStart, -16);
  const ovulationEnd = addDays(nextPeriodStart, -12);

  // Build logged/past cycle windows + next 3 projected cycles
  const projectedCycles: CycleWindow[] = [];
  const dayStatusMap: Record<string, 'period' | 'cramp-prep' | 'ovulation'> = {};

  // Mark any logged historical period starts
  for (const start of sortedStarts) {
    markDateRange(dayStatusMap, start, addDays(start, periodDuration - 1), 'period', true);
  }

  // Current cycle's ovulation & prep leading up to nextPeriodStart, plus next 3 cycles
  for (let offset = 0; offset < 3; offset++) {
    const start = addDays(nextPeriodStart, offset * averageCycleLength);
    const end = addDays(start, periodDuration - 1);
    const prepStart = addDays(start, -2);
    const prepEnd = addDays(start, -1);
    const ovStart = addDays(start, -16);
    const ovEnd = addDays(start, -12);

    projectedCycles.push({
      cycleIndex: offset + 1,
      periodStart: start,
      periodEnd: end,
      crampPrepStart: prepStart,
      crampPrepEnd: prepEnd,
      ovulationStart: ovStart,
      ovulationEnd: ovEnd,
    });

    markDateRange(dayStatusMap, ovStart, ovEnd, 'ovulation');
    markDateRange(dayStatusMap, prepStart, prepEnd, 'cramp-prep');
    markDateRange(dayStatusMap, start, end, 'period', true);
  }

  const rawCycleDay = diffDays(effectiveLastStart, referenceYmd) + 1;
  const currentCycleDay = rawCycleDay >= 1 ? rawCycleDay : 1;
  const daysUntilNextPeriod = Math.max(0, diffDays(referenceYmd, nextPeriodStart));

  const todayStatus = dayStatusMap[referenceYmd];
  let currentPhase: CyclePhase;
  if (todayStatus === 'period') {
    currentPhase = 'period';
  } else if (todayStatus === 'cramp-prep') {
    currentPhase = 'cramp-prep';
  } else if (todayStatus === 'ovulation') {
    currentPhase = 'ovulation';
  } else if (currentCycleDay <= Math.max(10, averageCycleLength - 14)) {
    currentPhase = 'follicular';
  } else {
    currentPhase = 'luteal';
  }

  return {
    effectiveLastStart,
    averageCycleLength,
    isAutoAveraged,
    periodDuration,
    nextPeriodStart,
    nextPeriodEnd,
    crampPrepStart,
    crampPrepEnd,
    ovulationStart,
    ovulationEnd,
    currentCycleDay,
    daysUntilNextPeriod,
    currentPhase,
    projectedCycles,
    dayStatusMap,
  };
}

export function getCycleStorageKey(userId?: string): string {
  return `handbook-cycle-data-${userId ?? 'guest'}`;
}

export function readStoredCycleData(userId?: string): CycleData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(getCycleStorageKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CycleData;
    if (!parsed || typeof parsed.lastPeriodStart !== 'string') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeStoredCycleData(userId: string | undefined, data: CycleData | null): void {
  if (typeof window === 'undefined') return;
  try {
    const key = getCycleStorageKey(userId);
    if (data === null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(data));
    }
    window.dispatchEvent(new CustomEvent('handbook-cycle-sync', { detail: data }));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Return 42 cells (6 weeks x 7 days, Sunday-Saturday) for the given year and 0-indexed month.
 */
export function getCalendarMonthGrid(year: number, monthIndex: number): {
  ymd: string;
  dayNumber: number;
  inCurrentMonth: boolean;
}[] {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startWeekday = firstOfMonth.getDay(); // 0=Sun..6=Sat
  const gridStart = new Date(year, monthIndex, 1 - startWeekday);

  const cells: { ymd: string; dayNumber: number; inCurrentMonth: boolean }[] = [];
  for (let i = 0; i < 42; i++) {
    const cellDate = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
    cells.push({
      ymd: formatLocalDate(cellDate),
      dayNumber: cellDate.getDate(),
      inCurrentMonth: cellDate.getMonth() === monthIndex && cellDate.getFullYear() === year,
    });
  }
  return cells;
}

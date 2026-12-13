'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Calculator,
  CheckCircle2,
  Circle,
  Clock,
  Dumbbell,
  Flame,
  Gauge,
  Heart,
  Mountain,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
  Timer,
  UserCheck,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { playTripleChime, stopChimes, unlockTimerAudio } from '@/lib/timerAudio';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ProgressTracker } from '@/components/skills/ProgressTracker';
import { RelatedCommunityPosts } from '@/components/skills/RelatedCommunityPosts';
import { useAuth } from '@/lib/hooks/useAuth';
import { getSkill } from '@/config/skills';
import {
  CRAMP_RELIEF_POSES,
  FEMALE_WORKOUT_ROUTINES,
  HR_CALCULATOR_PRESETS,
  HR_ZONE_SPECS,
  HeartRateZoneId,
  HrCalculatorTimerPreset,
  MALE_WORKOUT_ROUTINES,
  MOUNTAIN_WORKOUT_ROUTINES,
  TIMER_PRESETS,
  VO2MAX_WORKOUT_ROUTINES,
  WorkoutRoutine,
  WorkoutTrackId,
  WorkoutViewMode,
  calculateHeartRateZoneBpm,
} from '@/config/curriculum/workout';
import { CyclePhase } from '@/types';
import {
  CycleSummary,
  computeCycleSummary,
  formatCycleDisplayDate,
  readStoredCycleData,
} from '@/lib/cycleUtils';
import { CycleCalendar } from '@/components/skills/workout/CycleCalendar';
import { cn, formatGenderLabel, normalizeGender } from '@/lib/utils';

type TimerMode = 'rest' | 'interval';
type IntervalPhase = 'work' | 'rest';
type PaceInputMode = 'vmax-kmh' | 'pace-1km' | 'dist-5min';

function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function parseVmaxKmh(mode: PaceInputMode, raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (mode === 'vmax-kmh') {
    const val = Number(trimmed);
    return Number.isFinite(val) && val >= 4 && val <= 35 ? val : null;
  }

  if (mode === 'dist-5min') {
    const meters = Number(trimmed);
    if (!Number.isFinite(meters) || meters < 300 || meters > 2500) return null;
    return (meters / 1000) * 12;
  }

  // pace-1km: supports "mm:ss" or decimal minutes (e.g. "4.5")
  if (trimmed.includes(':')) {
    const [mStr, sStr] = trimmed.split(':');
    const mins = Number(mStr);
    const secs = Number(sStr);
    if (
      !Number.isFinite(mins) ||
      !Number.isFinite(secs) ||
      mins < 1 ||
      secs < 0 ||
      secs >= 60
    ) {
      return null;
    }
    const totalSeconds = mins * 60 + secs;
    if (totalSeconds < 100 || totalSeconds > 900) return null;
    return 3600 / totalSeconds;
  }

  const decimalMinutes = Number(trimmed);
  if (!Number.isFinite(decimalMinutes) || decimalMinutes < 1.8 || decimalMinutes > 15) {
    return null;
  }
  return 60 / decimalMinutes;
}

function formatPacePerKm(kmh: number): string {
  const totalSec = Math.max(90, Math.round(3600 / kmh));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, '0')}/km`;
}

export function WorkoutBranch() {
  const { user } = useAuth();
  const skill = getSkill('workout');

  const userGender = normalizeGender(user?.gender);
  const canSeeMale = userGender === 'male' || userGender === 'prefer_not_to_say';
  const canSeeFemale = userGender === 'female' || userGender === 'prefer_not_to_say';
  const canSeeMenstrual = canSeeFemale;

  const detectedTrack: 'male' | 'female' | 'both' =
    userGender === 'male' ? 'male' : userGender === 'female' ? 'female' : 'both';

  const [viewMode, setViewMode] = useState<WorkoutViewMode>('auto');

  useEffect(() => {
    if (userGender === 'male' && (viewMode === 'female' || viewMode === 'cramp-relief')) {
      setViewMode('auto');
    } else if (userGender === 'female' && viewMode === 'male') {
      setViewMode('auto');
    }
  }, [userGender, viewMode]);

  const activeView: WorkoutViewMode | 'both' =
    viewMode === 'auto' ? detectedTrack : viewMode;

  const availableViewOptions = useMemo<{ id: WorkoutViewMode; label: string }[]>(() => {
    if (userGender === 'male') {
      return [
        { id: 'auto', label: 'Male Track' },
        { id: 'mountain', label: 'Mountain & Altitude' },
        { id: 'vo2max', label: 'VO2 Max & Vmax' },
      ];
    }
    if (userGender === 'female') {
      return [
        { id: 'auto', label: 'Female Track' },
        { id: 'mountain', label: 'Mountain & Altitude' },
        { id: 'vo2max', label: 'VO2 Max & Vmax' },
        { id: 'cramp-relief', label: 'Cramp Relief' },
      ];
    }
    return [
      { id: 'auto', label: 'All (Male & Female)' },
      { id: 'male', label: 'Male Track' },
      { id: 'female', label: 'Female Track' },
      { id: 'mountain', label: 'Mountain & Altitude' },
      { id: 'vo2max', label: 'VO2 Max & Vmax' },
      { id: 'cramp-relief', label: 'Cramp Relief' },
    ];
  }, [userGender]);

  const [cyclePhase, setCyclePhase] = useState<CyclePhase | null>(null);
  const [cycleSummary, setCycleSummary] = useState<CycleSummary | null>(null);

  useEffect(() => {
    if (!canSeeMenstrual) {
      setCycleSummary(null);
      setCyclePhase(null);
      return;
    }
    const syncStoredCycle = () => {
      const stored = readStoredCycleData(user?.id);
      if (stored) {
        const nextSummary = computeCycleSummary(stored);
        setCycleSummary(nextSummary);
        setCyclePhase(nextSummary.currentPhase);
      } else {
        setCycleSummary(null);
        setCyclePhase(null);
      }
    };

    syncStoredCycle();
    window.addEventListener('handbook-cycle-sync', syncStoredCycle);
    return () => window.removeEventListener('handbook-cycle-sync', syncStoredCycle);
  }, [user?.id, canSeeMenstrual]);

  const handleCyclePhaseChange = useCallback(
    (info: { phase: CyclePhase | null; summary: CycleSummary | null }) => {
      setCyclePhase(info.phase);
      setCycleSummary(info.summary);
    },
    [],
  );

  const isComfortWindow = canSeeMenstrual && (cyclePhase === 'period' || cyclePhase === 'cramp-prep');

  const routines = useMemo<WorkoutRoutine[]>(() => {
    if (activeView === 'both') return [...MALE_WORKOUT_ROUTINES, ...FEMALE_WORKOUT_ROUTINES];
    if (activeView === 'female' && canSeeFemale) return FEMALE_WORKOUT_ROUTINES;
    if (activeView === 'male' && canSeeMale) return MALE_WORKOUT_ROUTINES;
    if (activeView === 'mountain') return MOUNTAIN_WORKOUT_ROUTINES;
    if (activeView === 'vo2max') return VO2MAX_WORKOUT_ROUTINES;
    return [];
  }, [activeView, canSeeFemale, canSeeMale]);

  const visibleSkillModules = useMemo(() => {
    const mods = skill?.modules ?? [];
    if (!canSeeMenstrual) {
      return mods.filter(m => m.id !== 'cramp-relief');
    }
    return mods;
  }, [skill?.modules, canSeeMenstrual]);

  const [selectedRoutineId, setSelectedRoutineId] = useState<string>(MALE_WORKOUT_ROUTINES[0].id);

  // Sync selected routine whenever the active track changes
  useEffect(() => {
    if (routines.length > 0 && !routines.some(r => r.id === selectedRoutineId)) {
      setSelectedRoutineId(routines[0].id);
    }
  }, [routines, selectedRoutineId]);

  const activeRoutine = useMemo(
    () => routines.find(r => r.id === selectedRoutineId) ?? routines[0] ?? null,
    [routines, selectedRoutineId],
  );

  // Persisted exercise checklists (localStorage per user)
  const checklistStorageKey = `handbook-workout-checklist-${user?.id ?? 'guest'}`;
  const [completedExercises, setCompletedExercises] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(checklistStorageKey);
      setCompletedExercises(raw ? (JSON.parse(raw) as Record<string, boolean>) : {});
    } catch {
      setCompletedExercises({});
    }
  }, [checklistStorageKey]);

  const toggleExercise = (exerciseId: string) => {
    setCompletedExercises(prev => {
      const next = { ...prev, [exerciseId]: !prev[exerciseId] };
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(checklistStorageKey, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
      }
      return next;
    });
  };

  const resetRoutineChecklist = (routine: WorkoutRoutine) => {
    setCompletedExercises(prev => {
      const next = { ...prev };
      for (const ex of routine.exercises) {
        delete next[ex.id];
      }
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(checklistStorageKey, JSON.stringify(next));
        } catch {
          // ignore
        }
      }
      return next;
    });
  };

  // ================= EXERCISE REST / INTERVAL TIMER =================
  const [timerMode, setTimerMode] = useState<TimerMode>('rest');
  const [restTargetSeconds, setRestTargetSeconds] = useState<number>(60);
  const [workSeconds, setWorkSeconds] = useState<number>(40);
  const [intervalRestSeconds, setIntervalRestSeconds] = useState<number>(20);
  const [totalRounds, setTotalRounds] = useState<number>(4);

  const [currentRound, setCurrentRound] = useState<number>(1);
  const [intervalPhase, setIntervalPhase] = useState<IntervalPhase>('work');
  const [secondsLeft, setSecondsLeft] = useState<number>(60);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [timerCompleted, setTimerCompleted] = useState<boolean>(false);
  const [timerLabel, setTimerLabel] = useState<string>('Standard Hypertrophy Rest');
  const [activeTimerZoneId, setActiveTimerZoneId] = useState<HeartRateZoneId | null>(null);
  const [chimeEnabled, setChimeEnabled] = useState<boolean>(true);
  const [timerHighlighted, setTimerHighlighted] = useState<boolean>(false);

  const timerCardRef = useRef<HTMLDivElement | null>(null);
  const highlightTimeoutRef = useRef<number | null>(null);
  const chimeEnabledRef = useRef<boolean>(true);
  const secondsLeftRef = useRef<number>(60);
  const currentRoundRef = useRef<number>(1);
  const intervalPhaseRef = useRef<IntervalPhase>('work');

  chimeEnabledRef.current = chimeEnabled;

  // ================= HEART-RATE ZONE & VMAX CALCULATOR =================
  const [ageInput, setAgeInput] = useState<string>('26');
  const [restingHrInput, setRestingHrInput] = useState<string>('60');
  const [useKarvonen, setUseKarvonen] = useState<boolean>(false);
  const [paceInputMode, setPaceInputMode] = useState<PaceInputMode>('vmax-kmh');
  const [paceInputValue, setPaceInputValue] = useState<string>('');

  const clampedAge = useMemo(() => {
    const parsed = Number(ageInput);
    if (!Number.isFinite(parsed) || ageInput.trim() === '') return 26;
    return Math.max(14, Math.min(85, Math.round(parsed)));
  }, [ageInput]);

  const clampedRestingHr = useMemo(() => {
    const parsed = Number(restingHrInput);
    if (!Number.isFinite(parsed) || restingHrInput.trim() === '') return 60;
    return Math.max(35, Math.min(120, Math.round(parsed)));
  }, [restingHrInput]);

  const estimatedHrMax = 220 - clampedAge;

  const calculatedZones = useMemo(
    () =>
      HR_ZONE_SPECS.map(spec => ({
        ...spec,
        ...calculateHeartRateZoneBpm(estimatedHrMax, clampedRestingHr, useKarvonen, spec),
      })),
    [estimatedHrMax, clampedRestingHr, useKarvonen],
  );

  const activeTimerZone = useMemo(
    () =>
      activeTimerZoneId
        ? calculatedZones.find(zone => zone.id === activeTimerZoneId) ?? null
        : null,
    [activeTimerZoneId, calculatedZones],
  );

  const estimatedVmaxKmh = useMemo(
    () => parseVmaxKmh(paceInputMode, paceInputValue),
    [paceInputMode, paceInputValue],
  );

  const currentPhaseDuration =
    timerMode === 'rest'
      ? restTargetSeconds
      : intervalPhase === 'work'
        ? workSeconds
        : intervalRestSeconds;

  const scrollToWorkoutTimer = useCallback(() => {
    if (highlightTimeoutRef.current !== null) {
      window.clearTimeout(highlightTimeoutRef.current);
    }
    setTimerHighlighted(true);
    highlightTimeoutRef.current = window.setTimeout(() => {
      setTimerHighlighted(false);
      highlightTimeoutRef.current = null;
    }, 1500);

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        timerCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
  }, []);

  useEffect(() => {
    return () => {
      stopChimes();
      if (highlightTimeoutRef.current !== null) {
        window.clearTimeout(highlightTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      const current = secondsLeftRef.current;
      if (current > 1) {
        const next = current - 1;
        secondsLeftRef.current = next;
        setSecondsLeft(next);
        return;
      }

      if (timerMode === 'rest') {
        secondsLeftRef.current = 0;
        setSecondsLeft(0);
        setTimerRunning(false);
        setTimerCompleted(true);
        if (chimeEnabledRef.current) {
          stopChimes();
          playTripleChime();
        }
        return;
      }

      // Interval mode transitions
      if (intervalPhaseRef.current === 'work') {
        if (currentRoundRef.current >= totalRounds) {
          secondsLeftRef.current = 0;
          setSecondsLeft(0);
          setTimerRunning(false);
          setTimerCompleted(true);
          if (chimeEnabledRef.current) {
            stopChimes();
            playTripleChime();
          }
          return;
        }
        intervalPhaseRef.current = 'rest';
        secondsLeftRef.current = intervalRestSeconds;
        setIntervalPhase('rest');
        setSecondsLeft(intervalRestSeconds);
        if (chimeEnabledRef.current) {
          stopChimes();
          playTripleChime();
        }
      } else {
        const nextRound = currentRoundRef.current + 1;
        currentRoundRef.current = nextRound;
        intervalPhaseRef.current = 'work';
        secondsLeftRef.current = workSeconds;
        setCurrentRound(nextRound);
        setIntervalPhase('work');
        setSecondsLeft(workSeconds);
        if (chimeEnabledRef.current) {
          stopChimes();
          playTripleChime();
        }
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerMode, totalRounds, intervalRestSeconds, workSeconds]);

  const startRestPreset = (seconds: number, label: string) => {
    unlockTimerAudio();
    stopChimes();
    setTimerMode('rest');
    setRestTargetSeconds(seconds);
    secondsLeftRef.current = seconds;
    setSecondsLeft(seconds);
    setTimerLabel(label);
    setActiveTimerZoneId(null);
    setTimerCompleted(false);
    setTimerRunning(true);
    scrollToWorkoutTimer();
  };

  const loadCalculatorPreset = (preset: HrCalculatorTimerPreset) => {
    unlockTimerAudio();
    stopChimes();
    setTimerLabel(preset.timerTitle);
    setActiveTimerZoneId(preset.zoneId);
    setTimerCompleted(false);
    if (preset.mode === 'interval') {
      setTimerMode('interval');
      setWorkSeconds(preset.workSeconds);
      setIntervalRestSeconds(preset.restSeconds);
      setTotalRounds(preset.rounds);
      currentRoundRef.current = 1;
      intervalPhaseRef.current = 'work';
      secondsLeftRef.current = preset.workSeconds;
      setCurrentRound(1);
      setIntervalPhase('work');
      setSecondsLeft(preset.workSeconds);
    } else {
      setTimerMode('rest');
      setRestTargetSeconds(preset.workSeconds);
      secondsLeftRef.current = preset.workSeconds;
      setSecondsLeft(preset.workSeconds);
    }
    setTimerRunning(true);
    scrollToWorkoutTimer();
  };

  const switchTimerMode = (mode: TimerMode) => {
    stopChimes();
    setTimerRunning(false);
    setTimerCompleted(false);
    setActiveTimerZoneId(null);
    setTimerMode(mode);
    if (mode === 'rest') {
      secondsLeftRef.current = restTargetSeconds;
      setSecondsLeft(restTargetSeconds);
      setTimerLabel('Rest Countdown');
    } else {
      currentRoundRef.current = 1;
      intervalPhaseRef.current = 'work';
      secondsLeftRef.current = workSeconds;
      setCurrentRound(1);
      setIntervalPhase('work');
      setSecondsLeft(workSeconds);
      setTimerLabel('Interval Work / Rest');
    }
  };

  const resetWorkoutTimer = () => {
    stopChimes();
    setTimerRunning(false);
    setTimerCompleted(false);
    if (timerMode === 'rest') {
      secondsLeftRef.current = restTargetSeconds;
      setSecondsLeft(restTargetSeconds);
    } else {
      currentRoundRef.current = 1;
      intervalPhaseRef.current = 'work';
      secondsLeftRef.current = workSeconds;
      setCurrentRound(1);
      setIntervalPhase('work');
      setSecondsLeft(workSeconds);
    }
  };

  const adjustCustomRest = (delta: number) => {
    stopChimes();
    const next = Math.max(10, Math.min(1800, restTargetSeconds + delta));
    setTimerRunning(false);
    setTimerCompleted(false);
    setActiveTimerZoneId(null);
    setTimerMode('rest');
    setRestTargetSeconds(next);
    secondsLeftRef.current = next;
    setSecondsLeft(next);
    setTimerLabel('Custom Rest');
  };

  const timerProgressPct =
    currentPhaseDuration > 0
      ? Math.max(0, Math.min(100, ((currentPhaseDuration - secondsLeft) / currentPhaseDuration) * 100))
      : 0;

  // ================= MENSTRUAL CRAMP RELIEF POSE & BREATHING TIMER =================
  const [poseIndex, setPoseIndex] = useState<number>(0);
  const currentPose = CRAMP_RELIEF_POSES[poseIndex];
  const [poseSecondsLeft, setPoseSecondsLeft] = useState<number>(CRAMP_RELIEF_POSES[0].durationSeconds);
  const [poseRunning, setPoseRunning] = useState<boolean>(false);
  const [poseDone, setPoseDone] = useState<boolean>(false);
  const [breathTick, setBreathTick] = useState<number>(0);

  const selectPose = (index: number) => {
    const bounded = Math.max(0, Math.min(CRAMP_RELIEF_POSES.length - 1, index));
    setPoseIndex(bounded);
    setPoseSecondsLeft(CRAMP_RELIEF_POSES[bounded].durationSeconds);
    setPoseRunning(false);
    setPoseDone(false);
    setBreathTick(0);
  };

  useEffect(() => {
    if (activeView !== 'cramp-relief' || !poseRunning) return;
    const id = window.setInterval(() => {
      setBreathTick(t => t + 1);
      setPoseSecondsLeft(prev => {
        if (prev > 1) return prev - 1;
        setPoseRunning(false);
        setPoseDone(true);
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeView, poseRunning]);

  const breathingCycle = useMemo(() => {
    const { inhaleSeconds, holdSeconds, exhaleSeconds } = currentPose.breathing;
    const total = Math.max(1, inhaleSeconds + holdSeconds + exhaleSeconds);
    const pos = breathTick % total;
    if (pos < inhaleSeconds) {
      return {
        phase: 'inhale' as const,
        label: 'Inhale gently',
        remaining: inhaleSeconds - pos,
        scaleClass: 'scale-110 bg-rose-500/20 border-rose-400/60',
      };
    }
    if (pos < inhaleSeconds + holdSeconds) {
      return {
        phase: 'hold' as const,
        label: 'Soft pause',
        remaining: inhaleSeconds + holdSeconds - pos,
        scaleClass: 'scale-105 bg-amber-500/20 border-amber-400/60',
      };
    }
    return {
      phase: 'exhale' as const,
      label: 'Exhale & soften',
      remaining: total - pos,
      scaleClass: 'scale-90 bg-primary/15 border-primary/50',
    };
  }, [breathTick, currentPose]);

  const poseProgressPct = Math.round(
    ((currentPose.durationSeconds - poseSecondsLeft) / currentPose.durationSeconds) * 100,
  );

  return (
    <div className="space-y-6">
        {/* Hero Header + Gender-Aware Discreet Track Switcher */}
        <Card className="overflow-hidden border-primary/20 bg-gradient-to-br from-surface via-surface to-primary/5">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="primary" size="md">
                  <Dumbbell className="h-3.5 w-3.5" />
                  {skill?.title ?? 'Workout Program'}
                </Badge>
                <Badge variant="outline" size="sm">
                  <UserCheck className="h-3 w-3" />
                  Profile: {formatGenderLabel(userGender)} ·{' '}
                  {activeView === 'cramp-relief'
                    ? 'Cramp Relief'
                    : activeView === 'mountain'
                      ? 'Mountain & Altitude'
                      : activeView === 'vo2max'
                        ? 'VO2 Max & Vmax'
                        : activeView === 'both'
                          ? 'Male & Female Tracks'
                          : activeView === 'female'
                            ? 'Female Track'
                            : 'Male Track'}
                </Badge>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
                Adaptive Training &amp; Recovery Studio
              </h1>
              <p className="max-w-2xl text-sm text-text-muted">
                {userGender === 'male'
                  ? 'Male strength splits, mountain conditioning, and VO2 Max / Vmax intervals tailored to your profile.'
                  : userGender === 'female'
                    ? 'Female strength & sculpting, mountain conditioning, VO2 Max, and menstrual cramp relief tailored to your profile.'
                    : 'All male & female strength splits, mountain conditioning, VO2 Max, and menstrual cramp relief routines.'}
              </p>
            </div>

            {/* Gender-Synced Program View Toggle */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium uppercase tracking-wider text-text-muted">
                Program View
              </span>
              <div
                role="tablist"
                aria-label="Workout program track selector"
                className="inline-flex flex-wrap rounded-xl border border-border bg-bg p-1 gap-1"
              >
                {availableViewOptions.map(option => {
                  const selected = viewMode === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setViewMode(option.id)}
                      className={cn(
                        'rounded-lg px-3 py-1.5 text-xs font-medium transition-all',
                        selected
                          ? option.id === 'cramp-relief'
                            ? 'bg-rose-600 text-white shadow-sm'
                            : 'bg-primary text-white shadow-sm'
                          : 'text-text-muted hover:text-text hover:bg-surface',
                      )}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>

        {/* Main Content Grid */}
        {canSeeMenstrual && activeView === 'cramp-relief' ? (
          /* ================= DEDICATED MENSTRUAL CRAMP RELIEF VIEW ================= */
          <div className="space-y-6">
            <CycleCalendar userId={user?.id} onPhaseChange={handleCyclePhaseChange} />

            {isComfortWindow && cycleSummary && (
              <div className="flex flex-col gap-3 rounded-2xl border border-rose-500/35 bg-rose-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/20 text-rose-600 dark:text-rose-400">
                    <Heart className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-text">
                      {cyclePhase === 'period'
                        ? `Cycle Day ${cycleSummary.currentCycleDay} · Gentle Relief Recommended`
                        : `2-Day Cramp-Prep Window · Next cycle ~${formatCycleDisplayDate(cycleSummary.nextPeriodStart)}`}
                    </p>
                    <p className="mt-0.5 text-xs text-text-muted">
                      Prioritize soothing hip-opening and lumbar-release poses today:{' '}
                      <span className="font-medium text-text">
                        Supported Child&apos;s Pose, Reclined Bound Angle, and Legs Up the Wall
                      </span>
                      , paired with slow 4-2-6 breathing.
                    </p>
                  </div>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => selectPose(0)}
                  className="shrink-0"
                >
                  Start Gentle Flow
                </Button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Pose List Sidebar */}
            <div className="space-y-4 lg:col-span-4">
              <Card className="border-rose-500/25 bg-rose-500/5">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Badge variant="danger" size="sm">
                      <Heart className="h-3 w-3" /> Gentle Restorative Flow
                    </Badge>
                    <span className="text-xs text-text-muted">6 Poses · ~12 min</span>
                  </div>
                  <CardTitle className="mt-1">Menstrual Cramp Relief</CardTitle>
                  <CardDescription>
                    Move softly without forcing depth. Pair with a warm herbal tea or heating pad whenever helpful.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {CRAMP_RELIEF_POSES.map((pose, idx) => {
                    const isCurrent = idx === poseIndex;
                    return (
                      <button
                        key={pose.id}
                        type="button"
                        onClick={() => selectPose(idx)}
                        className={cn(
                          'w-full rounded-xl border p-3 text-left transition-all',
                          isCurrent
                            ? 'border-rose-500/50 bg-surface shadow-sm'
                            : 'border-border/70 bg-surface/60 hover:border-rose-400/40 hover:bg-surface',
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-text">
                            {pose.order}. {pose.name}
                          </span>
                          <Badge variant={isCurrent ? 'danger' : 'outline'} size="sm">
                            {formatTimer(pose.durationSeconds)}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-xs italic text-text-muted">{pose.sanskritName}</p>
                      </button>
                    );
                  })}
                </CardContent>
              </Card>
            </div>

            {/* Active Pose Timer & Breathing Guide */}
            <div className="space-y-6 lg:col-span-8">
              <Card className="border-rose-500/20">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="danger" size="sm">
                          Pose {currentPose.order} of {CRAMP_RELIEF_POSES.length}
                        </Badge>
                        <Badge variant="outline" size="sm">
                          {currentPose.sanskritName}
                        </Badge>
                      </div>
                      <CardTitle className="mt-2 text-xl sm:text-2xl">{currentPose.name}</CardTitle>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={poseIndex === 0}
                        onClick={() => selectPose(poseIndex - 1)}
                        leftIcon={<SkipBack className="h-3.5 w-3.5" />}
                      >
                        Prev
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={poseIndex === CRAMP_RELIEF_POSES.length - 1}
                        onClick={() => selectPose(poseIndex + 1)}
                        rightIcon={<SkipForward className="h-3.5 w-3.5" />}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-6">
                  {/* Timer + Breathing Rhythm Dual Panel */}
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {/* Pose Countdown */}
                    <div className="flex flex-col items-center justify-between rounded-2xl border border-border bg-bg p-5 text-center">
                      <span className="text-xs font-medium uppercase tracking-wider text-text-muted">
                        Pose Duration (Visual Only)
                      </span>
                      <div className="my-3 text-4xl font-bold tabular-nums text-text">
                        {formatTimer(poseSecondsLeft)}
                      </div>
                      <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-border/60">
                        <div
                          className="h-full rounded-full bg-rose-500 transition-all duration-500"
                          style={{ width: `${poseProgressPct}%` }}
                        />
                      </div>
                      {poseDone ? (
                        <div className="mb-3 rounded-lg bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                          Pose complete — transition slowly when ready.
                        </div>
                      ) : null}
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <Button
                          variant={poseRunning ? 'secondary' : 'primary'}
                          size="sm"
                          onClick={() => {
                            if (poseDone) setPoseSecondsLeft(currentPose.durationSeconds);
                            setPoseDone(false);
                            setPoseRunning(r => !r);
                          }}
                          leftIcon={poseRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                        >
                          {poseRunning ? 'Pause' : poseDone ? 'Repeat Pose' : 'Start Pose'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setPoseRunning(false);
                            setPoseDone(false);
                            setPoseSecondsLeft(currentPose.durationSeconds);
                            setBreathTick(0);
                          }}
                          leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                        >
                          Reset
                        </Button>
                      </div>
                    </div>

                    {/* Breathing Rhythm Cue */}
                    <div className="flex flex-col items-center justify-between rounded-2xl border border-border bg-bg p-5 text-center">
                      <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-text-muted">
                        <Wind className="h-3.5 w-3.5 text-rose-500" />
                        Breathing Rhythm
                      </div>

                      <div className="my-3 flex flex-col items-center">
                        <div
                          className={cn(
                            'flex h-24 w-24 flex-col items-center justify-center rounded-full border-2 transition-all duration-1000',
                            poseRunning
                              ? breathingCycle.scaleClass
                              : 'scale-100 border-border bg-surface',
                          )}
                        >
                          <span className="text-xs font-semibold text-text">
                            {poseRunning ? breathingCycle.label : 'Ready'}
                          </span>
                          {poseRunning && (
                            <span className="mt-0.5 text-lg font-bold tabular-nums text-rose-600 dark:text-rose-400">
                              {breathingCycle.remaining}s
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-text">
                          {currentPose.breathing.patternLabel}
                        </p>
                        <p className="text-xs text-text-muted">{currentPose.breathing.guidance}</p>
                      </div>
                    </div>
                  </div>

                  {/* Instructions & Comfort Tips */}
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-xl border border-border bg-surface p-4">
                      <h3 className="text-sm font-semibold text-text">How to Enter Gently</h3>
                      <ol className="mt-2.5 space-y-2 text-xs text-text-muted">
                        {currentPose.instructions.map((step, i) => (
                          <li key={i} className="flex gap-2">
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary">
                              {i + 1}
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>

                    <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-4">
                      <h3 className="flex items-center gap-1.5 text-sm font-semibold text-text">
                        <Sparkles className="h-4 w-4 text-rose-500" />
                        Comfort Tips &amp; Benefits
                      </h3>
                      <ul className="mt-2.5 space-y-2 text-xs text-text-muted">
                        {currentPose.comfortTips.map((tip, i) => (
                          <li key={i} className="flex gap-2">
                            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-3 border-t border-rose-500/20 pt-2.5 text-xs text-text">
                        <span className="font-semibold">Why it helps: </span>
                        {currentPose.benefits}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
          </div>
        ) : (
          /* ================= TRAINING TRACKS + HR ZONE & VMAX CALCULATOR ================= */
          <div className="space-y-6">
            {(activeView === 'female' || activeView === 'both') && isComfortWindow && cycleSummary && (
              <div className="flex flex-col gap-3 rounded-2xl border border-rose-500/35 bg-rose-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/20 text-rose-600 dark:text-rose-400">
                    <Heart className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-text">
                      {cyclePhase === 'period'
                        ? 'Period Window Active — Gentle Mobility & Cramp-Relief Yoga Recommended'
                        : `2-Day Cramp-Prep Window (${cycleSummary.daysUntilNextPeriod}d until next cycle)`}
                    </p>
                    <p className="mt-0.5 text-xs text-text-muted">
                      Consider switching to our restorative Menstrual Cramp Relief flow or low-impact
                      sculpting today.
                    </p>
                  </div>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setViewMode('cramp-relief')}
                  className="shrink-0"
                >
                  Open Cramp Relief &amp; Calendar
                </Button>
              </div>
            )}

            {/* Interactive Heart-Rate Zone & Vmax Calculator */}
            <Card className="border-primary/20 bg-gradient-to-br from-surface via-surface to-primary/5">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="primary" size="sm">
                        <Calculator className="h-3 w-3" />
                        Heart-Rate &amp; Vmax Engine
                      </Badge>
                      <Badge variant="outline" size="sm">
                        <Gauge className="h-3 w-3" />
                        Estimated HRmax: {estimatedHrMax} BPM
                      </Badge>
                      <Badge variant="accent" size="sm">
                        {useKarvonen ? 'Karvonen HRR Formula' : '% HRmax (220 − age)'}
                      </Badge>
                    </div>
                    <CardTitle className="mt-2 text-lg sm:text-xl">
                      Heart-Rate Zone &amp; Vmax Calculator
                    </CardTitle>
                    <CardDescription>
                      Calculate your personal Zone 2, Lactate Threshold, and 90–95% VO2 max BPM targets and push them straight into the interval timer.
                    </CardDescription>
                  </div>

                  {/* Formula Toggle */}
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-text-muted">
                      Zone Formula
                    </span>
                    <div className="inline-flex rounded-xl border border-border bg-bg p-1">
                      <button
                        type="button"
                        onClick={() => setUseKarvonen(false)}
                        className={cn(
                          'rounded-lg px-2.5 py-1 text-xs font-medium transition-colors',
                          !useKarvonen
                            ? 'bg-primary text-white'
                            : 'text-text-muted hover:text-text',
                        )}
                      >
                        % HRmax
                      </button>
                      <button
                        type="button"
                        onClick={() => setUseKarvonen(true)}
                        className={cn(
                          'rounded-lg px-2.5 py-1 text-xs font-medium transition-colors',
                          useKarvonen
                            ? 'bg-primary text-white'
                            : 'text-text-muted hover:text-text',
                        )}
                      >
                        Karvonen HRR
                      </button>
                    </div>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-5">
                {/* Inputs Row */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <label className="space-y-1.5 text-xs">
                    <span className="font-medium text-text">Age (14–85 yrs)</span>
                    <input
                      type="number"
                      min={14}
                      max={85}
                      value={ageInput}
                      onChange={e => setAgeInput(e.target.value)}
                      onBlur={() => setAgeInput(String(clampedAge))}
                      className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm font-medium text-text focus:border-primary focus:outline-none"
                    />
                  </label>

                  <label className="space-y-1.5 text-xs">
                    <span className="font-medium text-text">Resting HR (bpm)</span>
                    <input
                      type="number"
                      min={35}
                      max={120}
                      value={restingHrInput}
                      onChange={e => setRestingHrInput(e.target.value)}
                      onBlur={() => setRestingHrInput(String(clampedRestingHr))}
                      className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm font-medium text-text focus:border-primary focus:outline-none"
                    />
                  </label>

                  <label className="space-y-1.5 text-xs">
                    <span className="font-medium text-text">Optional Speed / Pace Metric</span>
                    <select
                      value={paceInputMode}
                      onChange={e => setPaceInputMode(e.target.value as PaceInputMode)}
                      className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-text focus:border-primary focus:outline-none"
                    >
                      <option value="vmax-kmh">Vmax speed (km/h)</option>
                      <option value="pace-1km">1-km pace (mm:ss)</option>
                      <option value="dist-5min">5-min test distance (m)</option>
                    </select>
                  </label>

                  <label className="space-y-1.5 text-xs">
                    <span className="font-medium text-text">
                      {paceInputMode === 'vmax-kmh'
                        ? 'Vmax Speed (km/h, optional)'
                        : paceInputMode === 'pace-1km'
                          ? '1-km Pace (e.g. 4:00, optional)'
                          : '5-min Distance (m, optional)'}
                    </span>
                    <input
                      type="text"
                      value={paceInputValue}
                      onChange={e => setPaceInputValue(e.target.value)}
                      placeholder={
                        paceInputMode === 'vmax-kmh'
                          ? 'e.g. 15.0'
                          : paceInputMode === 'pace-1km'
                            ? 'e.g. 4:00'
                            : 'e.g. 1250'
                      }
                      className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-text placeholder:text-text-muted/60 focus:border-primary focus:outline-none"
                    />
                  </label>
                </div>

                {/* Calculated Target BPM Zones */}
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {calculatedZones.map(zone => {
                    const pctRange = useKarvonen ? zone.hrrRange : zone.hrmaxRange;
                    const pctLabel = `${Math.round(pctRange[0] * 100)}–${Math.round(pctRange[1] * 100)}% ${useKarvonen ? 'HRR' : 'HRmax'}`;
                    return (
                      <div
                        key={zone.id}
                        className="rounded-xl border border-border bg-bg/80 p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={cn('text-xs font-semibold', zone.accentClass)}>
                            {zone.label}
                          </span>
                          <Badge variant="outline" size="sm">
                            {pctLabel}
                          </Badge>
                        </div>
                        <div className="mt-1.5 text-2xl font-bold tabular-nums text-text">
                          {zone.low}–{zone.high}{' '}
                          <span className="text-xs font-medium text-text-muted">BPM</span>
                        </div>
                        <p className="mt-1 text-[11px] text-text-muted">{zone.purpose}</p>
                      </div>
                    );
                  })}
                </div>

                {/* Optional Vmax Interval Pace Breakdown */}
                {estimatedVmaxKmh !== null && (
                  <div className="rounded-xl border border-primary/25 bg-primary/5 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-text">
                        <Zap className="h-3.5 w-3.5 text-primary" />
                        Estimated Vmax &amp; Interval Pacing
                      </span>
                      <Badge variant="primary" size="sm">
                        Vmax: {estimatedVmaxKmh.toFixed(1)} km/h ({formatPacePerKm(estimatedVmaxKmh)})
                      </Badge>
                    </div>
                    <div className="mt-2.5 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-3">
                      <div className="rounded-lg border border-border/70 bg-surface px-3 py-2">
                        <p className="font-semibold text-text">30/30 Vmax (95–105% Vmax)</p>
                        <p className="mt-0.5 tabular-nums text-primary">
                          {formatPacePerKm(estimatedVmaxKmh * 1.05)} – {formatPacePerKm(estimatedVmaxKmh * 0.95)}
                        </p>
                        <p className="text-[11px] text-text-muted">
                          ~{Math.round((estimatedVmaxKmh * 1000) / 120)}m per 30s sprint
                        </p>
                      </div>
                      <div className="rounded-lg border border-border/70 bg-surface px-3 py-2">
                        <p className="font-semibold text-text">Norwegian 4×4 (~85–90% Vmax)</p>
                        <p className="mt-0.5 tabular-nums text-primary">
                          {formatPacePerKm(estimatedVmaxKmh * 0.9)} – {formatPacePerKm(estimatedVmaxKmh * 0.85)}
                        </p>
                        <p className="text-[11px] text-text-muted">
                          ~{Math.round(((estimatedVmaxKmh * 0.875) * 1000) / 15)}m per 4-min rep
                        </p>
                      </div>
                      <div className="rounded-lg border border-border/70 bg-surface px-3 py-2">
                        <p className="font-semibold text-text">Threshold (~78–83% Vmax)</p>
                        <p className="mt-0.5 tabular-nums text-primary">
                          {formatPacePerKm(estimatedVmaxKmh * 0.83)} – {formatPacePerKm(estimatedVmaxKmh * 0.78)}
                        </p>
                        <p className="text-[11px] text-text-muted">Steady Zone 4 tempo effort</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Direct Timer Quick-Load Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <span className="text-xs font-medium text-text-muted">
                    Quick-load protocol + target BPM into Rest &amp; Interval Timer:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {HR_CALCULATOR_PRESETS.map(preset => (
                      <Button
                        key={preset.id}
                        variant={activeTimerZoneId === preset.zoneId && timerLabel === preset.timerTitle ? 'primary' : 'outline'}
                        size="sm"
                        onClick={() => loadCalculatorPreset(preset)}
                        leftIcon={<Timer className="h-3.5 w-3.5" />}
                      >
                        {preset.buttonLabel}
                      </Button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left Column: Routine Selector + Audio-Free Rest/Interval Timer */}
              <div className="space-y-6 lg:col-span-4">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-2 text-base">
                        {activeView === 'mountain' && (
                          <Mountain className="h-4 w-4 text-primary" />
                        )}
                        {activeView === 'vo2max' && <Zap className="h-4 w-4 text-primary" />}
                        {activeView === 'both'
                          ? 'All Strength & Conditioning'
                          : activeView === 'female'
                            ? 'Female Track Routines'
                            : activeView === 'mountain'
                              ? 'Mountain & Altitude Routines'
                              : activeView === 'vo2max'
                                ? 'VO2 Max & Vmax Routines'
                                : 'Male Track Routines'}
                      </CardTitle>
                      <Badge variant="primary" size="sm">
                        {routines.length} Splits
                      </Badge>
                    </div>
                    <CardDescription>
                      {activeView === 'both'
                        ? 'Combined Male & Female strength, sculpting, conditioning & core stability routines.'
                        : activeView === 'female'
                          ? 'Glute & lower-body sculpting, upper-body tone, low-impact flow & pelvic stability.'
                          : activeView === 'mountain'
                            ? 'Weighted step-ups, eccentric downhill squats, single-leg step-downs, Zone 2 incline & pack carries.'
                            : activeView === 'vo2max'
                              ? 'Norwegian 4×4 intervals, 30/30 Vmax sprint repeats, lactate threshold tempo & Zone 2 base.'
                              : 'Push/Pull/Legs hypertrophy splits, bodyweight conditioning & joint mobility.'}
                    </CardDescription>
                  </CardHeader>
                <CardContent className="space-y-2.5">
                  {routines.map(routine => {
                    const isSelected = activeRoutine?.id === routine.id;
                    const doneCount = routine.exercises.filter(e => completedExercises[e.id]).length;
                    const totalCount = routine.exercises.length;
                    return (
                      <button
                        key={routine.id}
                        type="button"
                        onClick={() => setSelectedRoutineId(routine.id)}
                        className={cn(
                          'w-full rounded-xl border p-3.5 text-left transition-all',
                          isSelected
                            ? 'border-primary bg-primary/5 shadow-sm'
                            : 'border-border bg-bg/60 hover:border-primary/40 hover:bg-surface',
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant={isSelected ? 'primary' : 'outline'} size="sm">
                              {routine.category}
                            </Badge>
                            {activeView === 'both' && (
                              <Badge variant="default" size="sm">
                                {routine.track === 'female' ? 'Female' : 'Male'}
                              </Badge>
                            )}
                          </div>
                          <span className="text-[11px] font-medium text-text-muted">
                            {doneCount}/{totalCount} done
                          </span>
                        </div>
                        <p className="mt-2 text-sm font-semibold text-text">{routine.title}</p>
                        <div className="mt-1.5 flex items-center gap-3 text-xs text-text-muted">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" /> {routine.durationMinutes} min
                          </span>
                          <span>{routine.difficulty}</span>
                        </div>
                      </button>
                    );
                  })}

                  {canSeeMenstrual && (activeView === 'female' || activeView === 'both') && (
                    <button
                      type="button"
                      onClick={() => setViewMode('cramp-relief')}
                      className="flex w-full items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-left transition-colors hover:bg-rose-500/15"
                    >
                      <div>
                        <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                          Need gentle recovery today?
                        </p>
                        <p className="text-xs text-text-muted">Open Menstrual Cramp Relief Yoga →</p>
                      </div>
                      <Heart className="h-4 w-4 text-rose-500 shrink-0" />
                    </button>
                  )}
                </CardContent>
              </Card>

              {/* Exercise Rest / Interval Timer */}
              <div
                ref={timerCardRef}
                className={cn(
                  'scroll-mt-24 rounded-2xl transition-all duration-300',
                  timerHighlighted && 'ring-2 ring-primary ring-offset-2 ring-offset-bg',
                )}
              >
                <Card className="border-primary/20">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <Timer className="h-4 w-4 text-primary" />
                        Rest &amp; Interval Timer
                      </CardTitle>
                      <button
                        type="button"
                        onClick={() => {
                          const next = !chimeEnabled;
                          chimeEnabledRef.current = next;
                          setChimeEnabled(next);
                          if (next) {
                            unlockTimerAudio();
                          } else {
                            stopChimes();
                          }
                        }}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
                          chimeEnabled
                            ? 'border-primary/30 bg-primary/10 text-primary hover:bg-primary/15'
                            : 'border-border bg-bg text-text-muted hover:text-text',
                        )}
                        aria-pressed={chimeEnabled}
                      >
                        {chimeEnabled ? (
                          <Volume2 className="h-3.5 w-3.5" />
                        ) : (
                          <VolumeX className="h-3.5 w-3.5" />
                        )}
                        {chimeEnabled ? 'Chime On' : 'Chime Off'}
                      </button>
                    </div>
                    <CardDescription>{timerLabel}</CardDescription>
                  </CardHeader>

                <CardContent className="space-y-4">
                  {/* Timer Mode Tabs */}
                  <div className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-bg p-1">
                    <button
                      type="button"
                      onClick={() => switchTimerMode('rest')}
                      className={cn(
                        'rounded-lg py-1.5 text-xs font-medium transition-colors',
                        timerMode === 'rest'
                          ? 'bg-primary text-white'
                          : 'text-text-muted hover:text-text',
                      )}
                    >
                      Rest Countdown
                    </button>
                    <button
                      type="button"
                      onClick={() => switchTimerMode('interval')}
                      className={cn(
                        'rounded-lg py-1.5 text-xs font-medium transition-colors',
                        timerMode === 'interval'
                          ? 'bg-primary text-white'
                          : 'text-text-muted hover:text-text',
                      )}
                    >
                      Work / Rest Interval
                    </button>
                  </div>

                  {/* Countdown Visual Display */}
                  <div
                    className={cn(
                      'rounded-2xl border p-5 text-center transition-all',
                      timerCompleted
                        ? 'border-emerald-500 bg-emerald-500/15 animate-pulse-soft'
                        : timerMode === 'interval' && intervalPhase === 'work' && timerRunning
                          ? 'border-amber-500/50 bg-amber-500/10'
                          : 'border-border bg-bg',
                    )}
                  >
                    {timerMode === 'interval' && (
                      <div className="mb-1 flex items-center justify-center gap-2">
                        <Badge
                          variant={intervalPhase === 'work' ? 'warning' : 'success'}
                          size="sm"
                        >
                          {intervalPhase === 'work' ? 'WORK PHASE' : 'REST PHASE'}
                        </Badge>
                        <span className="text-xs font-medium text-text-muted">
                          Round {currentRound} / {totalRounds}
                        </span>
                      </div>
                    )}

                    {activeTimerZone && (
                      <div className="mb-2 flex justify-center">
                        <Badge variant="primary" size="sm">
                          <Heart className="h-3 w-3" />
                          Target: {activeTimerZone.low}–{activeTimerZone.high} BPM ·{' '}
                          {activeTimerZone.shortLabel}
                        </Badge>
                      </div>
                    )}

                    <div className="text-4xl font-bold tabular-nums tracking-tight text-text">
                      {formatTimer(secondsLeft)}
                    </div>

                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-border/60">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all duration-500',
                          timerCompleted
                            ? 'bg-emerald-500'
                            : timerMode === 'interval' && intervalPhase === 'work'
                              ? 'bg-amber-500'
                              : 'bg-primary',
                        )}
                        style={{ width: `${timerCompleted ? 100 : timerProgressPct}%` }}
                      />
                    </div>

                    {timerCompleted && (
                      <p className="mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        {timerMode === 'rest'
                          ? 'Rest complete — ready for your next set!'
                          : 'All intervals complete!'}
                      </p>
                    )}
                  </div>

                  {/* Mode Controls */}
                  {timerMode === 'rest' ? (
                    <div className="space-y-3">
                      <div className="flex flex-wrap gap-1.5">
                        {TIMER_PRESETS.map(preset => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => startRestPreset(preset.seconds, preset.description)}
                            className={cn(
                              'rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
                              restTargetSeconds === preset.seconds
                                ? 'border-primary bg-primary/15 text-primary'
                                : 'border-border bg-bg text-text-muted hover:text-text',
                            )}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center justify-between text-xs text-text-muted">
                        <span>Adjust rest:</span>
                        <div className="flex items-center gap-1.5">
                          <Button variant="outline" size="sm" onClick={() => adjustCustomRest(-15)}>
                            -15s
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => adjustCustomRest(15)}>
                            +15s
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <label className="space-y-1">
                        <span className="text-text-muted">Work (s)</span>
                        <input
                          type="number"
                          min={10}
                          max={300}
                          value={workSeconds}
                          onChange={e => {
                            const v = Math.max(10, Math.min(300, Number(e.target.value) || 40));
                            setWorkSeconds(v);
                            if (!timerRunning && intervalPhase === 'work') {
                              secondsLeftRef.current = v;
                              setSecondsLeft(v);
                            }
                          }}
                          className="w-full rounded-lg border border-border bg-bg px-2 py-1.5 text-text"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-text-muted">Rest (s)</span>
                        <input
                          type="number"
                          min={5}
                          max={180}
                          value={intervalRestSeconds}
                          onChange={e => {
                            const v = Math.max(5, Math.min(180, Number(e.target.value) || 20));
                            setIntervalRestSeconds(v);
                            if (!timerRunning && intervalPhase === 'rest') {
                              secondsLeftRef.current = v;
                              setSecondsLeft(v);
                            }
                          }}
                          className="w-full rounded-lg border border-border bg-bg px-2 py-1.5 text-text"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-text-muted">Rounds</span>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={totalRounds}
                          onChange={e =>
                            setTotalRounds(Math.max(1, Math.min(20, Number(e.target.value) || 4)))
                          }
                          className="w-full rounded-lg border border-border bg-bg px-2 py-1.5 text-text"
                        />
                      </label>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <Button
                      fullWidth
                      variant={timerRunning ? 'secondary' : 'primary'}
                      size="sm"
                      onClick={() => {
                        unlockTimerAudio();
                        stopChimes();
                        if (timerCompleted) resetWorkoutTimer();
                        setTimerCompleted(false);
                        setTimerRunning(r => !r);
                      }}
                      leftIcon={timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    >
                      {timerRunning ? 'Pause' : timerCompleted ? 'Restart' : 'Start'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={resetWorkoutTimer}
                      leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                    >
                      Reset
                    </Button>
                  </div>
                </CardContent>
              </Card>
              </div>
            </div>

            {/* Right Column: Active Routine Interactive Checklist */}
            <div className="space-y-6 lg:col-span-8">
              {activeRoutine && (
                <Card>
                  <CardHeader>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="primary" size="sm">
                            {activeRoutine.category}
                          </Badge>
                          <Badge variant="outline" size="sm">
                            <Clock className="h-3 w-3" /> {activeRoutine.durationMinutes} min
                          </Badge>
                          <Badge variant="accent" size="sm">
                            <Flame className="h-3 w-3" /> {activeRoutine.difficulty}
                          </Badge>
                        </div>
                        <CardTitle className="text-xl sm:text-2xl">{activeRoutine.title}</CardTitle>
                        <CardDescription>{activeRoutine.subtitle}</CardDescription>
                      </div>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => resetRoutineChecklist(activeRoutine)}
                        leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                      >
                        Reset Checklist
                      </Button>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-5">
                    {/* Warm-up Note & Routine Progress */}
                    <div className="rounded-xl border border-border bg-bg p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-text">Warm-Up Prep</span>
                        <span className="font-medium text-primary">
                          {activeRoutine.exercises.filter(e => completedExercises[e.id]).length} of{' '}
                          {activeRoutine.exercises.length} exercises checked
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-text-muted">{activeRoutine.warmupNote}</p>
                    </div>

                    {/* Exercise Checklist */}
                    <div className="space-y-3">
                      {activeRoutine.exercises.map((ex, index) => {
                        const checked = Boolean(completedExercises[ex.id]);
                        return (
                          <div
                            key={ex.id}
                            className={cn(
                              'rounded-xl border p-4 transition-all',
                              checked
                                ? 'border-emerald-500/40 bg-emerald-500/5'
                                : 'border-border bg-surface hover:border-primary/35',
                            )}
                          >
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                              <button
                                type="button"
                                onClick={() => toggleExercise(ex.id)}
                                className="flex flex-1 items-start gap-3 text-left"
                              >
                                {checked ? (
                                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
                                ) : (
                                  <Circle className="mt-0.5 h-5 w-5 shrink-0 text-text-muted" />
                                )}
                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span
                                      className={cn(
                                        'text-sm font-semibold sm:text-base',
                                        checked ? 'line-through text-text-muted' : 'text-text',
                                      )}
                                    >
                                      {index + 1}. {ex.name}
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2 text-xs">
                                    <Badge variant="primary" size="sm">
                                      {ex.sets} × {ex.reps}
                                    </Badge>
                                    <span className="inline-flex items-center gap-1 text-text-muted">
                                      <Activity className="h-3 w-3" /> {ex.targetMuscles}
                                    </span>
                                  </div>
                                  <p className="pt-1 text-xs leading-relaxed text-text-muted">
                                    <span className="font-medium text-text">Form cue: </span>
                                    {ex.formCue}
                                  </p>
                                </div>
                              </button>

                              <Button
                                variant="outline"
                                size="sm"
                                className="shrink-0 self-start"
                                onClick={() =>
                                  startRestPreset(ex.restSeconds, `${ex.name} — Rest`)
                                }
                                leftIcon={<Timer className="h-3.5 w-3.5" />}
                              >
                                Rest {ex.restSeconds}s
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
          </div>
        )}

        {/* Shared Skill Progress Tracker & Community Feed */}
        <div className="space-y-6">
          <ProgressTracker
            skillSlug="workout"
            skillTitle={skill?.title ?? 'Workout Program'}
            modules={visibleSkillModules}
          />
          <RelatedCommunityPosts
            skillSlug="workout"
            skillTitle={skill?.title ?? 'Workout Program'}
          />
        </div>
    </div>
  );
}
export default WorkoutBranch;

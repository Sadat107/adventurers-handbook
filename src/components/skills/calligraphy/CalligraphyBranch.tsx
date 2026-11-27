'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckSquare,
  Clock,
  Compass,
  Feather,
  Pause,
  PenTool,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Square,
  Trash2,
} from 'lucide-react';
import { getSkill } from '@/config/skills';
import {
  calligraphyStyles,
  calligraphySupplyChecklist,
  CalligraphyStyleCategory,
  interactiveStrokeGuides,
  StrokeStep,
} from '@/config/curriculum/calligraphy';
import { useAuth } from '@/lib/hooks/useAuth';
import { useToastContext } from '@/components/ui/Toast';
import { ProgressTracker } from '@/components/skills/ProgressTracker';
import { RelatedCommunityPosts } from '@/components/skills/RelatedCommunityPosts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { cn, formatRelativeTime } from '@/lib/utils';

interface PracticeSessionLog {
  id: string;
  styleName: string;
  durationSeconds: number;
  notes: string;
  createdAt: string;
}

const styleTabs: { id: 'all' | CalligraphyStyleCategory; label: string }[] = [
  { id: 'all', label: 'All Styles' },
  { id: 'arabic', label: 'Arabic (Thuluth & Naskh)' },
  { id: 'western', label: 'Western (Copperplate & Brush)' },
  { id: 'modern', label: 'Modern Ink' },
];

const pressureColors: Record<StrokeStep['pressure'], string> = {
  'Light hairline': 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/25',
  'Medium glide': 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25',
  'Heavy swell': 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/25',
  'Taper release': 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
};

function formatTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function CalligraphyBranch() {
  const skill = getSkill('calligraphy')!;
  const { user } = useAuth();
  const { addToast } = useToastContext();
  const userKey = user?.id ?? 'guest';

  // Style filter state
  const [activeCategory, setActiveCategory] = useState<'all' | CalligraphyStyleCategory>('all');

  // Interactive stroke guide state
  const [selectedGuideId, setSelectedGuideId] = useState(interactiveStrokeGuides[0].id);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [isPlayingStroke, setIsPlayingStroke] = useState(true);
  const [animationNonce, setAnimationNonce] = useState(0);

  // Supply checklist state (persisted per user in localStorage)
  const [checkedSupplies, setCheckedSupplies] = useState<string[]>([]);
  const checklistStorageKey = `handbook-calligraphy-checklist-${userKey}`;

  // Practice session timer & log state (persisted per user in localStorage)
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [sessionStyle, setSessionStyle] = useState(calligraphyStyles[0].name);
  const [sessionNotes, setSessionNotes] = useState('');
  const [sessions, setSessions] = useState<PracticeSessionLog[]>([]);
  const sessionsStorageKey = `handbook-calligraphy-sessions-${userKey}`;

  const selectedGuide = useMemo(
    () => interactiveStrokeGuides.find(g => g.id === selectedGuideId) ?? interactiveStrokeGuides[0],
    [selectedGuideId],
  );

  // Load persisted checklists & sessions
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const savedChecklist = window.localStorage.getItem(checklistStorageKey);
      setCheckedSupplies(savedChecklist ? JSON.parse(savedChecklist) : []);
    } catch {
      setCheckedSupplies([]);
    }
    try {
      const savedSessions = window.localStorage.getItem(sessionsStorageKey);
      setSessions(savedSessions ? JSON.parse(savedSessions) : []);
    } catch {
      setSessions([]);
    }
  }, [checklistStorageKey, sessionsStorageKey]);

  // Auto-advance stroke guide step when playing
  useEffect(() => {
    if (!isPlayingStroke) return;
    const interval = setInterval(() => {
      setActiveStepIndex(prev => {
        const next = prev + 1;
        if (next >= selectedGuide.steps.length) {
          setAnimationNonce(n => n + 1);
          return 0;
        }
        return next;
      });
    }, 2200);
    return () => clearInterval(interval);
  }, [isPlayingStroke, selectedGuide.steps.length]);

  // Practice timer interval
  useEffect(() => {
    if (!timerRunning) return;
    const interval = setInterval(() => {
      setTimerSeconds(s => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning]);

  const filteredStyles = useMemo(
    () =>
      activeCategory === 'all'
        ? calligraphyStyles
        : calligraphyStyles.filter(s => s.category === activeCategory),
    [activeCategory],
  );

  const toggleSupplyItem = (itemId: string) => {
    setCheckedSupplies(prev => {
      const next = prev.includes(itemId) ? prev.filter(id => id !== itemId) : [...prev, itemId];
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(checklistStorageKey, JSON.stringify(next));
      }
      return next;
    });
  };

  const resetSupplies = () => {
    setCheckedSupplies([]);
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(checklistStorageKey);
    }
    addToast('info', 'Supply checklist cleared');
  };

  const handleLogSession = () => {
    const duration = timerSeconds > 0 ? timerSeconds : 900; // default 15 min quick log if timer not started
    const entry: PracticeSessionLog = {
      id: `cs-${Date.now()}`,
      styleName: sessionStyle,
      durationSeconds: duration,
      notes: sessionNotes.trim() || `Focused ${sessionStyle} stroke drills.`,
      createdAt: new Date().toISOString(),
    };
    const next = [entry, ...sessions].slice(0, 20);
    setSessions(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(sessionsStorageKey, JSON.stringify(next));
    }
    setTimerRunning(false);
    setTimerSeconds(0);
    setSessionNotes('');
    addToast(
      'success',
      'Practice session logged',
      `${Math.max(1, Math.round(duration / 60))} min of ${sessionStyle} recorded.`,
    );
  };

  const handleDeleteSession = (id: string) => {
    const next = sessions.filter(s => s.id !== id);
    setSessions(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(sessionsStorageKey, JSON.stringify(next));
    }
  };

  const supplyCategories = useMemo(
    () => Array.from(new Set(calligraphySupplyChecklist.map(i => i.category))),
    [],
  );

  const totalPracticeMinutes = useMemo(
    () => Math.round(sessions.reduce((acc, s) => acc + s.durationSeconds, 0) / 60),
    [sessions],
  );

  const currentStep = selectedGuide.steps[activeStepIndex] ?? selectedGuide.steps[0];

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-amber-50 via-orange-50/70 to-surface p-6 sm:p-8 dark:from-amber-950/60 dark:via-orange-950/35 dark:to-surface">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="warning">
                <Feather className="h-3.5 w-3.5" />
                Skill Studio
              </Badge>
              <Badge variant="outline">Arabic · Western · Modern Ink</Badge>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-text sm:text-4xl">
              {skill.title}
            </h1>
            <p className="text-sm leading-relaxed text-text-muted sm:text-base">
              {skill.description}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="rounded-2xl border border-border bg-surface/85 px-4 py-3 text-center backdrop-blur-sm">
              <p className="text-xs font-medium text-text-muted">Toolkit Ready</p>
              <p className="mt-0.5 text-xl font-bold text-text">
                {checkedSupplies.length}/{calligraphySupplyChecklist.length}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-surface/85 px-4 py-3 text-center backdrop-blur-sm">
              <p className="text-xs font-medium text-text-muted">Practice Logged</p>
              <p className="mt-0.5 text-xl font-bold text-primary">{totalPracticeMinutes}m</p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: Calligraphy Styles Explorer */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-text">
              Script &amp; Style Library
            </h2>
            <p className="text-sm text-text-muted">
              Explore pen angles, proportions, and foundational drills across traditions.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {styleTabs.map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCategory(tab.id)}
                className={cn(
                  'rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors',
                  activeCategory === tab.id
                    ? 'bg-primary text-white shadow-sm'
                    : 'border border-border bg-surface text-text-muted hover:text-text',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {filteredStyles.map(style => (
            <Card key={style.id} hoverable className="flex flex-col justify-between">
              <div>
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="accent" size="sm">
                          {style.categoryLabel}
                        </Badge>
                        <Badge variant="outline" size="sm">
                          {style.difficulty}
                        </Badge>
                      </div>
                      <CardTitle className="mt-2 flex items-center gap-2.5 text-xl">
                        <span>{style.name}</span>
                        {style.arabicName && (
                          <span
                            dir="rtl"
                            lang="ar"
                            className="font-arabic text-lg font-normal text-primary"
                          >
                            {style.arabicName}
                          </span>
                        )}
                      </CardTitle>
                    </div>
                    <Badge variant="primary" size="sm">
                      <Compass className="h-3 w-3" />
                      {style.penAngle}
                    </Badge>
                  </div>
                  <CardDescription>{style.summary}</CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  {/* Sample Showcase */}
                  <div className="rounded-xl border border-border bg-bg/70 p-4 text-center">
                    <p
                      dir={style.sampleIsArabic ? 'rtl' : 'ltr'}
                      lang={style.sampleIsArabic ? 'ar' : 'en'}
                      className={cn(
                        style.sampleIsArabic
                          ? 'font-arabic text-2xl sm:text-3xl text-text'
                          : 'font-serif text-xl sm:text-2xl italic tracking-wide text-text',
                      )}
                    >
                      {style.sampleText}
                    </p>
                    {style.sampleTransliteration && (
                      <p className="mt-1.5 text-xs text-text-muted">
                        {style.sampleTransliteration}
                      </p>
                    )}
                    {!style.sampleIsArabic && (
                      <div className="mt-2.5 flex flex-col items-center gap-1.5 border-t border-border/60 pt-2.5">
                        <Badge
                          variant="outline"
                          size="sm"
                          className="border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                        >
                          Under Development
                        </Badge>
                        <p className="text-[11px] text-text-muted">
                          Note: Custom calligraphic font preview is still under development.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Tooling & Principles */}
                  <div className="text-xs text-text-muted">
                    <span className="font-semibold text-text">Recommended Tool: </span>
                    {style.penTool}
                  </div>

                  <ul className="space-y-1.5 text-xs leading-relaxed text-text-muted">
                    {style.keyPrinciples.map((point, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </div>

              <div className="mt-5 rounded-xl border border-primary/20 bg-primary/5 p-3 text-xs">
                <span className="font-semibold text-primary">Starter Drill: </span>
                <span className="text-text">{style.practiceDrill}</span>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Section 2: Interactive SVG Stroke Guide */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <PenTool className="h-5 w-5 text-primary" />
                Interactive Stroke Guide &amp; Pen Angle Simulator
              </CardTitle>
              <CardDescription className="mt-1">
                Watch animated stroke order, nib pressure cues, and pen angle guidelines step by step.
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {interactiveStrokeGuides.map(guide => (
                <button
                  key={guide.id}
                  type="button"
                  onClick={() => {
                    setSelectedGuideId(guide.id);
                    setActiveStepIndex(0);
                    setAnimationNonce(n => n + 1);
                  }}
                  className={cn(
                    'rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors',
                    selectedGuide.id === guide.id
                      ? 'bg-primary text-white shadow-sm'
                      : 'border border-border bg-bg text-text-muted hover:text-text',
                  )}
                >
                  {guide.name}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Animated SVG Canvas */}
            <div className="lg:col-span-6">
              <div className="relative overflow-hidden rounded-2xl border border-border bg-bg p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="primary" size="sm">
                    {selectedGuide.styleTag}
                  </Badge>
                  <div className="flex items-center gap-2 text-xs text-text-muted">
                    <span>Angle: {selectedGuide.penAngleDeg}°</span>
                    <span>·</span>
                    <span>{selectedGuide.nibType}</span>
                  </div>
                </div>

                <div className="relative mx-auto aspect-[12/11] w-full max-w-[340px] rounded-xl border border-border/80 bg-surface">
                  <svg
                    key={`${selectedGuide.id}-${animationNonce}`}
                    viewBox={selectedGuide.viewBox}
                    className="h-full w-full"
                    role="img"
                    aria-label={`${selectedGuide.name} stroke animation`}
                  >
                    {/* Calligraphic Guidelines */}
                    <line x1="20" y1="65" x2="220" y2="65" stroke="currentColor" strokeOpacity="0.14" strokeDasharray="4 4" />
                    <line x1="20" y1="115" x2="220" y2="115" stroke="currentColor" strokeOpacity="0.1" strokeDasharray="2 4" />
                    <line x1="20" y1="165" x2="220" y2="165" stroke="currentColor" strokeOpacity="0.24" />
                    {/* Slant Angle Reference Line */}
                    <line
                      x1="120"
                      y1="195"
                      x2={120 + Math.cos((selectedGuide.penAngleDeg * Math.PI) / 180) * 140}
                      y2={195 - Math.sin((selectedGuide.penAngleDeg * Math.PI) / 180) * 140}
                      stroke="#F59E0B"
                      strokeOpacity="0.45"
                      strokeWidth="1.5"
                      strokeDasharray="4 3"
                    />

                    {/* Ghost full stroke paths */}
                    {selectedGuide.steps.map((step, idx) => (
                      <path
                        key={`ghost-${idx}`}
                        d={step.path}
                        fill="none"
                        stroke="currentColor"
                        strokeOpacity="0.12"
                        strokeWidth={step.pressure === 'Heavy swell' ? 10 : 5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    ))}

                    {/* Completed & Active Animated Strokes */}
                    {selectedGuide.steps.map((step, idx) => {
                      if (idx > activeStepIndex) return null;
                      const isCurrent = idx === activeStepIndex;
                      const strokeWidth =
                        step.pressure === 'Heavy swell'
                          ? 10
                          : step.pressure === 'Medium glide'
                            ? 7
                            : 3.5;

                      return (
                        <motion.path
                          key={`active-${selectedGuide.id}-${idx}-${animationNonce}`}
                          d={step.path}
                          fill="none"
                          stroke={isCurrent ? 'var(--color-primary)' : 'var(--color-text)'}
                          strokeWidth={strokeWidth}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeDasharray="450"
                          initial={{ strokeDashoffset: isCurrent ? 450 : 0, opacity: isCurrent ? 0.9 : 0.75 }}
                          animate={{ strokeDashoffset: 0, opacity: 1 }}
                          transition={{ duration: isCurrent ? 1.1 : 0.2, ease: 'easeInOut' }}
                        />
                      );
                    })}
                  </svg>

                  {/* Pen Angle Visual Badge */}
                  <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5 rounded-lg border border-border bg-surface/90 px-2.5 py-1 text-[11px] font-medium text-text shadow-sm">
                    <span
                      className="inline-block h-3 w-0.5 bg-amber-500"
                      style={{ transform: `rotate(${90 - selectedGuide.penAngleDeg}deg)` }}
                    />
                    <span>{selectedGuide.penAngleDeg}° Nib Angle</span>
                  </div>
                </div>

                {/* Playback Controls */}
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <Button
                    size="sm"
                    variant={isPlayingStroke ? 'secondary' : 'primary'}
                    leftIcon={isPlayingStroke ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    onClick={() => setIsPlayingStroke(p => !p)}
                  >
                    {isPlayingStroke ? 'Pause' : 'Play'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<RotateCcw className="h-4 w-4" />}
                    onClick={() => {
                      setActiveStepIndex(0);
                      setAnimationNonce(n => n + 1);
                      setIsPlayingStroke(true);
                    }}
                  >
                    Replay
                  </Button>
                </div>
              </div>
            </div>

            {/* Step Breakdown & Pressure Guide */}
            <div className="flex flex-col justify-between space-y-4 lg:col-span-6">
              <div className="space-y-3">
                <p className="text-sm text-text-muted">{selectedGuide.description}</p>

                <div className="space-y-2.5">
                  {selectedGuide.steps.map((step, idx) => {
                    const active = idx === activeStepIndex;
                    return (
                      <button
                        key={step.label}
                        type="button"
                        onClick={() => {
                          setIsPlayingStroke(false);
                          setActiveStepIndex(idx);
                          setAnimationNonce(n => n + 1);
                        }}
                        className={cn(
                          'w-full rounded-xl border p-3.5 text-left transition-all',
                          active
                            ? 'border-primary bg-primary/5 shadow-sm'
                            : 'border-border bg-bg/50 hover:border-primary/40',
                        )}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-text">{step.label}</span>
                          <span
                            className={cn(
                              'rounded-full border px-2.5 py-0.5 text-[11px] font-medium',
                              pressureColors[step.pressure],
                            )}
                          >
                            {step.pressure}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-text-muted">
                          {step.instruction}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-border bg-bg/70 p-3.5 text-xs">
                <p className="font-semibold text-text">
                  Active Focus: {currentStep.label}
                </p>
                <p className="mt-1 text-text-muted">
                  Pressure cue: <strong className="text-text">{currentStep.pressure}</strong> — keep
                  your wrist relaxed and move from the forearm for smooth curves.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Section 3: Tool & Ink Checklist + Practice Session Tracker */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Nib, Ink & Paper Checklist */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-accent" />
                  Nibs, Inks &amp; Paper Checklist
                </CardTitle>
                <CardDescription className="mt-1">
                  Saved automatically per adventurer for your studio kit.
                </CardDescription>
              </div>
              <Button size="sm" variant="ghost" onClick={resetSupplies}>
                Reset
              </Button>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {supplyCategories.map(category => (
              <div key={category} className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                  {category}
                </h3>
                <div className="space-y-1.5">
                  {calligraphySupplyChecklist
                    .filter(item => item.category === category)
                    .map(item => {
                      const checked = checkedSupplies.includes(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => toggleSupplyItem(item.id)}
                          className={cn(
                            'flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors',
                            checked
                              ? 'border-emerald-500/35 bg-emerald-500/5'
                              : 'border-border bg-bg/40 hover:border-primary/35',
                          )}
                        >
                          {checked ? (
                            <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                          ) : (
                            <Square className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={cn(
                                  'text-sm font-medium',
                                  checked ? 'line-through text-text-muted' : 'text-text',
                                )}
                              >
                                {item.name}
                              </span>
                              {item.essential && (
                                <Badge variant="accent" size="sm">
                                  Essential
                                </Badge>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-text-muted">{item.purpose}</p>
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Practice Session Timer & Log */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              Practice Session Tracker
            </CardTitle>
            <CardDescription>
              Time your deliberate drills and build a steady daily ink habit.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            {/* Timer Widget */}
            <div className="rounded-2xl border border-border bg-bg/70 p-5 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                Session Stopwatch
              </p>
              <p className="mt-2 font-mono text-4xl font-bold tracking-tight text-text">
                {formatTimer(timerSeconds)}
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <Button
                  size="sm"
                  variant={timerRunning ? 'secondary' : 'primary'}
                  leftIcon={timerRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  onClick={() => setTimerRunning(r => !r)}
                >
                  {timerRunning ? 'Pause' : timerSeconds > 0 ? 'Resume' : 'Start Timer'}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<RotateCcw className="h-4 w-4" />}
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerSeconds(0);
                  }}
                >
                  Reset
                </Button>
              </div>
            </div>

            {/* Log Session Form */}
            <div className="space-y-3 rounded-2xl border border-border p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="practice-style"
                    className="mb-1 block text-xs font-medium text-text-muted"
                  >
                    Script Practiced
                  </label>
                  <select
                    id="practice-style"
                    value={sessionStyle}
                    onChange={e => setSessionStyle(e.target.value)}
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text focus:border-primary focus:outline-none"
                  >
                    {calligraphyStyles.map(s => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end">
                  <Button
                    fullWidth
                    variant="primary"
                    leftIcon={<Save className="h-4 w-4" />}
                    onClick={handleLogSession}
                  >
                    {timerSeconds > 0
                      ? `Log ${Math.max(1, Math.round(timerSeconds / 60))}m Session`
                      : 'Quick Log (15m)'}
                  </Button>
                </div>
              </div>

              <textarea
                rows={2}
                value={sessionNotes}
                onChange={e => setSessionNotes(e.target.value)}
                placeholder="What did you drill today? (e.g., Thuluth Alif 7-nuqta stems, 35° angle check)"
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-text focus:border-primary focus:outline-none"
              />
            </div>

            {/* Recent Sessions */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                Recent Sessions ({sessions.length})
              </h4>
              {sessions.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border py-5 text-center text-xs text-text-muted">
                  No sessions logged yet. Start the timer or click Quick Log to record your first drill.
                </p>
              ) : (
                <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                  {sessions.map(s => (
                    <div
                      key={s.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-border bg-bg/40 p-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="primary" size="sm">
                            {s.styleName}
                          </Badge>
                          <span className="text-xs font-semibold text-text">
                            {Math.max(1, Math.round(s.durationSeconds / 60))} min
                          </span>
                          <span className="text-[11px] text-text-muted">
                            {formatRelativeTime(s.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-text-muted">{s.notes}</p>
                      </div>
                      <button
                        type="button"
                        aria-label="Delete practice session"
                        onClick={() => handleDeleteSession(s.id)}
                        className="rounded-lg p-1 text-text-muted transition-colors hover:bg-rose-500/10 hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Section 4: Module Progress Tracker */}
      <ProgressTracker
        skillSlug="calligraphy"
        skillTitle={skill.title}
        modules={skill.modules}
      />

      {/* Section 5: Related Community Posts */}
      <RelatedCommunityPosts skillSlug="calligraphy" skillTitle={skill.title} />
    </div>
  );
}

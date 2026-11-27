'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Circle, Clock, LogIn, Sparkles, StickyNote } from 'lucide-react';
import { SkillModule, SkillProgress } from '@/types';
import { getSkill } from '@/config/skills';
import { getSkillProgress, toggleModuleComplete } from '@/lib/db/skillProgress';
import { useAuth } from '@/lib/hooks/useAuth';
import { useToastContext } from '@/components/ui/Toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/utils';

export interface ProgressTrackerProps {
  skillSlug: string;
  skillTitle?: string;
  modules?: SkillModule[];
  externalRefreshKey?: number;
  onProgressUpdated?: (progress: SkillProgress[]) => void;
  className?: string;
}

export function ProgressTracker({
  skillSlug,
  skillTitle: skillTitleProp,
  modules: modulesProp,
  externalRefreshKey = 0,
  onProgressUpdated,
  className,
}: ProgressTrackerProps) {
  const skillConfig = getSkill(skillSlug);
  const skillTitle = skillTitleProp ?? skillConfig?.title ?? skillSlug;
  const modules = modulesProp ?? skillConfig?.modules ?? [];
  const { user, loading: authLoading } = useAuth();
  const { addToast } = useToastContext();

  const [progressList, setProgressList] = useState<SkillProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  const loadProgress = useCallback(async () => {
    if (!user?.id) {
      setProgressList([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await getSkillProgress(user.id, skillSlug);
      setProgressList(data);
      onProgressUpdated?.(data);
    } finally {
      setLoading(false);
    }
  }, [user?.id, skillSlug, onProgressUpdated]);

  useEffect(() => {
    if (!authLoading) {
      loadProgress();
    }
  }, [authLoading, loadProgress, externalRefreshKey]);

  const progressMap = useMemo(() => {
    const map = new Map<string, SkillProgress>();
    for (const item of progressList) {
      map.set(item.module_id, item);
    }
    return map;
  }, [progressList]);

  const completedCount = useMemo(
    () => modules.filter(m => progressMap.get(m.id)?.completed).length,
    [modules, progressMap],
  );

  const percentage =
    modules.length > 0 ? Math.round((completedCount / modules.length) * 100) : 0;

  const handleToggle = async (mod: SkillModule) => {
    if (!user?.id) {
      addToast('info', 'Sign in to save progress', 'Create an account or use Demo Mode to track modules.');
      return;
    }
    const existing = progressMap.get(mod.id);
    const nextCompleted = !existing?.completed;
    setSavingId(mod.id);

    // Optimistic update
    const optimistic: SkillProgress = {
      id: existing?.id ?? `temp-${mod.id}`,
      user_id: user.id,
      skill_slug: skillSlug,
      module_id: mod.id,
      completed: nextCompleted,
      notes: existing?.notes,
      updated_at: new Date().toISOString(),
    };
    const nextList = existing
      ? progressList.map(p => (p.module_id === mod.id ? optimistic : p))
      : [...progressList, optimistic];
    setProgressList(nextList);

    const { error } = await toggleModuleComplete(
      user.id,
      skillSlug,
      mod.id,
      nextCompleted,
      existing?.notes,
    );
    setSavingId(null);

    if (error) {
      setProgressList(progressList);
      addToast('error', 'Could not save progress', error.message);
      return;
    }

    onProgressUpdated?.(nextList);
    addToast(
      nextCompleted ? 'success' : 'info',
      nextCompleted ? `Completed: ${mod.title}` : `Marked incomplete: ${mod.title}`,
      nextCompleted ? 'Great momentum on your adventure!' : undefined,
    );
  };

  const handleSaveNote = async (mod: SkillModule) => {
    if (!user?.id) return;
    const existing = progressMap.get(mod.id);
    const completed = existing?.completed ?? false;
    setSavingId(mod.id);

    const { error } = await toggleModuleComplete(
      user.id,
      skillSlug,
      mod.id,
      completed,
      noteDraft.trim(),
    );
    setSavingId(null);

    if (error) {
      addToast('error', 'Failed to save note', error.message);
      return;
    }

    const updatedItem: SkillProgress = {
      id: existing?.id ?? `sp-${mod.id}`,
      user_id: user.id,
      skill_slug: skillSlug,
      module_id: mod.id,
      completed,
      notes: noteDraft.trim(),
      updated_at: new Date().toISOString(),
    };
    const nextList = existing
      ? progressList.map(p => (p.module_id === mod.id ? updatedItem : p))
      : [...progressList, updatedItem];
    setProgressList(nextList);
    onProgressUpdated?.(nextList);
    setEditingNoteId(null);
    addToast('success', 'Module note saved');
  };

  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              {skillTitle} Progress Tracker
            </CardTitle>
            <CardDescription className="mt-1">
              Track your completed modules and personal study notes.
            </CardDescription>
          </div>
          <Badge variant={percentage === 100 ? 'success' : 'primary'}>
            {completedCount}/{modules.length} Modules ({percentage}%)
          </Badge>
        </div>

        {/* Progress Bar */}
        <div className="mt-3 space-y-1.5">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-border/60">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-500',
                percentage === 100 ? 'bg-emerald-500' : 'bg-primary',
              )}
              style={{ width: `${percentage}%` }}
            />
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {!authLoading && !user && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/25 bg-primary/5 p-3.5 text-sm">
            <p className="text-text-muted">
              Sign in to save your module progress and notes across sessions.
            </p>
            <Link href="/auth">
              <Button size="sm" variant="primary" leftIcon={<LogIn className="h-4 w-4" />}>
                Sign In
              </Button>
            </Link>
          </div>
        )}

        {loading ? (
          <div className="space-y-2.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" rounded="xl" />
            ))}
          </div>
        ) : (
          <div className="space-y-2.5">
            {modules.map((mod, idx) => {
              const entry = progressMap.get(mod.id);
              const isCompleted = Boolean(entry?.completed);
              const isSaving = savingId === mod.id;
              const isEditingNote = editingNoteId === mod.id;

              return (
                <div
                  key={mod.id}
                  className={cn(
                    'rounded-xl border p-3.5 transition-all',
                    isCompleted
                      ? 'border-emerald-500/35 bg-emerald-500/5'
                      : 'border-border bg-bg/50 hover:border-primary/35',
                  )}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleToggle(mod)}
                      aria-label={
                        isCompleted ? `Mark ${mod.title} incomplete` : `Mark ${mod.title} complete`
                      }
                      className={cn(
                        'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-transform active:scale-90',
                        isCompleted
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-text-muted hover:text-primary',
                        isSaving && 'opacity-50',
                      )}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : (
                        <Circle className="h-5 w-5" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggle(mod)}
                          className={cn(
                            'text-left text-sm font-semibold transition-colors',
                            isCompleted ? 'text-text line-through decoration-emerald-500/60' : 'text-text',
                          )}
                        >
                          {idx + 1}. {mod.title}
                        </button>

                        <div className="flex items-center gap-2">
                          {mod.estimatedMinutes > 0 && (
                            <span className="inline-flex items-center gap-1 text-xs text-text-muted">
                              <Clock className="h-3 w-3" />
                              {mod.estimatedMinutes}m
                            </span>
                          )}
                          {user && (
                            <button
                              type="button"
                              onClick={() => {
                                if (isEditingNote) {
                                  setEditingNoteId(null);
                                } else {
                                  setEditingNoteId(mod.id);
                                  setNoteDraft(entry?.notes ?? '');
                                }
                              }}
                              className={cn(
                                'inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs transition-colors',
                                entry?.notes
                                  ? 'bg-primary/10 text-primary'
                                  : 'text-text-muted hover:bg-border/40 hover:text-text',
                              )}
                            >
                              <StickyNote className="h-3 w-3" />
                              {entry?.notes ? 'Note' : 'Add Note'}
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="mt-0.5 text-xs text-text-muted">{mod.description}</p>

                      {entry?.notes && !isEditingNote && (
                        <p className="mt-2 rounded-lg border border-border/70 bg-surface px-2.5 py-1.5 text-xs text-text">
                          {entry.notes}
                        </p>
                      )}

                      {isEditingNote && (
                        <div className="mt-2.5 space-y-2">
                          <textarea
                            value={noteDraft}
                            onChange={e => setNoteDraft(e.target.value)}
                            rows={2}
                            placeholder="Write a quick practice note or takeaway..."
                            className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-text focus:border-primary focus:outline-none"
                          />
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="primary"
                              isLoading={isSaving}
                              onClick={() => handleSaveNote(mod)}
                            >
                              Save Note
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setEditingNoteId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Circle,
  CloudOff,
  ListTodo,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { getTodayYmd } from '@/lib/cycleUtils';
import { getSupabaseClient, isMockMode } from '@/lib/db/client';
import { isBrowserOnline, useNetworkStatus } from '@/lib/network';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

export interface ChecklistTask {
  id: string;
  text: string;
  completed: boolean;
  completedAt?: string;   // ISO timestamp
  completedDate?: string; // YYYY-MM-DD local date
  createdAt: string;
  updatedAt?: string;
}

interface ChecklistCachePayload {
  tasks: ChecklistTask[];
  dirty: boolean;
  updatedAt: string;
}

export interface ProfileChecklistProps {
  userId?: string;
}

const CHECKLIST_CACHE_PREFIX = 'ah_checklist_cache_';
const LEGACY_CHECKLIST_PREFIX = 'handbook-profile-checklist-';
const REMOTE_SKILL_SLUG = 'calligraphy';
const REMOTE_MODULE_ID = '__daily_checklist__';

function formatCompletionTime(iso?: string): string {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

function cleanTasksForToday(list: ChecklistTask[], todayYmd: string): ChecklistTask[] {
  return list.filter(t => !t.completed || t.completedDate === todayYmd);
}

function readChecklistCache(userId?: string, todayYmd = getTodayYmd()): ChecklistCachePayload {
  if (typeof window === 'undefined') {
    return { tasks: [], dirty: false, updatedAt: new Date(0).toISOString() };
  }
  const cacheKey = `${CHECKLIST_CACHE_PREFIX}${userId ?? 'guest'}`;
  const legacyKey = `${LEGACY_CHECKLIST_PREFIX}${userId ?? 'guest'}`;

  try {
    const raw = window.localStorage.getItem(cacheKey);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ChecklistCachePayload>;
      const rawTasks = Array.isArray(parsed.tasks) ? parsed.tasks : [];
      const cleaned = cleanTasksForToday(rawTasks, todayYmd);
      return {
        tasks: cleaned,
        dirty: Boolean(parsed.dirty),
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      };
    }

    // Migrate legacy checklist storage seamlessly on first read
    const legacyRaw = window.localStorage.getItem(legacyKey);
    if (legacyRaw) {
      const legacyParsed = JSON.parse(legacyRaw);
      const rawTasks = Array.isArray(legacyParsed) ? (legacyParsed as ChecklistTask[]) : [];
      const cleaned = cleanTasksForToday(rawTasks, todayYmd);
      const payload: ChecklistCachePayload = {
        tasks: cleaned,
        dirty: cleaned.length > 0 && Boolean(userId) && !isMockMode,
        updatedAt: new Date().toISOString(),
      };
      window.localStorage.setItem(cacheKey, JSON.stringify(payload));
      return payload;
    }
  } catch {
    // Ignore storage read errors
  }

  return { tasks: [], dirty: false, updatedAt: new Date(0).toISOString() };
}

function writeChecklistCache(userId: string | undefined, payload: ChecklistCachePayload): void {
  if (typeof window === 'undefined') return;
  const cacheKey = `${CHECKLIST_CACHE_PREFIX}${userId ?? 'guest'}`;
  try {
    window.localStorage.setItem(cacheKey, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function ProfileChecklist({ userId }: ProfileChecklistProps) {
  const { isOnline } = useNetworkStatus();
  const todayYmd = getTodayYmd();

  const [tasks, setTasks] = useState<ChecklistTask[]>([]);
  const [newTaskText, setNewTaskText] = useState('');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [dirty, setDirty] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const syncLockRef = useRef(false);
  const latestPayloadRef = useRef<ChecklistCachePayload>({
    tasks: [],
    dirty: false,
    updatedAt: new Date(0).toISOString(),
  });

  const syncWithSupabase = useCallback(
    async (explicitPayload?: ChecklistCachePayload) => {
      if (!userId || isMockMode || !isBrowserOnline() || syncLockRef.current) {
        return;
      }
      const client = getSupabaseClient();
      if (!client) return;

      syncLockRef.current = true;
      setSyncing(true);

      try {
        const local = explicitPayload ?? readChecklistCache(userId, getTodayYmd());
        latestPayloadRef.current = local;

        const { data: remoteRow, error: fetchError } = await client
          .from('skill_progress')
          .select('notes, updated_at')
          .eq('user_id', userId)
          .eq('skill_slug', REMOTE_SKILL_SLUG)
          .eq('module_id', REMOTE_MODULE_ID)
          .maybeSingle();

        if (fetchError) {
          return;
        }

        let remoteTasks: ChecklistTask[] = [];
        let remoteUpdatedAt = new Date(0).toISOString();

        if (remoteRow && typeof remoteRow.notes === 'string' && remoteRow.notes.trim()) {
          try {
            const parsedNotes = JSON.parse(remoteRow.notes) as {
              tasks?: ChecklistTask[];
              updatedAt?: string;
            };
            if (Array.isArray(parsedNotes.tasks)) {
              remoteTasks = cleanTasksForToday(parsedNotes.tasks, getTodayYmd());
            }
            if (typeof parsedNotes.updatedAt === 'string') {
              remoteUpdatedAt = parsedNotes.updatedAt;
            } else if (typeof remoteRow.updated_at === 'string') {
              remoteUpdatedAt = remoteRow.updated_at;
            }
          } catch {
            // Ignore malformed remote note payload
          }
        }

        // Re-read current local state in case user edited while fetch was in flight
        const currentLocal = readChecklistCache(userId, getTodayYmd());
        const shouldPushLocal =
          currentLocal.dirty ||
          (currentLocal.tasks.length > 0 &&
            new Date(currentLocal.updatedAt).getTime() >= new Date(remoteUpdatedAt).getTime());

        if (shouldPushLocal) {
          const pushTimestamp =
            currentLocal.updatedAt && new Date(currentLocal.updatedAt).getTime() > 0
              ? currentLocal.updatedAt
              : new Date().toISOString();

          const { error: upsertError } = await client.from('skill_progress').upsert(
            {
              user_id: userId,
              skill_slug: REMOTE_SKILL_SLUG,
              module_id: REMOTE_MODULE_ID,
              completed: false,
              notes: JSON.stringify({
                tasks: currentLocal.tasks,
                updatedAt: pushTimestamp,
              }),
              updated_at: pushTimestamp,
            },
            { onConflict: 'user_id,skill_slug,module_id' },
          );

          if (!upsertError) {
            const cleanPayload: ChecklistCachePayload = {
              tasks: currentLocal.tasks,
              dirty: false,
              updatedAt: pushTimestamp,
            };
            writeChecklistCache(userId, cleanPayload);
            latestPayloadRef.current = cleanPayload;
            setDirty(false);
          }
        } else if (
          remoteRow &&
          new Date(remoteUpdatedAt).getTime() > new Date(currentLocal.updatedAt).getTime()
        ) {
          const syncedPayload: ChecklistCachePayload = {
            tasks: remoteTasks,
            dirty: false,
            updatedAt: remoteUpdatedAt,
          };
          writeChecklistCache(userId, syncedPayload);
          latestPayloadRef.current = syncedPayload;
          setTasks(remoteTasks);
          setDirty(false);
        }
      } catch {
        // Keep local cache intact on transient network failure
      } finally {
        syncLockRef.current = false;
        setSyncing(false);
      }
    },
    [userId],
  );

  // Hydrate immediately from local cache on mount / userId change
  useEffect(() => {
    const cached = readChecklistCache(userId, todayYmd);
    latestPayloadRef.current = cached;
    setTasks(cached.tasks);
    setDirty(cached.dirty);
    setLoaded(true);

    if (userId && !isMockMode && isBrowserOnline()) {
      void syncWithSupabase(cached);
    }
  }, [userId, todayYmd, syncWithSupabase]);

  // Auto-sync whenever browser transitions back online
  useEffect(() => {
    if (!isOnline || !userId || isMockMode) return;
    void syncWithSupabase();
  }, [isOnline, userId, syncWithSupabase]);

  const persistTasks = (next: ChecklistTask[]) => {
    const nowIso = new Date().toISOString();
    const cleaned = cleanTasksForToday(next, getTodayYmd());
    const needsSync = Boolean(userId) && !isMockMode;
    const payload: ChecklistCachePayload = {
      tasks: cleaned,
      dirty: needsSync,
      updatedAt: nowIso,
    };

    latestPayloadRef.current = payload;
    setTasks(cleaned);
    setDirty(needsSync);
    writeChecklistCache(userId, payload);

    if (needsSync && isBrowserOnline()) {
      void syncWithSupabase(payload);
    }
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskText.trim();
    if (!trimmed) return;
    const nowIso = new Date().toISOString();
    const item: ChecklistTask = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text: trimmed,
      completed: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    persistTasks([item, ...tasks]);
    setNewTaskText('');
  };

  const handleToggleTask = (taskId: string) => {
    const nowIso = new Date().toISOString();
    const today = getTodayYmd();
    const next = tasks.map(t => {
      if (t.id !== taskId) return t;
      if (t.completed) {
        return {
          ...t,
          completed: false,
          completedAt: undefined,
          completedDate: undefined,
          updatedAt: nowIso,
        };
      }
      return {
        ...t,
        completed: true,
        completedAt: nowIso,
        completedDate: today,
        updatedAt: nowIso,
      };
    });
    if (editingTaskId === taskId) {
      setEditingTaskId(null);
      setEditingText('');
    }
    persistTasks(next);
  };

  const startEditingTask = (task: ChecklistTask) => {
    setEditingTaskId(task.id);
    setEditingText(task.text);
  };

  const cancelEditingTask = () => {
    setEditingTaskId(null);
    setEditingText('');
  };

  const saveEditingTask = (taskId: string) => {
    const trimmed = editingText.trim();
    if (!trimmed) return;
    const nowIso = new Date().toISOString();
    const next = tasks.map(t =>
      t.id === taskId ? { ...t, text: trimmed, updatedAt: nowIso } : t,
    );
    setEditingTaskId(null);
    setEditingText('');
    persistTasks(next);
  };

  const handleDeleteTask = (taskId: string) => {
    if (editingTaskId === taskId) {
      cancelEditingTask();
    }
    persistTasks(tasks.filter(t => t.id !== taskId));
  };

  const handleClearDone = () => {
    persistTasks(tasks.filter(t => !t.completed));
  };

  const todoTasks = useMemo(() => tasks.filter(t => !t.completed), [tasks]);
  const doneTodayTasks = useMemo(
    () => tasks.filter(t => t.completed && t.completedDate === todayYmd),
    [tasks, todayYmd],
  );

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ListTodo className="h-5 w-5 text-primary" />
            <CardTitle>Daily Checklist</CardTitle>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {dirty && (
              <Badge variant="warning" size="sm" title="Changes saved locally and will sync when online">
                <CloudOff className="h-3 w-3" />
                {syncing ? 'Syncing…' : 'Pending sync'}
              </Badge>
            )}
            <Badge variant="outline" size="sm">
              {todoTasks.length} To-Do
            </Badge>
            <Badge variant="success" size="sm">
              {doneTodayTasks.length} Done Today
            </Badge>
          </div>
        </div>
        <CardDescription>
          Capture quick daily actions and review everything you checked off today.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex-1 space-y-5">
        {/* Add Task Input */}
        <form onSubmit={handleAddTask} className="w-full max-w-full flex items-center gap-2">
          <input
            type="text"
            value={newTaskText}
            onChange={e => setNewTaskText(e.target.value)}
            placeholder="Add a task for today..."
            aria-label="New task"
            className="flex-1 min-w-0 w-full rounded-xl border border-border bg-bg px-3.5 py-2 text-sm text-text placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          <Button
            type="submit"
            variant="primary"
            size="sm"
            className="shrink-0 whitespace-nowrap"
            leftIcon={<Plus className="h-4 w-4 shrink-0" />}
          >
            Add
          </Button>
        </form>

        {/* To-Do List */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
            To-Do ({todoTasks.length})
          </h3>

          {!loaded ? null : todoTasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-bg/50 px-4 py-5 text-center text-xs text-text-muted">
              No pending tasks. Add one above to stay focused!
            </div>
          ) : (
            <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
              {todoTasks.map(task => {
                const isEditing = editingTaskId === task.id;
                return (
                  <div
                    key={task.id}
                    className="group flex items-center justify-between gap-2 rounded-xl border border-border bg-bg/60 px-3 py-2.5 transition-colors hover:border-primary/40"
                  >
                    {isEditing ? (
                      <form
                        onSubmit={e => {
                          e.preventDefault();
                          saveEditingTask(task.id);
                        }}
                        className="flex flex-1 items-center gap-1.5 min-w-0"
                      >
                        <input
                          type="text"
                          value={editingText}
                          onChange={e => setEditingText(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Escape') {
                              e.preventDefault();
                              cancelEditingTask();
                            }
                          }}
                          autoFocus
                          aria-label={`Edit ${task.text}`}
                          className="flex-1 min-w-0 rounded-lg border border-primary/50 bg-surface px-2.5 py-1 text-sm text-text focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                        <button
                          type="submit"
                          aria-label="Save task edit"
                          className="rounded-lg p-1.5 text-emerald-500 hover:bg-emerald-500/10"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={cancelEditingTask}
                          aria-label="Cancel task edit"
                          className="rounded-lg p-1.5 text-text-muted hover:bg-border/40 hover:text-text"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleToggleTask(task.id)}
                          className="flex flex-1 items-center gap-2.5 text-left min-w-0"
                        >
                          <Circle className="h-4 w-4 shrink-0 text-text-muted transition-colors group-hover:text-primary" />
                          <span className="truncate text-sm text-text">{task.text}</span>
                        </button>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditingTask(task)}
                            aria-label={`Edit ${task.text}`}
                            title="Edit task"
                            className="rounded-lg p-1 text-text-muted transition-colors hover:bg-primary/10 hover:text-primary"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTask(task.id)}
                            aria-label={`Delete ${task.text}`}
                            className="rounded-lg p-1 text-text-muted transition-colors hover:bg-rose-500/10 hover:text-rose-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Done Today List */}
        <div className="space-y-2 border-t border-border pt-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-muted">
              <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
              Done Today ({doneTodayTasks.length})
            </h3>
            {doneTodayTasks.length > 0 && (
              <Button variant="ghost" size="sm" onClick={handleClearDone}>
                Clear Done
              </Button>
            )}
          </div>

          {doneTodayTasks.length === 0 ? (
            <p className="text-xs text-text-muted">
              Completed tasks automatically move here with a timestamp.
            </p>
          ) : (
            <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
              {doneTodayTasks.map(task => (
                <div
                  key={task.id}
                  className={cn(
                    'flex items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => handleToggleTask(task.id)}
                    title="Undo completion"
                    className="flex flex-1 items-center gap-2.5 text-left min-w-0"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                    <span className="truncate text-sm line-through text-text-muted">
                      {task.text}
                    </span>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {task.completedAt && (
                      <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                        {formatCompletionTime(task.completedAt)}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleToggleTask(task.id)}
                      aria-label={`Undo ${task.text}`}
                      title="Move back to To-Do"
                      className="rounded-lg p-1 text-text-muted hover:bg-surface hover:text-text"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTask(task.id)}
                      aria-label={`Delete ${task.text}`}
                      className="rounded-lg p-1 text-text-muted hover:bg-rose-500/10 hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

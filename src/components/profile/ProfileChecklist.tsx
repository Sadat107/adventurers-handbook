'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  ListTodo,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { getTodayYmd } from '@/lib/cycleUtils';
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
}

export interface ProfileChecklistProps {
  userId?: string;
}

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

export function ProfileChecklist({ userId }: ProfileChecklistProps) {
  const storageKey = `handbook-profile-checklist-${userId ?? 'guest'}`;
  const todayYmd = getTodayYmd();

  const [tasks, setTasks] = useState<ChecklistTask[]>([]);
  const [newTaskText, setNewTaskText] = useState('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as ChecklistTask[];
        // Keep active to-do tasks + tasks completed today
        const cleaned = parsed.filter(
          t => !t.completed || t.completedDate === todayYmd,
        );
        setTasks(cleaned);
        if (cleaned.length !== parsed.length) {
          window.localStorage.setItem(storageKey, JSON.stringify(cleaned));
        }
      } else {
        setTasks([]);
      }
    } catch {
      setTasks([]);
    } finally {
      setLoaded(true);
    }
  }, [storageKey, todayYmd]);

  const persistTasks = (next: ChecklistTask[]) => {
    setTasks(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
    }
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskText.trim();
    if (!trimmed) return;
    const item: ChecklistTask = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text: trimmed,
      completed: false,
      createdAt: new Date().toISOString(),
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
        return { ...t, completed: false, completedAt: undefined, completedDate: undefined };
      }
      return { ...t, completed: true, completedAt: nowIso, completedDate: today };
    });
    persistTasks(next);
  };

  const handleDeleteTask = (taskId: string) => {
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
          <div className="flex items-center gap-1.5">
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
              {todoTasks.map(task => (
                <div
                  key={task.id}
                  className="group flex items-center justify-between gap-2 rounded-xl border border-border bg-bg/60 px-3 py-2.5 transition-colors hover:border-primary/40"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleTask(task.id)}
                    className="flex flex-1 items-center gap-2.5 text-left min-w-0"
                  >
                    <Circle className="h-4 w-4 shrink-0 text-text-muted transition-colors group-hover:text-primary" />
                    <span className="truncate text-sm text-text">{task.text}</span>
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
              ))}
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

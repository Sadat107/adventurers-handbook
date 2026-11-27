'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Award, CheckCircle2, Clock, Compass, Layers } from 'lucide-react';
import { skills } from '@/config/skills';
import { SkillProgress } from '@/types';
import { getAllSkillProgress } from '@/lib/db/skillProgress';
import { useAuth } from '@/lib/hooks/useAuth';
import { useLanguage } from '@/context/LanguageContext';
import { PageShell } from '@/components/layout/PageShell';
import { SkillCard } from '@/components/skills/SkillCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

export default function AllSkillsPage() {
  const { user, loading: authLoading } = useAuth();
  const { t } = useLanguage();
  const [progressList, setProgressList] = useState<SkillProgress[]>([]);

  useEffect(() => {
    if (authLoading || !user?.id) {
      setProgressList([]);
      return;
    }
    getAllSkillProgress(user.id).then(setProgressList);
  }, [authLoading, user?.id]);

  const completedBySkill = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const item of progressList) {
      if (item.completed) {
        if (!map.has(item.skill_slug)) map.set(item.skill_slug, new Set());
        map.get(item.skill_slug)!.add(item.module_id);
      }
    }
    return map;
  }, [progressList]);

  const totalModules = useMemo(
    () => skills.reduce((sum, s) => sum + s.modules.length, 0),
    [],
  );

  const completedCount = useMemo(
    () =>
      skills.reduce((sum, s) => sum + (completedBySkill.get(s.slug)?.size ?? 0), 0),
    [completedBySkill],
  );

  const overallPercent =
    totalModules > 0 ? Math.round((completedCount / totalModules) * 100) : 0;

  return (
    <PageShell>
      <div className="space-y-8">
        {/* Header */}
        <section className="flex flex-col gap-4 rounded-3xl border border-border bg-gradient-to-br from-primary/10 via-surface to-accent/10 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="space-y-2">
            <Badge variant="primary" size="sm">
              <Compass className="h-3.5 w-3.5" />
              Curriculum Overview
            </Badge>
            <h1 className="text-3xl font-bold tracking-tight text-text">{t('skills.title')}</h1>
            <p className="max-w-xl text-sm text-text-muted">{t('skills.subtitle')}</p>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-2xl border border-border bg-surface px-4 py-3 text-center">
              <p className="text-xs text-text-muted">Completed</p>
              <p className="mt-0.5 flex items-center gap-1 text-lg font-bold text-text">
                <Award className="h-4 w-4 text-primary" />
                {user ? `${completedCount}/${totalModules} (${overallPercent}%)` : `${totalModules} Modules`}
              </p>
            </div>
            {!user && (
              <Link href="/auth">
                <Button variant="primary" size="sm">
                  Sign In to Track
                </Button>
              </Link>
            )}
          </div>
        </section>

        {/* Skill Cards Grid */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {skills.map((skill, idx) => (
            <SkillCard
              key={skill.slug}
              skill={skill}
              completedModules={completedBySkill.get(skill.slug)?.size ?? 0}
              isLoggedIn={Boolean(user)}
              index={idx}
            />
          ))}
        </div>

        {/* Module Roadmap Matrix */}
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-text">Module Curriculum Map</h2>
            <p className="text-sm text-text-muted">
              Preview all modules inside each branch and jump straight in.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {skills.map(skill => {
              const doneSet = completedBySkill.get(skill.slug) ?? new Set<string>();
              return (
                <Card key={skill.slug}>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="flex items-center gap-2">
                        <Layers className="h-4 w-4 text-primary" />
                        {skill.title}
                      </CardTitle>
                      <Link href={`/skills/${skill.slug}`}>
                        <Button size="sm" variant="outline">
                          Open Studio
                        </Button>
                      </Link>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-2">
                    {skill.modules.map((mod, idx) => {
                      const isDone = doneSet.has(mod.id);
                      return (
                        <div
                          key={mod.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-bg/50 px-3 py-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <CheckCircle2
                              className={
                                isDone
                                  ? 'h-4 w-4 shrink-0 text-emerald-500'
                                  : 'h-4 w-4 shrink-0 text-border'
                              }
                            />
                            <span className="truncate font-medium text-text">
                              {idx + 1}. {mod.title}
                            </span>
                          </div>
                          {mod.estimatedMinutes > 0 && (
                            <span className="inline-flex shrink-0 items-center gap-1 text-text-muted">
                              <Clock className="h-3 w-3" />
                              {mod.estimatedMinutes}m
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      </div>
    </PageShell>
  );
}

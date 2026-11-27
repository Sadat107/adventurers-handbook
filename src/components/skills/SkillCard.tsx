'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChefHat,
  Clock,
  Dumbbell,
  Layers,
  Paintbrush,
  PenLine,
} from 'lucide-react';
import { SkillConfig } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  PenLine,
  BookOpen,
  Dumbbell,
  ChefHat,
  Paintbrush,
};

export interface SkillCardProps {
  skill: SkillConfig;
  completedModules?: number;
  isLoggedIn?: boolean;
  index?: number;
  className?: string;
}

export function SkillCard({
  skill,
  completedModules = 0,
  isLoggedIn = false,
  index = 0,
  className,
}: SkillCardProps) {
  const Icon = iconMap[skill.icon] ?? BookOpen;
  const totalModules = skill.modules.length;
  const percentage =
    totalModules > 0 ? Math.min(100, Math.round((completedModules / totalModules) * 100)) : 0;
  const totalMinutes = skill.modules.reduce((acc, m) => acc + (m.estimatedMinutes || 0), 0);
  const hoursLabel =
    totalMinutes >= 60
      ? `${(totalMinutes / 60).toFixed(totalMinutes % 60 === 0 ? 0 : 1)}h`
      : `${totalMinutes}m`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.06, ease: 'easeOut' }}
      whileHover={{ y: -4 }}
      className={cn('h-full', className)}
    >
      <Link
        href={`/skills/${skill.slug}`}
        className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition-all duration-200 hover:border-primary/45 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {/* Gradient Header */}
        <div className={cn('relative overflow-hidden bg-gradient-to-br p-5 sm:p-6', skill.gradient)}>
          <div className="flex items-start justify-between gap-3">
            <div
              className={cn(
                'flex h-12 w-12 items-center justify-center rounded-2xl bg-white/85 shadow-sm backdrop-blur-sm transition-transform duration-300 group-hover:scale-110 dark:bg-black/35',
                skill.color,
              )}
            >
              <Icon className="h-6 w-6" />
            </div>

            {isLoggedIn ? (
              <Badge
                variant={percentage === 100 ? 'success' : 'default'}
                size="sm"
                className="bg-white/85 backdrop-blur-sm dark:bg-black/40"
              >
                {percentage === 100 && <CheckCircle2 className="h-3 w-3" />}
                {percentage}% Complete
              </Badge>
            ) : (
              <Badge
                variant="outline"
                size="sm"
                className="border-black/10 bg-white/75 text-gray-700 backdrop-blur-sm dark:border-white/15 dark:bg-black/30 dark:text-gray-200"
              >
                {totalModules} Modules
              </Badge>
            )}
          </div>

          <h3 className="mt-4 text-xl font-bold tracking-tight text-gray-900 dark:text-white">
            {skill.title}
          </h3>
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
          <p className="text-sm leading-relaxed text-text-muted">{skill.description}</p>

          <div className="mt-5 space-y-3">
            {/* Progress bar if logged in */}
            {isLoggedIn && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-text-muted">
                    {completedModules} of {totalModules} modules
                  </span>
                  <span className="font-semibold text-primary">{percentage}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-border/60">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${percentage}%` }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                    className={cn(
                      'h-full rounded-full',
                      percentage === 100 ? 'bg-emerald-500' : 'bg-primary',
                    )}
                  />
                </div>
              </div>
            )}

            {/* Meta Footer */}
            <div className="flex items-center justify-between border-t border-border pt-3.5 text-xs text-text-muted">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1 font-medium">
                  <Layers className="h-3.5 w-3.5 text-primary" />
                  {totalModules} modules
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  ~{hoursLabel}
                </span>
              </div>

              <span className="inline-flex items-center gap-1 font-semibold text-primary transition-transform duration-200 group-hover:translate-x-1">
                Explore
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

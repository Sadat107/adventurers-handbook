'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Compass } from 'lucide-react';
import { getSkill } from '@/config/skills';
import { PageShell } from '@/components/layout/PageShell';
import { CalligraphyBranch } from '@/components/skills/calligraphy/CalligraphyBranch';
import { QuranicArabicBranch } from '@/components/skills/quranic-arabic/QuranicArabicBranch';
import { WorkoutBranch } from '@/components/skills/workout/WorkoutBranch';
import { CulinaryBranch } from '@/components/skills/culinary/CulinaryBranch';
import { PaintingSketchingBranch } from '@/components/skills/painting-sketching/PaintingSketchingBranch';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';

export default function SkillDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = typeof params?.slug === 'string' ? params.slug : '';
  const skill = getSkill(slug);

  const renderBranch = () => {
    switch (slug) {
      case 'calligraphy':
        return <CalligraphyBranch />;
      case 'quranic-arabic':
        return <QuranicArabicBranch />;
      case 'workout':
        return <WorkoutBranch />;
      case 'culinary':
        return <CulinaryBranch />;
      case 'painting-sketching':
        return <PaintingSketchingBranch />;
      default:
        return (
          <Card>
            <CardContent className="mt-0 flex flex-col items-center justify-center py-14 text-center">
              <Compass className="h-10 w-10 text-text-muted" />
              <h1 className="mt-4 text-xl font-bold text-text">Skill Branch Not Found</h1>
              <p className="mt-1.5 max-w-md text-sm text-text-muted">
                We couldn&apos;t find a skill branch matching &ldquo;{slug}&rdquo;. Return to the
                skills hub to choose an active discipline.
              </p>
              <Link href="/skills" className="mt-5">
                <Button variant="primary" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                  Back to All Skills
                </Button>
              </Link>
            </CardContent>
          </Card>
        );
    }
  };

  return (
    <PageShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/skills"
            className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-text-muted transition-colors hover:bg-surface hover:text-text"
          >
            <ArrowLeft className="h-4 w-4" />
            All Skills
          </Link>

          {skill && (
            <span className="text-xs font-medium text-text-muted">
              {skill.modules.length} Tracked Modules
            </span>
          )}
        </div>

        {renderBranch()}
      </div>
    </PageShell>
  );
}

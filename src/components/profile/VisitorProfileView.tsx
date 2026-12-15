'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Award, Layers, Lock, ShieldAlert, User as UserIcon } from 'lucide-react';
import { PublicProfileView, ReactionType } from '@/types';
import { skills } from '@/config/skills';
import { getVisitorProfileView } from '@/lib/db/privacy';
import {
  applyReactionOptimisticUpdate,
  attachPostReactionSummaries,
  getUserBookmarks,
  togglePostBookmark,
  togglePostReaction,
} from '@/lib/db/posts';
import { mockProfile } from '@/lib/db/mock/mockData';
import { useAuth } from '@/lib/hooks/useAuth';
import { useToastContext } from '@/components/ui/Toast';
import { PageShell } from '@/components/layout/PageShell';
import { MasonryGrid } from '@/components/board/MasonryGrid';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { formatDate } from '@/lib/utils';

export interface VisitorProfileViewProps {
  username: string;
}

export function VisitorProfileView({ username }: VisitorProfileViewProps) {
  const { user, loading: authLoading, isMockMode } = useAuth();
  const { addToast } = useToastContext();
  const viewerId = user?.id ?? (isMockMode ? mockProfile.id : undefined);

  const [profileView, setProfileView] = useState<PublicProfileView | null>(null);
  const [loading, setLoading] = useState(true);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);

  const loadVisitorData = useCallback(async () => {
    setLoading(true);
    try {
      const [view, bookmarks] = await Promise.all([
        getVisitorProfileView(username, viewerId),
        viewerId ? getUserBookmarks(viewerId) : Promise.resolve([]),
      ]);
      if (view && view.posts.length > 0) {
        const hydratedPosts = await attachPostReactionSummaries(view.posts, viewerId);
        setProfileView({ ...view, posts: hydratedPosts });
      } else {
        setProfileView(view);
      }
      setBookmarkedIds(bookmarks);
    } finally {
      setLoading(false);
    }
  }, [username, viewerId]);

  useEffect(() => {
    if (!authLoading) {
      void loadVisitorData();
    }
  }, [authLoading, loadVisitorData]);

  const handleReact = async (postId: string, reactionType: ReactionType) => {
    if (!viewerId) {
      addToast('info', 'Sign in to react', 'Sign in to react to community posts.');
      return;
    }
    const prevPost = profileView?.posts.find(p => p.id === postId);
    setProfileView(prev =>
      prev
        ? {
            ...prev,
            posts: prev.posts.map(p =>
              p.id === postId ? applyReactionOptimisticUpdate(p, reactionType) : p,
            ),
          }
        : prev,
    );
    const { error } = await togglePostReaction(viewerId, postId, reactionType);
    if (error) {
      if (prevPost) {
        setProfileView(prev =>
          prev
            ? {
                ...prev,
                posts: prev.posts.map(p => (p.id === postId ? prevPost : p)),
              }
            : prev,
        );
      }
      addToast('error', 'Action failed', error.message);
    }
  };

  const handleToggleBookmark = async (postId: string) => {
    if (!viewerId) {
      addToast('info', 'Sign in to bookmark', 'Sign in to save posts to your bookmarks.');
      return;
    }
    const currentlyBookmarked = bookmarkedIds.includes(postId);
    setBookmarkedIds(prev =>
      currentlyBookmarked ? prev.filter(id => id !== postId) : [...prev, postId],
    );
    await togglePostBookmark(viewerId, postId, currentlyBookmarked);
  };

  const skillMastery = useMemo(() => {
    if (!profileView || !profileView.show_skills) return [];
    return skills.map(skill => {
      const completed = profileView.skill_progress.filter(
        sp => sp.skill_slug === skill.slug && sp.completed,
      ).length;
      const total = skill.modules.length;
      const pct = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;
      return {
        slug: skill.slug,
        title: skill.title,
        completed,
        total,
        pct,
      };
    });
  }, [profileView]);

  const isOwnView = Boolean(viewerId && profileView && viewerId === profileView.id);

  return (
    <PageShell>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href="/board">
            <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Back to Board
            </Button>
          </Link>
          {isOwnView && (
            <Link href="/profile/settings">
              <Button variant="outline" size="sm">
                Edit Privacy Settings
              </Button>
            </Link>
          )}
        </div>

        {loading ? (
          <Card>
            <div className="flex items-center gap-4">
              <Skeleton className="h-16 w-16" rounded="full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-44" />
                <Skeleton className="h-4 w-28" />
              </div>
            </div>
          </Card>
        ) : !profileView ? (
          <Card className="text-center" padding="lg">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-border/40 text-text-muted">
              <UserIcon className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-text">User not found</h1>
            <p className="mt-1 text-sm text-text-muted">
              No adventurer profile matched @{username}.
            </p>
          </Card>
        ) : profileView.is_fully_private ? (
          <>
            <Card className="border-border">
              <div className="flex items-center gap-4">
                <UserAvatar src={undefined} username={profileView.username} size="lg" />
                <div>
                  <h1 className="text-xl font-bold text-text">@{profileView.username}</h1>
                  <p className="mt-0.5 text-xs text-text-muted">Adventurer Profile</p>
                </div>
              </div>
            </Card>

            <Card className="border-amber-500/30 bg-amber-500/5 text-center" padding="lg">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <Lock className="h-6 w-6" />
              </div>
              <p className="mt-3 text-base font-semibold text-text">
                This user has their profile private or hidden
              </p>
            </Card>
          </>
        ) : (
          <>
            {/* Profile Header */}
            <Card className="border-primary/20 bg-gradient-to-br from-surface via-surface to-primary/5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4 min-w-0">
                  <UserAvatar
                    src={profileView.avatar_url}
                    name={profileView.display_name}
                    username={profileView.username}
                    size="lg"
                  />
                  <div className="min-w-0 space-y-1">
                    {profileView.display_name ? (
                      <h1 className="truncate text-xl font-bold text-text sm:text-2xl">
                        {profileView.display_name}
                      </h1>
                    ) : (
                      <h1 className="truncate text-xl font-bold text-text sm:text-2xl">
                        @{profileView.username}
                      </h1>
                    )}

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-muted">
                      <span>@{profileView.username}</span>
                      <span>Joined {formatDate(profileView.created_at)}</span>
                    </div>

                    {profileView.bio && (
                      <p className="pt-1 whitespace-pre-wrap break-words text-sm text-text-muted leading-relaxed">
                        {profileView.bio}
                      </p>
                    )}
                  </div>
                </div>

                {!profileView.can_view_avatar && (
                  <Badge variant="outline" size="sm">
                    <ShieldAlert className="h-3 w-3" />
                    Avatar hidden
                  </Badge>
                )}
              </div>
            </Card>

            {/* Skill Mastery */}
            {profileView.show_skills && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Award className="h-5 w-5 text-primary" />
                    Skill Mastery
                  </CardTitle>
                  <CardDescription>
                    Modules completed across Adventurer&apos;s HandBook skill branches.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {skillMastery.map(item => (
                      <div
                        key={item.slug}
                        className="rounded-xl border border-border bg-bg/60 p-3.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <span className="font-semibold text-text">{item.title}</span>
                          <span className="text-xs font-medium text-primary">{item.pct}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-border/60">
                          <div
                            className="h-full rounded-full bg-primary transition-all"
                            style={{ width: `${item.pct}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-text-muted">
                          {item.completed} / {item.total} modules completed
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Visible Pins & Notes */}
            {profileView.show_pins && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Layers className="h-5 w-5 text-primary" />
                    Pins &amp; Notes ({profileView.posts.length})
                  </CardTitle>
                  <CardDescription>
                    Public and shared entries visible to you from @{profileView.username}.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <MasonryGrid
                    posts={profileView.posts}
                    currentUserId={viewerId}
                    bookmarkedIds={bookmarkedIds}
                    onToggleBookmark={handleToggleBookmark}
                    onReact={handleReact}
                    emptyTitle="No visible pins yet"
                    emptyDescription="This adventurer has not shared any pins visible to you yet."
                  />
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </PageShell>
  );
}

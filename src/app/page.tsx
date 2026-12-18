'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  FileText,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  PlusCircle,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { skills } from '@/config/skills';
import { Post, PostType, ReactionType, SkillProgress } from '@/types';
import { getAllSkillProgress } from '@/lib/db/skillProgress';
import {
  applyReactionOptimisticUpdate,
  deletePost,
  getPostReactionSummary,
  getPublicPosts,
  togglePostReaction,
} from '@/lib/db/posts';
import { mockProfile } from '@/lib/db/mock/mockData';
import { useAuth } from '@/lib/hooks/useAuth';
import { useNetworkStatus } from '@/lib/network';
import { useLanguage } from '@/context/LanguageContext';
import { useToastContext } from '@/components/ui/Toast';
import { PageShell } from '@/components/layout/PageShell';
import { SkillCard } from '@/components/skills/SkillCard';
import { CompactPostReactionControl } from '@/components/board/PostReactions';
import { PostModal } from '@/components/board/PostModal';
import { InstallPrompt } from '@/components/pwa/InstallPrompt';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { cn, formatRelativeTime } from '@/lib/utils';

const postTypeIcon: Record<PostType, React.ReactNode> = {
  pin: <ImageIcon className="h-3 w-3" />,
  note: <FileText className="h-3 w-3" />,
  hybrid: <Layers className="h-3 w-3" />,
};

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function HomePage() {
  const { user, loading: authLoading, isMockMode } = useAuth();
  const { t } = useLanguage();
  const { addToast } = useToastContext();
  const { isOffline } = useNetworkStatus();

  const greeting = (() => {
    const hour = new Date().getHours();
    if (hour < 12) return t('home.goodMorning');
    if (hour < 18) return t('home.goodAfternoon');
    return t('home.goodEvening');
  })();
  const effectiveUserId = user?.id ?? (isMockMode ? mockProfile.id : undefined);
  const [progressList, setProgressList] = useState<SkillProgress[]>([]);
  const [recentPosts, setRecentPosts] = useState<Post[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [openTrayPostId, setOpenTrayPostId] = useState<string | null>(null);

  const loadDashboardData = useCallback(async () => {
    setLoadingPosts(true);
    try {
      const [postsData, progressData] = await Promise.all([
        isOffline && !isMockMode
          ? Promise.resolve<Post[]>([])
          : getPublicPosts(undefined, effectiveUserId).catch(() => [] as Post[]),
        user?.id ? getAllSkillProgress(user.id).catch(() => [] as SkillProgress[]) : Promise.resolve([]),
      ]);
      setRecentPosts(postsData);
      setProgressList(progressData);
    } finally {
      setLoadingPosts(false);
    }
  }, [user?.id, effectiveUserId, isOffline, isMockMode]);

  const handleReact = async (postId: string, reactionType: ReactionType) => {
    if (!effectiveUserId) {
      addToast('info', 'Sign in to react', 'Sign in to react to community posts.');
      return;
    }
    const prevPost = recentPosts.find(p => p.id === postId);
    setRecentPosts(list =>
      list.map(p => (p.id === postId ? applyReactionOptimisticUpdate(p, reactionType) : p)),
    );
    const { error } = await togglePostReaction(effectiveUserId, postId, reactionType);
    if (error) {
      if (prevPost) {
        setRecentPosts(list => list.map(p => (p.id === postId ? prevPost : p)));
      }
      addToast('error', 'Action failed', error.message);
    }
  };

  useEffect(() => {
    if (!authLoading) {
      loadDashboardData();
    }
  }, [authLoading, loadDashboardData]);

  const completedBySkill = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of progressList) {
      if (item.completed) {
        map.set(item.skill_slug, (map.get(item.skill_slug) ?? 0) + 1);
      }
    }
    return map;
  }, [progressList]);

  const totalModules = useMemo(
    () => skills.reduce((sum, s) => sum + s.modules.length, 0),
    [],
  );

  const totalCompletedModules = useMemo(() => {
    return skills.reduce((sum, s) => {
      const count = completedBySkill.get(s.slug) ?? 0;
      return sum + Math.min(count, s.modules.length);
    }, 0);
  }, [completedBySkill]);

  const overallPercent =
    totalModules > 0 ? Math.round((totalCompletedModules / totalModules) * 100) : 0;

  const handleDeletePost = async (postId: string) => {
    const { error } = await deletePost(postId);
    if (error) {
      addToast('error', 'Failed to delete post', error.message);
      return;
    }
    setRecentPosts(prev => prev.filter(p => p.id !== postId));
    setSelectedPost(null);
    addToast('success', 'Post deleted');
  };

  const displayName = user?.full_name || user?.username || 'Adventurer';

  return (
    <PageShell>
      <div className="space-y-8">
        {/* Demo Mode Banner */}
        {isMockMode && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <p className="text-text">
                <span className="font-semibold">Demo Mode Active</span> — Progress, checklists, and
                community notes are saved locally in your browser.
              </p>
            </div>
            {!user && (
              <Link href="/auth">
                <Button size="sm" variant="outline">
                  Try Demo Login
                </Button>
              </Link>
            )}
          </div>
        )}

        {/* Personalized Hero Greeting */}
        <section className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-primary/10 via-surface to-accent/10 p-6 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl space-y-2.5">
              <Badge variant="primary" size="sm">
                <Compass className="h-3.5 w-3.5" />
                {t('home.hubBadge')}
              </Badge>
              <h1 className="text-3xl font-bold tracking-tight text-text sm:text-4xl">
                {greeting}, {displayName}
              </h1>
              <p className="text-sm leading-relaxed text-text-muted sm:text-base">
                {t('home.heroSubtitle')}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link href="/skills">
                <Button variant="primary" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  {t('home.browseSkills')}
                </Button>
              </Link>
              <Link href="/board?create=1">
                <Button variant="outline" leftIcon={<PlusCircle className="h-4 w-4" />}>
                  {t('home.createPinOrNote')}
                </Button>
              </Link>
            </div>
          </div>

          {/* Quick Stats Row */}
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-border/60 pt-5 sm:grid-cols-4">
            <div className="rounded-2xl border border-border bg-surface/85 p-3.5 backdrop-blur-sm">
              <p className="text-xs font-medium text-text-muted">{t('home.skillBranchesStat')}</p>
              <p className="mt-1 flex items-center gap-1.5 text-xl font-bold text-text">
                <Compass className="h-4 w-4 text-primary" />
                {skills.length}
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface/85 p-3.5 backdrop-blur-sm">
              <p className="text-xs font-medium text-text-muted">{t('home.modulesDoneStat')}</p>
              <p className="mt-1 flex items-center gap-1.5 text-xl font-bold text-text">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                {user ? `${totalCompletedModules}/${totalModules}` : `0/${totalModules}`}
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface/85 p-3.5 backdrop-blur-sm">
              <p className="text-xs font-medium text-text-muted">{t('home.overallMasteryStat')}</p>
              <p className="mt-1 flex items-center gap-1.5 text-xl font-bold text-primary">
                <Award className="h-4 w-4" />
                {user ? `${overallPercent}%` : '—'}
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface/85 p-3.5 backdrop-blur-sm">
              <p className="text-xs font-medium text-text-muted">{t('home.communityFeedStat')}</p>
              <p className="mt-1 flex items-center gap-1.5 text-xl font-bold text-text">
                <LayoutGrid className="h-4 w-4 text-accent" />
                {recentPosts.length} posts
              </p>
            </div>
          </div>
        </section>

        {/* PWA Install Prompt */}
        <InstallPrompt />

        {/* Config-Driven Skill Branches Grid */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-text sm:text-2xl">
                {t('home.yourSkillBranches')}
              </h2>
              <p className="text-sm text-text-muted">
                {t('home.yourSkillBranchesDesc')}
              </p>
            </div>
            <Link href="/skills" className="text-sm font-semibold text-primary hover:underline">
              {t('home.viewAllSkills')} →
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {skills.map((skill, idx) => (
              <SkillCard
                key={skill.slug}
                skill={skill}
                completedModules={completedBySkill.get(skill.slug) ?? 0}
                isLoggedIn={Boolean(user)}
                index={idx}
              />
            ))}
          </div>
        </section>

        {/* Quick Action Cards */}
        <section className="grid gap-4 sm:grid-cols-3">
          <Link href="/board?create=1" className="group">
            <Card hoverable className="h-full">
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                  <PlusCircle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-text group-hover:text-primary">
                    Capture Study Note or Pin
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-text-muted">
                    Save Markdown checklists, recipes, calligraphy references, or workout logs.
                  </p>
                </div>
              </div>
            </Card>
          </Link>

          <Link href="/board" className="group">
            <Card hoverable className="h-full">
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
                  <LayoutGrid className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-text group-hover:text-primary">
                    Explore Inspiration Board
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-text-muted">
                    Browse curated community pins, study notes, and skill-tagged blueprints.
                  </p>
                </div>
              </div>
            </Card>
          </Link>

          <Link href={user ? '/profile' : '/auth'} className="group">
            <Card hoverable className="h-full">
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                  <UserCheck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-text group-hover:text-primary">
                    {user ? 'Customize Profile & Themes' : 'Sign In to Sync Progress'}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-text-muted">
                    {user
                      ? 'Switch between 5 handcrafted themes and tailor your workout preferences.'
                      : 'Keep your modules, bookmarks, and notes synced across sessions.'}
                  </p>
                </div>
              </div>
            </Card>
          </Link>
        </section>

        {/* Recent Community Posts Preview */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-text sm:text-2xl">
                {t('home.recentHighlights')}
              </h2>
              <p className="text-sm text-text-muted">
                {t('home.recentHighlightsDesc')}
              </p>
            </div>
            <Link href="/board">
              <Button size="sm" variant="ghost" rightIcon={<ArrowRight className="h-4 w-4" />}>
                {t('home.openBoard')}
              </Button>
            </Link>
          </div>

          {loadingPosts ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-48 w-full" rounded="2xl" />
              ))}
            </div>
          ) : isOffline && !isMockMode && recentPosts.length === 0 ? (
            <Card>
              <CardContent className="mt-0 py-8 text-center">
                <p className="text-sm font-medium text-text">
                  Connect to the internet to browse community pins.
                </p>
                <p className="mt-1 text-xs text-text-muted">
                  Your Skill Hub, Presence, Timers, Daily Checklist, and offline Private Notes remain ready offline.
                </p>
              </CardContent>
            </Card>
          ) : recentPosts.length === 0 ? (
            <Card>
              <CardContent className="mt-0 py-8 text-center">
                <p className="text-sm font-medium text-text">No public posts yet.</p>
                <p className="mt-1 text-xs text-text-muted">
                  Share a pin or study note on the board to inspire others!
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {recentPosts.slice(0, 3).map(post => {
                const author =
                  post.profiles?.full_name ||
                  (post.profiles?.username ? `@${post.profiles.username}` : 'Adventurer');
                return (
                  <div
                    key={post.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedPost(post)}
                    onKeyDown={e => {
                      if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault();
                        setSelectedPost(post);
                      }
                    }}
                    className={cn(
                      'group relative flex cursor-pointer flex-col rounded-2xl border border-border bg-surface text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                      openTrayPostId === post.id && 'z-30',
                    )}
                  >
                    {post.image_url && (
                      <div className="h-36 w-full overflow-hidden rounded-t-2xl bg-border/30">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={post.image_url}
                          alt={post.title}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                    )}

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <Badge variant="primary" size="sm">
                              {postTypeIcon[post.type]}
                              <span className="capitalize">{post.type}</span>
                            </Badge>
                            {post.skill_tag && (
                              <Badge variant="outline" size="sm">
                                {post.skill_tag}
                              </Badge>
                            )}
                          </div>
                          <span className="text-[11px] text-text-muted">
                            {formatRelativeTime(post.created_at)}
                          </span>
                        </div>

                        <h3 className="mt-3 line-clamp-2 text-base font-bold text-text group-hover:text-primary">
                          {post.title}
                        </h3>

                        {post.content && (
                          <p className="mt-1.5 whitespace-pre-wrap break-words line-clamp-2 text-xs leading-relaxed text-text-muted">
                            {post.content.replace(/[#*`\[\]]/g, '')}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-text-muted">
                        <span className="flex items-center gap-1.5 truncate">
                          <UserAvatar
                            src={post.profiles?.avatar_url}
                            name={post.profiles?.full_name}
                            username={post.profiles?.username}
                            size="xs"
                            className="h-5 w-5 text-[10px]"
                          />
                          <span className="truncate font-medium">{author}</span>
                        </span>
                        <CompactPostReactionControl
                          summary={getPostReactionSummary(post)}
                          onReact={reactionType => handleReact(post.id, reactionType)}
                          onTrayOpenChange={open => setOpenTrayPostId(open ? post.id : null)}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {selectedPost && (
        <PostModal
          post={recentPosts.find(p => p.id === selectedPost.id) ?? selectedPost}
          onClose={() => setSelectedPost(null)}
          isOwner={Boolean(effectiveUserId && selectedPost.user_id === effectiveUserId)}
          onReact={handleReact}
          onDelete={() => handleDeletePost(selectedPost.id)}
        />
      )}
    </PageShell>
  );
}

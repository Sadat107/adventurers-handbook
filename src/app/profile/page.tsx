'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ExternalLink,
  Globe,
  Layers,
  Lock,
  LogIn,
  LogOut,
  Mail,
  Navigation,
  Plus,
  Settings,
  Sparkles,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { Post, PostVisibility, ReactionType } from '@/types';
import {
  applyReactionOptimisticUpdate,
  deletePost,
  getUserBookmarks,
  getUserPosts,
  togglePostBookmark,
  togglePostReaction,
} from '@/lib/db/posts';
import { mockProfile } from '@/lib/db/mock/mockData';
import { useAuth } from '@/lib/hooks/useAuth';
import { useLanguage } from '@/context/LanguageContext';
import { useNetworkStatus } from '@/lib/network';
import {
  deleteOfflinePrivateNote,
  OFFLINE_NOTES_SYNCED_EVENT,
  offlineNoteToPost,
  readOfflinePrivateNotes,
} from '@/lib/offlineNotes';
import { useToastContext } from '@/components/ui/Toast';
import { PageShell } from '@/components/layout/PageShell';
import { OnTheClock } from '@/components/profile/OnTheClock';
import { ProfileChecklist } from '@/components/profile/ProfileChecklist';
import { MasonryGrid } from '@/components/board/MasonryGrid';
import { PostCreator } from '@/components/board/PostCreator';
import { Modal } from '@/components/ui/Modal';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { CardSkeleton, Skeleton } from '@/components/ui/Skeleton';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { cn, formatDate, formatGenderLabel } from '@/lib/utils';

type PinVisibilityFilter = 'all' | 'public' | 'preferable' | 'private';

const CACHED_USER_POSTS_PREFIX = 'ah_cached_user_posts_';

function readCachedUserPosts(userId: string): Post[] {
  if (typeof window === 'undefined' || !userId) return [];
  try {
    const raw = window.localStorage.getItem(`${CACHED_USER_POSTS_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Post[]) : [];
  } catch {
    return [];
  }
}

function writeCachedUserPosts(userId: string, posts: Post[]): void {
  if (typeof window === 'undefined' || !userId) return;
  try {
    window.localStorage.setItem(`${CACHED_USER_POSTS_PREFIX}${userId}`, JSON.stringify(posts));
  } catch {
    // Ignore storage quota errors
  }
}

function getPostVisibility(post: Post): PostVisibility {
  return post.visibility ?? (post.is_public && !post.is_private ? 'public' : 'private');
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, loading, logout, isMockMode } = useAuth();
  const { isOffline } = useNetworkStatus();
  const { t } = useLanguage();
  const { addToast } = useToastContext();

  const effectiveUserId = user?.id ?? (isMockMode ? mockProfile.id : undefined);

  const [myPins, setMyPins] = useState<Post[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [loadingPins, setLoadingPins] = useState(true);
  const [pinFilter, setPinFilter] = useState<PinVisibilityFilter>('all');

  const [creatorOpen, setCreatorOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<Post | null>(null);

  const loadMyPins = useCallback(async () => {
    if (!effectiveUserId) {
      setMyPins([]);
      setLoadingPins(false);
      return;
    }

    const pendingOfflinePosts = readOfflinePrivateNotes(effectiveUserId).map(n =>
      offlineNoteToPost(n, user),
    );

    const mergeAndSort = (remote: Post[]) =>
      [...pendingOfflinePosts, ...remote].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );

    if (isOffline && !isMockMode) {
      const cached = readCachedUserPosts(effectiveUserId);
      setMyPins(mergeAndSort(cached));
      setLoadingPins(false);
      return;
    }

    setLoadingPins(true);
    try {
      const [mine, bookmarks] = await Promise.all([
        getUserPosts(effectiveUserId),
        getUserBookmarks(effectiveUserId),
      ]);
      writeCachedUserPosts(effectiveUserId, mine);
      setMyPins(mergeAndSort(mine));
      setBookmarkedIds(bookmarks);
    } catch {
      const cached = readCachedUserPosts(effectiveUserId);
      setMyPins(mergeAndSort(cached));
      if (!isOffline) {
        addToast('error', 'Failed to load pins', 'Could not load your personal pins.');
      }
    } finally {
      setLoadingPins(false);
    }
  }, [effectiveUserId, user, isOffline, isMockMode, addToast]);

  useEffect(() => {
    if (!loading) {
      loadMyPins();
    }
  }, [loading, loadMyPins]);

  useEffect(() => {
    const handleSynced = () => {
      loadMyPins();
    };
    window.addEventListener(OFFLINE_NOTES_SYNCED_EVENT, handleSynced);
    return () => window.removeEventListener(OFFLINE_NOTES_SYNCED_EVENT, handleSynced);
  }, [loadMyPins]);

  const handleLogout = async () => {
    await logout();
    addToast('info', 'Signed out', 'You have been logged out.');
    router.push('/auth');
  };

  const handleReact = async (postId: string, reactionType: ReactionType) => {
    if (!effectiveUserId || postId.startsWith('offline-')) return;
    const prevPost = myPins.find(p => p.id === postId);

    setMyPins(list =>
      list.map(p => (p.id === postId ? applyReactionOptimisticUpdate(p, reactionType) : p)),
    );

    const { error } = await togglePostReaction(effectiveUserId, postId, reactionType);
    if (error) {
      if (prevPost) {
        setMyPins(list => list.map(p => (p.id === postId ? prevPost : p)));
      }
      addToast('error', 'Action failed', error.message);
    }
  };

  const handleToggleBookmark = async (postId: string) => {
    if (!effectiveUserId || postId.startsWith('offline-')) return;
    const currentlyBookmarked = bookmarkedIds.includes(postId);
    setBookmarkedIds(prev =>
      currentlyBookmarked ? prev.filter(id => id !== postId) : [...prev, postId],
    );
    const { error } = await togglePostBookmark(effectiveUserId, postId, currentlyBookmarked);
    if (error) {
      loadMyPins();
      addToast('error', 'Bookmark failed', error.message);
      return;
    }
    addToast('success', currentlyBookmarked ? 'Removed from Saved' : 'Saved to Bookmarks');
  };

  const handleDeletePost = async (postId: string) => {
    if (postId.startsWith('offline-') && effectiveUserId) {
      deleteOfflinePrivateNote(effectiveUserId, postId);
      setMyPins(prev => prev.filter(p => p.id !== postId));
      addToast('info', 'Offline note removed', 'Your queued offline note has been deleted.');
      return;
    }
    const { error } = await deletePost(postId);
    if (error) {
      addToast('error', 'Delete failed', error.message);
      return;
    }
    setMyPins(prev => {
      const next = prev.filter(p => p.id !== postId);
      if (effectiveUserId) {
        writeCachedUserPosts(
          effectiveUserId,
          next.filter(p => !p.is_offline_pending),
        );
      }
      return next;
    });
    addToast('info', 'Pin deleted', 'Your pin has been removed.');
  };

  const handleCreatorSuccess = (savedPost?: Post) => {
    setCreatorOpen(false);
    setEditingPost(null);
    if (savedPost) {
      setMyPins(prev => {
        const exists = prev.some(p => p.id === savedPost.id);
        const next = exists
          ? prev.map(p => (p.id === savedPost.id ? savedPost : p))
          : [savedPost, ...prev];
        return [...next].sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
        );
      });
    } else {
      loadMyPins();
    }
  };

  const publicCount = useMemo(
    () => myPins.filter(p => getPostVisibility(p) === 'public').length,
    [myPins],
  );
  const preferableCount = useMemo(
    () => myPins.filter(p => getPostVisibility(p) === 'preferable').length,
    [myPins],
  );
  const privateCount = useMemo(
    () => myPins.filter(p => getPostVisibility(p) === 'private').length,
    [myPins],
  );

  const visiblePins = useMemo(() => {
    if (pinFilter === 'all') return myPins;
    return myPins.filter(p => getPostVisibility(p) === pinFilter);
  }, [myPins, pinFilter]);

  const activeProfile = user ?? (isMockMode ? mockProfile : null);

  return (
    <PageShell>
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
              {t('profile.title')}
            </h1>
            <p className="mt-1 text-sm text-text-muted">{t('profile.subtitle')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isMockMode && (
              <Badge variant="accent">
                <Sparkles className="h-3.5 w-3.5" />
                Demo Mode
              </Badge>
            )}
            <Link href="/presence">
              <Button variant="outline" size="sm" leftIcon={<Navigation className="h-4 w-4" />}>
                {t('profile.presenceBtn')}
              </Button>
            </Link>
            {activeProfile && (
              <Link href="/profile/settings">
                <Button variant="primary" size="sm" leftIcon={<Settings className="h-4 w-4" />}>
                  {t('profile.settingsBtn')}
                </Button>
              </Link>
            )}
          </div>
        </div>

        {loading ? (
          <Card>
            <div className="flex items-center gap-4">
              <Skeleton className="h-16 w-16" rounded="full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-44" />
                <Skeleton className="h-4 w-32" />
              </div>
            </div>
          </Card>
        ) : !activeProfile ? (
          <Card className="text-center" padding="lg">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/15 text-primary">
              <UserIcon className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-xl font-semibold text-text">Sign in to view your profile</h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-text-muted">
              Create an account or sign in to view your personal hub, private pins, and tools.
            </p>
            <div className="mt-6 flex justify-center">
              <Link href="/auth">
                <Button variant="primary" leftIcon={<LogIn className="h-4 w-4" />}>
                  Go to Sign In
                </Button>
              </Link>
            </div>
          </Card>
        ) : (
          <>
            {/* Read-Only Profile Overview Card */}
            <Card className="border-primary/20 bg-gradient-to-br from-surface via-surface to-primary/5">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4 min-w-0">
                  <UserAvatar
                    src={activeProfile.avatar_url}
                    name={activeProfile.full_name}
                    username={activeProfile.username}
                    size="lg"
                  />

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-xl font-bold text-text">
                        {activeProfile.full_name || activeProfile.username}
                      </h2>
                      <Badge variant="primary" size="sm">
                        {formatGenderLabel(activeProfile.gender)}
                      </Badge>
                    </div>

                    {activeProfile.bio && (
                      <p className="whitespace-pre-wrap break-words text-sm text-text-muted line-clamp-2">
                        {activeProfile.bio}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-muted">
                      <span>@{activeProfile.username}</span>
                      {activeProfile.email && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="h-3.5 w-3.5" />
                          {activeProfile.email}
                        </span>
                      )}
                      {activeProfile.created_at && (
                        <span>Joined {formatDate(activeProfile.created_at)}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/u/${encodeURIComponent(activeProfile.username)}`}>
                    <Button variant="ghost" size="sm" leftIcon={<ExternalLink className="h-3.5 w-3.5" />}>
                      Public View
                    </Button>
                  </Link>
                  <Link href="/profile/settings">
                    <Button variant="primary" size="sm" leftIcon={<Settings className="h-4 w-4" />}>
                      {t('profile.settingsBtn')}
                    </Button>
                  </Link>
                  {user ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleLogout}
                      leftIcon={<LogOut className="h-4 w-4" />}
                    >
                      {t('nav.logOut')}
                    </Button>
                  ) : (
                    <Link href="/auth">
                      <Button variant="outline" size="sm" leftIcon={<LogIn className="h-4 w-4" />}>
                        {t('nav.signIn')}
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            </Card>

            {/* On the Clock & Daily Checklist */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <OnTheClock />
              <ProfileChecklist userId={activeProfile.id} />
            </div>

            {/* My Pins (Public & Private) */}
            <section id="my-pins" className="space-y-4">
              <Card>
                <CardHeader>
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Layers className="h-5 w-5 text-primary" />
                        {t('profile.myPins')}
                      </CardTitle>
                      <CardDescription className="mt-1">
                        {t('profile.myPinsDesc')}
                      </CardDescription>
                    </div>

                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setEditingPost(null);
                        setCreatorOpen(true);
                      }}
                      leftIcon={<Plus className="h-4 w-4" />}
                    >
                      {t('board.addPinNote')}
                    </Button>
                  </div>

                  {/* Filter Tabs */}
                  <div className="mt-4 flex flex-wrap items-center gap-1.5 rounded-2xl border border-border bg-bg p-1.5 w-fit">
                    {(
                      [
                        { id: 'all', label: t('profile.all'), count: myPins.length, icon: Layers },
                        { id: 'public', label: t('profile.public'), count: publicCount, icon: Globe },
                        { id: 'preferable', label: 'Preferable', count: preferableCount, icon: Users },
                        { id: 'private', label: t('profile.private'), count: privateCount, icon: Lock },
                      ] as const
                    ).map(tab => {
                      const Icon = tab.icon;
                      const active = pinFilter === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setPinFilter(tab.id)}
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors',
                            active
                              ? 'bg-primary text-white shadow-sm'
                              : 'text-text-muted hover:bg-surface hover:text-text',
                          )}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{tab.label}</span>
                          <span
                            className={cn(
                              'rounded-full px-1.5 py-0.5 text-[10px] leading-none',
                              active ? 'bg-white/20 text-white' : 'bg-surface text-text-muted',
                            )}
                          >
                            {tab.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </CardHeader>

                <CardContent>
                  {loadingPins ? (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {Array.from({ length: 3 }).map((_, i) => (
                        <CardSkeleton key={i} />
                      ))}
                    </div>
                  ) : (
                    <MasonryGrid
                      posts={visiblePins}
                      currentUserId={activeProfile.id}
                      bookmarkedIds={bookmarkedIds}
                      onToggleBookmark={handleToggleBookmark}
                      onReact={handleReact}
                      onEdit={post => {
                        setEditingPost(post);
                        setCreatorOpen(true);
                      }}
                      onDelete={handleDeletePost}
                      emptyTitle={
                        pinFilter === 'private'
                          ? 'No private pins yet'
                          : pinFilter === 'preferable'
                            ? 'No preferable pins yet'
                            : pinFilter === 'public'
                              ? 'No public pins yet'
                              : 'No pins created yet'
                      }
                      emptyDescription="Create a visual Pin, Markdown Note, or Hybrid entry to keep track of your ideas."
                    />
                  )}
                </CardContent>
              </Card>
            </section>
          </>
        )}
      </div>

      {/* Create / Edit Modal */}
      <Modal
        isOpen={creatorOpen}
        onClose={() => {
          setCreatorOpen(false);
          setEditingPost(null);
        }}
        title={editingPost ? 'Edit Pin' : 'Create Pin, Note, or Hybrid'}
        description="Choose Public, Preferable (selected users), or Private (My Pins only)."
        size="lg"
      >
        <PostCreator
          initialPost={editingPost ?? undefined}
          onSuccess={handleCreatorSuccess}
          onCancel={() => {
            setCreatorOpen(false);
            setEditingPost(null);
          }}
        />
      </Modal>
    </PageShell>
  );
}

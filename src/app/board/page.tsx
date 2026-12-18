'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Bookmark,
  Compass,
  Globe,
  Image as ImageIcon,
  Layers,
  Lock,
  LogIn,
  Plus,
  Search,
  StickyNote,
  User,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { Post, PostType, ReactionType } from '@/types';
import { skills } from '@/config/skills';
import {
  applyReactionOptimisticUpdate,
  deletePost,
  getPosts,
  getSharedWithMePosts,
  getUserBookmarks,
  togglePostBookmark,
  togglePostReaction,
} from '@/lib/db/posts';
import { useAuth } from '@/lib/hooks/useAuth';
import { useLanguage } from '@/context/LanguageContext';
import { isBrowserOnline, useNetworkStatus } from '@/lib/network';
import {
  deleteOfflinePrivateNote,
  OFFLINE_NOTES_SYNCED_EVENT,
  offlineNoteToPost,
  readOfflinePrivateNotes,
} from '@/lib/offlineNotes';
import { mockProfile } from '@/lib/db/mock/mockData';
import { useToastContext } from '@/components/ui/Toast';
import { PageShell } from '@/components/layout/PageShell';
import { MasonryGrid } from '@/components/board/MasonryGrid';
import { PostCreator } from '@/components/board/PostCreator';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/utils';

type BoardTab = 'community' | 'shared' | 'saved';

function BoardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialSkill = searchParams.get('skill') || 'all';
  const tabParam = searchParams.get('tab');
  const createParam = searchParams.get('create');
  const initialTab: BoardTab =
    tabParam === 'saved' ? 'saved' : tabParam === 'shared' ? 'shared' : 'community';

  const { user, loading: authLoading, isMockMode } = useAuth();
  const { isOffline } = useNetworkStatus();
  const { t } = useLanguage();
  const effectiveUserId = user?.id ?? (isMockMode ? mockProfile.id : undefined);
  const { addToast } = useToastContext();

  const [activeTab, setActiveTab] = useState<BoardTab>(initialTab);
  const [selectedSkill, setSelectedSkill] = useState<string>(initialSkill);
  const [selectedType, setSelectedType] = useState<PostType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [publicPosts, setPublicPosts] = useState<Post[]>([]);
  const [sharedPosts, setSharedPosts] = useState<Post[]>([]);
  const [offlineNotes, setOfflineNotes] = useState<Post[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);

  const [creatorOpen, setCreatorOpen] = useState(
    createParam === '1' || createParam === 'true',
  );
  const [editingPost, setEditingPost] = useState<Post | null>(null);

  useEffect(() => {
    if (createParam === '1' || createParam === 'true') {
      setEditingPost(null);
      setCreatorOpen(true);
    }
  }, [createParam]);

  useEffect(() => {
    const handleOpenCreator = () => {
      setEditingPost(null);
      setCreatorOpen(true);
    };
    window.addEventListener('handbook-open-creator', handleOpenCreator);
    return () => window.removeEventListener('handbook-open-creator', handleOpenCreator);
  }, []);

  const loadBoardData = useCallback(async () => {
    const pendingOffline = effectiveUserId
      ? readOfflinePrivateNotes(effectiveUserId).map(n => offlineNoteToPost(n, user))
      : [];
    setOfflineNotes(pendingOffline);

    if (isOffline && !isMockMode) {
      setPublicPosts([]);
      setSharedPosts([]);
      setLoadingPosts(false);
      return;
    }

    setLoadingPosts(true);
    try {
      const [pub, shared, bookmarks] = await Promise.all([
        getPosts(undefined, effectiveUserId),
        effectiveUserId ? getSharedWithMePosts(effectiveUserId) : Promise.resolve([]),
        effectiveUserId ? getUserBookmarks(effectiveUserId) : Promise.resolve([]),
      ]);
      // Strictly keep ONLY public posts in Community Feed
      setPublicPosts(pub.filter(p => (p.visibility ?? (p.is_public ? 'public' : 'private')) === 'public'));
      setSharedPosts(shared);
      setBookmarkedIds(bookmarks);
    } catch {
      if (isBrowserOnline()) {
        addToast('error', 'Failed to load board', 'Could not fetch posts right now.');
      }
    } finally {
      setLoadingPosts(false);
    }
  }, [effectiveUserId, user, isOffline, isMockMode, addToast]);

  useEffect(() => {
    if (!authLoading) {
      loadBoardData();
    }
  }, [authLoading, loadBoardData]);

  useEffect(() => {
    const handleSynced = () => {
      loadBoardData();
    };
    window.addEventListener(OFFLINE_NOTES_SYNCED_EVENT, handleSynced);
    return () => window.removeEventListener(OFFLINE_NOTES_SYNCED_EVENT, handleSynced);
  }, [loadBoardData]);

  const handleReact = async (postId: string, reactionType: ReactionType) => {
    if (!effectiveUserId) {
      addToast('info', 'Sign in to react', 'Create or sign into an account to react to posts.');
      return;
    }

    const prevPublic = publicPosts.find(p => p.id === postId);
    const prevShared = sharedPosts.find(p => p.id === postId);

    setPublicPosts(list =>
      list.map(p => (p.id === postId ? applyReactionOptimisticUpdate(p, reactionType) : p)),
    );
    setSharedPosts(list =>
      list.map(p => (p.id === postId ? applyReactionOptimisticUpdate(p, reactionType) : p)),
    );

    const { error } = await togglePostReaction(effectiveUserId, postId, reactionType);
    if (error) {
      if (prevPublic) {
        setPublicPosts(list => list.map(p => (p.id === postId ? prevPublic : p)));
      }
      if (prevShared) {
        setSharedPosts(list => list.map(p => (p.id === postId ? prevShared : p)));
      }
      addToast('error', 'Action failed', error.message);
    }
  };

  const handleToggleBookmark = async (postId: string) => {
    if (!effectiveUserId) {
      addToast('info', 'Sign in to bookmark', 'Sign in to save posts to your Saved collection.');
      return;
    }

    const currentlyBookmarked = bookmarkedIds.includes(postId);
    setBookmarkedIds(prev =>
      currentlyBookmarked ? prev.filter(id => id !== postId) : [...prev, postId],
    );

    const { error } = await togglePostBookmark(effectiveUserId, postId, currentlyBookmarked);
    if (error) {
      setBookmarkedIds(prev =>
        currentlyBookmarked ? [...prev, postId] : prev.filter(id => id !== postId),
      );
      addToast('error', 'Bookmark failed', error.message);
      return;
    }

    addToast(
      'success',
      currentlyBookmarked ? 'Removed from Saved' : 'Saved to Bookmarks',
    );
  };

  const handleDeletePost = async (postId: string) => {
    if (postId.startsWith('offline-') && effectiveUserId) {
      deleteOfflinePrivateNote(effectiveUserId, postId);
      setOfflineNotes(prev => prev.filter(p => p.id !== postId));
      addToast('info', 'Offline note removed', 'Your queued offline note has been deleted.');
      return;
    }
    const { error } = await deletePost(postId);
    if (error) {
      addToast('error', 'Delete failed', error.message);
      return;
    }
    setPublicPosts(prev => prev.filter(p => p.id !== postId));
    setSharedPosts(prev => prev.filter(p => p.id !== postId));
    addToast('info', 'Post deleted', 'Your post has been removed.');
  };

  const openCreateModal = () => {
    setEditingPost(null);
    setCreatorOpen(true);
  };

  const openEditModal = (post: Post) => {
    setEditingPost(post);
    setCreatorOpen(true);
  };

  const closeCreatorModal = () => {
    setCreatorOpen(false);
    setEditingPost(null);
    if (createParam) {
      router.replace('/board', { scroll: false });
    }
  };

  const handleCreatorSuccess = (savedPost?: Post) => {
    closeCreatorModal();
    if (savedPost) {
      const sortNewest = (items: Post[]) =>
        [...items].sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
        );
      if (savedPost.is_offline_pending) {
        setOfflineNotes(prev => {
          const exists = prev.some(p => p.id === savedPost.id);
          const next = exists
            ? prev.map(p => (p.id === savedPost.id ? savedPost : p))
            : [savedPost, ...prev];
          return sortNewest(next);
        });
        return;
      }
      const vis = savedPost.visibility ?? (savedPost.is_public ? 'public' : 'private');
      if (vis === 'public') {
        setPublicPosts(prev => {
          const exists = prev.some(p => p.id === savedPost.id);
          const next = exists
            ? prev.map(p => (p.id === savedPost.id ? savedPost : p))
            : [savedPost, ...prev];
          return sortNewest(next);
        });
        setSharedPosts(prev => prev.filter(p => p.id !== savedPost.id));
        if (selectedSkill !== 'all' && savedPost.skill_tag !== selectedSkill) {
          setSelectedSkill('all');
        }
        if (selectedType !== 'all' && savedPost.type !== selectedType) {
          setSelectedType('all');
        }
      } else {
        setPublicPosts(prev => prev.filter(p => p.id !== savedPost.id));
        addToast(
          'info',
          vis === 'preferable' ? 'Saved as Preferable' : 'Saved as Private',
          vis === 'preferable'
            ? 'Visible to your chosen recipients & under Profile → My Pins.'
            : 'Private pins appear only in Profile → My Pins.',
        );
      }
    } else {
      loadBoardData();
    }
  };

  const basePosts = useMemo(() => {
    const strictlyPublic = publicPosts.filter(
      p => (p.visibility ?? (p.is_public ? 'public' : 'private')) === 'public',
    );
    if (activeTab === 'shared') {
      return sharedPosts;
    }
    if (activeTab === 'saved') {
      const merged = [...strictlyPublic, ...sharedPosts];
      return merged.filter(p => bookmarkedIds.includes(p.id));
    }
    return strictlyPublic;
  }, [activeTab, publicPosts, sharedPosts, bookmarkedIds]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return basePosts.filter(post => {
      if (selectedSkill !== 'all' && post.skill_tag !== selectedSkill) return false;
      if (selectedType !== 'all' && post.type !== selectedType) return false;
      if (!q) return true;

      const haystack = [
        post.title,
        post.content ?? '',
        post.skill_tag ?? '',
        post.profiles?.full_name ?? '',
        post.profiles?.username ?? '',
        ...(post.tags ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [basePosts, selectedSkill, selectedType, searchQuery]);

  const tabs: {
    id: BoardTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[] = [
    { id: 'community', label: t('board.publicFeed'), icon: Globe, count: publicPosts.length },
    {
      id: 'shared',
      label: 'Shared with Me',
      icon: Users,
      count: sharedPosts.length,
    },
    {
      id: 'saved',
      label: t('board.saved'),
      icon: Bookmark,
      count: effectiveUserId
        ? [...publicPosts, ...sharedPosts].filter(p => bookmarkedIds.includes(p.id)).length
        : 0,
    },
  ];

  const requiresSignInForTab =
    !authLoading && !effectiveUserId && (activeTab === 'saved' || activeTab === 'shared');

  return (
    <PageShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
              {t('board.title')}
            </h1>
            <p className="mt-1 text-sm text-text-muted">{t('board.subtitle')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/profile#my-pins">
              <Button variant="outline" size="sm" leftIcon={<Lock className="h-3.5 w-3.5" />}>
                {t('board.myPinsLink')}
              </Button>
            </Link>
            <Button
              variant="primary"
              onClick={openCreateModal}
              leftIcon={<Plus className="h-4 w-4" />}
            >
              {t('board.addPinNote')}
            </Button>
          </div>
        </div>

        {/* Notice if user navigated to legacy ?tab=workspace */}
        {tabParam === 'workspace' && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm">
            <p className="text-text">
              Private pins are kept exclusively in your personal{' '}
              <span className="font-semibold">My Pins</span> hub on your profile.
            </p>
            <Link href="/profile#my-pins">
              <Button size="sm" variant="outline">
                Go to My Pins →
              </Button>
            </Link>
          </div>
        )}

        {/* Tabs + Search Bar */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-border bg-surface p-1.5">
            {tabs.map(tab => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors',
                    active
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-text-muted hover:bg-bg hover:text-text',
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.5 text-[11px] leading-none',
                      active ? 'bg-white/20 text-white' : 'bg-bg text-text-muted',
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <input
              type="search"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={t('board.searchPlaceholder')}
              className="w-full rounded-xl border border-border bg-surface py-2.5 pl-10 pr-9 text-sm text-text placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-text-muted hover:text-text"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Skill Branch Filter Pills & Post Type Filter */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedSkill('all')}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
                selectedSkill === 'all'
                  ? 'border-primary bg-primary/15 text-primary'
                  : 'border-border bg-surface text-text-muted hover:border-primary/40 hover:text-text',
              )}
            >
              {t('board.allSkills')}
            </button>
            {skills.map(skill => {
              const active = selectedSkill === skill.slug;
              return (
                <button
                  key={skill.slug}
                  type="button"
                  onClick={() => setSelectedSkill(active ? 'all' : skill.slug)}
                  className={cn(
                    'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
                    active
                      ? 'border-primary bg-primary/15 text-primary'
                      : 'border-border bg-surface text-text-muted hover:border-primary/40 hover:text-text',
                  )}
                >
                  {skill.title}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-border bg-surface p-1 self-start">
            {(
              [
                { id: 'all', label: 'All', icon: null },
                { id: 'pin', label: 'Pins', icon: ImageIcon },
                { id: 'note', label: 'Notes', icon: StickyNote },
                { id: 'hybrid', label: 'Hybrid', icon: Layers },
              ] as const
            ).map(item => {
              const Icon = item.icon;
              const active = selectedType === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedType(item.id)}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors',
                    active
                      ? 'bg-primary/15 text-primary'
                      : 'text-text-muted hover:text-text',
                  )}
                >
                  {Icon && <Icon className="h-3.5 w-3.5" />}
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Area */}
        {loadingPosts ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <CardSkeleton key={idx} />
            ))}
          </div>
        ) : isOffline && !isMockMode ? (
          <div className="space-y-6">
            <div className="rounded-2xl border border-border bg-surface px-6 py-10 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-500">
                <WifiOff className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-semibold text-text">
                {activeTab === 'shared'
                  ? 'You are offline — Shared feed unavailable'
                  : activeTab === 'saved'
                    ? 'You are offline — Saved cloud posts unavailable'
                    : 'You are offline — Public Board requires a connection'}
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-text-muted">
                Community pins will load automatically once you reconnect. Meanwhile, you can draft Private Notes offline, browse all Skills, or check your Profile checklist and timers.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                {effectiveUserId && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={openCreateModal}
                    leftIcon={<Plus className="h-4 w-4" />}
                  >
                    Write Offline Note
                  </Button>
                )}
                <Link href="/profile#my-pins">
                  <Button variant="outline" size="sm" leftIcon={<User className="h-4 w-4" />}>
                    Go to Profile
                  </Button>
                </Link>
                <Link href="/skills">
                  <Button variant="outline" size="sm" leftIcon={<Compass className="h-4 w-4" />}>
                    Browse Skills
                  </Button>
                </Link>
              </div>
            </div>

            {offlineNotes.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-text">
                    Pending Offline Private Notes ({offlineNotes.length})
                  </h3>
                  <span className="text-xs text-text-muted">
                    Syncs automatically when online
                  </span>
                </div>
                <MasonryGrid
                  posts={offlineNotes}
                  currentUserId={effectiveUserId}
                  bookmarkedIds={bookmarkedIds}
                  onEdit={openEditModal}
                  onDelete={handleDeletePost}
                />
              </div>
            )}
          </div>
        ) : requiresSignInForTab ? (
          <div className="rounded-2xl border border-border bg-surface px-6 py-12 text-center">
            <h2 className="text-lg font-semibold text-text">
              {activeTab === 'shared'
                ? 'Sign in to view Preferable posts shared with you'
                : 'Sign in to view Saved posts'}
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-text-muted">
              {activeTab === 'shared'
                ? 'Entries shared directly with your account by other adventurers appear here.'
                : 'Keep your bookmarked pins and guides synced across your devices.'}
            </p>
            <div className="mt-5 flex justify-center">
              <Link href="/auth">
                <Button variant="primary" leftIcon={<LogIn className="h-4 w-4" />}>
                  Sign In
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <MasonryGrid
            posts={filteredPosts}
            currentUserId={effectiveUserId}
            bookmarkedIds={bookmarkedIds}
            onToggleBookmark={handleToggleBookmark}
            onReact={handleReact}
            onEdit={openEditModal}
            onDelete={handleDeletePost}
            emptyTitle={
              activeTab === 'saved'
                ? 'No saved posts yet'
                : activeTab === 'shared'
                  ? 'Nothing shared with you yet'
                  : 'No matching public posts'
            }
            emptyDescription={
              activeTab === 'saved'
                ? 'Click the bookmark icon on any Pin, Note, or Hybrid post to save it here.'
                : activeTab === 'shared'
                  ? 'When fellow adventurers share a Preferable post with you, it will appear here.'
                  : 'Try clearing your search or selecting another skill branch.'
            }
          />
        )}
      </div>

      {/* Create / Edit Modal */}
      <Modal
        isOpen={creatorOpen}
        onClose={closeCreatorModal}
        title={editingPost ? 'Edit Post' : 'Create Pin, Note, or Hybrid'}
        description={
          editingPost
            ? 'Update your post details, visibility, or Markdown notes.'
            : 'Public pins appear on the Community Board; Private pins appear only under Profile → My Pins.'
        }
        size="lg"
      >
        <PostCreator
          initialPost={editingPost ?? undefined}
          defaultSkillTag={selectedSkill !== 'all' ? selectedSkill : ''}
          onSuccess={handleCreatorSuccess}
          onCancel={closeCreatorModal}
        />
      </Modal>
    </PageShell>
  );
}

export default function BoardPage() {
  return (
    <Suspense
      fallback={
        <PageShell>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <CardSkeleton key={idx} />
            ))}
          </div>
        </PageShell>
      }
    >
      <BoardContent />
    </Suspense>
  );
}

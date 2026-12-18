import { getSupabaseClient, isMockMode } from './client';
import { mockPosts } from './mock/mockData';
import { deleteStorageFile, extractStoragePath, POST_IMAGES_BUCKET } from './storage';
import {
  getAllMockProfiles,
  getMockPostSharedUserIds,
  sanitizePostsAuthorPrivacy,
  savePostShares,
} from './privacy';
import { Post, PostReactionSummary, PostVisibility, ReactionCounts, ReactionType } from '@/types';

const MOCK_POSTS_KEY = 'handbook-mock-posts';
const MOCK_BOOKMARKS_KEY = 'handbook-mock-bookmarks';
const MOCK_LIKES_KEY = 'handbook-mock-likes';
const MOCK_REACTIONS_KEY = 'handbook-mock-reactions';
const MOCK_REACTION_COUNTS_KEY = 'handbook-mock-post-reaction-counts';

let memoryMockPosts: Post[] | null = null;

function normalizePostVisibility(post: {
  visibility?: PostVisibility;
  is_public?: boolean;
  is_private?: boolean;
}): PostVisibility {
  if (post.visibility === 'public' || post.visibility === 'private' || post.visibility === 'preferable') {
    return post.visibility;
  }
  if (post.is_private === true || post.is_public === false) return 'private';
  return 'public';
}

function hydrateMockAuthor(post: Post): Post {
  const author = getAllMockProfiles().find(p => p.id === post.user_id);
  if (!author) return post;
  return {
    ...post,
    profiles: {
      id: author.id,
      username: author.username,
      full_name: author.full_name,
      show_display_name: author.show_display_name,
      avatar_visibility: author.avatar_visibility,
      avatar_path: author.avatar_path,
      avatar_url: author.avatar_url,
    },
  };
}

function readMockPosts(): Post[] {
  if (typeof window === 'undefined') return memoryMockPosts ?? mockPosts;
  try {
    const raw = window.localStorage.getItem(MOCK_POSTS_KEY);
    if (!raw) {
      const seed = memoryMockPosts ?? mockPosts;
      try {
        window.localStorage.setItem(MOCK_POSTS_KEY, JSON.stringify(seed));
      } catch {
        // Ignore storage quota errors
      }
      memoryMockPosts = seed;
      return seed;
    }
    const parsed = JSON.parse(raw) as Post[];
    if (memoryMockPosts && memoryMockPosts.length > parsed.length) {
      return memoryMockPosts;
    }
    memoryMockPosts = parsed;
    return parsed;
  } catch {
    return memoryMockPosts ?? mockPosts;
  }
}

function writeMockPosts(posts: Post[]) {
  memoryMockPosts = posts;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MOCK_POSTS_KEY, JSON.stringify(posts));
  } catch {
    // Keep posts in memoryMockPosts even if localStorage quota is exceeded
  }
}

function readMockSet(key: string): Record<string, string[]> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

const POST_SELECT =
  '*, profiles(id, username, full_name, show_display_name, avatar_path, avatar_url, avatar_visibility)';

function isValidReaction(val: unknown): val is ReactionType {
  return val === 'love' || val === 'broken' || val === 'giggles';
}

export function getPostReactionSummary(post: Post): PostReactionSummary {
  if (post.reaction_summary) {
    return post.reaction_summary;
  }
  const fallbackTotal = Math.max(0, post.likes_count ?? 0);
  return {
    counts: { love: fallbackTotal, broken: 0, giggles: 0 },
    total: fallbackTotal,
    userReaction: null,
  };
}

export function applyReactionOptimisticUpdate(
  post: Post,
  reactionType: ReactionType,
): Post {
  const prevSummary = getPostReactionSummary(post);
  const prevReaction = prevSummary.userReaction;
  const nextCounts: ReactionCounts = { ...prevSummary.counts };

  let nextUserReaction: ReactionType | null = reactionType;
  if (prevReaction === reactionType) {
    nextCounts[reactionType] = Math.max(0, nextCounts[reactionType] - 1);
    nextUserReaction = null;
  } else {
    if (prevReaction) {
      nextCounts[prevReaction] = Math.max(0, nextCounts[prevReaction] - 1);
    }
    nextCounts[reactionType] = nextCounts[reactionType] + 1;
  }

  const nextTotal = nextCounts.love + nextCounts.broken + nextCounts.giggles;
  return {
    ...post,
    likes_count: nextTotal,
    reaction_summary: {
      counts: nextCounts,
      total: nextTotal,
      userReaction: nextUserReaction,
    },
  };
}

function readMockUserReactionsMap(): Record<string, Record<string, ReactionType>> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(MOCK_REACTIONS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, Record<string, ReactionType>>) : {};
  } catch {
    return {};
  }
}

function writeMockUserReactionsMap(map: Record<string, Record<string, ReactionType>>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MOCK_REACTIONS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

function readMockReactionCountsMap(): Record<string, ReactionCounts> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(MOCK_REACTION_COUNTS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, ReactionCounts>) : {};
  } catch {
    return {};
  }
}

function writeMockReactionCountsMap(map: Record<string, ReactionCounts>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MOCK_REACTION_COUNTS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export async function attachPostReactionSummaries(
  posts: Post[],
  viewerId?: string,
): Promise<Post[]> {
  if (posts.length === 0) return posts;

  if (isMockMode) {
    const userReactionsMap = readMockUserReactionsMap();
    const legacyLikesMap = readMockSet(MOCK_LIKES_KEY);
    const countsMap = readMockReactionCountsMap();

    const viewerReactions = viewerId ? userReactionsMap[viewerId] ?? {} : {};
    const viewerLegacyLikes = viewerId ? legacyLikesMap[viewerId] ?? [] : [];

    return posts.map(post => {
      const savedCounts = countsMap[post.id];
      const baseLove = Math.max(0, post.likes_count ?? 0);
      const counts: ReactionCounts = savedCounts
        ? {
            love: Math.max(0, savedCounts.love ?? 0),
            broken: Math.max(0, savedCounts.broken ?? 0),
            giggles: Math.max(0, savedCounts.giggles ?? 0),
          }
        : { love: baseLove, broken: 0, giggles: 0 };

      const stored = viewerReactions[post.id];
      const userReaction: ReactionType | null = isValidReaction(stored)
        ? stored
        : viewerLegacyLikes.includes(post.id)
          ? 'love'
          : null;

      const total = counts.love + counts.broken + counts.giggles;
      return {
        ...post,
        likes_count: total,
        reaction_summary: {
          counts,
          total,
          userReaction,
        },
      };
    });
  }

  const client = getSupabaseClient();
  if (!client) {
    return posts.map(post => ({ ...post, reaction_summary: getPostReactionSummary(post) }));
  }

  const postIds = posts.map(p => p.id);
  const { data, error } = await client
    .from('post_likes')
    .select('post_id, user_id, reaction_type')
    .in('post_id', postIds);

  if (error || !data) {
    return posts.map(post => ({ ...post, reaction_summary: getPostReactionSummary(post) }));
  }

  const grouped = new Map<string, { counts: ReactionCounts; userReaction: ReactionType | null; rowCount: number }>();
  for (const id of postIds) {
    grouped.set(id, {
      counts: { love: 0, broken: 0, giggles: 0 },
      userReaction: null,
      rowCount: 0,
    });
  }

  for (const row of data as { post_id: string; user_id: string; reaction_type?: string }[]) {
    const entry = grouped.get(row.post_id);
    if (!entry) continue;
    const type: ReactionType = isValidReaction(row.reaction_type) ? row.reaction_type : 'love';
    entry.counts[type] += 1;
    entry.rowCount += 1;
    if (viewerId && row.user_id === viewerId) {
      entry.userReaction = type;
    }
  }

  return posts.map(post => {
    const entry = grouped.get(post.id);
    if (!entry) {
      return { ...post, reaction_summary: getPostReactionSummary(post) };
    }
    const counts =
      entry.rowCount === 0 && (post.likes_count ?? 0) > 0
        ? { love: post.likes_count ?? 0, broken: 0, giggles: 0 }
        : entry.counts;
    const total = counts.love + counts.broken + counts.giggles;
    return {
      ...post,
      likes_count: total,
      reaction_summary: {
        counts,
        total,
        userReaction: entry.userReaction,
      },
    };
  });
}

export async function getPublicPosts(skillTag?: string, viewerId?: string): Promise<Post[]> {
  if (isMockMode) {
    const all = readMockPosts()
      .filter(p => normalizePostVisibility(p) === 'public')
      .map(hydrateMockAuthor);
    const filtered = skillTag ? all.filter(p => p.skill_tag === skillTag) : all;
    const sanitized = await sanitizePostsAuthorPrivacy(filtered, viewerId);
    return attachPostReactionSummaries(sanitized, viewerId);
  }
  const client = getSupabaseClient()!;
  let query = client
    .from('posts')
    .select(POST_SELECT)
    .eq('visibility', 'public')
    .order('created_at', { ascending: false });
  if (skillTag) query = query.eq('skill_tag', skillTag);
  const { data } = await query;
  const rows = ((data ?? []) as Post[]).filter(p => normalizePostVisibility(p) === 'public');
  const sanitized = await sanitizePostsAuthorPrivacy(rows, viewerId);
  return attachPostReactionSummaries(sanitized, viewerId);
}

/** Public-only posts alias for /board Community Feed. */
export async function getPosts(skillTag?: string, viewerId?: string): Promise<Post[]> {
  return getPublicPosts(skillTag, viewerId);
}

/** Fetches `preferable` posts shared directly with `viewerId` via `post_shares`. */
export async function getSharedWithMePosts(viewerId: string, skillTag?: string): Promise<Post[]> {
  if (!viewerId) return [];

  if (isMockMode) {
    const all = readMockPosts()
      .filter(p => {
        const vis = normalizePostVisibility(p);
        if (vis !== 'preferable' || p.user_id === viewerId) return false;
        return getMockPostSharedUserIds(p.id).includes(viewerId);
      })
      .map(hydrateMockAuthor);
    const filtered = skillTag ? all.filter(p => p.skill_tag === skillTag) : all;
    const sanitized = await sanitizePostsAuthorPrivacy(filtered, viewerId);
    return attachPostReactionSummaries(sanitized, viewerId);
  }

  const client = getSupabaseClient()!;
  const { data: shareRows } = await client
    .from('post_shares')
    .select('post_id')
    .eq('shared_with_user_id', viewerId);

  const postIds = ((shareRows ?? []) as { post_id: string }[]).map(r => r.post_id);
  if (postIds.length === 0) return [];

  let query = client
    .from('posts')
    .select(POST_SELECT)
    .in('id', postIds)
    .eq('visibility', 'preferable')
    .neq('user_id', viewerId)
    .order('created_at', { ascending: false });
  if (skillTag) query = query.eq('skill_tag', skillTag);
  const { data } = await query;
  const sanitized = await sanitizePostsAuthorPrivacy((data ?? []) as Post[], viewerId);
  return attachPostReactionSummaries(sanitized, viewerId);
}

export async function getUserPosts(userId: string): Promise<Post[]> {
  if (isMockMode) {
    const own = readMockPosts()
      .filter(p => p.user_id === userId)
      .map(hydrateMockAuthor);
    const sanitized = await sanitizePostsAuthorPrivacy(own, userId);
    return attachPostReactionSummaries(sanitized, userId);
  }
  const client = getSupabaseClient()!;
  const { data } = await client
    .from('posts')
    .select(POST_SELECT)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  const sanitized = await sanitizePostsAuthorPrivacy((data ?? []) as Post[], userId);
  return attachPostReactionSummaries(sanitized, userId);
}

export async function createPost(
  post: Omit<Post, 'id' | 'created_at' | 'updated_at'>,
): Promise<{ data: Post | null; error: Error | null }> {
  const visibility = normalizePostVisibility(post);
  const normalizedIsPublic = visibility === 'public';
  const sharedUserIds = visibility === 'preferable' ? post.shared_with_user_ids ?? [] : [];

  if (isMockMode) {
    const all = readMockPosts();
    const newId = `post-${Date.now()}`;
    const newPost: Post = hydrateMockAuthor({
      ...post,
      visibility,
      is_public: normalizedIsPublic,
      is_private: !normalizedIsPublic,
      shared_with_user_ids: sharedUserIds,
      id: newId,
      likes_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
    writeMockPosts([newPost, ...all]);
    if (visibility === 'preferable') {
      await savePostShares(newId, post.user_id, sharedUserIds);
    }
    const [sanitized] = await sanitizePostsAuthorPrivacy([newPost], post.user_id);
    return { data: sanitized ?? newPost, error: null };
  }

  const client = getSupabaseClient()!;
  const {
    profiles: _ignored,
    likes_count: _lc,
    reaction_summary: _rs,
    is_private: _ip,
    shared_with_user_ids: _sw,
    ...insertPayload
  } = post;

  const { data, error } = await client
    .from('posts')
    .insert({ ...insertPayload, visibility, is_public: normalizedIsPublic })
    .select(POST_SELECT)
    .single();

  if (error || !data) {
    return { data: null, error: new Error(error?.message || 'Failed to create post') };
  }

  if (visibility === 'preferable' && sharedUserIds.length > 0) {
    const ownerId = (data as Post).user_id || post.user_id;
    const { error: shareErr } = await savePostShares((data as Post).id, ownerId, sharedUserIds);
    if (shareErr) {
      return { data: data as Post, error: shareErr };
    }
  }

  const [sanitized] = await sanitizePostsAuthorPrivacy([data as Post], post.user_id);
  return { data: sanitized ?? (data as Post), error: null };
}

export async function deletePost(postId: string): Promise<{ error: Error | null }> {
  if (isMockMode) {
    const all = readMockPosts().filter(p => p.id !== postId);
    writeMockPosts(all);
    return { error: null };
  }
  const client = getSupabaseClient()!;
  const { data: existing } = await client
    .from('posts')
    .select('image_url')
    .eq('id', postId)
    .maybeSingle();
  const previousImageUrl = (existing as { image_url?: string | null } | null)?.image_url ?? null;

  const { error } = await client.from('posts').delete().eq('id', postId);
  if (error) {
    return { error: new Error(error.message) };
  }

  await deleteStorageFile(POST_IMAGES_BUCKET, previousImageUrl);
  return { error: null };
}

export async function updatePost(
  postId: string,
  updates: Partial<Post>,
  ownerIdForShares?: string,
): Promise<{ updatedAt?: string; error: Error | null }> {
  const refreshedTimestamp = new Date().toISOString();
  const hasVisibilityChange =
    updates.visibility !== undefined ||
    updates.is_public !== undefined ||
    updates.is_private !== undefined;
  const nextVisibility = hasVisibilityChange ? normalizePostVisibility(updates) : undefined;
  const nextIsPublic = nextVisibility !== undefined ? nextVisibility === 'public' : undefined;
  const sharedIdsProvided = updates.shared_with_user_ids !== undefined;

  if (isMockMode) {
    let resolvedOwner = ownerIdForShares;
    const all = readMockPosts()
      .map(p => {
        if (p.id !== postId) return p;
        resolvedOwner = resolvedOwner ?? p.user_id;
        return {
          ...p,
          ...updates,
          ...(nextVisibility !== undefined
            ? { visibility: nextVisibility, is_public: nextIsPublic, is_private: !nextIsPublic }
            : {}),
          created_at: refreshedTimestamp,
          updated_at: refreshedTimestamp,
        };
      })
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    writeMockPosts(all);
    if (nextVisibility && nextVisibility !== 'preferable' && resolvedOwner) {
      await savePostShares(postId, resolvedOwner, []);
    } else if (sharedIdsProvided && resolvedOwner) {
      await savePostShares(postId, resolvedOwner, updates.shared_with_user_ids ?? []);
    }
    return { updatedAt: refreshedTimestamp, error: null };
  }

  const client = getSupabaseClient()!;
  let previousImageUrl: string | null = null;
  if (updates.image_url !== undefined) {
    const { data: existing } = await client
      .from('posts')
      .select('image_url')
      .eq('id', postId)
      .maybeSingle();
    previousImageUrl = (existing as { image_url?: string | null } | null)?.image_url ?? null;
  }

  const {
    profiles: _ignored,
    likes_count: _lc,
    reaction_summary: _rs,
    is_private: _ip,
    shared_with_user_ids: _sw,
    ...payload
  } = updates;

  const { data: updatedRow, error } = await client
    .from('posts')
    .update({
      ...payload,
      ...(nextVisibility !== undefined ? { visibility: nextVisibility, is_public: nextIsPublic } : {}),
      created_at: refreshedTimestamp,
      updated_at: refreshedTimestamp,
    })
    .eq('id', postId)
    .select('id, user_id, created_at')
    .single();

  if (error) {
    return { error: new Error(error.message) };
  }

  if (updates.image_url !== undefined && previousImageUrl) {
    const oldPath = extractStoragePath(previousImageUrl, POST_IMAGES_BUCKET);
    const newPath = extractStoragePath(updates.image_url ?? null, POST_IMAGES_BUCKET);
    if (oldPath && oldPath !== newPath) {
      await deleteStorageFile(POST_IMAGES_BUCKET, previousImageUrl);
    }
  }

  const ownerId = ownerIdForShares ?? (updatedRow as { user_id?: string } | null)?.user_id;
  if (ownerId) {
    if (nextVisibility && nextVisibility !== 'preferable') {
      await savePostShares(postId, ownerId, []);
    } else if (sharedIdsProvided) {
      const { error: shareErr } = await savePostShares(
        postId,
        ownerId,
        updates.shared_with_user_ids ?? [],
      );
      if (shareErr) return { error: shareErr };
    }
  }

  return {
    updatedAt: (updatedRow as { created_at?: string } | null)?.created_at ?? refreshedTimestamp,
    error: null,
  };
}

export async function getUserBookmarks(userId: string): Promise<string[]> {
  if (isMockMode) {
    const map = readMockSet(MOCK_BOOKMARKS_KEY);
    return map[userId] ?? [];
  }
  const client = getSupabaseClient()!;
  const { data } = await client.from('post_bookmarks').select('post_id').eq('user_id', userId);
  return (data ?? []).map((row: { post_id: string }) => row.post_id);
}

export async function togglePostBookmark(
  userId: string,
  postId: string,
  currentlyBookmarked: boolean,
): Promise<{ error: Error | null }> {
  if (isMockMode) {
    const map = readMockSet(MOCK_BOOKMARKS_KEY);
    const list = map[userId] ?? [];
    map[userId] = currentlyBookmarked
      ? list.filter(id => id !== postId)
      : Array.from(new Set([...list, postId]));
    if (typeof window !== 'undefined') window.localStorage.setItem(MOCK_BOOKMARKS_KEY, JSON.stringify(map));
    return { error: null };
  }
  const client = getSupabaseClient()!;
  if (currentlyBookmarked) {
    const { error } = await client
      .from('post_bookmarks')
      .delete()
      .eq('user_id', userId)
      .eq('post_id', postId);
    return { error: error ? new Error(error.message) : null };
  }
  const { error } = await client.from('post_bookmarks').insert({ user_id: userId, post_id: postId });
  return { error: error ? new Error(error.message) : null };
}

/**
 * Toggles or switches the authenticated user's single reaction (`love` | `broken` | `giggles`)
 * on a post: inserts if none, deletes if clicking the same reaction, updates if switching.
 */
export async function togglePostReaction(
  userId: string,
  postId: string,
  reactionType: ReactionType,
): Promise<{ nextUserReaction: ReactionType | null; error: Error | null }> {
  if (isMockMode) {
    const userMap = readMockUserReactionsMap();
    const legacyLikesMap = readMockSet(MOCK_LIKES_KEY);
    const countsMap = readMockReactionCountsMap();

    const userReactions = { ...(userMap[userId] ?? {}) };
    const legacyList = legacyLikesMap[userId] ?? [];

    const existingReaction: ReactionType | null = isValidReaction(userReactions[postId])
      ? userReactions[postId]
      : legacyList.includes(postId)
        ? 'love'
        : null;

    const allPosts = readMockPosts();
    const matchedPost = allPosts.find(p => p.id === postId);
    const prevCounts: ReactionCounts = countsMap[postId]
      ? {
          love: Math.max(0, countsMap[postId].love ?? 0),
          broken: Math.max(0, countsMap[postId].broken ?? 0),
          giggles: Math.max(0, countsMap[postId].giggles ?? 0),
        }
      : { love: Math.max(0, matchedPost?.likes_count ?? 0), broken: 0, giggles: 0 };

    const nextCounts: ReactionCounts = { ...prevCounts };
    let nextUserReaction: ReactionType | null = reactionType;

    if (existingReaction === reactionType) {
      nextCounts[reactionType] = Math.max(0, nextCounts[reactionType] - 1);
      delete userReactions[postId];
      nextUserReaction = null;
    } else {
      if (existingReaction) {
        nextCounts[existingReaction] = Math.max(0, nextCounts[existingReaction] - 1);
      }
      nextCounts[reactionType] = nextCounts[reactionType] + 1;
      userReactions[postId] = reactionType;
    }

    userMap[userId] = userReactions;
    writeMockUserReactionsMap(userMap);

    // Keep legacy likes store clean so removed reactions don't resurrect as 'love'
    if (legacyList.includes(postId)) {
      legacyLikesMap[userId] = legacyList.filter(id => id !== postId);
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(MOCK_LIKES_KEY, JSON.stringify(legacyLikesMap));
        } catch {
          // Ignore storage quota errors
        }
      }
    }

    countsMap[postId] = nextCounts;
    writeMockReactionCountsMap(countsMap);

    const nextTotal = nextCounts.love + nextCounts.broken + nextCounts.giggles;
    const updatedPosts = allPosts.map(p =>
      p.id === postId
        ? {
            ...p,
            likes_count: nextTotal,
            reaction_summary: {
              counts: nextCounts,
              total: nextTotal,
              userReaction: nextUserReaction,
            },
          }
        : p,
    );
    writeMockPosts(updatedPosts);

    return { nextUserReaction, error: null };
  }

  const client = getSupabaseClient()!;
  const { data: existing, error: fetchErr } = await client
    .from('post_likes')
    .select('id, reaction_type')
    .eq('post_id', postId)
    .eq('user_id', userId)
    .maybeSingle();

  if (fetchErr) {
    return { nextUserReaction: null, error: new Error(fetchErr.message) };
  }

  if (!existing) {
    const { error } = await client
      .from('post_likes')
      .insert({ user_id: userId, post_id: postId, reaction_type: reactionType });
    return {
      nextUserReaction: error ? null : reactionType,
      error: error ? new Error(error.message) : null,
    };
  }

  const currentType: ReactionType = isValidReaction(
    (existing as { reaction_type?: string }).reaction_type,
  )
    ? ((existing as { reaction_type?: string }).reaction_type as ReactionType)
    : 'love';

  if (currentType === reactionType) {
    const { error } = await client
      .from('post_likes')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', userId);
    return {
      nextUserReaction: error ? currentType : null,
      error: error ? new Error(error.message) : null,
    };
  }

  const { error } = await client
    .from('post_likes')
    .update({ reaction_type: reactionType })
    .eq('post_id', postId)
    .eq('user_id', userId);

  return {
    nextUserReaction: error ? currentType : reactionType,
    error: error ? new Error(error.message) : null,
  };
}

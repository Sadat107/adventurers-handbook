import { getSupabaseClient, isMockMode } from './client';
import { mockPosts } from './mock/mockData';
import {
  getAllMockProfiles,
  getMockPostSharedUserIds,
  sanitizePostsAuthorPrivacy,
  savePostShares,
} from './privacy';
import { Post, PostVisibility } from '@/types';

const MOCK_POSTS_KEY = 'handbook-mock-posts';
const MOCK_BOOKMARKS_KEY = 'handbook-mock-bookmarks';
const MOCK_LIKES_KEY = 'handbook-mock-likes';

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

export async function getPublicPosts(skillTag?: string, viewerId?: string): Promise<Post[]> {
  if (isMockMode) {
    const all = readMockPosts()
      .filter(p => normalizePostVisibility(p) === 'public')
      .map(hydrateMockAuthor);
    const filtered = skillTag ? all.filter(p => p.skill_tag === skillTag) : all;
    return sanitizePostsAuthorPrivacy(filtered, viewerId);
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
  return sanitizePostsAuthorPrivacy(rows, viewerId);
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
    return sanitizePostsAuthorPrivacy(filtered, viewerId);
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
  return sanitizePostsAuthorPrivacy((data ?? []) as Post[], viewerId);
}

export async function getUserPosts(userId: string): Promise<Post[]> {
  if (isMockMode) {
    const own = readMockPosts()
      .filter(p => p.user_id === userId)
      .map(hydrateMockAuthor);
    return sanitizePostsAuthorPrivacy(own, userId);
  }
  const client = getSupabaseClient()!;
  const { data } = await client
    .from('posts')
    .select(POST_SELECT)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  return sanitizePostsAuthorPrivacy((data ?? []) as Post[], userId);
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
  const { error } = await client.from('posts').delete().eq('id', postId);
  return { error: error ? new Error(error.message) : null };
}

export async function updatePost(
  postId: string,
  updates: Partial<Post>,
  ownerIdForShares?: string,
): Promise<{ error: Error | null }> {
  const hasVisibilityChange =
    updates.visibility !== undefined ||
    updates.is_public !== undefined ||
    updates.is_private !== undefined;
  const nextVisibility = hasVisibilityChange ? normalizePostVisibility(updates) : undefined;
  const nextIsPublic = nextVisibility !== undefined ? nextVisibility === 'public' : undefined;
  const sharedIdsProvided = updates.shared_with_user_ids !== undefined;

  if (isMockMode) {
    let resolvedOwner = ownerIdForShares;
    const all = readMockPosts().map(p => {
      if (p.id !== postId) return p;
      resolvedOwner = resolvedOwner ?? p.user_id;
      return {
        ...p,
        ...updates,
        ...(nextVisibility !== undefined
          ? { visibility: nextVisibility, is_public: nextIsPublic, is_private: !nextIsPublic }
          : {}),
        updated_at: new Date().toISOString(),
      };
    });
    writeMockPosts(all);
    if (nextVisibility && nextVisibility !== 'preferable' && resolvedOwner) {
      await savePostShares(postId, resolvedOwner, []);
    } else if (sharedIdsProvided && resolvedOwner) {
      await savePostShares(postId, resolvedOwner, updates.shared_with_user_ids ?? []);
    }
    return { error: null };
  }

  const client = getSupabaseClient()!;
  const {
    profiles: _ignored,
    likes_count: _lc,
    is_private: _ip,
    shared_with_user_ids: _sw,
    ...payload
  } = updates;

  const { data: updatedRow, error } = await client
    .from('posts')
    .update({
      ...payload,
      ...(nextVisibility !== undefined ? { visibility: nextVisibility, is_public: nextIsPublic } : {}),
      updated_at: new Date().toISOString(),
    })
    .eq('id', postId)
    .select('id, user_id')
    .single();

  if (error) {
    return { error: new Error(error.message) };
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

  return { error: null };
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

export async function getUserLikedPosts(userId: string): Promise<string[]> {
  if (isMockMode) {
    const map = readMockSet(MOCK_LIKES_KEY);
    return map[userId] ?? [];
  }
  const client = getSupabaseClient()!;
  const { data } = await client.from('post_likes').select('post_id').eq('user_id', userId);
  return (data ?? []).map((row: { post_id: string }) => row.post_id);
}

export async function togglePostLike(
  userId: string,
  postId: string,
  currentlyLiked: boolean,
): Promise<{ error: Error | null }> {
  if (isMockMode) {
    const map = readMockSet(MOCK_LIKES_KEY);
    const list = map[userId] ?? [];
    map[userId] = currentlyLiked
      ? list.filter(id => id !== postId)
      : Array.from(new Set([...list, postId]));
    if (typeof window !== 'undefined') window.localStorage.setItem(MOCK_LIKES_KEY, JSON.stringify(map));
    const all = readMockPosts().map(p =>
      p.id === postId
        ? { ...p, likes_count: Math.max(0, (p.likes_count ?? 0) + (currentlyLiked ? -1 : 1)) }
        : p,
    );
    writeMockPosts(all);
    return { error: null };
  }
  const client = getSupabaseClient()!;
  if (currentlyLiked) {
    const { error } = await client
      .from('post_likes')
      .delete()
      .eq('user_id', userId)
      .eq('post_id', postId);
    return { error: error ? new Error(error.message) : null };
  }
  const { error } = await client.from('post_likes').insert({ user_id: userId, post_id: postId });
  return { error: error ? new Error(error.message) : null };
}

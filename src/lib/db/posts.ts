import { getSupabaseClient, isMockMode } from './client';
import { mockPosts } from './mock/mockData';
import { Post } from '@/types';

const MOCK_POSTS_KEY = 'handbook-mock-posts';
const MOCK_BOOKMARKS_KEY = 'handbook-mock-bookmarks';
const MOCK_LIKES_KEY = 'handbook-mock-likes';

let memoryMockPosts: Post[] | null = null;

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
    // Keep posts in memoryMockPosts even if localStorage quota is exceeded (e.g., large DataURL)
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

export async function getPublicPosts(skillTag?: string): Promise<Post[]> {
  if (isMockMode) {
    const all = readMockPosts().filter(p => p.is_public && !p.is_private);
    return skillTag ? all.filter(p => p.skill_tag === skillTag) : all;
  }
  const client = getSupabaseClient()!;
  let query = client
    .from('posts')
    .select('*, profiles(username, full_name, avatar_url)')
    .eq('is_public', true)
    .order('created_at', { ascending: false });
  if (skillTag) query = query.eq('skill_tag', skillTag);
  const { data } = await query;
  return ((data ?? []) as Post[]).filter(p => p.is_public && !p.is_private);
}

/** Public-only posts alias for /board. Private posts are never returned. */
export async function getPosts(skillTag?: string): Promise<Post[]> {
  return getPublicPosts(skillTag);
}

export async function getUserPosts(userId: string): Promise<Post[]> {
  if (isMockMode) {
    return readMockPosts().filter(p => p.user_id === userId || p.user_id === 'mock-user-001');
  }
  const client = getSupabaseClient()!;
  const { data } = await client
    .from('posts')
    .select('*, profiles(username, full_name, avatar_url)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  return (data ?? []) as Post[];
}

export async function createPost(
  post: Omit<Post, 'id' | 'created_at' | 'updated_at'>,
): Promise<{ data: Post | null; error: Error | null }> {
  const normalizedIsPublic = post.is_private !== undefined ? !post.is_private : post.is_public;
  if (isMockMode) {
    const all = readMockPosts();
    const newPost: Post = {
      ...post,
      is_public: normalizedIsPublic,
      is_private: !normalizedIsPublic,
      id: `post-${Date.now()}`,
      likes_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    writeMockPosts([newPost, ...all]);
    return { data: newPost, error: null };
  }
  const client = getSupabaseClient()!;
  const { profiles: _ignored, likes_count: _lc, is_private: _ip, ...insertPayload } = post;
  const { data, error } = await client
    .from('posts')
    .insert({ ...insertPayload, is_public: normalizedIsPublic })
    .select('*, profiles(username, full_name, avatar_url)')
    .single();
  return { data: data as Post | null, error: error ? new Error(error.message) : null };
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
): Promise<{ error: Error | null }> {
  const normalizedIsPublic =
    updates.is_private !== undefined ? !updates.is_private : updates.is_public;
  if (isMockMode) {
    const all = readMockPosts().map(p =>
      p.id === postId
        ? {
            ...p,
            ...updates,
            ...(normalizedIsPublic !== undefined
              ? { is_public: normalizedIsPublic, is_private: !normalizedIsPublic }
              : {}),
            updated_at: new Date().toISOString(),
          }
        : p,
    );
    writeMockPosts(all);
    return { error: null };
  }
  const client = getSupabaseClient()!;
  const { profiles: _ignored, likes_count: _lc, is_private: _ip, ...payload } = updates;
  const { error } = await client
    .from('posts')
    .update({
      ...payload,
      ...(normalizedIsPublic !== undefined ? { is_public: normalizedIsPublic } : {}),
      updated_at: new Date().toISOString(),
    })
    .eq('id', postId);
  return { error: error ? new Error(error.message) : null };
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
    map[userId] = currentlyBookmarked ? list.filter(id => id !== postId) : Array.from(new Set([...list, postId]));
    if (typeof window !== 'undefined') window.localStorage.setItem(MOCK_BOOKMARKS_KEY, JSON.stringify(map));
    return { error: null };
  }
  const client = getSupabaseClient()!;
  if (currentlyBookmarked) {
    const { error } = await client.from('post_bookmarks').delete().eq('user_id', userId).eq('post_id', postId);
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
    map[userId] = currentlyLiked ? list.filter(id => id !== postId) : Array.from(new Set([...list, postId]));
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
    const { error } = await client.from('post_likes').delete().eq('user_id', userId).eq('post_id', postId);
    return { error: error ? new Error(error.message) : null };
  }
  const { error } = await client.from('post_likes').insert({ user_id: userId, post_id: postId });
  return { error: error ? new Error(error.message) : null };
}

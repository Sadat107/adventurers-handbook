import { getSupabaseClient, isMockMode } from './client';
import { getSignedAvatarUrl, invalidateAvatarCache } from './storage';
import { mockCommunityProfiles, mockPosts, mockSkillProgress } from './mock/mockData';
import {
  AvatarVisibility,
  Post,
  PostVisibility,
  PublicProfileView,
  ShareRecipient,
  SkillProgress,
  UserProfile,
} from '@/types';

const MOCK_AVATAR_SHARES_KEY = 'handbook-mock-avatar-shares';
const MOCK_POST_SHARES_KEY = 'handbook-mock-post-shares';
const MOCK_ACCOUNTS_KEY = 'handbook-mock-accounts';
const MOCK_SESSION_KEY = 'mock-session';
const MOCK_POSTS_KEY = 'handbook-mock-posts';
const MOCK_PROGRESS_KEY = 'handbook-mock-progress';

interface ShareMap {
  [ownerOrPostId: string]: string[];
}

function readShareMap(storageKey: string): ShareMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(storageKey);
    return raw ? (JSON.parse(raw) as ShareMap) : {};
  } catch {
    return {};
  }
}

function writeShareMap(storageKey: string, map: ShareMap) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function getAllMockProfiles(): UserProfile[] {
  const byId = new Map<string, UserProfile>();
  for (const p of mockCommunityProfiles) {
    byId.set(p.id, p);
  }
  if (typeof window !== 'undefined') {
    try {
      const rawAccounts = window.localStorage.getItem(MOCK_ACCOUNTS_KEY);
      if (rawAccounts) {
        const accounts = JSON.parse(rawAccounts) as { profile?: UserProfile }[];
        for (const acc of accounts) {
          if (acc?.profile?.id) byId.set(acc.profile.id, acc.profile);
        }
      }
      const rawSession = window.localStorage.getItem(MOCK_SESSION_KEY);
      if (rawSession) {
        const sessionProfile = JSON.parse(rawSession) as UserProfile;
        if (sessionProfile?.id) byId.set(sessionProfile.id, sessionProfile);
      }
    } catch {
      // Ignore parse errors
    }
  }
  return Array.from(byId.values());
}

/**
 * Checks strict avatar visibility isolation:
 * - 'private': ONLY the owner ever sees the photo (never post_shares recipients).
 * - 'preferable': ONLY the owner and explicit avatar_shares recipients see the photo.
 * - 'public': anyone sees the photo (if avatar_path / legacy avatar_url exists).
 */
export async function canViewerViewAvatar(
  target: {
    id: string;
    avatar_path?: string | null;
    avatar_url?: string | null;
    avatar_visibility?: AvatarVisibility;
  },
  viewerId?: string,
  prefetchedAvatarShareOwners?: Set<string>,
): Promise<boolean> {
  const hasAvatarAsset = Boolean(target.avatar_path || target.avatar_url);
  if (!hasAvatarAsset) return false;

  const isOwner = Boolean(viewerId && viewerId === target.id);
  if (isOwner) return true;

  const vis: AvatarVisibility = target.avatar_visibility ?? 'public';
  if (vis === 'public') return true;
  if (vis === 'private') return false;

  // 'preferable'
  if (!viewerId) return false;
  if (prefetchedAvatarShareOwners) {
    return prefetchedAvatarShareOwners.has(target.id);
  }

  if (isMockMode) {
    const shareMap = readShareMap(MOCK_AVATAR_SHARES_KEY);
    return (shareMap[target.id] ?? []).includes(viewerId);
  }

  const client = getSupabaseClient();
  if (!client) return false;
  const { data } = await client.rpc('can_view_avatar', { target_user_id: target.id });
  return Boolean(data);
}

/**
 * Resolves visible avatar URL for a single profile respecting strict avatar isolation.
 */
export async function resolveVisibleAvatarUrl(
  target: {
    id: string;
    avatar_path?: string | null;
    avatar_url?: string | null;
    avatar_visibility?: AvatarVisibility;
  },
  viewerId?: string,
  prefetchedAvatarShareOwners?: Set<string>,
): Promise<string | undefined> {
  const allowed = await canViewerViewAvatar(target, viewerId, prefetchedAvatarShareOwners);
  if (!allowed) return undefined;

  if (target.avatar_path) {
    return getSignedAvatarUrl(target.avatar_path);
  }
  return target.avatar_url ?? undefined;
}

/**
 * Batch-fetches which of the given owner IDs have granted avatar_shares access to `viewerId`.
 */
async function getAvatarShareOwnersForViewer(
  ownerIds: string[],
  viewerId?: string,
): Promise<Set<string>> {
  const result = new Set<string>();
  if (!viewerId || ownerIds.length === 0) return result;

  if (isMockMode) {
    const map = readShareMap(MOCK_AVATAR_SHARES_KEY);
    for (const ownerId of ownerIds) {
      if ((map[ownerId] ?? []).includes(viewerId)) {
        result.add(ownerId);
      }
    }
    return result;
  }

  const client = getSupabaseClient();
  if (!client) return result;

  const { data } = await client
    .from('avatar_shares')
    .select('owner_id')
    .in('owner_id', ownerIds)
    .eq('shared_with_user_id', viewerId);

  for (const row of (data ?? []) as { owner_id: string }[]) {
    result.add(row.owner_id);
  }
  return result;
}

/**
 * Applies author `show_display_name` and `can_view_avatar` privacy rules to post author payloads
 * so hidden names or unauthorized avatar URLs are never exposed to viewers.
 */
export async function sanitizePostsAuthorPrivacy(
  posts: Post[],
  viewerId?: string,
): Promise<Post[]> {
  if (posts.length === 0) return posts;

  const preferableOwnerIds = Array.from(
    new Set(
      posts
        .filter(p => p.profiles?.avatar_visibility === 'preferable' && p.user_id !== viewerId)
        .map(p => p.user_id),
    ),
  );
  const shareOwners = await getAvatarShareOwnersForViewer(preferableOwnerIds, viewerId);

  return Promise.all(
    posts.map(async post => {
      const prof = post.profiles;
      if (!prof) return post;

      const isOwner = Boolean(viewerId && viewerId === post.user_id);
      const showName = isOwner || prof.show_display_name !== false;
      const resolvedAvatar = await resolveVisibleAvatarUrl(
        {
          id: prof.id ?? post.user_id,
          avatar_path: prof.avatar_path,
          avatar_url: prof.avatar_url,
          avatar_visibility: prof.avatar_visibility,
        },
        viewerId,
        shareOwners,
      );

      return {
        ...post,
        profiles: {
          id: prof.id ?? post.user_id,
          username: prof.username,
          full_name: showName ? prof.full_name : undefined,
          show_display_name: prof.show_display_name,
          avatar_visibility: prof.avatar_visibility,
          avatar_path: prof.avatar_path,
          avatar_url: resolvedAvatar,
        },
      };
    }),
  );
}

/**
 * Converts a raw profile record into a viewer-safe ShareRecipient honoring:
 * - show_display_name: true -> includes display_name; false -> username only.
 * - can_view_avatar: photo only if viewer is permitted; otherwise null (initials rendered).
 */
async function toShareRecipient(
  profile: {
    id: string;
    username: string;
    full_name?: string | null;
    show_display_name?: boolean | null;
    avatar_path?: string | null;
    avatar_url?: string | null;
    avatar_visibility?: AvatarVisibility | null;
  },
  viewerId?: string,
  prefetchedAvatarShareOwners?: Set<string>,
): Promise<ShareRecipient> {
  const showName = profile.show_display_name !== false;
  const visibleAvatar = await resolveVisibleAvatarUrl(
    {
      id: profile.id,
      avatar_path: profile.avatar_path,
      avatar_url: profile.avatar_url,
      avatar_visibility: profile.avatar_visibility ?? 'public',
    },
    viewerId,
    prefetchedAvatarShareOwners,
  );

  return {
    id: profile.id,
    username: profile.username,
    show_display_name: showName,
    display_name: showName ? profile.full_name ?? undefined : undefined,
    avatar_url: visibleAvatar ?? null,
  };
}

/**
 * Searches registered users for `post_shares` and `avatar_shares` pickers,
 * strictly respecting each user's `show_display_name` and `can_view_avatar` rules.
 */
export async function searchUsersForSharing(
  query: string,
  currentUserId?: string,
): Promise<ShareRecipient[]> {
  const q = query.trim().toLowerCase();

  if (isMockMode) {
    const profiles = getAllMockProfiles().filter(p => p.id !== currentUserId);
    const matched = profiles.filter(p => {
      if (!q) return true;
      const usernameMatches = p.username.toLowerCase().includes(q);
      const displayMatches = p.show_display_name !== false && (p.full_name || '').toLowerCase().includes(q);
      return usernameMatches || displayMatches;
    });
    const shareOwners = await getAvatarShareOwnersForViewer(
      matched.map(m => m.id),
      currentUserId,
    );
    return Promise.all(matched.slice(0, 15).map(p => toShareRecipient(p, currentUserId, shareOwners)));
  }

  const client = getSupabaseClient();
  if (!client) return [];

  let req = client
    .from('profiles')
    .select('id, username, full_name, show_display_name, avatar_path, avatar_url, avatar_visibility')
    .limit(20);

  if (currentUserId) {
    req = req.neq('id', currentUserId);
  }

  if (q) {
    const escaped = q.replace(/[%_,()]/g, '');
    if (escaped) {
      req = req.or(`username.ilike.%${escaped}%,and(show_display_name.eq.true,full_name.ilike.%${escaped}%)`);
    }
  }

  const { data } = await req;
  const rows = (data ?? []) as UserProfile[];
  const filtered = q
    ? rows.filter(
        p =>
          p.username.toLowerCase().includes(q) ||
          (p.show_display_name !== false && (p.full_name || '').toLowerCase().includes(q)),
      )
    : rows;

  const shareOwners = await getAvatarShareOwnersForViewer(
    filtered.map(r => r.id),
    currentUserId,
  );
  return Promise.all(filtered.slice(0, 15).map(p => toShareRecipient(p, currentUserId, shareOwners)));
}

export async function getAvatarShareRecipients(ownerId: string): Promise<ShareRecipient[]> {
  if (isMockMode) {
    const map = readShareMap(MOCK_AVATAR_SHARES_KEY);
    const ids = map[ownerId] ?? [];
    if (ids.length === 0) return [];
    const profiles = getAllMockProfiles().filter(p => ids.includes(p.id));
    const shareOwners = await getAvatarShareOwnersForViewer(ids, ownerId);
    return Promise.all(profiles.map(p => toShareRecipient(p, ownerId, shareOwners)));
  }

  const client = getSupabaseClient();
  if (!client) return [];

  const { data: shareRows } = await client
    .from('avatar_shares')
    .select('shared_with_user_id')
    .eq('owner_id', ownerId);

  const ids = ((shareRows ?? []) as { shared_with_user_id: string }[]).map(
    r => r.shared_with_user_id,
  );
  if (ids.length === 0) return [];

  const { data: profiles } = await client
    .from('profiles')
    .select('id, username, full_name, show_display_name, avatar_path, avatar_url, avatar_visibility')
    .in('id', ids);

  const shareOwners = await getAvatarShareOwnersForViewer(ids, ownerId);
  return Promise.all(((profiles ?? []) as UserProfile[]).map(p => toShareRecipient(p, ownerId, shareOwners)));
}

export async function saveAvatarShares(
  ownerId: string,
  recipientIds: string[],
): Promise<{ error: Error | null }> {
  const uniqueIds = Array.from(new Set(recipientIds.filter(id => id && id !== ownerId)));
  invalidateAvatarCache(ownerId);

  if (isMockMode) {
    const map = readShareMap(MOCK_AVATAR_SHARES_KEY);
    map[ownerId] = uniqueIds;
    writeShareMap(MOCK_AVATAR_SHARES_KEY, map);
    return { error: null };
  }

  const client = getSupabaseClient();
  if (!client) return { error: new Error('Supabase client unavailable') };

  const { error: delErr } = await client.from('avatar_shares').delete().eq('owner_id', ownerId);
  if (delErr) return { error: new Error(delErr.message) };

  if (uniqueIds.length === 0) return { error: null };

  const { error: insErr } = await client.from('avatar_shares').insert(
    uniqueIds.map(sharedWithId => ({
      owner_id: ownerId,
      shared_with_user_id: sharedWithId,
    })),
  );
  return { error: insErr ? new Error(insErr.message) : null };
}

export async function getPostShareRecipients(
  postId: string,
  viewerId?: string,
): Promise<ShareRecipient[]> {
  if (isMockMode) {
    const shareMap = readShareMap(MOCK_POST_SHARES_KEY);
    let ids = shareMap[postId];
    if (!ids) {
      const seed = mockPosts.find(p => p.id === postId)?.shared_with_user_ids ?? [];
      ids = seed;
    }
    if (ids.length === 0) return [];
    const profiles = getAllMockProfiles().filter(p => ids.includes(p.id));
    const shareOwners = await getAvatarShareOwnersForViewer(ids, viewerId);
    return Promise.all(profiles.map(p => toShareRecipient(p, viewerId, shareOwners)));
  }

  const client = getSupabaseClient();
  if (!client) return [];

  const { data: shareRows } = await client
    .from('post_shares')
    .select('shared_with_user_id')
    .eq('post_id', postId);

  const ids = ((shareRows ?? []) as { shared_with_user_id: string }[]).map(
    r => r.shared_with_user_id,
  );
  if (ids.length === 0) return [];

  const { data: profiles } = await client
    .from('profiles')
    .select('id, username, full_name, show_display_name, avatar_path, avatar_url, avatar_visibility')
    .in('id', ids);

  const shareOwners = await getAvatarShareOwnersForViewer(ids, viewerId);
  return Promise.all(((profiles ?? []) as UserProfile[]).map(p => toShareRecipient(p, viewerId, shareOwners)));
}

export function getMockPostSharedUserIds(postId: string): string[] {
  const shareMap = readShareMap(MOCK_POST_SHARES_KEY);
  if (shareMap[postId]) return shareMap[postId];
  return mockPosts.find(p => p.id === postId)?.shared_with_user_ids ?? [];
}

export async function savePostShares(
  postId: string,
  ownerId: string,
  recipientIds: string[],
): Promise<{ error: Error | null }> {
  const uniqueIds = Array.from(new Set(recipientIds.filter(id => id && id !== ownerId)));

  if (isMockMode) {
    const map = readShareMap(MOCK_POST_SHARES_KEY);
    map[postId] = uniqueIds;
    writeShareMap(MOCK_POST_SHARES_KEY, map);
    return { error: null };
  }

  const client = getSupabaseClient();
  if (!client) return { error: new Error('Supabase client unavailable') };

  const { error: delErr } = await client.from('post_shares').delete().eq('post_id', postId);
  if (delErr) return { error: new Error(delErr.message) };

  if (uniqueIds.length === 0) return { error: null };

  const { error: insErr } = await client.from('post_shares').insert(
    uniqueIds.map(sharedWithId => ({
      post_id: postId,
      owner_id: ownerId,
      shared_with_user_id: sharedWithId,
    })),
  );
  return { error: insErr ? new Error(insErr.message) : null };
}

/**
 * Loads a visitor-safe profile view that never leaks hidden fields in client payloads.
 */
export async function getVisitorProfileView(
  targetUsername: string,
  viewerId?: string,
): Promise<PublicProfileView | null> {
  const cleanUsername = decodeURIComponent(targetUsername).trim().toLowerCase();
  if (!cleanUsername) return null;

  if (isMockMode) {
    const profile = getAllMockProfiles().find(
      p => p.username.toLowerCase() === cleanUsername,
    );
    if (!profile) return null;

    const isOwner = Boolean(viewerId && viewerId === profile.id);
    const showDisplayName = profile.show_display_name !== false;
    const showBio = profile.show_bio !== false;
    const showSkills = profile.show_skills !== false;
    const showPins = profile.show_pins !== false;
    const avatarUrl = await resolveVisibleAvatarUrl(profile, viewerId);
    const canViewAvatar = Boolean(avatarUrl);

    const isFullyPrivate =
      !isOwner && !showDisplayName && !showBio && !showSkills && !showPins && !canViewAvatar;

    let skillProgress: SkillProgress[] = [];
    if (isOwner || showSkills) {
      try {
        const rawProgress =
          typeof window !== 'undefined' ? window.localStorage.getItem(MOCK_PROGRESS_KEY) : null;
        const map = rawProgress ? (JSON.parse(rawProgress) as Record<string, SkillProgress[]>) : {};
        skillProgress = map[profile.id] ?? mockSkillProgress.filter(sp => sp.user_id === profile.id);
      } catch {
        skillProgress = [];
      }
    }

    let posts: Post[] = [];
    if (isOwner || showPins) {
      let allPosts = mockPosts;
      if (typeof window !== 'undefined') {
        try {
          const raw = window.localStorage.getItem(MOCK_POSTS_KEY);
          if (raw) allPosts = JSON.parse(raw) as Post[];
        } catch {
          // fallback to seed
        }
      }
      const owned = allPosts.filter(p => p.user_id === profile.id);
      const visible = owned.filter(p => {
        const vis: PostVisibility = p.visibility ?? (p.is_public ? 'public' : 'private');
        if (isOwner) return true;
        if (vis === 'public') return true;
        if (vis === 'preferable' && viewerId) {
          return getMockPostSharedUserIds(p.id).includes(viewerId);
        }
        return false;
      });
      posts = await sanitizePostsAuthorPrivacy(
        visible.map(p => ({
          ...p,
          profiles: {
            id: profile.id,
            username: profile.username,
            full_name: profile.full_name,
            show_display_name: profile.show_display_name,
            avatar_visibility: profile.avatar_visibility,
            avatar_path: profile.avatar_path,
            avatar_url: profile.avatar_url,
          },
        })),
        viewerId,
      );
    }

    return {
      id: profile.id,
      username: profile.username,
      display_name: isOwner || showDisplayName ? profile.full_name : undefined,
      bio: isOwner || showBio ? profile.bio : undefined,
      avatar_url: avatarUrl,
      show_display_name: showDisplayName,
      show_bio: showBio,
      show_skills: showSkills,
      show_pins: showPins,
      can_view_avatar: canViewAvatar,
      is_fully_private: isFullyPrivate,
      created_at: profile.created_at,
      skill_progress: skillProgress,
      posts,
    };
  }

  const client = getSupabaseClient();
  if (!client) return null;

  // Step 1: Fetch only non-sensitive visibility flags + username (never full_name or bio unconditionally)
  const { data: base } = await client
    .from('profiles')
    .select(
      'id, username, avatar_path, avatar_url, avatar_visibility, show_display_name, show_bio, show_skills, show_pins, created_at',
    )
    .ilike('username', cleanUsername)
    .single();

  if (!base) return null;

  const isOwner = Boolean(viewerId && viewerId === base.id);
  const showDisplayName = base.show_display_name !== false;
  const showBio = base.show_bio !== false;
  const showSkills = base.show_skills !== false;
  const showPins = base.show_pins !== false;

  const avatarUrl = await resolveVisibleAvatarUrl(
    {
      id: base.id,
      avatar_path: base.avatar_path,
      avatar_url: base.avatar_url,
      avatar_visibility: base.avatar_visibility as AvatarVisibility,
    },
    viewerId,
  );
  const canViewAvatar = Boolean(avatarUrl);

  const isFullyPrivate =
    !isOwner && !showDisplayName && !showBio && !showSkills && !showPins && !canViewAvatar;

  // Step 2: Conditionally fetch ONLY permitted fields so hidden data never enters client payload
  let displayName: string | undefined;
  let bio: string | undefined;
  if (isOwner || showDisplayName || showBio) {
    const cols: string[] = [];
    if (isOwner || showDisplayName) cols.push('full_name');
    if (isOwner || showBio) cols.push('bio');
    if (cols.length > 0) {
      const { data: extra } = await client
        .from('profiles')
        .select(cols.join(', '))
        .eq('id', base.id)
        .single();
      const rec = extra as { full_name?: string; bio?: string } | null;
      if (isOwner || showDisplayName) displayName = rec?.full_name;
      if (isOwner || showBio) bio = rec?.bio;
    }
  }

  let skillProgress: SkillProgress[] = [];
  if (isOwner || showSkills) {
    const { data: sp } = await client.from('skill_progress').select('*').eq('user_id', base.id);
    skillProgress = (sp ?? []) as SkillProgress[];
  }

  let posts: Post[] = [];
  if (isOwner || showPins) {
    let query = client
      .from('posts')
      .select(
        '*, profiles(id, username, full_name, show_display_name, avatar_path, avatar_url, avatar_visibility)',
      )
      .eq('user_id', base.id)
      .order('created_at', { ascending: false });

    if (!isOwner) {
      query = query.in('visibility', ['public', 'preferable']);
    }

    const { data: rawPosts } = await query;
    posts = await sanitizePostsAuthorPrivacy((rawPosts ?? []) as Post[], viewerId);
  }

  return {
    id: base.id,
    username: base.username,
    display_name: displayName,
    bio,
    avatar_url: avatarUrl,
    show_display_name: showDisplayName,
    show_bio: showBio,
    show_skills: showSkills,
    show_pins: showPins,
    can_view_avatar: canViewAvatar,
    is_fully_private: isFullyPrivate,
    created_at: base.created_at,
    skill_progress: skillProgress,
    posts,
  };
}

import { createPost } from '@/lib/db/posts';
import { isBrowserOnline } from '@/lib/network';
import { Post, UserProfile } from '@/types';

export interface OfflinePrivateNote {
  localId: string;
  userId: string;
  title: string;
  content: string;
  tags: string[];
  skill_category?: string;
  created_at: string;
  syncStatus: 'pending' | 'syncing' | 'failed';
}

export const OFFLINE_NOTES_PREFIX = 'ah_offline_private_notes_';
export const OFFLINE_NOTES_SYNCED_EVENT = 'handbook-offline-notes-synced';

function storageKey(userId: string): string {
  return `${OFFLINE_NOTES_PREFIX}${userId}`;
}

export function readOfflinePrivateNotes(userId?: string): OfflinePrivateNote[] {
  if (typeof window === 'undefined' || !userId) return [];
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as OfflinePrivateNote[];
  } catch {
    return [];
  }
}

export function writeOfflinePrivateNotes(userId: string, notes: OfflinePrivateNote[]): void {
  if (typeof window === 'undefined' || !userId) return;
  try {
    if (notes.length === 0) {
      window.localStorage.removeItem(storageKey(userId));
    } else {
      window.localStorage.setItem(storageKey(userId), JSON.stringify(notes));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function addOfflinePrivateNote(
  userId: string,
  input: {
    title: string;
    content: string;
    tags?: string[];
    skill_category?: string;
  },
): OfflinePrivateNote {
  const existing = readOfflinePrivateNotes(userId);
  const note: OfflinePrivateNote = {
    localId: `offline-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    userId,
    title: input.title,
    content: input.content,
    tags: input.tags ?? [],
    skill_category: input.skill_category || undefined,
    created_at: new Date().toISOString(),
    syncStatus: 'pending',
  };
  writeOfflinePrivateNotes(userId, [note, ...existing]);
  return note;
}

export function updateOfflinePrivateNote(
  userId: string,
  localId: string,
  updates: {
    title?: string;
    content?: string;
    tags?: string[];
    skill_category?: string;
  },
): OfflinePrivateNote | null {
  const existing = readOfflinePrivateNotes(userId);
  let updated: OfflinePrivateNote | null = null;
  const next = existing.map(note => {
    if (note.localId !== localId) return note;
    updated = {
      ...note,
      title: updates.title !== undefined ? updates.title : note.title,
      content: updates.content !== undefined ? updates.content : note.content,
      tags: updates.tags !== undefined ? updates.tags : note.tags,
      skill_category:
        updates.skill_category !== undefined ? updates.skill_category : note.skill_category,
      created_at: new Date().toISOString(),
      syncStatus: 'pending',
    };
    return updated;
  });
  if (updated) {
    writeOfflinePrivateNotes(userId, next);
  }
  return updated;
}

export function deleteOfflinePrivateNote(userId: string, localId: string): boolean {
  const existing = readOfflinePrivateNotes(userId);
  const next = existing.filter(note => note.localId !== localId);
  if (next.length === existing.length) return false;
  writeOfflinePrivateNotes(userId, next);
  return true;
}

export function offlineNoteToPost(
  note: OfflinePrivateNote,
  profile?: Partial<UserProfile> | null,
): Post {
  return {
    id: note.localId,
    user_id: note.userId,
    type: 'note',
    title: note.title,
    content: note.content,
    image_url: null,
    skill_tag: note.skill_category,
    tags: note.tags,
    visibility: 'private',
    is_public: false,
    is_private: true,
    likes_count: 0,
    reaction_summary: {
      counts: { love: 0, broken: 0, giggles: 0 },
      total: 0,
      userReaction: null,
    },
    created_at: note.created_at,
    updated_at: note.created_at,
    is_offline_pending: true,
    offline_sync_status: note.syncStatus,
    profiles: profile
      ? {
          id: note.userId,
          username: profile.username ?? 'adventurer',
          full_name: profile.full_name,
          avatar_url: profile.avatar_url,
          avatar_path: profile.avatar_path,
          avatar_visibility: profile.avatar_visibility,
          show_display_name: profile.show_display_name,
        }
      : undefined,
  };
}

const inFlightSyncs = new Map<string, Promise<{ syncedCount: number; failedCount: number }>>();

/**
 * Single-flight queue processor that uploads queued offline private notes
 * for a given userId once online, deduplicating concurrent calls.
 */
export async function syncOfflinePrivateNotes(
  userId: string,
): Promise<{ syncedCount: number; failedCount: number }> {
  if (!userId || !isBrowserOnline()) {
    return { syncedCount: 0, failedCount: 0 };
  }

  const existingPromise = inFlightSyncs.get(userId);
  if (existingPromise) {
    return existingPromise;
  }

  const runSync = async (): Promise<{ syncedCount: number; failedCount: number }> => {
    const queue = readOfflinePrivateNotes(userId);
    if (queue.length === 0) {
      return { syncedCount: 0, failedCount: 0 };
    }

    let syncedCount = 0;
    let failedCount = 0;

    // Upload oldest-first so timeline order matches creation order
    const ordered = [...queue].reverse();

    for (const note of ordered) {
      if (!isBrowserOnline()) {
        break;
      }

      // Mark syncing in localStorage
      const beforeList = readOfflinePrivateNotes(userId).map(item =>
        item.localId === note.localId ? { ...item, syncStatus: 'syncing' as const } : item,
      );
      writeOfflinePrivateNotes(userId, beforeList);

      try {
        const { data, error } = await createPost({
          user_id: userId,
          type: 'note',
          title: note.title,
          content: note.content,
          skill_tag: note.skill_category || undefined,
          tags: note.tags,
          visibility: 'private',
          is_public: false,
          is_private: true,
        });

        if (error || !data) {
          failedCount += 1;
          const failedList = readOfflinePrivateNotes(userId).map(item =>
            item.localId === note.localId ? { ...item, syncStatus: 'failed' as const } : item,
          );
          writeOfflinePrivateNotes(userId, failedList);
          continue;
        }

        // Remove synced item immediately so partial failures never duplicate rows
        const remaining = readOfflinePrivateNotes(userId).filter(
          item => item.localId !== note.localId,
        );
        writeOfflinePrivateNotes(userId, remaining);
        syncedCount += 1;
      } catch {
        failedCount += 1;
        const failedList = readOfflinePrivateNotes(userId).map(item =>
          item.localId === note.localId ? { ...item, syncStatus: 'failed' as const } : item,
        );
        writeOfflinePrivateNotes(userId, failedList);
      }
    }

    if (syncedCount > 0 && typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent(OFFLINE_NOTES_SYNCED_EVENT, {
          detail: { userId, syncedCount },
        }),
      );
    }

    return { syncedCount, failedCount };
  };

  const promise = runSync().finally(() => {
    inFlightSyncs.delete(userId);
  });
  inFlightSyncs.set(userId, promise);
  return promise;
}

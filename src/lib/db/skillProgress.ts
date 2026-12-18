import { getSupabaseClient, isMockMode } from './client';
import { mockSkillProgress } from './mock/mockData';
import { isBrowserOnline } from '@/lib/network';
import { SkillProgress } from '@/types';

const MOCK_PROGRESS_KEY = 'handbook-mock-progress';
const CACHE_PROGRESS_PREFIX = 'ah_skill_progress_cache_';

function readProgressCache(userId: string): SkillProgress[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(`${CACHE_PROGRESS_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SkillProgress[]) : [];
  } catch {
    return [];
  }
}

function writeProgressCache(userId: string, items: SkillProgress[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${CACHE_PROGRESS_PREFIX}${userId}`, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

function upsertProgressCacheItem(userId: string, item: SkillProgress): void {
  const current = readProgressCache(userId);
  const idx = current.findIndex(
    p => p.skill_slug === item.skill_slug && p.module_id === item.module_id,
  );
  const next = idx >= 0 ? current.map((p, i) => (i === idx ? item : p)) : [...current, item];
  writeProgressCache(userId, next);
}

function mergeSkillCache(userId: string, skillSlug: string, items: SkillProgress[]): void {
  const current = readProgressCache(userId).filter(p => p.skill_slug !== skillSlug);
  writeProgressCache(userId, [...current, ...items]);
}

function readMockProgress(userId: string): SkillProgress[] {
  if (typeof window === 'undefined') return mockSkillProgress;
  try {
    const raw = window.localStorage.getItem(MOCK_PROGRESS_KEY);
    const all: Record<string, SkillProgress[]> = raw ? JSON.parse(raw) : {};
    if (!all[userId]) {
      all[userId] = mockSkillProgress.map(p => ({ ...p, user_id: userId }));
      window.localStorage.setItem(MOCK_PROGRESS_KEY, JSON.stringify(all));
    }
    return all[userId];
  } catch {
    return mockSkillProgress;
  }
}

function writeMockProgress(userId: string, items: SkillProgress[]) {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(MOCK_PROGRESS_KEY);
    const all: Record<string, SkillProgress[]> = raw ? JSON.parse(raw) : {};
    all[userId] = items;
    window.localStorage.setItem(MOCK_PROGRESS_KEY, JSON.stringify(all));
  } catch {
    // ignore storage errors
  }
}

export async function getSkillProgress(userId: string, skillSlug: string): Promise<SkillProgress[]> {
  if (isMockMode) {
    return readMockProgress(userId).filter(p => p.skill_slug === skillSlug);
  }
  if (!isBrowserOnline()) {
    return readProgressCache(userId).filter(p => p.skill_slug === skillSlug);
  }
  try {
    const client = getSupabaseClient()!;
    const { data, error } = await client
      .from('skill_progress')
      .select('*')
      .eq('user_id', userId)
      .eq('skill_slug', skillSlug);
    if (error) {
      return readProgressCache(userId).filter(p => p.skill_slug === skillSlug);
    }
    const items = (data ?? []) as SkillProgress[];
    mergeSkillCache(userId, skillSlug, items);
    return items;
  } catch {
    return readProgressCache(userId).filter(p => p.skill_slug === skillSlug);
  }
}

export async function getAllSkillProgress(userId: string): Promise<SkillProgress[]> {
  if (isMockMode) {
    return readMockProgress(userId);
  }
  if (!isBrowserOnline()) {
    return readProgressCache(userId);
  }
  try {
    const client = getSupabaseClient()!;
    const { data, error } = await client.from('skill_progress').select('*').eq('user_id', userId);
    if (error) {
      return readProgressCache(userId);
    }
    const items = (data ?? []) as SkillProgress[];
    writeProgressCache(userId, items);
    return items;
  } catch {
    return readProgressCache(userId);
  }
}

export async function toggleModuleComplete(
  userId: string,
  skillSlug: string,
  moduleId: string,
  completed: boolean,
  notes?: string,
): Promise<{ error: Error | null }> {
  if (isMockMode) {
    const current = readMockProgress(userId);
    const idx = current.findIndex(p => p.skill_slug === skillSlug && p.module_id === moduleId);
    const nextItem: SkillProgress = {
      id: idx >= 0 ? current[idx].id : `sp-${Date.now()}`,
      user_id: userId,
      skill_slug: skillSlug,
      module_id: moduleId,
      completed,
      notes: notes ?? (idx >= 0 ? current[idx].notes : undefined),
      updated_at: new Date().toISOString(),
    };
    const updated = idx >= 0 ? current.map((p, i) => (i === idx ? nextItem : p)) : [...current, nextItem];
    writeMockProgress(userId, updated);
    return { error: null };
  }
  if (!isBrowserOnline()) {
    return { error: new Error('You are offline. Reconnect to sync skill progress.') };
  }
  try {
    const client = getSupabaseClient()!;
    const nowIso = new Date().toISOString();
    const { error } = await client.from('skill_progress').upsert(
      {
        user_id: userId,
        skill_slug: skillSlug,
        module_id: moduleId,
        completed,
        ...(notes !== undefined ? { notes } : {}),
        updated_at: nowIso,
      },
      { onConflict: 'user_id,skill_slug,module_id' },
    );
    if (!error) {
      upsertProgressCacheItem(userId, {
        id: `${skillSlug}-${moduleId}`,
        user_id: userId,
        skill_slug: skillSlug,
        module_id: moduleId,
        completed,
        notes,
        updated_at: nowIso,
      });
    }
    return { error: error ? new Error(error.message) : null };
  } catch (err) {
    return { error: err instanceof Error ? err : new Error('Network error updating progress') };
  }
}

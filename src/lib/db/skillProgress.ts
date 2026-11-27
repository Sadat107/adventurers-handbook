import { getSupabaseClient, isMockMode } from './client';
import { mockSkillProgress } from './mock/mockData';
import { SkillProgress } from '@/types';

const MOCK_PROGRESS_KEY = 'handbook-mock-progress';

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
  const client = getSupabaseClient()!;
  const { data } = await client
    .from('skill_progress')
    .select('*')
    .eq('user_id', userId)
    .eq('skill_slug', skillSlug);
  return (data ?? []) as SkillProgress[];
}

export async function getAllSkillProgress(userId: string): Promise<SkillProgress[]> {
  if (isMockMode) {
    return readMockProgress(userId);
  }
  const client = getSupabaseClient()!;
  const { data } = await client.from('skill_progress').select('*').eq('user_id', userId);
  return (data ?? []) as SkillProgress[];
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
  const client = getSupabaseClient()!;
  const { error } = await client.from('skill_progress').upsert(
    {
      user_id: userId,
      skill_slug: skillSlug,
      module_id: moduleId,
      completed,
      ...(notes !== undefined ? { notes } : {}),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,skill_slug,module_id' },
  );
  return { error: error ? new Error(error.message) : null };
}

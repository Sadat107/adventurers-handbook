export type ThemeId =
  | 'off-white'
  | 'sky-blue'
  | 'calm-pink'
  | 'dark-blue'
  | 'carbon-black'
  | 'dark-smaragdine';
export type Gender = 'male' | 'female' | 'prefer_not_to_say';
export type PostType = 'pin' | 'note' | 'hybrid';

export interface Theme {
  id: ThemeId;
  name: string;
  vars: {
    '--color-bg': string;
    '--color-surface': string;
    '--color-primary': string;
    '--color-primary-hover': string;
    '--color-text': string;
    '--color-text-muted': string;
    '--color-border': string;
    '--color-accent': string;
    '--theme-color': string;
    '--bg-primary'?: string;
    '--bg-card'?: string;
    '--bg-secondary'?: string;
    '--bg-secondary-hover'?: string;
    '--surface-accent'?: string;
    '--border-color'?: string;
    '--accent-primary'?: string;
    '--accent-secondary'?: string;
    '--accent-secondary-text'?: string;
    '--primary'?: string;
  };
}

export interface UserProfile {
  id: string;
  username: string;
  full_name: string;
  email?: string;
  avatar_url?: string;
  gender: Gender;
  theme: ThemeId;
  created_at: string;
  updated_at: string;
}

export type SkillSlug =
  | 'calligraphy'
  | 'quranic-arabic'
  | 'workout'
  | 'culinary'
  | 'painting-sketching';

export interface SkillConfig {
  slug: SkillSlug;
  title: string;
  description: string;
  icon: string;
  color: string;
  gradient: string;
  modules: SkillModule[];
}

export interface SkillModule {
  id: string;
  title: string;
  description: string;
  estimatedMinutes: number;
}

export interface SkillProgress {
  id: string;
  user_id: string;
  skill_slug: SkillSlug | string;
  module_id: string;
  completed: boolean;
  notes?: string;
  updated_at: string;
}

export interface Post {
  id: string;
  user_id: string;
  type: PostType;
  title: string;
  content?: string;
  image_url?: string;
  external_link?: string;
  skill_tag?: SkillSlug | string;
  tags: string[];
  is_public: boolean;
  is_private?: boolean;
  likes_count?: number;
  created_at: string;
  updated_at: string;
  profiles?: { username: string; full_name: string; avatar_url?: string };
}

export interface PostBookmark {
  id: string;
  user_id: string;
  post_id: string;
  created_at: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}

export type CyclePhase = 'period' | 'cramp-prep' | 'ovulation' | 'follicular' | 'luteal';

export interface CycleData {
  lastPeriodStart: string;
  cycleLength: number;
  periodDuration: number;
  pastStarts?: string[];
}

export type ThemeId =
  | 'off-white'
  | 'sky-blue'
  | 'calm-pink'
  | 'dark-blue'
  | 'carbon-black'
  | 'dark-smaragdine';
export type Gender = 'male' | 'female' | 'prefer_not_to_say';
export type PostType = 'pin' | 'note' | 'hybrid';
export type PostVisibility = 'public' | 'private' | 'preferable';
export type AvatarVisibility = 'public' | 'private' | 'preferable';
export type ReactionType = 'love' | 'broken' | 'giggles';

export interface ReactionCounts {
  love: number;
  broken: number;
  giggles: number;
}

export interface PostReactionSummary {
  counts: ReactionCounts;
  total: number;
  userReaction: ReactionType | null;
}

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
  bio?: string;
  avatar_url?: string;
  avatar_path?: string | null;
  avatar_visibility?: AvatarVisibility;
  show_display_name?: boolean;
  show_bio?: boolean;
  show_skills?: boolean;
  show_pins?: boolean;
  timezone?: string;
  prayer_school?: string;
  gender: Gender;
  theme: ThemeId;
  created_at: string;
  updated_at: string;
}

export interface ShareRecipient {
  id: string;
  username: string;
  display_name?: string;
  show_display_name: boolean;
  avatar_url?: string | null;
}

export interface PublicProfileView {
  id: string;
  username: string;
  display_name?: string;
  bio?: string;
  avatar_url?: string;
  show_display_name: boolean;
  show_bio: boolean;
  show_skills: boolean;
  show_pins: boolean;
  can_view_avatar: boolean;
  is_fully_private: boolean;
  created_at: string;
  skill_progress: SkillProgress[];
  posts: Post[];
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
  image_url?: string | null;
  external_link?: string | null;
  skill_tag?: SkillSlug | string;
  tags: string[];
  visibility?: PostVisibility;
  is_public: boolean;
  is_private?: boolean;
  shared_with_user_ids?: string[];
  likes_count?: number;
  reaction_summary?: PostReactionSummary;
  is_offline_pending?: boolean;
  offline_sync_status?: 'pending' | 'syncing' | 'failed';
  created_at: string;
  updated_at: string;
  profiles?: {
    id?: string;
    username: string;
    full_name?: string;
    avatar_url?: string;
    avatar_path?: string | null;
    avatar_visibility?: AvatarVisibility;
    show_display_name?: boolean;
  };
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

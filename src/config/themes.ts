import { Theme, ThemeId } from '@/types';

export const themes: Theme[] = [
  {
    id: 'off-white',
    name: 'Off White',
    vars: {
      '--color-bg': '#FAF9F6',
      '--color-surface': '#FFFFFF',
      '--color-primary': '#6366F1',
      '--color-primary-hover': '#4F46E5',
      '--color-text': '#1F2937',
      '--color-text-muted': '#6B7280',
      '--color-border': '#E5E7EB',
      '--color-accent': '#F59E0B',
      '--theme-color': '#FAF9F6',
    },
  },
  {
    id: 'sky-blue',
    name: 'Sky Blue',
    vars: {
      '--color-bg': '#EBF6FF',
      '--color-surface': '#F7FBFF',
      '--color-primary': '#0EA5E9',
      '--color-primary-hover': '#0284C7',
      '--color-text': '#0F2942',
      '--color-text-muted': '#4B6A88',
      '--color-border': '#BAE6FD',
      '--color-accent': '#06B6D4',
      '--theme-color': '#EBF6FF',
    },
  },
  {
    id: 'calm-pink',
    name: 'Calm Pink',
    vars: {
      '--color-bg': '#FDF2F5',
      '--color-surface': '#FFF9FA',
      '--color-primary': '#EC4899',
      '--color-primary-hover': '#DB2777',
      '--color-text': '#3D1F2B',
      '--color-text-muted': '#9D6B7E',
      '--color-border': '#FBD0DC',
      '--color-accent': '#F43F5E',
      '--theme-color': '#FDF2F5',
    },
  },
  {
    id: 'dark-blue',
    name: 'Dark Blue',
    vars: {
      '--color-bg': '#0B192C',
      '--color-surface': '#132743',
      '--color-primary': '#60A5FA',
      '--color-primary-hover': '#93C5FD',
      '--color-text': '#E6F1FF',
      '--color-text-muted': '#94A3B8',
      '--color-border': '#1E3A5F',
      '--color-accent': '#38BDF8',
      '--theme-color': '#0B192C',
    },
  },
  {
    id: 'carbon-black',
    name: 'Carbon Black',
    vars: {
      '--color-bg': '#0A0A0C',
      '--color-surface': '#121216',
      '--color-primary': '#C41624',
      '--color-primary-hover': '#DC1E2E',
      '--color-text': '#F4F4F6',
      '--color-text-muted': '#A1A1AA',
      '--color-border': '#22222A',
      '--color-accent': '#8B6CE8',
      '--theme-color': '#0A0A0C',
      '--bg-primary': '#0A0A0C',
      '--bg-card': '#121216',
      '--bg-secondary': '#1C1528',
      '--bg-secondary-hover': '#261D36',
      '--surface-accent': '#1C1528',
      '--border-color': '#22222A',
      '--accent-primary': '#C41624',
      '--accent-secondary': '#8B6CE8',
      '--accent-secondary-text': '#C4B5FD',
      '--primary': '#C41624',
    },
  },
  {
    id: 'dark-smaragdine',
    name: 'Dark Smaragdine',
    vars: {
      '--color-bg': '#061612',
      '--color-surface': '#0C241E',
      '--color-primary': '#10B981',
      '--color-primary-hover': '#34D399',
      '--color-text': '#ECFDF5',
      '--color-text-muted': '#86C8B4',
      '--color-border': '#164237',
      '--color-accent': '#34D399',
      '--theme-color': '#061612',
    },
  },
];

export const defaultTheme: ThemeId = 'off-white';
export const DARK_THEMES: ThemeId[] = ['dark-blue', 'carbon-black', 'dark-smaragdine'];

export function normalizeThemeId(value: unknown): ThemeId {
  if (value === 'carbon-gray') return 'carbon-black';
  if (typeof value === 'string' && themes.some(t => t.id === value)) {
    return value as ThemeId;
  }
  return defaultTheme;
}

export const getTheme = (id: ThemeId | string): Theme => {
  const normalized = normalizeThemeId(id);
  return themes.find(t => t.id === normalized) ?? themes[0];
};

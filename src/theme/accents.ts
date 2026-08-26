export type AccentKey = 'amber' | 'indigo' | 'emerald' | 'rose' | 'cyan' | 'amethyst';

export interface AccentConfig {
  key: AccentKey;
  name: string;
  color: string;
  strong: string;
  softDark: string;
  softLight: string;
  glow: string;
  textOnAccent: string;
}

export const ACCENT_PALETTES: Record<AccentKey, AccentConfig> = {
  amber: {
    key: 'amber',
    name: 'Amber Gold',
    color: '#FFB800',
    strong: '#E6A600',
    softDark: 'rgba(255, 184, 0, 0.14)',
    softLight: 'rgba(255, 184, 0, 0.16)',
    glow: 'rgba(255, 184, 0, 0.40)',
    textOnAccent: '#000000',
  },
  indigo: {
    key: 'indigo',
    name: 'Electric Indigo',
    color: '#6366F1',
    strong: '#4F46E5',
    softDark: 'rgba(99, 102, 241, 0.18)',
    softLight: 'rgba(99, 102, 241, 0.14)',
    glow: 'rgba(99, 102, 241, 0.45)',
    textOnAccent: '#FFFFFF',
  },
  emerald: {
    key: 'emerald',
    name: 'Emerald',
    color: '#10B981',
    strong: '#059669',
    softDark: 'rgba(16, 185, 129, 0.18)',
    softLight: 'rgba(16, 185, 129, 0.14)',
    glow: 'rgba(16, 185, 129, 0.40)',
    textOnAccent: '#FFFFFF',
  },
  rose: {
    key: 'rose',
    name: 'Rose',
    color: '#F43F5E',
    strong: '#E11D48',
    softDark: 'rgba(244, 63, 94, 0.18)',
    softLight: 'rgba(244, 63, 94, 0.14)',
    glow: 'rgba(244, 63, 94, 0.40)',
    textOnAccent: '#FFFFFF',
  },
  cyan: {
    key: 'cyan',
    name: 'Cyan',
    color: '#06B6D4',
    strong: '#0891B2',
    softDark: 'rgba(6, 182, 212, 0.18)',
    softLight: 'rgba(6, 182, 212, 0.14)',
    glow: 'rgba(6, 182, 212, 0.40)',
    textOnAccent: '#000000',
  },
  amethyst: {
    key: 'amethyst',
    name: 'Amethyst Purple',
    color: '#A855F7',
    strong: '#9333EA',
    softDark: 'rgba(168, 85, 247, 0.18)',
    softLight: 'rgba(168, 85, 247, 0.14)',
    glow: 'rgba(168, 85, 247, 0.40)',
    textOnAccent: '#FFFFFF',
  },
};

export const DEFAULT_ACCENT_KEY: AccentKey = 'amber';

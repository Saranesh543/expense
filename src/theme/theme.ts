export const colors = {
  background: '#0B0B0B',
  surface: '#151515',
  surfaceSecondary: '#1D1D1D',
  surfaceElevated: '#252525',
  primaryText: '#F5F5F5',
  secondaryText: '#A7A7A7',
  mutedText: '#777777',
  border: '#303030',
  accent: '#FFC107',
  accentSoft: 'rgba(255, 193, 7, 0.1)',
  accentStrong: '#E0A800',
  success: '#45C477',
  warning: '#F0A83A',
  danger: '#F05A67',
  glassFill: 'rgba(255, 255, 255, 0.03)',
  glassBorder: 'rgba(255, 255, 255, 0.08)',
  navBackground: '#0B0B0B',
  input: 'rgba(255, 255, 255, 0.05)',
} as const;

export const spacing = {
  2: 2, 4: 4, 6: 6, 8: 8, 12: 12, 16: 16, 20: 20, 24: 24, 32: 32, 40: 40, 48: 48, 64: 64,
  xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48,
} as const;

export const radius = { 4: 4, 8: 8, 12: 12, 16: 16, 20: 20, 24: 24, 32: 32, full: 9999 };

export const radii = { sm: 10, md: 16, lg: 22, xl: 28, pill: 999 } as const;

export const typography = {
  size: { xs: 11, sm: 13, base: 15, md: 17, lg: 20, xl: 24, '2xl': 32, '3xl': 40, '4xl': 52 },
  weight: { regular: '400' as const, medium: '500' as const, semibold: '600' as const, bold: '700' as const, black: '800' as const },
  lineHeight: { tight: 1.1, snug: 1.3, normal: 1.5, relaxed: 1.7 },
  display: { fontSize: 40, lineHeight: 44, fontWeight: '600' as const, letterSpacing: -0.5 },
  heroAmount: { fontSize: 52, lineHeight: 56, fontWeight: '700' as const, letterSpacing: -1, fontVariant: ['tabular-nums'] as any },
  title: { fontSize: 20, lineHeight: 26, fontWeight: '600' as const, letterSpacing: -0.2 },
  body: { fontSize: 15, lineHeight: 21, fontWeight: '400' as const },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '500' as const, letterSpacing: 0.1 },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' as const, letterSpacing: 0.2 },
  amount: { fontSize: 16, lineHeight: 20, fontWeight: '600' as const, fontVariant: ['tabular-nums'] as const },
};

export const shadows = {
  sm: { boxShadow: '0px 2px 4px rgba(0,0,0,0.15)', elevation: 2 },
  md: { boxShadow: '0px 4px 12px rgba(0,0,0,0.25)', elevation: 6 },
  gold: { boxShadow: '0px 4px 16px rgba(245,197,66,0.4)', elevation: 10 },
  glass: { boxShadow: '0px 8px 24px rgba(0,0,0,0.35)', elevation: 8 },
};

export const durations = { instant: 100, fast: 180, normal: 280, slow: 420 };
export const motion = { fast: 150, base: 220, slow: 320, easeOut: [0.16, 1, 0.3, 1] as const } as const;

export const theme = { colors, spacing, radius, radii, typography, shadows, durations, motion };
export type Theme = typeof theme;
export default theme;


import { darkPalette, lightPalette, ThemeColors } from './colors';
import { ACCENT_PALETTES, DEFAULT_ACCENT_KEY, AccentKey, AccentConfig } from './accents';
import { typography } from './typography';
import { spacing } from './spacing';
import { radius, radii } from './radii';
import { shadows } from './shadows';
import { motion, durations } from './motion';
import { getSurfaceStyles } from './surfaces';

export {
  darkPalette,
  lightPalette,
  ACCENT_PALETTES,
  DEFAULT_ACCENT_KEY,
  typography,
  spacing,
  radius,
  radii,
  shadows,
  motion,
  durations,
  getSurfaceStyles,
};

export type { AccentKey, AccentConfig, ThemeColors };

// Default backward-compatible export using darkPalette + amber accent
const defaultAccent = ACCENT_PALETTES.amber;
export const colors = {
  ...darkPalette,
  accent: defaultAccent.color,
  accentSoft: defaultAccent.softDark,
  accentStrong: defaultAccent.strong,
  accentGlow: defaultAccent.glow,
  textOnAccent: defaultAccent.textOnAccent,
};

export const theme = {
  colors,
  spacing,
  radius,
  radii,
  typography,
  shadows,
  durations,
  motion,
  getSurfaceStyles,
};

export type Theme = typeof theme;
export default theme;

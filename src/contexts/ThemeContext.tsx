import React, { createContext, useContext, useState, useEffect, ReactNode, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  darkPalette,
  lightPalette,
  ThemeColors,
  ACCENT_PALETTES,
  DEFAULT_ACCENT_KEY,
  AccentKey,
  AccentConfig,
  getSurfaceStyles,
  typography,
  spacing,
  radii,
  radius,
  shadows,
  motion,
} from '../theme';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface AppColors extends ThemeColors {
  accent: string;
  accentSoft: string;
  accentStrong: string;
  accentGlow: string;
  textOnAccent: string;
}

export type ThemeContextType = {
  themeMode: ThemeMode;
  accentKey: AccentKey;
  isDark: boolean;
  colors: AppColors;
  accent: AccentConfig;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  setAccentKey: (key: AccentKey) => Promise<void>;
  surfaces: ReturnType<typeof getSurfaceStyles>;
  typography: typeof typography;
  spacing: typeof spacing;
  radii: typeof radii;
  radius: typeof radius;
  shadows: typeof shadows;
  motion: typeof motion;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = '@app_theme_mode';
const ACCENT_STORAGE_KEY = '@app_accent_color';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemColorScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
  const [accentKey, setAccentKeyState] = useState<AccentKey>(DEFAULT_ACCENT_KEY);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const loadStoredSettings = async () => {
      try {
        const [storedTheme, storedAccent] = await Promise.all([
          AsyncStorage.getItem(THEME_STORAGE_KEY),
          AsyncStorage.getItem(ACCENT_STORAGE_KEY),
        ]);

        if (storedTheme === 'light' || storedTheme === 'dark' || storedTheme === 'system') {
          setThemeModeState(storedTheme as ThemeMode);
        }
        if (storedAccent && storedAccent in ACCENT_PALETTES) {
          setAccentKeyState(storedAccent as AccentKey);
        }
      } catch (e) {
        console.warn('Failed to load theme/accent settings', e);
      } finally {
        setIsReady(true);
      }
    };
    loadStoredSettings();
  }, []);

  const setThemeMode = async (mode: ThemeMode) => {
    try {
      setThemeModeState(mode);
      await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch (e) {
      console.warn('Failed to save theme mode', e);
    }
  };

  const setAccentKey = async (key: AccentKey) => {
    try {
      setAccentKeyState(key);
      await AsyncStorage.setItem(ACCENT_STORAGE_KEY, key);
    } catch (e) {
      console.warn('Failed to save accent color', e);
    }
  };

  const isDark = themeMode === 'system' ? systemColorScheme !== 'light' : themeMode === 'dark';
  const basePalette = isDark ? darkPalette : lightPalette;
  const currentAccent = ACCENT_PALETTES[accentKey] || ACCENT_PALETTES[DEFAULT_ACCENT_KEY];

  const colors: AppColors = useMemo(() => ({
    ...basePalette,
    accent: currentAccent.color,
    accentSoft: isDark ? currentAccent.softDark : currentAccent.softLight,
    accentStrong: currentAccent.strong,
    accentGlow: currentAccent.glow,
    textOnAccent: currentAccent.textOnAccent,
  }), [basePalette, currentAccent, isDark]);

  const surfaces = useMemo(() => getSurfaceStyles(basePalette, isDark), [basePalette, isDark]);

  const value: ThemeContextType = useMemo(() => ({
    themeMode,
    accentKey,
    isDark,
    colors,
    accent: currentAccent,
    setThemeMode,
    setAccentKey,
    surfaces,
    typography,
    spacing,
    radii,
    radius,
    shadows,
    motion,
  }), [themeMode, accentKey, isDark, colors, currentAccent, surfaces]);

  if (!isReady) return null;

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

export default ThemeContext;

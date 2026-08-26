import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ThemeMode = 'light' | 'dark' | 'system';

// Dark Palette - Preserved exactly as requested
const darkColors = {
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

// Light Palette - 2026 Fintech Semantic Palette
const lightColors = {
  background: '#F7F7F5',
  surface: '#FFFFFF',
  surfaceSecondary: '#FAFAFA',
  surfaceElevated: '#FFFFFF',
  primaryText: '#171717',
  secondaryText: '#666666',
  mutedText: '#999999',
  border: '#E5E5E5',
  accent: '#FFC107',
  accentSoft: '#FFF9E6',
  accentStrong: '#E0A800',
  success: '#2E9B63',
  warning: '#D98C00',
  danger: '#D94B4B',
  glassFill: 'rgba(255, 255, 255, 0.8)',
  glassBorder: 'rgba(0, 0, 0, 0.05)',
  navBackground: '#FFFFFF',
  input: '#F3F3F3',
} as const;

export type AppColors = typeof darkColors;

type ThemeContextType = {
  themeMode: ThemeMode;
  isDark: boolean;
  colors: AppColors;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);
const THEME_STORAGE_KEY = '@app_theme_mode';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemColorScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const loadTheme = async () => {
      try {
        const storedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (storedTheme === 'light' || storedTheme === 'dark' || storedTheme === 'system') {
          setThemeModeState(storedTheme as ThemeMode);
        }
      } catch (e) {
        console.warn('Failed to load theme', e);
      } finally {
        setIsReady(true);
      }
    };
    loadTheme();
  }, []);

  const setThemeMode = async (mode: ThemeMode) => {
    try {
      setThemeModeState(mode);
      await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch (e) {
      console.warn('Failed to save theme', e);
    }
  };

  const isDark = themeMode === 'system' ? systemColorScheme === 'dark' : themeMode === 'dark';
  const colors = isDark ? darkColors : lightColors;

  if (!isReady) return null;

  return (
    <ThemeContext.Provider value={{ themeMode, isDark, colors, setThemeMode }}>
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

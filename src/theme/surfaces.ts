import { ViewStyle } from 'react-native';
import { ThemeColors } from './colors';
import { radii } from './radii';
import { shadows } from './shadows';

export function getSurfaceStyles(colors: ThemeColors, isDark: boolean) {
  return {
    base: {
      backgroundColor: colors.surface,
      borderColor: colors.borderSubtle,
      borderWidth: 1,
      borderRadius: radii.lg,
    } as ViewStyle,
    secondary: {
      backgroundColor: colors.surfaceSecondary,
      borderColor: colors.borderSubtle,
      borderWidth: 1,
      borderRadius: radii.md,
    } as ViewStyle,
    elevated: {
      backgroundColor: colors.surfaceElevated,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: radii.lg,
      ...(isDark ? shadows.md : shadows.sm),
    } as ViewStyle,
    glass: {
      backgroundColor: colors.surfaceGlass,
      borderColor: colors.surfaceGlassBorder,
      borderWidth: 1,
      borderRadius: radii.lg,
      ...shadows.glass,
    } as ViewStyle,
    floating: {
      backgroundColor: colors.surfaceElevated,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: radii.xl,
      ...shadows.lg,
    } as ViewStyle,
    interactive: {
      backgroundColor: colors.surfaceInteractive,
      borderColor: colors.borderSubtle,
      borderWidth: 1,
      borderRadius: radii.md,
    } as ViewStyle,
    selected: {
      backgroundColor: colors.surfaceSelected,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: radii.md,
    } as ViewStyle,
  };
}

import React, { useRef } from 'react';
import {
  TouchableOpacity,
  TouchableOpacityProps,
  StyleSheet,
  ActivityIndicator,
  Animated,
  ViewStyle,
  AccessibilityInfo,
} from 'react-native';
import { Text } from './Text';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing, radii, typography, shadows } from '../../theme';

export interface ButtonProps extends TouchableOpacityProps {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'glass' | 'body';
  size?: 'small' | 'medium' | 'large';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  children: React.ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'medium',
  isLoading = false,
  leftIcon,
  rightIcon,
  children,
  style,
  disabled,
  onPress,
  ...props
}: ButtonProps) {
  const { colors, isDark } = useTheme();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.96,
      useNativeDriver: true,
      speed: 60,
      bounciness: 0,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 30,
      bounciness: 6,
    }).start();
  };

  const getContainerStyle = (): ViewStyle => {
    if (disabled) {
      return {
        backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
        borderColor: 'transparent',
      };
    }

    switch (variant) {
      case 'primary':
      case 'body':
        return {
          backgroundColor: colors.accent,
          borderColor: 'transparent',
          ...shadows.glow(colors.accentGlow),
        };
      case 'secondary':
        return {
          backgroundColor: colors.surfaceSecondary,
          borderColor: colors.border,
          borderWidth: 1,
        };
      case 'danger':
        return {
          backgroundColor: colors.danger,
          borderColor: 'transparent',
        };
      case 'glass':
        return {
          backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)',
          borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.08)',
          borderWidth: 1,
        };
      case 'ghost':
      default:
        return {
          backgroundColor: 'transparent',
          borderColor: 'transparent',
        };
    }
  };

  const getTextColor = (): string => {
    if (disabled) return colors.mutedText;
    switch (variant) {
      case 'primary':
      case 'body':
        return colors.textOnAccent;
      case 'danger':
        return '#FFFFFF';
      case 'secondary':
      case 'glass':
      case 'ghost':
      default:
        return colors.primaryText;
    }
  };

  const getSizeStyle = (): ViewStyle => {
    switch (size) {
      case 'small':
        return {
          paddingVertical: spacing.xs + 2,
          paddingHorizontal: spacing.md,
          borderRadius: radii.sm,
          minHeight: 36,
        };
      case 'large':
        return {
          paddingVertical: spacing.lg,
          paddingHorizontal: spacing.xxl,
          borderRadius: radii.lg,
          minHeight: 56,
        };
      case 'medium':
      default:
        return {
          paddingVertical: spacing.md - 1,
          paddingHorizontal: spacing.xl,
          borderRadius: radii.md,
          minHeight: 46,
        };
    }
  };

  return (
    <Animated.View style={[{ transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        activeOpacity={0.88}
        disabled={disabled || isLoading}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[
          styles.base,
          getSizeStyle(),
          getContainerStyle(),
          style as any,
        ]}
        accessibilityRole="button"
        accessibilityState={{ disabled: !!disabled, busy: !!isLoading }}
        {...props}
      >
        {isLoading ? (
          <ActivityIndicator
            size="small"
            color={getTextColor()}
          />
        ) : (
          <>
            {leftIcon ? <>{leftIcon}</> : null}
            {typeof children === 'string' ? (
              <Text
                style={[
                  styles.label,
                  { color: getTextColor() },
                  size === 'small' && styles.labelSmall,
                  size === 'large' && styles.labelLarge,
                  leftIcon ? { marginLeft: spacing.xs } : null,
                  rightIcon ? { marginRight: spacing.xs } : null,
                ]}
              >
                {children}
              </Text>
            ) : (
              children
            )}
            {rightIcon ? <>{rightIcon}</> : null}
          </>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  labelSmall: {
    fontSize: 13,
    fontWeight: '600',
  },
  labelLarge: {
    fontSize: 17,
    fontWeight: '700',
  },
});

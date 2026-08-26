import React from 'react';
import { TouchableOpacity, TouchableOpacityProps, StyleSheet, ActivityIndicator, View } from 'react-native';
import { Text } from './Text';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing, radius } from '../../theme/theme';

export interface ButtonProps extends TouchableOpacityProps {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'body';
  size?: 'small' | 'medium' | 'large';
  isLoading?: boolean;
  children: React.ReactNode;
}

export function Button({ 
  variant = 'primary', 
  size = 'medium',
  isLoading = false,
  children,
  style,
  disabled,
  ...props 
}: ButtonProps) {
  const { colors } = useTheme();

  const getBackgroundColor = () => {
    if (disabled) return colors.surfaceSecondary;
    switch (variant) {
      case 'primary': return colors.accent;
      case 'secondary': return colors.surfaceSecondary;
      case 'danger': return colors.danger;
      case 'ghost': return 'transparent';
      case 'body': return colors.accent;
      default: return colors.accent;
    }
  };

  const getTextColor = () => {
    if (disabled) return colors.mutedText;
    switch (variant) {
      case 'primary': return '#000000';
      case 'body': return '#000000';
      case 'ghost': return colors.primaryText;
      case 'secondary': return colors.primaryText;
      case 'danger': return '#FFFFFF';
      default: return '#000000';
    }
  };

  const getSizeStyle = () => {
    switch (size) {
      case 'small': return { paddingVertical: spacing.sm, paddingHorizontal: spacing.md };
      case 'large': return { paddingVertical: spacing.lg, paddingHorizontal: spacing.xl };
      case 'medium':
      default: return { paddingVertical: spacing.md, paddingHorizontal: spacing.lg };
    }
  };

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      style={[
        styles.base,
        { backgroundColor: getBackgroundColor() },
        getSizeStyle(),
        style
      ]}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <ActivityIndicator color={getTextColor()} />
      ) : (
        <View style={styles.content}>
          {typeof children === 'string' ? (
            <Text 
              variant="label" 
              style={{ color: getTextColor(), textAlign: 'center', fontWeight: '600' }}
            >
              {children}
            </Text>
          ) : (
            children
          )}
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius[12],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  }
});

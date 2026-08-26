import React from 'react';
import { Text as RNText, TextProps as RNTextProps, StyleSheet } from 'react-native';
import { colors } from '../../theme/theme';

export interface TextProps extends RNTextProps {
  variant?: 'primary' | 'secondary' | 'muted' | 'accent' | 'success' | 'warning' | 'error' | 'info';
  weight?: 'normal' | 'bold' | '600';
  size?: number;
}

export const Text: React.FC<TextProps> = ({
  variant = 'primary',
  weight = 'normal',
  size = 16,
  style,
  ...props
}) => {
  const getTextColor = () => {
    switch (variant) {
      case 'secondary': return colors.secondaryText;
      case 'muted': return colors.mutedText;
      case 'accent': return colors.accent;
      case 'success': return colors.success;
      case 'warning': return colors.warning;
      case 'error': return colors.danger;
      case 'info': return colors.accent;
      case 'primary':
      default:
        return colors.accent;
    }
  };

  return (
    <RNText
      style={[
        {
          color: getTextColor(),
          fontSize: size,
          fontWeight: weight,
        },
        style,
      ]}
      maxFontSizeMultiplier={2} // Accessibility: dynamic text sizing bounded
      {...props}
    />
  );
};


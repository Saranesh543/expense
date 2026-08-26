import React from 'react';
import { Text as RNText, TextProps as RNTextProps, TextStyle, StyleSheet } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { typography } from '../../theme';

export type TextVariant =
  | 'primary'
  | 'secondary'
  | 'muted'
  | 'accent'
  | 'success'
  | 'warning'
  | 'error'
  | 'info'
  | 'display'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'title'
  | 'body'
  | 'bodySmall'
  | 'label'
  | 'caption'
  | 'heroAmount'
  | 'amountLarge'
  | 'amount'
  | 'button';

export interface TextProps extends RNTextProps {
  variant?: TextVariant;
  weight?: '400' | '500' | '600' | '700' | '800' | 'normal' | 'bold';
  size?: number;
  color?: string;
  align?: 'auto' | 'left' | 'right' | 'center' | 'justify';
}

export const Text: React.FC<TextProps> = ({
  variant = 'body',
  weight,
  size,
  color,
  align,
  style,
  ...props
}) => {
  const { colors } = useTheme();

  const getVariantStyle = (): { color: string; typoStyle?: TextStyle } => {
    switch (variant) {
      case 'display':
        return { color: colors.primaryText, typoStyle: typography.display };
      case 'h1':
        return { color: colors.primaryText, typoStyle: typography.h1 };
      case 'h2':
        return { color: colors.primaryText, typoStyle: typography.h2 };
      case 'h3':
        return { color: colors.primaryText, typoStyle: typography.h3 };
      case 'title':
        return { color: colors.primaryText, typoStyle: typography.title };
      case 'body':
        return { color: colors.primaryText, typoStyle: typography.body };
      case 'bodySmall':
        return { color: colors.secondaryText, typoStyle: typography.bodySmall };
      case 'label':
        return { color: colors.secondaryText, typoStyle: typography.label };
      case 'caption':
        return { color: colors.mutedText, typoStyle: typography.caption };
      case 'button':
        return { color: colors.primaryText, typoStyle: typography.button };
      case 'heroAmount':
        return { color: colors.primaryText, typoStyle: typography.heroAmount };
      case 'amountLarge':
        return { color: colors.primaryText, typoStyle: typography.amountLarge };
      case 'amount':
        return { color: colors.primaryText, typoStyle: typography.amount };
      case 'secondary':
        return { color: colors.secondaryText, typoStyle: typography.body };
      case 'muted':
        return { color: colors.mutedText, typoStyle: typography.bodySmall };
      case 'accent':
        return { color: colors.accent, typoStyle: typography.body };
      case 'success':
        return { color: colors.success, typoStyle: typography.body };
      case 'warning':
        return { color: colors.warning, typoStyle: typography.body };
      case 'error':
        return { color: colors.danger, typoStyle: typography.body };
      case 'info':
        return { color: colors.info, typoStyle: typography.body };
      case 'primary':
      default:
        return { color: colors.primaryText, typoStyle: typography.body };
    }
  };

  const { color: defaultColor, typoStyle } = getVariantStyle();

  const customStyle: TextStyle = {
    color: color || defaultColor,
    ...(typoStyle || {}),
    ...(size ? { fontSize: size } : {}),
    ...(weight ? { fontWeight: weight as any } : {}),
    ...(align ? { textAlign: align } : {}),
  };

  return (
    <RNText
      style={[customStyle, style]}
      maxFontSizeMultiplier={1.8}
      {...props}
    />
  );
};

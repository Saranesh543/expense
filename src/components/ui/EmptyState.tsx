import React from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { Text } from './Text';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing, radii } from '../../theme';
import { Ionicons } from '@expo/vector-icons';

interface EmptyStateProps {
  headline?: string;
  body?: string;
  ctaLabel?: string;
  onCta?: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  style?: ViewStyle;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  headline = 'Nothing logged yet',
  body = 'Your financial journey starts with your first expense.',
  ctaLabel,
  onCta,
  icon = 'wallet-outline',
  style,
}) => {
  const { colors, isDark } = useTheme();

  return (
    <View style={[styles.container, style]}>
      <View
        style={[
          styles.iconCircle,
          {
            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : colors.surfaceSecondary,
            borderColor: colors.borderSubtle,
          },
        ]}
      >
        <Ionicons name={icon} size={32} color={colors.accent} />
      </View>
      <Text variant="title" weight="700" color={colors.primaryText} style={styles.headline}>
        {headline}
      </Text>
      <Text variant="body" color={colors.secondaryText} style={styles.body}>
        {body}
      </Text>
      {ctaLabel && onCta ? (
        <TouchableOpacity
          style={[
            styles.cta,
            {
              backgroundColor: colors.accent,
              shadowColor: colors.accent,
            },
          ]}
          onPress={onCta}
          accessibilityRole="button"
          accessibilityLabel={ctaLabel}
          activeOpacity={0.88}
        >
          <Text variant="button" color={colors.textOnAccent}>
            {ctaLabel}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.xl,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    borderWidth: 1,
  },
  headline: {
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  body: {
    textAlign: 'center',
    marginBottom: spacing.xl,
    maxWidth: 280,
    lineHeight: 20,
  },
  cta: {
    paddingVertical: spacing.md - 2,
    paddingHorizontal: spacing.xxl,
    borderRadius: radii.md,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
});

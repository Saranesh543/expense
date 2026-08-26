import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { colors, typography, spacing, radius } from '../../theme/theme';

interface EmptyStateProps {
  /** Primary headline */
  headline?: string;
  /** Supporting body text */
  body?: string;
  /** Optional CTA button label */
  ctaLabel?: string;
  onCta?: () => void;
  style?: ViewStyle;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  headline = 'Nothing logged yet',
  body = 'Your spending story starts with the\nfirst expense you add.',
  ctaLabel,
  onCta,
  style,
}) => {
  return (
    <View style={[styles.container, style]}>
      <Text style={styles.orb}>◎</Text>
      <Text style={styles.headline}>{headline}</Text>
      <Text style={styles.body}>{body}</Text>
      {ctaLabel && onCta ? (
        <TouchableOpacity
          style={styles.cta}
          onPress={onCta}
          accessibilityRole="button"
          accessibilityLabel={ctaLabel}
          hitSlop={{ top: 8, bottom: 8, left: 16, right: 16 }}
        >
          <Text style={styles.ctaLabel}>{ctaLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: spacing[40],
    paddingHorizontal: spacing[24],
  },
  orb: {
    fontSize: 40,
    color: colors.mutedText,
    marginBottom: spacing[16],
    opacity: 0.5,
  },
  headline: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold as any,
    color: colors.secondaryText,
    textAlign: 'center',
    marginBottom: spacing[8],
  },
  body: {
    fontSize: typography.size.sm,
    color: colors.mutedText,
    textAlign: 'center',
    lineHeight: typography.size.sm * 1.6,
  },
  cta: {
    marginTop: spacing[20],
    paddingHorizontal: spacing[20],
    paddingVertical: 10,
    borderRadius: radius[32],
    backgroundColor: colors.accent,
    borderWidth: 1,
    borderColor: `${colors.accent}40`,
  } as ViewStyle,
  ctaLabel: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold as any,
    color: colors.accent,
  },
});

import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { GlassView } from './GlassView';
import { colors, typography, radius, spacing } from '../../theme/theme';

interface MetricCardProps {
  label: string;
  value: string;
  subLabel?: string;
  /** Optional icon or emoji */
  icon?: string;
  style?: ViewStyle;
  accessibilityLabel?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  subLabel,
  icon,
  style,
  accessibilityLabel,
}) => {
  return (
    <GlassView
      style={[styles.card, style]}
      borderRadius={radius[16]}
      accessible
      accessibilityLabel={accessibilityLabel ?? `${label}: ${value}`}
    >
      <View style={styles.content}>
        {icon ? <Text style={styles.icon}>{icon}</Text> : null}
        <Text style={styles.label} numberOfLines={1}>{label}</Text>
        <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
        {subLabel ? (
          <Text style={styles.subLabel} numberOfLines={1}>{subLabel}</Text>
        ) : null}
      </View>
    </GlassView>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: spacing[16],
    flex: 1,
    minHeight: 90,
  },
  content: {
    gap: 2,
  },
  icon: {
    fontSize: 18,
    marginBottom: spacing[4],
  },
  label: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.medium,
    color: colors.mutedText,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  value: {
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    color: colors.accent,
    marginTop: 2,
  },
  subLabel: {
    fontSize: typography.size.xs,
    color: colors.mutedText,
    marginTop: 2,
  },
});

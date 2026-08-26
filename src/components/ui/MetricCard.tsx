import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { GlassView } from './GlassView';
import { Text } from './Text';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing, radii } from '../../theme';

interface MetricCardProps {
  label: string;
  value: string;
  subLabel?: string;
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
  const { colors } = useTheme();

  return (
    <GlassView
      style={[styles.card, style]}
      borderRadius={radii.lg}
      elevation={1}
      accessible
      accessibilityLabel={accessibilityLabel ?? `${label}: ${value}`}
    >
      <View style={styles.content}>
        {icon ? <Text style={styles.icon}>{icon}</Text> : null}
        <Text variant="caption" color={colors.secondaryText} numberOfLines={1}>
          {label}
        </Text>
        <Text variant="amount" weight="700" color={colors.primaryText} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </Text>
        {subLabel ? (
          <Text variant="caption" color={colors.mutedText} numberOfLines={1}>
            {subLabel}
          </Text>
        ) : null}
      </View>
    </GlassView>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: spacing.md,
    flex: 1,
    minHeight: 85,
  },
  content: {
    gap: 3,
  },
  icon: {
    fontSize: 18,
    marginBottom: spacing.xs,
  },
});

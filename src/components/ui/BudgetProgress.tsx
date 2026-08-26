import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from './Text';
import { useTheme } from '../../contexts/ThemeContext';
import { GlassView } from './GlassView';
import { spacing, radii } from '../../theme';
import { formatPaiseToRupees } from '../../lib/utils/money';

interface BudgetProgressProps {
  budget: number;
  spent: number;
}

export function BudgetProgress({ budget, spent }: BudgetProgressProps) {
  const { colors, isDark } = useTheme();

  const remaining = Math.max(0, budget - spent);
  const usedPercentage = budget > 0 ? (spent / budget) * 100 : 0;
  const clampedPercentage = Math.min(100, Math.max(0, usedPercentage));
  const overBudget = spent > budget;

  return (
    <GlassView radius={radii.xl} style={styles.container} elevation={1}>
      <View style={styles.header}>
        <Text variant="caption" color={colors.secondaryText}>
          Monthly Budget
        </Text>
        <Text variant="title" weight="700" color={colors.primaryText}>
          ₹{formatPaiseToRupees(budget)}
        </Text>
      </View>

      <View style={[styles.progressTrack, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' }]}>
        <View
          style={[
            styles.progressFill,
            {
              width: `${clampedPercentage}%`,
              backgroundColor: overBudget ? colors.danger : colors.accent,
            },
          ]}
        />
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text variant="caption" color={colors.mutedText}>
            Spent
          </Text>
          <Text
            variant="body"
            weight="700"
            color={overBudget ? colors.danger : colors.primaryText}
          >
            ₹{formatPaiseToRupees(spent)}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text variant="caption" color={colors.mutedText}>
            Remaining
          </Text>
          <Text variant="body" weight="700" color={colors.primaryText}>
            ₹{formatPaiseToRupees(remaining)}
          </Text>
        </View>
        <View style={[styles.statBox, styles.statBoxRight]}>
          <Text variant="caption" color={colors.mutedText}>
            Used
          </Text>
          <Text
            variant="body"
            weight="700"
            color={overBudget ? colors.danger : colors.accent}
          >
            {usedPercentage.toFixed(1)}%
          </Text>
        </View>
      </View>
    </GlassView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    marginVertical: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: spacing.md,
  },
  progressTrack: {
    height: 7,
    borderRadius: 3.5,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3.5,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statBox: {
    flex: 1,
  },
  statBoxRight: {
    alignItems: 'flex-end',
  },
});

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { GlassView } from './GlassView';
import { spacing, typography, radii } from '../../theme/theme';
import { formatPaiseToRupees } from '../../lib/utils/money';

interface BudgetProgressProps {
  budget: number;
  spent: number;
}

export function BudgetProgress({ budget, spent }: BudgetProgressProps) {
  const { colors } = useTheme();
  const styles = React.useMemo(() => getStyles(colors), [colors]);

  const remaining = Math.max(0, budget - spent);
  const usedPercentage = budget > 0 ? (spent / budget) * 100 : 0;
  const clampedPercentage = Math.min(100, Math.max(0, usedPercentage));
  
  const overBudget = spent > budget;
  
  return (
    <GlassView radius={radii.lg} style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Monthly budget</Text>
        <Text style={styles.budgetAmount}>{formatPaiseToRupees(budget)}</Text>
      </View>
      
      <View style={styles.progressTrack}>
        <View 
          style={[
            styles.progressFill, 
            { width: `${clampedPercentage}%` },
            overBudget && { backgroundColor: colors.danger }
          ]} 
        />
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Spent</Text>
          <Text style={[styles.statValue, overBudget && { color: colors.danger }]}>
            {formatPaiseToRupees(spent)}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Remaining</Text>
          <Text style={styles.statValue}>{formatPaiseToRupees(remaining)}</Text>
        </View>
        <View style={[styles.statBox, styles.statBoxRight]}>
          <Text style={styles.statLabel}>Used</Text>
          <Text style={[styles.statValue, overBudget && { color: colors.danger }]}>
            {usedPercentage.toFixed(1)}%
          </Text>
        </View>
      </View>
    </GlassView>
  );
}

const getStyles = (colors: any) => StyleSheet.create({
  container: {
    padding: spacing.lg,
    marginHorizontal: spacing.xl,
    marginBottom: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: spacing.md,
  },
  title: {
    color: colors.mutedText,
    ...typography.label,
    fontSize: 14,
  },
  budgetAmount: {
    color: colors.accent,
    ...typography.title,
    fontSize: 18,
  },
  progressTrack: {
    height: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.glassFill,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  progressFill: {
    height: '100%',
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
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
  statLabel: {
    color: colors.mutedText,
    ...typography.caption,
    marginBottom: 2,
  },
  statValue: {
    color: colors.accent,
    ...typography.amount,
    fontSize: 14,
  },
});

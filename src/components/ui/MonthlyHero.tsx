import React, { useRef, useEffect } from 'react';
import { View, StyleSheet, Pressable, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Text';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing, radii, typography, shadows } from '../../theme';
import { GlassView } from './GlassView';

export interface MonthlyHeroProps {
  amountLabel: string;
  budgetTotal?: number;
  spentTotal?: number;
  onEditBudget?: () => void;
  onViewInsights?: () => void;
}

export function MonthlyHero({
  amountLabel,
  budgetTotal = 20000,
  spentTotal = 0,
  onEditBudget,
  onViewInsights,
}: MonthlyHeroProps) {
  const { colors, isDark } = useTheme();
  const progressAnim = useRef(new Animated.Value(0)).current;

  // Calculate percentage
  const percentage = budgetTotal > 0 ? Math.min((spentTotal / budgetTotal) * 100, 100) : 0;
  const isOverBudget = spentTotal > budgetTotal && budgetTotal > 0;

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: percentage,
      duration: 1000,
      useNativeDriver: false,
    }).start();
  }, [percentage]);

  const widthInterpolated = progressAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <GlassView style={styles.card} borderRadius={radii.xl} elevation={2}>
      <View style={styles.topRow}>
        <Text variant="caption" color={colors.secondaryText}>
          Total spent this month
        </Text>
        <Pressable
          onPress={onEditBudget}
          hitSlop={8}
          style={styles.budgetBadge}
        >
          <Ionicons name="options-outline" size={14} color={colors.mutedText} style={{ marginRight: 4 }} />
          <Text variant="caption" color={colors.mutedText}>
            Budget
          </Text>
        </Pressable>
      </View>

      <Text variant="heroAmount" style={styles.amount}>
        {amountLabel}
      </Text>

      {/* Budget progress bar */}
      <View style={styles.budgetRow}>
        <Text variant="caption" color={colors.secondaryText}>
          ₹{budgetTotal.toLocaleString('en-IN')} Monthly Budget
        </Text>
        <Text
          variant="caption"
          weight="600"
          color={isOverBudget ? colors.danger : colors.accent}
        >
          {percentage.toFixed(0)}%
        </Text>
      </View>

      <View style={[styles.progressBarContainer, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }]}>
        <Animated.View
          style={[
            styles.progressBarFill,
            {
              backgroundColor: isOverBudget ? colors.danger : colors.accent,
              width: widthInterpolated,
            },
          ]}
        />
      </View>

      <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />

      <Pressable
        onPress={onViewInsights}
        style={styles.insightsRow}
        hitSlop={8}
      >
        <View style={styles.insightsLeft}>
          <Ionicons name="sparkles" size={15} color={colors.accent} style={{ marginRight: 6 }} />
          <Text variant="label" color={colors.accent}>
            View Financial Insights
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={16} color={colors.accent} />
      </Pressable>
    </GlassView>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.xl,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  budgetBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 2,
    borderRadius: radii.sm,
  },
  amount: {
    marginBottom: spacing.lg,
  },
  budgetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  progressBarContainer: {
    height: 6,
    borderRadius: 3,
    width: '100%',
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginBottom: spacing.md,
  },
  insightsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  insightsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

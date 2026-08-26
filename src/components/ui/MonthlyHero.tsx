import React, { useRef, useEffect } from 'react';
import { View, StyleSheet, Pressable, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Text';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing, radii } from '../../theme/theme';
import { GlassView } from './GlassView';

export function MonthlyHero({ amountLabel, budgetTotal = 20000, spentTotal = 0, onEditBudget }: any) {
  const { colors } = useTheme();
  
  const progressAnim = useRef(new Animated.Value(0)).current;
  
  // Calculate percentage
  const percentage = budgetTotal > 0 ? Math.min((spentTotal / budgetTotal) * 100, 100) : 0;
  
  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: percentage,
      duration: 1000,
      useNativeDriver: false,
    }).start();
  }, [percentage]);
  
  const widthInterpolated = progressAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%']
  });

  return (
    <GlassView style={styles.card}>
      <View style={styles.topRow}>
        <Text variant="caption" style={{ color: colors.secondaryText }}>Total spent this month</Text>
        <Ionicons name="eye-outline" size={16} color={colors.secondaryText} />
      </View>
      
      <Text variant="heroAmount" style={[styles.amount, { color: colors.primaryText }]}>
        {amountLabel}
      </Text>
      
      <View style={styles.budgetRow}>
        <Text variant="caption" style={{ color: colors.secondaryText }}>
          Budget ?{budgetTotal.toLocaleString('en-IN')}
        </Text>
        <Text variant="caption" style={{ color: colors.secondaryText }}>
          {percentage.toFixed(0)}%
        </Text>
      </View>
      
      <View style={[styles.progressBarContainer, { backgroundColor: colors.surfaceSecondary }]}>
        <Animated.View 
          style={[
            styles.progressBarFill, 
            { backgroundColor: colors.accent, width: widthInterpolated }
          ]} 
        />
      </View>
      
      <View style={styles.divider} />
      
      <Pressable style={styles.insightsRow}>
        <Text variant="label" style={{ color: colors.accent }}>View Insights</Text>
        <Ionicons name="arrow-forward" size={16} color={colors.accent} />
      </Pressable>
    </GlassView>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.xl,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    borderRadius: radii.xl,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  amount: {
    marginBottom: spacing.lg,
  },
  budgetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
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
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginBottom: spacing.md,
  },
  insightsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  }
});

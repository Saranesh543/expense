import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Text';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing, radii } from '../../theme/theme';
import { LocalExpense, LocalCategory } from '../../types/database';
import { GlassView } from './GlassView';

interface SpendingInsightCardProps {
  currentExpenses?: LocalExpense[];
  categories?: Map<string, LocalCategory>;
  style?: any;
}

export const SpendingInsightCard: React.FC<SpendingInsightCardProps> = ({ style }) => {
  const { colors } = useTheme();

  return (
    <GlassView style={[styles.card, style]}>
      <View style={[styles.iconContainer, { backgroundColor: 'rgba(255, 193, 7, 0.1)' }]}>
        <Ionicons name="bulb-outline" size={24} color={colors.accent} />
      </View>
      <View style={styles.content}>
        <Text variant="caption" style={[styles.label, { color: colors.secondaryText }]}>YOUR SPENDING INSIGHT</Text>
        <Text variant="body" style={{ color: colors.primaryText, fontSize: 13, lineHeight: 18 }}>
          Food spending is 18% higher than last month.
        </Text>
      </View>
      <View style={styles.trendIcon}>
        <Ionicons name="trending-up" size={24} color={colors.accent} />
      </View>
    </GlassView>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    marginHorizontal: spacing.lg,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 193, 7, 0.15)',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  content: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  label: {
    fontSize: 10,
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
    fontWeight: '600',
  },
  trendIcon: {
    justifyContent: 'center',
    alignItems: 'center',
  }
});

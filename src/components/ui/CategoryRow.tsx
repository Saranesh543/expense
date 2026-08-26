import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from './Text';
import { colors, radii, spacing } from '../../theme/theme';
import { LocalCategory } from '../../types/database';
import { formatPaiseToRupees } from '../../lib/utils/money';

// Colors for category icons & progress bars
const CATEGORY_COLORS: Record<string, string> = {
  food: '#F0A83A',
  transport: '#D94B4B',
  entertainment: '#9C27B0',
  shopping: '#E91E63',
  bills: '#FFC107',
  health: '#4CAF50',
};

function getCategoryColor(name: string): string {
  return CATEGORY_COLORS[name?.toLowerCase()] ?? '#6B6B6B';
}

interface CategoryRowProps {
  category: LocalCategory;
  amount: number;
  totalSpent: number;
  isLast?: boolean;
}

export const CategoryRow: React.FC<CategoryRowProps> = ({
  category,
  amount,
  totalSpent,
  isLast = false,
}) => {
  const icon = category?.icon ?? '💰';
  const name = category?.name ?? 'Category';
  const color = getCategoryColor(name);
  const percentage = totalSpent > 0 ? Math.round((amount / totalSpent) * 100) : 0;
  const amountStr = `₹${formatPaiseToRupees(amount)}`;

  return (
    <View style={[styles.row, !isLast && styles.separator]}>
      <View style={styles.iconContainer}>
        <View style={styles.iconBubble}>
          <Text style={styles.icon}>{icon}</Text>
        </View>
      </View>

      <View style={styles.mainContent}>
        <View style={styles.headerRow}>
          <Text variant="label" style={styles.name}>{name}</Text>
          <View style={styles.statsRow}>
            <Text variant="label" style={styles.amount}>{amountStr}</Text>
            <Text variant="caption" style={styles.percentage}>{percentage}%</Text>
          </View>
        </View>
        
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { backgroundColor: color, width: `${percentage}%` }]} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  separator: {
    borderBottomWidth: 1,
    borderBottomColor: colors.glassBorder,
  },
  iconContainer: {
    marginRight: spacing.md,
  },
  iconBubble: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceSecondary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  icon: {
    fontSize: 20,
  },
  mainContent: {
    flex: 1,
    justifyContent: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  name: {
    color: colors.primaryText,
    fontSize: 16,
  },
  amount: {
    color: colors.primaryText,
    fontSize: 16,
  },
  percentage: {
    color: colors.secondaryText,
    fontSize: 14,
    minWidth: 32,
    textAlign: 'right',
  },
  progressTrack: {
    height: 4,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
});

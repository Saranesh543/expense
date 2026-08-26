import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from './Text';
import { radii, spacing } from '../../theme';
import { LocalCategory } from '../../types/database';
import { formatPaiseToRupees } from '../../lib/utils/money';
import { useTheme } from '../../contexts/ThemeContext';

const CATEGORY_COLORS: Record<string, string> = {
  food: '#F59E0B',
  transport: '#3B82F6',
  entertainment: '#A855F7',
  shopping: '#EC4899',
  bills: '#EF4444',
  health: '#10B981',
  groceries: '#10B981',
  utilities: '#6366F1',
};

function getCategoryColor(name: string, defaultAccent: string): string {
  return CATEGORY_COLORS[name?.toLowerCase()] ?? defaultAccent;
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
  const { colors, isDark } = useTheme();

  const icon = category?.icon ?? '💰';
  const name = category?.name ?? 'Category';
  const color = getCategoryColor(name, colors.accent);
  const percentage = totalSpent > 0 ? Math.round((amount / totalSpent) * 100) : 0;
  const amountStr = `₹${formatPaiseToRupees(amount)}`;

  return (
    <View
      style={[
        styles.row,
        !isLast && {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.borderSubtle,
        },
      ]}
    >
      <View style={styles.iconContainer}>
        <View
          style={[
            styles.iconBubble,
            {
              backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : colors.surfaceSecondary,
              borderColor: colors.borderSubtle,
            },
          ]}
        >
          <Text style={styles.icon}>{icon}</Text>
        </View>
      </View>

      <View style={styles.mainContent}>
        <View style={styles.headerRow}>
          <Text variant="body" weight="600" color={colors.primaryText} numberOfLines={1} style={{ flex: 1 }}>
            {name}
          </Text>
          <View style={styles.statsRow}>
            <Text variant="amount" weight="700" color={colors.primaryText}>
              {amountStr}
            </Text>
            <Text variant="caption" weight="600" color={colors.mutedText} style={{ marginLeft: 6 }}>
              {percentage}%
            </Text>
          </View>
        </View>

        <View style={[styles.progressTrack, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' }]}>
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: color,
                width: `${Math.min(Math.max(percentage, 2), 100)}%`,
              },
            ]}
          />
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
    paddingHorizontal: spacing.xs,
  },
  iconContainer: {
    marginRight: spacing.md,
  },
  iconBubble: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  icon: {
    fontSize: 18,
  },
  mainContent: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs + 2,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  progressTrack: {
    height: 5,
    borderRadius: 2.5,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2.5,
  },
});

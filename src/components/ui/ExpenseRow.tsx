import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text } from './Text';
import { typography, radii, spacing } from '../../theme';
import { LocalExpense, LocalCategory } from '../../types/database';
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

function getCategoryColor(name: string): string {
  return CATEGORY_COLORS[name.toLowerCase()] ?? '#6B7280';
}

function formatRelativeDate(isoDate: string): string {
  if (!isoDate) return '';
  const now = new Date();
  const d = new Date(isoDate);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterdayStart = new Date(todayStart.getTime() - 86400000);
  if (d >= todayStart) {
    return 'Today';
  } else if (d >= yesterdayStart) {
    return 'Yesterday';
  }
  return d.toLocaleDateString([], { day: 'numeric', month: 'short' });
}

interface ExpenseRowProps {
  expense: LocalExpense;
  category?: LocalCategory | null;
  onPress?: () => void;
  isLast?: boolean;
}

export const ExpenseRow: React.FC<ExpenseRowProps> = ({
  expense,
  category,
  onPress,
  isLast = false,
}) => {
  const { colors, isDark } = useTheme();

  const icon = category?.icon ?? '💸';
  const catName = category?.name ?? 'Expense';
  const displayName = expense.merchant || expense.note || catName;
  const color = getCategoryColor(catName);

  const dateStr = formatRelativeDate(expense.transaction_date);
  const amountStr = `₹${formatPaiseToRupees(expense.amount)}`;

  const inner = (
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
          <Text style={styles.iconText}>{icon}</Text>
        </View>
      </View>

      <View style={styles.info}>
        <Text variant="body" weight="600" color={colors.primaryText} numberOfLines={1}>
          {displayName}
        </Text>
        <Text variant="caption" color={colors.mutedText} numberOfLines={1}>
          {catName} • {dateStr}
        </Text>
      </View>

      <View style={styles.amountContainer}>
        <Text variant="amount" weight="700" color={colors.primaryText}>
          {amountStr}
        </Text>
      </View>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.72}
        accessibilityRole="button"
        accessibilityLabel={`${displayName}, ${amountStr}`}
      >
        {inner}
      </TouchableOpacity>
    );
  }
  return inner;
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
    width: 44,
    height: 44,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  iconText: {
    fontSize: 20,
  },
  info: {
    flex: 1,
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  amountContainer: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
});

import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text } from './Text';
import { typography, radii, spacing } from '../../theme/theme';
import { LocalExpense, LocalCategory } from '../../types/database';
import { formatPaiseToRupees } from '../../lib/utils/money';
import { useTheme } from '../../contexts/ThemeContext';

const CATEGORY_COLORS: Record<string, string> = {
  food: '#F0A83A',
  transport: '#D94B4B',
  entertainment: '#9C27B0',
  shopping: '#E91E63',
  bills: '#FFC107',
  health: '#4CAF50',
};

function getCategoryColor(name: string): string {
  return CATEGORY_COLORS[name.toLowerCase()] ?? '#6B6B6B';
}

function formatRelativeDate(isoDate: string): string {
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
    <View style={[styles.row, !isLast && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.glassBorder }]}>
      <View style={styles.iconContainer}>
        <View style={[styles.iconBubble, { backgroundColor: isDark ? colors.surfaceSecondary : '#F3F3F3', borderColor: colors.glassBorder }]}>
          <Text style={styles.icon}>{icon}</Text>
        </View>
      </View>

      <View style={styles.info}>
        <Text style={[styles.name, { color: colors.primaryText }]} numberOfLines={1}>
          {displayName}
        </Text>
        <Text style={[styles.sub, { color: colors.secondaryText }]} numberOfLines={1}>
          {catName} • {dateStr}
        </Text>
      </View>

      <Text style={[styles.amount, { color: colors.primaryText }]}>{amountStr}</Text>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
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
    paddingHorizontal: 0,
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
  icon: {
    fontSize: 20,
  },
  info: {
    flex: 1,
    marginRight: spacing.md,
  },
  name: {
    fontSize: 16,
    marginBottom: 4,
    fontWeight: '500',
  },
  sub: {
    fontSize: 13,
  },
  amount: {
    fontSize: 16,
    fontWeight: '600',
  },
});

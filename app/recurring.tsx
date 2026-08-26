import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useFocusEffect, useRouter, Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '../src/contexts/ThemeContext';
import { useSession } from '../src/contexts/SessionContext';
import { RecurringExpenseRepository } from '../src/lib/repositories/RecurringExpenseRepository';
import { CategoryRepository } from '../src/lib/repositories/CategoryRepository';
import { LocalRecurringExpense, LocalCategory } from '../src/types/database';
import { formatPaiseToRupees } from '../src/lib/utils/money';

import { spacing, typography, radii } from '../src/theme/theme';
import { GlassView } from '../src/components/ui/GlassView';
import { EmptyState } from '../src/components/ui/EmptyState';

export default function RecurringExpensesScreen() {
  const { colors } = useTheme();
  const styles = React.useMemo(() => getStyles(colors), [colors]);
  const router = useRouter();
  const { userId } = useSession();

  const [recurringExpenses, setRecurringExpenses] = useState<LocalRecurringExpense[]>([]);
  const [categories, setCategories] = useState<Map<string, LocalCategory>>(new Map());

  const load = useCallback(() => {
    try {
      const recurringRepo = new RecurringExpenseRepository(userId);
      const catRepo = new CategoryRepository(userId);

      const expenses = recurringRepo.getAllRecurringExpenses();
      setRecurringExpenses(expenses);

      const allCats = [...catRepo.listSystemCategories(), ...catRepo.listUserCategories()];
      const catMap = new Map();
      allCats.forEach(c => catMap.set(c.id, c));
      setCategories(catMap);
    } catch (e) {
      console.warn('Failed to load recurring expenses', e);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const toggleActive = (id: string, currentStatus: number) => {
    try {
      const repo = new RecurringExpenseRepository(userId);
      repo.updateRecurringExpense(id, { is_active: currentStatus === 1 ? 0 : 1 });
      load();
    } catch (e) {
      console.warn('Failed to toggle active status', e);
    }
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.header}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} style={styles.backBtn} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={colors.accent} />
        </Pressable>
        <Text style={styles.title}>Recurring expenses</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {recurringExpenses.length === 0 ? (
          <EmptyState message="No recurring expenses set up yet." />
        ) : (
          recurringExpenses.map(expense => {
            const cat = categories.get(expense.category_id);
            const isActive = expense.is_active === 1;

            return (
              <GlassView key={expense.id} radius={radii.lg} style={[styles.card, !isActive && { opacity: 0.5 }]}>
                <Pressable onPress={() => router.push(`/manage-recurring?id=${expense.id}`)}>
                  <View style={styles.cardHeader}>
                    <View style={styles.cardHeaderLeft}>
                      <Text style={styles.categoryName}>
                        {cat?.icon ? `${cat.icon} ` : ''}
                        {cat?.name || 'Unknown'}
                      </Text>
                    </View>
                  </View>
                  
                  <View style={styles.cardBody}>
                    <Text style={styles.amount}>
                      {formatPaiseToRupees(expense.amount)}
                      <Text style={styles.frequencyText}> · {expense.frequency}</Text>
                    </Text>
                    <Text style={styles.nextDate}>
                      Next: {formatDate(expense.next_occurrence)}
                    </Text>
                    {expense.note && (
                      <Text style={styles.note}>{expense.note}</Text>
                    )}
                  </View>
                </Pressable>

                <View style={styles.cardFooter}>
                  <Text style={styles.statusLabel}>{isActive ? 'ON' : 'OFF'}</Text>
                  <Pressable 
                    onPress={() => toggleActive(expense.id, expense.is_active)}
                    style={[styles.toggleBtn, isActive ? styles.toggleBtnActive : styles.toggleBtnInactive]}
                  >
                    <View style={[styles.toggleThumb, isActive ? styles.toggleThumbActive : styles.toggleThumbInactive]} />
                  </Pressable>
                </View>
              </GlassView>
            );
          })
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable style={styles.addBtn} onPress={() => router.push('/manage-recurring')}>
          <Text style={styles.addBtnText}>+ Add recurring expense</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const getStyles = (colors: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    marginBottom: spacing.xl,
  },
  backBtn: {
    marginRight: spacing.lg,
  },
  title: {
    color: colors.accent,
    ...typography.display,
    fontSize: 24,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  card: {
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryName: {
    color: colors.accent,
    ...typography.body,
    fontWeight: '500',
    fontSize: 16,
  },
  cardBody: {
    marginBottom: spacing.md,
  },
  amount: {
    color: colors.accent,
    ...typography.title,
    fontSize: 18,
  },
  frequencyText: {
    color: colors.mutedText,
    ...typography.body,
    fontWeight: '400',
  },
  nextDate: {
    color: colors.mutedText,
    ...typography.caption,
    marginTop: 4,
  },
  note: {
    color: colors.mutedText,
    ...typography.caption,
    marginTop: 4,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.glassBorder,
    paddingTop: spacing.sm,
  },
  statusLabel: {
    color: colors.accent,
    ...typography.label,
    marginRight: spacing.sm,
  },
  toggleBtn: {
    width: 44,
    height: 24,
    borderRadius: 12,
    padding: 2,
    justifyContent: 'center',
  },
  toggleBtnActive: {
    backgroundColor: colors.accent,
  },
  toggleBtnInactive: {
    backgroundColor: colors.glassFill,
  },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFF',
  },
  toggleThumbActive: {
    alignSelf: 'flex-end',
  },
  toggleThumbInactive: {
    alignSelf: 'flex-start',
    backgroundColor: colors.mutedText,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    paddingBottom: spacing.xxxl,
    borderTopWidth: 1,
    borderTopColor: colors.glassBorder,
  },
  addBtn: {
    backgroundColor: colors.accent,
    paddingVertical: spacing.lg,
    borderRadius: radii.pill,
    alignItems: 'center',
  },
  addBtnText: {
    color: colors.background,
    ...typography.label,
    fontWeight: '600',
    fontSize: 16,
  },
});

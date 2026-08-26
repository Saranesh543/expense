import React, { useCallback, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useFocusEffect, useRouter, Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../src/contexts/ThemeContext';
import { useSession } from '../src/contexts/SessionContext';
import { RecurringExpenseRepository } from '../src/lib/repositories/RecurringExpenseRepository';
import { CategoryRepository } from '../src/lib/repositories/CategoryRepository';
import { LocalRecurringExpense, LocalCategory } from '../src/types/database';
import { formatPaiseToRupees } from '../src/lib/utils/money';
import { spacing, radii } from '../src/theme';
import { GlassView } from '../src/components/ui/GlassView';
import { EmptyState } from '../src/components/ui/EmptyState';
import { Text } from '../src/components/ui/Text';
import { AmbientBackground } from '../src/components/ui/AmbientBackground';

export default function RecurringExpensesScreen() {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const { userId } = useSession();

  const [recurringExpenses, setRecurringExpenses] = useState<LocalRecurringExpense[]>([]);
  const [categories, setCategories] = useState<Map<string, LocalCategory>>(new Map());

  const load = useCallback(() => {
    if (!userId) return;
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
    if (!userId) return;
    try {
      const repo = new RecurringExpenseRepository(userId);
      repo.updateRecurringExpense(id, { is_active: currentStatus === 1 ? 0 : 1 });
      load();
    } catch (e) {
      console.warn('Failed to toggle active status', e);
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/settings');
    }
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AmbientBackground />
      <SafeAreaView style={styles.safe} edges={['top']}>
        <Stack.Screen options={{ headerShown: false }} />

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={handleBack}
            style={[styles.backBtn, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : colors.surfaceSecondary }]}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={20} color={colors.primaryText} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text variant="h2" color={colors.primaryText}>
              Recurring Subscriptions
            </Text>
            <Text variant="caption" color={colors.secondaryText}>
              Manage auto-renewing expenses & bills
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push('/manage-recurring')}
            style={[styles.addBtn, { backgroundColor: colors.accent }]}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Add recurring expense"
          >
            <Ionicons name="add" size={22} color={colors.textOnAccent} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {recurringExpenses.length === 0 ? (
            <EmptyState
              headline="No recurring expenses"
              body="Track subscriptions and bills with automated cadence reminders."
              icon="repeat-outline"
            />
          ) : (
            recurringExpenses.map(expense => {
              const cat = categories.get(expense.category_id);
              const isActive = expense.is_active === 1;

              return (
                <GlassView
                  key={expense.id}
                  borderRadius={radii.xl}
                  style={[styles.card, !isActive && { opacity: 0.6 }]}
                  elevation={1}
                >
                  <TouchableOpacity
                    onPress={() => router.push({ pathname: '/manage-recurring', params: { id: expense.id } })}
                    activeOpacity={0.7}
                  >
                    <View style={styles.cardHeader}>
                      <View style={styles.cardHeaderLeft}>
                        <View style={[styles.iconBox, { backgroundColor: colors.accentSoft }]}>
                          <Text style={styles.iconText}>{cat?.icon || '🔁'}</Text>
                        </View>
                        <View>
                          <Text variant="body" weight="700" color={colors.primaryText}>
                            {cat?.name || 'Subscription'}
                          </Text>
                          <Text variant="caption" color={colors.secondaryText}>
                            Frequency: {expense.frequency}
                          </Text>
                        </View>
                      </View>
                      <TouchableOpacity
                        onPress={() => toggleActive(expense.id, expense.is_active)}
                        style={[
                          styles.statusToggle,
                          {
                            backgroundColor: isActive
                              ? colors.accentSoft
                              : isDark
                              ? 'rgba(255, 255, 255, 0.05)'
                              : colors.surfaceSecondary,
                            borderColor: isActive ? colors.accent : colors.borderSubtle,
                          },
                        ]}
                      >
                        <Text
                          variant="caption"
                          weight="700"
                          color={isActive ? colors.accent : colors.mutedText}
                        >
                          {isActive ? 'Active' : 'Paused'}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    <View style={styles.cardBody}>
                      <Text variant="amount" weight="700" color={colors.primaryText}>
                        ₹{formatPaiseToRupees(expense.amount)}
                      </Text>
                      <View style={styles.nextDateRow}>
                        <Ionicons name="calendar-outline" size={13} color={colors.mutedText} style={{ marginRight: 4 }} />
                        <Text variant="caption" color={colors.mutedText}>
                          Next: {formatDate(expense.next_due_date)}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                </GlassView>
              );
            })
          )}

          <View style={{ height: 60 }} />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safe: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.md,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 60,
  },
  card: {
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  iconText: {
    fontSize: 18,
  },
  statusToggle: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  cardBody: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  nextDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

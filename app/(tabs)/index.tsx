import React, { useState, useMemo } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { AmbientBackground } from '../../src/components/ui/AmbientBackground';
import { Text } from '../../src/components/ui/Text';
import { TodaySpendingCard } from '../../src/components/ui/TodaySpendingCard';
import { MonthlyHero } from '../../src/components/ui/MonthlyHero';
import { ExpenseRow } from '../../src/components/ui/ExpenseRow';
import { GlassView } from '../../src/components/ui/GlassView';
import { FAB } from '../../src/components/ui/FAB';
import { spacing, typography, radii } from '../../src/theme';
import { useSession } from '../../src/contexts/SessionContext';
import { ExpenseRepository } from '../../src/lib/repositories/ExpenseRepository';
import { CategoryRepository } from '../../src/lib/repositories/CategoryRepository';
import { useTheme } from '../../src/contexts/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LocalExpense, LocalCategory } from '../../src/types/database';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BUDGET_STORAGE_KEY = '@app_monthly_budget_v1';

export default function HomeScreen() {
  const { userId } = useSession();
  const { colors, isDark } = useTheme();

  const [spentTotal, setSpentTotal] = useState(0);
  const [todaySpent, setTodaySpent] = useState(0);
  const [weekTrend, setWeekTrend] = useState<number[]>([0, 0, 0, 0, 0, 0, 0]);
  const [recentExpenses, setRecentExpenses] = useState<LocalExpense[]>([]);
  const [categoriesMap, setCategoriesMap] = useState<Map<string, LocalCategory>>(new Map());
  const [monthlyBudget, setMonthlyBudget] = useState(25000);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning,';
    if (hour < 17) return 'Good afternoon,';
    return 'Good evening,';
  }, []);

  const dateString = useMemo(() => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
    });
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      if (!userId) return;
      try {
        const expRepo = new ExpenseRepository(userId);
        const catRepo = new CategoryRepository(userId);

        const allExpenses = expRepo.list();
        const allCategories = catRepo.list();

        const catMap = new Map<string, LocalCategory>();
        allCategories.forEach(c => catMap.set(c.id, c));
        setCategoriesMap(catMap);

        let total = 0;
        let todayTotal = 0;
        const now = new Date();
        const todayString = now.toDateString();
        const dailyBuckets = [0, 0, 0, 0, 0, 0, 0];

        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        allExpenses.forEach(e => {
          const txDate = new Date(e.transaction_date);

          // Monthly sum
          if (txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear) {
            total += e.amount;
          }

          // Today sum
          if (txDate.toDateString() === todayString) {
            todayTotal += e.amount;
          }

          // 7-day trend
          const diffTime = now.getTime() - txDate.getTime();
          const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
          if (diffDays >= 0 && diffDays < 7) {
            const index = 6 - diffDays;
            dailyBuckets[index] += e.amount / 100;
          }
        });

        setSpentTotal(total / 100);
        setTodaySpent(todayTotal / 100);
        setWeekTrend(dailyBuckets);
        setRecentExpenses(allExpenses.slice(0, 4));

        // Load custom budget if saved
        AsyncStorage.getItem(BUDGET_STORAGE_KEY).then(stored => {
          if (stored) {
            const parsed = parseInt(stored, 10);
            if (!isNaN(parsed) && parsed > 0) setMonthlyBudget(parsed);
          }
        }).catch(() => {});
      } catch (error) {
        console.error('Error refreshing home data', error);
      }
    }, [userId])
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AmbientBackground />
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text variant="bodySmall" color={colors.secondaryText}>
                {greeting}
              </Text>
              <Text variant="h1" color={colors.primaryText}>
                Dashboard
              </Text>
            </View>
            <View style={styles.dateBadge}>
              <Ionicons name="calendar-outline" size={13} color={colors.accent} style={{ marginRight: 4 }} />
              <Text variant="caption" weight="600" color={colors.secondaryText}>
                {dateString}
              </Text>
            </View>
          </View>

          {/* Monthly Hero */}
          <MonthlyHero
            amountLabel={`₹${spentTotal.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`}
            budgetTotal={monthlyBudget}
            spentTotal={spentTotal}
            onEditBudget={() => router.push('/budget')}
            onViewInsights={() => router.push('/(tabs)/reports')}
          />

          {/* Compact Quick Stats */}
          <View style={styles.statsRow}>
            <GlassView style={styles.statCard} borderRadius={radii.lg} elevation={1}>
              <View style={styles.statHeader}>
                <Ionicons name="today-outline" size={15} color={colors.accent} />
                <Text variant="caption" color={colors.mutedText} style={{ marginLeft: 4 }}>
                  Today
                </Text>
              </View>
              <Text variant="amount" weight="700" color={colors.primaryText}>
                ₹{todaySpent.toLocaleString('en-IN')}
              </Text>
            </GlassView>

            <GlassView style={styles.statCard} borderRadius={radii.lg} elevation={1}>
              <View style={styles.statHeader}>
                <Ionicons name="sparkles-outline" size={15} color={colors.success} />
                <Text variant="caption" color={colors.mutedText} style={{ marginLeft: 4 }}>
                  Status
                </Text>
              </View>
              <Text variant="body" weight="700" color={spentTotal > monthlyBudget ? colors.danger : colors.success}>
                {spentTotal > monthlyBudget ? 'Over Budget' : 'On Track'}
              </Text>
            </GlassView>
          </View>

          {/* 7-Day Spending Trend */}
          <TodaySpendingCard trendData={weekTrend} />

          {/* Recent Activity Section */}
          <View style={styles.recentSection}>
            <View style={styles.sectionHeader}>
              <Text variant="title" weight="700" color={colors.primaryText}>
                Recent Transactions
              </Text>
              <TouchableOpacity
                onPress={() => router.push('/(tabs)/expenses')}
                hitSlop={8}
              >
                <Text variant="caption" weight="700" color={colors.accent}>
                  View All
                </Text>
              </TouchableOpacity>
            </View>

            {recentExpenses.length === 0 ? (
              <GlassView style={styles.emptyCard} borderRadius={radii.lg}>
                <Ionicons name="receipt-outline" size={28} color={colors.mutedText} style={{ marginBottom: 6 }} />
                <Text variant="bodySmall" color={colors.secondaryText}>
                  No expenses logged yet. Tap + to begin!
                </Text>
              </GlassView>
            ) : (
              <GlassView style={styles.expensesCard} borderRadius={radii.xl} elevation={1}>
                {recentExpenses.map((exp, idx) => (
                  <ExpenseRow
                    key={exp.id}
                    expense={exp}
                    category={categoriesMap.get(exp.category_id)}
                    isLast={idx === recentExpenses.length - 1}
                    onPress={() => router.push({ pathname: '/modals/expense-details', params: { id: exp.id } })}
                  />
                ))}
              </GlassView>
            )}
          </View>

          <View style={{ height: 100 }} />
        </ScrollView>
      </SafeAreaView>
      <FAB />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 110,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    marginBottom: spacing.xs,
  },
  dateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    marginTop: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  statCard: {
    flex: 1,
    padding: spacing.md,
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  recentSection: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  expensesCard: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  emptyCard: {
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

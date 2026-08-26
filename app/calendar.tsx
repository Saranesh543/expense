import React, { useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Stack, useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../src/contexts/ThemeContext';
import { useSession } from '../src/contexts/SessionContext';
import { ExpenseRepository } from '../src/lib/repositories/ExpenseRepository';
import { CategoryRepository } from '../src/lib/repositories/CategoryRepository';
import { LocalExpense, LocalCategory } from '../src/types/database';
import { spacing, radii } from '../src/theme';
import { GlassView } from '../src/components/ui/GlassView';
import { Calendar } from '../src/components/ui/Calendar';
import { ExpenseRow } from '../src/components/ui/ExpenseRow';
import { Text } from '../src/components/ui/Text';
import { AmbientBackground } from '../src/components/ui/AmbientBackground';
import { ExpenseDetailsSheet } from '../src/components/ui/ExpenseDetailsSheet';

export default function CalendarScreen() {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const { userId } = useSession();

  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [dailyTotals, setDailyTotals] = useState<Record<string, number>>({});
  const [maxDailyTotal, setMaxDailyTotal] = useState(0);

  const [selectedDayExpenses, setSelectedDayExpenses] = useState<LocalExpense[]>([]);
  const [categories, setCategories] = useState<Map<string, LocalCategory>>(new Map());
  const [selectedExpenseId, setSelectedExpenseId] = useState<string | null>(null);

  const loadMonthData = useCallback(
    (date: Date) => {
      if (!userId) return;
      try {
        const expRepo = new ExpenseRepository(userId);
        const catRepo = new CategoryRepository(userId);

        const allCats = [...catRepo.listSystemCategories(), ...catRepo.listUserCategories()];
        const catMap = new Map();
        allCats.forEach(c => catMap.set(c.id, c));
        setCategories(catMap);

        const firstDay = new Date(date.getFullYear(), date.getMonth(), 1).toISOString();
        const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999).toISOString();

        const expenses = expRepo.getExpensesInRange(firstDay, lastDay);

        const totals: Record<string, number> = {};
        let max = 0;

        expenses.forEach(e => {
          const d = new Date(e.transaction_date);
          const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          totals[ymd] = (totals[ymd] || 0) + e.amount;
          if (totals[ymd] > max) max = totals[ymd];
        });

        setDailyTotals(totals);
        setMaxDailyTotal(max);

        updateSelectedDayExpenses(selectedDate, expenses);
      } catch (e) {
        console.warn('Failed to load calendar data', e);
      }
    },
    [userId, selectedDate]
  );

  const updateSelectedDayExpenses = (date: Date, monthExpenses?: LocalExpense[]) => {
    if (!userId) return;
    const ymd = `${date.getFullYear()}-${String(d => d).padStart ? '' : ''}${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

    if (monthExpenses) {
      const filtered = monthExpenses.filter(e => {
        const d = new Date(e.transaction_date);
        const eYmd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        return eYmd === ymd;
      });
      setSelectedDayExpenses(filtered);
    } else {
      const expRepo = new ExpenseRepository(userId);
      const start = new Date(date.getFullYear(), date.getMonth(), date.getDate()).toISOString();
      const end = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999).toISOString();
      setSelectedDayExpenses(expRepo.getExpensesInRange(start, end));
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadMonthData(currentDate);
    }, [loadMonthData, currentDate])
  );

  const handleDateChange = (date: Date) => {
    setCurrentDate(date);
  };

  const handleSelectDate = (date: Date) => {
    setSelectedDate(date);
    updateSelectedDayExpenses(date);
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/reports');
    }
  };

  const selectedDateTotal = selectedDayExpenses.reduce((sum, e) => sum + e.amount, 0);

  const formattedSelectedDate = selectedDate.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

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
          >
            <Ionicons name="arrow-back" size={20} color={colors.primaryText} />
          </TouchableOpacity>
          <View>
            <Text variant="h2" color={colors.primaryText}>
              Expense Calendar
            </Text>
            <Text variant="caption" color={colors.secondaryText}>
              Daily spending heatmap & activity
            </Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Calendar Heatmap Card */}
          <GlassView style={styles.calendarCard} borderRadius={radii.xl} elevation={2}>
            <Calendar
              currentDate={currentDate}
              onDateChange={handleDateChange}
              selectedDate={selectedDate}
              onSelectDate={handleSelectDate}
              dailyTotals={dailyTotals}
              maxDailyTotal={maxDailyTotal}
            />
          </GlassView>

          {/* Selected Date Header */}
          <View style={styles.dayHeader}>
            <View>
              <Text variant="label" color={colors.secondaryText} style={styles.dayLabel}>
                TRANSACTIONS
              </Text>
              <Text variant="title" weight="700" color={colors.primaryText}>
                {formattedSelectedDate}
              </Text>
            </View>
            <View style={[styles.totalPill, { backgroundColor: colors.accentSoft }]}>
              <Text variant="bodySmall" weight="700" color={colors.accent}>
                ₹{(selectedDateTotal / 100).toLocaleString('en-IN')}
              </Text>
            </View>
          </View>

          {/* Day Transactions List */}
          {selectedDayExpenses.length === 0 ? (
            <GlassView style={styles.emptyCard} borderRadius={radii.lg}>
              <Ionicons name="calendar-clear-outline" size={28} color={colors.mutedText} style={{ marginBottom: 6 }} />
              <Text variant="bodySmall" color={colors.mutedText}>
                No transactions recorded on this date
              </Text>
            </GlassView>
          ) : (
            <GlassView style={styles.expensesCard} borderRadius={radii.xl} elevation={1}>
              {selectedDayExpenses.map((exp, idx) => (
                <ExpenseRow
                  key={exp.id}
                  expense={exp}
                  category={categories.get(exp.category_id)}
                  isLast={idx === selectedDayExpenses.length - 1}
                  onPress={() => setSelectedExpenseId(exp.id)}
                />
              ))}
            </GlassView>
          )}

          <View style={{ height: 60 }} />
        </ScrollView>
      </SafeAreaView>

      <ExpenseDetailsSheet
        expenseId={selectedExpenseId}
        onClose={() => {
          setSelectedExpenseId(null);
          loadMonthData(currentDate);
        }}
      />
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
    marginBottom: spacing.md,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 60,
  },
  calendarCard: {
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  dayLabel: {
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  totalPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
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

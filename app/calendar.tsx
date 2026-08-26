import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { Stack, useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '../src/contexts/ThemeContext';
import { useSession } from '../src/contexts/SessionContext';
import { ExpenseRepository } from '../src/lib/repositories/ExpenseRepository';
import { CategoryRepository } from '../src/lib/repositories/CategoryRepository';
import { LocalExpense, LocalCategory } from '../src/types/database';
import { formatPaiseToRupees } from '../src/lib/utils/money';

import { spacing, typography, radii } from '../src/theme/theme';
import { GlassView } from '../src/components/ui/GlassView';
import { Calendar } from '../src/components/ui/Calendar';

export default function CalendarScreen() {
  const { colors } = useTheme();
  const styles = React.useMemo(() => getStyles(colors), [colors]);
  const router = useRouter();
  const { userId } = useSession();

  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [dailyTotals, setDailyTotals] = useState<Record<string, number>>({});
  const [maxDailyTotal, setMaxDailyTotal] = useState(0);
  
  const [selectedDayExpenses, setSelectedDayExpenses] = useState<LocalExpense[]>([]);
  const [categories, setCategories] = useState<Map<string, LocalCategory>>(new Map());

  const loadMonthData = useCallback((date: Date) => {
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
  }, [userId, selectedDate]);

  const updateSelectedDayExpenses = (date: Date, monthExpenses?: LocalExpense[]) => {
    const ymd = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    
    if (monthExpenses) {
      const filtered = monthExpenses.filter(e => {
        const d = new Date(e.transaction_date);
        const eYmd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        return eYmd === ymd;
      });
      setSelectedDayExpenses(filtered);
    } else {
      // Re-fetch just for this day if we don't want to rely on cached month data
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
    // Don't change selected date automatically when navigating months, or maybe reset to 1st of month?
    // User requirement: "User can tap any date" -> selected date is independent of month view, but usually navigating keeps it.
  };

  const handleSelectDate = (date: Date) => {
    setSelectedDate(date);
    
    // If the selected date is not in the current month view, change the view
    if (date.getMonth() !== currentDate.getMonth() || date.getFullYear() !== currentDate.getFullYear()) {
      setCurrentDate(date);
    } else {
      updateSelectedDayExpenses(date);
    }
  };

  const dayTotal = selectedDayExpenses.reduce((sum, e) => sum + e.amount, 0);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.header}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} style={styles.backBtn} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={colors.accent} />
        </Pressable>
        <Text style={styles.title}>Spending Calendar</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <GlassView radius={radii.lg} style={styles.calendarCard}>
          <Calendar 
            currentDate={currentDate}
            onDateChange={handleDateChange}
            selectedDate={selectedDate}
            onSelectDate={handleSelectDate}
            dailyTotals={dailyTotals}
            maxDailyTotal={maxDailyTotal}
          />
        </GlassView>

        <View style={styles.summarySection}>
          <Text style={styles.summaryDate}>
            {selectedDate.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
          </Text>
          <Text style={styles.summaryTotal}>{formatPaiseToRupees(dayTotal)}</Text>
          <Text style={styles.summaryCount}>
            {selectedDayExpenses.length} {selectedDayExpenses.length === 1 ? 'expense' : 'expenses'}
          </Text>
        </View>

        <View style={styles.expenseList}>
          {selectedDayExpenses.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No expenses on this day.</Text>
            </View>
          ) : (
            selectedDayExpenses.map((expense, idx) => {
              const cat = categories.get(expense.category_id);
              return (
                <GlassView key={expense.id} radius={radii.md} style={[styles.expenseCard, idx > 0 && { marginTop: spacing.sm }]}>
                  <View style={styles.expenseLeft}>
                    <Text style={styles.expenseIcon}>{cat?.icon || '📁'}</Text>
                    <View>
                      <Text style={styles.expenseCategory}>{cat?.name || 'Unknown'}</Text>
                      {expense.note && (
                        <Text style={styles.expenseNote}>{expense.note}</Text>
                      )}
                    </View>
                  </View>
                  <Text style={styles.expenseAmount}>{formatPaiseToRupees(expense.amount)}</Text>
                </GlassView>
              );
            })
          )}
        </View>
      </ScrollView>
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
    marginBottom: spacing.md,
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
  calendarCard: {
    marginBottom: spacing.xl,
  },
  summarySection: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  summaryDate: {
    color: colors.mutedText,
    ...typography.label,
    marginBottom: spacing.xs,
  },
  summaryTotal: {
    color: colors.accent,
    ...typography.heroAmount,
    fontSize: 32,
    lineHeight: 36,
  },
  summaryCount: {
    color: colors.mutedText,
    ...typography.caption,
    marginTop: spacing.xs,
  },
  expenseList: {
    
  },
  emptyState: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    color: colors.mutedText,
    ...typography.body,
  },
  expenseCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
  },
  expenseLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  expenseIcon: {
    fontSize: 24,
    marginRight: spacing.md,
  },
  expenseCategory: {
    color: colors.accent,
    ...typography.body,
    fontWeight: '500',
  },
  expenseNote: {
    color: colors.mutedText,
    ...typography.caption,
  },
  expenseAmount: {
    color: colors.accent,
    ...typography.amount,
  },
});

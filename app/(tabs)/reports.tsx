import React, { useState, useMemo, useCallback } from 'react';
import { useFocusEffect, router } from 'expo-router';
import { View, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../../src/components/ui/Text';
import { colors, spacing, radii } from '../../src/theme/theme';
import { LineChart } from '../../src/components/ui/LineChart';
import { DonutChart } from '../../src/components/ui/DonutChart';
import { GlassView } from '../../src/components/ui/GlassView';
import { AmbientBackground } from '../../src/components/ui/AmbientBackground';
import { useSession } from '../../src/contexts/SessionContext';
import { ExpenseRepository } from '../../src/lib/repositories/ExpenseRepository';
import { CategoryRepository } from '../../src/lib/repositories/CategoryRepository';
import { LocalExpense, LocalCategory } from '../../src/types/database';

const { width } = Dimensions.get('window');

type TimeRange = 'week' | 'month' | 'last_month';

// Helper to format rupees
function formatRs(amountPaise: number) {
  return `₹${(amountPaise / 100).toLocaleString('en-IN')}`;
}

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

export default function Reports() {
  const { userId } = useSession();
  const [expenses, setExpenses] = useState<LocalExpense[]>([]);
  const [categoriesMap, setCategoriesMap] = useState<Map<string, LocalCategory>>(new Map());
  const [timeRange, setTimeRange] = useState<TimeRange>('month');

  useFocusEffect(useCallback(() => {
    if (!userId) return;
    try {
      const expenseRepo = new ExpenseRepository(userId);
      const categoryRepo = new CategoryRepository(userId);
      
      const allExpenses = expenseRepo.list();
      setExpenses(allExpenses);
      
      const allCategories = categoryRepo.list();
      const catMap = new Map<string, LocalCategory>();
      allCategories.forEach(c => catMap.set(c.id, c));
      setCategoriesMap(catMap);
    } catch (e) {
      console.warn('DB not ready yet', e);
    }
  }, [userId]));

    const { totalSpending, averageExpense, trendData, categoryBreakdown } = useMemo(() => {
    let filtered = expenses;
    
    const now = new Date();
    let startDate = new Date();
    
    if (timeRange === 'week') {
      startDate.setDate(now.getDate() - 7);
    } else if (timeRange === 'month') {
      startDate.setDate(1); // Start of current month
    } else if (timeRange === 'last_month') {
      startDate.setMonth(now.getMonth() - 1);
      startDate.setDate(1);
      
      const endDate = new Date(now.getFullYear(), now.getMonth(), 0); // Last day of last month
      filtered = filtered.filter(e => {
        const d = new Date(e.transaction_date);
        return d >= startDate && d <= endDate;
      });
    }
    
    if (timeRange !== 'last_month') {
      filtered = filtered.filter(e => new Date(e.transaction_date) >= startDate);
    }
    
    let total = 0;
    const catTotals = new Map<string, number>();
    filtered.forEach(e => {
      total += e.amount;
      catTotals.set(e.category_id, (catTotals.get(e.category_id) || 0) + e.amount);
    });
    
    const avg = filtered.length > 0 ? total / filtered.length : 0;
    
    const breakdown = Array.from(catTotals.entries()).map(([catId, amt]) => {
      const cat = categoriesMap.get(catId);
      const name = cat?.name || 'Unknown';
      return {
        id: catId,
        label: name,
        value: amt,
        color: getCategoryColor(name),
        icon: cat?.icon
      };
    }).sort((a, b) => b.value - a.value);

    // Dynamic trend data (group by day)
    const dailyTotals: Record<string, number> = {};
    filtered.forEach(e => {
      const d = new Date(e.transaction_date);
      const key = `${d.getDate()} ${d.toLocaleString('default', { month: 'short' })}`;
      dailyTotals[key] = (dailyTotals[key] || 0) + e.amount;
    });
    
    let trend = Object.entries(dailyTotals).map(([label, value]) => ({ label, value }));
    if (trend.length === 0) {
      trend = [{ label: 'No Data', value: 0 }];
    } else {
      // take last 7 for chart
      trend = trend.slice(-7);
    }
    
    return {
      totalSpending: total,
      averageExpense: avg,
      trendData: trend,
      categoryBreakdown: breakdown,
    };
  }, [expenses, categoriesMap, timeRange]);

  return (
    <View style={styles.container}>
      <AmbientBackground />
      
      <View style={styles.header}>
        <Text variant="title" style={styles.title}>Reports</Text>
        <TouchableOpacity>
          <Ionicons name="calendar-outline" size={24} color={colors.accent} />
        </TouchableOpacity>
      </View>
      
      <View style={styles.tabsContainer}>
        <TouchableOpacity onPress={() => setTimeRange('week')}>
          <Text style={[styles.tabText, timeRange === 'week' && styles.tabTextActive]}>This week</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={[styles.tabPill, timeRange === 'month' && styles.tabPillActive]} onPress={() => setTimeRange('month')}>
          <Text style={[styles.tabText, timeRange === 'month' && styles.tabTextActivePill]}>This month</Text>
        </TouchableOpacity>
        
        <TouchableOpacity onPress={() => setTimeRange('last_month')}>
          <Text style={[styles.tabText, timeRange === 'last_month' && styles.tabTextActive]}>Last month</Text>
        </TouchableOpacity>
      </View>
      
      <ScrollView contentContainerStyle={styles.scrollContent}>
        
        <View style={styles.summaryRow}>
          <GlassView style={styles.summaryCard}>
            <Text variant="caption" style={styles.summaryLabel}>Total spending</Text>
            <Text variant="title" style={styles.summaryAmount}>{formatRs(totalSpending)}</Text>
          </GlassView>
          
          <GlassView style={styles.summaryCard}>
            <Text variant="caption" style={styles.summaryLabel}>Average expense</Text>
            <Text variant="title" style={styles.summaryAmount}>{formatRs(averageExpense)}</Text>
          </GlassView>
        </View>

        <Text variant="label" style={styles.sectionTitle}>Spending Trend</Text>
        <GlassView style={styles.chartCard}>
          <LineChart data={trendData} width={width - spacing.lg * 2 - spacing.md * 2} height={180} />
          
          <View style={styles.chartLabels}>
            {trendData.map(d => (
              <Text key={d.label} variant="caption" style={styles.chartLabelText}>{d.label}</Text>
            ))}
          </View>
        </GlassView>
        
        <Text variant="label" style={styles.sectionTitle}>Category Breakdown</Text>
        <GlassView style={styles.breakdownCard}>
          <View style={styles.donutContainer}>
            <DonutChart data={categoryBreakdown} size={140} strokeWidth={24} />
          </View>
          <View style={styles.legendContainer}>
            {categoryBreakdown.slice(0, 5).map(item => (
              <View key={item.id} style={styles.legendRow}>
                <View style={styles.legendLeft}>
                  <View style={[styles.legendDot, { backgroundColor: item.color }]} />
                  <Text variant="caption" style={styles.legendText}>{item.label}</Text>
                </View>
                <Text variant="caption" style={styles.legendPercent}>
                  {Math.round((item.value / (totalSpending || 1)) * 100)}%
                </Text>
              </View>
            ))}
          </View>
        </GlassView>
        
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xxl,
    marginBottom: spacing.lg,
  },
  title: {
    color: colors.primaryText,
    fontSize: 24,
  },
  tabsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.xl,
  },
  tabText: {
    color: colors.secondaryText,
    fontSize: 14,
    fontWeight: '500',
  },
  tabTextActive: {
    color: colors.primaryText,
  },
  tabPill: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.full,
  },
  tabPillActive: {
    backgroundColor: colors.accent,
  },
  tabTextActivePill: {
    color: '#000000',
    fontWeight: '600',
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxxl * 2,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  summaryCard: {
    flex: 1,
    padding: spacing.md,
    borderRadius: radii.md,
  },
  summaryLabel: {
    color: colors.secondaryText,
    marginBottom: spacing.sm,
  },
  summaryAmount: {
    color: colors.primaryText,
    fontSize: 22,
  },
  sectionTitle: {
    color: colors.primaryText,
    marginBottom: spacing.md,
    fontSize: 16,
  },
  chartCard: {
    padding: spacing.md,
    borderRadius: radii.md,
    marginBottom: spacing.xl,
  },
  chartLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  chartLabelText: {
    color: colors.mutedText,
    fontSize: 10,
  },
  breakdownCard: {
    flexDirection: 'row',
    padding: spacing.lg,
    borderRadius: radii.md,
    alignItems: 'center',
  },
  donutContainer: {
    flex: 1,
    alignItems: 'center',
  },
  legendContainer: {
    flex: 1.2,
    justifyContent: 'center',
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  legendLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: spacing.sm,
  },
  legendText: {
    color: colors.secondaryText,
  },
  legendPercent: {
    color: colors.secondaryText,
    textAlign: 'right',
  }
});

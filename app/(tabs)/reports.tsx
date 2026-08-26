import React, { useState, useMemo, useCallback } from 'react';
import { useFocusEffect, router } from 'expo-router';
import { View, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '../../src/components/ui/Text';
import { spacing, radii } from '../../src/theme';
import { LineChart } from '../../src/components/ui/LineChart';
import { DonutChart } from '../../src/components/ui/DonutChart';
import { GlassView } from '../../src/components/ui/GlassView';
import { MetricCard } from '../../src/components/ui/MetricCard';
import { AmbientBackground } from '../../src/components/ui/AmbientBackground';
import { useSession } from '../../src/contexts/SessionContext';
import { ExpenseRepository } from '../../src/lib/repositories/ExpenseRepository';
import { CategoryRepository } from '../../src/lib/repositories/CategoryRepository';
import { LocalExpense, LocalCategory } from '../../src/types/database';
import { useTheme } from '../../src/contexts/ThemeContext';

const { width } = Dimensions.get('window');

type TimeRange = 'week' | 'month' | 'last_month';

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

function getCategoryColor(name: string, defaultColor: string): string {
  return CATEGORY_COLORS[name?.toLowerCase()] ?? defaultColor;
}

export default function ReportsScreen() {
  const { userId } = useSession();
  const { colors, isDark } = useTheme();

  const [expenses, setExpenses] = useState<LocalExpense[]>([]);
  const [categoriesMap, setCategoriesMap] = useState<Map<string, LocalCategory>>(new Map());
  const [timeRange, setTimeRange] = useState<TimeRange>('month');

  useFocusEffect(
    useCallback(() => {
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
    }, [userId])
  );

  const { totalSpending, averageExpense, trendData, categoryBreakdown, maxExpense } = useMemo(() => {
    let filtered = expenses;
    const now = new Date();
    let startDate = new Date();

    if (timeRange === 'week') {
      startDate.setDate(now.getDate() - 7);
    } else if (timeRange === 'month') {
      startDate.setDate(1);
    } else if (timeRange === 'last_month') {
      startDate.setMonth(now.getMonth() - 1);
      startDate.setDate(1);
      const endDate = new Date(now.getFullYear(), now.getMonth(), 0);
      filtered = filtered.filter(e => {
        const d = new Date(e.transaction_date);
        return d >= startDate && d <= endDate;
      });
    }

    if (timeRange !== 'last_month') {
      filtered = filtered.filter(e => new Date(e.transaction_date) >= startDate);
    }

    let total = 0;
    let max = 0;
    const catTotals = new Map<string, number>();

    filtered.forEach(e => {
      total += e.amount;
      if (e.amount > max) max = e.amount;
      catTotals.set(e.category_id, (catTotals.get(e.category_id) || 0) + e.amount);
    });

    const avg = filtered.length > 0 ? total / filtered.length : 0;

    const breakdown = Array.from(catTotals.entries())
      .map(([catId, amt]) => {
        const cat = categoriesMap.get(catId);
        const name = cat?.name || 'Uncategorized';
        return {
          id: catId,
          label: name,
          value: amt,
          color: getCategoryColor(name, colors.accent),
          icon: cat?.icon || '💰',
        };
      })
      .sort((a, b) => b.value - a.value);

    // Dynamic trend data (group by day)
    const dailyTotals: Record<string, number> = {};
    filtered.forEach(e => {
      const d = new Date(e.transaction_date);
      const key = `${d.getDate()} ${d.toLocaleString('default', { month: 'short' })}`;
      dailyTotals[key] = (dailyTotals[key] || 0) + e.amount / 100;
    });

    let trend = Object.entries(dailyTotals).map(([label, value]) => ({ label, value }));
    if (trend.length === 0) {
      trend = [{ label: 'No Data', value: 0 }];
    } else {
      trend = trend.slice(-7);
    }

    return {
      totalSpending: total,
      averageExpense: avg,
      maxExpense: max,
      trendData: trend,
      categoryBreakdown: breakdown,
    };
  }, [expenses, categoriesMap, timeRange, colors.accent]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AmbientBackground />
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <Text variant="h1" color={colors.primaryText}>
            Reports & Insights
          </Text>
          <TouchableOpacity
            onPress={() => router.push('/calendar')}
            style={[styles.calButton, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : colors.surfaceSecondary }]}
            accessibilityRole="button"
            accessibilityLabel="Calendar view"
          >
            <Ionicons name="calendar" size={18} color={colors.accent} />
          </TouchableOpacity>
        </View>

        {/* Time Range Pills */}
        <View style={styles.rangeSelector}>
          {(['week', 'month', 'last_month'] as const).map(range => {
            const isSelected = timeRange === range;
            const labels: Record<TimeRange, string> = {
              week: 'This Week',
              month: 'This Month',
              last_month: 'Last Month',
            };
            return (
              <TouchableOpacity
                key={range}
                onPress={() => setTimeRange(range)}
                style={[
                  styles.rangePill,
                  {
                    backgroundColor: isSelected
                      ? colors.accent
                      : isDark
                      ? 'rgba(255, 255, 255, 0.05)'
                      : colors.surfaceSecondary,
                    borderColor: isSelected ? colors.accent : colors.borderSubtle,
                  },
                ]}
                activeOpacity={0.8}
              >
                <Text
                  variant="caption"
                  weight={isSelected ? '700' : '500'}
                  color={isSelected ? colors.textOnAccent : colors.secondaryText}
                >
                  {labels[range]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Summary Metric Cards */}
          <View style={styles.metricRow}>
            <MetricCard
              label="Total Spent"
              value={`₹${(totalSpending / 100).toLocaleString('en-IN')}`}
            />
            <MetricCard
              label="Average"
              value={`₹${(averageExpense / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`}
            />
            <MetricCard
              label="Highest"
              value={`₹${(maxExpense / 100).toLocaleString('en-IN')}`}
            />
          </View>

          {/* Spending Trend Line Chart Card */}
          <View style={styles.sectionHeader}>
            <Ionicons name="analytics-outline" size={16} color={colors.accent} style={{ marginRight: 6 }} />
            <Text variant="label" color={colors.secondaryText}>
              SPENDING TREND
            </Text>
          </View>
          <GlassView style={styles.chartCard} borderRadius={radii.xl} elevation={1}>
            <LineChart data={trendData} width={width - spacing.lg * 2 - spacing.md * 2} height={160} />
            <View style={styles.chartLabelsRow}>
              {trendData.map((d, i) => (
                <Text key={i} variant="caption" color={colors.mutedText} style={styles.chartLabelItem}>
                  {d.label}
                </Text>
              ))}
            </View>
          </GlassView>

          {/* Category Breakdown Donut Card */}
          <View style={styles.sectionHeader}>
            <Ionicons name="pie-chart-outline" size={16} color={colors.accent} style={{ marginRight: 6 }} />
            <Text variant="label" color={colors.secondaryText}>
              CATEGORY BREAKDOWN
            </Text>
          </View>
          <GlassView style={styles.breakdownCard} borderRadius={radii.xl} elevation={1}>
            {categoryBreakdown.length === 0 ? (
              <View style={styles.emptyBreakdown}>
                <Text variant="bodySmall" color={colors.mutedText}>
                  No category data for this period
                </Text>
              </View>
            ) : (
              <>
                <View style={styles.donutWrapper}>
                  <DonutChart data={categoryBreakdown} size={160} strokeWidth={20} />
                </View>
                <View style={styles.legendContainer}>
                  {categoryBreakdown.slice(0, 6).map(item => {
                    const pct = Math.round((item.value / (totalSpending || 1)) * 100);
                    return (
                      <View key={item.id} style={styles.legendRow}>
                        <View style={styles.legendLeft}>
                          <View style={[styles.legendDot, { backgroundColor: item.color }]} />
                          <Text variant="caption" weight="600" color={colors.primaryText} numberOfLines={1}>
                            {item.icon ? `${item.icon} ` : ''}{item.label}
                          </Text>
                        </View>
                        <View style={styles.legendRight}>
                          <Text variant="caption" color={colors.secondaryText} style={{ marginRight: 8 }}>
                            ₹{(item.value / 100).toLocaleString('en-IN')}
                          </Text>
                          <Text variant="caption" weight="700" color={colors.accent}>
                            {pct}%
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </>
            )}
          </GlassView>

          <View style={{ height: 110 }} />
        </ScrollView>
      </SafeAreaView>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  calButton: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rangeSelector: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  rangePill: {
    flex: 1,
    paddingVertical: spacing.xs + 3,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 110,
  },
  metricRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs + 2,
    marginTop: spacing.sm,
  },
  chartCard: {
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  chartLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  chartLabelItem: {
    fontSize: 10,
  },
  breakdownCard: {
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  emptyBreakdown: {
    paddingVertical: spacing.xxl,
    alignItems: 'center',
  },
  donutWrapper: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  legendContainer: {
    gap: spacing.sm,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  legendLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  legendRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

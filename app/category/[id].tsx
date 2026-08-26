import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../src/contexts/ThemeContext';
import { spacing, typography, radii } from '../../src/theme/theme';
import { GlassView } from '../../src/components/ui/GlassView';
import { LineChart } from '../../src/components/ui/LineChart';
import { ExpenseRow } from '../../src/components/ui/ExpenseRow';
import { ExpenseRepository } from '../../src/lib/repositories/ExpenseRepository';
import { CategoryRepository } from '../../src/lib/repositories/CategoryRepository';
import { LocalCategory, LocalExpense } from '../../src/types/database';
import { useSession } from '../../src/contexts/SessionContext';
import { formatPaiseToRupees } from '../../src/lib/utils/money';

export default function CategoryDetailsScreen() {
  const { id } = useLocalSearchParams();
  const categoryId = Array.isArray(id) ? id[0] : id;
  const router = useRouter();
  
  const { colors } = useTheme();
  const styles = React.useMemo(() => getStyles(colors), [colors]);
  const { userId } = useSession();

  const [category, setCategory] = useState<LocalCategory | null>(null);
  const [expenses, setExpenses] = useState<LocalExpense[]>([]);
  const [thisMonthExps, setThisMonthExps] = useState<LocalExpense[]>([]);
  const [lastMonthExps, setLastMonthExps] = useState<LocalExpense[]>([]);
  const [graphWidth, setGraphWidth] = useState(0);

  useEffect(() => {
    if (!categoryId) return;
    
    const catRepo = new CategoryRepository(userId);
    const expRepo = new ExpenseRepository(userId);

    const allCats = [...catRepo.listSystemCategories(), ...catRepo.listUserCategories()];
    const cat = allCats.find(c => c.id === categoryId) || null;
    setCategory(cat);

    // We want 6 months of data for trend
    const now = new Date();
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    
    // Use searchExpenses to filter by category and date range
    const exps = expRepo.searchExpenses({
      categoryId,
      startDateIso: sixMonthsAgo.toISOString(),
      sortBy: 'date',
      sortOrder: 'desc'
    });
    setExpenses(exps);

    const firstDayThisMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const lastDayThisMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999).toISOString();
    
    const firstDayLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString();
    const lastDayLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999).toISOString();

    setThisMonthExps(exps.filter(e => e.transaction_date >= firstDayThisMonth && e.transaction_date <= lastDayThisMonth));
    setLastMonthExps(exps.filter(e => e.transaction_date >= firstDayLastMonth && e.transaction_date <= lastDayLastMonth));

  }, [categoryId, userId]);

  const thisMonthTotal = useMemo(() => thisMonthExps.reduce((sum, e) => sum + e.amount, 0), [thisMonthExps]);
  const lastMonthTotal = useMemo(() => lastMonthExps.reduce((sum, e) => sum + e.amount, 0), [lastMonthExps]);
  
  const allTimeTotal = useMemo(() => expenses.reduce((sum, e) => sum + e.amount, 0), [expenses]);
  
  const average = thisMonthExps.length > 0 ? thisMonthTotal / thisMonthExps.length : 0;
  
  const largest = useMemo(() => {
    let max = 0;
    thisMonthExps.forEach(e => {
      if (e.amount > max) max = e.amount;
    });
    return max;
  }, [thisMonthExps]);

  const comparison = useMemo(() => {
    if (lastMonthTotal === 0) return null;
    const diff = thisMonthTotal - lastMonthTotal;
    const pct = Math.round((Math.abs(diff) / lastMonthTotal) * 100);
    return {
      pct,
      direction: diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat',
    };
  }, [thisMonthTotal, lastMonthTotal]);

  const chartData = useMemo(() => {
    if (expenses.length === 0) return [];
    const now = new Date();
    const dataMap = new Map<string, number>();
    
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      dataMap.set(monthKey, 0);
    }

    expenses.forEach(e => {
      const d = new Date(e.transaction_date);
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (dataMap.has(monthKey)) {
        dataMap.set(monthKey, dataMap.get(monthKey)! + e.amount);
      }
    });

    return Array.from(dataMap.entries()).map(([k, v]) => {
      const [yyyy, mm] = k.split('-');
      const d = new Date(parseInt(yyyy), parseInt(mm) - 1, 1);
      return { label: d.toLocaleString('default', { month: 'short' }), value: v };
    });
  }, [expenses]);

  if (!category) return null;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.headerEmoji}>{category.icon || '📌'}</Text>
          <Text style={styles.headerTitle}>{category.name}</Text>
          <Text style={styles.headerSpent}>{formatPaiseToRupees(thisMonthTotal)} spent</Text>
          <Text style={styles.headerSub}>This month</Text>
        </View>

        <View style={styles.statsGrid}>
          <GlassView radius={radii.md} style={styles.statCard}>
            <Text style={styles.statLabel}>Transactions</Text>
            <Text style={styles.statValue}>{thisMonthExps.length}</Text>
          </GlassView>
          <GlassView radius={radii.md} style={styles.statCard}>
            <Text style={styles.statLabel}>Average</Text>
            <Text style={styles.statValue}>{formatPaiseToRupees(average)}</Text>
          </GlassView>
          <GlassView radius={radii.md} style={styles.statCard}>
            <Text style={styles.statLabel}>Largest</Text>
            <Text style={styles.statValue}>{formatPaiseToRupees(largest)}</Text>
          </GlassView>
          <GlassView radius={radii.md} style={styles.statCard}>
            <Text style={styles.statLabel}>Total (6m)</Text>
            <Text style={styles.statValue}>{formatPaiseToRupees(allTimeTotal)}</Text>
          </GlassView>
        </View>

        <GlassView radius={radii.lg} style={styles.comparisonCard}>
          <Text style={styles.statLabel}>This month vs last month</Text>
          {comparison ? (
            <Text style={[styles.comparisonValue, { color: comparison.direction === 'down' ? colors.success : colors.warning }]}>
              {comparison.direction === 'up' ? '↑' : comparison.direction === 'down' ? '↓' : ''} {comparison.pct}% {comparison.direction === 'up' ? 'more' : comparison.direction === 'down' ? 'less' : 'same'}
            </Text>
          ) : (
            <Text style={styles.emptyText}>Not enough data to compare.</Text>
          )}
        </GlassView>

        <Text style={styles.sectionTitle}>Spending trend (6m)</Text>
        <GlassView radius={radii.lg} style={styles.graphCard}>
          <View 
            style={styles.graphContainer}
            onLayout={(e) => setGraphWidth(e.nativeEvent.layout.width)}
          >
            {graphWidth > 0 && chartData.length > 0 ? (
              <LineChart data={chartData} width={graphWidth} height={80} />
            ) : (
              <Text style={styles.emptyText}>Not enough data for a trend graph.</Text>
            )}
          </View>
        </GlassView>

        <Text style={styles.sectionTitle}>Recent transactions</Text>
        <GlassView radius={radii.lg} style={styles.listCard}>
          {expenses.length === 0 ? (
            <Text style={styles.emptyText}>No transactions found.</Text>
          ) : (
            expenses.slice(0, 5).map((e, idx) => {
              const d = new Date(e.transaction_date);
              const row = {
                id: e.id,
                categoryName: category.name,
                categoryIcon: category.icon || undefined,
                note: e.note || undefined,
                timeLabel: d.toLocaleDateString(),
                amountLabel: formatPaiseToRupees(e.amount),
              };
              return <ExpenseRow key={e.id} item={row} showDivider={idx < Math.min(expenses.length, 5) - 1} />;
            })
          )}
        </GlassView>
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (colors: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, paddingBottom: spacing.xxxl },
  header: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  headerEmoji: {
    fontSize: 48,
    marginBottom: spacing.sm,
  },
  headerTitle: {
    color: colors.accent,
    ...typography.display,
    fontSize: 24,
    marginBottom: spacing.xs,
  },
  headerSpent: {
    color: colors.accent,
    ...typography.amount,
    fontSize: 28,
  },
  headerSub: {
    color: colors.mutedText,
    ...typography.body,
    marginTop: spacing.xs,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  statCard: {
    width: '47%',
    padding: spacing.md,
  },
  statLabel: {
    color: colors.mutedText,
    ...typography.label,
    marginBottom: spacing.xs,
  },
  statValue: {
    color: colors.accent,
    ...typography.title,
    fontSize: 16,
  },
  comparisonCard: {
    padding: spacing.md,
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  comparisonValue: {
    ...typography.title,
    fontSize: 20,
    marginTop: spacing.xs,
  },
  sectionTitle: {
    color: colors.accent,
    ...typography.title,
    fontSize: 18,
    marginBottom: spacing.sm,
  },
  graphCard: {
    padding: spacing.md,
    height: 120,
    marginBottom: spacing.xl,
  },
  graphContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  listCard: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  emptyText: {
    color: colors.mutedText,
    ...typography.body,
    textAlign: 'center',
    paddingVertical: spacing.lg,
  },
});

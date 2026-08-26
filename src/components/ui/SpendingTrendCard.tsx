import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { GlassView } from './GlassView';
import { LineChart } from './LineChart';
import { spacing, typography, radii } from '../../theme/theme';
import { useTheme } from '../../contexts/ThemeContext';
import { LocalExpense } from '../../types/database';

type TimeRange = 'Daily' | 'Weekly' | 'Monthly';

interface SpendingTrendCardProps {
  expenses: LocalExpense[];
}

export function SpendingTrendCard({ expenses }: SpendingTrendCardProps) {
  const { colors } = useTheme();
  const styles = React.useMemo(() => getStyles(colors), [colors]);
  const [range, setRange] = useState<TimeRange>('Daily');

  const chartData = useMemo(() => {
    if (!expenses || expenses.length === 0) return [];

    const now = new Date();
    
    // Sort ascending for chronological chart
    const sorted = [...expenses].sort((a, b) => new Date(a.transaction_date).getTime() - new Date(b.transaction_date).getTime());

    if (range === 'Daily') {
      // Last 14 days
      const days = 14;
      const dataMap = new Map<string, number>();
      
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const dateStr = `${d.getFullYear()}-${mm}-${dd}`;
        dataMap.set(dateStr, 0);
      }

      sorted.forEach(e => {
        const d = new Date(e.transaction_date);
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const dateStr = `${d.getFullYear()}-${mm}-${dd}`;
        
        if (dataMap.has(dateStr)) {
          dataMap.set(dateStr, dataMap.get(dateStr)! + e.amount);
        }
      });

      return Array.from(dataMap.entries()).map(([k, v]) => {
        const d = new Date(k);
        return { label: `${d.getDate()} ${d.toLocaleString('default', { month: 'short' })}`, value: v };
      });
    }

    if (range === 'Weekly') {
      // Last 4 weeks
      const dataMap = new Map<string, number>();
      
      for (let i = 3; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (i * 7));
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const weekKey = `${d.getFullYear()}-W${i}`;
        dataMap.set(weekKey, 0);
      }

      sorted.forEach(e => {
        const d = new Date(e.transaction_date);
        const diffTime = Math.abs(now.getTime() - d.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays <= 28) {
          const weekIdx = Math.floor(diffDays / 7);
          const weekKey = `${d.getFullYear()}-W${weekIdx}`;
          if (dataMap.has(weekKey)) {
             dataMap.set(weekKey, dataMap.get(weekKey)! + e.amount);
          }
        }
      });

      // Weeks are backward, we need to map them properly
      const weeks = Array.from(dataMap.entries()).reverse();
      return weeks.map(([k, v], idx) => {
        return { label: `W${idx + 1}`, value: v };
      });
    }

    if (range === 'Monthly') {
      // Last 6 months
      const dataMap = new Map<string, number>();
      
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        dataMap.set(monthKey, 0);
      }

      sorted.forEach(e => {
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
    }

    return [];
  }, [expenses, range]);

  return (
    <GlassView style={styles.card} radius={radii.xl} intensity={15}>
      <View style={styles.header}>
        <Text style={styles.title}>Spending Trend</Text>
        
        <View style={styles.tabsContainer}>
          {(['Daily', 'Weekly', 'Monthly'] as TimeRange[]).map((r) => (
            <TouchableOpacity 
              key={r} 
              style={[styles.tab, range === r && styles.tabActive]}
              onPress={() => setRange(r)}
            >
              <Text style={[styles.tabText, range === r && styles.tabTextActive]}>{r}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <LineChart 
        data={chartData} 
        width={Dimensions.get('window').width - spacing.xl * 4} 
        height={100} 
      />
    </GlassView>
  );
}

const getStyles = (colors: any) => StyleSheet.create({
  card: {
    marginHorizontal: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  title: {
    color: colors.accent,
    ...typography.label,
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: radii.pill,
    padding: 2,
  },
  tab: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  tabActive: {
    backgroundColor: colors.accent,
  },
  tabText: {
    color: colors.mutedText,
    fontSize: 10,
    fontWeight: '600',
  },
  tabTextActive: {
    color: '#000',
  },
});


import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Animated } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { AmbientBackground } from '../../src/components/ui/AmbientBackground';
import { Text } from '../../src/components/ui/Text';
import { TodaySpendingCard } from '../../src/components/ui/TodaySpendingCard';
import { FAB } from '../../src/components/ui/FAB';
import { spacing, typography } from '../../src/theme/theme';
import { useSession } from '../../src/contexts/SessionContext';
import { ExpenseRepository } from '../../src/lib/repositories/ExpenseRepository';
import { useTheme } from '../../src/contexts/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeScreen() {
  const { userId } = useSession();
  const { colors } = useTheme();
  
  const [spentTotal, setSpentTotal] = useState(0);
  const [todaySpent, setTodaySpent] = useState(0);
  const [weekTrend, setWeekTrend] = useState<number[]>([0,0,0,0,0,0,0]);

  useFocusEffect(
    React.useCallback(() => {
      if (!userId) return;
      try {
        const expRepo = new ExpenseRepository(userId);
        const allExpenses = expRepo.list();
        
        let total = 0;
        let todayTotal = 0;
        
        const now = new Date();
        const todayString = now.toDateString();
        const dailyBuckets = [0, 0, 0, 0, 0, 0, 0];
        
        allExpenses.forEach(e => {
          total += e.amount;
          
          const txDate = new Date(e.transaction_date);
          if (txDate.toDateString() === todayString) {
            todayTotal += e.amount;
          }
          
          const diffTime = Math.abs(now.getTime() - txDate.getTime());
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          if (diffDays <= 7 && diffDays > 0) {
              const index = 7 - diffDays;
              if (index >= 0 && index < 7) {
                 dailyBuckets[index] += e.amount;
              }
          }
        });
        
        setSpentTotal(total);
        setTodaySpent(todayTotal);
        setWeekTrend(dailyBuckets);
      } catch (error) {
        console.error("Error refreshing home data", error);
      }
    }, [userId])
  );

  const budget = 20000;
  const budgetProgress = Math.min((spentTotal / 100) / budget, 1);
  
  const now = new Date();
  const dateString = now.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }); 

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AmbientBackground />
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          
          {/* Header Typography */}
          <View style={styles.header}>
            <Text style={{ color: colors.mutedText, ...typography.body }}>Good evening,</Text>
            <Text style={{ color: colors.primaryText, ...typography.display, fontSize: 32, marginBottom: spacing.sm }}>Saran 👋</Text>
            <Text style={{ color: colors.secondaryText, ...typography.caption }}>{dateString}</Text>
          </View>
          
          {/* Huge Monthly Spending Hero */}
          <View style={styles.heroSection}>
            <Text style={{ color: colors.primaryText, ...typography.display, fontSize: 48, fontWeight: '700' }}>
              ₹{(spentTotal / 100).toLocaleString('en-IN')}
            </Text>
            <Text style={{ color: colors.mutedText, ...typography.body, marginBottom: spacing.md }}>
              spent this month
            </Text>
            
            {/* Minimalist Floating Budget Bar */}
            <View style={styles.budgetRow}>
              <Text style={{ color: colors.secondaryText, ...typography.caption }}>
                ₹{budget.toLocaleString('en-IN')} budget
              </Text>
              <Text style={{ color: colors.accent, ...typography.caption, fontWeight: '700' }}>
                {Math.round(budgetProgress * 100)}%
              </Text>
            </View>
            <View style={[styles.budgetBarBg, { backgroundColor: colors.glassBorder }]}>
              <View style={[styles.budgetBarFill, { backgroundColor: colors.accent, width: `${budgetProgress * 100}%` }]} />
            </View>
          </View>
          
          {/* Floating Insight */}
          <BlurView intensity={20} style={[styles.insightRow, { borderColor: colors.glassBorder }]} tint={colors.background === '#0B0B0B' ? 'dark' : 'light'}>
            <Text style={{ color: colors.primaryText, ...typography.body }}>
               💡 Food spending is <Text style={{ color: colors.accent, fontWeight: 'bold' }}>18% higher</Text> than last month ↗
            </Text>
          </BlurView>
          
          {/* Compact Stats Row */}
          <View style={styles.statsRow}>
            <BlurView intensity={20} style={[styles.statPill, { borderColor: colors.glassBorder }]} tint={colors.background === '#0B0B0B' ? 'dark' : 'light'}>
               <Text style={{ color: colors.primaryText, fontWeight: '700' }}>₹{(todaySpent / 100).toLocaleString('en-IN')}</Text>
               <Text style={{ color: colors.mutedText, marginLeft: spacing.xs }}>Today</Text>
            </BlurView>
            <BlurView intensity={20} style={[styles.statPill, { borderColor: colors.glassBorder }]} tint={colors.background === '#0B0B0B' ? 'dark' : 'light'}>
               <Ionicons name="trending-up" size={16} color={colors.accent} style={{marginRight: 4}} />
               <Text style={{ color: colors.accent, fontWeight: '700' }}>12%</Text>
               <Text style={{ color: colors.mutedText, marginLeft: spacing.xs }}>This week</Text>
            </BlurView>
          </View>

          {/* Graph Section */}
          <TodaySpendingCard trendData={weekTrend} />

          <View style={{ height: 100 }} />
        </ScrollView>
      </SafeAreaView>
      <FAB />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingBottom: 100 },
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    marginBottom: spacing.xxl,
  },
  heroSection: {
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.xxl,
  },
  budgetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  budgetBarBg: {
    height: 4,
    borderRadius: 2,
    width: '100%',
    overflow: 'hidden',
  },
  budgetBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  insightRow: {
    marginHorizontal: spacing.xl,
    padding: spacing.md,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  statsRow: {
    flexDirection: 'row',
    marginHorizontal: spacing.xl,
    marginBottom: spacing.xxl,
    gap: spacing.sm,
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  }
});

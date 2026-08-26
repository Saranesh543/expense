import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, Animated, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../../src/components/ui/Text';
import { spacing, radii } from '../../src/theme';
import { AmbientBackground } from '../../src/components/ui/AmbientBackground';
import { router } from 'expo-router';
import { useSession } from '../../src/contexts/SessionContext';
import { ExpenseRepository } from '../../src/lib/repositories/ExpenseRepository';
import { useTheme } from '../../src/contexts/ThemeContext';
import { GlassView } from '../../src/components/ui/GlassView';
import { LineChart } from '../../src/components/ui/LineChart';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

type RangeType = '7D' | '30D' | '90D';

export default function TrendExpandedModal() {
  const { userId } = useSession();
  const { colors, isDark } = useTheme();

  const [rangeType, setRangeType] = useState<RangeType>('7D');
  const [trendData, setTrendData] = useState<{ label: string; value: number }[]>([]);
  const [total, setTotal] = useState(0);
  const [avg, setAvg] = useState(0);

  useEffect(() => {
    if (!userId) return;
    try {
      const expRepo = new ExpenseRepository(userId);
      const allExpenses = expRepo.list();

      const now = new Date();
      const dailyBuckets: { label: string; value: number }[] = [];
      let totalSum = 0;

      const days = rangeType === '7D' ? 7 : rangeType === '30D' ? 30 : 90;

      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        dailyBuckets.push({
          label:
            days === 7
              ? d.toLocaleDateString('en-US', { weekday: 'short' })
              : `${d.getDate()} ${d.toLocaleString('default', { month: 'short' })}`,
          value: 0,
        });
      }

      allExpenses.forEach(e => {
        const txDate = new Date(e.transaction_date);
        const diffTime = now.getTime() - txDate.getTime();
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays >= 0 && diffDays < days) {
          const index = days - 1 - diffDays;
          if (index >= 0 && index < days) {
            dailyBuckets[index].value += e.amount / 100;
            totalSum += e.amount / 100;
          }
        }
      });

      // Sample down points if 30D or 90D for cleaner display
      const sampledData =
        days === 7
          ? dailyBuckets
          : days === 30
          ? dailyBuckets.filter((_, i) => i % 3 === 0 || i === dailyBuckets.length - 1)
          : dailyBuckets.filter((_, i) => i % 7 === 0 || i === dailyBuckets.length - 1);

      setTrendData(sampledData);
      setTotal(totalSum);
      setAvg(totalSum / days);
    } catch (e) {
      console.error(e);
    }
  }, [userId, rangeType]);

  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AmbientBackground />
      <SafeAreaView style={styles.safe} edges={['top']}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={handleClose}
            style={[styles.closeBtn, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : colors.surfaceSecondary }]}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <Ionicons name="close" size={22} color={colors.primaryText} />
          </TouchableOpacity>
          <View>
            <Text variant="h2" color={colors.primaryText}>
              Spending Trajectory
            </Text>
            <Text variant="caption" color={colors.secondaryText}>
              Comprehensive trend & velocity analysis
            </Text>
          </View>
        </View>

        {/* Range Selector */}
        <View style={styles.rangeRow}>
          {(['7D', '30D', '90D'] as const).map(range => {
            const isSelected = rangeType === range;
            return (
              <TouchableOpacity
                key={range}
                onPress={() => setRangeType(range)}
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
                  {range === '7D' ? '7 Days' : range === '30D' ? '30 Days' : '90 Days'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Metrics Row */}
        <View style={styles.metricsRow}>
          <GlassView style={styles.metricBox} borderRadius={radii.xl} elevation={1}>
            <Text variant="caption" color={colors.mutedText}>
              Total In Period
            </Text>
            <Text variant="amountLarge" weight="700" color={colors.primaryText} style={{ marginTop: 4 }}>
              ₹{total.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </Text>
          </GlassView>

          <GlassView style={styles.metricBox} borderRadius={radii.xl} elevation={1}>
            <Text variant="caption" color={colors.mutedText}>
              Daily Average
            </Text>
            <Text variant="amountLarge" weight="700" color={colors.accent} style={{ marginTop: 4 }}>
              ₹{avg.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </Text>
          </GlassView>
        </View>

        {/* Big Chart Card */}
        <View style={styles.chartSection}>
          <Text variant="label" color={colors.secondaryText} style={styles.chartTitle}>
            HISTORICAL TIMELINE
          </Text>
          <GlassView style={styles.chartCard} borderRadius={radii.xxl} elevation={2}>
            <LineChart
              data={trendData}
              width={width - spacing.lg * 2 - spacing.md * 2}
              height={220}
            />
            <View style={styles.chartLabelsRow}>
              {trendData.map((d, i) => (
                <Text key={i} variant="caption" color={colors.mutedText} style={styles.chartLabelItem}>
                  {d.label}
                </Text>
              ))}
            </View>
          </GlassView>
        </View>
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
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  rangeRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  rangePill: {
    flex: 1,
    paddingVertical: spacing.xs + 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  metricsRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  metricBox: {
    flex: 1,
    padding: spacing.md,
  },
  chartSection: {
    paddingHorizontal: spacing.lg,
  },
  chartTitle: {
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  chartCard: {
    padding: spacing.md,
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
});

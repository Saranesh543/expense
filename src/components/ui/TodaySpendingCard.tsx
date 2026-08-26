import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Text';
import { spacing, typography, radii } from '../../theme';
import Svg, { Path, Defs, LinearGradient, Stop, Circle } from 'react-native-svg';
import { router } from 'expo-router';
import { useTheme } from '../../contexts/ThemeContext';
import { GlassView } from './GlassView';

export function TodaySpendingCard({ trendData = [0, 0, 0, 0, 0, 0, 0] }: { trendData?: number[] }) {
  const { colors, isDark } = useTheme();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 1000,
      useNativeDriver: true,
    }).start();
  }, []);

  const safeData = trendData.length > 0 ? trendData : [0, 0, 0, 0, 0, 0, 0];
  const max = Math.max(...safeData, 1);
  const min = Math.min(...safeData, 0);
  const range = max - min || 1;

  const width = 320;
  const height = 110;

  const points = safeData.map((d, i) => {
    const x = (i / Math.max(safeData.length - 1, 1)) * width;
    const y = height - ((d - min) / range) * (height - 24) - 12;
    return { x, y };
  });

  const dPath = `M${points.map(p => `${p.x},${p.y}`).join(' L')}`;
  const fillPath = `${dPath} L${width},${height} L0,${height} Z`;

  const dayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  return (
    <View style={styles.container}>
      <GlassView style={styles.card} borderRadius={radii.xl} elevation={1}>
        <View style={styles.header}>
          <View style={styles.headerTitleRow}>
            <Ionicons name="stats-chart" size={15} color={colors.accent} style={{ marginRight: 6 }} />
            <Text variant="label" color={colors.secondaryText}>
              7-DAY SPENDING TREND
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push('/modals/trend-expanded')}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Expand spending trend"
          >
            <Ionicons name="expand-outline" size={18} color={colors.mutedText} />
          </TouchableOpacity>
        </View>

        <Animated.View style={[styles.chartContainer, { opacity: anim }]}>
          <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
            <Defs>
              <LinearGradient id="trendGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor={colors.accent} stopOpacity={0.35} />
                <Stop offset="100%" stopColor={colors.accent} stopOpacity={0.0} />
              </LinearGradient>
            </Defs>
            <Path d={fillPath} fill="url(#trendGradient)" />
            <Path d={dPath} fill="none" stroke={colors.accent} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
            {points.map((p, idx) => (
              <Circle
                key={idx}
                cx={p.x}
                cy={p.y}
                r={idx === points.length - 1 ? 4.5 : 2.5}
                fill={idx === points.length - 1 ? colors.accent : colors.surface}
                stroke={colors.accent}
                strokeWidth={1.5}
              />
            ))}
          </Svg>
        </Animated.View>

        <View style={styles.dayLabelsRow}>
          {dayLabels.map((day, idx) => (
            <Text key={idx} variant="caption" color={idx === 6 ? colors.accent : colors.mutedText} weight={idx === 6 ? '700' : '400'}>
              {day}
            </Text>
          ))}
        </View>
      </GlassView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  card: {
    padding: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chartContainer: {
    height: 110,
    width: '100%',
    overflow: 'hidden',
  },
  dayLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
    marginTop: spacing.xs,
  },
});

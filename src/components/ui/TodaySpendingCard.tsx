import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Text';
import { spacing, typography } from '../../theme/theme';
import Svg, { Path, Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { router } from 'expo-router';
import { useTheme } from '../../contexts/ThemeContext';
import { BlurView } from 'expo-blur';

export function TodaySpendingCard({ trendData = [0,0,0,0,0,0,0] }: { trendData?: number[] }) {
  const { colors, isDark } = useTheme();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 1200,
      useNativeDriver: false,
    }).start();
  }, []);

  const safeData = trendData.length > 0 ? trendData : [0,0,0,0,0,0,0];
  const max = Math.max(...safeData);
  const min = Math.min(...safeData);
  const range = max - min || 1;
  
  const width = 320;
  const height = 120;
  
  const points = safeData.map((d, i) => {
    const x = (i / (Math.max(safeData.length - 1, 1))) * width;
    const y = height - ((d - min) / range) * (height - 20) - 10;
    return `${x},${y}`;
  });
  
  const dPath = `M${points.join(' L')}`;
  
  // Fill path creates a closed shape to fill with gradient
  const fillPath = `${dPath} L${width},${height} L0,${height} Z`;

  return (
    <View style={styles.container}>
      <BlurView intensity={20} style={[styles.card, { borderColor: colors.glassBorder }]} tint={isDark ? 'dark' : 'light'}>
        <View style={styles.header}>
          <Text style={{ color: colors.secondaryText, ...typography.label }}>
            WEEKLY TREND
          </Text>
          <TouchableOpacity onPress={() => router.push('/modals/trend-expanded')} hitSlop={10}>
            <Ionicons name="expand-outline" size={18} color={colors.mutedText} />
          </TouchableOpacity>
        </View>
        
        <Animated.View style={[styles.chartContainer, { opacity: anim }]}>
          <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
            <Defs>
              <LinearGradient id="gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor={colors.accent} stopOpacity={0.3} />
                <Stop offset="100%" stopColor={colors.accent} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Path d={fillPath} fill="url(#gradient)" />
            <Path
              d={dPath}
              fill="none"
              stroke={colors.accent}
              strokeWidth="3"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {safeData.map((d, i) => {
              const x = (i / (Math.max(safeData.length - 1, 1))) * width;
              const y = height - ((d - min) / range) * (height - 20) - 10;
              return (
                <Circle key={i} cx={x} cy={y} r="4" fill={colors.background} stroke={colors.accent} strokeWidth="2" />
              );
            })}
          </Svg>
        </Animated.View>
      </BlurView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: spacing.xl,
    marginTop: spacing.md,
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
    padding: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  chartContainer: {
    width: '100%',
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
  }
});

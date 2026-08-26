import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../../src/components/ui/Text';
import { spacing, radii, typography } from '../../src/theme/theme';
import { AmbientBackground } from '../../src/components/ui/AmbientBackground';
import { router } from 'expo-router';
import { useSession } from '../../src/contexts/SessionContext';
import { ExpenseRepository } from '../../src/lib/repositories/ExpenseRepository';
import Svg, { Path, Circle, Line, Text as SvgText, Defs, LinearGradient, Stop } from 'react-native-svg';
import { useTheme } from '../../src/contexts/ThemeContext';

type RangeType = '7D' | '30D' | '3M';

export default function TrendExpandedModal() {
  const { userId } = useSession();
  const { colors, isDark } = useTheme();
  
  const [rangeType, setRangeType] = useState<RangeType>('7D');
  const [trendData, setTrendData] = useState<{val: number, label: string}[]>([]);
  const anim = useRef(new Animated.Value(0)).current;
  const [total, setTotal] = useState(0);

  useEffect(() => {
    if (!userId) return;
    try {
      const expRepo = new ExpenseRepository(userId);
      const allExpenses = expRepo.list();
      
      const now = new Date();
      const dailyBuckets: {val: number, label: string}[] = [];
      let totalSum = 0;
      
      const days = rangeType === '7D' ? 7 : rangeType === '30D' ? 30 : 90;
      
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        dailyBuckets.push({
          val: 0,
          label: days === 7 ? d.toLocaleDateString('en-GB', { weekday: 'short' }) : d.getDate().toString()
        });
      }
      
      allExpenses.forEach(e => {
        const txDate = new Date(e.transaction_date);
        const diffTime = Math.abs(now.getTime() - txDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays <= days && diffDays > 0) {
            const index = days - diffDays;
            if (index >= 0 && index < days) {
               dailyBuckets[index].val += e.amount;
               totalSum += e.amount;
            }
        }
      });
      
      // Simplify labels if > 7 days
      if (days > 7) {
         dailyBuckets.forEach((b, i) => {
            if (i % (days === 30 ? 5 : 15) !== 0 && i !== days - 1) {
                b.label = '';
            }
         });
      }
      
      setTrendData(dailyBuckets);
      setTotal(totalSum);
      
      anim.setValue(0);
      Animated.timing(anim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: false
      }).start();
      
    } catch(e) {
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

  const safeData = trendData.length > 0 ? trendData : Array(7).fill({val: 0, label: ''});
  const values = safeData.map(d => d.val);
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  
  const width = 320;
  const height = 240;
  const paddingTop = 20;
  const paddingBottom = 40;
  const graphHeight = height - paddingTop - paddingBottom;
  
  const points = safeData.map((d, i) => {
    const x = (i / (Math.max(safeData.length - 1, 1))) * width;
    const y = paddingTop + graphHeight - ((d.val - min) / range) * graphHeight;
    return `${x},${y}`;
  });
  const dPath = `M${points.join(' L')}`;
  const fillPath = `${dPath} L${width},${height} L0,${height} Z`;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AmbientBackground />
      
      <View style={styles.header}>
        <View style={styles.headerLeft} />
        <Text style={[styles.title, { color: colors.primaryText }]}>Analytics</Text>
        <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
          <Ionicons name="close" size={24} color={colors.primaryText} />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <Text style={[styles.subtitle, { color: colors.secondaryText }]}>{rangeType} Spending</Text>
        <Text style={[styles.totalAmount, { color: colors.primaryText }]}>₹{(total / 100).toLocaleString('en-IN')}</Text>

        <View style={styles.toggleRow}>
           {(['7D', '30D', '3M'] as RangeType[]).map(r => (
               <TouchableOpacity 
                  key={r}
                  style={[styles.togglePill, rangeType === r && { backgroundColor: colors.accent, borderColor: colors.accent }]}
                  onPress={() => setRangeType(r)}
               >
                  <Text style={{ color: rangeType === r ? '#000' : colors.primaryText, fontWeight: '500' }}>{r}</Text>
               </TouchableOpacity>
           ))}
        </View>

        <Animated.View style={[styles.graphWrapper, { opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0,1], outputRange: [20, 0] }) }] }]}>
          <Svg width={width} height={height} viewBox={`-10 0 ${width+20} ${height}`}>
            <Defs>
              <LinearGradient id="graphGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor={colors.accent} stopOpacity={0.3} />
                <Stop offset="100%" stopColor={colors.accent} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Line x1="0" y1={paddingTop + graphHeight} x2={width} y2={paddingTop + graphHeight} stroke={colors.glassBorder} strokeWidth="1" />

            <Path d={fillPath} fill="url(#graphGrad)" />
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
              const y = paddingTop + graphHeight - ((d.val - min) / range) * graphHeight;
              return (
                <React.Fragment key={i}>
                  {rangeType === '7D' && <Circle cx={x} cy={y} r="4" fill={colors.background} stroke={colors.accent} strokeWidth="2" />}
                  {d.label !== '' && (
                     <SvgText x={x} y={height - 10} fill={colors.mutedText} fontSize="10" textAnchor="middle">
                       {d.label}
                     </SvgText>
                  )}
                </React.Fragment>
              );
            })}
          </Svg>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    marginBottom: spacing.xxl,
  },
  headerLeft: { width: 24 },
  title: { fontSize: 18, fontWeight: '600' },
  closeButton: { padding: spacing.xs },
  content: {
    alignItems: 'center',
    paddingTop: spacing.md,
  },
  subtitle: {
    ...typography.caption,
    marginBottom: spacing.xs,
  },
  totalAmount: {
    ...typography.display,
    fontSize: 40,
    marginBottom: spacing.lg,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.xxl,
  },
  togglePill: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(150,150,150,0.3)',
  },
  graphWrapper: {
    width: 320,
    height: 240,
    justifyContent: 'center',
    alignItems: 'center',
  }
});

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { useTheme } from '../../contexts/ThemeContext';
import { typography, spacing } from '../../theme/theme';
import { formatPaiseToRupees } from '../../lib/utils/money';

export type CategorySlice = {
  category_id: string;
  categoryName: string;
  categoryIcon?: string;
  total: number;
  color: string;
};

interface CategoryDonutProps {
  data: CategorySlice[];
  size?: number;
  strokeWidth?: number;
}

export function CategoryDonut({ data, size = 140, strokeWidth = 14 }: CategoryDonutProps) {
  const { colors } = useTheme();
  const styles = React.useMemo(() => getStyles(colors), [colors]);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const totalAll = data.reduce((sum, item) => sum + item.total, 0);

  let currentOffset = 0;

  return (
    <View style={styles.container}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <G rotation="-90" origin={`${size/2}, ${size/2}`}>
            {totalAll === 0 ? (
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={colors.glassBorder}
                strokeWidth={strokeWidth}
                fill="transparent"
              />
            ) : (
              data.map((slice, index) => {
                const percentage = slice.total / totalAll;
                const strokeDasharray = `${circumference * percentage} ${circumference}`;
                const strokeDashoffset = -currentOffset;
                currentOffset += circumference * percentage;
                
                return (
                  <Circle
                    key={slice.category_id}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    stroke={slice.color}
                    strokeWidth={strokeWidth}
                    fill="transparent"
                    strokeDasharray={strokeDasharray}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                  />
                );
              })
            )}
          </G>
        </Svg>
        <View style={[StyleSheet.absoluteFill, styles.centerTextContainer]} pointerEvents="none">
          <Text style={styles.centerTextTotal}>{formatPaiseToRupees(totalAll)}</Text>
          <Text style={styles.centerTextLabel}>This month</Text>
        </View>
      </View>

      <View style={styles.legendContainer}>
        {data.slice(0, 4).map((slice) => (
          <View key={slice.category_id} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: slice.color }]} />
            <Text style={styles.legendName} numberOfLines={1}>{slice.categoryIcon ? slice.categoryIcon + ' ' : ''}{slice.categoryName}</Text>
            <Text style={styles.legendAmount}>{formatPaiseToRupees(slice.total)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const getStyles = (colors: any) => StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
  },
  centerTextContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerTextTotal: {
    color: colors.accent,
    ...typography.body,
    fontWeight: '700',
  },
  centerTextLabel: {
    color: colors.mutedText,
    fontSize: 10,
    marginTop: 2,
  },
  legendContainer: {
    flex: 1,
    marginLeft: spacing.xl,
    justifyContent: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.sm,
  },
  legendName: {
    color: colors.accent,
    ...typography.caption,
    flex: 1,
  },
  legendAmount: {
    color: colors.mutedText,
    ...typography.caption,
    fontWeight: '600',
  },
});

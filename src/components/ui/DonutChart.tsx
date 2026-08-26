import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle, G, Text as SvgText } from 'react-native-svg';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing, typography } from '../../theme/theme';
import { formatPaiseToRupees } from '../../lib/utils/money';

interface DonutChartProps {
  data: {
    id: string;
    label: string;
    value: number; // in paise
    color: string;
    icon?: string | null;
  }[];
  size?: number;
  strokeWidth?: number;
}

export const DonutChart: React.FC<DonutChartProps> = ({ data, size = 200, strokeWidth = 30 }) => {
  const { colors } = useTheme();
  const styles = React.useMemo(() => getStyles(colors), [colors]);

  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;

  const total = data.reduce((sum, item) => sum + item.value, 0);

  let currentOffset = 0;

  return (
    <View style={styles.container}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size}>
          <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
            {total === 0 ? (
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={colors.glassBorder}
                strokeWidth={strokeWidth}
                fill="transparent"
              />
            ) : (
              data.map((item, index) => {
                const strokeDasharray = `${circumference} ${circumference}`;
                const strokeDashoffset = circumference - (item.value / total) * circumference;
                const offset = currentOffset;
                currentOffset -= (item.value / total) * circumference;

                return (
                  <Circle
                    key={item.id || index}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    stroke={item.color}
                    strokeWidth={strokeWidth}
                    fill="transparent"
                    strokeDasharray={strokeDasharray}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    rotation={(offset / circumference) * 360}
                    origin={`${size / 2}, ${size / 2}`}
                  />
                );
              })
            )}
          </G>
        </Svg>
        <View style={styles.centerLabel}>
          <Text style={styles.centerAmount}>{formatPaiseToRupees(total)}</Text>
          <Text style={styles.centerText}>Spent</Text>
        </View>
      </View>
      
      {total > 0 && (
        <View style={styles.legend}>
          {data.map(item => {
            const percentage = Math.round((item.value / total) * 100);
            return (
              <View key={item.id} style={styles.legendRow}>
                <View style={styles.legendLeft}>
                  <View style={[styles.colorDot, { backgroundColor: item.color }]} />
                  <Text style={styles.legendLabel}>
                    {item.icon ? `${item.icon} ` : ''}{item.label}
                  </Text>
                </View>
                <View style={styles.legendRight}>
                  <Text style={styles.legendAmount}>{formatPaiseToRupees(item.value)}</Text>
                  <Text style={styles.legendPercent}>{percentage}%</Text>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
};

const getStyles = (colors: any) => StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  centerLabel: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerAmount: {
    color: colors.accent,
    ...typography.title,
    fontSize: 22,
  },
  centerText: {
    color: colors.mutedText,
    ...typography.caption,
    marginTop: 2,
  },
  legend: {
    marginTop: spacing.xl,
    width: '100%',
    paddingHorizontal: spacing.md,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  legendLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: spacing.sm,
  },
  legendLabel: {
    color: colors.accent,
    ...typography.body,
  },
  legendRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendAmount: {
    color: colors.accent,
    ...typography.amount,
    fontSize: 14,
    marginRight: spacing.md,
  },
  legendPercent: {
    color: colors.mutedText,
    ...typography.caption,
    width: 32,
    textAlign: 'right',
  },
});

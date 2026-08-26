import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { useTheme } from '../../contexts/ThemeContext';
import { Text } from './Text';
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

export const DonutChart: React.FC<DonutChartProps> = ({ data, size = 180, strokeWidth = 24 }) => {
  const { colors, isDark } = useTheme();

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
                stroke={colors.borderSubtle}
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
                    transform={`rotate(${(offset / circumference) * 360} ${size / 2} ${size / 2})`}
                    strokeLinecap="butt"
                  />
                );
              })
            )}
          </G>
        </Svg>
        <View style={styles.centerContent} pointerEvents="none">
          <Text variant="caption" color={colors.secondaryText}>
            Total
          </Text>
          <Text variant="body" weight="700" color={colors.primaryText} numberOfLines={1}>
            ₹{formatPaiseToRupees(total)}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerContent: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
});

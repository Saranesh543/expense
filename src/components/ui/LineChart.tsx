import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop, Circle } from 'react-native-svg';
import { useTheme } from '../../contexts/ThemeContext';
import { Text } from './Text';
import { spacing } from '../../theme';

interface DataPoint {
  label: string;
  value: number;
}

interface LineChartProps {
  data: DataPoint[];
  width: number;
  height?: number;
}

export function LineChart({ data, width, height = 140 }: LineChartProps) {
  const { colors } = useTheme();

  const { path, area, points } = useMemo(() => {
    if (!data || data.length === 0) return { path: '', area: '', points: [] };

    const values = data.map(d => d.value);
    const maxVal = Math.max(...values, 1);
    const yMax = maxVal * 1.15;
    const chartWidth = Math.max(width - 32, 100);

    const pts = data.map((d, i) => {
      const x = data.length === 1 ? chartWidth / 2 : (i / Math.max(data.length - 1, 1)) * chartWidth + 16;
      const y = height - (d.value / yMax) * (height - 28) - 14;
      return { x, y, label: d.label, value: d.value };
    });

    if (pts.length === 1) {
      const p = pts[0];
      const d = `M 16,${p.y} L ${chartWidth + 16},${p.y}`;
      return { path: d, area: `${d} L ${chartWidth + 16},${height} L 16,${height} Z`, points: pts };
    }

    let dPath = `M ${pts[0].x},${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      dPath += ` L ${pts[i].x},${pts[i].y}`;
    }

    const dArea = `${dPath} L ${pts[pts.length - 1].x},${height} L ${pts[0].x},${height} Z`;

    return { path: dPath, area: dArea, points: pts };
  }, [data, width, height]);

  if (!data || data.length === 0) {
    return (
      <View style={[styles.emptyContainer, { height }]}>
        <Text variant="caption" color={colors.mutedText}>
          No spending recorded for this range
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <LinearGradient id="lineGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={colors.accent} stopOpacity={0.35} />
            <Stop offset="100%" stopColor={colors.accent} stopOpacity={0.0} />
          </LinearGradient>
        </Defs>
        <Path d={area} fill="url(#lineGrad)" />
        <Path d={path} fill="none" stroke={colors.accent} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

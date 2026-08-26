import React, { useMemo } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop, Circle } from 'react-native-svg';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing, typography } from '../../theme/theme';

interface DataPoint {
  label: string;
  value: number;
}

interface LineChartProps {
  data: DataPoint[];
  width: number;
  height?: number;
}

export function LineChart({ data, width, height = 120 }: LineChartProps) {
  const { colors } = useTheme();
  const styles = React.useMemo(() => getStyles(colors), [colors]);

  const { path, area, points, yMax } = useMemo(() => {
    if (data.length === 0) return { path: '', area: '', points: [], yMax: 0 };

    const values = data.map((d) => d.value);
    const maxVal = Math.max(...values, 1);
    
    // Add some padding to the top so points don't get clipped
    const yMax = maxVal * 1.2;

    const chartWidth = width - spacing.md * 2; // padding for labels
    
    const pts = data.map((d, i) => {
      const x = data.length === 1 ? chartWidth / 2 : (i / (data.length - 1)) * chartWidth;
      const y = height - (d.value / yMax) * height;
      return { x, y, label: d.label, value: d.value };
    });

    if (pts.length === 1) {
      const p = pts[0];
      const d = `M 0,${p.y} L ${chartWidth},${p.y}`;
      return { path: d, area: `${d} L ${chartWidth},${height} L 0,${height} Z`, points: pts, yMax };
    }

    let dPath = `M ${pts[0].x},${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      dPath += ` L ${pts[i].x},${pts[i].y}`;
    }

    const dArea = `${dPath} L ${pts[pts.length - 1].x},${height} L ${pts[0].x},${height} Z`;

    return { path: dPath, area: dArea, points: pts, yMax };
  }, [data, width, height]);

  if (data.length === 0) {
    return (
      <View style={[styles.emptyContainer, { width, height }]}>
        <Text style={styles.emptyText}>No data available</Text>
      </View>
    );
  }

  // Calculate some labels for X axis (show max 5 labels to avoid overcrowding)
  const xLabels = useMemo(() => {
    if (points.length <= 5) return points;
    const step = Math.floor(points.length / 4);
    const labels = [];
    for (let i = 0; i < points.length; i += step) {
      labels.push(points[i]);
    }
    if (labels[labels.length - 1] !== points[points.length - 1]) {
      labels.push(points[points.length - 1]);
    }
    return labels;
  }, [points]);

  const chartWidth = width - spacing.md * 2;

  return (
    <View style={[styles.container, { width }]}>
      <View style={{ width: chartWidth, height, marginHorizontal: spacing.md }}>
        <Svg width={chartWidth} height={height}>
          <Defs>
            <LinearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.accent} stopOpacity="0.25" />
              <Stop offset="1" stopColor={colors.accent} stopOpacity="0.0" />
            </LinearGradient>
          </Defs>
          <Path d={area} fill="url(#areaGradient)" />
          <Path d={path} fill="none" stroke={colors.accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          
          {/* Data points */}
          {points.map((p, i) => (
            <Circle
              key={i}
              cx={p.x}
              cy={p.y}
              r={3}
              fill={colors.background}
              stroke={colors.accent}
              strokeWidth={2}
            />
          ))}
        </Svg>
      </View>

      {/* X Axis Labels */}
      <View style={[styles.xAxis, { width: chartWidth, marginHorizontal: spacing.md }]}>
        {xLabels.map((p, i) => (
          <Text 
            key={i} 
            style={[
              styles.xLabel, 
              { position: 'absolute', left: p.x - 20, width: 40, textAlign: 'center' }
            ]}
            numberOfLines={1}
          >
            {p.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const getStyles = (colors: any) => StyleSheet.create({
  container: {
    paddingVertical: spacing.md,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: colors.mutedText,
    ...typography.caption,
  },
  xAxis: {
    height: 20,
    marginTop: spacing.sm,
    position: 'relative',
  },
  xLabel: {
    color: colors.mutedText,
    fontSize: 10,
  },
});


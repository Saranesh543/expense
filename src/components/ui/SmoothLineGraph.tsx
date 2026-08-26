import React, { useMemo } from 'react';
import { View, StyleSheet, ViewStyle, Animated } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { colors } from '../../../src/theme/theme';

interface SmoothLineGraphProps {
  data: number[];
  width: number;
  height?: number;
  style?: ViewStyle;
}

const AnimatedSvg = Animated.createAnimatedComponent(Svg);

export const SmoothLineGraph: React.FC<SmoothLineGraphProps> = ({
  data,
  width,
  height = 48,
  style,
}) => {
  const { path, area } = useMemo(() => {
    const values = data.length > 0 ? data : [0];
    const max = Math.max(...values, 1);
    
    const points = values.map((val, i) => ({
      x: values.length === 1 ? width / 2 : (i / (values.length - 1)) * width,
      y: height - (val / max) * height,
    }));

    if (points.length === 1) {
      const p = points[0];
      const d = `M 0,${p.y} L ${width},${p.y}`;
      return { path: d, area: `${d} L ${width},${height} L 0,${height} Z` };
    }

    let dPath = `M ${points[0].x},${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const curr = points[i];
      const next = points[i + 1];
      
      const cp1x = (curr.x + next.x) / 2;
      const cp1y = curr.y;
      const cp2x = (curr.x + next.x) / 2;
      const cp2y = next.y;
      
      dPath += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${next.x},${next.y}`;
    }

    const dArea = `${dPath} L ${points[points.length - 1].x},${height} L ${points[0].x},${height} Z`;

    return { path: dPath, area: dArea };
  }, [data, width, height]);

  return (
    <View style={[styles.container, { width, height }, style]} pointerEvents="none">
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.accent} stopOpacity="0.25" />
            <Stop offset="1" stopColor={colors.accent} stopOpacity="0.0" />
          </LinearGradient>
        </Defs>
        <Path d={area} fill="url(#areaGradient)" />
        <Path d={path} fill="none" stroke={colors.accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    overflow: 'hidden',
  },
});

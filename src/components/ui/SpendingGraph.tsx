import React, { useMemo } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { colors } from '../../theme/theme';

interface SpendingGraphProps {
  /** Daily spend values (in paise). Index 0 = oldest, last = today. */
  data: number[];
  width: number;
  height?: number;
  style?: ViewStyle;
}

/**
 * Minimal SVG-free sparkline using View bars.
 * Renders a subtle gold wave chart that integrates into the hero glass card.
 * We use simple bar segments at varying heights rather than SVG paths,
 * which avoids adding an SVG dependency to the project.
 */
export const SpendingGraph: React.FC<SpendingGraphProps> = ({
  data,
  width,
  height = 48,
  style,
}) => {
  const values = data.length > 0 ? data : [0];
  const max = Math.max(...values, 1); // avoid div-by-zero

  const barWidth = useMemo(() => {
    const gap = 3;
    const count = values.length;
    return Math.max(2, (width - gap * (count - 1)) / count);
  }, [width, values.length]);

  const gap = 3;

  return (
    <View style={[styles.container, { width, height }, style]} pointerEvents="none">
      {values.map((v, i) => {
        const ratio = v / max;
        const barHeight = Math.max(3, ratio * height);
        const isLast = i === values.length - 1;

        return (
          <View
            key={i}
            style={[
              styles.barWrapper,
              { width: barWidth, marginRight: i < values.length - 1 ? gap : 0 },
            ]}
          >
            <View
              style={[
                styles.bar,
                {
                  height: barHeight,
                  backgroundColor: isLast
                    ? colors.accent
                    : `${colors.accent}50`,
                  width: barWidth,
                  borderRadius: barWidth / 2,
                },
              ]}
            />
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    overflow: 'hidden',
  },
  barWrapper: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: '100%',
  },
  bar: {
    minHeight: 3,
  },
});

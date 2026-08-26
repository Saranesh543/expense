import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export function AmbientBackground() {
  const { colors, isDark } = useTheme();

  return (
    <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
      {/* Primary Top Accent Glow Spot */}
      <View
        style={[
          styles.glowSpotTop,
          {
            backgroundColor: colors.accent,
            opacity: isDark ? 0.08 : 0.04,
          },
        ]}
      />
      {/* Secondary Bottom Ambient Glow */}
      <View
        style={[
          styles.glowSpotBottom,
          {
            backgroundColor: isDark ? colors.surfaceSecondary : 'rgba(0,0,0,0.02)',
            opacity: isDark ? 0.6 : 0.4,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  glowSpotTop: {
    position: 'absolute',
    top: -120,
    right: -60,
    width: SCREEN_WIDTH * 0.9,
    height: SCREEN_WIDTH * 0.9,
    borderRadius: (SCREEN_WIDTH * 0.9) / 2,
    transform: [{ scaleX: 1.2 }],
  },
  glowSpotBottom: {
    position: 'absolute',
    bottom: -150,
    left: -80,
    width: SCREEN_WIDTH * 0.8,
    height: SCREEN_WIDTH * 0.8,
    borderRadius: (SCREEN_WIDTH * 0.8) / 2,
  },
});

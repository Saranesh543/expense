import React from 'react';
import { ViewProps, StyleSheet, View, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { useTheme } from '../../contexts/ThemeContext';
import { radii } from '../../theme';

export interface GlassViewProps extends ViewProps {
  borderRadius?: number;
  radius?: number;
  intensity?: number;
  elevation?: number;
  bordered?: boolean;
}

export const GlassView: React.FC<GlassViewProps> = ({
  style,
  borderRadius,
  radius,
  intensity = 25,
  elevation = 0,
  bordered = true,
  children,
  ...props
}) => {
  const { colors, isDark } = useTheme();
  const effectiveRadius = borderRadius ?? radius ?? radii.lg;

  return (
    <View
      style={[
        styles.container,
        {
          borderRadius: effectiveRadius,
          backgroundColor: isDark ? 'rgba(20, 23, 32, 0.65)' : 'rgba(255, 255, 255, 0.78)',
          borderColor: bordered ? (isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(0, 0, 0, 0.06)') : 'transparent',
          borderWidth: bordered ? 1 : 0,
          shadowColor: '#000000',
          shadowOpacity: elevation ? (isDark ? 0.25 : 0.08) : 0,
          shadowRadius: elevation * 2.5,
          shadowOffset: { width: 0, height: elevation },
          elevation: elevation,
        },
        style,
      ]}
      {...props}
    >
      <BlurView
        intensity={intensity}
        tint={isDark ? 'dark' : 'light'}
        style={[StyleSheet.absoluteFill, { borderRadius: effectiveRadius }]}
      />
      {/* Subtle top edge specular highlight */}
      <View
        style={[
          styles.highlight,
          {
            borderTopColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.9)',
            borderTopLeftRadius: effectiveRadius,
            borderTopRightRadius: effectiveRadius,
          },
        ]}
        pointerEvents="none"
      />
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    position: 'relative',
  },
  highlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1.5,
    borderTopWidth: 1,
  },
});

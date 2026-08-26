import React from 'react';
import { ViewProps, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { colors, radius } from '../../theme/theme';

interface GlassViewProps extends ViewProps {
  borderRadius?: number; radius?: number; variant?: string; intensity?: number;
  elevation?: number;
}

export const GlassView: React.FC<GlassViewProps> = ({
  style,
  borderRadius = radius[16],
  elevation = 0,
  children,
  ...props
}) => {
  return (
    <View
      style={[
        styles.container,
        {
          borderRadius,
          elevation,
          shadowOpacity: elevation ? 0.1 : 0,
          shadowRadius: elevation * 2,
          shadowOffset: { width: 0, height: elevation },
        },
        style,
      ]}
      {...props}
    >
      <BlurView
        intensity={20}
        tint="dark"
        style={[
          StyleSheet.absoluteFill,
          { borderRadius },
        ]}
      />
      {/* Subtle edge highlight */}
      <View
        style={[
          StyleSheet.absoluteFill,
          styles.highlight,
          { borderRadius },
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
    backgroundColor: 'rgba(20, 18, 16, 0.4)', // bg-elevated with opacity
    shadowColor: '#000',
  },
  highlight: {
    borderWidth: 1,
    borderColor: 'rgba(244, 240, 235, 0.1)', // primary with low opacity
  },
});

import React, { useRef, useEffect, useState } from 'react';
import {
  TouchableOpacity,
  StyleSheet,
  Animated,
  AccessibilityInfo,
  Platform,
  View,
  Text,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { router } from 'expo-router';

interface FABProps {
  onPress?: () => void;
  accessibilityLabel?: string;
}

export const FAB: React.FC<FABProps> = ({
  onPress,
  accessibilityLabel = 'Add expense',
}) => {
  const { colors, isDark } = useTheme();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0.4)).current;
  const hoverAnim = useRef(new Animated.Value(0)).current;
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduceMotion)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 0.8,
          duration: 2000,
          useNativeDriver: false,
        }),
        Animated.timing(glowAnim, {
          toValue: 0.35,
          duration: 2000,
          useNativeDriver: false,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [reduceMotion, glowAnim]);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.90,
      useNativeDriver: false,
      speed: 60,
      bounciness: 0,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: false,
      speed: 25,
      bounciness: 8,
    }).start();
  };

  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      router.push('/modals/quick-add');
    }
  };

  const handleHoverIn = () => {
    Animated.timing(hoverAnim, {
      toValue: 1,
      duration: 180,
      useNativeDriver: false,
    }).start();
  };

  const handleHoverOut = () => {
    Animated.timing(hoverAnim, {
      toValue: 0,
      duration: 180,
      useNativeDriver: false,
    }).start();
  };

  return (
    <View style={styles.container} pointerEvents="box-none">
      {/* Subtle tooltip / small label appearing on hover */}
      <Animated.View
        style={[
          styles.tooltip,
          {
            opacity: hoverAnim,
            transform: [
              {
                translateX: hoverAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [8, 0],
                }),
              },
            ],
            backgroundColor: isDark ? 'rgba(18, 20, 26, 0.92)' : 'rgba(24, 24, 27, 0.90)',
            borderColor: isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.22)',
          },
        ]}
        pointerEvents="none"
      >
        <View style={[styles.tooltipDot, { backgroundColor: colors.accent }]} />
        <Text style={styles.tooltipText}>Add Expense</Text>
      </Animated.View>

      <Animated.View
        style={[
          styles.positioner,
          {
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {/* Outer ambient glow ring */}
        <Animated.View
          style={[
            styles.glowRing,
            {
              borderColor: colors.accent,
              shadowColor: colors.accent,
              opacity: isDark ? glowAnim : 0.25,
            },
          ]}
          pointerEvents="none"
        />
        <TouchableOpacity
          style={[
            styles.button,
            {
              backgroundColor: colors.accent,
              shadowColor: colors.accent,
            },
          ]}
          onPress={handlePress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          // @ts-ignore - web hover events support
          onMouseEnter={handleHoverIn}
          // @ts-ignore - web hover events support
          onMouseLeave={handleHoverOut}
          activeOpacity={0.9}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Ionicons
            name="add"
            size={28}
            color={colors.textOnAccent}
          />
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 999,
  },
  tooltip: {
    position: 'absolute',
    right: 72,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  tooltipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  tooltipText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  positioner: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 64,
    height: 64,
  },
  glowRing: {
    position: 'absolute',
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1.5,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 14,
    elevation: 8,
  },
  button: {
    width: 58,
    height: 58,
    borderRadius: 29,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 8,
  },
});

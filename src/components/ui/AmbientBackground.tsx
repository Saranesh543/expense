import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, Easing, Platform, Dimensions } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';

const { width, height } = Dimensions.get('window');

const Particle = ({ delay, startX, startY, size, colors, isDark }: any) => {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(anim, {
          toValue: 1,
          duration: 3000 + Math.random() * 4000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: false,
        }),
        Animated.timing(anim, {
          toValue: 0,
          duration: 3000 + Math.random() * 4000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: false,
        }),
      ])
    ).start();
  }, [anim, delay]);

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -30],
  });

  const opacity = anim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, isDark ? 0.6 : 0.2, 0],
  });

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          backgroundColor: colors.accent,
          shadowColor: colors.accent,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: isDark ? 0.8 : 0.2,
          shadowRadius: 4,
          elevation: 2,
        },
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          left: startX,
          top: startY,
          opacity,
          transform: [{ translateY }],
        },
      ]}
    />
  );
};

export function AmbientBackground() {
  const { colors, isDark } = useTheme();
  const anim1 = useRef(new Animated.Value(0)).current;
  const anim2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const createLoop = (anim: Animated.Value, duration: number) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, {
            toValue: 1,
            duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: false,
          }),
          Animated.timing(anim, {
            toValue: 0,
            duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: false,
          }),
        ])
      ).start();
    };

    createLoop(anim1, 12000);
    createLoop(anim2, 18000);
  }, [anim1, anim2]);

  const translateY1 = anim1.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -40],
  });
  
  const scale1 = anim1.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.2],
  });

  const translateX2 = anim2.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 50],
  });

  const particles = Array.from({ length: isDark ? 15 : 5 }).map((_, i) => ({
    id: i,
    delay: Math.random() * 5000,
    startX: Math.random() * width,
    startY: Math.random() * height,
    size: Math.random() * 4 + 2,
  }));

  const glowStyle = {
    position: 'absolute' as const,
    width: 350,
    height: 350,
    borderRadius: 175,
    backgroundColor: colors.accent,
    opacity: isDark ? 0.12 : 0.03,
    ...Platform.select({
      web: {
        filter: 'blur(80px)' as any,
      },
      default: {
        shadowColor: colors.accent,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 1,
        shadowRadius: 100,
      }
    })
  };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View
        style={[
          glowStyle,
          {
            top: -150,
            right: -100,
            transform: [{ translateY: translateY1 }, { scale: scale1 }],
          },
        ]}
      />
      <Animated.View
        style={[
          glowStyle,
          {
            top: 20,
            left: -150,
            opacity: isDark ? 0.3 : 0.02,
            transform: [{ translateX: translateX2 }],
          },
        ]}
      />
      
      {particles.map(p => (
        <Particle key={p.id} delay={p.delay} startX={p.startX} startY={p.startY} size={p.size} colors={colors} isDark={isDark} />
      ))}
    </View>
  );
}

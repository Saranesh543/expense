export const motion = {
  durations: {
    instant: 100,
    fast: 160,
    normal: 260,
    slow: 380,
  },
  // Backward compatibility numeric duration constants
  fast: 160,
  base: 240,
  slow: 360,
  // Spring configurations for Animated.spring
  spring: {
    snappy: {
      tension: 140,
      friction: 12,
    },
    bouncy: {
      tension: 100,
      friction: 8,
    },
    gentle: {
      tension: 80,
      friction: 14,
    },
  },
  easeOut: [0.16, 1, 0.3, 1] as const,
} as const;

export const durations = motion.durations;

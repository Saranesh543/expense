import React from 'react';
import { View, StyleSheet, Animated, Easing, AccessibilityInfo } from 'react-native';
import { colors, typography } from '../../theme/theme';
import type { SyncState } from '../../lib/sync/SyncEngine';

interface SyncIndicatorProps {
  state: SyncState;
}

const LABEL: Record<SyncState, string> = {
  IDLE: 'Synced',
  PULLING: 'Syncing',
  PUSHING: 'Syncing',
  ERROR: 'Offline',
};

const DOT_COLOR: Record<SyncState, string> = {
  IDLE: colors.success,
  PULLING: colors.accent,
  PUSHING: colors.accent,
  ERROR: colors.danger,
};

export const SyncIndicator: React.FC<SyncIndicatorProps> = ({ state }) => {
  const pulseAnim = React.useRef(new Animated.Value(1)).current;
  const [reduceMotion, setReduceMotion] = React.useState(false);

  React.useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
  }, []);

  const isSyncing = state === 'PULLING' || state === 'PUSHING';

  React.useEffect(() => {
    if (isSyncing && !reduceMotion) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 0.3, duration: 600, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 600, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
        ])
      ).start();
    } else {
      pulseAnim.stopAnimation();
      pulseAnim.setValue(1);
    }
  }, [isSyncing, reduceMotion, pulseAnim]);

  const label = LABEL[state];
  const dotColor = DOT_COLOR[state];

  const prefix =
    state === 'ERROR' ? '☁ ' :
    isSyncing ? '↻ ' :
    '● ';

  return (
    <View
      style={styles.container}
      accessibilityLabel={`Sync status: ${label}`}
      accessibilityRole="text"
    >
      <Animated.View
        style={[
          styles.dot,
          { backgroundColor: dotColor, opacity: pulseAnim },
        ]}
      />
      <Animated.Text
        style={[styles.label, { color: dotColor, opacity: pulseAnim }]}
        allowFontScaling={false}
      >
        {prefix}{label}
      </Animated.Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  label: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.medium,
    letterSpacing: 0.3,
  },
});

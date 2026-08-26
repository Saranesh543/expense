import React, { useRef } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  Animated,
  View,
  AccessibilityInfo,
} from 'react-native';
import { colors, typography, radius, spacing } from '../../theme/theme';
import { LocalCategory } from '../../types/database';

interface CategoryChipProps {
  category: LocalCategory;
  selected: boolean;
  onPress: () => void;
}

export const CategoryChip: React.FC<CategoryChipProps> = ({
  category,
  selected,
  onPress,
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const [reduceMotion, setReduceMotion] = React.useState(false);

  React.useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
  }, []);

  const handlePress = () => {
    if (!reduceMotion) {
      Animated.sequence([
        Animated.timing(scaleAnim, { toValue: 0.95, duration: 80, useNativeDriver: false }),
        Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: false }),
      ]).start();
    }
    onPress();
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.7}
        style={[
          styles.chip,
          selected && styles.chipSelected,
        ]}
        accessibilityRole="radio"
        accessibilityLabel={category.name}
        accessibilityState={{ selected }}
        hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
      >
        {/* Gold glow border when selected */}
        {selected && <View style={styles.selectedGlow} pointerEvents="none" />}

        <View style={styles.inner}>
          {category.icon ? (
            <Text style={styles.icon}>{category.icon}</Text>
          ) : null}
          <Text
            style={[styles.label, selected && styles.labelSelected]}
            numberOfLines={1}
          >
            {category.name}
          </Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: radius[12],
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    marginRight: spacing[8],
    marginBottom: spacing[8],
    overflow: 'hidden',
    minWidth: 80,
    minHeight: 44,
  },
  chipSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.accent,
  },
  selectedGlow: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius[12],
    borderWidth: 1,
    borderColor: `${colors.accent}60`,
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[8],
    gap: 6,
  },
  icon: {
    fontSize: 16,
  },
  label: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
    color: colors.secondaryText,
  },
  labelSelected: {
    color: colors.accent,
    fontWeight: typography.weight.semibold,
  },
});

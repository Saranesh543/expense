import React, { useRef, useEffect, useState } from 'react';
import {
  TouchableOpacity,
  StyleSheet,
  Animated,
  View,
  AccessibilityInfo,
} from 'react-native';
import { Text } from './Text';
import { useTheme } from '../../contexts/ThemeContext';
import { radii, spacing, typography } from '../../theme';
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
  const { colors, isDark } = useTheme();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
  }, []);

  const handlePress = () => {
    if (!reduceMotion) {
      Animated.sequence([
        Animated.timing(scaleAnim, { toValue: 0.94, duration: 70, useNativeDriver: false }),
        Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: false, tension: 120, friction: 8 }),
      ]).start();
    }
    onPress();
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.8}
        style={[
          styles.chip,
          {
            backgroundColor: selected
              ? colors.accentSoft
              : isDark
              ? 'rgba(255, 255, 255, 0.05)'
              : colors.surfaceSecondary,
            borderColor: selected ? colors.accent : colors.borderSubtle,
          },
        ]}
        accessibilityRole="radio"
        accessibilityLabel={category.name}
        accessibilityState={{ selected }}
        hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
      >
        <View style={styles.inner}>
          {category.icon ? (
            <Text style={styles.icon}>{category.icon}</Text>
          ) : null}
          <Text
            variant="caption"
            weight={selected ? '700' : '500'}
            color={selected ? colors.accent : colors.secondaryText}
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
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    marginRight: spacing.sm,
    marginBottom: spacing.sm,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    fontSize: 14,
    marginRight: 6,
  },
});

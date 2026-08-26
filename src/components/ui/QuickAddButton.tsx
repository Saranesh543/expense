import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { shadows } from '../../theme/theme';

interface QuickAddButtonProps {
  onPress: () => void;
}

export function QuickAddButton({ onPress }: QuickAddButtonProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: colors.accentStrong }, // Gold accent
          pressed && { opacity: 0.8, transform: [{ scale: 0.96 }] },
          shadows.md, // Subtle elevation
        ]}
      >
        <Ionicons name="add" size={32} color="#000" /> {/* Dark icon */}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    width: 56,
    height: 56,
    borderRadius: 28, // Circular
    alignItems: 'center',
    justifyContent: 'center',
  },
});

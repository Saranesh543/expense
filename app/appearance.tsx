import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../src/components/ui/Text';
import { colors, spacing, radii } from '../src/theme/theme';
import { router } from 'expo-router';
import { useTheme, ThemeMode } from '../src/contexts/ThemeContext';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function AppearanceScreen() {
  const { themeMode, setThemeMode } = useTheme();

  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const options: { label: string, value: ThemeMode, icon: keyof typeof Ionicons.glyphMap }[] = [
    { label: 'System Default', value: 'system', icon: 'phone-portrait-outline' },
    { label: 'Light', value: 'light', icon: 'sunny-outline' },
    { label: 'Dark', value: 'dark', icon: 'moon-outline' },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={handleClose} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={colors.accent} />
        </TouchableOpacity>
        <Text variant="title" style={styles.title}>Appearance</Text>
      </View>

      <View style={styles.content}>
        {options.map((opt) => (
          <TouchableOpacity 
            key={opt.value}
            style={[styles.row, themeMode === opt.value && styles.rowSelected]}
            onPress={() => setThemeMode(opt.value)}
          >
            <View style={styles.rowLeft}>
              <Ionicons name={opt.icon} size={20} color={themeMode === opt.value ? '#000000' : colors.primaryText} style={styles.icon} />
              <Text style={[styles.label, themeMode === opt.value && styles.labelSelected]}>{opt.label}</Text>
            </View>
            {themeMode === opt.value && (
              <Ionicons name="checkmark-circle" size={20} color="#000000" />
            )}
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    marginBottom: spacing.xl,
  },
  backBtn: { marginRight: spacing.lg },
  title: { color: colors.accent, fontSize: 24, fontWeight: 'bold' },
  content: { paddingHorizontal: spacing.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    backgroundColor: 'rgba(21, 21, 21, 0.4)',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    marginBottom: spacing.md,
  },
  rowSelected: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    marginRight: spacing.md,
  },
  label: {
    color: colors.primaryText,
    fontSize: 16,
    fontWeight: '500',
  },
  labelSelected: {
    color: '#000000',
  }
});

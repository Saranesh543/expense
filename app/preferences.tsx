import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { colors, spacing, typography, radii } from '../src/theme/theme';
import { GlassView } from '../src/components/ui/GlassView';

export const PREFS_STORAGE_KEY = '@app_preferences';

export type AppPreferences = {
  firstDayOfWeek: 'monday' | 'sunday';
};

export default function PreferencesScreen() {
  const router = useRouter();
  const [firstDayOfWeek, setFirstDayOfWeek] = useState<'monday' | 'sunday'>('monday');

  useEffect(() => {
    loadPrefs();
  }, []);

  const loadPrefs = async () => {
    try {
      const stored = await AsyncStorage.getItem(PREFS_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as AppPreferences;
        if (parsed.firstDayOfWeek) setFirstDayOfWeek(parsed.firstDayOfWeek);
      }
    } catch (e) {
      console.warn('Failed to load prefs', e);
    }
  };

  const savePrefs = async (newFirstDay: 'monday' | 'sunday') => {
    try {
      setFirstDayOfWeek(newFirstDay);
      await AsyncStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({ firstDayOfWeek: newFirstDay }));
    } catch (e) {
      console.warn('Failed to save prefs', e);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.header}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} style={styles.backBtn} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={colors.accent} />
        </Pressable>
        <Text style={styles.title}>Preferences</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.sectionLabel}>Currency</Text>
        <GlassView radius={radii.lg} style={styles.card}>
          <View style={styles.row}>
            <View>
              <Text style={styles.rowLabel}>Indian Rupee (₹)</Text>
              <Text style={styles.rowSubLabel}>Currently supported currency</Text>
            </View>
            <Ionicons name="checkmark" size={20} color={colors.accent} />
          </View>
        </GlassView>
        <Text style={styles.helperText}>This application currently supports INR. Additional currencies may be supported in the future.</Text>

        <Text style={[styles.sectionLabel, { marginTop: spacing.xl }]}>First day of week</Text>
        <GlassView radius={radii.lg} style={styles.card}>
          <Pressable style={[styles.row, styles.rowDivider]} onPress={() => savePrefs('monday')}>
            <Text style={styles.rowLabel}>Monday</Text>
            {firstDayOfWeek === 'monday' && <Ionicons name="checkmark" size={20} color={colors.accent} />}
          </Pressable>
          <Pressable style={styles.row} onPress={() => savePrefs('sunday')}>
            <Text style={styles.rowLabel}>Sunday</Text>
            {firstDayOfWeek === 'sunday' && <Ionicons name="checkmark" size={20} color={colors.accent} />}
          </Pressable>
        </GlassView>
        <Text style={styles.helperText}>This affects weekly reports and charts.</Text>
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
  backBtn: {
    marginRight: spacing.lg,
  },
  title: {
    color: colors.accent,
    ...typography.display,
    fontSize: 24,
  },
  content: {
    paddingHorizontal: spacing.xl,
  },
  sectionLabel: {
    color: colors.mutedText,
    ...typography.label,
    marginBottom: spacing.sm,
  },
  card: {
    paddingHorizontal: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 56,
    paddingVertical: spacing.sm,
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.glassBorder,
  },
  rowLabel: {
    color: colors.accent,
    ...typography.body,
    fontSize: 16,
  },
  rowSubLabel: {
    color: colors.mutedText,
    fontSize: 12,
    marginTop: 2,
  },
  helperText: {
    color: colors.mutedText,
    ...typography.caption,
    marginTop: spacing.md,
    paddingHorizontal: spacing.sm,
    lineHeight: 18,
  }
});

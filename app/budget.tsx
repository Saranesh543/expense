import React, { useState, useEffect } from 'react';
import { useTheme } from '../src/contexts/ThemeContext';
import { View, Text, StyleSheet, Pressable, TextInput, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSession } from '../src/contexts/SessionContext';
import { SettingsRepository } from '../src/lib/repositories/SettingsRepository';

import { spacing, typography, radii } from '../src/theme/theme';
import { GlassView } from '../src/components/ui/GlassView';

export default function BudgetScreen() {
  const { colors } = useTheme();
  const styles = React.useMemo(() => getStyles(colors), [colors]);
  const router = useRouter();
  const { userId } = useSession();
  
  const [budgetInput, setBudgetInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, [userId]);

  const loadSettings = () => {
    try {
      const repo = new SettingsRepository(userId);
      const settings = repo.getSettings();
      if (settings.monthly_budget !== null) {
        setBudgetInput((settings.monthly_budget / 100).toString());
      }
    } catch (e) {
      console.warn('Failed to load budget settings', e);
    }
  };

  const saveBudget = () => {
    setIsSaving(true);
    try {
      let budgetVal: number | null = null;
      if (budgetInput.trim() !== '') {
        const parsed = parseFloat(budgetInput);
        if (isNaN(parsed) || parsed < 0) {
          Alert.alert('Invalid Amount', 'Please enter a valid budget amount.');
          setIsSaving(false);
          return;
        }
        budgetVal = Math.round(parsed * 100); // Store in paise
      }

      const repo = new SettingsRepository(userId);
      repo.setMonthlyBudget(budgetVal);
      
      (router.canGoBack() ? router.back() : router.replace('/(tabs)'));
    } catch (e) {
      console.error('Failed to save budget', e);
      Alert.alert('Error', 'Failed to save budget settings.');
    } finally {
      setIsSaving(false);
    }
  };

  const removeBudget = () => {
    setBudgetInput('');
    setIsSaving(true);
    try {
      const repo = new SettingsRepository(userId);
      repo.setMonthlyBudget(null);
      (router.canGoBack() ? router.back() : router.replace('/(tabs)'));
    } catch (e) {
      console.error('Failed to remove budget', e);
      Alert.alert('Error', 'Failed to remove budget settings.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} style={styles.backBtn} hitSlop={10}>
            <Ionicons name="arrow-back" size={24} color={colors.accent} />
          </Pressable>
          <Text style={styles.title}>Monthly Budget</Text>
        </View>

        <View style={styles.content}>
          <Text style={styles.sectionLabel}>Budget amount</Text>
          <GlassView radius={radii.lg} style={styles.card}>
            <View style={styles.inputRow}>
              <Text style={styles.currencySymbol}>₹</Text>
              <TextInput
                style={styles.input}
                value={budgetInput}
                onChangeText={setBudgetInput}
                keyboardType="numeric"
                placeholder="0.00"
                placeholderTextColor={colors.mutedText}
                maxLength={10}
              />
            </View>
          </GlassView>
          
          <Text style={styles.helperText}>
            Set a monthly budget to track your spending progress on the home screen.
          </Text>

          <Pressable 
            style={[styles.saveBtn, isSaving && { opacity: 0.7 }]} 
            onPress={saveBudget}
            disabled={isSaving}
          >
            <Text style={styles.saveBtnText}>Save budget</Text>
          </Pressable>

          <Pressable 
            style={[styles.removeBtn, isSaving && { opacity: 0.7 }]} 
            onPress={removeBudget}
            disabled={isSaving}
          >
            <Text style={styles.removeBtnText}>Remove budget</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const getStyles = (colors: any) => StyleSheet.create({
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
    flex: 1,
  },
  sectionLabel: {
    color: colors.mutedText,
    ...typography.label,
    marginBottom: spacing.sm,
  },
  card: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  currencySymbol: {
    color: colors.accent,
    ...typography.display,
    fontSize: 28,
    marginRight: spacing.sm,
  },
  input: {
    flex: 1,
    color: colors.accent,
    ...typography.display,
    fontSize: 28,
    padding: 0,
    margin: 0,
    minHeight: 40,
  },
  helperText: {
    color: colors.mutedText,
    ...typography.caption,
    marginTop: spacing.md,
    paddingHorizontal: spacing.sm,
    lineHeight: 18,
    marginBottom: spacing.xxl,
  },
  saveBtn: {
    backgroundColor: colors.accent,
    paddingVertical: spacing.lg,
    borderRadius: radii.pill,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  saveBtnText: {
    color: colors.background,
    ...typography.label,
    fontWeight: '600',
    fontSize: 16,
  },
  removeBtn: {
    backgroundColor: 'transparent',
    paddingVertical: spacing.md,
    borderRadius: radii.pill,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  removeBtnText: {
    color: colors.danger,
    ...typography.label,
    fontWeight: '500',
    fontSize: 16,
  },
});

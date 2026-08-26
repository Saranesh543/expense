import React, { useState, useEffect } from 'react';
import { useTheme } from '../src/contexts/ThemeContext';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSession } from '../src/contexts/SessionContext';
import { SettingsRepository } from '../src/lib/repositories/SettingsRepository';
import { spacing, radii } from '../src/theme';
import { GlassView } from '../src/components/ui/GlassView';
import { Text } from '../src/components/ui/Text';
import { Button } from '../src/components/ui/Button';
import { AmbientBackground } from '../src/components/ui/AmbientBackground';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BUDGET_STORAGE_KEY = '@app_monthly_budget_v1';

export default function BudgetScreen() {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const { userId } = useSession();

  const [budgetInput, setBudgetInput] = useState('25000');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, [userId]);

  const loadSettings = async () => {
    try {
      const stored = await AsyncStorage.getItem(BUDGET_STORAGE_KEY);
      if (stored) {
        setBudgetInput(stored);
        return;
      }
      if (userId) {
        const repo = new SettingsRepository(userId);
        const settings = repo.getSettings();
        if (settings && settings.monthly_budget !== null) {
          setBudgetInput((settings.monthly_budget / 100).toString());
        }
      }
    } catch (e) {
      console.warn('Failed to load budget settings', e);
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/settings');
    }
  };

  const saveBudget = async () => {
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
        budgetVal = Math.round(parsed * 100);
        await AsyncStorage.setItem(BUDGET_STORAGE_KEY, parsed.toString());
      } else {
        await AsyncStorage.removeItem(BUDGET_STORAGE_KEY);
      }

      if (userId) {
        const repo = new SettingsRepository(userId);
        repo.setMonthlyBudget(budgetVal);
      }

      handleBack();
    } catch (e) {
      console.error('Failed to save budget', e);
      Alert.alert('Error', 'Failed to save budget settings.');
    } finally {
      setIsSaving(false);
    }
  };

  const quickPresets = ['15000', '25000', '40000', '50000', '75000', '100000'];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AmbientBackground />
      <SafeAreaView style={styles.safe} edges={['top']}>
        <Stack.Screen options={{ headerShown: false }} />
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={handleBack}
              style={[styles.backBtn, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : colors.surfaceSecondary }]}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Ionicons name="arrow-back" size={20} color={colors.primaryText} />
            </TouchableOpacity>
            <View>
              <Text variant="h2" color={colors.primaryText}>
                Monthly Budget
              </Text>
              <Text variant="caption" color={colors.secondaryText}>
                Set spending target for the dashboard progress
              </Text>
            </View>
          </View>

          <View style={styles.content}>
            <Text variant="label" color={colors.secondaryText} style={styles.sectionLabel}>
              BUDGET TARGET (₹)
            </Text>

            <GlassView style={styles.card} borderRadius={radii.xl} elevation={2}>
              <View style={styles.inputRow}>
                <Text variant="heroAmount" color={colors.accent} style={{ marginRight: 8 }}>
                  ₹
                </Text>
                <TextInput
                  style={[styles.input, { color: colors.primaryText }]}
                  value={budgetInput}
                  onChangeText={setBudgetInput}
                  placeholder="0"
                  placeholderTextColor={colors.mutedText}
                  keyboardType="numeric"
                  autoFocus
                />
              </View>
            </GlassView>

            {/* Quick Presets */}
            <Text variant="label" color={colors.secondaryText} style={styles.presetsLabel}>
              QUICK TARGETS
            </Text>
            <View style={styles.presetGrid}>
              {quickPresets.map(preset => {
                const isSelected = budgetInput === preset;
                return (
                  <TouchableOpacity
                    key={preset}
                    style={[
                      styles.presetChip,
                      {
                        backgroundColor: isSelected ? colors.accentSoft : colors.surface,
                        borderColor: isSelected ? colors.accent : colors.borderSubtle,
                      },
                    ]}
                    onPress={() => setBudgetInput(preset)}
                    activeOpacity={0.8}
                  >
                    <Text
                      variant="caption"
                      weight={isSelected ? '700' : '500'}
                      color={isSelected ? colors.accent : colors.secondaryText}
                    >
                      ₹{parseInt(preset, 10).toLocaleString('en-IN')}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.actions}>
              <Button
                variant="primary"
                size="large"
                onPress={saveBudget}
                isLoading={isSaving}
              >
                Save Budget
              </Button>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safe: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  content: {
    paddingHorizontal: spacing.lg,
    flex: 1,
  },
  sectionLabel: {
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  card: {
    padding: spacing.xl,
    marginBottom: spacing.xl,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    fontSize: 40,
    fontWeight: '700',
  },
  presetsLabel: {
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.xxl,
  },
  presetChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  actions: {
    marginTop: 'auto',
    marginBottom: spacing.xxl,
  },
});

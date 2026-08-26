import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Modal,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Stack, useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';

import { useTheme } from '../src/contexts/ThemeContext';
import { useSession } from '../src/contexts/SessionContext';
import { RecurringExpenseRepository } from '../src/lib/repositories/RecurringExpenseRepository';
import { CategoryRepository } from '../src/lib/repositories/CategoryRepository';
import { LocalCategory } from '../src/types/database';
import { parseInputToPaise } from '../src/lib/utils/money';

import { spacing, radii, shadows } from '../src/theme';
import { GlassView } from '../src/components/ui/GlassView';
import { Text } from '../src/components/ui/Text';
import { AmbientBackground } from '../src/components/ui/AmbientBackground';

type Frequency = 'daily' | 'weekly' | 'monthly' | 'yearly';
const FREQUENCIES: { label: string; value: Frequency }[] = [
  { label: 'Daily', value: 'daily' },
  { label: 'Weekly', value: 'weekly' },
  { label: 'Monthly', value: 'monthly' },
  { label: 'Yearly', value: 'yearly' },
];

export default function ManageRecurringScreen() {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useSession();

  const isEditing = !!id;

  const [amountText, setAmountText] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [frequency, setFrequency] = useState<Frequency>('monthly');
  const [startDate, setStartDate] = useState(new Date());
  const [note, setNote] = useState('');

  const [categories, setCategories] = useState<LocalCategory[]>([]);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(() => {
    if (!userId) return;
    const catRepo = new CategoryRepository(userId);
    const allCats = [...catRepo.listSystemCategories(), ...catRepo.listUserCategories()];
    setCategories(allCats);
    if (!selectedCategoryId && allCats.length > 0) setSelectedCategoryId(allCats[0].id);

    if (isEditing && id) {
      const repo = new RecurringExpenseRepository(userId);
      const expense = repo.getRecurringExpense(id);
      if (expense) {
        setAmountText((expense.amount / 100).toString());
        setSelectedCategoryId(expense.category_id);
        setFrequency(expense.frequency);
        setStartDate(new Date(expense.start_date));
        setNote(expense.note || '');
      }
    }
  }, [id, userId, isEditing, selectedCategoryId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = () => {
    if (!selectedCategoryId) return Alert.alert('Error', 'Please select a category');

    let amountPaise = 0;
    try {
      amountPaise = parseInputToPaise(amountText);
      if (amountPaise <= 0) throw new Error();
    } catch {
      return Alert.alert('Error', 'Please enter a valid amount');
    }

    setSaving(true);
    try {
      if (!userId) return;
      const repo = new RecurringExpenseRepository(userId);

      if (isEditing && id) {
        repo.updateRecurringExpense(id, {
          amount: amountPaise,
          currency: 'INR',
          category_id: selectedCategoryId,
          frequency,
          start_date: startDate.toISOString(),
          note: note.trim() || null,
        });
      } else {
        repo.createRecurringExpense({
          amount: amountPaise,
          currency: 'INR',
          category_id: selectedCategoryId,
          frequency,
          start_date: startDate.toISOString(),
          next_occurrence: startDate.toISOString(),
          note: note.trim() || null,
        });
      }

      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/(tabs)/settings');
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to save recurring expense');
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (!id || !userId) return;
    Alert.alert(
      'Delete Recurring Expense',
      'Are you sure you want to delete this subscription? It will cease tracking future renewal dates.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            try {
              const repo = new RecurringExpenseRepository(userId);
              repo.deleteRecurringExpense(id);
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace('/(tabs)/settings');
              }
            } catch (e) {
              Alert.alert('Error', 'Failed to delete');
            }
          },
        },
      ]
    );
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/settings');
    }
  };

  const selectedCategory = categories.find(c => c.id === selectedCategoryId);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AmbientBackground />
      <SafeAreaView style={styles.safe} edges={['top']}>
        <Stack.Screen options={{ headerShown: false }} />
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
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
                {isEditing ? 'Edit Subscription' : 'New Subscription'}
              </Text>
              <Text variant="caption" color={colors.secondaryText}>
                Set recurring expense cadence & details
              </Text>
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {/* Amount input */}
            <Text variant="label" color={colors.secondaryText} style={styles.sectionLabel}>
              RECURRING AMOUNT
            </Text>
            <View style={[styles.amountRow, { borderBottomColor: colors.borderSubtle }]}>
              <Text variant="heroAmount" color={colors.accent} style={{ marginRight: 6 }}>
                ₹
              </Text>
              <TextInput
                value={amountText}
                onChangeText={setAmountText}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={colors.mutedText}
                style={[styles.amountInput, { color: colors.primaryText }]}
                returnKeyType="done"
              />
            </View>

            {/* Frequency Selection */}
            <Text variant="label" color={colors.secondaryText} style={styles.sectionLabel}>
              RENEWAL FREQUENCY
            </Text>
            <View style={styles.frequencyRow}>
              {FREQUENCIES.map(freq => {
                const isSelected = frequency === freq.value;
                return (
                  <TouchableOpacity
                    key={freq.value}
                    style={[
                      styles.freqBtn,
                      {
                        backgroundColor: isSelected
                          ? colors.accent
                          : isDark
                          ? 'rgba(255, 255, 255, 0.05)'
                          : colors.surfaceSecondary,
                        borderColor: isSelected ? colors.accent : colors.borderSubtle,
                      },
                    ]}
                    onPress={() => setFrequency(freq.value)}
                    activeOpacity={0.8}
                  >
                    <Text
                      variant="caption"
                      weight={isSelected ? '700' : '500'}
                      color={isSelected ? colors.textOnAccent : colors.secondaryText}
                    >
                      {freq.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Category Selector */}
            <Text variant="label" color={colors.secondaryText} style={styles.sectionLabel}>
              CATEGORY
            </Text>
            <TouchableOpacity
              style={[
                styles.selectorBtn,
                { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
              ]}
              onPress={() => setShowCategoryPicker(true)}
              activeOpacity={0.7}
            >
              <View style={styles.selectorLeft}>
                <View style={[styles.iconBox, { backgroundColor: colors.accentSoft }]}>
                  <Text style={{ fontSize: 18 }}>{selectedCategory?.icon || '📁'}</Text>
                </View>
                <Text variant="body" weight="600" color={colors.primaryText}>
                  {selectedCategory?.name || 'Select Category'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.mutedText} />
            </TouchableOpacity>

            {/* Start Date */}
            <Text variant="label" color={colors.secondaryText} style={styles.sectionLabel}>
              START / NEXT DUE DATE
            </Text>
            <TouchableOpacity
              style={[
                styles.selectorBtn,
                { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
              ]}
              onPress={() => setShowDatePicker(true)}
              activeOpacity={0.7}
            >
              <View style={styles.selectorLeft}>
                <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : colors.surfaceSecondary }]}>
                  <Ionicons name="calendar-outline" size={18} color={colors.accent} />
                </View>
                <Text variant="body" weight="600" color={colors.primaryText}>
                  {startDate.toDateString() === new Date().toDateString()
                    ? 'Today'
                    : startDate.toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                </Text>
              </View>
              <Ionicons name="calendar" size={18} color={colors.mutedText} />
            </TouchableOpacity>

            {showDatePicker && (
              <DateTimePicker
                value={startDate}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={(event, date) => {
                  setShowDatePicker(Platform.OS === 'ios');
                  if (date) setStartDate(date);
                }}
              />
            )}

            {/* Note */}
            <Text variant="label" color={colors.secondaryText} style={styles.sectionLabel}>
              DESCRIPTION / NOTE
            </Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="e.g. Netflix Premium Family Plan"
              placeholderTextColor={colors.mutedText}
              style={[
                styles.noteInput,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.borderSubtle,
                  color: colors.primaryText,
                },
              ]}
              maxLength={100}
            />

            {/* Actions */}
            <TouchableOpacity
              style={[
                styles.saveBtn,
                {
                  backgroundColor: colors.accent,
                  shadowColor: colors.accent,
                  opacity: saving ? 0.7 : 1,
                },
                shadows.glow(colors.accentGlow),
              ]}
              onPress={handleSave}
              disabled={saving}
              activeOpacity={0.88}
            >
              {saving ? (
                <ActivityIndicator color={colors.textOnAccent} />
              ) : (
                <Text variant="body" weight="700" color={colors.textOnAccent}>
                  {isEditing ? 'Save Changes' : 'Create Subscription'}
                </Text>
              )}
            </TouchableOpacity>

            {isEditing && (
              <TouchableOpacity
                style={[
                  styles.deleteBtn,
                  {
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    borderColor: 'rgba(239, 68, 68, 0.3)',
                  },
                ]}
                onPress={handleDelete}
                activeOpacity={0.8}
              >
                <Ionicons name="trash-outline" size={18} color={colors.danger} style={{ marginRight: 6 }} />
                <Text variant="body" weight="600" color={colors.danger}>
                  Cancel Subscription
                </Text>
              </TouchableOpacity>
            )}

            <View style={{ height: 60 }} />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* Category picker modal */}
      <Modal visible={showCategoryPicker} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <GlassView
            style={[
              styles.modalSheet,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.borderSubtle,
              },
            ]}
            borderRadius={radii.xxl}
            elevation={3}
          >
            <View style={styles.modalHeader}>
              <Text variant="h2" color={colors.primaryText}>
                Select Category
              </Text>
              <TouchableOpacity onPress={() => setShowCategoryPicker(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={colors.mutedText} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {categories.map(cat => (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.modalCatRow,
                    {
                      backgroundColor:
                        selectedCategoryId === cat.id ? colors.accentSoft : 'transparent',
                    },
                  ]}
                  onPress={() => {
                    setSelectedCategoryId(cat.id);
                    setShowCategoryPicker(false);
                  }}
                >
                  <Text style={{ fontSize: 20, marginRight: spacing.md }}>{cat.icon || '📁'}</Text>
                  <Text
                    variant="body"
                    weight={selectedCategoryId === cat.id ? '700' : '500'}
                    color={selectedCategoryId === cat.id ? colors.accent : colors.primaryText}
                  >
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </GlassView>
        </View>
      </Modal>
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
    marginBottom: spacing.lg,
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
    paddingBottom: 60,
  },
  sectionLabel: {
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: spacing.xs,
    marginTop: spacing.md,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    paddingBottom: spacing.xs,
    marginBottom: spacing.sm,
  },
  amountInput: {
    fontSize: 42,
    fontWeight: '700',
    flex: 1,
  },
  frequencyRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  freqBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  selectorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  selectorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  noteInput: {
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 15,
    marginBottom: spacing.xl,
  },
  saveBtn: {
    height: 52,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  deleteBtn: {
    flexDirection: 'row',
    height: 50,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
    borderWidth: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '60%',
    padding: spacing.lg,
    borderTopLeftRadius: radii.xxl,
    borderTopRightRadius: radii.xxl,
    borderWidth: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalCatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radii.md,
    marginBottom: 4,
  },
});

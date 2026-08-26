import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, KeyboardAvoidingView, Platform, Modal, Alert, ActivityIndicator } from 'react-native';
import { Stack, useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';

import { useTheme } from '../src/contexts/ThemeContext';
import { useSession } from '../src/contexts/SessionContext';
import { RecurringExpenseRepository } from '../src/lib/repositories/RecurringExpenseRepository';
import { CategoryRepository } from '../src/lib/repositories/CategoryRepository';
import { LocalCategory } from '../src/types/database';
import { parseInputToPaise, formatPaiseToRupees } from '../src/lib/utils/money';

import { spacing, typography, radii } from '../src/theme/theme';
import { GlassView } from '../src/components/ui/GlassView';

type Frequency = 'daily' | 'weekly' | 'monthly' | 'yearly';
const FREQUENCIES: { label: string; value: Frequency }[] = [
  { label: 'Daily', value: 'daily' },
  { label: 'Weekly', value: 'weekly' },
  { label: 'Monthly', value: 'monthly' },
  { label: 'Yearly', value: 'yearly' },
];

export default function ManageRecurringScreen() {
  const { colors } = useTheme();
  const styles = React.useMemo(() => getStyles(colors), [colors]);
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

  useEffect(() => {
    loadData();
  }, [id, userId]);

  const loadData = useCallback(() => {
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
  }, [id, userId, isEditing]);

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
      const repo = new RecurringExpenseRepository(userId);
      
      if (isEditing && id) {
        // Find existing to know if we need to adjust next_occurrence based on start_date
        const existing = repo.getRecurringExpense(id);
        let nextOccurrence = existing?.next_occurrence || startDate.toISOString();
        
        // If start date changed and is in the future relative to old next_occurrence, reset it.
        // For simplicity, just update the rule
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
      
      (router.canGoBack() ? router.back() : router.replace('/(tabs)'));
    } catch (e) {
      Alert.alert('Error', 'Failed to save recurring expense');
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (!id) return;
    Alert.alert(
      'Delete Recurring Expense',
      'Are you sure you want to delete this? It will stop generating future expenses.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: () => {
            try {
              const repo = new RecurringExpenseRepository(userId);
              repo.deleteRecurringExpense(id);
              (router.canGoBack() ? router.back() : router.replace('/(tabs)'));
            } catch (e) {
              Alert.alert('Error', 'Failed to delete');
            }
          }
        }
      ]
    );
  };

  const selectedCategory = categories.find(c => c.id === selectedCategoryId);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} style={styles.backBtn} hitSlop={10}>
            <Ionicons name="arrow-back" size={24} color={colors.accent} />
          </Pressable>
          <Text style={styles.title}>{isEditing ? 'Edit Recurring' : 'New Recurring'}</Text>
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.amountLabel}>Amount</Text>
          <View style={styles.amountRow}>
            <Text style={styles.currencySign}>₹</Text>
            <TextInput
              value={amountText}
              onChangeText={setAmountText}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={colors.mutedText}
              style={styles.amountInput}
              returnKeyType="done"
            />
          </View>

          <Text style={styles.sectionLabel}>Frequency</Text>
          <View style={styles.frequencyRow}>
            {FREQUENCIES.map(freq => (
              <Pressable
                key={freq.value}
                style={[styles.freqBtn, frequency === freq.value && styles.freqBtnActive]}
                onPress={() => setFrequency(freq.value)}
              >
                <Text style={[styles.freqBtnText, frequency === freq.value && styles.freqBtnTextActive]}>
                  {freq.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.sectionLabel}>Category</Text>
          <Pressable style={styles.selectorBtn} onPress={() => setShowCategoryPicker(true)}>
            <View style={styles.selectorIconContainer}>
              <Text style={styles.selectorIconText}>{selectedCategory?.icon || '📁'}</Text>
            </View>
            <Text style={styles.selectorText}>{selectedCategory?.name || 'Select Category'}</Text>
            <Ionicons name="chevron-forward" size={20} color={colors.mutedText} />
          </Pressable>

          <Text style={styles.sectionLabel}>Start Date</Text>
          <Pressable style={styles.selectorBtn} onPress={() => setShowDatePicker(true)}>
            <View style={styles.selectorIconContainer}>
              <Text style={styles.selectorIconText}>📅</Text>
            </View>
            <Text style={styles.selectorText}>
              {startDate.toDateString() === new Date().toDateString() ? 'Today' : startDate.toLocaleDateString()}
            </Text>
            <Ionicons name="chevron-forward" size={20} color={colors.mutedText} />
          </Pressable>

          {showDatePicker && (
            <DateTimePicker
              value={startDate}
              mode="date"
              display="default"
              onChange={(event, date) => {
                if (Platform.OS !== 'ios') setShowDatePicker(false);
                if (date) setStartDate(date);
              }}
            />
          )}

          <Text style={styles.sectionLabel}>Note (optional)</Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="e.g. Rent for apartment"
            placeholderTextColor={colors.mutedText}
            style={styles.noteInput}
            multiline
            maxLength={140}
          />

          <Pressable
            onPress={handleSave}
            disabled={saving}
            style={({ pressed }) => [
              styles.saveBtn,
              pressed && { opacity: 0.85 },
              saving && { opacity: 0.6 },
            ]}
          >
            {saving ? <ActivityIndicator color="#1A1509" /> : <Text style={styles.saveBtnText}>Save</Text>}
          </Pressable>

          {isEditing && (
            <Pressable onPress={handleDelete} style={styles.deleteBtn}>
              <Text style={styles.deleteBtnText}>Delete Recurring Expense</Text>
            </Pressable>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Category Picker Modal */}
      <Modal visible={showCategoryPicker} animationType="slide" transparent onRequestClose={() => setShowCategoryPicker(false)}>
        <Pressable style={styles.scrim} onPress={() => setShowCategoryPicker(false)} />
        <View style={styles.sheetWrap} pointerEvents="box-none">
          <GlassView variant="strong" radius={radii.xl} intensity={100} style={styles.sheet}>
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>Select Category</Text>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
              {categories.map(c => (
                <Pressable
                  key={c.id}
                  style={[styles.categoryRow, c.id === selectedCategoryId && { backgroundColor: 'rgba(255,255,255,0.1)' }]}
                  onPress={() => {
                    setSelectedCategoryId(c.id);
                    setShowCategoryPicker(false);
                  }}
                >
                  <View style={{ width: 44, alignItems: 'center' }}>
                    <Text style={{ fontSize: 26 }}>{c.icon || '📁'}</Text>
                  </View>
                  <Text style={{ color: colors.accent, fontSize: 16, flex: 1 }}>{c.name}</Text>
                  {c.id === selectedCategoryId && <Ionicons name="checkmark" size={20} color={colors.accent} />}
                </Pressable>
              ))}
            </ScrollView>
          </GlassView>
        </View>
      </Modal>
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
    marginBottom: spacing.md,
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
    paddingBottom: spacing.xxxl * 2,
  },
  amountLabel: {
    color: colors.mutedText,
    ...typography.label,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  currencySign: {
    color: colors.accent,
    fontSize: 44,
    fontWeight: '600',
    marginRight: spacing.sm,
  },
  amountInput: {
    color: colors.accent,
    fontSize: 56,
    fontWeight: '700',
    letterSpacing: -1,
    padding: 0,
    minWidth: 100,
  },
  sectionLabel: {
    color: colors.mutedText,
    ...typography.label,
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  frequencyRow: {
    flexDirection: 'row',
    backgroundColor: colors.glassFill,
    borderRadius: radii.md,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    marginBottom: spacing.sm,
  },
  freqBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: radii.sm - 2,
  },
  freqBtnActive: {
    backgroundColor: colors.glassBorder,
  },
  freqBtnText: {
    color: colors.mutedText,
    ...typography.label,
  },
  freqBtnTextActive: {
    color: colors.accent,
  },
  selectorBtn: {
    backgroundColor: colors.glassFill,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectorIconContainer: {
    width: 32,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  selectorIconText: {
    fontSize: 24,
  },
  selectorText: {
    color: colors.accent,
    ...typography.body,
    flex: 1,
  },
  noteInput: {
    color: colors.accent,
    ...typography.body,
    backgroundColor: colors.glassFill,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  saveBtn: {
    backgroundColor: colors.accent,
    borderRadius: radii.lg,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xl,
  },
  saveBtnText: {
    color: '#1A1509',
    fontSize: 16,
    fontWeight: '600',
  },
  deleteBtn: {
    marginTop: spacing.lg,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  deleteBtnText: {
    color: colors.danger,
    ...typography.label,
    fontSize: 16,
  },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheetWrap: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface || '#121212',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.glassBorder,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  sheetTitle: {
    color: colors.accent,
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.md,
  },
});

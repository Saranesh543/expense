import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Animated,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { GlassView } from './GlassView';
import { CategoryChip } from './CategoryChip';
import { colors, spacing, typography, radii, motion } from '../../../src/theme/theme';

import { parseInputToPaise } from '../../lib/utils/money';
import { CategoryRepository } from '../../lib/repositories/CategoryRepository';
import { ExpenseRepository } from '../../lib/repositories/ExpenseRepository';
import { useSession } from '../../contexts/SessionContext';

type Category = { id: string; name: string; icon?: string };

type Props = {
  visible: boolean;
  expenseId: string | null;
  onClose: () => void;
  onSaved: () => void;
  onDeleted: () => void;
};

export function ExpenseDetailsSheet({ visible, expenseId, onClose, onSaved, onDeleted }: Props) {
  const [amountText, setAmountText] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [note, setNote] = useState('');
  
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { userId } = useSession();

  const amountInputRef = useRef<TextInput>(null);
  const translateY = useRef(new Animated.Value(400)).current;

  useEffect(() => {
    if (visible && expenseId) {
      const catRepo = new CategoryRepository(userId);
      const systemCats = catRepo.listSystemCategories();
      const userCats = catRepo.listUserCategories();
      const cats = [...systemCats, ...userCats].map(c => ({ id: c.id, name: c.name, icon: c.icon || undefined }));
      setCategories(cats);

      const expRepo = new ExpenseRepository(userId);
      const expense = expRepo.getById(expenseId);
      
      if (expense) {
        setAmountText((expense.amount / 100).toString());
        setSelectedCategoryId(expense.category_id);
        setDate(new Date(expense.transaction_date));
        setNote(expense.note || '');
        setIsEditing(false);
      }

      Animated.timing(translateY, {
        toValue: 0,
        duration: motion.base,
        useNativeDriver: false,
      }).start();
    } else {
      translateY.setValue(400);
      setIsEditing(false);
      setError(null);
    }
  }, [visible, expenseId, userId, translateY]);

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const handleSave = useCallback(async () => {
    if (!expenseId) return;
    setError(null);

    if (!selectedCategoryId) {
      setError('Choose a category');
      return;
    }

    let amountPaise = 0;
    try {
      amountPaise = parseInputToPaise(amountText);
      if (amountPaise <= 0) {
        setError('Enter a valid amount');
        return;
      }
    } catch (e) {
      setError('Enter a valid amount');
      return;
    }

    setSaving(true);
    try {
      const expRepo = new ExpenseRepository(userId);
      expRepo.update(expenseId, {
        amount: amountPaise,
        category_id: selectedCategoryId,
        note: note.trim() || undefined,
        transaction_date: date.toISOString(),
      });

      setIsEditing(false);
      onSaved();
    } catch (e) {
      setError('Could not update expense.');
    } finally {
      setSaving(false);
    }
  }, [expenseId, amountText, selectedCategoryId, note, date, onSaved, userId]);

  const handleDelete = useCallback(() => {
    if (!expenseId) return;
    Alert.alert(
      "Delete Expense",
      "Are you sure you want to delete this expense?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: () => {
            try {
              const expRepo = new ExpenseRepository(userId);
              expRepo.archive(expenseId);
              onDeleted();
              onClose();
            } catch (e) {
              setError('Could not delete expense.');
            }
          }
        }
      ]
    );
  }, [expenseId, onDeleted, onClose, userId]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <Pressable style={styles.scrim} onPress={handleClose} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.sheetWrap}
        pointerEvents="box-none"
      >
        <Animated.View style={{ transform: [{ translateY }] }}>
          <GlassView variant="strong" radius={radii.xl} intensity={40} style={styles.sheet}>
            <View style={styles.handle} />

            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <View style={styles.headerRow}>
                <Text style={styles.amountLabel}>Amount</Text>
                {!isEditing && (
                  <Pressable onPress={() => { setIsEditing(true); setTimeout(() => amountInputRef.current?.focus(), 100); }}>
                    <Text style={styles.editLabel}>Edit</Text>
                  </Pressable>
                )}
              </View>

              <View style={styles.amountRow}>
                <Text style={styles.currencySign}>₹</Text>
                <TextInput
                  ref={amountInputRef}
                  value={amountText}
                  onChangeText={setAmountText}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor={colors.mutedText}
                  style={styles.amountInput}
                  returnKeyType="done"
                  editable={isEditing}
                />
              </View>

              <Text style={styles.sectionLabel}>Category</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipsRow}
              >
                {categories.map((c) => (
                  <CategoryChip
                    key={c.id}
                    id={c.id}
                    name={c.name}
                    icon={c.icon}
                    selected={c.id === selectedCategoryId}
                    onPress={isEditing ? setSelectedCategoryId : undefined}
                  />
                ))}
              </ScrollView>

              <Text style={styles.sectionLabel}>Date</Text>
              <Pressable 
                style={[styles.dateChip, !isEditing && styles.dateChipDisabled]} 
                onPress={() => isEditing && setShowDatePicker(true)}
              >
                <Text style={styles.dateChipText}>
                  {date.toDateString() === new Date().toDateString()
                    ? 'Today'
                    : date.toLocaleDateString()}
                </Text>
              </Pressable>
              
              {showDatePicker && isEditing && (
                <DateTimePicker
                  value={date}
                  mode="date"
                  display="default"
                  maximumDate={new Date()}
                  onChange={(event, selectedDate) => {
                    setShowDatePicker(Platform.OS === 'ios');
                    if (selectedDate) setDate(selectedDate);
                  }}
                />
              )}

              <Text style={styles.sectionLabel}>Note</Text>
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder={isEditing ? "e.g. Lunch with team" : "No note"}
                placeholderTextColor={colors.mutedText}
                style={[styles.noteInput, !isEditing && styles.noteInputDisabled]}
                maxLength={140}
                editable={isEditing}
              />

              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              {isEditing ? (
                <View style={styles.actionsRow}>
                  <Pressable
                    onPress={() => setIsEditing(false)}
                    style={styles.cancelButton}
                  >
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    onPress={handleSave}
                    disabled={saving}
                    style={({ pressed }) => [
                      styles.saveButton,
                      pressed && { opacity: 0.85 },
                      saving && { opacity: 0.6 },
                    ]}
                  >
                    {saving ? (
                      <ActivityIndicator color="#1A1509" />
                    ) : (
                      <Text style={styles.saveButtonText}>Save changes</Text>
                    )}
                  </Pressable>
                </View>
              ) : (
                <Pressable
                  onPress={handleDelete}
                  style={({ pressed }) => [
                    styles.deleteButton,
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <Text style={styles.deleteButtonText}>Delete expense</Text>
                </Pressable>
              )}
            </ScrollView>
          </GlassView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheetWrap: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
    maxHeight: '85%',
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.glassBorder,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  amountLabel: {
    color: colors.mutedText,
    ...typography.label,
  },
  editLabel: {
    color: colors.accent,
    ...typography.label,
    fontWeight: '600',
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: spacing.xl,
  },
  currencySign: {
    color: colors.accent,
    fontSize: 32,
    fontWeight: '600',
    marginRight: spacing.xs,
  },
  amountInput: {
    color: colors.accent,
    fontSize: 44,
    fontWeight: '700',
    letterSpacing: -1,
    flex: 1,
    padding: 0,
  },
  sectionLabel: {
    color: colors.mutedText,
    ...typography.label,
    marginBottom: spacing.sm,
    marginTop: spacing.lg,
  },
  chipsRow: {
    paddingRight: spacing.xl,
  },
  dateChip: {
    alignSelf: 'flex-start',
    backgroundColor: colors.glassFill,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    borderRadius: radii.pill,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    minHeight: 44,
    justifyContent: 'center',
  },
  dateChipDisabled: {
    opacity: 0.8,
  },
  dateChipText: {
    color: colors.accent,
    ...typography.label,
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
    minHeight: 44,
  },
  noteInputDisabled: {
    opacity: 0.8,
  },
  errorText: {
    color: colors.danger,
    ...typography.caption,
    marginTop: spacing.md,
  },
  actionsRow: {
    flexDirection: 'row',
    marginTop: spacing.xl,
    gap: spacing.md,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: radii.lg,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    color: colors.accent,
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    backgroundColor: colors.accent,
    borderRadius: radii.lg,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    color: '#1A1509',
    fontSize: 16,
    fontWeight: '600',
  },
  deleteButton: {
    backgroundColor: 'rgba(255,59,48,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,59,48,0.3)',
    borderRadius: radii.lg,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xl,
  },
  deleteButtonText: {
    color: '#ff453a',
    fontSize: 16,
    fontWeight: '600',
  },
});

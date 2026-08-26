import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Modal,
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { GlassView } from './GlassView';
import { CategoryChip } from './CategoryChip';
import { Text } from './Text';
import { spacing, radii, motion } from '../../theme';
import { parseInputToPaise } from '../../lib/utils/money';
import { CategoryRepository } from '../../lib/repositories/CategoryRepository';
import { ExpenseRepository } from '../../lib/repositories/ExpenseRepository';
import { useSession } from '../../contexts/SessionContext';
import { useTheme } from '../../contexts/ThemeContext';
import { Ionicons } from '@expo/vector-icons';

type Category = { id: string; name: string; icon?: string };

type Props = {
  expenseId: string | null;
  onClose: () => void;
};

export function ExpenseDetailsSheet({ expenseId, onClose }: Props) {
  const { colors, isDark } = useTheme();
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

  const visible = Boolean(expenseId);

  useEffect(() => {
    if (visible && expenseId && userId) {
      const catRepo = new CategoryRepository(userId);
      const systemCats = catRepo.listSystemCategories();
      const userCats = catRepo.listUserCategories();
      const cats = [...systemCats, ...userCats].map(c => ({
        id: c.id,
        name: c.name,
        icon: c.icon || undefined,
      }));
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
        useNativeDriver: true,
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
    if (!expenseId || !userId) return;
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
      onClose();
    } catch (e) {
      setError('Could not update expense.');
    } finally {
      setSaving(false);
    }
  }, [expenseId, amountText, selectedCategoryId, note, date, onClose, userId]);

  const executeDelete = useCallback(() => {
    if (!expenseId || !userId) return;
    try {
      const expRepo = new ExpenseRepository(userId);
      expRepo.archive(expenseId);
      onClose();
    } catch (e) {
      setError('Could not delete expense.');
    }
  }, [expenseId, onClose, userId]);

  const handleDelete = useCallback(() => {
    if (!expenseId || !userId) return;
    if (Platform.OS === 'web') {
      executeDelete();
      return;
    }
    Alert.alert('Delete Expense', 'Are you sure you want to delete this expense?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: executeDelete,
      },
    ]);
  }, [expenseId, executeDelete, userId]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <TouchableOpacity style={styles.scrim} activeOpacity={1} onPress={handleClose} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.sheetWrap}
        pointerEvents="box-none"
      >
        <Animated.View style={{ transform: [{ translateY }] }}>
          <GlassView
            style={[
              styles.sheet,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.borderSubtle,
              },
            ]}
            borderRadius={radii.xxl}
            elevation={3}
          >
            <View style={[styles.handle, { backgroundColor: colors.borderSubtle }]} />

            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <View style={styles.headerRow}>
                <Text variant="h2" color={colors.primaryText}>
                  Transaction Details
                </Text>
                {!isEditing ? (
                  <TouchableOpacity
                    onPress={() => {
                      setIsEditing(true);
                      setTimeout(() => amountInputRef.current?.focus(), 100);
                    }}
                    style={[styles.editBtn, { backgroundColor: colors.accentSoft }]}
                  >
                    <Ionicons name="pencil" size={14} color={colors.accent} style={{ marginRight: 4 }} />
                    <Text variant="caption" weight="700" color={colors.accent}>
                      Edit
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>

              {/* Amount Display / Edit */}
              <View style={[styles.amountRow, { borderBottomColor: colors.borderSubtle }]}>
                <Text variant="heroAmount" color={colors.accent} style={{ marginRight: 6 }}>
                  ₹
                </Text>
                <TextInput
                  ref={amountInputRef}
                  value={amountText}
                  onChangeText={setAmountText}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor={colors.mutedText}
                  style={[styles.amountInput, { color: colors.primaryText }]}
                  returnKeyType="done"
                  editable={isEditing}
                />
              </View>

              {/* Category Chips */}
              <Text variant="label" color={colors.secondaryText} style={styles.sectionLabel}>
                CATEGORY
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipsRow}
              >
                {categories.map(c => (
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

              {/* Date Selector */}
              <Text variant="label" color={colors.secondaryText} style={styles.sectionLabel}>
                TRANSACTION DATE
              </Text>
              <TouchableOpacity
                style={[
                  styles.dateChip,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.borderSubtle,
                  },
                  !isEditing && styles.dateChipDisabled,
                ]}
                onPress={() => isEditing && setShowDatePicker(true)}
                disabled={!isEditing}
              >
                <Ionicons name="calendar-outline" size={16} color={colors.accent} style={{ marginRight: 8 }} />
                <Text variant="bodySmall" weight="600" color={colors.primaryText}>
                  {date.toDateString() === new Date().toDateString()
                    ? 'Today'
                    : date.toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                </Text>
              </TouchableOpacity>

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

              {/* Note */}
              <Text variant="label" color={colors.secondaryText} style={styles.sectionLabel}>
                NOTE / MERCHANT
              </Text>
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder={isEditing ? 'e.g. Lunch with team' : 'No note added'}
                placeholderTextColor={colors.mutedText}
                style={[
                  styles.noteInput,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.borderSubtle,
                    color: colors.primaryText,
                  },
                  !isEditing && styles.noteInputDisabled,
                ]}
                maxLength={140}
                editable={isEditing}
              />

              {error ? (
                <Text variant="caption" color={colors.danger} style={{ marginTop: spacing.sm }}>
                  {error}
                </Text>
              ) : null}

              {isEditing ? (
                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    onPress={() => setIsEditing(false)}
                    style={[
                      styles.cancelButton,
                      {
                        backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.surfaceSecondary,
                        borderColor: colors.borderSubtle,
                      },
                    ]}
                    activeOpacity={0.8}
                  >
                    <Text variant="body" weight="600" color={colors.secondaryText}>
                      Cancel
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={handleSave}
                    disabled={saving}
                    style={[
                      styles.saveButton,
                      {
                        backgroundColor: colors.accent,
                        opacity: saving ? 0.7 : 1,
                      },
                    ]}
                    activeOpacity={0.8}
                  >
                    {saving ? (
                      <ActivityIndicator color={colors.textOnAccent} />
                    ) : (
                      <Text variant="body" weight="700" color={colors.textOnAccent}>
                        Save Changes
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  onPress={handleDelete}
                  style={[
                    styles.deleteButton,
                    {
                      backgroundColor: 'rgba(239, 68, 68, 0.1)',
                      borderColor: 'rgba(239, 68, 68, 0.25)',
                    },
                  ]}
                  activeOpacity={0.8}
                >
                  <Ionicons name="trash-outline" size={16} color={colors.danger} style={{ marginRight: 6 }} />
                  <Text variant="body" weight="600" color={colors.danger}>
                    Delete Transaction
                  </Text>
                </TouchableOpacity>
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
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  sheetWrap: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    borderTopLeftRadius: radii.xxl,
    borderTopRightRadius: radii.xxl,
    borderWidth: 1,
    maxHeight: '85%',
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    paddingBottom: spacing.xs,
    marginBottom: spacing.sm,
  },
  amountInput: {
    fontSize: 40,
    fontWeight: '700',
    flex: 1,
  },
  sectionLabel: {
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: spacing.xs,
    marginTop: spacing.md,
  },
  chipsRow: {
    gap: spacing.xs + 3,
    paddingVertical: spacing.xs,
  },
  dateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  dateChipDisabled: {
    opacity: 0.9,
  },
  noteInput: {
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 15,
  },
  noteInputDisabled: {
    opacity: 0.85,
  },
  actionsRow: {
    flexDirection: 'row',
    marginTop: spacing.xl,
    gap: spacing.md,
  },
  cancelButton: {
    flex: 1,
    borderRadius: radii.lg,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  saveButton: {
    flex: 1,
    borderRadius: radii.lg,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButton: {
    flexDirection: 'row',
    borderRadius: radii.lg,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xl,
    borderWidth: 1,
  },
});

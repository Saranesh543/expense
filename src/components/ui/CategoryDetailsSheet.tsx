import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Modal,
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Animated,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { GlassView } from './GlassView';
import { Text } from './Text';
import { spacing, radii, motion } from '../../theme';
import { CategoryRepository } from '../../lib/repositories/CategoryRepository';
import { useSession } from '../../contexts/SessionContext';
import { useTheme } from '../../contexts/ThemeContext';
import { LocalCategory } from '../../types/database';

type Props = {
  visible: boolean;
  categoryToEdit: LocalCategory | null;
  activeCategories: LocalCategory[];
  onClose: () => void;
  onSaved: () => void;
};

export function CategoryDetailsSheet({
  visible,
  categoryToEdit,
  activeCategories,
  onClose,
  onSaved,
}: Props) {
  const { colors, isDark } = useTheme();
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { userId } = useSession();

  const nameInputRef = useRef<TextInput>(null);
  const translateY = useRef(new Animated.Value(400)).current;

  useEffect(() => {
    if (visible) {
      if (categoryToEdit) {
        setName(categoryToEdit.name);
        setIcon(categoryToEdit.icon || '');
      } else {
        setName('');
        setIcon('');
      }

      Animated.timing(translateY, {
        toValue: 0,
        duration: motion.base,
        useNativeDriver: false,
      }).start();

      const t = setTimeout(() => nameInputRef.current?.focus(), 100);
      return () => clearTimeout(t);
    } else {
      translateY.setValue(400);
      setError(null);
    }
  }, [visible, categoryToEdit, translateY]);

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const handleSave = useCallback(() => {
    setError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Category name cannot be empty');
      return;
    }

    const isDuplicate = activeCategories.some(
      c => c.name.toLowerCase() === trimmedName.toLowerCase() && c.id !== categoryToEdit?.id
    );
    if (isDuplicate) {
      setError('A category with this name already exists');
      return;
    }

    setSaving(true);
    try {
      if (!userId) return;
      const catRepo = new CategoryRepository(userId);
      if (categoryToEdit) {
        catRepo.updateCustomCategory(categoryToEdit.id, trimmedName, icon.trim() || undefined);
      } else {
        catRepo.createCustomCategory(trimmedName, icon.trim() || undefined);
      }
      onSaved();
      onClose();
    } catch (e: any) {
      setError(e.message || 'Could not save category.');
    } finally {
      setSaving(false);
    }
  }, [name, icon, categoryToEdit, activeCategories, onSaved, onClose, userId]);

  const handleDelete = useCallback(() => {
    if (!categoryToEdit || !userId) return;
    Alert.alert(
      'Archive Category',
      'Are you sure you want to archive this category? Existing expenses will be preserved.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Archive',
          style: 'destructive',
          onPress: () => {
            try {
              const catRepo = new CategoryRepository(userId);
              catRepo.archiveCustomCategory(categoryToEdit.id);
              onSaved();
              onClose();
            } catch (e: any) {
              setError(e.message || 'Could not archive category.');
            }
          },
        },
      ]
    );
  }, [categoryToEdit, onSaved, onClose, userId]);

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

            <Text variant="h2" color={colors.primaryText} style={{ marginBottom: spacing.lg }}>
              {categoryToEdit ? 'Edit Category' : 'New Category'}
            </Text>

            <Text variant="label" color={colors.secondaryText} style={styles.sectionLabel}>
              CATEGORY NAME
            </Text>
            <TextInput
              ref={nameInputRef}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Subscriptions"
              placeholderTextColor={colors.mutedText}
              style={[
                styles.input,
                {
                  color: colors.primaryText,
                  backgroundColor: colors.surface,
                  borderColor: colors.borderSubtle,
                },
              ]}
              maxLength={30}
            />

            <Text variant="label" color={colors.secondaryText} style={styles.sectionLabel}>
              EMOJI ICON
            </Text>
            <TextInput
              value={icon}
              onChangeText={setIcon}
              placeholder="e.g. 🍿"
              placeholderTextColor={colors.mutedText}
              style={[
                styles.input,
                {
                  color: colors.primaryText,
                  backgroundColor: colors.surface,
                  borderColor: colors.borderSubtle,
                },
              ]}
              maxLength={5}
            />

            {error ? (
              <Text variant="caption" color={colors.danger} style={{ marginTop: spacing.sm }}>
                {error}
              </Text>
            ) : null}

            <View style={styles.actionsRow}>
              <TouchableOpacity
                onPress={handleClose}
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
                    Save
                  </Text>
                )}
              </TouchableOpacity>
            </View>

            {categoryToEdit && (
              <TouchableOpacity
                onPress={handleDelete}
                style={[
                  styles.deleteButton,
                  {
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    borderColor: 'rgba(239, 68, 68, 0.3)',
                  },
                ]}
                activeOpacity={0.8}
              >
                <Text variant="body" weight="600" color={colors.danger}>
                  Archive Category
                </Text>
              </TouchableOpacity>
            )}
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
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
    borderTopLeftRadius: radii.xxl,
    borderTopRightRadius: radii.xxl,
    borderWidth: 1,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  sectionLabel: {
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: spacing.xs,
    marginTop: spacing.md,
  },
  input: {
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 16,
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
    borderRadius: radii.lg,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
    borderWidth: 1,
  },
});

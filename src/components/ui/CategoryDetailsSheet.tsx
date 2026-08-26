import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Animated,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert
} from 'react-native';
import { GlassView } from './GlassView';
import { colors, spacing, typography, radii, motion } from '../../../src/theme/theme';
import { CategoryRepository } from '../../lib/repositories/CategoryRepository';
import { useSession } from '../../contexts/SessionContext';
import { LocalCategory } from '../../types/database';

type Props = {
  visible: boolean;
  categoryToEdit: LocalCategory | null;
  activeCategories: LocalCategory[];
  onClose: () => void;
  onSaved: () => void;
};

export function CategoryDetailsSheet({ visible, categoryToEdit, activeCategories, onClose, onSaved }: Props) {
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
      
      const t = setTimeout(() => nameInputRef.current?.focus(), 80);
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

    // Check for duplicates
    const isDuplicate = activeCategories.some(
      c => c.name.toLowerCase() === trimmedName.toLowerCase() && c.id !== categoryToEdit?.id
    );
    if (isDuplicate) {
      setError('A category with this name already exists');
      return;
    }

    setSaving(true);
    try {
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
    if (!categoryToEdit) return;
    Alert.alert(
      "Archive Category",
      "Are you sure you want to archive this category? Existing expenses will be preserved.",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Archive", 
          style: "destructive",
          onPress: () => {
            try {
              const catRepo = new CategoryRepository(userId);
              catRepo.archiveCustomCategory(categoryToEdit.id);
              onSaved();
              onClose();
            } catch (e: any) {
              setError(e.message || 'Could not archive category.');
            }
          }
        }
      ]
    );
  }, [categoryToEdit, onSaved, onClose, userId]);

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

            <Text style={styles.title}>{categoryToEdit ? 'Edit Category' : 'New Category'}</Text>

            <Text style={styles.sectionLabel}>Name</Text>
            <TextInput
              ref={nameInputRef}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Subscriptions"
              placeholderTextColor={colors.mutedText}
              style={styles.input}
              maxLength={30}
            />

            <Text style={styles.sectionLabel}>Icon (Emoji)</Text>
            <TextInput
              value={icon}
              onChangeText={setIcon}
              placeholder="e.g. 🍿"
              placeholderTextColor={colors.mutedText}
              style={styles.input}
              maxLength={5}
            />

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <View style={styles.actionsRow}>
              <Pressable onPress={handleClose} style={styles.cancelButton}>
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
                  <Text style={styles.saveButtonText}>Save</Text>
                )}
              </Pressable>
            </View>

            {categoryToEdit && (
              <Pressable
                onPress={handleDelete}
                style={({ pressed }) => [
                  styles.deleteButton,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Text style={styles.deleteButtonText}>Archive category</Text>
              </Pressable>
            )}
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
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.glassBorder,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    color: colors.accent,
    ...typography.title,
    marginBottom: spacing.xl,
  },
  sectionLabel: {
    color: colors.mutedText,
    ...typography.label,
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  input: {
    color: colors.accent,
    ...typography.body,
    backgroundColor: colors.glassFill,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    minHeight: 48,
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
    marginTop: spacing.md,
  },
  deleteButtonText: {
    color: '#ff453a',
    fontSize: 16,
    fontWeight: '600',
  },
});

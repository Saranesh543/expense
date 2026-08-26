import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { spacing, typography, radii } from '../../../src/theme/theme';
import { useTheme } from '../../../src/contexts/ThemeContext';
import { SettingsRepository } from '../../../src/lib/repositories/SettingsRepository';

interface SetBudgetSheetProps {
  visible: boolean;
  onClose: () => void;
  onSaved: () => void;
  currentBudget: number;
}

export function SetBudgetSheet({ visible, onClose, onSaved, currentBudget }: SetBudgetSheetProps) {
  const { colors } = useTheme();
  const styles = React.useMemo(() => getStyles(colors), [colors]);
  const [budgetInput, setBudgetInput] = useState('');

  useEffect(() => {
    if (visible) {
      setBudgetInput(currentBudget > 0 ? (currentBudget / 100).toString() : '');
    }
  }, [visible, currentBudget]);

  if (!visible) return null;

  const handleSave = () => {
    const val = parseFloat(budgetInput);
    const repo = new SettingsRepository();
    
    if (isNaN(val) || val <= 0) {
      repo.setMonthlyBudget(null);
    } else {
      repo.setMonthlyBudget(Math.round(val * 100)); // Store in paise
    }
    
    onSaved();
    onClose();
  };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose}>
        <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
      </TouchableOpacity>
      
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
        pointerEvents="box-none"
      >
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Set Monthly Budget</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={colors.accent} />
            </TouchableOpacity>
          </View>
          
          <View style={styles.inputContainer}>
            <Text style={styles.currencySymbol}>₹</Text>
            <TextInput
              style={styles.input}
              value={budgetInput}
              onChangeText={setBudgetInput}
              keyboardType="numeric"
              placeholder="0.00"
              placeholderTextColor={colors.mutedText}
              autoFocus
            />
          </View>
          
          <Text style={styles.helperText}>
            Set a monthly budget to track your spending and see how much you have left.
          </Text>
          
          <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
            <Text style={styles.saveButtonText}>Save Budget</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const getStyles = (colors: any) => StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  container: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    padding: spacing.xl,
    paddingBottom: Platform.OS === 'ios' ? spacing.xxxl : spacing.xl,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    borderBottomWidth: 0,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  title: {
    color: colors.accent,
    ...typography.title,
    fontSize: 20,
  },
  closeButton: {
    padding: spacing.xs,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: radii.lg,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  currencySymbol: {
    color: colors.mutedText,
    fontSize: 24,
    fontWeight: '600',
    marginRight: spacing.sm,
  },
  input: {
    flex: 1,
    color: colors.accent,
    fontSize: 24,
    fontWeight: '600',
    paddingVertical: spacing.lg,
  },
  helperText: {
    color: colors.mutedText,
    ...typography.caption,
    marginBottom: spacing.xl,
  },
  saveButton: {
    backgroundColor: colors.accent,
    borderRadius: radii.lg,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '700',
  },
});

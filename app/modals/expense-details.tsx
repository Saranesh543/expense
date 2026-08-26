import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../../src/components/ui/Text';
import { colors, spacing, radii } from '../../src/theme/theme';
import { AmbientBackground } from '../../src/components/ui/AmbientBackground';
import { router, useLocalSearchParams } from 'expo-router';
import { useSession } from '../../src/contexts/SessionContext';
import { ExpenseRepository } from '../../src/lib/repositories/ExpenseRepository';
import { CategoryRepository } from '../../src/lib/repositories/CategoryRepository';
import { LocalExpense, LocalCategory } from '../../src/types/database';
import { formatPaiseToRupees } from '../../src/lib/utils/money';

export default function ExpenseDetailsModal() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useSession();
  
  const [expense, setExpense] = useState<LocalExpense | null>(null);
  
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  
  const [categories, setCategories] = useState<LocalCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<LocalCategory | null>(null);

  useEffect(() => {
    if (!userId || !id) return;
    try {
      const expRepo = new ExpenseRepository(userId);
      const catRepo = new CategoryRepository(userId);
      
      const cats = catRepo.list();
      setCategories(cats);
      
      const allExp = expRepo.list();
      const exp = allExp.find(e => e.id === id);
      if (exp) {
        setExpense(exp);
        setAmount((exp.amount / 100).toString());
        setNote(exp.note || '');
        const cat = cats.find(c => c.id === exp.category_id);
        if (cat) setSelectedCategory(cat);
      }
    } catch (e) {
      console.error(e);
    }
  }, [userId, id]);

  const handleSave = () => {
    if (!expense || !userId) return;
    if (!amount || isNaN(Number(amount))) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount.');
      return;
    }
    if (!selectedCategory) {
      Alert.alert('No Category', 'Please select a category.');
      return;
    }

    try {
      const repo = new ExpenseRepository(userId);
      // We perform an update by overwriting the existing expense
      // Assuming repo.update exists, or we delete and recreate. The ExpenseRepository has update().
      repo.update(expense.id, {
        amount: Math.round(Number(amount) * 100),
        category_id: selectedCategory.id,
        note: note
      });
      (router.canGoBack() ? router.back() : router.replace('/(tabs)'));
    } catch (e) {
      console.error('Error saving expense:', e);
      Alert.alert('Error', 'Failed to save expense');
    }
  };
  
  const handleDelete = () => {
    Alert.alert('Delete Expense', 'Are you sure you want to delete this expense?', [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: 'Delete', 
        style: 'destructive',
        onPress: () => {
          if (!userId || !id) return;
          try {
            const repo = new ExpenseRepository(userId);
            repo.delete(id);
            (router.canGoBack() ? router.back() : router.replace('/(tabs)'));
          } catch(e) {
             Alert.alert('Error', 'Failed to delete expense');
          }
        }
      }
    ]);
  };

  if (!expense) {
    return (
      <View style={styles.container}>
         <AmbientBackground />
         <Text style={{ color: colors.primaryText, alignSelf: 'center', marginTop: 100 }}>Loading...</Text>
      </View>
    );
  }

  const dateStr = new Date(expense.transaction_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <View style={styles.container}>
      <AmbientBackground />
      
      <View style={styles.header}>
        <View style={styles.headerLeft} />
        <Text variant="title" style={styles.title}>Edit Expense</Text>
        <TouchableOpacity 
          style={styles.closeButton}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
        >
          <Ionicons name="close" size={24} color={colors.primaryText} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.form}>
        {/* Amount Field */}
        <View style={styles.inputGroup}>
          <Text variant="caption" style={styles.label}>Amount</Text>
          <View style={styles.inputContainer}>
            <Text style={styles.currencySymbol}>₹</Text>
            <TextInput 
              style={styles.textInput}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor={colors.mutedText}
              value={amount}
              onChangeText={setAmount}
            />
          </View>
        </View>

        {/* Category Field */}
        <View style={styles.inputGroup}>
          <Text variant="caption" style={styles.label}>Category</Text>
          <TouchableOpacity style={styles.selectorContainer}>
            <View style={styles.selectorLeft}>
              <Text style={styles.selectorIcon}>{selectedCategory?.icon || '💰'}</Text>
              <Text style={styles.selectorText}>{selectedCategory?.name || 'Select Category'}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.mutedText} />
          </TouchableOpacity>
        </View>

        {/* Date Field (Read Only in this simple version) */}
        <View style={styles.inputGroup}>
          <Text variant="caption" style={styles.label}>Date</Text>
          <TouchableOpacity style={[styles.selectorContainer, { opacity: 0.7 }]} disabled>
            <View style={styles.selectorLeft}>
              <Ionicons name="calendar-outline" size={16} color={colors.primaryText} style={{ marginRight: spacing.sm }} />
              <Text style={styles.selectorText}>{dateStr}</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Note Field */}
        <View style={styles.inputGroup}>
          <Text variant="caption" style={styles.label}>Note (optional)</Text>
          <View style={styles.inputContainer}>
            <TextInput 
              style={styles.textInput}
              placeholder="Lunch with friends"
              placeholderTextColor={colors.mutedText}
              value={note}
              onChangeText={setNote}
            />
          </View>
        </View>
        
        <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
           <Ionicons name="trash-outline" size={20} color={colors.danger} style={{marginRight: spacing.sm}} />
           <Text style={styles.deleteButtonText}>Delete Expense</Text>
        </TouchableOpacity>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
          <Text style={styles.saveButtonText}>Save Changes</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    marginBottom: spacing.xl,
  },
  headerLeft: {
    width: 24,
  },
  title: {
    color: colors.primaryText,
    fontSize: 18,
  },
  closeButton: {
    padding: spacing.xs,
  },
  form: {
    paddingHorizontal: spacing.lg,
  },
  inputGroup: {
    marginBottom: spacing.lg,
  },
  label: {
    color: colors.secondaryText,
    marginBottom: spacing.sm,
    fontSize: 13,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(21, 21, 21, 0.6)',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    height: 52,
  },
  currencySymbol: {
    color: colors.primaryText,
    fontSize: 16,
    marginRight: spacing.sm,
  },
  textInput: {
    flex: 1,
    color: colors.primaryText,
    fontSize: 16,
  },
  selectorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(21, 21, 21, 0.6)',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    height: 52,
  },
  selectorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectorIcon: {
    fontSize: 16,
    marginRight: spacing.sm,
  },
  selectorText: {
    color: colors.primaryText,
    fontSize: 16,
  },
  deleteButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
    marginTop: spacing.xl,
    borderRadius: radii.md,
    backgroundColor: 'rgba(168, 90, 90, 0.1)',
    borderWidth: 1,
    borderColor: colors.danger,
  },
  deleteButtonText: {
    color: colors.danger,
    fontWeight: '600',
  },
  footer: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  saveButton: {
    backgroundColor: colors.accent,
    height: 52,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '600',
  }
});

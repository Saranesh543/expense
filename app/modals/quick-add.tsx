import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, Animated, Easing } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../../src/components/ui/Text';
import { spacing, radii, typography } from '../../src/theme/theme';
import { router } from 'expo-router';
import { useSession } from '../../src/contexts/SessionContext';
import { ExpenseRepository } from '../../src/lib/repositories/ExpenseRepository';
import { CategoryRepository } from '../../src/lib/repositories/CategoryRepository';
import { LocalCategory } from '../../src/types/database';
import { useTheme } from '../../src/contexts/ThemeContext';
import { BlurView } from 'expo-blur';

export default function QuickAddModal() {
  const { userId } = useSession();
  const { colors, isDark } = useTheme();
  
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  
  const [categories, setCategories] = useState<LocalCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<LocalCategory | null>(null);

  const slideAnim = useRef(new Animated.Value(1000)).current;

  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: 0,
      tension: 50,
      friction: 8,
      useNativeDriver: false
    }).start();
  }, []);

  useEffect(() => {
    if (!userId) return;
    try {
      const repo = new CategoryRepository(userId);
      const cats = repo.list();
      setCategories(cats);
      if (cats.length > 0) {
        setSelectedCategory(cats[0]);
      }
    } catch (e) {
      console.error(e);
    }
  }, [userId]);

  const handleSave = () => {
    if (!amount || isNaN(Number(amount))) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount.');
      return;
    }
    if (!selectedCategory) {
      Alert.alert('No Category', 'Please select a category.');
      return;
    }

    try {
      if (userId) {
        const repo = new ExpenseRepository(userId);
        repo.create({
          amount: Math.round(Number(amount) * 100), 
          category_id: selectedCategory.id,
          transaction_date: new Date().toISOString(),
          merchant: note || selectedCategory.name,
          note: note,
        });
      }
      handleClose();
    } catch(e) {
      console.error(e);
      Alert.alert('Error', 'Could not save expense.');
    }
  };

  const handleClose = () => {
    Animated.timing(slideAnim, {
      toValue: 1000,
      duration: 250,
      easing: Easing.in(Easing.ease),
      useNativeDriver: false
    }).start(() => {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/(tabs)');
      }
    });
  };

  return (
    <View style={styles.container}>
      {/* Background Dim */}
      <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={handleClose}>
        <BlurView intensity={30} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
      </TouchableOpacity>

      <Animated.View style={[styles.sheet, { backgroundColor: colors.surface, transform: [{ translateY: slideAnim }] }]}>
        <View style={styles.handleBar} />
        
        <View style={styles.content}>
          <Text style={[styles.title, { color: colors.secondaryText }]}>Add Expense</Text>
          
          <View style={styles.amountWrapper}>
            <Text style={{ color: colors.mutedText, fontSize: 32, marginRight: 4, marginTop: 8 }}>₹</Text>
            <TextInput
              style={[styles.amountInput, { color: colors.primaryText }]}
              placeholder="0"
              placeholderTextColor={colors.mutedText}
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
              autoFocus
            />
          </View>

          <Text style={[styles.label, { color: colors.secondaryText, marginTop: spacing.xl }]}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryScroll}>
            {categories.map((cat) => {
              const isSelected = selectedCategory?.id === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.categoryPill, isSelected && { backgroundColor: colors.accent, borderColor: colors.accent }]}
                  onPress={() => setSelectedCategory(cat)}
                >
                  <Text style={styles.catIcon}>{cat.icon}</Text>
                  <Text style={[styles.catText, { color: isSelected ? '#000' : colors.primaryText }]}>{cat.name}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <Text style={[styles.label, { color: colors.secondaryText, marginTop: spacing.xl }]}>Note (Optional)</Text>
          <TextInput
            style={[styles.noteInput, { backgroundColor: colors.input, color: colors.primaryText }]}
            placeholder="What was this for?"
            placeholderTextColor={colors.mutedText}
            value={note}
            onChangeText={setNote}
          />

          <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.accent }]} onPress={handleSave}>
            <Text style={styles.saveBtnText}>Save Expense</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingTop: spacing.md,
    paddingBottom: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 20,
  },
  handleBar: {
    width: 40,
    height: 4,
    backgroundColor: '#CCC',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  content: {
    paddingHorizontal: spacing.xl,
  },
  title: {
    ...typography.label,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
  },
  amountWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#CCC',
    paddingBottom: spacing.sm,
  },
  amountInput: {
    fontSize: 52,
    fontWeight: '700',
    flex: 1,
    outlineWidth: 0,
  },
  label: {
    ...typography.label,
    marginBottom: spacing.sm,
  },
  categoryScroll: {
    gap: spacing.sm,
    paddingRight: spacing.xl,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(150,150,150,0.3)',
  },
  catIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  catText: {
    fontWeight: '500',
  },
  noteInput: {
    height: 50,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    outlineWidth: 0,
  },
  saveBtn: {
    marginTop: spacing.xxl,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FFC107',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  saveBtnText: {
    color: '#000',
    fontSize: 18,
    fontWeight: '600',
  }
});

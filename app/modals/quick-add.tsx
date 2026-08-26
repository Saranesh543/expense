import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../../src/components/ui/Text';
import { spacing, radii, shadows } from '../../src/theme';
import { router } from 'expo-router';
import { useSession } from '../../src/contexts/SessionContext';
import { ExpenseRepository } from '../../src/lib/repositories/ExpenseRepository';
import { CategoryRepository } from '../../src/lib/repositories/CategoryRepository';
import { LocalCategory } from '../../src/types/database';
import { useTheme } from '../../src/contexts/ThemeContext';
import { BlurView } from 'expo-blur';
import { GlassView } from '../../src/components/ui/GlassView';

export default function QuickAddModal() {
  const { userId } = useSession();
  const { colors, isDark } = useTheme();

  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [categories, setCategories] = useState<LocalCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<LocalCategory | null>(null);

  const slideAnim = useRef(new Animated.Value(600)).current;

  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: 0,
      tension: 65,
      friction: 9,
      useNativeDriver: true,
    }).start();
  }, [slideAnim]);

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

  const handleQuickIncrement = (delta: number) => {
    const current = parseFloat(amount) || 0;
    setAmount((current + delta).toString());
  };

  const handleSave = () => {
    const numAmount = parseFloat(amount);
    if (!amount || isNaN(numAmount) || numAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid expense amount.');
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
          amount: Math.round(numAmount * 100),
          category_id: selectedCategory.id,
          transaction_date: new Date().toISOString(),
          merchant: note.trim() || selectedCategory.name,
          note: note.trim(),
        });
      }
      handleClose();
    } catch (e) {
      console.error(e);
      Alert.alert('Error', 'Could not save expense.');
    }
  };

  const handleClose = () => {
    Animated.timing(slideAnim, {
      toValue: 600,
      duration: 220,
      easing: Easing.in(Easing.ease),
      useNativeDriver: true,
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
      {/* Background Scrim */}
      <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={handleClose}>
        <BlurView
          intensity={35}
          tint={isDark ? 'dark' : 'light'}
          style={[StyleSheet.absoluteFill, { backgroundColor: isDark ? 'rgba(0, 0, 0, 0.65)' : 'rgba(0, 0, 0, 0.35)' }]}
        />
      </TouchableOpacity>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardWrap}
        pointerEvents="box-none"
      >
        <Animated.View
          style={[
            styles.sheetWrap,
            {
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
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
            {/* Handle bar */}
            <View style={[styles.handleBar, { backgroundColor: colors.borderSubtle }]} />

            <View style={styles.content}>
              <View style={styles.sheetHeader}>
                <Text variant="h2" color={colors.primaryText}>
                  Quick Add Expense
                </Text>
                <TouchableOpacity onPress={handleClose} hitSlop={8}>
                  <Ionicons name="close" size={22} color={colors.mutedText} />
                </TouchableOpacity>
              </View>

              {/* Amount Input */}
              <View style={[styles.amountWrapper, { borderBottomColor: colors.borderSubtle }]}>
                <Text variant="heroAmount" color={colors.accent} style={{ marginRight: 6 }}>
                  ₹
                </Text>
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

              {/* Quick Increment Chips */}
              <View style={styles.incrementRow}>
                {[100, 500, 1000, 2000].map(inc => (
                  <TouchableOpacity
                    key={inc}
                    style={[
                      styles.incrementChip,
                      {
                        backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : colors.surfaceSecondary,
                        borderColor: colors.borderSubtle,
                      },
                    ]}
                    onPress={() => handleQuickIncrement(inc)}
                    activeOpacity={0.7}
                  >
                    <Text variant="caption" weight="600" color={colors.secondaryText}>
                      +{inc}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Category selector */}
              <Text variant="label" color={colors.secondaryText} style={styles.sectionLabel}>
                SELECT CATEGORY
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoryScroll}
              >
                {categories.map(cat => {
                  const isSelected = selectedCategory?.id === cat.id;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      style={[
                        styles.categoryPill,
                        {
                          backgroundColor: isSelected
                            ? colors.accent
                            : isDark
                            ? 'rgba(255, 255, 255, 0.05)'
                            : colors.surfaceSecondary,
                          borderColor: isSelected ? colors.accent : colors.borderSubtle,
                        },
                      ]}
                      onPress={() => setSelectedCategory(cat)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.catIcon}>{cat.icon || '🏷️'}</Text>
                      <Text
                        variant="caption"
                        weight={isSelected ? '700' : '500'}
                        color={isSelected ? colors.textOnAccent : colors.primaryText}
                      >
                        {cat.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {/* Note input */}
              <Text variant="label" color={colors.secondaryText} style={styles.sectionLabel}>
                NOTE / MERCHANT (OPTIONAL)
              </Text>
              <TextInput
                style={[
                  styles.noteInput,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.borderSubtle,
                    color: colors.primaryText,
                  },
                ]}
                placeholder="e.g. Blue Tokai Coffee"
                placeholderTextColor={colors.mutedText}
                value={note}
                onChangeText={setNote}
              />

              {/* Save Button */}
              <TouchableOpacity
                style={[
                  styles.saveBtn,
                  {
                    backgroundColor: colors.accent,
                    shadowColor: colors.accent,
                  },
                  shadows.glow(colors.accentGlow),
                ]}
                onPress={handleSave}
                activeOpacity={0.88}
              >
                <Ionicons name="checkmark" size={20} color={colors.textOnAccent} style={{ marginRight: 6 }} />
                <Text variant="body" weight="700" color={colors.textOnAccent}>
                  Save Expense
                </Text>
              </TouchableOpacity>
            </View>
          </GlassView>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  keyboardWrap: {
    justifyContent: 'flex-end',
  },
  sheetWrap: {
    width: '100%',
  },
  sheet: {
    borderTopLeftRadius: radii.xxl,
    borderTopRightRadius: radii.xxl,
    paddingTop: spacing.sm,
    paddingBottom: Platform.OS === 'ios' ? 38 : 24,
    borderWidth: 1,
  },
  handleBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  content: {
    paddingHorizontal: spacing.lg,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  amountWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    paddingBottom: spacing.xs,
    marginBottom: spacing.sm,
  },
  amountInput: {
    fontSize: 44,
    fontWeight: '700',
    flex: 1,
  },
  incrementRow: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
    marginBottom: spacing.md,
  },
  incrementChip: {
    flex: 1,
    paddingVertical: spacing.xs + 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  sectionLabel: {
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: spacing.xs,
    marginTop: spacing.sm,
  },
  categoryScroll: {
    gap: spacing.xs + 3,
    paddingVertical: spacing.xs,
    paddingRight: spacing.lg,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 4,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  catIcon: {
    fontSize: 15,
    marginRight: 6,
  },
  noteInput: {
    height: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    fontSize: 15,
    marginBottom: spacing.lg,
  },
  saveBtn: {
    flexDirection: 'row',
    height: 52,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

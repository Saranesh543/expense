import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { useFocusEffect, Stack, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { colors, spacing, typography, radii } from '../src/theme/theme';
import { GlassView } from '../src/components/ui/GlassView';
import { ExpenseRow, ExpenseRowData } from '../src/components/ui/ExpenseRow';

import { ExpenseRepository } from '../src/lib/repositories/ExpenseRepository';
import { CategoryRepository } from '../src/lib/repositories/CategoryRepository';
import { formatPaiseToRupees } from '../src/lib/utils/money';
import { useSession } from '../src/contexts/SessionContext';
import { LocalExpense, LocalCategory } from '../src/types/database';

export default function ArchivedExpensesScreen() {
  const router = useRouter();
  const [expenses, setExpenses] = useState<LocalExpense[]>([]);
  const [categories, setCategories] = useState<LocalCategory[]>([]);
  const { userId } = useSession();

  const load = useCallback(() => {
    const catRepo = new CategoryRepository(userId);
    const expRepo = new ExpenseRepository(userId);

    const systemCats = catRepo.listSystemCategories();
    const userCats = catRepo.listUserCategories();
    
    setCategories([...systemCats, ...userCats]);
    setExpenses(expRepo.getArchivedExpenses());
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const handlePress = (id: string) => {
    Alert.alert(
      "Archived Expense",
      "Would you like to restore this expense or delete it permanently?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete Permanently", 
          style: "destructive",
          onPress: () => {
            const repo = new ExpenseRepository(userId);
            repo.hardDelete(id);
            load();
          }
        },
        { 
          text: "Restore", 
          style: "default",
          onPress: () => {
            const repo = new ExpenseRepository(userId);
            repo.restore(id);
            load();
          }
        }
      ]
    );
  };

  const rows: ExpenseRowData[] = useMemo(() => {
    return expenses.map(e => {
      const cat = categoryById.get(e.category_id);
      return {
        id: e.id,
        categoryName: cat?.name ?? 'Other',
        categoryIcon: cat?.icon ?? undefined,
        note: e.note || undefined,
        timeLabel: new Date(e.transaction_date).toLocaleDateString(),
        amountLabel: formatPaiseToRupees(e.amount),
      };
    });
  }, [expenses, categoryById]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.header}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} style={styles.backBtn} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={colors.accent} />
        </Pressable>
        <Text style={styles.title}>Archived Expenses</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {rows.length === 0 ? (
          <Text style={styles.emptyText}>No archived expenses.</Text>
        ) : (
          <GlassView radius={radii.md} style={styles.card}>
            {rows.map((row, idx) => (
              <ExpenseRow
                key={row.id}
                item={row}
                showDivider={idx < rows.length - 1}
                onPress={handlePress}
              />
            ))}
          </GlassView>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    marginBottom: spacing.xl,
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
    paddingBottom: spacing.xxxl,
  },
  card: {
    paddingHorizontal: spacing.md,
  },
  emptyText: {
    color: colors.mutedText,
    ...typography.body,
    textAlign: 'center',
    marginTop: spacing.xxl,
  },
});

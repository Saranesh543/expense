import React, { useCallback, useMemo, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect, Stack, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '../src/contexts/ThemeContext';
import { spacing, radii } from '../src/theme';
import { GlassView } from '../src/components/ui/GlassView';
import { ExpenseRow, ExpenseRowData } from '../src/components/ui/ExpenseRow';
import { Text } from '../src/components/ui/Text';
import { EmptyState } from '../src/components/ui/EmptyState';
import { AmbientBackground } from '../src/components/ui/AmbientBackground';

import { ExpenseRepository } from '../src/lib/repositories/ExpenseRepository';
import { CategoryRepository } from '../src/lib/repositories/CategoryRepository';
import { formatPaiseToRupees } from '../src/lib/utils/money';
import { useSession } from '../src/contexts/SessionContext';
import { LocalExpense, LocalCategory } from '../src/types/database';

export default function ArchivedExpensesScreen() {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const [expenses, setExpenses] = useState<LocalExpense[]>([]);
  const [categories, setCategories] = useState<LocalCategory[]>([]);
  const { userId } = useSession();

  const load = useCallback(() => {
    if (!userId) return;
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

  const categoryById = useMemo(() => new Map(categories.map(c => [c.id, c])), [categories]);

  const handlePress = (id: string) => {
    Alert.alert(
      'Archived Expense',
      'Would you like to restore this expense or delete it permanently?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Permanently',
          style: 'destructive',
          onPress: () => {
            if (!userId) return;
            const repo = new ExpenseRepository(userId);
            repo.hardDelete(id);
            load();
          },
        },
        {
          text: 'Restore',
          style: 'default',
          onPress: () => {
            if (!userId) return;
            const repo = new ExpenseRepository(userId);
            repo.restore(id);
            load();
          },
        },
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

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/settings');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AmbientBackground />
      <SafeAreaView style={styles.safe} edges={['top']}>
        <Stack.Screen options={{ headerShown: false }} />

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={handleBack}
            style={[styles.backBtn, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : colors.surfaceSecondary }]}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={20} color={colors.primaryText} />
          </TouchableOpacity>
          <View>
            <Text variant="h2" color={colors.primaryText}>
              Archived Records
            </Text>
            <Text variant="caption" color={colors.secondaryText}>
              Restore or permanently remove items
            </Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {rows.length === 0 ? (
            <EmptyState
              headline="No archived transactions"
              body="Transactions you remove will appear here for recovery."
              icon="archive-outline"
            />
          ) : (
            <GlassView style={styles.card} borderRadius={radii.xl} elevation={1}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safe: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 40,
  },
  card: {
    paddingHorizontal: spacing.md,
  },
});

import React, { useState, useMemo } from 'react';
import {
  View,
  StyleSheet,
  SectionList,
  TextInput,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AmbientBackground } from '../../src/components/ui/AmbientBackground';
import { Text } from '../../src/components/ui/Text';
import { ExpenseRow } from '../../src/components/ui/ExpenseRow';
import { ExpenseDetailsSheet } from '../../src/components/ui/ExpenseDetailsSheet';
import { GlassView } from '../../src/components/ui/GlassView';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { spacing, radii } from '../../src/theme';
import { useSession } from '../../src/contexts/SessionContext';
import { ExpenseRepository } from '../../src/lib/repositories/ExpenseRepository';
import { CategoryRepository } from '../../src/lib/repositories/CategoryRepository';
import { LocalExpense, LocalCategory } from '../../src/types/database';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/contexts/ThemeContext';

export default function ExpensesScreen() {
  const { userId } = useSession();
  const { colors, isDark } = useTheme();

  const [expenses, setExpenses] = useState<LocalExpense[]>([]);
  const [categories, setCategories] = useState<LocalCategory[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedExpenseId, setSelectedExpenseId] = useState<string | null>(null);

  const fetchData = () => {
    if (!userId) return;
    try {
      const expRepo = new ExpenseRepository(userId);
      const catRepo = new CategoryRepository(userId);

      setExpenses(expRepo.list());
      setCategories(catRepo.list());
    } catch (e) {
      console.error(e);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      fetchData();
    }, [userId])
  );

  const filteredExpenses = useMemo(() => {
    let filtered = expenses;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        e =>
          (e.merchant && e.merchant.toLowerCase().includes(q)) ||
          (e.note && e.note.toLowerCase().includes(q))
      );
    }
    if (selectedCategory) {
      filtered = filtered.filter(e => e.category_id === selectedCategory);
    }
    return filtered.sort(
      (a, b) => new Date(b.transaction_date).getTime() - new Date(a.transaction_date).getTime()
    );
  }, [expenses, searchQuery, selectedCategory]);

  const sections = useMemo(() => {
    const groups: Record<string, LocalExpense[]> = {};
    filteredExpenses.forEach(exp => {
      const date = new Date(exp.transaction_date);
      const groupKey = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      if (!groups[groupKey]) groups[groupKey] = [];
      groups[groupKey].push(exp);
    });
    return Object.entries(groups).map(([title, data]) => ({ title, data }));
  }, [filteredExpenses]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AmbientBackground />
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <Text variant="h1" color={colors.primaryText}>
            Expenses
          </Text>
          <Text variant="caption" color={colors.secondaryText}>
            {filteredExpenses.length} transaction{filteredExpenses.length === 1 ? '' : 's'}
          </Text>
        </View>

        {/* Glass Search Input */}
        <View style={styles.searchContainer}>
          <GlassView style={styles.searchBar} borderRadius={radii.xl}>
            <Ionicons name="search" size={18} color={colors.mutedText} style={{ marginRight: 8 }} />
            <TextInput
              style={[styles.searchInput, { color: colors.primaryText }]}
              placeholder="Search by note or merchant..."
              placeholderTextColor={colors.mutedText}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={colors.mutedText} />
              </TouchableOpacity>
            )}
          </GlassView>
        </View>

        {/* Category Pill Filters */}
        <View style={styles.filtersWrapper}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filtersContainer}
          >
            <TouchableOpacity
              style={[
                styles.pill,
                {
                  backgroundColor: !selectedCategory
                    ? colors.accent
                    : isDark
                    ? 'rgba(255, 255, 255, 0.05)'
                    : colors.surfaceSecondary,
                  borderColor: !selectedCategory ? colors.accent : colors.borderSubtle,
                },
              ]}
              onPress={() => setSelectedCategory(null)}
              activeOpacity={0.8}
            >
              <Text
                variant="caption"
                weight={!selectedCategory ? '700' : '500'}
                color={!selectedCategory ? colors.textOnAccent : colors.secondaryText}
              >
                All
              </Text>
            </TouchableOpacity>

            {categories.map(cat => {
              const isSelected = selectedCategory === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.pill,
                    {
                      backgroundColor: isSelected
                        ? colors.accent
                        : isDark
                        ? 'rgba(255, 255, 255, 0.05)'
                        : colors.surfaceSecondary,
                      borderColor: isSelected ? colors.accent : colors.borderSubtle,
                    },
                  ]}
                  onPress={() => setSelectedCategory(isSelected ? null : cat.id)}
                  activeOpacity={0.8}
                >
                  <Text
                    variant="caption"
                    weight={isSelected ? '700' : '500'}
                    color={isSelected ? colors.textOnAccent : colors.secondaryText}
                  >
                    {cat.icon ? `${cat.icon} ` : ''}{cat.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Grouped Expense List */}
        <SectionList
          sections={sections}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          stickySectionHeadersEnabled={false}
          showsVerticalScrollIndicator={false}
          renderSectionHeader={({ section: { title } }) => (
            <View style={styles.sectionHeaderContainer}>
              <Text variant="label" color={colors.secondaryText} style={styles.sectionHeaderTitle}>
                {title}
              </Text>
            </View>
          )}
          renderItem={({ item, index, section }) => {
            const cat = categories.find(c => c.id === item.category_id);
            const isFirst = index === 0;
            const isLast = index === section.data.length - 1;

            return (
              <View
                style={[
                  styles.itemWrapper,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.borderSubtle,
                    borderTopLeftRadius: isFirst ? radii.xl : 0,
                    borderTopRightRadius: isFirst ? radii.xl : 0,
                    borderBottomLeftRadius: isLast ? radii.xl : 0,
                    borderBottomRightRadius: isLast ? radii.xl : 0,
                    borderTopWidth: isFirst ? 1 : 0,
                    borderBottomWidth: 1,
                    borderLeftWidth: 1,
                    borderRightWidth: 1,
                  },
                ]}
              >
                <ExpenseRow
                  expense={item}
                  category={cat}
                  onPress={() => setSelectedExpenseId(item.id)}
                  isLast={isLast}
                />
              </View>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              headline="No transactions found"
              body={
                searchQuery
                  ? "No expenses matched your search query."
                  : "No expenses recorded for this category."
              }
              icon="receipt-outline"
            />
          }
        />
      </SafeAreaView>

      <ExpenseDetailsSheet
        expenseId={selectedExpenseId}
        onClose={() => {
          setSelectedExpenseId(null);
          fetchData();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  searchContainer: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    height: 46,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    height: '100%',
  },
  filtersWrapper: {
    marginBottom: spacing.sm,
  },
  filtersContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    gap: spacing.sm,
  },
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 3,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 110,
  },
  sectionHeaderContainer: {
    marginTop: spacing.lg,
    marginBottom: spacing.xs,
  },
  sectionHeaderTitle: {
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  itemWrapper: {
    paddingHorizontal: spacing.md,
    overflow: 'hidden',
  },
});

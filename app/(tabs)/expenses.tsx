import React, { useState, useMemo } from 'react';
import { View, StyleSheet, SectionList, TextInput, ScrollView, TouchableOpacity } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AmbientBackground } from '../../src/components/ui/AmbientBackground';
import { Text } from '../../src/components/ui/Text';
import { ExpenseRow } from '../../src/components/ui/ExpenseRow';
import { ExpenseDetailsSheet } from '../../src/components/ui/ExpenseDetailsSheet';
import { spacing, typography } from '../../src/theme/theme';
import { useSession } from '../../src/contexts/SessionContext';
import { ExpenseRepository } from '../../src/lib/repositories/ExpenseRepository';
import { CategoryRepository } from '../../src/lib/repositories/CategoryRepository';
import { LocalExpense, LocalCategory } from '../../src/types/database';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/contexts/ThemeContext';
import { BlurView } from 'expo-blur';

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
      filtered = filtered.filter(e => 
        (e.merchant && e.merchant.toLowerCase().includes(q)) ||
        (e.note && e.note.toLowerCase().includes(q))
      );
    }
    if (selectedCategory) {
      filtered = filtered.filter(e => e.category_id === selectedCategory);
    }
    return filtered.sort((a, b) => new Date(b.transaction_date).getTime() - new Date(a.transaction_date).getTime());
  }, [expenses, searchQuery, selectedCategory]);

  const sections = useMemo(() => {
    const groups: Record<string, LocalExpense[]> = {};
    filteredExpenses.forEach(exp => {
      const date = new Date(exp.transaction_date);
      // Group by Month Year
      const groupKey = date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
      if (!groups[groupKey]) groups[groupKey] = [];
      groups[groupKey].push(exp);
    });
    return Object.entries(groups).map(([title, data]) => ({ title, data }));
  }, [filteredExpenses]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AmbientBackground />
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <View style={styles.header}>
          <Text style={{ color: colors.primaryText, ...typography.display, fontSize: 32 }}>Expenses</Text>
        </View>

        {/* Floating Search Bar */}
        <View style={styles.searchContainer}>
          <BlurView intensity={20} tint={isDark ? 'dark' : 'light'} style={[styles.searchBlur, { borderColor: colors.glassBorder }]}>
            <Ionicons name="search" size={20} color={colors.mutedText} />
            <TextInput
              style={[styles.searchInput, { color: colors.primaryText }]}
              placeholder="Search transactions..."
              placeholderTextColor={colors.mutedText}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
               <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={18} color={colors.mutedText} />
               </TouchableOpacity>
            )}
          </BlurView>
        </View>

        {/* Pill Filters */}
        <View style={styles.filtersWrapper}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersContainer}>
            <TouchableOpacity 
              style={[styles.pill, !selectedCategory && { backgroundColor: colors.accent, borderColor: colors.accent }]}
              onPress={() => setSelectedCategory(null)}
            >
              <Text style={{ color: !selectedCategory ? '#000' : colors.primaryText, fontWeight: '500' }}>All</Text>
            </TouchableOpacity>
            {categories.map(cat => {
              const isSelected = selectedCategory === cat.id;
              return (
                <TouchableOpacity 
                  key={cat.id} 
                  style={[styles.pill, isSelected && { backgroundColor: colors.accent, borderColor: colors.accent }]}
                  onPress={() => setSelectedCategory(isSelected ? null : cat.id)}
                >
                  <Text style={{ color: isSelected ? '#000' : colors.primaryText, fontWeight: '500' }}>{cat.name}</Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>

        {/* Minimalist List */}
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderSectionHeader={({ section: { title } }) => (
            <Text style={[styles.sectionHeader, { color: colors.secondaryText }]}>{title}</Text>
          )}
          renderItem={({ item, index, section }) => {
            const cat = categories.find(c => c.id === item.category_id);
            const isLast = index === section.data.length - 1;
            return (
              <ExpenseRow 
                expense={item} 
                category={cat} 
                onPress={() => setSelectedExpenseId(item.id)} 
                isLast={isLast}
              />
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="receipt-outline" size={48} color={colors.mutedText} />
              <Text style={{ color: colors.mutedText, marginTop: spacing.md }}>No expenses found.</Text>
            </View>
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
  container: { flex: 1 },
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  searchContainer: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    zIndex: 10,
  },
  searchBlur: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
  },
  searchInput: {
    flex: 1,
    marginLeft: spacing.sm,
    fontSize: 16,
    outlineWidth: 0,
  },
  filtersWrapper: {
    marginBottom: spacing.md,
  },
  filtersContainer: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(150,150,150,0.3)',
    backgroundColor: 'transparent',
  },
  listContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: 100,
  },
  sectionHeader: {
    ...typography.label,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 100,
  }
});

import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useFocusEffect, Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { colors, spacing, typography, radii } from '../src/theme/theme';
import { GlassView } from '../src/components/ui/GlassView';
import { CategoryDetailsSheet } from '../src/components/ui/CategoryDetailsSheet';

import { CategoryRepository } from '../src/lib/repositories/CategoryRepository';
import { useSession } from '../src/contexts/SessionContext';
import { LocalCategory } from '../src/types/database';

export default function ManageCategoriesScreen() {
  const [systemCategories, setSystemCategories] = useState<LocalCategory[]>([]);
  const [userCategories, setUserCategories] = useState<LocalCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<LocalCategory | null>(null);
  const [isSheetVisible, setIsSheetVisible] = useState(false);
  const { userId } = useSession();

  const load = useCallback(() => {
    const catRepo = new CategoryRepository(userId);
    setSystemCategories(catRepo.listSystemCategories());
    setUserCategories(catRepo.listUserCategories());
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const activeCategories = useMemo(() => {
    return [...systemCategories, ...userCategories];
  }, [systemCategories, userCategories]);

  const handleAdd = () => {
    setSelectedCategory(null);
    setIsSheetVisible(true);
  };

  const handleEdit = (cat: LocalCategory) => {
    if (cat.is_system) return; // Cannot edit system categories
    setSelectedCategory(cat);
    setIsSheetVisible(true);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.header}>
        <Text style={styles.title}>Manage Categories</Text>
        <Pressable onPress={handleAdd} style={styles.addButton}>
          <Ionicons name="add" size={24} color={colors.accent} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.sectionTitle}>Custom Categories</Text>
        {userCategories.length === 0 ? (
          <Text style={styles.emptyText}>No custom categories yet.</Text>
        ) : (
          <GlassView radius={radii.lg} style={styles.card}>
            {userCategories.map((cat, idx) => (
              <Pressable
                key={cat.id}
                onPress={() => handleEdit(cat)}
                style={({ pressed }) => [
                  styles.row,
                  idx < userCategories.length - 1 && styles.rowDivider,
                  pressed && { opacity: 0.7 },
                ]}
              >
                <View style={styles.rowLeft}>
                  {cat.icon ? <Text style={styles.icon}>{cat.icon}</Text> : null}
                  <Text style={styles.rowLabel}>{cat.name}</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.mutedText} />
              </Pressable>
            ))}
          </GlassView>
        )}

        <Text style={[styles.sectionTitle, { marginTop: spacing.xxl }]}>System Categories</Text>
        <GlassView radius={radii.lg} style={styles.card}>
          {systemCategories.map((cat, idx) => (
            <View
              key={cat.id}
              style={[
                styles.row,
                idx < systemCategories.length - 1 && styles.rowDivider,
              ]}
            >
              <View style={styles.rowLeft}>
                {cat.icon ? <Text style={styles.icon}>{cat.icon}</Text> : null}
                <Text style={styles.rowLabel}>{cat.name}</Text>
              </View>
              <Text style={styles.systemBadge}>Default</Text>
            </View>
          ))}
        </GlassView>
      </ScrollView>

      {isSheetVisible && (
        <CategoryDetailsSheet
          visible={isSheetVisible}
          categoryToEdit={selectedCategory}
          activeCategories={activeCategories}
          onClose={() => setIsSheetVisible(false)}
          onSaved={load}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    marginBottom: spacing.lg,
  },
  title: {
    color: colors.accent,
    ...typography.display,
    fontSize: 28,
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(245, 197, 66, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { paddingBottom: spacing.xxxl },
  sectionTitle: {
    color: colors.mutedText,
    ...typography.label,
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.sm,
  },
  card: {
    marginHorizontal: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 52,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.glassBorder,
  },
  rowLabel: {
    color: colors.accent,
    ...typography.body,
  },
  icon: {
    fontSize: 18,
    marginRight: spacing.sm,
  },
  systemBadge: {
    color: colors.mutedText,
    ...typography.caption,
    fontSize: 12,
  },
  emptyText: {
    color: colors.mutedText,
    ...typography.body,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
});

import React, { useCallback, useMemo, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useFocusEffect, Stack, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../src/contexts/ThemeContext';
import { spacing, radii } from '../src/theme';
import { GlassView } from '../src/components/ui/GlassView';
import { CategoryDetailsSheet } from '../src/components/ui/CategoryDetailsSheet';
import { Text } from '../src/components/ui/Text';
import { AmbientBackground } from '../src/components/ui/AmbientBackground';
import { CategoryRepository } from '../src/lib/repositories/CategoryRepository';
import { useSession } from '../src/contexts/SessionContext';
import { LocalCategory } from '../src/types/database';

export default function ManageCategoriesScreen() {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const [systemCategories, setSystemCategories] = useState<LocalCategory[]>([]);
  const [userCategories, setUserCategories] = useState<LocalCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<LocalCategory | null>(null);
  const [isSheetVisible, setIsSheetVisible] = useState(false);
  const { userId } = useSession();

  const load = useCallback(() => {
    if (!userId) return;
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
    if (cat.is_system) return;
    setSelectedCategory(cat);
    setIsSheetVisible(true);
  };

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
          <View style={{ flex: 1 }}>
            <Text variant="h2" color={colors.primaryText}>
              Manage Categories
            </Text>
            <Text variant="caption" color={colors.secondaryText}>
              Customize categories and icon representations
            </Text>
          </View>
          <TouchableOpacity
            onPress={handleAdd}
            style={[styles.addBtn, { backgroundColor: colors.accent }]}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Add custom category"
          >
            <Ionicons name="add" size={22} color={colors.textOnAccent} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* User Categories */}
          <Text variant="label" color={colors.secondaryText} style={styles.sectionTitle}>
            CUSTOM CATEGORIES ({userCategories.length})
          </Text>

          {userCategories.length === 0 ? (
            <GlassView style={styles.emptyCard} borderRadius={radii.xl}>
              <Ionicons name="pricetags-outline" size={28} color={colors.mutedText} style={{ marginBottom: 6 }} />
              <Text variant="bodySmall" color={colors.secondaryText}>
                No custom categories yet. Tap the + button to create one!
              </Text>
            </GlassView>
          ) : (
            <GlassView style={styles.card} borderRadius={radii.xl} elevation={1}>
              {userCategories.map((cat, idx) => (
                <View key={cat.id}>
                  <TouchableOpacity
                    onPress={() => handleEdit(cat)}
                    style={styles.row}
                    activeOpacity={0.7}
                  >
                    <View style={styles.rowLeft}>
                      <View style={[styles.iconBox, { backgroundColor: colors.accentSoft }]}>
                        <Text style={styles.iconText}>{cat.icon || '🏷️'}</Text>
                      </View>
                      <Text variant="body" weight="600" color={colors.primaryText}>
                        {cat.name}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={colors.mutedText} />
                  </TouchableOpacity>
                  {idx < userCategories.length - 1 && (
                    <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
                  )}
                </View>
              ))}
            </GlassView>
          )}

          {/* System Categories */}
          <Text variant="label" color={colors.secondaryText} style={[styles.sectionTitle, { marginTop: spacing.xl }]}>
            DEFAULT SYSTEM CATEGORIES ({systemCategories.length})
          </Text>
          <GlassView style={styles.card} borderRadius={radii.xl} elevation={1}>
            {systemCategories.map((cat, idx) => (
              <View key={cat.id}>
                <View style={styles.row}>
                  <View style={styles.rowLeft}>
                    <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : colors.surfaceSecondary }]}>
                      <Text style={styles.iconText}>{cat.icon || '📦'}</Text>
                    </View>
                    <Text variant="body" weight="600" color={colors.primaryText}>
                      {cat.name}
                    </Text>
                  </View>
                  <View style={[styles.systemBadge, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : colors.surfaceSecondary }]}>
                    <Text variant="caption" color={colors.mutedText}>
                      System
                    </Text>
                  </View>
                </View>
                {idx < systemCategories.length - 1 && (
                  <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
                )}
              </View>
            ))}
          </GlassView>

          <View style={{ height: 60 }} />
        </ScrollView>
      </SafeAreaView>

      <CategoryDetailsSheet
        visible={isSheetVisible}
        categoryToEdit={selectedCategory}
        activeCategories={activeCategories}
        onClose={() => setIsSheetVisible(false)}
        onSaved={load}
      />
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
    marginBottom: spacing.md,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.md,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 60,
  },
  sectionTitle: {
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: spacing.xs + 2,
    marginLeft: spacing.xs,
  },
  card: {
    paddingHorizontal: spacing.md,
  },
  emptyCard: {
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  iconText: {
    fontSize: 18,
  },
  systemBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
});

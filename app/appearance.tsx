import React from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../src/components/ui/Text';
import { spacing, radii, ACCENT_PALETTES, AccentKey } from '../src/theme';
import { router } from 'expo-router';
import { useTheme, ThemeMode } from '../src/contexts/ThemeContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GlassView } from '../src/components/ui/GlassView';
import { AmbientBackground } from '../src/components/ui/AmbientBackground';

export default function AppearanceScreen() {
  const {
    themeMode,
    setThemeMode,
    accentKey,
    setAccentKey,
    colors,
    isDark,
    accent,
  } = useTheme();

  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/settings');
    }
  };

  const themeOptions: { label: string; value: ThemeMode; icon: keyof typeof Ionicons.glyphMap; desc: string }[] = [
    { label: 'System', value: 'system', icon: 'phone-portrait-outline', desc: 'Sync with OS settings' },
    { label: 'Dark Mode', value: 'dark', icon: 'moon-outline', desc: 'Obsidian & deep black' },
    { label: 'Light Mode', value: 'light', icon: 'sunny-outline', desc: 'Crisp pearl & clean light' },
  ];

  const accentKeys = Object.keys(ACCENT_PALETTES) as AccentKey[];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AmbientBackground />
      <SafeAreaView style={styles.safe} edges={['top']}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={[styles.backBtn, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : colors.surfaceSecondary }]}
            onPress={handleClose}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={20} color={colors.primaryText} />
          </TouchableOpacity>
          <View>
            <Text variant="h2" color={colors.primaryText}>
              Appearance & Colors
            </Text>
            <Text variant="caption" color={colors.secondaryText}>
              Personalize theme and visual accents
            </Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Live Preview Card */}
          <View style={styles.section}>
            <Text variant="label" color={colors.secondaryText} style={styles.sectionTitle}>
              LIVE PREVIEW
            </Text>
            <GlassView style={styles.previewCard} borderRadius={radii.xl} elevation={2}>
              <View style={styles.previewTop}>
                <View>
                  <Text variant="caption" color={colors.mutedText}>
                    Monthly Spending
                  </Text>
                  <Text variant="amountLarge" weight="700" color={colors.primaryText}>
                    ₹18,450.00
                  </Text>
                </View>
                <View style={[styles.previewBadge, { backgroundColor: colors.accentSoft }]}>
                  <Text variant="caption" weight="700" color={colors.accent}>
                    {accent.name}
                  </Text>
                </View>
              </View>

              {/* Progress bar */}
              <View style={[styles.previewTrack, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' }]}>
                <View style={[styles.previewFill, { backgroundColor: colors.accent, width: '68%' }]} />
              </View>

              <View style={styles.previewBottom}>
                <Text variant="caption" color={colors.secondaryText}>
                  Budget ₹25,000 • 68% utilized
                </Text>
                <TouchableOpacity
                  style={[styles.previewAction, { backgroundColor: colors.accent }]}
                  activeOpacity={0.9}
                >
                  <Text variant="caption" weight="700" color={colors.textOnAccent}>
                    Add Expense
                  </Text>
                </TouchableOpacity>
              </View>
            </GlassView>
          </View>

          {/* Theme Mode Selector */}
          <View style={styles.section}>
            <Text variant="label" color={colors.secondaryText} style={styles.sectionTitle}>
              THEME MODE
            </Text>
            <View style={styles.themeGrid}>
              {themeOptions.map(opt => {
                const isSelected = themeMode === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    style={[
                      styles.themeCard,
                      {
                        backgroundColor: isSelected
                          ? colors.accentSoft
                          : colors.surface,
                        borderColor: isSelected ? colors.accent : colors.borderSubtle,
                      },
                    ]}
                    onPress={() => setThemeMode(opt.value)}
                    activeOpacity={0.8}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: isSelected }}
                  >
                    <View style={styles.themeCardHeader}>
                      <Ionicons
                        name={opt.icon}
                        size={22}
                        color={isSelected ? colors.accent : colors.secondaryText}
                      />
                      {isSelected ? (
                        <Ionicons name="checkmark-circle" size={18} color={colors.accent} />
                      ) : null}
                    </View>
                    <Text
                      variant="body"
                      weight="700"
                      color={isSelected ? colors.accent : colors.primaryText}
                      style={{ marginTop: 8 }}
                    >
                      {opt.label}
                    </Text>
                    <Text variant="caption" color={colors.mutedText} style={{ marginTop: 2 }}>
                      {opt.desc}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Accent Colors Palette */}
          <View style={styles.section}>
            <Text variant="label" color={colors.secondaryText} style={styles.sectionTitle}>
              ACCENT COLOR
            </Text>
            <View style={styles.accentGrid}>
              {accentKeys.map(key => {
                const item = ACCENT_PALETTES[key];
                const isSelected = accentKey === key;

                return (
                  <TouchableOpacity
                    key={key}
                    style={[
                      styles.accentCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: isSelected ? item.color : colors.borderSubtle,
                        borderWidth: isSelected ? 2 : 1,
                      },
                    ]}
                    onPress={() => setAccentKey(key)}
                    activeOpacity={0.8}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: isSelected }}
                  >
                    <View style={[styles.colorCircle, { backgroundColor: item.color }]}>
                      {isSelected ? (
                        <Ionicons name="checkmark" size={18} color={item.textOnAccent} />
                      ) : null}
                    </View>
                    <Text
                      variant="caption"
                      weight={isSelected ? '700' : '500'}
                      color={isSelected ? colors.primaryText : colors.secondaryText}
                      style={{ marginTop: 6 }}
                    >
                      {item.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={{ height: 60 }} />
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
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 60,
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
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  previewCard: {
    padding: spacing.lg,
  },
  previewTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  previewBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  previewTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  previewFill: {
    height: '100%',
    borderRadius: 3,
  },
  previewBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  previewAction: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.md,
  },
  themeGrid: {
    gap: spacing.sm,
  },
  themeCard: {
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
  },
  themeCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  accentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  accentCard: {
    width: '31%',
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.lg,
  },
  colorCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

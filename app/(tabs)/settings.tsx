import React from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AmbientBackground } from '../../src/components/ui/AmbientBackground';
import { Text } from '../../src/components/ui/Text';
import { spacing, radii } from '../../src/theme';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTheme } from '../../src/contexts/ThemeContext';
import { GlassView } from '../../src/components/ui/GlassView';

export default function SettingsScreen() {
  const { colors, isDark, themeMode, accent } = useTheme();

  const themeModeLabel = themeMode === 'system' ? 'System' : themeMode === 'dark' ? 'Dark' : 'Light';

  const sections = [
    {
      title: 'Customization & Budget',
      data: [
        {
          id: 'appearance',
          icon: 'color-palette-outline' as const,
          label: 'Theme & Accent Color',
          value: `${themeModeLabel} • ${accent.name}`,
          action: () => router.push('/appearance'),
        },
        {
          id: 'budget',
          icon: 'wallet-outline' as const,
          label: 'Monthly Budget Target',
          value: 'Configure',
          action: () => router.push('/budget'),
        },
        {
          id: 'categories',
          icon: 'grid-outline' as const,
          label: 'Manage Categories',
          value: 'Custom & Icons',
          action: () => router.push('/manage-categories'),
        },
      ],
    },
    {
      title: 'Automation & Calendar',
      data: [
        {
          id: 'calendar',
          icon: 'calendar-outline' as const,
          label: 'Expense Calendar View',
          value: 'Timeline',
          action: () => router.push('/calendar'),
        },
        {
          id: 'recurring',
          icon: 'repeat-outline' as const,
          label: 'Recurring & Subscriptions',
          value: 'Auto-tracking',
          action: () => router.push('/recurring'),
        },
      ],
    },
    {
      title: 'Data & Privacy',
      data: [
        {
          id: 'export',
          icon: 'cloud-download-outline' as const,
          label: 'Export Data (CSV / JSON)',
          value: 'Download',
          action: () => router.push('/export-data'),
        },
      ],
    },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AmbientBackground />
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Text variant="h1" color={colors.primaryText}>
              Settings
            </Text>
            <Text variant="caption" color={colors.secondaryText}>
              Preferences, styles & data management
            </Text>
          </View>

          {sections.map(section => (
            <View key={section.title} style={styles.sectionContainer}>
              <Text variant="label" color={colors.secondaryText} style={styles.sectionTitle}>
                {section.title}
              </Text>

              <GlassView style={styles.group} borderRadius={radii.xl} elevation={1}>
                {section.data.map((item, index) => (
                  <View key={item.id}>
                    <TouchableOpacity
                      style={styles.row}
                      onPress={item.action}
                      activeOpacity={0.7}
                      accessibilityRole="button"
                      accessibilityLabel={`${item.label}, ${item.value}`}
                    >
                      <View style={styles.rowLeft}>
                        <View
                          style={[
                            styles.iconBubble,
                            {
                              backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : colors.surfaceSecondary,
                              borderColor: colors.borderSubtle,
                            },
                          ]}
                        >
                          <Ionicons name={item.icon} size={18} color={colors.accent} />
                        </View>
                        <Text variant="body" weight="600" color={colors.primaryText}>
                          {item.label}
                        </Text>
                      </View>
                      <View style={styles.rowRight}>
                        {item.value ? (
                          <Text variant="caption" color={colors.mutedText} style={styles.valueText}>
                            {item.value}
                          </Text>
                        ) : null}
                        <Ionicons name="chevron-forward" size={16} color={colors.mutedText} />
                      </View>
                    </TouchableOpacity>
                    {index < section.data.length - 1 && (
                      <View style={[styles.separator, { backgroundColor: colors.borderSubtle }]} />
                    )}
                  </View>
                ))}
              </GlassView>
            </View>
          ))}

          <View style={styles.footerInfo}>
            <Text variant="caption" color={colors.mutedText} align="center">
              Expense Tracker • v1.0.0
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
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
  scrollContent: {
    paddingBottom: 110,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  sectionContainer: {
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  sectionTitle: {
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: spacing.xs + 2,
    marginLeft: spacing.xs,
  },
  group: {
    paddingHorizontal: spacing.md,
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
    flex: 1,
  },
  iconBubble: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
    borderWidth: 1,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  valueText: {
    marginRight: spacing.xs,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
  },
  footerInfo: {
    marginTop: spacing.md,
    alignItems: 'center',
  },
});

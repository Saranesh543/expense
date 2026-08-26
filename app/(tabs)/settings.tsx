import React from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AmbientBackground } from '../../src/components/ui/AmbientBackground';
import { Text } from '../../src/components/ui/Text';
import { typography, spacing } from '../../src/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTheme } from '../../src/contexts/ThemeContext';
import { BlurView } from 'expo-blur';

export default function SettingsScreen() {
  const { colors, isDark } = useTheme();

  const sections = [
    {
      title: 'Preferences',
      data: [
        { id: 'budget', icon: 'wallet-outline', label: 'Monthly budget', value: '₹20,000', action: () => router.push('/budget') },
        { id: 'appearance', icon: 'contrast-outline', label: 'Appearance', value: 'Dark', action: () => router.push('/appearance') },
        { id: 'currency', icon: 'cash-outline', label: 'Currency', value: 'INR', action: () => router.push('/currency') },
      ]
    },
    {
      title: 'Categories',
      data: [
        { id: 'categories', icon: 'grid-outline', label: 'Manage categories', action: () => router.push('/categories') },
      ]
    },
    {
      title: 'Reminders',
      data: [
        { id: 'reminder', icon: 'notifications-outline', label: 'Daily reminder', value: '8:00 PM', action: () => router.push('/daily-reminder') },
        { id: 'recurring', icon: 'repeat-outline', label: 'Recurring expenses', action: () => router.push('/recurring') },
      ]
    }
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AmbientBackground />
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <Text style={{ color: colors.primaryText, ...typography.display, fontSize: 32 }}>Settings</Text>
          </View>

          {sections.map(section => (
            <View key={section.title} style={styles.sectionContainer}>
              <Text style={[styles.sectionTitle, { color: colors.secondaryText }]}>{section.title}</Text>
              
              <BlurView intensity={20} tint={isDark ? 'dark' : 'light'} style={[styles.group, { borderColor: colors.glassBorder }]}>
                {section.data.map((item, index) => (
                  <View key={item.id}>
                    <TouchableOpacity style={styles.row} onPress={item.action}>
                      <View style={styles.rowLeft}>
                        <Ionicons name={item.icon as any} size={22} color={colors.accent} style={styles.icon} />
                        <Text style={[styles.label, { color: colors.primaryText }]}>{item.label}</Text>
                      </View>
                      <View style={styles.rowRight}>
                        {item.value && <Text style={[styles.value, { color: colors.secondaryText }]}>{item.value}</Text>}
                        <Ionicons name="chevron-forward" size={18} color={colors.mutedText} />
                      </View>
                    </TouchableOpacity>
                    {index < section.data.length - 1 && (
                      <View style={[styles.separator, { backgroundColor: colors.glassBorder }]} />
                    )}
                  </View>
                ))}
              </BlurView>
            </View>
          ))}
          
          <View style={{ height: 40 }} />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingBottom: 60 },
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  sectionContainer: {
    marginBottom: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  sectionTitle: {
    ...typography.label,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
    marginLeft: spacing.sm,
  },
  group: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    marginRight: spacing.md,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  value: {
    fontSize: 15,
    marginRight: spacing.xs,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 50, // Indent past the icon
  }
});

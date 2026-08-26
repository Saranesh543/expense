import React from 'react';
import { Tabs, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/contexts/ThemeContext';
import { View, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { useSync } from '../../src/contexts/SyncContext';
import { radii, shadows, spacing } from '../../src/theme';

function QuickAddTabBarButton({ colors }: { colors: any }) {
  return (
    <View style={styles.quickAddContainer}>
      <TouchableOpacity
        activeOpacity={0.88}
        style={[
          styles.quickAddButton,
          {
            backgroundColor: colors.accent,
            shadowColor: colors.accent,
          },
          shadows.glow(colors.accentGlow),
        ]}
        onPress={() => router.push('/modals/quick-add')}
        accessibilityLabel="Add new expense"
        accessibilityRole="button"
      >
        <Ionicons name="add" size={28} color={colors.textOnAccent} />
      </TouchableOpacity>
    </View>
  );
}

export default function TabLayout() {
  const { state: syncState } = useSync();
  const { colors, isDark } = useTheme();

  const getSyncIcon = () => {
    switch (syncState) {
      case 'SYNCED':
        return { name: 'cloud-done-outline' as const, color: colors.success };
      case 'OFFLINE':
        return { name: 'cloud-offline-outline' as const, color: colors.mutedText };
      case 'SYNCING':
        return { name: 'sync-outline' as const, color: colors.accent };
      default:
        return { name: 'cloud-outline' as const, color: colors.mutedText };
    }
  };

  const syncIcon = getSyncIcon();

  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        headerStyle: {
          backgroundColor: colors.background,
          borderBottomColor: colors.borderSubtle,
          borderBottomWidth: StyleSheet.hairlineWidth,
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTitleStyle: {
          color: colors.primaryText,
          fontWeight: '700',
          fontSize: 18,
        },
        headerTintColor: colors.accent,
        tabBarStyle: {
          backgroundColor: colors.navBackground,
          borderTopColor: colors.borderSubtle,
          borderTopWidth: StyleSheet.hairlineWidth,
          elevation: 8,
          height: Platform.OS === 'ios' ? 84 : 64,
          paddingBottom: Platform.OS === 'ios' ? 24 : 8,
          paddingTop: 8,
          shadowColor: '#000000',
          shadowOpacity: isDark ? 0.3 : 0.06,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: -3 },
        },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.mutedText,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarLabel: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'grid' : 'grid-outline'} size={22} color={color} />
          ),
          headerRight: () => (
            <View style={styles.syncIconContainer}>
              <Ionicons
                name={syncIcon.name}
                size={19}
                color={syncIcon.color}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="expenses"
        options={{
          title: 'Expenses',
          tabBarLabel: 'Expenses',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'receipt' : 'receipt-outline'} size={22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="dummy-quick-add"
        options={{
          title: '',
          tabBarLabel: () => null,
          tabBarButton: () => <QuickAddTabBarButton colors={colors} />,
        }}
      />
      <Tabs.Screen
        name="reports"
        options={{
          title: 'Analytics & Reports',
          tabBarLabel: 'Reports',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'pie-chart' : 'pie-chart-outline'} size={22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarLabel: 'Settings',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'options' : 'options-outline'} size={22} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  syncIconContainer: {
    paddingRight: spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickAddContainer: {
    top: -16,
    justifyContent: 'center',
    alignItems: 'center',
    width: 60,
    height: 60,
  },
  quickAddButton: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 52,
    height: 52,
    borderRadius: 26,
  },
});

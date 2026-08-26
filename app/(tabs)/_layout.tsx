import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/contexts/ThemeContext';
import { View, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { router } from 'expo-router';
import { useSync } from '../../src/contexts/SyncContext';

function QuickAddButton({ colors }: { colors: any }) {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      style={[styles.quickAddButton, { backgroundColor: colors.accent }]}
      onPress={() => router.push('/modals/quick-add')}
      accessibilityLabel="Quick Add Expense"
      accessibilityRole="button"
    >
      <Ionicons name="add" size={32} color="#000000" />
    </TouchableOpacity>
  );
}

export default function TabLayout() {
  const { state: syncState } = useSync();
  const { colors } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        headerStyle: {
          backgroundColor: colors.background,
          borderBottomWidth: 0,
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTintColor: colors.accent,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: 0,
          elevation: 0,
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.mutedText,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => <Ionicons name="home-outline" size={24} color={color} />,
          headerRight: () => (
            <View style={styles.syncIconContainer}>
              <Ionicons
                name={syncState === 'SYNCED' ? 'cloud-done-outline' : syncState === 'OFFLINE' ? 'cloud-offline-outline' : 'cloud-outline'}
                size={20}
                color={colors.mutedText}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="expenses"
        options={{
          title: 'Expenses',
          tabBarIcon: ({ color }) => <Ionicons name="list-outline" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="dummy-quick-add"
        options={{
          title: '',
          tabBarIcon: () => null,
          tabBarButton: () => <QuickAddButton colors={colors} />,
        }}
      />
      <Tabs.Screen
        name="reports"
        options={{
          title: 'Reports',
          tabBarIcon: ({ color }) => <Ionicons name="pie-chart-outline" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color }) => <Ionicons name="settings-outline" size={24} color={color} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  syncIconContainer: {
    paddingRight: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickAddButton: {
    top: -15,
    justifyContent: 'center',
    alignItems: 'center',
    width: 60,
    height: 60,
    borderRadius: 30,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 5,
    elevation: 5,
  }
});

import React from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SessionProvider, useSession } from '../src/contexts/SessionContext';
import { SyncProvider } from '../src/contexts/SyncContext';
import { ThemeProvider, useTheme } from '../src/contexts/ThemeContext';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { Text } from '../src/components/ui/Text';
import { colors } from '../src/theme/theme';

function RootNavigation() {
  const segments = useSegments();
  const router = useRouter();
  const { colors: themeColors } = useTheme();




  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: themeColors.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="modals/quick-add"
        options={{
          presentation: 'modal',
          title: 'Quick Add',
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="modals/expense-details"
        options={{
          presentation: 'modal',
          title: 'Expense Details',
          headerShown: false,
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <SessionProvider>
        <SyncProvider>
          <StatusBar style="auto" />
          <RootNavigation />
        </SyncProvider>
      </SessionProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});





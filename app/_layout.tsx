import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SessionProvider } from '../src/contexts/SessionContext';
import { SyncProvider } from '../src/contexts/SyncContext';
import { ThemeProvider, useTheme } from '../src/contexts/ThemeContext';

function RootNavigation() {
  const { colors, isDark } = useTheme();

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'fade_from_bottom',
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
        <Stack.Screen
          name="modals/trend-expanded"
          options={{
            presentation: 'modal',
            title: 'Spending Trend',
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="appearance"
          options={{
            presentation: 'card',
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="budget"
          options={{
            presentation: 'card',
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="calendar"
          options={{
            presentation: 'card',
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="recurring"
          options={{
            presentation: 'card',
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="manage-categories"
          options={{
            presentation: 'card',
            headerShown: false,
          }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <SessionProvider>
        <SyncProvider>
          <RootNavigation />
        </SyncProvider>
      </SessionProvider>
    </ThemeProvider>
  );
}

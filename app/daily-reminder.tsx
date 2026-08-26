import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Switch, Pressable, Platform, Alert, AppState, AppStateStatus } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import * as Linking from 'expo-linking';

import { colors, spacing, typography, radii } from '../src/theme/theme';
import { GlassView } from '../src/components/ui/GlassView';

const STORAGE_KEY = '@daily_reminder_prefs';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function DailyReminderScreen() {
  const router = useRouter();
  const [enabled, setEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState(new Date(new Date().setHours(20, 0, 0, 0))); // 8:00 PM
  const [showPicker, setShowPicker] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState<Notifications.PermissionStatus | null>(null);

  useEffect(() => {
    loadPrefs();
    checkPermissions();

    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        checkPermissions();
      }
    });

    return () => {
      subscription.remove();
    };
  }, []);

  const loadPrefs = async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setEnabled(parsed.enabled);
        if (parsed.time) setReminderTime(new Date(parsed.time));
      }
    } catch (e) {
      console.warn('Failed to load reminder prefs', e);
    }
  };

  const savePrefs = async (newEnabled: boolean, newTime: Date) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ enabled: newEnabled, time: newTime.toISOString() }));
    } catch (e) {
      console.warn('Failed to save reminder prefs', e);
    }
  };

  const checkPermissions = async () => {
    const { status } = await Notifications.getPermissionsAsync();
    setPermissionStatus(status);
  };

  const requestPermissions = async (): Promise<boolean> => {
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') {
      const { status: newStatus } = await Notifications.requestPermissionsAsync();
      status = newStatus;
    }
    setPermissionStatus(status);
    
    if (status !== 'granted') {
      Alert.alert(
        'Permission Denied',
        'Please enable notifications in your device settings to receive daily reminders.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() }
        ]
      );
      return false;
    }
    return true;
  };

  const scheduleNotification = async (time: Date) => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    
    const trigger = new Date(time);
    if (trigger <= new Date()) {
      trigger.setDate(trigger.getDate() + 1);
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Expense Tracker",
        body: "Don't forget to log today's expenses.",
      },
      trigger: {
        hour: time.getHours(),
        minute: time.getMinutes(),
        repeats: true,
      },
    });
  };

  const handleToggle = async (value: boolean) => {
    if (value) {
      const granted = await requestPermissions();
      if (!granted) return; // Stay disabled if permission denied
      
      setEnabled(true);
      await savePrefs(true, reminderTime);
      await scheduleNotification(reminderTime);
    } else {
      setEnabled(false);
      await savePrefs(false, reminderTime);
      await Notifications.cancelAllScheduledNotificationsAsync();
    }
  };

  const handleTimeChange = async (event: any, selectedDate?: Date) => {
    setShowPicker(Platform.OS === 'ios');
    if (selectedDate) {
      setReminderTime(selectedDate);
      await savePrefs(enabled, selectedDate);
      if (enabled) {
        await scheduleNotification(selectedDate);
      }
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.header}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} style={styles.backBtn} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={colors.accent} />
        </Pressable>
        <Text style={styles.title}>Daily Reminder</Text>
      </View>

      <View style={styles.content}>
        <GlassView radius={radii.lg} style={styles.card}>
          <View style={[styles.row, styles.rowDivider]}>
            <View>
              <Text style={styles.rowLabel}>Enable reminders</Text>
              {permissionStatus === 'denied' && (
                <Text style={styles.permissionWarning}>Notifications blocked by device</Text>
              )}
            </View>
            <Switch
              value={enabled}
              onValueChange={handleToggle}
              trackColor={{ false: colors.glassFill, true: colors.accent }}
              thumbColor={Platform.OS === 'android' ? colors.accent : undefined}
            />
          </View>
          
          <Pressable 
            style={[styles.row, !enabled && { opacity: 0.5 }]} 
            disabled={!enabled}
            onPress={() => setShowPicker(true)}
          >
            <Text style={styles.rowLabel}>Reminder time</Text>
            <View style={styles.timeWrap}>
              <Text style={styles.timeText}>
                {reminderTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>
          </Pressable>
        </GlassView>
        
        <Text style={styles.footerText}>
          We'll send you a gentle reminder to log your daily expenses. You can turn this off at any time.
        </Text>

        {showPicker && (
          <DateTimePicker
            value={reminderTime}
            mode="time"
            display="default"
            onChange={handleTimeChange}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    marginBottom: spacing.xl,
  },
  backBtn: {
    marginRight: spacing.lg,
  },
  title: {
    color: colors.accent,
    ...typography.display,
    fontSize: 24,
  },
  content: {
    paddingHorizontal: spacing.xl,
  },
  card: {
    paddingHorizontal: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 60,
    paddingVertical: spacing.sm,
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.glassBorder,
  },
  rowLabel: {
    color: colors.accent,
    ...typography.body,
    fontSize: 16,
  },
  timeWrap: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.sm,
  },
  timeText: {
    color: colors.accent,
    ...typography.body,
  },
  footerText: {
    color: colors.mutedText,
    ...typography.caption,
    marginTop: spacing.lg,
    paddingHorizontal: spacing.sm,
  },
  permissionWarning: {
    color: colors.danger,
    fontSize: 12,
    marginTop: 2,
  },
});

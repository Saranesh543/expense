import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Switch, TouchableOpacity, Platform, Alert, AppState, AppStateStatus } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import * as Linking from 'expo-linking';

import { useTheme } from '../src/contexts/ThemeContext';
import { spacing, radii } from '../src/theme';
import { GlassView } from '../src/components/ui/GlassView';
import { Text } from '../src/components/ui/Text';
import { AmbientBackground } from '../src/components/ui/AmbientBackground';

const STORAGE_KEY = '@daily_reminder_prefs';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function DailyReminderScreen() {
  const { colors, isDark } = useTheme();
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
      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ enabled: newEnabled, time: newTime.toISOString() })
      );
    } catch (e) {
      console.warn('Failed to save reminder prefs', e);
    }
  };

  const checkPermissions = async () => {
    try {
      const settings = await Notifications.getPermissionsAsync();
      setPermissionStatus(settings.status);
    } catch (e) {
      console.warn('Failed to get notification permissions', e);
    }
  };

  const requestPermissions = async () => {
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      setPermissionStatus(status);
      return status === Notifications.PermissionStatus.GRANTED;
    } catch (e) {
      console.warn('Failed to request permissions', e);
      return false;
    }
  };

  const scheduleNotification = async (time: Date) => {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();

      const hours = time.getHours();
      const minutes = time.getMinutes();

      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Daily Expense Log Reminder 💸',
          body: "Don't forget to track your spending today to stay within budget!",
        },
        trigger: {
          hour: hours,
          minute: minutes,
          repeats: true,
        } as any,
      });
    } catch (e) {
      console.warn('Failed to schedule notification', e);
    }
  };

  const handleToggle = async (val: boolean) => {
    if (val) {
      let granted = permissionStatus === Notifications.PermissionStatus.GRANTED;
      if (!granted) {
        granted = await requestPermissions();
      }

      if (!granted) {
        Alert.alert(
          'Notifications Required',
          'Please enable notifications for Expense Tracker in your device system settings to receive daily reminders.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => Linking.openSettings() },
          ]
        );
        setEnabled(false);
        savePrefs(false, reminderTime);
        return;
      }

      setEnabled(true);
      savePrefs(true, reminderTime);
      await scheduleNotification(reminderTime);
    } else {
      setEnabled(false);
      savePrefs(false, reminderTime);
      await Notifications.cancelAllScheduledNotificationsAsync();
    }
  };

  const handleTimeChange = (event: any, selectedDate?: Date) => {
    setShowPicker(Platform.OS === 'ios');
    if (selectedDate) {
      setReminderTime(selectedDate);
      if (enabled) {
        savePrefs(true, selectedDate);
        scheduleNotification(selectedDate);
      } else {
        savePrefs(false, selectedDate);
      }
    }
  };

  const formatTime = (d: Date) => {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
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
          <View>
            <Text variant="h2" color={colors.primaryText}>
              Daily Reminders
            </Text>
            <Text variant="caption" color={colors.secondaryText}>
              Keep your financial logs accurate and complete
            </Text>
          </View>
        </View>

        <View style={styles.content}>
          <GlassView style={styles.card} borderRadius={radii.xl} elevation={1}>
            {/* Toggle Row */}
            <View style={styles.row}>
              <View style={styles.rowLeft}>
                <View style={[styles.iconBox, { backgroundColor: colors.accentSoft }]}>
                  <Ionicons name="notifications-outline" size={20} color={colors.accent} />
                </View>
                <View>
                  <Text variant="body" weight="600" color={colors.primaryText}>
                    Enable Daily Reminder
                  </Text>
                  <Text variant="caption" color={colors.secondaryText}>
                    Receive an alert to record daily spending
                  </Text>
                </View>
              </View>
              <Switch
                value={enabled}
                onValueChange={handleToggle}
                trackColor={{ false: colors.borderSubtle, true: colors.accent }}
                thumbColor={isDark ? '#FFF' : '#FFF'}
              />
            </View>

            {/* Time Picker Row */}
            {enabled && (
              <>
                <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
                <TouchableOpacity
                  style={styles.timeRow}
                  onPress={() => setShowPicker(true)}
                  activeOpacity={0.7}
                >
                  <View style={styles.rowLeft}>
                    <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : colors.surfaceSecondary }]}>
                      <Ionicons name="time-outline" size={20} color={colors.primaryText} />
                    </View>
                    <Text variant="body" weight="600" color={colors.primaryText}>
                      Notification Time
                    </Text>
                  </View>
                  <View style={[styles.timeBadge, { backgroundColor: colors.accentSoft }]}>
                    <Text variant="bodySmall" weight="700" color={colors.accent}>
                      {formatTime(reminderTime)}
                    </Text>
                  </View>
                </TouchableOpacity>
              </>
            )}
          </GlassView>

          {showPicker && (
            <DateTimePicker
              value={reminderTime}
              mode="time"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleTimeChange}
            />
          )}

          <GlassView style={styles.tipCard} borderRadius={radii.xl}>
            <Ionicons name="bulb-outline" size={22} color={colors.accent} style={{ marginBottom: 6 }} />
            <Text variant="bodySmall" color={colors.secondaryText} style={{ textAlign: 'center' }}>
              Setting your reminder around 8:00 PM helps you capture cash purchases and offline transactions before ending the day.
            </Text>
          </GlassView>
        </View>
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
  content: {
    paddingHorizontal: spacing.lg,
  },
  card: {
    padding: spacing.md,
    marginBottom: spacing.xl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: spacing.sm,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  timeBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radii.pill,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: spacing.sm,
  },
  tipCard: {
    padding: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

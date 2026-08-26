import * as Notifications from 'expo-notifications';
import { Platform, Alert } from 'react-native';
import * as Linking from 'expo-linking';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@daily_reminder_prefs';

export async function setupNotificationHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('daily-reminders', {
      name: 'Daily Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }
}

export async function requestNotificationPermissions(): Promise<boolean> {
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    const { status: newStatus } = await Notifications.requestPermissionsAsync();
    status = newStatus;
  }
  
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
}

export async function checkNotificationPermissionStatus(): Promise<Notifications.PermissionStatus> {
  const { status } = await Notifications.getPermissionsAsync();
  return status;
}

export async function scheduleDailyReminder(time: Date): Promise<void> {
  try {
    await cancelDailyReminder();
    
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
        type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
        hour: trigger.getHours(),
        minute: trigger.getMinutes(),
        repeats: true,
      },
    });
  } catch (e) {
    console.warn('Failed to schedule notification', e);
    Alert.alert('Reminder Error', 'We could not schedule the reminder. Please ensure notifications are allowed for this app.');
    throw e;
  }
}

export async function cancelDailyReminder(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

export async function getReminderPrefs(): Promise<{ enabled: boolean; time: Date }> {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return {
        enabled: parsed.enabled,
        time: parsed.time ? new Date(parsed.time) : new Date(new Date().setHours(20, 0, 0, 0)),
      };
    }
  } catch (e) {
    console.warn('Failed to load reminder prefs', e);
  }
  return { enabled: false, time: new Date(new Date().setHours(20, 0, 0, 0)) };
}

export async function saveReminderPrefs(enabled: boolean, time: Date): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ enabled, time: time.toISOString() }));
  } catch (e) {
    console.warn('Failed to save reminder prefs', e);
  }
}

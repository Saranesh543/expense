import { AppSettings } from '../types';

export const NotificationManager = {
  isSupported(): boolean {
    return typeof window !== 'undefined' && 'Notification' in window;
  },

  getPermission(): NotificationPermission | 'unsupported' {
    if (!this.isSupported()) return 'unsupported';
    return Notification.permission;
  },

  async requestPermission(): Promise<NotificationPermission | 'unsupported'> {
    if (!this.isSupported()) return 'unsupported';
    try {
      const permission = await Notification.requestPermission();
      return permission;
    } catch (e) {
      console.error('Failed to request notification permission', e);
      return 'denied';
    }
  },

  async sendNativeNotification(title: string, options?: NotificationOptions): Promise<boolean> {
    if (!this.isSupported() || Notification.permission !== 'granted') {
      return false;
    }

    try {
      // Prefer service worker registration if available for modern mobile PWA notifications
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.getRegistration();
        if (registration && registration.showNotification) {
          await registration.showNotification(title, {
            icon: '/assets/icon.png',
            badge: '/assets/favicon.png',
            ...options,
          });
          return true;
        }
      }

      // Fallback to standard window Notification
      const notification = new Notification(title, {
        icon: '/assets/icon.png',
        ...options,
      });

      notification.onclick = () => {
        window.focus();
        notification.close();
      };

      return true;
    } catch (err) {
      console.warn('Native notification failed, falling back to in-app toast', err);
      return false;
    }
  },

  sendDailyExpenseReminder(settings: AppSettings, todaySpent: number, todayCount: number): boolean {
    const symbol = settings.currencySymbol || '₹';
    const title = "📝 Time to log today's expenses!";
    const body = todayCount === 0
      ? "You haven't logged any expenses yet today. Take 15 seconds to keep your Budget Guardian up to date!"
      : `You've recorded ${symbol}${todaySpent.toFixed(0)} (${todayCount} ${todayCount === 1 ? 'item' : 'items'}) so far. Any other purchases to log today?`;

    this.sendNativeNotification(title, {
      body,
      tag: 'daily-expense-reminder',
    });

    return true;
  },

  checkScheduledReminder(
    settings: AppSettings, 
    todaySpent: number, 
    todayCount: number
  ): { shouldRemind: boolean; reason: string } {
    if (settings.enableNotifications === false || settings.enableDailyReminder === false) {
      return { shouldRemind: false, reason: 'Notifications disabled in settings' };
    }

    const now = new Date();
    const todayStr = now.toDateString();
    const lastSent = localStorage.getItem('expense_last_reminder_date');

    if (lastSent === todayStr) {
      return { shouldRemind: false, reason: 'Reminder already triggered today' };
    }

    // Parse reminder time (e.g., "20:00")
    const reminderTime = settings.dailyReminderTime || '20:00';
    const [targetHour, targetMinute] = reminderTime.split(':').map(Number);

    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();

    const currentTotalMinutes = currentHour * 60 + currentMinute;
    const targetTotalMinutes = (targetHour || 20) * 60 + (targetMinute || 0);

    // Trigger if current time has reached or passed the scheduled reminder time
    if (currentTotalMinutes >= targetTotalMinutes) {
      localStorage.setItem('expense_last_reminder_date', todayStr);
      this.sendDailyExpenseReminder(settings, todaySpent, todayCount);
      return { shouldRemind: true, reason: `Reached scheduled time ${reminderTime}` };
    }

    return { shouldRemind: false, reason: 'Scheduled time not yet reached' };
  }
};

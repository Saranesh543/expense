import { Category, Expense, RecurringExpense, AppSettings, GoogleSheetsConfig } from '../types';

const STORAGE_KEYS = {
  EXPENSES: 'expense_tracker_expenses_v2',
  CATEGORIES: 'expense_tracker_categories_v2',
  RECURRING: 'expense_tracker_recurring_v2',
  SETTINGS: 'expense_tracker_settings_v2',
  SHEETS: 'expense_tracker_sheets_v2',
};

export const DEFAULT_SHEETS_CONFIG: GoogleSheetsConfig = {
  spreadsheetId: null,
  spreadsheetTitle: '',
  sheetName: 'Expenses',
  spreadsheetUrl: '',
  autoSync: false,
  lastSyncedAt: null,
};

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat_food', name: 'Food & Dining', icon: 'Utensils', color: '#F0A83A', isSystem: true, budgetLimit: 0, createdAt: new Date().toISOString() },
  { id: 'cat_transport', name: 'Transport', icon: 'Car', color: '#D94B4B', isSystem: true, budgetLimit: 0, createdAt: new Date().toISOString() },
  { id: 'cat_shopping', name: 'Shopping', icon: 'ShoppingBag', color: '#E91E63', isSystem: true, budgetLimit: 0, createdAt: new Date().toISOString() },
  { id: 'cat_entertainment', name: 'Entertainment', icon: 'Film', color: '#9C27B0', isSystem: true, budgetLimit: 0, createdAt: new Date().toISOString() },
  { id: 'cat_utilities', name: 'Utilities & Bills', icon: 'Zap', color: '#FFC107', isSystem: true, budgetLimit: 0, createdAt: new Date().toISOString() },
  { id: 'cat_health', name: 'Health & Medical', icon: 'HeartPulse', color: '#4CAF50', isSystem: true, budgetLimit: 0, createdAt: new Date().toISOString() },
  { id: 'cat_groceries', name: 'Groceries', icon: 'ShoppingCart', color: '#00BCD4', isSystem: true, budgetLimit: 0, createdAt: new Date().toISOString() },
  { id: 'cat_subscriptions', name: 'Subscriptions', icon: 'Repeat', color: '#6366F1', isSystem: true, budgetLimit: 0, createdAt: new Date().toISOString() },
];

export const DEFAULT_SETTINGS: AppSettings = {
  monthlyBudget: 0,
  dailySpendingLimit: 0,
  currency: 'INR',
  currencySymbol: '₹',
  theme: 'dark',
  accentColor: '#FFC107',
  dailyReminderTime: '20:00',
  enableDailyReminder: true,
  enableNotifications: true,
  enableDailyNotifications: true,
  userName: '',
};

// Storage Helper API - Pure production data layer with no sample or mock data
export const Storage = {
  getCategories(): Category[] {
    try {
      const item = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
      if (!item) {
        localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(DEFAULT_CATEGORIES));
        return DEFAULT_CATEGORIES;
      }
      return JSON.parse(item);
    } catch {
      return DEFAULT_CATEGORIES;
    }
  },

  saveCategories(categories: Category[]) {
    try {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
    } catch (e) {
      console.error('Failed to save categories', e);
    }
  },

  getExpenses(): Expense[] {
    try {
      const item = localStorage.getItem(STORAGE_KEYS.EXPENSES);
      if (!item) {
        return [];
      }
      return JSON.parse(item);
    } catch {
      return [];
    }
  },

  saveExpenses(expenses: Expense[]) {
    try {
      localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
    } catch (e) {
      console.error('Failed to save expenses', e);
    }
  },

  getRecurring(): RecurringExpense[] {
    try {
      const item = localStorage.getItem(STORAGE_KEYS.RECURRING);
      if (!item) {
        return [];
      }
      return JSON.parse(item);
    } catch {
      return [];
    }
  },

  saveRecurring(recurring: RecurringExpense[]) {
    try {
      localStorage.setItem(STORAGE_KEYS.RECURRING, JSON.stringify(recurring));
    } catch (e) {
      console.error('Failed to save recurring', e);
    }
  },

  getSettings(): AppSettings {
    try {
      const item = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (!item) {
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
        return DEFAULT_SETTINGS;
      }
      return { ...DEFAULT_SETTINGS, ...JSON.parse(item) };
    } catch {
      return DEFAULT_SETTINGS;
    }
  },

  saveSettings(settings: AppSettings) {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch (e) {
      console.error('Failed to save settings', e);
    }
  },

  getGoogleSheetsConfig(): GoogleSheetsConfig {
    try {
      const item = localStorage.getItem(STORAGE_KEYS.SHEETS);
      if (!item) {
        return DEFAULT_SHEETS_CONFIG;
      }
      return { ...DEFAULT_SHEETS_CONFIG, ...JSON.parse(item) };
    } catch {
      return DEFAULT_SHEETS_CONFIG;
    }
  },

  saveGoogleSheetsConfig(config: Partial<GoogleSheetsConfig>) {
    try {
      const current = this.getGoogleSheetsConfig();
      const updated = { ...current, ...config };
      localStorage.setItem(STORAGE_KEYS.SHEETS, JSON.stringify(updated));
      return updated;
    } catch (e) {
      console.error('Failed to save sheets config', e);
      return DEFAULT_SHEETS_CONFIG;
    }
  },

  clearAllData() {
    try {
      localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.RECURRING, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(DEFAULT_CATEGORIES));
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
    } catch (e) {
      console.error('Failed to reset', e);
    }
  }
};

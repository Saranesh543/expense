export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  isSystem: boolean;
  budgetLimit?: number; // In main currency units (e.g., INR)
  createdAt: string;
}

export interface Expense {
  id: string;
  amount: number; // in cents/paise (amount * 100) or standard integer
  currency: string;
  categoryId: string;
  merchant: string;
  paymentMethod: 'UPI' | 'Credit Card' | 'Debit Card' | 'Cash' | 'Net Banking' | 'Other';
  note?: string;
  transactionDate: string; // ISO String
  createdAt: string;
  isArchived?: boolean;
}

export interface RecurringExpense {
  id: string;
  amount: number; // in paise (cents)
  currency: string;
  categoryId: string;
  merchant: string;
  note?: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  startDate: string;
  nextOccurrence: string;
  isActive: boolean;
  createdAt: string;
}

export interface AppSettings {
  monthlyBudget: number; // In main currency (e.g., 20000)
  dailySpendingLimit?: number; // In main currency (e.g., 1000). 0 or undefined for auto/safe allowance
  currency: string; // 'INR' | 'USD' | 'EUR' | 'GBP'
  currencySymbol: string; // '₹', '$', '€', '£'
  theme: 'dark' | 'light' | 'oled';
  accentColor: string; // '#FFC107' (Amber), '#10B981' (Emerald), '#6366F1' (Indigo), '#EC4899' (Pink), '#3B82F6' (Blue)
  dailyReminderTime: string; // "20:00"
  enableDailyReminder?: boolean; // Auto notification reminder for updating today's expense
  enableNotifications: boolean;
  enableDailyNotifications?: boolean; // Setting to toggle daily notifications specifically
  userName: string;
}

export type TabType = 'home' | 'expenses' | 'reports' | 'recurring' | 'advisor' | 'sheets' | 'settings' | 'widget';

export interface GoogleSheetsConfig {
  spreadsheetId: string | null;
  spreadsheetTitle: string;
  sheetName: string;
  spreadsheetUrl: string;
  autoSync: boolean;
  lastSyncedAt: string | null;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
  modelUsed?: string;
  error?: boolean;
}

export type ChatRole = 'advisor' | 'budget_coach' | 'frugal_analyst' | 'wealth_planner';
export type GeminiModelChoice = 'gemini-3.5-flash' | 'gemini-3.1-flash-lite' | 'gemini-3.1-pro-preview';

export type ToastType = 'success' | 'warning' | 'danger' | 'info' | 'guardian';

export interface ToastItem {
  id: string;
  title?: string;
  message: string;
  type?: ToastType;
  actionLabel?: string;
  onAction?: () => void;
  icon?: 'check' | 'shield' | 'alert' | 'info' | 'sparkles';
  duration?: number;
}

export type GuardianStatus = 'healthy' | 'approaching' | 'critical' | 'exceeded' | 'unconfigured';

export interface BudgetGuardianAnalysis {
  status: GuardianStatus;
  monthlyBudget: number;
  monthlySpent: number;
  remainingBudget: number;
  percentUsed: number;
  dayOfMonth: number;
  daysInMonth: number;
  daysRemaining: number;
  dailySafeAllowance: number;
  projectedMonthEndSpend: number;
  isVelocityHigh: boolean;
  alertHeadline: string;
  alertDetails: string;
  categoryAlerts: Array<{
    categoryId: string;
    categoryName: string;
    spent: number;
    limit: number;
    percentUsed: number;
  }>;
  // Daily spending limit tracking feature
  dailySpendingLimit: number;
  isCustomDailyLimit: boolean;
  todaySpent: number;
  todayCount: number;
  dailyRemaining: number;
  dailyPercentUsed: number;
  dailyStatus: GuardianStatus;
  dailyExceeded: boolean;
  dailyAlertHeadline: string;
  dailyAlertDetails: string;
}



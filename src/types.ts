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
  currency: string; // 'INR' | 'USD' | 'EUR' | 'GBP'
  currencySymbol: string; // '₹', '$', '€', '£'
  theme: 'dark' | 'light' | 'oled';
  accentColor: string; // '#FFC107' (Amber), '#10B981' (Emerald), '#6366F1' (Indigo), '#EC4899' (Pink), '#3B82F6' (Blue)
  dailyReminderTime: string; // "20:00"
  enableNotifications: boolean;
  userName: string;
}

export type TabType = 'home' | 'expenses' | 'reports' | 'recurring' | 'settings';

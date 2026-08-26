import { LocalRecurringExpense } from '../../types/database';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';

export class RecurringExpenseRepository {
  private userId: string;
  private storageKey: string;

  constructor(userId: string | null = null) {
    this.userId = userId || 'local_user';
    this.storageKey = `expense_recurring_${this.userId}`;
  }

  private _load(): LocalRecurringExpense[] {
    try {
      const data = localStorage.getItem(this.storageKey);
      if (data) {
        return JSON.parse(data);
      }
    } catch (e) {
      console.warn('Failed to load recurring expenses from localStorage', e);
    }
    return [];
  }

  private _save(expenses: LocalRecurringExpense[]) {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(expenses));
    } catch (e) {
      console.error('Failed to save recurring expenses to localStorage', e);
    }
  }

  getActiveRecurringExpenses(): LocalRecurringExpense[] {
    return this._load().filter(e => e.is_active === 1);
  }

  getAllRecurringExpenses(): LocalRecurringExpense[] {
    return this._load().sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  getRecurringExpense(id: string): LocalRecurringExpense | null {
    const expenses = this._load();
    return expenses.find(e => e.id === id) || null;
  }

  createRecurringExpense(
    expense: Omit<LocalRecurringExpense, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'is_active'>
  ): LocalRecurringExpense {
    const expenses = this._load();
    const now = new Date().toISOString();
    
    const newExpense: LocalRecurringExpense = {
      ...expense,
      id: uuidv4(),
      user_id: this.userId,
      is_active: 1,
      created_at: now,
      updated_at: now,
    };
    
    expenses.push(newExpense);
    this._save(expenses);
    
    return newExpense;
  }

  updateRecurringExpense(
    id: string,
    updates: Partial<Omit<LocalRecurringExpense, 'id' | 'user_id' | 'created_at'>>
  ): LocalRecurringExpense | null {
    const expenses = this._load();
    const index = expenses.findIndex(e => e.id === id);
    if (index === -1) return null;

    const updatedExpense = {
      ...expenses[index],
      ...updates,
      updated_at: new Date().toISOString(),
    };

    expenses[index] = updatedExpense;
    this._save(expenses);

    return updatedExpense;
  }

  deleteRecurringExpense(id: string): void {
    const expenses = this._load();
    const filtered = expenses.filter(e => e.id !== id);
    this._save(filtered);
  }
}

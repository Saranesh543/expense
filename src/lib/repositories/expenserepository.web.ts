import { LocalExpense } from '../../types/database';
import { v4 as uuidv4 } from 'uuid';
import { CreateExpenseParams, UpdateExpenseParams } from './ExpenseRepository';

const STORAGE_KEY = 'expense_app_expenses';

function getStorage(): LocalExpense[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
}

function saveStorage(data: LocalExpense[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {}
}

export class ExpenseRepository {
  private userId: string;

  constructor(userId: string | null = null) {
    this.userId = userId || 'local_user';
  }

  create(params: CreateExpenseParams): LocalExpense {
    const exps = getStorage();
    const now = new Date().toISOString();
    const newExp: LocalExpense = {
      id: uuidv4(),
      user_id: this.userId,
      amount: params.amount,
      currency: 'INR',
      category_id: params.category_id,
      merchant: params.merchant || null,
      payment_method: params.payment_method || null,
      note: params.note || null,
      transaction_date: params.transaction_date,
      client_created_at: now,
      client_updated_at: now,
      server_created_at: null,
      server_updated_at: null,
      version: 1,
      deleted_at: null,
    };
    exps.push(newExp);
    saveStorage(exps);
    return newExp;
  }

  getById(id: string): LocalExpense | null {
    return getStorage().find(e => e.id === id && e.user_id === this.userId && !e.deleted_at) || null;
  }

  list(): LocalExpense[] {
    return getStorage()
      .filter(e => e.user_id === this.userId && !e.deleted_at)
      .sort((a,b) => new Date(b.transaction_date).getTime() - new Date(a.transaction_date).getTime());
  }

  update(id: string, params: UpdateExpenseParams): LocalExpense {
    const exps = getStorage();
    const idx = exps.findIndex(e => e.id === id && e.user_id === this.userId && !e.deleted_at);
    if (idx < 0) throw new Error('Expense not found');
    
    exps[idx] = {
      ...exps[idx],
      amount: params.amount ?? exps[idx].amount,
      category_id: params.category_id ?? exps[idx].category_id,
      merchant: params.merchant !== undefined ? params.merchant : exps[idx].merchant,
      payment_method: params.payment_method !== undefined ? params.payment_method : exps[idx].payment_method,
      note: params.note !== undefined ? params.note : exps[idx].note,
      transaction_date: params.transaction_date ?? exps[idx].transaction_date,
      client_updated_at: new Date().toISOString(),
      version: exps[idx].version + 1,
    };
    saveStorage(exps);
    return exps[idx];
  }

  archive(id: string): void {
    const exps = getStorage();
    const idx = exps.findIndex(e => e.id === id && e.user_id === this.userId && !e.deleted_at);
    if (idx < 0) throw new Error('Expense not found');
    exps[idx].deleted_at = new Date().toISOString();
    saveStorage(exps);
  }

  getRecentExpenses(limit: number = 5): LocalExpense[] {
    return this.list().slice(0, limit);
  }

  getExpensesInRange(startDateIso: string, endDateIso: string): LocalExpense[] {
    return this.list().filter(e => e.transaction_date >= startDateIso && e.transaction_date <= endDateIso);
  }

  getAggregatedTotal(startDateIso: string, endDateIso: string): number {
    return this.getExpensesInRange(startDateIso, endDateIso).reduce((sum, e) => sum + e.amount, 0);
  }

  getTopSpendingCategory(startDateIso: string, endDateIso: string): string | null {
    const expenses = this.getExpensesInRange(startDateIso, endDateIso);
    const totals: Record<string, number> = {};
    expenses.forEach(e => {
      totals[e.category_id] = (totals[e.category_id] || 0) + e.amount;
    });
    const top = Object.entries(totals).sort((a,b) => b[1] - a[1])[0];
    return top ? top[0] : null;
  }
}

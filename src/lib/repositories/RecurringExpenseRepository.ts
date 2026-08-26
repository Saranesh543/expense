import { getDB } from '../db/database';
import { LocalRecurringExpense } from '../../types/database';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';

export class RecurringExpenseRepository {
  private userId: string;

  constructor(userId: string | null = null) {
    this.userId = userId || 'local_user';
  }

  getActiveRecurringExpenses(): LocalRecurringExpense[] {
    const db = getDB();
    return db.getAllSync<LocalRecurringExpense>(
      `SELECT * FROM recurring_expenses WHERE user_id = ? AND is_active = 1`,
      [this.userId]
    );
  }

  getAllRecurringExpenses(): LocalRecurringExpense[] {
    const db = getDB();
    return db.getAllSync<LocalRecurringExpense>(
      `SELECT * FROM recurring_expenses WHERE user_id = ? ORDER BY created_at DESC`,
      [this.userId]
    );
  }

  getRecurringExpense(id: string): LocalRecurringExpense | null {
    const db = getDB();
    return db.getFirstSync<LocalRecurringExpense>(
      `SELECT * FROM recurring_expenses WHERE id = ? AND user_id = ?`,
      [id, this.userId]
    );
  }

  createRecurringExpense(
    expense: Omit<LocalRecurringExpense, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'is_active'>
  ): LocalRecurringExpense {
    const db = getDB();
    const id = uuidv4();
    const now = new Date().toISOString();

    db.runSync(
      `INSERT INTO recurring_expenses (
        id, user_id, amount, currency, category_id, note, frequency, start_date, next_occurrence, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      [
        id,
        this.userId,
        expense.amount,
        expense.currency,
        expense.category_id,
        expense.note || null,
        expense.frequency,
        expense.start_date,
        expense.next_occurrence,
        now,
        now,
      ]
    );

    return this.getRecurringExpense(id)!;
  }

  updateRecurringExpense(
    id: string,
    updates: Partial<Omit<LocalRecurringExpense, 'id' | 'user_id' | 'created_at'>>
  ): LocalRecurringExpense | null {
    const db = getDB();
    const current = this.getRecurringExpense(id);
    if (!current) return null;

    const merged = { ...current, ...updates };
    const now = new Date().toISOString();

    db.runSync(
      `UPDATE recurring_expenses SET 
        amount = ?, currency = ?, category_id = ?, note = ?, frequency = ?, start_date = ?, next_occurrence = ?, is_active = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`,
      [
        merged.amount,
        merged.currency,
        merged.category_id,
        merged.note,
        merged.frequency,
        merged.start_date,
        merged.next_occurrence,
        merged.is_active,
        now,
        id,
        this.userId,
      ]
    );

    return this.getRecurringExpense(id);
  }

  deleteRecurringExpense(id: string): void {
    const db = getDB();
    db.runSync(`DELETE FROM recurring_expenses WHERE id = ? AND user_id = ?`, [id, this.userId]);
  }
}

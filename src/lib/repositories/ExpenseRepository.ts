import { getDB } from '../db/database';
import { LocalExpense } from '../../types/database';
import { v4 as uuidv4 } from 'uuid';
import 'react-native-get-random-values';

export type CreateExpenseParams = {
  amount: number;
  category_id: string;
  merchant?: string;
  payment_method?: string;
  note?: string;
  transaction_date: string;
};

export type UpdateExpenseParams = Partial<CreateExpenseParams>;

export class ExpenseRepository {
  private userId: string;

  constructor(userId: string) {
    if (!userId) throw new Error('User ID is required');
    this.userId = userId;
  }

  create(params: CreateExpenseParams): LocalExpense {
    const db = getDB();
    const id = uuidv4();
    const now = new Date().toISOString();

    db.withTransactionSync(() => {
      db.runSync(
        `INSERT INTO expenses (
          id, user_id, amount, currency, category_id, merchant, payment_method, note, 
          transaction_date, client_created_at, client_updated_at, version
        ) VALUES (?, ?, ?, 'INR', ?, ?, ?, ?, ?, ?, ?, 1)`,
        [
          id,
          this.userId,
          params.amount,
          params.category_id,
          params.merchant || null,
          params.payment_method || null,
          params.note || null,
          params.transaction_date,
          now,
          now
        ]
      );

      const payload = JSON.stringify({
        id,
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
      });

      db.runSync(
        `INSERT INTO mutations (id, user_id, entity_type, entity_id, operation, payload, state, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [uuidv4(), this.userId, 'expense', id, 'INSERT', payload, 'PENDING', now]
      );
    });

    return this.getById(id)!;
  }

  getById(id: string): LocalExpense | null {
    const db = getDB();
    return db.getFirstSync<LocalExpense>(
      `SELECT * FROM expenses WHERE id = ? AND user_id = ? AND deleted_at IS NULL`,
      [id, this.userId]
    ) || null;
  }

  list(): LocalExpense[] {
    const db = getDB();
    return db.getAllSync<LocalExpense>(
      `SELECT * FROM expenses WHERE user_id = ? AND deleted_at IS NULL ORDER BY transaction_date DESC`,
      [this.userId]
    );
  }

  update(id: string, params: UpdateExpenseParams): LocalExpense {
    const db = getDB();
    const now = new Date().toISOString();

    db.withTransactionSync(() => {
      // First, get the current record to ensure it exists and belongs to the user
      const existing = this.getById(id);
      if (!existing) {
        throw new Error('Expense not found');
      }

      const updatedAmount = params.amount ?? existing.amount;
      const updatedCategoryId = params.category_id ?? existing.category_id;
      const updatedMerchant = params.merchant !== undefined ? params.merchant : existing.merchant;
      const updatedPaymentMethod = params.payment_method !== undefined ? params.payment_method : existing.payment_method;
      const updatedNote = params.note !== undefined ? params.note : existing.note;
      const updatedTransactionDate = params.transaction_date ?? existing.transaction_date;

      db.runSync(
        `UPDATE expenses SET 
          amount = ?, 
          category_id = ?, 
          merchant = ?, 
          payment_method = ?, 
          note = ?, 
          transaction_date = ?, 
          client_updated_at = ?
         WHERE id = ? AND user_id = ? AND deleted_at IS NULL`,
        [
          updatedAmount,
          updatedCategoryId,
          updatedMerchant,
          updatedPaymentMethod,
          updatedNote,
          updatedTransactionDate,
          now,
          id,
          this.userId
        ]
      );

      const payload = JSON.stringify({
        id,
        amount: updatedAmount,
        category_id: updatedCategoryId,
        merchant: updatedMerchant,
        payment_method: updatedPaymentMethod,
        note: updatedNote,
        transaction_date: updatedTransactionDate,
        expected_version: existing.version,
      });

      db.runSync(
        `INSERT INTO mutations (id, user_id, entity_type, entity_id, operation, payload, state, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [uuidv4(), this.userId, 'expense', id, 'UPDATE', payload, 'PENDING', now]
      );
    });

    return this.getById(id)!;
  }

  archive(id: string): void {
    const db = getDB();
    const now = new Date().toISOString();

    db.withTransactionSync(() => {
      const existing = this.getById(id);
      if (!existing) {
        throw new Error('Expense not found or already deleted');
      }

      const result = db.runSync(
        `UPDATE expenses SET deleted_at = ?, client_updated_at = ? 
         WHERE id = ? AND user_id = ? AND deleted_at IS NULL`,
        [now, now, id, this.userId]
      );

      if (result.changes === 0) {
        throw new Error('Expense not found or already deleted');
      }

      const payload = JSON.stringify({
        id,
        deleted_at: now,
        expected_version: existing.version,
      });

      db.runSync(
        `INSERT INTO mutations (id, user_id, entity_type, entity_id, operation, payload, state, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [uuidv4(), this.userId, 'expense', id, 'ARCHIVE', payload, 'PENDING', now]
      );
    });
  }
}

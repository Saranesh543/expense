import { getDB } from '../db/database';

export interface UserSettings {
  user_id: string;
  monthly_budget: number | null;
  updated_at: string;
}

export class SettingsRepository {
  private userId: string;

  constructor(userId: string | null = null) {
    this.userId = userId || 'local_user';
  }

  getSettings(): UserSettings {
    const db = getDB();
    const result = db.getFirstSync<UserSettings>(
      `SELECT * FROM user_settings WHERE user_id = ?`,
      [this.userId]
    );

    if (result) {
      return result;
    }

    // Return default settings if none exist
    return {
      user_id: this.userId,
      monthly_budget: null,
      updated_at: new Date().toISOString(),
    };
  }

  setMonthlyBudget(budget: number | null): void {
    const db = getDB();
    const now = new Date().toISOString();
    
    db.withTransactionSync(() => {
      // Upsert
      const existing = db.getFirstSync<{ user_id: string }>(
        `SELECT user_id FROM user_settings WHERE user_id = ?`,
        [this.userId]
      );

      if (existing) {
        db.runSync(
          `UPDATE user_settings SET monthly_budget = ?, updated_at = ? WHERE user_id = ?`,
          [budget, now, this.userId]
        );
      } else {
        db.runSync(
          `INSERT INTO user_settings (user_id, monthly_budget, updated_at) VALUES (?, ?, ?)`,
          [this.userId, budget, now]
        );
      }
    });
  }
}

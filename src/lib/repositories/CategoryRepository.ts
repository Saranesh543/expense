import { getDB } from '../db/database';
import { LocalCategory } from '../../types/database';
import { v4 as uuidv4 } from 'uuid';
import 'react-native-get-random-values';

export class CategoryRepository {
  private userId: string;

  constructor(userId: string) {
    if (!userId) throw new Error('User ID is required');
    this.userId = userId;
  }

  listSystemCategories(): LocalCategory[] {
    const db = getDB();
    return db.getAllSync<LocalCategory>(
      `SELECT * FROM categories WHERE is_system = 1 AND deleted_at IS NULL ORDER BY name ASC`
    );
  }

  listUserCategories(): LocalCategory[] {
    const db = getDB();
    return db.getAllSync<LocalCategory>(
      `SELECT * FROM categories WHERE user_id = ? AND is_system = 0 AND deleted_at IS NULL ORDER BY name ASC`,
      [this.userId]
    );
  }

  createCustomCategory(name: string, icon?: string): LocalCategory {
    const db = getDB();
    const id = uuidv4();
    const now = new Date().toISOString();
    
    db.withTransactionSync(() => {
      db.runSync(
        `INSERT INTO categories (id, user_id, name, icon, is_system, created_at, updated_at) 
         VALUES (?, ?, ?, ?, 0, ?, ?)`,
        [id, this.userId, name, icon || null, now, now]
      );

      const payload = JSON.stringify({
        id,
        user_id: this.userId,
        name,
        icon: icon || null,
        is_system: 0,
        created_at: now,
        updated_at: now,
      });

      db.runSync(
        `INSERT INTO mutations (id, user_id, entity_type, entity_id, operation, payload, state, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [uuidv4(), this.userId, 'category', id, 'INSERT', payload, 'PENDING', now]
      );
    });

    return db.getFirstSync<LocalCategory>(`SELECT * FROM categories WHERE id = ?`, [id])!;
  }

  updateCustomCategory(id: string, name: string, icon?: string): LocalCategory {
    const db = getDB();
    const now = new Date().toISOString();

    db.withTransactionSync(() => {
      const existing = db.getFirstSync<LocalCategory>(
        `SELECT * FROM categories WHERE id = ? AND user_id = ? AND is_system = 0 AND deleted_at IS NULL`,
        [id, this.userId]
      );
      if (!existing) {
        throw new Error('Category not found or cannot be modified');
      }

      const result = db.runSync(
        `UPDATE categories SET name = ?, icon = ?, updated_at = ? 
         WHERE id = ? AND user_id = ? AND is_system = 0 AND deleted_at IS NULL`,
        [name, icon || null, now, id, this.userId]
      );

      if (result.changes === 0) {
        throw new Error('Category not found or cannot be modified');
      }

      const payload = JSON.stringify({
        id,
        name,
        icon: icon || null,
        updated_at: now,
        expected_updated_at: existing.updated_at,
      });

      db.runSync(
        `INSERT INTO mutations (id, user_id, entity_type, entity_id, operation, payload, state, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [uuidv4(), this.userId, 'category', id, 'UPDATE', payload, 'PENDING', now]
      );
    });

    return db.getFirstSync<LocalCategory>(`SELECT * FROM categories WHERE id = ?`, [id])!;
  }

  archiveCustomCategory(id: string): void {
    const db = getDB();
    const now = new Date().toISOString();

    db.withTransactionSync(() => {
      const existing = db.getFirstSync<LocalCategory>(
        `SELECT * FROM categories WHERE id = ? AND user_id = ? AND is_system = 0 AND deleted_at IS NULL`,
        [id, this.userId]
      );
      if (!existing) {
        throw new Error('Category not found or cannot be archived');
      }

      const result = db.runSync(
        `UPDATE categories SET deleted_at = ?, updated_at = ? 
         WHERE id = ? AND user_id = ? AND is_system = 0 AND deleted_at IS NULL`,
        [now, now, id, this.userId]
      );

      if (result.changes === 0) {
        throw new Error('Category not found or cannot be archived');
      }

      const payload = JSON.stringify({
        id,
        deleted_at: now,
        expected_updated_at: existing.updated_at,
      });

      db.runSync(
        `INSERT INTO mutations (id, user_id, entity_type, entity_id, operation, payload, state, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [uuidv4(), this.userId, 'category', id, 'ARCHIVE', payload, 'PENDING', now]
      );
    });
  }
}

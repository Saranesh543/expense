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

  list(): LocalCategory[] {
    const db = getDB();
    return db.getAllSync<LocalCategory>(
      `SELECT * FROM categories WHERE (user_id = ? OR is_system = 1) AND deleted_at IS NULL ORDER BY name ASC`,
      [this.userId]
    );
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
    
    db.runSync(
      `INSERT INTO categories (id, user_id, name, icon, is_system, created_at, updated_at) 
       VALUES (?, ?, ?, ?, 0, ?, ?)`,
      [id, this.userId, name, icon || null, now, now]
    );

    return db.getFirstSync<LocalCategory>(`SELECT * FROM categories WHERE id = ?`, [id])!;
  }

  updateCustomCategory(id: string, name: string, icon?: string): LocalCategory {
    const db = getDB();
    const now = new Date().toISOString();

    const result = db.runSync(
      `UPDATE categories SET name = ?, icon = ?, updated_at = ? 
       WHERE id = ? AND user_id = ? AND is_system = 0 AND deleted_at IS NULL`,
      [name, icon || null, now, id, this.userId]
    );

    if (result.changes === 0) {
      throw new Error('Category not found or cannot be modified');
    }

    return db.getFirstSync<LocalCategory>(`SELECT * FROM categories WHERE id = ?`, [id])!;
  }

  archiveCustomCategory(id: string): void {
    const db = getDB();
    const now = new Date().toISOString();

    const result = db.runSync(
      `UPDATE categories SET deleted_at = ?, updated_at = ? 
       WHERE id = ? AND user_id = ? AND is_system = 0 AND deleted_at IS NULL`,
      [now, now, id, this.userId]
    );

    if (result.changes === 0) {
      throw new Error('Category not found or cannot be archived');
    }
  }
}

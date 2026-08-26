import { LocalCategory } from '../../types/database';
import { v4 as uuidv4 } from 'uuid';

const STORAGE_KEY = 'expense_app_categories';

function getStorage(): LocalCategory[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) {
      const defaultCategories: LocalCategory[] = [
        { id: 'sys_1', user_id: '', name: 'Food', icon: 'fast-food', is_system: 1, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), deleted_at: null },
        { id: 'sys_2', user_id: '', name: 'Transport', icon: 'car', is_system: 1, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), deleted_at: null },
        { id: 'sys_3', user_id: '', name: 'Entertainment', icon: 'film', is_system: 1, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), deleted_at: null },
        { id: 'sys_4', user_id: '', name: 'Utilities', icon: 'bulb', is_system: 1, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), deleted_at: null },
      ];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultCategories));
      return defaultCategories;
    }
    return JSON.parse(data);
  } catch (e) {
    return [];
  }
}

function saveStorage(data: LocalCategory[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {}
}

export class CategoryRepository {
  private userId: string;

  constructor(userId: string | null = null) {
    this.userId = userId || 'local_user';
  }

  listSystemCategories(): LocalCategory[] {
    return getStorage().filter(c => c.is_system === 1 && !c.deleted_at).sort((a,b) => a.name.localeCompare(b.name));
  }

  listUserCategories(): LocalCategory[] {
    return getStorage().filter(c => c.user_id === this.userId && c.is_system === 0 && !c.deleted_at).sort((a,b) => a.name.localeCompare(b.name));
  }

  createCustomCategory(name: string, icon?: string): LocalCategory {
    const cats = getStorage();
    const newCat: LocalCategory = {
      id: uuidv4(),
      user_id: this.userId,
      name,
      icon: icon || null,
      is_system: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      deleted_at: null,
    };
    cats.push(newCat);
    saveStorage(cats);
    return newCat;
  }

  updateCustomCategory(id: string, name: string, icon?: string): LocalCategory {
    const cats = getStorage();
    const idx = cats.findIndex(c => c.id === id && c.user_id === this.userId && !c.deleted_at);
    if (idx < 0) throw new Error('Category not found');
    cats[idx] = { ...cats[idx], name, icon: icon || null, updated_at: new Date().toISOString() };
    saveStorage(cats);
    return cats[idx];
  }

  archiveCustomCategory(id: string): void {
    const cats = getStorage();
    const idx = cats.findIndex(c => c.id === id && c.user_id === this.userId && !c.deleted_at);
    if (idx < 0) throw new Error('Category not found');
    cats[idx].deleted_at = new Date().toISOString();
    saveStorage(cats);
  }

  getAllActiveCategories(): LocalCategory[] {
    return getStorage()
      .filter(c => (c.user_id === this.userId || c.is_system === 1) && !c.deleted_at)
      .sort((a,b) => {
        if (a.is_system !== b.is_system) return b.is_system - a.is_system;
        return a.name.localeCompare(b.name);
      });
  }
}

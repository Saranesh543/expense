import { initDB, getDB, setDBInstance } from '../lib/db/database';
import { CategoryRepository } from '../lib/repositories/CategoryRepository';
import { ExpenseRepository } from '../lib/repositories/ExpenseRepository';
import * as SQLite from 'expo-sqlite';

const USER_A = 'user-a';
const USER_B = 'user-b';

describe('Local Database and Repositories', () => {
  let catRepoA: CategoryRepository;
  let expRepoA: ExpenseRepository;
  let catRepoB: CategoryRepository;
  let expRepoB: ExpenseRepository;

  beforeEach(() => {
    // DB is mocked to memory, but since it's a singleton in database.ts, 
    // we need to reset it for clean state in tests.
    setDBInstance(null);
    initDB();

    // Insert mock system categories
    const db = getDB();
    db.runSync(
      `INSERT INTO categories (id, user_id, name, is_system, created_at, updated_at) VALUES (?, NULL, ?, 1, ?, ?)`,
      ['sys-cat-1', 'Food', new Date().toISOString(), new Date().toISOString()]
    );

    catRepoA = new CategoryRepository(USER_A);
    expRepoA = new ExpenseRepository(USER_A);
    catRepoB = new CategoryRepository(USER_B);
    expRepoB = new ExpenseRepository(USER_B);
  });

  describe('Database Initialization', () => {
    it('is safe to initialize repeatedly', () => {
      expect(() => {
        initDB();
        initDB();
      }).not.toThrow();
    });
  });

  describe('Categories', () => {
    it('lists system categories', () => {
      const sysCats = catRepoA.listSystemCategories();
      expect(sysCats.length).toBe(1);
      expect(sysCats[0].name).toBe('Food');
    });

    it('creates custom categories', () => {
      const cat = catRepoA.createCustomCategory('Travel', 'plane');
      expect(cat.name).toBe('Travel');
      expect(cat.user_id).toBe(USER_A);
      
      const userCats = catRepoA.listUserCategories();
      expect(userCats.length).toBe(1);
    });

    it('updates custom categories', () => {
      const cat = catRepoA.createCustomCategory('Travel');
      const updated = catRepoA.updateCustomCategory(cat.id, 'Vacation', 'beach');
      expect(updated.name).toBe('Vacation');
      expect(updated.icon).toBe('beach');
    });

    it('archives custom categories', () => {
      const cat = catRepoA.createCustomCategory('Travel');
      catRepoA.archiveCustomCategory(cat.id);
      
      const userCats = catRepoA.listUserCategories();
      expect(userCats.length).toBe(0);
    });

    it('prevents cross-user category access', () => {
      const cat = catRepoA.createCustomCategory('Travel');
      expect(() => catRepoB.updateCustomCategory(cat.id, 'Hacked')).toThrow();
      expect(() => catRepoB.archiveCustomCategory(cat.id)).toThrow();
    });
  });

  describe('Expenses', () => {
    it('creates an expense', () => {
      const cat = catRepoA.createCustomCategory('Travel');
      const exp = expRepoA.create({
        amount: 5000,
        category_id: cat.id,
        transaction_date: new Date().toISOString(),
      });
      
      expect(exp.amount).toBe(5000);
      expect(exp.user_id).toBe(USER_A);
      expect(exp.version).toBe(1);
      expect(exp.client_created_at).toBeTruthy();
    });

    it('updates an expense and increments version', () => {
      const cat = catRepoA.createCustomCategory('Travel');
      const exp = expRepoA.create({
        amount: 5000,
        category_id: cat.id,
        transaction_date: new Date().toISOString(),
      });

      const updated = expRepoA.update(exp.id, { amount: 6000 });
      expect(updated.amount).toBe(6000);
      expect(updated.version).toBe(2);
      expect(updated.client_updated_at).not.toBe(exp.client_updated_at);
    });

    it('archives an expense (soft delete)', () => {
      const cat = catRepoA.createCustomCategory('Travel');
      const exp = expRepoA.create({
        amount: 5000,
        category_id: cat.id,
        transaction_date: new Date().toISOString(),
      });

      expRepoA.archive(exp.id);
      expect(expRepoA.list().length).toBe(0);
      
      // Direct query should show it deleted
      const db = getDB();
      const raw = db.getFirstSync<any>('SELECT * FROM expenses WHERE id = ?', [exp.id]);
      expect(raw.deleted_at).toBeTruthy();
      expect(raw.version).toBe(2); // Deleting increments version
    });

    it('prevents cross-user expense access', () => {
      const cat = catRepoA.createCustomCategory('Travel');
      const exp = expRepoA.create({
        amount: 5000,
        category_id: cat.id,
        transaction_date: new Date().toISOString(),
      });

      expect(() => expRepoB.update(exp.id, { amount: 1000 })).toThrow();
      expect(() => expRepoB.archive(exp.id)).toThrow();
      expect(expRepoB.getById(exp.id)).toBeNull();
    });
  });

  describe('History and Transactions', () => {
    it('keeps historical expenses valid when categories are archived', () => {
      const cat = catRepoA.createCustomCategory('Travel');
      const exp = expRepoA.create({
        amount: 5000,
        category_id: cat.id,
        transaction_date: new Date().toISOString(),
      });

      catRepoA.archiveCustomCategory(cat.id);
      
      const retrieved = expRepoA.getById(exp.id);
      expect(retrieved).not.toBeNull();
      expect(retrieved!.category_id).toBe(cat.id);
    });

    it('rolls back completely if a transaction fails', () => {
      const db = getDB();
      
      // Verify row count before
      const countBefore = db.getFirstSync<{c: number}>('SELECT COUNT(*) as c FROM expenses')!.c;

      expect(() => {
        db.withTransactionSync(() => {
          expRepoA.create({
            amount: 5000,
            category_id: 'sys-cat-1',
            transaction_date: new Date().toISOString(),
          });
          
          // Force a failure
          throw new Error('Forced failure');
        });
      }).toThrow('Forced failure');

      // Verify row count remains the same
      const countAfter = db.getFirstSync<{c: number}>('SELECT COUNT(*) as c FROM expenses')!.c;
      expect(countAfter).toBe(countBefore);
    });
  });
});

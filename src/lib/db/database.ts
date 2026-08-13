import * as SQLite from 'expo-sqlite';
import { SCHEMA_SQL } from './schema';

const DB_NAME = 'expense_app.db';

let dbInstance: SQLite.SQLiteDatabase | null = null;

export function getDB(): SQLite.SQLiteDatabase {
  if (!dbInstance) {
    dbInstance = SQLite.openDatabaseSync(DB_NAME);
    // Enforce foreign keys (SQLite disables them by default)
    dbInstance.execSync('PRAGMA foreign_keys = ON;');
  }
  return dbInstance;
}

export const LOCAL_SCHEMA_VERSION = 1;

export function initDB() {
  const db = getDB();
  
  const result = db.getFirstSync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = result ? result.user_version : 0;

  if (currentVersion === LOCAL_SCHEMA_VERSION) {
    return;
  }

  if (currentVersion === 0) {
    db.withTransactionSync(() => {
      db.execSync(SCHEMA_SQL);
      db.execSync(`PRAGMA user_version = ${LOCAL_SCHEMA_VERSION}`);
    });
  } else if (currentVersion < LOCAL_SCHEMA_VERSION) {
    for (let v = currentVersion + 1; v <= LOCAL_SCHEMA_VERSION; v++) {
      db.withTransactionSync(() => {
        applyMigration(db, v);
        db.execSync(`PRAGMA user_version = ${v}`);
      });
    }
  } else {
    throw new Error('Database version is newer than application schema version.');
  }
}

function applyMigration(db: SQLite.SQLiteDatabase, targetVersion: number) {
  switch (targetVersion) {
    // Provide a structure for future migrations:
    // case 2:
    //   db.execSync(`ALTER TABLE ...`);
    //   break;
    default:
      throw new Error(`Migration for version ${targetVersion} not implemented`);
  }
}

// For testing purposes (e.g., to override the instance with an in-memory mock)
export function setDBInstance(instance: SQLite.SQLiteDatabase | null) {
  dbInstance = instance;
}

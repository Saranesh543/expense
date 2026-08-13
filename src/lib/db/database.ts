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

export const LOCAL_SCHEMA_VERSION = 2;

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
    case 2:
      // Drop old sync_metadata as it only had key/value and was unused for sync
      db.execSync('DROP TABLE IF EXISTS sync_metadata');
      // Create new tables
      db.execSync(`
        CREATE TABLE IF NOT EXISTS sync_metadata (
          user_id TEXT NOT NULL,
          entity_type TEXT NOT NULL,
          last_pull_timestamp TEXT,
          last_pull_id TEXT,
          sync_status TEXT NOT NULL DEFAULT 'IDLE',
          PRIMARY KEY (user_id, entity_type)
        );

        CREATE TABLE IF NOT EXISTS mutations (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          entity_type TEXT NOT NULL,
          entity_id TEXT NOT NULL,
          operation TEXT NOT NULL,
          payload TEXT NOT NULL,
          state TEXT NOT NULL DEFAULT 'PENDING',
          created_at TEXT NOT NULL,
          error_details TEXT
        );

        CREATE INDEX IF NOT EXISTS idx_mutations_user_id ON mutations(user_id);
        CREATE INDEX IF NOT EXISTS idx_mutations_state ON mutations(state);
        CREATE INDEX IF NOT EXISTS idx_mutations_user_state ON mutations(user_id, state);
        CREATE INDEX IF NOT EXISTS idx_mutations_entity_id ON mutations(entity_id);
      `);
      break;
    default:
      throw new Error(`Migration for version ${targetVersion} not implemented`);
  }
}

// For testing purposes (e.g., to override the instance with an in-memory mock)
export function setDBInstance(instance: SQLite.SQLiteDatabase | null) {
  dbInstance = instance;
}

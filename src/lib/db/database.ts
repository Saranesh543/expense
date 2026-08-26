import * as SQLite from 'expo-sqlite';
import { SCHEMA_SQL } from './schema';

const DB_NAME = 'expense_app.db';

let dbInstance: SQLite.SQLiteDatabase | null = null;

export function getDB(): SQLite.SQLiteDatabase {
  if (!dbInstance) {
    dbInstance = SQLite.openDatabaseSync(DB_NAME);
    // Enforce foreign keys (SQLite disables them by default).
    // Must be set outside any transaction so it persists for the connection.
    dbInstance.execSync('PRAGMA foreign_keys = ON;');

    try {
      initDB(dbInstance);
    } catch (error) {
      dbInstance = null;
      throw error;
    }
  }
  return dbInstance;
}

export const LOCAL_SCHEMA_VERSION = 2;

/**
 * Initialise or migrate the SQLite schema.
 *
 * Accepts an optional db parameter so callers (including getDB) can pass the
 * already-open instance directly, avoiding the re-entrant getDB() call that
 * previously returned before schema was applied.
 *
 * Key fix: PRAGMA user_version = N **must** be executed OUTSIDE any
 * transaction.  SQLite silently ignores this pragma when it is issued inside
 * an active BEGIN…COMMIT block, which caused every cold-start to re-run the
 * full schema path because the version stamp was never written.
 */
export function initDB(db?: SQLite.SQLiteDatabase): void {
  const database = db ?? getDB();

  const result = database.getFirstSync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = result ? result.user_version : 0;

  if (currentVersion === LOCAL_SCHEMA_VERSION) {
    // Already at the current version — nothing to do.
    return;
  }

  if (currentVersion === 0) {
    // Fresh database: create base tables inside a transaction
    database.withTransactionSync(() => {
      database.execSync(SCHEMA_SQL);
    });
    // Run all subsequent migrations
    for (let v = 2; v <= LOCAL_SCHEMA_VERSION; v++) {
      database.withTransactionSync(() => {
        applyMigration(database, v);
      });
    }
    // PRAGMA user_version must be set outside BEGIN/COMMIT.
    database.execSync(`PRAGMA user_version = ${LOCAL_SCHEMA_VERSION}`);
  } else if (currentVersion < LOCAL_SCHEMA_VERSION) {
    // Incremental migrations: run each version step in its own transaction,
    // then stamp the new version outside the transaction.
    for (let v = currentVersion + 1; v <= LOCAL_SCHEMA_VERSION; v++) {
      database.withTransactionSync(() => {
        applyMigration(database, v);
      });
      // Stamp the version outside the transaction so it is always written.
      database.execSync(`PRAGMA user_version = ${v}`);
    }
  } else {
    throw new Error('Database version is newer than application schema version.');
  }
}

function applyMigration(db: SQLite.SQLiteDatabase, targetVersion: number) {
  switch (targetVersion) {
    case 2:
      // Drop old sync_metadata (key/value only, unused for sync) and replace
      // it with the new schema.  Also add the mutations table and indexes.
      db.execSync('DROP TABLE IF EXISTS sync_metadata');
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

/**
 * Replace the singleton DB instance.  Passing null resets the singleton so
 * that the next getDB() call opens and initialises a fresh database.
 *
 * Used by tests to substitute an in-memory database.
 */
export function setDBInstance(instance: SQLite.SQLiteDatabase | null): void {
  dbInstance = instance;
}

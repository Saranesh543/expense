export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  name TEXT NOT NULL,
  icon TEXT,
  is_system INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS expenses (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  merchant TEXT,
  payment_method TEXT,
  note TEXT,
  transaction_date TEXT NOT NULL,
  client_created_at TEXT NOT NULL,
  client_updated_at TEXT NOT NULL,
  server_created_at TEXT,
  server_updated_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS sync_metadata (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT OR IGNORE INTO categories (id, user_id, name, icon, is_system, created_at, updated_at) VALUES
  ('cat_food', NULL, 'Food & Dining', 'Utensils', 1, '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z'),
  ('cat_transport', NULL, 'Transport', 'Car', 1, '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z'),
  ('cat_shopping', NULL, 'Shopping', 'ShoppingBag', 1, '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z'),
  ('cat_entertainment', NULL, 'Entertainment', 'Film', 1, '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z'),
  ('cat_utilities', NULL, 'Utilities & Bills', 'Zap', 1, '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z'),
  ('cat_health', NULL, 'Health & Medical', 'HeartPulse', 1, '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z'),
  ('cat_groceries', NULL, 'Groceries', 'ShoppingCart', 1, '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z'),
  ('cat_subscriptions', NULL, 'Subscriptions', 'Repeat', 1, '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z');
`;

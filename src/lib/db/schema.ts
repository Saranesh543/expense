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
`;

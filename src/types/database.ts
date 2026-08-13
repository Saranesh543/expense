export interface LocalCategory {
  id: string;
  user_id: string | null;
  name: string;
  icon: string | null;
  is_system: number; // 0 or 1
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface LocalExpense {
  id: string;
  user_id: string;
  amount: number; // Integer paise
  currency: string;
  category_id: string;
  merchant: string | null;
  payment_method: string | null;
  note: string | null;
  transaction_date: string;
  client_created_at: string;
  client_updated_at: string;
  server_created_at: string | null;
  server_updated_at: string | null;
  version: number;
  deleted_at: string | null;
}

export interface SyncMetadata {
  key: string;
  value: string;
}

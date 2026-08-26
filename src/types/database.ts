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

export interface LocalRecurringExpense {
  id: string;
  user_id: string;
  amount: number;
  currency: string;
  category_id: string;
  merchant: string | null;
  note: string | null;
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  start_date: string;
  next_occurrence: string;
  is_active: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface SyncMetadata {
  user_id: string;
  entity_type: string;
  last_pull_timestamp: string | null;
  last_pull_id: string | null;
  sync_status: string;
}

export interface Mutation {
  id: number;
  user_id: string;
  entity_type: string;
  entity_id: string;
  operation: string;
  payload: any;
  created_at: string;
  status: string;
}

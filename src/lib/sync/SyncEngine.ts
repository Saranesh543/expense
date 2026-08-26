import { supabase } from '../supabase/client';
import { getDB } from '../db/database';
import { Mutation, SyncMetadata, LocalExpense, LocalCategory } from '../../types/database';

export type SyncState = 'IDLE' | 'PULLING' | 'PUSHING' | 'ERROR' | 'AUTH_WAIT';

export class SyncEngine {
  private userId: string;
  private state: SyncState = 'IDLE';
  private syncInProgress = false;

  constructor(userId: string) {
    if (!userId) throw new Error('User ID is required');
    this.userId = userId;
  }

  public getState(): SyncState {
    return this.state;
  }

  private setState(state: SyncState) {
    this.state = state;
    const db = getDB();
    db.runSync(
      `INSERT OR REPLACE INTO sync_metadata (user_id, entity_type, sync_status, last_pull_timestamp, last_pull_id)
       VALUES (
         ?, 
         'engine', 
         ?, 
         COALESCE((SELECT last_pull_timestamp FROM sync_metadata WHERE user_id = ? AND entity_type = 'engine'), NULL), 
         COALESCE((SELECT last_pull_id FROM sync_metadata WHERE user_id = ? AND entity_type = 'engine'), NULL)
       )`,
      [this.userId, state, this.userId, this.userId]
    );
  }

  public async sync(): Promise<void> {
    if (this.syncInProgress) return;
    if (!supabase) {
      this.setState('ERROR');
      return;
    }

    try {
      this.syncInProgress = true;
      
      // Pull -> Push -> Pull
      await this.pull();
      await this.push();
      await this.pull();

      this.setState('IDLE');
    } catch (error: any) {
      if (error?.status === 401) {
        this.setState('AUTH_WAIT');
      } else {
        this.setState('ERROR');
      }
      // Revert any stuck IN_FLIGHT mutations to PENDING
      this.revertInFlightMutations();
    } finally {
      this.syncInProgress = false;
    }
  }

  private revertInFlightMutations() {
    const db = getDB();
    db.runSync(
      `UPDATE mutations SET state = 'PENDING' WHERE user_id = ? AND state = 'IN_FLIGHT'`,
      [this.userId]
    );
  }

  // --- PULL LOGIC ---

  private getSyncMetadata(entityType: string): SyncMetadata {
    const db = getDB();
    let meta = db.getFirstSync<SyncMetadata>(
      `SELECT * FROM sync_metadata WHERE user_id = ? AND entity_type = ?`,
      [this.userId, entityType]
    );
    if (!meta) {
      meta = { user_id: this.userId, entity_type: entityType, last_pull_timestamp: null, last_pull_id: null, sync_status: 'IDLE' };
    }
    return meta;
  }

  private updateSyncMetadata(entityType: string, timestamp: string, id: string) {
    const db = getDB();
    db.runSync(
      `INSERT OR REPLACE INTO sync_metadata (user_id, entity_type, last_pull_timestamp, last_pull_id, sync_status)
       VALUES (?, ?, ?, ?, 'IDLE')`,
      [this.userId, entityType, timestamp, id]
    );
  }

  private async pull(): Promise<void> {
    this.setState('PULLING');
    await this.pullCategories();
    await this.pullExpenses();
  }

  private async pullCategories() {
    let meta = this.getSyncMetadata('category');
    let hasMore = true;
    while (hasMore) {
      let query = supabase!.from('categories').select('*').order('updated_at', { ascending: true }).order('id', { ascending: true }).limit(100);
      
      if (meta.last_pull_timestamp) {
        // PostgREST doesn't support complex OR natively in a simple way for composite cursors, but we can do it via string filter
        query = query.or(`updated_at.gt.${meta.last_pull_timestamp},and(updated_at.eq.${meta.last_pull_timestamp},id.gt.${meta.last_pull_id})`);
      }

      const { data, error } = await query;
      if (error) throw error;
      if (!data || data.length === 0) {
        hasMore = false;
        break;
      }

      const db = getDB();
      for (const row of data) {
        db.withTransactionSync(() => {
          // Reconcile locally
          const pendingCount = db.getFirstSync<{ c: number }>(`SELECT count(*) as c FROM mutations WHERE user_id = ? AND entity_id = ? AND state = 'PENDING'`, [this.userId, row.id])?.c || 0;
          
          if (pendingCount > 0) {
            // Local intent exists. Update mutation to CONFLICTED.
            // But wait, category has no version, and we use Last-Write-Wins or just flag conflict.
            db.runSync(`UPDATE mutations SET state = 'CONFLICTED' WHERE user_id = ? AND entity_id = ? AND state = 'PENDING'`, [this.userId, row.id]);
          }

          // Overwrite local record with server truth
          db.runSync(
            `INSERT OR REPLACE INTO categories (id, user_id, name, icon, is_system, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [row.id, row.user_id, row.name, row.icon, row.is_system ? 1 : 0, row.created_at, row.updated_at, row.deleted_at]
          );
        });
        this.updateSyncMetadata('category', row.updated_at, row.id);
        meta.last_pull_timestamp = row.updated_at;
        meta.last_pull_id = row.id;
      }
    }
  }

  private async pullExpenses() {
    let meta = this.getSyncMetadata('expense');
    let hasMore = true;
    while (hasMore) {
      let query = supabase!.from('expenses').select('*').order('server_updated_at', { ascending: true }).order('id', { ascending: true }).limit(100);
      
      if (meta.last_pull_timestamp) {
        query = query.or(`server_updated_at.gt.${meta.last_pull_timestamp},and(server_updated_at.eq.${meta.last_pull_timestamp},id.gt.${meta.last_pull_id})`);
      }

      const { data, error } = await query;
      if (error) throw error;
      if (!data || data.length === 0) {
        hasMore = false;
        break;
      }

      const db = getDB();
      for (const row of data) {
        db.withTransactionSync(() => {
          const pendingCount = db.getFirstSync<{ c: number }>(`SELECT count(*) as c FROM mutations WHERE user_id = ? AND entity_id = ? AND state = 'PENDING'`, [this.userId, row.id])?.c || 0;
          
          if (pendingCount > 0) {
            db.runSync(`UPDATE mutations SET state = 'CONFLICTED' WHERE user_id = ? AND entity_id = ? AND state = 'PENDING'`, [this.userId, row.id]);
          }

          db.runSync(
            `INSERT OR REPLACE INTO expenses (
              id, user_id, amount, currency, category_id, merchant, payment_method, note, 
              transaction_date, client_created_at, client_updated_at, server_created_at, server_updated_at, version, deleted_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              row.id, row.user_id, row.amount, row.currency, row.category_id, row.merchant, row.payment_method, row.note,
              row.transaction_date, row.client_created_at, row.client_updated_at, row.server_created_at, row.server_updated_at, row.version, row.deleted_at
            ]
          );
        });
        this.updateSyncMetadata('expense', row.server_updated_at, row.id);
        meta.last_pull_timestamp = row.server_updated_at;
        meta.last_pull_id = row.id;
      }
    }
  }

  // --- PUSH LOGIC ---

  private async push(): Promise<void> {
    this.setState('PUSHING');
    const db = getDB();
    
    // Resume in-flight mutations as pending
    this.revertInFlightMutations();

    while (true) {
      const mutation = db.getFirstSync<Mutation>(
        `SELECT * FROM mutations WHERE user_id = ? AND state = 'PENDING' ORDER BY created_at ASC LIMIT 1`,
        [this.userId]
      );
      if (!mutation) break;

      db.runSync(`UPDATE mutations SET state = 'IN_FLIGHT' WHERE id = ?`, [mutation.id]);

      try {
        await this.processMutation(mutation);
      } catch (error: any) {
        // Classification
        if (error?.status === 401) {
          db.runSync(`UPDATE mutations SET state = 'PENDING' WHERE id = ?`, [mutation.id]);
          throw error; // Bubble to outer catch for AUTH_WAIT
        } else if (error?.status >= 500 || error?.message === 'Network Error' || error?.message?.includes('fetch')) {
          db.runSync(`UPDATE mutations SET state = 'PENDING' WHERE id = ?`, [mutation.id]);
          throw error; // Transient
        } else {
          // Permanent
          const errorJson = JSON.stringify({ message: error?.message, status: error?.status });
          db.runSync(`UPDATE mutations SET state = 'FAILED', error_details = ? WHERE id = ?`, [errorJson, mutation.id]);
        }
      }
    }
  }

  private async processMutation(mutation: Mutation) {
    const payload = JSON.parse(mutation.payload);
    
    if (mutation.operation === 'INSERT') {
      const table = mutation.entity_type === 'expense' ? 'expenses' : 'categories';
      const { data, error } = await supabase!.from(table).insert(payload);
      
      if (error) {
        if (error.code === '23505' || error.message?.includes('duplicate')) {
          // Check idempotency
          await this.verifyInsertIdempotency(mutation, payload, table);
          return;
        }
        throw error;
      }
      this.markMutationSuccess(mutation.id);
    } else if (mutation.operation === 'UPDATE' || mutation.operation === 'ARCHIVE') {
      const table = mutation.entity_type === 'expense' ? 'expenses' : 'categories';
      
      let query = supabase!.from(table).update(payload).eq('id', mutation.entity_id);
      
      // Enforce OCC for expenses
      if (mutation.entity_type === 'expense' && payload.expected_version !== undefined) {
        query = query.eq('version', payload.expected_version);
        delete payload.expected_version; // Don't send this to server
      } else if (mutation.entity_type === 'category') {
        delete payload.expected_updated_at;
      }

      const { data, error } = await query.select(); // Ask for returned row to see if 0 rows matched
      
      if (error) throw error;
      
      if (!data || data.length === 0) {
        await this.handleZeroRowUpdate(mutation, payload, table);
        return;
      }
      
      this.markMutationSuccess(mutation.id);
    }
  }

  private async verifyInsertIdempotency(mutation: Mutation, payload: any, table: string) {
    const { data, error } = await supabase!.from(table).select('*').eq('id', mutation.entity_id).single();
    if (error) throw error;
    
    if (mutation.entity_type === 'expense') {
      if (data.amount === payload.amount && data.category_id === payload.category_id && data.user_id === this.userId) {
        this.markMutationSuccess(mutation.id);
        return;
      }
    } else {
      if (data.name === payload.name && data.user_id === this.userId) {
        this.markMutationSuccess(mutation.id);
        return;
      }
    }
    throw { status: 409, message: 'Divergent remote record on duplicate key' };
  }

  private async handleZeroRowUpdate(mutation: Mutation, payload: any, table: string) {
    const { data: remoteRecord, error } = await supabase!.from(table).select('*').eq('id', mutation.entity_id).single();
    
    const db = getDB();

    if (error) {
      if (error.code === 'PGRST116' || error.details?.includes('0 rows')) {
        db.runSync(`UPDATE mutations SET state = 'FAILED', error_details = ? WHERE id = ?`, [JSON.stringify({ reason: 'Remote missing' }), mutation.id]);
        return;
      }
      throw error;
    }

    if (mutation.entity_type === 'expense') {
      if (mutation.operation === 'UPDATE') {
        if (remoteRecord.amount === payload.amount && remoteRecord.category_id === payload.category_id) {
           this.markMutationSuccess(mutation.id);
           return;
        }
      } else if (mutation.operation === 'ARCHIVE') {
        if (remoteRecord.deleted_at !== null) {
          this.markMutationSuccess(mutation.id);
          return;
        }
      }
      db.runSync(`UPDATE mutations SET state = 'CONFLICTED' WHERE id = ?`, [mutation.id]);
    } else {
      // Category update/archive
      if (mutation.operation === 'UPDATE' && remoteRecord.name === payload.name) {
        this.markMutationSuccess(mutation.id);
      } else if (mutation.operation === 'ARCHIVE' && remoteRecord.deleted_at !== null) {
        this.markMutationSuccess(mutation.id);
      } else {
        db.runSync(`UPDATE mutations SET state = 'CONFLICTED' WHERE id = ?`, [mutation.id]);
      }
    }
  }

  private markMutationSuccess(id: number) {
    const db = getDB();
    db.runSync(`DELETE FROM mutations WHERE id = ?`, [id]);
  }
}


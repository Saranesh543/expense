export type SyncState = 'IDLE' | 'PULLING' | 'PUSHING' | 'ERROR' | 'AUTH_WAIT';

export class SyncEngine {
  constructor(userId: string) {
    // Stub implementation for web
  }

  public subscribe(listener: (state: SyncState) => void): () => void {
    listener('IDLE');
    return () => {};
  }

  public getState(): SyncState {
    return 'IDLE';
  }

  public async sync(): Promise<void> {
    // No-op for web
  }
}

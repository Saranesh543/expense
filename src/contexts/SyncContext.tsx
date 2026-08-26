import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { SyncEngine, SyncState } from '../lib/sync/SyncEngine';
import { useSession } from './SessionContext';

interface SyncContextValue {
  engine: SyncEngine | null;
  state: SyncState;
}

const SyncContext = createContext<SyncContextValue>({
  engine: null,
  state: 'IDLE',
});

export const useSync = () => useContext(SyncContext);

export const SyncProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { userId } = useSession();
  const [engine, setEngine] = useState<SyncEngine | null>(null);
  const [state, setState] = useState<SyncState>('IDLE');
  const unsubscribeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!userId) {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
      setEngine(null);
      setState('IDLE');
      return;
    }

    const newEngine = new SyncEngine(userId);
    setEngine(newEngine);

    unsubscribeRef.current = newEngine.subscribe((newState) => {
      setState(newState);
    });

    // Optionally start an initial sync immediately or leave it to the app shell/events
    // newEngine.sync();

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
    };
  }, [userId]);

  return (
    <SyncContext.Provider value={{ engine, state }}>
      {children}
    </SyncContext.Provider>
  );
};

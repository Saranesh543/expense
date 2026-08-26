import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase/client';
import { User, Session } from '@supabase/supabase-js';

interface SessionContextValue {
  user: User | null;
  userId: string | null;
  isLoading: boolean;
  isSignedIn: boolean;
}

const SessionContext = createContext<SessionContextValue>({
  user: null,
  userId: null,
  isLoading: true,
  isSignedIn: false,
});

export const useSession = () => useContext(SessionContext);

export const SessionContextRaw = SessionContext;
export const SessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    // Fast-path initialization
    if (supabase) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (mounted) {
          setUser(session?.user ?? null);
          setIsLoading(false);
        }
      });

      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        if (mounted) {
          setUser(session?.user ?? null);
          setIsLoading(false);
        }
      });

      return () => {
        mounted = false;
        subscription.unsubscribe();
      };
    } else {
      // Graceful degradation for local development without credentials
      setIsLoading(false);
      return () => { mounted = false; };
    }
  }, []);

  return (
    <SessionContext.Provider
      value={{
        user,
        userId: user?.id ?? null,
        isLoading,
        isSignedIn: !!user,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
};

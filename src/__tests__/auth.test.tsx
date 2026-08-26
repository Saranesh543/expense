import React from 'react';
import { renderHook, act } from '@testing-library/react-native';
import { SessionProvider, useSession } from '../contexts/SessionContext';
import { supabase } from '../lib/supabase/client';

// Mock supabase client
jest.mock('../lib/supabase/client', () => {
  let authStateListener: any = null;
  return {
    supabase: {
      auth: {
        getSession: jest.fn().mockResolvedValue({ data: { session: null }, error: null }),
        onAuthStateChange: jest.fn((listener) => {
          authStateListener = listener;
          return { data: { subscription: { unsubscribe: jest.fn() } } };
        }),
        signInWithPassword: jest.fn(),
        signUp: jest.fn(),
        signOut: jest.fn(),
      },
      from: jest.fn().mockReturnValue({
        upsert: jest.fn().mockResolvedValue({ error: null })
      })
    },
    triggerAuthStateChange: (event: string, session: any) => {
      if (authStateListener) {
        authStateListener(event, session);
      }
    }
  };
});

const { triggerAuthStateChange } = require('../lib/supabase/client');

describe('SessionContext', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('initializes with null user and isLoading true, then resolves to signed out', async () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <SessionProvider>{children}</SessionProvider>
    );

    const renderResult = renderHook(() => useSession(), { wrapper });
    const { result } = await Promise.resolve(renderResult);

    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isSignedIn).toBe(false);
    expect(result.current.user).toBeNull();
  });
  it('restores existing session and initializes profile', async () => {
    const mockUser = { id: 'user-123', email: 'test@example.com' };
    (supabase!.auth.getSession as jest.Mock).mockResolvedValueOnce({
      data: { session: { user: mockUser } },
      error: null
    });

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <SessionProvider>{children}</SessionProvider>
    );

    const renderResult = renderHook(() => useSession(), { wrapper });
    const { result } = await Promise.resolve(renderResult);

    await act(async () => {
      await Promise.resolve(); 
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isSignedIn).toBe(true);
    expect(result.current.user).toEqual(mockUser);
    expect(result.current.userId).toBe('user-123');
    
    expect(supabase!.from).toHaveBeenCalledWith('profiles');
  });

  it('updates state on SIGNED_IN event and initializes profile', async () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <SessionProvider>{children}</SessionProvider>
    );

    const renderResult = renderHook(() => useSession(), { wrapper });
    const { result } = await Promise.resolve(renderResult);

    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.isSignedIn).toBe(false);

    const mockUser = { id: 'user-456' };
    
    await act(async () => {
      triggerAuthStateChange('SIGNED_IN', { user: mockUser });
    });

    expect(result.current.isSignedIn).toBe(true);
    expect(result.current.userId).toBe('user-456');
    expect(supabase!.from).toHaveBeenCalledWith('profiles');
  });

  it('clears state on SIGNED_OUT event', async () => {
    const mockUser = { id: 'user-123' };
    (supabase!.auth.getSession as jest.Mock).mockResolvedValueOnce({
      data: { session: { user: mockUser } },
      error: null
    });

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <SessionProvider>{children}</SessionProvider>
    );

    const renderResult = renderHook(() => useSession(), { wrapper });
    const { result } = await Promise.resolve(renderResult);

    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.isSignedIn).toBe(true);

    await act(async () => {
      triggerAuthStateChange('SIGNED_OUT', null);
    });

    expect(result.current.isSignedIn).toBe(false);
    expect(result.current.user).toBeNull();
    expect(result.current.userId).toBeNull();
  });
});
import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
import Home from '../../app/(tabs)/index';
import { ExpenseRepository } from '../lib/repositories/ExpenseRepository';
import { CategoryRepository } from '../lib/repositories/CategoryRepository';

// Mock dependencies
jest.mock('expo-router', () => ({
  useFocusEffect: (cb: any) => cb(),
  router: { push: jest.fn() }
}));

jest.mock('../contexts/SessionContext', () => ({
  useSession: () => ({ userId: 'test-user' })
}));

jest.mock('../contexts/SyncContext', () => ({
  useSync: () => ({ isOnline: true, activeMutations: 0, lastSyncedAt: new Date().toISOString() })
}));

jest.mock('../lib/repositories/ExpenseRepository');
jest.mock('../lib/repositories/CategoryRepository');

describe('Home Dashboard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    (ExpenseRepository.prototype.getAggregatedTotal as jest.Mock).mockImplementation((start) => {
      // Mock different totals for month vs day based on arbitrary string length check or just fixed values
      return start.includes('01T00:00') ? 50000 : 10000;
    });
    
    (ExpenseRepository.prototype.getRecentExpenses as jest.Mock).mockReturnValue([
      { id: '1', amount: 5000, note: 'Coffee', transaction_date: new Date().toISOString() }
    ]);
    
    (ExpenseRepository.prototype.getTopSpendingCategory as jest.Mock).mockReturnValue('cat-1');
    
    (CategoryRepository.prototype.getAllActiveCategories as jest.Mock).mockReturnValue([
      { id: 'cat-1', name: 'Food' }
    ]);
  });

  it('renders dashboard correctly', async () => {
    const { getByText } = render(<Home />);
    
    await waitFor(() => {
      // 50000 paise is ₹500
      expect(getByText('₹500.00')).toBeTruthy();
      // 10000 paise is ₹100
      expect(getByText('Today: ₹100.00')).toBeTruthy();
      // Top category
      expect(getByText('Top: Food')).toBeTruthy();
      // Recent expense
      expect(getByText('Coffee')).toBeTruthy();
      expect(getByText('₹50.00')).toBeTruthy();
      // Sync status
      expect(getByText('Synced')).toBeTruthy();
    });
  });
});
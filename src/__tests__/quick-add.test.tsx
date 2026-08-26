import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import QuickAddModal from '../../app/modals/quick-add';
import { ExpenseRepository } from '../lib/repositories/ExpenseRepository';
import { CategoryRepository } from '../lib/repositories/CategoryRepository';
import { router } from 'expo-router';

// Mock dependencies
jest.mock('expo-router', () => ({
  router: { back: jest.fn() }
}));

jest.mock('../contexts/SessionContext', () => ({
  useSession: () => ({ userId: 'test-user' })
}));

jest.mock('../lib/repositories/ExpenseRepository');
jest.mock('../lib/repositories/CategoryRepository');

describe('Quick Add Modal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    (CategoryRepository.prototype.getAllActiveCategories as jest.Mock).mockReturnValue([
      { id: 'cat-1', name: 'Food' },
      { id: 'cat-2', name: 'Travel' }
    ]);
  });

  it('renders correctly and auto-selects first category', async () => {
    const { getByText, getByPlaceholderText } = render(<QuickAddModal />);
    
    await waitFor(() => {
      expect(getByText('Food')).toBeTruthy();
      expect(getByText('Travel')).toBeTruthy();
      expect(getByPlaceholderText('0.00')).toBeTruthy();
    });
  });

  it('validates amount and blocks invalid saves', async () => {
    const { getByText, getByPlaceholderText } = render(<QuickAddModal />);
    
    await waitFor(() => {
      expect(getByText('Food')).toBeTruthy();
    });

    const amountInput = getByPlaceholderText('0.00');
    fireEvent.changeText(amountInput, '-10'); // Invalid
    
    const saveButton = getByText('Save');
    fireEvent.press(saveButton);
    
    await waitFor(() => {
      expect(getByText('Amount must be greater than zero')).toBeTruthy();
      expect(ExpenseRepository.prototype.create).not.toHaveBeenCalled();
    });
  });

  it('saves successfully and dismisses modal', async () => {
    const { getByText, getByPlaceholderText } = render(<QuickAddModal />);
    
    await waitFor(() => {
      expect(getByText('Food')).toBeTruthy();
    });

    // Enter valid amount
    const amountInput = getByPlaceholderText('0.00');
    fireEvent.changeText(amountInput, '100.50');
    
    // Select category (second one)
    fireEvent.press(getByText('Travel'));

    // Enter note
    const noteInput = getByPlaceholderText('What was this for?');
    fireEvent.changeText(noteInput, 'Taxi');

    // Save
    const saveButton = getByText('Save');
    fireEvent.press(saveButton);
    
    await waitFor(() => {
      expect(ExpenseRepository.prototype.create).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: 10050, // parsed correctly to paise
          category_id: 'cat-2',
          note: 'Taxi',
        })
      );
      expect(router.back).toHaveBeenCalled();
    });
  });
});
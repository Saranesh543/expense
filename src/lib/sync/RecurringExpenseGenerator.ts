import { RecurringExpenseRepository } from '../repositories/RecurringExpenseRepository';
import { ExpenseRepository } from '../repositories/ExpenseRepository';

export class RecurringExpenseGenerator {
  private userId: string;

  constructor(userId: string | null = null) {
    this.userId = userId || 'local_user';
  }

  /**
   * Processes all active recurring expenses.
   * If a recurring expense's next_occurrence is today or in the past,
   * it generates the corresponding expense(s) and advances the next_occurrence date.
   */
  public generatePendingExpenses(): void {
    const recurringRepo = new RecurringExpenseRepository(this.userId);
    const expenseRepo = new ExpenseRepository(this.userId);

    const activeRules = recurringRepo.getActiveRecurringExpenses();
    const now = new Date();
    // Use local date for comparison, zero out the time.
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    for (const rule of activeRules) {
      let nextOccurrence = new Date(rule.next_occurrence);
      // Zero out time for clean comparison
      nextOccurrence = new Date(nextOccurrence.getFullYear(), nextOccurrence.getMonth(), nextOccurrence.getDate());
      
      let generatedCount = 0;

      while (nextOccurrence <= today && generatedCount < 100) { // Limit to 100 to prevent infinite loops on bad data
        // Generate expense
        expenseRepo.create({
          amount: rule.amount,
          currency: rule.currency,
          category_id: rule.category_id,
          merchant: undefined,
          payment_method: null,
          note: rule.note ? `${rule.note} (Recurring)` : 'Recurring Expense',
          // Set the transaction date to the occurrence date at 12:00 PM local time
          transaction_date: new Date(nextOccurrence.getFullYear(), nextOccurrence.getMonth(), nextOccurrence.getDate(), 12, 0, 0).toISOString(),
        });

        // Advance nextOccurrence
        nextOccurrence = this.advanceDate(nextOccurrence, rule.frequency);
        generatedCount++;
      }

      if (generatedCount > 0) {
        // Update the rule with the new next_occurrence
        recurringRepo.updateRecurringExpense(rule.id, {
          next_occurrence: nextOccurrence.toISOString(),
        });
      }
    }
  }

  private advanceDate(date: Date, frequency: 'daily' | 'weekly' | 'monthly' | 'yearly'): Date {
    const d = new Date(date.getTime());
    if (frequency === 'daily') {
      d.setDate(d.getDate() + 1);
    } else if (frequency === 'weekly') {
      d.setDate(d.getDate() + 7);
    } else if (frequency === 'monthly') {
      d.setMonth(d.getMonth() + 1);
    } else if (frequency === 'yearly') {
      d.setFullYear(d.getFullYear() + 1);
    }
    return d;
  }
}


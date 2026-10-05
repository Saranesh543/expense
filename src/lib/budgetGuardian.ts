import { Expense, Category, AppSettings, BudgetGuardianAnalysis, GuardianStatus, ToastItem } from '../types';

/**
 * Analyzes current spending patterns relative to the configured monthly budget
 * and category-level limits, computing trajectory and velocity.
 */
export function analyzeBudgetGuardian(
  expenses: Expense[],
  categories: Category[],
  settings: AppSettings
): BudgetGuardianAnalysis {
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  const dayOfMonth = now.getDate();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const daysRemaining = Math.max(1, daysInMonth - dayOfMonth + 1);

  // Active expenses in current calendar month
  const thisMonthExpenses = expenses.filter(e => {
    if (e.isArchived) return false;
    const d = new Date(e.transactionDate);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  });

  const monthlySpent = thisMonthExpenses.reduce((sum, e) => sum + (e.amount / 100), 0);
  const monthlyBudget = settings.monthlyBudget || 0;
  const remainingBudget = monthlyBudget - monthlySpent;
  const percentUsed = monthlyBudget > 0 ? (monthlySpent / monthlyBudget) * 100 : 0;

  // Expected pace based on current calendar progression
  const expectedPaceRatio = dayOfMonth / daysInMonth;
  const expectedPaceSpend = monthlyBudget * expectedPaceRatio;
  
  // Projection based on daily run-rate
  const avgDailySpend = dayOfMonth > 0 ? monthlySpent / dayOfMonth : 0;
  const projectedMonthEndSpend = avgDailySpend * daysInMonth;
  const isVelocityHigh = monthlyBudget > 0 && monthlySpent > (expectedPaceSpend * 1.25) && percentUsed >= 35;

  // Safe daily allowance for remaining days
  const dailySafeAllowance = Math.max(0, remainingBudget / daysRemaining);

  // Category-level analyses
  const categoryAlerts: BudgetGuardianAnalysis['categoryAlerts'] = [];
  categories.forEach(cat => {
    if (cat.budgetLimit && cat.budgetLimit > 0) {
      const catSpent = thisMonthExpenses
        .filter(e => e.categoryId === cat.id)
        .reduce((sum, e) => sum + (e.amount / 100), 0);
      const catPercent = (catSpent / cat.budgetLimit) * 100;
      if (catPercent >= 75) {
        categoryAlerts.push({
          categoryId: cat.id,
          categoryName: cat.name,
          spent: catSpent,
          limit: cat.budgetLimit,
          percentUsed: catPercent,
        });
      }
    }
  });

  // Determine overall guardian status
  let status: GuardianStatus = 'healthy';
  let alertHeadline = 'Budget on Track';
  let alertDetails = `You've used ${percentUsed.toFixed(0)}% of your monthly budget.`;

  if (monthlyBudget <= 0) {
    status = 'unconfigured';
    alertHeadline = 'No Budget Configured';
    alertDetails = 'Set a monthly spending budget in Settings to activate the Guardian.';
  } else if (monthlySpent >= monthlyBudget) {
    status = 'exceeded';
    const overAmount = monthlySpent - monthlyBudget;
    alertHeadline = 'Budget Exceeded!';
    alertDetails = `You've exceeded your ${settings.currencySymbol}${monthlyBudget.toLocaleString()} limit by ${settings.currencySymbol}${overAmount.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })} (${percentUsed.toFixed(0)}% used).`;
  } else if (percentUsed >= 90) {
    status = 'critical';
    alertHeadline = 'Critical Budget Warning';
    alertDetails = `Approaching limit! You have reached ${percentUsed.toFixed(0)}% of your budget. Only ${settings.currencySymbol}${remainingBudget.toFixed(0)} remaining for ${daysRemaining} days.`;
  } else if (percentUsed >= 75) {
    status = 'approaching';
    alertHeadline = 'Approaching Spending Limit';
    alertDetails = `You have utilized ${percentUsed.toFixed(0)}% of your ${settings.currencySymbol}${monthlyBudget.toLocaleString()} budget (${settings.currencySymbol}${remainingBudget.toFixed(0)} remaining).`;
  } else if (isVelocityHigh) {
    status = 'healthy';
    alertHeadline = 'High Spending Velocity';
    alertDetails = `Current pace suggests reaching ${settings.currencySymbol}${projectedMonthEndSpend.toFixed(0)} by month end. Daily safe budget: ${settings.currencySymbol}${dailySafeAllowance.toFixed(0)}.`;
  }

  return {
    status,
    monthlyBudget,
    monthlySpent,
    remainingBudget,
    percentUsed,
    dayOfMonth,
    daysInMonth,
    daysRemaining,
    dailySafeAllowance,
    projectedMonthEndSpend,
    isVelocityHigh,
    alertHeadline,
    alertDetails,
    categoryAlerts,
  };
}

/**
 * Evaluates whether an expense action triggers a Budget Guardian toast notification.
 */
export function evaluateGuardianNotification(
  analysis: BudgetGuardianAnalysis,
  settings: AppSettings,
  targetCategory?: Category,
  onOpenGuardianModal?: () => void
): ToastItem | null {
  if (analysis.status === 'unconfigured') {
    return null;
  }

  // 1. Overall Budget Exceeded
  if (analysis.status === 'exceeded') {
    const overAmount = analysis.monthlySpent - analysis.monthlyBudget;
    return {
      id: `guardian_exceeded_${Date.now()}`,
      type: 'danger',
      icon: 'alert',
      title: '🚨 Budget Guardian: Limit Exceeded!',
      message: `You've exceeded your monthly budget by ${settings.currencySymbol}${overAmount.toFixed(0)} (${analysis.percentUsed.toFixed(0)}% spent).`,
      actionLabel: 'Inspect',
      onAction: onOpenGuardianModal,
      duration: 5000,
    };
  }

  // 2. Overall Budget Critical (>= 90%)
  if (analysis.status === 'critical') {
    return {
      id: `guardian_critical_${Date.now()}`,
      type: 'warning',
      icon: 'shield',
      title: '⚠️ Budget Guardian: Critical Limit (90%+)',
      message: `Approaching limit! ${analysis.percentUsed.toFixed(0)}% used. Only ${settings.currencySymbol}${analysis.remainingBudget.toFixed(0)} left for ${analysis.daysRemaining} days.`,
      actionLabel: 'View Plan',
      onAction: onOpenGuardianModal,
      duration: 4500,
    };
  }

  // 3. Overall Budget Approaching Limit (>= 75%)
  if (analysis.status === 'approaching') {
    return {
      id: `guardian_approaching_${Date.now()}`,
      type: 'guardian',
      icon: 'shield',
      title: '🛡️ Budget Guardian: Approaching Limit',
      message: `You have reached ${analysis.percentUsed.toFixed(0)}% of your monthly budget (${settings.currencySymbol}${analysis.remainingBudget.toFixed(0)} remaining).`,
      actionLabel: 'Details',
      onAction: onOpenGuardianModal,
      duration: 4000,
    };
  }

  // 4. Check if the specific target category is approaching or exceeded
  if (targetCategory && targetCategory.budgetLimit) {
    const catAlert = analysis.categoryAlerts.find(c => c.categoryId === targetCategory.id);
    if (catAlert) {
      const isOver = catAlert.percentUsed >= 100;
      return {
        id: `guardian_cat_${Date.now()}`,
        type: isOver ? 'danger' : 'warning',
        icon: 'shield',
        title: isOver ? `🚨 ${catAlert.categoryName} Budget Exceeded` : `🛡️ ${catAlert.categoryName} Limit Alert`,
        message: `${catAlert.categoryName} is at ${catAlert.percentUsed.toFixed(0)}% of its limit (${settings.currencySymbol}${catAlert.spent.toFixed(0)} / ${settings.currencySymbol}${catAlert.limit}).`,
        actionLabel: 'Details',
        onAction: onOpenGuardianModal,
        duration: 4000,
      };
    }
  }

  return null;
}

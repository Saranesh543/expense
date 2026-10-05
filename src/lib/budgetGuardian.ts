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

  // Active expenses today
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const todayEnd = todayStart + 86400000;
  const todayExpenses = expenses.filter(e => {
    if (e.isArchived) return false;
    const t = new Date(e.transactionDate).getTime();
    return t >= todayStart && t < todayEnd;
  });

  const todaySpent = todayExpenses.reduce((sum, e) => sum + (e.amount / 100), 0);
  const todayCount = todayExpenses.length;

  const configuredDaily = settings.dailySpendingLimit || 0;
  const isCustomDailyLimit = configuredDaily > 0;
  // If custom daily limit configured > 0, use it. Otherwise, if safe allowance from monthly budget exists, use that.
  const dailySpendingLimit = isCustomDailyLimit ? configuredDaily : dailySafeAllowance;
  const dailyRemaining = Math.max(0, dailySpendingLimit - todaySpent);
  const dailyPercentUsed = dailySpendingLimit > 0 ? (todaySpent / dailySpendingLimit) * 100 : 0;
  const dailyExceeded = dailySpendingLimit > 0 && todaySpent >= dailySpendingLimit;

  let dailyStatus: GuardianStatus = 'healthy';
  let dailyAlertHeadline = 'Daily Spending on Track';
  let dailyAlertDetails = `You have spent ${settings.currencySymbol}${todaySpent.toFixed(0)} of your ${settings.currencySymbol}${dailySpendingLimit.toFixed(0)} daily limit (${dailyPercentUsed.toFixed(0)}% used).`;

  if (dailySpendingLimit <= 0) {
    dailyStatus = 'unconfigured';
    dailyAlertHeadline = 'No Daily Limit Configured';
    dailyAlertDetails = 'Set a daily spending limit in Settings or configure a monthly budget to activate daily tracking.';
  } else if (todaySpent >= dailySpendingLimit) {
    dailyStatus = 'exceeded';
    const overAmt = todaySpent - dailySpendingLimit;
    dailyAlertHeadline = 'Daily Limit Exceeded!';
    dailyAlertDetails = `Today's spend (${settings.currencySymbol}${todaySpent.toFixed(0)}) exceeded your ${settings.currencySymbol}${dailySpendingLimit.toFixed(0)} cap by ${settings.currencySymbol}${overAmt.toFixed(0)} (${dailyPercentUsed.toFixed(0)}% used).`;
  } else if (dailyPercentUsed >= 90) {
    dailyStatus = 'critical';
    dailyAlertHeadline = 'Critical Daily Limit Warning';
    dailyAlertDetails = `Approaching daily limit! You have reached ${dailyPercentUsed.toFixed(0)}% of today's cap. Only ${settings.currencySymbol}${dailyRemaining.toFixed(0)} remaining today.`;
  } else if (dailyPercentUsed >= 75) {
    dailyStatus = 'approaching';
    dailyAlertHeadline = 'Approaching Daily Limit';
    dailyAlertDetails = `You have utilized ${dailyPercentUsed.toFixed(0)}% of your ${settings.currencySymbol}${dailySpendingLimit.toFixed(0)} daily allowance (${settings.currencySymbol}${dailyRemaining.toFixed(0)} remaining).`;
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
    // Daily spending limit tracking feature
    dailySpendingLimit,
    isCustomDailyLimit,
    todaySpent,
    todayCount,
    dailyRemaining,
    dailyPercentUsed,
    dailyStatus,
    dailyExceeded,
    dailyAlertHeadline,
    dailyAlertDetails,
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
  // Check master notifications switch
  if (settings.enableNotifications === false) {
    return null;
  }

  const dailyNotificationsEnabled = settings.enableDailyNotifications !== false;

  // 1. Evaluate Daily Spending Limit notification first if enabled and daily limit is active
  if (dailyNotificationsEnabled && analysis.dailySpendingLimit > 0) {
    if (analysis.dailyStatus === 'exceeded') {
      const overAmount = analysis.todaySpent - analysis.dailySpendingLimit;
      return {
        id: `guardian_daily_exceeded_${Date.now()}`,
        type: 'danger',
        icon: 'alert',
        title: '🚨 Daily Spending Limit Exceeded!',
        message: `Spent ${settings.currencySymbol}${analysis.todaySpent.toFixed(0)} today (Limit: ${settings.currencySymbol}${analysis.dailySpendingLimit.toFixed(0)}). Over by ${settings.currencySymbol}${overAmount.toFixed(0)}.`,
        actionLabel: 'Inspect',
        onAction: onOpenGuardianModal,
        duration: 5000,
      };
    }

    if (analysis.dailyStatus === 'critical') {
      return {
        id: `guardian_daily_critical_${Date.now()}`,
        type: 'warning',
        icon: 'shield',
        title: '⚠️ Daily Limit Warning (90%+)',
        message: `Approaching today's cap! ${analysis.dailyPercentUsed.toFixed(0)}% used (${settings.currencySymbol}${analysis.todaySpent.toFixed(0)} / ${settings.currencySymbol}${analysis.dailySpendingLimit.toFixed(0)}). Only ${settings.currencySymbol}${analysis.dailyRemaining.toFixed(0)} left today.`,
        actionLabel: 'Details',
        onAction: onOpenGuardianModal,
        duration: 4500,
      };
    }

    if (analysis.dailyStatus === 'approaching') {
      return {
        id: `guardian_daily_approaching_${Date.now()}`,
        type: 'guardian',
        icon: 'shield',
        title: '🛡️ Approaching Daily Limit (75%+)',
        message: `Today's spend has reached ${analysis.dailyPercentUsed.toFixed(0)}% of your limit (${settings.currencySymbol}${analysis.dailyRemaining.toFixed(0)} remaining today).`,
        actionLabel: 'Details',
        onAction: onOpenGuardianModal,
        duration: 4000,
      };
    }
  }

  if (analysis.status === 'unconfigured') {
    return null;
  }

  // 2. Overall Monthly Budget Exceeded
  if (analysis.status === 'exceeded') {
    const overAmount = analysis.monthlySpent - analysis.monthlyBudget;
    return {
      id: `guardian_exceeded_${Date.now()}`,
      type: 'danger',
      icon: 'alert',
      title: '🚨 Budget Guardian: Monthly Limit Exceeded!',
      message: `You've exceeded your monthly budget by ${settings.currencySymbol}${overAmount.toFixed(0)} (${analysis.percentUsed.toFixed(0)}% spent).`,
      actionLabel: 'Inspect',
      onAction: onOpenGuardianModal,
      duration: 5000,
    };
  }

  // 3. Overall Monthly Budget Critical (>= 90%)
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

  // 4. Overall Monthly Budget Approaching Limit (>= 75%)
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

  // 5. Check if the specific target category is approaching or exceeded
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

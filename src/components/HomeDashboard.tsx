import React, { useMemo } from 'react';
import { Category, Expense, AppSettings } from '../types';
import { CategoryIcon } from './CategoryIcon';
import { 
  TrendingUp, 
  TrendingDown, 
  Sparkles, 
  Plus, 
  ArrowUpRight, 
  Calendar, 
  CreditCard,
  ChevronRight,
  Wallet,
  Receipt,
  ShieldAlert,
  ShieldCheck,
  FileSpreadsheet,
  Settings as SettingsIcon,
  Smartphone
} from 'lucide-react';
import { motion } from 'motion/react';

interface Props {
  expenses: Expense[];
  categories: Category[];
  settings: AppSettings;
  onOpenAddModal: () => void;
  onSelectExpense: (expense: Expense) => void;
  onNavigateToExpenses: () => void;
  onNavigateToReports: () => void;
  onNavigateToSettings: () => void;
  onNavigateToAdvisor?: () => void;
  onNavigateToSheets?: () => void;
  onNavigateToWidget?: () => void;
  onOpenGuardian?: () => void;
}

export const HomeDashboard: React.FC<Props> = ({
  expenses,
  categories,
  settings,
  onOpenAddModal,
  onSelectExpense,
  onNavigateToExpenses,
  onNavigateToReports,
  onNavigateToSettings,
  onNavigateToAdvisor,
  onNavigateToSheets,
  onNavigateToWidget,
  onOpenGuardian
}) => {
  const isLight = settings.theme === 'light';

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    categories.forEach(c => map.set(c.id, c));
    return map;
  }, [categories]);

  // Calculations for current month and 7-day trend
  const {
    monthlySpent,
    todaySpent,
    weeklyTrendData,
    budgetProgress,
    remainingBudget,
    recentExpenses,
    topCategoryThisMonth,
    effectiveDailyLimit,
    dailyProgress,
    dailyRemaining,
    isCustomDailyLimit,
  } = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const todayStr = now.toDateString();

    let totalMonthPaise = 0;
    let totalTodayPaise = 0;
    const catMonthTotals = new Map<string, number>();

    // 7-day buckets
    const dailyBuckets = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(now.getDate() - (6 - i));
      return {
        dateStr: d.toDateString(),
        dayLabel: d.toLocaleDateString('en-US', { weekday: 'short' }),
        shortDate: `${d.getDate()} ${d.toLocaleDateString('en-US', { month: 'short' })}`,
        amount: 0,
      };
    });

    expenses.forEach(e => {
      const txDate = new Date(e.transactionDate);
      
      // Check current month
      if (txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear) {
        totalMonthPaise += e.amount;
        catMonthTotals.set(e.categoryId, (catMonthTotals.get(e.categoryId) || 0) + e.amount);
      }

      // Check today
      if (txDate.toDateString() === todayStr) {
        totalTodayPaise += e.amount;
      }

      // Check in 7-day range
      const bucket = dailyBuckets.find(b => b.dateStr === txDate.toDateString());
      if (bucket) {
        bucket.amount += e.amount / 100;
      }
    });

    const monthlySpentVal = totalMonthPaise / 100;
    const progress = settings.monthlyBudget > 0 
      ? Math.min((monthlySpentVal / settings.monthlyBudget) * 100, 100) 
      : 0;
    const remaining = Math.max(settings.monthlyBudget - monthlySpentVal, 0);

    // Top Category this month
    let topCatId = '';
    let topCatMax = 0;
    catMonthTotals.forEach((amt, id) => {
      if (amt > topCatMax) {
        topCatMax = amt;
        topCatId = id;
      }
    });

    const topCatObj = categoryMap.get(topCatId);

    // Recent 5 expenses
    const sortedRecent = [...expenses]
      .sort((a, b) => new Date(b.transactionDate).getTime() - new Date(a.transactionDate).getTime())
      .slice(0, 5);

    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const dayOfMonth = now.getDate();
    const daysRemaining = Math.max(1, daysInMonth - dayOfMonth + 1);
    const safeAllowance = settings.monthlyBudget > 0 ? Math.max(0, remaining / daysRemaining) : 0;
    const configuredDaily = settings.dailySpendingLimit || 0;
    const dailyLimit = configuredDaily > 0 ? configuredDaily : safeAllowance;
    const todayVal = totalTodayPaise / 100;
    const dailyProg = dailyLimit > 0 ? (todayVal / dailyLimit) * 100 : 0;
    const dailyRem = Math.max(0, dailyLimit - todayVal);

    return {
      monthlySpent: monthlySpentVal,
      todaySpent: todayVal,
      weeklyTrendData: dailyBuckets,
      budgetProgress: progress,
      remainingBudget: remaining,
      recentExpenses: sortedRecent,
      topCategoryThisMonth: topCatObj ? { name: topCatObj.name, amount: topCatMax / 100 } : null,
      effectiveDailyLimit: dailyLimit,
      dailyProgress: dailyProg,
      dailyRemaining: dailyRem,
      isCustomDailyLimit: configuredDaily > 0,
    };
  }, [expenses, settings.monthlyBudget, settings.dailySpendingLimit, categoryMap]);

  // Max for 7-day chart scaling
  const maxDailyAmount = useMemo(() => {
    const max = Math.max(...weeklyTrendData.map(d => d.amount), 500);
    return max;
  }, [weeklyTrendData]);

  // Greeting based on time of day
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const formattedDate = useMemo(() => {
    return new Date().toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).toUpperCase();
  }, []);

  const cardClass = isLight ? 'glass-surface-light' : 'glass-surface';
  const elevatedCardClass = isLight ? 'glass-surface-light-elevated' : 'glass-surface-elevated';
  const textPrimary = isLight ? 'text-neutral-900' : 'text-white';
  const textSecondary = isLight ? 'text-neutral-500' : 'text-neutral-400';
  const iconBadgeBg = isLight ? 'bg-black/[0.04] border-black/[0.08] text-neutral-700' : 'bg-white/[0.06] border-white/10 text-neutral-300';

  return (
    <div className="w-full max-w-xl mx-auto px-4 sm:px-6 py-5 pb-28 space-y-5">
      
      {/* 1. Top Hero Greeting Glass Card */}
      <motion.div 
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className={`rounded-[28px] p-6 sm:p-7 ${cardClass} relative overflow-hidden`}
      >
        {/* Soft specular light refraction effect */}
        <div 
          className="absolute -top-16 -right-16 w-48 h-48 rounded-full blur-3xl pointer-events-none opacity-40"
          style={{ backgroundColor: settings.accentColor }}
        />

        <div className="relative z-10 space-y-3">
          <div>
            <p className={`text-sm font-medium ${textSecondary}`}>
              {greeting}
            </p>
            <h1 className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${textPrimary} flex items-center gap-2 mt-0.5`}>
              {settings.userName || 'Expense Tracker'} <span className="inline-block animate-wave">👋</span>
            </h1>
            <p className={`text-[11px] font-bold tracking-wider uppercase mt-1.5 opacity-70 ${textSecondary}`}>
              {formattedDate} •
            </p>
          </div>

          <div className="pt-2 flex items-center gap-2.5 flex-wrap">
            <button
              id="hero-add-expense-btn"
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full font-bold text-black text-sm tracking-wide transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] cursor-pointer"
              style={{ 
                backgroundColor: settings.accentColor,
                boxShadow: `0 10px 24px -4px ${settings.accentColor}55, 0 4px 10px -2px ${settings.accentColor}35`
              }}
            >
              <Plus size={18} strokeWidth={2.5} />
              <span>Add Expense</span>
            </button>

            {onNavigateToAdvisor && (
              <button
                id="hero-ask-ai-btn"
                onClick={onNavigateToAdvisor}
                className={`inline-flex items-center gap-2 px-4 py-3 rounded-full font-bold text-xs tracking-wide transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] cursor-pointer border ${
                  isLight 
                    ? 'bg-white/80 hover:bg-white text-zinc-800 border-black/10 shadow-sm' 
                    : 'bg-white/[0.06] hover:bg-white/[0.12] text-zinc-100 border-white/10 shadow-md'
                }`}
                title="Ask Gemini AI Advisor"
              >
                <Sparkles size={16} style={{ color: settings.accentColor }} />
                <span>Ask AI Advisor</span>
              </button>
            )}

            {onNavigateToSheets && (
              <button
                id="hero-sheets-btn"
                onClick={onNavigateToSheets}
                className={`inline-flex items-center gap-2 px-4 py-3 rounded-full font-bold text-xs tracking-wide transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] cursor-pointer border ${
                  isLight 
                    ? 'bg-white/80 hover:bg-white text-emerald-800 border-emerald-500/20 shadow-sm' 
                    : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border-emerald-500/25 shadow-md'
                }`}
                title="Google Sheets Integration"
              >
                <FileSpreadsheet size={16} className="text-emerald-500" />
                <span>Google Sheets</span>
              </button>
            )}

            {onNavigateToSettings && (
              <button
                id="hero-settings-btn"
                onClick={onNavigateToSettings}
                className={`inline-flex items-center gap-2 px-4 py-3 rounded-full font-bold text-xs tracking-wide transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] cursor-pointer border ${
                  isLight 
                    ? 'bg-white/80 hover:bg-white text-zinc-800 border-black/10 shadow-sm' 
                    : 'bg-white/[0.06] hover:bg-white/[0.12] text-zinc-100 border-white/10 shadow-md'
                }`}
                title="Settings"
              >
                <SettingsIcon size={16} />
                <span>Settings</span>
              </button>
            )}

            {onNavigateToWidget && (
              <button
                id="hero-widget-btn"
                onClick={onNavigateToWidget}
                className={`inline-flex items-center gap-2 px-4 py-3 rounded-full font-bold text-xs tracking-wide transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] cursor-pointer border ${
                  isLight 
                    ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-900 border-amber-500/30 shadow-sm' 
                    : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border-amber-500/30 shadow-md'
                }`}
                title="Launch Large Phone Home Screen Widget"
              >
                <Smartphone size={16} className="text-amber-400" />
                <span>Large Widget</span>
              </button>
            )}
          </div>
        </div>
      </motion.div>

      {/* 2. Monthly Spending Panel (Frosted Glass Card with Inset Track) */}
      <motion.div 
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.08 }}
        className={`rounded-[28px] p-6 sm:p-7 ${cardClass} relative overflow-hidden`}
      >
        {/* Secondary ambient specular reflection */}
        <div className="absolute -bottom-20 -left-20 w-44 h-44 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className={`text-[11px] font-bold uppercase tracking-widest ${textSecondary}`}>
              TOTAL SPENT THIS MONTH
            </span>
            <div className="flex items-center gap-2">
              {settings.monthlyBudget > 0 && onOpenGuardian && (
                <button
                  onClick={onOpenGuardian}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1.5 border transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-sm ${
                    budgetProgress >= 100
                      ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                      : budgetProgress >= 90
                        ? 'bg-orange-500/15 text-orange-400 border-orange-500/30'
                        : budgetProgress >= 75
                          ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                          : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                  }`}
                  title="Inspect Budget Guardian Analysis"
                >
                  {budgetProgress >= 75 ? (
                    <ShieldAlert size={12} className="animate-pulse" />
                  ) : (
                    <ShieldCheck size={12} />
                  )}
                  <span>
                    Guardian: {budgetProgress >= 100 ? 'Exceeded' : budgetProgress >= 90 ? 'Critical' : budgetProgress >= 75 ? 'Approaching' : 'Safe'}
                  </span>
                </button>
              )}
              <span className={`text-xs font-semibold ${textSecondary}`}>
                {settings.monthlyBudget > 0 
                  ? `Budget: ${settings.currencySymbol}${settings.monthlyBudget.toLocaleString('en-IN')}`
                  : 'No budget set'}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-baseline gap-1.5">
              <span 
                className="text-3xl sm:text-4xl font-black tabular-nums"
                style={{ color: settings.accentColor }}
              >
                {settings.currencySymbol}
              </span>
              <span className={`text-4xl sm:text-5xl font-black tracking-tight tabular-nums ${textPrimary}`}>
                {monthlySpent.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </span>
            </div>

            {/* Frosted Wallet Badge */}
            <div className={`w-13 h-13 rounded-2xl border flex items-center justify-center shadow-lg transition-transform hover:scale-105 ${iconBadgeBg}`}>
              <Wallet size={22} strokeWidth={2} />
            </div>
          </div>

          {/* Slim Inset Glowing Glass Progress Bar Track */}
          <div className="space-y-2 pt-1">
            <div className="flex justify-between text-xs">
              <span className={`font-medium ${textSecondary}`}>
                {settings.monthlyBudget > 0 ? (
                  budgetProgress >= 100 ? (
                    <span className="text-rose-400 font-semibold">Budget Exceeded</span>
                  ) : (
                    <span>{settings.currencySymbol}{remainingBudget.toLocaleString('en-IN')} remaining</span>
                  )
                ) : (
                  <span className="flex items-center gap-1.5">
                    Set a budget in Settings to track your monthly limit <span className="opacity-60">➖</span>
                  </span>
                )}
              </span>
              <span 
                className="font-bold tabular-nums"
                style={{ color: settings.accentColor }}
              >
                {settings.monthlyBudget > 0 ? `${Math.round(budgetProgress)}%` : ''}
              </span>
            </div>

            <div className={`w-full h-3 rounded-full p-0.5 border overflow-hidden ${isLight ? 'bg-neutral-200/70 border-black/5' : 'bg-black/40 border-white/8'}`}>
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${settings.monthlyBudget > 0 ? Math.min(budgetProgress, 100) : 0}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="h-full rounded-full transition-all"
                style={{ 
                  backgroundColor: budgetProgress > 90 ? '#F05A67' : settings.accentColor,
                  boxShadow: settings.monthlyBudget > 0 
                    ? `0 0 14px ${budgetProgress > 90 ? 'rgba(240,90,103,0.6)' : `${settings.accentColor}80`}`
                    : 'none'
                }}
              />
            </div>
          </div>
        </div>
      </motion.div>

      {/* 2.5 Daily Spending Limit Tracker (Budget Guardian) */}
      <motion.div 
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className={`rounded-[28px] p-5 sm:p-6 ${cardClass} relative overflow-hidden`}
      >
        <div className="relative z-10 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${dailyProgress >= 100 ? 'bg-rose-400' : dailyProgress >= 75 ? 'bg-amber-400' : 'bg-emerald-400'} animate-pulse`} />
              <span className={`text-[11px] font-bold uppercase tracking-widest ${textSecondary}`}>
                DAILY SPENDING GUARDIAN
              </span>
            </div>
            
            <div className="flex items-center gap-2">
              {onOpenGuardian && (
                <button
                  onClick={onOpenGuardian}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1.5 border transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-sm ${
                    dailyProgress >= 100
                      ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                      : dailyProgress >= 90
                        ? 'bg-orange-500/15 text-orange-400 border-orange-500/30'
                        : dailyProgress >= 75
                          ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                          : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                  }`}
                  title="Inspect Daily Budget Guardian"
                >
                  {dailyProgress >= 75 ? (
                    <ShieldAlert size={12} className="animate-pulse" />
                  ) : (
                    <ShieldCheck size={12} />
                  )}
                  <span>
                    Today: {dailyProgress >= 100 ? 'Exceeded' : dailyProgress >= 90 ? 'Critical' : dailyProgress >= 75 ? 'Approaching' : 'On Track'}
                  </span>
                </button>
              )}

              {onNavigateToWidget && (
                <button
                  onClick={onNavigateToWidget}
                  className="px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 border border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 transition-all cursor-pointer"
                  title="Open Large Phone Home Screen Widget"
                >
                  <Smartphone size={11} />
                  <span>Large Widget</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-baseline gap-1.5">
              <span 
                className="text-2xl sm:text-3xl font-black tabular-nums"
                style={{ color: settings.accentColor }}
              >
                {settings.currencySymbol}
              </span>
              <span className={`text-3xl sm:text-4xl font-black tracking-tight tabular-nums ${textPrimary}`}>
                {todaySpent.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </span>
              <span className={`text-xs font-semibold ${textSecondary} ml-1`}>
                / {effectiveDailyLimit > 0 ? `${settings.currencySymbol}${effectiveDailyLimit.toFixed(0)} limit` : 'no daily cap'}
              </span>
            </div>

            <div className="text-right">
              <span className="text-xs font-bold block tabular-nums" style={{ color: dailyProgress >= 100 ? '#F43F5E' : dailyProgress >= 75 ? '#FBBF24' : '#34D399' }}>
                {effectiveDailyLimit > 0 ? (
                  dailyProgress >= 100 ? (
                    `Exceeded by ${settings.currencySymbol}${(todaySpent - effectiveDailyLimit).toFixed(0)}`
                  ) : (
                    `${settings.currencySymbol}${dailyRemaining.toFixed(0)} left today`
                  )
                ) : (
                  'Configure in Settings'
                )}
              </span>
              <span className={`text-[10px] ${textSecondary}`}>
                {isCustomDailyLimit ? 'Custom Daily Limit' : 'Safe Daily Allowance'}
              </span>
            </div>
          </div>

          {/* Daily Track Progress Bar */}
          {effectiveDailyLimit > 0 && (
            <div className="space-y-1 pt-0.5">
              <div className={`w-full h-2 rounded-full p-0.5 border overflow-hidden ${isLight ? 'bg-neutral-200/70 border-black/5' : 'bg-black/40 border-white/8'}`}>
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(dailyProgress, 100)}%` }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  className="h-full rounded-full transition-all"
                  style={{ 
                    backgroundColor: dailyProgress >= 100 ? '#F43F5E' : dailyProgress >= 75 ? '#FBBF24' : '#34D399',
                    boxShadow: `0 0 10px ${dailyProgress >= 100 ? '#F43F5E80' : dailyProgress >= 75 ? '#FBBF2480' : '#34D39980'}`
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </motion.div>

      {/* 3. Floating Notification / Empty State Banner */}
      <motion.div 
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.14 }}
        className={`rounded-[24px] p-4 sm:p-5 ${cardClass} flex items-center gap-3.5`}
      >
        <div 
          className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 shadow-inner ${iconBadgeBg}`}
          style={{ color: settings.accentColor }}
        >
          <Sparkles size={20} strokeWidth={2.2} />
        </div>
        <div className={`text-xs sm:text-sm ${textSecondary} leading-relaxed`}>
          {topCategoryThisMonth ? (
            <span>
              <strong className={textPrimary}>{topCategoryThisMonth.name}</strong> accounts for the largest share this month ({settings.currencySymbol}{topCategoryThisMonth.amount.toLocaleString('en-IN')}).
            </span>
          ) : expenses.length === 0 ? (
            <span>
              No transactions recorded yet.<br className="hidden sm:inline" />
              Tap <strong className={textPrimary}>+ Add Expense</strong> above to log your first transaction.
            </span>
          ) : (
            <span>You're maintaining a steady pace. Keep tracking your daily transactions.</span>
          )}
        </div>
      </motion.div>

      {/* 4. Stat Cards (Spent Today, Avg Expense, Budget Status) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        
        {/* Spent Today */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35, delay: 0.18 }}
          className={`rounded-[24px] p-4 sm:p-5 ${cardClass} flex items-center justify-between`}
        >
          <div>
            <p className={`text-[10px] font-bold uppercase tracking-wider ${textSecondary}`}>SPENT TODAY</p>
            <p className={`text-2xl font-black tabular-nums mt-1 ${textPrimary}`}>
              {settings.currencySymbol}{todaySpent.toLocaleString('en-IN')}
            </p>
          </div>
          <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${iconBadgeBg}`}>
            <Calendar size={18} />
          </div>
        </motion.div>

        {/* Avg Transaction */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35, delay: 0.22 }}
          className={`rounded-[24px] p-4 sm:p-5 ${cardClass} flex items-center justify-between`}
        >
          <div>
            <p className={`text-[10px] font-bold uppercase tracking-wider ${textSecondary}`}>AVG TRANSACTION</p>
            <p className={`text-2xl font-black tabular-nums mt-1 ${textPrimary}`}>
              {settings.currencySymbol}
              {expenses.length > 0 
                ? Math.round(monthlySpent / (expenses.length || 1)).toLocaleString('en-IN')
                : '0'}
            </p>
          </div>
          <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${iconBadgeBg}`}>
            <CreditCard size={18} />
          </div>
        </motion.div>

        {/* Budget Status */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35, delay: 0.26 }}
          className={`rounded-[24px] p-4 sm:p-5 ${cardClass} flex items-center justify-between`}
        >
          <div>
            <p className={`text-[10px] font-bold uppercase tracking-wider ${textSecondary}`}>BUDGET STATUS</p>
            <p className="text-base font-extrabold text-emerald-400 flex items-center gap-1 mt-1.5">
              <TrendingUp size={16} />
              {settings.monthlyBudget > 0 ? (budgetProgress < 85 ? 'On Target' : 'Review Spend') : 'No Limit'}
            </p>
          </div>
          <button 
            onClick={onNavigateToReports}
            className="w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 transition-transform hover:scale-105 cursor-pointer"
            style={{ 
              backgroundColor: `${settings.accentColor}18`,
              borderColor: `${settings.accentColor}30`,
              color: settings.accentColor
            }}
            title="View Analytics"
          >
            <ArrowUpRight size={18} />
          </button>
        </motion.div>

      </div>

      {/* 5. 7-Day Spending Rhythm Interactive Graph */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.28 }}
        className={`rounded-[28px] p-5 sm:p-6 ${cardClass} space-y-4`}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className={`text-base font-bold ${textPrimary}`}>7-Day Spending Rhythm</h3>
            <p className={`text-xs ${textSecondary}`}>Daily expense fluctuations over the past week</p>
          </div>
          <span className={`text-[11px] font-bold px-3 py-1 rounded-full border ${iconBadgeBg}`}>
            Past 7 Days
          </span>
        </div>

        {/* Interactive Bar Chart */}
        <div className="pt-4 pb-2">
          <div className="h-36 flex items-end justify-between gap-2 sm:gap-3 px-2">
            {weeklyTrendData.map((item, idx) => {
              const heightPercent = maxDailyAmount > 0 ? (item.amount / maxDailyAmount) * 100 : 0;
              const isToday = idx === 6;

              return (
                <div key={item.dateStr} className="flex-1 flex flex-col items-center gap-2 group relative">
                  {/* Tooltip on hover */}
                  <div className={`opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 border text-[11px] font-bold px-2 py-0.5 rounded shadow-xl pointer-events-none whitespace-nowrap z-20 tabular-nums ${isLight ? 'bg-white border-black/10 text-black' : 'bg-neutral-900 border-white/10 text-white'}`}>
                    {settings.currencySymbol}{Math.round(item.amount).toLocaleString('en-IN')}
                  </div>

                  <div className={`w-full max-w-[34px] rounded-t-xl overflow-hidden flex items-end h-full ${isLight ? 'bg-neutral-200/60' : 'bg-black/30'}`}>
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.max(heightPercent, 4)}%` }}
                      transition={{ duration: 0.5, delay: idx * 0.05 }}
                      className="w-full rounded-t-xl transition-all duration-300"
                      style={{ 
                        backgroundColor: isToday ? settings.accentColor : isLight ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.2)',
                        boxShadow: isToday ? `0 0 12px ${settings.accentColor}80` : 'none'
                      }}
                    />
                  </div>

                  <span 
                    className={`text-[11px] font-semibold tracking-tight ${isToday ? 'font-bold' : textSecondary}`}
                    style={{ color: isToday ? settings.accentColor : undefined }}
                  >
                    {item.dayLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>

      {/* 6. Recent Transactions List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className={`text-base font-bold ${textPrimary}`}>Recent Transactions</h3>
          <button 
            onClick={onNavigateToExpenses}
            className="text-xs font-bold flex items-center gap-1 transition-transform hover:translate-x-0.5 cursor-pointer"
            style={{ color: settings.accentColor }}
          >
            View All <ChevronRight size={14} />
          </button>
        </div>

        {recentExpenses.length === 0 ? (
          <div className={`rounded-[24px] p-8 ${cardClass} text-center space-y-2`}>
            <p className={`text-sm ${textSecondary}`}>No expenses recorded yet.</p>
            <button
              onClick={onOpenAddModal}
              className="text-xs font-bold cursor-pointer hover:underline"
              style={{ color: settings.accentColor }}
            >
              + Add your first expense
            </button>
          </div>
        ) : (
          <div className={`rounded-[28px] ${cardClass} divide-y ${isLight ? 'divide-black/[0.05]' : 'divide-white/[0.05]'} overflow-hidden`}>
            {recentExpenses.map((exp) => {
              const cat = categoryMap.get(exp.categoryId);
              const txDate = new Date(exp.transactionDate);
              const timeString = txDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

              return (
                <button
                  key={exp.id}
                  onClick={() => onSelectExpense(exp)}
                  className={`w-full p-4 flex items-center justify-between hover:bg-white/[0.04] transition-colors text-left group cursor-pointer`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div 
                      className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border border-white/5 shadow-sm"
                      style={{ 
                        backgroundColor: `${cat?.color || settings.accentColor}18`,
                        color: cat?.color || settings.accentColor
                      }}
                    >
                      <CategoryIcon iconName={cat?.icon || 'Utensils'} size={18} />
                    </div>
                    <div className="min-w-0">
                      <p className={`text-sm font-semibold truncate ${textPrimary} group-hover:text-amber-400 transition-colors`}>
                        {exp.merchant || cat?.name || 'Expense'}
                      </p>
                      <p className={`text-xs truncate flex items-center gap-1.5 mt-0.5 ${textSecondary}`}>
                        <span>{cat?.name}</span>
                        <span>•</span>
                        <span>{timeString}</span>
                        {exp.paymentMethod && (
                          <>
                            <span>•</span>
                            <span className="font-mono text-[10px] uppercase opacity-75">{exp.paymentMethod}</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0 ml-3">
                    <p className={`text-sm font-black tabular-nums ${textPrimary}`}>
                      - {settings.currencySymbol}{(exp.amount / 100).toLocaleString('en-IN')}
                    </p>
                    {exp.note && (
                      <p className={`text-[11px] truncate max-w-[120px] ${textSecondary}`}>{exp.note}</p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
};

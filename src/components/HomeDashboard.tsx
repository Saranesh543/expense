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
  ChevronRight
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
}

export const HomeDashboard: React.FC<Props> = ({
  expenses,
  categories,
  settings,
  onOpenAddModal,
  onSelectExpense,
  onNavigateToExpenses,
  onNavigateToReports,
  onNavigateToSettings
}) => {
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
    topCategoryThisMonth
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

    return {
      monthlySpent: monthlySpentVal,
      todaySpent: totalTodayPaise / 100,
      weeklyTrendData: dailyBuckets,
      budgetProgress: progress,
      remainingBudget: remaining,
      recentExpenses: sortedRecent,
      topCategoryThisMonth: topCatObj ? { name: topCatObj.name, amount: topCatMax / 100 } : null
    };
  }, [expenses, settings.monthlyBudget, categoryMap]);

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
    });
  }, []);

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 pb-24 sm:pb-12 space-y-6">
      
      {/* Header & Greeting */}
      <motion.div 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2"
      >
        <div>
          <p className="text-sm font-medium text-neutral-400">{greeting}{settings.userName ? ',' : ''}</p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white flex items-center gap-2">
            {settings.userName || 'Expense Tracker'} <span className="inline-block animate-wave">👋</span>
          </h1>
          <p className="text-xs text-neutral-500 font-medium tracking-wide uppercase mt-0.5">{formattedDate}</p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto mt-2 sm:mt-0">
          <button
            onClick={onOpenAddModal}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full text-black font-semibold text-sm shadow-lg shadow-amber-500/20 hover:brightness-110 active:scale-95 transition-all cursor-pointer"
            style={{ backgroundColor: settings.accentColor }}
          >
            <Plus size={18} strokeWidth={2.5} />
            <span>Add Expense</span>
          </button>
        </div>
      </motion.div>

      {/* Main Monthly Hero Section */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35, delay: 0.05 }}
        className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-gradient-to-b from-[#181818] to-[#121212] border border-white/[0.08] shadow-2xl"
      >
        <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
        
        <div className="relative z-10 space-y-4">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-semibold uppercase tracking-widest text-neutral-400">Total Spent this Month</span>
            <span className="text-xs text-neutral-400 font-medium">
              {settings.monthlyBudget > 0 
                ? `Budget: ${settings.currencySymbol}${settings.monthlyBudget.toLocaleString('en-IN')}`
                : 'No budget set'}
            </span>
          </div>

          <div className="flex items-baseline gap-1">
            <span className="text-3xl sm:text-4xl font-bold text-amber-400/90">{settings.currencySymbol}</span>
            <span className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white tabular-nums">
              {monthlySpent.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </span>
          </div>

          {/* Minimalist Floating Budget Bar */}
          <div className="space-y-2 pt-2">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-400 font-medium">
                {settings.monthlyBudget > 0 ? (
                  budgetProgress >= 100 ? (
                    <span className="text-rose-400 font-semibold">Budget Exceeded</span>
                  ) : (
                    <span>{settings.currencySymbol}{remainingBudget.toLocaleString('en-IN')} remaining</span>
                  )
                ) : (
                  <span>Set a budget in Settings to track your monthly limit</span>
                )}
              </span>
              <span className="font-bold text-amber-400 tabular-nums">
                {settings.monthlyBudget > 0 ? `${Math.round(budgetProgress)}%` : '—'}
              </span>
            </div>

            <div className="w-full h-2.5 rounded-full bg-neutral-800/80 overflow-hidden p-0.5 border border-white/5">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${settings.monthlyBudget > 0 ? Math.min(budgetProgress, 100) : 0}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="h-full rounded-full transition-all"
                style={{ 
                  backgroundColor: budgetProgress > 90 ? '#F05A67' : settings.accentColor,
                  boxShadow: `0 0 12px ${budgetProgress > 90 ? 'rgba(240,90,103,0.5)' : 'rgba(255,193,7,0.4)'}`
                }}
              />
            </div>
          </div>
        </div>
      </motion.div>

      {/* Floating Smart Insight & Quick Metric Pills */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        
        {/* Dynamic AI / Pattern Insight */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="sm:col-span-3 rounded-2xl p-4 bg-[#161616]/90 border border-white/[0.08] flex items-center gap-3 backdrop-blur-md"
        >
          <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 shrink-0">
            <Sparkles size={18} />
          </div>
          <div className="text-sm text-neutral-300">
            {topCategoryThisMonth ? (
              <span>
                <strong className="text-white">{topCategoryThisMonth.name}</strong> accounts for largest share this month ({settings.currencySymbol}{topCategoryThisMonth.amount.toLocaleString('en-IN')}).
              </span>
            ) : expenses.length === 0 ? (
              <span>No transactions recorded yet. Tap <strong>+ Add Expense</strong> above to log your first transaction.</span>
            ) : (
              <span>You're maintaining a steady pace. Keep tracking your daily transactions.</span>
            )}
          </div>
        </motion.div>

        {/* Metric Pill: Today's Spend */}
        <div className="rounded-2xl p-4 bg-[#141414] border border-white/[0.06] flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-neutral-400 uppercase tracking-wider">Spent Today</p>
            <p className="text-xl font-bold text-white tabular-nums mt-1">
              {settings.currencySymbol}{todaySpent.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-neutral-800 text-neutral-300">
            <Calendar size={18} />
          </div>
        </div>

        {/* Metric Pill: Avg Expense */}
        <div className="rounded-2xl p-4 bg-[#141414] border border-white/[0.06] flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-neutral-400 uppercase tracking-wider">Avg Transaction</p>
            <p className="text-xl font-bold text-white tabular-nums mt-1">
              {settings.currencySymbol}
              {expenses.length > 0 
                ? Math.round(monthlySpent / (expenses.length || 1)).toLocaleString('en-IN')
                : '0'}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-neutral-800 text-neutral-300">
            <CreditCard size={18} />
          </div>
        </div>

        {/* Metric Pill: Monthly Pace */}
        <div className="rounded-2xl p-4 bg-[#141414] border border-white/[0.06] flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-neutral-400 uppercase tracking-wider">Budget Status</p>
            <p className="text-base font-bold text-emerald-400 flex items-center gap-1 mt-1">
              <TrendingUp size={16} />
              {settings.monthlyBudget > 0 ? (budgetProgress < 85 ? 'On Target' : 'Review Spend') : 'No Limit'}
            </p>
          </div>
          <button 
            onClick={onNavigateToReports}
            className="text-xs text-amber-400 font-semibold hover:underline flex items-center gap-0.5 cursor-pointer"
          >
            Reports <ArrowUpRight size={14} />
          </button>
        </div>

      </div>

      {/* 7-Day Spending Trend Interactive Graph */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.15 }}
        className="rounded-3xl p-5 sm:p-6 bg-[#141414] border border-white/[0.07] space-y-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-white">7-Day Spending Rhythm</h3>
            <p className="text-xs text-neutral-400">Daily expenses over the past week</p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-neutral-800 text-neutral-300">
            Past 7 Days
          </span>
        </div>

        {/* Interactive Bar Chart */}
        <div className="pt-4 pb-2">
          <div className="h-36 flex items-end justify-between gap-2 sm:gap-4 px-2">
            {weeklyTrendData.map((item, idx) => {
              const heightPercent = maxDailyAmount > 0 ? (item.amount / maxDailyAmount) * 100 : 0;
              const isToday = idx === 6;

              return (
                <div key={item.dateStr} className="flex-1 flex flex-col items-center gap-2 group relative">
                  {/* Tooltip on hover */}
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 bg-neutral-900 border border-white/10 text-white text-[11px] font-semibold px-2 py-0.5 rounded shadow-lg pointer-events-none whitespace-nowrap z-20 tabular-nums">
                    {settings.currencySymbol}{Math.round(item.amount).toLocaleString('en-IN')}
                  </div>

                  <div className="w-full max-w-[36px] bg-neutral-800/60 rounded-t-lg overflow-hidden flex items-end h-full">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.max(heightPercent, 4)}%` }}
                      transition={{ duration: 0.5, delay: idx * 0.05 }}
                      className={`w-full rounded-t-lg transition-colors ${
                        isToday ? 'bg-amber-400' : 'bg-neutral-600 group-hover:bg-amber-400/70'
                      }`}
                    />
                  </div>

                  <span className={`text-[11px] font-medium ${isToday ? 'text-amber-400 font-bold' : 'text-neutral-400'}`}>
                    {item.dayLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>

      {/* Recent Transactions List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-base font-semibold text-white">Recent Transactions</h3>
          <button 
            onClick={onNavigateToExpenses}
            className="text-xs font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1 cursor-pointer transition-colors"
          >
            View All <ChevronRight size={14} />
          </button>
        </div>

        {recentExpenses.length === 0 ? (
          <div className="rounded-2xl p-8 bg-[#141414] border border-white/[0.06] text-center space-y-2">
            <p className="text-sm text-neutral-400">No expenses recorded yet.</p>
            <button
              onClick={onOpenAddModal}
              className="text-xs font-semibold text-amber-400 hover:underline cursor-pointer"
            >
              + Add your first expense
            </button>
          </div>
        ) : (
          <div className="rounded-2xl bg-[#141414] border border-white/[0.07] divide-y divide-white/[0.05] overflow-hidden">
            {recentExpenses.map((exp) => {
              const cat = categoryMap.get(exp.categoryId);
              const txDate = new Date(exp.transactionDate);
              const timeString = txDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

              return (
                <button
                  key={exp.id}
                  onClick={() => onSelectExpense(exp)}
                  className="w-full p-4 flex items-center justify-between hover:bg-white/[0.02] transition-colors text-left group cursor-pointer"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div 
                      className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
                      style={{ 
                        backgroundColor: `${cat?.color || '#FFC107'}18`,
                        color: cat?.color || '#FFC107'
                      }}
                    >
                      <CategoryIcon iconName={cat?.icon || 'Utensils'} size={18} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate group-hover:text-amber-400 transition-colors">
                        {exp.merchant || cat?.name || 'Expense'}
                      </p>
                      <p className="text-xs text-neutral-400 truncate flex items-center gap-1.5 mt-0.5">
                        <span>{cat?.name}</span>
                        <span>•</span>
                        <span>{timeString}</span>
                        {exp.paymentMethod && (
                          <>
                            <span>•</span>
                            <span className="text-neutral-500 font-mono text-[10px] uppercase">{exp.paymentMethod}</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0 ml-3">
                    <p className="text-sm font-bold text-white tabular-nums">
                      - {settings.currencySymbol}{(exp.amount / 100).toLocaleString('en-IN')}
                    </p>
                    {exp.note && (
                      <p className="text-[11px] text-neutral-500 truncate max-w-[120px]">{exp.note}</p>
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

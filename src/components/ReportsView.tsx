import React, { useState, useMemo } from 'react';
import { Category, Expense, AppSettings } from '../types';
import { CategoryIcon } from './CategoryIcon';
import { 
  TrendingUp, 
  PieChart, 
  Calendar, 
  Award,
  Wallet,
  ArrowUpRight,
  Sparkles
} from 'lucide-react';
import { motion } from 'motion/react';

interface Props {
  expenses: Expense[];
  categories: Category[];
  settings: AppSettings;
}

type TimeRange = 'week' | 'month' | 'last_month' | 'all';

export const ReportsView: React.FC<Props> = ({
  expenses,
  categories,
  settings,
}) => {
  const isLight = settings.theme === 'light';
  const cardClass = isLight ? 'glass-surface-light' : 'glass-surface';
  const textPrimary = isLight ? 'text-neutral-900' : 'text-white';
  const textSecondary = isLight ? 'text-neutral-500' : 'text-neutral-400';
  const iconBadgeBg = isLight ? 'bg-black/[0.04] border-black/[0.08] text-neutral-700' : 'bg-white/[0.06] border-white/10 text-neutral-300';

  const [timeRange, setTimeRange] = useState<TimeRange>('month');

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    categories.forEach(c => map.set(c.id, c));
    return map;
  }, [categories]);

  // Filter expenses by selected time range
  const { 
    filteredExpenses, 
    totalSpending, 
    averageExpense, 
    highestExpense,
    categoryBreakdown,
    trendData 
  } = useMemo(() => {
    const now = new Date();
    let startDate = new Date();
    let endDate = new Date();

    if (timeRange === 'week') {
      startDate.setDate(now.getDate() - 7);
      startDate.setHours(0, 0, 0, 0);
    } else if (timeRange === 'month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else if (timeRange === 'last_month') {
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
    } else {
      startDate = new Date(2020, 0, 1);
    }

    const filtered = expenses.filter(e => {
      const d = new Date(e.transactionDate);
      if (timeRange === 'last_month') {
        return d >= startDate && d <= endDate;
      }
      return d >= startDate;
    });

    let totalPaise = 0;
    let maxExpense: Expense | null = null;
    const catTotals = new Map<string, number>();
    const dailyMap = new Map<string, number>();

    filtered.forEach(e => {
      totalPaise += e.amount;
      catTotals.set(e.categoryId, (catTotals.get(e.categoryId) || 0) + e.amount);

      if (!maxExpense || e.amount > maxExpense.amount) {
        maxExpense = e;
      }

      // Group for trend chart
      const txDate = new Date(e.transactionDate);
      const dayKey = txDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
      dailyMap.set(dayKey, (dailyMap.get(dayKey) || 0) + (e.amount / 100));
    });

    const total = totalPaise / 100;
    const avg = filtered.length > 0 ? total / filtered.length : 0;

    // Breakdown list
    const breakdown = Array.from(catTotals.entries())
      .map(([catId, amountPaise]) => {
        const cat = categoryMap.get(catId);
        const amount = amountPaise / 100;
        const percentage = total > 0 ? Math.round((amount / total) * 100) : 0;
        return {
          id: catId,
          name: cat?.name || 'Other',
          icon: cat?.icon || 'HelpCircle',
          color: cat?.color || settings.accentColor,
          amount,
          percentage,
        };
      })
      .sort((a, b) => b.amount - a.amount);

    // Trend points
    let trend = Array.from(dailyMap.entries()).map(([label, value]) => ({ label, value }));
    if (trend.length > 0) {
      trend = trend.slice(-8);
    }

    return {
      filteredExpenses: filtered,
      totalSpending: total,
      averageExpense: avg,
      highestExpense: maxExpense ? { ...maxExpense, amount: maxExpense.amount / 100 } : null,
      categoryBreakdown: breakdown,
      trendData: trend
    };
  }, [expenses, timeRange, categoryMap, settings.accentColor]);

  // Donut SVG Math calculations
  const donutSegments = useMemo(() => {
    const total = totalSpending || 1;
    let accumulatedAngle = 0;
    const radius = 50;
    const circumference = 2 * Math.PI * radius;

    return categoryBreakdown.map((item) => {
      const strokeDasharray = (item.amount / total) * circumference;
      const strokeDashoffset = -accumulatedAngle;
      accumulatedAngle += strokeDasharray;

      return {
        ...item,
        strokeDasharray: `${strokeDasharray} ${circumference}`,
        strokeDashoffset,
      };
    });
  }, [categoryBreakdown, totalSpending]);

  const maxTrendValue = useMemo(() => {
    return Math.max(...trendData.map(t => t.value), 100);
  }, [trendData]);

  return (
    <div className="w-full max-w-xl mx-auto px-4 sm:px-6 py-5 pb-28 space-y-5">
      
      {/* Header & Range Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${textPrimary}`}>
            Analytics
          </h1>
          <p className={`text-xs mt-1 font-medium ${textSecondary}`}>
            Spending patterns & category breakdowns
          </p>
        </div>

        {/* Time range switcher */}
        <div 
          className={`flex items-center gap-1 p-1 rounded-full border self-start sm:self-auto ${
            isLight ? 'bg-black/[0.03] border-black/[0.06]' : 'bg-white/[0.04] border-white/[0.08]'
          }`}
        >
          {(['week', 'month', 'last_month', 'all'] as TimeRange[]).map(t => (
            <button
              key={t}
              onClick={() => setTimeRange(t)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold capitalize transition-all cursor-pointer ${
                timeRange === t
                  ? 'text-black shadow-md'
                  : 'text-neutral-400 hover:text-white'
              }`}
              style={{
                backgroundColor: timeRange === t ? settings.accentColor : undefined,
              }}
            >
              {t === 'last_month' ? 'Last Mo' : t === 'all' ? 'All' : t}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        
        {/* Total Spending */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          className={`rounded-[24px] p-4 sm:p-5 ${cardClass} space-y-2`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${textSecondary}`}>TOTAL SPENT</span>
            <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${iconBadgeBg}`}>
              <Wallet size={15} />
            </div>
          </div>
          <p className={`text-2xl font-black tabular-nums ${textPrimary}`}>
            {settings.currencySymbol}{totalSpending.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </p>
          <p className={`text-[11px] font-medium ${textSecondary}`}>{filteredExpenses.length} transactions</p>
        </motion.div>

        {/* Average Expense */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, delay: 0.05 }}
          className={`rounded-[24px] p-4 sm:p-5 ${cardClass} space-y-2`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${textSecondary}`}>AVERAGE</span>
            <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${iconBadgeBg}`}>
              <TrendingUp size={15} />
            </div>
          </div>
          <p className={`text-2xl font-black tabular-nums ${textPrimary}`}>
            {settings.currencySymbol}{Math.round(averageExpense).toLocaleString('en-IN')}
          </p>
          <p className={`text-[11px] font-medium ${textSecondary}`}>Per transaction</p>
        </motion.div>

        {/* Highest Single Expense */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className={`rounded-[24px] p-4 sm:p-5 ${cardClass} space-y-2`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${textSecondary}`}>LARGEST</span>
            <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${iconBadgeBg}`}>
              <Award size={15} />
            </div>
          </div>
          <p className={`text-2xl font-black tabular-nums truncate ${textPrimary}`}>
            {highestExpense ? `${settings.currencySymbol}${highestExpense.amount.toLocaleString('en-IN')}` : '—'}
          </p>
          <p className={`text-[11px] font-medium truncate ${textSecondary}`}>
            {highestExpense ? (highestExpense.merchant || 'Single purchase') : 'No records'}
          </p>
        </motion.div>

      </div>

      {/* Category Breakdown Donut & Legend */}
      <motion.div 
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.15 }}
        className={`rounded-[28px] p-5 sm:p-6 ${cardClass} space-y-5`}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className={`text-base font-bold ${textPrimary}`}>Category Breakdown</h3>
            <p className={`text-xs ${textSecondary}`}>Distribution of spending by category</p>
          </div>
          <span className={`text-[11px] font-bold px-3 py-1 rounded-full border ${iconBadgeBg}`}>
            {categoryBreakdown.length} Categories
          </span>
        </div>

        {categoryBreakdown.length === 0 ? (
          <p className={`text-xs ${textSecondary} text-center py-8`}>No transaction records for this period.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            
            {/* Donut Chart SVG */}
            <div className="md:col-span-5 flex flex-col items-center justify-center relative py-2">
              <div className="relative w-40 h-40 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
                  <circle
                    cx="60"
                    cy="60"
                    r="50"
                    fill="transparent"
                    stroke={isLight ? '#E2E8F0' : 'rgba(255,255,255,0.06)'}
                    strokeWidth="14"
                  />
                  {donutSegments.map((seg) => (
                    <circle
                      key={seg.id}
                      cx="60"
                      cy="60"
                      r="50"
                      fill="transparent"
                      stroke={seg.color}
                      strokeWidth="14"
                      strokeDasharray={seg.strokeDasharray}
                      strokeDashoffset={seg.strokeDashoffset}
                      strokeLinecap="round"
                      className="transition-all duration-700 hover:opacity-80"
                    />
                  ))}
                </svg>

                {/* Center text inside donut */}
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                  <span className={`text-[10px] uppercase font-bold tracking-widest ${textSecondary}`}>Total</span>
                  <span className={`text-base font-black tabular-nums ${textPrimary}`}>
                    {settings.currencySymbol}{Math.round(totalSpending).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>

            {/* Interactive Progress List Legend */}
            <div className="md:col-span-7 space-y-3">
              {categoryBreakdown.map((cat) => (
                <div key={cat.id} className="space-y-1.5 group">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-3 h-3 rounded-full shrink-0 shadow-sm" 
                        style={{ backgroundColor: cat.color }} 
                      />
                      <span className={`font-semibold ${textPrimary}`}>{cat.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`font-bold tabular-nums ${textPrimary}`}>
                        {settings.currencySymbol}{cat.amount.toLocaleString('en-IN')}
                      </span>
                      <span className={`font-mono text-[11px] w-8 text-right font-bold ${textSecondary}`}>
                        {cat.percentage}%
                      </span>
                    </div>
                  </div>

                  {/* Progress bar with glowing color */}
                  <div className={`w-full h-2 rounded-full overflow-hidden ${isLight ? 'bg-neutral-200' : 'bg-black/40'}`}>
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ 
                        width: `${cat.percentage}%`,
                        backgroundColor: cat.color,
                        boxShadow: `0 0 10px ${cat.color}60`
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}
      </motion.div>

      {/* Spending Trend Daily Curve */}
      <motion.div 
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.2 }}
        className={`rounded-[28px] p-5 sm:p-6 ${cardClass} space-y-4`}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className={`text-base font-bold ${textPrimary}`}>Daily Spending Curve</h3>
            <p className={`text-xs ${textSecondary}`}>Day-by-day fluctuation across transactions</p>
          </div>
          {trendData.length > 0 && (
            <span className={`text-xs font-mono font-bold ${textSecondary}`}>
              Peak: {settings.currencySymbol}{Math.round(maxTrendValue).toLocaleString('en-IN')}
            </span>
          )}
        </div>

        {trendData.length === 0 ? (
          <p className={`text-xs ${textSecondary} text-center py-8`}>No daily transaction records for this period.</p>
        ) : (
          <div className="pt-4 pb-2">
            <div className="h-40 flex items-end justify-between gap-2 sm:gap-3 px-2">
              {trendData.map((d, i) => {
                const heightPercent = maxTrendValue > 0 ? (d.value / maxTrendValue) * 100 : 0;
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-2 group relative">
                    <div className={`opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 border text-[11px] font-bold px-2 py-0.5 rounded shadow-xl pointer-events-none whitespace-nowrap z-20 tabular-nums ${isLight ? 'bg-white border-black/10 text-black' : 'bg-neutral-900 border-white/10 text-white'}`}>
                      {settings.currencySymbol}{Math.round(d.value).toLocaleString('en-IN')}
                    </div>

                    <div className={`w-full max-w-[36px] rounded-t-xl overflow-hidden flex items-end h-full ${isLight ? 'bg-neutral-200/60' : 'bg-black/30'}`}>
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${Math.max(heightPercent, 6)}%` }}
                        transition={{ duration: 0.5, delay: i * 0.04 }}
                        className="w-full rounded-t-xl"
                        style={{
                          background: `linear-gradient(to top, ${settings.accentColor}, #FFF)`,
                          boxShadow: `0 0 12px ${settings.accentColor}60`
                        }}
                      />
                    </div>

                    <span className={`text-[10px] font-bold truncate max-w-[45px] ${textSecondary}`}>
                      {d.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </motion.div>

    </div>
  );
};

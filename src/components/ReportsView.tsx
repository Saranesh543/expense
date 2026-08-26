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
          color: cat?.color || '#FFC107',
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
  }, [expenses, timeRange, categoryMap]);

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
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 pb-24 sm:pb-12 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">Analytics & Reports</h1>
          <p className="text-xs text-neutral-400 mt-1">
            Visual breakdown of spending patterns and category distribution
          </p>
        </div>

        {/* Time range switcher */}
        <div className="flex items-center gap-1 p-1 rounded-2xl bg-[#151515] border border-white/[0.08] self-start sm:self-auto">
          {(['week', 'month', 'last_month', 'all'] as TimeRange[]).map(t => (
            <button
              key={t}
              onClick={() => setTimeRange(t)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all cursor-pointer ${
                timeRange === t
                  ? 'bg-amber-400 text-black shadow-sm'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              {t === 'last_month' ? 'Last Month' : t === 'all' ? 'All Time' : t}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        
        {/* Total Spending */}
        <div className="rounded-3xl p-5 bg-[#141414] border border-white/[0.07] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">Total Spending</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
              <Wallet size={16} />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
            {settings.currencySymbol}{totalSpending.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </p>
          <p className="text-xs text-neutral-500">{filteredExpenses.length} transactions in this period</p>
        </div>

        {/* Average Expense */}
        <div className="rounded-3xl p-5 bg-[#141414] border border-white/[0.07] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">Average Expense</span>
            <div className="p-2 rounded-xl bg-neutral-800 text-neutral-300">
              <TrendingUp size={16} />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
            {settings.currencySymbol}{Math.round(averageExpense).toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-neutral-500">Per transaction mean</p>
        </div>

        {/* Highest Single Expense */}
        <div className="rounded-3xl p-5 bg-[#141414] border border-white/[0.07] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">Largest Purchase</span>
            <div className="p-2 rounded-xl bg-neutral-800 text-neutral-300">
              <Award size={16} />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums truncate">
            {highestExpense ? `${settings.currencySymbol}${highestExpense.amount.toLocaleString('en-IN')}` : '—'}
          </p>
          <p className="text-xs text-neutral-500 truncate">
            {highestExpense ? (highestExpense.merchant || 'Single purchase') : 'No records'}
          </p>
        </div>

      </div>

      {/* Category Breakdown Donut & Legend */}
      <div className="rounded-3xl p-6 bg-[#141414] border border-white/[0.07] space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-white">Category Breakdown</h3>
            <p className="text-xs text-neutral-400">Distribution of your spending by category</p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-neutral-800 text-neutral-300">
            {categoryBreakdown.length} Active Categories
          </span>
        </div>

        {categoryBreakdown.length === 0 ? (
          <p className="text-xs text-neutral-400 text-center py-8">No category data for this period.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            
            {/* Donut Chart SVG */}
            <div className="md:col-span-5 flex flex-col items-center justify-center relative py-4">
              <div className="relative w-44 h-44 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
                  <circle
                    cx="60"
                    cy="60"
                    r="50"
                    fill="transparent"
                    stroke="#222"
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
                  <span className="text-[10px] uppercase font-bold tracking-widest text-neutral-400">Total</span>
                  <span className="text-base font-bold text-white tabular-nums">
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
                        className="w-3 h-3 rounded-full shrink-0" 
                        style={{ backgroundColor: cat.color }} 
                      />
                      <span className="font-semibold text-neutral-200">{cat.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-white font-bold tabular-nums">
                        {settings.currencySymbol}{cat.amount.toLocaleString('en-IN')}
                      </span>
                      <span className="text-neutral-400 font-mono text-[11px] w-8 text-right">
                        {cat.percentage}%
                      </span>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full h-2 rounded-full bg-neutral-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ 
                        width: `${cat.percentage}%`,
                        backgroundColor: cat.color
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}
      </div>

      {/* Spending Trend Line Chart */}
      <div className="rounded-3xl p-6 bg-[#141414] border border-white/[0.07] space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-white">Daily Spending Curve</h3>
            <p className="text-xs text-neutral-400">Day-by-day fluctuation across transactions</p>
          </div>
          {trendData.length > 0 && (
            <span className="text-xs font-mono text-neutral-400">Peak: {settings.currencySymbol}{Math.round(maxTrendValue).toLocaleString('en-IN')}</span>
          )}
        </div>

        {trendData.length === 0 ? (
          <p className="text-xs text-neutral-400 text-center py-8">No daily transaction records for this period.</p>
        ) : (
          <div className="pt-6 pb-2">
            <div className="h-44 flex items-end justify-between gap-2 sm:gap-4 px-2">
              {trendData.map((d, i) => {
                const heightPercent = maxTrendValue > 0 ? (d.value / maxTrendValue) * 100 : 0;
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-2 group relative">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 bg-neutral-900 border border-white/10 text-white text-[11px] font-semibold px-2 py-0.5 rounded shadow-lg pointer-events-none whitespace-nowrap z-20 tabular-nums">
                      {settings.currencySymbol}{Math.round(d.value).toLocaleString('en-IN')}
                    </div>

                    <div className="w-full max-w-[40px] bg-neutral-800/60 rounded-t-xl overflow-hidden flex items-end h-full">
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${Math.max(heightPercent, 6)}%` }}
                        transition={{ duration: 0.5, delay: i * 0.04 }}
                        className="w-full bg-gradient-to-t from-amber-500 to-amber-300 rounded-t-xl"
                      />
                    </div>

                    <span className="text-[10px] font-medium text-neutral-400 truncate max-w-[50px]">
                      {d.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

    </div>
  );
};

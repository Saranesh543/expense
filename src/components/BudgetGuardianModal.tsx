import React, { useState } from 'react';
import { BudgetGuardianAnalysis, AppSettings, Category } from '../types';
import { 
  ShieldAlert, 
  ShieldCheck, 
  AlertTriangle, 
  X, 
  TrendingUp, 
  Calendar, 
  DollarSign, 
  Zap, 
  Sparkles, 
  Sliders, 
  Clock,
  Bell,
  BellOff,
  Sun
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface BudgetGuardianModalProps {
  isOpen: boolean;
  onClose: () => void;
  analysis: BudgetGuardianAnalysis;
  settings: AppSettings;
  categories: Category[];
  onNavigateToAdvisor?: () => void;
  onNavigateToSettings?: () => void;
}

export function BudgetGuardianModal({
  isOpen,
  onClose,
  analysis,
  settings,
  categories,
  onNavigateToAdvisor,
  onNavigateToSettings,
}: BudgetGuardianModalProps) {
  const [activeTab, setActiveTab] = useState<'daily' | 'monthly'>('daily');

  if (!isOpen) return null;

  const isLight = settings.theme === 'light';
  const {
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
    categoryAlerts,
    // Daily spending metrics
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
  } = analysis;

  const dailyNotificationsActive = settings.enableNotifications !== false && settings.enableDailyNotifications !== false;

  const getMonthlyBadge = () => {
    switch (status) {
      case 'exceeded':
        return {
          icon: AlertTriangle,
          title: 'Monthly Limit Exceeded',
          color: '#F43F5E',
          bgColor: 'bg-rose-500/15',
          borderColor: 'border-rose-500/30',
          textColor: 'text-rose-400',
          desc: `You have spent ${settings.currencySymbol}${(monthlySpent - monthlyBudget).toFixed(0)} more than your monthly budget.`,
        };
      case 'critical':
        return {
          icon: ShieldAlert,
          title: 'Critical Warning (90%+ Used)',
          color: '#FB923C',
          bgColor: 'bg-orange-500/15',
          borderColor: 'border-orange-500/30',
          textColor: 'text-orange-400',
          desc: `Approaching your monthly limit! Only ${settings.currencySymbol}${remainingBudget.toFixed(0)} left for the next ${daysRemaining} days.`,
        };
      case 'approaching':
        return {
          icon: ShieldAlert,
          title: 'Approaching Monthly Limit (75%+)',
          color: '#FBBF24',
          bgColor: 'bg-amber-500/15',
          borderColor: 'border-amber-500/30',
          textColor: 'text-amber-400',
          desc: `You have utilized ${percentUsed.toFixed(0)}% of your monthly budget. Watch out for non-essential purchases.`,
        };
      case 'healthy':
      default:
        return {
          icon: ShieldCheck,
          title: isVelocityHigh ? 'Spending Pace Above Average' : 'Monthly Pace Healthy',
          color: isVelocityHigh ? '#38BDF8' : '#34D399',
          bgColor: isVelocityHigh ? 'bg-sky-500/15' : 'bg-emerald-500/15',
          borderColor: isVelocityHigh ? 'border-sky-500/30' : 'border-emerald-500/30',
          textColor: isVelocityHigh ? 'text-sky-400' : 'text-emerald-400',
          desc: isVelocityHigh 
            ? 'You are within limit, but daily velocity tracks higher than the calendar rate.'
            : 'You are well on track with your monthly spending goals!',
        };
    }
  };

  const getDailyBadge = () => {
    switch (dailyStatus) {
      case 'exceeded':
        return {
          icon: AlertTriangle,
          title: 'Daily Limit Exceeded',
          color: '#F43F5E',
          bgColor: 'bg-rose-500/15',
          borderColor: 'border-rose-500/30',
          textColor: 'text-rose-400',
          desc: dailyAlertDetails,
        };
      case 'critical':
        return {
          icon: ShieldAlert,
          title: 'Critical Daily Warning (90%+)',
          color: '#FB923C',
          bgColor: 'bg-orange-500/15',
          borderColor: 'border-orange-500/30',
          textColor: 'text-orange-400',
          desc: dailyAlertDetails,
        };
      case 'approaching':
        return {
          icon: ShieldAlert,
          title: 'Approaching Daily Limit (75%+)',
          color: '#FBBF24',
          bgColor: 'bg-amber-500/15',
          borderColor: 'border-amber-500/30',
          textColor: 'text-amber-400',
          desc: dailyAlertDetails,
        };
      case 'unconfigured':
        return {
          icon: ShieldAlert,
          title: 'Daily Limit Not Set',
          color: '#9CA3AF',
          bgColor: 'bg-zinc-500/15',
          borderColor: 'border-zinc-500/30',
          textColor: 'text-zinc-400',
          desc: 'Set a daily spending cap in Settings to activate the live Daily Guardian.',
        };
      case 'healthy':
      default:
        return {
          icon: ShieldCheck,
          title: 'Daily Spend on Track',
          color: '#34D399',
          bgColor: 'bg-emerald-500/15',
          borderColor: 'border-emerald-500/30',
          textColor: 'text-emerald-400',
          desc: dailyAlertDetails,
        };
    }
  };

  const currentBadge = activeTab === 'daily' ? getDailyBadge() : getMonthlyBadge();
  const StatusIcon = currentBadge.icon;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
        {/* Backdrop blur overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/70 backdrop-blur-md cursor-pointer"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 15 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className={`relative z-10 w-full max-w-lg rounded-[28px] sm:rounded-3xl p-5 sm:p-7 shadow-2xl border overflow-hidden ${
            isLight ? 'glass-surface-light-elevated text-zinc-900' : 'glass-surface-elevated text-zinc-100'
          }`}
          style={{
            boxShadow: `0 24px 60px -12px rgba(0, 0, 0, 0.7), 0 0 40px -10px ${currentBadge.color}35`,
          }}
        >
          {/* Ambient Glow */}
          <div 
            className="absolute -top-24 -right-24 w-60 h-60 rounded-full blur-3xl pointer-events-none opacity-20"
            style={{ backgroundColor: currentBadge.color }}
          />

          {/* Header */}
          <div className="flex items-center justify-between pb-3.5 border-b border-white/10 relative z-10">
            <div className="flex items-center gap-3">
              <div 
                className="w-10 h-10 rounded-2xl flex items-center justify-center shadow-lg"
                style={{ 
                  backgroundColor: `${currentBadge.color}25`,
                  border: `1px solid ${currentBadge.color}55`,
                }}
              >
                <StatusIcon size={22} style={{ color: currentBadge.color }} />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-extrabold tracking-tight flex items-center gap-2">
                  Budget Guardian
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/10 border border-white/10">
                    Live
                  </span>
                </h3>
                <p className="text-xs opacity-70">
                  Daily spending tracking & monthly pace auditor
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center opacity-70 hover:opacity-100 hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Close Budget Guardian"
            >
              <X size={18} />
            </button>
          </div>

          {/* Tab Selector: Daily Tracker vs Monthly Monitor */}
          <div className="pt-3.5 pb-2">
            <div className={`p-1 rounded-2xl border flex items-center ${isLight ? 'bg-black/[0.04] border-black/5' : 'bg-white/[0.04] border-white/8'}`}>
              <button
                type="button"
                onClick={() => setActiveTab('daily')}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'daily'
                    ? isLight 
                      ? 'bg-white text-zinc-900 shadow-sm' 
                      : 'bg-white/15 text-white shadow-sm'
                    : 'opacity-65 hover:opacity-100'
                }`}
                style={{
                  color: activeTab === 'daily' ? settings.accentColor : undefined,
                }}
              >
                <Sun size={14} />
                <span>Daily Limit Tracker</span>
                {dailyStatus === 'exceeded' && (
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('monthly')}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'monthly'
                    ? isLight 
                      ? 'bg-white text-zinc-900 shadow-sm' 
                      : 'bg-white/15 text-white shadow-sm'
                    : 'opacity-65 hover:opacity-100'
                }`}
                style={{
                  color: activeTab === 'monthly' ? settings.accentColor : undefined,
                }}
              >
                <Calendar size={14} />
                <span>Monthly Monitor</span>
                {status === 'exceeded' && (
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse ml-0.5" />
                )}
              </button>
            </div>
          </div>

          {/* Body Content */}
          <div className="py-2 space-y-4 max-h-[64vh] overflow-y-auto pr-1 no-scrollbar">
            
            {/* Status Banner */}
            <div className={`p-4 rounded-2xl border ${currentBadge.bgColor} ${currentBadge.borderColor}`}>
              <div className="flex items-center gap-2 mb-1">
                <StatusIcon size={16} className={currentBadge.textColor} />
                <span className={`text-xs sm:text-sm font-extrabold tracking-tight ${currentBadge.textColor}`}>
                  {currentBadge.title}
                </span>
              </div>
              <p className="text-xs opacity-90 leading-relaxed">
                {currentBadge.desc}
              </p>
            </div>

            {/* DAILY TRACKING VIEW */}
            {activeTab === 'daily' && (
              <div className="space-y-4">
                {/* 1. Daily Key Metrics Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                  {/* Today's Spent */}
                  <div className={`p-3.5 rounded-2xl border ${isLight ? 'bg-black/[0.03] border-black/5' : 'bg-white/[0.04] border-white/10'}`}>
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1">
                      <DollarSign size={12} className="text-amber-400" />
                      <span>Spent Today</span>
                    </div>
                    <div className="text-lg sm:text-xl font-extrabold tabular-nums">
                      {settings.currencySymbol}{todaySpent.toFixed(0)}
                    </div>
                    <div className="text-[10px] opacity-60 mt-0.5">
                      {todayCount} {todayCount === 1 ? 'transaction' : 'transactions'} today
                    </div>
                  </div>

                  {/* Daily Limit */}
                  <div className={`p-3.5 rounded-2xl border ${isLight ? 'bg-black/[0.03] border-black/5' : 'bg-white/[0.04] border-white/10'}`}>
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1">
                      <Zap size={12} className="text-indigo-400" />
                      <span>Daily Cap</span>
                    </div>
                    <div className="text-lg sm:text-xl font-extrabold tabular-nums">
                      {dailySpendingLimit > 0 ? (
                        <>
                          {settings.currencySymbol}{dailySpendingLimit.toFixed(0)}
                          <span className="text-[10px] font-medium opacity-60 ml-1">
                            {isCustomDailyLimit ? '(custom)' : '(safe pace)'}
                          </span>
                        </>
                      ) : (
                        <span className="text-sm opacity-50 font-medium">Not set</span>
                      )}
                    </div>
                    <div className="text-[10px] opacity-60 mt-0.5 truncate">
                      {isCustomDailyLimit ? 'Custom daily spending limit' : `Safe run rate: ${settings.currencySymbol}${dailySafeAllowance.toFixed(0)}/day`}
                    </div>
                  </div>

                  {/* Remaining Today */}
                  <div className={`p-3.5 rounded-2xl border ${isLight ? 'bg-black/[0.03] border-black/5' : 'bg-white/[0.04] border-white/10'}`}>
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1">
                      <Clock size={12} className="text-emerald-400" />
                      <span>Remaining Today</span>
                    </div>
                    <div className="text-base sm:text-lg font-extrabold tabular-nums">
                      {dailySpendingLimit > 0 ? (
                        dailyExceeded ? (
                          <span className="text-rose-400">-{settings.currencySymbol}{(todaySpent - dailySpendingLimit).toFixed(0)}</span>
                        ) : (
                          <span>{settings.currencySymbol}{dailyRemaining.toFixed(0)}</span>
                        )
                      ) : (
                        <span>--</span>
                      )}
                    </div>
                    <div className="text-[10px] font-semibold mt-0.5" style={{ color: currentBadge.color }}>
                      {dailySpendingLimit > 0 ? `${dailyPercentUsed.toFixed(0)}% used` : 'Awaiting limit config'}
                    </div>
                  </div>

                  {/* Daily Notifications Pill */}
                  <div className={`p-3.5 rounded-2xl border ${isLight ? 'bg-black/[0.03] border-black/5' : 'bg-white/[0.04] border-white/10'}`}>
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1">
                      {dailyNotificationsActive ? (
                        <Bell size={12} className="text-emerald-400" />
                      ) : (
                        <BellOff size={12} className="text-neutral-400" />
                      )}
                      <span>Daily Alerts</span>
                    </div>
                    <div className="text-xs sm:text-sm font-bold flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${dailyNotificationsActive ? 'bg-emerald-400' : 'bg-neutral-500'}`} />
                      <span>{dailyNotificationsActive ? 'Enabled' : 'Disabled'}</span>
                    </div>
                    <div className="text-[10px] opacity-60 mt-0.5">
                      Alerts at 75%, 90% & 100%
                    </div>
                  </div>
                </div>

                {/* 2. Visual Daily Track Gauge */}
                {dailySpendingLimit > 0 && (
                  <div className={`p-4 rounded-2xl border ${isLight ? 'bg-black/[0.02] border-black/5' : 'bg-white/[0.03] border-white/8'}`}>
                    <div className="flex justify-between text-xs font-semibold mb-2">
                      <span>Today's Limit Progress</span>
                      <span style={{ color: currentBadge.color }}>{dailyPercentUsed.toFixed(0)}%</span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-black/20 dark:bg-white/10 overflow-hidden p-0.5">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(dailyPercentUsed, 100)}%` }}
                        transition={{ duration: 0.6, ease: 'easeOut' }}
                        className="h-full rounded-full"
                        style={{
                          backgroundColor: currentBadge.color,
                          boxShadow: `0 0 12px ${currentBadge.color}80`,
                        }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] opacity-50 mt-1.5 font-medium">
                      <span>0%</span>
                      <span className="text-amber-400">75% Alert</span>
                      <span className="text-orange-400">90% Critical</span>
                      <span className="text-rose-400">100% Limit</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* MONTHLY MONITOR VIEW */}
            {activeTab === 'monthly' && (
              <div className="space-y-4">
                {/* Key Metrics Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                  {/* Daily Safe Limit */}
                  <div className={`p-3.5 rounded-2xl border ${isLight ? 'bg-black/[0.03] border-black/5' : 'bg-white/[0.04] border-white/10'}`}>
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1">
                      <Zap size={12} className="text-amber-400" />
                      <span>Daily Safe Spend</span>
                    </div>
                    <div className="text-lg sm:text-xl font-extrabold tabular-nums">
                      {settings.currencySymbol}{dailySafeAllowance.toFixed(0)}
                      <span className="text-xs font-medium opacity-60"> /day</span>
                    </div>
                    <div className="text-[10px] opacity-60 mt-0.5">
                      For remaining {daysRemaining} days
                    </div>
                  </div>

                  {/* Projected End-of-Month */}
                  <div className={`p-3.5 rounded-2xl border ${isLight ? 'bg-black/[0.03] border-black/5' : 'bg-white/[0.04] border-white/10'}`}>
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1">
                      <TrendingUp size={12} className="text-indigo-400" />
                      <span>Projected Month-End</span>
                    </div>
                    <div className="text-lg sm:text-xl font-extrabold tabular-nums">
                      {settings.currencySymbol}{projectedMonthEndSpend.toFixed(0)}
                    </div>
                    <div className="text-[10px] opacity-60 mt-0.5">
                      At current daily rate
                    </div>
                  </div>

                  {/* Total Spent vs Budget */}
                  <div className={`p-3.5 rounded-2xl border ${isLight ? 'bg-black/[0.03] border-black/5' : 'bg-white/[0.04] border-white/10'}`}>
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1">
                      <DollarSign size={12} className="text-emerald-400" />
                      <span>Spent / Budget</span>
                    </div>
                    <div className="text-sm sm:text-base font-extrabold tabular-nums">
                      {settings.currencySymbol}{monthlySpent.toFixed(0)}
                      <span className="text-xs font-normal opacity-60"> / {settings.currencySymbol}{monthlyBudget.toFixed(0)}</span>
                    </div>
                    <div className="text-[10px] font-semibold mt-0.5" style={{ color: currentBadge.color }}>
                      {percentUsed.toFixed(1)}% consumed
                    </div>
                  </div>

                  {/* Month Progression */}
                  <div className={`p-3.5 rounded-2xl border ${isLight ? 'bg-black/[0.03] border-black/5' : 'bg-white/[0.04] border-white/10'}`}>
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1">
                      <Calendar size={12} className="text-sky-400" />
                      <span>Month Progress</span>
                    </div>
                    <div className="text-sm sm:text-base font-extrabold tabular-nums">
                      Day {dayOfMonth} of {daysInMonth}
                    </div>
                    <div className="text-[10px] opacity-60 mt-0.5">
                      {((dayOfMonth / daysInMonth) * 100).toFixed(0)}% of month elapsed
                    </div>
                  </div>
                </div>

                {/* Visual Track Gauge */}
                <div className={`p-4 rounded-2xl border ${isLight ? 'bg-black/[0.02] border-black/5' : 'bg-white/[0.03] border-white/8'}`}>
                  <div className="flex justify-between text-xs font-semibold mb-2">
                    <span>Monthly Budget Consumption</span>
                    <span style={{ color: currentBadge.color }}>{percentUsed.toFixed(0)}%</span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-black/20 dark:bg-white/10 overflow-hidden p-0.5">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(percentUsed, 100)}%` }}
                      transition={{ duration: 0.6, ease: 'easeOut' }}
                      className="h-full rounded-full"
                      style={{
                        backgroundColor: currentBadge.color,
                        boxShadow: `0 0 12px ${currentBadge.color}80`,
                      }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] opacity-50 mt-1.5 font-medium">
                    <span>0%</span>
                    <span className="text-amber-400">75% Alert</span>
                    <span className="text-orange-400">90% Critical</span>
                    <span className="text-rose-400">100% Limit</span>
                  </div>
                </div>

                {/* Category Alerts */}
                {categoryAlerts.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider opacity-70 block">
                      Category Limits Approaching
                    </span>
                    <div className="space-y-1.5">
                      {categoryAlerts.map(cat => (
                        <div 
                          key={cat.categoryId}
                          className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                            cat.percentUsed >= 100 
                              ? 'bg-rose-500/10 border-rose-500/30 text-rose-300' 
                              : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                          }`}
                        >
                          <div className="font-semibold">{cat.categoryName}</div>
                          <div className="font-mono text-right tabular-nums">
                            <strong>{settings.currencySymbol}{cat.spent.toFixed(0)}</strong> / {settings.currencySymbol}{cat.limit} ({cat.percentUsed.toFixed(0)}%)
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-white/10 flex items-center gap-2.5">
            {onNavigateToAdvisor && (
              <button
                onClick={() => {
                  onClose();
                  onNavigateToAdvisor();
                }}
                className="flex-1 py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 text-black transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer shadow-lg"
                style={{
                  backgroundColor: settings.accentColor,
                  boxShadow: `0 6px 18px -2px ${settings.accentColor}60`,
                }}
              >
                <Sparkles size={14} />
                <span>Ask Gemini Advisor</span>
              </button>
            )}

            {onNavigateToSettings && (
              <button
                onClick={() => {
                  onClose();
                  onNavigateToSettings();
                }}
                className={`py-2.5 px-4 rounded-xl font-semibold text-xs border transition-all hover:bg-white/10 cursor-pointer ${
                  isLight ? 'border-black/10 text-zinc-700' : 'border-white/15 text-zinc-200'
                }`}
              >
                <Sliders size={14} className="inline mr-1.5" />
                <span>Configure Limits</span>
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

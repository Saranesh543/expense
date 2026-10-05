import React, { useState, useEffect } from 'react';
import { Expense, Category, AppSettings } from '../types';
import { 
  Plus, 
  Smartphone, 
  Clock, 
  Zap, 
  ShieldCheck, 
  ShieldAlert, 
  DollarSign, 
  Share, 
  Check, 
  Bell, 
  Sparkles, 
  Maximize2, 
  Minimize2, 
  ArrowRight,
  TrendingUp,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Props {
  expenses: Expense[];
  categories: Category[];
  settings: AppSettings;
  onOpenAddModal: () => void;
  onQuickAdd: (categoryId: string, amount: number, merchant: string) => void;
  onClose?: () => void;
  deferredPrompt?: any;
  onTriggerInstall?: () => void;
}

export function HomeScreenWidgetView({
  expenses,
  categories,
  settings,
  onOpenAddModal,
  onQuickAdd,
  onClose,
  deferredPrompt,
  onTriggerInstall
}: Props) {
  const isLight = settings.theme === 'light';
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isDeskMode, setIsDeskMode] = useState(false);
  const [activeQuickTab, setActiveQuickTab] = useState<'all' | 'ios' | 'android'>('all');
  const [quickAddedToast, setQuickAddedToast] = useState<string | null>(null);

  // Live clock tick
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Compute today's and monthly statistics
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  const todayStr = now.toDateString();

  let todayPaise = 0;
  let todayCount = 0;
  let monthPaise = 0;

  expenses.forEach(e => {
    if (e.isArchived) return false;
    const d = new Date(e.transactionDate);
    if (d.getMonth() === currentMonth && d.getFullYear() === currentYear) {
      monthPaise += e.amount;
    }
    if (d.toDateString() === todayStr) {
      todayPaise += e.amount;
      todayCount += 1;
    }
  });

  const todaySpent = todayPaise / 100;
  const monthSpent = monthPaise / 100;

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const dayOfMonth = now.getDate();
  const daysRemaining = Math.max(1, daysInMonth - dayOfMonth + 1);
  const remainingMonthly = Math.max(0, (settings.monthlyBudget || 0) - monthSpent);
  const safeDailyAllowance = settings.monthlyBudget > 0 ? remainingMonthly / daysRemaining : 0;
  
  const configuredDaily = settings.dailySpendingLimit || 0;
  const effectiveDailyLimit = configuredDaily > 0 ? configuredDaily : safeDailyAllowance;
  const dailyRemaining = Math.max(0, effectiveDailyLimit - todaySpent);
  const dailyPercent = effectiveDailyLimit > 0 ? (todaySpent / effectiveDailyLimit) * 100 : 0;
  const isDailyOver = effectiveDailyLimit > 0 && todaySpent > effectiveDailyLimit;

  // Categories map for quick buttons
  const foodCat = categories.find(c => c.name.toLowerCase().includes('food') || c.name.toLowerCase().includes('dining')) || categories[0];
  const transportCat = categories.find(c => c.name.toLowerCase().includes('transport') || c.name.toLowerCase().includes('travel')) || categories[1];
  const groceryCat = categories.find(c => c.name.toLowerCase().includes('grocer') || c.name.toLowerCase().includes('shopping')) || categories[2];

  const handleQuickTap = (cat: Category | undefined, defaultAmount: number, label: string) => {
    if (!cat) {
      onOpenAddModal();
      return;
    }
    onQuickAdd(cat.id, defaultAmount * 100, label);
    setQuickAddedToast(`+${settings.currencySymbol}${defaultAmount} ${label} logged!`);
    setTimeout(() => setQuickAddedToast(null), 2500);
  };

  return (
    <div className={`w-full ${isDeskMode ? 'fixed inset-0 z-50 p-4 sm:p-8 flex items-center justify-center bg-black/95 backdrop-blur-2xl' : 'max-w-xl mx-auto px-4 sm:px-6 py-5 pb-32 space-y-6'}`}>
      
      {/* Top Header bar when in normal view */}
      {!isDeskMode && (
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div 
              className="w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-black shadow-lg"
              style={{ backgroundColor: settings.accentColor }}
            >
              <Smartphone size={20} strokeWidth={2.4} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                Phone Home Screen Widget
              </h1>
              <p className="text-xs text-neutral-400">
                Large 4×4 live glance widget & phone home screen launcher
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsDeskMode(true)}
              className="p-2.5 rounded-2xl border border-white/10 bg-white/5 hover:bg-white/10 text-white transition-all cursor-pointer"
              title="Enter Fullscreen Desk Widget Mode"
              aria-label="Enter Fullscreen Desk Widget Mode"
            >
              <Maximize2 size={16} />
            </button>
            {onClose && (
              <button
                onClick={onClose}
                className="p-2.5 rounded-2xl border border-white/10 bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-white transition-all cursor-pointer"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Desk Mode Exit Button */}
      {isDeskMode && (
        <button
          onClick={() => setIsDeskMode(false)}
          className="absolute top-5 right-5 z-20 flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 cursor-pointer backdrop-blur-md"
        >
          <Minimize2 size={14} />
          <span>Exit Desk Mode</span>
        </button>
      )}

      {/* Quick toast message */}
      <AnimatePresence>
        {quickAddedToast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-emerald-500 text-black text-xs font-extrabold shadow-2xl flex items-center gap-2"
          >
            <Check size={14} strokeWidth={3} />
            <span>{quickAddedToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* THE LARGE PHONE HOME SCREEN WIDGET (4x4 Material & iOS Smart Widget Style) */}
      <div className="relative mx-auto w-full max-w-md">
        
        {/* Widget Container */}
        <div 
          className={`relative rounded-[36px] p-6 sm:p-7 border shadow-2xl overflow-hidden transition-all duration-300 ${
            isLight 
              ? 'bg-gradient-to-br from-white/95 to-neutral-100/90 border-black/10 shadow-xl text-neutral-900' 
              : 'bg-gradient-to-br from-[#13161F]/95 via-[#0D1017]/95 to-[#090B10]/95 border-white/15 shadow-black/80 text-white'
          }`}
          style={{
            boxShadow: `0 24px 50px -12px rgba(0, 0, 0, 0.6), 0 0 35px -10px ${settings.accentColor}30`,
          }}
        >
          {/* Specular Ambient Glow */}
          <div 
            className="absolute -top-20 -right-20 w-52 h-52 rounded-full blur-3xl pointer-events-none opacity-25"
            style={{ backgroundColor: settings.accentColor }}
          />

          {/* Widget Phone Header: Live Time & Status */}
          <div className="flex items-center justify-between pb-3.5 border-b border-white/10 relative z-10">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full animate-pulse shadow-sm" style={{ backgroundColor: isDailyOver ? '#F43F5E' : '#34D399' }} />
              <span className="text-[11px] font-extrabold uppercase tracking-wider opacity-70">
                {currentTime.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-xs font-mono font-bold tabular-nums opacity-90">
              <Clock size={12} className="opacity-60" />
              <span>{currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
            </div>
          </div>

          {/* Widget Hero: Today's Spend vs Daily Limit */}
          <div className="py-4 space-y-2 relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-widest opacity-60">
                Today's Spending
              </span>
              <span 
                className="px-2 py-0.5 rounded-full text-[10px] font-bold border"
                style={{
                  color: isDailyOver ? '#F43F5E' : dailyPercent >= 75 ? '#FBBF24' : '#34D399',
                  backgroundColor: isDailyOver ? '#F43F5E18' : dailyPercent >= 75 ? '#FBBF2418' : '#34D39918',
                  borderColor: isDailyOver ? '#F43F5E30' : dailyPercent >= 75 ? '#FBBF2430' : '#34D39930',
                }}
              >
                {effectiveDailyLimit > 0 
                  ? isDailyOver 
                    ? `Over by ${settings.currencySymbol}${(todaySpent - effectiveDailyLimit).toFixed(0)}`
                    : `${settings.currencySymbol}${dailyRemaining.toFixed(0)} cushion left`
                  : `${todayCount} ${todayCount === 1 ? 'item' : 'items'} logged`}
              </span>
            </div>

            <div className="flex items-baseline gap-2">
              <span 
                className="text-3xl sm:text-4xl font-black tabular-nums"
                style={{ color: settings.accentColor }}
              >
                {settings.currencySymbol}
              </span>
              <span className="text-4xl sm:text-5xl font-black tracking-tight tabular-nums">
                {todaySpent.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </span>
              {effectiveDailyLimit > 0 && (
                <span className="text-xs font-semibold opacity-60 ml-1">
                  / {settings.currencySymbol}{effectiveDailyLimit.toFixed(0)} cap
                </span>
              )}
            </div>

            {/* Glowing Widget Track Progress */}
            {effectiveDailyLimit > 0 && (
              <div className="space-y-1.5 pt-1">
                <div className="w-full h-3 rounded-full bg-black/25 dark:bg-white/10 p-0.5 overflow-hidden border border-white/5">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(dailyPercent, 100)}%` }}
                    transition={{ duration: 0.7, ease: 'easeOut' }}
                    className="h-full rounded-full"
                    style={{
                      backgroundColor: isDailyOver ? '#F43F5E' : dailyPercent >= 75 ? '#FBBF24' : settings.accentColor,
                      boxShadow: `0 0 12px ${isDailyOver ? '#F43F5E80' : `${settings.accentColor}80`}`,
                    }}
                  />
                </div>
                <div className="flex justify-between text-[10px] font-medium opacity-60">
                  <span>0%</span>
                  <span>{dailyPercent.toFixed(0)}% consumed</span>
                  <span>100%</span>
                </div>
              </div>
            )}
          </div>

          {/* Monthly Budget Glance Bar inside Widget */}
          <div className={`p-3 rounded-2xl border flex items-center justify-between mb-4 relative z-10 ${
            isLight ? 'bg-black/[0.03] border-black/5' : 'bg-white/[0.04] border-white/8'
          }`}>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center font-bold text-xs">
                <TrendingUp size={14} />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider opacity-60 block">
                  Month Runway
                </span>
                <span className="text-xs font-extrabold tabular-nums">
                  {settings.currencySymbol}{monthSpent.toFixed(0)}
                  {settings.monthlyBudget > 0 && (
                    <span className="text-[10px] font-normal opacity-60"> / {settings.currencySymbol}{settings.monthlyBudget.toFixed(0)}</span>
                  )}
                </span>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] opacity-60 block">Safe Daily Pace</span>
              <span className="text-xs font-bold text-emerald-400 tabular-nums">
                {settings.currencySymbol}{safeDailyAllowance.toFixed(0)}/day
              </span>
            </div>
          </div>

          {/* One-Tap Fast Category Add Buttons on Widget */}
          <div className="space-y-2 relative z-10">
            <span className="text-[10px] font-bold uppercase tracking-wider opacity-60 block">
              One-Tap Quick Logging
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleQuickTap(foodCat, 150, 'Food & Meal')}
                className={`p-2.5 rounded-2xl border text-center transition-all hover:scale-105 active:scale-95 cursor-pointer ${
                  isLight ? 'bg-amber-500/10 border-amber-500/25 text-amber-900' : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                }`}
              >
                <span className="text-base block">☕</span>
                <span className="text-[11px] font-bold block mt-0.5">+150 Food</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickTap(transportCat, 80, 'Transport/Cab')}
                className={`p-2.5 rounded-2xl border text-center transition-all hover:scale-105 active:scale-95 cursor-pointer ${
                  isLight ? 'bg-sky-500/10 border-sky-500/25 text-sky-900' : 'bg-sky-500/15 border-sky-500/30 text-sky-300'
                }`}
              >
                <span className="text-base block">🚗</span>
                <span className="text-[11px] font-bold block mt-0.5">+80 Ride</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickTap(groceryCat, 400, 'Groceries')}
                className={`p-2.5 rounded-2xl border text-center transition-all hover:scale-105 active:scale-95 cursor-pointer ${
                  isLight ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-900' : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                }`}
              >
                <span className="text-base block">🛒</span>
                <span className="text-[11px] font-bold block mt-0.5">+400 Mart</span>
              </button>
            </div>
          </div>

          {/* Widget Footer: Primary Add Button & Reminder status */}
          <div className="pt-4 mt-3 border-t border-white/10 flex items-center justify-between gap-3 relative z-10">
            <div className="flex items-center gap-1.5 text-[11px] opacity-70">
              <Bell size={13} className="text-amber-400" />
              <span>Reminder: {settings.dailyReminderTime || '20:00'}</span>
            </div>

            <button
              type="button"
              onClick={onOpenAddModal}
              className="px-4 py-2.5 rounded-full font-extrabold text-xs text-black flex items-center gap-1.5 shadow-lg transition-transform hover:scale-105 active:scale-95 cursor-pointer"
              style={{
                backgroundColor: settings.accentColor,
                boxShadow: `0 6px 18px -2px ${settings.accentColor}60`,
              }}
            >
              <Plus size={15} strokeWidth={2.5} />
              <span>Log Expense</span>
            </button>
          </div>
        </div>

        {/* Ambient Phone Reflection Ring */}
        <div className="text-center text-[11px] font-medium opacity-50 mt-2">
          Preview of Phone Home Screen 4×4 Large Widget
        </div>
      </div>

      {/* HOW TO ADD TO PHONE HOME SCREEN - STEP BY STEP GUIDE */}
      {!isDeskMode && (
        <div className={`rounded-[28px] p-5 sm:p-6 border space-y-4 ${
          isLight ? 'bg-white/80 border-black/10' : 'bg-[#12151D]/90 border-white/10'
        }`}>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center font-bold">
                <Share size={18} />
              </div>
              <div>
                <h3 className="text-sm font-extrabold">Pin Widget & App to Phone Home Screen</h3>
                <p className="text-[11px] text-neutral-400">Add directly to your iPhone or Android home screen for 1-tap access</p>
              </div>
            </div>

            {/* Direct PWA Install trigger if available on Android/Chrome */}
            {onTriggerInstall && (
              <button
                type="button"
                onClick={onTriggerInstall}
                className="px-4 py-2 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-extrabold flex items-center gap-1.5 shadow-md cursor-pointer transition-transform hover:scale-105"
              >
                <Smartphone size={14} />
                <span>Add to Home Screen</span>
              </button>
            )}
          </div>

          {/* OS Switcher: iOS vs Android */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => setActiveQuickTab('ios')}
              className={`p-2.5 rounded-2xl border text-xs font-bold transition-all cursor-pointer ${
                activeQuickTab === 'ios'
                  ? 'bg-white/15 border-white/30 text-white shadow-sm'
                  : 'bg-white/[0.03] border-white/5 text-neutral-400'
              }`}
            >
              🍎 iPhone (iOS Safari)
            </button>
            <button
              type="button"
              onClick={() => setActiveQuickTab('android')}
              className={`p-2.5 rounded-2xl border text-xs font-bold transition-all cursor-pointer ${
                activeQuickTab === 'android'
                  ? 'bg-white/15 border-white/30 text-white shadow-sm'
                  : 'bg-white/[0.03] border-white/5 text-neutral-400'
              }`}
            >
              🤖 Android (Chrome / Galaxy)
            </button>
          </div>

          {/* Step-by-Step Instructions */}
          {(activeQuickTab === 'ios' || activeQuickTab === 'all') && (
            <div className={`p-4 rounded-2xl border space-y-2.5 ${
              isLight ? 'bg-black/[0.02] border-black/5' : 'bg-white/[0.03] border-white/5'
            }`}>
              <span className="text-xs font-bold flex items-center gap-1.5 text-sky-400">
                <span>iOS Safari Instructions:</span>
              </span>
              <ol className="space-y-2 text-xs text-neutral-300 list-decimal list-inside leading-relaxed">
                <li>Tap the <strong className="text-white">Share</strong> icon <span className="inline-block px-1.5 py-0.5 rounded bg-white/10 font-mono text-[10px]">⎋</span> at the bottom of Safari.</li>
                <li>Scroll down the share sheet and tap <strong className="text-white">"Add to Home Screen"</strong> <span className="inline-block px-1.5 py-0.5 rounded bg-white/10 font-mono text-[10px]">⊞</span>.</li>
                <li>Tap <strong className="text-white">"Add"</strong> in the top right corner. The app and widget launcher is now pinned on your home screen!</li>
              </ol>
            </div>
          )}

          {(activeQuickTab === 'android' || activeQuickTab === 'all') && (
            <div className={`p-4 rounded-2xl border space-y-2.5 ${
              isLight ? 'bg-black/[0.02] border-black/5' : 'bg-white/[0.03] border-white/5'
            }`}>
              <span className="text-xs font-bold flex items-center gap-1.5 text-emerald-400">
                <span>Android Chrome Instructions:</span>
              </span>
              <ol className="space-y-2 text-xs text-neutral-300 list-decimal list-inside leading-relaxed">
                <li>Tap the <strong className="text-white">Three Dots</strong> menu <span className="inline-block px-1.5 py-0.5 rounded bg-white/10 font-mono text-[10px]">⋮</span> in the top-right corner.</li>
                <li>Tap <strong className="text-white">"Install app"</strong> or <strong className="text-white">"Add to Home screen"</strong>.</li>
                <li>Confirm by tapping <strong className="text-white">"Add"</strong>. The launcher will appear directly on your phone's home screen!</li>
              </ol>
            </div>
          )}
        </div>
      )}

    </div>
  );
}

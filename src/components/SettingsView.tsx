import React, { useState, useEffect } from 'react';
import { Category, AppSettings } from '../types';
import { CategoryIcon, AVAILABLE_ICONS } from './CategoryIcon';
import { NotificationManager } from '../lib/notifications';
import { 
  Sliders, 
  Wallet, 
  Palette, 
  Grid, 
  Bell, 
  BellOff,
  Download, 
  Upload, 
  RefreshCw, 
  Plus, 
  Trash2, 
  Check, 
  X, 
  User, 
  ShieldCheck,
  Sun,
  Moon,
  FileSpreadsheet,
  ExternalLink,
  ArrowLeft,
  Clock,
  Zap,
  Smartphone,
  Send,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Props {
  settings: AppSettings;
  categories: Category[];
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onAddCategory: (cat: Omit<Category, 'id' | 'createdAt'>) => void;
  onDeleteCategory: (id: string) => void;
  onExportCSV: () => void;
  onExportJSON: () => void;
  onImportJSON: (jsonStr: string) => void;
  onResetData: () => void;
  onNavigateToSheets?: () => void;
  onNavigateToWidget?: () => void;
  onBack?: () => void;
}

const ACCENT_COLORS = [
  { name: 'Amber Gold', hex: '#FFC107' },
  { name: 'Emerald', hex: '#10B981' },
  { name: 'Electric Indigo', hex: '#6366F1' },
  { name: 'Rose Red', hex: '#F43F5E' },
  { name: 'Sky Blue', hex: '#0EA5E9' },
  { name: 'Purple', hex: '#A855F7' },
];

const CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
];

const REMINDER_PRESETS = [
  { label: '6:00 PM (Work End)', time: '18:00' },
  { label: '8:00 PM (Dinner)', time: '20:00' },
  { label: '9:30 PM (Nightly)', time: '21:30' },
  { label: '10:30 PM (Bedtime)', time: '22:30' },
];

export const SettingsView: React.FC<Props> = ({
  settings,
  categories,
  onUpdateSettings,
  onAddCategory,
  onDeleteCategory,
  onExportCSV,
  onExportJSON,
  onImportJSON,
  onResetData,
  onNavigateToSheets,
  onNavigateToWidget,
  onBack,
}) => {
  const isLight = settings.theme === 'light';
  const cardClass = isLight ? 'glass-surface-light' : 'glass-surface';
  const textPrimary = isLight ? 'text-neutral-900' : 'text-white';
  const textSecondary = isLight ? 'text-neutral-500' : 'text-neutral-400';
  const inputBg = isLight ? 'bg-black/[0.04] border-black/[0.08] text-black placeholder-neutral-400' : 'bg-white/[0.05] border-white/10 text-white placeholder-neutral-500';
  const iconBadgeBg = isLight ? 'bg-black/[0.04] border-black/[0.08] text-neutral-700' : 'bg-white/[0.06] border-white/10 text-neutral-300';

  const [budgetInput, setBudgetInput] = useState(settings.monthlyBudget.toString());
  const [dailyLimitInput, setDailyLimitInput] = useState((settings.dailySpendingLimit || 0).toString());
  const [userNameInput, setUserNameInput] = useState(settings.userName || 'Expense Tracker');
  const [reminderTimeInput, setReminderTimeInput] = useState(settings.dailyReminderTime || '20:00');
  const [enableDailyReminder, setEnableDailyReminder] = useState(settings.enableDailyReminder !== false);
  const [enableDailyNotifs, setEnableDailyNotifs] = useState(settings.enableDailyNotifications !== false);
  const [enableMasterNotifs, setEnableMasterNotifs] = useState(settings.enableNotifications !== false);
  const [permissionStatus, setPermissionStatus] = useState<string>(NotificationManager.getPermission());
  const [testNotificationSent, setTestNotificationSent] = useState(false);
  
  // Custom category modal state
  const [showCatModal, setShowCatModal] = useState(false);
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState('Utensils');
  const [catColor, setCatColor] = useState('#FFC107');
  const [catBudget, setCatBudget] = useState('3000');

  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    setPermissionStatus(NotificationManager.getPermission());
  }, []);

  const triggerSavedToast = () => {
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  const handleSaveBudget = () => {
    const monthlyNum = Number(budgetInput);
    const dailyNum = Number(dailyLimitInput);
    if (!isNaN(monthlyNum) && monthlyNum >= 0 && !isNaN(dailyNum) && dailyNum >= 0) {
      onUpdateSettings({ 
        monthlyBudget: monthlyNum, 
        dailySpendingLimit: dailyNum,
        userName: userNameInput.trim(), 
        dailyReminderTime: reminderTimeInput,
        enableDailyReminder: enableDailyReminder,
        enableDailyNotifications: enableDailyNotifs,
        enableNotifications: enableMasterNotifs,
      });
      triggerSavedToast();
    }
  };

  const handleToggleDailyReminder = () => {
    const nextVal = !enableDailyReminder;
    setEnableDailyReminder(nextVal);
    onUpdateSettings({ enableDailyReminder: nextVal });
    triggerSavedToast();
  };

  const handleToggleDailyNotifs = () => {
    const nextVal = !enableDailyNotifs;
    setEnableDailyNotifs(nextVal);
    onUpdateSettings({ enableDailyNotifications: nextVal });
    triggerSavedToast();
  };

  const handleToggleMasterNotifs = () => {
    const nextVal = !enableMasterNotifs;
    setEnableMasterNotifs(nextVal);
    onUpdateSettings({ enableNotifications: nextVal });
    triggerSavedToast();
  };

  const handleSelectTimePreset = (time: string) => {
    setReminderTimeInput(time);
    onUpdateSettings({ dailyReminderTime: time });
    triggerSavedToast();
  };

  const handleCustomTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setReminderTimeInput(val);
    onUpdateSettings({ dailyReminderTime: val });
    triggerSavedToast();
  };

  const handleRequestPermission = async () => {
    const perm = await NotificationManager.requestPermission();
    setPermissionStatus(perm);
    if (perm === 'granted') {
      NotificationManager.sendNativeNotification("🎉 Push Notifications Enabled!", {
        body: `You'll now receive daily reminders to record your expenses at ${reminderTimeInput}.`,
      });
      triggerSavedToast();
    }
  };

  const handleSendTestNotification = () => {
    NotificationManager.sendDailyExpenseReminder(settings, 150, 1);
    setTestNotificationSent(true);
    setTimeout(() => setTestNotificationSent(false), 3000);
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;

    onAddCategory({
      name: catName.trim(),
      icon: catIcon,
      color: catColor,
      isSystem: false,
      budgetLimit: Number(catBudget) || undefined,
    });

    setCatName('');
    setShowCatModal(false);
    triggerSavedToast();
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        onImportJSON(content);
        triggerSavedToast();
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="w-full max-w-xl mx-auto px-4 sm:px-6 py-5 pb-32 space-y-5">
      
      {/* Header with back navigation for mobile & desktop */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {onBack && (
            <button
              onClick={onBack}
              className={`p-2.5 rounded-2xl border transition-all cursor-pointer shrink-0 ${
                isLight 
                  ? 'bg-black/[0.04] border-black/[0.08] text-neutral-700 hover:bg-black/[0.08]' 
                  : 'bg-white/[0.06] border-white/10 text-neutral-300 hover:bg-white/[0.12]'
              }`}
              title="Back to Dashboard"
              aria-label="Back to Dashboard"
            >
              <ArrowLeft size={18} />
            </button>
          )}
          <div className="min-w-0">
            <h1 className={`text-2xl sm:text-3xl font-extrabold tracking-tight truncate ${textPrimary}`}>
              Settings
            </h1>
            <p className={`text-xs mt-0.5 font-medium truncate ${textSecondary}`}>
              Personalize budget, daily limits & notifications
            </p>
          </div>
        </div>

        {savedToast && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold border border-emerald-500/30 shrink-0 animate-fade-in shadow-sm">
            <Check size={14} />
            <span>Saved</span>
          </div>
        )}
      </div>

      {/* Section 1: User & Spending Budgets */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`rounded-[28px] p-5 sm:p-6 ${cardClass} space-y-4`}
      >
        <div className="flex items-center gap-2.5">
          <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${iconBadgeBg}`} style={{ color: settings.accentColor }}>
            <Wallet size={18} strokeWidth={2.4} />
          </div>
          <div>
            <h3 className={`text-base font-bold ${textPrimary}`}>Budget & Profile</h3>
            <p className={`text-xs ${textSecondary}`}>Customize monthly and daily spending caps</p>
          </div>
        </div>

        <div className="space-y-3.5 pt-1">
          {/* Display Name */}
          <div>
            <label className={`text-[10px] font-bold uppercase tracking-wider block mb-1.5 ${textSecondary}`}>
              Display Name
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-500">
                <User size={16} />
              </div>
              <input
                type="text"
                value={userNameInput}
                onChange={(e) => setUserNameInput(e.target.value)}
                onBlur={handleSaveBudget}
                placeholder="e.g. Saran"
                className={`w-full pl-10 pr-3.5 py-2.5 rounded-2xl border text-sm font-medium focus:outline-none ${inputBg}`}
              />
            </div>
          </div>

          {/* Monthly Budget */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className={`text-[10px] font-bold uppercase tracking-wider ${textSecondary}`}>
                Monthly Budget ({settings.currencySymbol})
              </label>
              <span className={`text-[10px] ${textSecondary}`}>Overall cap</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                onBlur={handleSaveBudget}
                placeholder="e.g. 20000"
                className={`flex-1 px-4 py-2.5 rounded-2xl border text-sm font-bold tabular-nums focus:outline-none ${inputBg}`}
              />
              <button
                type="button"
                onClick={handleSaveBudget}
                className="px-4 py-2.5 rounded-2xl text-black font-extrabold text-xs shrink-0 cursor-pointer shadow-md transition-transform hover:scale-105 active:scale-95"
                style={{ backgroundColor: settings.accentColor }}
              >
                Save
              </button>
            </div>
          </div>

          {/* Daily Spending Limit */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${textSecondary}`}>
                <Zap size={11} className="text-amber-400" />
                <span>Daily Spending Limit ({settings.currencySymbol})</span>
              </label>
              <span className={`text-[10px] ${textSecondary}`}>
                {Number(dailyLimitInput) > 0 ? 'Custom Cap' : 'Auto Safe Allowance'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={dailyLimitInput}
                onChange={(e) => setDailyLimitInput(e.target.value)}
                onBlur={handleSaveBudget}
                placeholder="0 = auto calculated safe daily spend"
                className={`flex-1 px-4 py-2.5 rounded-2xl border text-sm font-bold tabular-nums focus:outline-none ${inputBg}`}
              />
              <button
                type="button"
                onClick={handleSaveBudget}
                className="px-4 py-2.5 rounded-2xl text-black font-extrabold text-xs shrink-0 cursor-pointer shadow-md transition-transform hover:scale-105 active:scale-95"
                style={{ backgroundColor: settings.accentColor }}
              >
                Save
              </button>
            </div>
            <p className={`text-[11px] mt-1.5 leading-relaxed ${textSecondary}`}>
              Leave at 0 to automatically use the safe daily pace calculated from your remaining monthly budget.
            </p>
          </div>
        </div>
      </motion.div>

      {/* Section 2: Auto Reminders & Notifications */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.04 }}
        className={`rounded-[28px] p-5 sm:p-6 ${cardClass} space-y-4`}
      >
        <div className="flex items-center gap-2.5">
          <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${iconBadgeBg}`} style={{ color: settings.accentColor }}>
            <Bell size={18} strokeWidth={2.4} />
          </div>
          <div>
            <h3 className={`text-base font-bold ${textPrimary}`}>Auto Reminders & Notifications</h3>
            <p className={`text-xs ${textSecondary}`}>Automatic daily expense logging reminder & available times</p>
          </div>
        </div>

        <div className="space-y-3 pt-1">
          {/* 1. Auto Daily Expense Reminder Toggle */}
          <div className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
            isLight ? 'bg-black/[0.02] border-black/[0.06]' : 'bg-white/[0.03] border-white/[0.06]'
          }`}>
            <div className="min-w-0 pr-2">
              <div className="flex items-center gap-1.5">
                <span className={`text-xs font-bold ${textPrimary}`}>Auto Reminder to Update Today's Expense</span>
                <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                  enableDailyReminder ? 'bg-amber-500/20 text-amber-400' : 'bg-neutral-500/20 text-neutral-400'
                }`}>
                  {enableDailyReminder ? 'ACTIVE' : 'OFF'}
                </span>
              </div>
              <p className={`text-[11px] mt-0.5 leading-snug ${textSecondary}`}>
                Sends an automated daily notification to log your purchases before the day concludes.
              </p>
            </div>

            <button
              type="button"
              onClick={handleToggleDailyReminder}
              className={`w-12 h-6 rounded-full transition-colors relative shrink-0 cursor-pointer p-0.5 ${
                enableDailyReminder ? 'bg-amber-500' : isLight ? 'bg-neutral-300' : 'bg-neutral-700'
              }`}
              aria-label="Toggle Auto Expense Reminder"
            >
              <motion.div
                layout
                className="w-5 h-5 rounded-full bg-white shadow-md"
                animate={{ x: enableDailyReminder ? 24 : 0 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              />
            </button>
          </div>

          {/* 2. Selectable Available Reminder Times */}
          <div className={`p-3.5 rounded-2xl border space-y-2.5 ${
            isLight ? 'bg-black/[0.02] border-black/[0.06]' : 'bg-white/[0.03] border-white/[0.06]'
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Clock size={13} className="text-amber-400" />
                <span className={`text-xs font-bold ${textPrimary}`}>Select Available Reminder Time</span>
              </div>
              <span className="text-[10px] font-mono font-bold text-amber-400">
                {reminderTimeInput}
              </span>
            </div>

            <p className={`text-[11px] leading-snug ${textSecondary}`}>
              Pick a convenient available daily time when you usually review receipts and transactions:
            </p>

            {/* Quick Available Presets */}
            <div className="grid grid-cols-2 gap-2">
              {REMINDER_PRESETS.map((preset) => {
                const isSelected = reminderTimeInput === preset.time;
                return (
                  <button
                    key={preset.time}
                    type="button"
                    onClick={() => handleSelectTimePreset(preset.time)}
                    className={`p-2.5 rounded-2xl border text-xs text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-amber-400/20 border-amber-400 font-bold text-amber-300 shadow-sm'
                        : isLight 
                          ? 'bg-white text-neutral-700 border-black/5 hover:border-black/20' 
                          : 'bg-white/[0.04] text-neutral-300 border-white/5 hover:border-white/20'
                    }`}
                  >
                    <span className="block font-mono font-extrabold">{preset.time}</span>
                    <span className="block text-[10px] opacity-75">{preset.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Custom Time Picker */}
            <div className="pt-1 flex items-center justify-between gap-2">
              <span className={`text-[11px] ${textSecondary}`}>Or enter custom time:</span>
              <input
                type="time"
                value={reminderTimeInput}
                onChange={handleCustomTimeChange}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold shrink-0 focus:outline-none ${inputBg}`}
              />
            </div>
          </div>

          {/* 3. Device Push Notifications Permission & Tester */}
          <div className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isLight ? 'bg-black/[0.02] border-black/[0.06]' : 'bg-white/[0.03] border-white/[0.06]'
          }`}>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Smartphone size={13} className="text-sky-400" />
                <span className={`text-xs font-bold ${textPrimary}`}>Phone & Browser Push Notifications</span>
              </div>
              <p className={`text-[11px] mt-0.5 ${textSecondary}`}>
                {permissionStatus === 'granted'
                  ? 'Native lock screen & status bar notifications are enabled.'
                  : permissionStatus === 'denied'
                    ? 'Notifications are blocked in browser permissions.'
                    : 'Grant permission to receive reminders even when the app is minimized.'}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {permissionStatus !== 'granted' ? (
                <button
                  type="button"
                  onClick={handleRequestPermission}
                  className="px-3.5 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm transition-transform hover:scale-105"
                >
                  <Bell size={13} />
                  <span>Enable Push</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSendTestNotification}
                  disabled={testNotificationSent}
                  className="px-3 py-1.5 rounded-xl border border-white/15 bg-white/10 hover:bg-white/15 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
                >
                  {testNotificationSent ? (
                    <>
                      <Check size={13} className="text-emerald-400" />
                      <span>Sent!</span>
                    </>
                  ) : (
                    <>
                      <Send size={13} />
                      <span>Test Reminder</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* 4. Daily Spending Threshold Alerts Toggle */}
          <div className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
            isLight ? 'bg-black/[0.02] border-black/[0.06]' : 'bg-white/[0.03] border-white/[0.06]'
          }`}>
            <div className="min-w-0 pr-2">
              <span className={`text-xs font-bold ${textPrimary}`}>Daily Spending Limit Alerts</span>
              <p className={`text-[11px] mt-0.5 leading-snug ${textSecondary}`}>
                Notify me when today's spending reaches 75%, 90% or exceeds my daily limit.
              </p>
            </div>

            <button
              type="button"
              onClick={handleToggleDailyNotifs}
              className={`w-12 h-6 rounded-full transition-colors relative shrink-0 cursor-pointer p-0.5 ${
                enableDailyNotifs ? 'bg-emerald-500' : isLight ? 'bg-neutral-300' : 'bg-neutral-700'
              }`}
              aria-label="Toggle Daily Spending Notifications"
            >
              <motion.div
                layout
                className="w-5 h-5 rounded-full bg-white shadow-md"
                animate={{ x: enableDailyNotifs ? 24 : 0 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              />
            </button>
          </div>

          {/* 5. Master Notifications Toggle */}
          <div className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
            isLight ? 'bg-black/[0.02] border-black/[0.06]' : 'bg-white/[0.03] border-white/[0.06]'
          }`}>
            <div className="min-w-0 pr-2">
              <span className={`text-xs font-bold ${textPrimary}`}>Master System Alerts</span>
              <p className={`text-[11px] mt-0.5 leading-snug ${textSecondary}`}>
                In-app toasts for transaction saves, budget alerts, and data operations.
              </p>
            </div>

            <button
              type="button"
              onClick={handleToggleMasterNotifs}
              className={`w-12 h-6 rounded-full transition-colors relative shrink-0 cursor-pointer p-0.5 ${
                enableMasterNotifs ? 'bg-sky-500' : isLight ? 'bg-neutral-300' : 'bg-neutral-700'
              }`}
              aria-label="Toggle Master System Alerts"
            >
              <motion.div
                layout
                className="w-5 h-5 rounded-full bg-white shadow-md"
                animate={{ x: enableMasterNotifs ? 24 : 0 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              />
            </button>
          </div>
        </div>
      </motion.div>

      {/* Section 2.5: Phone Home Screen Widget Banner */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.06 }}
        className={`rounded-[28px] p-5 sm:p-6 ${cardClass} space-y-3 relative overflow-hidden`}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
            <Smartphone size={20} />
          </div>
          <div>
            <h3 className={`text-base font-bold ${textPrimary}`}>Phone Home Screen Widget</h3>
            <p className={`text-xs ${textSecondary}`}>Large 4×4 glance widget, desk mode & home screen launcher</p>
          </div>
        </div>

        <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 ${
          isLight ? 'bg-amber-500/5 border-amber-500/20' : 'bg-amber-500/10 border-amber-500/25'
        }`}>
          <div>
            <span className="text-xs font-bold block text-amber-300">
              Add Large Widget to iPhone or Android
            </span>
            <p className={`text-[11px] mt-0.5 ${textSecondary}`}>
              Check today's budget at a glance, view daily safe allowance, and log expenses with 1-tap shortcuts directly from your home screen.
            </p>
          </div>

          {onNavigateToWidget && (
            <button
              type="button"
              onClick={onNavigateToWidget}
              className="px-4 py-2.5 rounded-2xl text-xs font-extrabold bg-amber-400 hover:bg-amber-300 text-black flex items-center gap-1.5 shrink-0 self-start sm:self-auto cursor-pointer shadow-md transition-transform hover:scale-105 active:scale-95"
            >
              <Smartphone size={14} />
              <span>Launch Large Widget</span>
            </button>
          )}
        </div>
      </motion.div>

      {/* Section 3: Theme, Currency & Appearance */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
        className={`rounded-[28px] p-5 sm:p-6 ${cardClass} space-y-4`}
      >
        <div className="flex items-center gap-2.5">
          <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${iconBadgeBg}`} style={{ color: settings.accentColor }}>
            <Palette size={18} strokeWidth={2.4} />
          </div>
          <div>
            <h3 className={`text-base font-bold ${textPrimary}`}>Theme & Aesthetics</h3>
            <p className={`text-xs ${textSecondary}`}>Select visual modes and primary accent color</p>
          </div>
        </div>

        {/* Light / Dark Mode Toggle */}
        <div>
          <label className={`text-[10px] font-bold uppercase tracking-wider block mb-2 ${textSecondary}`}>
            Appearance Mode
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => onUpdateSettings({ theme: 'dark' })}
              className={`p-3 rounded-2xl border flex items-center justify-center gap-2 font-bold text-xs transition-all cursor-pointer ${
                settings.theme !== 'light'
                  ? 'bg-white/10 border-white/25 text-white shadow-md'
                  : 'bg-black/[0.04] border-black/[0.06] text-neutral-500'
              }`}
            >
              <Moon size={16} />
              <span>Dark Glass</span>
            </button>
            <button
              onClick={() => onUpdateSettings({ theme: 'light' })}
              className={`p-3 rounded-2xl border flex items-center justify-center gap-2 font-bold text-xs transition-all cursor-pointer ${
                settings.theme === 'light'
                  ? 'bg-amber-400 text-black border-amber-400 shadow-md'
                  : 'bg-white/[0.04] border-white/10 text-neutral-400'
              }`}
            >
              <Sun size={16} />
              <span>Light Frosted</span>
            </button>
          </div>
        </div>

        {/* Accent Color Selection */}
        <div>
          <label className={`text-[10px] font-bold uppercase tracking-wider block mb-2 ${textSecondary}`}>
            Accent Glow Color
          </label>
          <div className="flex flex-wrap gap-2">
            {ACCENT_COLORS.map(c => {
              const isSelected = settings.accentColor === c.hex;
              return (
                <button
                  key={c.hex}
                  onClick={() => onUpdateSettings({ accentColor: c.hex })}
                  className={`flex items-center gap-2 px-3 py-2 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? isLight ? 'bg-black/10 border-black/30 font-bold' : 'bg-white/15 border-white/40 text-white font-bold'
                      : isLight ? 'bg-black/[0.03] border-black/[0.06] text-neutral-600' : 'bg-white/[0.04] border-white/[0.06] text-neutral-400'
                  }`}
                >
                  <span 
                    className="w-3.5 h-3.5 rounded-full shrink-0 shadow-sm"
                    style={{ backgroundColor: c.hex }}
                  />
                  <span className="text-xs">{c.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Currency selection */}
        <div>
          <label className={`text-[10px] font-bold uppercase tracking-wider block mb-2 ${textSecondary}`}>
            Base Currency
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {CURRENCIES.map(curr => {
              const isSelected = settings.currency === curr.code;
              return (
                <button
                  key={curr.code}
                  onClick={() => onUpdateSettings({ currency: curr.code, currencySymbol: curr.symbol })}
                  className={`p-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-amber-400/15 border-amber-400 font-bold'
                      : isLight ? 'bg-black/[0.03] border-black/[0.06] text-neutral-600' : 'bg-white/[0.04] border-white/[0.06] text-neutral-400 hover:text-white'
                  }`}
                >
                  <span 
                    className="text-base font-black block tabular-nums"
                    style={{ color: settings.accentColor }}
                  >
                    {curr.symbol}
                  </span>
                  <span className={`text-xs font-bold block mt-0.5 ${textPrimary}`}>{curr.code}</span>
                  <span className={`text-[10px] block truncate ${textSecondary}`}>{curr.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </motion.div>

      {/* Section 4: Categories Management */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.12 }}
        className={`rounded-[28px] p-5 sm:p-6 ${cardClass} space-y-4`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${iconBadgeBg}`} style={{ color: settings.accentColor }}>
              <Grid size={18} strokeWidth={2.4} />
            </div>
            <div>
              <h3 className={`text-base font-bold ${textPrimary}`}>Categories</h3>
              <p className={`text-xs ${textSecondary}`}>Custom organizing labels and tags</p>
            </div>
          </div>

          <button
            onClick={() => setShowCatModal(true)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold cursor-pointer transition-all hover:scale-105 ${iconBadgeBg}`}
          >
            <Plus size={14} />
            <span>Add</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className={`p-3 rounded-2xl border flex items-center justify-between ${
                isLight ? 'bg-black/[0.03] border-black/[0.06]' : 'bg-white/[0.04] border-white/[0.06]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div 
                  className="w-9 h-9 rounded-2xl border flex items-center justify-center shrink-0 shadow-sm"
                  style={{ 
                    backgroundColor: `${cat.color}18`,
                    borderColor: `${cat.color}30`,
                    color: cat.color
                  }}
                >
                  <CategoryIcon iconName={cat.icon} size={16} />
                </div>
                <div className="min-w-0">
                  <span className={`text-xs font-bold block truncate ${textPrimary}`}>{cat.name}</span>
                  {cat.budgetLimit ? (
                    <span className="text-[10px] text-amber-400 font-semibold block">
                      Limit: {settings.currencySymbol}{cat.budgetLimit}
                    </span>
                  ) : (
                    <span className={`text-[10px] ${textSecondary} block`}>No limit</span>
                  )}
                </div>
              </div>

              {!cat.isSystem && (
                <button
                  type="button"
                  onClick={() => onDeleteCategory(cat.id)}
                  className="p-1.5 text-neutral-500 hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
                  title="Delete Category"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          ))}
        </div>
      </motion.div>

      {/* Section 5: Data Management & Backup */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.16 }}
        className={`rounded-[28px] p-5 sm:p-6 ${cardClass} space-y-4`}
      >
        <div className="flex items-center gap-2.5">
          <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${iconBadgeBg}`} style={{ color: settings.accentColor }}>
            <ShieldCheck size={18} strokeWidth={2.4} />
          </div>
          <div>
            <h3 className={`text-base font-bold ${textPrimary}`}>Data & Storage</h3>
            <p className={`text-xs ${textSecondary}`}>Backup, restore, and cloud integration</p>
          </div>
        </div>

        {onNavigateToSheets && (
          <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isLight ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-emerald-500/10 border-emerald-500/25'
          }`}>
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-500 shrink-0">
                <FileSpreadsheet size={20} />
              </div>
              <div className="min-w-0">
                <h4 className={`text-xs font-bold ${textPrimary} flex items-center gap-1.5`}>
                  <span>Google Sheets Cloud Sync</span>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-emerald-500/20 text-emerald-400">
                    Live
                  </span>
                </h4>
                <p className={`text-[11px] mt-0.5 ${textSecondary}`}>
                  Sync transactions with Google Drive spreadsheets & auto-backup
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onNavigateToSheets}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1.5 self-start sm:self-auto cursor-pointer transition-colors shadow-sm shrink-0"
            >
              <span>Manage Sheets</span>
              <ExternalLink size={13} />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
          <button
            type="button"
            onClick={onExportCSV}
            className={`p-3 rounded-2xl border text-left space-y-1 group cursor-pointer transition-all hover:scale-105 ${
              isLight ? 'bg-black/[0.03] border-black/[0.06]' : 'bg-white/[0.04] border-white/[0.06]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold ${textPrimary}`}>Export CSV</span>
              <Download size={15} className={textSecondary} />
            </div>
            <p className={`text-[10px] ${textSecondary}`}>Download tabular file</p>
          </button>

          <button
            type="button"
            onClick={onExportJSON}
            className={`p-3 rounded-2xl border text-left space-y-1 group cursor-pointer transition-all hover:scale-105 ${
              isLight ? 'bg-black/[0.03] border-black/[0.06]' : 'bg-white/[0.04] border-white/[0.06]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold ${textPrimary}`}>Backup JSON</span>
              <Download size={15} className={textSecondary} />
            </div>
            <p className={`text-[10px] ${textSecondary}`}>Full data snapshot</p>
          </button>

          <label className={`p-3 rounded-2xl border text-left space-y-1 group cursor-pointer transition-all hover:scale-105 block ${
            isLight ? 'bg-black/[0.03] border-black/[0.06]' : 'bg-white/[0.04] border-white/[0.06]'
          }`}>
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold ${textPrimary}`}>Restore JSON</span>
              <Upload size={15} className={textSecondary} />
            </div>
            <p className={`text-[10px] ${textSecondary}`}>Import local backup</p>
            <input type="file" accept=".json" onChange={handleFileImport} className="hidden" />
          </label>
        </div>

        <div className={`pt-3 border-t ${isLight ? 'border-black/5' : 'border-white/5'}`}>
          {showResetConfirm ? (
            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs text-rose-300 font-medium">
                Wipe all recorded transactions and reset categories?
              </span>
              <div className="flex items-center gap-2 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(false)}
                  className="px-3.5 py-1.5 rounded-xl bg-neutral-800 text-neutral-300 text-xs font-semibold hover:bg-neutral-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowResetConfirm(false);
                    onResetData();
                  }}
                  className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-md cursor-pointer"
                >
                  Confirm Reset
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <span className={`text-xs ${textSecondary}`}>Reset app storage:</span>
              <button
                type="button"
                onClick={() => setShowResetConfirm(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-bold border border-rose-500/20 transition-all cursor-pointer"
              >
                <RefreshCw size={13} />
                <span>Clear All Data</span>
              </button>
            </div>
          )}
        </div>
      </motion.div>

      {/* Custom Category Modal */}
      <AnimatePresence>
        {showCatModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className={`w-full max-w-md ${isLight ? 'glass-surface-light-elevated text-black' : 'glass-surface-elevated text-white'} rounded-[28px] p-6 shadow-2xl space-y-4`}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold">Create Custom Category</h3>
                <button
                  onClick={() => setShowCatModal(false)}
                  className="p-1 rounded-full text-neutral-400 hover:text-white cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleCreateCategory} className="space-y-4">
                <div>
                  <label className={`text-[10px] font-bold uppercase tracking-wider block mb-1 ${textSecondary}`}>
                    Category Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Pet Care, Books, Investments"
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-2xl border text-sm font-medium focus:outline-none ${inputBg}`}
                  />
                </div>

                <div>
                  <label className={`text-[10px] font-bold uppercase tracking-wider block mb-1.5 ${textSecondary}`}>
                    Select Icon
                  </label>
                  <div className={`flex flex-wrap gap-2 max-h-36 overflow-y-auto p-2 rounded-2xl border ${isLight ? 'bg-black/5 border-black/5' : 'bg-white/5 border-white/5'}`}>
                    {AVAILABLE_ICONS.map(ic => {
                      const isSelected = catIcon === ic;
                      return (
                        <button
                          key={ic}
                          type="button"
                          onClick={() => setCatIcon(ic)}
                          className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-amber-400 text-black border-amber-400 shadow-md'
                              : isLight ? 'bg-white text-neutral-700 border-black/5' : 'bg-neutral-800 text-neutral-300 border-white/5 hover:border-white/20'
                          }`}
                        >
                          <CategoryIcon iconName={ic} size={18} />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className={`text-[10px] font-bold uppercase tracking-wider block mb-1.5 ${textSecondary}`}>
                    Select Color
                  </label>
                  <div className="flex items-center gap-3">
                    {['#FFC107', '#F0A83A', '#D94B4B', '#9C27B0', '#E91E63', '#4CAF50', '#00BCD4', '#6366F1'].map(color => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setCatColor(color)}
                        className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                          catColor === color ? 'scale-125 ring-2 ring-white shadow-lg' : 'hover:scale-110'
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowCatModal(false)}
                    className={`px-4 py-2.5 rounded-full text-xs font-bold cursor-pointer ${textSecondary}`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-full text-black text-xs font-bold shadow-md transition-all hover:scale-105 cursor-pointer"
                    style={{ backgroundColor: settings.accentColor }}
                  >
                    Create Category
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

import React, { useState, useEffect, useMemo } from 'react';
import { Category, Expense, RecurringExpense, AppSettings, TabType, ToastItem, GoogleSheetsConfig } from './types';
import { Storage } from './lib/storage';
import { HomeDashboard } from './components/HomeDashboard';
import { ExpensesList } from './components/ExpensesList';
import { ReportsView } from './components/ReportsView';
import { RecurringView } from './components/RecurringView';
import { SettingsView } from './components/SettingsView';
import { GeminiChatView } from './components/GeminiChatView';
import { GoogleSheetsView } from './components/GoogleSheetsView';
import { HomeScreenWidgetView } from './components/HomeScreenWidgetView';
import { QuickAddModal } from './components/QuickAddModal';
import { ExpenseDetailsModal } from './components/ExpenseDetailsModal';
import { BudgetGuardianModal } from './components/BudgetGuardianModal';
import { analyzeBudgetGuardian, evaluateGuardianNotification } from './lib/budgetGuardian';
import { NotificationManager } from './lib/notifications';
import { getAccessToken } from './lib/googleAuth';
import { appendExpenseToSpreadsheet } from './lib/googleSheets';
import { 
  Home, 
  ListOrdered, 
  PieChart, 
  Repeat, 
  Settings as SettingsIcon, 
  Plus, 
  Sparkles, 
  CheckCircle,
  TrendingUp,
  CreditCard,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  X,
  FileSpreadsheet,
  Smartphone
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export function App() {
  const [activeTab, setActiveTab] = useState<TabType>('home');
  
  // State
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [recurring, setRecurring] = useState<RecurringExpense[]>([]);
  const [settings, setSettings] = useState<AppSettings>(Storage.getSettings());
  const [sheetsConfig, setSheetsConfig] = useState<GoogleSheetsConfig>(Storage.getGoogleSheetsConfig());

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [isGuardianModalOpen, setIsGuardianModalOpen] = useState(false);
  const [activeToast, setActiveToast] = useState<ToastItem | null>(null);

  const showToast = (toastOrMsg: string | ToastItem) => {
    if (typeof toastOrMsg === 'string') {
      const item: ToastItem = {
        id: Date.now().toString(),
        message: toastOrMsg,
        type: 'success',
        duration: 2600,
      };
      setActiveToast(item);
      setTimeout(() => setActiveToast(curr => curr?.id === item.id ? null : curr), 2600);
    } else {
      setActiveToast(toastOrMsg);
      const duration = toastOrMsg.duration || 3800;
      setTimeout(() => setActiveToast(curr => curr?.id === toastOrMsg.id ? null : curr), duration);
    }
  };

  // Initial load
  useEffect(() => {
    setExpenses(Storage.getExpenses());
    setCategories(Storage.getCategories());
    setRecurring(Storage.getRecurring());
    setSettings(Storage.getSettings());
    setSheetsConfig(Storage.getGoogleSheetsConfig());
  }, []);

  // Guardian analysis computation
  const guardianAnalysis = useMemo(() => {
    return analyzeBudgetGuardian(expenses, categories, settings);
  }, [expenses, categories, settings]);

  // Initial proactive Guardian warning on app load if approaching/exceeded
  useEffect(() => {
    if (expenses.length > 0 && settings.monthlyBudget > 0) {
      const analysis = analyzeBudgetGuardian(expenses, categories, settings);
      if (analysis.status === 'approaching' || analysis.status === 'critical' || analysis.status === 'exceeded') {
        const sessionKey = `guardian_warned_${new Date().toISOString().slice(0, 7)}_${analysis.status}`;
        if (!sessionStorage.getItem(sessionKey)) {
          sessionStorage.setItem(sessionKey, 'true');
          const alert = evaluateGuardianNotification(analysis, settings, undefined, () => setIsGuardianModalOpen(true));
          if (alert) {
            setTimeout(() => showToast(alert), 800);
          }
        }
      }
    }
  }, [expenses.length, settings.monthlyBudget]);

  // PWA install prompt handler
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    // 1. Listen for PWA beforeinstallprompt
    const installHandler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', installHandler);

    // 2. Register Service Worker for PWA & native notifications
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    // 3. Check URL parameters for direct PWA shortcut actions
    const params = new URLSearchParams(window.location.search);
    if (params.get('action') === 'add') {
      setIsAddModalOpen(true);
    }
    if (params.get('tab') === 'widget') {
      setActiveTab('widget');
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', installHandler);
    };
  }, []);

  // Auto notification reminder check for updating today's expense
  useEffect(() => {
    const checkReminder = () => {
      const todayStr = new Date().toDateString();
      const todayExpenses = expenses.filter(e => !e.isArchived && new Date(e.transactionDate).toDateString() === todayStr);
      const todayPaise = todayExpenses.reduce((sum, e) => sum + e.amount, 0);
      const todayCount = todayExpenses.length;

      const res = NotificationManager.checkScheduledReminder(settings, todayPaise / 100, todayCount);
      if (res.shouldRemind) {
        showToast({
          id: `scheduled_reminder_${Date.now()}`,
          type: 'info',
          icon: 'sparkles',
          title: "📝 Daily Expense Reminder",
          message: todayCount === 0
            ? "Don't forget to record today's expenses and keep your Budget Guardian up to date!"
            : `You've recorded ${settings.currencySymbol}${(todayPaise / 100).toFixed(0)} today. Any other purchases to log?`,
          actionLabel: "Add Expense",
          onAction: () => setIsAddModalOpen(true),
          duration: 9000,
        });
      }
    };

    checkReminder();
    const interval = setInterval(checkReminder, 25000);
    return () => clearInterval(interval);
  }, [expenses, settings]);

  const handleTriggerInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult && choiceResult.outcome === 'accepted') {
        showToast({
          id: 'installed_success',
          type: 'success',
          icon: 'check',
          title: 'Added to Home Screen',
          message: 'Expense Tracker launcher added to your phone!',
        });
      }
      setDeferredPrompt(null);
    }
  };

  const handleQuickAddExpense = (categoryId: string, amountPaise: number, merchant: string) => {
    handleSaveExpense({
      amount: amountPaise,
      currency: settings.currency,
      categoryId,
      merchant,
      paymentMethod: 'UPI',
      transactionDate: new Date().toISOString(),
    });
  };

  // Google Sheets Handlers
  const handleUpdateSheetsConfig = (newCfg: Partial<GoogleSheetsConfig>) => {
    const updated = Storage.saveGoogleSheetsConfig(newCfg);
    setSheetsConfig(updated);
  };

  const handleImportExpenses = (newExpenses: Expense[], merge: boolean = true) => {
    let updated: Expense[];
    if (merge) {
      const existingIds = new Set(expenses.map(e => e.id));
      const filteredNew = newExpenses.filter(e => !existingIds.has(e.id));
      updated = [...filteredNew, ...expenses];
    } else {
      updated = newExpenses;
    }
    setExpenses(updated);
    Storage.saveExpenses(updated);
  };

  // CRUD Handlers
  const handleSaveExpense = (newExpData: Omit<Expense, 'id' | 'createdAt'>) => {
    const newExpense: Expense = {
      ...newExpData,
      id: `exp_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      createdAt: new Date().toISOString(),
    };

    const updated = [newExpense, ...expenses];
    setExpenses(updated);
    Storage.saveExpenses(updated);

    // Auto-sync to Google Sheets in background if enabled
    if (sheetsConfig.autoSync && sheetsConfig.spreadsheetId) {
      getAccessToken().then(token => {
        if (token) {
          const catName = categories.find(c => c.id === newExpense.categoryId)?.name || 'Other';
          appendExpenseToSpreadsheet(
            token,
            sheetsConfig.spreadsheetId!,
            sheetsConfig.sheetName || 'Expenses',
            newExpense,
            catName,
            settings.currencySymbol
          ).catch(err => console.warn('Google Sheets auto-sync non-fatal:', err));
        }
      });
    }

    // Evaluate Budget Guardian
    const newAnalysis = analyzeBudgetGuardian(updated, categories, settings);
    const targetCat = categories.find(c => c.id === newExpense.categoryId);
    const guardianAlert = evaluateGuardianNotification(
      newAnalysis, 
      settings, 
      targetCat, 
      () => setIsGuardianModalOpen(true)
    );

    if (guardianAlert) {
      showToast(guardianAlert);
    } else {
      showToast('Expense recorded');
    }
  };

  const handleUpdateExpense = (updatedExpense: Expense) => {
    const updated = expenses.map(e => e.id === updatedExpense.id ? updatedExpense : e);
    setExpenses(updated);
    Storage.saveExpenses(updated);
    setSelectedExpense(null);

    // Evaluate Budget Guardian
    const newAnalysis = analyzeBudgetGuardian(updated, categories, settings);
    const targetCat = categories.find(c => c.id === updatedExpense.categoryId);
    const guardianAlert = evaluateGuardianNotification(
      newAnalysis, 
      settings, 
      targetCat, 
      () => setIsGuardianModalOpen(true)
    );

    if (guardianAlert) {
      showToast(guardianAlert);
    } else {
      showToast('Expense updated');
    }
  };

  const handleDeleteExpense = (id: string) => {
    const updated = expenses.filter(e => e.id !== id);
    setExpenses(updated);
    Storage.saveExpenses(updated);
    setSelectedExpense(null);
    showToast('Expense deleted');
  };

  const handleAddRecurring = (itemData: Omit<RecurringExpense, 'id' | 'createdAt'>) => {
    const newItem: RecurringExpense = {
      ...itemData,
      id: `rec_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    const updated = [newItem, ...recurring];
    setRecurring(updated);
    Storage.saveRecurring(updated);
    showToast('Subscription added');
  };

  const handleToggleRecurringActive = (id: string) => {
    const updated = recurring.map(r => r.id === id ? { ...r, isActive: !r.isActive } : r);
    setRecurring(updated);
    Storage.saveRecurring(updated);
  };

  const handleDeleteRecurring = (id: string) => {
    const updated = recurring.filter(r => r.id !== id);
    setRecurring(updated);
    Storage.saveRecurring(updated);
    showToast('Subscription removed');
  };

  const handleUpdateSettings = (newSettings: Partial<AppSettings>) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    Storage.saveSettings(updated);
  };

  const handleAddCategory = (catData: Omit<Category, 'id' | 'createdAt'>) => {
    const newCat: Category = {
      ...catData,
      id: `cat_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    const updated = [...categories, newCat];
    setCategories(updated);
    Storage.saveCategories(updated);
    showToast(`Category "${newCat.name}" added`);
  };

  const handleDeleteCategory = (id: string) => {
    const updated = categories.filter(c => c.id !== id);
    setCategories(updated);
    Storage.saveCategories(updated);
    showToast('Category removed');
  };

  // Export handlers
  const handleExportCSV = () => {
    const categoryMap = new Map(categories.map(c => [c.id, c.name]));
    const headers = ['ID', 'Date', 'Merchant', 'Category', 'Amount (Paise)', 'Currency', 'Payment Method', 'Note'];
    const rows = expenses.map(e => [
      e.id,
      new Date(e.transactionDate).toLocaleString('en-GB'),
      `"${(e.merchant || '').replace(/"/g, '""')}"`,
      `"${categoryMap.get(e.categoryId) || 'Other'}"`,
      (e.amount / 100).toFixed(2),
      e.currency,
      e.paymentMethod || 'UPI',
      `"${(e.note || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Expenses_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('CSV export downloaded');
  };

  const handleExportJSON = () => {
    const data = {
      expenses,
      categories,
      recurring,
      settings,
      exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `ExpenseTracker_Backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('JSON backup downloaded');
  };

  const handleImportJSON = (jsonStr: string) => {
    try {
      const data = JSON.parse(jsonStr);
      if (data.expenses && Array.isArray(data.expenses)) {
        setExpenses(data.expenses);
        Storage.saveExpenses(data.expenses);
      }
      if (data.categories && Array.isArray(data.categories)) {
        setCategories(data.categories);
        Storage.saveCategories(data.categories);
      }
      if (data.recurring && Array.isArray(data.recurring)) {
        setRecurring(data.recurring);
        Storage.saveRecurring(data.recurring);
      }
      if (data.settings) {
        setSettings(data.settings);
        Storage.saveSettings(data.settings);
      }
      showToast('Backup restored');
    } catch (e) {
      alert('Invalid backup format.');
    }
  };

  const handleResetData = () => {
    Storage.clearAllData();
    setExpenses(Storage.getExpenses());
    setCategories(Storage.getCategories());
    setRecurring(Storage.getRecurring());
    setSettings(Storage.getSettings());
    showToast('All app data cleared');
  };

  const isLight = settings.theme === 'light';

  const navTabs = [
    { id: 'home', label: 'Home', shortLabel: 'Home', icon: Home },
    { id: 'expenses', label: 'Transactions', shortLabel: 'Expenses', icon: ListOrdered },
    { id: 'reports', label: 'Analytics', shortLabel: 'Reports', icon: PieChart },
    { id: 'recurring', label: 'Recurring', shortLabel: 'Repeat', icon: Repeat },
    { id: 'advisor', label: 'Gemini AI', shortLabel: 'AI', icon: Sparkles },
    { id: 'sheets', label: 'Google Sheets', shortLabel: 'Sheets', icon: FileSpreadsheet },
    { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: SettingsIcon },
  ];

  return (
    <div 
      className={`min-h-screen flex flex-col relative transition-colors duration-300 ${
        isLight ? 'bg-[#F6F8FB] text-neutral-900' : 'bg-[#0A0C10] text-[#F3F4F6]'
      }`}
    >
      {/* Background Ambient Glowing Nebulae */}
      <div 
        className={`fixed inset-0 pointer-events-none z-0 ${
          isLight ? 'ambient-nebula-light' : 'ambient-nebula-dark'
        }`} 
      />

      {/* Floating Top Header (Matching Reference App Bar) */}
      <header 
        className={`sticky top-0 z-30 w-full px-4 sm:px-8 py-3.5 flex items-center justify-between border-b backdrop-blur-2xl transition-colors ${
          isLight 
            ? 'bg-white/70 border-black/[0.06]' 
            : 'bg-[#0A0C10]/60 border-white/[0.08]'
        }`}
      >
        <div className="flex items-center gap-3">
          {/* Glowing App Icon Badge */}
          <div 
            className="w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-black shadow-lg transition-transform hover:scale-105 cursor-pointer"
            style={{ 
              backgroundColor: settings.accentColor,
              boxShadow: `0 6px 18px -2px ${settings.accentColor}60`
            }}
            onClick={() => setActiveTab('home')}
          >
            <Sparkles size={20} strokeWidth={2.4} />
          </div>

          <div>
            <span className="font-extrabold text-base tracking-tight block">
              Expense Tracker
            </span>
          </div>
        </div>

        {/* Desktop Navigation Pills */}
        <nav 
          className={`hidden md:flex items-center gap-1.5 p-1 rounded-full border shadow-inner ${
            isLight ? 'bg-neutral-200/50 border-black/[0.06]' : 'bg-white/[0.04] border-white/[0.08]'
          }`}
        >
          {navTabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  isActive
                    ? isLight 
                      ? 'bg-white text-black shadow-md' 
                      : 'bg-white/10 text-white shadow-md'
                    : 'text-neutral-400 hover:text-white'
                }`}
                style={{
                  color: isActive ? settings.accentColor : undefined
                }}
              >
                <Icon size={14} strokeWidth={2.2} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Action Area in Top Header */}
        <div className="flex items-center gap-2">
          {/* Status Indicator capsule matching reference design */}
          <div 
            className={`hidden sm:flex items-center gap-2 px-2.5 sm:px-3 py-1 rounded-full border text-[11px] font-semibold ${
              isLight ? 'bg-black/[0.04] border-black/[0.08] text-neutral-600' : 'bg-white/[0.05] border-white/10 text-neutral-300'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
            <span>Active</span>
          </div>

          {/* Quick Large Widget Launcher */}
          <button
            id="header-widget-btn"
            onClick={() => setActiveTab('widget')}
            className={`flex items-center justify-center w-9 h-9 rounded-2xl border transition-all cursor-pointer shrink-0 ${
              activeTab === 'widget'
                ? 'bg-amber-400 text-black border-amber-400 shadow-sm font-bold'
                : isLight
                  ? 'bg-black/[0.04] border-black/[0.08] text-neutral-700 hover:bg-black/[0.08]'
                  : 'bg-white/[0.06] border-white/10 text-neutral-300 hover:bg-white/[0.12]'
            }`}
            title="Large Phone Home Screen Widget"
            aria-label="Large Phone Home Screen Widget"
          >
            <Smartphone size={17} />
          </button>

          {/* Dedicated Quick Settings Button on Mobile View (Canonical Far-Right Anchor) */}
          <button
            id="mobile-header-settings-btn"
            onClick={() => setActiveTab('settings')}
            className={`md:hidden flex items-center justify-center w-9 h-9 rounded-2xl border transition-all cursor-pointer shrink-0 ${
              activeTab === 'settings'
                ? isLight 
                  ? 'bg-black text-white border-black shadow-sm' 
                  : 'bg-white text-black border-white shadow-sm'
                : isLight
                  ? 'bg-black/[0.04] border-black/[0.08] text-neutral-700 hover:bg-black/[0.08]'
                  : 'bg-white/[0.06] border-white/10 text-neutral-300 hover:bg-white/[0.12]'
            }`}
            style={{
              color: activeTab === 'settings' ? '#000000' : undefined,
              backgroundColor: activeTab === 'settings' ? settings.accentColor : undefined,
              borderColor: activeTab === 'settings' ? settings.accentColor : undefined,
            }}
            title="Settings"
            aria-label="Settings"
          >
            <SettingsIcon size={18} strokeWidth={activeTab === 'settings' ? 2.5 : 2} />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 relative z-10">
        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
            >
              <HomeDashboard
                expenses={expenses}
                categories={categories}
                settings={settings}
                onOpenAddModal={() => setIsAddModalOpen(true)}
                onSelectExpense={(exp) => setSelectedExpense(exp)}
                onNavigateToExpenses={() => setActiveTab('expenses')}
                onNavigateToReports={() => setActiveTab('reports')}
                onNavigateToSettings={() => setActiveTab('settings')}
                onNavigateToAdvisor={() => setActiveTab('advisor')}
                onNavigateToSheets={() => setActiveTab('sheets')}
                onNavigateToWidget={() => setActiveTab('widget')}
                onOpenGuardian={() => setIsGuardianModalOpen(true)}
              />
            </motion.div>
          )}

          {activeTab === 'widget' && (
            <motion.div
              key="widget"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
            >
              <HomeScreenWidgetView
                expenses={expenses}
                categories={categories}
                settings={settings}
                onOpenAddModal={() => setIsAddModalOpen(true)}
                onQuickAdd={handleQuickAddExpense}
                onClose={() => setActiveTab('home')}
                deferredPrompt={deferredPrompt}
                onTriggerInstall={handleTriggerInstall}
              />
            </motion.div>
          )}

          {activeTab === 'expenses' && (
            <motion.div
              key="expenses"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
            >
              <ExpensesList
                expenses={expenses}
                categories={categories}
                settings={settings}
                onOpenAddModal={() => setIsAddModalOpen(true)}
                onSelectExpense={(exp) => setSelectedExpense(exp)}
                onExportCSV={handleExportCSV}
              />
            </motion.div>
          )}

          {activeTab === 'reports' && (
            <motion.div
              key="reports"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
            >
              <ReportsView
                expenses={expenses}
                categories={categories}
                settings={settings}
              />
            </motion.div>
          )}

          {activeTab === 'recurring' && (
            <motion.div
              key="recurring"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
            >
              <RecurringView
                recurring={recurring}
                categories={categories}
                settings={settings}
                onAddRecurring={handleAddRecurring}
                onToggleActive={handleToggleRecurringActive}
                onDeleteRecurring={handleDeleteRecurring}
              />
            </motion.div>
          )}

          {activeTab === 'advisor' && (
            <motion.div
              key="advisor"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
            >
              <GeminiChatView
                expenses={expenses}
                categories={categories}
                recurring={recurring}
                settings={settings}
              />
            </motion.div>
          )}

          {activeTab === 'sheets' && (
            <motion.div
              key="sheets"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
            >
              <GoogleSheetsView
                expenses={expenses}
                categories={categories}
                settings={settings}
                sheetsConfig={sheetsConfig}
                onUpdateSheetsConfig={handleUpdateSheetsConfig}
                onImportExpenses={handleImportExpenses}
                showToast={showToast}
              />
            </motion.div>
          )}

          {activeTab === 'settings' && (
            <motion.div
              key="settings"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
            >
              <SettingsView
                settings={settings}
                categories={categories}
                onUpdateSettings={handleUpdateSettings}
                onAddCategory={handleAddCategory}
                onDeleteCategory={handleDeleteCategory}
                onExportCSV={handleExportCSV}
                onExportJSON={handleExportJSON}
                onImportJSON={handleImportJSON}
                onResetData={handleResetData}
                onNavigateToSheets={() => setActiveTab('sheets')}
                onNavigateToWidget={() => setActiveTab('widget')}
                onBack={() => setActiveTab('home')}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Floating Action Button (+) with luminous ambient glow, elevated above dock, and hover tooltip */}
      <div className={`fixed bottom-24 sm:bottom-28 right-4 sm:right-8 z-40 flex items-center group pointer-events-none transition-all duration-300 ${
        activeTab === 'settings' ? 'scale-90 opacity-70 hover:opacity-100' : 'opacity-100'
      }`}>
        {/* Subtle tooltip / floating label on hover or focus */}
        <div
          id="global-floating-add-tooltip"
          role="tooltip"
          className={`pointer-events-none mr-3 px-3 py-1.5 rounded-full text-xs font-semibold tracking-wide backdrop-blur-md transition-all duration-200 ease-out whitespace-nowrap select-none shadow-xl border flex items-center gap-1.5 opacity-0 translate-x-2.5 group-hover:opacity-100 group-hover:translate-x-0 group-focus-within:opacity-100 group-focus-within:translate-x-0 ${
            isLight
              ? 'bg-zinc-900/90 text-white border-zinc-700/50 shadow-black/20'
              : 'bg-zinc-900/90 text-zinc-100 border-white/15 shadow-black/40'
          }`}
          style={{
            boxShadow: '0 8px 24px -4px rgba(0,0,0,0.4)',
          }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: settings.accentColor }}
          />
          <span>Add Expense</span>
        </div>

        {/* Action Button */}
        <button
          id="global-floating-add-btn"
          aria-describedby="global-floating-add-tooltip"
          aria-label="Add Expense"
          onClick={() => setIsAddModalOpen(true)}
          className="pointer-events-auto w-13 h-13 sm:w-14 sm:h-14 rounded-full text-black flex items-center justify-center shadow-2xl transition-all duration-300 hover:scale-110 active:scale-95 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
          style={{ 
            backgroundColor: settings.accentColor,
            boxShadow: `0 10px 24px -4px ${settings.accentColor}70, 0 4px 10px -2px ${settings.accentColor}50`
          }}
          title="Add Expense"
        >
          <Plus size={26} strokeWidth={2.8} />
        </button>
      </div>

      {/* Floating Glass Dock Navigation for Mobile/Tablet */}
      <div className="fixed bottom-3 sm:bottom-4 left-2 sm:left-4 right-2 sm:right-4 z-30 max-w-xl mx-auto pointer-events-auto">
        <nav 
          aria-label="Mobile Navigation"
          className={`w-full rounded-[24px] sm:rounded-full px-1.5 sm:px-3 py-1.5 sm:py-2 flex items-center justify-between sm:justify-around overflow-x-auto no-scrollbar shadow-2xl backdrop-blur-2xl border ${
            isLight ? 'bg-white/90 border-black/10 shadow-black/10' : 'bg-[#12151D]/90 border-white/10 shadow-black/40'
          }`}
        >
          {navTabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`dock-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id as TabType)}
                className={`flex-1 min-w-[38px] sm:min-w-[54px] flex flex-col items-center justify-center py-1 sm:py-1.5 px-0.5 sm:px-2 rounded-2xl sm:rounded-full transition-all duration-200 cursor-pointer shrink-0 select-none ${
                  isActive 
                    ? isLight
                      ? 'bg-black/5 font-extrabold shadow-sm'
                      : 'bg-white/10 font-extrabold shadow-sm'
                    : 'opacity-65 hover:opacity-100 hover:bg-white/5'
                }`}
                style={{
                  color: isActive ? settings.accentColor : undefined
                }}
              >
                <Icon size={17} strokeWidth={isActive ? 2.5 : 1.8} className="transition-transform group-hover:scale-110" />
                <span className="text-[10px] tracking-tight mt-0.5 leading-none font-medium truncate max-w-[46px] sm:max-w-none">
                  <span className="sm:hidden">{tab.shortLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Quick Add Modal */}
      <QuickAddModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        categories={categories}
        settings={settings}
        onSaveExpense={handleSaveExpense}
      />

      {/* Expense Details & Edit Modal */}
      <ExpenseDetailsModal
        expense={selectedExpense}
        categories={categories}
        settings={settings}
        onClose={() => setSelectedExpense(null)}
        onUpdateExpense={handleUpdateExpense}
        onDeleteExpense={handleDeleteExpense}
      />

      {/* Budget Guardian Analysis Modal */}
      <BudgetGuardianModal
        isOpen={isGuardianModalOpen}
        onClose={() => setIsGuardianModalOpen(false)}
        analysis={guardianAnalysis}
        settings={settings}
        categories={categories}
        onNavigateToAdvisor={() => {
          setIsGuardianModalOpen(false);
          setActiveTab('advisor');
        }}
        onNavigateToSettings={() => {
          setIsGuardianModalOpen(false);
          setActiveTab('settings');
        }}
      />

      {/* Enhanced Toast Notification with Glass Surface & Budget Guardian Support */}
      <AnimatePresence>
        {activeToast && (
          <motion.div
            key={activeToast.id}
            initial={{ opacity: 0, y: -24, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.92 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className={`fixed top-18 right-4 sm:right-6 z-50 max-w-sm sm:max-w-md flex items-start gap-3 p-3.5 sm:p-4 rounded-2xl border shadow-2xl backdrop-blur-2xl ${
              activeToast.type === 'danger'
                ? 'bg-rose-950/85 border-rose-500/40 text-white shadow-rose-950/50'
                : activeToast.type === 'warning'
                  ? 'bg-amber-950/85 border-amber-500/40 text-white shadow-amber-950/50'
                  : activeToast.type === 'guardian'
                    ? 'bg-zinc-900/90 border-amber-400/40 text-white shadow-black/50'
                    : isLight
                      ? 'glass-surface-light-elevated text-black border-black/10'
                      : 'glass-surface-elevated text-white border-white/15'
            }`}
            style={{
              boxShadow: activeToast.type === 'danger'
                ? '0 16px 36px -8px rgba(244, 63, 94, 0.4), 0 0 0 1px rgba(244, 63, 94, 0.2)'
                : activeToast.type === 'warning' || activeToast.type === 'guardian'
                  ? '0 16px 36px -8px rgba(251, 191, 36, 0.35), 0 0 0 1px rgba(251, 191, 36, 0.25)'
                  : undefined,
            }}
          >
            <div className="shrink-0 mt-0.5">
              {activeToast.type === 'danger' && (
                <div className="w-8 h-8 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
                  <AlertTriangle size={18} strokeWidth={2.4} />
                </div>
              )}
              {(activeToast.type === 'warning' || activeToast.type === 'guardian') && (
                <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
                  <ShieldAlert size={18} strokeWidth={2.4} className="animate-pulse" />
                </div>
              )}
              {activeToast.type !== 'danger' && activeToast.type !== 'warning' && activeToast.type !== 'guardian' && (
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <CheckCircle size={18} strokeWidth={2.4} />
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 pr-1">
              {activeToast.title && (
                <div className="font-extrabold text-xs tracking-tight mb-0.5 flex items-center gap-1.5">
                  <span>{activeToast.title}</span>
                </div>
              )}
              <div className="text-xs font-medium opacity-90 leading-snug">
                {activeToast.message}
              </div>

              {activeToast.actionLabel && activeToast.onAction && (
                <button
                  onClick={() => {
                    activeToast.onAction?.();
                    setActiveToast(null);
                  }}
                  className="mt-2 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer border border-white/20 inline-flex items-center gap-1"
                >
                  <span>{activeToast.actionLabel}</span>
                  <span>→</span>
                </button>
              )}
            </div>

            <button
              onClick={() => setActiveToast(null)}
              className="text-white/60 hover:text-white transition-colors p-1 cursor-pointer shrink-0 -mr-1 -mt-1"
            >
              <X size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

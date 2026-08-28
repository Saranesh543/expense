import React, { useState, useEffect } from 'react';
import { Category, Expense, RecurringExpense, AppSettings, TabType } from './types';
import { Storage } from './lib/storage';
import { HomeDashboard } from './components/HomeDashboard';
import { ExpensesList } from './components/ExpensesList';
import { ReportsView } from './components/ReportsView';
import { RecurringView } from './components/RecurringView';
import { SettingsView } from './components/SettingsView';
import { QuickAddModal } from './components/QuickAddModal';
import { ExpenseDetailsModal } from './components/ExpenseDetailsModal';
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
  CreditCard
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export function App() {
  const [activeTab, setActiveTab] = useState<TabType>('home');
  
  // State
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [recurring, setRecurring] = useState<RecurringExpense[]>([]);
  const [settings, setSettings] = useState<AppSettings>(Storage.getSettings());

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  // Initial load
  useEffect(() => {
    setExpenses(Storage.getExpenses());
    setCategories(Storage.getCategories());
    setRecurring(Storage.getRecurring());
    setSettings(Storage.getSettings());
  }, []);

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
    showToast('Expense recorded');
  };

  const handleUpdateExpense = (updatedExpense: Expense) => {
    const updated = expenses.map(e => e.id === updatedExpense.id ? updatedExpense : e);
    setExpenses(updated);
    Storage.saveExpenses(updated);
    setSelectedExpense(null);
    showToast('Expense updated');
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
    { id: 'home', label: 'Home', icon: Home },
    { id: 'expenses', label: 'Transactions', icon: ListOrdered },
    { id: 'reports', label: 'Analytics', icon: PieChart },
    { id: 'recurring', label: 'Recurring', icon: Repeat },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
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

        {/* Status Indicator capsule matching reference design */}
        <div className="flex items-center gap-2">
          <div 
            className={`flex items-center gap-2 px-3 py-1 rounded-full border text-[11px] font-semibold ${
              isLight ? 'bg-black/[0.04] border-black/[0.08] text-neutral-600' : 'bg-white/[0.05] border-white/10 text-neutral-300'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
            <span className="hidden sm:inline">Active</span>
          </div>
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
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Floating Action Button (+) with luminous ambient glow, elevated above dock */}
      <button
        id="global-floating-add-btn"
        onClick={() => setIsAddModalOpen(true)}
        className="fixed bottom-22 sm:bottom-24 right-5 sm:right-8 z-40 w-14 h-14 rounded-full text-black flex items-center justify-center shadow-2xl transition-all duration-300 hover:scale-110 active:scale-95 cursor-pointer"
        style={{ 
          backgroundColor: settings.accentColor,
          boxShadow: `0 12px 28px -4px ${settings.accentColor}70, 0 4px 12px -2px ${settings.accentColor}50`
        }}
        title="Add Expense"
      >
        <Plus size={28} strokeWidth={2.8} />
      </button>

      {/* Floating Glass Dock Navigation for Mobile/Tablet */}
      <div className="fixed bottom-4 left-4 right-4 z-30 max-w-lg mx-auto pointer-events-auto">
        <div 
          className={`w-full rounded-full px-2.5 py-2 flex items-center justify-around shadow-2xl ${
            isLight ? 'glass-dock-light' : 'glass-dock-dark'
          }`}
        >
          {navTabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                className={`flex flex-col items-center justify-center py-1.5 px-3 rounded-full transition-all duration-200 cursor-pointer ${
                  isActive ? 'scale-105 font-bold' : 'opacity-65 hover:opacity-100'
                }`}
                style={{
                  color: isActive ? settings.accentColor : undefined
                }}
              >
                <Icon size={20} strokeWidth={isActive ? 2.5 : 1.8} />
                <span className="text-[10px] tracking-tight mt-0.5">{tab.label}</span>
              </button>
            );
          })}
        </div>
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

      {/* Toast Notification with Glass Surface */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className={`fixed top-18 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl border shadow-2xl ${
              isLight ? 'glass-surface-light-elevated text-black' : 'glass-surface-elevated text-white'
            }`}
          >
            <CheckCircle size={16} className="text-emerald-400" strokeWidth={2.4} />
            <span className="text-xs font-bold">{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

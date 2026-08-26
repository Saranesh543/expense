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
  List, 
  PieChart, 
  Repeat, 
  Settings as SettingsIcon, 
  Plus, 
  Sparkles,
  CloudCheck,
  CheckCircle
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
    showToast('Expense added successfully!');
  };

  const handleUpdateExpense = (updatedExpense: Expense) => {
    const updated = expenses.map(e => e.id === updatedExpense.id ? updatedExpense : e);
    setExpenses(updated);
    Storage.saveExpenses(updated);
    setSelectedExpense(null);
    showToast('Expense updated!');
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
    showToast('Subscription added!');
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
    const headers = ['ID', 'Date', 'Merchant', 'Category', 'Amount (Rupees)', 'Currency', 'Payment Method', 'Note'];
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
    link.setAttribute('download', `Expense_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('CSV export downloaded!');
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
    showToast('JSON backup downloaded!');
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
      showToast('Backup restored successfully!');
    } catch (e) {
      alert('Invalid backup file format.');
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

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#F5F5F5] flex flex-col relative selection:bg-amber-400/20 selection:text-amber-300">
      
      {/* Ambient background glow effect matching original app tokens */}
      <div className="fixed inset-0 pointer-events-none ambient-glow z-0" />

      {/* Top Navbar */}
      <header className="sticky top-0 z-30 w-full bg-[#0B0B0B]/80 backdrop-blur-xl border-b border-white/[0.06] px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div 
            className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-black shadow-md cursor-pointer"
            style={{ backgroundColor: settings.accentColor }}
            onClick={() => setActiveTab('home')}
          >
            <Sparkles size={18} strokeWidth={2.5} />
          </div>
          <div>
            <span className="font-bold text-sm text-white tracking-tight">Expense Tracker</span>
            <span className="hidden sm:inline-block text-[10px] text-neutral-400 ml-2 font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-white/5">
              Offline-First
            </span>
          </div>
        </div>

        {/* Desktop Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-1 bg-[#141414] p-1 rounded-full border border-white/[0.06]">
          {[
            { id: 'home', label: 'Dashboard', icon: Home },
            { id: 'expenses', label: 'Expenses', icon: List },
            { id: 'reports', label: 'Reports', icon: PieChart },
            { id: 'recurring', label: 'Recurring', icon: Repeat },
            { id: 'settings', label: 'Settings', icon: SettingsIcon },
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-white/10 text-white shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <Icon size={14} style={{ color: isActive ? settings.accentColor : undefined }} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Status Indicator */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neutral-900 border border-white/5 text-[11px] text-neutral-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-medium hidden sm:inline">Synced</span>
          </div>
        </div>
      </header>

      {/* Main Content View with transition */}
      <main className="flex-1 relative z-10">
        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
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
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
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
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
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
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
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
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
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

      {/* Floating Action Button (FAB) on Mobile / Desktop */}
      <button
        onClick={() => setIsAddModalOpen(true)}
        className="fixed bottom-20 md:bottom-8 right-6 z-40 w-14 h-14 rounded-full text-black flex items-center justify-center shadow-2xl hover:scale-105 active:scale-95 transition-transform cursor-pointer"
        style={{ 
          backgroundColor: settings.accentColor,
          boxShadow: `0 8px 24px ${settings.accentColor}50`
        }}
        title="Quick Add Expense"
      >
        <Plus size={28} strokeWidth={2.5} />
      </button>

      {/* Bottom Tab Bar for Mobile Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#121212]/90 backdrop-blur-xl border-t border-white/[0.08] px-2 py-2 flex items-center justify-around">
        {[
          { id: 'home', label: 'Home', icon: Home },
          { id: 'expenses', label: 'Expenses', icon: List },
          { id: 'reports', label: 'Reports', icon: PieChart },
          { id: 'recurring', label: 'Recurring', icon: Repeat },
          { id: 'settings', label: 'Settings', icon: SettingsIcon },
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabType)}
              className={`flex flex-col items-center justify-center py-1 px-3 rounded-2xl transition-colors cursor-pointer ${
                isActive ? 'text-white' : 'text-neutral-500 hover:text-neutral-300'
              }`}
            >
              <Icon size={20} style={{ color: isActive ? settings.accentColor : undefined }} />
              <span className="text-[10px] font-medium mt-1">{tab.label}</span>
            </button>
          );
        })}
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

      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed top-18 right-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-neutral-900 border border-white/10 text-white text-xs font-semibold shadow-2xl backdrop-blur-md"
          >
            <CheckCircle size={15} className="text-emerald-400" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

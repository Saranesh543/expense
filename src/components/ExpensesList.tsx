import React, { useState, useMemo } from 'react';
import { Category, Expense, AppSettings } from '../types';
import { CategoryIcon } from './CategoryIcon';
import { 
  Search, 
  X, 
  Plus, 
  Calendar, 
  ArrowUpDown, 
  SlidersHorizontal, 
  Receipt, 
  Download 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Props {
  expenses: Expense[];
  categories: Category[];
  settings: AppSettings;
  onOpenAddModal: () => void;
  onSelectExpense: (expense: Expense) => void;
  onExportCSV: () => void;
}

export const ExpensesList: React.FC<Props> = ({
  expenses,
  categories,
  settings,
  onOpenAddModal,
  onSelectExpense,
  onExportCSV,
}) => {
  const isLight = settings.theme === 'light';
  const cardClass = isLight ? 'glass-surface-light' : 'glass-surface';
  const textPrimary = isLight ? 'text-neutral-900' : 'text-white';
  const textSecondary = isLight ? 'text-neutral-500' : 'text-neutral-400';
  const inputBg = isLight ? 'bg-black/[0.04] border-black/[0.08] text-black placeholder-neutral-400' : 'bg-white/[0.05] border-white/10 text-white placeholder-neutral-500';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'>('date-desc');
  const [showFiltersDrawer, setShowFiltersDrawer] = useState(false);

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    categories.forEach(c => map.set(c.id, c));
    return map;
  }, [categories]);

  // Filter & sort logic
  const filteredExpenses = useMemo(() => {
    let result = [...expenses];

    // Search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(e => 
        (e.merchant && e.merchant.toLowerCase().includes(q)) ||
        (e.note && e.note.toLowerCase().includes(q)) ||
        (e.paymentMethod && e.paymentMethod.toLowerCase().includes(q)) ||
        (categoryMap.get(e.categoryId)?.name.toLowerCase().includes(q)) ||
        (e.amount / 100).toString().includes(q)
      );
    }

    // Category
    if (selectedCategoryId) {
      result = result.filter(e => e.categoryId === selectedCategoryId);
    }

    // Payment method
    if (selectedPaymentMethod) {
      result = result.filter(e => e.paymentMethod === selectedPaymentMethod);
    }

    // Sorting
    result.sort((a, b) => {
      if (sortBy === 'date-desc') {
        return new Date(b.transactionDate).getTime() - new Date(a.transactionDate).getTime();
      }
      if (sortBy === 'date-asc') {
        return new Date(a.transactionDate).getTime() - new Date(b.transactionDate).getTime();
      }
      if (sortBy === 'amount-desc') {
        return b.amount - a.amount;
      }
      if (sortBy === 'amount-asc') {
        return a.amount - b.amount;
      }
      return 0;
    });

    return result;
  }, [expenses, searchQuery, selectedCategoryId, selectedPaymentMethod, sortBy, categoryMap]);

  // Group filtered expenses by Month Year
  const groupedSections = useMemo(() => {
    const groups: { [key: string]: Expense[] } = {};

    filteredExpenses.forEach(exp => {
      const date = new Date(exp.transactionDate);
      const groupKey = date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
      if (!groups[groupKey]) {
        groups[groupKey] = [];
      }
      groups[groupKey].push(exp);
    });

    return Object.entries(groups).map(([title, items]) => {
      const totalPaise = items.reduce((sum, i) => sum + i.amount, 0);
      return {
        title,
        items,
        total: totalPaise / 100
      };
    });
  }, [filteredExpenses]);

  // Total summary of current filtered view
  const currentTotal = useMemo(() => {
    return filteredExpenses.reduce((sum, e) => sum + e.amount, 0) / 100;
  }, [filteredExpenses]);

  const paymentMethods = ['UPI', 'Credit Card', 'Debit Card', 'Cash', 'Net Banking'];

  return (
    <div className="w-full max-w-xl mx-auto px-4 sm:px-6 py-5 pb-28 space-y-5">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${textPrimary}`}>
            Transactions
          </h1>
          <p className={`text-xs mt-1 font-medium ${textSecondary}`}>
            {filteredExpenses.length} transactions • Total:{' '}
            <span 
              className="font-bold tabular-nums"
              style={{ color: settings.accentColor }}
            >
              {settings.currencySymbol}{currentTotal.toLocaleString('en-IN')}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={onExportCSV}
            title="Export CSV"
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-semibold transition-all hover:scale-105 cursor-pointer ${
              isLight ? 'bg-black/[0.04] border-black/[0.08] text-neutral-700' : 'bg-white/[0.05] border-white/10 text-neutral-300'
            }`}
          >
            <Download size={14} />
            <span>Export</span>
          </button>

          <button
            onClick={onOpenAddModal}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full text-black font-bold text-xs tracking-wide shadow-md transition-all hover:scale-105 active:scale-95 cursor-pointer"
            style={{ 
              backgroundColor: settings.accentColor,
              boxShadow: `0 6px 18px -2px ${settings.accentColor}50`
            }}
          >
            <Plus size={16} strokeWidth={2.6} />
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {/* Floating Glass Search & Quick Controls Bar */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-400">
            <Search size={18} />
          </div>
          <input
            type="text"
            placeholder="Search transactions, notes, merchants..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`w-full pl-10 pr-10 py-3 rounded-2xl border text-xs font-medium focus:outline-none transition-all ${inputBg}`}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-neutral-400 hover:text-white cursor-pointer"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Sort selector & Filter trigger */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:flex-initial">
            <select
              value={sortBy}
              onChange={(e: any) => setSortBy(e.target.value)}
              className={`w-full appearance-none border text-xs font-bold rounded-2xl px-3.5 py-3 pr-8 focus:outline-none cursor-pointer ${inputBg}`}
            >
              <option value="date-desc">Newest First</option>
              <option value="date-asc">Oldest First</option>
              <option value="amount-desc">Highest Amount</option>
              <option value="amount-asc">Lowest Amount</option>
            </select>
            <ArrowUpDown size={14} className="absolute right-3 top-3.5 pointer-events-none text-neutral-400" />
          </div>

          <button
            onClick={() => setShowFiltersDrawer(!showFiltersDrawer)}
            className={`p-3 rounded-2xl border transition-all cursor-pointer ${
              selectedPaymentMethod || showFiltersDrawer
                ? 'bg-amber-400/20 border-amber-400 text-amber-400'
                : isLight ? 'bg-black/[0.04] border-black/[0.08] text-neutral-600' : 'bg-white/[0.05] border-white/10 text-neutral-300'
            }`}
          >
            <SlidersHorizontal size={16} />
          </button>
        </div>
      </div>

      {/* Category Horizontal Scroll Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        <button
          onClick={() => setSelectedCategoryId(null)}
          className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer border ${
            selectedCategoryId === null
              ? 'text-black shadow-md'
              : isLight ? 'bg-black/[0.03] text-neutral-700 border-black/[0.06]' : 'bg-white/[0.04] text-neutral-300 border-white/[0.08] hover:border-white/20'
          }`}
          style={{
            backgroundColor: selectedCategoryId === null ? settings.accentColor : undefined,
            borderColor: selectedCategoryId === null ? settings.accentColor : undefined,
          }}
        >
          All Categories
        </button>

        {categories.map((cat) => {
          const isSelected = selectedCategoryId === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategoryId(isSelected ? null : cat.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer border ${
                isSelected
                  ? 'text-black shadow-md'
                  : isLight ? 'bg-black/[0.03] text-neutral-700 border-black/[0.06]' : 'bg-white/[0.04] text-neutral-300 border-white/[0.08] hover:border-white/20'
              }`}
              style={{
                backgroundColor: isSelected ? settings.accentColor : undefined,
                borderColor: isSelected ? settings.accentColor : undefined,
              }}
            >
              <CategoryIcon iconName={cat.icon} size={14} />
              <span>{cat.name}</span>
            </button>
          );
        })}
      </div>

      {/* Expanded Payment Filter Drawer (Floating Glass) */}
      <AnimatePresence>
        {showFiltersDrawer && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className={`rounded-[24px] p-4 ${cardClass} space-y-3 overflow-hidden`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${textSecondary}`}>Payment Method Filter</span>
              {selectedPaymentMethod && (
                <button
                  onClick={() => setSelectedPaymentMethod(null)}
                  className="text-xs font-bold cursor-pointer hover:underline"
                  style={{ color: settings.accentColor }}
                >
                  Clear filter
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {paymentMethods.map(pm => {
                const isSelected = selectedPaymentMethod === pm;
                return (
                  <button
                    key={pm}
                    onClick={() => setSelectedPaymentMethod(isSelected ? null : pm)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      isSelected
                        ? 'text-black font-extrabold shadow-sm'
                        : isLight ? 'bg-neutral-100 text-neutral-700 border-black/5' : 'bg-white/[0.06] text-neutral-300 border-white/5'
                    }`}
                    style={{
                      backgroundColor: isSelected ? settings.accentColor : undefined,
                      borderColor: isSelected ? settings.accentColor : undefined,
                    }}
                  >
                    {pm}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Grouped Expenses List */}
      {groupedSections.length === 0 ? (
        <div className={`rounded-[28px] p-12 ${cardClass} text-center space-y-3`}>
          <div className="w-12 h-12 rounded-2xl bg-white/[0.06] text-neutral-400 border border-white/10 flex items-center justify-center mx-auto">
            <Receipt size={24} />
          </div>
          <p className={`text-base font-bold ${textPrimary}`}>No transactions found</p>
          <p className={`text-xs ${textSecondary} max-w-xs mx-auto`}>
            {searchQuery || selectedCategoryId || selectedPaymentMethod
              ? 'Try changing your search terms or filters.'
              : 'Add your first transaction to start organizing your expenses.'}
          </p>
          {(searchQuery || selectedCategoryId || selectedPaymentMethod) && (
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedCategoryId(null);
                setSelectedPaymentMethod(null);
              }}
              className="text-xs font-bold hover:underline cursor-pointer pt-1"
              style={{ color: settings.accentColor }}
            >
              Reset all filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {groupedSections.map((section) => (
            <div key={section.title} className="space-y-2.5">
              <div className="flex items-center justify-between px-2">
                <span className={`text-[11px] font-extrabold uppercase tracking-wider ${textSecondary}`}>
                  {section.title}
                </span>
                <span className={`text-xs font-bold tabular-nums ${textSecondary}`}>
                  {settings.currencySymbol}{section.total.toLocaleString('en-IN')}
                </span>
              </div>

              <div className={`rounded-[28px] ${cardClass} divide-y ${isLight ? 'divide-black/[0.05]' : 'divide-white/[0.05]'} overflow-hidden`}>
                {section.items.map((exp) => {
                  const cat = categoryMap.get(exp.categoryId);
                  const txDate = new Date(exp.transactionDate);
                  const dateStr = txDate.toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit'
                  });

                  return (
                    <button
                      key={exp.id}
                      onClick={() => onSelectExpense(exp)}
                      className="w-full p-4 flex items-center justify-between hover:bg-white/[0.04] transition-colors text-left group cursor-pointer"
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
                          <p className={`text-sm font-bold truncate ${textPrimary} group-hover:text-amber-400 transition-colors`}>
                            {exp.merchant || cat?.name || 'Expense'}
                          </p>
                          <div className={`flex items-center gap-1.5 text-xs truncate mt-0.5 ${textSecondary}`}>
                            <span className="font-medium">{cat?.name}</span>
                            <span>•</span>
                            <span>{dateStr}</span>
                            {exp.paymentMethod && (
                              <>
                                <span>•</span>
                                <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold ${isLight ? 'bg-black/5' : 'bg-white/10'}`}>
                                  {exp.paymentMethod}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0 ml-3">
                        <p className={`text-sm font-black tabular-nums ${textPrimary}`}>
                          - {settings.currencySymbol}{(exp.amount / 100).toLocaleString('en-IN')}
                        </p>
                        {exp.note && (
                          <p className={`text-[11px] truncate max-w-[140px] ${textSecondary}`}>{exp.note}</p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
};

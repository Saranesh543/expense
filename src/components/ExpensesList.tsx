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

  // Group filtered expenses by Month Year or Day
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
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 pb-24 sm:pb-12 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">Expenses</h1>
          <p className="text-xs text-neutral-400 mt-1">
            {filteredExpenses.length} transactions • Total: <span className="text-amber-400 font-semibold tabular-nums">{settings.currencySymbol}{currentTotal.toLocaleString('en-IN')}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onExportCSV}
            title="Export CSV"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-semibold transition-colors cursor-pointer border border-white/5"
          >
            <Download size={14} />
            <span>Export</span>
          </button>

          <button
            onClick={onOpenAddModal}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full text-black font-semibold text-xs shadow-md hover:brightness-110 active:scale-95 transition-all cursor-pointer"
            style={{ backgroundColor: settings.accentColor }}
          >
            <Plus size={16} strokeWidth={2.5} />
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {/* Search & Quick Controls Bar */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-400">
            <Search size={18} />
          </div>
          <input
            type="text"
            placeholder="Search by merchant, note, amount, category..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-[#151515] border border-white/[0.08] text-white text-sm placeholder-neutral-500 focus:outline-none focus:border-amber-400/50 transition-colors"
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

        {/* Sort selector */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e: any) => setSortBy(e.target.value)}
              className="appearance-none bg-[#151515] border border-white/[0.08] text-neutral-300 text-xs font-medium rounded-2xl px-3 py-2.5 pr-8 focus:outline-none focus:border-amber-400/50 cursor-pointer"
            >
              <option value="date-desc">Newest First</option>
              <option value="date-asc">Oldest First</option>
              <option value="amount-desc">Highest Amount</option>
              <option value="amount-asc">Lowest Amount</option>
            </select>
            <ArrowUpDown size={14} className="absolute right-2.5 top-3 pointer-events-none text-neutral-400" />
          </div>

          <button
            onClick={() => setShowFiltersDrawer(!showFiltersDrawer)}
            className={`p-2.5 rounded-2xl border transition-colors cursor-pointer ${
              selectedPaymentMethod || showFiltersDrawer
                ? 'bg-amber-400/10 border-amber-400 text-amber-400'
                : 'bg-[#151515] border-white/[0.08] text-neutral-400 hover:text-white'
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
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border ${
            selectedCategoryId === null
              ? 'bg-amber-400 text-black border-amber-400 shadow-sm'
              : 'bg-[#141414] text-neutral-300 border-white/[0.08] hover:border-white/20'
          }`}
        >
          All Categories
        </button>

        {categories.map((cat) => {
          const isSelected = selectedCategoryId === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategoryId(isSelected ? null : cat.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border ${
                isSelected
                  ? 'bg-amber-400 text-black border-amber-400 shadow-sm'
                  : 'bg-[#141414] text-neutral-300 border-white/[0.08] hover:border-white/20'
              }`}
            >
              <CategoryIcon iconName={cat.icon} size={14} />
              <span>{cat.name}</span>
            </button>
          );
        })}
      </div>

      {/* Expanded Payment Filter Sheet */}
      <AnimatePresence>
        {showFiltersDrawer && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="rounded-2xl p-4 bg-[#161616] border border-white/[0.08] space-y-3 overflow-hidden"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-neutral-300 uppercase tracking-wider">Payment Method Filter</span>
              {selectedPaymentMethod && (
                <button
                  onClick={() => setSelectedPaymentMethod(null)}
                  className="text-xs text-amber-400 hover:underline cursor-pointer"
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
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-amber-400 text-black border-amber-400 font-semibold'
                        : 'bg-neutral-800 text-neutral-300 border-white/5 hover:border-white/20'
                    }`}
                  >
                    {pm}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Expenses List Grouped by Month */}
      {groupedSections.length === 0 ? (
        <div className="rounded-3xl p-12 bg-[#141414] border border-white/[0.06] text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-neutral-800 text-neutral-400 flex items-center justify-center mx-auto">
            <Receipt size={24} />
          </div>
          <p className="text-sm font-semibold text-white">No transactions found</p>
          <p className="text-xs text-neutral-400 max-w-xs mx-auto">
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
              className="text-xs font-semibold text-amber-400 hover:underline cursor-pointer pt-1"
            >
              Reset all filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {groupedSections.map((section) => (
            <div key={section.title} className="space-y-2">
              <div className="flex items-center justify-between px-2">
                <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                  {section.title}
                </span>
                <span className="text-xs font-semibold text-neutral-400 tabular-nums">
                  {settings.currencySymbol}{section.total.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="rounded-2xl bg-[#141414] border border-white/[0.07] divide-y divide-white/[0.05] overflow-hidden">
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
                          <div className="flex items-center gap-1.5 text-xs text-neutral-400 truncate mt-0.5">
                            <span className="text-neutral-300 font-medium">{cat?.name}</span>
                            <span>•</span>
                            <span className="text-neutral-500">{dateStr}</span>
                            {exp.paymentMethod && (
                              <>
                                <span>•</span>
                                <span className="px-1.5 py-0.2 rounded bg-neutral-800 text-neutral-400 text-[10px] font-mono">
                                  {exp.paymentMethod}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0 ml-3">
                        <p className="text-sm font-bold text-white tabular-nums">
                          - {settings.currencySymbol}{(exp.amount / 100).toLocaleString('en-IN')}
                        </p>
                        {exp.note && (
                          <p className="text-[11px] text-neutral-500 truncate max-w-[140px]">{exp.note}</p>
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

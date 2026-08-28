import React, { useState, useEffect, useRef } from 'react';
import { Category, Expense, AppSettings } from '../types';
import { CategoryIcon } from './CategoryIcon';
import { 
  X, 
  Plus, 
  Calendar, 
  CreditCard, 
  Receipt, 
  FileText, 
  Check 
} from 'lucide-react';
import { motion } from 'motion/react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  settings: AppSettings;
  onSaveExpense: (expense: Omit<Expense, 'id' | 'createdAt'>) => void;
}

export const QuickAddModal: React.FC<Props> = ({
  isOpen,
  onClose,
  categories,
  settings,
  onSaveExpense,
}) => {
  const isLight = settings.theme === 'light';
  const cardClass = isLight ? 'glass-surface-light-elevated' : 'glass-surface-elevated';
  const textPrimary = isLight ? 'text-neutral-900' : 'text-white';
  const textSecondary = isLight ? 'text-neutral-500' : 'text-neutral-400';
  const inputBg = isLight ? 'bg-black/[0.04] border-black/[0.08] text-black placeholder-neutral-400' : 'bg-white/[0.05] border-white/10 text-white placeholder-neutral-500';

  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || 'cat_food');
  const [merchant, setMerchant] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<Expense['paymentMethod']>('UPI');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setAmount('');
      setMerchant('');
      setNote('');
      setDate(new Date().toISOString().split('T')[0]);
      if (categories.length > 0) {
        setCategoryId(categories[0].id);
      }
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen, categories]);

  if (!isOpen) return null;

  const handleAddPreset = (val: number) => {
    const current = Number(amount) || 0;
    setAmount((current + val).toString());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (isNaN(num) || num <= 0) return;

    const selectedCat = categories.find(c => c.id === categoryId);
    const finalMerchant = merchant.trim() || selectedCat?.name || 'Expense';

    onSaveExpense({
      amount: Math.round(num * 100), // convert to paise / cents
      currency: settings.currency,
      categoryId,
      merchant: finalMerchant,
      paymentMethod,
      note: note.trim() || undefined,
      transactionDate: new Date(date).toISOString(),
    });

    onClose();
  };

  const paymentOptions: Expense['paymentMethod'][] = ['UPI', 'Credit Card', 'Debit Card', 'Cash', 'Net Banking'];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-md transition-opacity">
      {/* Click outside backdrop */}
      <div className="absolute inset-0" onClick={onClose} />

      <motion.div
        initial={{ y: '100%', opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: '100%', opacity: 0 }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className={`relative z-10 w-full max-w-lg ${cardClass} rounded-t-[32px] sm:rounded-[32px] p-6 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto`}
      >
        {/* Top Handle Bar for mobile feel */}
        <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div 
              className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{ backgroundColor: `${settings.accentColor}20`, color: settings.accentColor }}
            >
              <Plus size={16} strokeWidth={2.6} />
            </div>
            <h2 className={`text-base font-extrabold uppercase tracking-wider ${textPrimary}`}>
              New Expense
            </h2>
          </div>
          <button
            onClick={onClose}
            className={`p-1.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer ${textSecondary}`}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          
          {/* Amount Display & Input */}
          <div className="py-2">
            <div className={`flex items-center border-b pb-2 transition-colors ${isLight ? 'border-black/10 focus-within:border-black' : 'border-white/15 focus-within:border-white'}`}>
              <span 
                className="text-3xl sm:text-4xl font-extrabold mr-2 tabular-nums"
                style={{ color: settings.accentColor }}
              >
                {settings.currencySymbol}
              </span>
              <input
                ref={inputRef}
                type="number"
                step="0.01"
                required
                placeholder="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className={`w-full bg-transparent text-4xl sm:text-5xl font-black ${textPrimary} placeholder-neutral-500 focus:outline-none tabular-nums`}
              />
            </div>

            {/* Quick add amount buttons */}
            <div className="flex items-center gap-2 mt-3 overflow-x-auto pb-1 no-scrollbar">
              {[100, 200, 500, 1000, 2000].map(val => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleAddPreset(val)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold tabular-nums transition-all hover:scale-105 cursor-pointer ${
                    isLight ? 'bg-black/[0.04] border-black/[0.06] text-neutral-700' : 'bg-white/[0.05] border-white/10 text-neutral-300'
                  }`}
                >
                  +{settings.currencySymbol}{val}
                </button>
              ))}
            </div>
          </div>

          {/* Category Select Chips */}
          <div className="space-y-2">
            <label className={`text-[10px] font-bold uppercase tracking-wider ${textSecondary}`}>
              Category
            </label>
            <div className="flex items-center gap-2 overflow-x-auto pb-1.5 no-scrollbar">
              {categories.map(cat => {
                const isSelected = categoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryId(cat.id)}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap border transition-all cursor-pointer ${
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
          </div>

          {/* Merchant / Place & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={`text-[10px] font-bold uppercase tracking-wider block mb-1 ${textSecondary}`}>
                Merchant / Paid To
              </label>
              <input
                type="text"
                placeholder="e.g. Swiggy, Uber, Starbucks"
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
                className={`w-full px-4 py-2.5 rounded-2xl border text-sm font-medium focus:outline-none ${inputBg}`}
              />
            </div>

            <div>
              <label className={`text-[10px] font-bold uppercase tracking-wider block mb-1 ${textSecondary}`}>
                Transaction Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={`w-full px-4 py-2.5 rounded-2xl border text-sm font-medium focus:outline-none ${inputBg}`}
              />
            </div>
          </div>

          {/* Payment Method */}
          <div className="space-y-1.5">
            <label className={`text-[10px] font-bold uppercase tracking-wider ${textSecondary}`}>
              Payment Method
            </label>
            <div className="flex flex-wrap gap-2">
              {paymentOptions.map(pm => {
                const isSelected = paymentMethod === pm;
                return (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => setPaymentMethod(pm)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      isSelected
                        ? 'text-black font-extrabold shadow-sm'
                        : isLight ? 'bg-black/[0.03] text-neutral-600 border-black/5' : 'bg-white/[0.04] text-neutral-400 border-white/5 hover:border-white/20'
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
          </div>

          {/* Note / Memo */}
          <div>
            <label className={`text-[10px] font-bold uppercase tracking-wider block mb-1 ${textSecondary}`}>
              Note (Optional)
            </label>
            <input
              type="text"
              placeholder="Add item details or note..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className={`w-full px-4 py-2.5 rounded-2xl border text-sm font-medium focus:outline-none ${inputBg}`}
            />
          </div>

          {/* Save Button */}
          <div className="pt-2">
            <button
              type="submit"
              className="w-full py-3.5 rounded-full text-black font-extrabold text-sm shadow-xl transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2"
              style={{ 
                backgroundColor: settings.accentColor,
                boxShadow: `0 8px 24px -4px ${settings.accentColor}60`
              }}
            >
              <Check size={18} strokeWidth={2.8} />
              <span>Record Expense</span>
            </button>
          </div>

        </form>
      </motion.div>
    </div>
  );
};

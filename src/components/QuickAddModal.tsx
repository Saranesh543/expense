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
        className="relative z-10 w-full max-w-lg bg-[#161616] border-t sm:border border-white/[0.1] rounded-t-3xl sm:rounded-3xl p-6 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        {/* Top Handle Bar for mobile feel */}
        <div className="w-10 h-1 bg-neutral-700 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
              <Plus size={16} strokeWidth={2.5} />
            </div>
            <h2 className="text-base font-bold text-white uppercase tracking-wider">Quick Add Expense</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          
          {/* Amount Display & Input */}
          <div className="py-2">
            <div className="flex items-center border-b border-neutral-700 pb-2 focus-within:border-amber-400 transition-colors">
              <span className="text-3xl sm:text-4xl font-bold text-amber-400 mr-2 tabular-nums">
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
                className="w-full bg-transparent text-4xl sm:text-5xl font-extrabold text-white placeholder-neutral-600 focus:outline-none tabular-nums"
              />
            </div>

            {/* Quick add amount buttons */}
            <div className="flex items-center gap-2 mt-3">
              {[100, 200, 500, 1000, 2000].map(val => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleAddPreset(val)}
                  className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-semibold tabular-nums border border-white/5 transition-colors cursor-pointer"
                >
                  +{settings.currencySymbol}{val}
                </button>
              ))}
            </div>
          </div>

          {/* Category Select Chips */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-neutral-400">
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
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-semibold whitespace-nowrap border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-amber-400 text-black border-amber-400 shadow-md font-bold'
                        : 'bg-[#121212] text-neutral-300 border-white/[0.08] hover:border-white/20'
                    }`}
                  >
                    <CategoryIcon iconName={cat.icon} size={14} />
                    <span>{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Merchant / Place & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                Merchant / Paid To
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="e.g. Swiggy, Uber, Starbucks"
                  value={merchant}
                  onChange={(e) => setMerchant(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#111] border border-white/[0.08] text-white text-sm focus:outline-none focus:border-amber-400/50"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                Transaction Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111] border border-white/[0.08] text-white text-sm focus:outline-none focus:border-amber-400/50"
              />
            </div>
          </div>

          {/* Payment Method */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-neutral-400">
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
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-amber-400/15 border-amber-400 text-amber-400 font-semibold'
                        : 'bg-neutral-800 text-neutral-400 border-white/5 hover:border-white/20'
                    }`}
                  >
                    {pm}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Note / Memo */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 block mb-1">
              Note (Optional)
            </label>
            <input
              type="text"
              placeholder="Add item details or tag..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#111] border border-white/[0.08] text-white text-sm focus:outline-none focus:border-amber-400/50"
            />
          </div>

          {/* Save Button */}
          <div className="pt-3">
            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl text-black font-bold text-sm shadow-xl shadow-amber-500/20 hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer flex items-center justify-center gap-2"
              style={{ backgroundColor: settings.accentColor }}
            >
              <Check size={18} strokeWidth={2.5} />
              <span>Save Transaction</span>
            </button>
          </div>

        </form>
      </motion.div>
    </div>
  );
};

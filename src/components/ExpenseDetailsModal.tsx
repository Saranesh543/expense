import React, { useState, useEffect } from 'react';
import { Category, Expense, AppSettings } from '../types';
import { CategoryIcon } from './CategoryIcon';
import { 
  X, 
  Trash2, 
  Edit3, 
  Calendar, 
  CreditCard, 
  Check, 
  Clock, 
  FileText,
  ArrowLeft
} from 'lucide-react';
import { motion } from 'motion/react';

interface Props {
  expense: Expense | null;
  categories: Category[];
  settings: AppSettings;
  onClose: () => void;
  onUpdateExpense: (expense: Expense) => void;
  onDeleteExpense: (id: string) => void;
}

export const ExpenseDetailsModal: React.FC<Props> = ({
  expense,
  categories,
  settings,
  onClose,
  onUpdateExpense,
  onDeleteExpense,
}) => {
  const isLight = settings.theme === 'light';
  const cardClass = isLight ? 'glass-surface-light-elevated' : 'glass-surface-elevated';
  const textPrimary = isLight ? 'text-neutral-900' : 'text-white';
  const textSecondary = isLight ? 'text-neutral-500' : 'text-neutral-400';
  const inputBg = isLight ? 'bg-black/[0.04] border-black/[0.08] text-black placeholder-neutral-400' : 'bg-white/[0.05] border-white/10 text-white placeholder-neutral-500';
  const rowBg = isLight ? 'bg-black/[0.03] border-black/[0.06]' : 'bg-white/[0.04] border-white/[0.06]';

  const [isEditing, setIsEditing] = useState(false);
  const [amount, setAmount] = useState('');
  const [merchant, setMerchant] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<Expense['paymentMethod']>('UPI');
  const [note, setNote] = useState('');
  const [date, setDate] = useState('');

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (expense) {
      setAmount((expense.amount / 100).toString());
      setMerchant(expense.merchant);
      setCategoryId(expense.categoryId);
      setPaymentMethod(expense.paymentMethod);
      setNote(expense.note || '');
      setDate(new Date(expense.transactionDate).toISOString().split('T')[0]);
      setIsEditing(false);
      setShowDeleteConfirm(false);
    }
  }, [expense]);

  if (!expense) return null;

  const currentCategory = categories.find(c => c.id === expense.categoryId);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (isNaN(num) || num <= 0) return;

    onUpdateExpense({
      ...expense,
      amount: Math.round(num * 100),
      merchant: merchant.trim() || currentCategory?.name || 'Expense',
      categoryId,
      paymentMethod,
      note: note.trim() || undefined,
      transactionDate: new Date(date).toISOString(),
    });

    setIsEditing(false);
  };

  const confirmDelete = () => {
    onDeleteExpense(expense.id);
    onClose();
  };

  const formattedDate = new Date(expense.transactionDate).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const paymentOptions: Expense['paymentMethod'][] = ['UPI', 'Credit Card', 'Debit Card', 'Cash', 'Net Banking'];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-md">
      <div className="absolute inset-0" onClick={onClose} />

      <motion.div
        initial={{ y: '100%', opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: '100%', opacity: 0 }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className={`relative z-10 w-full max-w-md ${cardClass} rounded-t-[32px] sm:rounded-[32px] p-6 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto`}
      >
        <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mb-4 sm:hidden" />

        {/* Modal Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            {isEditing ? (
              <button
                onClick={() => setIsEditing(false)}
                className={`flex items-center gap-1 text-xs font-bold cursor-pointer ${textSecondary}`}
              >
                <ArrowLeft size={16} />
                <span>Cancel</span>
              </button>
            ) : (
              <span className={`text-[10px] font-bold uppercase tracking-wider ${textSecondary}`}>Expense Details</span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {!isEditing && !showDeleteConfirm && (
              <>
                <button
                  onClick={() => setIsEditing(true)}
                  className={`p-2 rounded-full hover:bg-white/10 transition-colors cursor-pointer ${textSecondary}`}
                  title="Edit"
                >
                  <Edit3 size={16} />
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="p-2 rounded-full text-neutral-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  title="Delete"
                >
                  <Trash2 size={16} />
                </button>
              </>
            )}
            <button
              onClick={onClose}
              className={`p-2 rounded-full hover:bg-white/10 transition-colors cursor-pointer ${textSecondary}`}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {showDeleteConfirm ? (
          /* Delete Confirmation View */
          <div className="py-4 space-y-5 text-center">
            <div className="w-14 h-14 rounded-3xl bg-rose-500/10 text-rose-400 flex items-center justify-center mx-auto border border-rose-500/20 shadow-lg">
              <Trash2 size={24} />
            </div>

            <div className="space-y-1.5">
              <h4 className={`text-lg font-extrabold ${textPrimary}`}>Delete this transaction?</h4>
              <p className={`text-xs ${textSecondary} max-w-xs mx-auto`}>
                Are you sure you want to remove <span className={`font-bold ${textPrimary}`}>{expense.merchant}</span> for <span className="font-bold" style={{ color: settings.accentColor }}>{settings.currencySymbol}{(expense.amount / 100).toLocaleString('en-IN')}</span>?
              </p>
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className={`flex-1 py-3 rounded-full border text-xs font-bold transition-colors cursor-pointer ${
                  isLight ? 'bg-black/5 border-black/10 text-neutral-700' : 'bg-white/5 border-white/10 text-neutral-300'
                }`}
              >
                Keep Expense
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="flex-1 py-3 rounded-full bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg shadow-rose-600/30 transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Trash2 size={15} />
                <span>Yes, Delete</span>
              </button>
            </div>
          </div>
        ) : isEditing ? (
          /* Edit Form */
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className={`text-[10px] font-bold uppercase tracking-wider block mb-1 ${textSecondary}`}>
                Amount ({settings.currencySymbol})
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className={`w-full px-4 py-2.5 rounded-2xl border text-xl font-black tabular-nums focus:outline-none ${inputBg}`}
              />
            </div>

            <div>
              <label className={`text-[10px] font-bold uppercase tracking-wider block mb-1 ${textSecondary}`}>
                Merchant / Description
              </label>
              <input
                type="text"
                required
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
                className={`w-full px-4 py-2.5 rounded-2xl border text-sm font-medium focus:outline-none ${inputBg}`}
              />
            </div>

            <div>
              <label className={`text-[10px] font-bold uppercase tracking-wider block mb-1 ${textSecondary}`}>
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className={`w-full px-4 py-2.5 rounded-2xl border text-sm font-medium focus:outline-none cursor-pointer ${inputBg}`}
              >
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={`text-[10px] font-bold uppercase tracking-wider block mb-1 ${textSecondary}`}>
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e: any) => setPaymentMethod(e.target.value)}
                  className={`w-full px-4 py-2.5 rounded-2xl border text-sm font-medium focus:outline-none cursor-pointer ${inputBg}`}
                >
                  {paymentOptions.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`text-[10px] font-bold uppercase tracking-wider block mb-1 ${textSecondary}`}>
                  Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={`w-full px-4 py-2.5 rounded-2xl border text-sm font-medium focus:outline-none ${inputBg}`}
                />
              </div>
            </div>

            <div>
              <label className={`text-[10px] font-bold uppercase tracking-wider block mb-1 ${textSecondary}`}>
                Note
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add notes..."
                className={`w-full px-4 py-2.5 rounded-2xl border text-sm font-medium focus:outline-none ${inputBg}`}
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className={`px-4 py-2.5 rounded-full text-xs font-bold cursor-pointer ${textSecondary}`}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-full text-black text-xs font-bold shadow-md transition-all hover:scale-105 cursor-pointer"
                style={{ backgroundColor: settings.accentColor }}
              >
                Save Changes
              </button>
            </div>
          </form>
        ) : (
          /* View Mode */
          <div className="space-y-5">
            
            {/* Amount and Merchant */}
            <div className={`text-center py-4 border-b ${isLight ? 'border-black/5' : 'border-white/10'}`}>
              <div 
                className="w-14 h-14 rounded-3xl mx-auto flex items-center justify-center mb-3 shadow-lg border"
                style={{ 
                  backgroundColor: `${currentCategory?.color || settings.accentColor}20`,
                  borderColor: `${currentCategory?.color || settings.accentColor}40`,
                  color: currentCategory?.color || settings.accentColor
                }}
              >
                <CategoryIcon iconName={currentCategory?.icon || 'Utensils'} size={24} />
              </div>
              <h3 className={`text-xl font-black ${textPrimary}`}>{expense.merchant}</h3>
              <p 
                className="text-3xl font-black tabular-nums mt-1"
                style={{ color: settings.accentColor }}
              >
                - {settings.currencySymbol}{(expense.amount / 100).toLocaleString('en-IN')}
              </p>
              <span className={`inline-block px-3.5 py-1 rounded-full text-xs font-bold mt-2 border ${rowBg} ${textSecondary}`}>
                {currentCategory?.name || 'Category'}
              </span>
            </div>

            {/* Information Rows */}
            <div className="space-y-2.5 text-xs">
              <div className={`flex items-center justify-between p-3.5 rounded-2xl border ${rowBg}`}>
                <div className={`flex items-center gap-2 ${textSecondary}`}>
                  <Calendar size={16} />
                  <span>Date & Time</span>
                </div>
                <span className={`font-semibold ${textPrimary}`}>{formattedDate}</span>
              </div>

              <div className={`flex items-center justify-between p-3.5 rounded-2xl border ${rowBg}`}>
                <div className={`flex items-center gap-2 ${textSecondary}`}>
                  <CreditCard size={16} />
                  <span>Payment Method</span>
                </div>
                <span className={`font-semibold ${textPrimary}`}>{expense.paymentMethod || 'UPI'}</span>
              </div>

              {expense.note && (
                <div className={`p-3.5 rounded-2xl border space-y-1 ${rowBg}`}>
                  <div className={`flex items-center gap-2 ${textSecondary}`}>
                    <FileText size={16} />
                    <span>Note</span>
                  </div>
                  <p className={`text-xs leading-relaxed pl-6 font-medium ${textPrimary}`}>{expense.note}</p>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex items-center gap-2.5">
              <button
                onClick={() => setIsEditing(true)}
                className={`flex-1 py-3 rounded-full border font-bold text-xs transition-all hover:scale-105 cursor-pointer flex items-center justify-center gap-1.5 ${
                  isLight ? 'bg-black/5 border-black/10 text-neutral-800' : 'bg-white/10 border-white/15 text-white'
                }`}
              >
                <Edit3 size={14} />
                <span>Edit Transaction</span>
              </button>
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="py-3 px-4 rounded-full bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-bold text-xs border border-rose-500/20 transition-colors cursor-pointer flex items-center justify-center gap-1"
                title="Delete"
              >
                <Trash2 size={16} />
                <span className="hidden sm:inline text-xs">Delete</span>
              </button>
            </div>

          </div>
        )}

      </motion.div>
    </div>
  );
};

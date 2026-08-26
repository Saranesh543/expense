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
        className="relative z-10 w-full max-w-md bg-[#161616] border-t sm:border border-white/[0.1] rounded-t-3xl sm:rounded-3xl p-6 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="w-10 h-1 bg-neutral-700 rounded-full mx-auto mb-4 sm:hidden" />

        {/* Modal Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            {isEditing ? (
              <button
                onClick={() => setIsEditing(false)}
                className="text-neutral-400 hover:text-white flex items-center gap-1 text-xs cursor-pointer"
              >
                <ArrowLeft size={16} />
                <span>Cancel</span>
              </button>
            ) : (
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">Expense Details</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!isEditing && !showDeleteConfirm && (
              <>
                <button
                  onClick={() => setIsEditing(true)}
                  className="p-2 rounded-full text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
                  title="Edit"
                >
                  <Edit3 size={16} />
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="p-2 rounded-full text-neutral-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  title="Delete"
                >
                  <Trash2 size={16} />
                </button>
              </>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-full text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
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
              <h4 className="text-lg font-bold text-white">Delete this transaction?</h4>
              <p className="text-xs text-neutral-400 max-w-xs mx-auto">
                Are you sure you want to remove <span className="text-white font-semibold">{expense.merchant}</span> for <span className="text-amber-400 font-semibold">{settings.currencySymbol}{(expense.amount / 100).toLocaleString('en-IN')}</span>? This action cannot be undone.
              </p>
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 py-3 rounded-2xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-semibold text-xs transition-colors cursor-pointer"
              >
                Keep Expense
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="flex-1 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg shadow-rose-600/30 transition-all cursor-pointer flex items-center justify-center gap-1.5"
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
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                Amount ({settings.currencySymbol})
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111] border border-white/[0.08] text-white text-xl font-bold tabular-nums focus:outline-none focus:border-amber-400/50"
              />
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                Merchant / Description
              </label>
              <input
                type="text"
                required
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111] border border-white/[0.08] text-white text-sm focus:outline-none focus:border-amber-400/50"
              />
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111] border border-white/[0.08] text-white text-sm focus:outline-none focus:border-amber-400/50 cursor-pointer"
              >
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e: any) => setPaymentMethod(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#111] border border-white/[0.08] text-white text-sm focus:outline-none focus:border-amber-400/50 cursor-pointer"
                >
                  {paymentOptions.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                  Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#111] border border-white/[0.08] text-white text-sm focus:outline-none focus:border-amber-400/50"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                Note
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add notes..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111] border border-white/[0.08] text-white text-sm focus:outline-none focus:border-amber-400/50"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-4 py-2.5 rounded-xl text-neutral-400 hover:text-white text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl text-black text-xs font-bold shadow-md hover:brightness-110 cursor-pointer"
                style={{ backgroundColor: settings.accentColor }}
              >
                Save Changes
              </button>
            </div>
          </form>
        ) : (
          /* View Mode */
          <div className="space-y-6">
            
            {/* Amount and Merchant */}
            <div className="text-center py-3 border-b border-white/[0.08]">
              <div 
                className="w-14 h-14 rounded-3xl mx-auto flex items-center justify-center mb-3 shadow-lg"
                style={{ 
                  backgroundColor: `${currentCategory?.color || '#FFC107'}20`,
                  color: currentCategory?.color || '#FFC107'
                }}
              >
                <CategoryIcon iconName={currentCategory?.icon || 'Utensils'} size={26} />
              </div>
              <h3 className="text-xl font-bold text-white">{expense.merchant}</h3>
              <p className="text-3xl font-extrabold text-amber-400 tabular-nums mt-1">
                - {settings.currencySymbol}{(expense.amount / 100).toLocaleString('en-IN')}
              </p>
              <span className="inline-block px-3 py-1 rounded-full bg-neutral-800 text-neutral-300 text-xs font-semibold mt-2">
                {currentCategory?.name || 'Category'}
              </span>
            </div>

            {/* Information Rows */}
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between p-3 rounded-2xl bg-[#111] border border-white/[0.05]">
                <div className="flex items-center gap-2 text-neutral-400">
                  <Calendar size={16} />
                  <span>Date & Time</span>
                </div>
                <span className="text-white font-medium">{formattedDate}</span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-[#111] border border-white/[0.05]">
                <div className="flex items-center gap-2 text-neutral-400">
                  <CreditCard size={16} />
                  <span>Payment Method</span>
                </div>
                <span className="text-white font-medium">{expense.paymentMethod || 'UPI'}</span>
              </div>

              {expense.note && (
                <div className="p-3 rounded-2xl bg-[#111] border border-white/[0.05] space-y-1">
                  <div className="flex items-center gap-2 text-neutral-400">
                    <FileText size={16} />
                    <span>Note</span>
                  </div>
                  <p className="text-neutral-200 text-xs leading-relaxed pl-6">{expense.note}</p>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex items-center gap-2.5">
              <button
                onClick={() => setIsEditing(true)}
                className="flex-1 py-3 rounded-2xl bg-neutral-800 hover:bg-neutral-700 text-white font-semibold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Edit3 size={14} />
                <span>Edit Transaction</span>
              </button>
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="py-3 px-4 rounded-2xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-semibold text-xs border border-rose-500/20 transition-colors cursor-pointer flex items-center justify-center gap-1"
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

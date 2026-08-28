import React, { useState, useMemo } from 'react';
import { Category, RecurringExpense, AppSettings } from '../types';
import { CategoryIcon } from './CategoryIcon';
import { 
  Repeat, 
  Plus, 
  Calendar, 
  CheckCircle2, 
  AlertCircle, 
  PauseCircle, 
  PlayCircle,
  Trash2,
  X,
  CreditCard
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Props {
  recurring: RecurringExpense[];
  categories: Category[];
  settings: AppSettings;
  onAddRecurring: (item: Omit<RecurringExpense, 'id' | 'createdAt'>) => void;
  onToggleActive: (id: string) => void;
  onDeleteRecurring: (id: string) => void;
}

export const RecurringView: React.FC<Props> = ({
  recurring,
  categories,
  settings,
  onAddRecurring,
  onToggleActive,
  onDeleteRecurring,
}) => {
  const isLight = settings.theme === 'light';
  const cardClass = isLight ? 'glass-surface-light' : 'glass-surface';
  const textPrimary = isLight ? 'text-neutral-900' : 'text-white';
  const textSecondary = isLight ? 'text-neutral-500' : 'text-neutral-400';
  const iconBadgeBg = isLight ? 'bg-black/[0.04] border-black/[0.08] text-neutral-700' : 'bg-white/[0.06] border-white/10 text-neutral-300';
  const inputBg = isLight ? 'bg-black/[0.04] border-black/[0.08] text-black placeholder-neutral-400' : 'bg-white/[0.05] border-white/10 text-white placeholder-neutral-500';

  const [showAddModal, setShowAddModal] = useState(false);
  const [merchant, setMerchant] = useState('');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || 'cat_subscriptions');
  const [frequency, setFrequency] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');
  const [note, setNote] = useState('');
  const [billingDate, setBillingDate] = useState(new Date().toISOString().split('T')[0]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    categories.forEach(c => map.set(c.id, c));
    return map;
  }, [categories]);

  // Monthly committed calculation
  const totalMonthlyCommitted = useMemo(() => {
    return recurring
      .filter(r => r.isActive)
      .reduce((sum, r) => {
        let monthlyEquiv = r.amount / 100;
        if (r.frequency === 'daily') monthlyEquiv *= 30;
        if (r.frequency === 'weekly') monthlyEquiv *= 4.33;
        if (r.frequency === 'yearly') monthlyEquiv /= 12;
        return sum + monthlyEquiv;
      }, 0);
  }, [recurring]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!merchant || !amount || isNaN(Number(amount))) return;

    onAddRecurring({
      amount: Math.round(Number(amount) * 100),
      currency: settings.currency,
      categoryId,
      merchant,
      note,
      frequency,
      startDate: new Date(billingDate).toISOString(),
      nextOccurrence: new Date(billingDate).toISOString(),
      isActive: true,
    });

    setMerchant('');
    setAmount('');
    setNote('');
    setShowAddModal(false);
  };

  return (
    <div className="w-full max-w-xl mx-auto px-4 sm:px-6 py-5 pb-28 space-y-5">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${textPrimary}`}>
            Subscriptions
          </h1>
          <p className={`text-xs mt-1 font-medium ${textSecondary}`}>
            Fixed commitments & recurring billing
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-full text-black font-bold text-xs tracking-wide shadow-md transition-all hover:scale-105 active:scale-95 cursor-pointer self-start sm:self-auto"
          style={{ 
            backgroundColor: settings.accentColor,
            boxShadow: `0 6px 18px -2px ${settings.accentColor}50`
          }}
        >
          <Plus size={16} strokeWidth={2.6} />
          <span>New Subscription</span>
        </button>
      </div>

      {/* Monthly Committed Spend Hero Glass Card */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className={`rounded-[28px] p-6 sm:p-7 ${cardClass} relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4`}
      >
        <div className="space-y-1 z-10">
          <span className={`text-[10px] font-bold uppercase tracking-widest ${textSecondary}`}>
            TOTAL MONTHLY COMMITMENT
          </span>
          <div className="flex items-baseline gap-1">
            <span 
              className="text-2xl font-black"
              style={{ color: settings.accentColor }}
            >
              {settings.currencySymbol}
            </span>
            <span className={`text-4xl font-black tabular-nums ${textPrimary}`}>
              {Math.round(totalMonthlyCommitted).toLocaleString('en-IN')}
            </span>
            <span className={`text-xs font-semibold ml-1 ${textSecondary}`}>/ month</span>
          </div>
          <p className={`text-xs font-medium ${textSecondary}`}>
            {recurring.filter(r => r.isActive).length} active recurring plans
          </p>
        </div>

        <div className={`p-4 rounded-2xl border space-y-1 max-w-xs z-10 ${iconBadgeBg}`}>
          <div className="flex items-center gap-2 text-xs font-bold">
            <Repeat size={14} style={{ color: settings.accentColor }} />
            <span>Auto-Renewing Bills</span>
          </div>
          <p className={`text-[11px] leading-relaxed ${textSecondary}`}>
            Subscriptions are factored into your projected monthly cashflow calculations automatically.
          </p>
        </div>
      </motion.div>

      {/* Recurring Items List */}
      <div className="space-y-3">
        <h3 className={`text-base font-bold px-1 ${textPrimary}`}>Tracked Services</h3>

        {recurring.length === 0 ? (
          <div className={`rounded-[28px] p-12 ${cardClass} text-center space-y-3`}>
            <div className="w-12 h-12 rounded-2xl bg-white/[0.06] text-neutral-400 border border-white/10 flex items-center justify-center mx-auto">
              <Repeat size={24} />
            </div>
            <p className={`text-base font-bold ${textPrimary}`}>No subscriptions tracked yet</p>
            <p className={`text-xs ${textSecondary} max-w-xs mx-auto`}>
              Add services like Netflix, Spotify, Broadband, Rent, or Gym memberships.
            </p>
            <button
              onClick={() => setShowAddModal(true)}
              className="text-xs font-bold hover:underline cursor-pointer pt-1"
              style={{ color: settings.accentColor }}
            >
              + Add your first subscription
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {recurring.map((item) => {
              const cat = categoryMap.get(item.categoryId);
              const nextDate = new Date(item.nextOccurrence);
              const formattedNext = nextDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className={`rounded-[24px] p-5 ${cardClass} transition-all space-y-3 ${
                    !item.isActive && 'opacity-60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0"
                        style={{ 
                          backgroundColor: `${cat?.color || settings.accentColor}18`,
                          borderColor: `${cat?.color || settings.accentColor}30`,
                          color: cat?.color || settings.accentColor
                        }}
                      >
                        <CategoryIcon iconName={cat?.icon || 'Repeat'} size={18} />
                      </div>
                      <div>
                        <h4 className={`text-sm font-extrabold ${textPrimary}`}>{item.merchant}</h4>
                        <p className={`text-xs capitalize flex items-center gap-1.5 mt-0.5 ${textSecondary}`}>
                          <span>{item.frequency}</span>
                          <span>•</span>
                          <span>Next: {formattedNext}</span>
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className={`text-sm font-black tabular-nums ${textPrimary}`}>
                        {settings.currencySymbol}{(item.amount / 100).toLocaleString('en-IN')}
                      </p>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block mt-1 ${
                        item.isActive
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-neutral-800 text-neutral-400'
                      }`}>
                        {item.isActive ? 'Active' : 'Paused'}
                      </span>
                    </div>
                  </div>

                  {item.note && (
                    <p className={`text-xs pt-2 border-t ${isLight ? 'border-black/5' : 'border-white/5'} ${textSecondary}`}>
                      {item.note}
                    </p>
                  )}

                  {/* Actions */}
                  <div className={`flex items-center justify-between pt-2 border-t ${isLight ? 'border-black/5' : 'border-white/5'} text-xs font-semibold`}>
                    <button
                      onClick={() => onToggleActive(item.id)}
                      className={`flex items-center gap-1.5 cursor-pointer transition-colors ${
                        item.isActive ? textSecondary : 'text-emerald-400'
                      }`}
                    >
                      {item.isActive ? (
                        <>
                          <PauseCircle size={15} />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <PlayCircle size={15} />
                          <span>Resume</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => onDeleteRecurring(item.id)}
                      className="text-neutral-500 hover:text-rose-400 flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Trash2 size={14} />
                      <span>Remove</span>
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Subscription Modal (Translucent Floating Glass) */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className={`w-full max-w-md ${isLight ? 'glass-surface-light-elevated text-black' : 'glass-surface-elevated text-white'} rounded-[28px] p-6 shadow-2xl space-y-4`}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold">Add Recurring Subscription</h3>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="p-1 rounded-full text-neutral-400 hover:text-white cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-4">
                <div>
                  <label className={`text-[10px] font-bold uppercase tracking-wider block mb-1 ${textSecondary}`}>
                    Service / Merchant Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Netflix, Spotify, Rent"
                    value={merchant}
                    onChange={(e) => setMerchant(e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-2xl border text-sm font-medium focus:outline-none ${inputBg}`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={`text-[10px] font-bold uppercase tracking-wider block mb-1 ${textSecondary}`}>
                      Amount ({settings.currencySymbol})
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      placeholder="0.00"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className={`w-full px-4 py-2.5 rounded-2xl border text-sm font-bold tabular-nums focus:outline-none ${inputBg}`}
                    />
                  </div>

                  <div>
                    <label className={`text-[10px] font-bold uppercase tracking-wider block mb-1 ${textSecondary}`}>
                      Frequency
                    </label>
                    <select
                      value={frequency}
                      onChange={(e: any) => setFrequency(e.target.value)}
                      className={`w-full px-4 py-2.5 rounded-2xl border text-sm font-medium focus:outline-none cursor-pointer ${inputBg}`}
                    >
                      <option value="monthly">Monthly</option>
                      <option value="yearly">Yearly</option>
                      <option value="weekly">Weekly</option>
                      <option value="daily">Daily</option>
                    </select>
                  </div>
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

                <div>
                  <label className={`text-[10px] font-bold uppercase tracking-wider block mb-1 ${textSecondary}`}>
                    First Billing Date
                  </label>
                  <input
                    type="date"
                    value={billingDate}
                    onChange={(e) => setBillingDate(e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-2xl border text-sm font-medium focus:outline-none ${inputBg}`}
                  />
                </div>

                <div>
                  <label className={`text-[10px] font-bold uppercase tracking-wider block mb-1 ${textSecondary}`}>
                    Note (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Plan tier, account details, etc."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-2xl border text-sm font-medium focus:outline-none ${inputBg}`}
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className={`px-4 py-2.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${textSecondary}`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-full text-black text-xs font-bold shadow-md transition-all hover:scale-105 cursor-pointer"
                    style={{ backgroundColor: settings.accentColor }}
                  >
                    Save Subscription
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

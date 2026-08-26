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
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 pb-24 sm:pb-12 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">Subscriptions & Recurring</h1>
          <p className="text-xs text-neutral-400 mt-1">
            Track fixed monthly commitments and upcoming billing dates
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-full text-black font-semibold text-xs shadow-md hover:brightness-110 active:scale-95 transition-all cursor-pointer self-start sm:self-auto"
          style={{ backgroundColor: settings.accentColor }}
        >
          <Plus size={16} strokeWidth={2.5} />
          <span>New Subscription</span>
        </button>
      </div>

      {/* Monthly Committed Spend Hero */}
      <div className="rounded-3xl p-6 bg-gradient-to-b from-[#181818] to-[#121212] border border-white/[0.08] shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-xs font-semibold uppercase tracking-widest text-neutral-400">Total Monthly Commitments</span>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-bold text-amber-400">{settings.currencySymbol}</span>
            <span className="text-4xl font-extrabold text-white tabular-nums">
              {Math.round(totalMonthlyCommitted).toLocaleString('en-IN')}
            </span>
            <span className="text-xs text-neutral-500 font-medium ml-1">/ month</span>
          </div>
          <p className="text-xs text-neutral-400">
            {recurring.filter(r => r.isActive).length} active recurring plans
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-neutral-900/80 border border-white/5 space-y-1 max-w-xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-neutral-300">
            <Repeat size={14} className="text-amber-400" />
            <span>Auto-Renewing Bills</span>
          </div>
          <p className="text-[11px] text-neutral-400 leading-relaxed">
            Subscriptions are factored into your projected monthly cashflow calculations automatically.
          </p>
        </div>
      </div>

      {/* Recurring Items List */}
      <div className="space-y-3">
        <h3 className="text-base font-semibold text-white px-1">Active & Paused Services</h3>

        {recurring.length === 0 ? (
          <div className="rounded-3xl p-12 bg-[#141414] border border-white/[0.06] text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-neutral-800 text-neutral-400 flex items-center justify-center mx-auto">
              <Repeat size={24} />
            </div>
            <p className="text-sm font-semibold text-white">No subscriptions tracked yet</p>
            <p className="text-xs text-neutral-400 max-w-xs mx-auto">
              Add services like Netflix, Spotify, Broadband, Rent, or Gym memberships.
            </p>
            <button
              onClick={() => setShowAddModal(true)}
              className="text-xs font-semibold text-amber-400 hover:underline cursor-pointer pt-1"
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
                <div
                  key={item.id}
                  className={`rounded-2xl p-4 border transition-all ${
                    item.isActive
                      ? 'bg-[#141414] border-white/[0.08] hover:border-white/20'
                      : 'bg-[#111111] border-white/[0.04] opacity-60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
                        style={{ 
                          backgroundColor: `${cat?.color || '#FFC107'}18`,
                          color: cat?.color || '#FFC107'
                        }}
                      >
                        <CategoryIcon iconName={cat?.icon || 'Repeat'} size={18} />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white">{item.merchant}</h4>
                        <p className="text-xs text-neutral-400 capitalize flex items-center gap-1.5 mt-0.5">
                          <span>{item.frequency}</span>
                          <span>•</span>
                          <span>Next: {formattedNext}</span>
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-sm font-bold text-white tabular-nums">
                        {settings.currencySymbol}{(item.amount / 100).toLocaleString('en-IN')}
                      </p>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full inline-block mt-1 ${
                        item.isActive
                          ? 'bg-emerald-500/10 text-emerald-400'
                          : 'bg-neutral-800 text-neutral-400'
                      }`}>
                        {item.isActive ? 'Active' : 'Paused'}
                      </span>
                    </div>
                  </div>

                  {item.note && (
                    <p className="text-xs text-neutral-400 mt-2.5 pt-2 border-t border-white/[0.04]">
                      {item.note}
                    </p>
                  )}

                  {/* Actions */}
                  <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-white/[0.04] text-xs">
                    <button
                      onClick={() => onToggleActive(item.id)}
                      className="text-neutral-400 hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      {item.isActive ? (
                        <>
                          <PauseCircle size={14} />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <PlayCircle size={14} className="text-emerald-400" />
                          <span className="text-emerald-400 font-semibold">Resume</span>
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
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Subscription Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-md bg-[#161616] border border-white/[0.1] rounded-3xl p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white">Add Recurring Subscription</h3>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="p-1 rounded-full text-neutral-400 hover:text-white cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-1">
                    Service / Merchant Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Netflix, Spotify, Rent"
                    value={merchant}
                    onChange={(e) => setMerchant(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#111] border border-white/[0.08] text-white text-sm focus:outline-none focus:border-amber-400/50"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-1">
                      Amount ({settings.currencySymbol})
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      placeholder="0.00"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#111] border border-white/[0.08] text-white text-sm tabular-nums focus:outline-none focus:border-amber-400/50"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-1">
                      Frequency
                    </label>
                    <select
                      value={frequency}
                      onChange={(e: any) => setFrequency(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#111] border border-white/[0.08] text-white text-sm focus:outline-none focus:border-amber-400/50 cursor-pointer"
                    >
                      <option value="monthly">Monthly</option>
                      <option value="yearly">Yearly</option>
                      <option value="weekly">Weekly</option>
                      <option value="daily">Daily</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-1">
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

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-1">
                    First Billing Date
                  </label>
                  <input
                    type="date"
                    value={billingDate}
                    onChange={(e) => setBillingDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#111] border border-white/[0.08] text-white text-sm focus:outline-none focus:border-amber-400/50"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-1">
                    Note (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Plan tier, account details, etc."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#111] border border-white/[0.08] text-white text-sm focus:outline-none focus:border-amber-400/50"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2.5 rounded-xl text-neutral-400 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl text-black text-xs font-bold shadow-md hover:brightness-110 transition-all cursor-pointer"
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

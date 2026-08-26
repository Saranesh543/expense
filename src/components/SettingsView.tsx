import React, { useState } from 'react';
import { Category, AppSettings } from '../types';
import { CategoryIcon, AVAILABLE_ICONS } from './CategoryIcon';
import { 
  Sliders, 
  Wallet, 
  Palette, 
  Grid, 
  Bell, 
  Download, 
  Upload, 
  RefreshCw, 
  Plus, 
  Trash2, 
  Check, 
  X,
  User,
  ShieldCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Props {
  settings: AppSettings;
  categories: Category[];
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onAddCategory: (cat: Omit<Category, 'id' | 'createdAt'>) => void;
  onDeleteCategory: (id: string) => void;
  onExportCSV: () => void;
  onExportJSON: () => void;
  onImportJSON: (jsonStr: string) => void;
  onResetData: () => void;
}

const ACCENT_COLORS = [
  { name: 'Amber Gold', hex: '#FFC107' },
  { name: 'Emerald', hex: '#10B981' },
  { name: 'Electric Indigo', hex: '#6366F1' },
  { name: 'Rose Red', hex: '#F43F5E' },
  { name: 'Cyan Sky', hex: '#0EA5E9' },
  { name: 'Amethyst Purple', hex: '#A855F7' },
];

const CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
  { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar' },
  { code: 'AUD', symbol: 'AU$', name: 'Australian Dollar' },
];

export const SettingsView: React.FC<Props> = ({
  settings,
  categories,
  onUpdateSettings,
  onAddCategory,
  onDeleteCategory,
  onExportCSV,
  onExportJSON,
  onImportJSON,
  onResetData,
}) => {
  const [budgetInput, setBudgetInput] = useState(settings.monthlyBudget.toString());
  const [userNameInput, setUserNameInput] = useState(settings.userName || 'Saran');
  const [reminderTimeInput, setReminderTimeInput] = useState(settings.dailyReminderTime || '20:00');
  
  // Custom category modal state
  const [showCatModal, setShowCatModal] = useState(false);
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState('Utensils');
  const [catColor, setCatColor] = useState('#FFC107');
  const [catBudget, setCatBudget] = useState('3000');

  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const triggerSavedToast = () => {
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  const handleSaveBudget = () => {
    const num = Number(budgetInput);
    if (!isNaN(num) && num > 0) {
      onUpdateSettings({ monthlyBudget: num, userName: userNameInput, dailyReminderTime: reminderTimeInput });
      triggerSavedToast();
    }
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;

    onAddCategory({
      name: catName.trim(),
      icon: catIcon,
      color: catColor,
      isSystem: false,
      budgetLimit: Number(catBudget) || undefined,
    });

    setCatName('');
    setShowCatModal(false);
    triggerSavedToast();
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        onImportJSON(content);
        triggerSavedToast();
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 pb-24 sm:pb-12 space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">Settings & Preferences</h1>
          <p className="text-xs text-neutral-400 mt-1">
            Personalize your financial workspace, categories, and backups
          </p>
        </div>

        {savedToast && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-semibold border border-emerald-500/30 animate-fade-in">
            <Check size={14} />
            <span>Settings Saved</span>
          </div>
        )}
      </div>

      {/* Section 1: User & Monthly Budget */}
      <div className="rounded-3xl p-6 bg-[#141414] border border-white/[0.07] space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
            <Wallet size={18} />
          </div>
          <h3 className="text-base font-semibold text-white">Monthly Target & Profile</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-1.5">
              Display Name
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-500">
                <User size={16} />
              </div>
              <input
                type="text"
                value={userNameInput}
                onChange={(e) => setUserNameInput(e.target.value)}
                onBlur={handleSaveBudget}
                placeholder="e.g. Saran"
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-[#181818] border border-white/[0.08] text-white text-sm focus:outline-none focus:border-amber-400/50"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-1.5">
              Monthly Spending Budget ({settings.currencySymbol})
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                onBlur={handleSaveBudget}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#181818] border border-white/[0.08] text-white text-sm tabular-nums focus:outline-none focus:border-amber-400/50"
              />
              <button
                onClick={handleSaveBudget}
                className="px-4 py-2.5 rounded-xl text-black font-bold text-xs shrink-0 cursor-pointer shadow-sm hover:brightness-110"
                style={{ backgroundColor: settings.accentColor }}
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Currency & Appearance */}
      <div className="rounded-3xl p-6 bg-[#141414] border border-white/[0.07] space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
            <Palette size={18} />
          </div>
          <h3 className="text-base font-semibold text-white">Currency & Color Scheme</h3>
        </div>

        {/* Currency selection */}
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-2">
            Base Currency
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {CURRENCIES.map(curr => {
              const isSelected = settings.currency === curr.code;
              return (
                <button
                  key={curr.code}
                  onClick={() => onUpdateSettings({ currency: curr.code, currencySymbol: curr.symbol })}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-amber-400/10 border-amber-400 text-white'
                      : 'bg-[#181818] border-white/[0.06] text-neutral-400 hover:text-white hover:border-white/20'
                  }`}
                >
                  <span className="text-lg font-bold text-amber-400 block tabular-nums">{curr.symbol}</span>
                  <span className="text-xs font-bold block mt-0.5">{curr.code}</span>
                  <span className="text-[10px] text-neutral-500 block truncate">{curr.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Accent Color Selection */}
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-2">
            Theme Accent
          </label>
          <div className="flex flex-wrap gap-3">
            {ACCENT_COLORS.map(c => {
              const isSelected = settings.accentColor === c.hex;
              return (
                <button
                  key={c.hex}
                  onClick={() => onUpdateSettings({ accentColor: c.hex })}
                  className={`flex items-center gap-2 px-3 py-2 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-white/10 border-white/40 text-white'
                      : 'bg-[#181818] border-white/[0.06] text-neutral-400 hover:text-white'
                  }`}
                >
                  <span 
                    className="w-4 h-4 rounded-full shrink-0 shadow-sm"
                    style={{ backgroundColor: c.hex }}
                  />
                  <span className="text-xs font-medium">{c.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Section 3: Categories Management */}
      <div className="rounded-3xl p-6 bg-[#141414] border border-white/[0.07] space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
              <Grid size={18} />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">Manage Categories</h3>
              <p className="text-xs text-neutral-400">Custom labels and icons for organizing spend</p>
            </div>
          </div>

          <button
            onClick={() => setShowCatModal(true)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold border border-white/5 cursor-pointer transition-colors"
          >
            <Plus size={14} />
            <span>Add Category</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="p-3 rounded-2xl bg-[#181818] border border-white/[0.06] flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div 
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{ 
                    backgroundColor: `${cat.color}18`,
                    color: cat.color
                  }}
                >
                  <CategoryIcon iconName={cat.icon} size={16} />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">{cat.name}</p>
                  <p className="text-[11px] text-neutral-400">
                    {cat.isSystem ? 'System Category' : 'Custom Category'}
                    {cat.budgetLimit && ` • Limit: ${settings.currencySymbol}${cat.budgetLimit.toLocaleString('en-IN')}`}
                  </p>
                </div>
              </div>

              {!cat.isSystem && (
                <button
                  onClick={() => onDeleteCategory(cat.id)}
                  title="Delete category"
                  className="p-2 rounded-xl text-neutral-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Section 4: Data Management & Backup */}
      <div className="rounded-3xl p-6 bg-[#141414] border border-white/[0.07] space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
            <ShieldCheck size={18} />
          </div>
          <div>
            <h3 className="text-base font-semibold text-white">Data Management & Backup</h3>
            <p className="text-xs text-neutral-400">Export, import, or reset local offline storage</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          
          <button
            onClick={onExportCSV}
            className="p-3.5 rounded-2xl bg-[#181818] border border-white/[0.06] hover:border-white/20 text-left space-y-1 group cursor-pointer transition-colors"
          >
            <div className="flex items-center justify-between text-neutral-300 group-hover:text-amber-400">
              <span className="text-xs font-bold">Export to CSV</span>
              <Download size={16} />
            </div>
            <p className="text-[11px] text-neutral-500">Download formatted spreadsheet log</p>
          </button>

          <button
            onClick={onExportJSON}
            className="p-3.5 rounded-2xl bg-[#181818] border border-white/[0.06] hover:border-white/20 text-left space-y-1 group cursor-pointer transition-colors"
          >
            <div className="flex items-center justify-between text-neutral-300 group-hover:text-amber-400">
              <span className="text-xs font-bold">Backup JSON</span>
              <Download size={16} />
            </div>
            <p className="text-[11px] text-neutral-500">Full schema and transaction snapshot</p>
          </button>

          <label className="p-3.5 rounded-2xl bg-[#181818] border border-white/[0.06] hover:border-white/20 text-left space-y-1 group cursor-pointer transition-colors block">
            <div className="flex items-center justify-between text-neutral-300 group-hover:text-amber-400">
              <span className="text-xs font-bold">Restore Backup</span>
              <Upload size={16} />
            </div>
            <p className="text-[11px] text-neutral-500">Upload and restore JSON file</p>
            <input type="file" accept=".json" onChange={handleFileImport} className="hidden" />
          </label>

        </div>

        <div className="pt-3 border-t border-white/[0.04]">
          {showResetConfirm ? (
            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs text-rose-300 font-medium">
                Are you sure? This will wipe all recorded transactions and reset categories.
              </span>
              <div className="flex items-center gap-2 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(false)}
                  className="px-3 py-1.5 rounded-xl bg-neutral-800 text-neutral-300 text-xs font-semibold hover:bg-neutral-700 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowResetConfirm(false);
                    onResetData();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-md transition-colors cursor-pointer"
                >
                  Yes, Wipe All Data
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <span className="text-xs text-neutral-400">Wipe all app data and reset to fresh state:</span>
              <button
                type="button"
                onClick={() => setShowResetConfirm(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-semibold border border-rose-500/20 transition-colors cursor-pointer"
              >
                <RefreshCw size={13} />
                <span>Clear All Data</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Custom Category Modal */}
      <AnimatePresence>
        {showCatModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-md bg-[#161616] border border-white/[0.1] rounded-3xl p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white">Create Custom Category</h3>
                <button
                  onClick={() => setShowCatModal(false)}
                  className="p-1 rounded-full text-neutral-400 hover:text-white cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleCreateCategory} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-1">
                    Category Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Pet Care, Books, Investments"
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#111] border border-white/[0.08] text-white text-sm focus:outline-none focus:border-amber-400/50"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-1.5">
                    Select Icon
                  </label>
                  <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-2 rounded-xl bg-[#111] border border-white/[0.06]">
                    {AVAILABLE_ICONS.map(ic => {
                      const isSelected = catIcon === ic;
                      return (
                        <button
                          key={ic}
                          type="button"
                          onClick={() => setCatIcon(ic)}
                          className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-amber-400 text-black border-amber-400'
                              : 'bg-neutral-800 text-neutral-300 border-white/5 hover:border-white/20'
                          }`}
                        >
                          <CategoryIcon iconName={ic} size={18} />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-1.5">
                    Select Color Tag
                  </label>
                  <div className="flex items-center gap-3">
                    {['#FFC107', '#F0A83A', '#D94B4B', '#9C27B0', '#E91E63', '#4CAF50', '#00BCD4', '#6366F1'].map(color => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setCatColor(color)}
                        className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                          catColor === color ? 'scale-125 ring-2 ring-white ring-offset-2 ring-offset-black' : 'hover:scale-110'
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowCatModal(false)}
                    className="px-4 py-2.5 rounded-xl text-neutral-400 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl text-black text-xs font-bold shadow-md hover:brightness-110 transition-all cursor-pointer"
                    style={{ backgroundColor: settings.accentColor }}
                  >
                    Create Category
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

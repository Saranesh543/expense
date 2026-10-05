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
  ShieldCheck,
  Sun,
  Moon,
  FileSpreadsheet,
  ExternalLink,
  ArrowLeft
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
  onNavigateToSheets?: () => void;
  onBack?: () => void;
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
  onNavigateToSheets,
  onBack,
}) => {
  const isLight = settings.theme === 'light';
  const cardClass = isLight ? 'glass-surface-light' : 'glass-surface';
  const textPrimary = isLight ? 'text-neutral-900' : 'text-white';
  const textSecondary = isLight ? 'text-neutral-500' : 'text-neutral-400';
  const inputBg = isLight ? 'bg-black/[0.04] border-black/[0.08] text-black placeholder-neutral-400' : 'bg-white/[0.05] border-white/10 text-white placeholder-neutral-500';
  const iconBadgeBg = isLight ? 'bg-black/[0.04] border-black/[0.08] text-neutral-700' : 'bg-white/[0.06] border-white/10 text-neutral-300';

  const [budgetInput, setBudgetInput] = useState(settings.monthlyBudget.toString());
  const [userNameInput, setUserNameInput] = useState(settings.userName || 'Expense Tracker');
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
    if (!isNaN(num) && num >= 0) {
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
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-8 py-5 sm:py-6 pb-36 space-y-6">
      
      {/* Header with back navigation for mobile & desktop */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              onClick={onBack}
              className={`p-2.5 rounded-2xl border transition-all cursor-pointer ${
                isLight 
                  ? 'bg-black/[0.04] border-black/[0.08] text-neutral-700 hover:bg-black/[0.08]' 
                  : 'bg-white/[0.06] border-white/10 text-neutral-300 hover:bg-white/[0.12]'
              }`}
              title="Back to Dashboard"
              aria-label="Back to Dashboard"
            >
              <ArrowLeft size={18} />
            </button>
          )}
          <div>
            <h1 className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${textPrimary}`}>
              Settings
            </h1>
            <p className={`text-xs mt-0.5 font-medium ${textSecondary}`}>
              Personalize your workspace, budget & aesthetics
            </p>
          </div>
        </div>

        {savedToast && (
          <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold border border-emerald-500/30 shrink-0">
            <Check size={14} />
            <span>Saved</span>
          </div>
        )}
      </div>

      {/* Section 1: User & Monthly Budget */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`rounded-[28px] p-6 ${cardClass} space-y-4`}
      >
        <div className="flex items-center gap-2.5">
          <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center ${iconBadgeBg}`} style={{ color: settings.accentColor }}>
            <Wallet size={18} strokeWidth={2.4} />
          </div>
          <div>
            <h3 className={`text-base font-bold ${textPrimary}`}>Budget & Profile</h3>
            <p className={`text-xs ${textSecondary}`}>Customize your monthly spending cap and name</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div>
            <label className={`text-[10px] font-bold uppercase tracking-wider block mb-1.5 ${textSecondary}`}>
              Display Name
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-500">
                <User size={16} />
              </div>
              <input
                type="text"
                value={userNameInput}
                onChange={(e) => setUserNameInput(e.target.value)}
                onBlur={handleSaveBudget}
                placeholder="e.g. Saran"
                className={`w-full pl-10 pr-3.5 py-2.5 rounded-2xl border text-sm font-medium focus:outline-none ${inputBg}`}
              />
            </div>
          </div>

          <div>
            <label className={`text-[10px] font-bold uppercase tracking-wider block mb-1.5 ${textSecondary}`}>
              Monthly Budget ({settings.currencySymbol})
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                onBlur={handleSaveBudget}
                className={`w-full px-4 py-2.5 rounded-2xl border text-sm font-bold tabular-nums focus:outline-none ${inputBg}`}
              />
              <button
                onClick={handleSaveBudget}
                className="px-4 py-2.5 rounded-2xl text-black font-extrabold text-xs shrink-0 cursor-pointer shadow-md transition-transform hover:scale-105 active:scale-95"
                style={{ backgroundColor: settings.accentColor }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Section 2: Theme, Currency & Appearance */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className={`rounded-[28px] p-6 ${cardClass} space-y-5`}
      >
        <div className="flex items-center gap-2.5">
          <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center ${iconBadgeBg}`} style={{ color: settings.accentColor }}>
            <Palette size={18} strokeWidth={2.4} />
          </div>
          <div>
            <h3 className={`text-base font-bold ${textPrimary}`}>Theme & Aesthetics</h3>
            <p className={`text-xs ${textSecondary}`}>Select visual modes and primary accent color</p>
          </div>
        </div>

        {/* Light / Dark Mode Toggle */}
        <div>
          <label className={`text-[10px] font-bold uppercase tracking-wider block mb-2 ${textSecondary}`}>
            Appearance Mode
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => onUpdateSettings({ theme: 'dark' })}
              className={`p-3 rounded-2xl border flex items-center justify-center gap-2 font-bold text-xs transition-all cursor-pointer ${
                settings.theme !== 'light'
                  ? 'bg-white/10 border-white/25 text-white shadow-md'
                  : 'bg-black/[0.04] border-black/[0.06] text-neutral-500'
              }`}
            >
              <Moon size={16} />
              <span>Dark Glass</span>
            </button>
            <button
              onClick={() => onUpdateSettings({ theme: 'light' })}
              className={`p-3 rounded-2xl border flex items-center justify-center gap-2 font-bold text-xs transition-all cursor-pointer ${
                settings.theme === 'light'
                  ? 'bg-amber-400 text-black border-amber-400 shadow-md'
                  : 'bg-white/[0.04] border-white/10 text-neutral-400'
              }`}
            >
              <Sun size={16} />
              <span>Light Frosted</span>
            </button>
          </div>
        </div>

        {/* Accent Color Selection */}
        <div>
          <label className={`text-[10px] font-bold uppercase tracking-wider block mb-2 ${textSecondary}`}>
            Accent Glow Color
          </label>
          <div className="flex flex-wrap gap-2.5">
            {ACCENT_COLORS.map(c => {
              const isSelected = settings.accentColor === c.hex;
              return (
                <button
                  key={c.hex}
                  onClick={() => onUpdateSettings({ accentColor: c.hex })}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? isLight ? 'bg-black/10 border-black/30 font-bold' : 'bg-white/15 border-white/40 text-white font-bold'
                      : isLight ? 'bg-black/[0.03] border-black/[0.06] text-neutral-600' : 'bg-white/[0.04] border-white/[0.06] text-neutral-400'
                  }`}
                >
                  <span 
                    className="w-4 h-4 rounded-full shrink-0 shadow-sm"
                    style={{ backgroundColor: c.hex }}
                  />
                  <span className="text-xs">{c.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Currency selection */}
        <div>
          <label className={`text-[10px] font-bold uppercase tracking-wider block mb-2 ${textSecondary}`}>
            Base Currency
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {CURRENCIES.map(curr => {
              const isSelected = settings.currency === curr.code;
              return (
                <button
                  key={curr.code}
                  onClick={() => onUpdateSettings({ currency: curr.code, currencySymbol: curr.symbol })}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-amber-400/15 border-amber-400 font-bold'
                      : isLight ? 'bg-black/[0.03] border-black/[0.06] text-neutral-600' : 'bg-white/[0.04] border-white/[0.06] text-neutral-400 hover:text-white'
                  }`}
                >
                  <span 
                    className="text-lg font-black block tabular-nums"
                    style={{ color: settings.accentColor }}
                  >
                    {curr.symbol}
                  </span>
                  <span className={`text-xs font-bold block mt-0.5 ${textPrimary}`}>{curr.code}</span>
                  <span className={`text-[10px] block truncate ${textSecondary}`}>{curr.name}</span>
                </button>
              );
            })}
          </div>
        </div>

      </motion.div>

      {/* Section 3: Categories Management */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className={`rounded-[28px] p-6 ${cardClass} space-y-4`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center ${iconBadgeBg}`} style={{ color: settings.accentColor }}>
              <Grid size={18} strokeWidth={2.4} />
            </div>
            <div>
              <h3 className={`text-base font-bold ${textPrimary}`}>Categories</h3>
              <p className={`text-xs ${textSecondary}`}>Custom organizing labels and tags</p>
            </div>
          </div>

          <button
            onClick={() => setShowCatModal(true)}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-bold cursor-pointer transition-all hover:scale-105 ${iconBadgeBg}`}
          >
            <Plus size={14} />
            <span>Add</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className={`p-3 rounded-2xl border flex items-center justify-between ${
                isLight ? 'bg-black/[0.03] border-black/[0.06]' : 'bg-white/[0.04] border-white/[0.06]'
              }`}
            >
              <div className="flex items-center gap-3">
                <div 
                  className="w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 shadow-sm"
                  style={{ 
                    backgroundColor: `${cat.color}18`,
                    borderColor: `${cat.color}30`,
                    color: cat.color
                  }}
                >
                  <CategoryIcon iconName={cat.icon} size={17} />
                </div>
                <div>
                  <p className={`text-xs font-bold ${textPrimary}`}>{cat.name}</p>
                  <p className={`text-[11px] ${textSecondary}`}>
                    {cat.isSystem ? 'System Category' : 'Custom'}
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
      </motion.div>

      {/* Section 4: Data Management & Backup */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className={`rounded-[28px] p-6 ${cardClass} space-y-4`}
      >
        <div className="flex items-center gap-2.5">
          <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center ${iconBadgeBg}`} style={{ color: settings.accentColor }}>
            <ShieldCheck size={18} strokeWidth={2.4} />
          </div>
          <div>
            <h3 className={`text-base font-bold ${textPrimary}`}>Data & Storage</h3>
            <p className={`text-xs ${textSecondary}`}>Backup, restore, and offline reset</p>
          </div>
        </div>

        {onNavigateToSheets && (
          <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isLight ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-emerald-500/10 border-emerald-500/25'
          }`}>
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-500 shrink-0">
                <FileSpreadsheet size={20} />
              </div>
              <div>
                <h4 className={`text-xs font-bold ${textPrimary} flex items-center gap-1.5`}>
                  <span>Google Sheets Cloud Sync</span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/20 text-emerald-400">
                    Live
                  </span>
                </h4>
                <p className={`text-[11px] ${textSecondary}`}>
                  Sync expenses to Google Drive spreadsheets, create new sheets, and auto-sync transactions
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onNavigateToSheets}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1.5 self-start sm:self-auto cursor-pointer transition-colors shadow-sm shrink-0"
            >
              <span>Manage Sheets</span>
              <ExternalLink size={13} />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
          <button
            onClick={onExportCSV}
            className={`p-3.5 rounded-2xl border text-left space-y-1 group cursor-pointer transition-all hover:scale-105 ${
              isLight ? 'bg-black/[0.03] border-black/[0.06]' : 'bg-white/[0.04] border-white/[0.06]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold ${textPrimary}`}>Export CSV</span>
              <Download size={16} className={textSecondary} />
            </div>
            <p className={`text-[11px] ${textSecondary}`}>Download spreadsheets</p>
          </button>

          <button
            onClick={onExportJSON}
            className={`p-3.5 rounded-2xl border text-left space-y-1 group cursor-pointer transition-all hover:scale-105 ${
              isLight ? 'bg-black/[0.03] border-black/[0.06]' : 'bg-white/[0.04] border-white/[0.06]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold ${textPrimary}`}>Backup JSON</span>
              <Download size={16} className={textSecondary} />
            </div>
            <p className={`text-[11px] ${textSecondary}`}>Full data snapshot</p>
          </button>

          <label className={`p-3.5 rounded-2xl border text-left space-y-1 group cursor-pointer transition-all hover:scale-105 block ${
            isLight ? 'bg-black/[0.03] border-black/[0.06]' : 'bg-white/[0.04] border-white/[0.06]'
          }`}>
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold ${textPrimary}`}>Restore JSON</span>
              <Upload size={16} className={textSecondary} />
            </div>
            <p className={`text-[11px] ${textSecondary}`}>Import local backup</p>
            <input type="file" accept=".json" onChange={handleFileImport} className="hidden" />
          </label>
        </div>

        <div className={`pt-3 border-t ${isLight ? 'border-black/5' : 'border-white/5'}`}>
          {showResetConfirm ? (
            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs text-rose-300 font-medium">
                Wipe all recorded transactions and reset categories?
              </span>
              <div className="flex items-center gap-2 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(false)}
                  className="px-3.5 py-1.5 rounded-xl bg-neutral-800 text-neutral-300 text-xs font-semibold hover:bg-neutral-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowResetConfirm(false);
                    onResetData();
                  }}
                  className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-md cursor-pointer"
                >
                  Confirm Reset
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <span className={`text-xs ${textSecondary}`}>Reset app storage:</span>
              <button
                type="button"
                onClick={() => setShowResetConfirm(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-bold border border-rose-500/20 transition-all cursor-pointer"
              >
                <RefreshCw size={13} />
                <span>Clear All Data</span>
              </button>
            </div>
          )}
        </div>
      </motion.div>

      {/* Custom Category Modal */}
      <AnimatePresence>
        {showCatModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className={`w-full max-w-md ${isLight ? 'glass-surface-light-elevated text-black' : 'glass-surface-elevated text-white'} rounded-[28px] p-6 shadow-2xl space-y-4`}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold">Create Custom Category</h3>
                <button
                  onClick={() => setShowCatModal(false)}
                  className="p-1 rounded-full text-neutral-400 hover:text-white cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleCreateCategory} className="space-y-4">
                <div>
                  <label className={`text-[10px] font-bold uppercase tracking-wider block mb-1 ${textSecondary}`}>
                    Category Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Pet Care, Books, Investments"
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-2xl border text-sm font-medium focus:outline-none ${inputBg}`}
                  />
                </div>

                <div>
                  <label className={`text-[10px] font-bold uppercase tracking-wider block mb-1.5 ${textSecondary}`}>
                    Select Icon
                  </label>
                  <div className={`flex flex-wrap gap-2 max-h-36 overflow-y-auto p-2 rounded-2xl border ${isLight ? 'bg-black/5 border-black/5' : 'bg-white/5 border-white/5'}`}>
                    {AVAILABLE_ICONS.map(ic => {
                      const isSelected = catIcon === ic;
                      return (
                        <button
                          key={ic}
                          type="button"
                          onClick={() => setCatIcon(ic)}
                          className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-amber-400 text-black border-amber-400 shadow-md'
                              : isLight ? 'bg-white text-neutral-700 border-black/5' : 'bg-neutral-800 text-neutral-300 border-white/5 hover:border-white/20'
                          }`}
                        >
                          <CategoryIcon iconName={ic} size={18} />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className={`text-[10px] font-bold uppercase tracking-wider block mb-1.5 ${textSecondary}`}>
                    Select Color
                  </label>
                  <div className="flex items-center gap-3">
                    {['#FFC107', '#F0A83A', '#D94B4B', '#9C27B0', '#E91E63', '#4CAF50', '#00BCD4', '#6366F1'].map(color => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setCatColor(color)}
                        className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                          catColor === color ? 'scale-125 ring-2 ring-white shadow-lg' : 'hover:scale-110'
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
                    className={`px-4 py-2.5 rounded-full text-xs font-bold cursor-pointer ${textSecondary}`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-full text-black text-xs font-bold shadow-md transition-all hover:scale-105 cursor-pointer"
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

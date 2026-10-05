import React, { useState, useRef, useEffect } from 'react';
import { 
  Expense, 
  Category, 
  RecurringExpense, 
  AppSettings, 
  ChatMessage, 
  ChatRole, 
  GeminiModelChoice 
} from '../types';
import { 
  Sparkles, 
  Send, 
  RotateCcw, 
  Copy, 
  Check, 
  Bot, 
  User, 
  Zap, 
  BrainCircuit, 
  ShieldCheck, 
  Wallet, 
  TrendingDown, 
  DollarSign, 
  HelpCircle,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface GeminiChatViewProps {
  expenses: Expense[];
  categories: Category[];
  recurring: RecurringExpense[];
  settings: AppSettings;
}

const ROLES: { id: ChatRole; label: string; icon: any; desc: string }[] = [
  { 
    id: 'advisor', 
    label: 'Financial Advisor', 
    icon: Sparkles, 
    desc: 'Balanced spending analysis & personalized wealth advice' 
  },
  { 
    id: 'budget_coach', 
    label: 'Budget Coach', 
    icon: ShieldCheck, 
    desc: 'Mindful habit building & impulse purchase coaching' 
  },
  { 
    id: 'frugal_analyst', 
    label: 'Expense Optimizer', 
    icon: TrendingDown, 
    desc: 'Audit subscriptions, negotiate bills & spot leaks' 
  },
  { 
    id: 'wealth_planner', 
    label: 'Wealth Planner', 
    icon: BrainCircuit, 
    desc: '50/30/20 allocation & emergency fund timelines' 
  },
];

const MODELS: { id: GeminiModelChoice; label: string; speed: string; tag: string }[] = [
  { id: 'gemini-3.5-flash', label: 'Gemini 3.5 Flash', speed: 'Fast & Smart', tag: 'General Tasks' },
  { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash Lite', speed: 'Ultra Fast', tag: 'Fast Tasks' },
  { id: 'gemini-3.1-pro-preview', label: 'Gemini 3.1 Pro', speed: 'Deep Reasoning', tag: 'Complex Analysis' },
];

const SUGGESTIONS = [
  "How is my spending pace this month?",
  "Where am I leaking the most money?",
  "Audit my active subscriptions",
  "Suggest a 50/30/20 budget breakdown",
  "Can I afford a $150 dinner tonight?",
  "Give me 3 realistic tips to save 15% more"
];

const STORAGE_CHAT_KEY = 'expense_gemini_chat_history_v1';

export function GeminiChatView({ expenses, categories, recurring, settings }: GeminiChatViewProps) {
  const isLight = settings.theme === 'light';
  
  // Calculate real-time financial stats to ground Gemini
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const thisMonthExpenses = expenses.filter(e => {
    const d = new Date(e.transactionDate);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear && !e.isArchived;
  });

  const spentThisMonth = thisMonthExpenses.reduce((sum, e) => sum + (e.amount / 100), 0);
  const remainingBudget = settings.monthlyBudget - spentThisMonth;
  const budgetPercent = settings.monthlyBudget > 0 ? (spentThisMonth / settings.monthlyBudget) * 100 : 0;

  const todayStr = now.toISOString().split('T')[0];
  const todaySpent = expenses
    .filter(e => e.transactionDate.startsWith(todayStr) && !e.isArchived)
    .reduce((sum, e) => sum + (e.amount / 100), 0);

  const monthlyRecurringTotal = recurring
    .filter(r => r.isActive)
    .reduce((sum, r) => sum + (r.amount / 100), 0);

  // States
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CHAT_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // Fallback
    }
    return [
      {
        id: 'welcome',
        role: 'model',
        content: `👋 Hello ${settings.userName || 'there'}! I am your **Gemini AI Financial Intelligence Assistant**.\n\nI have live access to your expense tracker:\n• **${settings.currencySymbol}${spentThisMonth.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}** spent this month (${budgetPercent.toFixed(0)}% of your ${settings.currencySymbol}${settings.monthlyBudget.toLocaleString()} budget)\n• **${recurring.filter(r => r.isActive).length}** active subscriptions totaling ~**${settings.currencySymbol}${monthlyRecurringTotal.toFixed(2)}/mo**\n• **${categories.length}** spending categories\n\nHow can I help you optimize your money today? Pick a quick suggestion below or ask me anything!`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modelUsed: 'gemini-3.5-flash',
      },
    ];
  });

  const [input, setInput] = useState('');
  const [selectedRole, setSelectedRole] = useState<ChatRole>('advisor');
  const [selectedModel, setSelectedModel] = useState<GeminiModelChoice>('gemini-3.5-flash');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Persist history to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CHAT_KEY, JSON.stringify(messages));
    } catch {
      // ignore
    }
  }, [messages]);

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || input).trim();
    if (!query || isLoading) return;

    setApiError(null);
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setInput('');
    setIsLoading(true);

    try {
      // Prepare payload for backend
      const categoryMap = new Map(categories.map(c => [c.id, c.name]));
      const recentTransactions = expenses.slice(0, 15).map(e => ({
        title: e.merchant,
        amount: (e.amount / 100).toFixed(2),
        category: categoryMap.get(e.categoryId) || 'Uncategorized',
        date: e.transactionDate.split('T')[0],
      }));

      const financialContext = {
        currency: settings.currencySymbol,
        budget: settings.monthlyBudget,
        spentThisMonth: spentThisMonth.toFixed(2),
        remainingBudget: remainingBudget.toFixed(2),
        todaySpent: todaySpent.toFixed(2),
        recurringCount: recurring.filter(r => r.isActive).length,
        monthlyRecurringTotal: monthlyRecurringTotal.toFixed(2),
        categories: categories.map(c => ({ name: c.name, color: c.color })),
        recentTransactions,
      };

      const response = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: newHistory.map(m => ({
            role: m.role,
            content: m.content,
          })),
          model: selectedModel,
          role: selectedRole,
          financialContext,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Server responded with status ${response.status}`);
      }

      const data = await response.json();
      const modelMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: data.content,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modelUsed: data.modelUsed || selectedModel,
      };

      setMessages(prev => [...prev, modelMsg]);
    } catch (err: any) {
      console.error('Failed to get Gemini response:', err);
      setApiError(err.message || 'Failed to connect to Gemini');
      
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: `⚠️ **Unable to complete response**: ${err.message || 'An error occurred while connecting to Gemini.'}\n\nPlease check that your server is active and has access to Gemini.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        error: true,
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleClearHistory = () => {
    if (window.confirm('Reset conversation history with Gemini?')) {
      const resetMessage: ChatMessage = {
        id: Date.now().toString(),
        role: 'model',
        content: `Conversation reset. How can I help you analyze your finances today?`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modelUsed: selectedModel,
      };
      setMessages([resetMessage]);
      localStorage.removeItem(STORAGE_CHAT_KEY);
      setApiError(null);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Helper to render markdown format simply and reliably
  const renderFormattedContent = (content: string) => {
    const lines = content.split('\n');
    return lines.map((line, idx) => {
      // Empty line
      if (!line.trim()) {
        return <div key={idx} className="h-2" />;
      }

      // Headers (### or ##)
      if (line.startsWith('### ')) {
        return (
          <h4 key={idx} className="font-bold text-sm mt-2 mb-1 tracking-tight" style={{ color: settings.accentColor }}>
            {line.replace('### ', '')}
          </h4>
        );
      }
      if (line.startsWith('## ')) {
        return (
          <h3 key={idx} className="font-bold text-base mt-2.5 mb-1 tracking-tight" style={{ color: settings.accentColor }}>
            {line.replace('## ', '')}
          </h3>
        );
      }

      // Bullet points
      const isBullet = line.trim().startsWith('•') || line.trim().startsWith('*') || line.trim().startsWith('-');
      const formattedLine = isBullet ? line.trim().replace(/^[•*-]\s*/, '') : line;

      // Parse bold **text**
      const parts = formattedLine.split(/(\*\*.*?\*\*)/g);
      const renderedParts = parts.map((part, pIdx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <strong key={pIdx} className="font-bold text-zinc-100 dark:text-zinc-100">
              {part.slice(2, -2)}
            </strong>
          );
        }
        return part;
      });

      if (isBullet) {
        return (
          <div key={idx} className="flex items-start gap-2 my-0.5 text-xs sm:text-sm leading-relaxed">
            <span className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: settings.accentColor }} />
            <span className="opacity-95">{renderedParts}</span>
          </div>
        );
      }

      return (
        <p key={idx} className="text-xs sm:text-sm leading-relaxed my-0.5 opacity-95">
          {renderedParts}
        </p>
      );
    });
  };

  const cardClass = isLight ? 'glass-surface-light' : 'glass-surface';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-36">
      {/* 1. Header Banner */}
      <div className={`rounded-3xl p-5 sm:p-6 mb-5 ${cardClass} relative overflow-hidden`}>
        <div 
          className="absolute -top-12 -right-12 w-48 h-48 rounded-full blur-3xl pointer-events-none opacity-20"
          style={{ backgroundColor: settings.accentColor }}
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3.5">
            <div 
              className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg shrink-0"
              style={{ 
                backgroundColor: `${settings.accentColor}25`,
                border: `1px solid ${settings.accentColor}55`,
                boxShadow: `0 8px 20px -4px ${settings.accentColor}40`
              }}
            >
              <Sparkles size={24} style={{ color: settings.accentColor }} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-extrabold tracking-tight">Gemini Advisor</h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  Live Grounding
                </span>
              </div>
              <p className="text-xs opacity-75 mt-0.5">
                Intelligent financial guidance grounded in your real expenses and budget
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            {/* Clear History Button */}
            <button
              onClick={handleClearHistory}
              className={`p-2 sm:px-3 sm:py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 border transition-all cursor-pointer ${
                isLight 
                  ? 'bg-zinc-100 hover:bg-zinc-200 border-zinc-200 text-zinc-700' 
                  : 'bg-white/5 hover:bg-white/10 border-white/10 text-zinc-300'
              }`}
              title="Reset Chat"
            >
              <RotateCcw size={14} />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </div>

        {/* Real Grounded Financial Snapshot Bar */}
        <div className={`mt-4 pt-3.5 border-t flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] ${
          isLight ? 'border-black/5 text-zinc-600' : 'border-white/10 text-zinc-400'
        }`}>
          <div className="flex items-center gap-1.5">
            <Wallet size={13} style={{ color: settings.accentColor }} />
            <span>Spent: <strong>{settings.currencySymbol}{spentThisMonth.toFixed(0)}</strong> / {settings.currencySymbol}{settings.monthlyBudget}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <DollarSign size={13} className="text-emerald-400" />
            <span>Remaining: <strong>{settings.currencySymbol}{Math.max(0, remainingBudget).toFixed(0)}</strong></span>
          </div>
          <div className="flex items-center gap-1.5">
            <TrendingDown size={13} className="text-indigo-400" />
            <span>Subs: <strong>{recurring.filter(r => r.isActive).length} active</strong></span>
          </div>
        </div>
      </div>

      {/* 2. Controls: Model & Persona Selectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-5">
        {/* Role Persona selector */}
        <div className={`p-3.5 rounded-2xl ${cardClass} flex flex-col justify-between`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider opacity-70">Advisor Role</span>
            <span className="text-[10px] opacity-50">Customizes tone & focus</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {ROLES.map(role => {
              const Icon = role.icon;
              const isSelected = selectedRole === role.id;
              return (
                <button
                  key={role.id}
                  onClick={() => setSelectedRole(role.id)}
                  className={`p-2 rounded-xl text-left transition-all border cursor-pointer flex items-center gap-2 ${
                    isSelected
                      ? isLight
                        ? 'bg-black text-white border-black shadow-md'
                        : 'bg-white/15 text-white border-white/30 shadow-md'
                      : isLight
                        ? 'bg-zinc-100 hover:bg-zinc-200 border-zinc-200 text-zinc-700'
                        : 'bg-white/[0.03] hover:bg-white/[0.08] border-white/5 text-zinc-400'
                  }`}
                  style={{
                    borderColor: isSelected ? settings.accentColor : undefined,
                  }}
                >
                  <Icon size={14} style={{ color: isSelected ? settings.accentColor : undefined }} />
                  <span className="text-xs font-semibold truncate">{role.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Model Selector */}
        <div className={`p-3.5 rounded-2xl ${cardClass} flex flex-col justify-between`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider opacity-70">Gemini Model</span>
            <span className="text-[10px] opacity-50">Select reasoning speed</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {MODELS.map(m => {
              const isSelected = selectedModel === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setSelectedModel(m.id)}
                  className={`p-2 rounded-xl text-center transition-all border cursor-pointer flex flex-col items-center justify-center ${
                    isSelected
                      ? isLight
                        ? 'bg-black text-white border-black shadow-md'
                        : 'bg-white/15 text-white border-white/30 shadow-md'
                      : isLight
                        ? 'bg-zinc-100 hover:bg-zinc-200 border-zinc-200 text-zinc-700'
                        : 'bg-white/[0.03] hover:bg-white/[0.08] border-white/5 text-zinc-400'
                  }`}
                  style={{
                    borderColor: isSelected ? settings.accentColor : undefined,
                  }}
                >
                  <span className="text-xs font-bold truncate w-full" style={{ color: isSelected ? settings.accentColor : undefined }}>
                    {m.label.replace('Gemini ', '')}
                  </span>
                  <span className="text-[9px] opacity-75 mt-0.5">{m.tag}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. API Error Notice if any */}
      {apiError && (
        <motion.div 
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5"
        >
          <AlertCircle size={16} className="shrink-0 mt-0.5 text-rose-400" />
          <div className="flex-1">
            <span className="font-bold block">Gemini Request Issue:</span>
            <span>{apiError}</span>
          </div>
        </motion.div>
      )}

      {/* 4. Chat Thread (Scrollable) */}
      <div className={`rounded-3xl p-4 sm:p-6 mb-4 min-h-[380px] max-h-[560px] overflow-y-auto ${cardClass} flex flex-col gap-4.5`}>
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.2 }}
              className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div 
                  className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1 shadow-md"
                  style={{ 
                    backgroundColor: `${settings.accentColor}25`,
                    border: `1px solid ${settings.accentColor}50` 
                  }}
                >
                  <Bot size={16} style={{ color: settings.accentColor }} />
                </div>
              )}

              <div 
                className={`max-w-[85%] sm:max-w-[78%] rounded-2xl p-4 transition-all relative group ${
                  isUser
                    ? isLight
                      ? 'bg-zinc-900 text-white rounded-tr-none shadow-md'
                      : 'bg-zinc-800/90 text-white rounded-tr-none border border-white/10 shadow-md'
                    : isLight
                      ? 'bg-white/95 text-zinc-900 rounded-tl-none border border-black/[0.08] shadow-sm'
                      : 'bg-white/[0.06] text-zinc-100 rounded-tl-none border border-white/[0.12] shadow-sm'
                }`}
                style={{
                  borderLeft: isUser ? undefined : `2px solid ${settings.accentColor}90`,
                  borderRight: isUser ? `2px solid ${settings.accentColor}` : undefined,
                }}
              >
                {/* Meta info */}
                <div className="flex items-center justify-between gap-3 mb-1.5 text-[10px] opacity-60">
                  <span className="font-semibold uppercase tracking-wider">
                    {isUser ? settings.userName || 'You' : 'Gemini'}
                  </span>
                  <div className="flex items-center gap-2">
                    {msg.modelUsed && (
                      <span className="px-1.5 py-0.2 rounded bg-white/10 text-[9px]">
                        {msg.modelUsed.replace('gemini-', '')}
                      </span>
                    )}
                    <span>{msg.timestamp}</span>
                    {!isUser && (
                      <button
                        onClick={() => handleCopy(msg.id, msg.content)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 hover:text-white cursor-pointer"
                        title="Copy message"
                      >
                        {copiedId === msg.id ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                      </button>
                    )}
                  </div>
                </div>

                {/* Content */}
                <div className="space-y-1">
                  {renderFormattedContent(msg.content)}
                </div>
              </div>

              {isUser && (
                <div 
                  className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1 shadow-md bg-zinc-700/60 border border-white/10"
                >
                  <User size={16} className="text-zinc-200" />
                </div>
              )}
            </motion.div>
          );
        })}

        {/* Thinking / Loading Animation */}
        {isLoading && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex gap-3 justify-start items-center"
          >
            <div 
              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-md animate-pulse"
              style={{ 
                backgroundColor: `${settings.accentColor}30`,
                border: `1px solid ${settings.accentColor}60` 
              }}
            >
              <Sparkles size={16} style={{ color: settings.accentColor }} />
            </div>
            <div className={`p-3.5 rounded-2xl rounded-tl-none border flex items-center gap-2.5 text-xs ${
              isLight ? 'bg-white/80 border-black/10 text-zinc-600' : 'bg-white/5 border-white/10 text-zinc-300'
            }`}>
              <div className="flex gap-1">
                <span className="w-1.5 h-1.5 rounded-full animate-bounce" style={{ backgroundColor: settings.accentColor, animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 rounded-full animate-bounce" style={{ backgroundColor: settings.accentColor, animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 rounded-full animate-bounce" style={{ backgroundColor: settings.accentColor, animationDelay: '300ms' }} />
              </div>
              <span className="font-medium">Gemini is analyzing your finances...</span>
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* 5. Quick Suggestion Prompt Chips */}
      <div className="mb-4">
        <div className="flex items-center gap-1.5 mb-2 text-[11px] font-bold uppercase tracking-wider opacity-60">
          <HelpCircle size={12} />
          <span>Recommended Financial Prompts</span>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {SUGGESTIONS.map((prompt, i) => (
            <button
              key={i}
              onClick={() => handleSendMessage(prompt)}
              disabled={isLoading}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer whitespace-nowrap active:scale-95 disabled:opacity-50 ${
                isLight 
                  ? 'bg-white/80 hover:bg-white text-zinc-800 border-black/10 shadow-sm' 
                  : 'bg-white/[0.04] hover:bg-white/[0.09] text-zinc-300 border-white/10 shadow-sm'
              }`}
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* 6. Frosted Input Capsule */}
      <div className={`rounded-3xl p-2.5 sm:p-3 border shadow-2xl backdrop-blur-2xl transition-all ${
        isLight ? 'bg-white/90 border-black/10 shadow-black/5' : 'bg-zinc-900/85 border-white/15 shadow-black/40'
      }`}>
        <div className="flex items-end gap-2.5">
          <textarea
            ref={inputRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Ask Gemini about your expenses or budget (using ${selectedModel.replace('gemini-', '')})...`}
            disabled={isLoading}
            className="flex-1 bg-transparent px-3 py-2 text-xs sm:text-sm focus:outline-none resize-none max-h-32 min-h-[40px] leading-relaxed"
          />

          <button
            onClick={() => handleSendMessage()}
            disabled={!input.trim() || isLoading}
            className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 font-bold transition-all duration-200 cursor-pointer disabled:opacity-40 disabled:scale-100 hover:scale-105 active:scale-95 text-black shadow-lg"
            style={{
              backgroundColor: settings.accentColor,
              boxShadow: input.trim() ? `0 4px 16px -2px ${settings.accentColor}70` : undefined,
            }}
            title="Send Message (Enter)"
          >
            <Send size={18} strokeWidth={2.4} />
          </button>
        </div>

        <div className="flex items-center justify-between px-3 pt-2 mt-1 border-t border-white/5 text-[10px] opacity-50">
          <span>Press <strong>Enter</strong> to send • <strong>Shift+Enter</strong> for newline</span>
          <span>Role: <strong>{ROLES.find(r => r.id === selectedRole)?.label}</strong></span>
        </div>
      </div>
    </div>
  );
}

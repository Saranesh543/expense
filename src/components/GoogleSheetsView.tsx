import React, { useState, useEffect, useCallback } from 'react';
import { Expense, Category, AppSettings, GoogleSheetsConfig, ToastItem } from '../types';
import { 
  initAuth, 
  googleSignIn, 
  logoutGoogle, 
  getAccessToken, 
  getCurrentGoogleUser 
} from '../lib/googleAuth';
import { 
  listUserSpreadsheets, 
  getSpreadsheetMetadata, 
  createExpenseSpreadsheet, 
  syncExpensesToSpreadsheet, 
  readExpensesFromSpreadsheet,
  DriveSpreadsheetFile,
  SheetMetadata
} from '../lib/googleSheets';
import { User } from 'firebase/auth';
import { 
  FileSpreadsheet, 
  ExternalLink, 
  RefreshCw, 
  UploadCloud, 
  DownloadCloud, 
  PlusCircle, 
  CheckCircle2, 
  AlertCircle, 
  FolderSync, 
  Search, 
  Check, 
  Sparkles, 
  LogOut, 
  ShieldCheck, 
  Clock, 
  ArrowRight,
  Database,
  Link as LinkIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Props {
  expenses: Expense[];
  categories: Category[];
  settings: AppSettings;
  sheetsConfig: GoogleSheetsConfig;
  onUpdateSheetsConfig: (config: Partial<GoogleSheetsConfig>) => void;
  onImportExpenses: (newExpenses: Expense[], merge: boolean) => void;
  showToast: (toastOrMsg: string | ToastItem) => void;
}

export const GoogleSheetsView: React.FC<Props> = ({
  expenses,
  categories,
  settings,
  sheetsConfig,
  onUpdateSheetsConfig,
  onImportExpenses,
  showToast,
}) => {
  const isLight = settings.theme === 'light';
  const cardClass = isLight ? 'glass-surface-light' : 'glass-surface';
  const textPrimary = isLight ? 'text-neutral-900' : 'text-white';
  const textSecondary = isLight ? 'text-neutral-500' : 'text-neutral-400';
  const inputBg = isLight 
    ? 'bg-black/[0.04] border-black/[0.08] text-black placeholder-neutral-400 focus:border-emerald-500/50' 
    : 'bg-white/[0.05] border-white/10 text-white placeholder-neutral-500 focus:border-emerald-500/50';

  // Auth State
  const [currentUser, setCurrentUser] = useState<User | null>(getCurrentGoogleUser());
  const [hasToken, setHasToken] = useState<boolean>(false);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true);
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false);

  // Drive sheets list
  const [driveSheets, setDriveSheets] = useState<DriveSpreadsheetFile[]>([]);
  const [isLoadingDrive, setIsLoadingDrive] = useState<boolean>(false);
  const [searchDriveQuery, setSearchDriveQuery] = useState<string>('');

  // Custom ID/URL input
  const [customSheetInput, setCustomSheetInput] = useState<string>('');
  const [isConnectingCustom, setIsConnectingCustom] = useState<boolean>(false);

  // Sync / Action states
  const [isPushing, setIsPushing] = useState<boolean>(false);
  const [isPulling, setIsPulling] = useState<boolean>(false);
  const [isCreatingNew, setIsCreatingNew] = useState<boolean>(false);
  const [activeMetadata, setActiveMetadata] = useState<SheetMetadata | null>(null);

  // Mandatory Workspace User Confirmation Dialog states
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    type: 'push' | 'pull';
    title: string;
    description: string;
    details?: string[];
    actionLabel: string;
    actionDanger?: boolean;
    onConfirm: () => void;
  } | null>(null);

  // Initialize Auth listener on mount
  useEffect(() => {
    setIsAuthLoading(true);
    const unsubscribe = initAuth(
      (user, token) => {
        setCurrentUser(user);
        setHasToken(!!token);
        setIsAuthLoading(false);
      },
      () => {
        setCurrentUser(null);
        setHasToken(false);
        setIsAuthLoading(false);
      }
    );

    // Initial check for cached in-memory token
    getAccessToken().then(tok => {
      setHasToken(!!tok);
      setIsAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Fetch recent spreadsheets from Google Drive
  const loadDriveSpreadsheets = useCallback(async () => {
    const token = await getAccessToken();
    if (!token) return;

    try {
      setIsLoadingDrive(true);
      const files = await listUserSpreadsheets(token);
      setDriveSheets(files);
    } catch (err: any) {
      console.error('Failed to load drive files:', err);
      showToast({
        id: Date.now().toString(),
        title: 'Drive Sync Notice',
        message: 'Could not fetch Drive list. Re-authenticating may be required.',
        type: 'warning',
      });
    } finally {
      setIsLoadingDrive(false);
    }
  }, [showToast]);

  // Load active sheet metadata when sheetId exists
  const loadSheetMetadata = useCallback(async (sheetId: string) => {
    const token = await getAccessToken();
    if (!token || !sheetId) return;

    try {
      const meta = await getSpreadsheetMetadata(token, sheetId);
      setActiveMetadata(meta);
      if (meta.title && meta.title !== sheetsConfig.spreadsheetTitle) {
        onUpdateSheetsConfig({ spreadsheetTitle: meta.title });
      }
    } catch (e) {
      console.warn('Could not refresh sheet metadata', e);
    }
  }, [sheetsConfig.spreadsheetTitle, onUpdateSheetsConfig]);

  // If user has token, load drive files and metadata
  useEffect(() => {
    if (hasToken) {
      loadDriveSpreadsheets();
      if (sheetsConfig.spreadsheetId) {
        loadSheetMetadata(sheetsConfig.spreadsheetId);
      }
    }
  }, [hasToken, sheetsConfig.spreadsheetId, loadDriveSpreadsheets, loadSheetMetadata]);

  // Handle Google Sign In
  const handleGoogleSignIn = async () => {
    try {
      setIsSigningIn(true);
      const res = await googleSignIn();
      setCurrentUser(res.user);
      setHasToken(true);
      showToast({
        id: Date.now().toString(),
        title: 'Google Connected',
        message: `Signed in as ${res.user.email}`,
        type: 'success',
      });
      // Fetch user spreadsheets
      const files = await listUserSpreadsheets(res.accessToken);
      setDriveSheets(files);
    } catch (error: any) {
      console.error('Sign-in error:', error);
      showToast({
        id: Date.now().toString(),
        title: 'Sign In Failed',
        message: error.message || 'Could not connect with Google account',
        type: 'danger',
      });
    } finally {
      setIsSigningIn(false);
    }
  };

  // Handle Google Sign Out
  const handleSignOut = async () => {
    try {
      await logoutGoogle();
      setCurrentUser(null);
      setHasToken(false);
      setDriveSheets([]);
      setActiveMetadata(null);
      showToast('Signed out of Google');
    } catch (e: any) {
      console.error('Sign out error', e);
    }
  };

  // Create brand new Expense Spreadsheet
  const handleCreateNewSheet = async () => {
    const token = await getAccessToken();
    if (!token) {
      handleGoogleSignIn();
      return;
    }

    try {
      setIsCreatingNew(true);
      const newSheet = await createExpenseSpreadsheet(token);
      onUpdateSheetsConfig({
        spreadsheetId: newSheet.spreadsheetId,
        spreadsheetTitle: newSheet.title,
        sheetName: newSheet.sheetName,
        spreadsheetUrl: newSheet.spreadsheetUrl,
      });

      // Also automatically push initial expenses to set it up
      if (expenses.length > 0) {
        await syncExpensesToSpreadsheet(
          token,
          newSheet.spreadsheetId,
          newSheet.sheetName,
          expenses,
          categories,
          settings.currencySymbol
        );
        onUpdateSheetsConfig({
          lastSyncedAt: new Date().toISOString(),
        });
      }

      showToast({
        id: Date.now().toString(),
        title: 'Google Sheet Created',
        message: `Connected "${newSheet.title}" with ${expenses.length} records.`,
        type: 'success',
        duration: 4000,
      });

      loadDriveSpreadsheets();
      loadSheetMetadata(newSheet.spreadsheetId);
    } catch (err: any) {
      console.error('Create sheet failed:', err);
      showToast({
        id: Date.now().toString(),
        title: 'Creation Failed',
        message: err.message || 'Could not create Google Spreadsheet',
        type: 'danger',
      });
    } finally {
      setIsCreatingNew(false);
    }
  };

  // Connect existing sheet from Drive or Input
  const handleConnectSheet = async (sheetId: string, sheetTitle?: string) => {
    const token = await getAccessToken();
    if (!token) {
      handleGoogleSignIn();
      return;
    }

    try {
      setIsConnectingCustom(true);
      const meta = await getSpreadsheetMetadata(token, sheetId);
      const targetSheetTab = meta.sheets[0]?.title || 'Expenses';
      const targetUrl = `https://docs.google.com/spreadsheets/d/${meta.spreadsheetId}/edit`;

      onUpdateSheetsConfig({
        spreadsheetId: meta.spreadsheetId,
        spreadsheetTitle: meta.title || sheetTitle || 'Google Spreadsheet',
        sheetName: targetSheetTab,
        spreadsheetUrl: targetUrl,
      });
      setActiveMetadata(meta);
      setCustomSheetInput('');

      showToast({
        id: Date.now().toString(),
        title: 'Sheet Connected',
        message: `Linked to "${meta.title}" (${targetSheetTab})`,
        type: 'success',
      });
    } catch (err: any) {
      console.error('Connect sheet failed:', err);
      showToast({
        id: Date.now().toString(),
        title: 'Connection Failed',
        message: err.message || 'Could not verify spreadsheet. Check ID or permissions.',
        type: 'danger',
      });
    } finally {
      setIsConnectingCustom(false);
    }
  };

  // MANDATORY USER CONFIRMATION FOR PUSH / OVERWRITE (Workspace Integration Requirement)
  const triggerPushConfirmation = () => {
    if (!sheetsConfig.spreadsheetId) return;

    setConfirmModal({
      isOpen: true,
      type: 'push',
      title: 'Push Expenses to Google Sheet?',
      description: `This will update tab "${sheetsConfig.sheetName}" in "${sheetsConfig.spreadsheetTitle || 'Google Spreadsheet'}" with your ${expenses.length} local expense records.`,
      details: [
        `Target Sheet: ${sheetsConfig.spreadsheetTitle || 'Connected Spreadsheet'}`,
        `Tab: ${sheetsConfig.sheetName}`,
        `Total local expenses to upload: ${expenses.length}`,
        `Existing content in this tab will be replaced with clean, formatted headers and transaction rows.`,
      ],
      actionLabel: 'Confirm & Push to Sheet',
      actionDanger: false,
      onConfirm: async () => {
        setConfirmModal(null);
        await executePush();
      },
    });
  };

  // Execute actual push API call
  const executePush = async () => {
    const token = await getAccessToken();
    if (!token || !sheetsConfig.spreadsheetId) {
      showToast('Please sign in and select a spreadsheet first.');
      return;
    }

    try {
      setIsPushing(true);
      const result = await syncExpensesToSpreadsheet(
        token,
        sheetsConfig.spreadsheetId,
        sheetsConfig.sheetName || 'Expenses',
        expenses,
        categories,
        settings.currencySymbol
      );

      const now = new Date().toISOString();
      onUpdateSheetsConfig({
        lastSyncedAt: now,
        spreadsheetUrl: result.spreadsheetUrl,
      });

      showToast({
        id: Date.now().toString(),
        title: 'Google Sheet Synced',
        message: `Successfully synchronized ${result.updatedRows} expenses to Google Sheets!`,
        type: 'success',
        duration: 4000,
      });
    } catch (err: any) {
      console.error('Sync failed:', err);
      showToast({
        id: Date.now().toString(),
        title: 'Sync Failed',
        message: err.message || 'Error writing to Google Sheets',
        type: 'danger',
      });
    } finally {
      setIsPushing(false);
    }
  };

  // MANDATORY USER CONFIRMATION FOR PULL / MERGE
  const triggerPullConfirmation = () => {
    if (!sheetsConfig.spreadsheetId) return;

    setConfirmModal({
      isOpen: true,
      type: 'pull',
      title: 'Import Expenses from Google Sheet?',
      description: `This will read records from tab "${sheetsConfig.sheetName}" of "${sheetsConfig.spreadsheetTitle}" and import new transactions into your local Expense Tracker.`,
      details: [
        `Source Sheet: ${sheetsConfig.spreadsheetTitle}`,
        `Tab: ${sheetsConfig.sheetName}`,
        `New transactions found will be merged into your current expense history without deleting existing entries.`,
      ],
      actionLabel: 'Confirm & Import Data',
      actionDanger: false,
      onConfirm: async () => {
        setConfirmModal(null);
        await executePull();
      },
    });
  };

  // Execute actual pull API call
  const executePull = async () => {
    const token = await getAccessToken();
    if (!token || !sheetsConfig.spreadsheetId) {
      showToast('Please connect a Google Spreadsheet first.');
      return;
    }

    try {
      setIsPulling(true);
      const result = await readExpensesFromSpreadsheet(
        token,
        sheetsConfig.spreadsheetId,
        sheetsConfig.sheetName || 'Expenses',
        categories,
        settings.currency
      );

      if (result.importedExpenses.length === 0) {
        showToast({
          id: Date.now().toString(),
          title: 'Import Result',
          message: 'No expense records found in the selected sheet tab.',
          type: 'info',
        });
        return;
      }

      onImportExpenses(result.importedExpenses, true);
      onUpdateSheetsConfig({
        lastSyncedAt: new Date().toISOString(),
      });

      showToast({
        id: Date.now().toString(),
        title: 'Import Successful',
        message: `Imported ${result.importedExpenses.length} transactions from Google Sheets!`,
        type: 'success',
        duration: 4000,
      });
    } catch (err: any) {
      console.error('Pull failed:', err);
      showToast({
        id: Date.now().toString(),
        title: 'Import Failed',
        message: err.message || 'Error reading from Google Sheets',
        type: 'danger',
      });
    } finally {
      setIsPulling(false);
    }
  };

  const filteredDriveSheets = driveSheets.filter(f => 
    !searchDriveQuery || f.name.toLowerCase().includes(searchDriveQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Top Banner & Header */}
      <div className={`p-6 sm:p-8 rounded-3xl ${cardClass} relative overflow-hidden`}>
        {/* Ambient glow accent */}
        <div 
          className="absolute -right-20 -top-20 w-80 h-80 rounded-full blur-3xl opacity-15 pointer-events-none"
          style={{ backgroundColor: '#0F9D58' }}
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 relative z-10">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0 shadow-lg shadow-emerald-500/5">
              <FileSpreadsheet className="w-7 h-7 text-emerald-500" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className={`text-2xl font-bold tracking-tight ${textPrimary}`}>
                  Google Sheets Integration
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                  Official Google API
                </span>
              </div>
              <p className={`text-sm mt-1 max-w-xl ${textSecondary}`}>
                Seamlessly sync, back up, and analyze your finances with Google Sheets. Keep your local expenses and cloud spreadsheets automatically aligned.
              </p>
            </div>
          </div>

          {/* Account Status / Sign In Button */}
          <div className="shrink-0 flex items-center gap-3">
            {isAuthLoading ? (
              <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/10 text-xs text-neutral-400">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Checking account...</span>
              </div>
            ) : currentUser && hasToken ? (
              <div className="flex items-center gap-3 bg-emerald-500/5 border border-emerald-500/20 px-3.5 py-2 rounded-2xl">
                {currentUser.photoURL ? (
                  <img 
                    src={currentUser.photoURL} 
                    alt={currentUser.displayName || 'Google User'} 
                    className="w-8 h-8 rounded-full border border-emerald-500/30 object-cover"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-emerald-600/20 text-emerald-400 flex items-center justify-center text-xs font-bold">
                    {(currentUser.email?.[0] || 'G').toUpperCase()}
                  </div>
                )}
                <div className="text-left">
                  <div className="text-xs font-semibold text-emerald-500 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Connected
                  </div>
                  <div className={`text-xs font-medium truncate max-w-[150px] sm:max-w-[180px] ${textPrimary}`}>
                    {currentUser.email}
                  </div>
                </div>
                <button
                  onClick={handleSignOut}
                  title="Disconnect Google Account"
                  className="p-1.5 text-neutral-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors ml-1"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              /* Official "Sign in with Google" button per skill specification */
              <button 
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isSigningIn}
                className="gsi-material-button inline-flex items-center gap-3 px-5 py-3 rounded-2xl bg-white text-neutral-800 font-semibold text-sm shadow-md hover:shadow-lg hover:bg-neutral-50 active:scale-[0.98] transition-all border border-neutral-300 disabled:opacity-60 cursor-pointer"
              >
                <div className="gsi-material-button-icon w-5 h-5 flex items-center justify-center">
                  <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block', width: '20px', height: '20px' }}>
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                    <path fill="none" d="M0 0h48v48H0z" />
                  </svg>
                </div>
                <span className="gsi-material-button-contents">
                  {isSigningIn ? 'Connecting...' : 'Sign in with Google'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Auth Guard Banner if not connected */}
      {!hasToken && (
        <div className={`p-6 rounded-3xl ${cardClass} border border-amber-500/20 bg-amber-500/5`}>
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-2xl bg-amber-500/10 text-amber-500 shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h3 className={`text-base font-semibold ${textPrimary}`}>
                Sign in required for Google Sheets access
              </h3>
              <p className={`text-sm mt-1 ${textSecondary}`}>
                Connect your Google account above to sync your expenses directly with your private Google Drive spreadsheets. All credentials remain secure with in-memory OAuth tokens.
              </p>
              <div className="mt-4">
                <button
                  onClick={handleGoogleSignIn}
                  disabled={isSigningIn}
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow-md inline-flex items-center gap-2 cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Connect Google Account</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Active Spreadsheet Status Card */}
      {sheetsConfig.spreadsheetId ? (
        <div className={`p-6 sm:p-7 rounded-3xl ${cardClass} border border-emerald-500/25`}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-500">
                  Active Connected Sheet
                </span>
              </div>
              <h2 className={`text-xl sm:text-2xl font-bold tracking-tight ${textPrimary}`}>
                {sheetsConfig.spreadsheetTitle || 'Expense Spreadsheet'}
              </h2>
              <div className="flex items-center gap-4 flex-wrap text-xs text-neutral-400">
                <span className="flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-neutral-400" />
                  Tab: <strong className={textPrimary}>{sheetsConfig.sheetName || 'Expenses'}</strong>
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-neutral-400" />
                  Last synced: <strong className={textPrimary}>
                    {sheetsConfig.lastSyncedAt 
                      ? new Date(sheetsConfig.lastSyncedAt).toLocaleString() 
                      : 'Not synced yet'}
                  </strong>
                </span>
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  Local records: <strong className={textPrimary}>{expenses.length}</strong>
                </span>
              </div>
            </div>

            {/* Quick Action buttons */}
            <div className="flex items-center gap-3 flex-wrap">
              {sheetsConfig.spreadsheetUrl && (
                <a
                  href={sheetsConfig.spreadsheetUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2.5 rounded-xl border border-white/10 hover:border-emerald-500/40 text-xs font-semibold flex items-center gap-2 hover:bg-emerald-500/10 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Open in Google Sheets</span>
                </a>
              )}

              {/* Push / Upload */}
              <button
                onClick={triggerPushConfirmation}
                disabled={isPushing || !hasToken}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-emerald-600/20 active:scale-95 transition-all disabled:opacity-50 cursor-pointer"
              >
                <UploadCloud className={`w-3.5 h-3.5 ${isPushing ? 'animate-bounce' : ''}`} />
                <span>{isPushing ? 'Pushing...' : 'Push to Sheets'}</span>
              </button>

              {/* Pull / Import */}
              <button
                onClick={triggerPullConfirmation}
                disabled={isPulling || !hasToken}
                className="px-4 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-semibold flex items-center gap-2 border border-white/10 active:scale-95 transition-all disabled:opacity-50 cursor-pointer"
              >
                <DownloadCloud className={`w-3.5 h-3.5 ${isPulling ? 'animate-bounce' : ''}`} />
                <span>{isPulling ? 'Importing...' : 'Import from Sheets'}</span>
              </button>
            </div>
          </div>

          {/* Auto Sync Toggle & Settings Sub-panel */}
          <div className="mt-6 pt-5 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onUpdateSheetsConfig({ autoSync: !sheetsConfig.autoSync })}
                className={`w-11 h-6 rounded-full transition-colors relative focus:outline-none cursor-pointer ${
                  sheetsConfig.autoSync ? 'bg-emerald-500' : isLight ? 'bg-neutral-300' : 'bg-neutral-700'
                }`}
              >
                <div 
                  className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${
                    sheetsConfig.autoSync ? 'left-6' : 'left-1'
                  }`} 
                />
              </button>
              <div>
                <div className={`text-xs font-semibold ${textPrimary}`}>
                  Auto-sync new transactions
                </div>
                <div className="text-[11px] text-neutral-400">
                  Automatically appends newly added expenses directly to this Google Sheet
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <button
                onClick={() => onUpdateSheetsConfig({ spreadsheetId: null, spreadsheetTitle: '', spreadsheetUrl: '' })}
                className="text-neutral-400 hover:text-red-400 text-xs px-2.5 py-1 rounded-lg hover:bg-red-500/10 transition-colors"
              >
                Disconnect Sheet
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Empty State: Create or Connect a Sheet */
        <div className={`p-8 rounded-3xl ${cardClass} border border-dashed border-emerald-500/30 text-center`}>
          <div className="w-16 h-16 rounded-3xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-center mx-auto mb-4">
            <FileSpreadsheet className="w-8 h-8" />
          </div>
          <h3 className={`text-lg font-bold ${textPrimary}`}>
            No Google Sheet Connected Yet
          </h3>
          <p className={`text-sm max-w-md mx-auto mt-1 mb-6 ${textSecondary}`}>
            Create a formatted spreadsheet for this app with one click, or select an existing sheet from your Google Drive.
          </p>

          <div className="flex items-center justify-center gap-3 flex-wrap">
            <button
              onClick={handleCreateNewSheet}
              disabled={isCreatingNew}
              className="px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm flex items-center gap-2.5 shadow-lg shadow-emerald-600/25 active:scale-95 transition-all disabled:opacity-60 cursor-pointer"
            >
              <PlusCircle className={`w-4 h-4 ${isCreatingNew ? 'animate-spin' : ''}`} />
              <span>{isCreatingNew ? 'Creating Sheet...' : 'Create New Expense Sheet'}</span>
            </button>

            {hasToken && (
              <button
                onClick={loadDriveSpreadsheets}
                disabled={isLoadingDrive}
                className="px-4 py-3 rounded-2xl border border-white/10 hover:border-emerald-500/40 text-xs font-semibold flex items-center gap-2 hover:bg-white/[0.04] transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingDrive ? 'animate-spin' : ''}`} />
                <span>Browse Drive</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Section 2: Choose / Connect Google Drive Spreadsheets */}
      {hasToken && (
        <div className={`p-6 sm:p-7 rounded-3xl ${cardClass}`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
            <div>
              <h3 className={`text-base font-bold ${textPrimary} flex items-center gap-2`}>
                <FolderSync className="w-4 h-4 text-emerald-500" />
                <span>Spreadsheets in Your Google Drive</span>
              </h3>
              <p className={`text-xs mt-0.5 ${textSecondary}`}>
                Select an existing spreadsheet from your Google Drive to connect
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  placeholder="Filter Drive sheets..."
                  value={searchDriveQuery}
                  onChange={(e) => setSearchDriveQuery(e.target.value)}
                  className={`pl-8 pr-3 py-1.5 rounded-xl text-xs w-48 border transition-all ${inputBg}`}
                />
              </div>
              <button
                onClick={loadDriveSpreadsheets}
                disabled={isLoadingDrive}
                title="Refresh Drive List"
                className="p-2 rounded-xl border border-white/10 hover:border-emerald-500/30 text-neutral-400 hover:text-white transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingDrive ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {isLoadingDrive ? (
            <div className="py-12 text-center text-xs text-neutral-400 flex flex-col items-center justify-center gap-2">
              <RefreshCw className="w-5 h-5 text-emerald-500 animate-spin" />
              <span>Loading spreadsheets from Google Drive...</span>
            </div>
          ) : filteredDriveSheets.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredDriveSheets.map(file => {
                const isSelected = sheetsConfig.spreadsheetId === file.id;
                return (
                  <div
                    key={file.id}
                    className={`p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                      isSelected 
                        ? 'bg-emerald-500/10 border-emerald-500/40 shadow-sm' 
                        : isLight 
                          ? 'bg-white hover:border-neutral-300 border-neutral-200' 
                          : 'bg-white/[0.03] hover:border-white/20 border-white/5'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-xl shrink-0 ${isSelected ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-500/10 text-emerald-500'}`}>
                        <FileSpreadsheet className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className={`text-xs font-semibold truncate ${textPrimary}`} title={file.name}>
                          {file.name}
                        </div>
                        {file.modifiedTime && (
                          <div className="text-[10px] text-neutral-400 mt-0.5">
                            Modified {new Date(file.modifiedTime).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/5">
                      {file.webViewLink && (
                        <a
                          href={file.webViewLink}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] text-neutral-400 hover:text-emerald-400 flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>View</span>
                        </a>
                      )}

                      {isSelected ? (
                        <span className="text-[11px] font-semibold text-emerald-500 flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          <span>Connected</span>
                        </span>
                      ) : (
                        <button
                          onClick={() => handleConnectSheet(file.id, file.name)}
                          className="px-3 py-1 rounded-lg text-xs font-medium bg-emerald-600/15 hover:bg-emerald-600 text-emerald-400 hover:text-white transition-all cursor-pointer"
                        >
                          Connect
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-neutral-400">
              No Google Spreadsheets found matching "{searchDriveQuery}".
            </div>
          )}

          {/* Connect via URL or ID input */}
          <div className="mt-6 pt-5 border-t border-white/10">
            <h4 className={`text-xs font-semibold ${textPrimary} mb-2 flex items-center gap-1.5`}>
              <LinkIcon className="w-3.5 h-3.5 text-neutral-400" />
              <span>Connect by Google Sheets URL or Spreadsheet ID</span>
            </h4>
            <div className="flex items-center gap-2 max-w-xl">
              <input
                type="text"
                value={customSheetInput}
                onChange={(e) => setCustomSheetInput(e.target.value)}
                placeholder="https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5n.../edit"
                className={`flex-1 px-3.5 py-2 rounded-xl text-xs border ${inputBg}`}
              />
              <button
                onClick={() => handleConnectSheet(customSheetInput)}
                disabled={!customSheetInput.trim() || isConnectingCustom}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold disabled:opacity-50 transition-colors cursor-pointer shrink-0"
              >
                {isConnectingCustom ? 'Verifying...' : 'Link Sheet'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Section 3: Data Preview & Columns Info */}
      <div className={`p-6 sm:p-7 rounded-3xl ${cardClass}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className={`text-base font-bold ${textPrimary}`}>
              Spreadsheet Schema & Preview
            </h3>
            <p className={`text-xs mt-0.5 ${textSecondary}`}>
              Structured columns mapped between local expenses and Google Sheets
            </p>
          </div>
          <span className="text-xs text-neutral-400">
            {expenses.length} transaction{expenses.length === 1 ? '' : 's'} ready to sync
          </span>
        </div>

        {/* Schema tags */}
        <div className="flex flex-wrap gap-2 mb-4">
          {[
            'Date (YYYY-MM-DD)', 
            'Merchant', 
            'Category', 
            `Amount (${settings.currencySymbol})`, 
            'Currency', 
            'Payment Method', 
            'Note', 
            'ID', 
            'Logged At'
          ].map((col, idx) => (
            <span
              key={idx}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border ${
                isLight ? 'bg-neutral-100 border-neutral-200 text-neutral-700' : 'bg-white/5 border-white/10 text-neutral-300'
              }`}
            >
              {col}
            </span>
          ))}
        </div>

        {/* Mini Preview Table */}
        <div className="overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full text-left text-xs">
            <thead className={isLight ? 'bg-neutral-100 text-neutral-600 font-semibold' : 'bg-white/5 text-neutral-400 font-semibold'}>
              <tr>
                <th className="px-3.5 py-2.5">Date</th>
                <th className="px-3.5 py-2.5">Merchant</th>
                <th className="px-3.5 py-2.5">Category</th>
                <th className="px-3.5 py-2.5">Amount</th>
                <th className="px-3.5 py-2.5">Payment</th>
                <th className="px-3.5 py-2.5">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {expenses.slice(0, 5).map(e => {
                const cat = categories.find(c => c.id === e.categoryId);
                return (
                  <tr key={e.id} className={isLight ? 'hover:bg-black/[0.02]' : 'hover:bg-white/[0.02]'}>
                    <td className="px-3.5 py-2 whitespace-nowrap text-neutral-400">
                      {new Date(e.transactionDate).toLocaleDateString()}
                    </td>
                    <td className={`px-3.5 py-2 font-medium ${textPrimary}`}>
                      {e.merchant}
                    </td>
                    <td className="px-3.5 py-2 text-neutral-400">
                      {cat?.name || 'Other'}
                    </td>
                    <td className="px-3.5 py-2 font-semibold text-emerald-500 whitespace-nowrap">
                      {settings.currencySymbol}{(e.amount / 100).toFixed(2)}
                    </td>
                    <td className="px-3.5 py-2 text-neutral-400">
                      {e.paymentMethod}
                    </td>
                    <td className="px-3.5 py-2 text-neutral-400 truncate max-w-[150px]">
                      {e.note || '-'}
                    </td>
                  </tr>
                );
              })}
              {expenses.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-neutral-500">
                    No transactions yet. Add your first expense to preview spreadsheet output.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MANDATORY USER CONFIRMATION MODAL FOR WORKSPACE MUTATIONS */}
      <AnimatePresence>
        {confirmModal && confirmModal.isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`w-full max-w-md p-6 rounded-3xl ${isLight ? 'bg-white text-neutral-900 shadow-2xl' : 'bg-[#151821] text-white border border-white/10 shadow-2xl'}`}
            >
              <div className="flex items-start gap-3.5 mb-4">
                <div className={`p-3 rounded-2xl shrink-0 ${confirmModal.actionDanger ? 'bg-red-500/15 text-red-400' : 'bg-emerald-500/15 text-emerald-400'}`}>
                  {confirmModal.type === 'push' ? (
                    <UploadCloud className="w-6 h-6" />
                  ) : (
                    <DownloadCloud className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <h3 className="text-lg font-bold">
                    {confirmModal.title}
                  </h3>
                  <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
                    {confirmModal.description}
                  </p>
                </div>
              </div>

              {confirmModal.details && confirmModal.details.length > 0 && (
                <div className={`p-3.5 rounded-2xl text-xs space-y-1.5 mb-5 ${isLight ? 'bg-neutral-100 text-neutral-700' : 'bg-white/5 text-neutral-300'}`}>
                  {confirmModal.details.map((detail, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <span className="text-emerald-500 font-bold">•</span>
                      <span>{detail}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmModal(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-neutral-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmModal.onConfirm}
                  className={`px-5 py-2.5 rounded-xl text-xs font-bold text-white shadow-lg transition-all cursor-pointer ${
                    confirmModal.actionDanger 
                      ? 'bg-red-600 hover:bg-red-500 shadow-red-600/25' 
                      : 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/25'
                  }`}
                >
                  {confirmModal.actionLabel}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

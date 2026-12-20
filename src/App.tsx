import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { collection, doc, limit, onSnapshot, query, where } from 'firebase/firestore';
import { LogOut } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnalyticsTab } from './components/AnalyticsTab';
import { AuthGate } from './components/AuthGate';
import { BudgetModal } from './components/BudgetModal';
import { BackgroundPaws, CatLogo } from './components/CatDecor';
import { CategoriesTab } from './components/CategoriesTab';
import { CategoryModal } from './components/CategoryModal';
import { ChatModal } from './components/ChatModal';
import { ConfirmModal } from './components/ConfirmModal';
import { DashboardTab } from './components/DashboardTab';
import { ErrorBoundary } from './components/ErrorBoundary';
import { InitialBalanceModal } from './components/InitialBalanceModal';
import { QuickParseModal } from './components/QuickParseModal';
import { RoutineModal } from './components/RoutineModal';
import { RoutineTab } from './components/RoutineTab';
import { InitialSavingModal, SavingEntryModal, SavingGoalModal } from './components/SavingModals';
import { SavingTab } from './components/SavingTab';
import { ToastContainer } from './components/ToastContainer';
import { TransactionModal } from './components/TransactionModal';
import { TransactionsTab } from './components/TransactionsTab';
import { WelcomeSeedCard } from './components/WelcomeSeedCard';
import {
  buildAiFinancialContext,
  buildMonthlyReportText,
  computeSavingProgress,
  computeWalletBalances,
  DEFAULT_INITIAL_BALANCES,
  DEFAULT_MONTHLY_BUDGET,
  formatMonthLabel,
  getCatGrowthStage,
  getCurrentMonthKey,
  getPlatformMeta,
  normalizePlatform,
  sanitizeImageUrl,
  sanitizeInitialBalances,
  shiftMonth,
} from './lib/constants';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './lib/firebase';
import {
  clearAllTransactions,
  countTransactionsForCategory,
  deleteCategoryAndReassign,
  deleteRoutineItem,
  deleteSavingGoalWithEntries,
  deleteTransaction,
  ensureUserProfile,
  recordRoutineRepurchase,
  recordSavingEntry,
  reorderCategories,
  resetDemoData,
  saveCategory,
  saveRoutineItem,
  saveSavingGoal,
  saveTransaction,
  seedInitialWorkspace,
  seedSampleRoutineItems,
  updateInitialBalances,
  updateInitialSavingBalance,
  updateMonthlyBudget,
  updateSoundEnabled,
} from './lib/firestoreService';
import { copyTextToClipboard, playCuteSound } from './lib/sound';
import {
  Category,
  InitialBalances,
  ParsedNotification,
  PaymentPlatform,
  RoutineItem,
  SavingEntry,
  SavingGoal,
  SavingVisualMode,
  TabId,
  ToastItem,
  Transaction,
  TransactionType,
  UserProfile,
} from './types/finance';

interface ConfirmState {
  open: boolean;
  title: string;
  message: string;
  okLabel: string;
  action: (() => Promise<void>) | null;
}

const NAV_ITEMS: Array<{ id: TabId; icon: string; label: string; mobileLabel: string }> = [
  { id: 'dashboard', icon: '🏠', label: 'Ringkasan', mobileLabel: 'Ringkas' },
  { id: 'transactions', icon: '📝', label: 'Rincian', mobileLabel: 'Rincian' },
  { id: 'routine', icon: '🔁', label: 'Rutin', mobileLabel: 'Rutin' },
  { id: 'savings', icon: '🫙', label: 'Tabungan', mobileLabel: 'Tabung' },
  { id: 'categories', icon: '🗂️', label: 'Kategori', mobileLabel: 'Kategori' },
  { id: 'analytics', icon: '📊', label: 'Analisis', mobileLabel: 'Analisis' },
];

function MeowBudgetApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [routineItems, setRoutineItems] = useState<RoutineItem[]>([]);
  const [allTransactions, setAllTransactions] = useState<Transaction[]>([]);
  const [savingGoals, setSavingGoals] = useState<SavingGoal[]>([]);
  const [savingEntries, setSavingEntries] = useState<SavingEntry[]>([]);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonthKey());
  const [txCategoryFilter, setTxCategoryFilter] = useState('all');
  const [txTypeFilter, setTxTypeFilter] = useState<'all' | 'expense' | 'income'>('all');
  const [txPlatformFilter, setTxPlatformFilter] = useState<'all' | PaymentPlatform>('all');
  const [txSearchQuery, setTxSearchQuery] = useState('');

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [repurchaseItem, setRepurchaseItem] = useState<RoutineItem | null>(null);
  const [prefillTxData, setPrefillTxData] = useState<ParsedNotification | null>(null);
  const [forcedCategoryId, setForcedCategoryId] = useState<string | null>(null);

  const [routineModalOpen, setRoutineModalOpen] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState<RoutineItem | null>(null);

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);

  const [savingGoalModalOpen, setSavingGoalModalOpen] = useState(false);
  const [editingSavingGoal, setEditingSavingGoal] = useState<SavingGoal | null>(null);
  const [savingEntryModalOpen, setSavingEntryModalOpen] = useState(false);
  const [activeEntryGoal, setActiveEntryGoal] = useState<SavingGoal | null>(null);
  const [activeEntryAction, setActiveEntryAction] = useState<'deposit' | 'withdraw'>('deposit');
  const [initialSavingModalOpen, setInitialSavingModalOpen] = useState(false);

  const [quickParseOpen, setQuickParseOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInitialPrompt, setChatInitialPrompt] = useState<string | null>(null);

  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [initialBalModalOpen, setInitialBalModalOpen] = useState(false);
  const [busySaving, setBusySaving] = useState(false);

  const [confirmState, setConfirmState] = useState<ConfirmState>({
    open: false,
    title: '',
    message: '',
    okLabel: 'Ya, Hapus',
    action: null,
  });

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastTimerRef = useRef<number[]>([]);

  // Surface Firestore snapshot errors cleanly to the ErrorBoundary
  if (asyncError) {
    throw asyncError;
  }

  const soundEnabled = profile?.soundEnabled ?? true;
  const monthlyBudget = profile?.monthlyBudget ?? DEFAULT_MONTHLY_BUDGET;
  const hasConfiguredInitialBalances = Boolean(profile?.initialBalances);
  const initialBalances = useMemo(
    () => (profile?.initialBalances ? sanitizeInitialBalances(profile.initialBalances) : DEFAULT_INITIAL_BALANCES),
    [profile?.initialBalances],
  );
  const initialSavingBalance = Math.max(0, Number(profile?.initialSavingBalance ?? 0));
  const walletBalanceValues = useMemo<Record<PaymentPlatform, number>>(() => {
    const summary = computeWalletBalances(initialBalances, allTransactions, savingEntries);
    return {
      seabank: summary.seabank.balance,
      gopay: summary.gopay.balance,
      cash: summary.cash.balance,
    };
  }, [initialBalances, allTransactions, savingEntries]);
  const transactions = useMemo(
    () => allTransactions.filter((tx) => tx.monthKey === selectedMonth),
    [allTransactions, selectedMonth],
  );
  const aiContextSummary = useMemo(
    () =>
      buildAiFinancialContext({
        selectedMonth,
        monthlyBudget,
        initialBalances,
        initialSavingBalance,
        categories,
        allTransactions,
        routineItems,
        savingGoals,
        savingEntries,
      }),
    [selectedMonth, monthlyBudget, initialBalances, initialSavingBalance, categories, allTransactions, routineItems, savingGoals, savingEntries],
  );

  const showToast = useCallback(
    (message: string, emoji = '🐾', variant: 'pink' | 'success' | 'error' = 'pink') => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, message, emoji, variant }]);
      const timer = window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 2700);
      toastTimerRef.current.push(timer);
    },
    [],
  );

  useEffect(() => {
    return () => {
      toastTimerRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const playSound = useCallback(
    (type: 'pop' | 'save' | 'delete' = 'pop') => {
      playCuteSound(soundEnabled, type);
    },
    [soundEnabled],
  );

  // Auth readiness gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser) {
        try {
          await ensureUserProfile(currentUser);
        } catch (err) {
          setAsyncError(err instanceof Error ? err : new Error(String(err)));
        }
      } else {
        setProfile(null);
        setProfileLoaded(false);
        setCategories([]);
        setRoutineItems([]);
        setAllTransactions([]);
        setSavingGoals([]);
        setSavingEntries([]);
      }
    });
    return unsubscribe;
  }, []);

  // Real-time listener: user profile & settings
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid) return;
    const path = `users/${uid}`;
    const unsubscribe = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setProfile({
            uid: String(d.uid || uid),
            email: String(d.email || user?.email || ''),
            displayName: String(d.displayName || user?.displayName || ''),
            monthlyBudget: Number(d.monthlyBudget ?? DEFAULT_MONTHLY_BUDGET),
            soundEnabled: typeof d.soundEnabled === 'boolean' ? d.soundEnabled : true,
            seeded: Boolean(d.seeded),
            initialBalances:
              d.initialBalances && typeof d.initialBalances === 'object'
                ? sanitizeInitialBalances(d.initialBalances as Partial<InitialBalances>)
                : undefined,
            initialSavingBalance: Number.isFinite(Number(d.initialSavingBalance))
              ? Math.max(0, Number(d.initialSavingBalance))
              : 0,
          });
        }
        setProfileLoaded(true);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, path);
        } catch (wrapped) {
          setAsyncError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      },
    );
    return unsubscribe;
  }, [authReady, uid, user?.email, user?.displayName]);

  // Real-time listener: categories
  useEffect(() => {
    if (!authReady || !uid) return;
    const path = `users/${uid}/categories`;
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(100));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list: Category[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ownerId: String(data.ownerId || uid),
              name: String(data.name || ''),
              emoji: String(data.emoji || '🐾'),
              imageUrl: sanitizeImageUrl(data.imageUrl),
              desc: String(data.desc || ''),
              limit: Number(data.limit || 0),
              paletteIndex: Number(data.paletteIndex || 0),
              sortOrder: Number(data.sortOrder || 0),
            };
          })
          .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
        setCategories(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (wrapped) {
          setAsyncError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      },
    );
    return unsubscribe;
  }, [authReady, uid]);

  // Real-time listener: all user transactions (bounded) for accurate wallet balances & fast month switching
  useEffect(() => {
    if (!authReady || !uid) return;
    const path = `users/${uid}/transactions`;
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(1000),
    );
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list: Transaction[] = snap.docs
          .map((d) => {
            const data = d.data();
            const safeDate = String(data.date || '');
            return {
              id: d.id,
              ownerId: String(data.ownerId || uid),
              type: (data.type === 'income' ? 'income' : 'expense') as TransactionType,
              title: String(data.title || ''),
              amount: Number(data.amount || 0),
              categoryId: String(data.categoryId || ''),
              platform: normalizePlatform(data.platform),
              imageUrl: sanitizeImageUrl(data.imageUrl),
              date: safeDate,
              monthKey: String(data.monthKey || safeDate.slice(0, 7)),
              store: String(data.store || ''),
              note: String(data.note || ''),
            };
          })
          .sort(
            (a, b) =>
              b.date.localeCompare(a.date) || b.id.localeCompare(a.id),
          );
        setAllTransactions(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (wrapped) {
          setAsyncError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      },
    );
    return unsubscribe;
  }, [authReady, uid]);

  // Real-time listener: recurring routine items
  useEffect(() => {
    if (!authReady || !uid) return;
    const path = `users/${uid}/routineItems`;
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(150));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list: RoutineItem[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ownerId: String(data.ownerId || uid),
              title: String(data.title || ''),
              defaultAmount: Number(data.defaultAmount || 0),
              categoryId: String(data.categoryId || ''),
              platform: normalizePlatform(data.platform),
              imageUrl: sanitizeImageUrl(data.imageUrl),
              store: String(data.store || ''),
              note: String(data.note || ''),
              intervalMonths: Number(data.intervalMonths || 1),
              lastPurchasedDate: String(data.lastPurchasedDate || ''),
            };
          })
          .sort((a, b) => a.title.localeCompare(b.title));
        setRoutineItems(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (wrapped) {
          setAsyncError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      },
    );
    return unsubscribe;
  }, [authReady, uid]);

  // Real-time listener: saving goals
  useEffect(() => {
    if (!authReady || !uid) return;
    const path = `users/${uid}/savingGoals`;
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list: SavingGoal[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ownerId: String(data.ownerId || uid),
              title: String(data.title || ''),
              targetAmount: Number(data.targetAmount || 0),
              currentAmount: Number(data.currentAmount || 0),
              emoji: String(data.emoji || '🫙'),
              visualMode: (data.visualMode === 'cat' ? 'cat' : 'jar') as SavingVisualMode,
              paletteIndex: Number(data.paletteIndex || 0),
              note: String(data.note || ''),
            };
          })
          .sort((a, b) => a.title.localeCompare(b.title));
        setSavingGoals(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (wrapped) {
          setAsyncError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      },
    );
    return unsubscribe;
  }, [authReady, uid]);

  // Real-time listener: saving entries
  useEffect(() => {
    if (!authReady || !uid) return;
    const path = `users/${uid}/savingEntries`;
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(300));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list: SavingEntry[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ownerId: String(data.ownerId || uid),
              goalId: String(data.goalId || ''),
              action: (data.action === 'withdraw' ? 'withdraw' : 'deposit') as 'deposit' | 'withdraw',
              amount: Number(data.amount || 0),
              platform: normalizePlatform(data.platform),
              date: String(data.date || ''),
              note: String(data.note || ''),
            };
          })
          .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
        setSavingEntries(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (wrapped) {
          setAsyncError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      },
    );
    return unsubscribe;
  }, [authReady, uid]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Login dibatalkan. Silakan coba klik tombol masuk lagi.');
      } else if (msg.includes('popup-blocked')) {
        setAuthError('Pop-up login diblokir browser. Izinkan pop-up untuk halaman ini lalu coba lagi.');
      } else {
        setAuthError('Gagal masuk dengan akun Google. Coba lagi sebentar ya.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    playSound('pop');
    await signOut(auth);
  };

  const openConfirm = (
    title: string,
    message: string,
    okLabel: string,
    action: () => Promise<void>,
  ) => {
    setConfirmState({ open: true, title, message, okLabel, action });
  };

  const closeConfirm = () => {
    if (busySaving) return;
    setConfirmState((prev) => ({ ...prev, open: false, action: null }));
  };

  const runConfirmedAction = async () => {
    if (!confirmState.action) return;
    setBusySaving(true);
    try {
      await confirmState.action();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menjalankan aksi', '😿', 'error');
    } finally {
      setBusySaving(false);
      setConfirmState({ open: false, title: '', message: '', okLabel: 'Ya, Hapus', action: null });
    }
  };

  const handleSeed = async (includeDemo: boolean, startBalances: InitialBalances) => {
    if (!uid) return;
    setBusySaving(true);
    try {
      await seedInitialWorkspace(uid, includeDemo, startBalances);
      playSound('save');
      showToast(
        includeDemo ? 'Data contoh & saldo awal siap! Selamat mencatat meow!' : 'Saldo awal & kategori bawaan siap digunakan!',
        '🎀',
        'success',
      );
    } catch {
      showToast('Gagal menyiapkan data awal, coba lagi ya', '😿', 'error');
    } finally {
      setBusySaving(false);
    }
  };

  const handleSaveInitialBalances = async (balances: InitialBalances) => {
    if (!uid) return;
    setBusySaving(true);
    try {
      await updateInitialBalances(uid, balances);
      playSound('save');
      setInitialBalModalOpen(false);
      showToast('Saldo awal dompet berhasil disimpan!', '👛', 'success');
    } catch {
      showToast('Gagal menyimpan saldo awal dompet', '😿', 'error');
    } finally {
      setBusySaving(false);
    }
  };

  const handleToggleSound = async () => {
    if (!uid) return;
    const next = !soundEnabled;
    if (next) playCuteSound(true, 'save');
    try {
      await updateSoundEnabled(uid, next);
      showToast(next ? 'Efek suara diaktifkan' : 'Efek suara dimatikan', next ? '🔔' : '🔕');
    } catch {
      showToast('Gagal menyimpan preferensi suara', '😿', 'error');
    }
  };

  const handleSaveBudget = async (newBudget: number) => {
    if (!uid) return;
    setBusySaving(true);
    try {
      await updateMonthlyBudget(uid, newBudget);
      playSound('save');
      setBudgetModalOpen(false);
      showToast('Limit bulanan berhasil diperbarui!', '💰', 'success');
    } catch {
      showToast('Gagal menyimpan limit bulanan', '😿', 'error');
    } finally {
      setBusySaving(false);
    }
  };

  const handleSaveTransaction = async (payload: {
    id?: string;
    type: TransactionType;
    title: string;
    amount: number;
    categoryId: string;
    platform: PaymentPlatform;
    imageUrl: string;
    date: string;
    store: string;
    note: string;
    saveAsRoutine?: boolean;
    syncTemplatePrice?: boolean;
  }) => {
    if (!uid) return;
    setBusySaving(true);
    try {
      if (repurchaseItem) {
        await recordRoutineRepurchase(
          uid,
          repurchaseItem,
          {
            type: 'expense',
            title: payload.title,
            amount: payload.amount,
            categoryId: payload.categoryId,
            platform: payload.platform,
            imageUrl: payload.imageUrl,
            date: payload.date,
            store: payload.store,
            note: payload.note,
          },
          Boolean(payload.syncTemplatePrice),
        );
      } else {
        await saveTransaction(uid, {
          id: payload.id,
          type: payload.type,
          title: payload.title,
          amount: payload.amount,
          categoryId: payload.categoryId,
          platform: payload.platform,
          imageUrl: payload.imageUrl,
          date: payload.date,
          store: payload.store,
          note: payload.note,
        });

        if (payload.saveAsRoutine && payload.type === 'expense' && payload.categoryId) {
          const alreadyExists = routineItems.some(
            (r) =>
              r.categoryId === payload.categoryId &&
              r.title.trim().toLowerCase() === payload.title.trim().toLowerCase(),
          );
          if (!alreadyExists) {
            await saveRoutineItem(uid, {
              title: payload.title,
              defaultAmount: payload.amount,
              categoryId: payload.categoryId,
              platform: payload.platform,
              imageUrl: payload.imageUrl,
              store: payload.store,
              note: payload.note,
              intervalMonths: 1,
              lastPurchasedDate: payload.date,
            });
          }
        }
      }

      if (payload.date.length >= 7 && payload.date.slice(0, 7) !== selectedMonth) {
        setSelectedMonth(payload.date.slice(0, 7));
      }
      playSound('save');
      setTxModalOpen(false);
      setEditingTx(null);
      setRepurchaseItem(null);
      setPrefillTxData(null);
      setForcedCategoryId(null);
      showToast(
        repurchaseItem
          ? 'Re-purchase berhasil dicatat meow!'
          : payload.id
            ? 'Catatan berhasil diperbarui!'
            : payload.saveAsRoutine
              ? 'Catatan & template rutin tersimpan!'
              : 'Catatan baru tersimpan meow!',
        repurchaseItem ? '🛍️' : payload.id ? '✨' : '🐾',
        'success',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan transaksi', '😿', 'error');
    } finally {
      setBusySaving(false);
    }
  };

  const handleSaveExistingAsRoutine = async (tx: Transaction) => {
    if (!uid || tx.type !== 'expense' || !tx.categoryId) return;
    const alreadyExists = routineItems.some(
      (r) =>
        r.categoryId === tx.categoryId &&
        r.title.trim().toLowerCase() === tx.title.trim().toLowerCase(),
    );
    if (alreadyExists) {
      showToast(`"${tx.title}" sudah ada di daftar Keperluan Rutin!`, 'ℹ️');
      return;
    }
    setBusySaving(true);
    try {
      await saveRoutineItem(uid, {
        title: tx.title,
        defaultAmount: tx.amount,
        categoryId: tx.categoryId,
        platform: normalizePlatform(tx.platform),
        imageUrl: sanitizeImageUrl(tx.imageUrl),
        store: tx.store,
        note: tx.note,
        intervalMonths: 1,
        lastPurchasedDate: tx.date,
      });
      playSound('save');
      showToast(`"${tx.title}" ditambahkan ke Keperluan Rutin!`, '🔁', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan ke rutin', '😿', 'error');
    } finally {
      setBusySaving(false);
    }
  };

  const handleSaveRoutineItem = async (payload: {
    id?: string;
    title: string;
    defaultAmount: number;
    categoryId: string;
    platform: PaymentPlatform;
    imageUrl: string;
    store: string;
    note: string;
    intervalMonths: number;
  }) => {
    if (!uid) return;
    setBusySaving(true);
    try {
      await saveRoutineItem(uid, payload);
      playSound('save');
      setRoutineModalOpen(false);
      setEditingRoutine(null);
      setForcedCategoryId(null);
      showToast(
        payload.id ? 'Keperluan rutin diperbarui!' : 'Keperluan rutin ditambahkan!',
        '🔁',
        'success',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan barang rutin', '😿', 'error');
    } finally {
      setBusySaving(false);
    }
  };

  const handleRequestDeleteRoutine = (item: RoutineItem) => {
    if (!uid) return;
    openConfirm(
      'Hapus dari Daftar Rutin?',
      `"${item.title}" akan dihapus dari daftar keperluan rutin. Riwayat transaksi lamamu tetap aman.`,
      'Ya, Hapus',
      async () => {
        await deleteRoutineItem(uid, item.id);
        playSound('delete');
        showToast('Barang rutin telah dihapus', '🗑️');
      },
    );
  };

  const handleSeedSampleRoutines = async () => {
    if (!uid) return;
    setBusySaving(true);
    try {
      await seedSampleRoutineItems(uid, categories);
      playSound('save');
      showToast('Contoh keperluan rutin berhasil dimuat!', '✨', 'success');
    } catch {
      showToast('Gagal memuat contoh rutin', '😿', 'error');
    } finally {
      setBusySaving(false);
    }
  };

  const handleRequestDeleteTx = (tx: Transaction) => {
    if (!uid) return;
    openConfirm(
      'Hapus Catatan Ini?',
      'Catatan yang dihapus tidak bisa dikembalikan ya meow.',
      'Ya, Hapus',
      async () => {
        await deleteTransaction(uid, tx.id);
        playSound('delete');
        setTxModalOpen(false);
        setEditingTx(null);
        showToast('Catatan telah dihapus', '🗑️');
      },
    );
  };

  const handleSaveCategory = async (payload: {
    id?: string;
    name: string;
    desc: string;
    limit: number;
    emoji: string;
    imageUrl: string;
    paletteIndex: number;
  }) => {
    if (!uid) return;
    setBusySaving(true);
    try {
      const nextSort = payload.id
        ? editingCat?.sortOrder ?? categories.length
        : categories.length > 0
          ? Math.max(...categories.map((c) => c.sortOrder)) + 1
          : 0;
      const savedId = await saveCategory(uid, { ...payload, sortOrder: nextSort });
      if (!payload.id && (txModalOpen || routineModalOpen)) {
        setForcedCategoryId(savedId);
      }
      playSound('save');
      setCatModalOpen(false);
      setEditingCat(null);
      showToast(
        payload.id
          ? `Kategori "${payload.name}" berhasil diedit!`
          : `Kategori "${payload.name}" ditambahkan!`,
        '🎀',
        'success',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan kategori', '😿', 'error');
    } finally {
      setBusySaving(false);
    }
  };

  const handleReorderCategories = async (ordered: Category[]) => {
    if (!uid) return;
    const prev = categories;
    const withNewOrder = ordered.map((cat, idx) => ({ ...cat, sortOrder: idx }));
    setCategories(withNewOrder);
    playSound('pop');
    try {
      await reorderCategories(
        uid,
        withNewOrder.map((c) => c.id),
      );
      showToast('Urutan kategori disimpan!', '✨', 'success');
    } catch {
      setCategories(prev);
      showToast('Gagal menyimpan urutan kategori', '😿', 'error');
    }
  };

  const handleRequestDeleteCategory = async (cat: Category) => {
    if (!uid) return;
    if (categories.length <= 1) {
      showToast('Minimal harus ada 1 kategori yang tersisa meow!', '😿', 'error');
      return;
    }
    const fallbackCat = categories.find((c) => c.id !== cat.id);
    if (!fallbackCat) return;

    let affectedCount = 0;
    try {
      affectedCount = await countTransactionsForCategory(uid, cat.id);
    } catch {
      affectedCount = transactions.filter((t) => t.categoryId === cat.id).length;
    }

    const msg =
      affectedCount > 0
        ? `Ada ${affectedCount} transaksi di kategori "${cat.name}". Semuanya akan otomatis dipindahkan ke "${fallbackCat.name}".`
        : `Kategori "${cat.name}" akan dihapus permanen.`;

    openConfirm('Hapus Kategori?', msg, 'Ya, Hapus', async () => {
      await deleteCategoryAndReassign(uid, cat.id, fallbackCat.id);
      if (txCategoryFilter === cat.id) setTxCategoryFilter('all');
      playSound('delete');
      showToast(`Kategori "${cat.name}" telah dihapus`, '🗑️');
    });
  };

  const handleCopyReport = () => {
    const report = buildMonthlyReportText(selectedMonth, monthlyBudget, categories, transactions);
    const ok = copyTextToClipboard(report);
    if (ok) {
      playSound('save');
      showToast('Rekap berhasil disalin! Siap ditempel ke WhatsApp/Catatan', '📋', 'success');
    } else {
      showToast('Gagal menyalin teks, coba lagi ya', '😿', 'error');
    }
  };

  const handleDownloadCsv = () => {
    try {
      if (transactions.length === 0) {
        showToast('Belum ada transaksi untuk diunduh di bulan ini', '😿', 'error');
        return;
      }
      const headers = ['Tanggal', 'Tipe', 'Platform', 'Kategori', 'Nama Item', 'Nominal', 'Toko/Provider', 'Catatan Rinci'];
      const csvCell = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;

      const rows = transactions.map((tx) => {
        const catName =
          tx.type === 'income'
            ? 'Pemasukan'
            : categories.find((c) => c.id === tx.categoryId)?.name || 'Lainnya';
        const platformLabel = getPlatformMeta(tx.platform).label;
        return [
          tx.date,
          tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
          platformLabel,
          catName,
          tx.title,
          tx.amount,
          tx.store || '',
          tx.note || '',
        ]
          .map(csvCell)
          .join(',');
      });

      const csvContent = '\uFEFF' + [headers.map(csvCell).join(','), ...rows].join('\r\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `MeowBudget_${selectedMonth}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      playSound('save');
      showToast('File CSV berhasil diunduh!', '📥', 'success');
    } catch {
      showToast('Gagal membuat file CSV di browser ini', '😿', 'error');
    }
  };

  const handleClearAllTransactions = () => {
    if (!uid) return;
    openConfirm(
      'Kosongkan Semua Transaksi?',
      'Semua catatan pemasukan & pengeluaran akan dihapus agar kamu bisa mulai bersih. Kategori kustommu tetap aman.',
      'Ya, Kosongkan',
      async () => {
        await clearAllTransactions(uid);
        playSound('delete');
        showToast('Semua transaksi dikosongkan. Siap mulai baru!', '✨');
      },
    );
  };

  const handleResetDemo = () => {
    if (!uid) return;
    openConfirm(
      'Muat Ulang Data Contoh?',
      'Ini akan mengembalikan kategori bawaan & data contoh skincare, bodycare, haircare, dan pulsa.',
      'Ya, Reset',
      async () => {
        await resetDemoData(uid, categories, transactions);
        setSelectedMonth(getCurrentMonthKey());
        setTxCategoryFilter('all');
        setTxPlatformFilter('all');
        playSound('save');
        showToast('Data contoh berhasil dimuat ulang!', '🐱', 'success');
      },
    );
  };

  const handleSaveInitialSavingBalance = async (amount: number) => {
    if (!uid) return;
    setBusySaving(true);
    try {
      await updateInitialSavingBalance(uid, amount);
      playSound('save');
      setInitialSavingModalOpen(false);
      showToast('Saldo awal tabungan disimpan!', '🏦', 'success');
    } catch {
      showToast('Gagal menyimpan saldo awal tabungan', '😿', 'error');
    } finally {
      setBusySaving(false);
    }
  };

  const handleSaveSavingGoal = async (payload: {
    id?: string;
    title: string;
    targetAmount: number;
    currentAmount?: number;
    emoji: string;
    visualMode: SavingVisualMode;
    paletteIndex: number;
    note: string;
  }) => {
    if (!uid) return;
    setBusySaving(true);
    try {
      await saveSavingGoal(uid, payload);
      playSound('save');
      setSavingGoalModalOpen(false);
      setEditingSavingGoal(null);
      showToast(
        payload.id ? 'Celengan tabungan diperbarui!' : 'Celengan tabungan baru dibuat!',
        payload.visualMode === 'cat' ? '🐱' : '🫙',
        'success',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan celengan tabungan', '😿', 'error');
    } finally {
      setBusySaving(false);
    }
  };

  const handleSaveSavingEntry = async (payload: {
    action: 'deposit' | 'withdraw';
    amount: number;
    platform: PaymentPlatform;
    date: string;
    note: string;
  }) => {
    if (!uid || !activeEntryGoal) return;
    setBusySaving(true);
    try {
      const beforeProg = computeSavingProgress(
        activeEntryGoal.currentAmount,
        activeEntryGoal.targetAmount,
      );
      const beforeStage = getCatGrowthStage(beforeProg.percent);
      const nextAmount = await recordSavingEntry(
        uid,
        activeEntryGoal.id,
        activeEntryGoal.currentAmount,
        payload,
      );
      const afterProg = computeSavingProgress(nextAmount, activeEntryGoal.targetAmount);
      const afterStage = getCatGrowthStage(afterProg.percent);

      playSound('save');
      setSavingEntryModalOpen(false);
      setActiveEntryGoal(null);

      const platLabel = getPlatformMeta(payload.platform).label;
      if (payload.action === 'deposit' && activeEntryGoal.visualMode === 'cat' && afterStage.level > beforeStage.level) {
        showToast(
          `Transfer dari ${platLabel} sukses! Kucingmu naik ke LV.${afterStage.level} (${afterStage.name})!`,
          afterStage.badgeEmoji,
          'success',
        );
      } else if (payload.action === 'deposit' && afterProg.hasTarget && afterProg.percent >= 100 && beforeProg.percent < 100) {
        showToast(`Selamat! Target "${activeEntryGoal.title}" tercapai 100%!`, '🎉', 'success');
      } else {
        showToast(
          payload.action === 'deposit'
            ? `Transfer dari ${platLabel} ke Tabungan tercatat!`
            : `Penarikan Tabungan ke ${platLabel} tercatat!`,
          payload.action === 'deposit' ? '🪙' : '💸',
          'success',
        );
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan mutasi tabungan', '😿', 'error');
    } finally {
      setBusySaving(false);
    }
  };

  const handleRequestDeleteSavingGoal = (goal: SavingGoal) => {
    if (!uid) return;
    openConfirm(
      'Hapus Target Tabungan?',
      `"${goal.title}" beserta riwayat setor/tariknya akan dihapus permanen.`,
      'Ya, Hapus',
      async () => {
        await deleteSavingGoalWithEntries(uid, goal.id);
        playSound('delete');
        showToast('Target tabungan telah dihapus', '🗑️');
      },
    );
  };

  const handleAskAi = (prompt: string) => {
    playSound('pop');
    setChatInitialPrompt(prompt);
    setChatOpen(true);
  };

  const handleParsedNotification = (data: ParsedNotification) => {
    playSound('save');
    setQuickParseOpen(false);
    setEditingTx(null);
    setRepurchaseItem(null);
    setForcedCategoryId(null);
    setPrefillTxData(data);
    setTxModalOpen(true);
    showToast('Rincian pesanan terbaca! Cek & tekan simpan ya.', '⚡', 'success');
  };

  const openAddTransaction = () => {
    playSound('pop');
    setEditingTx(null);
    setRepurchaseItem(null);
    setPrefillTxData(null);
    setForcedCategoryId(null);
    setTxModalOpen(true);
  };

  const openEditTransaction = (tx: Transaction) => {
    playSound('pop');
    setEditingTx(tx);
    setRepurchaseItem(null);
    setPrefillTxData(null);
    setForcedCategoryId(null);
    setTxModalOpen(true);
  };

  const openRepurchaseModal = (item: RoutineItem) => {
    playSound('pop');
    setEditingTx(null);
    setRepurchaseItem(item);
    setPrefillTxData(null);
    setForcedCategoryId(null);
    setTxModalOpen(true);
  };

  const openAddRoutine = () => {
    playSound('pop');
    setEditingRoutine(null);
    setForcedCategoryId(null);
    setRoutineModalOpen(true);
  };

  const openEditRoutine = (item: RoutineItem) => {
    playSound('pop');
    setEditingRoutine(item);
    setForcedCategoryId(null);
    setRoutineModalOpen(true);
  };

  const openAddCategory = () => {
    playSound('pop');
    setEditingCat(null);
    setCatModalOpen(true);
  };

  const openEditCategory = (cat: Category) => {
    playSound('pop');
    setEditingCat(cat);
    setCatModalOpen(true);
  };

  const switchTab = (tab: TabId) => {
    playSound('pop');
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const displayEmail = useMemo(() => user?.email || profile?.email || '', [user?.email, profile?.email]);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="glass-card rounded-3xl px-8 py-6 text-center space-y-3 shadow-pastel">
          <div className="text-4xl animate-float">🐱</div>
          <p className="font-display font-bold text-berry-700">Menyiapkan MeowBudget...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthGate onSignIn={handleSignIn} signingIn={signingIn} error={authError} />;
  }

  return (
    <div className="min-h-screen overflow-x-hidden pb-28 md:pb-12 relative">
      <BackgroundPaws />

      <div className="relative z-10 max-w-5xl mx-auto px-4 pt-4 sm:pt-6">
        {/* Header */}
        <header className="flex flex-col gap-4 mb-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <CatLogo />
              <div className="min-w-0">
                <h1 className="font-display text-xl sm:text-2xl font-bold text-berry-700 leading-tight truncate">
                  MeowBudget <span className="text-pink-400">🐾</span>
                </h1>
                <p className="text-xs sm:text-sm font-semibold text-pink-500 truncate">
                  {displayEmail || 'Catatan Keuangan Aesthetic & Rinci'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                title="Catat cepat dari screenshot / rincian pesanan Shopee"
                onClick={() => {
                  playSound('pop');
                  setQuickParseOpen(true);
                }}
                className="btn-cute h-10 px-2.5 sm:px-3 rounded-2xl glass-card shadow-soft flex items-center justify-center gap-1 text-amber-600 hover:bg-amber-50 text-xs font-bold"
              >
                <span className="text-base leading-none">⚡</span>
                <span className="hidden sm:inline">Cepat</span>
              </button>

              <button
                type="button"
                title="Diskusi keuangan bareng MeowBot"
                aria-label="Buka MeowBot"
                onClick={() => {
                  playSound('pop');
                  setChatOpen(true);
                }}
                className="btn-cute h-10 px-2.5 sm:px-3 rounded-2xl glass-card shadow-soft flex items-center justify-center gap-1 text-berry-700 hover:bg-pink-50 text-xs font-bold"
              >
                <span className="text-base leading-none">🐱</span>
                <span className="hidden sm:inline">MeowBot</span>
              </button>

              <button
                type="button"
                title="Efek suara lembut"
                onClick={() => void handleToggleSound()}
                className="btn-cute w-10 h-10 rounded-2xl glass-card shadow-soft flex items-center justify-center text-pink-500 hover:bg-pink-50"
              >
                <span className="text-lg">{soundEnabled ? '🔔' : '🔕'}</span>
              </button>

              <button
                type="button"
                title="Keluar akun"
                onClick={() => void handleSignOut()}
                className="btn-cute w-10 h-10 rounded-2xl glass-card shadow-soft flex items-center justify-center text-pink-500 hover:bg-rose-50 hover:text-rose-500"
              >
                <LogOut className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={openAddTransaction}
                className="btn-cute hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-pink-400 via-pink-500 to-rose-400 text-white font-display font-semibold shadow-pastel hover:brightness-105"
              >
                <span className="text-lg leading-none">+</span>
                <span>Catat Transaksi</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Desktop Nav */}
            <nav
              className="hidden md:flex items-center gap-1.5 glass-card p-1.5 rounded-2xl shadow-soft"
              aria-label="Navigasi Utama"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => switchTab(item.id)}
                    className={`btn-cute px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-gradient-to-r from-pink-400 to-rose-400 text-white shadow-sm'
                        : 'text-pink-500 hover:bg-pink-50'
                    }`}
                  >
                    <span>{item.icon}</span> {item.label}
                  </button>
                );
              })}
            </nav>

            {/* Month Picker */}
            <div className="flex items-center justify-between sm:justify-end gap-2 glass-card px-2 py-1.5 rounded-2xl shadow-soft w-full sm:w-auto">
              <button
                type="button"
                aria-label="Bulan sebelumnya"
                onClick={() => {
                  setSelectedMonth((prev) => shiftMonth(prev, -1));
                  playSound('pop');
                }}
                className="btn-cute w-9 h-9 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-600 flex items-center justify-center font-bold"
              >
                ‹
              </button>
              <div className="flex items-center gap-1.5 px-2">
                <span className="text-sm">📅</span>
                <span className="font-display font-semibold text-sm sm:text-base text-berry-700 whitespace-nowrap">
                  {formatMonthLabel(selectedMonth)}
                </span>
              </div>
              <button
                type="button"
                aria-label="Bulan berikutnya"
                onClick={() => {
                  setSelectedMonth((prev) => shiftMonth(prev, 1));
                  playSound('pop');
                }}
                className="btn-cute w-9 h-9 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-600 flex items-center justify-center font-bold"
              >
                ›
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main>
          {!profileLoaded || !profile ? (
            <div className="glass-card rounded-3xl p-10 text-center space-y-2 shadow-soft">
              <div className="text-4xl animate-float">🐾</div>
              <p className="text-sm font-bold text-pink-400">Memuat catatanmu...</p>
            </div>
          ) : !profile.seeded && categories.length === 0 ? (
            <WelcomeSeedCard
              email={displayEmail}
              busy={busySaving}
              onStartWithDemo={(bal) => void handleSeed(true, bal)}
              onStartClean={(bal) => void handleSeed(false, bal)}
            />
          ) : activeTab === 'dashboard' ? (
            <DashboardTab
              selectedMonth={selectedMonth}
              monthlyBudget={monthlyBudget}
              initialBalances={initialBalances}
              initialSavingBalance={initialSavingBalance}
              hasConfiguredInitialBalances={hasConfiguredInitialBalances}
              categories={categories}
              routineItems={routineItems}
              savingGoals={savingGoals}
              savingEntries={savingEntries}
              transactions={transactions}
              allTransactions={allTransactions}
              onEditBudget={() => {
                playSound('pop');
                setBudgetModalOpen(true);
              }}
              onEditInitialBalances={() => {
                playSound('pop');
                setInitialBalModalOpen(true);
              }}
              onSelectCategory={(catId) => {
                setTxCategoryFilter(catId);
                setTxPlatformFilter('all');
                switchTab('transactions');
              }}
              onSelectPlatform={(platform) => {
                setTxPlatformFilter(platform);
                setTxCategoryFilter('all');
                switchTab('transactions');
              }}
              onGoSavings={() => switchTab('savings')}
              onGoCategories={() => switchTab('categories')}
              onGoRoutine={() => switchTab('routine')}
              onGoAllTransactions={() => switchTab('transactions')}
              onAddTransaction={openAddTransaction}
              onEditTransaction={openEditTransaction}
            />
          ) : activeTab === 'transactions' ? (
            <TransactionsTab
              categories={categories}
              transactions={transactions}
              searchQuery={txSearchQuery}
              onSearchChange={setTxSearchQuery}
              typeFilter={txTypeFilter}
              onTypeFilterChange={setTxTypeFilter}
              platformFilter={txPlatformFilter}
              onPlatformFilterChange={(p) => {
                playSound('pop');
                setTxPlatformFilter(p);
              }}
              categoryFilter={txCategoryFilter}
              onCategoryFilterChange={(id) => {
                playSound('pop');
                setTxCategoryFilter(id);
              }}
              onCopyReport={handleCopyReport}
              onEditTransaction={openEditTransaction}
            />
          ) : activeTab === 'routine' ? (
            <RoutineTab
              selectedMonth={selectedMonth}
              categories={categories}
              routineItems={routineItems}
              monthTransactions={transactions}
              busy={busySaving}
              onAddRoutine={openAddRoutine}
              onEditRoutine={openEditRoutine}
              onDeleteRoutine={handleRequestDeleteRoutine}
              onRepurchase={openRepurchaseModal}
              onSeedSampleRoutines={() => void handleSeedSampleRoutines()}
            />
          ) : activeTab === 'savings' ? (
            <SavingTab
              initialSavingBalance={initialSavingBalance}
              savingGoals={savingGoals}
              savingEntries={savingEntries}
              busy={busySaving}
              onEditInitialSavingBalance={() => {
                playSound('pop');
                setInitialSavingModalOpen(true);
              }}
              onAddGoal={() => {
                playSound('pop');
                setEditingSavingGoal(null);
                setSavingGoalModalOpen(true);
              }}
              onEditGoal={(goal) => {
                playSound('pop');
                setEditingSavingGoal(goal);
                setSavingGoalModalOpen(true);
              }}
              onDeleteGoal={handleRequestDeleteSavingGoal}
              onOpenEntry={(goal, action) => {
                playSound('pop');
                setActiveEntryGoal(goal);
                setActiveEntryAction(action);
                setSavingEntryModalOpen(true);
              }}
            />
          ) : activeTab === 'categories' ? (
            <CategoriesTab
              categories={categories}
              monthTransactions={transactions}
              onAddCategory={openAddCategory}
              onEditCategory={openEditCategory}
              onDeleteCategory={(cat) => void handleRequestDeleteCategory(cat)}
              onReorderCategories={(ordered) => void handleReorderCategories(ordered)}
            />
          ) : (
            <AnalyticsTab
              selectedMonth={selectedMonth}
              monthlyBudget={monthlyBudget}
              categories={categories}
              monthTransactions={transactions}
              allTransactions={allTransactions}
              onSelectMonth={(mk) => {
                playSound('pop');
                setSelectedMonth(mk);
              }}
              onAskAi={handleAskAi}
              onDownloadCsv={handleDownloadCsv}
              onCopySummary={handleCopyReport}
              onClearAllTransactions={handleClearAllTransactions}
              onResetDemo={handleResetDemo}
            />
          )}
        </main>
      </div>

      {/* Mobile Floating Action Button */}
      <button
        type="button"
        aria-label="Tambah transaksi baru"
        onClick={openAddTransaction}
        className="btn-cute sm:hidden fixed right-4 bottom-20 z-40 w-14 h-14 rounded-full bg-gradient-to-br from-pink-400 to-rose-500 text-white shadow-pastel border-2 border-white flex items-center justify-center text-3xl font-bold leading-none"
      >
        +
      </button>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t-2 border-pink-100 px-1 py-2 shadow-lg">
        <div className="grid grid-cols-6 gap-0.5 max-w-md mx-auto">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id)}
                className={`btn-cute py-2 px-0.5 rounded-2xl flex flex-col items-center gap-0.5 text-[9px] font-bold ${
                  isActive
                    ? 'bg-gradient-to-r from-pink-400 to-rose-400 text-white shadow-sm'
                    : 'text-pink-500 hover:bg-pink-50'
                }`}
              >
                <span className="text-base leading-none">{item.icon}</span>
                <span className="truncate max-w-full">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      <TransactionModal
        open={txModalOpen}
        existingTx={editingTx}
        repurchaseItem={repurchaseItem}
        prefillData={prefillTxData}
        categories={categories}
        selectedMonth={selectedMonth}
        defaultCategoryFilter={txCategoryFilter}
        forcedCategoryId={forcedCategoryId}
        saving={busySaving}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
          setRepurchaseItem(null);
          setPrefillTxData(null);
          setForcedCategoryId(null);
        }}
        onPlayPop={() => playSound('pop')}
        onQuickAddCategory={openAddCategory}
        onSubmit={handleSaveTransaction}
        onRequestDelete={handleRequestDeleteTx}
        onSaveExistingAsRoutine={handleSaveExistingAsRoutine}
      />

      <RoutineModal
        open={routineModalOpen}
        existingItem={editingRoutine}
        categories={categories}
        forcedCategoryId={forcedCategoryId}
        saving={busySaving}
        onClose={() => {
          setRoutineModalOpen(false);
          setEditingRoutine(null);
          setForcedCategoryId(null);
        }}
        onPlayPop={() => playSound('pop')}
        onQuickAddCategory={openAddCategory}
        onSubmit={handleSaveRoutineItem}
      />

      <CategoryModal
        open={catModalOpen}
        existingCat={editingCat}
        saving={busySaving}
        onClose={() => {
          setCatModalOpen(false);
          setEditingCat(null);
        }}
        onPlayPop={() => playSound('pop')}
        onSubmit={handleSaveCategory}
      />

      <BudgetModal
        open={budgetModalOpen}
        currentBudget={monthlyBudget}
        saving={busySaving}
        onClose={() => setBudgetModalOpen(false)}
        onPlayPop={() => playSound('pop')}
        onSubmit={handleSaveBudget}
      />

      <InitialBalanceModal
        open={initialBalModalOpen}
        currentBalances={initialBalances}
        saving={busySaving}
        onClose={() => setInitialBalModalOpen(false)}
        onSubmit={handleSaveInitialBalances}
      />

      <SavingGoalModal
        open={savingGoalModalOpen}
        existingGoal={editingSavingGoal}
        saving={busySaving}
        onClose={() => {
          setSavingGoalModalOpen(false);
          setEditingSavingGoal(null);
        }}
        onPlayPop={() => playSound('pop')}
        onSubmit={handleSaveSavingGoal}
      />

      <SavingEntryModal
        open={savingEntryModalOpen}
        goal={activeEntryGoal}
        action={activeEntryAction}
        walletBalances={walletBalanceValues}
        saving={busySaving}
        onClose={() => {
          setSavingEntryModalOpen(false);
          setActiveEntryGoal(null);
        }}
        onPlayPop={() => playSound('pop')}
        onSubmit={handleSaveSavingEntry}
      />

      <InitialSavingModal
        open={initialSavingModalOpen}
        currentBalance={initialSavingBalance}
        saving={busySaving}
        onClose={() => setInitialSavingModalOpen(false)}
        onSubmit={handleSaveInitialSavingBalance}
      />

      <QuickParseModal
        open={quickParseOpen}
        categories={categories}
        onClose={() => setQuickParseOpen(false)}
        onParsed={handleParsedNotification}
      />

      <ChatModal
        open={chatOpen}
        contextSummary={aiContextSummary}
        initialPrompt={chatInitialPrompt}
        onClose={() => setChatOpen(false)}
        onClearInitialPrompt={() => setChatInitialPrompt(null)}
      />

      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        okLabel={confirmState.okLabel}
        busy={busySaving}
        onCancel={closeConfirm}
        onConfirm={() => void runConfirmedAction()}
      />

      <ToastContainer toasts={toasts} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MeowBudgetApp />
    </ErrorBoundary>
  );
}

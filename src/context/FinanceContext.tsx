import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import type {
  Account,
  AccountInput,
  AccountWithBalance,
  Category,
  CategoryInput,
  StorageMode,
  SyncStatus,
  ToastItem,
  Transaction,
  TransactionInput,
} from '../types/finance';
import {
  clearSupabaseConfig,
  getSupabaseClient,
  getSupabaseConfig,
  saveSupabaseConfig,
} from '../lib/supabase';
import {
  clearLocalDataKeepDefaults,
  createLocalAccount,
  createLocalCategory,
  createLocalTransaction,
  createSupabaseAccount,
  createSupabaseCategory,
  createSupabaseTransaction,
  deleteLocalAccount,
  deleteLocalCategory,
  deleteLocalTransaction,
  deleteSupabaseAccount,
  deleteSupabaseCategory,
  deleteSupabaseTransaction,
  fetchSupabaseAll,
  loadLocalData,
  resetLocalToSample,
  subscribeSupabaseRealtime,
  updateLocalAccount,
  updateLocalCategory,
  updateLocalTransaction,
  updateSupabaseAccount,
  updateSupabaseCategory,
  updateSupabaseTransaction,
  uploadLocalDataToSupabase,
} from '../services/financeRepository';

type ThemeMode = 'light' | 'dark';

interface FinanceContextValue {
  mode: StorageMode;
  forceLocalMode: boolean;
  setForceLocalMode: (val: boolean) => void;
  user: User | null;
  authLoading: boolean;
  dataLoading: boolean;
  syncStatus: SyncStatus;
  accounts: AccountWithBalance[];
  categories: Category[];
  transactions: Transaction[];
  theme: ThemeMode;
  toggleTheme: () => void;
  toasts: ToastItem[];
  showToast: (message: string, type?: ToastItem['type']) => void;
  dismissToast: (id: string) => void;
  // Auth & Config
  isSupabaseConfigured: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<{ needsEmailConfirmation: boolean }>;
  signOut: () => Promise<void>;
  connectSupabaseConfig: (url: string, anonKey: string) => void;
  disconnectSupabaseConfig: () => Promise<void>;
  refreshData: () => Promise<void>;
  syncLocalToCloud: () => Promise<{ accounts: number; categories: number; transactions: number }>;
  resetSampleLocal: () => void;
  clearLocalTransactions: () => void;
  // CRUD
  addAccount: (input: AccountInput) => Promise<Account>;
  editAccount: (id: string, input: Partial<AccountInput>) => Promise<Account>;
  removeAccount: (id: string) => Promise<void>;
  addCategory: (input: CategoryInput) => Promise<Category>;
  editCategory: (id: string, input: Partial<CategoryInput>) => Promise<Category>;
  removeCategory: (id: string) => Promise<void>;
  addTransaction: (input: TransactionInput) => Promise<Transaction>;
  editTransaction: (id: string, input: Partial<TransactionInput>) => Promise<Transaction>;
  removeTransaction: (id: string) => Promise<void>;
}

const THEME_STORAGE_KEY = 'kasku_theme';

const FinanceContext = createContext<FinanceContextValue | null>(null);

function upsertById<T extends { id: string }>(items: T[], next: T, prepend = false): T[] {
  const exists = items.some((i) => i.id === next.id);
  if (exists) {
    return items.map((i) => (i.id === next.id ? next : i));
  }
  return prepend ? [next, ...items] : [...items, next];
}

function sortTransactionsDesc(list: Transaction[]): Transaction[] {
  return [...list].sort((a, b) => {
    const dateDiff = b.transaction_date.localeCompare(a.transaction_date);
    if (dateDiff !== 0) return dateDiff;
    return b.created_at.localeCompare(a.created_at);
  });
}

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [configVersion, setConfigVersion] = useState(0);
  const [forceLocalMode, setForceLocalMode] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');

  const [rawAccounts, setRawAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const supabaseConfig = useMemo(() => getSupabaseConfig(), [configVersion]);
  const supabase = useMemo(() => getSupabaseClient(), [configVersion]);
  const isSupabaseConfigured = Boolean(supabaseConfig && supabase);

  const mode: StorageMode =
    isSupabaseConfigured && user && !forceLocalMode ? 'supabase' : 'local';

  // Apply Tailwind dark class
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message: string, type: ToastItem['type'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  // Auth listener when Supabase is configured
  useEffect(() => {
    if (!supabase) {
      setUser(null);
      setAuthLoading(false);
      return;
    }

    let mounted = true;
    setAuthLoading(true);

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setUser(data.session?.user ?? null);
        setAuthLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setUser(null);
        setAuthLoading(false);
      });

    const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUser(session?.user ?? null);
      if (session?.user) {
        setForceLocalMode(false);
      }
    });

    return () => {
      mounted = false;
      authSub.subscription.unsubscribe();
    };
  }, [supabase]);

  // Load data + Realtime subscription
  const loadActiveData = useCallback(async () => {
    if (mode === 'local') {
      const local = loadLocalData();
      setRawAccounts(local.accounts);
      setCategories(local.categories);
      setTransactions(sortTransactionsDesc(local.transactions));
      setSyncStatus('local');
      return;
    }

    if (!supabase || !user) return;
    setDataLoading(true);
    try {
      const cloud = await fetchSupabaseAll(supabase, user.id);
      setRawAccounts(cloud.accounts);
      setCategories(cloud.categories);
      setTransactions(sortTransactionsDesc(cloud.transactions));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memuat data dari Supabase';
      showToast(msg, 'error');
      setSyncStatus('error');
    } finally {
      setDataLoading(false);
    }
  }, [mode, supabase, user, showToast]);

  useEffect(() => {
    void loadActiveData();
  }, [loadActiveData]);

  useEffect(() => {
    if (mode !== 'supabase' || !supabase || !user) {
      if (mode === 'local') setSyncStatus('local');
      return;
    }

    const unsubscribe = subscribeSupabaseRealtime(supabase, user.id, {
      onStatusChange: (status) => setSyncStatus(status),
      onAccountUpsert: (acc) => setRawAccounts((prev) => upsertById(prev, acc)),
      onAccountDelete: (id) => setRawAccounts((prev) => prev.filter((a) => a.id !== id)),
      onCategoryUpsert: (cat) => setCategories((prev) => upsertById(prev, cat)),
      onCategoryDelete: (id) => setCategories((prev) => prev.filter((c) => c.id !== id)),
      onTransactionUpsert: (tx) =>
        setTransactions((prev) => sortTransactionsDesc(upsertById(prev, tx, true))),
      onTransactionDelete: (id) => setTransactions((prev) => prev.filter((t) => t.id !== id)),
    });

    const handleOnline = () => {
      void loadActiveData();
    };
    const handleOffline = () => {
      setSyncStatus('offline');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      unsubscribe();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [mode, supabase, user, loadActiveData]);

  // Hitung saldo real-time tiap dompet secara deterministik
  const accounts: AccountWithBalance[] = useMemo(() => {
    const balanceMap = new Map<string, number>();
    for (const acc of rawAccounts) {
      balanceMap.set(acc.id, Number(acc.initial_balance ?? 0));
    }

    for (const tx of transactions) {
      const amt = Number(tx.amount ?? 0);
      if (tx.type === 'income') {
        balanceMap.set(tx.account_id, (balanceMap.get(tx.account_id) ?? 0) + amt);
      } else if (tx.type === 'expense') {
        balanceMap.set(tx.account_id, (balanceMap.get(tx.account_id) ?? 0) - amt);
      } else if (tx.type === 'transfer') {
        balanceMap.set(tx.account_id, (balanceMap.get(tx.account_id) ?? 0) - amt);
        if (tx.to_account_id) {
          balanceMap.set(tx.to_account_id, (balanceMap.get(tx.to_account_id) ?? 0) + amt);
        }
      }
    }

    return rawAccounts.map((acc) => ({
      ...acc,
      currentBalance: balanceMap.get(acc.id) ?? Number(acc.initial_balance ?? 0),
    }));
  }, [rawAccounts, transactions]);

  // Auth actions
  const signIn = useCallback(
    async (email: string, password: string) => {
      if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
      setForceLocalMode(false);
      showToast('Berhasil masuk ke akun Anda.');
    },
    [supabase, showToast],
  );

  const signUp = useCallback(
    async (email: string, password: string) => {
      if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) throw new Error(error.message);
      const needsEmailConfirmation = !data.session;
      if (!needsEmailConfirmation) {
        setForceLocalMode(false);
        showToast('Akun berhasil dibuat & langsung masuk!');
      } else {
        showToast('Pendaftaran berhasil! Cek email Anda untuk verifikasi.', 'info');
      }
      return { needsEmailConfirmation };
    },
    [supabase, showToast],
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
    showToast('Anda telah keluar dari akun.', 'info');
  }, [supabase, showToast]);

  const connectSupabaseConfig = useCallback(
    (url: string, anonKey: string) => {
      saveSupabaseConfig(url, anonKey);
      setForceLocalMode(false);
      setConfigVersion((v) => v + 1);
      showToast('Konfigurasi Supabase disimpan. Silakan masuk dengan akun Anda.');
    },
    [showToast],
  );

  const disconnectSupabaseConfig = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    clearSupabaseConfig();
    setUser(null);
    setForceLocalMode(false);
    setConfigVersion((v) => v + 1);
    showToast('Beralih ke Mode Lokal.', 'info');
  }, [supabase, showToast]);

  const syncLocalToCloud = useCallback(async () => {
    if (!supabase || !user) {
      throw new Error('Silakan masuk ke akun Supabase terlebih dahulu.');
    }
    const localData = loadLocalData();
    const res = await uploadLocalDataToSupabase(supabase, user.id, localData);
    await loadActiveData();
    showToast(`${res.transactions} transaksi lokal berhasil disinkronkan ke cloud!`);
    return res;
  }, [supabase, user, loadActiveData, showToast]);

  const resetSampleLocal = useCallback(() => {
    const sample = resetLocalToSample();
    if (mode === 'local') {
      setRawAccounts(sample.accounts);
      setCategories(sample.categories);
      setTransactions(sortTransactionsDesc(sample.transactions));
    }
    showToast('Data contoh lokal berhasil dipulihkan.');
  }, [mode, showToast]);

  const clearLocalTransactions = useCallback(() => {
    const cleared = clearLocalDataKeepDefaults();
    if (mode === 'local') {
      setRawAccounts(cleared.accounts);
      setCategories(cleared.categories);
      setTransactions([]);
    }
    showToast('Riwayat transaksi lokal telah dikosongkan.', 'info');
  }, [mode, showToast]);

  // CRUD Accounts
  const addAccount = useCallback(
    async (input: AccountInput): Promise<Account> => {
      if (mode === 'local') {
        const created = createLocalAccount(input);
        setRawAccounts((prev) => upsertById(prev, created));
        showToast('Dompet baru berhasil ditambahkan.');
        return created;
      }
      if (!supabase || !user) throw new Error('Belum login.');
      const created = await createSupabaseAccount(supabase, user.id, input);
      setRawAccounts((prev) => upsertById(prev, created));
      showToast('Dompet baru berhasil ditambahkan.');
      return created;
    },
    [mode, supabase, user, showToast],
  );

  const editAccount = useCallback(
    async (id: string, input: Partial<AccountInput>): Promise<Account> => {
      if (mode === 'local') {
        const updated = updateLocalAccount(id, input);
        setRawAccounts((prev) => upsertById(prev, updated));
        showToast('Dompet berhasil diperbarui.');
        return updated;
      }
      if (!supabase) throw new Error('Belum login.');
      const updated = await updateSupabaseAccount(supabase, id, input);
      setRawAccounts((prev) => upsertById(prev, updated));
      showToast('Dompet berhasil diperbarui.');
      return updated;
    },
    [mode, supabase, showToast],
  );

  const removeAccount = useCallback(
    async (id: string): Promise<void> => {
      if (mode === 'local') {
        deleteLocalAccount(id);
        setRawAccounts((prev) => prev.filter((a) => a.id !== id));
        showToast('Dompet dihapus.', 'info');
        return;
      }
      if (!supabase) throw new Error('Belum login.');
      await deleteSupabaseAccount(supabase, id);
      setRawAccounts((prev) => prev.filter((a) => a.id !== id));
      showToast('Dompet dihapus.', 'info');
    },
    [mode, supabase, showToast],
  );

  // CRUD Categories
  const addCategory = useCallback(
    async (input: CategoryInput): Promise<Category> => {
      if (mode === 'local') {
        const created = createLocalCategory(input);
        setCategories((prev) => upsertById(prev, created));
        showToast('Kategori baru berhasil ditambahkan.');
        return created;
      }
      if (!supabase || !user) throw new Error('Belum login.');
      const created = await createSupabaseCategory(supabase, user.id, input);
      setCategories((prev) => upsertById(prev, created));
      showToast('Kategori baru berhasil ditambahkan.');
      return created;
    },
    [mode, supabase, user, showToast],
  );

  const editCategory = useCallback(
    async (id: string, input: Partial<CategoryInput>): Promise<Category> => {
      if (mode === 'local') {
        const updated = updateLocalCategory(id, input);
        setCategories((prev) => upsertById(prev, updated));
        showToast('Kategori berhasil diperbarui.');
        return updated;
      }
      if (!supabase) throw new Error('Belum login.');
      const updated = await updateSupabaseCategory(supabase, id, input);
      setCategories((prev) => upsertById(prev, updated));
      showToast('Kategori berhasil diperbarui.');
      return updated;
    },
    [mode, supabase, showToast],
  );

  const removeCategory = useCallback(
    async (id: string): Promise<void> => {
      if (mode === 'local') {
        deleteLocalCategory(id);
        setCategories((prev) => prev.filter((c) => c.id !== id));
        setTransactions((prev) =>
          prev.map((t) => (t.category_id === id ? { ...t, category_id: null } : t)),
        );
        showToast('Kategori dihapus.', 'info');
        return;
      }
      if (!supabase) throw new Error('Belum login.');
      await deleteSupabaseCategory(supabase, id);
      setCategories((prev) => prev.filter((c) => c.id !== id));
      setTransactions((prev) =>
        prev.map((t) => (t.category_id === id ? { ...t, category_id: null } : t)),
      );
      showToast('Kategori dihapus.', 'info');
    },
    [mode, supabase, showToast],
  );

  // CRUD Transactions
  const addTransaction = useCallback(
    async (input: TransactionInput): Promise<Transaction> => {
      if (mode === 'local') {
        const created = createLocalTransaction(input);
        setTransactions((prev) => sortTransactionsDesc(upsertById(prev, created, true)));
        showToast('Transaksi berhasil dicatat.');
        return created;
      }
      if (!supabase || !user) throw new Error('Belum login.');
      const created = await createSupabaseTransaction(supabase, user.id, input);
      setTransactions((prev) => sortTransactionsDesc(upsertById(prev, created, true)));
      showToast('Transaksi berhasil dicatat & tersinkron.');
      return created;
    },
    [mode, supabase, user, showToast],
  );

  const editTransaction = useCallback(
    async (id: string, input: Partial<TransactionInput>): Promise<Transaction> => {
      if (mode === 'local') {
        const updated = updateLocalTransaction(id, input);
        setTransactions((prev) => sortTransactionsDesc(upsertById(prev, updated)));
        showToast('Transaksi berhasil diperbarui.');
        return updated;
      }
      if (!supabase) throw new Error('Belum login.');
      const updated = await updateSupabaseTransaction(supabase, id, input);
      setTransactions((prev) => sortTransactionsDesc(upsertById(prev, updated)));
      showToast('Transaksi berhasil diperbarui.');
      return updated;
    },
    [mode, supabase, showToast],
  );

  const removeTransaction = useCallback(
    async (id: string): Promise<void> => {
      if (mode === 'local') {
        deleteLocalTransaction(id);
        setTransactions((prev) => prev.filter((t) => t.id !== id));
        showToast('Transaksi dihapus.', 'info');
        return;
      }
      if (!supabase) throw new Error('Belum login.');
      await deleteSupabaseTransaction(supabase, id);
      setTransactions((prev) => prev.filter((t) => t.id !== id));
      showToast('Transaksi dihapus.', 'info');
    },
    [mode, supabase, showToast],
  );

  const value: FinanceContextValue = {
    mode,
    forceLocalMode,
    setForceLocalMode,
    user,
    authLoading,
    dataLoading,
    syncStatus,
    accounts,
    categories,
    transactions,
    theme,
    toggleTheme,
    toasts,
    showToast,
    dismissToast,
    isSupabaseConfigured,
    signIn,
    signUp,
    signOut,
    connectSupabaseConfig,
    disconnectSupabaseConfig,
    refreshData: loadActiveData,
    syncLocalToCloud,
    resetSampleLocal,
    clearLocalTransactions,
    addAccount,
    editAccount,
    removeAccount,
    addCategory,
    editCategory,
    removeCategory,
    addTransaction,
    editTransaction,
    removeTransaction,
  };

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error('useFinance must be used inside FinanceProvider');
  }
  return ctx;
}

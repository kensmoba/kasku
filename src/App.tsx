import { useState } from 'react';
import type { NavTab, Transaction } from './types/finance';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { Sidebar } from './components/Sidebar';
import { MobileBottomNav, MobileTopBar } from './components/MobileNav';
import { TransactionModal } from './components/TransactionModal';
import { AuthView } from './components/AuthView';
import { ToastContainer } from './components/Toast';
import { DashboardPage } from './pages/DashboardPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { CategoriesWalletsPage } from './pages/CategoriesWalletsPage';
import { SettingsPage } from './pages/SettingsPage';

function AppShell() {
  const {
    isSupabaseConfigured,
    user,
    authLoading,
    forceLocalMode,
    setForceLocalMode,
    dataLoading,
  } = useFinance();

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  function openNewTransaction() {
    setEditingTx(null);
    setModalOpen(true);
  }

  function openEditTransaction(tx: Transaction) {
    setEditingTx(tx);
    setModalOpen(true);
  }

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-zinc-950">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
          <p className="text-sm font-medium text-slate-500 dark:text-zinc-400">
            Memuat KasKu...
          </p>
        </div>
      </div>
    );
  }

  // Jika Supabase sudah dikonfigurasi namun pengguna belum login (dan belum memilih mode lokal)
  if (isSupabaseConfigured && !user && !forceLocalMode) {
    return <AuthView onUseLocal={() => setForceLocalMode(true)} />;
  }

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenNewTransaction={openNewTransaction}
        onRequestAuth={() => setForceLocalMode(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <MobileTopBar onSelectTab={setActiveTab} />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-5 sm:px-6 lg:px-8 lg:pb-10 lg:pt-8">
          {dataLoading && (
            <div className="mb-4 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
              <span className="h-2.5 w-2.5 animate-ping rounded-full bg-emerald-500" />
              Menyinkronkan data keuangan Anda dari cloud...
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardPage
              onOpenNewTransaction={openNewTransaction}
              onEditTransaction={openEditTransaction}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'transactions' && (
            <TransactionsPage
              onOpenNewTransaction={openNewTransaction}
              onEditTransaction={openEditTransaction}
            />
          )}

          {activeTab === 'categories' && <CategoriesWalletsPage />}

          {activeTab === 'settings' && (
            <SettingsPage onRequestAuth={() => setForceLocalMode(false)} />
          )}
        </main>
      </div>

      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenNewTransaction={openNewTransaction}
      />

      <TransactionModal
        isOpen={modalOpen}
        editingTransaction={editingTx}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <FinanceProvider>
      <AppShell />
      <ToastContainer />
    </FinanceProvider>
  );
}

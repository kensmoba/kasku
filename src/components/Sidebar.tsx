import {
  ArrowLeftRight,
  Cloud,
  CloudOff,
  FolderKanban,
  LayoutDashboard,
  LogIn,
  LogOut,
  Moon,
  Plus,
  RefreshCw,
  Settings,
  Sun,
  Wallet,
} from 'lucide-react';
import type { NavTab, SyncStatus } from '../types/finance';
import { useFinance } from '../context/FinanceContext';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenNewTransaction: () => void;
  onRequestAuth: () => void;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transaksi', icon: ArrowLeftRight },
  { id: 'categories', label: 'Kategori & Dompet', icon: FolderKanban },
  { id: 'settings', label: 'Pengaturan', icon: Settings },
];

export function SyncBadge({ status }: { status: SyncStatus }) {
  switch (status) {
    case 'live':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
          Sinkron Live
        </span>
      );
    case 'connecting':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
          <RefreshCw className="h-3 w-3 animate-spin" />
          Menghubungkan...
        </span>
      );
    case 'offline':
    case 'error':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/10 px-2.5 py-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
          <CloudOff className="h-3 w-3" />
          {status === 'offline' ? 'Offline' : 'Sync Gangguan'}
        </span>
      );
    case 'local':
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-zinc-800 dark:text-zinc-300">
          <Cloud className="h-3 w-3" />
          Mode Lokal
        </span>
      );
  }
}

export function Sidebar({
  activeTab,
  onSelectTab,
  onOpenNewTransaction,
  onRequestAuth,
}: SidebarProps) {
  const { mode, user, syncStatus, theme, toggleTheme, signOut, isSupabaseConfigured } = useFinance();

  return (
    <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-slate-200/80 lg:bg-white lg:dark:border-zinc-800/80 lg:dark:bg-zinc-900">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 pb-4 pt-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-md shadow-emerald-500/20">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              KasKu
            </h1>
            <p className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
              Keuangan Pribadi
            </p>
          </div>
        </div>
      </div>

      {/* Primary CTA */}
      <div className="px-4 pb-5">
        <button
          type="button"
          onClick={onOpenNewTransaction}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-500 active:scale-[0.99]"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          Catat Transaksi
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                active
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Status & Controls */}
      <div className="space-y-3 border-t border-slate-200/80 p-4 dark:border-zinc-800/80">
        <div className="flex items-center justify-between">
          <SyncBadge status={syncStatus} />
          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-800/70 dark:text-zinc-300 dark:hover:bg-zinc-800"
            title={theme === 'dark' ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        {mode === 'supabase' && user ? (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 p-2.5 dark:bg-zinc-800/60">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-800 dark:text-zinc-100">
                {user.email}
              </p>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
                Cloud Terhubung
              </p>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-rose-600 dark:text-zinc-400 dark:hover:bg-zinc-700"
              title="Keluar Akun"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={isSupabaseConfigured ? onRequestAuth : () => onSelectTab('settings')}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-800/60 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <LogIn className="h-3.5 w-3.5" />
            {isSupabaseConfigured ? 'Masuk Akun Cloud' : 'Hubungkan Cloud Sync'}
          </button>
        )}
      </div>
    </aside>
  );
}

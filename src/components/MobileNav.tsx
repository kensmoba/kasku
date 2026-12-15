import {
  ArrowLeftRight,
  FolderKanban,
  LayoutDashboard,
  Moon,
  Plus,
  Settings,
  Sun,
  Wallet,
} from 'lucide-react';
import type { NavTab } from '../types/finance';
import { useFinance } from '../context/FinanceContext';
import { SyncBadge } from './Sidebar';

interface MobileNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenNewTransaction: () => void;
}

export function MobileTopBar({
  onSelectTab,
}: {
  onSelectTab: (tab: NavTab) => void;
}) {
  const { syncStatus, theme, toggleTheme } = useFinance();

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-900/90 lg:hidden">
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white">
          <Wallet className="h-4 w-4" />
        </div>
        <span className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
          KasKu
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button type="button" onClick={() => onSelectTab('settings')}>
          <SyncBadge status={syncStatus} />
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 dark:border-zinc-800 dark:bg-zinc-800 dark:text-zinc-300"
          aria-label="Ubah Tema"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}

export function MobileBottomNav({
  activeTab,
  onSelectTab,
  onOpenNewTransaction,
}: MobileNavProps) {
  const items: Array<{ id: NavTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: 'Beranda', icon: LayoutDashboard },
    { id: 'transactions', label: 'Riwayat', icon: ArrowLeftRight },
    { id: 'categories', label: 'Dompet', icon: FolderKanban },
    { id: 'settings', label: 'Setelan', icon: Settings },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-900/95 lg:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-5 items-center">
        {items.slice(0, 2).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center gap-0.5 py-1 text-[11px] font-semibold ${
                active ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-zinc-400'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </button>
          );
        })}

        <div className="flex justify-center">
          <button
            type="button"
            onClick={onOpenNewTransaction}
            className="-mt-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 transition active:scale-95"
            aria-label="Catat Transaksi"
          >
            <Plus className="h-6 w-6 stroke-[2.5]" />
          </button>
        </div>

        {items.slice(2).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center gap-0.5 py-1 text-[11px] font-semibold ${
                active ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-zinc-400'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Download,
  FileSpreadsheet,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import type { Transaction, TransactionFilter } from '../types/finance';
import { useFinance } from '../context/FinanceContext';
import { formatDateID, formatIDR, formatLongDateID, toLocalDateISO } from '../utils/format';
import { exportTransactionsCSV, exportTransactionsXLSX } from '../utils/export';
import { DynamicIcon } from '../components/IconPicker';

interface TransactionsPageProps {
  onOpenNewTransaction: () => void;
  onEditTransaction: (tx: Transaction) => void;
}

const DEFAULT_FILTER: TransactionFilter = {
  search: '',
  type: 'all',
  categoryId: 'all',
  accountId: 'all',
  startDate: '',
  endDate: '',
};

export function TransactionsPage({
  onOpenNewTransaction,
  onEditTransaction,
}: TransactionsPageProps) {
  const { accounts, categories, transactions, removeTransaction, showToast } = useFinance();
  const [filter, setFilter] = useState<TransactionFilter>(DEFAULT_FILTER);
  const [exporting, setExporting] = useState(false);

  const accountMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);
  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const filteredTransactions = useMemo(() => {
    const query = filter.search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (filter.type !== 'all' && tx.type !== filter.type) return false;
      if (filter.categoryId !== 'all' && tx.category_id !== filter.categoryId) return false;
      if (
        filter.accountId !== 'all' &&
        tx.account_id !== filter.accountId &&
        tx.to_account_id !== filter.accountId
      ) {
        return false;
      }
      if (filter.startDate && tx.transaction_date < filter.startDate) return false;
      if (filter.endDate && tx.transaction_date > filter.endDate) return false;
      if (query) {
        const catName = tx.category_id ? (categoryMap.get(tx.category_id)?.name ?? '') : '';
        const accName = accountMap.get(tx.account_id)?.name ?? '';
        const haystack = `${tx.title} ${tx.notes ?? ''} ${catName} ${accName}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [transactions, filter, categoryMap, accountMap]);

  const summary = useMemo(() => {
    let totalIncome = 0;
    let totalExpense = 0;
    for (const tx of filteredTransactions) {
      if (tx.type === 'income') totalIncome += tx.amount;
      if (tx.type === 'expense') totalExpense += tx.amount;
    }
    return {
      count: filteredTransactions.length,
      totalIncome,
      totalExpense,
      netCashflow: totalIncome - totalExpense,
    };
  }, [filteredTransactions]);

  const groupedByDate = useMemo(() => {
    const groups = new Map<string, Transaction[]>();
    for (const tx of filteredTransactions) {
      const list = groups.get(tx.transaction_date) ?? [];
      list.push(tx);
      groups.set(tx.transaction_date, list);
    }
    return Array.from(groups.entries());
  }, [filteredTransactions]);

  function applyThisMonthQuick() {
    const now = new Date();
    const start = toLocalDateISO(new Date(now.getFullYear(), now.getMonth(), 1));
    const end = toLocalDateISO(new Date(now.getFullYear(), now.getMonth() + 1, 0));
    setFilter((prev) => ({ ...prev, startDate: start, endDate: end }));
  }

  async function handleExport(kind: 'csv' | 'xlsx') {
    if (filteredTransactions.length === 0) {
      showToast('Tidak ada data transaksi untuk diekspor.', 'info');
      return;
    }
    setExporting(true);
    try {
      const stamp = toLocalDateISO();
      const baseName = `KasKu-Laporan-${stamp}`;
      const ok =
        kind === 'csv'
          ? await exportTransactionsCSV(filteredTransactions, accounts, categories, `${baseName}.csv`)
          : await exportTransactionsXLSX(
              filteredTransactions,
              accounts,
              categories,
              summary,
              `${baseName}.xlsx`,
            );
      if (ok) {
        showToast(`Laporan ${kind.toUpperCase()} berhasil disimpan.`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengekspor laporan.', 'error');
    } finally {
      setExporting(false);
    }
  }

  async function handleDelete(tx: Transaction) {
    try {
      await removeTransaction(tx.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus transaksi.', 'error');
    }
  }

  const hasActiveFilter =
    filter.search !== '' ||
    filter.type !== 'all' ||
    filter.categoryId !== 'all' ||
    filter.accountId !== 'all' ||
    filter.startDate !== '' ||
    filter.endDate !== '';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Riwayat Transaksi
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Cari, filter, ubah, atau ekspor laporan keuangan Anda ke CSV & Excel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExport('csv')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExport('xlsx')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-400"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Export Excel
          </button>
          <button
            type="button"
            onClick={onOpenNewTransaction}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-500"
          >
            <Plus className="h-3.5 w-3.5" />
            Catat Baru
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="space-y-3 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={filter.search}
              onChange={(e) => setFilter((p) => ({ ...p, search: e.target.value }))}
              placeholder="Cari judul, catatan, kategori..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-3 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-white"
            />
          </div>

          <select
            value={filter.type}
            onChange={(e) =>
              setFilter((p) => ({ ...p, type: e.target.value as TransactionFilter['type'] }))
            }
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-white md:col-span-2"
          >
            <option value="all">Semua Tipe</option>
            <option value="expense">Pengeluaran</option>
            <option value="income">Pemasukan</option>
            <option value="transfer">Transfer</option>
          </select>

          <select
            value={filter.categoryId}
            onChange={(e) => setFilter((p) => ({ ...p, categoryId: e.target.value }))}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-white md:col-span-3"
          >
            <option value="all">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name} ({cat.type === 'income' ? 'Masuk' : 'Keluar'})
              </option>
            ))}
          </select>

          <select
            value={filter.accountId}
            onChange={(e) => setFilter((p) => ({ ...p, accountId: e.target.value }))}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-white md:col-span-3"
          >
            <option value="all">Semua Dompet</option>
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
              Rentang Tanggal:
            </span>
            <input
              type="date"
              value={filter.startDate}
              onChange={(e) => setFilter((p) => ({ ...p, startDate: e.target.value }))}
              className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-white"
            />
            <span className="text-xs text-slate-400">s/d</span>
            <input
              type="date"
              value={filter.endDate}
              onChange={(e) => setFilter((p) => ({ ...p, endDate: e.target.value }))}
              className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-white"
            />
            <button
              type="button"
              onClick={applyThisMonthQuick}
              className="rounded-xl bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-300"
            >
              Bulan Ini
            </button>
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => setFilter(DEFAULT_FILTER)}
              className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filter
            </button>
          )}
        </div>
      </div>

      {/* Filtered Summary Bar */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            Jumlah Data
          </p>
          <p className="font-mono-num mt-0.5 text-base font-bold text-slate-900 dark:text-white">
            {summary.count} transaksi
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            Total Pemasukan
          </p>
          <p className="font-mono-num mt-0.5 text-base font-bold text-emerald-600 dark:text-emerald-400">
            {formatIDR(summary.totalIncome)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            Total Pengeluaran
          </p>
          <p className="font-mono-num mt-0.5 text-base font-bold text-rose-600 dark:text-rose-400">
            {formatIDR(summary.totalExpense)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            Selisih Bersih
          </p>
          <p className="font-mono-num mt-0.5 text-base font-bold text-slate-900 dark:text-white">
            {summary.netCashflow >= 0 ? '+' : ''}
            {formatIDR(summary.netCashflow)}
          </p>
        </div>
      </div>

      {/* Empty State */}
      {filteredTransactions.length === 0 ? (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-12 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm font-semibold text-slate-700 dark:text-zinc-200">
            Tidak ada transaksi yang cocok dengan filter.
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
            Coba ubah kata kunci atau reset filter yang aktif.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900 md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-zinc-800 dark:bg-zinc-800/40 dark:text-zinc-400">
                    <th className="px-5 py-3.5">Tanggal</th>
                    <th className="px-5 py-3.5">Transaksi</th>
                    <th className="px-5 py-3.5">Kategori</th>
                    <th className="px-5 py-3.5">Dompet</th>
                    <th className="px-5 py-3.5 text-right">Nominal</th>
                    <th className="px-5 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                  {filteredTransactions.map((tx) => {
                    const acc = accountMap.get(tx.account_id);
                    const toAcc = tx.to_account_id ? accountMap.get(tx.to_account_id) : null;
                    const cat = tx.category_id ? categoryMap.get(tx.category_id) : null;

                    return (
                      <tr
                        key={tx.id}
                        className="transition hover:bg-slate-50/80 dark:hover:bg-zinc-800/30"
                      >
                        <td className="whitespace-nowrap px-5 py-3.5 text-xs font-medium text-slate-500 dark:text-zinc-400">
                          {formatDateID(tx.transaction_date)}
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-900 dark:text-white">{tx.title}</p>
                          {tx.notes && (
                            <p className="max-w-xs truncate text-xs text-slate-500 dark:text-zinc-400">
                              {tx.notes}
                            </p>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5">
                          {tx.type === 'transfer' ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/10 px-2.5 py-1 text-xs font-semibold text-sky-600 dark:text-sky-400">
                              <ArrowLeftRight className="h-3 w-3" />
                              Transfer
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-zinc-800 dark:text-zinc-200">
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: cat?.color ?? '#64748b' }}
                              />
                              {cat?.name ?? 'Lainnya'}
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-xs font-medium text-slate-700 dark:text-zinc-300">
                          {tx.type === 'transfer'
                            ? `${acc?.name ?? '-'} → ${toAcc?.name ?? '-'}`
                            : acc?.name ?? '-'}
                        </td>
                        <td
                          className={`font-mono-num whitespace-nowrap px-5 py-3.5 text-right font-bold ${
                            tx.type === 'income'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : tx.type === 'expense'
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-sky-600 dark:text-sky-400'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}
                          {formatIDR(tx.amount)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditTransaction(tx)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                              title="Edit"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDelete(tx)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                              title="Hapus"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card View Grouped by Date */}
          <div className="space-y-4 md:hidden">
            {groupedByDate.map(([dateStr, items]) => (
              <div key={dateStr} className="space-y-2">
                <p className="px-1 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  {formatLongDateID(dateStr)}
                </p>
                <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
                  {items.map((tx) => {
                    const acc = accountMap.get(tx.account_id);
                    const toAcc = tx.to_account_id ? accountMap.get(tx.to_account_id) : null;
                    const cat = tx.category_id ? categoryMap.get(tx.category_id) : null;

                    return (
                      <button
                        key={tx.id}
                        type="button"
                        onClick={() => onEditTransaction(tx)}
                        className="flex w-full items-center justify-between gap-3 p-3.5 text-left"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                            style={{
                              backgroundColor:
                                tx.type === 'transfer'
                                  ? '#0ea5e9'
                                  : cat?.color ?? '#64748b',
                            }}
                          >
                            {tx.type === 'transfer' ? (
                              <ArrowLeftRight className="h-4 w-4" />
                            ) : (
                              <DynamicIcon name={cat?.icon ?? 'Tag'} className="h-4 w-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                              {tx.title}
                            </p>
                            <p className="truncate text-xs text-slate-500 dark:text-zinc-400">
                              {tx.type === 'transfer'
                                ? `${acc?.name ?? '-'} → ${toAcc?.name ?? '-'}`
                                : `${cat?.name ?? 'Lainnya'} • ${acc?.name ?? '-'}`}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`font-mono-num shrink-0 text-sm font-bold ${
                            tx.type === 'income'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : tx.type === 'expense'
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-sky-600 dark:text-sky-400'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}
                          {formatIDR(tx.amount)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

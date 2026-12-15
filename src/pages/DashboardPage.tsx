import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Plus,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type { NavTab, PeriodKey, Transaction } from '../types/finance';
import { useFinance } from '../context/FinanceContext';
import {
  formatCompactIDR,
  formatDateID,
  formatIDR,
  formatMonthYearID,
  getAccountTypeLabel,
  getPeriodDateRange,
} from '../utils/format';
import { DynamicIcon } from '../components/IconPicker';

interface DashboardPageProps {
  onOpenNewTransaction: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onNavigate: (tab: NavTab) => void;
}

const PERIOD_OPTIONS: Array<{ key: PeriodKey; label: string }> = [
  { key: 'this_month', label: 'Bulan Ini' },
  { key: 'last_month', label: 'Bulan Lalu' },
  { key: '3_months', label: '3 Bulan' },
  { key: '6_months', label: '6 Bulan' },
  { key: 'this_year', label: 'Tahun Ini' },
  { key: 'all', label: 'Semua' },
];

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
}

function CashflowTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-xl backdrop-blur-md dark:border-zinc-700 dark:bg-zinc-900/95">
      <p className="mb-1.5 text-xs font-bold text-slate-800 dark:text-zinc-100">{label}</p>
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-slate-600 dark:text-zinc-300">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color ?? '#10b981' }}
              />
              {entry.name}
            </span>
            <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
              {formatIDR(Number(entry.value ?? 0))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DashboardPage({
  onOpenNewTransaction,
  onEditTransaction,
  onNavigate,
}: DashboardPageProps) {
  const { accounts, categories, transactions, theme } = useFinance();
  const [period, setPeriod] = useState<PeriodKey>('this_month');
  const [chartType, setChartType] = useState<'area' | 'bar'>('area');

  const totalBalance = useMemo(
    () => accounts.reduce((sum, acc) => sum + acc.currentBalance, 0),
    [accounts],
  );

  const periodRange = useMemo(() => getPeriodDateRange(period), [period]);

  const periodTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (periodRange.startDate && tx.transaction_date < periodRange.startDate) return false;
      if (periodRange.endDate && tx.transaction_date > periodRange.endDate) return false;
      return true;
    });
  }, [transactions, periodRange]);

  const { periodIncome, periodExpense, netCashflow, savingRate } = useMemo(() => {
    let inc = 0;
    let exp = 0;
    for (const tx of periodTransactions) {
      if (tx.type === 'income') inc += tx.amount;
      else if (tx.type === 'expense') exp += tx.amount;
    }
    const net = inc - exp;
    const rate = inc > 0 ? Math.round(((inc - exp) / inc) * 100) : 0;
    return {
      periodIncome: inc,
      periodExpense: exp,
      netCashflow: net,
      savingRate: rate,
    };
  }, [periodTransactions]);

  // Grafik Tren 6 Bulan Terakhir
  const monthlyTrend = useMemo(() => {
    const now = new Date();
    const months: Array<{ key: string; label: string; Pemasukan: number; Pengeluaran: number }> = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const yyyyMm = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months.push({
        key: yyyyMm,
        label: formatMonthYearID(yyyyMm),
        Pemasukan: 0,
        Pengeluaran: 0,
      });
    }

    const monthMap = new Map(months.map((m) => [m.key, m]));
    for (const tx of transactions) {
      const yyyyMm = tx.transaction_date.slice(0, 7);
      const bucket = monthMap.get(yyyyMm);
      if (!bucket) continue;
      if (tx.type === 'income') bucket.Pemasukan += tx.amount;
      if (tx.type === 'expense') bucket.Pengeluaran += tx.amount;
    }

    return months;
  }, [transactions]);

  // Distribusi Pengeluaran per Kategori
  const expenseBreakdown = useMemo(() => {
    const catMap = new Map(categories.map((c) => [c.id, c]));
    const totals = new Map<string, { name: string; color: string; value: number }>();

    for (const tx of periodTransactions) {
      if (tx.type !== 'expense') continue;
      const cat = tx.category_id ? catMap.get(tx.category_id) : null;
      const key = cat?.id ?? 'uncategorized';
      const current = totals.get(key) ?? {
        name: cat?.name ?? 'Lainnya',
        color: cat?.color ?? '#64748b',
        value: 0,
      };
      current.value += tx.amount;
      totals.set(key, current);
    }

    const items = Array.from(totals.values()).sort((a, b) => b.value - a.value);
    const total = items.reduce((s, i) => s + i.value, 0);
    return items.map((item) => ({
      ...item,
      percent: total > 0 ? Math.round((item.value / total) * 100) : 0,
    }));
  }, [periodTransactions, categories]);

  const accountMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);
  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const recentTransactions = useMemo(() => transactions.slice(0, 6), [transactions]);

  const axisColor = theme === 'dark' ? '#a1a1aa' : '#64748b';
  const gridColor = theme === 'dark' ? '#27272a' : '#e2e8f0';

  return (
    <div className="space-y-6">
      {/* Header & Period Switcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Ringkasan Keuangan
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Pantau arus kas, saldo dompet, dan pola pengeluaran Anda.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setPeriod(opt.key)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                period === opt.key
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-zinc-400 dark:hover:bg-zinc-800'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Total Saldo */}
        <div className="rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-800 p-5 text-white shadow-lg shadow-emerald-700/20">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-100">
              Total Kekayaan / Saldo
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <p className="font-mono-num text-2xl font-extrabold tracking-tight">
            {formatIDR(totalBalance)}
          </p>
          <p className="mt-2 text-xs text-emerald-100/90">
            Gabungan dari {accounts.length} dompet & rekening aktif
          </p>
        </div>

        {/* Pemasukan */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Pemasukan
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <ArrowDownLeft className="h-4 w-4" />
            </span>
          </div>
          <p className="font-mono-num text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {formatIDR(periodIncome)}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-zinc-400">
            {periodTransactions.filter((t) => t.type === 'income').length} transaksi masuk
          </p>
        </div>

        {/* Pengeluaran */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Pengeluaran
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
          <p className="font-mono-num text-2xl font-extrabold text-rose-600 dark:text-rose-400">
            {formatIDR(periodExpense)}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-zinc-400">
            {periodTransactions.filter((t) => t.type === 'expense').length} transaksi keluar
          </p>
        </div>

        {/* Arus Kas Bersih */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Arus Kas Bersih
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <p
            className={`font-mono-num text-2xl font-extrabold ${
              netCashflow >= 0
                ? 'text-slate-900 dark:text-white'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {netCashflow >= 0 ? '+' : ''}
            {formatIDR(netCashflow)}
          </p>
          <div className="mt-2 flex items-center gap-2 text-xs">
            <span
              className={`rounded-full px-2 py-0.5 font-semibold ${
                savingRate >= 20
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : savingRate >= 0
                  ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                  : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
              }`}
            >
              Tabungan {savingRate}%
            </span>
            <span className="text-slate-500 dark:text-zinc-400">dari pemasukan</span>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Cashflow Trend Chart */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Tren Arus Kas (6 Bulan Terakhir)
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Perbandingan pemasukan vs pengeluaran bulanan
              </p>
            </div>
            <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-zinc-800">
              <button
                type="button"
                onClick={() => setChartType('area')}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  chartType === 'area'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-900 dark:text-white'
                    : 'text-slate-500 dark:text-zinc-400'
                }`}
              >
                Area
              </button>
              <button
                type="button"
                onClick={() => setChartType('bar')}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  chartType === 'bar'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-900 dark:text-white'
                    : 'text-slate-500 dark:text-zinc-400'
                }`}
              >
                <BarChart3 className="h-3 w-3" />
                Batang
              </button>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {chartType === 'area' ? (
                <AreaChart data={monthlyTrend} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={(v: number) => formatCompactIDR(v).replace('Rp ', '')}
                    tick={{ fill: axisColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={64}
                  />
                  <Tooltip content={<CashflowTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="Pemasukan"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#incomeGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="Pengeluaran"
                    stroke="#f43f5e"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#expenseGrad)"
                  />
                </AreaChart>
              ) : (
                <BarChart data={monthlyTrend} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={(v: number) => formatCompactIDR(v).replace('Rp ', '')}
                    tick={{ fill: axisColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={64}
                  />
                  <Tooltip content={<CashflowTooltip />} />
                  <Bar dataKey="Pemasukan" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="Pengeluaran" fill="#f43f5e" radius={[6, 6, 0, 0]} maxBarSize={28} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expense Breakdown Donut */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-5">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Porsi Pengeluaran per Kategori
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Distribusi pengeluaran pada periode terpilih
            </p>
          </div>

          {expenseBreakdown.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center">
              <p className="text-sm font-medium text-slate-500 dark:text-zinc-400">
                Belum ada pengeluaran pada periode ini.
              </p>
              <button
                type="button"
                onClick={onOpenNewTransaction}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-400"
              >
                <Plus className="h-3.5 w-3.5" />
                Catat Pengeluaran
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={expenseBreakdown}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={80}
                      paddingAngle={3}
                    >
                      {expenseBreakdown.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} stroke="none" />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: number) => formatIDR(value)}
                      contentStyle={{
                        borderRadius: '14px',
                        border: 'none',
                        boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="max-h-56 space-y-2.5 overflow-y-auto pr-1">
                {expenseBreakdown.slice(0, 6).map((item) => (
                  <div key={item.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 truncate font-semibold text-slate-700 dark:text-zinc-200">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="truncate">{item.name}</span>
                      </span>
                      <span className="font-mono-num shrink-0 font-semibold text-slate-900 dark:text-white">
                        {item.percent}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${item.percent}%`, backgroundColor: item.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Wallets & Recent Transactions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Wallets List */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Dompet & Rekening
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('categories')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-500 dark:text-emerald-400"
            >
              Kelola
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-800/40"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-xs"
                    style={{ backgroundColor: acc.color }}
                  >
                    <DynamicIcon name={acc.icon} className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{acc.name}</p>
                    <p className="text-xs text-slate-500 dark:text-zinc-400">
                      {getAccountTypeLabel(acc.type)}
                    </p>
                  </div>
                </div>
                <p className="font-mono-num text-sm font-bold text-slate-900 dark:text-white">
                  {formatIDR(acc.currentBalance)}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Transaksi Terbaru
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-500 dark:text-emerald-400"
            >
              Lihat Semua
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <p className="text-sm text-slate-500 dark:text-zinc-400">
                Belum ada transaksi tercatat.
              </p>
              <button
                type="button"
                onClick={onOpenNewTransaction}
                className="mt-3 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                + Catat Transaksi Pertama
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-zinc-800/80">
              {recentTransactions.map((tx) => {
                const acc = accountMap.get(tx.account_id);
                const toAcc = tx.to_account_id ? accountMap.get(tx.to_account_id) : null;
                const cat = tx.category_id ? categoryMap.get(tx.category_id) : null;

                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => onEditTransaction(tx)}
                    className="flex w-full items-center justify-between gap-3 py-3 text-left transition hover:bg-slate-50/80 dark:hover:bg-zinc-800/40 sm:rounded-xl sm:px-2"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                        style={{
                          backgroundColor:
                            tx.type === 'transfer'
                              ? '#0ea5e9'
                              : cat?.color ?? (tx.type === 'income' ? '#10b981' : '#f43f5e'),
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
                          {formatDateID(tx.transaction_date)} •{' '}
                          {tx.type === 'transfer'
                            ? `${acc?.name ?? '-'} → ${toAcc?.name ?? '-'}`
                            : `${cat?.name ?? 'Tanpa Kategori'} • ${acc?.name ?? '-'}`}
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
          )}
        </div>
      </div>
    </div>
  );
}

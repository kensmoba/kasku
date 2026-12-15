import type { AccountInput, CategoryInput, LocalFinanceData } from '../types/finance';
import { toLocalDateISO } from './format';

export const DEFAULT_ACCOUNTS: AccountInput[] = [
  {
    name: 'Rekening BCA',
    type: 'bank',
    initial_balance: 8500000,
    color: '#3b82f6',
    icon: 'Landmark',
  },
  {
    name: 'Dompet Tunai',
    type: 'cash',
    initial_balance: 750000,
    color: '#10b981',
    icon: 'Wallet',
  },
  {
    name: 'GoPay / QRIS',
    type: 'ewallet',
    initial_balance: 1200000,
    color: '#8b5cf6',
    icon: 'Smartphone',
  },
];

export const DEFAULT_CATEGORIES: CategoryInput[] = [
  // Pemasukan
  { name: 'Gaji Bulanan', type: 'income', color: '#10b981', icon: 'Briefcase' },
  { name: 'Freelance & Proyek', type: 'income', color: '#06b6d4', icon: 'Laptop' },
  { name: 'Bonus & Hadiah', type: 'income', color: '#f59e0b', icon: 'Gift' },
  { name: 'Dividen & Investasi', type: 'income', color: '#8b5cf6', icon: 'TrendingUp' },
  // Pengeluaran
  { name: 'Makan & Minum', type: 'expense', color: '#f97316', icon: 'Utensils' },
  { name: 'Transportasi', type: 'expense', color: '#3b82f6', icon: 'Car' },
  { name: 'Tagihan & Utilitas', type: 'expense', color: '#ef4444', icon: 'Zap' },
  { name: 'Belanja Kebutuhan', type: 'expense', color: '#ec4899', icon: 'ShoppingBag' },
  { name: 'Hunian & Kos', type: 'expense', color: '#6366f1', icon: 'Home' },
  { name: 'Hiburan & Kopi', type: 'expense', color: '#a855f7', icon: 'Coffee' },
  { name: 'Kesehatan', type: 'expense', color: '#14b8a6', icon: 'HeartPulse' },
];

function createUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function daysAgoInMonth(monthsAgo: number, dayOfMonth: number): string {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1);
  const maxDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  const safeDay = Math.min(dayOfMonth, maxDay, monthsAgo === 0 ? now.getDate() : maxDay);
  const d = new Date(target.getFullYear(), target.getMonth(), Math.max(1, safeDay));
  return toLocalDateISO(d);
}

export function createSampleLocalData(): LocalFinanceData {
  const nowIso = new Date().toISOString();

  const accounts = DEFAULT_ACCOUNTS.map((acc) => ({
    ...acc,
    id: createUuid(),
    created_at: nowIso,
  }));

  const categories = DEFAULT_CATEGORIES.map((cat) => ({
    ...cat,
    id: createUuid(),
    created_at: nowIso,
  }));

  const accBank = accounts[0].id;
  const accCash = accounts[1].id;
  const accEwallet = accounts[2].id;

  const catByName = (name: string) =>
    categories.find((c) => c.name === name)?.id ?? categories[0].id;

  const sampleItems: Array<{
    monthsAgo: number;
    day: number;
    type: 'income' | 'expense' | 'transfer';
    amount: number;
    account_id: string;
    to_account_id?: string | null;
    categoryName?: string;
    title: string;
    notes?: string;
  }> = [
    // 5 bulan lalu
    { monthsAgo: 5, day: 1, type: 'income', amount: 11500000, account_id: accBank, categoryName: 'Gaji Bulanan', title: 'Gaji Bulan Ini' },
    { monthsAgo: 5, day: 2, type: 'expense', amount: 2200000, account_id: accBank, categoryName: 'Hunian & Kos', title: 'Sewa Tempat Tinggal' },
    { monthsAgo: 5, day: 5, type: 'transfer', amount: 1000000, account_id: accBank, to_account_id: accEwallet, title: 'Top Up GoPay' },
    { monthsAgo: 5, day: 9, type: 'expense', amount: 640000, account_id: accBank, categoryName: 'Tagihan & Utilitas', title: 'Listrik & Internet' },
    { monthsAgo: 5, day: 14, type: 'expense', amount: 1450000, account_id: accEwallet, categoryName: 'Makan & Minum', title: 'Kuliner & Makan Harian' },
    { monthsAgo: 5, day: 21, type: 'expense', amount: 520000, account_id: accCash, categoryName: 'Transportasi', title: 'Bensin & Tol' },

    // 4 bulan lalu
    { monthsAgo: 4, day: 1, type: 'income', amount: 11500000, account_id: accBank, categoryName: 'Gaji Bulanan', title: 'Gaji Bulan Ini' },
    { monthsAgo: 4, day: 11, type: 'income', amount: 2250000, account_id: accBank, categoryName: 'Freelance & Proyek', title: 'Proyek Desain UI' },
    { monthsAgo: 4, day: 2, type: 'expense', amount: 2200000, account_id: accBank, categoryName: 'Hunian & Kos', title: 'Sewa Tempat Tinggal' },
    { monthsAgo: 4, day: 7, type: 'expense', amount: 685000, account_id: accBank, categoryName: 'Tagihan & Utilitas', title: 'Listrik, Air & WiFi' },
    { monthsAgo: 4, day: 15, type: 'expense', amount: 1620000, account_id: accEwallet, categoryName: 'Makan & Minum', title: 'Belanja Dapur & Makan' },
    { monthsAgo: 4, day: 23, type: 'expense', amount: 980000, account_id: accBank, categoryName: 'Belanja Kebutuhan', title: 'Kebutuhan Rumah Tangga' },

    // 3 bulan lalu
    { monthsAgo: 3, day: 1, type: 'income', amount: 11500000, account_id: accBank, categoryName: 'Gaji Bulanan', title: 'Gaji Bulan Ini' },
    { monthsAgo: 3, day: 2, type: 'expense', amount: 2200000, account_id: accBank, categoryName: 'Hunian & Kos', title: 'Sewa Tempat Tinggal' },
    { monthsAgo: 3, day: 8, type: 'expense', amount: 620000, account_id: accBank, categoryName: 'Tagihan & Utilitas', title: 'Listrik & Internet' },
    { monthsAgo: 3, day: 12, type: 'expense', amount: 1380000, account_id: accEwallet, categoryName: 'Makan & Minum', title: 'Makan Siang & Malam' },
    { monthsAgo: 3, day: 19, type: 'expense', amount: 450000, account_id: accEwallet, categoryName: 'Hiburan & Kopi', title: 'Nonton & Ngopi Akhir Pekan' },
    { monthsAgo: 3, day: 25, type: 'expense', amount: 610000, account_id: accCash, categoryName: 'Transportasi', title: 'BBM & Parkir Bulanan' },

    // 2 bulan lalu
    { monthsAgo: 2, day: 1, type: 'income', amount: 12000000, account_id: accBank, categoryName: 'Gaji Bulanan', title: 'Gaji Bulan Ini' },
    { monthsAgo: 2, day: 16, type: 'income', amount: 1500000, account_id: accBank, categoryName: 'Bonus & Hadiah', title: 'Insentif Kinerja' },
    { monthsAgo: 2, day: 2, type: 'expense', amount: 2200000, account_id: accBank, categoryName: 'Hunian & Kos', title: 'Sewa Tempat Tinggal' },
    { monthsAgo: 2, day: 6, type: 'transfer', amount: 1200000, account_id: accBank, to_account_id: accEwallet, title: 'Isi Saldo QRIS' },
    { monthsAgo: 2, day: 10, type: 'expense', amount: 650000, account_id: accBank, categoryName: 'Tagihan & Utilitas', title: 'Tagihan Listrik & Internet' },
    { monthsAgo: 2, day: 18, type: 'expense', amount: 1550000, account_id: accEwallet, categoryName: 'Makan & Minum', title: 'Makan & Groceries' },
    { monthsAgo: 2, day: 24, type: 'expense', amount: 720000, account_id: accBank, categoryName: 'Kesehatan', title: 'Vitamin & Check-up Rutin' },

    // Bulan lalu
    { monthsAgo: 1, day: 1, type: 'income', amount: 12000000, account_id: accBank, categoryName: 'Gaji Bulanan', title: 'Gaji Bulan Ini' },
    { monthsAgo: 1, day: 14, type: 'income', amount: 3100000, account_id: accBank, categoryName: 'Freelance & Proyek', title: 'Pembuatan Landing Page' },
    { monthsAgo: 1, day: 2, type: 'expense', amount: 2200000, account_id: accBank, categoryName: 'Hunian & Kos', title: 'Sewa Tempat Tinggal' },
    { monthsAgo: 1, day: 5, type: 'expense', amount: 645000, account_id: accBank, categoryName: 'Tagihan & Utilitas', title: 'Listrik & WiFi Rumah' },
    { monthsAgo: 1, day: 11, type: 'expense', amount: 1490000, account_id: accEwallet, categoryName: 'Makan & Minum', title: 'Belanja Bahan Masak & Makan' },
    { monthsAgo: 1, day: 17, type: 'expense', amount: 890000, account_id: accBank, categoryName: 'Belanja Kebutuhan', title: 'Perlengkapan Kerja' },
    { monthsAgo: 1, day: 22, type: 'expense', amount: 480000, account_id: accCash, categoryName: 'Transportasi', title: 'BBM & Servis Ringan' },

    // Bulan ini
    { monthsAgo: 0, day: 1, type: 'income', amount: 12000000, account_id: accBank, categoryName: 'Gaji Bulanan', title: 'Gaji Pokok Bulanan', notes: 'Transfer payroll bulanan' },
    { monthsAgo: 0, day: 2, type: 'expense', amount: 2200000, account_id: accBank, categoryName: 'Hunian & Kos', title: 'Bayar Sewa Bulanan' },
    { monthsAgo: 0, day: 4, type: 'transfer', amount: 1000000, account_id: accBank, to_account_id: accEwallet, title: 'Top Up E-Wallet Harian' },
    { monthsAgo: 0, day: 5, type: 'expense', amount: 635000, account_id: accBank, categoryName: 'Tagihan & Utilitas', title: 'Tagihan Listrik & Internet' },
    { monthsAgo: 0, day: 7, type: 'expense', amount: 285000, account_id: accEwallet, categoryName: 'Makan & Minum', title: 'Belanja Sayur & Buah', notes: 'Supermarket mingguan' },
    { monthsAgo: 0, day: 9, type: 'expense', amount: 165000, account_id: accCash, categoryName: 'Transportasi', title: 'Isi BBM Pertamax' },
    { monthsAgo: 0, day: 11, type: 'income', amount: 1750000, account_id: accBank, categoryName: 'Freelance & Proyek', title: 'Konsultasi Aplikasi Web' },
    { monthsAgo: 0, day: 12, type: 'expense', amount: 95000, account_id: accEwallet, categoryName: 'Hiburan & Kopi', title: 'Kopi Susu & Snack Sore' },
    { monthsAgo: 0, day: 14, type: 'expense', amount: 420000, account_id: accEwallet, categoryName: 'Makan & Minum', title: 'Makan Malam Keluarga' },
  ];

  const transactions = sampleItems.map((item, idx) => ({
    id: createUuid(),
    type: item.type,
    amount: item.amount,
    account_id: item.account_id,
    to_account_id: item.to_account_id ?? null,
    category_id: item.categoryName ? catByName(item.categoryName) : null,
    title: item.title,
    notes: item.notes ?? '',
    transaction_date: daysAgoInMonth(item.monthsAgo, item.day),
    created_at: new Date(Date.now() - (sampleItems.length - idx) * 60000).toISOString(),
  }));

  return {
    accounts,
    categories,
    transactions,
  };
}

export const SUPABASE_SCHEMA_SQL = `-- Skema Database KasKu untuk Supabase (PostgreSQL + RLS + Realtime)
create extension if not exists "pgcrypto";

create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  type text not null check (type in ('cash', 'bank', 'ewallet', 'investment')),
  initial_balance numeric(15, 2) not null default 0,
  color text not null default '#10b981',
  icon text not null default 'Wallet',
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  type text not null check (type in ('income', 'expense')),
  color text not null default '#6366f1',
  icon text not null default 'Tag',
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('income', 'expense', 'transfer')),
  amount numeric(15, 2) not null check (amount > 0),
  account_id uuid not null references public.accounts(id) on delete restrict,
  to_account_id uuid references public.accounts(id) on delete restrict,
  category_id uuid references public.categories(id) on delete set null,
  title text not null,
  notes text default '',
  transaction_date date not null default current_date,
  created_at timestamptz not null default now(),
  constraint transactions_transfer_diff_accounts check (
    to_account_id is null or to_account_id <> account_id
  )
);

create index if not exists idx_accounts_user_id on public.accounts (user_id);
create index if not exists idx_categories_user_id on public.categories (user_id);
create index if not exists idx_transactions_user_date on public.transactions (user_id, transaction_date desc);
create index if not exists idx_transactions_account_id on public.transactions (account_id);
create index if not exists idx_transactions_user_account on public.transactions (user_id, account_id);
create index if not exists idx_transactions_to_account on public.transactions (to_account_id) where to_account_id is not null;
create index if not exists idx_transactions_category on public.transactions (category_id) where category_id is not null;
create index if not exists idx_transactions_user_type on public.transactions (user_id, type);

grant select, insert, update, delete on public.accounts, public.categories, public.transactions to authenticated;

alter table public.accounts enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;

drop policy if exists "accounts_select_own" on public.accounts;
create policy "accounts_select_own" on public.accounts for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "accounts_insert_own" on public.accounts;
create policy "accounts_insert_own" on public.accounts for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "accounts_update_own" on public.accounts;
create policy "accounts_update_own" on public.accounts for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "accounts_delete_own" on public.accounts;
create policy "accounts_delete_own" on public.accounts for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "categories_select_own" on public.categories;
create policy "categories_select_own" on public.categories for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "categories_insert_own" on public.categories;
create policy "categories_insert_own" on public.categories for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "categories_update_own" on public.categories;
create policy "categories_update_own" on public.categories for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "categories_delete_own" on public.categories;
create policy "categories_delete_own" on public.categories for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own" on public.transactions for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "transactions_insert_own" on public.transactions;
create policy "transactions_insert_own" on public.transactions for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "transactions_update_own" on public.transactions;
create policy "transactions_update_own" on public.transactions for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "transactions_delete_own" on public.transactions;
create policy "transactions_delete_own" on public.transactions for delete to authenticated using ((select auth.uid()) = user_id);

do $$
declare tbl text;
begin
  foreach tbl in array array['accounts', 'categories', 'transactions']
  loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end $$;`;

-- Skema Database KasKu untuk Supabase (PostgreSQL + RLS + Realtime)
-- Jalankan seluruh script ini di SQL Editor proyek Supabase Anda.

create extension if not exists "pgcrypto";

-- 1. Tabel Dompet / Rekening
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

-- 2. Tabel Kategori Pemasukan & Pengeluaran
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  type text not null check (type in ('income', 'expense')),
  color text not null default '#6366f1',
  icon text not null default 'Tag',
  created_at timestamptz not null default now()
);

-- 3. Tabel Transaksi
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

-- Index untuk performa query, foreign key & filter riwayat
create index if not exists idx_accounts_user_id on public.accounts (user_id);
create index if not exists idx_categories_user_id on public.categories (user_id);
create index if not exists idx_transactions_user_date on public.transactions (user_id, transaction_date desc);
create index if not exists idx_transactions_account_id on public.transactions (account_id);
create index if not exists idx_transactions_user_account on public.transactions (user_id, account_id);
create index if not exists idx_transactions_to_account on public.transactions (to_account_id) where to_account_id is not null;
create index if not exists idx_transactions_category on public.transactions (category_id) where category_id is not null;
create index if not exists idx_transactions_user_type on public.transactions (user_id, type);

-- Hak akses Data API untuk role authenticated
grant select, insert, update, delete on public.accounts, public.categories, public.transactions to authenticated;

-- Aktifkan Row Level Security (RLS) agar tiap pengguna hanya bisa mengakses datanya sendiri
alter table public.accounts enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;

-- Kebijakan RLS untuk accounts
drop policy if exists "accounts_select_own" on public.accounts;
create policy "accounts_select_own" on public.accounts
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "accounts_insert_own" on public.accounts;
create policy "accounts_insert_own" on public.accounts
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "accounts_update_own" on public.accounts;
create policy "accounts_update_own" on public.accounts
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "accounts_delete_own" on public.accounts;
create policy "accounts_delete_own" on public.accounts
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Kebijakan RLS untuk categories
drop policy if exists "categories_select_own" on public.categories;
create policy "categories_select_own" on public.categories
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "categories_insert_own" on public.categories;
create policy "categories_insert_own" on public.categories
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "categories_update_own" on public.categories;
create policy "categories_update_own" on public.categories
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "categories_delete_own" on public.categories;
create policy "categories_delete_own" on public.categories
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Kebijakan RLS untuk transactions
drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own" on public.transactions
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "transactions_insert_own" on public.transactions;
create policy "transactions_insert_own" on public.transactions
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "transactions_update_own" on public.transactions;
create policy "transactions_update_own" on public.transactions
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "transactions_delete_own" on public.transactions;
create policy "transactions_delete_own" on public.transactions
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Aktifkan Realtime Publication secara idempoten untuk sinkronisasi HP <-> Laptop
do $$
declare
  tbl text;
begin
  foreach tbl in array array['accounts', 'categories', 'transactions']
  loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end $$;

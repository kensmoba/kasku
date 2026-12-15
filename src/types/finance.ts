export type AccountType = 'cash' | 'bank' | 'ewallet' | 'investment';

export type CategoryType = 'income' | 'expense';

export type TransactionType = 'income' | 'expense' | 'transfer';

export type NavTab = 'dashboard' | 'transactions' | 'categories' | 'settings';

export type PeriodKey =
  | 'this_month'
  | 'last_month'
  | '3_months'
  | '6_months'
  | 'this_year'
  | 'all';

export type SyncStatus = 'local' | 'connecting' | 'live' | 'offline' | 'error';

export type StorageMode = 'local' | 'supabase';

export interface Account {
  id: string;
  user_id?: string;
  name: string;
  type: AccountType;
  initial_balance: number;
  color: string;
  icon: string;
  created_at: string;
}

export interface AccountWithBalance extends Account {
  currentBalance: number;
}

export interface Category {
  id: string;
  user_id?: string;
  name: string;
  type: CategoryType;
  color: string;
  icon: string;
  created_at: string;
}

export interface Transaction {
  id: string;
  user_id?: string;
  type: TransactionType;
  amount: number;
  account_id: string;
  to_account_id?: string | null;
  category_id?: string | null;
  title: string;
  notes?: string;
  transaction_date: string; // YYYY-MM-DD
  created_at: string;
}

export interface AccountInput {
  name: string;
  type: AccountType;
  initial_balance: number;
  color: string;
  icon: string;
}

export interface CategoryInput {
  name: string;
  type: CategoryType;
  color: string;
  icon: string;
}

export interface TransactionInput {
  type: TransactionType;
  amount: number;
  account_id: string;
  to_account_id?: string | null;
  category_id?: string | null;
  title: string;
  notes?: string;
  transaction_date: string;
}

export interface TransactionFilter {
  search: string;
  type: 'all' | TransactionType;
  categoryId: string;
  accountId: string;
  startDate: string;
  endDate: string;
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  source: 'env' | 'localStorage';
}

export interface LocalFinanceData {
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
}

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

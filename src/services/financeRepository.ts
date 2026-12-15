import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import type {
  Account,
  AccountInput,
  Category,
  CategoryInput,
  LocalFinanceData,
  SyncStatus,
  Transaction,
  TransactionInput,
} from '../types/finance';
import {
  DEFAULT_ACCOUNTS,
  DEFAULT_CATEGORIES,
  createSampleLocalData,
} from '../utils/seedData';

const LOCAL_DATA_KEY = 'kasku_local_data_v1';

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function mapAccountRow(row: Record<string, unknown>): Account {
  return {
    id: String(row.id),
    user_id: row.user_id ? String(row.user_id) : undefined,
    name: String(row.name),
    type: row.type as Account['type'],
    initial_balance: Number(row.initial_balance ?? 0),
    color: String(row.color ?? '#10b981'),
    icon: String(row.icon ?? 'Wallet'),
    created_at: String(row.created_at ?? new Date().toISOString()),
  };
}

function mapCategoryRow(row: Record<string, unknown>): Category {
  return {
    id: String(row.id),
    user_id: row.user_id ? String(row.user_id) : undefined,
    name: String(row.name),
    type: row.type as Category['type'],
    color: String(row.color ?? '#6366f1'),
    icon: String(row.icon ?? 'Tag'),
    created_at: String(row.created_at ?? new Date().toISOString()),
  };
}

function mapTransactionRow(row: Record<string, unknown>): Transaction {
  return {
    id: String(row.id),
    user_id: row.user_id ? String(row.user_id) : undefined,
    type: row.type as Transaction['type'],
    amount: Number(row.amount ?? 0),
    account_id: String(row.account_id),
    to_account_id: row.to_account_id ? String(row.to_account_id) : null,
    category_id: row.category_id ? String(row.category_id) : null,
    title: String(row.title),
    notes: row.notes ? String(row.notes) : '',
    transaction_date: String(row.transaction_date),
    created_at: String(row.created_at ?? new Date().toISOString()),
  };
}

// ==========================================
// LOCAL STORAGE REPOSITORY
// ==========================================

export function loadLocalData(): LocalFinanceData {
  try {
    const raw = localStorage.getItem(LOCAL_DATA_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalFinanceData>;
      if (
        Array.isArray(parsed.accounts) &&
        Array.isArray(parsed.categories) &&
        Array.isArray(parsed.transactions)
      ) {
        return {
          accounts: parsed.accounts.map((a) => ({
            ...a,
            initial_balance: Number(a.initial_balance ?? 0),
          })),
          categories: parsed.categories,
          transactions: parsed.transactions.map((t) => ({
            ...t,
            amount: Number(t.amount ?? 0),
          })),
        };
      }
    }
  } catch {
    // Fallback ke sample data
  }
  const sample = createSampleLocalData();
  saveLocalData(sample);
  return sample;
}

export function saveLocalData(data: LocalFinanceData): void {
  localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(data));
}

export function resetLocalToSample(): LocalFinanceData {
  const sample = createSampleLocalData();
  saveLocalData(sample);
  return sample;
}

export function clearLocalDataKeepDefaults(): LocalFinanceData {
  const now = new Date().toISOString();
  const emptyWithDefaults: LocalFinanceData = {
    accounts: DEFAULT_ACCOUNTS.map((a) => ({ ...a, id: generateId(), created_at: now })),
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c, id: generateId(), created_at: now })),
    transactions: [],
  };
  saveLocalData(emptyWithDefaults);
  return emptyWithDefaults;
}

export function createLocalAccount(input: AccountInput): Account {
  const data = loadLocalData();
  const created: Account = {
    ...input,
    id: generateId(),
    created_at: new Date().toISOString(),
  };
  saveLocalData({ ...data, accounts: [...data.accounts, created] });
  return created;
}

export function updateLocalAccount(id: string, input: Partial<AccountInput>): Account {
  const data = loadLocalData();
  let updatedItem: Account | null = null;
  const accounts = data.accounts.map((acc) => {
    if (acc.id === id) {
      updatedItem = { ...acc, ...input };
      return updatedItem;
    }
    return acc;
  });
  if (!updatedItem) throw new Error('Dompet tidak ditemukan.');
  saveLocalData({ ...data, accounts });
  return updatedItem;
}

export function deleteLocalAccount(id: string): void {
  const data = loadLocalData();
  const used = data.transactions.some((t) => t.account_id === id || t.to_account_id === id);
  if (used) {
    throw new Error('Dompet masih memiliki riwayat transaksi. Hapus atau pindahkan transaksinya terlebih dahulu.');
  }
  saveLocalData({
    ...data,
    accounts: data.accounts.filter((a) => a.id !== id),
  });
}

export function createLocalCategory(input: CategoryInput): Category {
  const data = loadLocalData();
  const created: Category = {
    ...input,
    id: generateId(),
    created_at: new Date().toISOString(),
  };
  saveLocalData({ ...data, categories: [...data.categories, created] });
  return created;
}

export function updateLocalCategory(id: string, input: Partial<CategoryInput>): Category {
  const data = loadLocalData();
  let updatedItem: Category | null = null;
  const categories = data.categories.map((cat) => {
    if (cat.id === id) {
      updatedItem = { ...cat, ...input };
      return updatedItem;
    }
    return cat;
  });
  if (!updatedItem) throw new Error('Kategori tidak ditemukan.');
  saveLocalData({ ...data, categories });
  return updatedItem;
}

export function deleteLocalCategory(id: string): void {
  const data = loadLocalData();
  const transactions = data.transactions.map((t) =>
    t.category_id === id ? { ...t, category_id: null } : t,
  );
  saveLocalData({
    ...data,
    categories: data.categories.filter((c) => c.id !== id),
    transactions,
  });
}

export function createLocalTransaction(input: TransactionInput): Transaction {
  const data = loadLocalData();
  const created: Transaction = {
    ...input,
    id: generateId(),
    to_account_id: input.type === 'transfer' ? (input.to_account_id ?? null) : null,
    category_id: input.type === 'transfer' ? null : (input.category_id ?? null),
    notes: input.notes ?? '',
    created_at: new Date().toISOString(),
  };
  saveLocalData({ ...data, transactions: [created, ...data.transactions] });
  return created;
}

export function updateLocalTransaction(id: string, input: Partial<TransactionInput>): Transaction {
  const data = loadLocalData();
  let updatedItem: Transaction | null = null;
  const transactions = data.transactions.map((tx) => {
    if (tx.id === id) {
      const nextType = input.type ?? tx.type;
      updatedItem = {
        ...tx,
        ...input,
        to_account_id: nextType === 'transfer' ? (input.to_account_id ?? tx.to_account_id ?? null) : null,
        category_id: nextType === 'transfer' ? null : (input.category_id ?? tx.category_id ?? null),
      };
      return updatedItem;
    }
    return tx;
  });
  if (!updatedItem) throw new Error('Transaksi tidak ditemukan.');
  saveLocalData({ ...data, transactions });
  return updatedItem;
}

export function deleteLocalTransaction(id: string): void {
  const data = loadLocalData();
  saveLocalData({
    ...data,
    transactions: data.transactions.filter((t) => t.id !== id),
  });
}

// ==========================================
// SUPABASE CLOUD REPOSITORY
// ==========================================

export async function fetchSupabaseAll(
  client: SupabaseClient,
  userId: string,
): Promise<LocalFinanceData> {
  const [accRes, catRes, txRes] = await Promise.all([
    client
      .from('accounts')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true }),
    client
      .from('categories')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true }),
    client
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .order('transaction_date', { ascending: false })
      .order('created_at', { ascending: false }),
  ]);

  if (accRes.error) throw new Error(accRes.error.message);
  if (catRes.error) throw new Error(catRes.error.message);
  if (txRes.error) throw new Error(txRes.error.message);

  let accounts = (accRes.data ?? []).map((r) => mapAccountRow(r as Record<string, unknown>));
  let categories = (catRes.data ?? []).map((r) => mapCategoryRow(r as Record<string, unknown>));
  const transactions = (txRes.data ?? []).map((r) => mapTransactionRow(r as Record<string, unknown>));

  // Auto-seed dompet & kategori default untuk akun baru yang masih kosong
  if (accounts.length === 0 && categories.length === 0 && transactions.length === 0) {
    const seeded = await seedDefaultUserData(client, userId);
    accounts = seeded.accounts;
    categories = seeded.categories;
  }

  return { accounts, categories, transactions };
}

export async function seedDefaultUserData(
  client: SupabaseClient,
  userId: string,
): Promise<{ accounts: Account[]; categories: Category[] }> {
  const accPayload = DEFAULT_ACCOUNTS.map((a) => ({ ...a, user_id: userId }));
  const catPayload = DEFAULT_CATEGORIES.map((c) => ({ ...c, user_id: userId }));

  const [accRes, catRes] = await Promise.all([
    client.from('accounts').insert(accPayload).select('*'),
    client.from('categories').insert(catPayload).select('*'),
  ]);

  if (accRes.error) throw new Error(accRes.error.message);
  if (catRes.error) throw new Error(catRes.error.message);

  return {
    accounts: (accRes.data ?? []).map((r) => mapAccountRow(r as Record<string, unknown>)),
    categories: (catRes.data ?? []).map((r) => mapCategoryRow(r as Record<string, unknown>)),
  };
}

export async function uploadLocalDataToSupabase(
  client: SupabaseClient,
  userId: string,
  localData: LocalFinanceData,
): Promise<{ accounts: number; categories: number; transactions: number }> {
  const accountIdMap = new Map<string, string>();
  const categoryIdMap = new Map<string, string>();

  const existing = await fetchSupabaseAll(client, userId);

  // Map existing accounts by name or insert missing
  for (const acc of localData.accounts) {
    const match = existing.accounts.find(
      (e) => e.name.toLowerCase() === acc.name.toLowerCase(),
    );
    if (match) {
      accountIdMap.set(acc.id, match.id);
    } else {
      const { data, error } = await client
        .from('accounts')
        .insert({
          user_id: userId,
          name: acc.name,
          type: acc.type,
          initial_balance: acc.initial_balance,
          color: acc.color,
          icon: acc.icon,
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      accountIdMap.set(acc.id, String(data.id));
    }
  }

  // Map existing categories by name+type or insert missing
  for (const cat of localData.categories) {
    const match = existing.categories.find(
      (e) => e.name.toLowerCase() === cat.name.toLowerCase() && e.type === cat.type,
    );
    if (match) {
      categoryIdMap.set(cat.id, match.id);
    } else {
      const { data, error } = await client
        .from('categories')
        .insert({
          user_id: userId,
          name: cat.name,
          type: cat.type,
          color: cat.color,
          icon: cat.icon,
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      categoryIdMap.set(cat.id, String(data.id));
    }
  }

  const txPayloads = localData.transactions
    .filter((tx) => accountIdMap.has(tx.account_id))
    .map((tx) => ({
      user_id: userId,
      type: tx.type,
      amount: tx.amount,
      account_id: accountIdMap.get(tx.account_id)!,
      to_account_id:
        tx.type === 'transfer' && tx.to_account_id
          ? (accountIdMap.get(tx.to_account_id) ?? null)
          : null,
      category_id:
        tx.type !== 'transfer' && tx.category_id
          ? (categoryIdMap.get(tx.category_id) ?? null)
          : null,
      title: tx.title,
      notes: tx.notes ?? '',
      transaction_date: tx.transaction_date,
    }));

  if (txPayloads.length > 0) {
    const { error } = await client.from('transactions').insert(txPayloads);
    if (error) throw new Error(error.message);
  }

  return {
    accounts: localData.accounts.length,
    categories: localData.categories.length,
    transactions: txPayloads.length,
  };
}

export async function createSupabaseAccount(
  client: SupabaseClient,
  userId: string,
  input: AccountInput,
): Promise<Account> {
  const { data, error } = await client
    .from('accounts')
    .insert({ ...input, user_id: userId })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return mapAccountRow(data as Record<string, unknown>);
}

export async function updateSupabaseAccount(
  client: SupabaseClient,
  id: string,
  input: Partial<AccountInput>,
): Promise<Account> {
  const { data, error } = await client
    .from('accounts')
    .update(input)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return mapAccountRow(data as Record<string, unknown>);
}

export async function deleteSupabaseAccount(
  client: SupabaseClient,
  id: string,
): Promise<void> {
  const { error } = await client.from('accounts').delete().eq('id', id);
  if (error) {
    if (error.code === '23503') {
      throw new Error('Dompet masih memiliki transaksi terkait. Hapus transaksinya terlebih dahulu.');
    }
    throw new Error(error.message);
  }
}

export async function createSupabaseCategory(
  client: SupabaseClient,
  userId: string,
  input: CategoryInput,
): Promise<Category> {
  const { data, error } = await client
    .from('categories')
    .insert({ ...input, user_id: userId })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return mapCategoryRow(data as Record<string, unknown>);
}

export async function updateSupabaseCategory(
  client: SupabaseClient,
  id: string,
  input: Partial<CategoryInput>,
): Promise<Category> {
  const { data, error } = await client
    .from('categories')
    .update(input)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return mapCategoryRow(data as Record<string, unknown>);
}

export async function deleteSupabaseCategory(
  client: SupabaseClient,
  id: string,
): Promise<void> {
  const { error } = await client.from('categories').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function createSupabaseTransaction(
  client: SupabaseClient,
  userId: string,
  input: TransactionInput,
): Promise<Transaction> {
  const payload = {
    user_id: userId,
    type: input.type,
    amount: input.amount,
    account_id: input.account_id,
    to_account_id: input.type === 'transfer' ? (input.to_account_id ?? null) : null,
    category_id: input.type === 'transfer' ? null : (input.category_id ?? null),
    title: input.title,
    notes: input.notes ?? '',
    transaction_date: input.transaction_date,
  };
  const { data, error } = await client
    .from('transactions')
    .insert(payload)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return mapTransactionRow(data as Record<string, unknown>);
}

export async function updateSupabaseTransaction(
  client: SupabaseClient,
  id: string,
  input: Partial<TransactionInput>,
): Promise<Transaction> {
  const payload: Record<string, unknown> = { ...input };
  if (input.type === 'transfer') {
    payload.category_id = null;
  } else if (input.type === 'income' || input.type === 'expense') {
    payload.to_account_id = null;
  }

  const { data, error } = await client
    .from('transactions')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return mapTransactionRow(data as Record<string, unknown>);
}

export async function deleteSupabaseTransaction(
  client: SupabaseClient,
  id: string,
): Promise<void> {
  const { error } = await client.from('transactions').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export interface RealtimeCallbacks {
  onStatusChange: (status: SyncStatus) => void;
  onAccountUpsert: (account: Account) => void;
  onAccountDelete: (id: string) => void;
  onCategoryUpsert: (category: Category) => void;
  onCategoryDelete: (id: string) => void;
  onTransactionUpsert: (transaction: Transaction) => void;
  onTransactionDelete: (id: string) => void;
}

export function subscribeSupabaseRealtime(
  client: SupabaseClient,
  userId: string,
  callbacks: RealtimeCallbacks,
): () => void {
  callbacks.onStatusChange('connecting');

  const channel: RealtimeChannel = client
    .channel(`kasku-sync-${userId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'accounts', filter: `user_id=eq.${userId}` },
      (payload) => {
        if (payload.eventType === 'DELETE') {
          const oldId = (payload.old as Record<string, unknown>)?.id;
          if (oldId) callbacks.onAccountDelete(String(oldId));
        } else if (payload.new) {
          callbacks.onAccountUpsert(mapAccountRow(payload.new as Record<string, unknown>));
        }
      },
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'categories', filter: `user_id=eq.${userId}` },
      (payload) => {
        if (payload.eventType === 'DELETE') {
          const oldId = (payload.old as Record<string, unknown>)?.id;
          if (oldId) callbacks.onCategoryDelete(String(oldId));
        } else if (payload.new) {
          callbacks.onCategoryUpsert(mapCategoryRow(payload.new as Record<string, unknown>));
        }
      },
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'transactions', filter: `user_id=eq.${userId}` },
      (payload) => {
        if (payload.eventType === 'DELETE') {
          const oldId = (payload.old as Record<string, unknown>)?.id;
          if (oldId) callbacks.onTransactionDelete(String(oldId));
        } else if (payload.new) {
          callbacks.onTransactionUpsert(mapTransactionRow(payload.new as Record<string, unknown>));
        }
      },
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        callbacks.onStatusChange('live');
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        callbacks.onStatusChange('error');
      } else if (status === 'CLOSED') {
        callbacks.onStatusChange('offline');
      }
    });

  return () => {
    void client.removeChannel(channel);
  };
}

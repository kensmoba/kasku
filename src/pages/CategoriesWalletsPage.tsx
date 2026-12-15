import React, { useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import type { Account, AccountType, Category, CategoryType } from '../types/finance';
import { useFinance } from '../context/FinanceContext';
import {
  formatIDR,
  formatNumberInput,
  getAccountTypeLabel,
  parseCurrencyInput,
} from '../utils/format';
import { DynamicIcon, IconColorPicker } from '../components/IconPicker';

export function CategoriesWalletsPage() {
  const {
    accounts,
    categories,
    addAccount,
    editAccount,
    removeAccount,
    addCategory,
    editCategory,
    removeCategory,
    showToast,
  } = useFinance();

  // Wallet modal state
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [accName, setAccName] = useState('');
  const [accType, setAccType] = useState<AccountType>('bank');
  const [accInitial, setAccInitial] = useState(0);
  const [accInitialText, setAccInitialText] = useState('');
  const [accColor, setAccColor] = useState('#10b981');
  const [accIcon, setAccIcon] = useState('Wallet');

  // Category modal state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catType, setCatType] = useState<CategoryType>('expense');
  const [catColor, setCatColor] = useState('#f97316');
  const [catIcon, setCatIcon] = useState('Utensils');

  const [saving, setSaving] = useState(false);

  function openNewWallet() {
    setEditingAccount(null);
    setAccName('');
    setAccType('bank');
    setAccInitial(0);
    setAccInitialText('');
    setAccColor('#10b981');
    setAccIcon('Landmark');
    setWalletModalOpen(true);
  }

  function openEditWallet(acc: Account) {
    setEditingAccount(acc);
    setAccName(acc.name);
    setAccType(acc.type);
    setAccInitial(acc.initial_balance);
    setAccInitialText(formatNumberInput(acc.initial_balance));
    setAccColor(acc.color);
    setAccIcon(acc.icon);
    setWalletModalOpen(true);
  }

  function openNewCategory(defaultType: CategoryType) {
    setEditingCategory(null);
    setCatName('');
    setCatType(defaultType);
    setCatColor(defaultType === 'income' ? '#10b981' : '#f97316');
    setCatIcon(defaultType === 'income' ? 'Briefcase' : 'Tag');
    setCatModalOpen(true);
  }

  function openEditCategory(cat: Category) {
    setEditingCategory(cat);
    setCatName(cat.name);
    setCatType(cat.type);
    setCatColor(cat.color);
    setCatIcon(cat.icon);
    setCatModalOpen(true);
  }

  async function handleSaveWallet(e: React.FormEvent) {
    e.preventDefault();
    if (!accName.trim()) {
      showToast('Nama dompet wajib diisi.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: accName.trim(),
        type: accType,
        initial_balance: accInitial,
        color: accColor,
        icon: accIcon,
      };
      if (editingAccount) {
        await editAccount(editingAccount.id, payload);
      } else {
        await addAccount(payload);
      }
      setWalletModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan dompet.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteWallet(acc: Account) {
    try {
      await removeAccount(acc.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus dompet.', 'error');
    }
  }

  async function handleSaveCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!catName.trim()) {
      showToast('Nama kategori wajib diisi.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: catName.trim(),
        type: catType,
        color: catColor,
        icon: catIcon,
      };
      if (editingCategory) {
        await editCategory(editingCategory.id, payload);
      } else {
        await addCategory(payload);
      }
      setCatModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan kategori.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteCategory(cat: Category) {
    try {
      await removeCategory(cat.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus kategori.', 'error');
    }
  }

  const incomeCategories = categories.filter((c) => c.type === 'income');
  const expenseCategories = categories.filter((c) => c.type === 'expense');

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Dompet & Kategori Custom
        </h1>
        <p className="text-sm text-slate-500 dark:text-zinc-400">
          Atur sumber dana (Tunai, Rekening Bank, E-Wallet) dan kategori transaksi sesuai gaya hidup Anda.
        </p>
      </div>

      {/* Dompet & Rekening */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Dompet & Rekening</h2>
          <button
            type="button"
            onClick={openNewWallet}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-500"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Dompet
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {accounts.map((acc) => (
            <div
              key={acc.id}
              className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-sm"
                    style={{ backgroundColor: acc.color }}
                  >
                    <DynamicIcon name={acc.icon} className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white">{acc.name}</h3>
                    <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                      {getAccountTypeLabel(acc.type)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditWallet(acc)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                    title="Edit Dompet"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteWallet(acc)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                    title="Hapus Dompet"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-5 border-t border-slate-100 pt-3 dark:border-zinc-800">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Saldo Saat Ini
                </p>
                <p className="font-mono-num text-xl font-extrabold text-slate-900 dark:text-white">
                  {formatIDR(acc.currentBalance)}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                  Saldo awal: {formatIDR(acc.initial_balance)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Kategori Pemasukan & Pengeluaran */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Pengeluaran */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Kategori Pengeluaran
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                {expenseCategories.length} kategori aktif
              </p>
            </div>
            <button
              type="button"
              onClick={() => openNewCategory('expense')}
              className="inline-flex items-center gap-1 rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-400"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah
            </button>
          </div>

          <div className="space-y-2">
            {expenseCategories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-800/40"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
                    style={{ backgroundColor: cat.color }}
                  >
                    <DynamicIcon name={cat.icon} className="h-4 w-4" />
                  </div>
                  <span className="text-sm font-semibold text-slate-800 dark:text-zinc-100">
                    {cat.name}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditCategory(cat)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-zinc-700 dark:hover:text-zinc-200"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteCategory(cat)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Pemasukan */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Kategori Pemasukan
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                {incomeCategories.length} kategori aktif
              </p>
            </div>
            <button
              type="button"
              onClick={() => openNewCategory('income')}
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-400"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah
            </button>
          </div>

          <div className="space-y-2">
            {incomeCategories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-800/40"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
                    style={{ backgroundColor: cat.color }}
                  >
                    <DynamicIcon name={cat.icon} className="h-4 w-4" />
                  </div>
                  <span className="text-sm font-semibold text-slate-800 dark:text-zinc-100">
                    {cat.name}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditCategory(cat)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-zinc-700 dark:hover:text-zinc-200"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteCategory(cat)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Modal Dompet */}
      {walletModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingAccount ? 'Edit Dompet' : 'Tambah Dompet Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setWalletModalOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveWallet(e)} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-zinc-400">
                  Nama Dompet / Rekening
                </label>
                <input
                  type="text"
                  required
                  value={accName}
                  onChange={(e) => setAccName(e.target.value)}
                  placeholder="Contoh: Bank Mandiri, OVO, Kas"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-zinc-400">
                    Jenis
                  </label>
                  <select
                    value={accType}
                    onChange={(e) => setAccType(e.target.value as AccountType)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                  >
                    <option value="bank">Bank</option>
                    <option value="cash">Tunai</option>
                    <option value="ewallet">E-Wallet</option>
                    <option value="investment">Investasi</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-zinc-400">
                    Saldo Awal (Rp)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={accInitialText}
                    onChange={(e) => {
                      const val = parseCurrencyInput(e.target.value);
                      setAccInitial(val);
                      setAccInitialText(formatNumberInput(val));
                    }}
                    placeholder="0"
                    className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-bold text-slate-900 outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                  />
                </div>
              </div>

              <IconColorPicker
                icon={accIcon}
                color={accColor}
                onIconChange={setAccIcon}
                onColorChange={setAccColor}
              />

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setWalletModalOpen(false)}
                  className="flex-1 rounded-2xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 dark:border-zinc-700 dark:text-zinc-200"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-2xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Kategori */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingCategory ? 'Edit Kategori' : 'Tambah Kategori Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveCategory(e)} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-zinc-400">
                  Nama Kategori
                </label>
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Contoh: Langganan Streaming, Bonus"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-zinc-400">
                  Tipe Kategori
                </label>
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-zinc-800">
                  <button
                    type="button"
                    onClick={() => setCatType('expense')}
                    className={`rounded-lg py-2 text-xs font-bold transition ${
                      catType === 'expense'
                        ? 'bg-rose-600 text-white'
                        : 'text-slate-600 dark:text-zinc-400'
                    }`}
                  >
                    Pengeluaran
                  </button>
                  <button
                    type="button"
                    onClick={() => setCatType('income')}
                    className={`rounded-lg py-2 text-xs font-bold transition ${
                      catType === 'income'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-600 dark:text-zinc-400'
                    }`}
                  >
                    Pemasukan
                  </button>
                </div>
              </div>

              <IconColorPicker
                icon={catIcon}
                color={catColor}
                onIconChange={setCatIcon}
                onColorChange={setCatColor}
              />

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="flex-1 rounded-2xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 dark:border-zinc-700 dark:text-zinc-200"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-2xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

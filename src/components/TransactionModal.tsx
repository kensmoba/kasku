import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Trash2, X } from 'lucide-react';
import type { Transaction, TransactionType } from '../types/finance';
import { useFinance } from '../context/FinanceContext';
import { formatIDR, formatNumberInput, parseCurrencyInput, toLocalDateISO } from '../utils/format';
import { DynamicIcon } from './IconPicker';

interface TransactionModalProps {
  isOpen: boolean;
  editingTransaction: Transaction | null;
  onClose: () => void;
}

export function TransactionModal({
  isOpen,
  editingTransaction,
  onClose,
}: TransactionModalProps) {
  const { accounts, categories, addTransaction, editTransaction, removeTransaction } = useFinance();

  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState<number>(0);
  const [amountText, setAmountText] = useState<string>('');
  const [title, setTitle] = useState<string>('');
  const [accountId, setAccountId] = useState<string>('');
  const [toAccountId, setToAccountId] = useState<string>('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [date, setDate] = useState<string>(toLocalDateISO());
  const [notes, setNotes] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === (type === 'income' ? 'income' : 'expense')),
    [categories, type],
  );

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');

    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmount(editingTransaction.amount);
      setAmountText(formatNumberInput(editingTransaction.amount));
      setTitle(editingTransaction.title);
      setAccountId(editingTransaction.account_id);
      setToAccountId(editingTransaction.to_account_id ?? accounts[1]?.id ?? '');
      setCategoryId(editingTransaction.category_id ?? '');
      setDate(editingTransaction.transaction_date);
      setNotes(editingTransaction.notes ?? '');
    } else {
      setType('expense');
      setAmount(0);
      setAmountText('');
      setTitle('');
      setAccountId(accounts[0]?.id ?? '');
      setToAccountId(accounts[1]?.id ?? accounts[0]?.id ?? '');
      const defaultExpenseCat = categories.find((c) => c.type === 'expense');
      setCategoryId(defaultExpenseCat?.id ?? '');
      setDate(toLocalDateISO());
      setNotes('');
    }
  }, [isOpen, editingTransaction, accounts, categories]);

  // Pastikan kategori sesuai tipe saat berganti tab Pemasukan <-> Pengeluaran
  useEffect(() => {
    if (!isOpen || type === 'transfer') return;
    const existsInType = filteredCategories.some((c) => c.id === categoryId);
    if (!existsInType) {
      setCategoryId(filteredCategories[0]?.id ?? '');
    }
  }, [type, filteredCategories, categoryId, isOpen]);

  if (!isOpen) return null;

  function handleAmountChange(raw: string) {
    const parsed = parseCurrencyInput(raw);
    setAmount(parsed);
    setAmountText(formatNumberInput(parsed));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    if (amount <= 0) {
      setErrorMsg('Nominal transaksi harus lebih dari Rp 0.');
      return;
    }
    if (!title.trim()) {
      setErrorMsg('Judul transaksi wajib diisi.');
      return;
    }
    if (!accountId) {
      setErrorMsg('Pilih dompet/rekening terlebih dahulu.');
      return;
    }
    if (type === 'transfer') {
      if (!toAccountId) {
        setErrorMsg('Pilih dompet tujuan transfer.');
        return;
      }
      if (accountId === toAccountId) {
        setErrorMsg('Dompet asal dan tujuan tidak boleh sama.');
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        type,
        amount,
        account_id: accountId,
        to_account_id: type === 'transfer' ? toAccountId : null,
        category_id: type === 'transfer' ? null : (categoryId || null),
        title: title.trim(),
        notes: notes.trim(),
        transaction_date: date,
      };

      if (editingTransaction) {
        await editTransaction(editingTransaction.id, payload);
      } else {
        await addTransaction(payload);
      }
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan transaksi.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!editingTransaction) return;
    setSaving(true);
    try {
      await removeTransaction(editingTransaction.id);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghapus transaksi.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900 sm:max-w-lg sm:rounded-3xl sm:p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {editingTransaction ? 'Edit Transaksi' : 'Catat Transaksi Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Type Switcher */}
        <div className="mb-5 grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100 p-1.5 dark:bg-zinc-800">
          <button
            type="button"
            onClick={() => setType('expense')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition sm:text-sm ${
              type === 'expense'
                ? 'bg-rose-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            <ArrowUpRight className="h-4 w-4" />
            Pengeluaran
          </button>
          <button
            type="button"
            onClick={() => setType('income')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition sm:text-sm ${
              type === 'income'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            <ArrowDownLeft className="h-4 w-4" />
            Pemasukan
          </button>
          <button
            type="button"
            onClick={() => setType('transfer')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition sm:text-sm ${
              type === 'transfer'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            <ArrowLeftRight className="h-4 w-4" />
            Transfer
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {/* Amount Input */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-zinc-400">
              Nominal (Rp)
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-slate-400">
                Rp
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={amountText}
                onChange={(e) => handleAmountChange(e.target.value)}
                placeholder="0"
                autoFocus
                className="font-mono-num w-full rounded-2xl border border-slate-200 bg-slate-50 py-3.5 pl-12 pr-4 text-2xl font-bold text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-white dark:focus:border-emerald-500"
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[25000, 50000, 100000, 250000, 500000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleAmountChange(String(amount + preset))}
                  className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                >
                  +{formatIDR(preset)}
                </button>
              ))}
            </div>
          </div>

          {/* Title & Date */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-zinc-400">
                Judul / Keterangan
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  type === 'transfer'
                    ? 'Contoh: Top Up GoPay'
                    : type === 'income'
                    ? 'Contoh: Gaji Bulanan'
                    : 'Contoh: Makan Siang'
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-zinc-400">
                Tanggal
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-white"
              />
            </div>
          </div>

          {/* Accounts */}
          <div className={`grid gap-3 ${type === 'transfer' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-zinc-400">
                {type === 'transfer' ? 'Dari Dompet' : type === 'income' ? 'Masuk ke Dompet' : 'Sumber Dana'}
              </label>
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-white"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({formatIDR(acc.currentBalance)})
                  </option>
                ))}
              </select>
            </div>

            {type === 'transfer' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-zinc-400">
                  Ke Dompet Tujuan
                </label>
                <select
                  value={toAccountId}
                  onChange={(e) => setToAccountId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-white"
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({formatIDR(acc.currentBalance)})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Categories */}
          {type !== 'transfer' && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-zinc-400">
                Kategori
              </label>
              <div className="grid max-h-36 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
                {filteredCategories.map((cat) => {
                  const active = categoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryId(cat.id)}
                      className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition ${
                        active
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-zinc-800 dark:bg-zinc-800/60 dark:text-zinc-300'
                      }`}
                    >
                      <span
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-white"
                        style={{ backgroundColor: cat.color }}
                      >
                        <DynamicIcon name={cat.icon} className="h-3.5 w-3.5" />
                      </span>
                      <span className="truncate">{cat.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-zinc-400">
              Catatan (Opsional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tambahkan detail transaksi jika perlu..."
              className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-white"
            />
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
              {errorMsg}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2 pt-2">
            {editingTransaction && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleDelete()}
                className="flex items-center justify-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-600 transition hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400"
              >
                <Trash2 className="h-4 w-4" />
                Hapus
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-2xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-[1.5] rounded-2xl bg-emerald-600 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-500 disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : editingTransaction ? 'Simpan Perubahan' : 'Simpan Transaksi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

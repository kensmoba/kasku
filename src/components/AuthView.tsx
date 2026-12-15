import React, { useState } from 'react';
import { ArrowRight, Lock, Mail, Sparkles, Wallet } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';

export function AuthView({ onUseLocal }: { onUseLocal: () => void }) {
  const { signIn, signUp } = useFinance();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    if (!email.trim() || password.length < 6) {
      setErrorMsg('Masukkan email valid dan kata sandi minimal 6 karakter.');
      return;
    }

    setLoading(true);
    try {
      if (isRegister) {
        const res = await signUp(email.trim(), password);
        if (res.needsEmailConfirmation) {
          setInfoMsg(
            'Akun berhasil dibuat! Silakan klik tautan verifikasi di email Anda, lalu masuk kembali.',
          );
          setIsRegister(false);
        }
      } else {
        await signIn(email.trim(), password);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Terjadi kesalahan saat autentikasi.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10 dark:bg-zinc-950">
      <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xl shadow-slate-200/50 dark:border-zinc-800 dark:bg-zinc-900 dark:shadow-none sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-md shadow-emerald-500/20">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">KasKu Cloud</h1>
            <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">
              Sinkronisasi Real-time HP & Laptop
            </p>
          </div>
        </div>

        <div className="mb-6 flex rounded-2xl bg-slate-100 p-1 dark:bg-zinc-800">
          <button
            type="button"
            onClick={() => {
              setIsRegister(false);
              setErrorMsg('');
            }}
            className={`flex-1 rounded-xl py-2 text-sm font-semibold transition ${
              !isRegister
                ? 'bg-white text-slate-900 shadow-sm dark:bg-zinc-900 dark:text-white'
                : 'text-slate-500 dark:text-zinc-400'
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => {
              setIsRegister(true);
              setErrorMsg('');
            }}
            className={`flex-1 rounded-xl py-2 text-sm font-semibold transition ${
              isRegister
                ? 'bg-white text-slate-900 shadow-sm dark:bg-zinc-900 dark:text-white'
                : 'text-slate-500 dark:text-zinc-400'
            }`}
          >
            Daftar Akun
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-zinc-300">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-white dark:focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-zinc-300">
              Kata Sandi
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-white dark:focus:border-emerald-500"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
              {infoMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-500 disabled:opacity-60"
          >
            {loading ? 'Memproses...' : isRegister ? 'Buat Akun Baru' : 'Masuk ke KasKu'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-6 border-t border-slate-200/80 pt-5 dark:border-zinc-800">
          <button
            type="button"
            onClick={onUseLocal}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-800/60 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
            Gunakan Mode Lokal Dulu (Tanpa Login)
          </button>
        </div>
      </div>
    </div>
  );
}

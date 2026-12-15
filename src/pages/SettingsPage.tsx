import React, { useState } from 'react';
import {
  Check,
  Cloud,
  Copy,
  Database,
  LogIn,
  LogOut,
  Moon,
  RefreshCw,
  RotateCcw,
  Sun,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { getSupabaseConfig, isEnvConfigured } from '../lib/supabase';
import { SUPABASE_SCHEMA_SQL } from '../utils/seedData';
import { SyncBadge } from '../components/Sidebar';

export function SettingsPage({ onRequestAuth }: { onRequestAuth: () => void }) {
  const {
    mode,
    user,
    syncStatus,
    theme,
    toggleTheme,
    isSupabaseConfigured,
    connectSupabaseConfig,
    disconnectSupabaseConfig,
    signOut,
    refreshData,
    syncLocalToCloud,
    resetSampleLocal,
    clearLocalTransactions,
    showToast,
  } = useFinance();

  const existingCfg = getSupabaseConfig();
  const envLocked = isEnvConfigured();

  const [urlInput, setUrlInput] = useState(existingCfg?.url ?? '');
  const [keyInput, setKeyInput] = useState(existingCfg?.anonKey ?? '');
  const [copiedSql, setCopiedSql] = useState(false);
  const [syncingUpload, setSyncingUpload] = useState(false);

  function handleSaveSupabase(e: React.FormEvent) {
    e.preventDefault();
    if (!urlInput.trim().startsWith('https://') || !keyInput.trim()) {
      showToast('Masukkan Project URL (https://...) dan Anon Key yang valid.', 'error');
      return;
    }
    connectSupabaseConfig(urlInput, keyInput);
  }

  async function handleCopySql() {
    try {
      await navigator.clipboard.writeText(SUPABASE_SCHEMA_SQL);
      setCopiedSql(true);
      showToast('Skema SQL Supabase disalin ke clipboard!');
      setTimeout(() => setCopiedSql(false), 2500);
    } catch {
      showToast('Gagal menyalin ke clipboard.', 'error');
    }
  }

  async function handleUploadLocal() {
    setSyncingUpload(true);
    try {
      await syncLocalToCloud();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal upload data lokal.', 'error');
    } finally {
      setSyncingUpload(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Pengaturan & Sinkronisasi Cloud
        </h1>
        <p className="text-sm text-slate-500 dark:text-zinc-400">
          Hubungkan akun gratis Supabase Anda agar catatan di HP langsung muncul otomatis di Laptop.
        </p>
      </div>

      {/* Status Sinkronisasi */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Status Penyimpanan
                </h2>
                <SyncBadge status={syncStatus} />
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                {mode === 'supabase' && user
                  ? `Terhubung sebagai ${user.email} • Perubahan disinkronkan real-time antar perangkat.`
                  : 'Saat ini data tersimpan di penyimpanan lokal perangkat (Mode Lokal / Demo).'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {mode === 'supabase' && user ? (
              <>
                <button
                  type="button"
                  onClick={() => void refreshData()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Muat Ulang
                </button>
                <button
                  type="button"
                  disabled={syncingUpload}
                  onClick={() => void handleUploadLocal()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-400"
                >
                  <UploadCloud className="h-3.5 w-3.5" />
                  {syncingUpload ? 'Mengunggah...' : 'Salin Data Lokal ke Cloud'}
                </button>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Keluar
                </button>
              </>
            ) : (
              isSupabaseConfigured && (
                <button
                  type="button"
                  onClick={onRequestAuth}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Masuk / Daftar Akun Supabase
                </button>
              )
            )}
          </div>
        </div>
      </div>

      {/* Konfigurasi Koneksi Supabase */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-6">
          <div className="mb-4 flex items-center gap-2.5">
            <Database className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Koneksi Proyek Supabase
            </h2>
          </div>

          {envLocked ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
              Kredensial Supabase telah dimuat otomatis dari file <code>.env</code> proyek ini.
              Anda bisa langsung login menggunakan akun Anda.
            </div>
          ) : (
            <form onSubmit={handleSaveSupabase} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-zinc-400">
                  Supabase Project URL
                </label>
                <input
                  type="url"
                  required
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://xxxxx.supabase.co"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-zinc-400">
                  Supabase Anon / Public Key
                </label>
                <input
                  type="password"
                  required
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  Simpan & Hubungkan
                </button>
                {isSupabaseConfigured && (
                  <button
                    type="button"
                    onClick={() => void disconnectSupabaseConfig()}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                  >
                    Putuskan & Pakai Lokal
                  </button>
                )}
              </div>
            </form>
          )}

          {/* Tampilan & Data Lokal */}
          <div className="mt-6 space-y-4 border-t border-slate-100 pt-5 dark:border-zinc-800">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">Tema Tampilan</p>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Pilih tampilan Terang atau Gelap yang nyaman di mata.
                </p>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="h-4 w-4 text-amber-400" />
                    Mode Terang
                  </>
                ) : (
                  <>
                    <Moon className="h-4 w-4 text-indigo-500" />
                    Mode Gelap
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">Data Lokal</p>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Reset contoh data atau mulai dari kosong.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={resetSampleLocal}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Pulihkan Contoh
                </button>
                <button
                  type="button"
                  onClick={clearLocalTransactions}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Kosongkan Transaksi
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Panduan Setup Supabase */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Panduan Setup Supabase Gratis (3 Langkah)
            </h2>
            <button
              type="button"
              onClick={() => void handleCopySql()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-200"
            >
              {copiedSql ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  Tersalin
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Salin SQL
                </>
              )}
            </button>
          </div>

          <ol className="mb-4 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-slate-600 dark:text-zinc-300">
            <li>
              Buat proyek gratis di <strong>supabase.com</strong> dengan akun Anda.
            </li>
            <li>
              Buka menu <strong>SQL Editor</strong> di dashboard Supabase, tempel & jalankan skema
              SQL di bawah ini (atau dari file <code>supabase/schema.sql</code>).
            </li>
            <li>
              Buka <strong>Project Settings → API</strong>, lalu masukkan <strong>Project URL</strong>{' '}
              dan <strong>anon public key</strong> di form sebelah kiri, lalu daftar/login dengan
              email yang sama di HP & Laptop.
            </li>
          </ol>

          <pre className="max-h-72 overflow-auto rounded-2xl border border-slate-200 bg-slate-950 p-3.5 font-mono text-[11px] leading-relaxed text-emerald-300 dark:border-zinc-800">
            {SUPABASE_SCHEMA_SQL}
          </pre>
        </div>
      </div>
    </div>
  );
}

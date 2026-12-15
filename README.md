# KasKu — Aplikasi Monitor Keuangan Pribadi (Desktop & Mobile)

Aplikasi keuangan pribadi modern untuk mencatat **pemasukan, pengeluaran, dan transfer antar dompet**, lengkap dengan grafik arus kas, filter riwayat, export **CSV & Excel (`.xlsx`)**, serta sinkronisasi **real-time** antara HP dan Laptop menggunakan akun gratis **Supabase**.

## Fitur Utama
- **Desktop App (Tauri v2)** & **Mobile Web / PWA** dari satu codebase React + TypeScript + Tailwind CSS.
- **Mode Lokal Siap Pakai**: Langsung jalan dengan contoh data 6 bulan di perangkat lokal sebelum menghubungkan cloud.
- **Sinkronisasi Real-time HP ↔ Laptop (Supabase)**: Catat transaksi di HP, dashboard di laptop otomatis terbarui tanpa refresh.
- **Dashboard Analitik**: Total saldo gabungan, KPI pemasukan/pengeluaran/arus kas bersih, grafik tren 6 bulan (Area/Batang), dan porsi pengeluaran per kategori.
- **Dompet & Kategori Custom**: Kelola rekening bank, tunai, e-wallet, serta kategori dengan ikon dan warna pilihan.
- **Export Laporan**: Ekspor riwayat transaksi terfilter ke **CSV** (UTF-8 BOM) atau **Excel (`.xlsx`)** dengan ringkasan otomatis.

---

## 1. Menjalankan Aplikasi Desktop (Windows)

Pastikan dependency sudah terpasang (`npm install`), lalu jalankan:

```powershell
# Mode pengembangan Desktop App (Tauri v2)
npm run tauri dev

# Build installer .exe / .msi untuk Windows
npm run tauri build
```

---

## 2. Membuka di HP (Mobile / PWA)

### A. Akses cepat di jaringan Wi-Fi yang sama:
```powershell
npm run dev -- --host
```
Buka alamat Network IP yang muncul di terminal (misalnya `http://192.168.1.x:1420`) dari browser HP Anda, lalu pilih **"Add to Home Screen"** / **"Install App"** agar tampil seperti aplikasi mobile native.

### B. Akses dari mana saja (Gratis):
Deploy folder hasil `npm run build` (`dist/`) ke **Vercel**, **Cloudflare Pages**, atau **Netlify** secara gratis, lalu buka URL-nya dari HP dan login dengan akun Supabase yang sama.

---

## 3. Menghubungkan Akun Gratis Supabase (Sync HP ↔ Laptop)

1. Buat akun dan proyek gratis di [supabase.com](https://supabase.com).
2. Buka menu **SQL Editor** di dashboard Supabase Anda, lalu salin dan jalankan seluruh isi file [`supabase/schema.sql`](supabase/schema.sql).
3. Buka **Project Settings → API** untuk menyalin **Project URL** dan **anon public key**.
4. Anda bisa memasukkannya melalui salah satu cara:
   - Langsung di dalam aplikasi pada menu **Pengaturan → Koneksi Proyek Supabase**, atau
   - Salin `.env.example` menjadi `.env` dan isi `VITE_SUPABASE_URL` serta `VITE_SUPABASE_ANON_KEY`.
5. Daftar atau masuk dengan email & password yang sama di Desktop App dan di HP. Setiap perubahan data akan langsung tersinkronisasi secara real-time!

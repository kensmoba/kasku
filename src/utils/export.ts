import * as XLSX from 'xlsx';
import type { Account, Category, Transaction } from '../types/finance';
import { getTransactionTypeLabel } from './format';

export interface ExportRow {
  Tanggal: string;
  Judul: string;
  Tipe: string;
  Kategori: string;
  Dompet: string;
  'Dompet Tujuan': string;
  'Nominal (IDR)': number;
  Catatan: string;
}

export interface ExportSummary {
  totalIncome: number;
  totalExpense: number;
  netCashflow: number;
  count: number;
}

function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

async function saveBytesToDevice(
  bytes: Uint8Array,
  defaultFilename: string,
  mimeType: string,
  filterName: string,
  extensions: string[],
): Promise<boolean> {
  const isMobileUA =
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  if (isTauriRuntime() && !isMobileUA) {
    try {
      const { save } = await import('@tauri-apps/plugin-dialog');
      const { writeFile } = await import('@tauri-apps/plugin-fs');

      const selectedPath = await save({
        defaultPath: defaultFilename,
        filters: [{ name: filterName, extensions }],
      });

      if (!selectedPath) {
        return false;
      }

      await writeFile(selectedPath, bytes);
      return true;
    } catch {
      // Fallback ke download browser standar jika dialog native tidak didukung
    }
  }

  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const blob = new Blob([buffer], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = defaultFilename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}

export function buildExportRows(
  transactions: Transaction[],
  accounts: Account[],
  categories: Category[],
): ExportRow[] {
  const accountMap = new Map(accounts.map((a) => [a.id, a.name]));
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  return transactions.map((tx) => ({
    Tanggal: tx.transaction_date,
    Judul: tx.title,
    Tipe: getTransactionTypeLabel(tx.type),
    Kategori:
      tx.type === 'transfer'
        ? 'Transfer Internal'
        : (tx.category_id ? categoryMap.get(tx.category_id) : undefined) ?? 'Lainnya',
    Dompet: accountMap.get(tx.account_id) ?? '-',
    'Dompet Tujuan': tx.to_account_id ? (accountMap.get(tx.to_account_id) ?? '-') : '-',
    'Nominal (IDR)': tx.amount,
    Catatan: tx.notes ?? '',
  }));
}

function escapeCSVCell(val: string | number): string {
  const str = String(val ?? '');
  if (/[",\n\r;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function exportTransactionsCSV(
  transactions: Transaction[],
  accounts: Account[],
  categories: Category[],
  filename: string,
): Promise<boolean> {
  const rows = buildExportRows(transactions, accounts, categories);
  const headers: Array<keyof ExportRow> = [
    'Tanggal',
    'Judul',
    'Tipe',
    'Kategori',
    'Dompet',
    'Dompet Tujuan',
    'Nominal (IDR)',
    'Catatan',
  ];

  const lines = [
    headers.map((h) => escapeCSVCell(h)).join(','),
    ...rows.map((r) => headers.map((h) => escapeCSVCell(r[h])).join(',')),
  ];

  // UTF-8 BOM agar karakter & angka terbuka rapi di Microsoft Excel Indonesia
  const csvContent = '\uFEFF' + lines.join('\r\n');
  const bytes = new TextEncoder().encode(csvContent);

  return saveBytesToDevice(
    bytes,
    filename.endsWith('.csv') ? filename : `${filename}.csv`,
    'text/csv;charset=utf-8;',
    'CSV File',
    ['csv'],
  );
}

export async function exportTransactionsXLSX(
  transactions: Transaction[],
  accounts: Account[],
  categories: Category[],
  summary: ExportSummary,
  filename: string,
): Promise<boolean> {
  const rows = buildExportRows(transactions, accounts, categories);

  const txSheet = XLSX.utils.json_to_sheet(rows);
  txSheet['!cols'] = [
    { wch: 13 },
    { wch: 28 },
    { wch: 14 },
    { wch: 20 },
    { wch: 18 },
    { wch: 18 },
    { wch: 16 },
    { wch: 30 },
  ];

  const summaryRows = [
    { Metrik: 'Jumlah Transaksi', Nilai: summary.count },
    { Metrik: 'Total Pemasukan (IDR)', Nilai: summary.totalIncome },
    { Metrik: 'Total Pengeluaran (IDR)', Nilai: summary.totalExpense },
    { Metrik: 'Arus Kas Bersih (IDR)', Nilai: summary.netCashflow },
    { Metrik: 'Diekspor Pada', Nilai: new Date().toLocaleString('id-ID') },
  ];
  const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
  summarySheet['!cols'] = [{ wch: 28 }, { wch: 24 }];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, txSheet, 'Transaksi');
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Ringkasan');

  const arrayBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  const bytes = new Uint8Array(arrayBuffer);

  return saveBytesToDevice(
    bytes,
    filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'Excel Workbook',
    ['xlsx'],
  );
}

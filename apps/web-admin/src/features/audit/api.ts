import { ambilPaginasi } from '@/lib/http';
import type { AuditLog } from './types';

export type FilterAudit = { aksi?: string; entitas?: string; entitas_id?: string; dari?: string; sampai?: string; halaman?: number; per_halaman?: number };

export const kunciAudit = (f: FilterAudit) => ['audit-log', f] as const;
export const daftarAudit = (f: FilterAudit) => ambilPaginasi<AuditLog>('/audit-log', { ...f });

/** Entitas yang umum dicatat backend (untuk pilihan filter). */
export const DAFTAR_ENTITAS = [
  'users',
  'petugas',
  'perangkat',
  'zona',
  'rumah',
  'qr_rumah',
  'periode_jimpitan',
  'jadwal_petugas',
  'absensi_petugas',
  'pencatatan_jimpitan',
  'tugas_petugas',
  'verifikasi_tugas',
  'kas_transaksi',
  'kategori_kas',
  'pengaturan',
];

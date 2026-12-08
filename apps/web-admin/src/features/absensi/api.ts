import { ambilPaginasi, kirim } from '@/lib/http';
import type { Absensi } from './types';

export type FilterAbsensi = { periode_id?: string; petugas_id?: string; status?: string; halaman?: number; per_halaman?: number };

export const kunciAbsensi = {
  semua: ['absensi'] as const,
  daftar: (f: FilterAbsensi) => ['absensi', 'daftar', f] as const,
};

export const daftarAbsensi = (f: FilterAbsensi) => ambilPaginasi<Absensi>('/absensi', { ...f });

/** Tinjau absensi offline / koreksi waktu. Waktu dikirim ISO dengan offset +07:00 (WIB). */
export const konfirmasiAbsensi = (id: string, data: { catatan: string; waktu_masuk?: string | null; waktu_pulang?: string | null }) =>
  kirim<Absensi>('post', `/absensi/${id}/konfirmasi`, data);

/**
 * Konfirmasi kehadiran manual (desain 2026-12-08): petugas dinyatakan hadir walau 0 penarikan
 * malam itu (dikonfirmasi bendahara saat kumpul setor), agar dihitung hadir & bebas denda.
 */
export const konfirmasiKehadiranAbsensi = (id: string, data: { catatan: string }) =>
  kirim<Absensi>('post', `/absensi/${id}/konfirmasi-kehadiran`, data);

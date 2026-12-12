import { ambil, kirim } from '@/lib/http';
import type { PosisiRumahBulanan, RekapLunasBulanan } from './types';

export const kunciLunas = {
  semua: ['lunas-bulanan'] as const,
  rekap: (tahun: number, bulan: number) => ['lunas-bulanan', 'rekap', { tahun, bulan }] as const,
};

export const rekapLunasBulanan = (tahun: number, bulan: number) =>
  ambil<RekapLunasBulanan>('/lunas-bulanan', { tahun, bulan });

export const verifikasiLunas = (rumahId: string, tahun: number, bulan: number, catatan?: string) =>
  kirim<PosisiRumahBulanan>('post', `/lunas-bulanan/${rumahId}/verifikasi`, {
    tahun,
    bulan,
    ...(catatan ? { catatan } : {}),
  });

/**
 * Memutihkan kekurangan rumah pada satu bulan (bulan diminta atau bulan tunggakan).
 * `nominal` kosong berarti seluruh kekurangan bulan itu diputihkan. Alasan wajib.
 */
export const pemutihanLunas = (rumahId: string, tahun: number, bulan: number, alasan: string, nominal?: number) =>
  kirim<PosisiRumahBulanan>('post', `/lunas-bulanan/${rumahId}/pemutihan`, {
    tahun,
    bulan,
    ...(nominal !== undefined ? { nominal } : {}),
    alasan,
  });

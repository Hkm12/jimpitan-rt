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

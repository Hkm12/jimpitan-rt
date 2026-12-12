import { ambil, unduhBerkas } from '@/lib/http';
import type { LaporanBulanan } from './bulanan-types';
import type { JenisLaporan, LaporanJimpitan, LaporanKas, LaporanPetugas, LaporanTunggakan } from './types';

export type ParamLaporan = { periode_id?: string; dari?: string; sampai?: string; buku?: string };

export const kunciLaporan = (jenis: JenisLaporan, p: ParamLaporan) => ['laporan', jenis, p] as const;

export const kunciLaporanBulanan = (tahun: number, bulan: number) =>
  ['laporan', 'bulanan', { tahun, bulan }] as const;

export const laporanBulanan = (tahun: number, bulan: number) =>
  ambil<LaporanBulanan>('/laporan/bulanan', { tahun, bulan });

export const laporanJimpitan = (periode_id: string) => ambil<LaporanJimpitan>('/laporan/jimpitan', { periode_id });
export const laporanTunggakan = (dari: string, sampai: string) => ambil<LaporanTunggakan>('/laporan/tunggakan', { dari, sampai });
export const laporanPetugas = (dari: string, sampai: string) => ambil<LaporanPetugas>('/laporan/petugas', { dari, sampai });
export const laporanKas = (dari: string, sampai: string, buku = 'kas_rt') => ambil<LaporanKas>('/laporan/kas', { dari, sampai, buku });

/** Ekspor CSV (A-99): pemisah titik koma + BOM, siap dibuka di Excel. */
export const unduhCsvLaporan = (jenis: JenisLaporan, p: ParamLaporan) =>
  unduhBerkas(`/laporan/${jenis}`, { ...p, format: 'csv' }, `laporan-${jenis}${p.buku === 'denda' ? '-denda' : ''}.csv`);

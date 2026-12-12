import { ambil, ambilSemua, kirim } from '@/lib/http';
import type { GridBulanan, HasilGenerateBulanan, Jadwal, PilihanSel } from './types';

export const kunciJadwal = {
  semua: ['jadwal'] as const,
  periode: (periodeId: string) => ['jadwal', 'periode', periodeId] as const,
  bulanan: (bulan: string) => ['jadwal', 'bulanan', bulan] as const,
};

export const jadwalPeriode = (periodeId: string) => ambilSemua<Jadwal>('/jadwal', { periode_id: periodeId });

export type DataJadwal = {
  periode_id?: string;
  petugas_id?: string;
  tanggal_tugas: string;
  jam_mulai: string | null;
  jam_selesai: string | null;
  zona_id: string | null;
  catatan: string | null;
};

export const buatJadwal = (data: DataJadwal) => kirim<Jadwal>('post', '/jadwal', data);
export const ubahJadwal = (id: string, data: Omit<DataJadwal, 'periode_id' | 'petugas_id'>) => kirim<Jadwal>('put', `/jadwal/${id}`, data);
/** DELETE = batalkan jadwal (A-91). */
export const batalkanJadwal = (id: string, alasan: string | null) => kirim<Jadwal>('delete', `/jadwal/${id}`, { alasan });
export const salinJadwal = (dari_periode_id: string, ke_periode_id: string) =>
  kirim<{ disalin: number; dilewati: number }>('post', '/jadwal/salin', { dari_periode_id, ke_periode_id });

/** Wizard "Jadwalkan 1 Bulan": grid Sabtu × zona untuk satu bulan (berjalan/mendatang). */
export const gridBulanan = (bulan: string) => ambil<GridBulanan>('/jadwal/bulanan', { bulan });

export const generateBulanan = (bulan: string, jam_mulai: string | null, jam_selesai: string | null, pilihan: PilihanSel[]) =>
  kirim<HasilGenerateBulanan>('post', '/jadwal/bulanan', { bulan, jam_mulai, jam_selesai, pilihan });

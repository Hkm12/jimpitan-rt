import { ambil, ambilPaginasi, kirim } from '@/lib/http';
import type { DetailTugas, HasilVerifikasi, Tugas } from './types';

export type FilterTugas = { status?: string; periode_id?: string; petugas_id?: string; halaman?: number; per_halaman?: number };

export const kunciTugas = {
  semua: ['tugas'] as const,
  daftar: (f: FilterTugas) => ['tugas', 'daftar', f] as const,
  detail: (id: string) => ['tugas', 'detail', id] as const,
};

export const daftarTugas = (f: FilterTugas) => ambilPaginasi<Tugas>('/tugas', { ...f });
export const ambilDetailTugas = (id: string) => ambil<DetailTugas>(`/tugas/${id}`);

export type DataVerifikasi =
  | { keputusan: 'disetujui'; uang_diterima_admin: number; catatan: string | null }
  | { keputusan: 'ditolak'; catatan: string };

export const verifikasiTugas = (id: string, data: DataVerifikasi) => kirim<HasilVerifikasi>('post', `/tugas/${id}/verifikasi`, data);

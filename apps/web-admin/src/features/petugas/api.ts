import { useQuery } from '@tanstack/react-query';
import { ambil, ambilPaginasi, ambilSemua, kirim } from '@/lib/http';
import type { Perangkat, Petugas } from './types';

export type FilterPetugas = { cari?: string; aktif?: string; halaman?: number; per_halaman?: number };

export const kunciPetugas = {
  semua: ['petugas'] as const,
  daftar: (f: FilterPetugas) => ['petugas', 'daftar', f] as const,
  pilihan: ['petugas', 'pilihan'] as const,
  perangkat: (id: string) => ['petugas', 'perangkat', id] as const,
};

export const daftarPetugas = (f: FilterPetugas) => ambilPaginasi<Petugas>('/petugas', { ...f });

export type DataPetugasBaru = {
  nama: string;
  username: string;
  password: string;
  kode_petugas: string | null;
  email: string | null;
  no_hp: string | null;
  catatan: string | null;
};
export type DataUbahPetugas = Partial<Omit<DataPetugasBaru, 'username' | 'password'>> & {
  aktif?: boolean;
  /** Zona penempatan permanen; null = belum ditempatkan. Perubahan teraudit sebagai petugas.ubah. */
  zona_id?: string | null;
};

export const buatPetugas = (data: DataPetugasBaru) => kirim<Petugas>('post', '/petugas', data);
export const ubahPetugas = (id: string, data: DataUbahPetugas) => kirim<Petugas>('put', `/petugas/${id}`, data);
export const hapusPetugas = (id: string) => kirim<null>('delete', `/petugas/${id}`);
export const resetPasswordPetugas = (id: string, password_baru: string) => kirim<Petugas>('post', `/petugas/${id}/reset-password`, { password_baru });
export const daftarPerangkat = (id: string) => ambil<Perangkat[]>(`/petugas/${id}/perangkat`);
export const cabutPerangkat = (id: string) => kirim<Perangkat>('post', `/perangkat/${id}/cabut`);

/** Semua petugas (untuk pilihan filter/jadwal). */
export function usePilihanPetugas() {
  return useQuery({ queryKey: kunciPetugas.pilihan, queryFn: () => ambilSemua<Petugas>('/petugas'), staleTime: 60_000 });
}

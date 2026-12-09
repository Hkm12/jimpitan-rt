import { useQuery } from '@tanstack/react-query';
import { ambil, ambilPaginasi, http, keApiError, kirim } from '@/lib/http';
import type { FilterRumah, HasilImpor, RiwayatNominal, Rumah, Zona } from './types';

export const kunciRumah = {
  semua: ['rumah'] as const,
  daftar: (f: FilterRumah) => ['rumah', 'daftar', f] as const,
  riwayatNominal: (id: string) => ['rumah', 'riwayat-nominal', id] as const,
  zona: ['zona'] as const,
};

export const daftarRumah = (f: FilterRumah) => ambilPaginasi<Rumah>('/rumah', { ...f });

export type DataRumah = {
  kode_rumah: string;
  alamat: string;
  nomor_rumah: string | null;
  zona_id: string | null;
  nama_kepala_keluarga: string | null;
  no_hp: string | null;
  nominal_default: number;
  status_hunian: string;
  catatan: string | null;
  alasan_perubahan_nominal?: string | null;
};

export const simpanRumah = (id: string | null, data: DataRumah) =>
  id ? kirim<Rumah>('put', `/rumah/${id}`, data) : kirim<Rumah>('post', '/rumah', data);

export const hapusRumah = (id: string) => kirim<null>('delete', `/rumah/${id}`);

export const ambilRiwayatNominal = (id: string) => ambil<RiwayatNominal[]>(`/rumah/${id}/riwayat-nominal`);

export const daftarZona = () => ambil<Zona[]>('/zona');

export const simpanZona = (id: string | null, data: { nama: string; keterangan: string | null; urutan: number }) =>
  id ? kirim<Zona>('put', `/zona/${id}`, data) : kirim<Zona>('post', '/zona', data);

export const hapusZona = (id: string) => kirim<null>('delete', `/zona/${id}`);

/**
 * Tetapkan / lepaskan ketua zona. Server memvalidasi ketua harus petugas ber-zona zona ini
 * (selain itu 422) dan mencatat perubahan sebagai aksi audit `zona.ketua`.
 */
export const ubahKetuaZona = (id: string, ketua_petugas_id: string | null) => kirim<Zona>('put', `/zona/${id}`, { ketua_petugas_id });

/**
 * Impor CSV (A-102). Server membalas 422 dengan `{ data: HasilImpor }` bila ada baris galat;
 * hasil itu dikembalikan apa adanya agar bisa ditampilkan sebagai pratinjau.
 */
export async function imporRumah(berkas: File, pratinjau: boolean): Promise<HasilImpor> {
  const fd = new FormData();
  fd.append('berkas', berkas);
  fd.append('pratinjau', pratinjau ? '1' : '0');
  try {
    const res = await http.post<{ data: HasilImpor }>('/rumah/impor', fd);
    return res.data.data;
  } catch (err) {
    const g = keApiError(err);
    const data = g.data as HasilImpor | undefined;
    if (g.status === 422 && data && Array.isArray(data.galat)) return data;
    throw g;
  }
}

export function useZona() {
  return useQuery({ queryKey: kunciRumah.zona, queryFn: daftarZona, staleTime: 60_000 });
}

import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query';
import { ambil, ambilPaginasi, http, kirim } from '@/lib/http';
import type { DataPantau, FotoGaleri, SetoranRegu } from './types';

/** Selang pembaruan halaman Pantau (A-108: ±10 detik). */
export const SELANG_PANTAU_MS = 10_000;

export type ParamPantau = { periode_id?: string; tanggal?: string };

export const kunciRegu = {
  pantau: (p: ParamPantau) => ['pantau', p] as const,
  setoran: ['setoran-regu'] as const,
  daftarSetoran: (f: object) => ['setoran-regu', 'daftar', f] as const,
  detailSetoran: (id: string) => ['setoran-regu', 'detail', id] as const,
  galeri: (f: object) => ['regu', 'foto-galeri', f] as const,
};

export const ambilPantau = (p: ParamPantau) => ambil<DataPantau>('/pantau', p);

export type DataSetoranRegu = {
  periode_id: string;
  tanggal_tugas: string;
  zona_id: string | null;
  tugas_ids: string[];
  uang_diterima_admin: number;
  catatan: string | null;
};

export const setorRegu = (data: DataSetoranRegu) => kirim<SetoranRegu>('post', '/setoran-regu', data);
export const daftarSetoranRegu = (f: { periode_id?: string; halaman?: number; per_halaman?: number }) =>
  ambilPaginasi<SetoranRegu>('/setoran-regu', f);
export const ambilSetoranRegu = (id: string) => ambil<SetoranRegu>(`/setoran-regu/${id}`);

/** Foto dokumentasi regu pada satu catatan serahan (desain 2026-12-08), sebagai Blob untuk ditampilkan. */
export const ambilFotoSerahan = async (serahanId: string): Promise<Blob> => {
  const res = await http.get<Blob>(`/regu/serahan/${serahanId}/foto`, { responseType: 'blob' });
  return res.data;
};

export type FilterFotoGaleri = { bulan?: string; zona_id?: string; halaman?: number; per_halaman?: number };

/** Galeri Absen: arsip foto penyerahan regu (hanya serahan yang memiliki foto). */
export const daftarFotoGaleri = (f: FilterFotoGaleri) => ambilPaginasi<FotoGaleri>('/regu/foto-galeri', f);

/**
 * Opsi query pantau. Bila `berkala`, data diperbarui tiap {@link SELANG_PANTAU_MS}; TanStack Query
 * otomatis berhenti selama tab tidak terlihat (`refetchIntervalInBackground: false`).
 */
export function opsiPantau(p: ParamPantau, berkala = true) {
  return queryOptions({
    queryKey: kunciRegu.pantau(p),
    queryFn: () => ambilPantau(p),
    refetchInterval: berkala ? SELANG_PANTAU_MS : false,
    refetchIntervalInBackground: false,
    // Segarkan juga saat tab kembali terlihat agar angka tidak basi.
    refetchOnWindowFocus: berkala ? 'always' : false,
    staleTime: berkala ? 0 : 30_000,
  });
}

export function usePantau(p: ParamPantau, berkala = true) {
  return useQuery({ ...opsiPantau(p, berkala), placeholderData: keepPreviousData });
}

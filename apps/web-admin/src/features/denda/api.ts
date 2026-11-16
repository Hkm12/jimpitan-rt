import { http, bersihkanParam, kirim } from '@/lib/http';
import type { DaftarDenda, Denda, FilterDenda, HasilProsesDenda } from './types';

export const kunciDenda = {
  semua: ['denda'] as const,
  daftar: (f: FilterDenda) => ['denda', 'daftar', f] as const,
};

/** Daftar denda berpaginasi + `meta.ringkasan`. */
export async function daftarDenda(f: FilterDenda): Promise<DaftarDenda> {
  const res = await http.get<DaftarDenda>('/denda', { params: bersihkanParam({ ...f }) });
  return res.data;
}

export const prosesDenda = () => kirim<HasilProsesDenda>('post', '/denda/proses');
export const bayarDenda = (id: string, tanggal: string) => kirim<Denda>('post', `/denda/${id}/bayar`, { tanggal });
export const bebaskanDenda = (id: string, alasan: string) => kirim<Denda>('post', `/denda/${id}/bebaskan`, { alasan });

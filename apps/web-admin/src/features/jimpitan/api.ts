import { useQuery } from '@tanstack/react-query';
import { ambil, ambilPaginasi, ambilSemua, kirim } from '@/lib/http';
import { hariIniWib } from '@/lib/format';
import type { Rumah } from '@/features/rumah/types';
import type { FilterPencatatan, Pencatatan, Periode } from './types';

export const kunciJimpitan = {
  periode: ['periode'] as const,
  daftarPeriode: (f: object) => ['periode', 'daftar', f] as const,
  pilihanPeriode: ['periode', 'pilihan'] as const,
  detailPeriode: (id: string) => ['periode', 'detail', id] as const,
  belumDicatat: (id: string, f: object) => ['periode', 'belum-dicatat', id, f] as const,
  pencatatan: ['pencatatan'] as const,
  daftarPencatatan: (f: FilterPencatatan) => ['pencatatan', 'daftar', f] as const,
};

export const daftarPeriode = (f: { status?: string; halaman?: number; per_halaman?: number }) => ambilPaginasi<Periode>('/periode', f);
export const buatPeriode = (tanggal?: string) => kirim<Periode>('post', '/periode', tanggal ? { tanggal } : {});
export const ambilPeriode = (id: string) => ambil<Periode>(`/periode/${id}`);
export const tutupPeriode = (id: string) => kirim<Periode>('post', `/periode/${id}/tutup`);
export const rumahBelumDicatat = (id: string, f: { zona_id?: string; halaman?: number; per_halaman?: number }) =>
  ambilPaginasi<Rumah>(`/periode/${id}/rumah-belum-dicatat`, f);

export const daftarPencatatan = (f: FilterPencatatan) => ambilPaginasi<Pencatatan>('/pencatatan', { ...f });
export const batalkanPencatatan = (id: string, alasan: string) => kirim<Pencatatan>('post', `/pencatatan/${id}/batalkan`, { alasan });
export const selesaikanKonflik = (id: string, catatan: string | null) =>
  kirim<Pencatatan>('post', `/pencatatan/${id}/selesaikan-konflik`, { catatan });

/** Semua periode (terbaru dulu) untuk pilihan dropdown. */
export function usePilihanPeriode() {
  return useQuery({
    queryKey: kunciJimpitan.pilihanPeriode,
    queryFn: () => ambilSemua<Periode>('/periode', {}, 3),
    staleTime: 60_000,
  });
}

/** Periode yang memuat hari ini (WIB); bila tidak ada, periode terbaru. */
export function pilihPeriodeBerjalan(daftar: Periode[] | undefined): Periode | undefined {
  if (!daftar || daftar.length === 0) return undefined;
  const hariIni = hariIniWib();
  return daftar.find((p) => p.tanggal_mulai <= hariIni && hariIni <= p.tanggal_selesai) ?? daftar[0];
}

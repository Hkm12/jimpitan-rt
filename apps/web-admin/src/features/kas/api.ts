import { useQuery } from '@tanstack/react-query';
import { ambil, ambilPaginasi, http, kirim, unduhBerkas } from '@/lib/http';
import type { BukuKas, FilterKas, JenisKas, Kas, KategoriKas, Saldo } from './types';

export const kunciKas = {
  semua: ['kas'] as const,
  daftar: (f: FilterKas) => ['kas', 'daftar', f] as const,
  saldo: (buku: BukuKas) => ['kas', 'saldo', buku] as const,
  kategori: ['kas', 'kategori'] as const,
};

export const daftarKas = (f: FilterKas) => ambilPaginasi<Kas>('/kas', { ...f });
export const ambilSaldo = (buku: BukuKas = 'kas_rt') => ambil<Saldo>('/kas/saldo', { buku });

export type DataKas = { tanggal: string; jenis: JenisKas; kategori_id: string; nominal: number; keterangan: string };

function keFormData(data: DataKas, lampiran: File | null, buku?: BukuKas): FormData {
  const fd = new FormData();
  if (buku) fd.append('buku', buku);
  fd.append('tanggal', data.tanggal);
  fd.append('jenis', data.jenis);
  fd.append('kategori_id', data.kategori_id);
  fd.append('nominal', String(data.nominal));
  fd.append('keterangan', data.keterangan);
  if (lampiran) fd.append('lampiran', lampiran);
  return fd;
}

/** Buat draft kas (multipart karena bisa membawa lampiran). Buku hanya dapat dipilih saat membuat (K-38). */
export async function buatKas(data: DataKas, lampiran: File | null, buku: BukuKas = 'kas_rt'): Promise<Kas> {
  const res = await http.post<{ data: Kas }>('/kas', keFormData(data, lampiran, buku));
  return res.data.data;
}

/**
 * Ubah draft (buku tidak dapat diganti; server menolak field `buku` pada PUT). PHP tidak mem-parsing multipart pada PUT, sehingga bila ada lampiran baru
 * dikirim sebagai POST dengan `_method=PUT` (method spoofing Laravel).
 */
export async function ubahKas(id: string, data: DataKas, lampiran: File | null): Promise<Kas> {
  if (!lampiran) return kirim<Kas>('put', `/kas/${id}`, data);
  const fd = keFormData(data, lampiran);
  fd.append('_method', 'PUT');
  const res = await http.post<{ data: Kas }>(`/kas/${id}`, fd);
  return res.data.data;
}

export const hapusKas = (id: string) => kirim<null>('delete', `/kas/${id}`);
export const verifikasiKas = (id: string) => kirim<Kas>('post', `/kas/${id}/verifikasi`);
export const batalkanKas = (id: string, alasan: string) => kirim<Kas>('post', `/kas/${id}/batalkan`, { alasan });
export const balikKas = (id: string, alasan: string) => kirim<Kas>('post', `/kas/${id}/balik`, { alasan });
export const unduhLampiran = (kas: Kas) => unduhBerkas(`/kas/${kas.id}/lampiran`, undefined, `${kas.nomor}-lampiran`);

export const daftarKategori = () => ambil<KategoriKas[]>('/kategori-kas');
export const buatKategori = (data: { nama: string; jenis: JenisKas }) => kirim<KategoriKas>('post', '/kategori-kas', data);
export const ubahKategori = (id: string, data: { nama?: string; aktif?: boolean }) => kirim<KategoriKas>('put', `/kategori-kas/${id}`, data);
export const hapusKategori = (id: string) => kirim<null>('delete', `/kategori-kas/${id}`);

export function useKategoriKas() {
  return useQuery({ queryKey: kunciKas.kategori, queryFn: daftarKategori, staleTime: 60_000 });
}

import { z } from 'zod';

export const MAKS_LAMPIRAN = 5 * 1024 * 1024;
export const TIPE_LAMPIRAN = ['image/jpeg', 'image/png', 'application/pdf'];

/** Validasi lampiran di sisi klien (A-101: JPG/PNG/PDF ≤ 5 MB). Mengembalikan pesan galat atau null. */
export function periksaLampiran(f: File | null): string | null {
  if (!f) return null;
  const ext = f.name.split('.').pop()?.toLowerCase() ?? '';
  if (!TIPE_LAMPIRAN.includes(f.type) && !['jpg', 'jpeg', 'png', 'pdf'].includes(ext)) return 'Lampiran harus berupa JPG, PNG, atau PDF.';
  if (f.size > MAKS_LAMPIRAN) return 'Ukuran lampiran maksimal 5 MB.';
  return null;
}

export const skemaKas = z.object({
  tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggal wajib diisi.'),
  jenis: z.enum(['masuk', 'keluar']),
  kategori_id: z.string().min(1, 'Pilih kategori.'),
  nominal: z.number({ error: 'Nominal wajib diisi.' }).int('Harus bilangan bulat rupiah.').min(1, 'Minimal Rp 1.').max(1_000_000_000, 'Maksimal Rp 1.000.000.000.'),
  keterangan: z.string().trim().min(1, 'Keterangan wajib diisi.').max(500, 'Maksimal 500 karakter.'),
});
export type NilaiKas = z.infer<typeof skemaKas>;

export const skemaKategori = z.object({
  nama: z.string().trim().min(1, 'Nama kategori wajib diisi.').max(60, 'Maksimal 60 karakter.'),
  jenis: z.enum(['masuk', 'keluar']),
});
export type NilaiKategori = z.infer<typeof skemaKategori>;

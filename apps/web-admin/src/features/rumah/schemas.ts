import { z } from 'zod';

export const skemaRumah = z.object({
  kode_rumah: z
    .string()
    .trim()
    .min(1, 'Kode rumah wajib diisi.')
    .max(20, 'Maksimal 20 karakter.')
    .regex(/^[A-Za-z0-9./-]+$/, 'Hanya huruf, angka, titik, garis miring, dan tanda minus.'),
  alamat: z.string().trim().min(1, 'Alamat wajib diisi.').max(255, 'Maksimal 255 karakter.'),
  nomor_rumah: z.string().trim().max(20, 'Maksimal 20 karakter.'),
  zona_id: z.string(),
  nama_kepala_keluarga: z.string().trim().max(100, 'Maksimal 100 karakter.'),
  no_hp: z
    .string()
    .trim()
    .max(20, 'Maksimal 20 karakter.')
    .regex(/^[0-9+\-\s]*$/, 'Nomor HP hanya boleh angka, spasi, + dan -.'),
  nominal_default: z
    .number({ error: 'Nominal default wajib diisi.' })
    .int('Harus bilangan bulat rupiah.')
    .min(0, 'Minimal Rp 0.')
    .max(10_000_000, 'Maksimal Rp 10.000.000.'),
  status_hunian: z.enum(['dihuni', 'kosong', 'tidak_aktif']),
  catatan: z.string().trim().max(1000, 'Maksimal 1000 karakter.'),
  alasan_perubahan_nominal: z.string().trim().max(255, 'Maksimal 255 karakter.'),
});
export type NilaiRumah = z.infer<typeof skemaRumah>;

export const skemaZona = z.object({
  nama: z.string().trim().min(1, 'Nama zona wajib diisi.').max(50, 'Maksimal 50 karakter.'),
  keterangan: z.string().trim().max(255, 'Maksimal 255 karakter.'),
  urutan: z.number({ error: 'Urutan wajib diisi.' }).int().min(0).max(32767),
});
export type NilaiZona = z.infer<typeof skemaZona>;

/** Kolom templat CSV impor rumah (A-102). */
export const KOLOM_CSV = [
  'kode_rumah',
  'alamat',
  'nomor_rumah',
  'nama_kepala_keluarga',
  'no_hp',
  'nominal_default',
  'zona',
  'status_hunian',
  'catatan',
] as const;

export function templatCsv(): string {
  const baris = [
    KOLOM_CSV.join(';'),
    'A-01;Jl. Melati No. 1;1;Bapak Contoh;081234567890;2000;Blok A;dihuni;',
    'A-02;Jl. Melati No. 2;2;Ibu Contoh;;3000;Blok A;dihuni;Rumah pojok',
    'B-01;Jl. Kenanga No. 1;1;;;;Blok B;kosong;Nominal kosong = nominal default pengaturan',
  ];
  return `\uFEFF${baris.join('\r\n')}\r\n`;
}

import { z } from 'zod';
import { skemaPasswordBaru } from '@/features/auth/schemas';

const dasar = {
  nama: z.string().trim().min(1, 'Nama wajib diisi.').max(100, 'Maksimal 100 karakter.'),
  kode_petugas: z.string().trim().max(20, 'Maksimal 20 karakter.'),
  email: z.union([z.literal(''), z.email('Format email tidak valid.').max(150)]),
  no_hp: z
    .string()
    .trim()
    .max(20, 'Maksimal 20 karakter.')
    .regex(/^[0-9+\-\s]*$/, 'Nomor HP hanya boleh angka, spasi, + dan -.'),
  catatan: z.string().trim().max(1000, 'Maksimal 1000 karakter.'),
};

export const skemaUsername = z
  .string()
  .trim()
  .min(3, 'Username minimal 3 karakter.')
  .max(50, 'Maksimal 50 karakter.')
  .regex(/^[a-zA-Z0-9._-]+$/, 'Hanya huruf, angka, titik, garis bawah, dan minus (tanpa spasi).');

export const skemaPetugasBaru = z.object({ ...dasar, username: skemaUsername, password: skemaPasswordBaru });
export type NilaiPetugasBaru = z.infer<typeof skemaPetugasBaru>;

export const skemaUbahPetugas = z.object({
  ...dasar,
  /** Id zona penempatan; string kosong = belum ditempatkan (dikirim sebagai null). */
  zona_id: z.string(),
});
export type NilaiUbahPetugas = z.infer<typeof skemaUbahPetugas>;

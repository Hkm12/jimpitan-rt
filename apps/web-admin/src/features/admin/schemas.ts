import { z } from 'zod';
import { skemaPasswordBaru } from '@/features/auth/schemas';
import { skemaUsername } from '@/features/petugas/schemas';

const dasar = {
  nama: z.string().trim().min(1, 'Nama wajib diisi.').max(100, 'Maksimal 100 karakter.'),
  email: z.union([z.literal(''), z.email('Format email tidak valid.').max(150)]),
};

export const skemaAdminBaru = z.object({ ...dasar, username: skemaUsername, password: skemaPasswordBaru });
export type NilaiAdminBaru = z.infer<typeof skemaAdminBaru>;

export const skemaUbahAdmin = z.object(dasar);
export type NilaiUbahAdmin = z.infer<typeof skemaUbahAdmin>;

import { z } from 'zod';

export const skemaPengaturan = z.object({
  rt_nama: z.string().trim().min(1, 'Nama RT wajib diisi.').max(100, 'Maksimal 100 karakter.'),
  rt_alamat: z.string().trim().max(255, 'Maksimal 255 karakter.'),
  nominal_default: z.number({ error: 'Nominal wajib diisi.' }).int('Harus bilangan bulat.').min(0, 'Minimal 0.').max(10_000_000, 'Maksimal Rp 10.000.000.'),
  versi_minimum: z.string().trim().regex(/^\d+\.\d+\.\d+$/, 'Format versi: angka.angka.angka, mis. 1.0.0'),
});
export type NilaiPengaturan = z.infer<typeof skemaPengaturan>;

import { z } from 'zod';

const waktu = z.string().regex(/^$|^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/, 'Format waktu tidak valid.');

export const skemaKonfirmasi = z
  .object({
    catatan: z.string().trim().min(1, 'Catatan wajib diisi.').max(500, 'Maksimal 500 karakter.'),
    waktu_masuk: waktu,
    waktu_pulang: waktu,
  })
  .refine((v) => !v.waktu_masuk || !v.waktu_pulang || v.waktu_pulang >= v.waktu_masuk, {
    path: ['waktu_pulang'],
    message: 'Waktu pulang tidak boleh sebelum waktu masuk.',
  });
export type NilaiKonfirmasi = z.infer<typeof skemaKonfirmasi>;

export const skemaKonfirmasiKehadiran = z.object({
  catatan: z.string().trim().min(1, 'Catatan wajib diisi.').max(500, 'Maksimal 500 karakter.'),
});
export type NilaiKonfirmasiKehadiran = z.infer<typeof skemaKonfirmasiKehadiran>;

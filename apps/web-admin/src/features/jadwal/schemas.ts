import { z } from 'zod';

const jam = z.string().regex(/^$|^([01]\d|2[0-3]):[0-5]\d$/, 'Format jam HH:MM.');

export const skemaJadwal = z.object({
  petugas_id: z.string().min(1, 'Pilih petugas.'),
  tanggal_tugas: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Pilih tanggal.'),
  jam_mulai: jam,
  jam_selesai: jam,
  zona_id: z.string(),
  catatan: z.string().trim().max(500, 'Maksimal 500 karakter.'),
});
export type NilaiJadwal = z.infer<typeof skemaJadwal>;

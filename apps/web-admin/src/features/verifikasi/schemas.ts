import { z } from 'zod';

/** Form keputusan verifikasi. `totalTercatat` dipakai untuk aturan catatan wajib (A-32). */
export function buatSkemaVerifikasi(totalTercatat: number) {
  return z
    .object({
      keputusan: z.enum(['disetujui', 'ditolak']),
      // NaN = input kosong; hanya wajib saat menyetujui.
      uang_diterima_admin: z.union([z.number(), z.nan()]),
      catatan: z.string().trim().max(500, 'Maksimal 500 karakter.'),
    })
    .superRefine((v, ctx) => {
      if (v.keputusan === 'ditolak') {
        if (v.catatan === '') ctx.addIssue({ code: 'custom', path: ['catatan'], message: 'Alasan penolakan wajib diisi.' });
        return;
      }
      const uang = v.uang_diterima_admin;
      if (Number.isNaN(uang)) {
        ctx.addIssue({ code: 'custom', path: ['uang_diterima_admin'], message: 'Uang yang diterima wajib diisi saat menyetujui.' });
        return;
      }
      if (!Number.isInteger(uang) || uang < 0 || uang > 100_000_000) {
        ctx.addIssue({ code: 'custom', path: ['uang_diterima_admin'], message: 'Isi bilangan bulat rupiah antara 0 dan 100.000.000.' });
        return;
      }
      if (uang !== totalTercatat && v.catatan === '') {
        ctx.addIssue({ code: 'custom', path: ['catatan'], message: 'Catatan wajib diisi karena uang diterima berbeda dari total tercatat.' });
      }
    });
}
export type NilaiVerifikasi = z.infer<ReturnType<typeof buatSkemaVerifikasi>>;

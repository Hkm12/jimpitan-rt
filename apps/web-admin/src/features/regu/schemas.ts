import { z } from 'zod';
import type { AnggotaRegu } from './types';
import { hitungSetoran } from './lib';

/**
 * Form setoran regu (K-35). Total tercatat gabungan dihitung dari anggota yang dicentang;
 * catatan wajib bila uang dihitung bendahara berbeda dari total itu (aturan server sama).
 */
export function buatSkemaSetoran(anggota: AnggotaRegu[]) {
  return z
    .object({
      tugas_ids: z.array(z.string()).min(1, 'Pilih minimal satu petugas yang sudah menyerahkan uang.'),
      // NaN = input kosong.
      uang_diterima_admin: z.union([z.number(), z.nan()]),
      catatan: z.string().trim().max(500, 'Maksimal 500 karakter.'),
    })
    .superRefine((v, ctx) => {
      const uang = v.uang_diterima_admin;
      if (Number.isNaN(uang)) {
        ctx.addIssue({ code: 'custom', path: ['uang_diterima_admin'], message: 'Isi jumlah uang yang dihitung bendahara.' });
        return;
      }
      if (!Number.isInteger(uang) || uang < 0 || uang > 1_000_000_000) {
        ctx.addIssue({ code: 'custom', path: ['uang_diterima_admin'], message: 'Isi bilangan bulat rupiah antara 0 dan 1.000.000.000.' });
        return;
      }
      const { total } = hitungSetoran(anggota, new Set(v.tugas_ids), uang);
      if (v.tugas_ids.length > 0 && uang !== total && v.catatan === '') {
        ctx.addIssue({ code: 'custom', path: ['catatan'], message: 'Catatan wajib diisi karena uang dihitung berbeda dari total tercatat regu.' });
      }
    });
}
export type NilaiSetoran = z.infer<ReturnType<typeof buatSkemaSetoran>>;

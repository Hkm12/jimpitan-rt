import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { keApiError, type ApiError } from './http';

/**
 * Memetakan galat API ke form React Hook Form.
 * - `error.detail` per field → `setError(field)` bila field ada di form.
 * - Mengembalikan pesan umum (error.pesan + galat field yang tidak ada di form) untuk ditampilkan di atas form.
 *
 * @param petaField  pemetaan nama field API → nama field form (opsional), mis. `{ 'pengaturan.0.nilai': 'rt_nama' }`.
 */
export function terapkanGalatApi<T extends FieldValues>(
  err: unknown,
  setError: UseFormSetError<T>,
  fieldForm: ReadonlyArray<string>,
  petaField: Record<string, string> = {},
): { galat: ApiError; pesan: string } {
  const galat = keApiError(err);
  const sisa: string[] = [];
  let adaField = false;

  for (const [field, pesanList] of Object.entries(galat.detail)) {
    const target = petaField[field] ?? field;
    const pesan = pesanList[0];
    if (!pesan) continue;
    if (fieldForm.includes(target)) {
      setError(target as Path<T>, { type: 'server', message: pesan });
      adaField = true;
    } else {
      sisa.push(pesan);
    }
  }

  const pesan = sisa.length > 0 ? `${galat.pesan} ${sisa.join(' ')}` : adaField ? 'Periksa kembali isian yang ditandai.' : galat.pesan;
  return { galat, pesan };
}

/** "" → null; teks lain di-trim. Untuk field opsional yang dikirim ke API. */
export function kosongJadiNull(nilai: string | null | undefined): string | null {
  if (nilai === null || nilai === undefined) return null;
  const t = nilai.trim();
  return t === '' ? null : t;
}

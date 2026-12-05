/**
 * Logika murni layar Regu Saya — port `saringRumahRegu` dan label status
 * dari aplikasi Android (fitur regu, K-36).
 */
import type { RumahReguData } from './types';

export const LABEL_STATUS_REGU: Record<string, string> = {
  berlangsung: 'Berlangsung',
  siap_disetor: 'Siap disetor',
  sudah_disetor: 'Sudah disetor',
  tanpa_anggota: 'Tanpa anggota',
};

export type FilterRumahRegu = 'semua' | 'belum' | 'sudah';

export const LABEL_FILTER_RUMAH_REGU: Record<FilterRumahRegu, string> = {
  semua: 'Semua',
  belum: 'Belum ditarik',
  sudah: 'Sudah ditarik',
};

function cocokCari(r: RumahReguData, cari: string): boolean {
  const c = cari.trim().toLowerCase();
  if (!c) return true;
  return [r.kode_rumah, r.alamat, r.nama_kepala_keluarga, r.pencatatan?.petugas.nama]
    .filter((s): s is string => typeof s === 'string')
    .some((s) => s.toLowerCase().includes(c));
}

/**
 * Saring rumah regu menurut filter tarik dan teks cari (kode rumah, alamat,
 * nama kepala keluarga, nama pencatat) — persis `saringRumahRegu` Android.
 */
export function saringRumahRegu(
  rumah: RumahReguData[],
  filter: FilterRumahRegu,
  cari = '',
): RumahReguData[] {
  return rumah.filter((r) => {
    const lolosFilter =
      filter === 'semua' ? true : filter === 'belum' ? !r.sudah_ditarik : r.sudah_ditarik;
    return lolosFilter && cocokCari(r, cari);
  });
}

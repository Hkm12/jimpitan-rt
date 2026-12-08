/**
 * Logika murni layar Rekap Regu — port `saringRumahRegu` dan label status
 * dari aplikasi Android (fitur regu, K-36).
 */
import type { AnggotaReguData, ReguResponsData, RumahReguData } from './types';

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

/* ------------------------------------------------------------------ */
/* Serahkan Regu (desain 2026-12-08) — cermin `BagianSerahkanRegu` Android */
/* ------------------------------------------------------------------ */

/**
 * Keadaan bagian Serahkan Regu:
 * - `sudah`       : regu sudah diserahkan bersama (ada catatan serahan).
 * - `semua_serah` : semua anggota menyerahkan sendiri-sendiri (alur lama).
 * - `bisa`        : semua rumah tercatat & tanpa konflik — tombol aktif.
 * - `menunggu`    : belum selesai (masih ada rumah / ada konflik).
 */
export type KeadaanSerahkan = 'sudah' | 'semua_serah' | 'bisa' | 'menunggu';

export function keadaanSerahkan(data: ReguResponsData): KeadaanSerahkan {
  if (data.serahan) return 'sudah';
  const s = data.ringkasan;
  if (s.anggota_total > 0 && s.anggota_sudah_serah >= s.anggota_total) return 'semua_serah';
  if (s.bisa_serahkan) return 'bisa';
  return 'menunggu';
}

/* ------------------------------------------------------------------ */
/* Rekap gabungan (desain 2026-12-08) — cermin RingkasanRegu Android     */
/* ------------------------------------------------------------------ */

/** Anggota terurut untuk rekap gabungan: blok milik sendiri ("Anda") selalu paling atas. */
export function anggotaTerurut(data: ReguResponsData): AnggotaReguData[] {
  const saya = data.anggota.find((a) => a.tugas_id === data.tugas_saya_id);
  if (!saya) return data.anggota;
  return [saya, ...data.anggota.filter((a) => a.tugas_id !== data.tugas_saya_id)];
}

/** Rumah yang pencatatannya dilakukan petugas tertentu (dasar blok per petugas). */
export function rumahOleh(data: ReguResponsData, petugasId: string): RumahReguData[] {
  return data.rumah.filter((r) => r.pencatatan?.petugas.id === petugasId);
}

/** Rumah wilayah regu yang belum tercatat siapa pun. */
export function rumahBelumDitarik(data: ReguResponsData): RumahReguData[] {
  return data.rumah.filter((r) => !r.sudah_ditarik);
}

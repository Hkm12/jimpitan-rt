/**
 * Logika murni layar Rekap Regu — port `saringRumahRegu` dan label status
 * dari aplikasi Android (fitur regu, K-36).
 */
import { labelStatus } from './aturan';
import { labelJam, rupiah } from './format';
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

/**
 * Keterangan baris rumah yang SUDAH ditarik — paritas `BarisRumahRegu`
 * Android (permintaan Ilham 2026-12-09 malam): siapa penariknya
 * ("Ditarik oleh [nama]", atau "Anda" untuk catatan penampil sendiri) dan
 * rincian "nominal · label status · jam pencatatan".
 *
 * Penanda "belum terkirim" pada Android berasal dari basis data lokal
 * perangkat penarik (catatan tertunda di perangkatnya). Data regu PWA
 * berasal dari server — catatan yang tampil di sini SUDAH diterima server,
 * sehingga penanda itu tidak dapat ditentukan dari respons regu dan memang
 * tidak berlaku di sini.
 */
export function keteranganRumahDitarik(
  r: RumahReguData,
  petugasSayaId: string | null,
): { penarik: string; rincian: string } | null {
  const p = r.pencatatan;
  if (!p) return null;
  return {
    penarik: petugasSayaId != null && p.petugas.id === petugasSayaId ? 'Anda' : p.petugas.nama,
    rincian: [
      rupiah(p.nominal_diterima),
      labelStatus(p.status),
      p.dicatat_at ? labelJam(p.dicatat_at) : null,
    ]
      .filter((s): s is string => Boolean(s))
      .join(' · '),
  };
}

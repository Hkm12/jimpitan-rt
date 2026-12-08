/**
 * Logika murni Zona Saya (desain 2026-12-08) — cermin domain `zona_saya`
 * aplikasi Android: penyaringan daftar rumah zona sendiri.
 */
import type { RumahZonaSayaData } from './types';

/** Saring rumah Zona Saya menurut teks cari (kode rumah, alamat, nama KK). */
export function saringRumahZona(rumah: RumahZonaSayaData[], cari: string): RumahZonaSayaData[] {
  const c = cari.trim().toLowerCase();
  if (!c) return rumah;
  return rumah.filter((r) =>
    [r.rumah.kode_rumah, r.rumah.alamat, r.rumah.nama_kepala_keluarga]
      .filter((s): s is string => typeof s === 'string')
      .some((s) => s.toLowerCase().includes(c)),
  );
}

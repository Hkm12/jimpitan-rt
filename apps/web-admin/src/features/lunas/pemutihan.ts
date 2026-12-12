import type { PosisiRumahBulanan } from './types';

/** Satu bulan yang kekurangannya dapat diputihkan: bulan diminta atau bulan tunggakan. */
export interface PilihanPemutihan {
  tahun: number;
  bulan: number;
  kekurangan: number;
}

/** Daftar bulan yang bisa diputihkan untuk sebuah rumah, urut dari yang terlama. */
export function pilihanPemutihan(posisi: PosisiRumahBulanan, tahun: number, bulan: number): PilihanPemutihan[] {
  const pilihan: PilihanPemutihan[] = (posisi.tunggakan ?? [])
    .filter((t) => t.nominal > 0 && t.bulan >= 1 && t.bulan <= 12)
    .map((t) => ({ tahun: t.tahun, bulan: t.bulan, kekurangan: t.nominal }))
    .sort((a, b) => a.tahun - b.tahun || a.bulan - b.bulan);
  const kekuranganBulanIni = Math.max(posisi.target - posisi.total, 0);
  if (kekuranganBulanIni > 0 && !pilihan.some((p) => p.tahun === tahun && p.bulan === bulan)) {
    pilihan.push({ tahun, bulan, kekurangan: kekuranganBulanIni });
    pilihan.sort((a, b) => a.tahun - b.tahun || a.bulan - b.bulan);
  }
  return pilihan;
}

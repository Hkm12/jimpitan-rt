/**
 * Logika murni tabel Rekap Bulanan (Kunci Zona Permanen, 2026-12-09):
 * pilihan bulan untuk dropdown, urutan zona (zona saya paling atas),
 * pemetaan sel mingguan ke teks tampilan, dan tanggal Sabtu singkat.
 * Data mentahnya dari `GET /mobile/rekap-bulanan` (server) — di sini hanya
 * pembentukan baris tampilan agar mudah diuji.
 */
import { NAMA_BULAN } from './format';
import type {
  RekapBulananMingguData,
  RekapBulananRumahData,
  RekapBulananZonaData,
} from './types';

export interface PilihanBulan {
  tahun: number;
  bulan: number; // 1–12
  label: string;
}

/**
 * Pilihan dropdown bulan: dari bulan berjalan mundur 11 bulan (12 pilihan),
 * bulan berjalan paling atas.
 */
export function pilihanBulan(tahunIni: number, bulanIni: number): PilihanBulan[] {
  const hasil: PilihanBulan[] = [];
  let tahun = tahunIni;
  let bulan = bulanIni;
  for (let i = 0; i < 12; i++) {
    hasil.push({ tahun, bulan, label: `${NAMA_BULAN[bulan - 1]} ${tahun}` });
    bulan -= 1;
    if (bulan < 1) {
      bulan = 12;
      tahun -= 1;
    }
  }
  return hasil;
}

/** Kunci perbandingan pilihan bulan untuk nilai `<select>`: `2026-12`. */
export function kunciBulan(tahun: number, bulan: number): string {
  return `${tahun}-${String(bulan).padStart(2, '0')}`;
}

/** Zona petugas yang membuka paling atas; sisanya mengikuti urutan zona server. */
export function urutkanZona(
  zona: RekapBulananZonaData[],
  zonaSayaId: string | null,
): RekapBulananZonaData[] {
  const terurut = [...zona].sort((a, b) => a.zona.urutan - b.zona.urutan);
  if (!zonaSayaId) return terurut;
  const saya = terurut.filter((z) => z.zona.id === zonaSayaId);
  const lain = terurut.filter((z) => z.zona.id !== zonaSayaId);
  return [...saya, ...lain];
}

const formatAngka = new Intl.NumberFormat('id-ID');

/** Angka ribuan tanpa "Rp": `8000` → `8.000` (kolom Total & chip Kurang). */
export function angkaRibuan(nilai: number): string {
  return formatAngka.format(Math.round(nilai));
}

/**
 * Teks satu sel mingguan mengikuti mockup: nominal ribuan tanpa "Rp"
 * (`2.000`), `Kosong` untuk catatan Rp0, `–` untuk belum ada catatan.
 */
export function teksSel(nominal: number | null): string {
  if (nominal === null) return '–';
  if (nominal === 0) return 'Kosong';
  return formatAngka.format(nominal);
}

/** Tanggal singkat gaya mockup dari `Y-m-d`: `2026-12-05` → `5/12`. */
export function tanggalSingkatDM(tanggal: string): string {
  const [, bulan, hari] = tanggal.split('-').map(Number);
  if (!bulan || !hari) return tanggal;
  return `${hari}/${bulan}`;
}

export interface BarisRekapBulanan {
  rumah: RekapBulananRumahData;
  /** Teks sel sejajar dengan daftar `minggu` (periode tanpa sel = `–`). */
  selTeks: string[];
}

/** Bentuk baris tabel satu zona: sel rumah disejajarkan ke kolom minggu. */
export function barisZona(
  zona: RekapBulananZonaData,
  minggu: RekapBulananMingguData[],
): BarisRekapBulanan[] {
  return zona.rumah.map((rumah) => {
    const perPeriode = new Map(rumah.sel.map((s) => [s.periode_id, s.nominal]));
    return {
      rumah,
      selTeks: minggu.map((m) => teksSel(perPeriode.get(m.periode_id) ?? null)),
    };
  });
}

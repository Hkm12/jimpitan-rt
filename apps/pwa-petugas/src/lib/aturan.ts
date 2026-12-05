/**
 * Aturan pencatatan & lunas bulanan — port PERSIS dari aplikasi Android:
 * - `AturanPencatatan` (features/pencatatan/domain/aturan_pencatatan.dart),
 *   yang sendiri berparitas dengan `AturanPencatatan` backend. Server tetap penentu akhir.
 * - `AturanLunas` + tampilan `StatusLunasRumah`
 *   (features/lunas_bulanan/domain/status_lunas.dart).
 */
import { namaBulan, bulanBerikutnya, rupiah } from './format';
import type { LunasPull } from './types';

export const STATUS_PENCATATAN = [
  { nilai: 'terkumpul', label: 'Terkumpul' },
  { nilai: 'sebagian', label: 'Sebagian' },
  { nilai: 'belum_bayar', label: 'Belum bayar' },
  { nilai: 'tidak_ada_penghuni', label: 'Tidak ada penghuni' },
] as const;

export type StatusPencatatanNilai = (typeof STATUS_PENCATATAN)[number]['nilai'];

export const METODE_INPUT = {
  scanQr: 'scan_qr',
  manual: 'manual',
} as const;

export function labelStatus(nilai: string): string {
  return STATUS_PENCATATAN.find((s) => s.nilai === nilai)?.label ?? nilai;
}

/** Status yang wajib bernominal 0. */
export function wajibNol(status: string): boolean {
  return status === 'belum_bayar' || status === 'tidak_ada_penghuni';
}

export interface MasukanPeriksa {
  status: string;
  tagihan: number;
  diterima: number;
  metode: string; // scan_qr | manual
  catatan?: string | null;
}

/** Galat per field; objek kosong = valid. Pesan sama dengan server. */
export function periksaPencatatan(m: MasukanPeriksa): Record<string, string[]> {
  const galat: Record<string, string[]> = {};

  const cocok =
    m.status === 'terkumpul'
      ? m.diterima >= m.tagihan
      : m.status === 'sebagian'
        ? m.diterima > 0 && m.diterima < m.tagihan
        : m.diterima === 0; // belum_bayar / tidak_ada_penghuni
  if (!cocok) {
    galat['status'] = [
      m.status === 'terkumpul'
        ? 'Status terkumpul hanya jika nominal diterima minimal sebesar tagihan.'
        : m.status === 'sebagian'
          ? 'Status sebagian hanya jika nominal diterima lebih dari 0 dan kurang dari tagihan.'
          : 'Status belum bayar / tidak ada penghuni harus bernominal 0.',
    ];
  }

  const catatanKosong = (m.catatan ?? '').trim() === '';
  if (catatanWajib(m) && catatanKosong) {
    galat['catatan'] = [
      m.metode === METODE_INPUT.manual
        ? 'Catatan wajib diisi untuk pencatatan tanpa scan QR.'
        : 'Catatan wajib diisi karena nominal diterima berbeda dari tagihan.',
    ];
  }

  return galat;
}

/** Apakah catatan wajib untuk kombinasi ini (untuk label form). */
export function catatanWajib(m: MasukanPeriksa): boolean {
  return (
    m.metode === METODE_INPUT.manual ||
    (m.diterima !== m.tagihan && !wajibNol(m.status))
  );
}

/** Status yang disarankan dari nominal (petugas memilih untuk nilai 0). */
export function sarankanStatus(tagihan: number, diterima: number): string {
  if ((diterima >= tagihan && diterima > 0) || tagihan === 0) return 'terkumpul';
  if (diterima > 0) return 'sebagian';
  return 'belum_bayar';
}

/** Status yang boleh dipilih untuk nominal tertentu. */
export function pilihanStatus(tagihan: number, diterima: number): string[] {
  if (diterima === 0) {
    return [
      ...(tagihan === 0 ? ['terkumpul'] : []),
      'belum_bayar',
      'tidak_ada_penghuni',
    ];
  }
  return [sarankanStatus(tagihan, diterima)];
}

/* ------------------------------------------------------------------ */
/* Lunas bulanan                                                       */
/* ------------------------------------------------------------------ */

/** Nama bulan posisi lunas, mis. `November 2026`. */
export function namaBulanLunas(status: LunasPull): string {
  return namaBulan(status.bulan);
}

/** Nama bulan berikutnya dari posisi lunas, mis. `Desember 2026`. */
export function namaBulanDepanLunas(status: LunasPull): string {
  return namaBulan(bulanBerikutnya(status.bulan));
}

/** Pecahan progres 0..1 (target 0 dianggap penuh). */
export function pecahanProgres(status: LunasPull): number {
  if (status.target <= 0) return 1;
  return Math.min(1, Math.max(0, status.total / status.target));
}

/** `Rp 6.000 / Rp 8.000`. */
export function teksProgres(status: LunasPull): string {
  return `${rupiah(status.total)} / ${rupiah(status.target)}`;
}

/**
 * Pencatatan BARU bernominal positif pada rumah yang sudah lunas adalah pembayaran
 * bulan depan: wajib dikonfirmasi petugas lebih dulu (keputusan Ilham). Payload-nya
 * tetap pencatatan biasa — kelebihan di atas target otomatis menjadi kredit bulan
 * berikutnya lewat hitungan FIFO `PosisiBulanan` di server.
 */
export function perluKonfirmasiBulanDepan(
  status: LunasPull | null | undefined,
  nominalDiterima: number,
): boolean {
  return status?.lunas === true && nominalDiterima > 0;
}

/** Label tombol simpan form: berubah menjadi "Catat untuk Bulan Depan" persis pada
 * kondisi yang memicu dialog konfirmasi, agar petugas tidak terkejut. */
export function labelTombolSimpan(
  status: LunasPull | null | undefined,
  opsi: { ubah: boolean; nominalDiterima: number },
): string {
  if (!opsi.ubah && perluKonfirmasiBulanDepan(status, opsi.nominalDiterima)) {
    return 'Catat untuk Bulan Depan';
  }
  return 'Simpan';
}

/** Isi dialog konfirmasi pencatatan pasca-lunas. */
export function isiKonfirmasiBulanDepan(status: LunasPull, nominalDiterima: number): string {
  return (
    `Rumah ini SUDAH LUNAS ${namaBulanLunas(status)}. ` +
    `Catat ${rupiah(nominalDiterima)} sebagai pembayaran ${namaBulanDepanLunas(status)}?`
  );
}

/**
 * Ringkasan keadaan sinkronisasi untuk indikator AppBar & layar Status
 * Sinkronisasi — fungsi murni atas status orkestrasi (`sync.ts`) dan isi
 * outbox, meniru perilaku `IkonSinkron`/`KartuSinkron` Android:
 * berputar saat menyinkron, lencana jumlah antrean, penanda gagal.
 */
import { rupiah } from './format';
import { adalahItemBatalkan, dataPencatatan } from './outbox';
import type { EntriOutbox } from './types';

/** Keadaan tampilan indikator sinkron. */
export type KeadaanSinkron = 'menyinkron' | 'gagal' | 'antre' | 'sinkron';

export interface MasukanStatusSinkron {
  /** Putaran sinkronisasi sedang berjalan. */
  sedang: boolean;
  /** Pesan galat sinkron terakhir (null bila putaran terakhir berhasil). */
  galat: string | null;
  /** Jumlah entri outbox yang masih tertunda kirim. */
  jumlahTertunda: number;
}

export interface RingkasanStatusSinkron {
  keadaan: KeadaanSinkron;
  /** Teks status pendek untuk kartu/indikator. */
  label: string;
  /** Jumlah antrean yang ditampilkan sebagai lencana (0 = sembunyi). */
  lencana: number;
}

export function ringkasStatusSinkron(m: MasukanStatusSinkron): RingkasanStatusSinkron {
  if (m.sedang) {
    return { keadaan: 'menyinkron', label: 'Menyinkronkan…', lencana: m.jumlahTertunda };
  }
  if (m.galat) {
    return { keadaan: 'gagal', label: 'Sinkron terakhir gagal', lencana: m.jumlahTertunda };
  }
  if (m.jumlahTertunda > 0) {
    return {
      keadaan: 'antre',
      label: `${m.jumlahTertunda} data belum terkirim`,
      lencana: m.jumlahTertunda,
    };
  }
  return { keadaan: 'sinkron', label: 'Semua data terkirim', lencana: 0 };
}

export interface RincianAntrean {
  tertunda: number;
  konflik: number;
  ditolak: number;
  /** Semua entri yang masih disimpan di outbox. */
  total: number;
}

/** Jumlah antrean per keadaan entri — rincian untuk layar status. */
export function rincianAntrean(outbox: EntriOutbox[]): RincianAntrean {
  return {
    tertunda: outbox.filter((e) => e.statusSync === 'tertunda').length,
    konflik: outbox.filter((e) => e.statusSync === 'konflik').length,
    ditolak: outbox.filter((e) => e.statusSync === 'ditolak').length,
    total: outbox.length,
  };
}

/**
 * Judul satu entri antrean — cermin `_judul` pada StatusSinkronScreen Android:
 * `Pencatatan {status} — Rp {nominal}`. Entri pembatalan (desain 2026-12-08)
 * berjudul "Pembatalan pencatatan".
 */
export function judulEntriOutbox(entri: EntriOutbox): string {
  if (adalahItemBatalkan(entri.item)) return 'Pembatalan pencatatan';
  const data = dataPencatatan(entri.item);
  if (!data) return 'Pencatatan';
  return `Pencatatan ${data.status} — ${rupiah(data.nominal_diterima)}`;
}

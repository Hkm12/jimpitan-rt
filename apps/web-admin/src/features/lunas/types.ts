export type StatusLunasBulanan = 'belum_lunas' | 'mencapai_target' | 'lunas_terverifikasi';

/** Kekurangan satu bulan sebelumnya yang belum tertutup (tunggakan). */
export interface TunggakanBulanan {
  tahun: number;
  bulan: number;
  nominal: number;
}

export interface PosisiRumahBulanan {
  rumah: {
    id: string;
    kode_rumah: string;
    alamat: string;
    nomor_rumah: string | null;
    nama_kepala_keluarga: string | null;
    zona: { id: string; nama: string } | null;
  };
  target: number;
  saldo_awal: number;
  terbayar_bulan_ini: number;
  total: number;
  status: StatusLunasBulanan;
  saldo_bulan_depan: number;
  verifikasi: {
    admin: { id: string; nama: string } | null;
    pada: string;
    catatan: string | null;
  } | null;
  /** Tunggakan bulan-bulan sebelumnya; opsional agar respons backend lama tetap terbaca. */
  tunggakan?: TunggakanBulanan[];
  /** Baris keterangan siap tampil (mis. rincian tunggakan); opsional seperti `tunggakan`. */
  keterangan?: string[];
}

export interface RekapLunasBulanan {
  tahun: number;
  bulan: number;
  target: number;
  ringkasan: {
    total_rumah: number;
    lunas_terverifikasi: number;
    mencapai_target: number;
    belum_lunas: number;
    total_terbayar: number;
    total_saldo_bulan_depan: number;
  };
  rumah: PosisiRumahBulanan[];
}

export const NAMA_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
] as const;

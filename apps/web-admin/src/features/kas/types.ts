export type JenisKas = 'masuk' | 'keluar';
export type StatusKas = 'draft' | 'diverifikasi' | 'dibatalkan';
export type SumberKas = 'jimpitan' | 'manual' | 'pembalikan' | 'denda';

export interface Kas {
  id: string;
  nomor: string;
  tanggal: string;
  jenis: JenisKas;
  kategori?: { id: string; nama: string };
  nominal: number;
  keterangan: string;
  sumber: SumberKas;
  tugas_id: string | null;
  /** Terisi bila kas masuk berasal dari setoran gabungan regu (K-35). */
  setoran_id?: string | null;
  membalik_transaksi_id: string | null;
  transaksi_asal?: { id: string; nomor: string } | null;
  dibalik_oleh?: { id: string; nomor: string } | null;
  status: StatusKas;
  ada_lampiran: boolean;
  dibuat_oleh?: string | null;
  diverifikasi_oleh?: string | null;
  diverifikasi_at: string | null;
  dibatalkan_at: string | null;
  alasan_batal: string | null;
  created_at: string;
}

export interface KategoriKas {
  id: string;
  nama: string;
  jenis: JenisKas;
  kode_sistem: string | null;
  sistem: boolean;
  aktif: boolean;
  jumlah_transaksi?: number;
}

export interface Saldo {
  total_masuk: number;
  total_keluar: number;
  saldo: number;
}

export type FilterKas = {
  dari?: string;
  sampai?: string;
  jenis?: string;
  status?: string;
  sumber?: string;
  kategori_id?: string;
  cari?: string;
  halaman?: number;
  per_halaman?: number;
};

export const LABEL_SUMBER: Record<SumberKas, string> = { jimpitan: 'Jimpitan', manual: 'Manual', pembalikan: 'Pembalikan', denda: 'Denda' };

/** Label sumber kas; nilai baru yang belum dikenal tetap tampil apa adanya. */
export const labelSumber = (s: string): string => LABEL_SUMBER[s as SumberKas] ?? s;

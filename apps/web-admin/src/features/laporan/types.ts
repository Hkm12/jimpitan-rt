export type JenisLaporan = 'jimpitan' | 'tunggakan' | 'petugas' | 'kas';

interface Dasar {
  judul: string;
  rt: string;
}

export interface LaporanJimpitan extends Dasar {
  periode: { id: string; kode: string; tanggal_mulai: string; tanggal_selesai: string; status: string };
  ringkasan: {
    jumlah_rumah: number;
    per_status: Record<string, number>;
    total_tagihan_tercatat: number;
    total_diterima: number;
    total_kekurangan: number;
  };
  baris: Array<{
    kode_rumah: string;
    alamat: string;
    nama_kepala_keluarga: string | null;
    zona: string | null;
    nominal_tagihan: number;
    nominal_diterima: number;
    kekurangan: number;
    status: string;
    metode_input: string | null;
    petugas: string | null;
    catatan: string | null;
  }>;
}

export interface LaporanTunggakan extends Dasar {
  dari: string;
  sampai: string;
  ringkasan: { jumlah_rumah: number; total_kekurangan: number };
  baris: Array<{
    kode_rumah: string;
    alamat: string;
    nama_kepala_keluarga: string | null;
    zona: string | null;
    jumlah_minggu: number;
    minggu_belum_bayar: number;
    total_kekurangan: number;
  }>;
}

export interface LaporanPetugas extends Dasar {
  dari: string;
  sampai: string;
  baris: Array<{
    kode_petugas: string;
    nama: string;
    jumlah_jadwal: number;
    hadir: number;
    tidak_hadir: number;
    absensi_offline: number;
    rumah_dicatat: number;
    input_manual: number;
    total_tercatat: number;
    uang_diterima_admin: number;
    selisih_verifikasi: number;
    tugas_diverifikasi: number;
    /** Denda tidak hadir (lunas + belum dibayar, tanpa yang dibebaskan). */
    denda: number;
    denda_belum_dibayar: number;
  }>;
}

export interface LaporanKas extends Dasar {
  /** Buku kas yang dilaporkan (K-38). */
  buku?: 'kas_rt' | 'denda';
  dari: string;
  sampai: string;
  ringkasan: { saldo_awal: number; total_masuk: number; total_keluar: number; saldo_akhir: number };
  per_kategori: Array<{ kategori: string; masuk: number; keluar: number }>;
  baris: Array<{ tanggal: string; nomor: string; kategori: string; keterangan: string; masuk: number; keluar: number; saldo: number }>;
}

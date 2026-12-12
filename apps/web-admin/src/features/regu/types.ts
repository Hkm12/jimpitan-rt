import type { StatusTugas } from '@/features/verifikasi/types';

/** Status regu (A-109). */
export type StatusRegu = 'berlangsung' | 'siap_disetor' | 'sudah_disetor' | 'tanpa_anggota';

export interface InfoRegu {
  nama: string;
  tanggal_tugas: string;
  zona: { id: string; nama: string; urutan: number } | null;
  periode: { id: string; kode: string; status: 'dibuka' | 'ditutup' };
  status: StatusRegu;
}

export interface RingkasanRegu {
  jumlah_rumah: number;
  sudah_ditarik: number;
  belum_ditarik: number;
  /** Desain 2026-12-08: semua rumah tercatat & tanpa konflik; tombol Serahkan Regu bisa ditekan. */
  selesai?: boolean;
  bisa_serahkan?: boolean;
  total_tagihan: number;
  total_diterima: number;
  per_status: Record<string, number>;
  jumlah_konflik: number;
  anggota_total: number;
  anggota_sudah_absen: number;
  anggota_sudah_serah: number;
  anggota_diverifikasi: number;
}

export interface AnggotaRegu {
  tugas_id: string;
  petugas: { id: string; kode_petugas: string; nama: string | null };
  status_tugas: StatusTugas;
  absensi: { status: string; waktu_masuk: string | null; waktu_pulang: string | null } | null;
  jumlah_rumah: number;
  total_diterima: number;
  jumlah_konflik: number;
  uang_diserahkan: number | null;
  diserahkan_at: string | null;
}

export interface RumahRegu {
  rumah_id: string;
  kode_rumah: string;
  alamat: string;
  nama_kepala_keluarga: string | null;
  nominal_default: number;
  status_hunian: string;
  sudah_ditarik: boolean;
  ada_konflik: boolean;
  pencatatan: {
    id: string;
    status: string;
    nominal_tagihan: number;
    nominal_diterima: number;
    metode_input: 'scan_qr' | 'manual';
    dicatat_at: string | null;
    petugas: { id: string; kode_petugas: string; nama: string | null };
  } | null;
}

export interface SetoranRingkas {
  id: string;
  jumlah_tugas: number;
  total_tercatat: number;
  uang_diterima_admin: number;
  selisih: number;
  kas_nomor: string | null;
  created_at: string;
}

/** Catatan penyerahan bersama regu (desain 2026-12-08). */
export interface SerahanReguInfo {
  id: string;
  diserahkan_oleh: { id: string; kode_petugas: string | null; nama: string | null };
  jumlah_tugas: number;
  total_tercatat: number;
  ada_foto: boolean;
  dibuat_at: string | null;
}

/** Satu regu pada halaman pantau (keluaran `PenentuRegu::ringkasan`). */
export interface Regu {
  regu: InfoRegu;
  ringkasan: RingkasanRegu;
  anggota: AnggotaRegu[];
  rumah: RumahRegu[];
  setoran: SetoranRingkas[];
  serahan?: SerahanReguInfo | null;
  waktu_server: string;
}

export interface DataPantau {
  periode: { id: string; kode: string; status: 'dibuka' | 'ditutup' } | null;
  tanggal: string | null;
  tanggal_tersedia: string[];
  regu: Regu[];
  waktu_server?: string;
}

/** Setoran gabungan regu (SetoranReguResource). */
export interface SetoranRegu {
  id: string;
  periode?: { id: string; kode: string };
  tanggal_tugas: string;
  regu: string;
  zona_id: string | null;
  jumlah_tugas: number;
  total_tercatat: number;
  uang_diterima_admin: number;
  selisih: number;
  catatan: string | null;
  admin?: string | null;
  kas?: { id: string; nomor: string; nominal: number } | null;
  /** Catatan serahan bersama yang terkait setoran ini (desain 2026-12-08). */
  serahan?: {
    id: string;
    diserahkan_oleh: string | null;
    total_tercatat: number;
    ada_foto: boolean;
    dibuat_at: string | null;
  } | null;
  tugas?: Array<{
    tugas_id: string;
    petugas: { kode_petugas: string; nama: string | null } | null;
    total_tercatat: number;
    uang_diserahkan: number | null;
  }>;
  created_at: string;
}

/** Satu foto pada Galeri Absen (FotoGaleriResource). */
export interface FotoGaleri {
  id: string;
  tanggal_tugas: string;
  periode?: { id: string; kode: string };
  regu: string;
  zona_id: string | null;
  diserahkan_oleh: { kode_petugas: string | null; nama: string | null } | null;
  jumlah_tugas: number;
  total_tercatat: number;
  foto_url: string;
  dibuat_at: string | null;
}

export type FilterRumah = 'semua' | 'belum' | 'sudah';

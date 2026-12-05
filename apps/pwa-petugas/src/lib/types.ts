/**
 * Tipe data sesuai kontrak API mobile backend (routes/api/v1/mobile.php).
 * Bentuk respons mengikuti ApiResponse: sukses `{ data: ... }`, galat
 * `{ error: { kode, pesan, detail } }`.
 */

export interface ProfilPetugas {
  id: string;
  kode_petugas: string;
  no_hp: string | null;
}

export interface ProfilPengguna {
  id: string;
  nama: string;
  username: string;
  email: string | null;
  peran: string;
  wajib_ganti_password: boolean;
  login_terakhir_at: string | null;
  petugas?: ProfilPetugas | null;
}

export interface HasilLogin {
  token: string;
  kedaluwarsa_at: string | null;
  perangkat_id: string;
  pengguna: ProfilPengguna;
}

export interface ZonaPull {
  id: string;
  nama: string;
  urutan: number;
  dihapus: boolean;
}

export interface RumahPull {
  id: string;
  kode_rumah: string;
  zona_id: string | null;
  alamat: string | null;
  nomor_rumah: string | null;
  nama_kepala_keluarga: string | null;
  nominal_default: number;
  status_hunian: string;
  dihapus: boolean;
}

export interface QrPull {
  id: string;
  rumah_id: string;
  /** Isi QR lengkap (prefix + token); null bila QR tidak aktif. */
  isi_qr: string | null;
  dihapus: boolean;
}

export interface PeriodePull {
  id: string;
  kode: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  status: string; // dibuka | ditutup
  ditutup_at: string | null;
}

export interface AbsensiPull {
  id: string;
  jadwal_id: string;
  status: string | null;
  waktu_masuk: string | null;
  waktu_pulang: string | null;
}

export interface TugasPull {
  id: string;
  jadwal_id: string;
  periode_id: string;
  status: string; // berlangsung | diserahkan | diverifikasi | ditolak | dibatalkan
  tanggal_tugas?: string;
  jumlah_rumah: number | null;
  total_tercatat: number | null;
  uang_diserahkan: number | null;
  diserahkan_at: string | null;
  catatan_petugas: string | null;
  keputusan_verifikasi?: string | null;
  catatan_verifikasi?: string | null;
  updated_at: string | null;
}

export interface JadwalPull {
  id: string;
  periode_id: string;
  tanggal_tugas: string;
  jam_mulai: string | null;
  jam_selesai: string | null;
  status: string; // terjadwal | dibatalkan
  catatan: string | null;
  zona?: { id: string; nama: string } | null;
  tugas?: { id: string; status: string } | null;
  absensi?: {
    id: string;
    status: string | null;
    waktu_masuk: string | null;
    waktu_pulang: string | null;
  } | null;
}

/** Pencatatan milik sendiri dari pull (PencatatanMobileResource). */
export interface PencatatanSayaPull {
  id: string;
  periode_id: string;
  rumah_id: string;
  tugas_id: string | null;
  milik_saya: true;
  nominal_tagihan: number;
  nominal_diterima: number;
  status: string;
  metode_input: string;
  catatan: string | null;
  dicatat_at_perangkat: string | null;
  versi: number;
  status_data: string; // aktif | konflik | dibatalkan
  alasan_batal: string | null;
}

/** Penanda pencatatan petugas lain pada periode dibuka (tanpa nominal). */
export interface PencatatanLainPull {
  id: string;
  periode_id: string;
  rumah_id: string;
  milik_saya: false;
  status_data: string;
  petugas_kode: string | null;
  petugas_nama: string | null;
}

export type PencatatanPull = PencatatanSayaPull | PencatatanLainPull;

/** Satu baris `lunas_bulanan` dari pull — posisi bulanan rumah dari server. */
export interface LunasPull {
  rumah_id: string;
  /** Kunci bulan posisi, format `YYYY-MM` (bulan berjalan WIB dari server). */
  bulan: string;
  target: number;
  saldo_awal: number;
  terbayar_bulan_ini: number;
  total: number;
  lunas: boolean;
  terverifikasi: boolean;
  saldo_bulan_depan: number;
}

export interface PengaturanPull {
  rt_nama: string | null;
  versi_minimum: string | null;
  prefix_qr: string | null;
  target_bulanan: number;
}

export interface PullData {
  cursor: string;
  snapshot_penuh: boolean;
  waktu_server: string;
  epoch_ms: number;
  pengaturan: PengaturanPull;
  lunas_bulanan: LunasPull[];
  zona: ZonaPull[];
  rumah: RumahPull[];
  qr: QrPull[];
  periode: PeriodePull[];
  jadwal: JadwalPull[];
  tugas: TugasPull[];
  absensi: AbsensiPull[];
  pencatatan: PencatatanPull[];
}

export interface BerandaData {
  waktu_server: string;
  periode_berjalan: PeriodePull | null;
  jadwal: JadwalPull[];
}

/** Data pencatatan di dalam item push — PERSIS validasi ProsesPushAction. */
export interface DataPencatatanPush {
  tugas_id: string;
  rumah_id: string;
  qr_token: string | null;
  nominal_tagihan: number;
  nominal_diterima: number;
  status: string;
  metode_input: string; // scan_qr | manual
  catatan: string | null;
  /** ISO 8601 dengan offset WIB (+07:00), sama seperti aplikasi Android. */
  dicatat_at_perangkat: string;
}

export interface ItemPush {
  jenis: 'pencatatan';
  id: string;
  versi: number;
  data: DataPencatatanPush;
}

export type StatusSyncEntri = 'tertunda' | 'konflik' | 'ditolak';

/** Satu pencatatan lokal yang belum tuntas di server, tersimpan di IndexedDB. */
export interface EntriOutbox {
  /** Sama dengan id item push (UUID klien). */
  id: string;
  item: ItemPush;
  statusSync: StatusSyncEntri;
  kodeSync: string | null;
  pesanSync: string | null;
  /** Berapa kali pengiriman dicoba dan hasilnya "tunda". */
  percobaan: number;
  dibuatAt: string;
  diubahAt: string;
}

export type HasilItemPush =
  | 'diterima'
  | 'duplikat'
  | 'konflik'
  | 'ditolak'
  | 'tunda';

export interface HasilPushItem {
  id: string;
  jenis: string;
  hasil: HasilItemPush;
  kode?: string;
  pesan?: string;
  data?: Record<string, unknown>;
}

export interface HasilPushBatch {
  batch_id: string;
  waktu_server: string;
  hasil: HasilPushItem[];
}

export interface RekapTugasData {
  jumlah_rumah: number;
  per_status: Record<string, number>;
  total_tagihan: number;
  total_diterima: number;
  jumlah_input_manual: number;
  jumlah_konflik: number;
}

export interface RekapRespons {
  tugas: TugasPull;
  rekap: RekapTugasData;
  verifikasi_terakhir: {
    keputusan: string;
    catatan: string | null;
    uang_diterima_admin: number | null;
    created_at: string | null;
  } | null;
}

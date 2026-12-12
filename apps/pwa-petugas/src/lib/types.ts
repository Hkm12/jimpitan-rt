/**
 * Tipe data sesuai kontrak API mobile backend (routes/api/v1/mobile.php).
 * Bentuk respons mengikuti ApiResponse: sukses `{ data: ... }`, galat
 * `{ error: { kode, pesan, detail } }`.
 */

/** Zona ringkas pada profil petugas (Kunci Zona Permanen, 2026-12-09). */
export interface ZonaRingkas {
  id: string;
  nama: string;
}

export interface ProfilPetugas {
  id: string;
  kode_petugas: string;
  no_hp: string | null;
  /** Zona penempatan permanen petugas; null bila belum ditempatkan Admin. */
  zona: ZonaRingkas | null;
  /** Zona yang dipimpin petugas ini sebagai ketua zona; null bila bukan ketua. */
  ketua_zona: ZonaRingkas | null;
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
  /** Siapa yang membatalkan: 'petugas' | 'admin' | null (dari PencatatanMobileResource). */
  dibatalkan_via: string | null;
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
  /** Jam pencatatan pertama di perangkat pencatat (ISO) — untuk teks "sudah dicatat pukul …". */
  dicatat_at_perangkat: string | null;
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
  data: DataPencatatanPush | DataBatalkanPush;
}

/**
 * Data item push pembatalan oleh petugas sendiri (desain 2026-12-08) — PERSIS
 * validasi `ProsesPushAction` untuk `aksi: 'batalkan'`: hanya `tugas_id` + `aksi`;
 * catatan lengkapnya sudah ada di server.
 */
export interface DataBatalkanPush {
  tugas_id: string;
  aksi: 'batalkan';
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

/* ------------------------------------------------------------------ */
/* Rekap Saya — GET /mobile/rekap-saya & GET /mobile/denda             */
/* ------------------------------------------------------------------ */

export interface KehadiranSayaData {
  jumlah_jadwal: number;
  hadir: number;
  tidak_hadir: number;
  dibatalkan: number;
  akan_datang: number;
  /** null bila belum ada jadwal yang selesai. */
  persen_hadir: number | null;
}

export interface RingkasanDendaSayaData {
  jumlah_belum_dibayar: number;
  total_belum_dibayar: number;
  total_lunas: number;
  jumlah_dibebaskan: number;
}

export interface DendaJadwalData {
  id: string;
  nominal: number;
  status: string; // belum_dibayar | lunas | dibebaskan
  dibayar_at: string | null;
  alasan_bebas: string | null;
}

export interface RiwayatJadwalSayaData {
  jadwal_id: string;
  tanggal_tugas: string;
  status: string; // hadir | tidak_hadir | dibatalkan | akan_datang
  periode: string | null;
  regu: string | null;
  waktu_masuk: string | null;
  waktu_pulang: string | null;
  absen_offline: boolean;
  denda: DendaJadwalData | null;
}

/** Respons `GET /mobile/rekap-saya` (MobileRekapSayaController). */
export interface RekapSayaData {
  dari: string;
  sampai: string;
  kehadiran: KehadiranSayaData;
  denda: RingkasanDendaSayaData;
  riwayat: RiwayatJadwalSayaData[];
  waktu_server: string;
}

/** Satu denda dari `GET /mobile/denda` (DendaResource). */
export interface DendaItemData {
  id: string;
  jadwal_id: string;
  periode?: { id: string; kode: string } | null;
  zona?: string | null;
  tanggal_tugas: string;
  jenis: string | null;
  nominal: number;
  status: string; // belum_dibayar | lunas | dibebaskan
  dibayar_at: string | null;
  alasan_bebas: string | null;
  created_at: string | null;
}

export interface DendaResponsData {
  total_belum_dibayar: number;
  denda: DendaItemData[];
}

/* ------------------------------------------------------------------ */
/* Rekap Regu — GET /mobile/tugas/{id}/regu                             */
/* ------------------------------------------------------------------ */

export interface PetugasReguData {
  id: string;
  kode_petugas: string;
  nama: string;
  /** Nama zona yang dipimpin petugas ini sebagai ketua zona; null bila bukan ketua. */
  ketua_zona: string | null;
}

export interface AbsensiAnggotaData {
  status: string;
  waktu_masuk: string | null;
  waktu_pulang: string | null;
  /** Kehadiran terhitung sah menurut aturan server (rekap gabungan 2026-12-08); null bila server lama. */
  dihitung_hadir: boolean | null;
  /** Kehadiran dikonfirmasi manual oleh bendahara/Admin. */
  konfirmasi_manual: boolean;
}

export interface AnggotaReguData {
  tugas_id: string;
  petugas: PetugasReguData;
  status_tugas: string;
  absensi: AbsensiAnggotaData | null;
  jumlah_rumah: number;
  total_diterima: number;
  jumlah_konflik: number;
  uang_diserahkan: number | null;
  diserahkan_at: string | null;
}

export interface PencatatanReguData {
  id: string;
  status: string;
  nominal_tagihan: number;
  nominal_diterima: number;
  metode_input: string;
  dicatat_at: string | null;
  petugas: PetugasReguData;
}

export interface RumahReguData {
  rumah_id: string;
  kode_rumah: string;
  alamat: string | null;
  nama_kepala_keluarga: string | null;
  nominal_default: number;
  status_hunian: string;
  sudah_ditarik: boolean;
  ada_konflik: boolean;
  pencatatan: PencatatanReguData | null;
}

export interface RingkasanAngkaReguData {
  jumlah_rumah: number;
  sudah_ditarik: number;
  belum_ditarik: number;
  /** Semua rumah tercatat (dibayar atau KOSONG) dan tanpa konflik — aditif 2026-12-08. */
  selesai: boolean;
  /** Tombol Serahkan Regu boleh ditekan sekarang — aditif 2026-12-08. */
  bisa_serahkan: boolean;
  total_tagihan: number;
  total_diterima: number;
  per_status: Record<string, number>;
  jumlah_konflik: number;
  anggota_total: number;
  anggota_sudah_absen: number;
  anggota_sudah_serah: number;
  anggota_diverifikasi: number;
}

export interface SetoranReguData {
  id: string;
  jumlah_tugas: number;
  total_tercatat: number;
  uang_diterima_admin: number;
  selisih: number;
  kas_nomor: string | null;
  created_at: string | null;
}

/** Catatan penyerahan bersama regu (desain 2026-12-08) — field `serahan` ringkasan regu. */
export interface SerahanReguData {
  id: string;
  diserahkan_oleh: {
    id: string;
    kode_petugas: string | null;
    nama: string | null;
  };
  jumlah_tugas: number;
  total_tercatat: number;
  ada_foto: boolean;
  dibuat_at: string | null;
}

/** Respons `GET /mobile/tugas/{id}/regu` (PenentuRegu::ringkasan + tugas_saya_id). */
export interface ReguResponsData {
  regu: {
    nama: string;
    tanggal_tugas: string;
    status: string; // berlangsung | siap_disetor | sudah_disetor | tanpa_anggota
    zona: { nama: string } | null;
    periode: { kode: string } | null;
  };
  ringkasan: RingkasanAngkaReguData;
  anggota: AnggotaReguData[];
  rumah: RumahReguData[];
  setoran: SetoranReguData[];
  /** Penyerahan bersama terakhir regu ini; null bila belum pernah diserahkan bersama. */
  serahan: SerahanReguData | null;
  tugas_saya_id: string | null;
  waktu_server: string | null;
}

/* ------------------------------------------------------------------ */
/* Zona Saya (desain 2026-12-08) — posisi bulanan RESMI (terverifikasi)  */
/* ------------------------------------------------------------------ */

/** Tunggakan satu bulan lampau yang masih terbuka untuk sebuah rumah. */
export interface TunggakanData {
  tahun: number;
  bulan: number;
  nominal: number;
}

/** Satu rumah pada respons Zona Saya (bentuk PosisiBulanan server). */
export interface RumahZonaSayaData {
  rumah: {
    id: string;
    kode_rumah: string;
    alamat: string | null;
    nomor_rumah: string | null;
    nama_kepala_keluarga: string | null;
  };
  target: number;
  saldo_awal: number;
  terbayar_bulan_ini: number;
  total: number;
  kurang: number;
  lunas: boolean;
  /** belum_lunas | mencapai_target | lunas_terverifikasi */
  status: string;
  saldo_bulan_depan: number;
  /** Tunggakan bulan lampau yang masih terbuka; absen pada server lama. */
  tunggakan?: TunggakanData[];
  /**
   * Kalimat siap tampil dari server (tunggakan, pelunasan tunggakan, kredit
   * bulan depan, pemutihan) — baris kecil di bawah status bulan ini.
   * Absen pada server lama.
   */
  keterangan?: string[];
}

/** Respons `GET /mobile/zona-saya`. */
export interface ZonaSayaResponsData {
  zona: { id: string; nama: string; urutan: number } | null;
  tahun: number;
  bulan: number;
  target: number;
  /** Tanggal penarikan terverifikasi terakhir yang masuk hitungan (Y-m-d). */
  data_resmi_sampai: string | null;
  ringkasan: { total_rumah: number; jumlah_lunas: number; total_terkumpul: number };
  rumah: RumahZonaSayaData[];
}

/** Satu baris riwayat pembayaran mingguan pada rincian rumah Zona Saya. */
export interface RiwayatZonaData {
  id: string;
  periode: { id: string; kode: string; tanggal_mulai: string; tanggal_selesai: string } | null;
  tanggal_tugas: string | null;
  status: string;
  nominal_tagihan: number;
  nominal_diterima: number;
  petugas: {
    id: string;
    kode_petugas: string;
    nama: string;
    /** Nama zona yang dipimpin pencatat ini (bila server menyediakannya); null bila bukan ketua. */
    ketua_zona?: string | null;
  } | null;
}

/** Respons `GET /mobile/zona-saya/rumah/{id}`. */
export interface ZonaSayaRumahResponsData extends RumahZonaSayaData {
  tahun: number;
  bulan: number;
  data_resmi_sampai: string | null;
  riwayat: RiwayatZonaData[];
}

/* ------------------------------------------------------------------ */
/* Rekap Bulanan (Kunci Zona Permanen, 2026-12-09) — semua zona,       */
/* hanya-lihat, angka RESMI terverifikasi sama seperti Zona Saya.      */
/* ------------------------------------------------------------------ */

/** Satu kolom minggu pada tabel Rekap Bulanan. */
export interface RekapBulananMingguData {
  periode_id: string;
  label: string;
  /** Senin periode (Y-m-d). */
  tanggal_mulai: string;
  /** Sabtu periode (Y-m-d) — tanggal penarikan, tampil di kepala kolom. */
  tanggal_sabtu: string;
}

/** Satu sel minggu sebuah rumah: nominal terverifikasi; null = belum ada catatan. */
export interface RekapBulananSelData {
  periode_id: string;
  nominal: number | null;
}

/** Satu baris rumah pada tabel Rekap Bulanan (posisi sama dengan RumahZonaSayaData). */
export interface RekapBulananRumahData {
  rumah: {
    id: string;
    kode_rumah: string;
    alamat: string | null;
    nomor_rumah: string | null;
    nama_kepala_keluarga: string | null;
  };
  sel: RekapBulananSelData[];
  target: number;
  saldo_awal: number;
  terbayar_bulan_ini: number;
  total: number;
  kurang: number;
  lunas: boolean;
  /** belum_lunas | mencapai_target | lunas_terverifikasi */
  status: string;
  /** Tunggakan bulan lampau yang masih terbuka; absen pada server lama. */
  tunggakan?: TunggakanData[];
  /** Kalimat siap tampil dari server; absen pada server lama. Lihat RumahZonaSayaData. */
  keterangan?: string[];
}

/** Blok satu zona pada respons Rekap Bulanan. */
export interface RekapBulananZonaData {
  zona: { id: string; nama: string; urutan: number };
  data_resmi_sampai: string | null;
  ringkasan: { total_rumah: number; jumlah_lunas: number };
  rumah: RekapBulananRumahData[];
}

/** Respons `GET /mobile/rekap-bulanan?tahun=&bulan=`. */
export interface RekapBulananResponsData {
  tahun: number;
  bulan: number;
  target: number;
  data_resmi_sampai: string | null;
  zona_saya_id: string | null;
  minggu: RekapBulananMingguData[];
  zona: RekapBulananZonaData[];
}

/**
 * Respons `GET /mobile/rekap-bulanan/rumah/{id}?tahun=&bulan=` — bentuk sama
 * dengan rincian Zona Saya (baris rumah + riwayat mingguan), untuk rumah zona
 * mana pun.
 */
export interface RekapBulananRumahResponsData extends RumahZonaSayaData {
  tahun: number;
  bulan: number;
  data_resmi_sampai: string | null;
  riwayat: RiwayatZonaData[];
}

/* ------------------------------------------------------------------ */
/* Pantauan Regu ketua zona (Kunci Zona Permanen, 2026-12-09)          */
/* ------------------------------------------------------------------ */

/** Satu malam yang dapat dipantau ketua zona. */
export interface PantauanReguMalamData {
  periode_id: string;
  periode_kode: string;
  /** Tanggal tugas (Y-m-d). */
  tanggal: string;
}

/** Respons `GET /mobile/pantauan-regu` — 404 bila pemanggil bukan ketua zona. */
export interface PantauanReguResponsData {
  zona: { id: string; nama: string };
  malam: PantauanReguMalamData[];
}

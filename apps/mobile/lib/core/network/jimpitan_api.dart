/// Kontrak API mobile `/api/v1/mobile/*` (routes/api/v1/mobile.php).
///
/// Setiap metode mengembalikan isi `data` dari respons dan melempar [GalatApi] bila gagal.
/// Implementasi nyata: `DioJimpitanApi`; pengujian memakai implementasi palsu.
library;

abstract interface class JimpitanApi {
  /// `POST /auth/login` → `{token, kedaluwarsa_at, perangkat_id, pengguna}`.
  Future<Map<String, dynamic>> login({
    required String username,
    required String password,
    required String deviceId,
    String? namaPerangkat,
    String? versiAplikasi,
    bool paksa = false,
  });

  /// `POST /auth/logout`.
  Future<void> logout();

  /// `GET /auth/saya` → profil.
  Future<Map<String, dynamic>> saya();

  /// `PUT /auth/password` → profil terbaru.
  Future<Map<String, dynamic>> gantiPassword({required String passwordLama, required String passwordBaru});

  /// `GET /sync/pull?cursor=` (docs/05 §6.2).
  Future<Map<String, dynamic>> pull(String? cursor);

  /// `POST /sync/push` (docs/05 §6.1).
  Future<Map<String, dynamic>> push({
    required String batchId,
    required List<Map<String, dynamic>> items,
    String? dikirimAtPerangkat,
  });

  /// `POST /absensi/{aksi}` (aksi = masuk | pulang) → AbsensiResource.
  /// [modeRegu] (desain 2026-12-08): absen pulang digerbang penyelesaian regu di server.
  Future<Map<String, dynamic>> absen({
    required String aksi,
    required String id,
    required String jadwalId,
    String? waktuPerangkat,
    bool modeRegu = false,
  });

  /// `GET /tugas/{id}/rekap` → `{tugas, rekap}`.
  Future<Map<String, dynamic>> rekapTugas(String tugasId);

  /// `POST /tugas/{id}/serahkan` → `{tugas, rekap}`.
  Future<Map<String, dynamic>> serahkanTugas(
    String tugasId, {
    required int uangDiserahkan,
    required int jumlahPencatatan,
    String? catatan,
  });

  /// `GET /tugas/{id}/regu` → ringkasan regu (K-36): `{regu, ringkasan, anggota, rumah, setoran,
  /// waktu_server, tugas_saya_id}`. Hanya tugas milik sendiri (selain itu 404).
  Future<Map<String, dynamic>> regu(String tugasId);

  /// `POST /tugas/{id}/regu/serahkan` (desain 2026-12-08) → ringkasan regu terbaru.
  /// Penyerahan bersama: semua tugas anggota menjadi diserahkan sekaligus.
  Future<Map<String, dynamic>> serahkanRegu(String tugasId);

  /// `POST /tugas/{id}/regu/foto` (multipart) — foto dokumentasi regu pada catatan serahan.
  Future<void> unggahFotoRegu(String tugasId, String pathBerkas);

  /// `GET /tugas/{id}/regu/foto` → byte foto dokumentasi regu terbaru.
  Future<List<int>> ambilFotoRegu(String tugasId);

  /// `POST /notifikasi/token` — daftarkan/perbarui token FCM perangkat ini agar Admin
  /// dapat mengirim notifikasi tugas (Android). Dipanggil setelah login dan setiap
  /// token berubah.
  Future<void> daftarkanTokenNotifikasi(String token);

  /// `DELETE /notifikasi/token` — cabut token FCM perangkat ini (mis. saat keluar).
  Future<void> cabutTokenNotifikasi();

  /// `GET /rekap-saya?dari=&sampai=` → rekap absensi & tunggakan denda milik sendiri (K-39):
  /// `{dari, sampai, kehadiran, denda, riwayat[], waktu_server}`.
  Future<Map<String, dynamic>> rekapSaya({String? dari, String? sampai});

  /// `GET /zona-saya` (desain 2026-12-08) → posisi bulanan RESMI (hanya terverifikasi)
  /// semua rumah di zona regu sendiri: `{zona, tahun, bulan, target, data_resmi_sampai,
  /// ringkasan, rumah[]}`.
  Future<Map<String, dynamic>> zonaSaya();

  /// `GET /zona-saya/rumah/{id}` → rincian posisi satu rumah zona sendiri + riwayat
  /// pembayaran per minggu bulan berjalan (hanya terverifikasi). Rumah zona lain → 404.
  Future<Map<String, dynamic>> zonaSayaRumah(String rumahId);
}

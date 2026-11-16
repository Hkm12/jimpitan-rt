/// Galat dari lapisan jaringan, dipetakan dari format error API (docs/05-api-konvensi.md §3).
sealed class GalatApi implements Exception {
  const GalatApi();

  String get pesan;

  @override
  String toString() => pesan;
}

/// Tidak ada respons dari server: offline, DNS gagal, timeout, koneksi terputus.
/// Data yang sedang dikirim harus tetap di outbox.
class GalatJaringan extends GalatApi {
  const GalatJaringan([this.pesan = 'Tidak dapat terhubung ke server. Periksa koneksi internet.']);

  @override
  final String pesan;
}

/// Server menjawab dengan status galat beserta `error.kode`/`error.pesan`.
class GalatServer extends GalatApi {
  const GalatServer({
    required this.status,
    required this.kode,
    required this.pesan,
    this.detail,
  });

  final int status;
  final String kode;
  @override
  final String pesan;
  final Map<String, dynamic>? detail;

  /// Sesi tidak berlaku lagi (token habis/dicabut) — kembali ke login tanpa menghapus outbox.
  bool get sesiBerakhir => status == 401 && kode != 'LOGIN_GAGAL';

  /// Akun harus ganti password dulu atau sudah dinonaktifkan.
  bool get perluTindakanAkun => status == 403 && (kode == 'WAJIB_GANTI_PASSWORD' || kode == 'AKUN_NONAKTIF');

  /// Galat sementara di sisi server (5xx, termasuk 503 JAM_SERVER_BELUM_SINKRON).
  bool get sementara => status >= 500 || status == 429;

  /// Pesan validasi pertama per field (untuk 422).
  String? galatField(String field) {
    final daftar = detail?[field];
    if (daftar is List && daftar.isNotEmpty) return daftar.first.toString();
    return null;
  }
}

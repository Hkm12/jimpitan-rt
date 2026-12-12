import 'dart:async';

import '../../../core/network/jimpitan_api.dart';
import '../domain/pesan_notifikasi.dart';

/// Layanan notifikasi push (FCM, khusus Android).
///
/// Implementasi harus defensif: bila Firebase belum dikonfigurasi di perangkat build ini
/// (google-services.json belum dipasang — lihat PANDUAN-NOTIFIKASI.md), [inisialisasi]
/// mengembalikan false dan seluruh fitur notifikasi mati tanpa mengganggu aplikasi.
abstract interface class LayananNotifikasi {
  /// Siapkan Firebase, kanal notifikasi, dan penangan pesan. False = notifikasi nonaktif.
  Future<bool> inisialisasi();

  /// Minta izin notifikasi (Android 13+). Aman dipanggil walau sudah pernah diminta.
  Future<void> mintaIzin();

  /// Token FCM perangkat saat ini (null bila belum tersedia/nonaktif).
  Future<String?> tokenSaatIni();

  /// Token baru setiap FCM memperbarui token perangkat.
  Stream<String> get tokenBerubah;

  /// Notifikasi yang diketuk petugas (dari latar/tertutup maupun notifikasi lokal depan).
  Stream<PesanNotifikasi> get pesanDiketuk;

  /// Notifikasi yang tiba saat aplikasi di latar depan (sudah ditampilkan sebagai
  /// notifikasi lokal oleh implementasi; stream ini untuk kebutuhan tampilan tambahan).
  Stream<PesanNotifikasi> get pesanDiDepan;
}

/// Menghubungkan [LayananNotifikasi] ke backend: daftarkan token perangkat setelah login
/// dan setiap token berubah, agar Admin bisa mengirim notifikasi tugas ke perangkat ini.
class PendaftarTokenNotifikasi {
  PendaftarTokenNotifikasi(this._layanan, this._api);

  final LayananNotifikasi _layanan;
  final JimpitanApi _api;
  StreamSubscription<String>? _langganan;

  /// Inisialisasi layanan, minta izin, daftarkan token awal, dan langgani perubahan token.
  /// Mengembalikan false (tanpa melempar) bila notifikasi nonaktif di build ini.
  Future<bool> mulai() async {
    try {
      if (!await _layanan.inisialisasi()) return false;
      await _layanan.mintaIzin();
      final token = await _layanan.tokenSaatIni();
      if (token != null) await _daftar(token);
      _langganan = _layanan.tokenBerubah.listen((t) => unawaited(_daftar(t)));
      return true;
    } on Object catch (_) {
      // Notifikasi tidak boleh menggagalkan pemakaian aplikasi.
      return false;
    }
  }

  Future<void> _daftar(String token) async {
    try {
      await _api.daftarkanTokenNotifikasi(token);
    } on Object catch (_) {
      // Gagal daftar (offline/server) tidak fatal: token didaftarkan lagi pada
      // perubahan token berikutnya atau saat aplikasi dibuka lagi.
    }
  }

  Future<void> berhenti() async {
    await _langganan?.cancel();
    _langganan = null;
  }
}

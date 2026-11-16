import 'package:flutter/foundation.dart';

/// Konfigurasi aplikasi yang ditentukan saat build.
///
/// Base URL API diatur lewat `--dart-define=API_BASE_URL=https://domain/api/v1`.
/// Default menunjuk ke backend lokal dari emulator Android (10.0.2.2 = localhost komputer).
abstract final class Konfigurasi {
  static const String apiBaseUrl = String.fromEnvironment('API_BASE_URL', defaultValue: 'http://10.0.2.2:8000/api/v1');

  /// Prefix isi QR rumah (A-50). Nilai dari server (`pengaturan.prefix_qr`) diutamakan bila ada.
  static const String prefixQrBawaan = 'JRT1:';

  /// Selang sinkron otomatis saat aplikasi terbuka.
  static const Duration selangSinkronLatarDepan = Duration(minutes: 5);

  /// Selang sinkron periodik di latar belakang (minimum WorkManager = 15 menit).
  static const Duration selangSinkronLatarBelakang = Duration(minutes: 15);

  /// Jeda (debounce) push segera setelah pencatatan disimpan/diubah (A-108).
  static const Duration jedaPushSegera = Duration(milliseconds: 1500);

  /// Selang pembaruan otomatis layar regu selama terbuka di depan (A-108).
  static const Duration selangPollingRegu = Duration(seconds: 15);

  /// Selang minimum pembaruan otomatis rekap absensi & denda setelah sinkron (K-39).
  static const Duration selangRekapSaya = Duration(minutes: 10);

  /// Batas waktu request HTTP.
  static const Duration batasWaktuKoneksi = Duration(seconds: 15);
  static const Duration batasWaktuRespons = Duration(seconds: 45);

  /// Maksimal item per batch push (lihat SinkronisasiController::MAKS_ITEM_PUSH).
  static const int maksItemPush = 200;

  /// Build rilis wajib memakai HTTPS (docs/04-keamanan-risiko.md §3.7).
  static String? periksaKeamanan({bool rilis = kReleaseMode, String url = apiBaseUrl}) {
    if (rilis && !url.startsWith('https://')) {
      return 'Build rilis wajib memakai HTTPS. API_BASE_URL saat ini: $url';
    }
    return null;
  }
}

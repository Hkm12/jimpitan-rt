import 'dart:async';

import '../config/konfigurasi.dart';

/// Push segera setelah pencatatan disimpan/diubah (A-108) agar anggota regu dan Admin cepat
/// melihat data terbaru.
///
/// - **Debounce**: beberapa simpan berturut-turut dalam [jeda] hanya memicu satu sinkron.
/// - **Tidak dobel**: bila sinkron lain sedang berjalan, pemicu menunggu putaran itu selesai
///   lalu menjalankan satu putaran baru (putaran yang sedang berjalan mungkin sudah mengambil
///   batch outbox sebelum data baru masuk). Pemicu yang datang selama menunggu digabung.
/// - Offline tidak perlu dicek di sini: galat jaringan ditangani mesin sinkron (data tetap di
///   outbox dan dikirim oleh pemicu lain saat jaringan kembali).
class PemicuPushSegera {
  PemicuPushSegera({
    required this._jalankan,
    required this._putaranBerjalan,
    this.jeda = Konfigurasi.jedaPushSegera,
  });

  final Future<void> Function() _jalankan;
  final Future<Object?>? Function() _putaranBerjalan;
  final Duration jeda;

  Timer? _timer;
  bool _menunggu = false;
  bool _ditutup = false;

  /// Sedang menunggu jeda debounce.
  bool get terjadwal => _timer?.isActive ?? false;

  void picu() {
    if (_ditutup) return;
    _timer?.cancel();
    _timer = Timer(jeda, () => unawaited(_eksekusi()));
  }

  Future<void> _eksekusi() async {
    if (_menunggu || _ditutup) return; // sudah ada yang menunggu giliran → digabung
    _menunggu = true;
    try {
      final aktif = _putaranBerjalan();
      if (aktif != null) {
        try {
          await aktif;
        } on Object catch (_) {}
      }
    } finally {
      _menunggu = false;
    }
    if (_ditutup) return;
    try {
      await _jalankan();
    } on Object catch (_) {
      // Galat sudah tercermin di status sinkron; data tetap di outbox.
    }
  }

  void tutup() {
    _ditutup = true;
    _timer?.cancel();
  }
}

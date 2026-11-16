import 'dart:async';

import '../../../core/config/konfigurasi.dart';

/// Pembaruan berkala layar regu (A-108): memuat ulang tiap [selang] **hanya selama layar
/// terbuka dan aplikasi di depan**. Layar memanggil [jeda] saat aplikasi ke latar dan
/// [tutup] saat layar ditutup.
///
/// Pemuatan tidak pernah bertumpuk: bila pemuatan sebelumnya belum selesai, tik berikutnya
/// dilewati.
class PengendaliPolling {
  PengendaliPolling({required this._muat, this.selang = Konfigurasi.selangPollingRegu});

  final Future<void> Function() _muat;
  final Duration selang;

  Timer? _timer;
  Future<void>? _sedangMuat;
  bool _ditutup = false;

  bool get aktif => _timer?.isActive ?? false;
  bool get sedangMuat => _sedangMuat != null;

  /// Mulai (atau lanjut setelah [jeda]): langsung memuat lalu berkala.
  void mulai() {
    if (_ditutup || aktif) return;
    unawaited(segarkan());
    _jadwalkan();
  }

  /// Berhenti sementara (aplikasi ke latar belakang).
  void jeda() {
    _timer?.cancel();
    _timer = null;
  }

  /// Muat sekarang (tombol segarkan). Hitungan selang diulang dari awal bila sedang aktif.
  Future<void> segarkan() {
    if (_ditutup) return Future.value();
    if (aktif) _jadwalkan();
    return _sedangMuat ??= _jalankan().whenComplete(() => _sedangMuat = null);
  }

  Future<void> _jalankan() async {
    try {
      await _muat();
    } on Object catch (_) {
      // Galat ditampilkan oleh pemanggil lewat state-nya sendiri.
    }
  }

  void _jadwalkan() {
    _timer?.cancel();
    _timer = Timer.periodic(selang, (_) {
      if (_sedangMuat == null) unawaited(segarkan());
    });
  }

  void tutup() {
    _ditutup = true;
    jeda();
  }
}

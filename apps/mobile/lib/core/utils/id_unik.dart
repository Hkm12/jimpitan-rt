import 'package:uuid/uuid.dart';

/// Pembuat UUID untuk ID yang dibuat di perangkat (A-03). Dapat diganti saat pengujian.
abstract interface class PembuatId {
  String baru();
}

class PembuatIdUuid implements PembuatId {
  const PembuatIdUuid();
  static const Uuid _uuid = Uuid();

  /// UUID v7 (berurutan waktu) — tetap UUID valid untuk validasi `uuid` Laravel.
  @override
  String baru() => _uuid.v7();
}

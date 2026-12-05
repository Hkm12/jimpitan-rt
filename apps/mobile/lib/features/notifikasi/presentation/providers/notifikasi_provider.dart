import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/layanan_notifikasi.dart';
import '../../data/layanan_notifikasi_fcm.dart';

/// Layanan notifikasi push aktif (FCM). Bila Firebase belum dikonfigurasi pada build,
/// layanan menonaktifkan dirinya sendiri saat inisialisasi (lihat PANDUAN-NOTIFIKASI.md).
final layananNotifikasiProvider = Provider<LayananNotifikasi>((ref) => LayananNotifikasiFcm());

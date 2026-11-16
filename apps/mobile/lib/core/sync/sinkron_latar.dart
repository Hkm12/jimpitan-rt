import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:workmanager/workmanager.dart';

import '../config/konfigurasi.dart';
import '../database/pembuka_database.dart';
import '../network/dio_jimpitan_api.dart';
import '../security/kredensial.dart';
import '../security/penyimpanan_aman.dart';
import 'mesin_sinkron.dart';

/// Penjadwal sinkron periodik di latar belakang (AP-09).
abstract interface class PenjadwalSinkronLatar {
  Future<void> mulai();
  Future<void> hentikan();
}

/// Tidak melakukan apa pun (platform non-Android / pengujian).
class PenjadwalSinkronNonaktif implements PenjadwalSinkronLatar {
  const PenjadwalSinkronNonaktif();

  @override
  Future<void> mulai() async {}

  @override
  Future<void> hentikan() async {}
}

const String _namaTugasSinkron = 'jimpitan.sinkron-periodik';

/// Implementasi WorkManager Android: tugas periodik 15 menit, hanya saat ada jaringan.
///
/// CATATAN: belum diverifikasi di perangkat (Android SDK tidak tersedia saat pengembangan).
/// Lihat README bagian "Sisa pekerjaan".
class PenjadwalSinkronWorkmanager implements PenjadwalSinkronLatar {
  const PenjadwalSinkronWorkmanager();

  @override
  Future<void> mulai() async {
    if (defaultTargetPlatform != TargetPlatform.android) return;
    await Workmanager().initialize(sinkronLatarDispatcher);
    await Workmanager().registerPeriodicTask(
      _namaTugasSinkron,
      _namaTugasSinkron,
      frequency: Konfigurasi.selangSinkronLatarBelakang,
      constraints: Constraints(networkType: NetworkType.connected),
      existingWorkPolicy: ExistingPeriodicWorkPolicy.update,
      backoffPolicy: BackoffPolicy.exponential,
    );
  }

  @override
  Future<void> hentikan() async {
    if (defaultTargetPlatform != TargetPlatform.android) return;
    await Workmanager().cancelByUniqueName(_namaTugasSinkron);
  }
}

/// Titik masuk isolate latar belakang WorkManager.
@pragma('vm:entry-point')
void sinkronLatarDispatcher() {
  Workmanager().executeTask((tugas, data) async {
    WidgetsFlutterBinding.ensureInitialized();
    final aman = PenyimpananAmanPerangkat();
    final kredensial = PenyimpanKredensial(aman);
    if (await kredensial.token() == null) return true; // belum/tidak login: tidak ada yang dikirim
    final db = await bukaDatabaseTerenkripsi(await ambilAtauBuatKunciDatabase(aman));
    try {
      // 401 di latar: token dihapus; aplikasi akan meminta login saat dibuka (outbox tetap).
      final api = DioJimpitanApi(
        kredensial: kredensial,
        saatGalatSesi: (g) {
          if (g.sesiBerakhir) kredensial.hapusToken();
        },
      );
      final hasil = await MesinSinkron(api: api, db: db).sinkron();
      // false → WorkManager mencoba ulang dengan backoff bila offline.
      return !hasil.offline;
    } finally {
      await db.close();
    }
  });
}

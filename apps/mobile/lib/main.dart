import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/date_symbol_data_local.dart';

import 'app/aplikasi.dart';
import 'core/config/konfigurasi.dart';
import 'core/database/pembuka_database.dart';
import 'core/providers.dart';
import 'core/security/penyimpanan_aman.dart';
import 'core/sync/sinkron_latar.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await initializeDateFormatting('id_ID');

  final galatKonfigurasi = Konfigurasi.periksaKeamanan();
  if (galatKonfigurasi != null) {
    runApp(_LayarGalat(galatKonfigurasi));
    return;
  }

  final aman = PenyimpananAmanPerangkat();
  final db = await bukaDatabaseTerenkripsi(await ambilAtauBuatKunciDatabase(aman));

  // Sinkron periodik di latar belakang (WorkManager). Gagal mendaftar tidak menghentikan aplikasi.
  unawaited(const PenjadwalSinkronWorkmanager().mulai().catchError((Object _) {}));

  runApp(
    ProviderScope(
      overrides: [penyimpananAmanProvider.overrideWithValue(aman), databaseProvider.overrideWithValue(db)],
      child: const AplikasiPetugas(),
    ),
  );
}

class _LayarGalat extends StatelessWidget {
  const _LayarGalat(this.pesan);
  final String pesan;

  @override
  Widget build(BuildContext context) => MaterialApp(
    home: Scaffold(
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Text(pesan, textAlign: TextAlign.center),
        ),
      ),
    ),
  );
}

import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'database/app_database.dart';
import 'network/dio_jimpitan_api.dart';
import 'network/galat_api.dart';
import 'network/jimpitan_api.dart';
import 'security/kredensial.dart';
import 'security/penyimpanan_aman.dart';
import 'sync/mesin_sinkron.dart';
import 'sync/meta_sync_repository.dart';
import 'sync/outbox_repository.dart';
import 'utils/id_unik.dart';
import 'utils/waktu.dart';

/// Provider inti. [databaseProvider] wajib di-override di `main.dart` (database dibuka async)
/// atau di pengujian (`NativeDatabase.memory()`).
final databaseProvider = Provider<AppDatabase>(
  (ref) => throw UnimplementedError('databaseProvider harus di-override saat aplikasi dimulai.'),
);

final penyimpananAmanProvider = Provider<PenyimpananAman>((ref) => PenyimpananAmanPerangkat());

final kredensialProvider = Provider<PenyimpanKredensial>(
  (ref) => PenyimpanKredensial(ref.watch(penyimpananAmanProvider)),
);

final jamProvider = Provider<Jam>((ref) => const JamSistem());

final pembuatIdProvider = Provider<PembuatId>((ref) => const PembuatIdUuid());

/// Peristiwa galat sesi dari lapisan jaringan (401 / wajib ganti password / akun nonaktif).
/// Didengarkan oleh pengendali sesi di fitur auth tanpa membuat core bergantung ke fitur.
final peristiwaSesiProvider = Provider<StreamController<GalatServer>>((ref) {
  final c = StreamController<GalatServer>.broadcast();
  ref.onDispose(c.close);
  return c;
});

final apiProvider = Provider<JimpitanApi>((ref) {
  final peristiwa = ref.watch(peristiwaSesiProvider);
  return DioJimpitanApi(
    kredensial: ref.watch(kredensialProvider),
    saatGalatSesi: (g) {
      if (!peristiwa.isClosed) peristiwa.add(g);
    },
  );
});

final mesinSinkronProvider = Provider<MesinSinkron>(
  (ref) => MesinSinkron(
    api: ref.watch(apiProvider),
    db: ref.watch(databaseProvider),
    jam: ref.watch(jamProvider),
    pembuatId: ref.watch(pembuatIdProvider),
  ),
);

final outboxRepositoryProvider = Provider<OutboxRepository>((ref) => OutboxRepository(ref.watch(databaseProvider)));

final metaSyncRepositoryProvider = Provider<MetaSyncRepository>(
  (ref) => MetaSyncRepository(ref.watch(databaseProvider)),
);

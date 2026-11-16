import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/providers.dart';
import '../../../../core/sync/pemroses_hasil_push.dart';
import '../../data/absensi_repository.dart';
import '../../data/jadwal_repository.dart';

final jadwalRepositoryProvider = Provider<JadwalRepository>(
  (ref) => JadwalRepository(ref.watch(databaseProvider), ref.watch(jamProvider)),
);

final absensiRepositoryProvider = Provider<AbsensiRepository>((ref) {
  final mesin = ref.watch(mesinSinkronProvider);
  return AbsensiRepository(
    db: ref.watch(databaseProvider),
    api: ref.watch(apiProvider),
    jam: ref.watch(jamProvider),
    pembuatId: ref.watch(pembuatIdProvider),
    kirimOutboxDulu: () => mesin.kirimOutbox(RingkasanPush(), abaikanBackoff: true),
  );
});

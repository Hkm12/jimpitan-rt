import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/database/app_database.dart';
import '../../../../core/providers.dart';
import '../../../absensi/presentation/providers/absensi_provider.dart';
import '../../data/rumah_repository.dart';
import '../../domain/rumah_dengan_status.dart';

final rumahRepositoryProvider = Provider<RumahRepository>((ref) => RumahRepository(ref.watch(databaseProvider)));

final periodeBerjalanProvider = StreamProvider<PeriodeLokalData?>((ref) {
  final jadwal = ref.watch(jadwalRepositoryProvider);
  return jadwal.pantau(() => jadwal.periodeBerjalan());
});

final daftarRumahProvider = StreamProvider<List<RumahDenganStatus>>((ref) async* {
  final periode = await ref.watch(periodeBerjalanProvider.future);
  yield* ref.watch(rumahRepositoryProvider).pantauDaftar(periode?.id);
});

final daftarZonaProvider = FutureProvider<List<ZonaLokalData>>((ref) {
  ref.watch(daftarRumahProvider);
  return ref.watch(rumahRepositoryProvider).semuaZona();
});

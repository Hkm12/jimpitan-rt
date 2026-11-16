import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/providers.dart';
import '../../../absensi/domain/konteks_tugas.dart';
import '../../../absensi/presentation/providers/absensi_provider.dart';
import '../../data/rekap_repository.dart';
import '../../domain/rekap_tugas.dart';

final rekapRepositoryProvider = Provider<RekapRepository>(
  (ref) => RekapRepository(
    db: ref.watch(databaseProvider),
    api: ref.watch(apiProvider),
    jam: ref.watch(jamProvider),
    mesin: ref.watch(mesinSinkronProvider),
  ),
);

final daftarTugasProvider = StreamProvider<List<KonteksTugas>>((ref) {
  final jadwal = ref.watch(jadwalRepositoryProvider);
  return jadwal.pantau(jadwal.semuaTugas);
});

final rekapLokalProvider = StreamProvider.family<RekapTugas, String>(
  (ref, tugasId) => ref.watch(rekapRepositoryProvider).pantauRekap(tugasId),
);

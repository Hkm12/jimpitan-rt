import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/database/app_database.dart';
import '../../../absensi/presentation/providers/absensi_provider.dart';
import '../../../pencatatan/data/pencatatan_repository.dart';
import '../../../pencatatan/presentation/providers/pencatatan_provider.dart';

final daftarPeriodeProvider = StreamProvider<List<PeriodeLokalData>>((ref) {
  final jadwal = ref.watch(jadwalRepositoryProvider);
  return jadwal.pantau(jadwal.semuaPeriode);
});

final riwayatProvider = StreamProvider.family<List<PencatatanDenganRumah>, String>(
  (ref, periodeId) => ref.watch(pencatatanRepositoryProvider).pantauRiwayat(periodeId),
);

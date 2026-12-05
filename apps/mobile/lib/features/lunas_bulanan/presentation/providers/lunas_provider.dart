import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/providers.dart';
import '../../data/lunas_repository.dart';
import '../../domain/status_lunas.dart';

final lunasRepositoryProvider = Provider<LunasRepository>((ref) => LunasRepository(ref.watch(databaseProvider)));

/// Status lunas bulanan satu rumah (null = belum ada data dari server).
final statusLunasRumahProvider = StreamProvider.family<StatusLunasRumah?, String>(
  (ref, rumahId) => ref.watch(lunasRepositoryProvider).pantauUntukRumah(rumahId),
);

/// Peta status lunas semua rumah bulan berjalan (penanda di daftar rumah).
final petaLunasProvider = StreamProvider<Map<String, StatusLunasRumah>>(
  (ref) => ref.watch(lunasRepositoryProvider).pantauSemua(),
);

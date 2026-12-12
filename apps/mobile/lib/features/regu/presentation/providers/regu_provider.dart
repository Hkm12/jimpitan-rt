import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/network/galat_api.dart';
import '../../../../core/providers.dart';
import '../../data/regu_repository.dart';
import '../../domain/pantauan_regu.dart';

final reguRepositoryProvider = Provider<ReguRepository>(
  (ref) => ReguRepository(db: ref.watch(databaseProvider), api: ref.watch(apiProvider), jam: ref.watch(jamProvider)),
);

/// Pencatatan lokal milik sendiri untuk satu tugas (+ rumahnya), dipantau agar total sendiri
/// di layar regu langsung berubah setelah mencatat — walau belum terkirim.
final dataLokalReguProvider = StreamProvider.autoDispose.family<DataLokalRegu, String>(
  (ref, tugasId) => ref.watch(reguRepositoryProvider).pantauDataLokal(tugasId),
);

/// Daftar malam pantauan ketua zona; null bila gagal/404 (seksi disembunyikan diam-diam).
final pantauanReguProvider = FutureProvider.autoDispose<PantauanReguData?>((ref) async {
  try {
    return await ref.watch(reguRepositoryProvider).muatPantauan();
  } on GalatApi {
    return null;
  }
});

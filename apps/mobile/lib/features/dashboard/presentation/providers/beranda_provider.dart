import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/providers.dart';
import '../../data/beranda_repository.dart';
import '../../domain/ringkasan_beranda.dart';

final berandaRepositoryProvider = Provider<BerandaRepository>(
  (ref) =>
      BerandaRepository(ref.watch(databaseProvider), ref.watch(jamProvider), kredensial: ref.watch(kredensialProvider)),
);

final berandaProvider = StreamProvider<RingkasanBeranda>((ref) => ref.watch(berandaRepositoryProvider).pantau());

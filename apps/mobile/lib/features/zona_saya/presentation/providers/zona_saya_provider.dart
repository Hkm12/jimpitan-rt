import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/providers.dart';
import '../../data/zona_saya_repository.dart';
import '../../domain/zona_saya.dart';

final zonaSayaRepositoryProvider = Provider<ZonaSayaRepository>(
  (ref) => ZonaSayaRepository(api: ref.watch(apiProvider)),
);

/// Dimuat saat tampilan Zona Saya dibuka; tarik-untuk-segarkan memuat ulang.
final zonaSayaProvider = FutureProvider.autoDispose<ZonaSayaData>(
  (ref) => ref.watch(zonaSayaRepositoryProvider).muat(),
);

final detailRumahZonaProvider = FutureProvider.autoDispose.family<DetailRumahZona, String>(
  (ref, rumahId) => ref.watch(zonaSayaRepositoryProvider).rincian(rumahId),
);

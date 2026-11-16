import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/providers.dart';
import '../../data/rekap_saya_repository.dart';

final rekapSayaRepositoryProvider = Provider<RekapSayaRepository>(
  (ref) => RekapSayaRepository(
    api: ref.watch(apiProvider),
    meta: ref.watch(metaSyncRepositoryProvider),
    jam: ref.watch(jamProvider),
  ),
);

/// Rekap terakhir yang tersimpan (untuk peringatan tunggakan denda di beranda).
final rekapSayaCacheProvider = StreamProvider<HasilRekapSaya?>(
  (ref) => ref.watch(rekapSayaRepositoryProvider).pantauCache(),
);

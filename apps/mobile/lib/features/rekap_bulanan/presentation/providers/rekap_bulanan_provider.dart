import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/providers.dart';
import '../../../zona_saya/domain/zona_saya.dart';
import '../../data/rekap_bulanan_repository.dart';
import '../../domain/rekap_bulanan.dart';

final rekapBulananRepositoryProvider = Provider<RekapBulananRepository>(
  (ref) => RekapBulananRepository(api: ref.watch(apiProvider)),
);

/// Kunci bulan untuk provider rekap bulanan.
typedef KunciBulan = ({int tahun, int bulan});

final rekapBulananProvider = FutureProvider.autoDispose.family<RekapBulananData, KunciBulan>(
  (ref, kunci) => ref.watch(rekapBulananRepositoryProvider).muat(tahun: kunci.tahun, bulan: kunci.bulan),
);

final detailRumahRekapProvider = FutureProvider.autoDispose
    .family<DetailRumahZona, ({String rumahId, int tahun, int bulan})>(
      (ref, kunci) =>
          ref.watch(rekapBulananRepositoryProvider).rincian(kunci.rumahId, tahun: kunci.tahun, bulan: kunci.bulan),
    );

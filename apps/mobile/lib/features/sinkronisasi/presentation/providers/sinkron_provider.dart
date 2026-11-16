import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/database/app_database.dart';
import '../../../../core/providers.dart';
import '../../../../core/sync/mesin_sinkron.dart';
import '../../../../core/sync/pemicu_push_segera.dart';
import '../../../auth/domain/sesi.dart';
import '../../../auth/presentation/providers/sesi_provider.dart';

class StatusSinkron {
  const StatusSinkron({this.berjalan = false, this.terakhir});

  final bool berjalan;
  final HasilSinkron? terakhir;
}

final sinkronProvider = NotifierProvider<SinkronController, StatusSinkron>(SinkronController.new);

/// Menjalankan [MesinSinkron] dan menyimpan status untuk UI.
class SinkronController extends Notifier<StatusSinkron> {
  @override
  StatusSinkron build() => const StatusSinkron();

  Future<HasilSinkron?> sinkronkan({bool manual = false}) async {
    if (ref.read(sesiProvider) is! SesiAktif) return null;
    state = StatusSinkron(berjalan: true, terakhir: state.terakhir);
    try {
      final hasil = await ref.read(mesinSinkronProvider).sinkron(manual: manual);
      state = StatusSinkron(terakhir: hasil);
      return hasil;
    } catch (_) {
      state = StatusSinkron(terakhir: state.terakhir);
      rethrow;
    }
  }
}

final jumlahOutboxProvider = StreamProvider<int>((ref) => ref.watch(outboxRepositoryProvider).pantauJumlah());

final daftarOutboxProvider = StreamProvider<List<OutboxData>>(
  (ref) => ref.watch(outboxRepositoryProvider).pantauSemua(),
);

final terakhirSyncProvider = StreamProvider<DateTime?>(
  (ref) => ref.watch(metaSyncRepositoryProvider).pantauTerakhirSync(),
);

/// Push segera (debounce) setelah pencatatan disimpan/diubah (A-108).
final pemicuPushSegeraProvider = Provider<PemicuPushSegera>((ref) {
  final pemicu = PemicuPushSegera(
    jalankan: () => ref.read(sinkronProvider.notifier).sinkronkan(),
    putaranBerjalan: () => ref.read(mesinSinkronProvider).putaranBerjalan,
  );
  ref.onDispose(pemicu.tutup);
  return pemicu;
});

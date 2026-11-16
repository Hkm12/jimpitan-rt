import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/config/konfigurasi.dart';

import '../../../../core/database/app_database.dart';
import '../../../../core/providers.dart';
import '../../../../core/sync/mesin_sinkron.dart';
import '../../../../core/sync/pemicu_push_segera.dart';
import '../../../auth/domain/sesi.dart';
import '../../../auth/presentation/providers/sesi_provider.dart';
import '../../../rekap_saya/presentation/providers/rekap_saya_provider.dart';

class StatusSinkron {
  const StatusSinkron({this.berjalan = false, this.terakhir});

  final bool berjalan;
  final HasilSinkron? terakhir;
}

final sinkronProvider = NotifierProvider<SinkronController, StatusSinkron>(SinkronController.new);

/// Menjalankan [MesinSinkron] dan menyimpan status untuk UI.
class SinkronController extends Notifier<StatusSinkron> {
  DateTime? _rekapSayaTerakhir;

  @override
  StatusSinkron build() => const StatusSinkron();

  /// Memperbarui cache rekap-saya (tunggakan denda di beranda, K-39) setelah sinkron berhasil,
  /// paling sering tiap [Konfigurasi.selangRekapSaya] kecuali sinkron manual.
  Future<void> _segarkanRekapSaya(bool manual) async {
    final sekarang = ref.read(jamProvider).sekarang();
    final terakhir = _rekapSayaTerakhir;
    if (!manual && terakhir != null && sekarang.difference(terakhir) < Konfigurasi.selangRekapSaya) return;
    _rekapSayaTerakhir = sekarang;
    try {
      await ref.read(rekapSayaRepositoryProvider).muat();
    } on Object catch (_) {
      // Tidak kritis: beranda tetap memakai cache terakhir.
    }
  }

  Future<HasilSinkron?> sinkronkan({bool manual = false}) async {
    if (ref.read(sesiProvider) is! SesiAktif) return null;
    state = StatusSinkron(berjalan: true, terakhir: state.terakhir);
    try {
      final hasil = await ref.read(mesinSinkronProvider).sinkron(manual: manual);
      state = StatusSinkron(terakhir: hasil);
      if (hasil.berhasil) unawaited(_segarkanRekapSaya(manual));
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

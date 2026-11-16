import 'dart:async';

import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/config/konfigurasi.dart';
import '../providers/sinkron_provider.dart';

/// Perubahan konektivitas (true = ada jaringan). Hanya pemicu, bukan jaminan server terjangkau.
final perubahanKonektivitasProvider = Provider<Stream<bool>>(
  (ref) => Connectivity().onConnectivityChanged.map((r) => r.any((x) => x != ConnectivityResult.none)),
);

/// Memicu sinkron otomatis: saat halaman utama dibuka, saat aplikasi kembali ke depan,
/// saat jaringan tersedia lagi, dan periodik selama aplikasi terbuka (AP-09).
class PemicuSinkronOtomatis extends ConsumerStatefulWidget {
  const PemicuSinkronOtomatis({super.key, required this.child});

  final Widget child;

  @override
  ConsumerState<PemicuSinkronOtomatis> createState() => _PemicuSinkronOtomatisState();
}

class _PemicuSinkronOtomatisState extends ConsumerState<PemicuSinkronOtomatis> {
  late final AppLifecycleListener _siklus;
  StreamSubscription<bool>? _konektivitas;
  Timer? _berkala;

  @override
  void initState() {
    super.initState();
    _siklus = AppLifecycleListener(onResume: _sinkron);
    _konektivitas = ref.read(perubahanKonektivitasProvider).listen((online) {
      if (online) _sinkron();
    }, onError: (_) {});
    _berkala = Timer.periodic(Konfigurasi.selangSinkronLatarDepan, (_) => _sinkron());
    WidgetsBinding.instance.addPostFrameCallback((_) => _sinkron());
  }

  void _sinkron() {
    if (!mounted) return;
    unawaited(ref.read(sinkronProvider.notifier).sinkronkan().catchError((_) => null));
  }

  @override
  void dispose() {
    _siklus.dispose();
    unawaited(_konektivitas?.cancel());
    _berkala?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.child;
}

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/providers.dart';
import '../../../rekap_tugas/presentation/screens/rekap_tugas_screen.dart';
import '../../../sinkronisasi/presentation/providers/sinkron_provider.dart';
import '../../data/layanan_notifikasi.dart';
import '../../domain/pesan_notifikasi.dart';
import '../providers/notifikasi_provider.dart';

/// Membungkus halaman utama selama sesi aktif: menginisialisasi notifikasi push,
/// mendaftarkan token perangkat ke backend, dan menangani ketukan notifikasi
/// (sinkronkan data lalu buka rekap tugas terkait).
///
/// Semua kegagalan ditelan diam-diam — notifikasi adalah pelengkap; aplikasi harus
/// tetap berfungsi penuh tanpanya (mis. build tanpa google-services.json).
class PemicuNotifikasi extends ConsumerStatefulWidget {
  const PemicuNotifikasi({required this.kunciNavigator, required this.child, super.key});

  final GlobalKey<NavigatorState> kunciNavigator;
  final Widget child;

  @override
  ConsumerState<PemicuNotifikasi> createState() => _PemicuNotifikasiState();
}

class _PemicuNotifikasiState extends ConsumerState<PemicuNotifikasi> {
  PendaftarTokenNotifikasi? _pendaftar;
  StreamSubscription<PesanNotifikasi>? _langgananKetuk;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => unawaited(_mulai()));
  }

  Future<void> _mulai() async {
    final layanan = ref.read(layananNotifikasiProvider);
    _langgananKetuk = layanan.pesanDiketuk.listen(_dibuka);
    final pendaftar = PendaftarTokenNotifikasi(layanan, ref.read(apiProvider));
    _pendaftar = pendaftar;
    await pendaftar.mulai();
  }

  void _dibuka(PesanNotifikasi pesan) {
    // Segarkan data lebih dulu, lalu buka daftar tugas agar petugas melihat tugasnya
    // (termasuk yang baru dibuat/diubah Admin dan memicu notifikasi ini).
    unawaited(ref.read(sinkronProvider.notifier).sinkronkan());
    if (!pesan.bisaDibuka) return;
    widget.kunciNavigator.currentState?.push(
      MaterialPageRoute<void>(builder: (_) => const RekapTugasScreen()),
    );
  }

  @override
  void dispose() {
    unawaited(_langgananKetuk?.cancel() ?? Future<void>.value());
    final pendaftar = _pendaftar;
    if (pendaftar != null) unawaited(pendaftar.berhenti());
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.child;
}

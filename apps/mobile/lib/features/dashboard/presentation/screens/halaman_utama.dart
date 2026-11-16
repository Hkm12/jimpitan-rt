import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/providers.dart';
import '../../../../core/ui/komponen.dart';
import '../../../auth/domain/sesi.dart';
import '../../../auth/presentation/providers/sesi_provider.dart';
import '../../../auth/presentation/screens/ganti_password_screen.dart';
import '../../../rekap_saya/presentation/screens/rekap_saya_screen.dart';
import '../../../rekap_tugas/presentation/screens/rekap_tugas_screen.dart';
import '../../../riwayat/presentation/screens/riwayat_screen.dart';
import '../../../rumah/presentation/screens/daftar_rumah_screen.dart';
import '../../../sinkronisasi/presentation/screens/status_sinkron_screen.dart';
import '../../../sinkronisasi/presentation/widgets/indikator_sinkron.dart';
import 'beranda_screen.dart';

/// Kerangka halaman utama dengan navigasi bawah.
class HalamanUtama extends ConsumerStatefulWidget {
  const HalamanUtama({super.key});

  @override
  ConsumerState<HalamanUtama> createState() => _HalamanUtamaState();
}

class _HalamanUtamaState extends ConsumerState<HalamanUtama> {
  int _indeks = 0;

  static const _judul = ['Beranda', 'Daftar Rumah', 'Riwayat Pencatatan', 'Rekap Tugas'];

  Future<void> _menu(String pilihan) async {
    switch (pilihan) {
      case 'rekap_saya':
        await Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const RekapSayaScreen()));
      case 'sinkron':
        await Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const StatusSinkronScreen()));
      case 'password':
        await Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const GantiPasswordScreen()));
      case 'keluar':
        final jumlah = await ref.read(outboxRepositoryProvider).jumlah();
        if (!mounted) return;
        final ya = await konfirmasi(
          context,
          judul: 'Keluar dari aplikasi?',
          isi: jumlah > 0
              ? 'Masih ada $jumlah data yang BELUM TERKIRIM. Data tetap tersimpan di HP dan hanya dapat '
                    'dikirim setelah Anda login kembali dengan akun yang sama. Sebaiknya sinkron dulu saat online.'
              : 'Anda perlu login kembali untuk memakai aplikasi.',
          ya: 'Keluar',
          berbahaya: jumlah > 0,
        );
        if (ya) await ref.read(sesiProvider.notifier).logout();
    }
  }

  @override
  Widget build(BuildContext context) {
    final sesi = ref.watch(sesiProvider);
    final nama = sesi is SesiAktif ? sesi.profil.nama : '';
    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(_judul[_indeks]),
            if (nama.isNotEmpty) Text(nama, style: Theme.of(context).textTheme.bodySmall),
          ],
        ),
        actions: [
          const IkonSinkron(),
          PopupMenuButton<String>(
            onSelected: _menu,
            itemBuilder: (_) => const [
              PopupMenuItem(value: 'rekap_saya', child: Text('Rekap Saya (absensi & denda)')),
              PopupMenuItem(value: 'sinkron', child: Text('Status sinkronisasi')),
              PopupMenuItem(value: 'password', child: Text('Ganti password')),
              PopupMenuItem(value: 'keluar', child: Text('Keluar')),
            ],
          ),
        ],
      ),
      body: IndexedStack(
        index: _indeks,
        children: const [BerandaScreen(), DaftarRumahScreen(), RiwayatScreen(), RekapTugasScreen()],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _indeks,
        onDestinationSelected: (i) => setState(() => _indeks = i),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.home_outlined), selectedIcon: Icon(Icons.home), label: 'Beranda'),
          NavigationDestination(icon: Icon(Icons.house_outlined), selectedIcon: Icon(Icons.house), label: 'Rumah'),
          NavigationDestination(icon: Icon(Icons.history), label: 'Riwayat'),
          NavigationDestination(
            icon: Icon(Icons.summarize_outlined),
            selectedIcon: Icon(Icons.summarize),
            label: 'Rekap',
          ),
        ],
      ),
    );
  }
}

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/ui/komponen.dart';
import '../../../../core/utils/format.dart';
import '../../../auth/domain/sesi.dart';
import '../../../auth/presentation/providers/sesi_provider.dart';
import '../../../absensi/presentation/widgets/kartu_jadwal.dart';
import '../../../bantuan/presentation/screens/cara_pakai_screen.dart';
import '../../../rekap_saya/presentation/screens/rekap_saya_screen.dart';
import '../../../rekap_saya/presentation/widgets/peringatan_denda.dart';
import '../../../scan_qr/presentation/screens/scan_qr_screen.dart';
import '../../../sinkronisasi/presentation/widgets/indikator_sinkron.dart';
import '../../domain/ringkasan_beranda.dart';
import '../providers/beranda_provider.dart';

/// AP-02: beranda petugas — data dari SQLite lokal.
class BerandaScreen extends ConsumerWidget {
  const BerandaScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final beranda = ref.watch(berandaProvider);
    final sesi = ref.watch(sesiProvider);
    final ketuaZonaNama = switch (sesi) {
      SesiAktif(:final profil) || SesiWajibGantiPassword(:final profil) => profil.ketuaZonaNama,
      _ => null,
    };
    return switch (beranda) {
      AsyncData(:final value) => _Isi(value, ketuaZonaNama: ketuaZonaNama),
      AsyncError(:final error) => GalatMuat(error),
      _ => const Center(child: CircularProgressIndicator()),
    };
  }
}

class _Isi extends StatelessWidget {
  const _Isi(this.r, {this.ketuaZonaNama});
  final RingkasanBeranda r;

  /// Nama zona yang dipimpin petugas ini sebagai ketua zona; null bila bukan ketua.
  final String? ketuaZonaNama;

  @override
  Widget build(BuildContext context) {
    final teks = Theme.of(context).textTheme;
    final adaMasuk = r.jadwal.any((k) => k.bisaMencatat);
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text(Format.tanggal(r.hariIni), style: teks.titleLarge),
        if (ketuaZonaNama != null) ...[
          const SizedBox(height: 6),
          Align(
            alignment: Alignment.centerLeft,
            child: Lencana(
              'Ketua $ketuaZonaNama',
              warna: Theme.of(context).colorScheme.tertiary,
              ikon: Icons.star_outline,
            ),
          ),
        ],
        Text(
          r.periode == null
              ? 'Belum ada periode berjalan di HP. Lakukan sinkronisasi.'
              : 'Periode ${r.periode!.kode} (${Format.tanggalPendek(r.periode!.tanggalMulai)} – '
                    '${Format.tanggalPendek(r.periode!.tanggalSelesai)})'
                    '${r.periode!.status == 'dibuka' ? '' : ' · DITUTUP'}',
          style: teks.bodyLarge,
        ),
        const SizedBox(height: 16),
        const PeringatanDenda(),
        FilledButton.icon(
          style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(72)),
          onPressed: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const ScanQrScreen())),
          icon: const Icon(Icons.qr_code_scanner, size: 32),
          label: const Text('Scan QR Rumah', style: TextStyle(fontSize: 22)),
        ),
        if (!adaMasuk && r.jadwal.isNotEmpty) ...[
          const SizedBox(height: 8),
          const Spanduk('Lakukan absen masuk terlebih dahulu agar dapat mencatat jimpitan.'),
        ],
        const SizedBox(height: 16),
        Text('Jadwal tugas', style: teks.titleMedium),
        const SizedBox(height: 8),
        if (r.jadwal.isEmpty)
          const Spanduk('Tidak ada jadwal tugas hari ini.')
        else
          for (final k in r.jadwal) ...[KartuJadwal(k, hariIni: r.hariIni), const SizedBox(height: 12)],
        const SizedBox(height: 4),
        _KartuProgres(r),
        const SizedBox(height: 16),
        OutlinedButton.icon(
          onPressed: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const RekapSayaScreen())),
          icon: const Icon(Icons.fact_check_outlined),
          label: const Text('Rekap Saya (absensi & denda)'),
        ),
        const SizedBox(height: 8),
        OutlinedButton.icon(
          onPressed: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const CaraPakaiScreen())),
          icon: const Icon(Icons.help_outline),
          label: const Text('Cara Pakai Aplikasi'),
        ),
        const SizedBox(height: 16),
        const KartuSinkron(),
      ],
    );
  }
}

/// Progres periode berjalan dipecah per zona (Kunci Zona, 2026-12-09) — tanpa angka
/// total gabungan sebagai tajuk; zona petugas yang membuka diberi penanda "Zona Saya".
class _KartuProgres extends StatelessWidget {
  const _KartuProgres(this.r);
  final RingkasanBeranda r;

  @override
  Widget build(BuildContext context) {
    final teks = Theme.of(context).textTheme;
    final skema = Theme.of(context).colorScheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Progres per zona', style: teks.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
            const SizedBox(height: 4),
            if (r.progresPerZona.isEmpty)
              Text('Belum ada data rumah per zona di HP. Lakukan sinkronisasi.', style: teks.bodyLarge)
            else
              for (final z in r.progresPerZona) ...[
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: Text(z.nama, style: teks.titleMedium?.copyWith(fontWeight: FontWeight.w600)),
                    ),
                    if (z.zonaId == r.zonaSayaId)
                      Lencana('Zona Saya', warna: skema.primary, ikon: Icons.place_outlined),
                  ],
                ),
                const SizedBox(height: 4),
                Text('${z.tercatat} dari ${z.total} rumah tercatat', style: teks.bodyLarge),
                const SizedBox(height: 6),
                LinearProgressIndicator(value: z.rasio, minHeight: 10, borderRadius: BorderRadius.circular(6)),
              ],
            const SizedBox(height: 12),
            Text('Pencatatan saya: ${r.jumlahCatatanSaya} rumah', style: teks.bodyLarge),
            Text('Uang diterima saya: ${Format.rupiah(r.totalUangSaya)}', style: teks.titleLarge),
          ],
        ),
      ),
    );
  }
}

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/utils/format.dart';
import '../../../pencatatan/domain/aturan_pencatatan.dart';
import '../providers/rekap_provider.dart';

/// Bagian "Tugas saya" di kaki rekap gabungan (desain 2026-12-08): ringkasan pribadi
/// petugas yang membuka layar — isi bekas layar Rekap Tugas tersendiri (per status,
/// total tagihan & diterima) yang kini dilebur ke rekap regu. Dihitung dari data lokal
/// HP (termasuk yang belum terkirim) sehingga tetap tampil saat offline.
class BagianTugasSaya extends ConsumerWidget {
  const BagianTugasSaya({super.key, required this.tugasId});

  final String tugasId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final rekap = ref.watch(rekapLokalProvider(tugasId)).value;
    final teks = Theme.of(context).textTheme;
    Widget baris(String a, String b) => Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(
        children: [
          Expanded(child: Text(a, style: teks.bodyLarge)),
          Text(b, style: teks.bodyLarge?.copyWith(fontWeight: FontWeight.bold)),
        ],
      ),
    );
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Tugas saya', style: teks.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            if (rekap == null)
              const Text('Memuat rekap saya…')
            else ...[
              baris('Rumah tercatat (aktif)', '${rekap.jumlahRumah}'),
              for (final s in StatusPencatatan.values) baris('· ${s.label}', '${rekap.perStatus[s] ?? 0}'),
              baris('Input manual', '${rekap.jumlahInputManual}'),
              if (rekap.jumlahKonflik > 0) baris('Konflik (tidak dihitung)', '${rekap.jumlahKonflik}'),
              if (rekap.jumlahTertunda > 0) baris('Belum terkirim', '${rekap.jumlahTertunda}'),
              if (rekap.jumlahDitolak > 0) baris('Ditolak server', '${rekap.jumlahDitolak}'),
              const Divider(),
              baris('Total tagihan', Format.rupiah(rekap.totalTagihan)),
              baris('Total diterima', Format.rupiah(rekap.totalDiterima)),
            ],
          ],
        ),
      ),
    );
  }
}

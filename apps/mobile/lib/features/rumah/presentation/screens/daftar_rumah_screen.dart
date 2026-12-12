import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../rekap_bulanan/presentation/widgets/rekap_bulanan_view.dart';
import '../../../zona_saya/presentation/widgets/zona_saya_view.dart';

/// Tab Rumah punya dua tampilan —
/// "Rekap Bulanan" (Kunci Zona, 2026-12-09, menggantikan "Tugas malam ini"): tabel
/// posisi bulanan RESMI semua zona, hanya-lihat; jalur catat manual kini lewat form
/// kode rumah di layar Scan dan tetap terkunci zona.
/// "Zona Saya": semua rumah zona regu sendiri dengan posisi bulanan RESMI
/// (sudah diverifikasi) dari server — TIDAK berubah.
class DaftarRumahScreen extends ConsumerStatefulWidget {
  const DaftarRumahScreen({super.key});

  @override
  ConsumerState<DaftarRumahScreen> createState() => _DaftarRumahScreenState();
}

class _DaftarRumahScreenState extends ConsumerState<DaftarRumahScreen> {
  bool _zonaSaya = false;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
          child: SizedBox(
            width: double.infinity,
            child: SegmentedButton<bool>(
              segments: const [
                ButtonSegment(value: false, icon: Icon(Icons.table_chart_outlined), label: Text('Rekap Bulanan')),
                ButtonSegment(value: true, icon: Icon(Icons.map_outlined), label: Text('Zona Saya')),
              ],
              selected: {_zonaSaya},
              onSelectionChanged: (pilihan) => setState(() => _zonaSaya = pilihan.first),
            ),
          ),
        ),
        Expanded(child: _zonaSaya ? const ZonaSayaView() : const RekapBulananView()),
      ],
    );
  }
}

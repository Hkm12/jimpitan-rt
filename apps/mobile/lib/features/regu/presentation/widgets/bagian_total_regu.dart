import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/network/galat_api.dart';
import '../../../../core/ui/komponen.dart';
import '../../data/regu_repository.dart';
import '../providers/regu_provider.dart';
import '../screens/regu_screen.dart';
import 'komponen_regu.dart';

/// Bagian "Total Regu" di layar rekap/serahkan (K-36): total uang regu dan rincian per
/// anggota untuk ditunjukkan ke bendahara. Dimuat sekali saat dibuka (+ tombol segarkan);
/// offline memakai data terakhir dari cache.
class BagianTotalRegu extends ConsumerStatefulWidget {
  const BagianTotalRegu({super.key, required this.tugasId});

  final String tugasId;

  @override
  ConsumerState<BagianTotalRegu> createState() => _BagianTotalReguState();
}

class _BagianTotalReguState extends ConsumerState<BagianTotalRegu> {
  HasilRegu? _hasil;
  Object? _galat;
  bool _memuat = false;

  @override
  void initState() {
    super.initState();
    unawaited(_muat());
  }

  Future<void> _muat() async {
    setState(() => _memuat = true);
    try {
      final h = await ref.read(reguRepositoryProvider).muat(widget.tugasId);
      if (mounted) {
        setState(() {
          _hasil = h;
          _galat = null;
        });
      }
    } on Object catch (e) {
      if (mounted) setState(() => _galat = e);
    } finally {
      if (mounted) setState(() => _memuat = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final teks = Theme.of(context).textTheme;
    final lokal = ref.watch(dataLokalReguProvider(widget.tugasId)).value;
    final hasil = _hasil;
    final regu = hasil == null
        ? null
        : (lokal == null ? hasil.regu : hasil.regu.gabungLokal(lokal.pencatatanSaya, rumahLokal: lokal.rumah));

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Expanded(child: Text('Total Regu${regu == null ? '' : ' · ${regu.nama}'}', style: teks.titleLarge)),
            IconButton(
              tooltip: 'Segarkan total regu',
              onPressed: _memuat ? null : _muat,
              icon: _memuat
                  ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
                  : const Icon(Icons.refresh),
            ),
          ],
        ),
        if (regu == null)
          Spanduk(
            _galat == null
                ? 'Memuat total regu…'
                : _galat is GalatJaringan
                ? 'Total regu hanya tersedia saat online (belum ada data tersimpan).'
                : 'Total regu gagal dimuat: $_galat',
            galat: _galat != null,
          )
        else ...[
          LabelPembaruanRegu(hasil!),
          const SizedBox(height: 8),
          KartuTotalRegu(regu),
          const SizedBox(height: 8),
          DaftarAnggotaRegu(regu),
        ],
        const SizedBox(height: 8),
        OutlinedButton.icon(
          onPressed: () => Navigator.of(
            context,
          ).push(MaterialPageRoute<void>(builder: (_) => ReguScreen(tugasId: widget.tugasId))),
          icon: const Icon(Icons.groups),
          label: const Text('Buka Regu Saya (rumah & pencatat)'),
        ),
      ],
    );
  }
}

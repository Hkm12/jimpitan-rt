import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/providers.dart';
import '../../../../core/sync/status_sync.dart';
import '../../../../core/ui/komponen.dart';
import '../../../../core/utils/format.dart';
import '../providers/sinkron_provider.dart';
import '../widgets/indikator_sinkron.dart';

/// Detail antrean outbox dan hasil sinkron terakhir (AP-09).
class StatusSinkronScreen extends ConsumerWidget {
  const StatusSinkronScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final daftar = ref.watch(daftarOutboxProvider);
    final hasil = ref.watch(sinkronProvider).terakhir;
    final sekarang = ref.watch(jamProvider).sekarang();
    return Scaffold(
      appBar: AppBar(title: const Text('Status Sinkronisasi')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          const KartuSinkron(),
          const SizedBox(height: 16),
          if (hasil != null) ...[
            Spanduk('Hasil terakhir: ${hasil.ringkasan}', galat: hasil.galat != null && !hasil.offline),
            const SizedBox(height: 16),
          ],
          Text('Antrean data belum terkirim', style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 8),
          ...switch (daftar) {
            AsyncData(:final value) when value.isEmpty => [const Text('Tidak ada antrean.')],
            AsyncData(:final value) => [
              for (final item in value)
                Card(
                  child: ListTile(
                    leading: Icon(item.jenis == JenisOutbox.absensi ? Icons.how_to_reg : Icons.receipt_long),
                    title: Text(_judul(item.jenis, item.payload)),
                    subtitle: Text(
                      [
                        'Dibuat ${Format.relatif(item.dibuatAt, sekarang)}',
                        if (item.percobaan > 0) 'Percobaan: ${item.percobaan}',
                        if (item.errorTerakhir != null) 'Galat terakhir: ${item.errorTerakhir}',
                        if (item.cobaLagiSetelah != null && item.cobaLagiSetelah!.isAfter(sekarang))
                          'Dicoba lagi ${Format.jamWib(item.cobaLagiSetelah!)}',
                      ].join('\n'),
                    ),
                  ),
                ),
            ],
            AsyncError(:final error) => [GalatMuat(error)],
            _ => [const LinearProgressIndicator()],
          },
        ],
      ),
    );
  }

  static String _judul(String jenis, String payload) {
    final data = (jsonDecode(payload) as Map<String, dynamic>)['data'] as Map<String, dynamic>? ?? const {};
    if (jenis == JenisOutbox.absensi) return 'Absen ${data['aksi']} (offline)';
    final diterima = data['nominal_diterima'];
    return 'Pencatatan ${data['status'] ?? ''}${diterima is int ? ' — ${Format.rupiah(diterima)}' : ''}';
  }
}

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/sync/status_sync.dart';
import '../../../../core/ui/komponen.dart';
import '../../../../core/utils/format.dart';
import '../providers/rekap_provider.dart';
import '../../../regu/presentation/screens/regu_screen.dart';

/// AP-08: daftar tugas sendiri (periode 35 hari terakhir) beserta statusnya.
/// Mengetuk satu tugas membuka REKAP GABUNGAN malam itu (rekap regu + bagian
/// "Tugas saya") — layar Rekap Tugas pribadi tersendiri sudah dilebur (2026-12-08).
class RekapTugasScreen extends ConsumerWidget {
  const RekapTugasScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final daftar = ref.watch(daftarTugasProvider);
    final skema = Theme.of(context).colorScheme;
    return switch (daftar) {
      AsyncData(:final value) when value.isEmpty => const Padding(
        padding: EdgeInsets.all(16),
        child: Spanduk('Belum ada tugas di HP. Lakukan sinkronisasi.'),
      ),
      AsyncData(:final value) => ListView.separated(
        padding: const EdgeInsets.all(16),
        itemCount: value.length,
        separatorBuilder: (_, _) => const SizedBox(height: 8),
        itemBuilder: (context, i) {
          final k = value[i];
          final t = k.tugas!;
          final warna = switch (t.status) {
            StatusTugas.ditolak => skema.error,
            StatusTugas.diverifikasi => skema.primary,
            StatusTugas.diserahkan => skema.tertiary,
            StatusTugas.dibatalkan => skema.outline,
            _ => skema.secondary,
          };
          return Card(
            child: ListTile(
              contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              title: Text(Format.tanggal(k.jadwal.tanggalTugas), style: const TextStyle(fontWeight: FontWeight.bold)),
              subtitle: Padding(
                padding: const EdgeInsets.only(top: 6),
                child: Align(
                  alignment: Alignment.centerLeft,
                  child: Lencana(StatusTugas.label(t.status), warna: warna),
                ),
              ),
              trailing: const Icon(Icons.chevron_right, size: 30),
              onTap: () =>
                  Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => ReguScreen(tugasId: t.id))),
            ),
          );
        },
      ),
      AsyncError(:final error) => GalatMuat(error),
      _ => const Center(child: CircularProgressIndicator()),
    };
  }
}

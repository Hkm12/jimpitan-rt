import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/providers.dart';
import '../../../../core/ui/komponen.dart';
import '../../../../core/utils/format.dart';
import '../providers/sinkron_provider.dart';
import '../screens/status_sinkron_screen.dart';

/// Kartu indikator sinkron (AP-02): jumlah item outbox, sinkron terakhir, tombol sinkron manual.
class KartuSinkron extends ConsumerWidget {
  const KartuSinkron({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final jumlah = ref.watch(jumlahOutboxProvider).value ?? 0;
    final terakhir = ref.watch(terakhirSyncProvider).value;
    final status = ref.watch(sinkronProvider);
    final skema = Theme.of(context).colorScheme;
    final sekarang = ref.watch(jamProvider).sekarang();
    final hasil = status.terakhir;

    return Card(
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const StatusSinkronScreen())),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Icon(
                    jumlah == 0 ? Icons.cloud_done : Icons.cloud_upload,
                    color: jumlah == 0 ? skema.primary : skema.tertiary,
                    size: 32,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          jumlah == 0 ? 'Semua data terkirim' : '$jumlah data belum terkirim',
                          style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
                        ),
                        Text(
                          terakhir == null
                              ? 'Belum pernah sinkron'
                              : 'Sinkron terakhir: ${Format.relatif(terakhir, sekarang)}',
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              if (hasil != null && hasil.galat != null) ...[
                const SizedBox(height: 10),
                Spanduk(
                  hasil.offline ? 'Offline — data aman tersimpan di HP.' : hasil.ringkasan,
                  galat: !hasil.offline,
                ),
              ],
              const SizedBox(height: 12),
              SizedBox(
                width: double.infinity,
                child: OutlinedButton.icon(
                  onPressed: status.berjalan ? null : () => sinkronManual(context, ref),
                  icon: status.berjalan
                      ? const SizedBox.square(dimension: 20, child: CircularProgressIndicator(strokeWidth: 2))
                      : const Icon(Icons.sync),
                  label: Text(status.berjalan ? 'Menyinkronkan…' : 'Sinkron sekarang'),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Sinkron manual dengan umpan balik ke petugas.
Future<void> sinkronManual(BuildContext context, WidgetRef ref) async {
  final hasil = await ref.read(sinkronProvider.notifier).sinkronkan(manual: true);
  if (hasil == null || !context.mounted) return;
  tampilkanPesan(context, hasil.ringkasan, galat: hasil.galat != null || hasil.push.ditolak > 0);
}

/// Ikon kecil untuk AppBar.
class IkonSinkron extends ConsumerWidget {
  const IkonSinkron({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final jumlah = ref.watch(jumlahOutboxProvider).value ?? 0;
    final berjalan = ref.watch(sinkronProvider).berjalan;
    return IconButton(
      tooltip: 'Sinkron sekarang',
      onPressed: berjalan ? null : () => sinkronManual(context, ref),
      icon: Badge(
        isLabelVisible: jumlah > 0,
        label: Text('$jumlah'),
        child: berjalan
            ? const SizedBox.square(dimension: 22, child: CircularProgressIndicator(strokeWidth: 2))
            : Icon(jumlah == 0 ? Icons.cloud_done_outlined : Icons.cloud_upload_outlined),
      ),
    );
  }
}

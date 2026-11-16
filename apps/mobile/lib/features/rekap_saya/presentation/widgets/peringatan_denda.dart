import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/utils/format.dart';
import '../providers/rekap_saya_provider.dart';
import '../screens/rekap_saya_screen.dart';

/// Peringatan kecil di beranda bila ada tunggakan denda (dari rekap-saya terakhir yang
/// tersimpan; diperbarui setelah sinkron/saat Rekap Saya dibuka). Menaut ke "Rekap Saya".
class PeringatanDenda extends ConsumerWidget {
  const PeringatanDenda({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final d = ref.watch(rekapSayaCacheProvider).value?.rekap.denda;
    if (d == null || !d.adaTunggakan) return const SizedBox.shrink();
    final skema = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Material(
        color: skema.errorContainer,
        borderRadius: BorderRadius.circular(12),
        child: InkWell(
          borderRadius: BorderRadius.circular(12),
          onTap: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const RekapSayaScreen())),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Row(
              children: [
                Icon(Icons.gavel, color: skema.onErrorContainer),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    'Tunggakan denda ${Format.rupiah(d.totalBelumDibayar)}',
                    style: TextStyle(color: skema.onErrorContainer, fontSize: 16, fontWeight: FontWeight.bold),
                  ),
                ),
                Icon(Icons.chevron_right, color: skema.onErrorContainer),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/sync/status_sync.dart';
import '../../../../core/ui/komponen.dart';
import '../../../../core/utils/format.dart';
import '../../../auth/domain/sesi.dart';
import '../../../auth/presentation/providers/sesi_provider.dart';
import '../../../regu/domain/pantauan_regu.dart';
import '../../../regu/presentation/providers/regu_provider.dart';
import '../providers/rekap_provider.dart';
import '../../../regu/presentation/screens/regu_screen.dart';

/// AP-08: daftar tugas sendiri (periode 35 hari terakhir) beserta statusnya.
/// Mengetuk satu tugas membuka REKAP GABUNGAN malam itu (rekap regu + bagian
/// "Tugas saya") — layar Rekap Tugas pribadi tersendiri sudah dilebur (2026-12-08).
/// Ketua zona juga melihat seksi "Pantauan Zona" di atas daftar (Kunci Zona, 2026-12-09).
class RekapTugasScreen extends ConsumerWidget {
  const RekapTugasScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final daftar = ref.watch(daftarTugasProvider);
    final skema = Theme.of(context).colorScheme;
    return Column(
      children: [
        const _SeksiPantauanZona(),
        Expanded(
          child: switch (daftar) {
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
                    title: Text(
                      Format.tanggal(k.jadwal.tanggalTugas),
                      style: const TextStyle(fontWeight: FontWeight.bold),
                    ),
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
          },
        ),
      ],
    );
  }
}

/// Seksi "Pantauan Zona" untuk ketua zona: daftar malam zonanya dari server (online).
/// Bukan ketua / gagal muat / 404 → seksi disembunyikan diam-diam.
class _SeksiPantauanZona extends ConsumerWidget {
  const _SeksiPantauanZona();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final sesi = ref.watch(sesiProvider);
    final profil = switch (sesi) {
      SesiAktif(:final profil) || SesiWajibGantiPassword(:final profil) => profil,
      _ => null,
    };
    if (profil?.ketuaZonaId == null) return const SizedBox.shrink();
    final pantauan = ref.watch(pantauanReguProvider).value;
    if (pantauan == null || pantauan.malam.isEmpty) return const SizedBox.shrink();
    final teks = Theme.of(context).textTheme;
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text('Pantauan Zona', style: teks.titleLarge?.copyWith(fontWeight: FontWeight.bold)),
              ),
              if (pantauan.zonaNama != null)
                Lencana(
                  'Ketua ${pantauan.zonaNama}',
                  warna: Theme.of(context).colorScheme.tertiary,
                  ikon: Icons.star_outline,
                ),
            ],
          ),
          const SizedBox(height: 4),
          Text(
            'Rekap regu ${pantauan.zonaNama ?? 'zona Anda'} — hanya lihat, tanpa tombol aksi.',
            style: teks.bodyMedium,
          ),
          const SizedBox(height: 8),
          for (final m in pantauan.malam) ...[
            Card(
              child: ListTile(
                contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
                leading: const Icon(Icons.visibility_outlined, size: 28),
                title: Text(
                  m.tanggal.isEmpty ? '-' : Format.tanggal(m.tanggal),
                  style: const TextStyle(fontWeight: FontWeight.bold),
                ),
                subtitle: m.periodeKode == null ? null : Text('Periode ${m.periodeKode}'),
                trailing: const Icon(Icons.chevron_right, size: 30),
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute<void>(
                    builder: (_) => ReguScreen(
                      tugasId: '',
                      modePantau: ModePantauRegu(periodeId: m.periodeId, tanggal: m.tanggal),
                    ),
                  ),
                ),
              ),
            ),
            const SizedBox(height: 8),
          ],
        ],
      ),
    );
  }
}

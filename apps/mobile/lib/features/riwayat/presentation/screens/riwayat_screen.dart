import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/database/app_database.dart';
import '../../../../core/sync/status_sync.dart';
import '../../../../core/ui/komponen.dart';
import '../../../../core/utils/format.dart';
import '../../../pencatatan/data/pencatatan_repository.dart';
import '../../../pencatatan/domain/aturan_pencatatan.dart';
import '../../../pencatatan/presentation/providers/pencatatan_provider.dart';
import '../../../pencatatan/presentation/screens/form_pencatatan_screen.dart';
import '../../../rekap_tugas/presentation/providers/rekap_provider.dart';
import '../../../sinkronisasi/presentation/providers/sinkron_provider.dart';
import '../providers/riwayat_provider.dart';

/// AP-07: riwayat pencatatan sendiri per periode dengan status sinkron per item.
class RiwayatScreen extends ConsumerStatefulWidget {
  const RiwayatScreen({super.key});

  @override
  ConsumerState<RiwayatScreen> createState() => _RiwayatScreenState();
}

class _RiwayatScreenState extends ConsumerState<RiwayatScreen> {
  String? _periodeId;

  @override
  Widget build(BuildContext context) {
    final periode = ref.watch(daftarPeriodeProvider).value ?? const <PeriodeLokalData>[];
    if (periode.isEmpty) {
      return const Padding(
        padding: EdgeInsets.all(16),
        child: Spanduk('Belum ada periode di HP. Lakukan sinkronisasi.'),
      );
    }
    final dipilih = periode.any((p) => p.id == _periodeId) ? _periodeId! : periode.first.id;
    final riwayat = ref.watch(riwayatProvider(dipilih));
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.all(16),
          child: DropdownButtonFormField<String>(
            initialValue: dipilih,
            decoration: const InputDecoration(labelText: 'Periode'),
            items: [
              for (final p in periode)
                DropdownMenuItem(
                  value: p.id,
                  child: Text(
                    '${p.kode} (${Format.tanggalPendek(p.tanggalMulai)}–${Format.tanggalPendek(p.tanggalSelesai)})',
                  ),
                ),
            ],
            onChanged: (v) => setState(() => _periodeId = v),
          ),
        ),
        Expanded(
          child: switch (riwayat) {
            AsyncData(:final value) when value.isEmpty => const Padding(
              padding: EdgeInsets.all(16),
              child: Spanduk('Belum ada pencatatan Anda pada periode ini.'),
            ),
            AsyncData(:final value) => _Daftar(value),
            AsyncError(:final error) => GalatMuat(error),
            _ => const Center(child: CircularProgressIndicator()),
          },
        ),
      ],
    );
  }
}

class _Daftar extends ConsumerWidget {
  const _Daftar(this.daftar);
  final List<PencatatanDenganRumah> daftar;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final tugas = {for (final k in ref.watch(daftarTugasProvider).value ?? const []) k.tugas!.id: k.tugas!};
    final total = daftar
        .where((d) => pencatatanBerlaku(d.pencatatan) && d.pencatatan.statusData == StatusData.aktif)
        .fold(0, (a, d) => a + (d.pencatatan.nominalDiterima ?? 0));
    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 24),
      itemCount: daftar.length + 1,
      separatorBuilder: (_, _) => const SizedBox(height: 8),
      itemBuilder: (context, i) {
        if (i == 0) return Text('${daftar.length} pencatatan · total aktif ${Format.rupiah(total)}');
        final d = daftar[i - 1];
        final t = d.pencatatan.tugasId == null ? null : tugas[d.pencatatan.tugasId];
        final bisaUbah =
            t != null && StatusTugas.bisaDiubahPetugas(t.status) && d.pencatatan.statusData != StatusData.dibatalkan;
        return _KartuRiwayat(d, bisaUbah: bisaUbah);
      },
    );
  }
}

class _KartuRiwayat extends ConsumerWidget {
  const _KartuRiwayat(this.d, {required this.bisaUbah});
  final PencatatanDenganRumah d;
  final bool bisaUbah;

  Future<void> _batalkan(BuildContext context, WidgetRef ref) async {
    final p = d.pencatatan;
    final ya = await konfirmasi(
      context,
      judul: 'Batalkan pencatatan ini?',
      isi:
          'Catatan untuk rumah ${d.rumah?.kodeRumah ?? '-'} (${Format.rupiah(p.nominalDiterima ?? 0)}) akan dibatalkan '
          'dan rumah bisa dicatat ulang. Gunakan ini hanya untuk memperbaiki kesalahan catat.',
      ya: 'Batalkan catatan',
    );
    if (!ya || !context.mounted) return;
    try {
      await ref.read(pencatatanRepositoryProvider).batalkan(p.id);
      ref.read(pemicuPushSegeraProvider).picu();
      if (context.mounted) tampilkanPesan(context, 'Pencatatan dibatalkan. Rumah bisa dicatat ulang.');
    } on GalatPencatatan catch (g) {
      if (context.mounted) tampilkanPesan(context, g.pesan, galat: true);
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final p = d.pencatatan;
    final skema = Theme.of(context).colorScheme;
    final batalOlehPetugas = p.alasanBatal?.contains('petugas') ?? false;
    final (label, warna, ikon) = switch ((p.statusData, p.statusSync)) {
      (StatusData.dibatalkan, _) when batalOlehPetugas => ('Dibatalkan sendiri', skema.outline, Icons.block),
      (StatusData.dibatalkan, _) => ('Dibatalkan Admin', skema.outline, Icons.block),
      (_, StatusSync.tertunda) => ('Tertunda', skema.tertiary, Icons.schedule),
      (_, StatusSync.ditolak) => ('Ditolak', skema.error, Icons.error),
      (StatusData.konflik, _) || (_, StatusSync.konflik) => ('Konflik', skema.error, Icons.warning_amber),
      _ => ('Terkirim', skema.primary, Icons.cloud_done),
    };
    final status = StatusPencatatan.cobaDariNilai(p.status);
    return Card(
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: bisaUbah
            ? () =>
                  Navigator.of(context)
                      .push(MaterialPageRoute<void>(builder: (_) => FormPencatatanScreen.ubah(pencatatanId: p.id)))
            : null,
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      d.rumah?.kodeRumah ?? 'Rumah tidak aktif',
                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 17),
                    ),
                  ),
                  Lencana(label, warna: warna, ikon: ikon),
                ],
              ),
              const SizedBox(height: 4),
              Text(
                [
                  status?.label ?? '-',
                  Format.rupiah(p.nominalDiterima ?? 0),
                  if (p.metodeInput == MetodeInput.manual.nilai) 'manual',
                  if (p.dicatatAtPerangkat != null) Format.jamWib(p.dicatatAtPerangkat!),
                ].join(' · '),
              ),
              if (p.catatan != null) Text('Catatan: ${p.catatan}'),
              if (p.alasanBatal != null) Text('Alasan batal: ${p.alasanBatal}'),
              if (p.pesanSync != null) ...[const SizedBox(height: 6), Spanduk(p.pesanSync!, galat: true)],
              if (bisaUbah) ...[
                const SizedBox(height: 4),
                Row(
                  children: [
                    Expanded(child: Text('Ketuk untuk mengubah', style: TextStyle(color: skema.primary))),
                    TextButton.icon(
                      onPressed: () => _batalkan(context, ref),
                      icon: const Icon(Icons.block, size: 18),
                      label: const Text('Batalkan'),
                    ),
                  ],
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

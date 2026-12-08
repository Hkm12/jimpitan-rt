import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/network/galat_api.dart';
import '../../../../core/sync/status_sync.dart';
import '../../../../core/ui/komponen.dart';
import '../../../../core/utils/format.dart';
import '../../../regu/presentation/screens/regu_screen.dart';
import '../../data/absensi_repository.dart';
import '../../domain/konteks_tugas.dart';
import '../providers/absensi_provider.dart';

/// Kartu jadwal + status absensi + tombol absen masuk/pulang (AP-03). Tanpa GPS (K-33).
class KartuJadwal extends ConsumerStatefulWidget {
  const KartuJadwal(this.konteks, {super.key, required this.hariIni});

  final KonteksTugas konteks;
  final String hariIni;

  @override
  ConsumerState<KartuJadwal> createState() => _KartuJadwalState();
}

class _KartuJadwalState extends ConsumerState<KartuJadwal> {
  bool _proses = false;

  Future<void> _absen(AksiAbsensi aksi) async {
    final k = widget.konteks;
    final setuju = await konfirmasi(
      context,
      judul: aksi.label,
      isi: aksi == AksiAbsensi.masuk
          ? 'Catat absen masuk untuk tugas ${Format.tanggal(k.jadwal.tanggalTugas)}? Waktu resmi memakai jam server.'
          : 'Catat absen pulang sekarang? Setelah pulang, tugas dapat diserahkan.',
      ya: aksi.label,
    );
    if (!setuju || !mounted) return;
    setState(() => _proses = true);
    try {
      final hasil = await ref.read(absensiRepositoryProvider).absen(aksi, k.jadwal.id);
      if (!mounted) return;
      tampilkanPesan(
        context,
        hasil.online
            ? '${aksi.label} tercatat pukul ${Format.jamWib(hasil.waktu)}.'
            : '${aksi.label} disimpan TERTUNDA (offline), perkiraan ${Format.jamWib(hasil.waktu)}. '
                  'Akan dikirim saat online dan perlu ditinjau Admin.',
      );
    } on GalatAbsensi catch (g) {
      if (mounted) tampilkanPesan(context, g.pesan, galat: true);
    } on GalatApi catch (g) {
      if (mounted) tampilkanPesan(context, g.pesan, galat: true);
    } finally {
      if (mounted) setState(() => _proses = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final k = widget.konteks;
    final j = k.jadwal;
    final teks = Theme.of(context).textTheme;
    final skema = Theme.of(context).colorScheme;
    final kemarin = j.tanggalTugas != widget.hariIni;
    final jam = [j.jamMulai, j.jamSelesai].whereType<String>().join('–');

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    '${kemarin ? 'Tugas kemarin · ' : ''}${Format.tanggal(j.tanggalTugas)}',
                    style: teks.titleMedium?.copyWith(fontWeight: FontWeight.bold),
                  ),
                ),
                if (k.tugas != null)
                  Lencana(
                    StatusTugas.label(k.tugas!.status).split(',').first,
                    warna: k.tugas!.status == StatusTugas.ditolak ? skema.error : skema.primary,
                  ),
              ],
            ),
            const SizedBox(height: 4),
            Text(
              [
                if (jam.isNotEmpty) 'Jam $jam',
                'Zona: ${j.zonaNama ?? 'semua'}',
                if (j.catatan != null) j.catatan!,
              ].join(' · '),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Icon(
                  k.sudahPulang ? Icons.check_circle : (k.sudahMasuk ? Icons.timelapse : Icons.radio_button_unchecked),
                  color: k.masukTertunda || k.pulangTertunda ? skema.tertiary : skema.primary,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    [
                      k.labelStatusAbsensi,
                      if (k.absensi?.waktuMasuk != null) 'Masuk ${Format.jamWib(k.absensi!.waktuMasuk!)}',
                      if (k.absensi?.waktuPulang != null) 'Pulang ${Format.jamWib(k.absensi!.waktuPulang!)}',
                    ].join(' · '),
                    style: teks.bodyLarge,
                  ),
                ),
              ],
            ),
            if (k.absensi?.pesanSync != null) ...[
              const SizedBox(height: 8),
              Spanduk(k.absensi!.pesanSync!, galat: true),
            ],
            const SizedBox(height: 12),
            if (!k.sudahMasuk)
              SizedBox(
                width: double.infinity,
                child: FilledButton.icon(
                  onPressed: _proses ? null : () => _absen(AksiAbsensi.masuk),
                  icon: const Icon(Icons.login),
                  label: const Text('Absen masuk'),
                ),
              )
            else if (!k.sudahPulang)
              SizedBox(
                width: double.infinity,
                child: OutlinedButton.icon(
                  onPressed: _proses ? null : () => _absen(AksiAbsensi.pulang),
                  icon: const Icon(Icons.logout),
                  label: const Text('Absen pulang'),
                ),
              ),
            if (k.tugas != null) ...[
              const SizedBox(height: 8),
              SizedBox(
                width: double.infinity,
                child: OutlinedButton.icon(
                  onPressed: () =>
                      Navigator.of(context)
                          .push(MaterialPageRoute<void>(builder: (_) => ReguScreen(tugasId: k.tugas!.id))),
                  icon: const Icon(Icons.groups),
                  label: const Text('Rekap Regu'),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

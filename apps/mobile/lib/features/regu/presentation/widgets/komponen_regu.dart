import 'package:flutter/material.dart';

import '../../../../core/sync/status_sync.dart';
import '../../../../core/ui/komponen.dart';
import '../../../../core/utils/format.dart';
import '../../../../core/utils/waktu.dart';
import '../../data/regu_repository.dart';
import '../../domain/ringkasan_regu.dart';

/// Komponen layar regu yang juga dipakai di layar rekap/serahkan (K-36).

Color warnaStatusRegu(BuildContext context, String status) {
  final skema = Theme.of(context).colorScheme;
  return switch (status) {
    StatusRegu.siapDisetor => skema.tertiary,
    StatusRegu.sudahDisetor => skema.primary,
    StatusRegu.tanpaAnggota => skema.outline,
    _ => skema.secondary,
  };
}

/// "Diperbarui 20:15:03" atau, bila memakai cache karena offline, "Offline — data terakhir pukul …".
class LabelPembaruanRegu extends StatelessWidget {
  const LabelPembaruanRegu(this.hasil, {super.key, this.memuat = false});

  final HasilRegu hasil;
  final bool memuat;

  @override
  Widget build(BuildContext context) {
    final jam = Format.jamDetikWib(hasil.diambilAt);
    if (hasil.dariCache) {
      return Spanduk(
        'Offline — data regu terakhir pukul $jam${_hariLain(hasil.diambilAt)}. '
        'Total milik Anda tetap dihitung dari HP.',
        ikon: Icons.cloud_off,
      );
    }
    return Row(
      children: [
        Icon(Icons.cloud_done, size: 18, color: Theme.of(context).colorScheme.primary),
        const SizedBox(width: 6),
        Expanded(child: Text('Diperbarui $jam')),
        if (memuat) const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2)),
      ],
    );
  }

  static String _hariLain(DateTime waktu) =>
      tanggalWib(waktu) == tanggalWib(DateTime.now()) ? '' : ' (${Format.tanggalJamWib(waktu)})';
}

/// Kartu besar total uang regu + uang milik sendiri.
class KartuTotalRegu extends StatelessWidget {
  const KartuTotalRegu(this.regu, {super.key});

  final RingkasanRegu regu;

  @override
  Widget build(BuildContext context) {
    final teks = Theme.of(context).textTheme;
    final skema = Theme.of(context).colorScheme;
    final saya = regu.anggotaSaya;
    final r = regu.ringkasan;
    return Card(
      color: skema.primaryContainer,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Total uang regu', style: teks.titleMedium?.copyWith(color: skema.onPrimaryContainer)),
            FittedBox(
              fit: BoxFit.scaleDown,
              alignment: Alignment.centerLeft,
              child: Text(
                Format.rupiah(r.totalDiterima),
                style: teks.displaySmall?.copyWith(fontWeight: FontWeight.bold, color: skema.onPrimaryContainer),
              ),
            ),
            Text(
              '${r.sudahDitarik} rumah ditarik · tagihan ${Format.rupiah(r.totalTagihan)} · '
              '${r.anggotaTotal} anggota',
              style: TextStyle(color: skema.onPrimaryContainer),
            ),
            if (saya != null) ...[
              Divider(color: skema.onPrimaryContainer.withValues(alpha: 0.4)),
              Row(
                children: [
                  Expanded(
                    child: Text('Uang saya', style: teks.titleMedium?.copyWith(color: skema.onPrimaryContainer)),
                  ),
                  Text(
                    Format.rupiah(saya.totalDiterima),
                    style: teks.titleLarge?.copyWith(fontWeight: FontWeight.bold, color: skema.onPrimaryContainer),
                  ),
                ],
              ),
              if (saya.adaTertunda)
                Text(
                  'Termasuk pencatatan Anda yang belum terkirim.',
                  style: TextStyle(color: skema.onPrimaryContainer),
                ),
            ],
          ],
        ),
      ),
    );
  }
}

/// Progres rumah sudah/belum ditarik.
class ProgresRumahRegu extends StatelessWidget {
  const ProgresRumahRegu(this.regu, {super.key});

  final RingkasanRegu regu;

  @override
  Widget build(BuildContext context) {
    final teks = Theme.of(context).textTheme;
    final r = regu.ringkasan;
    final rasio = r.jumlahRumah == 0 ? 0.0 : r.sudahDitarik / r.jumlahRumah;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('${r.sudahDitarik} dari ${r.jumlahRumah} rumah sudah ditarik', style: teks.titleLarge),
            const SizedBox(height: 8),
            LinearProgressIndicator(value: rasio, minHeight: 12, borderRadius: BorderRadius.circular(6)),
            const SizedBox(height: 8),
            Text('${r.belumDitarik} rumah belum ditarik', style: teks.bodyLarge),
          ],
        ),
      ),
    );
  }
}

/// Blok per petugas pada rekap gabungan (desain 2026-12-08): nama (+ "Anda"), jam masuk–
/// pulang, status kehadiran terhitung, jumlah rumah, daftar rumah yang ia tarik beserta
/// nominalnya, dan subtotal kecil miliknya (untuk pencocokan uang per orang di bendahara).
class BlokAnggotaRekap extends StatelessWidget {
  const BlokAnggotaRekap({super.key, required this.anggota, required this.rumah, required this.saya});

  final AnggotaRegu anggota;
  final List<RumahRegu> rumah;
  final bool saya;

  @override
  Widget build(BuildContext context) {
    final skema = Theme.of(context).colorScheme;
    final teks = Theme.of(context).textTheme;
    final a = anggota;
    final absensi = a.absensi;
    final serah = switch (a.statusTugas) {
      StatusTugas.diserahkan => ('Sudah serah', skema.tertiary),
      StatusTugas.diverifikasi => ('Diverifikasi', skema.primary),
      StatusTugas.ditolak => ('Ditolak', skema.error),
      _ => ('Belum serah', skema.outline),
    };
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
                    '${a.petugas.nama}${saya ? ' (Anda)' : ''}',
                    style: teks.titleMedium?.copyWith(fontWeight: FontWeight.bold),
                  ),
                ),
                Text(Format.rupiah(a.totalDiterima), style: teks.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
              ],
            ),
            if (a.petugas.ketuaZona != null) ...[
              Lencana('Ketua ${a.petugas.ketuaZona}', warna: skema.tertiary, ikon: Icons.star_outline),
              const SizedBox(height: 6),
            ],
            Text(
              [
                if (a.petugas.kode.isNotEmpty) a.petugas.kode,
                '${a.jumlahRumah} rumah',
                if (a.jumlahKonflik > 0) '${a.jumlahKonflik} konflik',
                if (a.uangDiserahkan != null) 'diserahkan ${Format.rupiah(a.uangDiserahkan!)}',
              ].join(' · '),
            ),
            const SizedBox(height: 6),
            if (absensi == null)
              Lencana('Belum absen', warna: skema.outline, ikon: Icons.badge_outlined)
            else ...[
              Text(
                [
                  if (absensi.waktuMasuk != null) 'Masuk ${Format.jamWib(absensi.waktuMasuk!)}',
                  if (absensi.waktuPulang != null) 'Pulang ${Format.jamWib(absensi.waktuPulang!)}' else 'Belum pulang',
                ].join(' · '),
                style: teks.bodyMedium,
              ),
              const SizedBox(height: 6),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [
                  if (absensi.dihitungHadir != null)
                    Lencana(
                      absensi.dihitungHadir! ? 'Dihitung hadir' : 'Tidak terhitung hadir',
                      warna: absensi.dihitungHadir! ? skema.primary : skema.error,
                      ikon: Icons.fact_check_outlined,
                    ),
                  if (absensi.konfirmasiManual)
                    Lencana('Konfirmasi bendahara', warna: skema.tertiary, ikon: Icons.verified_outlined),
                  Lencana(serah.$1, warna: serah.$2, ikon: Icons.payments_outlined),
                  if (a.adaTertunda)
                    Lencana('Ada yang belum terkirim', warna: skema.tertiary, ikon: Icons.cloud_upload),
                ],
              ),
            ],
            if (rumah.isNotEmpty) ...[
              const Divider(height: 20),
              for (final r in rumah)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 2),
                  child: Row(
                    children: [
                      Expanded(
                        child: Text(
                          '${r.kodeRumah} · ${r.pencatatan!.labelStatus}${r.adaKonflik ? ' · konflik' : ''}',
                          style: teks.bodyMedium,
                        ),
                      ),
                      Text(Format.rupiah(r.pencatatan!.nominalDiterima), style: teks.bodyMedium),
                    ],
                  ),
                ),
            ] else if (a.jumlahRumah == 0)
              Padding(
                padding: const EdgeInsets.only(top: 6),
                child: Text('Belum menarik rumah.', style: TextStyle(color: skema.outline)),
              ),
          ],
        ),
      ),
    );
  }
}

/// Satu baris rumah regu: kode, KK, pencatat & nominal, penanda konflik.
class BarisRumahRegu extends StatelessWidget {
  const BarisRumahRegu(this.r, {super.key, this.tugasSayaPetugasId});

  final RumahRegu r;
  final String? tugasSayaPetugasId;

  @override
  Widget build(BuildContext context) {
    final skema = Theme.of(context).colorScheme;
    final p = r.pencatatan;
    final saya = p != null && p.petugas.id == tugasSayaPetugasId;
    final warna = r.adaKonflik
        ? skema.error
        : (r.sudahDitarik ? (saya ? skema.primary : skema.secondary) : skema.outline);
    return Card(
      child: ListTile(
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
        leading: Icon(
          r.adaKonflik ? Icons.warning_amber : (r.sudahDitarik ? Icons.check_circle : Icons.radio_button_unchecked),
          color: warna,
          size: 30,
        ),
        title: Text(
          '${r.kodeRumah}${r.namaKepalaKeluarga == null ? '' : ' · ${r.namaKepalaKeluarga}'}',
          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 17),
        ),
        subtitle: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (p == null)
              Text('Belum ditarik · tagihan ${Format.rupiah(r.nominalDefault)}')
            else ...[
              Text(
                'Ditarik oleh ${saya ? 'Anda' : p.petugas.nama}',
                style: const TextStyle(fontWeight: FontWeight.w600),
              ),
              Text(
                [
                  Format.rupiah(p.nominalDiterima),
                  p.labelStatus,
                  if (p.dicatatAt != null) Format.jamWib(p.dicatatAt!),
                  if (p.tertunda) 'belum terkirim',
                ].join(' · '),
              ),
            ],
            if (r.adaKonflik) ...[
              const SizedBox(height: 4),
              Lencana('Konflik — diputuskan Admin', warna: skema.error, ikon: Icons.warning_amber),
            ],
          ],
        ),
      ),
    );
  }
}

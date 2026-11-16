import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/network/galat_api.dart';
import '../../../../core/ui/komponen.dart';
import '../../../../core/utils/format.dart';
import '../../data/rekap_saya_repository.dart';
import '../../domain/rekap_saya.dart';
import '../providers/rekap_saya_provider.dart';

/// "Rekap Saya" (K-39): kehadiran, tunggakan denda, dan riwayat per jadwal milik sendiri.
/// Online → dari API; offline → respons terakhir yang tersimpan beserta waktunya.
class RekapSayaScreen extends ConsumerStatefulWidget {
  const RekapSayaScreen({super.key});

  @override
  ConsumerState<RekapSayaScreen> createState() => _RekapSayaScreenState();
}

class _RekapSayaScreenState extends ConsumerState<RekapSayaScreen> {
  HasilRekapSaya? _hasil;
  Object? _galat;
  bool _memuat = false;

  @override
  void initState() {
    super.initState();
    unawaited(_muat());
  }

  Future<void> _muat() async {
    final repo = ref.read(rekapSayaRepositoryProvider);
    // Tampilkan cache dulu agar layar tidak kosong selama menunggu server.
    _hasil ??= await repo.bacaCache();
    if (!mounted) return;
    setState(() => _memuat = true);
    try {
      final h = await repo.muat();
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
    final hasil = _hasil;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Rekap Saya'),
        actions: [IconButton(tooltip: 'Segarkan', onPressed: _memuat ? null : _muat, icon: const Icon(Icons.refresh))],
      ),
      body: RefreshIndicator(
        onRefresh: _muat,
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.all(16),
          children: hasil == null ? _tanpaData() : _isi(hasil),
        ),
      ),
    );
  }

  List<Widget> _tanpaData() {
    final g = _galat;
    if (g == null) return const [Center(child: CircularProgressIndicator())];
    return [
      Spanduk(
        g is GalatJaringan
            ? 'Rekap absensi & denda belum pernah dimuat dan server tidak dapat dihubungi. ${g.pesan}'
            : 'Gagal memuat rekap: $g',
        galat: true,
      ),
    ];
  }

  List<Widget> _isi(HasilRekapSaya hasil) {
    final teks = Theme.of(context).textTheme;
    final r = hasil.rekap;
    return [
      if (hasil.dariCache)
        Spanduk(
          '${_galat != null || hasil.galat != null ? 'Offline — ' : ''}data terakhir '
          '${Format.tanggalJamWib(hasil.diambilAt)}.',
          ikon: Icons.cloud_off,
        )
      else
        Text('Diperbarui ${Format.jamDetikWib(hasil.diambilAt)}'),
      if (_galat != null && !hasil.dariCache) ...[
        const SizedBox(height: 8),
        Spanduk('Pembaruan gagal: $_galat', galat: true),
      ],
      const SizedBox(height: 12),
      KartuTunggakanDenda(r.denda),
      const SizedBox(height: 8),
      _KartuKehadiran(r.kehadiran),
      const SizedBox(height: 16),
      Text('Riwayat jadwal', style: teks.titleLarge),
      if (r.dari.isNotEmpty) Text('${Format.tanggalPendek(r.dari)} – ${Format.tanggalPendek(r.sampai)}'),
      const SizedBox(height: 8),
      if (r.riwayat.isEmpty)
        const Spanduk('Belum ada jadwal pada rentang ini.')
      else
        for (final j in r.riwayat) ...[BarisRiwayatJadwal(j), const SizedBox(height: 8)],
    ];
  }
}

/// Kartu tunggakan denda — merah mencolok bila ada yang belum dibayar.
class KartuTunggakanDenda extends StatelessWidget {
  const KartuTunggakanDenda(this.d, {super.key});

  final RingkasanDendaSaya d;

  @override
  Widget build(BuildContext context) {
    final teks = Theme.of(context).textTheme;
    final skema = Theme.of(context).colorScheme;
    final latar = d.adaTunggakan ? skema.errorContainer : skema.surfaceContainerHighest;
    final depan = d.adaTunggakan ? skema.onErrorContainer : skema.onSurface;
    return Card(
      color: latar,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Tunggakan denda', style: teks.titleMedium?.copyWith(color: depan)),
            Text(
              Format.rupiah(d.totalBelumDibayar),
              style: teks.displaySmall?.copyWith(fontWeight: FontWeight.bold, color: depan),
            ),
            Text(
              d.adaTunggakan
                  ? '${d.jumlahBelumDibayar} denda belum dibayar. Bayar ke bendahara/Admin.'
                  : 'Tidak ada tunggakan denda.',
              style: teks.bodyLarge?.copyWith(color: depan),
            ),
            if (d.totalLunas > 0 || d.jumlahDibebaskan > 0)
              Text(
                [
                  if (d.totalLunas > 0) 'Sudah dibayar ${Format.rupiah(d.totalLunas)}',
                  if (d.jumlahDibebaskan > 0) '${d.jumlahDibebaskan} dibebaskan',
                ].join(' · '),
                style: TextStyle(color: depan),
              ),
          ],
        ),
      ),
    );
  }
}

class _KartuKehadiran extends StatelessWidget {
  const _KartuKehadiran(this.k);

  final KehadiranSaya k;

  @override
  Widget build(BuildContext context) {
    final teks = Theme.of(context).textTheme;
    Widget angka(String label, String nilai) => Expanded(
      child: Column(
        children: [
          Text(nilai, style: teks.headlineSmall?.copyWith(fontWeight: FontWeight.bold)),
          Text(label, textAlign: TextAlign.center),
        ],
      ),
    );
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Kehadiran', style: teks.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            Row(
              children: [
                angka('Hadir', '${k.hadir}'),
                angka('Tidak hadir', '${k.tidakHadir}'),
                angka('% hadir', k.persenHadir == null ? '–' : '${k.persenHadir}%'),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              '${k.jumlahJadwal} jadwal selesai'
              '${k.akanDatang > 0 ? ' · ${k.akanDatang} akan datang' : ''}'
              '${k.dibatalkan > 0 ? ' · ${k.dibatalkan} dibatalkan' : ''}',
            ),
          ],
        ),
      ),
    );
  }
}

/// Satu jadwal: tanggal, regu, status kehadiran, jam masuk/pulang, denda (bila ada).
class BarisRiwayatJadwal extends StatelessWidget {
  const BarisRiwayatJadwal(this.j, {super.key});

  final RiwayatJadwalSaya j;

  @override
  Widget build(BuildContext context) {
    final skema = Theme.of(context).colorScheme;
    final warna = switch (j.status) {
      StatusKehadiran.hadir => skema.primary,
      StatusKehadiran.tidakHadir => skema.error,
      StatusKehadiran.akanDatang => skema.tertiary,
      _ => skema.outline,
    };
    final d = j.denda;
    final warnaDenda = switch (d?.status) {
      StatusDenda.belumDibayar => skema.error,
      StatusDenda.lunas => skema.primary,
      _ => skema.outline,
    };
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    j.tanggalTugas.isEmpty ? '-' : Format.tanggal(j.tanggalTugas),
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                  ),
                ),
                Lencana(j.labelStatus, warna: warna),
              ],
            ),
            Text(
              [
                'Regu ${j.regu ?? 'tanpa zona'}',
                if (j.periode != null) j.periode!,
                if (j.waktuMasuk != null) 'Masuk ${Format.jamWib(j.waktuMasuk!)}',
                if (j.waktuPulang != null) 'Pulang ${Format.jamWib(j.waktuPulang!)}',
                if (j.absenOffline) 'absen offline',
              ].join(' · '),
            ),
            if (d != null) ...[
              const SizedBox(height: 6),
              Lencana('Denda ${Format.rupiah(d.nominal)} · ${d.labelStatus}', warna: warnaDenda, ikon: Icons.gavel),
              if (d.status == StatusDenda.lunas && d.dibayarAt != null)
                Padding(
                  padding: const EdgeInsets.only(top: 4),
                  child: Text('Dibayar ${Format.tanggalJamWib(d.dibayarAt!)}'),
                ),
              if (d.status == StatusDenda.dibebaskan && d.alasanBebas != null)
                Padding(padding: const EdgeInsets.only(top: 4), child: Text('Alasan dibebaskan: ${d.alasanBebas}')),
            ],
          ],
        ),
      ),
    );
  }
}

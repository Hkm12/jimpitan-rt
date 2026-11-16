import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/sync/status_sync.dart';
import '../../../../core/ui/komponen.dart';
import '../../../../core/utils/format.dart';
import '../../../absensi/domain/konteks_tugas.dart';
import '../../../pencatatan/domain/aturan_pencatatan.dart';
import '../../data/rekap_repository.dart';
import '../../domain/rekap_tugas.dart';
import '../../../regu/presentation/widgets/bagian_total_regu.dart';
import '../providers/rekap_provider.dart';

/// AP-08: rekap satu tugas + penyerahan uang (hanya online, outbox tugas kosong, sudah absen pulang).
class DetailRekapScreen extends ConsumerStatefulWidget {
  const DetailRekapScreen({super.key, required this.tugasId});

  final String tugasId;

  @override
  ConsumerState<DetailRekapScreen> createState() => _DetailRekapScreenState();
}

class _DetailRekapScreenState extends ConsumerState<DetailRekapScreen> {
  final _uang = TextEditingController();
  final _catatan = TextEditingController();
  RekapServer? _server;
  bool _memuatServer = false;
  bool _proses = false;
  String? _galat;

  /// Nilai yang terakhir diisikan otomatis; selama petugas belum mengubah isian, isian
  /// mengikuti total milik sendiri terbaru.
  int? _uangOtomatis;
  bool _uangDiubah = false;

  @override
  void dispose() {
    _uang.dispose();
    _catatan.dispose();
    super.dispose();
  }

  Future<void> _muatServer() async {
    setState(() => _memuatServer = true);
    try {
      final r = await ref.read(rekapRepositoryProvider).rekapServer(widget.tugasId);
      if (!mounted) return;
      if (r == null) tampilkanPesan(context, 'Offline — rekap server tidak dapat dimuat.', galat: true);
      setState(() => _server = r);
    } on Object catch (e) {
      if (mounted) tampilkanPesan(context, '$e', galat: true);
    } finally {
      if (mounted) setState(() => _memuatServer = false);
    }
  }

  Future<void> _serahkan(int totalAcuan) async {
    final uang = Format.uraiRupiah(_uang.text);
    if (uang == null) return setState(() => _galat = 'Isi jumlah uang yang diserahkan.');
    if (catatanSerahWajib(uangDiserahkan: uang, totalTercatat: totalAcuan) && _catatan.text.trim().isEmpty) {
      return setState(() => _galat = 'Catatan wajib diisi karena uang yang diserahkan berbeda dari total tercatat.');
    }
    final ok = await konfirmasi(
      context,
      judul: 'Serahkan tugas?',
      isi:
          'Uang diserahkan: ${Format.rupiah(uang)}.\nSetelah diserahkan, pencatatan tugas ini terkunci '
          'sampai diverifikasi atau ditolak Admin.',
      ya: 'Serahkan',
    );
    if (!ok || !mounted) return;
    setState(() {
      _proses = true;
      _galat = null;
    });
    try {
      final r = await ref
          .read(rekapRepositoryProvider)
          .serahkan(widget.tugasId, uangDiserahkan: uang, catatan: _catatan.text);
      if (!mounted) return;
      setState(() => _server = r);
      tampilkanPesan(context, 'Tugas berhasil diserahkan. Menunggu verifikasi Admin.');
    } on GalatSerahkan catch (g) {
      setState(() => _galat = g.pesan);
    } finally {
      if (mounted) setState(() => _proses = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final konteks = ref.watch(daftarTugasProvider).value?.where((k) => k.tugas?.id == widget.tugasId).firstOrNull;
    final rekap = ref.watch(rekapLokalProvider(widget.tugasId)).value;
    if (konteks == null || rekap == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Rekap Tugas')),
        body: const Center(child: CircularProgressIndicator()),
      );
    }
    final tugas = konteks.tugas!;
    final totalAcuan = _server?.totalDiterima ?? rekap.totalDiterima;
    // Uang diserahkan otomatis = total milik sendiri (masih bisa diubah; catatan wajib bila beda).
    if (!_uangDiubah && _uangOtomatis != totalAcuan) {
      _uang.text = '$totalAcuan';
      _uangOtomatis = totalAcuan;
    }
    final teks = Theme.of(context).textTheme;

    return Scaffold(
      appBar: AppBar(title: Text('Rekap ${Format.tanggalPendek(konteks.jadwal.tanggalTugas)}')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          _StatusTugas(konteks),
          const SizedBox(height: 16),
          _KartuUangSaya(rekap),
          const SizedBox(height: 12),
          _KartuRekap(rekap),
          const SizedBox(height: 12),
          if (_server != null)
            Spanduk(
              'Rekap server: ${_server!.jumlahRumah} rumah, total ${Format.rupiah(_server!.totalDiterima)}'
              '${_server!.jumlahKonflik > 0 ? ', ${_server!.jumlahKonflik} konflik' : ''}.',
              ikon: Icons.cloud_done,
            )
          else
            OutlinedButton.icon(
              onPressed: _memuatServer ? null : _muatServer,
              icon: const Icon(Icons.cloud_download),
              label: Text(_memuatServer ? 'Memuat…' : 'Cek rekap di server'),
            ),
          const SizedBox(height: 24),
          BagianTotalRegu(tugasId: widget.tugasId),
          if (StatusTugas.bisaDiubahPetugas(tugas.status)) ...[
            const SizedBox(height: 24),
            Text('Serahkan uang ke pengurus', style: teks.titleLarge),
            const SizedBox(height: 8),
            if (!konteks.sudahPulang)
              const Spanduk('Lakukan absen pulang terlebih dahulu sebelum menyerahkan tugas.', galat: true),
            if (rekap.jumlahTertunda > 0)
              Spanduk(
                '${rekap.jumlahTertunda} pencatatan belum terkirim. Pastikan online; sinkron dilakukan otomatis saat serahkan.',
              ),
            const SizedBox(height: 8),
            TextField(
              controller: _uang,
              keyboardType: TextInputType.number,
              inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(9)],
              style: teks.headlineSmall,
              decoration: InputDecoration(
                labelText: 'Uang diserahkan (Rp)',
                prefixText: 'Rp ',
                helperText: 'Total tercatat: ${Format.rupiah(totalAcuan)}',
              ),
              onChanged: (_) => setState(() {
                _galat = null;
                _uangDiubah = true;
              }),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _catatan,
              maxLines: 2,
              maxLength: 500,
              decoration: InputDecoration(
                labelText:
                    catatanSerahWajib(uangDiserahkan: Format.uraiRupiah(_uang.text) ?? 0, totalTercatat: totalAcuan)
                    ? 'Catatan (wajib — uang berbeda dari total)'
                    : 'Catatan (opsional)',
              ),
            ),
            if (_galat != null) ...[const SizedBox(height: 8), Spanduk(_galat!, galat: true)],
            const SizedBox(height: 12),
            FilledButton.icon(
              onPressed: _proses || !konteks.sudahPulang ? null : () => _serahkan(totalAcuan),
              icon: const Icon(Icons.send),
              label: Text(_proses ? 'Mengirim…' : 'Serahkan tugas'),
            ),
          ],
        ],
      ),
    );
  }
}

class _StatusTugas extends StatelessWidget {
  const _StatusTugas(this.k);
  final KonteksTugas k;

  @override
  Widget build(BuildContext context) {
    final t = k.tugas!;
    final pesan = switch (t.status) {
      StatusTugas.berlangsung => 'Tugas berlangsung. Status absensi: ${k.labelStatusAbsensi}.',
      StatusTugas.diserahkan =>
        'Diserahkan${t.diserahkanAt == null ? '' : ' ${Format.tanggalJamWib(t.diserahkanAt!)}'}'
            '${t.uangDiserahkan == null ? '' : ' · uang ${Format.rupiah(t.uangDiserahkan!)}'}. Menunggu verifikasi Admin.',
      StatusTugas.diverifikasi =>
        'Sudah diverifikasi Admin${t.uangDiserahkan == null ? '' : ' (uang diserahkan ${Format.rupiah(t.uangDiserahkan!)})'}.',
      StatusTugas.ditolak =>
        t.catatanVerifikasi == null
            ? 'Penyerahan DITOLAK Admin. Hubungi Admin untuk alasannya, perbaiki pencatatan yang perlu, '
                  'lalu serahkan ulang.'
            : 'Penyerahan DITOLAK Admin.\nAlasan: ${t.catatanVerifikasi}\n'
                  'Perbaiki pencatatan yang perlu, lalu serahkan ulang.',
      StatusTugas.dibatalkan => 'Tugas ini dibatalkan Admin.',
      _ => t.status,
    };
    return Spanduk(
      [pesan, if (t.catatanPetugas != null) 'Catatan Anda: ${t.catatanPetugas}'].join('\n'),
      galat: t.status == StatusTugas.ditolak,
    );
  }
}

/// Total uang milik sendiri dengan angka besar — dihitung dari HP sehingga tersedia offline.
/// Layar ini ditunjukkan ke bendahara saat penyerahan.
class _KartuUangSaya extends StatelessWidget {
  const _KartuUangSaya(this.r);
  final RekapTugas r;

  @override
  Widget build(BuildContext context) {
    final teks = Theme.of(context).textTheme;
    final skema = Theme.of(context).colorScheme;
    final rincian = [
      for (final s in StatusPencatatan.values)
        if ((r.perStatus[s] ?? 0) > 0) '${s.label} ${r.perStatus[s]}',
    ];
    return Card(
      color: skema.primaryContainer,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Uang saya', style: teks.titleMedium?.copyWith(color: skema.onPrimaryContainer)),
            FittedBox(
              fit: BoxFit.scaleDown,
              alignment: Alignment.centerLeft,
              child: Text(
                Format.rupiah(r.totalDiterima),
                style: teks.displayMedium?.copyWith(fontWeight: FontWeight.bold, color: skema.onPrimaryContainer),
              ),
            ),
            Text(
              '${r.jumlahRumah} rumah${rincian.isEmpty ? '' : ' · ${rincian.join(' · ')}'}',
              style: teks.bodyLarge?.copyWith(color: skema.onPrimaryContainer),
            ),
            if (r.jumlahTertunda > 0)
              Text(
                'Termasuk ${r.jumlahTertunda} pencatatan yang belum terkirim.',
                style: TextStyle(color: skema.onPrimaryContainer),
              ),
          ],
        ),
      ),
    );
  }
}

class _KartuRekap extends StatelessWidget {
  const _KartuRekap(this.r);
  final RekapTugas r;

  @override
  Widget build(BuildContext context) {
    final teks = Theme.of(context).textTheme;
    Widget baris(String a, String b) => Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(
        children: [
          Expanded(child: Text(a, style: teks.bodyLarge)),
          Text(b, style: teks.bodyLarge?.copyWith(fontWeight: FontWeight.bold)),
        ],
      ),
    );
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Rekap di HP', style: teks.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            baris('Rumah tercatat (aktif)', '${r.jumlahRumah}'),
            for (final s in StatusPencatatan.values) baris('· ${s.label}', '${r.perStatus[s] ?? 0}'),
            baris('Input manual', '${r.jumlahInputManual}'),
            if (r.jumlahKonflik > 0) baris('Konflik (tidak dihitung)', '${r.jumlahKonflik}'),
            if (r.jumlahTertunda > 0) baris('Belum terkirim', '${r.jumlahTertunda}'),
            if (r.jumlahDitolak > 0) baris('Ditolak server', '${r.jumlahDitolak}'),
            const Divider(),
            baris('Total tagihan', Format.rupiah(r.totalTagihan)),
            baris('Total diterima', Format.rupiah(r.totalDiterima)),
          ],
        ),
      ),
    );
  }
}

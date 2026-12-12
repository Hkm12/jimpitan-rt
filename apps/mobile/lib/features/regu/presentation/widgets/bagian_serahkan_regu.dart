import 'dart:async';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';

import '../../../../core/network/galat_api.dart';
import '../../../../core/ui/komponen.dart';
import '../../../../core/ui/umpan_balik.dart';
import '../../../../core/utils/format.dart';
import '../../domain/ringkasan_regu.dart';
import '../providers/regu_provider.dart';

/// Penyerahan bersama regu (desain 2026-12-08): tombol Serahkan Regu aktif hanya setelah
/// semua rumah tercatat (dibayar atau KOSONG) dan tidak ada konflik; boleh ditekan anggota
/// mana pun. Setelah diserahkan, ada langkah OPSIONAL foto bersama regu (dokumentasi
/// kegiatan Karang Taruna — bisa dilewati, tidak pernah menghalangi penyerahan).
class BagianSerahkanRegu extends ConsumerStatefulWidget {
  const BagianSerahkanRegu({super.key, required this.regu, required this.tugasId, required this.onBerubah});

  final RingkasanRegu regu;
  final String tugasId;

  /// Dipanggil setelah serahan/foto berubah agar layar memuat ulang data server.
  final Future<void> Function() onBerubah;

  @override
  ConsumerState<BagianSerahkanRegu> createState() => _BagianSerahkanReguState();
}

class _BagianSerahkanReguState extends ConsumerState<BagianSerahkanRegu> {
  bool _proses = false;

  RingkasanRegu get _regu => widget.regu;

  Future<void> _serahkan() async {
    final s = _regu.ringkasan;
    final ya = await konfirmasi(
      context,
      judul: 'Serahkan regu sekarang?',
      isi:
          'Semua rumah sudah tercatat. Menekan tombol ini menyerahkan tugas SELURUH anggota regu sekaligus '
          '(${s.anggotaTotal} petugas, total ${Format.rupiah(s.totalDiterima)}). Uang diserahkan bersama saat kumpul '
          'di rumah bendahara. Pastikan semua anggota sudah absen pulang.',
      ya: 'Serahkan Regu',
    );
    if (!ya || !mounted) return;
    setState(() => _proses = true);
    try {
      await ref.read(reguRepositoryProvider).serahkanRegu(widget.tugasId);
      if (!mounted) return;
      unawaited(UmpanBalikSukses.bunyikan());
      await widget.onBerubah();
      if (!mounted) return;
      await _tawarkanFoto(setelahSerahkan: true);
    } on GalatApi catch (g) {
      if (mounted) tampilkanPesan(context, g.pesan, galat: true);
    } finally {
      if (mounted) setState(() => _proses = false);
    }
  }

  /// Langkah foto selalu opsional: dialog sukses menawarkan ambil foto atau lewati.
  Future<void> _tawarkanFoto({required bool setelahSerahkan}) async {
    final ambil = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        icon: const Icon(Icons.check_circle, color: Colors.green, size: 40),
        title: Text(setelahSerahkan ? 'Regu sudah diserahkan' : 'Foto dokumentasi regu'),
        content: const Text(
          'Mau sekalian foto bersama regu untuk dokumentasi Karang Taruna? Boleh dilewati — '
          'foto hanya dokumentasi kegiatan, bukan syarat apa pun.',
        ),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(false), child: const Text('Lewati')),
          FilledButton(onPressed: () => Navigator.of(ctx).pop(true), child: const Text('Ambil foto')),
        ],
      ),
    );
    if (ambil == true && mounted) await _ambilDanUnggahFoto();
  }

  Future<void> _ambilDanUnggahFoto() async {
    final berkas = await ImagePicker().pickImage(
      source: ImageSource.camera,
      maxWidth: 1600,
      maxHeight: 1600,
      imageQuality: 80,
    );
    if (berkas == null || !mounted) return;
    setState(() => _proses = true);
    try {
      await ref.read(reguRepositoryProvider).unggahFotoRegu(widget.tugasId, berkas.path);
      if (!mounted) return;
      tampilkanPesan(context, 'Foto regu tersimpan sebagai dokumentasi.');
      await widget.onBerubah();
    } on GalatApi catch (g) {
      if (mounted) tampilkanPesan(context, g.pesan, galat: true);
    } finally {
      if (mounted) setState(() => _proses = false);
    }
  }

  Future<void> _lihatFoto() async {
    try {
      final byte = await ref.read(reguRepositoryProvider).ambilFotoRegu(widget.tugasId);
      if (!mounted) return;
      await showDialog<void>(
        context: context,
        builder: (ctx) => AlertDialog(
          title: const Text('Foto dokumentasi regu'),
          content: Image.memory(Uint8List.fromList(byte), fit: BoxFit.contain),
          actions: [TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Tutup'))],
        ),
      );
    } on GalatApi catch (g) {
      if (mounted) tampilkanPesan(context, g.pesan, galat: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final teks = Theme.of(context).textTheme;
    final s = _regu.ringkasan;
    final serahan = _regu.serahan;
    final semuaSerah = s.anggotaTotal > 0 && s.anggotaSudahSerah >= s.anggotaTotal;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Serahkan Regu', style: teks.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
            const SizedBox(height: 4),
            if (serahan != null) ...[
              Text(
                'Sudah diserahkan bersama oleh ${serahan.petugas.nama}'
                '${serahan.dibuatAt != null ? ' · ${Format.jamWib(serahan.dibuatAt!)}' : ''} '
                'dengan total ${Format.rupiah(serahan.totalTercatat)}. Menunggu verifikasi bendahara.',
              ),
              const SizedBox(height: 8),
              _barisFoto(adaFoto: serahan.adaFoto),
            ] else if (semuaSerah) ...[
              const Text('Semua anggota sudah menyerahkan tugasnya. Menunggu verifikasi bendahara.'),
              const SizedBox(height: 8),
              _barisFoto(adaFoto: false),
            ] else if (s.bisaSerahkan) ...[
              const Text('Semua rumah sudah tercatat. Regu siap diserahkan — boleh oleh anggota mana pun.'),
              const SizedBox(height: 8),
              FilledButton.icon(
                onPressed: _proses ? null : _serahkan,
                icon: const Icon(Icons.groups),
                label: Text(_proses ? 'Menyerahkan…' : 'Serahkan Regu'),
              ),
            ] else ...[
              Text(
                s.jumlahKonflik > 0
                    ? 'Masih ada pencatatan yang konflik. Serahkan Regu menunggu keputusan Admin.'
                    : 'Tombol aktif setelah semua rumah tercatat (dibayar atau kosong). '
                          'Sisa ${s.belumDitarik} rumah lagi.',
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _barisFoto({required bool adaFoto}) {
    if (adaFoto) {
      return OutlinedButton.icon(
        onPressed: _proses ? null : _lihatFoto,
        icon: const Icon(Icons.photo_camera_outlined),
        label: const Text('Lihat foto regu'),
      );
    }
    return OutlinedButton.icon(
      onPressed: _proses ? null : () => _tawarkanFoto(setelahSerahkan: false),
      icon: const Icon(Icons.add_a_photo_outlined),
      label: const Text('Tambah foto regu (opsional)'),
    );
  }
}

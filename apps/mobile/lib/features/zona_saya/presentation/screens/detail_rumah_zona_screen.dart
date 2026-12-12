import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/network/galat_api.dart';
import '../../../../core/ui/komponen.dart';
import '../../../../core/utils/format.dart';
import '../../../pencatatan/domain/aturan_pencatatan.dart';
import '../../domain/zona_saya.dart';
import '../providers/zona_saya_provider.dart';
import '../widgets/keterangan_tunggakan.dart';

/// Rincian satu rumah di Zona Saya: target, terkumpul, kurang, dan riwayat pembayaran
/// per minggu bulan berjalan — semuanya angka RESMI (sudah diverifikasi). Hanya-baca;
/// mencatat tetap lewat scan QR.
class DetailRumahZonaScreen extends ConsumerWidget {
  const DetailRumahZonaScreen({super.key, required this.rumahId});

  final String rumahId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final detail = ref.watch(detailRumahZonaProvider(rumahId));
    return Scaffold(
      appBar: AppBar(title: const Text('Rincian Rumah')),
      body: switch (detail) {
        AsyncData(:final value) => _isi(context, value),
        AsyncError(:final error) => Padding(
          padding: const EdgeInsets.all(16),
          child: Spanduk(
            error is GalatJaringan
                ? 'Rincian memerlukan koneksi internet. ${error.pesan}'
                : error is GalatServer && error.status == 404
                ? 'Rumah ini tidak ada di zona Anda.'
                : 'Gagal memuat rincian: $error',
            galat: true,
          ),
        ),
        _ => const Center(child: CircularProgressIndicator()),
      },
    );
  }

  Widget _isi(BuildContext context, DetailRumahZona d) {
    final teks = Theme.of(context).textTheme;
    final skema = Theme.of(context).colorScheme;
    final r = d.rumah;
    Widget baris(String a, String b, {bool tebal = false}) => Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(
        children: [
          Expanded(child: Text(a, style: teks.bodyLarge)),
          Text(b, style: teks.bodyLarge?.copyWith(fontWeight: tebal ? FontWeight.bold : FontWeight.normal)),
        ],
      ),
    );
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text(
          '${r.kodeRumah}${r.namaKepalaKeluarga == null ? '' : ' · ${r.namaKepalaKeluarga}'}',
          style: teks.headlineSmall?.copyWith(fontWeight: FontWeight.bold),
        ),
        if (r.alamat != null) Text(r.alamat!, style: teks.bodyLarge),
        const SizedBox(height: 12),
        Card(
          color: r.lunas ? skema.primaryContainer : null,
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                baris('Target bulan ini', Format.rupiah(r.target)),
                if (r.saldoAwal > 0) baris('Kredit bulan lalu', Format.rupiah(r.saldoAwal)),
                baris('Terbayar bulan ini', Format.rupiah(r.terbayarBulanIni)),
                const Divider(),
                baris('Total', Format.rupiah(r.total), tebal: true),
                if (r.lunas)
                  Padding(
                    padding: const EdgeInsets.only(top: 6),
                    child: Lencana(
                      r.status == 'lunas_terverifikasi' ? 'LUNAS — sudah disahkan Admin' : 'LUNAS',
                      warna: skema.primary,
                      ikon: Icons.verified,
                    ),
                  )
                else
                  Padding(
                    padding: const EdgeInsets.only(top: 6),
                    child: Text(
                      'Kurang ${Format.rupiah(r.kurang)} lagi untuk lunas bulan ini.',
                      style: teks.titleMedium?.copyWith(fontWeight: FontWeight.bold),
                    ),
                  ),
                KeteranganTunggakan(r.keterangan),
              ],
            ),
          ),
        ),
        const SizedBox(height: 8),
        Spanduk(
          d.dataResmiSampai == null
              ? 'Belum ada penarikan terverifikasi di zona ini.'
              : 'Data resmi s.d. penarikan ${Format.tanggal(d.dataResmiSampai!)} yang sudah diverifikasi. '
                    'Penarikan terbaru yang belum diverifikasi Admin belum termasuk.',
          ikon: Icons.verified_outlined,
        ),
        const SizedBox(height: 16),
        Text('Riwayat bulan ini', style: teks.titleLarge),
        const SizedBox(height: 8),
        if (d.riwayat.isEmpty)
          Text('Belum ada pembayaran terverifikasi bulan ini.', style: TextStyle(color: skema.outline))
        else
          for (final w in d.riwayat) ...[
            Card(
              child: ListTile(
                contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
                title: Text(
                  [
                    if (w.tanggalTugas != null) Format.tanggal(w.tanggalTugas!),
                    if (w.periodeKode.isNotEmpty) w.periodeKode,
                  ].join(' · '),
                  style: const TextStyle(fontWeight: FontWeight.bold),
                ),
                subtitle: Text(
                  [
                    StatusPencatatan.cobaDariNilai(w.status)?.label ?? w.status,
                    if (w.petugasNama != null) 'ditarik oleh ${w.petugasNama}',
                  ].join(' · '),
                ),
                trailing: Text(
                  Format.rupiah(w.nominalDiterima),
                  style: teks.titleMedium?.copyWith(fontWeight: FontWeight.bold),
                ),
              ),
            ),
            const SizedBox(height: 8),
          ],
      ],
    );
  }
}

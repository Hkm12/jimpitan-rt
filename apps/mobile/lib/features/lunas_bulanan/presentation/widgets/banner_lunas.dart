import 'package:flutter/material.dart';

import '../../../../core/utils/format.dart';
import '../../domain/status_lunas.dart';

/// Banner status lunas bulanan rumah di form pencatatan.
///
/// - Lunas: banner hijau besar "SUDAH LUNAS — `bulan`" (+ status verifikasi Admin dan
///   saldo bulan depan bila ada), agar petugas tidak menagih dua kali.
/// - Belum: kartu progres "RpX / RpTarget" bulan berjalan dengan progress bar.
class BannerLunas extends StatelessWidget {
  const BannerLunas(this.status, {super.key});

  final StatusLunasRumah status;

  @override
  Widget build(BuildContext context) => status.lunas ? _bannerLunas(context) : _kartuProgres(context);

  Widget _bannerLunas(BuildContext context) {
    final gelap = Theme.of(context).brightness == Brightness.dark;
    final latar = gelap ? const Color(0xFF14532D) : const Color(0xFFDCFCE7);
    final depan = gelap ? const Color(0xFFBBF7D0) : const Color(0xFF14532D);
    final teks = Theme.of(context).textTheme;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: latar, borderRadius: BorderRadius.circular(14)),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(Icons.verified, size: 36, color: depan),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'SUDAH LUNAS — ${status.namaBulan}',
                  style: teks.titleLarge?.copyWith(color: depan, fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 4),
                Text(
                  status.terverifikasi
                      ? 'Sudah diverifikasi Admin. Tagihan bulan ini selesai.'
                      : 'Sudah mencapai target ${Format.rupiah(status.target)} (menunggu verifikasi Admin).',
                  style: TextStyle(color: depan, fontSize: 15),
                ),
                if (status.saldoBulanDepan > 0) ...[
                  const SizedBox(height: 4),
                  Text(
                    'Saldo ${status.namaBulanDepan}: ${Format.rupiah(status.saldoBulanDepan)}',
                    style: TextStyle(color: depan, fontSize: 15, fontWeight: FontWeight.w700),
                  ),
                ],
                const SizedBox(height: 4),
                Text(
                  'Pembayaran baru akan dicatat untuk ${status.namaBulanDepan}.',
                  style: TextStyle(color: depan, fontSize: 14),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _kartuProgres(BuildContext context) {
    final teks = Theme.of(context).textTheme;
    final persen = (status.pecahanProgres * 100).round();
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(child: Text('Jimpitan ${status.namaBulan}', style: teks.titleMedium)),
                Text('$persen%', style: teks.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
              ],
            ),
            const SizedBox(height: 6),
            Text(status.teksProgres, style: teks.headlineSmall?.copyWith(fontWeight: FontWeight.bold)),
            const SizedBox(height: 10),
            LinearProgressIndicator(
              value: status.pecahanProgres,
              minHeight: 12,
              borderRadius: BorderRadius.circular(6),
            ),
            if (status.saldoAwal > 0) ...[
              const SizedBox(height: 8),
              Text(
                'Termasuk saldo bulan lalu ${Format.rupiah(status.saldoAwal)}.',
                style: teks.bodyMedium,
              ),
            ],
          ],
        ),
      ),
    );
  }
}

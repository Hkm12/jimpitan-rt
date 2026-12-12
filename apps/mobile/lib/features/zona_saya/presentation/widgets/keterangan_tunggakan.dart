import 'package:flutter/material.dart';

/// Baris-baris kecil keterangan tunggakan/kredit/pemutihan dari server, di bawah
/// status bulan ini (Zona Saya & Rekap Bulanan, daftar maupun rincian). Status
/// bulan ini tetap yang paling menonjol; keterangan hanya catatan pendukung.
/// Kosong → tidak merender apa pun (tampilan lama tidak berubah).
class KeteranganTunggakan extends StatelessWidget {
  const KeteranganTunggakan(this.keterangan, {super.key, this.ukuranFont = 13, this.rataTengah = false});

  final List<String> keterangan;
  final double ukuranFont;

  /// Untuk sel Keterangan tabel Rekap Bulanan yang chip statusnya di tengah.
  final bool rataTengah;

  @override
  Widget build(BuildContext context) {
    if (keterangan.isEmpty) return const SizedBox.shrink();
    final gaya = TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant, fontSize: ukuranFont, height: 1.3);
    return Padding(
      padding: const EdgeInsets.only(top: 4),
      child: Column(
        crossAxisAlignment: rataTengah ? CrossAxisAlignment.center : CrossAxisAlignment.start,
        children: [
          for (final k in keterangan) Text(k, style: gaya, textAlign: rataTengah ? TextAlign.center : TextAlign.start),
        ],
      ),
    );
  }
}

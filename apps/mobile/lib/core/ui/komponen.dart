import 'package:flutter/material.dart';

/// Komponen UI umum.

void tampilkanPesan(BuildContext context, String pesan, {bool galat = false}) {
  final skema = Theme.of(context).colorScheme;
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(
      SnackBar(
        content: Text(pesan, style: TextStyle(color: galat ? skema.onErrorContainer : null, fontSize: 16)),
        backgroundColor: galat ? skema.errorContainer : null,
        duration: Duration(seconds: galat ? 6 : 3),
      ),
    );
}

Future<bool> konfirmasi(
  BuildContext context, {
  required String judul,
  required String isi,
  String ya = 'Ya',
  String batal = 'Batal',
  bool berbahaya = false,
}) async {
  final hasil = await showDialog<bool>(
    context: context,
    builder: (c) => AlertDialog(
      title: Text(judul),
      content: Text(isi),
      actions: [
        TextButton(onPressed: () => Navigator.pop(c, false), child: Text(batal)),
        FilledButton(
          style: berbahaya ? FilledButton.styleFrom(backgroundColor: Theme.of(c).colorScheme.error) : null,
          onPressed: () => Navigator.pop(c, true),
          child: Text(ya),
        ),
      ],
    ),
  );
  return hasil ?? false;
}

Future<void> infoDialog(BuildContext context, {required String judul, required String isi}) => showDialog<void>(
  context: context,
  builder: (c) => AlertDialog(
    title: Text(judul),
    content: Text(isi),
    actions: [FilledButton(onPressed: () => Navigator.pop(c), child: const Text('Mengerti'))],
  ),
);

/// Label kecil berwarna untuk status.
class Lencana extends StatelessWidget {
  const Lencana(this.teks, {super.key, this.warna, this.ikon});

  final String teks;
  final Color? warna;
  final IconData? ikon;

  @override
  Widget build(BuildContext context) {
    final skema = Theme.of(context).colorScheme;
    final w = warna ?? skema.secondary;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: w.withValues(alpha: 0.18),
        border: Border.all(color: w, width: 1.2),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (ikon != null) ...[Icon(ikon, size: 16, color: w), const SizedBox(width: 4)],
          Text(
            teks,
            style: TextStyle(color: w, fontWeight: FontWeight.w700, fontSize: 13),
          ),
        ],
      ),
    );
  }
}

/// Banner peringatan/info di dalam halaman.
class Spanduk extends StatelessWidget {
  const Spanduk(this.teks, {super.key, this.galat = false, this.ikon});

  final String teks;
  final bool galat;
  final IconData? ikon;

  @override
  Widget build(BuildContext context) {
    final skema = Theme.of(context).colorScheme;
    final latar = galat ? skema.errorContainer : skema.tertiaryContainer;
    final depan = galat ? skema.onErrorContainer : skema.onTertiaryContainer;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(color: latar, borderRadius: BorderRadius.circular(12)),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(ikon ?? (galat ? Icons.error_outline : Icons.info_outline), color: depan),
          const SizedBox(width: 10),
          Expanded(
            child: Text(teks, style: TextStyle(color: depan, fontSize: 15)),
          ),
        ],
      ),
    );
  }
}

/// Tampilan saat data async gagal dimuat.
class GalatMuat extends StatelessWidget {
  const GalatMuat(this.galat, {super.key});
  final Object galat;

  @override
  Widget build(BuildContext context) =>
      Padding(padding: const EdgeInsets.all(16), child: Spanduk('Gagal memuat data: $galat', galat: true));
}

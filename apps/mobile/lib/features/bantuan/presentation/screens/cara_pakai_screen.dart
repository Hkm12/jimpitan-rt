import 'package:flutter/material.dart';

/// Cara Pakai (desain 2026-12-08): panduan ringkas 4 langkah di dalam aplikasi,
/// memakai ikon besar + teks pendek agar mudah diikuti petugas baru.
class CaraPakaiScreen extends StatelessWidget {
  const CaraPakaiScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final teks = Theme.of(context).textTheme;
    const langkah = <(IconData, String, String)>[
      (
        Icons.login,
        '1. Absen masuk',
        'Begitu tiba untuk bertugas, absen masuk dari kartu jadwal di Beranda. Tanpa absen masuk, '
            'pencatatan tidak bisa dilakukan. Absen masuk ditutup setelah regu diserahkan, jadi jangan menunda.',
      ),
      (
        Icons.qr_code_scanner,
        '2. Datangi rumah & scan QR',
        'Datangi rumah warga lalu pindai stiker QR-nya. Pemindaian hanya dari kamera langsung — foto QR '
            'dari galeri tidak bisa dipakai. Tempat gelap? Nyalakan senter di layar pindai. Rumah tanpa QR '
            'yang terbaca bisa dicatat manual dari Daftar Rumah, dengan catatan alasannya.',
      ),
      (
        Icons.payments_outlined,
        '3. Catat nominalnya',
        'Isi uang yang diterima, atau pakai tombol preset kelipatan Rp2.000. Rumah kosong atau tidak ada '
            'orang: pilih "Kosong (Rp 0)" supaya rumah tetap tercatat sudah didatangi. Salah catat? Ubah '
            'atau batalkan dari menu Riwayat — selama regu belum diserahkan.',
      ),
      (
        Icons.groups_outlined,
        '4. Serahkan bersama regu',
        'Setelah semua rumah selesai ditarik dan semua anggota sudah absen pulang, SATU anggota menekan '
            '"Serahkan Regu" di layar Rekap Regu — tugas seluruh anggota terkirim sekaligus. Uang diserahkan '
            'bersama saat kumpul di rumah bendahara. Boleh sekalian foto bersama regu sebagai dokumentasi '
            '(opsional, bisa dilewati).',
      ),
    ];

    return Scaffold(
      appBar: AppBar(title: const Text('Cara Pakai')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          for (final (ikon, judul, isi) in langkah) ...[
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Icon(ikon, size: 40, color: Theme.of(context).colorScheme.primary),
                    const SizedBox(width: 16),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(judul, style: teks.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
                          const SizedBox(height: 4),
                          Text(isi, style: teks.bodyMedium),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 12),
          ],
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Soal kehadiran', style: teks.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
                  const SizedBox(height: 4),
                  const Text(
                    'Kehadiran dihitung dari absen masuk DAN minimal menarik 1 rumah malam itu. Bila Anda hadir '
                    'tetapi malam itu tidak menarik satu rumah pun, sampaikan ke bendahara saat kumpul setor — '
                    'bendahara yang mengonfirmasi kehadiran Anda di sistem.',
                  ),
                  const SizedBox(height: 12),
                  Text('Soal sinkronisasi', style: teks.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
                  const SizedBox(height: 4),
                  const Text(
                    'Tulisan "Tertunda" artinya catatan masih tersimpan di HP dan akan terkirim otomatis begitu '
                    'ada internet. "Terkirim" artinya sudah diterima server. Jangan hapus aplikasi selama masih '
                    'ada yang tertunda.',
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

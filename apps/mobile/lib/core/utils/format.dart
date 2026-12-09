import 'package:intl/intl.dart';

import 'waktu.dart';

/// Format tampilan Bahasa Indonesia (locale id_ID). Panggil
/// `initializeDateFormatting('id_ID')` sekali saat aplikasi dimulai.
abstract final class Format {
  static final NumberFormat _rupiah = NumberFormat.currency(locale: 'id_ID', symbol: 'Rp ', decimalDigits: 0);
  static final NumberFormat _angka = NumberFormat.decimalPattern('id_ID');

  /// `2000` → `Rp 2.000`. Uang selalu bilangan bulat rupiah (A-02).
  static String rupiah(int nilai) => _rupiah.format(nilai);

  /// `12500` → `12.500`.
  static String angka(int nilai) => _angka.format(nilai);

  /// Mengurai input rupiah bebas format (`Rp 2.000`, `2000`, `2.000`) menjadi int.
  /// Mengembalikan null bila tidak berisi angka.
  static int? uraiRupiah(String teks) {
    final digit = teks.replaceAll(RegExp(r'[^0-9]'), '');
    if (digit.isEmpty) return null;
    return int.tryParse(digit);
  }

  /// `Senin, 16 Nov 2026 20.41 WIB`
  static String tanggalJamWib(DateTime waktu) =>
      '${DateFormat('EEEE, d MMM y HH.mm', 'id_ID').format(keWib(waktu))} WIB';

  /// `20.41 WIB`
  static String jamWib(DateTime waktu) => '${DateFormat('HH.mm', 'id_ID').format(keWib(waktu))} WIB';

  /// `20:41 WIB` — format jam pada dialog "Sudah dicatat oleh … pukul …".
  static String jamMenitWib(DateTime waktu) => '${DateFormat('HH:mm', 'id_ID').format(keWib(waktu))} WIB';

  /// `20:41:05` (WIB) — label "Diperbarui …" layar regu.
  static String jamDetikWib(DateTime waktu) => DateFormat('HH:mm:ss', 'id_ID').format(keWib(waktu));

  /// `Senin, 16 November 2026` dari tanggal `YYYY-MM-DD`.
  static String tanggal(String tanggal) => DateFormat('EEEE, d MMMM y', 'id_ID').format(DateTime.parse(tanggal));

  /// `16 Nov` dari tanggal `YYYY-MM-DD`.
  static String tanggalPendek(String tanggal) => DateFormat('d MMM', 'id_ID').format(DateTime.parse(tanggal));

  /// `November 2026` dari kunci bulan `YYYY-MM` (dipakai status lunas bulanan).
  static String namaBulan(String bulan) {
    final p = bulan.split('-');
    return DateFormat('MMMM yyyy', 'id_ID').format(DateTime(int.parse(p[0]), int.parse(p[1])));
  }

  /// Kunci bulan berikutnya: `2026-11` → `2026-12`; `2026-12` → `2027-01`.
  static String bulanBerikutnya(String bulan) {
    final p = bulan.split('-');
    final dt = DateTime(int.parse(p[0]), int.parse(p[1]) + 1);
    return '${dt.year.toString().padLeft(4, '0')}-${dt.month.toString().padLeft(2, '0')}';
  }

  /// Waktu relatif singkat untuk indikator sinkron.
  static String relatif(DateTime waktu, DateTime sekarang) {
    final selisih = sekarang.difference(waktu);
    if (selisih.inSeconds < 60) return 'baru saja';
    if (selisih.inMinutes < 60) return '${selisih.inMinutes} menit lalu';
    if (selisih.inHours < 24) return '${selisih.inHours} jam lalu';
    return tanggalJamWib(waktu);
  }
}

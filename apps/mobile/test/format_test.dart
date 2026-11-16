import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:jimpitan_petugas/core/utils/format.dart';
import 'package:jimpitan_petugas/core/utils/waktu.dart';

void main() {
  setUpAll(() => initializeDateFormatting('id_ID'));

  group('rupiah', () {
    test('format bilangan bulat dengan titik ribuan', () {
      expect(Format.rupiah(2000), 'Rp 2.000');
      expect(Format.rupiah(0), 'Rp 0');
      expect(Format.rupiah(1250000), 'Rp 1.250.000');
      expect(Format.angka(12500), '12.500');
    });

    test('mengurai input bebas format', () {
      expect(Format.uraiRupiah('Rp 2.000'), 2000);
      expect(Format.uraiRupiah('1500'), 1500);
      expect(Format.uraiRupiah(''), isNull);
      expect(Format.uraiRupiah('abc'), isNull);
    });
  });

  group('waktu WIB', () {
    final utc = DateTime.utc(2026, 11, 16, 17, 30, 5); // 00:30 WIB tanggal 17

    test('tanggal & ISO memakai zona Asia/Jakarta', () {
      expect(tanggalWib(utc), '2026-11-17');
      expect(isoWib(utc), '2026-11-17T00:30:05+07:00');
      expect(parseWaktu('2026-11-17T00:30:05+07:00'), utc);
      expect(parseWaktu(null), isNull);
    });

    test('geser tanggal melewati batas bulan', () {
      expect(geserTanggal('2026-11-30', 1), '2026-12-01');
      expect(geserTanggal('2026-12-01', -1), '2026-11-30');
    });

    test('format tampilan Bahasa Indonesia', () {
      expect(Format.jamWib(utc), '00.30 WIB');
      expect(Format.tanggal('2026-11-16'), 'Senin, 16 November 2026');
      expect(Format.tanggalJamWib(utc), startsWith('Selasa, 17 Nov 2026'));
    });
  });
}

import 'package:flutter_test/flutter_test.dart';
import 'package:jimpitan_petugas/core/sync/backoff.dart';
import 'package:jimpitan_petugas/core/sync/waktu_server.dart';
import 'package:jimpitan_petugas/features/absensi/domain/aturan_absensi.dart';

void main() {
  group('offset waktu server', () {
    test('memakai titik tengah RTT', () {
      // HP mengirim pada t=1000, menerima pada t=1400 → titik tengah 1200; server 5200 → offset 4000.
      expect(hitungOffsetServerMs(epochMsServer: 5200, kirimMs: 1000, terimaMs: 1400), 4000);
      // Jam HP lebih cepat dari server → offset negatif.
      expect(hitungOffsetServerMs(epochMsServer: 1000, kirimMs: 3000, terimaMs: 3000), -2000);
    });

    test('estimasi waktu server = waktu HP + offset (null dianggap 0)', () {
      final hp = DateTime.utc(2026, 11, 16, 12, 58);
      expect(estimasiWaktuServer(hp, 4200), DateTime.utc(2026, 11, 16, 12, 58, 4, 200));
      expect(estimasiWaktuServer(hp, null), hp);
    });

    test('waktu absensi offline dibatasi tidak melewati waktu server saat diterima', () {
      final hp = DateTime.utc(2026, 11, 16, 13);
      final server = DateTime.utc(2026, 11, 16, 13, 0, 2);
      expect(
        waktuAbsensiOffline(waktuPerangkat: hp, offsetServerMs: 1000, waktuServerSaatDiterima: server),
        DateTime.utc(2026, 11, 16, 13, 0, 1),
      );
      expect(waktuAbsensiOffline(waktuPerangkat: hp, offsetServerMs: 60000, waktuServerSaatDiterima: server), server);
    });
  });

  group('aturan tanggal absensi (A-88)', () {
    test('boleh pada tanggal tugas dan sehari sesudahnya (WIB)', () {
      // 23:30 WIB tanggal 16
      expect(
        periksaTanggalAbsensi(tanggalTugas: '2026-11-16', waktuServer: DateTime.utc(2026, 11, 16, 16, 30)),
        isNull,
      );
      // 01:00 WIB tanggal 17 (tugas malam)
      expect(periksaTanggalAbsensi(tanggalTugas: '2026-11-16', waktuServer: DateTime.utc(2026, 11, 16, 18)), isNull);
      // 01:00 WIB tanggal 18 → ditolak
      expect(
        periksaTanggalAbsensi(tanggalTugas: '2026-11-16', waktuServer: DateTime.utc(2026, 11, 17, 18)),
        contains('tanggal tugas (2026-11-16)'),
      );
      // Sebelum tanggal tugas → ditolak
      expect(periksaTanggalAbsensi(tanggalTugas: '2026-11-16', waktuServer: DateTime.utc(2026, 11, 15, 10)), isNotNull);
    });
  });

  group('backoff', () {
    test('eksponensial dan dibatasi maksimum', () {
      expect(jedaBackoff(0), Duration.zero);
      expect(jedaBackoff(1), const Duration(seconds: 30));
      expect(jedaBackoff(2), const Duration(minutes: 1));
      expect(jedaBackoff(3), const Duration(minutes: 2));
      expect(jedaBackoff(10), const Duration(minutes: 30));
      expect(jedaBackoff(1000), const Duration(minutes: 30));
    });
  });
}

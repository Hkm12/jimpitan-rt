import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:jimpitan_petugas/features/pencatatan/domain/aturan_pencatatan.dart';

/// Paritas dengan App\Modules\Jimpitan\Support\AturanPencatatan.
/// Fixture dibuat dari kode PHP backend: `php tool/buat_fixture_aturan.php`.
void main() {
  final kasus = (jsonDecode(File('test/fixtures/paritas_aturan_pencatatan.json').readAsStringSync()) as List)
      .cast<Map<String, dynamic>>();

  test('fixture paritas berisi semua kombinasi', () {
    expect(kasus.where((k) => k['jenis'] == 'saran'), hasLength(15));
    expect(kasus.where((k) => k['jenis'] == 'periksa'), hasLength(480));
  });

  test('sarankanStatus sama dengan backend untuk semua kombinasi', () {
    for (final k in kasus.where((k) => k['jenis'] == 'saran')) {
      expect(
        AturanPencatatan.sarankanStatus(k['tagihan'] as int, k['diterima'] as int).nilai,
        k['hasil'],
        reason: 'tagihan=${k['tagihan']} diterima=${k['diterima']}',
      );
    }
  });

  test('periksa menghasilkan galat & pesan yang sama dengan backend', () {
    for (final k in kasus.where((k) => k['jenis'] == 'periksa')) {
      final galat = AturanPencatatan.periksa(
        status: StatusPencatatan.dariNilai(k['status'] as String),
        tagihan: k['tagihan'] as int,
        diterima: k['diterima'] as int,
        metode: MetodeInput.dariNilai(k['metode'] as String),
        catatan: k['catatan'] as String?,
      );
      final harapan = (k['galat'] as Map).map((f, v) => MapEntry(f as String, (v as List).cast<String>()));
      expect(galat, harapan, reason: jsonEncode(k));
    }
  });

  group('contoh eksplisit A-21..A-23', () {
    test('belum bayar via QR tanpa catatan valid', () {
      expect(
        AturanPencatatan.periksa(
          status: StatusPencatatan.belumBayar,
          tagihan: 2000,
          diterima: 0,
          metode: MetodeInput.scanQr,
        ),
        isEmpty,
      );
    });

    test('kelebihan bayar tetap terkumpul tetapi wajib catatan (A-22)', () {
      expect(AturanPencatatan.sarankanStatus(2000, 3000), StatusPencatatan.terkumpul);
      final g = AturanPencatatan.periksa(
        status: StatusPencatatan.terkumpul,
        tagihan: 2000,
        diterima: 3000,
        metode: MetodeInput.scanQr,
      );
      expect(g['catatan'], ['Catatan wajib diisi karena nominal diterima berbeda dari tagihan.']);
    });

    test('input manual selalu wajib catatan', () {
      final g = AturanPencatatan.periksa(
        status: StatusPencatatan.terkumpul,
        tagihan: 2000,
        diterima: 2000,
        metode: MetodeInput.manual,
        catatan: '   ',
      );
      expect(g['catatan'], ['Catatan wajib diisi untuk pencatatan tanpa scan QR.']);
    });

    test('pilihan status untuk nominal 0: belum bayar atau tidak ada penghuni', () {
      expect(AturanPencatatan.pilihanStatus(2000, 0), [StatusPencatatan.belumBayar, StatusPencatatan.tidakAdaPenghuni]);
      expect(AturanPencatatan.pilihanStatus(2000, 1000), [StatusPencatatan.sebagian]);
      expect(AturanPencatatan.pilihanStatus(0, 0), contains(StatusPencatatan.terkumpul));
    });
  });
}

import 'package:drift/drift.dart' show DatabaseConnection;
import 'package:drift/native.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:jimpitan_petugas/core/database/app_database.dart';
import 'package:jimpitan_petugas/core/providers.dart';
import 'package:jimpitan_petugas/features/regu/domain/ringkasan_regu.dart';
import 'package:jimpitan_petugas/features/rumah/presentation/screens/daftar_rumah_screen.dart';
import 'package:jimpitan_petugas/features/zona_saya/domain/zona_saya.dart';

import 'pendukung/palsu.dart';
import 'pendukung/data_regu.dart';

void main() {
  setUpAll(() => initializeDateFormatting('id_ID'));

  group('rekap gabungan — parsing & pengurutan', () {
    test('absensi membaca dihitung_hadir & konfirmasi_manual; respons lama aman', () {
      final regu = RingkasanRegu.dariJson(responsRegu());
      expect(regu.anggotaSaya!.absensi!.dihitungHadir, isTrue);
      expect(regu.anggotaSaya!.absensi!.konfirmasiManual, isFalse);

      final lama = responsRegu();
      for (final a in (lama['anggota'] as List).cast<Map<String, dynamic>>()) {
        (a['absensi'] as Map<String, dynamic>).remove('dihitung_hadir');
        (a['absensi'] as Map<String, dynamic>).remove('konfirmasi_manual');
      }
      final reguLama = RingkasanRegu.dariJson(lama);
      expect(reguLama.anggotaSaya!.absensi!.dihitungHadir, isNull);
      expect(reguLama.anggotaSaya!.absensi!.konfirmasiManual, isFalse);
    });

    test('anggotaTerurut menaruh blok sendiri paling atas walau server menaruhnya terakhir', () {
      final data = responsRegu();
      final anggota = (data['anggota'] as List).cast<Map<String, dynamic>>();
      data['anggota'] = [anggota[1], anggota[0]]; // Siti dulu, Budi (saya) terakhir.
      final regu = RingkasanRegu.dariJson(data);
      expect(regu.anggotaTerurut.first.petugas.nama, 'Budi');
      expect(regu.anggotaTerurut.last.petugas.nama, 'Siti');
    });

    test('rumahOleh mengelompokkan rumah per pencatat; rumahBelumDitarik terpisah', () {
      final regu = RingkasanRegu.dariJson(responsRegu());
      expect(regu.rumahOleh('pt-budi').map((r) => r.kodeRumah), ['A-01']);
      expect(regu.rumahOleh('pt-siti').map((r) => r.kodeRumah), ['A-02']);
      expect(regu.rumahBelumDitarik.map((r) => r.kodeRumah), ['A-03']);
    });
  });

  group('Zona Saya — parsing domain', () {
    test('membaca zona, ringkasan, posisi rumah, dan penanda data resmi', () {
      final d = ZonaSayaData.dariJson(responsZonaSaya());
      expect(d.punyaZona, isTrue);
      expect(d.zonaNama, 'Blok A');
      expect(d.dataResmiSampai, '2026-11-14');
      expect(d.ringkasan.jumlahLunas, 1);
      expect(d.ringkasan.totalRumah, 2);
      expect(d.ringkasan.totalTerkumpul, 12000);
      final a01 = d.rumah.first;
      expect(a01.lunas, isFalse);
      expect(a01.kurang, 4000);
      expect(d.rumah.last.lunas, isTrue);
    });

    test('petugas tanpa zona: zona null terbaca aman', () {
      final d = ZonaSayaData.dariJson({
        'zona': null,
        'tahun': 2026,
        'bulan': 11,
        'target': 8000,
        'data_resmi_sampai': null,
        'ringkasan': {'total_rumah': 0, 'jumlah_lunas': 0, 'total_terkumpul': 0},
        'rumah': <Object>[],
      });
      expect(d.punyaZona, isFalse);
      expect(d.rumah, isEmpty);
    });

    test('saring menurut kode, nama KK, dan alamat', () {
      final d = ZonaSayaData.dariJson(responsZonaSaya());
      expect(saringRumahZona(d.rumah, 'ahmad').map((r) => r.kodeRumah), ['A-01']);
      expect(saringRumahZona(d.rumah, 'a-02').map((r) => r.kodeRumah), ['A-02']);
      expect(saringRumahZona(d.rumah, 'mawar').map((r) => r.kodeRumah), ['A-01']);
      expect(saringRumahZona(d.rumah, 'zzz'), isEmpty);
      expect(saringRumahZona(d.rumah, '').length, 2);
    });

    test('rincian membaca riwayat mingguan beserta pencatatnya', () {
      final d = DetailRumahZona.dariJson(responsZonaSayaRumah());
      expect(d.rumah.kodeRumah, 'A-01');
      expect(d.riwayat.length, 2);
      expect(d.riwayat.first.petugasNama, 'Budi');
      expect(d.riwayat.first.nominalDiterima, 2000);
    });
  });

  testWidgets('tab Rumah: beralih ke Zona Saya menampilkan posisi resmi & rincian rumah', (tester) async {
    final db = AppDatabase(DatabaseConnection(NativeDatabase.memory(), closeStreamsSynchronously: true));
    await tester.runAsync(() => isiDataDasar(db));
    final api = ApiPalsu();
    api.saatZonaSaya = () async => responsZonaSaya();
    api.saatZonaSayaRumah = (_) async => responsZonaSayaRumah();
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          databaseProvider.overrideWithValue(db),
          apiProvider.overrideWithValue(api),
          jamProvider.overrideWithValue(JamPalsu(waktuUji)),
        ],
        child: const MaterialApp(home: Scaffold(body: DaftarRumahScreen())),
      ),
    );
    for (var i = 0; i < 8; i++) {
      await tester.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 20)));
      await tester.pump();
    }

    await tester.tap(find.text('Zona Saya'));
    await tester.pump();
    for (var i = 0; i < 8; i++) {
      await tester.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 20)));
      await tester.pump();
    }

    expect(api.panggilan, contains('zona-saya'));
    expect(find.textContaining('Zona Blok A'), findsOneWidget);
    expect(find.textContaining('1 dari 2 rumah LUNAS'), findsOneWidget);
    expect(find.textContaining('Data resmi s.d. penarikan'), findsOneWidget);
    expect(find.text('Kurang Rp 4.000'), findsOneWidget);
    expect(find.text('LUNAS'), findsOneWidget);

    // Ketuk A-01 → rincian + riwayat mingguan dengan nama pencatat.
    await tester.tap(find.textContaining('A-01'));
    await tester.pump();
    for (var i = 0; i < 8; i++) {
      await tester.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 20)));
      await tester.pump();
    }
    expect(api.panggilan, contains('zona-saya.rumah'));
    expect(find.textContaining('Kurang Rp 4.000 lagi'), findsOneWidget);
    expect(find.textContaining('ditarik oleh Budi'), findsOneWidget);
    expect(find.textContaining('ditarik oleh Siti'), findsOneWidget);

    await tester.runAsync(db.close);
  });
}

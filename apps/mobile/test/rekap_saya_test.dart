import 'dart:convert';

import 'package:drift/drift.dart' show DatabaseConnection;
import 'package:drift/native.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:jimpitan_petugas/core/database/app_database.dart';
import 'package:jimpitan_petugas/core/network/galat_api.dart';
import 'package:jimpitan_petugas/core/providers.dart';
import 'package:jimpitan_petugas/core/sync/meta_sync_repository.dart';
import 'package:jimpitan_petugas/features/rekap_saya/data/rekap_saya_repository.dart';
import 'package:jimpitan_petugas/features/rekap_saya/domain/rekap_saya.dart';
import 'package:jimpitan_petugas/features/rekap_saya/presentation/screens/rekap_saya_screen.dart';
import 'package:jimpitan_petugas/features/rekap_saya/presentation/widgets/peringatan_denda.dart';

import 'pendukung/palsu.dart';

/// Bentuk respons `GET /mobile/rekap-saya` (DendaTest::test_hp_petugas_menampilkan_rekap_absensi_dan_tunggakan_denda).
Map<String, dynamic> responsRekapSaya({int tunggakan = 10000}) => {
  'dari': '2026-08-16',
  'sampai': '2026-11-30',
  'kehadiran': {
    'jumlah_jadwal': 3,
    'hadir': 1,
    'tidak_hadir': 2,
    'dibatalkan': 1,
    'akan_datang': 1,
    'persen_hadir': 33,
  },
  'denda': {
    'jumlah_belum_dibayar': tunggakan > 0 ? 1 : 0,
    'total_belum_dibayar': tunggakan,
    'total_lunas': 0,
    'jumlah_dibebaskan': 1,
  },
  'riwayat': [
    {
      'jadwal_id': 'j4',
      'tanggal_tugas': '2026-11-28',
      'periode': '2026-W48',
      'regu': null,
      'status': 'akan_datang',
      'waktu_masuk': null,
      'waktu_pulang': null,
      'absen_offline': false,
      'denda': null,
    },
    {
      'jadwal_id': 'j3',
      'tanggal_tugas': '2026-11-21',
      'periode': '2026-W47',
      'regu': 'Blok A',
      'status': 'hadir',
      'waktu_masuk': '2026-11-21T19:30:00+07:00',
      'waktu_pulang': '2026-11-21T22:00:00+07:00',
      'absen_offline': true,
      'denda': null,
    },
    {
      'jadwal_id': 'j2',
      'tanggal_tugas': '2026-11-16',
      'periode': '2026-W47',
      'regu': 'Blok A',
      'status': 'tidak_hadir',
      'waktu_masuk': null,
      'waktu_pulang': null,
      'absen_offline': false,
      'denda': {'id': 'd1', 'nominal': 10000, 'status': 'belum_dibayar', 'dibayar_at': null, 'alasan_bebas': null},
    },
    {
      'jadwal_id': 'j1',
      'tanggal_tugas': '2026-11-09',
      'periode': '2026-W46',
      'regu': 'Blok A',
      'status': 'tidak_hadir',
      'waktu_masuk': null,
      'waktu_pulang': null,
      'absen_offline': false,
      'denda': {'id': 'd0', 'nominal': 10000, 'status': 'dibebaskan', 'dibayar_at': null, 'alasan_bebas': 'Sakit'},
    },
  ],
  'waktu_server': '2026-11-16T20:00:00+07:00',
};

void main() {
  setUpAll(() => initializeDateFormatting('id_ID'));

  test('parsing respons rekap-saya & label status', () {
    final r = RekapSaya.dariJson(responsRekapSaya());
    expect([r.kehadiran.hadir, r.kehadiran.tidakHadir, r.kehadiran.persenHadir], [1, 2, 33]);
    expect(r.denda.totalBelumDibayar, 10000);
    expect(r.denda.adaTunggakan, isTrue);
    expect(r.riwayat.map((j) => j.labelStatus), ['Akan datang', 'Hadir', 'Tidak hadir', 'Tidak hadir']);
    expect(r.riwayat[1].absenOffline, isTrue);
    expect(r.riwayat[1].waktuMasuk, DateTime.utc(2026, 11, 21, 12, 30));
    expect(r.riwayat[2].denda!.labelStatus, 'Belum dibayar');
    expect(r.riwayat[3].denda!.alasanBebas, 'Sakit');
    expect(StatusKehadiran.label('dibatalkan'), 'Jadwal dibatalkan');
    expect(StatusDenda.label('lunas'), 'Lunas');

    final kosong = RekapSaya.dariJson(const {});
    expect(kosong.riwayat, isEmpty);
    expect(kosong.kehadiran.persenHadir, isNull);
    expect(kosong.denda.adaTunggakan, isFalse);
  });

  group('cache rekap-saya', () {
    late AppDatabase db;
    late ApiPalsu api;
    late JamPalsu jam;
    late RekapSayaRepository repo;

    setUp(() {
      db = dbUji();
      api = ApiPalsu();
      jam = JamPalsu(waktuUji);
      repo = RekapSayaRepository(api: api, meta: MetaSyncRepository(db), jam: jam);
    });
    tearDown(() => db.close());

    test('online disimpan; offline memakai cache dengan waktu ambil asli; tanpa cache → galat', () async {
      await expectLater(repo.muat(), throwsA(isA<GalatJaringan>()));

      api.saatRekapSaya = () async => responsRekapSaya();
      final h1 = await repo.muat();
      expect(h1.dariCache, isFalse);

      jam.maju(const Duration(hours: 2));
      api.saatRekapSaya = () async => throw const GalatJaringan();
      final h2 = await repo.muat();
      expect([h2.dariCache, h2.diambilAt.isAtSameMomentAs(waktuUji)], [true, true]);
      expect(h2.rekap.denda.totalBelumDibayar, 10000);

      api.saatRekapSaya = () async => throw const GalatServer(status: 403, kode: 'X', pesan: 'tidak boleh');
      await expectLater(repo.muat(), throwsA(isA<GalatServer>()));

      await db.kosongkanSemua();
      expect(await repo.bacaCache(), isNull, reason: 'cache ikut dibersihkan saat ganti akun');
    });
  });

  group('tampilan', () {
    Future<(AppDatabase, ApiPalsu)> pasang(WidgetTester tester, Widget layar, {Map<String, dynamic>? cache}) async {
      final db = AppDatabase(DatabaseConnection(NativeDatabase.memory(), closeStreamsSynchronously: true));
      if (cache != null) {
        await tester.runAsync(
          () =>
              MetaSyncRepository(db)
                  .tulis(KunciMeta.rekapSaya, jsonEncode({'diambil_at': waktuUji.toIso8601String(), 'data': cache})),
        );
      }
      final api = ApiPalsu();
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            databaseProvider.overrideWithValue(db),
            apiProvider.overrideWithValue(api),
            jamProvider.overrideWithValue(JamPalsu(waktuUji)),
          ],
          child: MaterialApp(home: Scaffold(body: layar)),
        ),
      );
      return (db, api);
    }

    Future<void> tunggu(WidgetTester tester) async {
      for (var i = 0; i < 6; i++) {
        await tester.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 20)));
        await tester.pump();
      }
    }

    testWidgets('offline tanpa data → pesan; online → kehadiran, denda merah, riwayat', (tester) async {
      final (db, api) = await pasang(tester, const RekapSayaScreen());
      await tunggu(tester);
      expect(find.textContaining('belum pernah dimuat'), findsOneWidget);

      api.saatRekapSaya = () async => responsRekapSaya();
      await tester.tap(find.byIcon(Icons.refresh));
      await tunggu(tester);
      expect(find.text('Tunggakan denda'), findsOneWidget);
      expect(find.text('Rp 10.000'), findsOneWidget);
      expect(find.text('33%'), findsOneWidget);
      expect(find.textContaining('Diperbarui '), findsOneWidget);
      await tester.scrollUntilVisible(find.text('Denda Rp 10.000 · Belum dibayar'), 300);
      expect(find.text('Denda Rp 10.000 · Belum dibayar'), findsOneWidget);
      await tester.scrollUntilVisible(find.text('Alasan dibebaskan: Sakit'), 300);
      expect(find.text('Denda Rp 10.000 · Dibebaskan'), findsOneWidget);
      await tester.pumpWidget(const SizedBox());
      await tester.runAsync(db.close);
    });

    testWidgets('offline dengan cache → data terakhir + penanda waktu', (tester) async {
      final (db, _) = await pasang(tester, const RekapSayaScreen(), cache: responsRekapSaya());
      await tunggu(tester);
      expect(find.textContaining('Offline — data terakhir'), findsOneWidget);
      expect(find.text('Rp 10.000'), findsOneWidget);
      await tester.pumpWidget(const SizedBox());
      await tester.runAsync(db.close);
    });

    testWidgets('peringatan beranda hanya bila ada tunggakan', (tester) async {
      final (db, _) = await pasang(tester, const PeringatanDenda(), cache: responsRekapSaya());
      await tunggu(tester);
      expect(find.text('Tunggakan denda Rp 10.000'), findsOneWidget);
      await tester.pumpWidget(const SizedBox());
      await tester.runAsync(db.close);

      final (db2, _) = await pasang(tester, const PeringatanDenda(), cache: responsRekapSaya(tunggakan: 0));
      await tunggu(tester);
      expect(find.textContaining('Tunggakan denda'), findsNothing);
      await tester.pumpWidget(const SizedBox());
      await tester.runAsync(db2.close);
    });
  });
}

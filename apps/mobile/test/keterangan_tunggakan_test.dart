import 'package:drift/drift.dart' show DatabaseConnection;
import 'package:drift/native.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:jimpitan_petugas/core/database/app_database.dart';
import 'package:jimpitan_petugas/core/providers.dart';
import 'package:jimpitan_petugas/features/rekap_bulanan/domain/rekap_bulanan.dart';
import 'package:jimpitan_petugas/features/rumah/presentation/screens/daftar_rumah_screen.dart';
import 'package:jimpitan_petugas/features/zona_saya/domain/zona_saya.dart';

import 'pendukung/data_regu.dart';
import 'pendukung/palsu.dart';

const _keteranganA01 = 'Masih ada tunggakan November: Rp2.000.';
const _keteranganLunas = 'Tunggakan November sudah dilunasi dari pembayaran Desember.';

Map<String, dynamic> _rumahDenganKeterangan() => {
  'rumah': {'id': 'r-1', 'kode_rumah': 'A-01', 'alamat': 'Jl. Mawar 1', 'nama_kepala_keluarga': 'Pak Ahmad'},
  'target': 8000,
  'saldo_awal': 0,
  'terbayar_bulan_ini': 8000,
  'total': 8000,
  'kurang': 0,
  'lunas': true,
  'status': 'mencapai_target',
  'tunggakan': [
    {'tahun': 2026, 'bulan': 11, 'nominal': 2000},
  ],
  'keterangan': [_keteranganA01, 'Diputihkan bendahara.'],
};

Map<String, dynamic> _responsRekapBulanan() => {
  'tahun': 2026,
  'bulan': 12,
  'target': 8000,
  'data_resmi_sampai': '2026-12-14',
  'zona_saya_id': Uji.zona,
  'minggu': [
    {'periode_id': 'per-1', 'label': 'Mg 1', 'tanggal_mulai': '2026-11-30', 'tanggal_sabtu': '2026-12-05'},
    {'periode_id': 'per-2', 'label': 'Mg 2', 'tanggal_mulai': '2026-12-07', 'tanggal_sabtu': '2026-12-12'},
  ],
  'zona': [
    {
      'zona': {'id': Uji.zona, 'nama': 'Blok A', 'urutan': 1},
      'data_resmi_sampai': '2026-12-14',
      'ringkasan': {'total_rumah': 2, 'jumlah_lunas': 1},
      'rumah': [
        {
          ..._rumahDenganKeterangan(),
          'keterangan': [_keteranganLunas, 'Kelebihan Desember masuk kredit Januari.'],
          'tunggakan': <Object>[],
          'sel': [
            {'periode_id': 'per-1', 'nominal': 8000},
          ],
        },
        {
          'rumah': {'id': 'r-2', 'kode_rumah': 'A-02', 'nama_kepala_keluarga': 'Bu Sri'},
          'sel': <Object>[],
          'target': 8000,
          'saldo_awal': 0,
          'terbayar_bulan_ini': 0,
          'total': 0,
          'kurang': 8000,
          'lunas': false,
          'status': 'belum_lunas',
        },
      ],
    },
  ],
};

Future<void> _tunggu(WidgetTester tester) async {
  for (var i = 0; i < 8; i++) {
    await tester.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 20)));
    await tester.pump();
  }
}

Future<AppDatabase> _panggung(WidgetTester tester, ApiPalsu api) async {
  final db = AppDatabase(DatabaseConnection(NativeDatabase.memory(), closeStreamsSynchronously: true));
  await tester.runAsync(() => isiDataDasar(db));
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
  await _tunggu(tester);
  return db;
}

void main() {
  setUpAll(() => initializeDateFormatting('id_ID'));

  group('parsing tunggakan & keterangan', () {
    test('membaca tunggakan dan keterangan dari respons rumah', () {
      final r = RumahZonaSaya.dariJson(_rumahDenganKeterangan());
      expect(r.tunggakan, hasLength(1));
      expect(r.tunggakan.single.tahun, 2026);
      expect(r.tunggakan.single.bulan, 11);
      expect(r.tunggakan.single.nominal, 2000);
      expect(r.keterangan, [_keteranganA01, 'Diputihkan bendahara.']);
    });

    test('server lama tanpa field tunggakan/keterangan → kosong, tidak crash', () {
      final d = ZonaSayaData.dariJson(responsZonaSaya());
      for (final r in d.rumah) {
        expect(r.tunggakan, isEmpty);
        expect(r.keterangan, isEmpty);
      }
      final detail = DetailRumahZona.dariJson(responsZonaSayaRumah());
      expect(detail.rumah.keterangan, isEmpty);
    });

    test('field rusak dilewati: bukan daftar, entri bukan string/peta, angka tidak terbaca', () {
      final r = RumahZonaSaya.dariJson({
        ..._rumahDenganKeterangan(),
        'tunggakan': [
          {'tahun': '2026', 'bulan': 10, 'nominal': 2000.0},
          {'tahun': 'x', 'bulan': 11, 'nominal': 2000},
          'bukan peta',
          {'tahun': 2026, 'bulan': 11},
        ],
        'keterangan': [_keteranganA01, 42, null, '   ', ''],
      });
      expect(r.tunggakan, hasLength(1));
      expect(r.tunggakan.single.bulan, 10);
      expect(r.keterangan, [_keteranganA01]);

      final bukanDaftar = RumahZonaSaya.dariJson({
        ..._rumahDenganKeterangan(),
        'tunggakan': 'rusak',
        'keterangan': null,
      });
      expect(bukanDaftar.tunggakan, isEmpty);
      expect(bukanDaftar.keterangan, isEmpty);
    });

    test('rekap bulanan membaca keterangan per rumah; rumah tanpa field tetap kosong', () {
      final d = RekapBulananData.dariJson(_responsRekapBulanan());
      final rumah = d.zona.single.rumah;
      expect(rumah.first.posisi.keterangan, [_keteranganLunas, 'Kelebihan Desember masuk kredit Januari.']);
      expect(rumah.last.posisi.tunggakan, isEmpty);
      expect(rumah.last.posisi.keterangan, isEmpty);
    });
  });

  testWidgets('Zona Saya: keterangan tampil kecil di bawah status, juga di rincian', (tester) async {
    final api = ApiPalsu();
    final zona = responsZonaSaya();
    final rumah = (zona['rumah'] as List).cast<Map<String, dynamic>>();
    rumah[0]['tunggakan'] = [
      {'tahun': 2026, 'bulan': 10, 'nominal': 2000},
    ];
    rumah[0]['keterangan'] = [_keteranganA01];
    api.saatZonaSaya = () async => zona;
    api.saatZonaSayaRumah = (_) async => {
      ...(rumah[0]),
      'tahun': 2026,
      'bulan': 11,
      'data_resmi_sampai': '2026-11-14',
      'riwayat': <Object>[],
    };
    final db = await _panggung(tester, api);

    await tester.tap(find.text('Zona Saya'));
    await tester.pump();
    await _tunggu(tester);

    // Status bulan ini tetap tampil menonjol, keterangan di bawahnya.
    expect(find.text('Kurang Rp 4.000'), findsOneWidget);
    expect(find.text(_keteranganA01), findsOneWidget);
    expect(
      tester.getTopLeft(find.text(_keteranganA01)).dy,
      greaterThan(tester.getTopLeft(find.text('Kurang Rp 4.000')).dy),
    );
    expect(tester.takeException(), isNull);

    await tester.tap(find.textContaining('A-01'));
    await tester.pump();
    await _tunggu(tester);
    expect(find.textContaining('Kurang Rp 4.000 lagi'), findsOneWidget);
    // Daftar di bawah rute rincian ikut terhitung: keterangan ada di keduanya.
    expect(find.text(_keteranganA01), findsNWidgets(2));
    expect(tester.takeException(), isNull);

    await tester.runAsync(db.close);
  });

  testWidgets('Rekap Bulanan: keterangan tampil di bawah chip status tanpa overflow, juga di rincian', (tester) async {
    final api = ApiPalsu();
    api.saatRekapBulanan = (_, _) async => _responsRekapBulanan();
    api.saatRekapBulananRumah = (_, _, _) async => {
      ..._rumahDenganKeterangan(),
      'keterangan': [_keteranganLunas],
      'tahun': 2026,
      'bulan': 12,
      'data_resmi_sampai': '2026-12-14',
      'riwayat': <Object>[],
    };
    final db = await _panggung(tester, api);

    // Segmen awal tab Rumah adalah Rekap Bulanan.
    expect(find.text('LUNAS'), findsOneWidget);
    expect(find.text(_keteranganLunas), findsOneWidget);
    expect(find.text('Kelebihan Desember masuk kredit Januari.'), findsOneWidget);
    expect(tester.getTopLeft(find.text(_keteranganLunas)).dy, greaterThan(tester.getTopLeft(find.text('LUNAS')).dy));
    expect(tester.takeException(), isNull);

    await tester.tap(find.text('A-01'));
    await tester.pump();
    await _tunggu(tester);
    // Tabel di bawah rute rincian ikut terhitung: keterangan ada di keduanya.
    expect(find.text(_keteranganLunas), findsNWidgets(2));
    expect(tester.takeException(), isNull);

    await tester.runAsync(db.close);
  });
}

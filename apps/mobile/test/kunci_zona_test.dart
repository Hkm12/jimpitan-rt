import 'package:drift/drift.dart' show Value;
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:jimpitan_petugas/core/database/app_database.dart';
import 'package:jimpitan_petugas/core/providers.dart';
import 'package:jimpitan_petugas/core/security/kredensial.dart';
import 'package:jimpitan_petugas/core/security/penyimpanan_aman.dart';
import 'package:jimpitan_petugas/features/dashboard/data/beranda_repository.dart';
import 'package:jimpitan_petugas/features/pencatatan/domain/aturan_pencatatan.dart';
import 'package:jimpitan_petugas/features/pencatatan/presentation/alur_pencatatan.dart';
import 'package:jimpitan_petugas/features/pencatatan/presentation/screens/form_pencatatan_screen.dart';
import 'package:jimpitan_petugas/features/rekap_bulanan/domain/rekap_bulanan.dart';

import 'pendukung/palsu.dart';

const _zonaLain = '50000000-0000-4000-8000-000000000002';
const _rumahLain = '40000000-0000-4000-8000-00000000000c';
const _penandaLain = '80000000-0000-4000-8000-000000000001';

ProfilPengguna _profil({String? zonaId = Uji.zona, String? ketuaZonaId}) => ProfilPengguna(
  id: 'u-1',
  nama: 'Petugas Uji',
  username: 'petugas',
  wajibGantiPassword: false,
  petugasId: 'p-1',
  kodePetugas: 'P-01',
  zonaId: zonaId,
  zonaNama: zonaId == null ? null : 'Blok A',
  ketuaZonaId: ketuaZonaId,
  ketuaZonaNama: ketuaZonaId == null ? null : 'Blok A',
);

Future<({AppDatabase db, PenyimpananAmanMemori aman})> _siapkan({ProfilPengguna? profil}) async {
  final db = dbUji();
  await isiDataDasar(db);
  await db.into(db.zonaLokal).insert(ZonaLokalCompanion.insert(id: _zonaLain, nama: 'Blok B'));
  await db
      .into(db.rumahLokal)
      .insert(
        RumahLokalCompanion.insert(
          id: _rumahLain,
          kodeRumah: 'B-01',
          zonaId: const Value(_zonaLain),
          nominalDefault: 2000,
          statusHunian: 'dihuni',
        ),
      );
  final aman = PenyimpananAmanMemori();
  if (profil != null) await PenyimpanKredensial(aman).simpanProfil(profil);
  return (db: db, aman: aman);
}

Widget _panggung(AppDatabase db, PenyimpananAmanMemori aman, RumahLokalData rumah) => ProviderScope(
  overrides: [
    databaseProvider.overrideWithValue(db),
    jamProvider.overrideWithValue(JamPalsu(waktuUji)),
    penyimpananAmanProvider.overrideWithValue(aman),
  ],
  child: MaterialApp(
    home: Consumer(
      builder: (context, ref, _) => Scaffold(
        body: FilledButton(
          onPressed: () => bukaPencatatanRumah(context, ref, rumah: rumah, metode: MetodeInput.manual),
          child: const Text('Buka'),
        ),
      ),
    ),
  ),
);

Future<RumahLokalData> _rumah(AppDatabase db, String id) =>
    (db.select(db.rumahLokal)..where((r) => r.id.equals(id))).getSingle();

void main() {
  setUpAll(() => initializeDateFormatting('id_ID'));

  group('ProfilPengguna zona & ketua', () {
    test('parsing zona dan ketua_zona dari JSON server', () {
      final p = ProfilPengguna.dariJson({
        'id': 'u-1',
        'nama': 'Petugas',
        'username': 'petugas',
        'wajib_ganti_password': false,
        'petugas': {
          'id': 'p-1',
          'kode_petugas': 'P-01',
          'zona': {'id': 'z-1', 'nama': 'Gang Wetan'},
          'ketua_zona': {'id': 'z-1', 'nama': 'Gang Wetan'},
        },
      });
      expect(p.zonaId, 'z-1');
      expect(p.zonaNama, 'Gang Wetan');
      expect(p.ketuaZonaId, 'z-1');
      expect(p.ketuaZonaNama, 'Gang Wetan');
    });

    test('profil lama tanpa zona tetap terbaca dan roundtrip keJson utuh', () {
      final lama = ProfilPengguna.dariJson({
        'id': 'u-1',
        'nama': 'Petugas',
        'username': 'petugas',
        'wajib_ganti_password': true,
        'petugas': {'id': 'p-1', 'kode_petugas': 'P-01'},
      });
      expect(lama.zonaId, isNull);
      expect(lama.ketuaZonaId, isNull);

      final p = _profil(ketuaZonaId: Uji.zona);
      final pulih = ProfilPengguna.dariJson(p.keJson());
      expect(pulih.zonaId, Uji.zona);
      expect(pulih.zonaNama, 'Blok A');
      expect(pulih.ketuaZonaId, Uji.zona);
      expect(pulih.ketuaZonaNama, 'Blok A');
    });
  });

  group('Gerbang kunci zona di alur pencatatan', () {
    testWidgets('rumah zona lain DIBLOKIR dengan dialog Di luar zona tugas', (tester) async {
      final s = await _siapkan(profil: _profil());
      addTearDown(s.db.close);
      await tester.pumpWidget(_panggung(s.db, s.aman, await _rumah(s.db, _rumahLain)));
      await tester.tap(find.text('Buka'));
      await tester.pumpAndSettle();

      expect(find.text('Di luar zona tugas'), findsOneWidget);
      expect(find.textContaining('Rumah ini di Blok B'), findsOneWidget);
      expect(find.textContaining('Zona tugasmu Blok A'), findsOneWidget);
      expect(find.byType(FormPencatatanScreen), findsNothing);
    });

    testWidgets('rumah zona sama LOLOS membuka form pencatatan', (tester) async {
      final s = await _siapkan(profil: _profil());
      addTearDown(s.db.close);
      await tester.pumpWidget(_panggung(s.db, s.aman, await _rumah(s.db, Uji.rumahA)));
      await tester.tap(find.text('Buka'));
      await tester.pumpAndSettle();

      expect(find.text('Di luar zona tugas'), findsNothing);
      expect(find.byType(FormPencatatanScreen), findsOneWidget);
    });

    testWidgets('tanpa zona di profil, zona jadwal yang dipakai (jadwal tanpa zona → lolos)', (tester) async {
      final s = await _siapkan(profil: _profil(zonaId: null));
      addTearDown(s.db.close);
      await tester.pumpWidget(_panggung(s.db, s.aman, await _rumah(s.db, _rumahLain)));
      await tester.tap(find.text('Buka'));
      await tester.pumpAndSettle();

      expect(find.text('Di luar zona tugas'), findsNothing);
      expect(find.byType(FormPencatatanScreen), findsOneWidget);
    });

    testWidgets('sudah dicatat petugas lain: dialog informasi saja, tanpa jalur Tetap catat', (tester) async {
      final s = await _siapkan(profil: _profil());
      addTearDown(s.db.close);
      await s.db
          .into(s.db.pencatatanLokal)
          .insert(
            PencatatanLokalCompanion.insert(
              id: _penandaLain,
              periodeId: Uji.periode,
              rumahId: Uji.rumahA,
              milikSaya: false,
              petugasKode: const Value('P-02'),
              petugasNama: const Value('Budi'),
              dicatatAtPerangkat: Value(DateTime.utc(2026, 11, 16, 13, 41)),
            ),
          );
      await tester.pumpWidget(_panggung(s.db, s.aman, await _rumah(s.db, Uji.rumahA)));
      await tester.tap(find.text('Buka'));
      await tester.pumpAndSettle();

      expect(find.text('Sudah dicatat'), findsOneWidget);
      expect(find.textContaining('Budi'), findsOneWidget);
      expect(find.textContaining('20:41 WIB'), findsOneWidget);
      expect(find.text('Tetap catat'), findsNothing);
      expect(find.byType(FormPencatatanScreen), findsNothing);
    });
  });

  group('Model rekap bulanan', () {
    test('parsing respons rekap-bulanan sesuai kontrak server', () {
      final d = RekapBulananData.dariJson({
        'tahun': 2026,
        'bulan': 12,
        'target': 8000,
        'data_resmi_sampai': '2026-12-14',
        'zona_saya_id': 'z-2',
        'minggu': [
          {'periode_id': 'per-1', 'label': 'Mg 1', 'tanggal_mulai': '2026-11-30', 'tanggal_sabtu': '2026-12-05'},
          {'periode_id': 'per-2', 'label': 'Mg 2', 'tanggal_mulai': '2026-12-07', 'tanggal_sabtu': '2026-12-12'},
        ],
        'zona': [
          {
            'zona': {'id': 'z-1', 'nama': 'Gang Wetan', 'urutan': 1},
            'data_resmi_sampai': '2026-12-14',
            'ringkasan': {'total_rumah': 27, 'jumlah_lunas': 9},
            'rumah': [
              {
                'rumah': {'id': 'r-1', 'kode_rumah': 'GW-01', 'nama_kepala_keluarga': 'Slamet'},
                'sel': [
                  {'periode_id': 'per-1', 'nominal': 2000},
                  {'periode_id': 'per-2', 'nominal': 0},
                ],
                'target': 8000,
                'saldo_awal': 0,
                'terbayar_bulan_ini': 2000,
                'total': 2000,
                'kurang': 6000,
                'lunas': false,
                'status': 'belum_lunas',
              },
            ],
          },
          {
            'zona': {'id': 'z-2', 'nama': 'Gang Tengah', 'urutan': 2},
            'data_resmi_sampai': null,
            'ringkasan': {'total_rumah': 27, 'jumlah_lunas': 27},
            'rumah': [],
          },
        ],
      });

      expect(d.target, 8000);
      expect(d.zonaSayaId, 'z-2');
      expect(d.minggu.length, 2);
      expect(d.minggu.first.tanggalSabtu, '2026-12-05');
      // Zona saya (z-2) terurut paling atas walau urutannya kedua.
      expect(d.zonaTerurut.first.id, 'z-2');
      final baris = d.zona.firstWhere((z) => z.id == 'z-1').rumah.single;
      expect(baris.posisi.kodeRumah, 'GW-01');
      expect(baris.nominalUntuk('per-1'), 2000);
      expect(baris.nominalUntuk('per-2'), 0);
      expect(baris.nominalUntuk('per-9'), isNull);
      expect(baris.posisi.kurang, 6000);
    });
  });

  group('Ringkasan beranda per zona', () {
    test('progres dipecah per zona dengan penanda zona petugas', () async {
      final s = await _siapkan(profil: _profil());
      addTearDown(s.db.close);
      // Rumah A (Blok A) dicatat petugas lain; rumah B (Blok A) belum; rumah Blok B belum.
      await s.db
          .into(s.db.pencatatanLokal)
          .insert(
            PencatatanLokalCompanion.insert(
              id: _penandaLain,
              periodeId: Uji.periode,
              rumahId: Uji.rumahA,
              milikSaya: false,
              petugasNama: const Value('Budi'),
            ),
          );
      final kredensial = PenyimpanKredensial(s.aman);
      final repo = BerandaRepository(s.db, JamPalsu(waktuUji), kredensial: kredensial);
      final r = await repo.ringkasan();

      expect(r.zonaSayaId, Uji.zona);
      expect(r.progresPerZona.length, 2);
      final a = r.progresPerZona.firstWhere((z) => z.zonaId == Uji.zona);
      expect(a.nama, 'Blok A');
      expect(a.total, 2);
      expect(a.tercatat, 1);
      final b = r.progresPerZona.firstWhere((z) => z.zonaId == _zonaLain);
      expect(b.total, 1);
      expect(b.tercatat, 0);
    });
  });
}

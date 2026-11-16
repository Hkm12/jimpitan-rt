import 'package:drift/drift.dart' show Value;
import 'package:flutter_test/flutter_test.dart';
import 'package:jimpitan_petugas/core/database/app_database.dart';
import 'package:jimpitan_petugas/core/network/galat_api.dart';
import 'package:jimpitan_petugas/core/sync/mesin_sinkron.dart';
import 'package:jimpitan_petugas/core/sync/status_sync.dart';
import 'package:jimpitan_petugas/features/pencatatan/domain/aturan_pencatatan.dart';
import 'package:jimpitan_petugas/features/rekap_tugas/data/rekap_repository.dart';
import 'package:jimpitan_petugas/features/rekap_tugas/domain/rekap_tugas.dart';

import 'pendukung/palsu.dart';

PencatatanLokalData p(
  String id, {
  String status = 'terkumpul',
  int tagihan = 2000,
  int diterima = 2000,
  String statusData = 'aktif',
  String statusSync = 'terkirim',
  bool pernahTerkirim = true,
  String metode = 'scan_qr',
}) => PencatatanLokalData(
  id: id,
  periodeId: Uji.periode,
  rumahId: 'r-$id',
  tugasId: Uji.tugas,
  milikSaya: true,
  nominalTagihan: tagihan,
  nominalDiterima: diterima,
  status: status,
  metodeInput: metode,
  versi: 1,
  statusData: statusData,
  statusSync: statusSync,
  pernahTerkirim: pernahTerkirim,
);

void main() {
  test('rekap lokal setara RekapTugas::hitung backend (konflik tidak dihitung ke total)', () {
    final r = RekapTugas.hitung([
      p('1'),
      p('2', status: 'sebagian', diterima: 1000, metode: 'manual'),
      p('3', status: 'belum_bayar', diterima: 0),
      p('4', status: 'tidak_ada_penghuni', diterima: 0),
      p('5', statusData: 'konflik', statusSync: 'konflik'),
      p('6', statusData: 'dibatalkan'),
      p('7', statusSync: 'tertunda', pernahTerkirim: false),
      p('8', statusSync: 'ditolak', pernahTerkirim: false),
    ]);
    expect(r.jumlahRumah, 5);
    expect(r.perStatus[StatusPencatatan.terkumpul], 2);
    expect(r.perStatus[StatusPencatatan.sebagian], 1);
    expect(r.totalTagihan, 10000);
    expect(r.totalDiterima, 5000);
    expect(r.jumlahInputManual, 1);
    expect(r.jumlahKonflik, 1);
    expect(r.jumlahTertunda, 1);
    expect(r.jumlahDitolak, 1);
    // A-90: aktif + konflik yang sudah ada di server (bukan tertunda, bukan ditolak-baru, bukan dibatalkan).
    expect(r.jumlahUntukServer, 5);
  });

  test('catatan serah wajib bila uang ≠ total', () {
    expect(catatanSerahWajib(uangDiserahkan: 5000, totalTercatat: 5000), isFalse);
    expect(catatanSerahWajib(uangDiserahkan: 4000, totalTercatat: 5000), isTrue);
  });

  group('serahkan tugas', () {
    late AppDatabase db;
    late ApiPalsu api;
    late RekapRepository repo;

    setUp(() async {
      db = dbUji();
      api = ApiPalsu();
      final jam = JamPalsu(waktuUji);
      repo = RekapRepository(
        db: db,
        api: api,
        jam: jam,
        mesin: MesinSinkron(api: api, db: db, jam: jam),
      );
      await isiDataDasar(db);
      await db.into(db.pencatatanLokal).insert(p('1').toCompanion(true));
      api.saatPull = (_) async => {'cursor': 'c', 'snapshot_penuh': false};
      api.saatSerahkan = (tugasId, uang, jumlah, catatan) async => {
        'tugas': {'id': tugasId, 'status': 'diserahkan', 'uang_diserahkan': uang, 'total_tercatat': 2000},
        'rekap': {'jumlah_rumah': 1, 'total_diterima': 2000, 'jumlah_konflik': 0},
      };
    });
    tearDown(() => db.close());

    test('ditolak di HP bila belum absen pulang', () async {
      await expectLater(
        repo.serahkan(Uji.tugas, uangDiserahkan: 2000),
        throwsA(isA<GalatSerahkan>().having((g) => g.pesan, 'pesan', contains('absen pulang'))),
      );
      expect(api.panggilan, ['pull'], reason: 'sinkron dulu, tetapi tidak mengirim serahkan');
    });

    test('sinkron dulu lalu kirim jumlah_pencatatan & perbarui status tugas', () async {
      await (db.update(db.absensiLokal)).write(AbsensiLokalCompanion(waktuPulang: Value(waktuUji)));
      final r = await repo.serahkan(Uji.tugas, uangDiserahkan: 2000);
      expect(r.totalDiterima, 2000);
      expect(api.panggilan, ['pull', 'serahkan']);
      expect((await db.select(db.tugasLokal).getSingle()).status, StatusTugas.diserahkan);
    });

    test('serahkan hanya online', () async {
      await (db.update(db.absensiLokal)).write(AbsensiLokalCompanion(waktuPulang: Value(waktuUji)));
      api.saatPull = (_) async => throw const GalatJaringan();
      await expectLater(
        repo.serahkan(Uji.tugas, uangDiserahkan: 2000),
        throwsA(isA<GalatSerahkan>().having((g) => g.pesan, 'pesan', contains('hanya bisa saat online'))),
      );
    });
  });
}

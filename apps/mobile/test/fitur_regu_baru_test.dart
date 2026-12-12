import 'dart:convert';

import 'package:drift/drift.dart' show Value;
import 'package:flutter_test/flutter_test.dart';
import 'package:jimpitan_petugas/core/database/app_database.dart';
import 'package:jimpitan_petugas/core/sync/outbox_repository.dart';
import 'package:jimpitan_petugas/core/sync/status_sync.dart';
import 'package:jimpitan_petugas/features/absensi/data/absensi_repository.dart';
import 'package:jimpitan_petugas/features/pencatatan/data/pencatatan_repository.dart';
import 'package:jimpitan_petugas/features/pencatatan/domain/aturan_pencatatan.dart';
import 'package:jimpitan_petugas/features/regu/domain/ringkasan_regu.dart';

import 'pendukung/data_regu.dart';
import 'pendukung/palsu.dart';

/// Fitur desain 2026-12-08 di sisi aplikasi: parsing serahan regu, status selesai gabungan,
/// pembatalan catatan oleh petugas, dan mode regu pada absen pulang online.
void main() {
  group('parsing serahan regu', () {
    test('membaca selesai, bisa_serahkan, dan blok serahan', () {
      final j = responsRegu();
      (j['ringkasan'] as Map<String, dynamic>)['selesai'] = true;
      (j['ringkasan'] as Map<String, dynamic>)['bisa_serahkan'] = true;
      j['serahan'] = {
        'id': 'serahan-1',
        'diserahkan_oleh': {'id': 'pt-siti', 'kode_petugas': 'P002', 'nama': 'Siti'},
        'jumlah_tugas': 2,
        'total_tercatat': 4000,
        'ada_foto': true,
        'dibuat_at': '2026-11-16T21:05:00+07:00',
      };

      final r = RingkasanRegu.dariJson(j);
      expect(r.ringkasan.selesai, isTrue);
      expect(r.ringkasan.bisaSerahkan, isTrue);
      expect(r.serahan, isNotNull);
      expect(r.serahan!.petugas.nama, 'Siti');
      expect(r.serahan!.totalTercatat, 4000);
      expect(r.serahan!.adaFoto, isTrue);
    });

    test('respons lama tanpa field baru tetap terparse aman', () {
      final r = RingkasanRegu.dariJson(responsRegu());
      expect(r.ringkasan.selesai, isFalse);
      expect(r.ringkasan.bisaSerahkan, isFalse);
      expect(r.serahan, isNull);
    });

    test('gabung lokal: rumah terakhir dicatat sendiri → regu selesai & bisa diserahkan', () {
      final server = RingkasanRegu.dariJson(responsRegu());
      expect(server.ringkasan.selesai, isFalse);
      final g = server.gabungLokal([
        lokalUji('p-budi-1', Uji.rumahA),
        lokalUji('p-budi-2', 'r-a03'),
      ]);
      expect(g.ringkasan.belumDitarik, 0);
      expect(g.ringkasan.selesai, isTrue);
      expect(g.ringkasan.bisaSerahkan, isTrue);
    });
  });

  group('batalkan pencatatan oleh petugas', () {
    late AppDatabase db;
    late PencatatanRepository repo;
    late OutboxRepository outbox;

    setUp(() async {
      db = dbUji();
      repo = PencatatanRepository(db: db, jam: JamPalsu(waktuUji), pembuatId: IdBerurut());
      outbox = OutboxRepository(db);
      await isiDataDasar(db);
    });
    tearDown(() => db.close());

    test('belum pernah terkirim: baris lokal dihapus dan item outbox dibuang', () async {
      final p = await repo.simpanBaru(
        tugasId: Uji.tugas,
        rumahId: Uji.rumahA,
        nominalDiterima: 2000,
        status: StatusPencatatan.terkumpul,
        metode: MetodeInput.scanQr,
        qrToken: Uji.isiQrA,
      );
      await repo.batalkan(p.id);
      expect(await repo.ambil(p.id), isNull);
      expect(await outbox.semua(), isEmpty);
    });

    test('sudah terkirim: ditandai dibatalkan + item push aksi batalkan', () async {
      final p = await repo.simpanBaru(
        tugasId: Uji.tugas,
        rumahId: Uji.rumahA,
        nominalDiterima: 2000,
        status: StatusPencatatan.terkumpul,
        metode: MetodeInput.scanQr,
        qrToken: Uji.isiQrA,
      );
      // Tiru keadaan setelah server menerima catatan ini.
      await (db.update(db.pencatatanLokal)..where((t) => t.id.equals(p.id))).write(
        const PencatatanLokalCompanion(pernahTerkirim: Value(true), statusSync: Value(StatusSync.terkirim)),
      );
      await outbox.hapusBilaVersi(p.id, p.versi);

      await repo.batalkan(p.id);
      final sesudah = await repo.ambil(p.id);
      expect(sesudah!.statusData, StatusData.dibatalkan);
      expect(sesudah.alasanBatal, contains('petugas'));
      expect(sesudah.versi, p.versi + 1);

      final item = (await outbox.semua()).single;
      final payload = jsonDecode(item.payload) as Map<String, dynamic>;
      expect(payload['id'], p.id);
      expect(payload['versi'], p.versi + 1);
      expect(payload['data'], {'tugas_id': Uji.tugas, 'aksi': 'batalkan'});
    });
  });

  group('absen pulang mode regu', () {
    test('pulang online mengirim mode_regu=true, masuk tidak', () async {
      final db = dbUji();
      final api = ApiPalsu();
      final repo = AbsensiRepository(db: db, api: api, jam: JamPalsu(waktuUji), pembuatId: IdBerurut());
      await isiDataDasar(db, sudahMasuk: true);
      api.saatAbsen = (aksi, id, jadwalId, waktu) async => {
        'id': id,
        'jadwal_id': jadwalId,
        'waktu_masuk': '2026-11-16T19:00:00+07:00',
        'waktu_pulang': '2026-11-16T21:00:00+07:00',
        'sumber_masuk': 'online',
        'sumber_pulang': 'online',
        'status': 'selesai',
      };

      await repo.absen(AksiAbsensi.pulang, Uji.jadwal);
      expect(api.modeReguTerakhir, isTrue);
      await db.close();
    });
  });
}

/// Pencatatan lokal uji (meniru helper `lokal` di regu_test.dart).
PencatatanLokalData lokalUji(String id, String rumahId) => PencatatanLokalData(
  id: id,
  periodeId: Uji.periode,
  rumahId: rumahId,
  tugasId: Uji.tugas,
  milikSaya: true,
  nominalTagihan: 2000,
  nominalDiterima: 2000,
  status: 'terkumpul',
  metodeInput: 'scan_qr',
  versi: 1,
  statusData: StatusData.aktif,
  statusSync: StatusSync.terkirim,
  pernahTerkirim: true,
);

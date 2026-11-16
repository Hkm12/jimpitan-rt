import 'dart:convert';

import 'package:drift/drift.dart' show Value;
import 'package:flutter_test/flutter_test.dart';
import 'package:jimpitan_petugas/core/database/app_database.dart';
import 'package:jimpitan_petugas/core/sync/outbox_repository.dart';
import 'package:jimpitan_petugas/core/sync/status_sync.dart';
import 'package:jimpitan_petugas/features/pencatatan/data/pencatatan_repository.dart';
import 'package:jimpitan_petugas/features/pencatatan/domain/aturan_pencatatan.dart';

import 'pendukung/palsu.dart';

void main() {
  late AppDatabase db;
  late PencatatanRepository repo;
  late OutboxRepository outbox;

  setUp(() async {
    db = dbUji();
    repo = PencatatanRepository(db: db, jam: JamPalsu(waktuUji), pembuatId: IdBerurut());
    outbox = OutboxRepository(db);
  });
  tearDown(() => db.close());

  Future<PencatatanLokalData> catatA({int diterima = 2000, StatusPencatatan status = StatusPencatatan.terkumpul}) =>
      repo.simpanBaru(
        tugasId: Uji.tugas,
        rumahId: Uji.rumahA,
        nominalDiterima: diterima,
        status: status,
        metode: MetodeInput.scanQr,
        qrToken: Uji.isiQrA,
      );

  test('simpan baru: snapshot tagihan, status tertunda, dan masuk outbox dengan payload kontrak §6.1', () async {
    await isiDataDasar(db);
    final p = await catatA();

    expect(p.nominalTagihan, 2000);
    expect(p.versi, 1);
    expect(p.statusSync, StatusSync.tertunda);
    expect(p.pernahTerkirim, isFalse);

    final item = (await outbox.semua()).single;
    final payload = jsonDecode(item.payload) as Map<String, dynamic>;
    expect(payload['jenis'], 'pencatatan');
    expect(payload['id'], p.id);
    expect(payload['versi'], 1);
    expect(payload['data'], {
      'tugas_id': Uji.tugas,
      'rumah_id': Uji.rumahA,
      'qr_token': Uji.isiQrA,
      'nominal_tagihan': 2000,
      'nominal_diterima': 2000,
      'status': 'terkumpul',
      'metode_input': 'scan_qr',
      'catatan': null,
      'dicatat_at_perangkat': '2026-11-16T20:00:00+07:00',
    });
  });

  test('ubah: versi naik setiap edit dan outbox diganti (satu item per entitas)', () async {
    await isiDataDasar(db);
    final p = await catatA();

    final v2 = await repo.ubah(p.id, nominalDiterima: 1000, status: StatusPencatatan.sebagian, catatan: 'Kurang');
    expect(v2.versi, 2);
    final v3 = await repo.ubah(p.id, nominalDiterima: 0, status: StatusPencatatan.belumBayar);
    expect(v3.versi, 3);
    expect(v3.catatan, isNull);

    final semua = await outbox.semua();
    expect(semua, hasLength(1));
    expect(semua.single.versi, 3);
    final data = (jsonDecode(semua.single.payload) as Map<String, dynamic>);
    expect(data['versi'], 3);
    expect((data['data'] as Map)['status'], 'belum_bayar');
  });

  test('ubah pencatatan yang sudah terkirim: versi naik dari versi server', () async {
    await isiDataDasar(db);
    await db
        .into(db.pencatatanLokal)
        .insert(
          PencatatanLokalCompanion.insert(
            id: 'p-server',
            periodeId: Uji.periode,
            rumahId: Uji.rumahA,
            tugasId: const Value(Uji.tugas),
            milikSaya: true,
            nominalTagihan: const Value(1500),
            nominalDiterima: const Value(1500),
            status: const Value('terkumpul'),
            metodeInput: const Value('scan_qr'),
            versi: const Value(4),
            pernahTerkirim: const Value(true),
          ),
        );
    final p = await repo.ubah('p-server', nominalDiterima: 1500, status: StatusPencatatan.terkumpul);
    expect(p.versi, 5);
    expect(p.nominalTagihan, 1500, reason: 'snapshot tagihan lama dipertahankan setelah diterima server (A-20)');
  });

  test('validasi lokal memakai aturan backend', () async {
    await isiDataDasar(db);
    await expectLater(
      catatA(diterima: 1000, status: StatusPencatatan.sebagian),
      throwsA(
        isA<GalatPencatatan>().having(
          (g) => g.pesan,
          'pesan',
          'Catatan wajib diisi karena nominal diterima berbeda dari tagihan.',
        ),
      ),
    );
    await expectLater(
      repo.simpanBaru(
        tugasId: Uji.tugas,
        rumahId: Uji.rumahB,
        nominalDiterima: 2000,
        status: StatusPencatatan.terkumpul,
        metode: MetodeInput.manual,
      ),
      throwsA(isA<GalatPencatatan>().having((g) => g.perField.keys, 'field', contains('catatan'))),
    );
    expect(await outbox.jumlah(), 0);
  });

  test('A-43: wajib absen masuk sebelum mencatat', () async {
    await isiDataDasar(db, sudahMasuk: false);
    await expectLater(
      catatA(),
      throwsA(isA<GalatPencatatan>().having((g) => g.pesan, 'pesan', contains('absen masuk'))),
    );
  });

  test('A-27: tidak bisa mencatat/mengubah setelah tugas diserahkan', () async {
    await isiDataDasar(db);
    final p = await catatA();
    await (db.update(db.tugasLokal)).write(const TugasLokalCompanion(status: Value(StatusTugas.diserahkan)));
    await expectLater(
      repo.ubah(p.id, nominalDiterima: 2000, status: StatusPencatatan.terkumpul),
      throwsA(isA<GalatPencatatan>().having((g) => g.pesan, 'pesan', contains('terkunci'))),
    );
    await expectLater(catatA(), throwsA(isA<GalatPencatatan>()));
  });

  test('tugas ditolak Admin boleh direvisi', () async {
    await isiDataDasar(db);
    final p = await catatA();
    await (db.update(db.tugasLokal)).write(const TugasLokalCompanion(status: Value(StatusTugas.ditolak)));
    final v2 = await repo.ubah(p.id, nominalDiterima: 2000, status: StatusPencatatan.terkumpul, catatan: 'revisi');
    expect(v2.versi, 2);
  });

  test('penanda rumah sudah dicatat: milik sendiri dan milik petugas lain', () async {
    await isiDataDasar(db);
    expect(await repo.milikSayaUntukRumah(Uji.periode, Uji.rumahA), isNull);
    final p = await catatA();
    expect((await repo.milikSayaUntukRumah(Uji.periode, Uji.rumahA))!.id, p.id);

    await db
        .into(db.pencatatanLokal)
        .insert(
          PencatatanLokalCompanion.insert(id: 'lain', periodeId: Uji.periode, rumahId: Uji.rumahB, milikSaya: false),
        );
    expect(await repo.adaMilikLain(Uji.periode, Uji.rumahB), isTrue);
    expect(await repo.adaMilikLain(Uji.periode, Uji.rumahA), isFalse);
  });
}

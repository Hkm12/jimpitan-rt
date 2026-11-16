import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:jimpitan_petugas/core/database/app_database.dart';
import 'package:jimpitan_petugas/core/network/galat_api.dart';
import 'package:jimpitan_petugas/core/sync/mesin_sinkron.dart';
import 'package:jimpitan_petugas/core/sync/status_sync.dart';
import 'package:jimpitan_petugas/features/pencatatan/data/pencatatan_repository.dart';
import 'package:jimpitan_petugas/features/pencatatan/domain/aturan_pencatatan.dart';

import 'pendukung/palsu.dart';

void main() {
  late AppDatabase db;
  late ApiPalsu api;
  late JamPalsu jam;
  late MesinSinkron mesin;
  late PencatatanRepository repo;

  setUp(() async {
    db = dbUji();
    api = ApiPalsu();
    jam = JamPalsu(waktuUji);
    mesin = MesinSinkron(api: api, db: db, jam: jam, pembuatId: IdBerurut());
    repo = PencatatanRepository(db: db, jam: jam, pembuatId: IdBerurut());
    await isiDataDasar(db);
  });
  tearDown(() => db.close());

  Future<void> catat(String rumahId) => repo.simpanBaru(
    tugasId: Uji.tugas,
    rumahId: rumahId,
    nominalDiterima: 2000,
    status: StatusPencatatan.terkumpul,
    metode: MetodeInput.manual,
    catatan: 'QR rusak',
  );

  test('urutan: push dulu, lalu pull; cursor tersimpan dan dipakai pull berikutnya', () async {
    await catat(Uji.rumahA);
    final hasil = await mesin.sinkron();
    expect(hasil.berhasil, isTrue);
    expect(api.panggilan, ['push', 'pull']);
    expect(api.cursorPull, [null]);
    expect(await mesin.outbox.jumlah(), 0);

    await mesin.sinkron();
    expect(api.panggilan, ['push', 'pull', 'pull'], reason: 'outbox kosong → tidak ada push');
    expect(api.cursorPull.last, '2026-11-16T13:00:00.000000Z');
  });

  test('offset waktu server dihitung dari epoch_ms dan titik tengah RTT', () async {
    api.saatPull = (_) async {
      jam.maju(const Duration(milliseconds: 400)); // RTT 400 ms
      return {
        'cursor': 'c',
        'snapshot_penuh': false,
        // server 5 detik lebih cepat dari HP pada titik tengah request
        'epoch_ms': waktuUji.millisecondsSinceEpoch + 200 + 5000,
      };
    };
    await mesin.sinkron();
    expect(await mesin.meta.offsetServerMs(), 5000);
  });

  test('galat jaringan: outbox tetap, percobaan +1, backoff; pull tidak dijalankan', () async {
    await catat(Uji.rumahA);
    api.saatPush = (_) async => throw const GalatJaringan();
    final hasil = await mesin.sinkron();

    expect(hasil.offline, isTrue);
    expect(api.panggilan, ['push']);
    final item = (await mesin.outbox.semua()).single;
    expect(item.percobaan, 1);
    expect(item.cobaLagiSetelah, waktuUji.add(const Duration(seconds: 30)));

    // Sinkron otomatis berikutnya sebelum backoff habis: item dilewati.
    api.saatPush = null;
    await mesin.sinkron();
    expect(api.panggilan.where((p) => p == 'push'), hasLength(1));
    expect(await mesin.outbox.jumlah(), 1);

    // Setelah backoff lewat, item dikirim ulang dan berhasil.
    jam.maju(const Duration(seconds: 31));
    await mesin.sinkron();
    expect(await mesin.outbox.jumlah(), 0);
    expect((await db.select(db.pencatatanLokal).getSingle()).statusSync, StatusSync.terkirim);
  });

  test('sinkron manual mengabaikan backoff', () async {
    await catat(Uji.rumahA);
    api.saatPush = (_) async => throw const GalatJaringan();
    await mesin.sinkron();
    api.saatPush = null;
    await mesin.sinkron(manual: true);
    expect(await mesin.outbox.jumlah(), 0);
  });

  test('hasil tunda dikirim ulang dengan backoff bertingkat', () async {
    await catat(Uji.rumahA);
    api.saatPush = (items) async => {
      'hasil': [
        for (final i in items)
          {
            'id': i['id'],
            'jenis': i['jenis'],
            'hasil': 'tunda',
            'kode': 'JAM_SERVER_BELUM_SINKRON',
            'pesan': 'Jam server belum tersinkron.',
          },
      ],
    };
    final h1 = await mesin.sinkron();
    expect(h1.push.tunda, 1);
    expect(h1.pullBerhasil, isTrue, reason: 'tunda bukan galat jaringan, pull tetap berjalan');
    jam.maju(const Duration(seconds: 30));
    await mesin.sinkron();
    final item = (await mesin.outbox.semua()).single;
    expect(item.percobaan, 2);
    expect(item.cobaLagiSetelah, jam.sekarang().add(const Duration(minutes: 1)));
    expect(item.errorTerakhir, 'Jam server belum tersinkron.');
  });

  test('outbox besar dikirim dalam beberapa batch (maks item per batch) dengan id unik', () async {
    mesin = MesinSinkron(api: api, db: db, jam: jam, pembuatId: IdBerurut(), maksItemPush: 2);
    for (var i = 0; i < 5; i++) {
      await mesin.outbox.simpan(
        jenis: 'absensi',
        entitasId: 'id-$i',
        sekarang: jam.sekarang(),
        payload: {
          'jenis': 'absensi',
          'id': 'id-$i',
          'data': {'jadwal_id': Uji.jadwal, 'aksi': 'masuk', 'waktu_perangkat': 'x'},
        },
      );
    }
    await mesin.sinkron();
    expect(api.pushDiterima.map((b) => (b['items'] as List).length), [2, 2, 1]);
    expect(api.pushDiterima.map((b) => b['batch_id']).toSet(), hasLength(3));
    expect(await mesin.outbox.jumlah(), 0);
  });

  test('401 saat push: sinkron berhenti, outbox tidak dihapus', () async {
    await catat(Uji.rumahA);
    api.saatPush = (_) async =>
        throw const GalatServer(status: 401, kode: 'TOKEN_DICABUT', pesan: 'Sesi perangkat ini sudah tidak berlaku.');
    final hasil = await mesin.sinkron();
    expect(hasil.sesiBerakhir, isTrue);
    expect(await mesin.outbox.jumlah(), 1);
    expect(api.panggilan, ['push']);
  });

  test('panggilan sinkron bersamaan hanya menjalankan satu putaran', () async {
    await catat(Uji.rumahA);
    final a = mesin.sinkron();
    final b = mesin.sinkron();
    expect(identical(a, b), isTrue);
    await a;
    expect(api.panggilan, ['push', 'pull']);
  });

  test('payload push mengikuti kontrak (batch berisi item pencatatan dengan versi)', () async {
    await catat(Uji.rumahA);
    await mesin.sinkron();
    final item = (api.pushDiterima.single['items'] as List).single as Map<String, dynamic>;
    expect(item.keys, containsAll(['jenis', 'id', 'versi', 'data']));
    expect(jsonEncode(item['data']), contains('"metode_input":"manual"'));
  });
}

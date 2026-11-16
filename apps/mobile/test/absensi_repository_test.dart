import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:jimpitan_petugas/core/database/app_database.dart';
import 'package:jimpitan_petugas/core/network/galat_api.dart';
import 'package:jimpitan_petugas/core/sync/meta_sync_repository.dart';
import 'package:jimpitan_petugas/core/sync/outbox_repository.dart';
import 'package:jimpitan_petugas/features/absensi/data/absensi_repository.dart';

import 'pendukung/palsu.dart';

void main() {
  late AppDatabase db;
  late ApiPalsu api;
  late JamPalsu jam;
  late AbsensiRepository repo;
  late OutboxRepository outbox;

  setUp(() async {
    db = dbUji();
    api = ApiPalsu();
    jam = JamPalsu(waktuUji);
    repo = AbsensiRepository(db: db, api: api, jam: jam, pembuatId: IdBerurut());
    outbox = OutboxRepository(db);
    await isiDataDasar(db, sudahMasuk: false);
  });
  tearDown(() => db.close());

  test('online: waktu resmi dari server (K-30), id lokal dikirim', () async {
    api.saatAbsen = (aksi, id, jadwalId, waktu) async {
      expect(waktu, '2026-11-16T20:00:00+07:00');
      return {
        'id': id,
        'jadwal_id': jadwalId,
        'waktu_masuk': '2026-11-16T20:00:07+07:00',
        'waktu_pulang': null,
        'sumber_masuk': 'online',
        'status': 'masuk',
      };
    };
    final h = await repo.absen(AksiAbsensi.masuk, Uji.jadwal);
    expect(h.online, isTrue);
    expect(h.waktu, DateTime.utc(2026, 11, 16, 13, 0, 7));
    final a = await db.select(db.absensiLokal).getSingle();
    expect([a.masukTertunda, a.sumberMasuk], [false, 'online']);
    expect(await outbox.jumlah(), 0);
  });

  test('offline: disimpan ke outbox dengan waktu_perangkat + offset_server_ms (A-41)', () async {
    await MetaSyncRepository(db).tulis(KunciMeta.offsetServerMs, '4200');
    api.saatAbsen = (_, _, _, _) async => throw const GalatJaringan();

    final h = await repo.absen(AksiAbsensi.masuk, Uji.jadwal);
    expect(h.online, isFalse);
    expect(h.waktu, waktuUji.add(const Duration(milliseconds: 4200)), reason: 'estimasi waktu server');

    final item = (await outbox.semua()).single;
    final payload = jsonDecode(item.payload) as Map<String, dynamic>;
    expect(payload['jenis'], 'absensi');
    expect(payload['data'], {
      'jadwal_id': Uji.jadwal,
      'aksi': 'masuk',
      'waktu_perangkat': '2026-11-16T20:00:00+07:00',
      'offset_server_ms': 4200,
    });
    final a = await db.select(db.absensiLokal).getSingle();
    expect(a.id, payload['id'], reason: 'ID absensi = ID item push (server menyimpan ID ini)');
    expect([a.masukTertunda, a.status], [true, 'perlu_tinjauan']);
    expect(a.waktuMasuk, h.waktu);
  });

  test('server sementara bermasalah (5xx) juga disimpan tertunda', () async {
    api.saatAbsen = (_, _, _, _) async =>
        throw const GalatServer(status: 503, kode: 'JAM_SERVER_BELUM_SINKRON', pesan: 'Jam server belum tersinkron.');
    final h = await repo.absen(AksiAbsensi.masuk, Uji.jadwal);
    expect(h.online, isFalse);
    expect(await outbox.jumlah(), 1);
  });

  test('galat aturan dari server diteruskan dan tidak masuk outbox', () async {
    api.saatAbsen = (_, _, _, _) async =>
        throw const GalatServer(status: 409, kode: 'SUDAH_ABSEN_MASUK', pesan: 'Anda sudah absen masuk.');
    await expectLater(repo.absen(AksiAbsensi.masuk, Uji.jadwal), throwsA(isA<GalatServer>()));
    expect(await outbox.jumlah(), 0);
  });

  test('pulang ketika masuk masih tertunda: ikut tertunda (dikirim satu batch setelah masuk)', () async {
    api.saatAbsen = (_, _, _, _) async => throw const GalatJaringan();
    await repo.absen(AksiAbsensi.masuk, Uji.jadwal);
    jam.maju(const Duration(hours: 3));
    final h = await repo.absen(AksiAbsensi.pulang, Uji.jadwal);
    expect(h.online, isFalse);
    final semua = await outbox.semua();
    expect(semua.map((o) => (jsonDecode(o.payload) as Map)['data']['aksi']), ['masuk', 'pulang']);
    final a = await db.select(db.absensiLokal).getSingle();
    expect([a.masukTertunda, a.pulangTertunda], [true, true]);
    expect(api.panggilan, ['absen:masuk'], reason: 'pulang tidak dicoba online selagi masuk belum terkirim');
  });

  test('aturan di HP: pulang sebelum masuk, absen ganda, dan di luar tanggal tugas ditolak', () async {
    await expectLater(
      repo.absen(AksiAbsensi.pulang, Uji.jadwal),
      throwsA(isA<GalatAbsensi>().having((g) => g.pesan, 'pesan', contains('absen masuk'))),
    );
    jam.waktu = DateTime.utc(2026, 11, 18, 1); // 08:00 WIB tanggal 18 (lewat sehari)
    await expectLater(
      repo.absen(AksiAbsensi.masuk, Uji.jadwal),
      throwsA(isA<GalatAbsensi>().having((g) => g.pesan, 'pesan', contains('sehari sesudahnya'))),
    );
    expect(api.panggilan, isEmpty);
  });
}

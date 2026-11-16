import 'package:drift/drift.dart' show Value;
import 'package:flutter_test/flutter_test.dart';
import 'package:jimpitan_petugas/core/database/app_database.dart';
import 'package:jimpitan_petugas/core/sync/meta_sync_repository.dart';
import 'package:jimpitan_petugas/core/sync/outbox_repository.dart';
import 'package:jimpitan_petugas/core/sync/pemroses_hasil_push.dart';
import 'package:jimpitan_petugas/core/sync/status_sync.dart';
import 'package:jimpitan_petugas/features/pencatatan/data/pencatatan_repository.dart';
import 'package:jimpitan_petugas/features/pencatatan/domain/aturan_pencatatan.dart';

import 'pendukung/palsu.dart';

void main() {
  late AppDatabase db;
  late OutboxRepository outbox;
  late PencatatanRepository repo;
  late PemrosesHasilPush pemroses;

  setUp(() async {
    db = dbUji();
    outbox = OutboxRepository(db);
    repo = PencatatanRepository(db: db, jam: JamPalsu(waktuUji), pembuatId: IdBerurut());
    pemroses = PemrosesHasilPush(db, outbox);
    await isiDataDasar(db);
  });
  tearDown(() => db.close());

  Future<PencatatanLokalData> catat(String rumahId) => repo.simpanBaru(
    tugasId: Uji.tugas,
    rumahId: rumahId,
    nominalDiterima: 2000,
    status: StatusPencatatan.terkumpul,
    metode: MetodeInput.manual,
    catatan: 'QR rusak',
  );

  Map<String, dynamic> dataServer(PencatatanLokalData p, {String statusData = 'aktif', int versi = 1}) => {
    'id': p.id,
    'periode_id': Uji.periode,
    'rumah_id': p.rumahId,
    'tugas_id': Uji.tugas,
    'milik_saya': true,
    'nominal_tagihan': 2000,
    'nominal_diterima': 2000,
    'status': 'terkumpul',
    'metode_input': 'manual',
    'catatan': 'QR rusak',
    'dicatat_at_perangkat': '2026-11-16T20:00:00+07:00',
    'versi': versi,
    'status_data': statusData,
    'alasan_batal': null,
  };

  test('kelima hasil push diterapkan sesuai kontrak §6.1', () async {
    final diterima = await catat(Uji.rumahA);
    final duplikat = await catat(Uji.rumahB);
    // Tambah rumah lain agar ada lima pencatatan berbeda.
    for (final id in ['r-c', 'r-d', 'r-e']) {
      await db
          .into(db.rumahLokal)
          .insert(RumahLokalCompanion.insert(id: id, kodeRumah: id, nominalDefault: 2000, statusHunian: 'dihuni'));
    }
    final konflik = await catat('r-c');
    final ditolak = await catat('r-d');
    final tunda = await catat('r-e');

    final terkirim = await outbox.semua();
    final ringkasan = await pemroses.proses(
      terkirim: terkirim,
      sekarang: waktuUji,
      hasil: [
        {'id': diterima.id, 'jenis': 'pencatatan', 'hasil': 'diterima', 'data': dataServer(diterima)},
        {'id': duplikat.id, 'jenis': 'pencatatan', 'hasil': 'duplikat', 'data': dataServer(duplikat)},
        {
          'id': konflik.id,
          'jenis': 'pencatatan',
          'hasil': 'konflik',
          'kode': 'RUMAH_SUDAH_DICATAT',
          'pesan': 'Rumah r-c sudah dicatat oleh petugas P002. Admin akan memilih data yang berlaku.',
          'data': dataServer(konflik, statusData: 'konflik'),
        },
        {
          'id': ditolak.id,
          'jenis': 'pencatatan',
          'hasil': 'ditolak',
          'kode': 'QR_DICABUT',
          'pesan': 'QR rumah r-d sudah dicabut.',
        },
        {
          'id': tunda.id,
          'jenis': 'pencatatan',
          'hasil': 'tunda',
          'kode': 'KESALAHAN_SERVER',
          'pesan': 'Terjadi kesalahan pada server. Data akan dikirim ulang.',
        },
      ],
    );

    expect(
      [ringkasan.diterima, ringkasan.duplikat, ringkasan.konflik, ringkasan.ditolak, ringkasan.tunda],
      [1, 1, 1, 1, 1],
    );

    // Hanya item tunda yang tersisa di outbox, dengan percobaan +1 dan jadwal backoff.
    final sisa = await outbox.semua();
    expect(sisa.map((o) => o.entitasId), [tunda.id]);
    expect(sisa.single.percobaan, 1);
    expect(sisa.single.errorTerakhir, contains('kesalahan pada server'));
    expect(sisa.single.cobaLagiSetelah, waktuUji.add(const Duration(seconds: 30)));

    final a = (await repo.ambil(diterima.id))!;
    expect([a.statusSync, a.pernahTerkirim, a.statusData], [StatusSync.terkirim, true, 'aktif']);
    expect((await repo.ambil(duplikat.id))!.statusSync, StatusSync.terkirim);

    final k = (await repo.ambil(konflik.id))!;
    expect([k.statusSync, k.statusData, k.kodeSync], [StatusSync.konflik, 'konflik', 'RUMAH_SUDAH_DICATAT']);
    expect(k.pesanSync, contains('P002'));

    final t = (await repo.ambil(ditolak.id))!;
    expect([t.statusSync, t.kodeSync, t.pesanSync], [StatusSync.ditolak, 'QR_DICABUT', 'QR rumah r-d sudah dicabut.']);
    expect(pencatatanBerlaku(t), isFalse, reason: 'ditolak & belum pernah diterima → rumah dianggap belum dicatat');

    expect((await repo.ambil(tunda.id))!.statusSync, StatusSync.tertunda);
  });

  test('edit selama push berlangsung tidak hilang: outbox versi baru dipertahankan', () async {
    final p = await catat(Uji.rumahA);
    final terkirim = await outbox.semua(); // versi 1 sedang dikirim
    await repo.ubah(p.id, nominalDiterima: 0, status: StatusPencatatan.belumBayar, catatan: 'x'); // versi 2

    await pemroses.proses(
      terkirim: terkirim,
      sekarang: waktuUji,
      hasil: [
        {'id': p.id, 'jenis': 'pencatatan', 'hasil': 'diterima', 'data': dataServer(p)},
      ],
    );

    final sisa = await outbox.semua();
    expect(sisa.single.versi, 2);
    final lokal = (await repo.ambil(p.id))!;
    expect(lokal.versi, 2);
    expect(lokal.status, 'belum_bayar');
    expect(lokal.statusSync, StatusSync.tertunda);
    expect(lokal.pernahTerkirim, isTrue);
  });

  test('item tanpa hasil dari server dianggap tunda', () async {
    final p = await catat(Uji.rumahA);
    final r = await pemroses.proses(terkirim: await outbox.semua(), hasil: const [], sekarang: waktuUji);
    expect(r.tunda, 1);
    expect((await outbox.untukEntitas(p.id))!.percobaan, 1);
  });

  test('edit yang ditolak atas pencatatan yang sudah di server memaksa snapshot pull berikutnya', () async {
    final meta = MetaSyncRepository(db);
    await meta.tulis(KunciMeta.cursorPull, '2026-11-16T12:00:00.000000Z');
    final p = await catat(Uji.rumahA);
    await (db.update(db.pencatatanLokal)).write(const PencatatanLokalCompanion(pernahTerkirim: Value(true)));
    await pemroses.proses(
      terkirim: await outbox.semua(),
      sekarang: waktuUji,
      hasil: [
        {'id': p.id, 'jenis': 'pencatatan', 'hasil': 'ditolak', 'kode': 'TUGAS_TERKUNCI', 'pesan': 'Terkunci.'},
      ],
    );
    expect(await meta.cursor(), isNull);
    expect((await repo.ambil(p.id))!.statusSync, StatusSync.ditolak);
  });

  group('absensi', () {
    Future<void> antreAbsen(String id, String aksi) => outbox.simpan(
      jenis: 'absensi',
      entitasId: id,
      jadwalId: Uji.jadwal,
      sekarang: waktuUji,
      payload: {
        'jenis': 'absensi',
        'id': id,
        'data': {'jadwal_id': Uji.jadwal, 'aksi': aksi, 'waktu_perangkat': '2026-11-16T19:58:00+07:00'},
      },
    );

    test('absen masuk tertunda diterima → flag tertunda hilang, waktu resmi dari server', () async {
      await db.delete(db.absensiLokal).go();
      await db
          .into(db.absensiLokal)
          .insert(
            AbsensiLokalCompanion.insert(
              id: 'abs-1',
              jadwalId: Uji.jadwal,
              waktuMasuk: Value(waktuUji),
              masukTertunda: const Value(true),
            ),
          );
      await antreAbsen('abs-1', 'masuk');
      await pemroses.proses(
        terkirim: await outbox.semua(),
        sekarang: waktuUji,
        hasil: [
          {
            'id': 'abs-1',
            'jenis': 'absensi',
            'hasil': 'diterima',
            'data': {
              'absensi_id': 'abs-1',
              'status': 'perlu_tinjauan',
              'waktu_masuk': '2026-11-16T19:58:04+07:00',
              'waktu_pulang': null,
            },
          },
        ],
      );
      final a = await db.select(db.absensiLokal).getSingle();
      expect(a.masukTertunda, isFalse);
      expect(a.status, 'perlu_tinjauan');
      expect(a.waktuMasuk, DateTime.utc(2026, 11, 16, 12, 58, 4));
      expect(await outbox.jumlah(), 0);
    });

    test('absen pulang ditolak → pesan tampil, tidak dikirim ulang', () async {
      await (db.update(db.absensiLokal))
          .write(AbsensiLokalCompanion(waktuPulang: Value(waktuUji), pulangTertunda: const Value(true)));
      await antreAbsen('pulang-1', 'pulang');
      await pemroses.proses(
        terkirim: await outbox.semua(),
        sekarang: waktuUji,
        hasil: [
          {
            'id': 'pulang-1',
            'jenis': 'absensi',
            'hasil': 'ditolak',
            'kode': 'DI_LUAR_JADWAL',
            'pesan': 'Absensi hanya dapat dilakukan pada tanggal tugas.',
          },
        ],
      );
      final a = await db.select(db.absensiLokal).getSingle();
      expect(a.pulangTertunda, isFalse);
      expect(a.waktuPulang, isNull);
      expect(a.kodeSync, 'DI_LUAR_JADWAL');
      expect(a.pesanSync, contains('Absen pulang ditolak'));
      expect(await outbox.jumlah(), 0);
    });
  });
}

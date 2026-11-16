import 'package:drift/drift.dart' show Value;
import 'package:flutter_test/flutter_test.dart';
import 'package:jimpitan_petugas/core/database/app_database.dart';
import 'package:jimpitan_petugas/core/sync/meta_sync_repository.dart';
import 'package:jimpitan_petugas/core/sync/penerap_pull.dart';
import 'package:jimpitan_petugas/core/sync/status_sync.dart';

import 'pendukung/palsu.dart';

/// Respons pull mengikuti bentuk SusunDataPullAction.
Map<String, dynamic> responsPull({
  bool snapshot = true,
  String cursor = '2026-11-16T12:59:00.000000Z',
  List<Map<String, dynamic>> zona = const [],
  List<Map<String, dynamic>> rumah = const [],
  List<Map<String, dynamic>> qr = const [],
  List<Map<String, dynamic>> periode = const [],
  List<Map<String, dynamic>> jadwal = const [],
  List<Map<String, dynamic>> tugas = const [],
  List<Map<String, dynamic>> absensi = const [],
  List<Map<String, dynamic>> pencatatan = const [],
}) => {
  'cursor': cursor,
  'snapshot_penuh': snapshot,
  'waktu_server': '2026-11-16T20:00:00+07:00',
  'epoch_ms': 1794841200000,
  'pengaturan': {'rt_nama': 'RT 05', 'versi_minimum': '1.0.0', 'prefix_qr': 'JRT1:'},
  'zona': zona,
  'rumah': rumah,
  'qr': qr,
  'periode': periode,
  'jadwal': jadwal,
  'tugas': tugas,
  'absensi': absensi,
  'pencatatan': pencatatan,
};

Map<String, dynamic> rumahJson(String id, {bool dihapus = false, int nominal = 2000}) => {
  'id': id,
  'kode_rumah': 'K-$id',
  'zona_id': null,
  'alamat': 'Jl. Mawar',
  'nomor_rumah': '1',
  'nama_kepala_keluarga': 'Budi',
  'nominal_default': nominal,
  'status_hunian': 'dihuni',
  'dihapus': dihapus,
};

void main() {
  late AppDatabase db;
  late MetaSyncRepository meta;
  late PenerapPull penerap;

  setUp(() {
    db = dbUji();
    meta = MetaSyncRepository(db);
    penerap = PenerapPull(db, meta);
  });
  tearDown(() => db.close());

  test('snapshot: upsert semua entitas, simpan cursor, offset, pengaturan, waktu sinkron', () async {
    await penerap.terapkan(
      responsPull(
        zona: [
          {'id': 'z1', 'nama': 'Blok A', 'urutan': 1, 'dihapus': false},
        ],
        rumah: [rumahJson('r1'), rumahJson('r2', dihapus: true)],
        qr: [
          {'id': 'q1', 'rumah_id': 'r1', 'isi_qr': 'JRT1:abc', 'dihapus': false},
        ],
        periode: [
          {
            'id': 'p1',
            'kode': '2026-W47',
            'tanggal_mulai': '2026-11-16',
            'tanggal_selesai': '2026-11-22',
            'status': 'dibuka',
            'ditutup_at': null,
          },
        ],
        jadwal: [
          {
            'id': 'j1',
            'periode_id': 'p1',
            'tanggal_tugas': '2026-11-16',
            'jam_mulai': '19:00',
            'jam_selesai': '23:00',
            'status': 'terjadwal',
            'catatan': null,
            'zona': {'id': 'z1', 'nama': 'Blok A'},
          },
        ],
        tugas: [
          {
            'id': 't1',
            'jadwal_id': 'j1',
            'periode_id': 'p1',
            'status': 'berlangsung',
            'tanggal_tugas': '2026-11-16',
            'jumlah_rumah': null,
            'total_tercatat': null,
            'uang_diserahkan': null,
            'diserahkan_at': null,
            'catatan_petugas': null,
            'updated_at': '2026-11-16T18:00:00+07:00',
          },
        ],
        absensi: [
          {
            'id': 'a1',
            'jadwal_id': 'j1',
            'waktu_masuk': '2026-11-16T19:05:00+07:00',
            'waktu_pulang': null,
            'sumber_masuk': 'online',
            'status': 'masuk',
          },
        ],
        pencatatan: [
          {
            'id': 'c1',
            'periode_id': 'p1',
            'rumah_id': 'r1',
            'tugas_id': 't1',
            'milik_saya': true,
            'nominal_tagihan': 2000,
            'nominal_diterima': 2000,
            'status': 'terkumpul',
            'metode_input': 'scan_qr',
            'catatan': null,
            'dicatat_at_perangkat': '2026-11-16T19:30:00+07:00',
            'versi': 1,
            'status_data': 'aktif',
            'alasan_batal': null,
          },
          {'id': 'c2', 'periode_id': 'p1', 'rumah_id': 'r9', 'milik_saya': false, 'status_data': 'aktif'},
        ],
      ),
      sekarang: waktuUji,
      offsetServerMs: 4200,
    );

    expect((await db.select(db.rumahLokal).get()).map((r) => r.id), ['r1'], reason: 'tombstone tidak disimpan');
    expect((await db.select(db.qrLokal).getSingle()).isiQr, 'JRT1:abc');
    final j = await db.select(db.jadwalLokal).getSingle();
    expect([j.zonaId, j.zonaNama, j.jamMulai], ['z1', 'Blok A', '19:00']);
    expect((await db.select(db.tugasLokal).getSingle()).status, 'berlangsung');
    expect((await db.select(db.absensiLokal).getSingle()).waktuMasuk, DateTime.utc(2026, 11, 16, 12, 5));
    final c = await db.select(db.pencatatanLokal).get();
    expect(c.firstWhere((p) => p.id == 'c1').statusSync, StatusSync.terkirim);
    expect(c.firstWhere((p) => p.id == 'c1').pernahTerkirim, isTrue);
    final lain = c.firstWhere((p) => p.id == 'c2');
    expect([lain.milikSaya, lain.nominalDiterima], [false, null]);

    expect(await meta.cursor(), '2026-11-16T12:59:00.000000Z');
    expect(await meta.offsetServerMs(), 4200);
    expect((await meta.pengaturan())['prefix_qr'], 'JRT1:');
    expect(await meta.terakhirSync(), waktuUji);
  });

  test('inkremental: tombstone menghapus rumah & zona, QR dicabut ditandai tidak aktif', () async {
    await penerap.terapkan(
      responsPull(
        zona: [
          {'id': 'z1', 'nama': 'Blok A', 'urutan': 1, 'dihapus': false},
        ],
        rumah: [rumahJson('r1'), rumahJson('r2')],
        qr: [
          {'id': 'q1', 'rumah_id': 'r1', 'isi_qr': 'JRT1:abc', 'dihapus': false},
        ],
      ),
      sekarang: waktuUji,
    );
    await penerap.terapkan(
      responsPull(
        snapshot: false,
        cursor: '2026-11-16T13:30:00.000000Z',
        zona: [
          {'id': 'z1', 'nama': 'Blok A', 'urutan': 1, 'dihapus': true},
        ],
        rumah: [rumahJson('r2', dihapus: true), rumahJson('r1', nominal: 3000)],
        qr: [
          {'id': 'q1', 'rumah_id': 'r1', 'isi_qr': null, 'dihapus': true},
          {'id': 'q2', 'rumah_id': 'r1', 'isi_qr': 'JRT1:baru', 'dihapus': false},
        ],
      ),
      sekarang: waktuUji,
    );

    expect(await db.select(db.zonaLokal).get(), isEmpty);
    final rumah = await db.select(db.rumahLokal).get();
    expect(rumah.map((r) => r.id), ['r1']);
    expect(rumah.single.nominalDefault, 3000, reason: 'upsert memperbarui nominal');
    final qr = {for (final q in await db.select(db.qrLokal).get()) q.id: q};
    expect(qr['q1']!.aktif, isFalse);
    expect(qr['q1']!.isiQr, 'JRT1:abc', reason: 'token lama dikenali sebagai "sudah dicabut"');
    expect(qr['q2']!.aktif, isTrue);
    expect(await meta.cursor(), '2026-11-16T13:30:00.000000Z');
  });

  test('baris yang terkirim ulang (jeda aman cursor) aman di-upsert berkali-kali', () async {
    final data = responsPull(snapshot: false, rumah: [rumahJson('r1')]);
    await penerap.terapkan(data, sekarang: waktuUji);
    await penerap.terapkan(data, sekarang: waktuUji);
    expect(await db.select(db.rumahLokal).get(), hasLength(1));
  });

  test('snapshot penuh membuang data yang tidak dikirim lagi, kecuali data lokal tertunda/ditolak', () async {
    await isiDataDasar(db);
    for (final (id, sync) in [
      ('tertunda', StatusSync.tertunda),
      ('ditolak', StatusSync.ditolak),
      ('lama', StatusSync.terkirim),
    ]) {
      await db
          .into(db.pencatatanLokal)
          .insert(
            PencatatanLokalCompanion.insert(
              id: id,
              periodeId: Uji.periode,
              rumahId: Uji.rumahA,
              milikSaya: true,
              statusSync: Value(sync),
            ),
          );
    }
    await penerap.terapkan(responsPull(rumah: [rumahJson(Uji.rumahA)]), sekarang: waktuUji);

    expect((await db.select(db.rumahLokal).get()).map((r) => r.id), [Uji.rumahA]);
    expect(await db.select(db.periodeLokal).get(), isEmpty);
    expect(await db.select(db.jadwalLokal).get(), isEmpty);
    expect((await db.select(db.pencatatanLokal).get()).map((p) => p.id).toSet(), {'tertunda', 'ditolak'});
    expect((await db.select(db.qrLokal).getSingle()).aktif, isFalse);
  });

  test('pull tidak menimpa edit lokal yang belum terkirim (versi lebih tinggi)', () async {
    await isiDataDasar(db);
    await db
        .into(db.pencatatanLokal)
        .insert(
          PencatatanLokalCompanion.insert(
            id: 'c1',
            periodeId: Uji.periode,
            rumahId: Uji.rumahA,
            tugasId: const Value(Uji.tugas),
            milikSaya: true,
            nominalDiterima: const Value(0),
            status: const Value('belum_bayar'),
            versi: const Value(3),
            statusSync: const Value(StatusSync.tertunda),
          ),
        );
    await penerap.terapkan(
      responsPull(
        snapshot: false,
        pencatatan: [
          {
            'id': 'c1',
            'periode_id': Uji.periode,
            'rumah_id': Uji.rumahA,
            'tugas_id': Uji.tugas,
            'milik_saya': true,
            'nominal_diterima': 2000,
            'status': 'terkumpul',
            'versi': 2,
            'status_data': 'aktif',
          },
        ],
      ),
      sekarang: waktuUji,
    );
    final p = await db.select(db.pencatatanLokal).getSingle();
    expect([p.versi, p.status, p.statusSync, p.pernahTerkirim], [3, 'belum_bayar', StatusSync.tertunda, true]);
  });

  test('pull absensi mempertahankan absen pulang yang masih tertunda', () async {
    await isiDataDasar(db);
    final pulang = waktuUji.add(const Duration(hours: 2));
    await (db.update(db.absensiLokal))
        .write(AbsensiLokalCompanion(waktuPulang: Value(pulang), pulangTertunda: const Value(true)));
    await penerap.terapkan(
      responsPull(
        snapshot: false,
        absensi: [
          {
            'id': Uji.absensi,
            'jadwal_id': Uji.jadwal,
            'waktu_masuk': '2026-11-16T19:00:00+07:00',
            'waktu_pulang': null,
            'status': 'masuk',
          },
        ],
      ),
      sekarang: waktuUji,
    );
    final a = await db.select(db.absensiLokal).getSingle();
    expect(a.pulangTertunda, isTrue);
    expect(a.waktuPulang, pulang);
  });

  test('pencatatan dibatalkan Admin tercermin di HP', () async {
    await isiDataDasar(db);
    await penerap.terapkan(
      responsPull(
        snapshot: false,
        pencatatan: [
          {
            'id': 'c1',
            'periode_id': Uji.periode,
            'rumah_id': Uji.rumahA,
            'tugas_id': Uji.tugas,
            'milik_saya': true,
            'nominal_diterima': 2000,
            'status': 'terkumpul',
            'versi': 1,
            'status_data': 'dibatalkan',
            'alasan_batal': 'Salah rumah',
          },
        ],
      ),
      sekarang: waktuUji,
    );
    final p = await db.select(db.pencatatanLokal).getSingle();
    expect([p.statusData, p.alasanBatal], ['dibatalkan', 'Salah rumah']);
  });
}

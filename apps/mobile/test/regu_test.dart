import 'dart:async';
import 'dart:io';

import 'package:drift/drift.dart' show Value;
import 'package:drift/native.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jimpitan_petugas/core/database/app_database.dart';
import 'package:jimpitan_petugas/core/network/galat_api.dart';
import 'package:jimpitan_petugas/core/sync/meta_sync_repository.dart';
import 'package:jimpitan_petugas/core/sync/pemicu_push_segera.dart';
import 'package:jimpitan_petugas/core/sync/penerap_pull.dart';
import 'package:jimpitan_petugas/core/sync/status_sync.dart';
import 'package:jimpitan_petugas/features/pencatatan/data/pencatatan_repository.dart';
import 'package:jimpitan_petugas/features/pencatatan/domain/aturan_pencatatan.dart';
import 'package:jimpitan_petugas/features/regu/data/regu_repository.dart';
import 'package:jimpitan_petugas/features/regu/domain/ringkasan_regu.dart';
import 'package:jimpitan_petugas/features/regu/presentation/pengendali_polling.dart';
import 'package:jimpitan_petugas/features/rumah/data/rumah_repository.dart';
import 'package:jimpitan_petugas/features/rumah/domain/rumah_dengan_status.dart';

import 'pendukung/palsu.dart';

const _budi = {'id': 'pt-budi', 'kode_petugas': 'P001', 'nama': 'Budi'};
const _siti = {'id': 'pt-siti', 'kode_petugas': 'P002', 'nama': 'Siti'};
const _tugasSiti = '30000000-0000-4000-8000-000000000002';

/// Bentuk respons `GET /mobile/tugas/{id}/regu` (PenentuRegu::ringkasan + tugas_saya_id),
/// skenario ReguTest: Budi mencatat A-01 (2000), Siti A-02 (1000, sebagian), A-03 belum.
Map<String, dynamic> responsRegu() => {
  'regu': {
    'nama': 'Blok A',
    'periode': {'id': Uji.periode, 'kode': '2026-W47', 'status': 'dibuka'},
    'tanggal_tugas': '2026-11-16',
    'zona': {'id': Uji.zona, 'nama': 'Blok A', 'urutan': 1},
    'status': 'berlangsung',
  },
  'ringkasan': {
    'jumlah_rumah': 3,
    'sudah_ditarik': 2,
    'belum_ditarik': 1,
    'total_tagihan': 4000,
    'total_diterima': 3000,
    'per_status': {'terkumpul': 1, 'sebagian': 1, 'belum_bayar': 0, 'tidak_ada_penghuni': 0},
    'jumlah_konflik': 0,
    'anggota_total': 2,
    'anggota_sudah_absen': 2,
    'anggota_sudah_serah': 0,
    'anggota_diverifikasi': 0,
  },
  'anggota': [
    {
      'tugas_id': Uji.tugas,
      'petugas': _budi,
      'status_tugas': 'berlangsung',
      'absensi': {'status': 'masuk', 'waktu_masuk': '2026-11-16T19:00:00+07:00', 'waktu_pulang': null},
      'jumlah_rumah': 1,
      'total_diterima': 2000,
      'jumlah_konflik': 0,
      'uang_diserahkan': null,
      'diserahkan_at': null,
    },
    {
      'tugas_id': _tugasSiti,
      'petugas': _siti,
      'status_tugas': 'diserahkan',
      'absensi': {
        'status': 'selesai',
        'waktu_masuk': '2026-11-16T19:00:00+07:00',
        'waktu_pulang': '2026-11-16T21:00:00+07:00',
      },
      'jumlah_rumah': 1,
      'total_diterima': 1000,
      'jumlah_konflik': 0,
      'uang_diserahkan': 1000,
      'diserahkan_at': '2026-11-16T21:05:00+07:00',
    },
  ],
  'rumah': [
    {
      'rumah_id': Uji.rumahA,
      'kode_rumah': 'A-01',
      'alamat': 'Jl. Mawar 1',
      'nama_kepala_keluarga': 'Pak Ahmad',
      'nominal_default': 2000,
      'status_hunian': 'dihuni',
      'sudah_ditarik': true,
      'ada_konflik': false,
      'pencatatan': {
        'id': 'p-budi-1',
        'status': 'terkumpul',
        'nominal_tagihan': 2000,
        'nominal_diterima': 2000,
        'metode_input': 'scan_qr',
        'dicatat_at': '2026-11-16T19:30:00+07:00',
        'petugas': _budi,
      },
    },
    {
      'rumah_id': Uji.rumahB,
      'kode_rumah': 'A-02',
      'alamat': null,
      'nama_kepala_keluarga': 'Bu Sri',
      'nominal_default': 2000,
      'status_hunian': 'dihuni',
      'sudah_ditarik': true,
      'ada_konflik': false,
      'pencatatan': {
        'id': 'p-siti-1',
        'status': 'sebagian',
        'nominal_tagihan': 2000,
        'nominal_diterima': 1000,
        'metode_input': 'manual',
        'dicatat_at': '2026-11-16T19:40:00+07:00',
        'petugas': _siti,
      },
    },
    {
      'rumah_id': 'r-a03',
      'kode_rumah': 'A-03',
      'alamat': null,
      'nama_kepala_keluarga': null,
      'nominal_default': 2000,
      'status_hunian': 'kosong',
      'sudah_ditarik': false,
      'ada_konflik': false,
      'pencatatan': null,
    },
  ],
  'setoran': <Object>[],
  'waktu_server': '2026-11-16T20:00:00+07:00',
  'tugas_saya_id': Uji.tugas,
};

PencatatanLokalData lokal(
  String id,
  String rumahId, {
  int diterima = 2000,
  String status = 'terkumpul',
  String statusSync = StatusSync.terkirim,
  String statusData = StatusData.aktif,
  bool pernahTerkirim = true,
}) => PencatatanLokalData(
  id: id,
  periodeId: Uji.periode,
  rumahId: rumahId,
  tugasId: Uji.tugas,
  milikSaya: true,
  nominalTagihan: 2000,
  nominalDiterima: diterima,
  status: status,
  metodeInput: 'scan_qr',
  versi: 1,
  statusData: statusData,
  statusSync: statusSync,
  pernahTerkirim: pernahTerkirim,
);

void main() {
  group('parsing respons regu', () {
    test('membaca regu, ringkasan, anggota, rumah, pencatat', () {
      final r = RingkasanRegu.dariJson(responsRegu());
      expect(r.nama, 'Blok A');
      expect(r.tanggalTugas, '2026-11-16');
      expect(r.status, StatusRegu.berlangsung);
      expect(StatusRegu.label(r.status), 'Berlangsung');
      expect(r.periodeKode, '2026-W47');
      expect(r.ringkasan.totalDiterima, 3000);
      expect([r.ringkasan.sudahDitarik, r.ringkasan.belumDitarik], [2, 1]);
      expect(r.ringkasan.perStatus['sebagian'], 1);
      expect(r.anggota.map((a) => a.petugas.nama), ['Budi', 'Siti']);
      expect(r.anggotaSaya!.petugas.nama, 'Budi');
      expect(r.anggota[1].sudahSerah, isTrue);
      expect(r.anggota[1].sudahPulang, isTrue);
      expect(r.anggota[1].uangDiserahkan, 1000);
      expect(r.rumah[1].pencatatan!.petugas.nama, 'Siti');
      expect(r.rumah[1].pencatatan!.labelStatus, 'Sebagian');
      expect(r.rumah[2].pencatatan, isNull);
      expect(r.waktuServer, DateTime.utc(2026, 11, 16, 13));
    });

    test('field hilang tidak membuat parsing gagal', () {
      final r = RingkasanRegu.dariJson({'regu': <String, dynamic>{}, 'anggota': null});
      expect(r.nama, 'Regu');
      expect(r.anggota, isEmpty);
      expect(r.anggotaSaya, isNull);
      expect(r.ringkasan.totalDiterima, 0);
    });
  });

  group('gabung total lokal + server', () {
    test('pencatatan lokal tertunda ikut total sendiri & total regu', () {
      final server = RingkasanRegu.dariJson(responsRegu());
      final g = server.gabungLokal([
        lokal('p-budi-1', Uji.rumahA),
        lokal('p-budi-2', 'r-a03', statusSync: StatusSync.tertunda, pernahTerkirim: false),
      ]);
      expect(g.anggotaSaya!.totalDiterima, 4000);
      expect(g.anggotaSaya!.jumlahRumah, 2);
      expect(g.anggotaSaya!.adaTertunda, isTrue);
      expect(g.anggota[1].totalDiterima, 1000, reason: 'anggota lain tetap dari server');
      expect(g.ringkasan.totalDiterima, 5000);
      expect(g.ringkasan.totalTagihan, 6000);
      expect([g.ringkasan.sudahDitarik, g.ringkasan.belumDitarik], [3, 0]);
      final a03 = g.rumah.firstWhere((r) => r.kodeRumah == 'A-03');
      expect(a03.sudahDitarik, isTrue);
      expect(a03.pencatatan!.petugas.nama, 'Budi');
      expect(a03.pencatatan!.tertunda, isTrue);
    });

    test('edit lokal belum terkirim menggantikan nominal server; rumah di luar zona ditambahkan', () {
      final g = RingkasanRegu.dariJson(responsRegu()).gabungLokal(
        [
          lokal('p-budi-1', Uji.rumahA, diterima: 0, status: 'belum_bayar', statusSync: StatusSync.tertunda),
          lokal('p-budi-3', 'r-luar', diterima: 3000),
        ],
        rumahLokal: {
          'r-luar': const RumahLokalData(
            id: 'r-luar',
            kodeRumah: 'B-09',
            nominalDefault: 3000,
            statusHunian: 'dihuni',
          ),
        },
      );
      expect(g.anggotaSaya!.totalDiterima, 3000);
      expect(g.ringkasan.totalDiterima, 4000);
      expect(g.rumah.map((r) => r.kodeRumah), ['A-01', 'A-02', 'A-03', 'B-09']);
      expect(g.rumah.first.pencatatan!.nominalDiterima, 0);
      expect(g.ringkasan.jumlahRumah, 4);
    });

    test('rumah yang sudah ditarik anggota lain tetapi juga dicatat sendiri ditandai konflik', () {
      final g = RingkasanRegu.dariJson(
        responsRegu(),
      ).gabungLokal([lokal('p-budi-1', Uji.rumahA), lokal('p-budi-x', Uji.rumahB, statusSync: StatusSync.tertunda)]);
      final a02 = g.rumah.firstWhere((r) => r.kodeRumah == 'A-02');
      expect(a02.adaKonflik, isTrue);
      expect(a02.pencatatan!.petugas.nama, 'Siti', reason: 'pencatat yang diakui server tetap ditampilkan');
    });

    test('pencatatan dibatalkan atau ditolak (belum pernah diterima) tidak dihitung', () {
      final g = RingkasanRegu.dariJson(responsRegu()).gabungLokal([
        lokal('p-budi-1', Uji.rumahA),
        lokal('p-batal', 'r-a03', statusData: StatusData.dibatalkan),
        lokal('p-tolak', 'r-a03', statusSync: StatusSync.ditolak, pernahTerkirim: false),
      ]);
      expect(g.anggotaSaya!.totalDiterima, 2000);
      expect(g.ringkasan.totalDiterima, 3000);
      expect(g.rumah.firstWhere((r) => r.kodeRumah == 'A-03').sudahDitarik, isFalse);
    });
  });

  test('filter rumah: semua / belum / sudah + pencarian nama pencatat', () {
    final rumah = RingkasanRegu.dariJson(responsRegu()).rumah;
    expect(saringRumahRegu(rumah, FilterRumahRegu.semua).length, 3);
    expect(saringRumahRegu(rumah, FilterRumahRegu.belum).map((r) => r.kodeRumah), ['A-03']);
    expect(saringRumahRegu(rumah, FilterRumahRegu.sudah).map((r) => r.kodeRumah), ['A-01', 'A-02']);
    expect(saringRumahRegu(rumah, FilterRumahRegu.sudah, 'siti').map((r) => r.kodeRumah), ['A-02']);
    expect(saringRumahRegu(rumah, FilterRumahRegu.semua, 'ahmad').map((r) => r.kodeRumah), ['A-01']);
  });

  group('cache offline regu', () {
    late AppDatabase db;
    late ApiPalsu api;
    late JamPalsu jam;
    late ReguRepository repo;

    setUp(() {
      db = dbUji();
      api = ApiPalsu();
      jam = JamPalsu(waktuUji);
      repo = ReguRepository(db: db, api: api, jam: jam);
    });
    tearDown(() => db.close());

    test('respons terakhir disimpan dan dipakai saat offline', () async {
      api.saatRegu = (_) async => responsRegu();
      final h1 = await repo.muat(Uji.tugas);
      expect([h1.dariCache, h1.diambilAt], [false, waktuUji]);

      jam.maju(const Duration(minutes: 5));
      api.saatRegu = (_) async => throw const GalatJaringan();
      final h2 = await repo.muat(Uji.tugas);
      expect(h2.dariCache, isTrue);
      expect(h2.diambilAt, waktuUji, reason: 'label "data terakhir pukul …" memakai waktu ambil asli');
      expect(h2.galat, isA<GalatJaringan>());
      expect(h2.regu.ringkasan.totalDiterima, 3000);

      api.saatRegu = (_) async => throw const GalatServer(status: 503, kode: 'X', pesan: 'sibuk');
      expect((await repo.muat(Uji.tugas)).dariCache, isTrue);
    });

    test('tanpa cache saat offline → galat; 404 tidak memakai cache', () async {
      api.saatRegu = (_) async => throw const GalatJaringan();
      await expectLater(repo.muat(Uji.tugas), throwsA(isA<GalatJaringan>()));

      api.saatRegu = (_) async => responsRegu();
      await repo.muat(Uji.tugas);
      api.saatRegu = (_) async => throw const GalatServer(status: 404, kode: 'TIDAK_DITEMUKAN', pesan: 'x');
      await expectLater(repo.muat(Uji.tugas), throwsA(isA<GalatServer>()));
    });

    test('cache per tugas & ikut dibersihkan saat ganti akun', () async {
      api.saatRegu = (_) async => responsRegu();
      await repo.muat(Uji.tugas);
      expect(await repo.bacaCache(_tugasSiti), isNull);
      await db.kosongkanSemua();
      expect(await repo.bacaCache(Uji.tugas), isNull);
    });

    test('data lokal: total sendiri dari HP walau server belum menerima', () async {
      await isiDataDasar(db);
      final pRepo = PencatatanRepository(db: db, jam: jam, pembuatId: IdBerurut());
      await pRepo.simpanBaru(
        tugasId: Uji.tugas,
        rumahId: Uji.rumahB,
        nominalDiterima: 2000,
        status: StatusPencatatan.terkumpul,
        metode: MetodeInput.scanQr,
        qrToken: 'JRT1:x',
      );
      api.saatRegu = (_) async => throw const GalatJaringan();
      await expectLater(repo.muat(Uji.tugas), throwsA(isA<GalatJaringan>()));
      await repo.simpanCache(Uji.tugas, responsRegu(), waktuUji);
      final cache = (await repo.muat(Uji.tugas)).regu;
      final lok = await repo.dataLokal(Uji.tugas);
      expect(lok.pencatatanSaya, hasLength(1));
      expect(lok.rumah.keys, [Uji.rumahB]);
      final g = cache.gabungLokal(lok.pencatatanSaya, rumahLokal: lok.rumah);
      // A-02 milik Siti di server + catatan lokal sendiri → konflik; total sendiri = 2000 (lokal).
      expect(g.anggotaSaya!.totalDiterima, 2000);
      expect(g.rumah.firstWhere((r) => r.kodeRumah == 'A-02').adaKonflik, isTrue);
    });
  });

  group('migrasi skema', () {
    test('DB versi 2 → 3: kolom pencatat & tabel regu_cache ditambahkan, outbox utuh', () async {
      final dir = await Directory.systemTemp.createTemp('migrasi_regu');
      addTearDown(() => dir.delete(recursive: true));
      final file = File('${dir.path}/db.sqlite');

      // Buat DB lalu turunkan ke bentuk skema v2 (tanpa kolom/tabel v3) dengan data outbox.
      final lama = AppDatabase(NativeDatabase(file));
      await lama
          .into(lama.outbox)
          .insert(
            OutboxCompanion.insert(
              jenis: 'pencatatan',
              entitasId: 'p-tertunda',
              payload: '{"jenis":"pencatatan","id":"p-tertunda"}',
              dibuatAt: waktuUji,
            ),
          );
      await lama
          .into(lama.pencatatanLokal)
          .insert(
            PencatatanLokalCompanion.insert(
              id: 'p-tertunda',
              periodeId: Uji.periode,
              rumahId: Uji.rumahA,
              milikSaya: true,
              statusSync: const Value(StatusSync.tertunda),
            ),
          );
      await lama.customStatement('ALTER TABLE pencatatan_lokal DROP COLUMN petugas_kode');
      await lama.customStatement('ALTER TABLE pencatatan_lokal DROP COLUMN petugas_nama');
      await lama.customStatement('DROP TABLE regu_cache');
      await lama.customStatement('PRAGMA user_version = 2');
      await lama.close();

      final baru = AppDatabase(NativeDatabase(file));
      addTearDown(baru.close);
      final versi = await baru.customSelect('PRAGMA user_version').getSingle();
      expect(versi.data.values.first, 3);
      final outbox = await baru.select(baru.outbox).get();
      expect(outbox.single.entitasId, 'p-tertunda');
      expect(outbox.single.payload, contains('p-tertunda'));
      final p = await baru.select(baru.pencatatanLokal).getSingle();
      expect([p.statusSync, p.petugasNama], [StatusSync.tertunda, null]);
      final kolom = await baru.customSelect('PRAGMA table_info(pencatatan_lokal)').get();
      expect(kolom.map((k) => k.data['name']), containsAll(['petugas_kode', 'petugas_nama']));
      await ReguRepository(db: baru, api: ApiPalsu(), jam: JamPalsu(waktuUji)).simpanCache('t1', {'a': 1}, waktuUji);
      expect(await baru.select(baru.reguCache).get(), hasLength(1));
    });
  });

  group('pull: nama pencatat milik petugas lain', () {
    test('disimpan dan tampil "Ditarik oleh …" di daftar rumah', () async {
      final db = dbUji();
      addTearDown(db.close);
      await isiDataDasar(db);
      await PenerapPull(db, MetaSyncRepository(db)).terapkan({
        'snapshot_penuh': false,
        'pencatatan': [
          {
            'id': 'c-siti',
            'periode_id': Uji.periode,
            'rumah_id': Uji.rumahB,
            'milik_saya': false,
            'status_data': 'aktif',
            'petugas_kode': 'P002',
            'petugas_nama': 'Siti',
          },
        ],
      }, sekarang: waktuUji);
      final p = await (db.select(db.pencatatanLokal)..where((x) => x.id.equals('c-siti'))).getSingle();
      expect([p.petugasKode, p.petugasNama, p.nominalDiterima], ['P002', 'Siti', null]);

      final daftar = await RumahRepository(db).daftar(Uji.periode);
      final b = daftar.firstWhere((r) => r.rumah.id == Uji.rumahB);
      expect(b.status, StatusCatatRumah.sudahLain);
      expect(b.labelStatus, 'Ditarik oleh Siti');
      expect(daftar.firstWhere((r) => r.rumah.id == Uji.rumahA).labelStatus, 'Belum dicatat');

      final lain = await PencatatanRepository(db: db, jam: JamPalsu(waktuUji)).milikLain(Uji.periode, Uji.rumahB);
      expect(lain!.petugasNama, 'Siti');
    });
  });

  group('push segera (debounce)', () {
    test('beberapa simpan berturut-turut → satu sinkron', () async {
      var jalan = 0;
      final pemicu = PemicuPushSegera(
        jalankan: () async => jalan++,
        putaranBerjalan: () => null,
        jeda: const Duration(milliseconds: 40),
      );
      addTearDown(pemicu.tutup);
      pemicu
        ..picu()
        ..picu();
      await Future<void>.delayed(const Duration(milliseconds: 20));
      pemicu.picu();
      expect(pemicu.terjadwal, isTrue);
      await Future<void>.delayed(const Duration(milliseconds: 100));
      expect(jalan, 1);
    });

    test('menunggu sinkron yang sedang berjalan lalu menjalankan satu putaran baru', () async {
      var jalan = 0;
      final berjalan = Completer<Object?>();
      Future<Object?>? putaran = berjalan.future;
      final pemicu = PemicuPushSegera(
        jalankan: () async => jalan++,
        putaranBerjalan: () => putaran,
        jeda: const Duration(milliseconds: 10),
      );
      addTearDown(pemicu.tutup);
      pemicu.picu();
      await Future<void>.delayed(const Duration(milliseconds: 40));
      pemicu.picu(); // datang saat masih menunggu → digabung
      await Future<void>.delayed(const Duration(milliseconds: 40));
      expect(jalan, 0, reason: 'tidak dobel dengan sinkron yang sedang berjalan');
      putaran = null;
      berjalan.complete();
      await Future<void>.delayed(const Duration(milliseconds: 20));
      expect(jalan, 1);
    });

    test('galat sinkron tidak bocor; setelah ditutup tidak menjalankan apa pun', () async {
      var jalan = 0;
      final pemicu = PemicuPushSegera(
        jalankan: () async {
          jalan++;
          throw const GalatJaringan();
        },
        putaranBerjalan: () => null,
        jeda: const Duration(milliseconds: 10),
      );
      pemicu.picu();
      await Future<void>.delayed(const Duration(milliseconds: 40));
      expect(jalan, 1);
      pemicu
        ..picu()
        ..tutup();
      await Future<void>.delayed(const Duration(milliseconds: 40));
      expect(jalan, 1);
    });
  });

  group('polling layar regu', () {
    test('memuat langsung, berkala, berhenti saat dijeda/ditutup, tidak bertumpuk', () async {
      var muat = 0;
      final pengendali = PengendaliPolling(
        muat: () async {
          muat++;
          await Future<void>.delayed(const Duration(milliseconds: 5));
        },
        selang: const Duration(milliseconds: 40),
      );
      pengendali.mulai();
      expect(muat, 1);
      await Future<void>.delayed(const Duration(milliseconds: 100));
      expect(muat, greaterThanOrEqualTo(3));

      pengendali.jeda();
      final saatJeda = muat;
      await Future<void>.delayed(const Duration(milliseconds: 100));
      expect(muat, saatJeda, reason: 'aplikasi di latar → tidak memuat');

      pengendali.mulai(); // kembali ke depan
      expect(muat, saatJeda + 1);
      final a = pengendali.segarkan();
      final b = pengendali.segarkan();
      await Future.wait([a, b]);
      expect(muat, saatJeda + 1, reason: 'segarkan saat sedang memuat digabung');

      pengendali.tutup();
      final saatTutup = muat;
      await Future<void>.delayed(const Duration(milliseconds: 100));
      expect(muat, saatTutup);
      expect(pengendali.aktif, isFalse);
    });
  });
}

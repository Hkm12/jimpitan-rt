import 'dart:io';

import 'package:drift/drift.dart' show BooleanExpressionOperators, driftRuntimeOptions;
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:jimpitan_petugas/core/database/app_database.dart';
import 'package:jimpitan_petugas/core/network/dio_jimpitan_api.dart';
import 'package:jimpitan_petugas/core/network/galat_api.dart';
import 'package:jimpitan_petugas/core/security/kredensial.dart';
import 'package:jimpitan_petugas/core/security/penyimpanan_aman.dart';
import 'package:jimpitan_petugas/core/sync/mesin_sinkron.dart';
import 'package:jimpitan_petugas/core/utils/waktu.dart';
import 'package:jimpitan_petugas/features/absensi/data/absensi_repository.dart';
import 'package:jimpitan_petugas/features/absensi/data/jadwal_repository.dart';
import 'package:jimpitan_petugas/features/absensi/domain/konteks_tugas.dart';
import 'package:jimpitan_petugas/features/auth/data/auth_repository.dart';
import 'package:jimpitan_petugas/features/auth/data/info_perangkat.dart';
import 'package:jimpitan_petugas/features/pencatatan/data/pencatatan_repository.dart';
import 'package:jimpitan_petugas/features/pencatatan/domain/aturan_pencatatan.dart';
import 'package:jimpitan_petugas/features/regu/data/regu_repository.dart';
import 'package:jimpitan_petugas/features/rekap_saya/domain/rekap_saya.dart';
import 'package:jimpitan_petugas/features/rekap_tugas/data/rekap_repository.dart';
import 'package:jimpitan_petugas/features/rumah/data/rumah_repository.dart';
import 'package:jimpitan_petugas/features/rumah/domain/rumah_dengan_status.dart';

import '../pendukung/palsu.dart';

/// Uji integrasi fitur regu (K-34, K-36) terhadap backend asli: dua petugas dalam SATU regu
/// (tanggal + zona sama) mencatat → `/tugas/{id}/regu` menunjukkan total & pencatat yang benar,
/// dan pull membawa nama pencatat ("Ditarik oleh …").
///
/// Prasyarat: DataContohSeeder + jadwal hari ini petugas1 & petugas2 diberi zona yang sama
/// (PUT /admin/jadwal/{id} `zona_id`). Jalankan:
///   API_BASE_URL_INTEGRASI=http://127.0.0.1:8100/api/v1 flutter test test/integrasi
/// Opsional: USERNAME_REGU_A (petugas1), USERNAME_REGU_B (petugas2), PASSWORD_INTEGRASI (petugas123).
/// Uji ini MENGUBAH data server (absen masuk + satu pencatatan per petugas).
class _Hp {
  _Hp(String baseUrl) : db = dbUji(), kredensial = PenyimpanKredensial(PenyimpananAmanMemori()) {
    api = DioJimpitanApi(kredensial: kredensial, baseUrl: baseUrl);
    mesin = MesinSinkron(api: api, db: db);
    jadwal = JadwalRepository(db, jam);
    pencatatan = PencatatanRepository(db: db, jam: jam);
    regu = ReguRepository(db: db, api: api, jam: jam);
  }

  static const jam = JamSistem();
  final AppDatabase db;
  final PenyimpanKredensial kredensial;
  late final DioJimpitanApi api;
  late final MesinSinkron mesin;
  late final JadwalRepository jadwal;
  late final PencatatanRepository pencatatan;
  late final ReguRepository regu;

  Future<void> masuk(String username, String password) async {
    final auth = AuthRepository(
      api: api,
      db: db,
      kredensial: kredensial,
      info: const InfoPerangkatTetap(nama: 'Uji Regu'),
    );
    try {
      await auth.login(username: username, password: password);
    } on GalatServer catch (g) {
      expect(g.kode, 'PERANGKAT_LAIN_AKTIF');
      await auth.login(username: username, password: password, paksa: true);
    }
    final h = await mesin.sinkron();
    expect(h.berhasil, isTrue, reason: h.ringkasan);
  }

  Future<KonteksTugas> siapMencatat() async {
    final relevan = await jadwal.jadwalRelevan();
    expect(relevan, isNotEmpty, reason: 'butuh jadwal hari ini');
    final k = relevan.first;
    if (!k.sudahMasuk) {
      expect(
        (await AbsensiRepository(db: db, api: api, jam: jam).absen(AksiAbsensi.masuk, k.jadwal.id)).online,
        isTrue,
      );
    }
    final t = await jadwal.tugasUntukMencatat();
    expect(t, isNotNull, reason: 'tugas harus bisa dipakai mencatat (berlangsung, sudah absen masuk)');
    return t!;
  }

  /// Mencatat satu rumah yang belum dicatat siapa pun di zona tugas, lalu push.
  Future<RumahDenganStatus> catatSatu(KonteksTugas t, {int? nominal}) async {
    final daftar = await RumahRepository(db).daftar(t.jadwal.periodeId);
    final rumah = daftar.firstWhere(
      (r) =>
          r.status == StatusCatatRumah.belum && r.rumah.zonaId == t.jadwal.zonaId && r.rumah.statusHunian == 'dihuni',
    );
    final qr = await (db.select(
      db.qrLokal,
    )..where((q) => q.rumahId.equals(rumah.rumah.id) & q.aktif.equals(true))).getSingleOrNull();
    final n = nominal ?? rumah.rumah.nominalDefault;
    await pencatatan.simpanBaru(
      tugasId: t.tugas!.id,
      rumahId: rumah.rumah.id,
      nominalDiterima: n,
      status: n >= rumah.rumah.nominalDefault ? StatusPencatatan.terkumpul : StatusPencatatan.sebagian,
      metode: qr == null ? MetodeInput.manual : MetodeInput.scanQr,
      qrToken: qr?.isiQr,
      catatan: n < rumah.rumah.nominalDefault ? 'Uji regu: bayar sebagian' : (qr == null ? 'Uji regu tanpa QR' : null),
    );
    final h = await mesin.sinkron();
    expect(h.berhasil, isTrue, reason: h.ringkasan);
    expect(h.push.diterima, 1, reason: h.ringkasan);
    return rumah;
  }
}

void main() {
  final baseUrl = Platform.environment['API_BASE_URL_INTEGRASI'];
  final userA = Platform.environment['USERNAME_REGU_A'] ?? 'petugas1';
  final userB = Platform.environment['USERNAME_REGU_B'] ?? 'petugas2';
  final password = Platform.environment['PASSWORD_INTEGRASI'] ?? 'petugas123';

  setUpAll(() async {
    await initializeDateFormatting('id_ID');
    // Dua HP = dua database in-memory terpisah (disengaja).
    driftRuntimeOptions.dontWarnAboutMultipleDatabases = true;
  });

  test(
    'dua petugas satu regu mencatat → /regu menunjukkan total & pencatat yang benar',
    () async {
      final a = _Hp(baseUrl!);
      final b = _Hp(baseUrl);
      addTearDown(a.db.close);
      addTearDown(b.db.close);

      await a.masuk(userA, password);
      await b.masuk(userB, password);
      final tA = await a.siapMencatat();
      final tB = await b.siapMencatat();
      expect(tA.jadwal.tanggalTugas, tB.jadwal.tanggalTugas);
      expect(tA.jadwal.zonaId, isNotNull, reason: 'jadwal kedua petugas harus memakai zona (regu)');
      expect(tA.jadwal.zonaId, tB.jadwal.zonaId, reason: 'kedua petugas harus satu regu');

      final rumahA = await a.catatSatu(tA);
      // B menarik pull → rumah yang dicatat A tampil "Ditarik oleh <nama A>".
      expect((await b.mesin.sinkron()).berhasil, isTrue);
      final diB = (await RumahRepository(b.db).daftar(tB.jadwal.periodeId))
          .firstWhere((r) => r.rumah.id == rumahA.rumah.id);
      expect(diB.status, StatusCatatRumah.sudahLain);
      expect(diB.namaPencatatLain, isNotNull, reason: 'pull membawa petugas_nama');
      expect(diB.labelStatus, 'Ditarik oleh ${diB.namaPencatatLain}');

      final rumahB = await b.catatSatu(tB, nominal: 1000);

      // Ringkasan regu dari HP A.
      final hasil = await a.regu.muat(tA.tugas!.id);
      final r = hasil.regu;
      expect(hasil.dariCache, isFalse);
      expect(r.tugasSayaId, tA.tugas!.id);
      expect(r.anggota.map((x) => x.tugasId), containsAll([tA.tugas!.id, tB.tugas!.id]));
      final anggotaA = r.anggota.firstWhere((x) => x.tugasId == tA.tugas!.id);
      final anggotaB = r.anggota.firstWhere((x) => x.tugasId == tB.tugas!.id);
      expect(diB.namaPencatatLain, anggotaA.petugas.nama);
      expect(r.ringkasan.totalDiterima, r.anggota.fold<int>(0, (s, x) => s + x.totalDiterima));
      expect(r.ringkasan.sudahDitarik + r.ringkasan.belumDitarik, r.ringkasan.jumlahRumah);

      final barisA = r.rumah.firstWhere((x) => x.rumahId == rumahA.rumah.id);
      final barisB = r.rumah.firstWhere((x) => x.rumahId == rumahB.rumah.id);
      expect([barisA.sudahDitarik, barisA.pencatatan!.petugas.nama], [true, anggotaA.petugas.nama]);
      expect([barisB.sudahDitarik, barisB.pencatatan!.petugas.nama], [true, anggotaB.petugas.nama]);
      expect(barisA.pencatatan!.nominalDiterima, rumahA.rumah.nominalDefault);
      expect(barisB.pencatatan!.nominalDiterima, 1000);

      // Total sendiri di server = rekap lokal HP masing-masing; penggabungan lokal tidak mengubah angka.
      final rekapA = await RekapRepository(db: a.db, api: a.api, jam: _Hp.jam, mesin: a.mesin).rekapLokal(tA.tugas!.id);
      final rekapB = await RekapRepository(db: b.db, api: b.api, jam: _Hp.jam, mesin: b.mesin).rekapLokal(tB.tugas!.id);
      expect(anggotaA.totalDiterima, rekapA.totalDiterima);
      expect(anggotaB.totalDiterima, rekapB.totalDiterima);
      final lokalA = await a.regu.dataLokal(tA.tugas!.id);
      final gabung = r.gabungLokal(lokalA.pencatatanSaya, rumahLokal: lokalA.rumah);
      expect(gabung.ringkasan.totalDiterima, r.ringkasan.totalDiterima);
      expect(gabung.anggotaSaya!.totalDiterima, rekapA.totalDiterima);

      // Dari HP B regu yang sama; tugas orang lain → 404.
      final dariB = await b.regu.muat(tB.tugas!.id);
      expect(dariB.regu.nama, r.nama);
      expect(dariB.regu.ringkasan.totalDiterima, r.ringkasan.totalDiterima);
      await expectLater(b.api.regu(tA.tugas!.id), throwsA(isA<GalatServer>().having((g) => g.status, 'status', 404)));

      // Offline: cache terakhir dipakai.
      final offline = ReguRepository(
        db: a.db,
        api: DioJimpitanApi(kredensial: a.kredensial, baseUrl: 'http://127.0.0.1:9/api/v1'),
        jam: _Hp.jam,
      );
      final cache = await offline.muat(tA.tugas!.id);
      expect(cache.dariCache, isTrue);
      expect(cache.regu.ringkasan.totalDiterima, r.ringkasan.totalDiterima);

      // Rekap Saya (K-39): jadwal hari ini yang sudah absen masuk tercatat "hadir".
      final rekapSaya = RekapSaya.dariJson(await a.api.rekapSaya());
      final hariIni = rekapSaya.riwayat.firstWhere((j) => j.jadwalId == tA.jadwal.id);
      expect(hariIni.status, StatusKehadiran.hadir);
      expect(hariIni.regu, r.nama);
      expect(rekapSaya.kehadiran.hadir, greaterThanOrEqualTo(1));

      // ignore: avoid_print
      print(
        'Integrasi regu OK: ${r.nama} ${r.tanggalTugas} status=${r.status} '
        'total=${r.ringkasan.totalDiterima} ${r.ringkasan.sudahDitarik}/${r.ringkasan.jumlahRumah} rumah · '
        '${anggotaA.petugas.nama}=${anggotaA.totalDiterima} ${anggotaB.petugas.nama}=${anggotaB.totalDiterima} · '
        'rekap-saya hadir=${rekapSaya.kehadiran.hadir} denda=${rekapSaya.denda.totalBelumDibayar}',
      );
    },
    skip: baseUrl == null ? 'Set API_BASE_URL_INTEGRASI untuk menjalankan uji integrasi.' : false,
    timeout: const Timeout(Duration(minutes: 2)),
  );
}

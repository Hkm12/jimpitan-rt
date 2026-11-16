import 'dart:io';

import 'package:drift/drift.dart' show BooleanExpressionOperators;

import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:jimpitan_petugas/core/network/dio_jimpitan_api.dart';
import 'package:jimpitan_petugas/core/network/galat_api.dart';
import 'package:jimpitan_petugas/core/security/kredensial.dart';
import 'package:jimpitan_petugas/core/security/penyimpanan_aman.dart';
import 'package:jimpitan_petugas/core/sync/mesin_sinkron.dart';
import 'package:jimpitan_petugas/core/sync/status_sync.dart';
import 'package:jimpitan_petugas/core/utils/waktu.dart';
import 'package:jimpitan_petugas/features/absensi/data/absensi_repository.dart';
import 'package:jimpitan_petugas/features/absensi/data/jadwal_repository.dart';
import 'package:jimpitan_petugas/features/auth/data/auth_repository.dart';
import 'package:jimpitan_petugas/features/auth/data/info_perangkat.dart';
import 'package:jimpitan_petugas/features/pencatatan/data/pencatatan_repository.dart';
import 'package:jimpitan_petugas/features/pencatatan/domain/aturan_pencatatan.dart';
import 'package:jimpitan_petugas/features/rekap_tugas/data/rekap_repository.dart';
import 'package:jimpitan_petugas/features/rumah/data/rumah_repository.dart';
import 'package:jimpitan_petugas/features/rumah/domain/rumah_dengan_status.dart';

import '../pendukung/palsu.dart';

/// Uji integrasi opsional terhadap backend Laravel asli.
///
/// Jalankan (backend berisi DataContohSeeder):
///   API_BASE_URL_INTEGRASI=http://127.0.0.1:8100/api/v1 flutter test test/integrasi
/// Opsional: USERNAME_INTEGRASI (default petugas2), PASSWORD_INTEGRASI (default petugas123).
/// Uji ini MENGUBAH data server (absen masuk + satu pencatatan).
void main() {
  final baseUrl = Platform.environment['API_BASE_URL_INTEGRASI'];
  final username = Platform.environment['USERNAME_INTEGRASI'] ?? 'petugas2';
  final password = Platform.environment['PASSWORD_INTEGRASI'] ?? 'petugas123';

  setUpAll(() => initializeDateFormatting('id_ID'));

  test(
    'login → pull → absen → push → rekap terhadap backend asli',
    () async {
      final db = dbUji();
      addTearDown(db.close);
      const jam = JamSistem();
      final kredensial = PenyimpanKredensial(PenyimpananAmanMemori());
      final galatSesi = <GalatServer>[];
      final api = DioJimpitanApi(kredensial: kredensial, baseUrl: baseUrl!, saatGalatSesi: galatSesi.add);
      final auth = AuthRepository(
        api: api,
        db: db,
        kredensial: kredensial,
        info: const InfoPerangkatTetap(nama: 'Uji Integrasi'),
      );
      final mesin = MesinSinkron(api: api, db: db);

      // 1. Login (perangkat baru → bila akun aktif di perangkat lain, konfirmasi paksa).
      try {
        await auth.login(username: username, password: password);
      } on GalatServer catch (g) {
        expect(g.kode, 'PERANGKAT_LAIN_AKTIF');
        await auth.login(username: username, password: password, paksa: true);
      }
      expect(await kredensial.token(), isNotNull);

      // 2. Pull snapshot.
      final h1 = await mesin.sinkron();
      expect(h1.berhasil, isTrue, reason: h1.ringkasan);
      expect(await db.select(db.rumahLokal).get(), isNotEmpty);
      expect(await db.select(db.qrLokal).get(), isNotEmpty);
      expect(await mesin.meta.offsetServerMs(), isNotNull);
      final offset = (await mesin.meta.offsetServerMs())!;
      expect(offset.abs(), lessThan(60000), reason: 'jam HP & server di mesin yang sama');

      // 3. Absen masuk (online, waktu server).
      final jadwalRepo = JadwalRepository(db, jam);
      final jadwal = await jadwalRepo.jadwalRelevan();
      expect(jadwal, isNotEmpty, reason: 'DataContohSeeder membuat jadwal hari ini');
      final k = jadwal.first;
      if (!k.sudahMasuk) {
        final absen = await AbsensiRepository(db: db, api: api, jam: jam).absen(AksiAbsensi.masuk, k.jadwal.id);
        expect(absen.online, isTrue);
      }
      final tugas = await jadwalRepo.tugasUntukMencatat();
      expect(tugas, isNotNull);

      // 4. Catat satu rumah yang belum dicatat (scan QR bila QR tersedia), lalu push.
      final rumahList = await RumahRepository(db).daftar(tugas!.jadwal.periodeId);
      final belum = rumahList.firstWhere((r) => r.status == StatusCatatRumah.belum);
      final qr = await (db.select(
        db.qrLokal,
      )..where((q) => q.rumahId.equals(belum.rumah.id) & q.aktif.equals(true))).getSingleOrNull();
      final repo = PencatatanRepository(db: db, jam: jam);
      final p = await repo.simpanBaru(
        tugasId: tugas.tugas!.id,
        rumahId: belum.rumah.id,
        nominalDiterima: belum.rumah.nominalDefault,
        status: StatusPencatatan.terkumpul,
        metode: qr == null ? MetodeInput.manual : MetodeInput.scanQr,
        qrToken: qr?.isiQr,
        catatan: qr == null ? 'Uji integrasi tanpa QR' : null,
      );
      final h2 = await mesin.sinkron();
      expect(h2.berhasil, isTrue, reason: h2.ringkasan);
      expect(h2.push.diterima, 1, reason: h2.ringkasan);
      final terkirim = (await repo.ambil(p.id))!;
      expect([terkirim.statusSync, terkirim.pernahTerkirim], [StatusSync.terkirim, true]);
      expect(await mesin.outbox.jumlah(), 0);

      // Edit → versi 2 diterima; kirim ulang versi lama → duplikat (idempoten).
      await repo.ubah(p.id, nominalDiterima: 0, status: StatusPencatatan.belumBayar, catatan: 'Uji edit');
      final h3 = await mesin.sinkron();
      expect(h3.push.diterima, 1, reason: h3.ringkasan);
      final ulang = await api.push(
        batchId:
            '00000000-0000-4000-8000-${DateTime.now().microsecondsSinceEpoch.toString().padLeft(12, '0').substring(0, 12)}',
        items: [PencatatanRepository.payloadPush((await repo.ambil(p.id))!)],
      );
      expect((ulang['hasil'] as List).single['hasil'], 'duplikat');

      // 5. Rekap: lokal = server.
      final rekapRepo = RekapRepository(db: db, api: api, jam: jam, mesin: mesin);
      final lokal = await rekapRepo.rekapLokal(tugas.tugas!.id);
      final server = await rekapRepo.rekapServer(tugas.tugas!.id);
      expect(server, isNotNull);
      expect(server!.jumlahRumah, lokal.jumlahRumah);
      expect(server.totalDiterima, lokal.totalDiterima);

      expect(galatSesi, isEmpty);
      // ignore: avoid_print
      print(
        'Integrasi OK: user=$username offset=${offset}ms rumah=${rumahList.length} '
        'rekap server ${server.jumlahRumah} rumah / ${server.totalDiterima}',
      );
    },
    skip: baseUrl == null ? 'Set API_BASE_URL_INTEGRASI untuk menjalankan uji integrasi.' : false,
    timeout: const Timeout(Duration(minutes: 2)),
  );
}

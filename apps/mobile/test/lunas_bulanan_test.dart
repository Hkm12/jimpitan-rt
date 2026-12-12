import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:jimpitan_petugas/core/database/app_database.dart';
import 'package:jimpitan_petugas/core/providers.dart';
import 'package:jimpitan_petugas/core/sync/pemicu_push_segera.dart';
import 'package:jimpitan_petugas/core/sync/meta_sync_repository.dart';
import 'package:jimpitan_petugas/core/sync/penerap_pull.dart';
import 'package:jimpitan_petugas/core/ui/tema.dart';
import 'package:jimpitan_petugas/features/lunas_bulanan/domain/status_lunas.dart';
import 'package:jimpitan_petugas/features/pencatatan/domain/aturan_pencatatan.dart';
import 'package:jimpitan_petugas/features/pencatatan/presentation/screens/form_pencatatan_screen.dart';
import 'package:jimpitan_petugas/features/rumah/data/rumah_repository.dart';
import 'package:jimpitan_petugas/features/sinkronisasi/presentation/providers/sinkron_provider.dart';

import 'pendukung/palsu.dart';

Map<String, dynamic> muatanLunas({
  required String rumahId,
  int total = 8000,
  bool lunas = true,
  bool terverifikasi = true,
  int saldoBulanDepan = 0,
}) => {
  'rumah_id': rumahId,
  'bulan': '2026-11',
  'target': 8000,
  'saldo_awal': 0,
  'terbayar_bulan_ini': total,
  'total': total,
  'lunas': lunas,
  'terverifikasi': terverifikasi,
  'saldo_bulan_depan': saldoBulanDepan,
};

Map<String, dynamic> responsPullLunas(List<Map<String, dynamic>>? lunas) => {
  'cursor_baru': '2026-11-16T13:00:00.000Z',
  'snapshot_penuh': false,
  'pengaturan': {'nominal_default': 2000, 'target_bulanan': 8000},
  'lunas_bulanan': ?lunas,
};

Future<void> sisipLunas(
  AppDatabase db, {
  required String rumahId,
  int total = 8000,
  bool lunas = true,
  bool terverifikasi = true,
  int saldoBulanDepan = 0,
}) => db
    .into(db.lunasBulananLokal)
    .insert(
      LunasBulananLokalCompanion.insert(
        rumahId: rumahId,
        bulan: '2026-11',
        target: 8000,
        saldoAwal: 0,
        terbayarBulanIni: total,
        total: total,
        lunas: lunas,
        terverifikasi: terverifikasi,
        saldoBulanDepan: saldoBulanDepan,
      ),
    );

StatusLunasRumah statusUji({bool lunas = true}) => StatusLunasRumah(
  rumahId: Uji.rumahA,
  bulan: '2026-11',
  target: 8000,
  saldoAwal: 0,
  terbayarBulanIni: 8000,
  total: 8000,
  lunas: lunas,
  terverifikasi: true,
  saldoBulanDepan: 0,
);

void main() {
  setUpAll(() => initializeDateFormatting('id_ID'));

  group('penyimpanan lunas_bulanan dari pull', () {
    test('tersimpan utuh dan selalu diganti penuh pada pull berikutnya', () async {
      final db = dbUji();
      addTearDown(db.close);
      final terap = PenerapPull(db, MetaSyncRepository(db));

      await terap.terapkan(
        responsPullLunas([muatanLunas(rumahId: Uji.rumahA), muatanLunas(rumahId: Uji.rumahB)]),
        sekarang: waktuUji,
      );
      var baris = await db.select(db.lunasBulananLokal).get();
      expect(baris, hasLength(2));
      final a = baris.singleWhere((b) => b.rumahId == Uji.rumahA);
      expect(a.bulan, '2026-11');
      expect(a.target, 8000);
      expect(a.total, 8000);
      expect(a.lunas, isTrue);
      expect(a.terverifikasi, isTrue);

      // Pull berikutnya: rumah B hilang dari daftar server → baris lokalnya ikut hilang
      // (server selalu mengirim posisi bulan berjalan secara utuh).
      await terap.terapkan(
        responsPullLunas([muatanLunas(rumahId: Uji.rumahA, total: 6000, lunas: false)]),
        sekarang: waktuUji,
      );
      baris = await db.select(db.lunasBulananLokal).get();
      expect(baris, hasLength(1));
      expect(baris.single.total, 6000);
      expect(baris.single.lunas, isFalse);
    });

    test('pull tanpa kunci lunas_bulanan tidak mengubah data lokal', () async {
      final db = dbUji();
      addTearDown(db.close);
      await sisipLunas(db, rumahId: Uji.rumahA);
      await PenerapPull(db, MetaSyncRepository(db)).terapkan(responsPullLunas(null), sekarang: waktuUji);
      expect(await db.select(db.lunasBulananLokal).get(), hasLength(1));
    });

    test('daftar rumah memuat status lunas untuk penanda', () async {
      final db = dbUji();
      addTearDown(db.close);
      await isiDataDasar(db);
      await sisipLunas(db, rumahId: Uji.rumahA);

      final daftar = await RumahRepository(db).daftar(null);
      expect(daftar.singleWhere((d) => d.rumah.id == Uji.rumahA).lunas?.lunas, isTrue);
      expect(daftar.singleWhere((d) => d.rumah.id == Uji.rumahB).lunas, isNull);
    });
  });

  group('AturanLunas', () {
    test('nama bulan dan bulan berikutnya', () {
      final s = statusUji();
      expect(s.namaBulan, 'November 2026');
      expect(s.namaBulanDepan, 'Desember 2026');
      expect(s.teksProgres, 'Rp 8.000 / Rp 8.000');
      expect(s.pecahanProgres, 1);
    });

    test('konfirmasi hanya untuk pencatatan baru bernominal positif pada rumah lunas', () {
      expect(AturanLunas.perluKonfirmasiBulanDepan(statusUji(), 2000), isTrue);
      expect(AturanLunas.perluKonfirmasiBulanDepan(statusUji(), 0), isFalse);
      expect(AturanLunas.perluKonfirmasiBulanDepan(statusUji(lunas: false), 2000), isFalse);
      expect(AturanLunas.perluKonfirmasiBulanDepan(null, 2000), isFalse);
    });

    test('label tombol mengikuti kondisi konfirmasi', () {
      expect(
        AturanLunas.labelTombolSimpan(statusUji(), ubah: false, nominalDiterima: 2000),
        'Catat untuk Bulan Depan',
      );
      expect(AturanLunas.labelTombolSimpan(statusUji(), ubah: true, nominalDiterima: 2000), 'Simpan');
      expect(AturanLunas.labelTombolSimpan(statusUji(lunas: false), ubah: false, nominalDiterima: 2000), 'Simpan');
      expect(AturanLunas.labelTombolSimpan(null, ubah: false, nominalDiterima: 2000), 'Simpan');
    });

    test('isi dialog menyebut bulan berjalan dan bulan berikutnya', () {
      expect(
        AturanLunas.isiKonfirmasiBulanDepan(statusUji(), 2000),
        'Rumah ini SUDAH LUNAS November 2026. Catat Rp 2.000 sebagai pembayaran Desember 2026?',
      );
    });
  });

  group('form pencatatan — status lunas', () {
    Future<AppDatabase> pasang(WidgetTester tester, {required bool lunas}) async {
      tester.view.physicalSize = const Size(1080, 2600);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.reset);
      final db = dbUji();
      await tester.runAsync(() async {
        await isiDataDasar(db);
        await sisipLunas(
          db,
          rumahId: Uji.rumahA,
          total: lunas ? 8000 : 6000,
          lunas: lunas,
          terverifikasi: lunas,
          saldoBulanDepan: lunas ? 2000 : 0,
        );
      });
      final pemicu = PemicuPushSegera(jalankan: () async {}, putaranBerjalan: () => null, jeda: Duration.zero);
      addTearDown(pemicu.tutup);
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            databaseProvider.overrideWithValue(db),
            jamProvider.overrideWithValue(JamPalsu(waktuUji)),
            pembuatIdProvider.overrideWithValue(IdBerurut()),
            pemicuPushSegeraProvider.overrideWithValue(pemicu),
          ],
          child: MaterialApp(
            theme: TemaAplikasi.gelap(),
            home: FormPencatatanScreen.baru(
              tugasId: Uji.tugas,
              rumahId: Uji.rumahA,
              metode: MetodeInput.scanQr,
              isiQr: Uji.isiQrA,
            ),
          ),
        ),
      );
      for (var i = 0; i < 10; i++) {
        await tester.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 20)));
        await tester.pump();
      }
      return db;
    }

    testWidgets('rumah lunas: banner tampil, tombol "Catat untuk Bulan Depan", dialog wajib sebelum simpan', (
      tester,
    ) async {
      final db = await pasang(tester, lunas: true);
      addTearDown(db.close);

      expect(find.textContaining('SUDAH LUNAS'), findsOneWidget);
      expect(find.textContaining('Saldo Desember 2026'), findsOneWidget);
      final tombol = find.widgetWithText(FilledButton, 'Catat untuk Bulan Depan');
      expect(tombol, findsOneWidget);

      // Ketuk simpan → dialog konfirmasi muncul, belum ada pencatatan tersimpan.
      await tester.tap(tombol);
      await tester.pumpAndSettle();
      expect(find.text('Catat untuk bulan depan?'), findsOneWidget);
      expect(find.textContaining('sebagai pembayaran Desember 2026?'), findsOneWidget);
      expect(await tester.runAsync(() => db.select(db.pencatatanLokal).get()), isEmpty);

      // Batal → dialog tertutup, tetap belum tersimpan.
      await tester.tap(find.widgetWithText(TextButton, 'Batal'));
      await tester.pumpAndSettle();
      expect(find.text('Catat untuk bulan depan?'), findsNothing);
      expect(await tester.runAsync(() => db.select(db.pencatatanLokal).get()), isEmpty);

      // Ulangi dan setujui → pencatatan tersimpan sebagai antrean sinkron biasa.
      await tester.tap(tombol);
      await tester.pumpAndSettle();
      await tester.tap(find.widgetWithText(FilledButton, 'Catat'));
      await tester.pump();
      final tersimpan = await tester.runAsync(() => db.select(db.pencatatanLokal).get());
      expect(tersimpan, hasLength(1));
      expect(tersimpan!.single.nominalDiterima, 2000);
      expect(tersimpan.single.statusSync, 'tertunda');

      await tester.pump(const Duration(seconds: 5)); // habiskan timer snackbar & pemicu
    });

    testWidgets('rumah belum lunas: progres tampil dan simpan langsung tanpa dialog', (tester) async {
      final db = await pasang(tester, lunas: false);
      addTearDown(db.close);

      expect(find.text('Rp 6.000 / Rp 8.000'), findsOneWidget);
      expect(find.textContaining('SUDAH LUNAS'), findsNothing);
      await tester.tap(find.widgetWithText(FilledButton, 'Simpan'));
      await tester.pump();
      expect(find.text('Catat untuk bulan depan?'), findsNothing);
      final tersimpan = await tester.runAsync(() => db.select(db.pencatatanLokal).get());
      expect(tersimpan, hasLength(1));

      await tester.pump(const Duration(seconds: 5));
    });
  });
}

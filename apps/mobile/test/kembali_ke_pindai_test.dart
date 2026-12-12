import 'package:drift/drift.dart' show DatabaseConnection;
import 'package:drift/native.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:jimpitan_petugas/core/database/app_database.dart';
import 'package:jimpitan_petugas/core/providers.dart';
import 'package:jimpitan_petugas/features/pencatatan/domain/aturan_pencatatan.dart';
import 'package:jimpitan_petugas/features/pencatatan/presentation/screens/form_pencatatan_screen.dart';
import 'package:jimpitan_petugas/features/scan_qr/presentation/screens/scan_qr_screen.dart';

import 'pendukung/palsu.dart';

/// Koreksi UX Ilham (2026-12-09 malam): setelah petugas MENYIMPAN catatan
/// dari alur scan, aplikasi harus kembali OTOMATIS ke layar scan (kamera
/// siap memindai rumah berikutnya) dengan penanda kecil rumah terakhir yang
/// tersimpan — bukan pop kembali ke Beranda seperti sebelumnya.
void main() {
  setUpAll(() {
    initializeDateFormatting('id_ID');
    // Lingkungan uji tidak punya kamera/audio sungguhan: pasang mock saluran
    // plugin agar widget asli tetap bisa dipompa tanpa MissingPluginException.
    // - mobile_scanner: izin dianggap sudah diberikan ('state' → authorized),
    //   tetapi 'start' kamera digagalkan dengan PlatformException — plugin
    //   mengubahnya menjadi MobileScannerException dan ScanQrScreen
    //   menampilkannya lewat errorBuilder (sama seperti kamera bermasalah di
    //   perangkat asli). Saluran event-nya dijawab sukses tanpa peristiwa.
    // - audioplayers (bunyi sukses saat simpan): semua panggilan dijawab
    //   kosong; saluran event globalnya dijawab sukses.
    final messenger = TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;
    messenger.setMockMethodCallHandler(
      const MethodChannel('dev.steenbakker.mobile_scanner/scanner/method'),
      (panggilan) async {
        switch (panggilan.method) {
          case 'state':
            return 1; // MobileScannerAuthorizationState.authorized
          case 'start':
            throw PlatformException(
              code: 'kamera-uji',
              message: 'Kamera tidak tersedia di lingkungan uji.',
            );
          default:
            return null;
        }
      },
    );
    messenger.setMockMethodCallHandler(
      const MethodChannel('xyz.luan/audioplayers'),
      (panggilan) async => null,
    );
    for (final saluran in [
      'dev.steenbakker.mobile_scanner/scanner/event',
      'dev.steenbakker.mobile_scanner/scanner/deviceOrientation',
      'xyz.luan/audioplayers.global/events',
    ]) {
      messenger.setMockMessageHandler(
        saluran,
        (pesan) async => const StandardMethodCodec().encodeSuccessEnvelope(null),
      );
    }
  });

  Future<AppDatabase> pasang(WidgetTester tester) async {
    final db = AppDatabase(
      DatabaseConnection(NativeDatabase.memory(), closeStreamsSynchronously: true),
    );
    await tester.runAsync(() => isiDataDasar(db));
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          databaseProvider.overrideWithValue(db),
          apiProvider.overrideWithValue(ApiPalsu()),
          jamProvider.overrideWithValue(JamPalsu(waktuUji)),
        ],
        child: MaterialApp(
          home: Builder(
            builder: (context) => Scaffold(
              body: Center(
                child: FilledButton(
                  // Meniru jalur scan QR: layar scan DIGANTI form
                  // (pushReplacement), jadi pop dari form jatuh ke Beranda.
                  onPressed: () => Navigator.of(context).pushReplacement(
                    MaterialPageRoute<void>(
                      builder: (_) => const FormPencatatanScreen.baru(
                        tugasId: Uji.tugas,
                        rumahId: Uji.rumahA,
                        metode: MetodeInput.scanQr,
                        isiQr: Uji.isiQrA,
                        kembaliKePindai: true,
                      ),
                    ),
                  ),
                  child: const Text('Mulai dari scan'),
                ),
              ),
            ),
          ),
        ),
      ),
    );
    return db;
  }

  Future<void> tunggu(WidgetTester tester) async {
    for (var i = 0; i < 10; i++) {
      await tester.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 20)));
      await tester.pump();
    }
    // Majukan jam palsu melewati animasi transisi rute (pushReplacement
    // mempertahankan rute lama di pohon widget sampai transisi selesai).
    for (var i = 0; i < 20; i++) {
      await tester.pump(const Duration(milliseconds: 100));
    }
  }

  testWidgets(
    'simpan dari alur scan → mendarat di layar scan baru dengan penanda "Terakhir tersimpan: A-01"',
    (tester) async {
      final db = await pasang(tester);
      await tester.tap(find.text('Mulai dari scan'));
      await tunggu(tester);
      expect(find.byType(FormPencatatanScreen), findsOneWidget);
      expect(find.text('A-01'), findsWidgets);

      await tester.scrollUntilVisible(
        find.text('Simpan'),
        200,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.tap(find.text('Simpan'));
      await tunggu(tester);

      // Form terganti layar scan (bukan pop ke Beranda "Mulai dari scan")…
      expect(find.byType(FormPencatatanScreen), findsNothing);
      expect(find.text('Mulai dari scan'), findsNothing);
      expect(find.byType(ScanQrScreen), findsOneWidget);
      // …dengan penanda rumah terakhir yang tersimpan.
      expect(find.text('Terakhir tersimpan: A-01'), findsOneWidget);
      // Catatan benar-benar tersimpan di basis data lokal.
      final baris = await tester.runAsync(() => db.select(db.pencatatanLokal).get());
      expect(baris, hasLength(1));
      await db.close();
    },
  );

  testWidgets(
    'form BUKAN alur scan (kembaliKePindai mati) tetap pop seperti biasa setelah simpan',
    (tester) async {
      final db = AppDatabase(
        DatabaseConnection(NativeDatabase.memory(), closeStreamsSynchronously: true),
      );
      await tester.runAsync(() => isiDataDasar(db));
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            databaseProvider.overrideWithValue(db),
            apiProvider.overrideWithValue(ApiPalsu()),
            jamProvider.overrideWithValue(JamPalsu(waktuUji)),
          ],
          child: MaterialApp(
            home: Builder(
              builder: (context) => Scaffold(
                body: Center(
                  child: FilledButton(
                    onPressed: () => Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => const FormPencatatanScreen.baru(
                          tugasId: Uji.tugas,
                          rumahId: Uji.rumahA,
                          metode: MetodeInput.manual,
                        ),
                      ),
                    ),
                    child: const Text('Buka form biasa'),
                  ),
                ),
              ),
            ),
          ),
        ),
      );
      await tester.tap(find.text('Buka form biasa'));
      await tunggu(tester);
      expect(find.byType(FormPencatatanScreen), findsOneWidget);

      // Metode manual wajib catatan: isi dulu agar simpan lolos periksa.
      await tester.scrollUntilVisible(
        find.byType(TextField).last,
        200,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.enterText(find.byType(TextField).last, 'Catatan uji form biasa');
      await tester.scrollUntilVisible(
        find.text('Simpan'),
        200,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.tap(find.text('Simpan'));
      await tunggu(tester);

      // Pop kembali ke layar asal; tidak ada layar scan yang muncul.
      expect(find.byType(FormPencatatanScreen), findsNothing);
      expect(find.byType(ScanQrScreen), findsNothing);
      expect(find.text('Buka form biasa'), findsOneWidget);
      await db.close();
    },
  );
}

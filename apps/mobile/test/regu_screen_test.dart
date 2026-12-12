import 'package:drift/drift.dart' show DatabaseConnection;
import 'package:drift/native.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:jimpitan_petugas/core/database/app_database.dart';
import 'package:jimpitan_petugas/core/network/galat_api.dart';
import 'package:jimpitan_petugas/core/providers.dart';
import 'package:jimpitan_petugas/features/regu/presentation/screens/regu_screen.dart';

import 'pendukung/palsu.dart';
import 'pendukung/data_regu.dart';

void main() {
  setUpAll(() => initializeDateFormatting('id_ID'));

  Future<(AppDatabase, ApiPalsu)> pasang(WidgetTester tester) async {
    final db = AppDatabase(DatabaseConnection(NativeDatabase.memory(), closeStreamsSynchronously: true));
    await tester.runAsync(() => isiDataDasar(db));
    final api = ApiPalsu()..saatRegu = (_) async => responsRegu();
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          databaseProvider.overrideWithValue(db),
          apiProvider.overrideWithValue(api),
          jamProvider.overrideWithValue(JamPalsu(waktuUji)),
        ],
        child: const MaterialApp(home: ReguScreen(tugasId: Uji.tugas)),
      ),
    );
    return (db, api);
  }

  Future<void> tunggu(WidgetTester tester) async {
    for (var i = 0; i < 8; i++) {
      await tester.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 20)));
      await tester.pump();
    }
  }

  int jumlahRegu(ApiPalsu api) => api.panggilan.where((p) => p == 'regu').length;

  testWidgets(
    'rekap gabungan: total regu, blok per petugas (Anda di atas), belum ditarik, tugas saya; polling berhenti di latar & saat ditutup',
    (tester) async {
      final (db, api) = await pasang(tester);
      await tunggu(tester);

      expect(find.text('Blok A'), findsOneWidget);
      expect(find.text('Total uang regu'), findsOneWidget);
      expect(find.text('Rp 3.000'), findsOneWidget);
      expect(find.textContaining('Diperbarui '), findsOneWidget);
      expect(find.text('2 dari 3 rumah sudah ditarik'), findsOneWidget);
      // Bagian Serahkan Regu (2026-12-08) membuat kepala layar lebih panjang: gulir ke anggota.
      await tester.scrollUntilVisible(find.text('Budi (Anda)'), 300, scrollable: find.byType(Scrollable).first);
      expect(find.text('Budi (Anda)'), findsOneWidget);
      // Blok Budi: jam masuk, lencana kehadiran terhitung, rumahnya, subtotal kecilnya.
      expect(find.textContaining('Masuk 19.00 WIB'), findsWidgets);
      expect(find.text('Dihitung hadir'), findsWidgets);
      expect(find.textContaining('A-01 · Terkumpul'), findsOneWidget);
      await tester.scrollUntilVisible(find.text('Siti'), 300, scrollable: find.byType(Scrollable).first);
      expect(find.text('Siti'), findsOneWidget);
      // Blok milik sendiri selalu di atas blok anggota lain.
      expect(tester.getTopLeft(find.text('Budi (Anda)')).dy, lessThan(tester.getTopLeft(find.text('Siti')).dy));
      expect(find.textContaining('A-02 · Sebagian'), findsOneWidget);
      expect(find.textContaining('Pulang 21.00 WIB'), findsOneWidget);

      // Rumah yang belum ditarik siapa pun tampil di bagian tersendiri di bawah blok anggota.
      await tester.scrollUntilVisible(
        find.textContaining('Belum ditarik ('),
        300,
        scrollable: find.byType(Scrollable).first,
      );
      expect(find.text('Belum ditarik (1)'), findsOneWidget);
      await tester.scrollUntilVisible(find.textContaining('A-03'), 300, scrollable: find.byType(Scrollable).first);
      expect(find.textContaining('A-03'), findsOneWidget);

      // Bagian "Tugas saya" (bekas layar Rekap Tugas) ada di kaki rekap gabungan.
      await tester.scrollUntilVisible(find.text('Tugas saya'), 300, scrollable: find.byType(Scrollable).first);
      expect(find.text('Tugas saya'), findsOneWidget);
      await tunggu(tester); // rekap lokal (DB) dimuat asinkron
      await tester.scrollUntilVisible(find.text('Total diterima'), 300, scrollable: find.byType(Scrollable).first);
      expect(find.text('Total diterima'), findsOneWidget);

      // Polling ±15 detik selama di depan.
      final awal = jumlahRegu(api);
      await tester.pump(const Duration(seconds: 16));
      await tunggu(tester);
      expect(jumlahRegu(api), awal + 1);

      // Aplikasi ke latar → berhenti.
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.hidden);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
      final saatLatar = jumlahRegu(api);
      await tester.pump(const Duration(seconds: 60));
      expect(jumlahRegu(api), saatLatar);

      // Kembali ke depan → langsung memuat lagi; kini offline → data terakhir dari cache.
      api.saatRegu = (_) async => throw const GalatJaringan();
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.hidden);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tunggu(tester);
      expect(jumlahRegu(api), saatLatar + 1);
      await tester.scrollUntilVisible(
        find.textContaining('Offline — data regu terakhir pukul'),
        -300,
        scrollable: find.byType(Scrollable).first,
      );
      expect(find.textContaining('Offline — data regu terakhir pukul'), findsOneWidget);

      // Layar ditutup → timer berhenti (test gagal bila ada timer tertinggal).
      await tester.pumpWidget(const SizedBox());
      await tester.pump(const Duration(seconds: 60));
      await tester.runAsync(db.close);
    },
  );
}

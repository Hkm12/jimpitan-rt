import 'dart:convert';

import 'package:drift/drift.dart' show DatabaseConnection;
import 'package:drift/native.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:jimpitan_petugas/app/aplikasi.dart';
import 'package:jimpitan_petugas/core/database/app_database.dart';
import 'package:jimpitan_petugas/core/providers.dart';
import 'package:jimpitan_petugas/core/security/penyimpanan_aman.dart';
import 'package:jimpitan_petugas/features/sinkronisasi/presentation/widgets/pemicu_sinkron.dart';

import 'pendukung/palsu.dart';

void main() {
  setUpAll(() => initializeDateFormatting('id_ID'));

  Future<(AppDatabase, PenyimpananAmanMemori)> pasang(WidgetTester tester, {bool login = false}) async {
    // closeStreamsSynchronously: stream drift ditutup tanpa timer (lingkungan fake-async widget test).
    final db = AppDatabase(DatabaseConnection(NativeDatabase.memory(), closeStreamsSynchronously: true));
    final aman = PenyimpananAmanMemori();
    if (login) {
      aman.isi[KunciAman.token] = 'token';
      aman.isi[KunciAman.profil] = jsonEncode({
        'id': 'u1',
        'nama': 'Budi Petugas',
        'username': 'petugas1',
        'wajib_ganti_password': false,
        'petugas': {'id': 'pt1', 'kode_petugas': 'P001'},
      });
      await tester.runAsync(() => isiDataDasar(db));
    }
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          databaseProvider.overrideWithValue(db),
          penyimpananAmanProvider.overrideWithValue(aman),
          apiProvider.overrideWithValue(ApiPalsu()..saatPull = (_) async => {'snapshot_penuh': false}),
          jamProvider.overrideWithValue(JamPalsu(waktuUji)),
          perubahanKonektivitasProvider.overrideWithValue(const Stream<bool>.empty()),
        ],
        child: const AplikasiPetugas(),
      ),
    );
    return (db, aman);
  }

  Future<void> tunggu(WidgetTester tester) async {
    for (var i = 0; i < 10; i++) {
      await tester.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 20)));
      await tester.pump();
    }
  }

  testWidgets('tanpa sesi tersimpan menampilkan layar login', (tester) async {
    final (db, _) = await pasang(tester);
    await tunggu(tester);
    expect(find.text('Aplikasi Petugas'), findsOneWidget);
    expect(find.widgetWithText(FilledButton, 'Masuk'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
    await tester.runAsync(db.close);
  });

  testWidgets('sesi aktif menampilkan beranda dengan jadwal, tombol scan, dan indikator sinkron', (tester) async {
    final (db, _) = await pasang(tester, login: true);
    await tunggu(tester);
    expect(find.text('Scan QR Rumah'), findsOneWidget);
    expect(find.text('Jadwal tugas'), findsOneWidget);
    expect(find.textContaining('Periode 2026-W47'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
    await tester.runAsync(db.close);
  });
}

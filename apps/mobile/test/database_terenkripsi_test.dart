import 'dart:io';

import 'package:drift/drift.dart';
import 'package:drift/native.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jimpitan_petugas/core/database/app_database.dart';
import 'package:jimpitan_petugas/core/database/pembuka_database.dart';
import 'package:jimpitan_petugas/core/security/penyimpanan_aman.dart';

/// A-64: database dienkripsi SQLCipher (library dibundel lewat hooks package:sqlite3).
void main() {
  late Directory dir;
  setUp(() => dir = Directory.systemTemp.createTempSync('jimpitan_db_'));
  tearDown(() => dir.deleteSync(recursive: true));

  AppDatabase buka(File f, String kunci) =>
      AppDatabase(NativeDatabase(f, setup: (db) => siapkanKoneksiTerenkripsi(db, kunci)));

  test('file database tidak dapat dibaca tanpa kunci yang benar', () async {
    final f = File('${dir.path}/uji.db');
    final kunci = acakHeksa(32);
    final db = buka(f, kunci);
    await db.into(db.metaSync).insert(MetaSyncCompanion.insert(kunci: 'rahasia', nilai: const Value('isi-sensitif')));
    await db.close();

    expect(f.readAsBytesSync().length, greaterThan(0));
    expect(String.fromCharCodes(f.readAsBytesSync()).contains('SQLite format 3'), isFalse);
    expect(String.fromCharCodes(f.readAsBytesSync()).contains('isi-sensitif'), isFalse);

    final dbBenar = buka(f, kunci);
    expect((await dbBenar.select(dbBenar.metaSync).getSingle()).nilai, 'isi-sensitif');
    await dbBenar.close();

    final dbSalah = buka(f, acakHeksa(32));
    await expectLater(dbSalah.select(dbBenar.metaSync).get(), throwsA(anything));
    await dbSalah.close();
  });

  test('kunci database dibuat sekali lalu dipakai ulang', () async {
    final aman = PenyimpananAmanMemori();
    final k1 = await ambilAtauBuatKunciDatabase(aman);
    final k2 = await ambilAtauBuatKunciDatabase(aman);
    expect(k1, hasLength(64));
    expect(k2, k1);
  });

  test('format kunci tidak valid ditolak', () {
    final f = File('${dir.path}/salah.db');
    final db = buka(f, "x'; DROP TABLE");
    expect(db.select(db.metaSync).get(), throwsA(anything));
  });
}

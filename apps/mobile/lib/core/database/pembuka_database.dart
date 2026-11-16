import 'dart:io';

import 'package:drift/drift.dart';
import 'package:drift/native.dart';
import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';
import 'package:sqlite3/sqlite3.dart' as s3;

import 'app_database.dart';

const String namaFileDatabase = 'jimpitan_petugas.db';

/// Membuka database SQLCipher (A-64). [kunci] adalah frasa acak yang disimpan di
/// Android Keystore lewat flutter_secure_storage (lihat `KunciDatabase`).
///
/// Library SQLCipher dibundel oleh package:sqlite3 melalui build hooks
/// (`hooks.user_defines.sqlite3.source: sqlcipher` di pubspec.yaml).
Future<AppDatabase> bukaDatabaseTerenkripsi(String kunci, {File? file}) async {
  final berkas = file ?? File(p.join((await getApplicationSupportDirectory()).path, namaFileDatabase));
  return AppDatabase(
    NativeDatabase.createInBackground(
      berkas,
      setup: (db) => siapkanKoneksiTerenkripsi(db, kunci),
    ),
  );
}

/// Dipanggil pada setiap koneksi baru sebelum query lain. Melempar [StateError]
/// bila library yang termuat bukan SQLCipher (database tidak boleh tersimpan polos).
void siapkanKoneksiTerenkripsi(s3.Database db, String kunci) {
  final versiCipher = db.select('PRAGMA cipher_version');
  if (versiCipher.isEmpty || (versiCipher.first.values.first as String?)?.isNotEmpty != true) {
    throw StateError('SQLCipher tidak tersedia; database tidak dibuka tanpa enkripsi.');
  }
  // Kunci hanya berisi karakter heksadesimal sehingga aman disisipkan.
  if (!RegExp(r'^[0-9a-f]{32,128}$').hasMatch(kunci)) {
    throw ArgumentError('Format kunci database tidak valid.');
  }
  db.execute("PRAGMA key = '$kunci'");
  // Verifikasi kunci: gagal di sini bila file dienkripsi dengan kunci lain.
  db.select('SELECT count(*) FROM sqlite_master');
  db.execute('PRAGMA foreign_keys = ON');
  db.execute('PRAGMA journal_mode = WAL');
  db.execute('PRAGMA busy_timeout = 5000');
}

/// Executor in-memory untuk pengujian.
QueryExecutor executorMemori() => NativeDatabase.memory();

import 'dart:async';

import 'package:drift/drift.dart';

/// Membuat stream yang menghitung ulang [hitung] setiap kali salah satu [tabel] berubah.
/// Dipakai untuk tampilan yang menggabungkan beberapa tabel (offline-first: UI membaca SQLite).
Stream<T> pantauTabel<T>(
  GeneratedDatabase db,
  Iterable<ResultSetImplementation<dynamic, dynamic>> tabel,
  Future<T> Function() hitung,
) async* {
  yield await hitung();
  await for (final _ in db.tableUpdates(TableUpdateQuery.onAllTables(tabel))) {
    yield await hitung();
  }
}

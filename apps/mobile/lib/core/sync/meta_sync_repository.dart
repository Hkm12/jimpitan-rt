import 'dart:convert';

import 'package:drift/drift.dart';

import '../database/app_database.dart';

/// Kunci di tabel `meta_sync`.
abstract final class KunciMeta {
  static const cursorPull = 'cursor_pull';
  static const offsetServerMs = 'offset_server_ms';
  static const terakhirSyncAt = 'terakhir_sync_at';
  static const pemilikUserId = 'pemilik_user_id';
  static const pemilikNama = 'pemilik_nama';
  static const pengaturan = 'pengaturan';

  /// Respons terakhir `GET /mobile/rekap-saya` + waktu ambil (K-39), untuk tampilan offline
  /// dan peringatan tunggakan denda di beranda.
  static const rekapSaya = 'rekap_saya';
}

/// Akses `meta_sync`: cursor pull, offset waktu server, waktu sinkron terakhir, pemilik data.
class MetaSyncRepository {
  MetaSyncRepository(this._db);

  final AppDatabase _db;

  Future<String?> baca(String kunci) async {
    final baris = await (_db.select(_db.metaSync)..where((t) => t.kunci.equals(kunci))).getSingleOrNull();
    return baris?.nilai;
  }

  Stream<String?> pantau(String kunci) =>
      (_db.select(_db.metaSync)..where((t) => t.kunci.equals(kunci))).watchSingleOrNull().map((b) => b?.nilai);

  Future<void> tulis(String kunci, String? nilai) =>
      _db.into(_db.metaSync).insertOnConflictUpdate(MetaSyncCompanion.insert(kunci: kunci, nilai: Value(nilai)));

  Future<String?> cursor() => baca(KunciMeta.cursorPull);

  /// Offset waktu server − waktu HP (ms) dari sinkron terakhir; null bila belum pernah.
  Future<int?> offsetServerMs() async => int.tryParse(await baca(KunciMeta.offsetServerMs) ?? '');

  Stream<int?> pantauOffset() => pantau(KunciMeta.offsetServerMs).map((v) => int.tryParse(v ?? ''));

  Future<DateTime?> terakhirSync() async => DateTime.tryParse(await baca(KunciMeta.terakhirSyncAt) ?? '');

  Stream<DateTime?> pantauTerakhirSync() =>
      pantau(KunciMeta.terakhirSyncAt).map((v) => v == null ? null : DateTime.tryParse(v));

  Future<String?> pemilikUserId() => baca(KunciMeta.pemilikUserId);

  Future<Map<String, dynamic>> pengaturan() async {
    final teks = await baca(KunciMeta.pengaturan);
    if (teks == null) return const {};
    return jsonDecode(teks) as Map<String, dynamic>;
  }
}

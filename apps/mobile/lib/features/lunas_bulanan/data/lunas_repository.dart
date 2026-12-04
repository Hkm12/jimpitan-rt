import '../../../core/database/app_database.dart';
import '../domain/status_lunas.dart';

/// Akses status lunas bulanan lokal (tabel `lunas_bulanan_lokal`, diisi dari pull).
class LunasRepository {
  LunasRepository(this._db);

  final AppDatabase _db;

  Future<StatusLunasRumah?> untukRumah(String rumahId) async {
    final b = await (_db.select(_db.lunasBulananLokal)..where((t) => t.rumahId.equals(rumahId))).getSingleOrNull();
    return b == null ? null : StatusLunasRumah.dariBaris(b);
  }

  Stream<StatusLunasRumah?> pantauUntukRumah(String rumahId) => (_db.select(_db.lunasBulananLokal)
    ..where((t) => t.rumahId.equals(rumahId))).watchSingleOrNull().map((b) => b == null ? null : StatusLunasRumah.dariBaris(b));

  /// Semua status lunas bulan berjalan, dikunci rumahId (untuk penanda di daftar rumah).
  Stream<Map<String, StatusLunasRumah>> pantauSemua() => _db.select(_db.lunasBulananLokal).watch().map(
    (baris) => {for (final b in baris) b.rumahId: StatusLunasRumah.dariBaris(b)},
  );
}

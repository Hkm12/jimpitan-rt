import 'package:drift/drift.dart';

import 'tabel.dart';

part 'app_database.g.dart';

/// Database lokal aplikasi petugas (K-44, K-45). Dibuka terenkripsi lewat
/// [bukaDatabaseTerenkripsi]; pengujian memakai `NativeDatabase.memory()`.
@DriftDatabase(
  tables: [
    MetaSync,
    ZonaLokal,
    RumahLokal,
    QrLokal,
    PeriodeLokal,
    JadwalLokal,
    TugasLokal,
    AbsensiLokal,
    PencatatanLokal,
    Outbox,
    ReguCache,
    LunasBulananLokal,
  ],
)
class AppDatabase extends _$AppDatabase {
  AppDatabase(super.executor);

  @override
  int get schemaVersion => 4;

  @override
  MigrationStrategy get migration => MigrationStrategy(
    onCreate: (m) => m.createAll(),
    // Migrasi hanya MENAMBAH kolom/tabel — jangan pernah menghapus data outbox.
    onUpgrade: (m, dari, ke) async {
      if (dari < 2) {
        // v2: alasan verifikasi/penolakan Admin pada tugas.
        await m.addColumn(tugasLokal, tugasLokal.keputusanVerifikasi);
        await m.addColumn(tugasLokal, tugasLokal.catatanVerifikasi);
      }
      if (dari < 3) {
        // v3 (fitur regu, K-36): nama pencatat milik petugas lain + cache ringkasan regu.
        await m.addColumn(pencatatanLokal, pencatatanLokal.petugasKode);
        await m.addColumn(pencatatanLokal, pencatatanLokal.petugasNama);
        await m.createTable(reguCache);
      }
      if (dari < 4) {
        // v4: status lunas bulanan per rumah (fitur lunas bulanan, Tahap Aplikasi).
        await m.createTable(lunasBulananLokal);
      }
    },
  );

  /// Mengosongkan seluruh data lokal (dipakai saat pengguna lain login dan outbox kosong).
  Future<void> kosongkanSemua() => transaction(() async {
    for (final tabel in allTables) {
      await delete(tabel).go();
    }
  });
}

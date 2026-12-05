import 'package:drift/drift.dart';

import '../../../core/database/app_database.dart';
import '../../../core/database/pantau.dart';
import '../../../core/sync/status_sync.dart';
import '../../lunas_bulanan/domain/status_lunas.dart';
import '../../pencatatan/data/pencatatan_repository.dart';
import '../domain/rumah_dengan_status.dart';

/// AP-06: daftar rumah aktif + penanda pencatatan periode berjalan.
class RumahRepository {
  RumahRepository(this._db);

  final AppDatabase _db;

  Future<List<ZonaLokalData>> semuaZona() =>
      (_db.select(_db.zonaLokal)..orderBy([(z) => OrderingTerm.asc(z.urutan), (z) => OrderingTerm.asc(z.nama)])).get();

  Future<List<RumahDenganStatus>> daftar(String? periodeId) async {
    final zona = {for (final z in await semuaZona()) z.id: z.nama};
    final rumah = await (_db.select(_db.rumahLokal)..orderBy([(r) => OrderingTerm.asc(r.kodeRumah)])).get();
    final pencatatan = periodeId == null
        ? const <PencatatanLokalData>[]
        : await (_db.select(_db.pencatatanLokal)..where((p) => p.periodeId.equals(periodeId))).get();

    final perRumah = <String, List<PencatatanLokalData>>{};
    for (final p in pencatatan.where(pencatatanBerlaku)) {
      perRumah.putIfAbsent(p.rumahId, () => []).add(p);
    }
    final lunasPerRumah = {
      for (final b in await _db.select(_db.lunasBulananLokal).get()) b.rumahId: StatusLunasRumah.dariBaris(b),
    };

    return [
      for (final r in rumah)
        () {
          final daftar = perRumah[r.id] ?? const <PencatatanLokalData>[];
          final saya = daftar.where((p) => p.milikSaya).firstOrNull;
          final status = daftar.isEmpty
              ? StatusCatatRumah.belum
              : daftar.any((p) => p.statusData == StatusData.konflik) || (saya != null && daftar.length > 1)
              ? StatusCatatRumah.konflik
              : saya != null
              ? StatusCatatRumah.sudahSaya
              : StatusCatatRumah.sudahLain;
          final lain =
              daftar.where((p) => !p.milikSaya && p.statusData == StatusData.aktif).firstOrNull ??
              daftar.where((p) => !p.milikSaya).firstOrNull;
          return RumahDenganStatus(
            rumah: r,
            status: status,
            zonaNama: zona[r.zonaId],
            pencatatanSaya: saya,
            namaPencatatLain: lain?.petugasNama,
            lunas: lunasPerRumah[r.id],
          );
        }(),
    ];
  }

  Stream<List<RumahDenganStatus>> pantauDaftar(String? periodeId) => pantauTabel(
    _db,
    [_db.rumahLokal, _db.zonaLokal, _db.pencatatanLokal, _db.lunasBulananLokal],
    () => daftar(periodeId),
  );
}

import '../../../core/database/app_database.dart';
import '../../../core/database/pantau.dart';
import '../../../core/sync/status_sync.dart';
import '../../../core/utils/waktu.dart';
import '../../absensi/data/jadwal_repository.dart';
import '../../pencatatan/data/pencatatan_repository.dart';
import '../domain/ringkasan_beranda.dart';

class BerandaRepository {
  BerandaRepository(this._db, Jam jam) : _jadwal = JadwalRepository(_db, jam);

  final AppDatabase _db;
  final JadwalRepository _jadwal;

  Future<RingkasanBeranda> ringkasan() async {
    final hari = await _jadwal.hariIni();
    final periode = await _jadwal.periodeBerjalan(hari);
    final jadwal = await _jadwal.jadwalRelevan(hari);
    final totalRumah = (await _db.select(_db.rumahLokal).get()).length;

    var tercatat = 0;
    var jumlahSaya = 0;
    var uangSaya = 0;
    if (periode != null) {
      final semua = (await (_db.select(
        _db.pencatatanLokal,
      )..where((p) => p.periodeId.equals(periode.id))).get()).where(pencatatanBerlaku).toList();
      tercatat = semua.map((p) => p.rumahId).toSet().length;
      final saya = semua.where((p) => p.milikSaya).toList();
      jumlahSaya = saya.length;
      uangSaya = saya.where((p) => p.statusData == StatusData.aktif).fold(0, (a, p) => a + (p.nominalDiterima ?? 0));
    }

    return RingkasanBeranda(
      hariIni: hari,
      periode: periode,
      jadwal: jadwal,
      rumahTercatat: tercatat,
      totalRumah: totalRumah,
      jumlahCatatanSaya: jumlahSaya,
      totalUangSaya: uangSaya,
    );
  }

  Stream<RingkasanBeranda> pantau() => pantauTabel(_db, [
    _db.jadwalLokal,
    _db.tugasLokal,
    _db.absensiLokal,
    _db.periodeLokal,
    _db.rumahLokal,
    _db.pencatatanLokal,
    _db.metaSync,
  ], ringkasan);
}

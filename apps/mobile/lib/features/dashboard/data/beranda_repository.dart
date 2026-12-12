import '../../../core/database/app_database.dart';
import '../../../core/database/pantau.dart';
import '../../../core/security/kredensial.dart';
import '../../../core/sync/status_sync.dart';
import '../../../core/utils/waktu.dart';
import '../../absensi/data/jadwal_repository.dart';
import '../../pencatatan/data/pencatatan_repository.dart';
import '../domain/ringkasan_beranda.dart';

class BerandaRepository {
  BerandaRepository(this._db, Jam jam, {this._kredensial}) : _jadwal = JadwalRepository(_db, jam);

  final AppDatabase _db;
  final JadwalRepository _jadwal;

  /// Untuk zona penempatan permanen petugas (penanda "Zona Saya" pada progres per zona).
  final PenyimpanKredensial? _kredensial;

  Future<RingkasanBeranda> ringkasan() async {
    final hari = await _jadwal.hariIni();
    final periode = await _jadwal.periodeBerjalan(hari);
    final jadwal = await _jadwal.jadwalRelevan(hari);
    final semuaRumah = await _db.select(_db.rumahLokal).get();
    final totalRumah = semuaRumah.length;
    final zonaSemua = await _db.select(_db.zonaLokal).get();
    final zonaDariId = {for (final z in zonaSemua) z.id: z};

    var tercatat = 0;
    var jumlahSaya = 0;
    var uangSaya = 0;
    final tercatatPerZona = <String, Set<String>>{};
    if (periode != null) {
      final semua = (await (_db.select(
        _db.pencatatanLokal,
      )..where((p) => p.periodeId.equals(periode.id))).get()).where(pencatatanBerlaku).toList();
      tercatat = semua.map((p) => p.rumahId).toSet().length;
      final zonaRumah = {for (final r in semuaRumah) r.id: r.zonaId};
      for (final p in semua) {
        final zonaId = zonaRumah[p.rumahId];
        if (zonaId != null) (tercatatPerZona[zonaId] ??= {}).add(p.rumahId);
      }
      final saya = semua.where((p) => p.milikSaya).toList();
      jumlahSaya = saya.length;
      uangSaya = saya.where((p) => p.statusData == StatusData.aktif).fold(0, (a, p) => a + (p.nominalDiterima ?? 0));
    }

    final totalPerZona = <String, int>{};
    for (final r in semuaRumah) {
      if (r.zonaId != null) totalPerZona[r.zonaId!] = (totalPerZona[r.zonaId!] ?? 0) + 1;
    }
    final progresPerZona =
        [
          for (final zonaId in totalPerZona.keys)
            ProgresZona(
              zonaId: zonaId,
              nama: zonaDariId[zonaId]?.nama ?? 'Zona',
              tercatat: tercatatPerZona[zonaId]?.length ?? 0,
              total: totalPerZona[zonaId]!,
            ),
        ]..sort((a, b) {
          final ua = zonaDariId[a.zonaId]?.urutan ?? 1 << 30;
          final ub = zonaDariId[b.zonaId]?.urutan ?? 1 << 30;
          return ua != ub ? ua.compareTo(ub) : a.nama.compareTo(b.nama);
        });

    final profil = await _kredensial?.profil();

    return RingkasanBeranda(
      hariIni: hari,
      periode: periode,
      jadwal: jadwal,
      rumahTercatat: tercatat,
      totalRumah: totalRumah,
      jumlahCatatanSaya: jumlahSaya,
      totalUangSaya: uangSaya,
      progresPerZona: progresPerZona,
      zonaSayaId: profil?.zonaId,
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

import 'package:drift/drift.dart';

import '../../../core/database/app_database.dart';
import '../../../core/database/pantau.dart';
import '../../../core/sync/meta_sync_repository.dart';
import '../../../core/sync/waktu_server.dart';
import '../../../core/utils/waktu.dart';
import '../domain/konteks_tugas.dart';

/// Membaca jadwal, tugas, absensi, dan periode dari SQLite lokal.
class JadwalRepository {
  JadwalRepository(this._db, this._jam) : _meta = MetaSyncRepository(_db);

  final AppDatabase _db;
  final Jam _jam;
  final MetaSyncRepository _meta;

  /// Estimasi waktu server sekarang (waktu HP + offset terakhir).
  Future<DateTime> waktuServerSekarang() async => estimasiWaktuServer(_jam.sekarang(), await _meta.offsetServerMs());

  Future<String> hariIni() async => tanggalWib(await waktuServerSekarang());

  Future<PeriodeLokalData?> periodeBerjalan([String? tanggal]) async {
    final t = tanggal ?? await hariIni();
    return (_db.select(_db.periodeLokal)
          ..where((p) => p.tanggalMulai.isSmallerOrEqualValue(t) & p.tanggalSelesai.isBiggerOrEqualValue(t))
          ..orderBy([(p) => OrderingTerm.desc(p.tanggalMulai)])
          ..limit(1))
        .getSingleOrNull();
  }

  Future<List<PeriodeLokalData>> semuaPeriode() =>
      (_db.select(_db.periodeLokal)..orderBy([(p) => OrderingTerm.desc(p.tanggalMulai)])).get();

  Future<KonteksTugas?> konteksJadwal(String jadwalId) async {
    final j = await (_db.select(_db.jadwalLokal)..where((x) => x.id.equals(jadwalId))).getSingleOrNull();
    return j == null ? null : _lengkapi(j);
  }

  Future<KonteksTugas?> konteksTugas(String tugasId) async {
    final t = await (_db.select(_db.tugasLokal)..where((x) => x.id.equals(tugasId))).getSingleOrNull();
    if (t == null) return null;
    return konteksJadwal(t.jadwalId);
  }

  Future<KonteksTugas> _lengkapi(JadwalLokalData j) async {
    final tugas = await (_db.select(_db.tugasLokal)..where((x) => x.jadwalId.equals(j.id))).getSingleOrNull();
    final absensi = await (_db.select(_db.absensiLokal)..where((x) => x.jadwalId.equals(j.id))).getSingleOrNull();
    final periode = await (_db.select(_db.periodeLokal)..where((x) => x.id.equals(j.periodeId))).getSingleOrNull();
    return KonteksTugas(jadwal: j, tugas: tugas, absensi: absensi, periode: periode);
  }

  /// Jadwal hari ini + tugas malam kemarin yang belum absen pulang (sama dengan `/beranda`).
  Future<List<KonteksTugas>> jadwalRelevan([String? tanggal]) async {
    final hari = tanggal ?? await hariIni();
    final kemarin = geserTanggal(hari, -1);
    final daftar =
        await (_db.select(_db.jadwalLokal)
              ..where((j) => j.tanggalTugas.isIn([hari, kemarin]) & j.status.equals('terjadwal'))
              ..orderBy([(j) => OrderingTerm.asc(j.tanggalTugas), (j) => OrderingTerm.asc(j.jamMulai)]))
            .get();
    final hasil = <KonteksTugas>[];
    for (final j in daftar) {
      final k = await _lengkapi(j);
      if (j.tanggalTugas == hari || (k.sudahMasuk && !k.sudahPulang)) hasil.add(k);
    }
    return hasil;
  }

  /// Tugas yang dipakai untuk mencatat sekarang: jadwal relevan yang sudah absen masuk
  /// dan tugasnya masih terbuka. Mengutamakan tugas yang belum absen pulang.
  Future<KonteksTugas?> tugasUntukMencatat() async {
    final daftar = await jadwalRelevan();
    final bisa = daftar.where((k) => k.bisaMencatat).toList()
      ..sort((a, b) => (a.sudahPulang ? 1 : 0).compareTo(b.sudahPulang ? 1 : 0));
    return bisa.isEmpty ? null : bisa.first;
  }

  /// Semua tugas milik sendiri yang tersimpan (periode dalam jendela 35 hari), terbaru dulu.
  Future<List<KonteksTugas>> semuaTugas() async {
    final daftar = await (_db.select(_db.jadwalLokal)..orderBy([(j) => OrderingTerm.desc(j.tanggalTugas)])).get();
    final hasil = <KonteksTugas>[];
    for (final j in daftar) {
      final k = await _lengkapi(j);
      if (k.tugas != null) hasil.add(k);
    }
    return hasil;
  }

  Stream<T> pantau<T>(Future<T> Function() hitung) =>
      pantauTabel(_db, [_db.jadwalLokal, _db.tugasLokal, _db.absensiLokal, _db.periodeLokal, _db.metaSync], hitung);
}

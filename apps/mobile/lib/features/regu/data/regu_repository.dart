import 'dart:convert';

import 'package:drift/drift.dart';

import '../../../core/database/app_database.dart';
import '../../../core/database/pantau.dart';
import '../../../core/network/galat_api.dart';
import '../../../core/network/jimpitan_api.dart';
import '../../../core/utils/waktu.dart';
import '../domain/pantauan_regu.dart';
import '../domain/ringkasan_regu.dart';

/// Hasil memuat ringkasan regu: dari server (segar) atau dari cache (offline).
class HasilRegu {
  const HasilRegu({required this.regu, required this.diambilAt, this.dariCache = false, this.galat});

  final RingkasanRegu regu;

  /// Waktu HP saat data diterima dari server ("Diperbarui …" / "data terakhir pukul …").
  final DateTime diambilAt;
  final bool dariCache;

  /// Galat yang membuat aplikasi memakai cache (mis. offline).
  final GalatApi? galat;
}

/// Data lokal pendukung layar regu: pencatatan milik sendiri untuk tugas + rumah lokal.
class DataLokalRegu {
  const DataLokalRegu(this.pencatatanSaya, this.rumah);

  final List<PencatatanLokalData> pencatatanSaya;
  final Map<String, RumahLokalData> rumah;
}

/// Ringkasan regu (K-36, A-108): ambil dari server, simpan respons terakhir per tugas di
/// tabel `regu_cache` (database terenkripsi), dan kembalikan cache bila offline.
class ReguRepository {
  ReguRepository({required this._db, required this._api, required this._jam});

  final AppDatabase _db;
  final JimpitanApi _api;
  final Jam _jam;

  /// Memuat dari server; galat jaringan/5xx → cache terakhir (bila ada). Galat lain
  /// (mis. 404 tugas bukan milik sendiri) dilempar.
  Future<HasilRegu> muat(String tugasId) async {
    try {
      final data = await _api.regu(tugasId);
      final sekarang = _jam.sekarang();
      await simpanCache(tugasId, data, sekarang);
      return HasilRegu(regu: RingkasanRegu.dariJson(data), diambilAt: sekarang);
    } on GalatApi catch (g) {
      final bolehCache = g is GalatJaringan || (g is GalatServer && g.sementara);
      final cache = bolehCache ? await bacaCache(tugasId, galat: g) : null;
      if (cache == null) rethrow;
      return cache;
    }
  }

  Future<void> simpanCache(String tugasId, Map<String, dynamic> data, DateTime diambilAt) => _db
      .into(_db.reguCache)
      .insertOnConflictUpdate(ReguCacheCompanion.insert(tugasId: tugasId, isi: jsonEncode(data), diambilAt: diambilAt));

  Future<HasilRegu?> bacaCache(String tugasId, {GalatApi? galat}) async {
    final baris = await (_db.select(_db.reguCache)..where((c) => c.tugasId.equals(tugasId))).getSingleOrNull();
    if (baris == null) return null;
    try {
      final data = jsonDecode(baris.isi) as Map<String, dynamic>;
      return HasilRegu(regu: RingkasanRegu.dariJson(data), diambilAt: baris.diambilAt, dariCache: true, galat: galat);
    } on FormatException {
      return null;
    }
  }

  Future<DataLokalRegu> dataLokal(String tugasId) async {
    final pencatatan = await (_db.select(
      _db.pencatatanLokal,
    )..where((p) => p.tugasId.equals(tugasId) & p.milikSaya.equals(true))).get();
    final ids = pencatatan.map((p) => p.rumahId).toSet();
    final rumah = ids.isEmpty
        ? const <RumahLokalData>[]
        : await (_db.select(_db.rumahLokal)..where((r) => r.id.isIn(ids))).get();
    return DataLokalRegu(pencatatan, {for (final r in rumah) r.id: r});
  }

  /// Daftar malam pantauan ketua zona (online). Galat (termasuk 404 bukan ketua)
  /// dilempar ke pemanggil; UI menyembunyikan seksinya diam-diam.
  Future<PantauanReguData> muatPantauan() async => PantauanReguData.dariJson(await _api.pantauanRegu());

  /// Detail satu malam pantauan (online, hanya-lihat): payload RingkasanRegu yang sama
  /// dengan regu biasa, `tugasSayaId` null. Tidak memakai cache regu per tugas.
  Future<HasilRegu> muatPantauanDetail(ModePantauRegu mode) async {
    final data = await _api.pantauanReguDetail(periodeId: mode.periodeId, tanggal: mode.tanggal);
    return HasilRegu(regu: RingkasanRegu.dariJson(data), diambilAt: _jam.sekarang());
  }

  /// Serahkan Regu (desain 2026-12-08): online saja — penyelesaian regu dinilai server.
  /// Mengembalikan ringkasan terbaru dan menyimpannya sebagai cache.
  Future<RingkasanRegu> serahkanRegu(String tugasId) async {
    final data = await _api.serahkanRegu(tugasId);
    await simpanCache(tugasId, data, _jam.sekarang());
    return RingkasanRegu.dariJson(data);
  }

  /// Unggah foto dokumentasi regu (sudah dikompresi pemilih gambar di HP).
  Future<void> unggahFotoRegu(String tugasId, String pathBerkas) => _api.unggahFotoRegu(tugasId, pathBerkas);

  /// Ambil byte foto dokumentasi regu untuk ditampilkan.
  Future<List<int>> ambilFotoRegu(String tugasId) => _api.ambilFotoRegu(tugasId);

  /// Berubah setiap kali pencatatan/rumah/outbox lokal berubah (mis. setelah mencatat).
  Stream<DataLokalRegu> pantauDataLokal(String tugasId) =>
      pantauTabel(_db, [_db.pencatatanLokal, _db.rumahLokal, _db.outbox], () => dataLokal(tugasId));
}

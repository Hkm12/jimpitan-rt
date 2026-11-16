import 'package:drift/drift.dart';

import '../../../core/database/app_database.dart';
import '../../../core/network/galat_api.dart';
import '../../../core/network/jimpitan_api.dart';
import '../../../core/sync/mesin_sinkron.dart';
import '../../../core/sync/outbox_repository.dart';
import '../../../core/sync/status_sync.dart';
import '../../../core/utils/waktu.dart';
import '../../absensi/data/jadwal_repository.dart';
import '../../pencatatan/data/pencatatan_repository.dart';
import '../domain/rekap_tugas.dart';

class GalatSerahkan implements Exception {
  const GalatSerahkan(this.pesan);
  final String pesan;

  @override
  String toString() => pesan;
}

/// AP-08: rekap lokal dan penyerahan tugas (hanya online).
class RekapRepository {
  RekapRepository({required AppDatabase db, required this._api, required Jam jam, required this._mesin})
    : _db = db,
      _outbox = OutboxRepository(db),
      _pencatatan = PencatatanRepository(db: db, jam: jam),
      _jadwal = JadwalRepository(db, jam);

  final AppDatabase _db;
  final JimpitanApi _api;
  final MesinSinkron _mesin;
  final OutboxRepository _outbox;
  final PencatatanRepository _pencatatan;
  final JadwalRepository _jadwal;

  Future<RekapTugas> rekapLokal(String tugasId) async =>
      RekapTugas.hitung(await _pencatatan.milikSayaUntukTugas(tugasId));

  Stream<RekapTugas> pantauRekap(String tugasId) => _pencatatan.pantau(() => rekapLokal(tugasId));

  /// Rekap resmi server; null bila offline.
  Future<RekapServer?> rekapServer(String tugasId) async {
    try {
      final data = await _api.rekapTugas(tugasId);
      await _simpanTugas(data['tugas']);
      return RekapServer.dariJson(Map<String, dynamic>.from(data['rekap'] as Map));
    } on GalatJaringan {
      return null;
    }
  }

  /// Syarat serahkan yang dapat dicek di HP; null bila terpenuhi.
  Future<String?> periksaSyarat(String tugasId) async {
    final k = await _jadwal.konteksTugas(tugasId);
    if (k?.tugas == null) return 'Tugas tidak ditemukan.';
    if (!StatusTugas.bisaDiubahPetugas(k!.tugas!.status)) {
      return 'Tugas berstatus ${StatusTugas.label(k.tugas!.status).toLowerCase()}.';
    }
    if (!k.sudahPulang) return 'Lakukan absen pulang sebelum menyerahkan tugas.';
    if (await _outbox.adaUntukTugas(tugasId: tugasId, jadwalId: k.jadwal.id)) {
      return 'Masih ada data tugas ini yang belum terkirim. Lakukan sinkronisasi saat online.';
    }
    return null;
  }

  /// Serahkan tugas: sinkron dulu (push → pull), pastikan outbox tugas kosong, lalu kirim.
  Future<RekapServer> serahkan(String tugasId, {required int uangDiserahkan, String? catatan}) async {
    final hasil = await _mesin.sinkron(manual: true);
    if (hasil.galat != null) {
      throw GalatSerahkan(
        hasil.offline ? 'Serahkan tugas hanya bisa saat online. ${hasil.galat!.pesan}' : hasil.galat!.pesan,
      );
    }
    final syarat = await periksaSyarat(tugasId);
    if (syarat != null) throw GalatSerahkan(syarat);

    final rekap = await rekapLokal(tugasId);
    final c = catatan?.trim();
    try {
      final data = await _api.serahkanTugas(
        tugasId,
        uangDiserahkan: uangDiserahkan,
        jumlahPencatatan: rekap.jumlahUntukServer,
        catatan: (c == null || c.isEmpty) ? null : c,
      );
      await _simpanTugas(data['tugas']);
      return RekapServer.dariJson(Map<String, dynamic>.from(data['rekap'] as Map));
    } on GalatServer catch (g) {
      final pesan = g.galatField('catatan') ?? g.pesan;
      throw GalatSerahkan(
        g.kode == 'DATA_BELUM_TERSINKRON'
            ? '$pesan (server: ${g.detail?['jumlah_di_server']}, HP: ${g.detail?['jumlah_di_perangkat']})'
            : pesan,
      );
    } on GalatJaringan catch (g) {
      throw GalatSerahkan('Serahkan tugas hanya bisa saat online. ${g.pesan}');
    }
  }

  Future<void> _simpanTugas(Object? tugas) async {
    if (tugas is! Map) return;
    final m = Map<String, dynamic>.from(tugas);
    await (_db.update(_db.tugasLokal)..where((t) => t.id.equals(m['id'] as String))).write(
      TugasLokalCompanion(
        status: Value(m['status'] as String),
        jumlahRumah: Value((m['jumlah_rumah'] as num?)?.toInt()),
        totalTercatat: Value((m['total_tercatat'] as num?)?.toInt()),
        uangDiserahkan: Value((m['uang_diserahkan'] as num?)?.toInt()),
        diserahkanAt: Value(parseWaktu(m['diserahkan_at'])),
        catatanPetugas: Value(m['catatan_petugas'] as String?),
        updatedAt: Value(parseWaktu(m['updated_at'])),
      ),
    );
  }
}

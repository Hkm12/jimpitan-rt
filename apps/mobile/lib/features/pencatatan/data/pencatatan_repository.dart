import 'package:drift/drift.dart';

import '../../../core/database/app_database.dart';
import '../../../core/database/pantau.dart';
import '../../../core/sync/outbox_repository.dart';
import '../../../core/sync/status_sync.dart';
import '../../../core/utils/id_unik.dart';
import '../../../core/utils/waktu.dart';
import '../../absensi/data/jadwal_repository.dart';
import '../domain/aturan_pencatatan.dart';

/// Galat validasi pencatatan di HP (pesan sama dengan server).
class GalatPencatatan implements Exception {
  const GalatPencatatan(this.pesan, [this.perField = const {}]);

  final String pesan;
  final Map<String, List<String>> perField;

  @override
  String toString() => pesan;
}

/// Pencatatan beserta info rumah untuk daftar riwayat.
class PencatatanDenganRumah {
  const PencatatanDenganRumah(this.pencatatan, this.rumah);

  final PencatatanLokalData pencatatan;
  final RumahLokalData? rumah;
}

/// Pencatatan dianggap "ada" (rumah sudah dicatat) bila tidak dibatalkan dan bukan
/// pencatatan ditolak yang tidak pernah diterima server.
bool pencatatanBerlaku(PencatatanLokalData p) =>
    p.statusData != StatusData.dibatalkan && !(p.statusSync == StatusSync.ditolak && !p.pernahTerkirim);

/// AP-05/AP-07: simpan pencatatan ke SQLite + outbox (offline-first).
class PencatatanRepository {
  PencatatanRepository({required AppDatabase db, required Jam jam, this._pembuatId = const PembuatIdUuid()})
    : _db = db,
      _jam = jam,
      _outbox = OutboxRepository(db),
      _jadwal = JadwalRepository(db, jam);

  final AppDatabase _db;
  final Jam _jam;
  final PembuatId _pembuatId;
  final OutboxRepository _outbox;
  final JadwalRepository _jadwal;

  Future<PencatatanLokalData?> ambil(String id) =>
      (_db.select(_db.pencatatanLokal)..where((p) => p.id.equals(id))).getSingleOrNull();

  Future<RumahLokalData?> rumah(String id) =>
      (_db.select(_db.rumahLokal)..where((r) => r.id.equals(id))).getSingleOrNull();

  /// Pencatatan milik sendiri untuk rumah pada periode (terbaru, tidak dibatalkan).
  Future<PencatatanLokalData?> milikSayaUntukRumah(String periodeId, String rumahId) async {
    final daftar =
        await (_db.select(_db.pencatatanLokal)
              ..where(
                (p) =>
                    p.periodeId.equals(periodeId) &
                    p.rumahId.equals(rumahId) &
                    p.milikSaya.equals(true) &
                    p.statusData.isNotValue(StatusData.dibatalkan),
              )
              ..orderBy([(p) => OrderingTerm.desc(p.diubahLokalAt)]))
            .get();
    return daftar.isEmpty ? null : daftar.first;
  }

  /// Ada pencatatan aktif petugas lain untuk rumah pada periode (A-24, A-96).
  Future<bool> adaMilikLain(String periodeId, String rumahId) async => (await milikLain(periodeId, rumahId)) != null;

  /// Pencatatan aktif petugas lain untuk rumah pada periode (berisi nama pencatat bila ada, K-36).
  Future<PencatatanLokalData?> milikLain(String periodeId, String rumahId) async {
    final daftar =
        await (_db.select(_db.pencatatanLokal)
              ..where(
                (p) =>
                    p.periodeId.equals(periodeId) &
                    p.rumahId.equals(rumahId) &
                    p.milikSaya.equals(false) &
                    p.statusData.equals(StatusData.aktif),
              )
              ..limit(1))
            .get();
    return daftar.firstOrNull;
  }

  /// Membuat pencatatan baru. `nominal_tagihan` = snapshot nominal default rumah (A-20).
  Future<PencatatanLokalData> simpanBaru({
    required String tugasId,
    required String rumahId,
    required int nominalDiterima,
    required StatusPencatatan status,
    required MetodeInput metode,
    String? qrToken,
    String? catatan,
  }) async {
    final k = await _jadwal.konteksTugas(tugasId);
    if (k == null) throw const GalatPencatatan('Tugas tidak ditemukan. Lakukan sinkronisasi.');
    final alasan = k.alasanTidakBisaMencatat;
    if (alasan != null) throw GalatPencatatan(alasan);

    final r = await rumah(rumahId);
    if (r == null) throw const GalatPencatatan('Rumah tidak ditemukan atau sudah tidak aktif.');
    if (metode == MetodeInput.scanQr && (qrToken == null || qrToken.isEmpty)) {
      throw const GalatPencatatan('Token QR tidak ada. Gunakan input manual.');
    }

    final tagihan = r.nominalDefault;
    _validasi(status: status, tagihan: tagihan, diterima: nominalDiterima, metode: metode, catatan: catatan);

    final sekarang = _jam.sekarang();
    final id = _pembuatId.baru();
    final baris = PencatatanLokalCompanion.insert(
      id: id,
      periodeId: k.jadwal.periodeId,
      rumahId: rumahId,
      tugasId: Value(tugasId),
      milikSaya: true,
      nominalTagihan: Value(tagihan),
      nominalDiterima: Value(nominalDiterima),
      status: Value(status.nilai),
      metodeInput: Value(metode.nilai),
      qrToken: Value(metode == MetodeInput.scanQr ? qrToken : null),
      catatan: Value(_bersihkan(catatan)),
      dicatatAtPerangkat: Value(sekarang.toUtc()),
      versi: const Value(1),
      statusData: const Value(StatusData.aktif),
      statusSync: const Value(StatusSync.tertunda),
      pernahTerkirim: const Value(false),
      diubahLokalAt: Value(sekarang.toUtc()),
    );

    await _db.transaction(() async {
      await _db.into(_db.pencatatanLokal).insert(baris);
      final p = (await ambil(id))!;
      await _antrekan(p, sekarang);
    });
    return (await ambil(id))!;
  }

  /// Mengubah pencatatan sendiri (A-27): hanya bila tugas `berlangsung`/`ditolak`.
  /// Versi selalu naik agar server mengenali perubahan.
  Future<PencatatanLokalData> ubah(
    String id, {
    required int nominalDiterima,
    required StatusPencatatan status,
    String? catatan,
  }) async {
    final lama = await ambil(id);
    if (lama == null || !lama.milikSaya) throw const GalatPencatatan('Pencatatan tidak ditemukan.');
    if (lama.statusData == StatusData.dibatalkan) {
      throw const GalatPencatatan('Pencatatan ini sudah dibatalkan Admin dan tidak dapat diubah.');
    }
    final k = lama.tugasId == null ? null : await _jadwal.konteksTugas(lama.tugasId!);
    if (k?.tugas == null) throw const GalatPencatatan('Tugas pencatatan ini tidak ditemukan.');
    if (!StatusTugas.bisaDiubahPetugas(k!.tugas!.status)) {
      throw const GalatPencatatan('Tugas sudah diserahkan sehingga pencatatan terkunci.');
    }

    // Pencatatan yang belum pernah diterima server memakai nominal default terbaru
    // (mis. setelah ditolak TAGIHAN_TIDAK_SESUAI); selain itu snapshot lama dipertahankan.
    var tagihan = lama.nominalTagihan ?? 0;
    if (!lama.pernahTerkirim) {
      final r = await rumah(lama.rumahId);
      if (r != null) tagihan = r.nominalDefault;
    }
    final metode = MetodeInput.dariNilai(lama.metodeInput ?? MetodeInput.manual.nilai);
    _validasi(status: status, tagihan: tagihan, diterima: nominalDiterima, metode: metode, catatan: catatan);

    final sekarang = _jam.sekarang();
    await _db.transaction(() async {
      await (_db.update(_db.pencatatanLokal)..where((p) => p.id.equals(id))).write(
        PencatatanLokalCompanion(
          nominalTagihan: Value(tagihan),
          nominalDiterima: Value(nominalDiterima),
          status: Value(status.nilai),
          catatan: Value(_bersihkan(catatan)),
          versi: Value(lama.versi + 1),
          statusSync: const Value(StatusSync.tertunda),
          kodeSync: const Value(null),
          pesanSync: const Value(null),
          diubahLokalAt: Value(sekarang.toUtc()),
        ),
      );
      await _antrekan((await ambil(id))!, sekarang);
    });
    return (await ambil(id))!;
  }

  /// Membatalkan pencatatan sendiri (desain 2026-12-08): koreksi diri sebelum tugas diserahkan.
  /// Catatan yang belum pernah terkirim cukup dihapus dari HP; yang sudah terkirim ditandai
  /// dibatalkan dan dikirim sebagai item push `aksi: batalkan` agar server membatalkannya juga.
  /// Rumah yang dibatalkan bebas dicatat ulang.
  Future<void> batalkan(String id) async {
    final lama = await ambil(id);
    if (lama == null || !lama.milikSaya) throw const GalatPencatatan('Pencatatan tidak ditemukan.');
    if (lama.statusData == StatusData.dibatalkan) {
      throw const GalatPencatatan('Pencatatan ini sudah dibatalkan.');
    }
    final k = lama.tugasId == null ? null : await _jadwal.konteksTugas(lama.tugasId!);
    if (k?.tugas == null) throw const GalatPencatatan('Tugas pencatatan ini tidak ditemukan.');
    if (!StatusTugas.bisaDiubahPetugas(k!.tugas!.status)) {
      throw const GalatPencatatan('Tugas sudah diserahkan sehingga pencatatan tidak bisa dibatalkan.');
    }

    final sekarang = _jam.sekarang();
    await _db.transaction(() async {
      if (!lama.pernahTerkirim) {
        // Belum pernah sampai server: hapus lokal + buang item outbox-nya.
        await (_db.delete(_db.outbox)..where((t) => t.entitasId.equals(id))).go();
        await (_db.delete(_db.pencatatanLokal)..where((p) => p.id.equals(id))).go();
        return;
      }
      await (_db.update(_db.pencatatanLokal)..where((p) => p.id.equals(id))).write(
        PencatatanLokalCompanion(
          statusData: const Value(StatusData.dibatalkan),
          alasanBatal: const Value('Dibatalkan oleh petugas sendiri'),
          versi: Value(lama.versi + 1),
          statusSync: const Value(StatusSync.tertunda),
          kodeSync: const Value(null),
          pesanSync: const Value(null),
          diubahLokalAt: Value(sekarang.toUtc()),
        ),
      );
      await _outbox.simpan(
        jenis: JenisOutbox.pencatatan,
        entitasId: id,
        versi: lama.versi + 1,
        tugasId: lama.tugasId,
        sekarang: sekarang,
        payload: {
          'jenis': JenisOutbox.pencatatan,
          'id': id,
          'versi': lama.versi + 1,
          'data': {'tugas_id': lama.tugasId, 'aksi': 'batalkan'},
        },
      );
    });
  }

  void _validasi({
    required StatusPencatatan status,
    required int tagihan,
    required int diterima,
    required MetodeInput metode,
    String? catatan,
  }) {
    if (diterima < 0) throw const GalatPencatatan('Nominal diterima tidak boleh negatif.');
    final galat = AturanPencatatan.periksa(
      status: status,
      tagihan: tagihan,
      diterima: diterima,
      metode: metode,
      catatan: catatan,
    );
    if (galat.isNotEmpty) throw GalatPencatatan(galat.values.first.first, galat);
  }

  Future<void> _antrekan(PencatatanLokalData p, DateTime sekarang) => _outbox.simpan(
    jenis: JenisOutbox.pencatatan,
    entitasId: p.id,
    versi: p.versi,
    tugasId: p.tugasId,
    sekarang: sekarang,
    payload: payloadPush(p),
  );

  /// Item push sesuai docs/05 §6.1.
  static Map<String, dynamic> payloadPush(PencatatanLokalData p) => {
    'jenis': JenisOutbox.pencatatan,
    'id': p.id,
    'versi': p.versi,
    'data': {
      'tugas_id': p.tugasId,
      'rumah_id': p.rumahId,
      'qr_token': p.qrToken,
      'nominal_tagihan': p.nominalTagihan,
      'nominal_diterima': p.nominalDiterima,
      'status': p.status,
      'metode_input': p.metodeInput,
      'catatan': p.catatan,
      'dicatat_at_perangkat': isoWib(p.dicatatAtPerangkat ?? DateTime.now()),
    },
  };

  static String? _bersihkan(String? catatan) {
    final t = catatan?.trim();
    return (t == null || t.isEmpty) ? null : t;
  }

  /// Riwayat pencatatan sendiri per periode (AP-07), terbaru dulu.
  Stream<List<PencatatanDenganRumah>> pantauRiwayat(String periodeId) {
    final q =
        _db.select(_db.pencatatanLokal).join([
            leftOuterJoin(_db.rumahLokal, _db.rumahLokal.id.equalsExp(_db.pencatatanLokal.rumahId)),
          ])
          ..where(_db.pencatatanLokal.periodeId.equals(periodeId) & _db.pencatatanLokal.milikSaya.equals(true))
          ..orderBy([
            OrderingTerm.desc(_db.pencatatanLokal.diubahLokalAt),
            OrderingTerm.desc(_db.pencatatanLokal.dicatatAtPerangkat),
          ]);
    return q.watch().map(
      (rows) => [
        for (final r in rows)
          PencatatanDenganRumah(r.readTable(_db.pencatatanLokal), r.readTableOrNull(_db.rumahLokal)),
      ],
    );
  }

  /// Semua pencatatan milik sendiri untuk satu tugas.
  Future<List<PencatatanLokalData>> milikSayaUntukTugas(String tugasId) =>
      (_db.select(_db.pencatatanLokal)..where((p) => p.tugasId.equals(tugasId) & p.milikSaya.equals(true))).get();

  Stream<T> pantau<T>(Future<T> Function() hitung) =>
      pantauTabel(_db, [_db.pencatatanLokal, _db.rumahLokal, _db.tugasLokal, _db.outbox], hitung);
}

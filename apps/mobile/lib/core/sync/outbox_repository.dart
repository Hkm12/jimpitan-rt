import 'dart:convert';

import 'package:drift/drift.dart';

import '../database/app_database.dart';
import 'backoff.dart';

/// Antrean push persisten (docs/02 §3.2). Item dihapus hanya setelah server memberi hasil final.
class OutboxRepository {
  OutboxRepository(this._db);

  final AppDatabase _db;

  /// Menambah item atau mengganti payload item untuk entitas yang sama (edit pencatatan
  /// yang belum terkirim → versi terbaru saja yang dikirim). Percobaan & backoff direset.
  Future<void> simpan({
    required String jenis,
    required String entitasId,
    required Map<String, dynamic> payload,
    required DateTime sekarang,
    int versi = 1,
    String? tugasId,
    String? jadwalId,
  }) async {
    await _db
        .into(_db.outbox)
        .insert(
          OutboxCompanion.insert(
            jenis: jenis,
            entitasId: entitasId,
            versi: Value(versi),
            tugasId: Value(tugasId),
            jadwalId: Value(jadwalId),
            payload: jsonEncode(payload),
            dibuatAt: sekarang,
          ),
          onConflict: DoUpdate(
            (_) => OutboxCompanion(
              versi: Value(versi),
              payload: Value(jsonEncode(payload)),
              percobaan: const Value(0),
              errorTerakhir: const Value(null),
              cobaLagiSetelah: const Value(null),
            ),
            target: [_db.outbox.entitasId],
          ),
        );
  }

  /// Item yang siap dikirim, urut dari yang paling lama. Bila [abaikanBackoff] false,
  /// item yang masih dalam masa tunggu backoff dilewati.
  Future<List<OutboxData>> siapKirim({
    required DateTime sekarang,
    bool abaikanBackoff = false,
    int batas = 200,
    Set<int> kecuali = const {},
  }) {
    final q = _db.select(_db.outbox)
      ..where((t) => t.id.isNotIn(kecuali))
      ..orderBy([(t) => OrderingTerm.asc(t.id)])
      ..limit(batas);
    if (!abaikanBackoff) {
      q.where((t) => t.cobaLagiSetelah.isNull() | t.cobaLagiSetelah.isSmallerOrEqualValue(sekarang));
    }
    return q.get();
  }

  Future<List<OutboxData>> semua() => (_db.select(_db.outbox)..orderBy([(t) => OrderingTerm.asc(t.id)])).get();

  Stream<List<OutboxData>> pantauSemua() => (_db.select(_db.outbox)..orderBy([(t) => OrderingTerm.asc(t.id)])).watch();

  Future<int> jumlah() async {
    final c = _db.outbox.id.count();
    final r = await (_db.selectOnly(_db.outbox)..addColumns([c])).getSingle();
    return r.read(c) ?? 0;
  }

  Stream<int> pantauJumlah() {
    final c = _db.outbox.id.count();
    return (_db.selectOnly(_db.outbox)..addColumns([c])).watchSingle().map((r) => r.read(c) ?? 0);
  }

  /// Masih ada item untuk tugas/jadwal ini (syarat serahkan tugas, docs/02 §3.2 butir 6).
  Future<bool> adaUntukTugas({required String tugasId, required String jadwalId}) async {
    final r =
        await (_db.select(_db.outbox)
              ..where((t) => t.tugasId.equals(tugasId) | t.jadwalId.equals(jadwalId))
              ..limit(1))
            .get();
    return r.isNotEmpty;
  }

  Future<OutboxData?> untukEntitas(String entitasId) =>
      (_db.select(_db.outbox)..where((t) => t.entitasId.equals(entitasId))).getSingleOrNull();

  /// Menghapus item hanya bila versinya sama dengan yang dikirim — jika petugas mengedit
  /// selama push berlangsung, versi baru tetap tersimpan untuk dikirim berikutnya.
  Future<bool> hapusBilaVersi(String entitasId, int versi) async {
    final n = await (_db.delete(_db.outbox)..where((t) => t.entitasId.equals(entitasId) & t.versi.equals(versi))).go();
    return n > 0;
  }

  /// Menandai item gagal sementara: percobaan +1 dan jadwalkan ulang dengan backoff.
  Future<void> tandaiGagal(Iterable<String> entitasIds, String pesan, DateTime sekarang) async {
    await _db.transaction(() async {
      for (final id in entitasIds) {
        final item = await untukEntitas(id);
        if (item == null) continue;
        final percobaan = item.percobaan + 1;
        await (_db.update(_db.outbox)..where((t) => t.id.equals(item.id))).write(
          OutboxCompanion(
            percobaan: Value(percobaan),
            errorTerakhir: Value(pesan),
            cobaLagiSetelah: Value(sekarang.add(jedaBackoff(percobaan))),
          ),
        );
      }
    });
  }
}

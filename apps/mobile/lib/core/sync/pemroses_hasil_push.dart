import 'dart:convert';

import 'package:drift/drift.dart';

import '../database/app_database.dart';
import '../utils/waktu.dart';
import 'meta_sync_repository.dart';
import 'outbox_repository.dart';
import 'penerap_pull.dart';
import 'status_sync.dart';

/// Ringkasan satu putaran push.
class RingkasanPush {
  int diterima = 0;
  int duplikat = 0;
  int konflik = 0;
  int ditolak = 0;
  int tunda = 0;

  int get final_ => diterima + duplikat + konflik + ditolak;

  void tambah(RingkasanPush lain) {
    diterima += lain.diterima;
    duplikat += lain.duplikat;
    konflik += lain.konflik;
    ditolak += lain.ditolak;
    tunda += lain.tunda;
  }
}

/// Menerapkan hasil per item `POST /sync/push` (docs/05 §6.1):
///
/// | hasil              | tindakan                                                        |
/// |--------------------|-----------------------------------------------------------------|
/// | diterima/duplikat  | hapus dari outbox, perbarui data lokal dari `data`              |
/// | konflik            | hapus dari outbox, tandai konflik + pesan                       |
/// | ditolak            | hapus dari outbox, tandai ditolak + pesan (tidak dikirim ulang) |
/// | tunda / tanpa hasil| tetap di outbox, percobaan +1, backoff                          |
class PemrosesHasilPush {
  PemrosesHasilPush(this._db, this._outbox);

  final AppDatabase _db;
  final OutboxRepository _outbox;
  bool _perluSnapshot = false;

  Future<RingkasanPush> proses({
    required List<OutboxData> terkirim,
    required List<Map<String, dynamic>> hasil,
    required DateTime sekarang,
  }) async {
    final ringkasan = RingkasanPush();
    final perId = {for (final h in hasil) h['id'] as String: h};
    final gagal = <String, String>{};

    await _db.transaction(() async {
      for (final item in terkirim) {
        final h = perId[item.entitasId];
        final jenisHasil = h?['hasil'] as String?;
        final payload = jsonDecode(item.payload) as Map<String, dynamic>;
        switch (jenisHasil) {
          case HasilPush.diterima || HasilPush.duplikat || HasilPush.konflik:
            jenisHasil == HasilPush.diterima
                ? ringkasan.diterima++
                : jenisHasil == HasilPush.duplikat
                ? ringkasan.duplikat++
                : ringkasan.konflik++;
            await _outbox.hapusBilaVersi(item.entitasId, item.versi);
            await _berhasil(item, payload, h!);
          case HasilPush.ditolak:
            ringkasan.ditolak++;
            await _outbox.hapusBilaVersi(item.entitasId, item.versi);
            await _ditolak(item, payload, h!);
          default:
            ringkasan.tunda++;
            gagal[item.entitasId] = (h?['pesan'] as String?) ?? 'Server belum memberi hasil untuk item ini.';
        }
      }
    });

    for (final e in gagal.entries) {
      await _outbox.tandaiGagal([e.key], e.value, sekarang);
    }
    if (_perluSnapshot) {
      // Edit atas pencatatan yang sudah ada di server ditolak: data lokal berbeda dengan server.
      // Kosongkan cursor agar pull berikutnya berupa snapshot penuh yang memulihkan versi server.
      await MetaSyncRepository(_db).tulis(KunciMeta.cursorPull, null);
    }
    return ringkasan;
  }

  Future<void> _berhasil(OutboxData item, Map<String, dynamic> payload, Map<String, dynamic> h) async {
    final data = h['data'] is Map ? Map<String, dynamic>.from(h['data'] as Map) : const <String, dynamic>{};
    if (item.jenis == JenisOutbox.pencatatan) {
      if (data['id'] is String && data['periode_id'] is String) {
        final konflik = h['hasil'] == HasilPush.konflik || data['status_data'] == StatusData.konflik;
        await terapkanPencatatanServer(
          _db,
          data,
          statusSyncPaksa: await _masihAdaEditBaru(item) ? StatusSync.tertunda : null,
          kodeSync: konflik ? (h['kode'] as String? ?? 'RUMAH_SUDAH_DICATAT') : null,
          pesanSync: konflik ? h['pesan'] as String? : null,
        );
      } else {
        await _tandaiPencatatan(item.entitasId, item.versi, StatusSync.terkirim, null, null);
      }
      return;
    }

    // Absensi: data = {absensi_id, status, waktu_masuk, waktu_pulang}.
    final isi = payload['data'] as Map<String, dynamic>;
    final jadwalId = isi['jadwal_id'] as String;
    final aksi = isi['aksi'] as String;
    final t = _db.absensiLokal;
    final lokal = await (_db.select(t)..where((x) => x.jadwalId.equals(jadwalId))).getSingleOrNull();
    final absensiId = data['absensi_id'] as String? ?? lokal?.id ?? item.entitasId;
    if (lokal != null && lokal.id != absensiId) {
      await (_db.delete(t)..where((x) => x.id.equals(lokal.id))).go();
    }
    await _db
        .into(t)
        .insertOnConflictUpdate(
          AbsensiLokalCompanion.insert(
            id: absensiId,
            jadwalId: jadwalId,
            waktuMasuk: Value(parseWaktu(data['waktu_masuk']) ?? lokal?.waktuMasuk),
            waktuPulang: Value(parseWaktu(data['waktu_pulang']) ?? lokal?.waktuPulang),
            waktuMasukPerangkat: Value(lokal?.waktuMasukPerangkat),
            waktuPulangPerangkat: Value(lokal?.waktuPulangPerangkat),
            sumberMasuk: Value(lokal?.sumberMasuk),
            sumberPulang: Value(lokal?.sumberPulang),
            status: Value(data['status'] as String? ?? lokal?.status),
            catatan: Value(lokal?.catatan),
            masukTertunda: Value(aksi == 'masuk' ? false : (lokal?.masukTertunda ?? false)),
            pulangTertunda: Value(aksi == 'pulang' ? false : (lokal?.pulangTertunda ?? false)),
            kodeSync: const Value(null),
            pesanSync: const Value(null),
          ),
        );
  }

  Future<void> _ditolak(OutboxData item, Map<String, dynamic> payload, Map<String, dynamic> h) async {
    final kode = h['kode'] as String?;
    final pesan = h['pesan'] as String? ?? 'Ditolak server.';
    if (item.jenis == JenisOutbox.pencatatan) {
      // Bila petugas sudah mengedit lagi (versi baru di outbox), biarkan tetap tertunda.
      if (await _masihAdaEditBaru(item)) return;
      final lokal = await (_db.select(
        _db.pencatatanLokal,
      )..where((x) => x.id.equals(item.entitasId))).getSingleOrNull();
      if (lokal?.pernahTerkirim ?? false) _perluSnapshot = true;
      await _tandaiPencatatan(item.entitasId, item.versi, StatusSync.ditolak, kode, pesan);
      return;
    }
    final isi = payload['data'] as Map<String, dynamic>;
    final aksi = isi['aksi'] as String;
    final t = _db.absensiLokal;
    final lokal = await (_db.select(t)..where((x) => x.jadwalId.equals(isi['jadwal_id'] as String))).getSingleOrNull();
    if (lokal == null) return;
    await (_db.update(t)..where((x) => x.id.equals(lokal.id))).write(
      AbsensiLokalCompanion(
        masukTertunda: aksi == 'masuk' ? const Value(false) : const Value.absent(),
        pulangTertunda: aksi == 'pulang' ? const Value(false) : const Value.absent(),
        // Waktu estimasi yang ditolak tidak berlaku; data resmi datang dari pull.
        waktuMasuk: aksi == 'masuk' && lokal.masukTertunda ? const Value(null) : const Value.absent(),
        waktuPulang: aksi == 'pulang' && lokal.pulangTertunda ? const Value(null) : const Value.absent(),
        kodeSync: Value(kode),
        pesanSync: Value('Absen $aksi ditolak: $pesan'),
      ),
    );
  }

  Future<bool> _masihAdaEditBaru(OutboxData item) async {
    final sisa = await _outbox.untukEntitas(item.entitasId);
    return sisa != null && sisa.versi > item.versi;
  }

  Future<void> _tandaiPencatatan(String id, int versi, String statusSync, String? kode, String? pesan) async {
    final t = _db.pencatatanLokal;
    await (_db.update(t)..where((x) => x.id.equals(id) & x.versi.equals(versi))).write(
      PencatatanLokalCompanion(statusSync: Value(statusSync), kodeSync: Value(kode), pesanSync: Value(pesan)),
    );
  }
}

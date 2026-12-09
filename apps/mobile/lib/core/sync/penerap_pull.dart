import 'dart:convert';

import 'package:drift/drift.dart';

import '../database/app_database.dart';
import '../utils/waktu.dart';
import 'meta_sync_repository.dart';
import 'status_sync.dart';

/// Menerapkan respons `GET /sync/pull` ke SQLite lokal (docs/05 §6.2).
///
/// - Semua entitas di-*upsert* (cursor punya jeda aman 60 detik sehingga baris bisa terkirim ulang).
/// - Tombstone `dihapus: true` menghapus baris lokal (QR dicabut ditandai tidak aktif).
/// - Snapshot penuh (`snapshot_penuh: true`) membuang baris lokal yang tidak lagi dikirim server,
///   kecuali data lokal yang belum terkirim.
/// - Perubahan lokal yang masih di outbox (versi lebih tinggi) tidak ditimpa data server.
class PenerapPull {
  PenerapPull(this._db, this._meta);

  final AppDatabase _db;
  final MetaSyncRepository _meta;

  Future<void> terapkan(Map<String, dynamic> data, {required DateTime sekarang, int? offsetServerMs}) async {
    final snapshot = data['snapshot_penuh'] == true;
    await _db.transaction(() async {
      await _zona(_daftar(data['zona']), snapshot);
      await _rumah(_daftar(data['rumah']), snapshot);
      await _qr(_daftar(data['qr']), snapshot);
      await _periode(_daftar(data['periode']), snapshot);
      await _jadwal(_daftar(data['jadwal']), snapshot);
      await _tugas(_daftar(data['tugas']), snapshot);
      await _absensi(_daftar(data['absensi']), snapshot);
      await _pencatatan(_daftar(data['pencatatan']), snapshot);
      // Status lunas bulanan dikirim server secara utuh pada setiap pull (tanpa cursor);
      // kunci yang absen (server lama) berarti data lokal dibiarkan apa adanya.
      if (data['lunas_bulanan'] is List) {
        await _lunasBulanan(_daftar(data['lunas_bulanan']));
      }

      if (data['pengaturan'] is Map) {
        await _meta.tulis(KunciMeta.pengaturan, jsonEncode(data['pengaturan']));
      }
      if (offsetServerMs != null) {
        await _meta.tulis(KunciMeta.offsetServerMs, offsetServerMs.toString());
      }
      final cursor = data['cursor'];
      if (cursor is String && cursor.isNotEmpty) {
        await _meta.tulis(KunciMeta.cursorPull, cursor);
      }
      await _meta.tulis(KunciMeta.terakhirSyncAt, sekarang.toUtc().toIso8601String());
    });
  }

  static List<Map<String, dynamic>> _daftar(Object? nilai) => nilai is List
      ? nilai.whereType<Map<dynamic, dynamic>>().map((m) => Map<String, dynamic>.from(m)).toList()
      : const [];

  static bool _dihapus(Map<String, dynamic> m) => m['dihapus'] == true;

  static Set<String> _idAktif(List<Map<String, dynamic>> baris) =>
      baris.where((m) => !_dihapus(m)).map((m) => m['id'] as String).toSet();

  Future<void> _zona(List<Map<String, dynamic>> baris, bool snapshot) async {
    final t = _db.zonaLokal;
    for (final m in baris) {
      if (_dihapus(m)) {
        await (_db.delete(t)..where((x) => x.id.equals(m['id'] as String))).go();
        continue;
      }
      await _db
          .into(t)
          .insertOnConflictUpdate(
            ZonaLokalCompanion.insert(
              id: m['id'] as String,
              nama: m['nama'] as String,
              urutan: Value(m['urutan'] as int?),
            ),
          );
    }
    if (snapshot) await (_db.delete(t)..where((x) => x.id.isNotIn(_idAktif(baris)))).go();
  }

  Future<void> _rumah(List<Map<String, dynamic>> baris, bool snapshot) async {
    final t = _db.rumahLokal;
    for (final m in baris) {
      if (_dihapus(m)) {
        await (_db.delete(t)..where((x) => x.id.equals(m['id'] as String))).go();
        continue;
      }
      await _db
          .into(t)
          .insertOnConflictUpdate(
            RumahLokalCompanion.insert(
              id: m['id'] as String,
              kodeRumah: m['kode_rumah'] as String,
              zonaId: Value(m['zona_id'] as String?),
              alamat: Value(m['alamat'] as String?),
              nomorRumah: Value(m['nomor_rumah']?.toString()),
              namaKepalaKeluarga: Value(m['nama_kepala_keluarga'] as String?),
              nominalDefault: (m['nominal_default'] as num).toInt(),
              statusHunian: m['status_hunian'] as String,
            ),
          );
    }
    if (snapshot) await (_db.delete(t)..where((x) => x.id.isNotIn(_idAktif(baris)))).go();
  }

  Future<void> _qr(List<Map<String, dynamic>> baris, bool snapshot) async {
    final t = _db.qrLokal;
    for (final m in baris) {
      final id = m['id'] as String;
      if (_dihapus(m)) {
        // Tombstone tanpa token: QR lama tidak lagi berlaku. Token yang sudah dikenal disimpan
        // sebagai "dicabut" agar pemindaian stiker lama memberi pesan yang jelas.
        await (_db.update(t)..where((x) => x.id.equals(id))).write(const QrLokalCompanion(aktif: Value(false)));
        continue;
      }
      await _db
          .into(t)
          .insertOnConflictUpdate(
            QrLokalCompanion.insert(
              id: id,
              rumahId: m['rumah_id'] as String,
              isiQr: Value(m['isi_qr'] as String?),
              aktif: const Value(true),
            ),
          );
    }
    if (snapshot) {
      await (_db.update(
        t,
      )..where((x) => x.id.isNotIn(_idAktif(baris)))).write(const QrLokalCompanion(aktif: Value(false)));
    }
  }

  Future<void> _periode(List<Map<String, dynamic>> baris, bool snapshot) async {
    final t = _db.periodeLokal;
    for (final m in baris) {
      await _db
          .into(t)
          .insertOnConflictUpdate(
            PeriodeLokalCompanion.insert(
              id: m['id'] as String,
              kode: m['kode'] as String,
              tanggalMulai: m['tanggal_mulai'] as String,
              tanggalSelesai: m['tanggal_selesai'] as String,
              status: m['status'] as String,
            ),
          );
    }
    if (snapshot) await (_db.delete(t)..where((x) => x.id.isNotIn(_idAktif(baris)))).go();
  }

  Future<void> _jadwal(List<Map<String, dynamic>> baris, bool snapshot) async {
    final t = _db.jadwalLokal;
    for (final m in baris) {
      final zona = m['zona'];
      await _db
          .into(t)
          .insertOnConflictUpdate(
            JadwalLokalCompanion.insert(
              id: m['id'] as String,
              periodeId: m['periode_id'] as String,
              tanggalTugas: m['tanggal_tugas'] as String,
              jamMulai: Value(m['jam_mulai'] as String?),
              jamSelesai: Value(m['jam_selesai'] as String?),
              status: m['status'] as String,
              catatan: Value(m['catatan'] as String?),
              zonaId: Value(zona is Map ? zona['id'] as String? : null),
              zonaNama: Value(zona is Map ? zona['nama'] as String? : null),
            ),
          );
    }
    if (snapshot) await (_db.delete(t)..where((x) => x.id.isNotIn(_idAktif(baris)))).go();
  }

  Future<void> _tugas(List<Map<String, dynamic>> baris, bool snapshot) async {
    final t = _db.tugasLokal;
    for (final m in baris) {
      await _db
          .into(t)
          .insertOnConflictUpdate(
            TugasLokalCompanion.insert(
              id: m['id'] as String,
              jadwalId: m['jadwal_id'] as String,
              periodeId: m['periode_id'] as String,
              status: m['status'] as String,
              tanggalTugas: Value(m['tanggal_tugas'] as String?),
              jumlahRumah: Value((m['jumlah_rumah'] as num?)?.toInt()),
              totalTercatat: Value((m['total_tercatat'] as num?)?.toInt()),
              uangDiserahkan: Value((m['uang_diserahkan'] as num?)?.toInt()),
              diserahkanAt: Value(parseWaktu(m['diserahkan_at'])),
              catatanPetugas: Value(m['catatan_petugas'] as String?),
              keputusanVerifikasi: Value(m['keputusan_verifikasi'] as String?),
              catatanVerifikasi: Value(m['catatan_verifikasi'] as String?),
              updatedAt: Value(parseWaktu(m['updated_at'])),
            ),
          );
    }
    if (snapshot) await (_db.delete(t)..where((x) => x.id.isNotIn(_idAktif(baris)))).go();
  }

  Future<void> _absensi(List<Map<String, dynamic>> baris, bool snapshot) async {
    final t = _db.absensiLokal;
    for (final m in baris) {
      await terapkanAbsensiServer(_db, m);
    }
    if (snapshot) {
      // Absensi lokal yang masih tertunda (belum terkirim) dipertahankan.
      await (_db.delete(t)..where((x) => x.id.isNotIn(_idAktif(baris)) & x.masukTertunda.equals(false))).go();
    }
  }

  /// Ganti penuh tabel status lunas bulanan dengan daftar terbaru dari server.
  Future<void> _lunasBulanan(List<Map<String, dynamic>> baris) async {
    final t = _db.lunasBulananLokal;
    await _db.delete(t).go();
    for (final m in baris) {
      await _db
          .into(t)
          .insert(
            LunasBulananLokalCompanion.insert(
              rumahId: m['rumah_id'] as String,
              bulan: m['bulan'] as String,
              target: (m['target'] as num).toInt(),
              saldoAwal: (m['saldo_awal'] as num).toInt(),
              terbayarBulanIni: (m['terbayar_bulan_ini'] as num).toInt(),
              total: (m['total'] as num).toInt(),
              lunas: m['lunas'] == true,
              terverifikasi: m['terverifikasi'] == true,
              saldoBulanDepan: (m['saldo_bulan_depan'] as num).toInt(),
            ),
          );
    }
  }

  Future<void> _pencatatan(List<Map<String, dynamic>> baris, bool snapshot) async {
    final t = _db.pencatatanLokal;
    for (final m in baris) {
      if (m['milik_saya'] == true) {
        await terapkanPencatatanServer(_db, m);
      } else {
        await _db
            .into(t)
            .insertOnConflictUpdate(
              PencatatanLokalCompanion.insert(
                id: m['id'] as String,
                periodeId: m['periode_id'] as String,
                rumahId: m['rumah_id'] as String,
                milikSaya: false,
                statusData: Value(m['status_data'] as String? ?? StatusData.aktif),
                statusSync: const Value(StatusSync.terkirim),
                pernahTerkirim: const Value(true),
                // K-36: nama pencatat agar daftar rumah bisa menampilkan "Ditarik oleh …".
                petugasKode: Value(m['petugas_kode'] as String?),
                petugasNama: Value(m['petugas_nama'] as String?),
                // Kunci Zona (2026-12-09): jam pencatat pertama untuk dialog "Sudah dicatat".
                dicatatAtPerangkat: Value(parseWaktu(m['dicatat_at_perangkat'])),
              ),
            );
      }
    }
    if (snapshot) {
      await (_db.delete(t)..where(
            (x) => x.id.isNotIn(_idAktif(baris)) & x.statusSync.isNotIn([StatusSync.tertunda, StatusSync.ditolak]),
          ))
          .go();
    }
  }
}

/// Upsert satu absensi dari server (pull atau respons absensi online), dengan menjaga
/// bagian pulang yang masih tertunda di HP.
Future<void> terapkanAbsensiServer(AppDatabase db, Map<String, dynamic> m) async {
  final t = db.absensiLokal;
  final id = m['id'] as String;
  final jadwalId = m['jadwal_id'] as String;
  final lokal = await (db.select(t)..where((x) => x.jadwalId.equals(jadwalId))).getSingleOrNull();
  if (lokal != null && lokal.id != id) {
    // Server adalah sumber kebenaran: absensi lain untuk jadwal ini sudah tercatat.
    await (db.delete(t)..where((x) => x.id.equals(lokal.id))).go();
  }
  final pulangServer = parseWaktu(m['waktu_pulang']);
  final pertahankanPulang = lokal != null && lokal.id == id && lokal.pulangTertunda && pulangServer == null;

  await db
      .into(t)
      .insertOnConflictUpdate(
        AbsensiLokalCompanion.insert(
          id: id,
          jadwalId: jadwalId,
          waktuMasuk: Value(parseWaktu(m['waktu_masuk'])),
          waktuMasukPerangkat: Value(parseWaktu(m['waktu_masuk_perangkat'])),
          sumberMasuk: Value(m['sumber_masuk'] as String?),
          waktuPulang: Value(pertahankanPulang ? lokal.waktuPulang : pulangServer),
          waktuPulangPerangkat: Value(
            pertahankanPulang ? lokal.waktuPulangPerangkat : parseWaktu(m['waktu_pulang_perangkat']),
          ),
          sumberPulang: Value(pertahankanPulang ? lokal.sumberPulang : m['sumber_pulang'] as String?),
          status: Value(m['status'] as String?),
          catatan: Value(m['catatan'] as String?),
          masukTertunda: const Value(false),
          pulangTertunda: Value(pertahankanPulang),
          kodeSync: Value(pertahankanPulang ? lokal.kodeSync : null),
          pesanSync: Value(pertahankanPulang ? lokal.pesanSync : null),
        ),
      );
}

/// Upsert pencatatan milik sendiri dari server (pull atau `data` hasil push).
/// Bila HP masih memegang versi lebih baru (edit belum terkirim), data lokal dipertahankan.
Future<void> terapkanPencatatanServer(
  AppDatabase db,
  Map<String, dynamic> m, {
  String? statusSyncPaksa,
  String? kodeSync,
  String? pesanSync,
}) async {
  final t = db.pencatatanLokal;
  final id = m['id'] as String;
  final versiServer = (m['versi'] as num?)?.toInt() ?? 1;
  final lokal = await (db.select(t)..where((x) => x.id.equals(id))).getSingleOrNull();

  if (lokal != null && lokal.versi > versiServer) {
    if (lokal.statusSync == StatusSync.tertunda) {
      // Edit lokal belum terkirim: jangan timpa, cukup catat bahwa versi lama ada di server.
      await (db.update(t)..where((x) => x.id.equals(id))).write(
        PencatatanLokalCompanion(
          pernahTerkirim: const Value(true),
          statusData: Value(m['status_data'] as String? ?? lokal.statusData),
        ),
      );
      return;
    }
  }

  final statusData = m['status_data'] as String? ?? StatusData.aktif;
  // Edit yang ditolak server: data dikembalikan ke versi server, tetapi pesan penolakan tetap tampil.
  final editDitolak = lokal != null && lokal.statusSync == StatusSync.ditolak && lokal.versi > versiServer;
  final statusSync =
      statusSyncPaksa ??
      (editDitolak
          ? StatusSync.ditolak
          : (statusData == StatusData.konflik ? StatusSync.konflik : StatusSync.terkirim));

  await db
      .into(t)
      .insertOnConflictUpdate(
        PencatatanLokalCompanion.insert(
          id: id,
          periodeId: m['periode_id'] as String,
          rumahId: m['rumah_id'] as String,
          tugasId: Value(m['tugas_id'] as String?),
          milikSaya: true,
          nominalTagihan: Value((m['nominal_tagihan'] as num?)?.toInt()),
          nominalDiterima: Value((m['nominal_diterima'] as num?)?.toInt()),
          status: Value(m['status'] as String?),
          metodeInput: Value(m['metode_input'] as String?),
          // Token QR tidak dikirim balik server; pertahankan yang tersimpan di HP.
          qrToken: Value(lokal?.qrToken),
          catatan: Value(m['catatan'] as String?),
          dicatatAtPerangkat: Value(parseWaktu(m['dicatat_at_perangkat'])),
          versi: Value(editDitolak ? lokal.versi : versiServer),
          statusData: Value(statusData),
          alasanBatal: Value(m['alasan_batal'] as String?),
          statusSync: Value(statusSync),
          kodeSync: Value(kodeSync ?? (editDitolak ? lokal.kodeSync : null)),
          pesanSync: Value(
            pesanSync ?? (editDitolak ? lokal.pesanSync : (statusData == StatusData.konflik ? lokal?.pesanSync : null)),
          ),
          pernahTerkirim: const Value(true),
          diubahLokalAt: Value(lokal?.diubahLokalAt),
        ),
      );
}

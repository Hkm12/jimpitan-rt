import 'package:drift/drift.dart';

import '../../../core/database/app_database.dart';
import '../../../core/network/galat_api.dart';
import '../../../core/network/jimpitan_api.dart';
import '../../../core/sync/meta_sync_repository.dart';
import '../../../core/sync/outbox_repository.dart';
import '../../../core/sync/penerap_pull.dart';
import '../../../core/sync/status_sync.dart';
import '../../../core/sync/waktu_server.dart';
import '../../../core/utils/id_unik.dart';
import '../../../core/utils/waktu.dart';
import '../domain/aturan_absensi.dart';
import 'jadwal_repository.dart';

enum AksiAbsensi {
  masuk('masuk', 'Absen masuk'),
  pulang('pulang', 'Absen pulang');

  const AksiAbsensi(this.nilai, this.label);
  final String nilai;
  final String label;
}

/// Hasil absensi: [online] = waktu resmi dari server; selain itu tertunda di outbox (A-41).
class HasilAbsensi {
  const HasilAbsensi({required this.online, required this.waktu});

  final bool online;

  /// Waktu resmi server (online) atau estimasi waktu server (offline).
  final DateTime waktu;
}

/// Galat aturan absensi yang dicek di HP sebelum mengirim.
class GalatAbsensi implements Exception {
  const GalatAbsensi(this.pesan);
  final String pesan;

  @override
  String toString() => pesan;
}

/// AP-03: absensi masuk/pulang. Mencoba endpoint online lebih dulu (waktu server, K-30);
/// bila jaringan/server bermasalah, absensi disimpan ke outbox dengan `waktu_perangkat`
/// dan `offset_server_ms` (K-32, A-41). Tanpa GPS sama sekali (K-33).
class AbsensiRepository {
  AbsensiRepository({
    required AppDatabase db,
    required this._api,
    required Jam jam,
    this._pembuatId = const PembuatIdUuid(),
    this._kirimOutboxDulu,
  }) : _db = db,
       _jam = jam,
       _meta = MetaSyncRepository(db),
       _outbox = OutboxRepository(db),
       _jadwal = JadwalRepository(db, jam);

  final AppDatabase _db;
  final JimpitanApi _api;
  final Jam _jam;
  final PembuatId _pembuatId;
  final Future<void> Function()? _kirimOutboxDulu;
  final MetaSyncRepository _meta;
  final OutboxRepository _outbox;
  final JadwalRepository _jadwal;

  Future<HasilAbsensi> absen(AksiAbsensi aksi, String jadwalId) async {
    var k = await _jadwal.konteksJadwal(jadwalId);
    if (k == null) throw const GalatAbsensi('Jadwal tidak ditemukan. Lakukan sinkronisasi.');
    if (!k.jadwalAktif) throw const GalatAbsensi('Jadwal ini sudah dibatalkan.');
    if (!k.periodeDibuka) throw GalatAbsensi('Periode ${k.periode?.kode ?? ''} sudah ditutup.');

    if (aksi == AksiAbsensi.masuk && k.sudahMasuk) {
      throw const GalatAbsensi('Anda sudah absen masuk untuk jadwal ini.');
    }
    if (aksi == AksiAbsensi.pulang) {
      if (!k.sudahMasuk) throw const GalatAbsensi('Lakukan absen masuk terlebih dahulu.');
      if (k.sudahPulang) throw const GalatAbsensi('Anda sudah absen pulang untuk jadwal ini.');
      // Absen masuk masih tertunda: coba kirim dulu agar absen pulang bisa online.
      if (k.masukTertunda && _kirimOutboxDulu != null) {
        try {
          await _kirimOutboxDulu();
        } on Object {
          // Tetap lanjut; absen pulang ikut tertunda dan dikirim bersama absen masuk.
        }
        k = await _jadwal.konteksJadwal(jadwalId) ?? k;
      }
    }

    final offset = await _meta.offsetServerMs();
    final sekarang = _jam.sekarang();
    final estimasi = estimasiWaktuServer(sekarang, offset);
    final galatTanggal = periksaTanggalAbsensi(tanggalTugas: k.jadwal.tanggalTugas, waktuServer: estimasi);
    if (galatTanggal != null) throw GalatAbsensi(galatTanggal);

    // Absen masuk memakai ID absensi (server menyimpannya → kirim ulang aman/duplikat).
    final id = aksi == AksiAbsensi.masuk ? (k.absensi?.id ?? _pembuatId.baru()) : _pembuatId.baru();

    if (!(aksi == AksiAbsensi.pulang && k.masukTertunda)) {
      try {
        final data = await _api.absen(
          aksi: aksi.nilai,
          id: id,
          jadwalId: jadwalId,
          waktuPerangkat: isoWib(sekarang),
          // Aplikasi versi ini selalu memakai alur regu untuk absen pulang (desain 2026-12-08).
          modeRegu: aksi == AksiAbsensi.pulang,
        );
        await terapkanAbsensiServer(_db, data);
        final waktu = parseWaktu(aksi == AksiAbsensi.masuk ? data['waktu_masuk'] : data['waktu_pulang']);
        return HasilAbsensi(online: true, waktu: waktu ?? estimasi);
      } on GalatJaringan {
        // lanjut ke mode offline
      } on GalatServer catch (g) {
        if (!g.sementara) rethrow;
      }
    }

    await _simpanTertunda(
      aksi: aksi,
      id: id,
      jadwalId: jadwalId,
      tugasId: k.tugas?.id,
      sekarang: sekarang,
      offset: offset,
      estimasi: estimasi,
    );
    return HasilAbsensi(online: false, waktu: estimasi);
  }

  Future<void> _simpanTertunda({
    required AksiAbsensi aksi,
    required String id,
    required String jadwalId,
    required String? tugasId,
    required DateTime sekarang,
    required int? offset,
    required DateTime estimasi,
  }) async {
    await _db.transaction(() async {
      await _outbox.simpan(
        jenis: JenisOutbox.absensi,
        entitasId: id,
        jadwalId: jadwalId,
        tugasId: tugasId,
        sekarang: sekarang,
        payload: {
          'jenis': JenisOutbox.absensi,
          'id': id,
          'data': {
            'jadwal_id': jadwalId,
            'aksi': aksi.nilai,
            'waktu_perangkat': isoWib(sekarang),
            'offset_server_ms': ?offset,
          },
        },
      );
      if (aksi == AksiAbsensi.masuk) {
        await _db
            .into(_db.absensiLokal)
            .insertOnConflictUpdate(
              AbsensiLokalCompanion.insert(
                id: id,
                jadwalId: jadwalId,
                waktuMasuk: Value(estimasi),
                waktuMasukPerangkat: Value(sekarang.toUtc()),
                sumberMasuk: const Value('offline'),
                status: const Value('perlu_tinjauan'),
                masukTertunda: const Value(true),
              ),
            );
      } else {
        await (_db.update(_db.absensiLokal)..where((x) => x.jadwalId.equals(jadwalId))).write(
          AbsensiLokalCompanion(
            waktuPulang: Value(estimasi),
            waktuPulangPerangkat: Value(sekarang.toUtc()),
            sumberPulang: const Value('offline'),
            status: const Value('perlu_tinjauan'),
            pulangTertunda: const Value(true),
          ),
        );
      }
    });
  }
}

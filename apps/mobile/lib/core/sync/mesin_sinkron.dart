import 'dart:convert';

import '../config/konfigurasi.dart';
import '../database/app_database.dart';
import '../network/galat_api.dart';
import '../network/jimpitan_api.dart';
import '../utils/id_unik.dart';
import '../utils/waktu.dart';
import 'meta_sync_repository.dart';
import 'outbox_repository.dart';
import 'pemroses_hasil_push.dart';
import 'penerap_pull.dart';
import 'waktu_server.dart';

/// Hasil satu putaran sinkronisasi.
class HasilSinkron {
  HasilSinkron({required this.push, this.pullBerhasil = false, this.galat, this.selesaiAt});

  final RingkasanPush push;
  final bool pullBerhasil;
  final GalatApi? galat;
  final DateTime? selesaiAt;

  bool get berhasil => galat == null && pullBerhasil;
  bool get offline => galat is GalatJaringan;
  bool get sesiBerakhir => galat is GalatServer && (galat! as GalatServer).sesiBerakhir;

  String get ringkasan {
    if (galat != null) return galat!.pesan;
    final p = push;
    final bagian = <String>[
      if (p.diterima + p.duplikat > 0) '${p.diterima + p.duplikat} terkirim',
      if (p.konflik > 0) '${p.konflik} konflik',
      if (p.ditolak > 0) '${p.ditolak} ditolak',
      if (p.tunda > 0) '${p.tunda} ditunda',
    ];
    return bagian.isEmpty ? 'Data sudah terbaru.' : 'Sinkron selesai: ${bagian.join(', ')}.';
  }
}

/// SyncEngine (AP-09, docs/02 §3): **push dulu, lalu pull**.
///
/// Hanya satu putaran berjalan pada satu waktu; panggilan bersamaan menunggu putaran yang sama.
class MesinSinkron {
  MesinSinkron({
    required this._api,
    required AppDatabase db,
    this._jam = const JamSistem(),
    this._pembuatId = const PembuatIdUuid(),
    int maksItemPush = Konfigurasi.maksItemPush,
  }) : _maksItem = maksItemPush,
       outbox = OutboxRepository(db),
       meta = MetaSyncRepository(db),
       _db = db;

  final JimpitanApi _api;
  final AppDatabase _db;
  final Jam _jam;
  final PembuatId _pembuatId;
  final int _maksItem;
  final OutboxRepository outbox;
  final MetaSyncRepository meta;

  Future<HasilSinkron>? _berjalan;

  bool get sedangBerjalan => _berjalan != null;

  /// Putaran yang sedang berjalan (null bila tidak ada).
  Future<HasilSinkron>? get putaranBerjalan => _berjalan;

  /// [manual] = dipicu petugas: item yang sedang menunggu backoff ikut dikirim.
  Future<HasilSinkron> sinkron({bool manual = false}) {
    return _berjalan ??= _jalankan(manual).whenComplete(() => _berjalan = null);
  }

  Future<HasilSinkron> _jalankan(bool manual) async {
    final ringkasan = RingkasanPush();
    try {
      await kirimOutbox(ringkasan, abaikanBackoff: manual);
      await tarik();
      return HasilSinkron(push: ringkasan, pullBerhasil: true, selesaiAt: _jam.sekarang());
    } on GalatApi catch (g) {
      return HasilSinkron(push: ringkasan, galat: g, selesaiAt: _jam.sekarang());
    }
  }

  /// Mengirim outbox dalam batch (maks 200 item). Galat jaringan menghentikan pengiriman
  /// dan item tetap di outbox dengan backoff.
  Future<void> kirimOutbox(RingkasanPush ringkasan, {bool abaikanBackoff = false}) async {
    final sudahDicoba = <int>{};
    while (true) {
      final batch = await outbox.siapKirim(
        sekarang: _jam.sekarang(),
        abaikanBackoff: abaikanBackoff,
        batas: _maksItem,
        kecuali: sudahDicoba,
      );
      if (batch.isEmpty) return;
      sudahDicoba.addAll(batch.map((b) => b.id));

      final items = [for (final b in batch) jsonDecode(b.payload) as Map<String, dynamic>];
      final Map<String, dynamic> respons;
      try {
        respons = await _api.push(
          batchId: _pembuatId.baru(),
          items: items,
          dikirimAtPerangkat: isoWib(_jam.sekarang()),
        );
      } on GalatApi catch (g) {
        await outbox.tandaiGagal(batch.map((b) => b.entitasId), g.pesan, _jam.sekarang());
        ringkasan.tunda += batch.length;
        rethrow;
      }
      final hasil = (respons['hasil'] as List? ?? const [])
          .whereType<Map<dynamic, dynamic>>()
          .map((m) => Map<String, dynamic>.from(m))
          .toList();
      ringkasan.tambah(
        await PemrosesHasilPush(_db, outbox).proses(terkirim: batch, hasil: hasil, sekarang: _jam.sekarang()),
      );
      if (batch.length < _maksItem) return;
    }
  }

  /// Pull inkremental dengan cursor tersimpan, lalu menghitung offset waktu server.
  Future<void> tarik() async {
    final cursor = await meta.cursor();
    final kirim = _jam.sekarang();
    final data = await _api.pull(cursor);
    final terima = _jam.sekarang();
    final epoch = (data['epoch_ms'] as num?)?.toInt();
    final offset = epoch == null
        ? null
        : hitungOffsetServerMs(
            epochMsServer: epoch,
            kirimMs: kirim.millisecondsSinceEpoch,
            terimaMs: terima.millisecondsSinceEpoch,
          );
    await PenerapPull(_db, meta).terapkan(data, sekarang: terima, offsetServerMs: offset);
  }
}

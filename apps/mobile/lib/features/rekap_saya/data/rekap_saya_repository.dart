import 'dart:convert';

import '../../../core/network/galat_api.dart';
import '../../../core/network/jimpitan_api.dart';
import '../../../core/sync/meta_sync_repository.dart';
import '../../../core/utils/waktu.dart';
import '../domain/rekap_saya.dart';

/// Hasil memuat rekap: dari server (segar) atau dari cache (offline).
class HasilRekapSaya {
  const HasilRekapSaya({required this.rekap, required this.diambilAt, this.dariCache = false, this.galat});

  final RekapSaya rekap;

  /// Waktu HP saat data diterima dari server.
  final DateTime diambilAt;
  final bool dariCache;
  final GalatApi? galat;
}

/// Rekap absensi & denda milik sendiri (K-39). Respons terakhir disimpan di `meta_sync`
/// (database terenkripsi, ikut dibersihkan saat ganti akun) dan dipakai saat offline.
class RekapSayaRepository {
  RekapSayaRepository({required this._api, required this._meta, required this._jam});

  final JimpitanApi _api;
  final MetaSyncRepository _meta;
  final Jam _jam;

  /// Memuat dari server; galat jaringan/5xx → cache terakhir (bila ada), selain itu dilempar.
  Future<HasilRekapSaya> muat() async {
    try {
      final data = await _api.rekapSaya();
      final sekarang = _jam.sekarang();
      await _meta.tulis(
        KunciMeta.rekapSaya,
        jsonEncode({'diambil_at': sekarang.toUtc().toIso8601String(), 'data': data}),
      );
      return HasilRekapSaya(rekap: RekapSaya.dariJson(data), diambilAt: sekarang);
    } on GalatApi catch (g) {
      final bolehCache = g is GalatJaringan || (g is GalatServer && g.sementara);
      final cache = bolehCache ? _urai(await _meta.baca(KunciMeta.rekapSaya), galat: g) : null;
      if (cache == null) rethrow;
      return cache;
    }
  }

  Future<HasilRekapSaya?> bacaCache() async => _urai(await _meta.baca(KunciMeta.rekapSaya));

  /// Cache terakhir (null bila belum pernah dimuat) — untuk peringatan denda di beranda.
  Stream<HasilRekapSaya?> pantauCache() => _meta.pantau(KunciMeta.rekapSaya).map(_urai);

  static HasilRekapSaya? _urai(String? teks, {GalatApi? galat}) {
    if (teks == null) return null;
    try {
      final m = jsonDecode(teks) as Map<String, dynamic>;
      final waktu = DateTime.tryParse(m['diambil_at'] as String? ?? '');
      if (waktu == null || m['data'] is! Map) return null;
      return HasilRekapSaya(
        rekap: RekapSaya.dariJson(Map<String, dynamic>.from(m['data'] as Map)),
        diambilAt: waktu,
        dariCache: true,
        galat: galat,
      );
    } on FormatException {
      return null;
    }
  }
}

import '../../../core/network/jimpitan_api.dart';
import '../../zona_saya/domain/zona_saya.dart';
import '../domain/rekap_bulanan.dart';

/// Rekap Bulanan diambil dari server saat segmen dibuka (online, hanya-lihat) —
/// pola yang sama dengan Zona Saya: angka resmi terverifikasi, tidak disimpan offline.
class RekapBulananRepository {
  const RekapBulananRepository({required this._api});

  final JimpitanApi _api;

  Future<RekapBulananData> muat({required int tahun, required int bulan}) async =>
      RekapBulananData.dariJson(await _api.rekapBulanan(tahun: tahun, bulan: bulan));

  /// Rincian satu rumah (zona mana pun) — bentuk sama dengan rincian Zona Saya.
  Future<DetailRumahZona> rincian(String rumahId, {required int tahun, required int bulan}) async =>
      DetailRumahZona.dariJson(await _api.rekapBulananRumah(rumahId, tahun: tahun, bulan: bulan));
}

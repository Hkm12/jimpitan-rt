import '../../../core/network/jimpitan_api.dart';
import '../domain/zona_saya.dart';

/// Zona Saya diambil dari server saat layar dibuka (desain 2026-12-08: bukan realtime,
/// tidak disimpan offline — angka resmi yang sudah diverifikasi saja).
class ZonaSayaRepository {
  const ZonaSayaRepository({required this._api});

  final JimpitanApi _api;

  Future<ZonaSayaData> muat() async => ZonaSayaData.dariJson(await _api.zonaSaya());

  Future<DetailRumahZona> rincian(String rumahId) async => DetailRumahZona.dariJson(await _api.zonaSayaRumah(rumahId));
}

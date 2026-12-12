/// Pantauan ketua zona (Kunci Zona Permanen, 2026-12-09) — model respons
/// `GET /mobile/pantauan-regu`: daftar malam di zona yang dipimpin ketua yang dapat
/// dibuka hanya-lihat. Detail malam memakai payload RingkasanRegu yang sama dengan
/// regu biasa, dengan `tugas_saya_id` null. Parsing toleran seperti model regu.
library;

Map<String, dynamic> _peta(Object? v) => v is Map ? Map<String, dynamic>.from(v) : const <String, dynamic>{};
List<Map<String, dynamic>> _daftar(Object? v) =>
    v is List ? [for (final x in v.whereType<Map<dynamic, dynamic>>()) Map<String, dynamic>.from(x)] : const [];

/// Parameter mode pantau untuk ReguScreen: malam (periode + tanggal) yang dipantau.
class ModePantauRegu {
  const ModePantauRegu({required this.periodeId, required this.tanggal});

  final String periodeId;
  final String tanggal;
}

/// Satu malam yang tersedia untuk dipantau ketua zona.
class MalamPantauan {
  const MalamPantauan({required this.periodeId, required this.tanggal, this.periodeKode});

  factory MalamPantauan.dariJson(Map<String, dynamic> j) => MalamPantauan(
    periodeId: j['periode_id'] as String? ?? '',
    periodeKode: j['periode_kode'] as String?,
    tanggal: j['tanggal'] as String? ?? '',
  );

  final String periodeId;
  final String? periodeKode;
  final String tanggal;
}

/// Respons daftar pantauan: zona yang dipimpin + malam-malamnya.
class PantauanReguData {
  const PantauanReguData({required this.malam, this.zonaId, this.zonaNama});

  factory PantauanReguData.dariJson(Map<String, dynamic> j) {
    final z = _peta(j['zona']);
    return PantauanReguData(
      zonaId: z['id'] as String?,
      zonaNama: z['nama'] as String?,
      malam: [for (final m in _daftar(j['malam'])) MalamPantauan.dariJson(m)],
    );
  }

  final String? zonaId;
  final String? zonaNama;
  final List<MalamPantauan> malam;
}
